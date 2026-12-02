use axum::{
    Json,
    extract::{Path, Query, State},
    http::HeaderMap,
    response::{
        IntoResponse, Response,
        sse::{Event, KeepAlive, Sse},
    },
};
use futures_util::stream;
use serde::Deserialize;
use serde_json::{Value, json};
use std::{convert::Infallible, env, time::Duration};
use tokio::sync::mpsc;

use crate::{
    AppState,
    auth::{ApiError, require_project_editor, require_project_member},
    mcp::analyze_project_structure,
    shared_http_client,
};

fn ai_request_timeout() -> Duration {
    let secs = env::var("RUSTLATEX_AI_TIMEOUT_SECS")
        .ok()
        .and_then(|v| v.trim().parse::<u64>().ok())
        .unwrap_or(180)
        .clamp(15, 600);
    Duration::from_secs(secs)
}

#[derive(Deserialize)]
pub struct ContextQuery {
    pub file_path: Option<String>,
}

#[derive(Deserialize)]
pub struct AiAssistRequest {
    /// OpenAI-compatible base URL (e.g. http://localhost:11434/v1 for local Ollama,
    /// https://api.openai.com/v1, https://openrouter.ai/api/v1,
    /// https://generativelanguage.googleapis.com/v1beta/openai)
    pub base_url: String,
    /// Transient API key (optional for local Ollama; NEVER logged or stored on disk!)
    #[serde(default)]
    pub api_key: String,
    pub model: String,
    /// "fix_errors" | "polish" | "translate_en" | "translate_vi" | "formula" | "peer_review" | "selection_rewrite" | "custom"
    pub task: String,
    pub file_path: String,
    #[serde(default)]
    pub instruction: String,
    #[serde(default = "default_true")]
    pub submit_as_proposal: bool,
    /// Optional editor selection for surgical passage rewrites
    #[serde(default)]
    pub selected_text: Option<String>,
    #[serde(default)]
    pub selection_start_line: Option<usize>,
    #[serde(default)]
    pub selection_end_line: Option<usize>,
}

#[derive(Deserialize)]
pub struct AiOcrRequest {
    pub base_url: String,
    #[serde(default)]
    pub api_key: String,
    pub model: String,
    /// Base64 data URL (e.g. data:image/png;base64,...)
    pub image_data_url: String,
    /// "equation" | "table" | "document"
    #[serde(default = "default_ocr_mode")]
    pub mode: String,
}

#[derive(Deserialize)]
pub struct AiModelsRequest {
    pub base_url: String,
    #[serde(default)]
    pub api_key: String,
}

fn default_true() -> bool {
    true
}

fn default_ocr_mode() -> String {
    "equation".to_string()
}

fn validate_ai_base_url(raw: &str) -> Result<String, ApiError> {
    let base = raw.trim().trim_end_matches('/');
    if !(base.starts_with("http://") || base.starts_with("https://")) {
        return Err(ApiError::bad_request(
            "AI Base URL must start with http:// or https://",
        ));
    }
    if base.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err(ApiError::bad_request("AI Base URL contains invalid characters"));
    }
    Ok(base.to_string())
}

fn build_task_prompts(
    req: &AiAssistRequest,
    file_text: &str,
    diags_str: &str,
) -> (bool, bool, String, &'static str, String) {
    let has_selection = req
        .selected_text
        .as_deref()
        .map(|s| !s.trim().is_empty())
        .unwrap_or(false)
        && req.selection_start_line.is_some()
        && req.selection_end_line.is_some();

    if has_selection
        && matches!(
            req.task.as_str(),
            "polish" | "translate_en" | "translate_vi" | "selection_rewrite" | "fix_errors"
        )
    {
        let sel = req.selected_text.as_deref().unwrap_or("");
        let s1 = req.selection_start_line.unwrap_or(1);
        let s2 = req.selection_end_line.unwrap_or(s1);
        let goal = match req.task.as_str() {
            "translate_en" => "Translate the LaTeX excerpt to formal academic English while preserving ALL commands, math, \\label, \\ref, and \\cite.",
            "translate_vi" => "Dịch đoạn LaTeX sang tiếng Việt học thuật chuẩn xác, giữ nguyên 100% lệnh LaTeX, công thức, \\label, \\ref và \\cite.",
            "fix_errors" => "Fix any LaTeX syntax or compilation errors in this excerpt.",
            "selection_rewrite" if !req.instruction.trim().is_empty() => req.instruction.trim(),
            _ => "Polish clarity, grammar, and conciseness while preserving EVERY LaTeX command, equation, label, and citation.",
        };
        return (
            true,
            true,
            format!("AI Selection Rewrite ({}:L{}-{})", req.file_path, s1, s2),
            "You are an expert academic LaTeX editor. Return ONLY the replacement LaTeX text for the given excerpt, with NO markdown fences and NO extra explanation.",
            format!("Task: {}\n\nSelected excerpt ({} lines {}-{}):\n{}", goal, req.file_path, s1, s2, sel),
        );
    }

    let (is_file_rewrite, title, sys, usr) = match req.task.as_str() {
        "fix_errors" => (
            true,
            format!("AI Fix Compile Errors ({})", req.file_path),
            "You are an expert LaTeX compiler debugger. Return ONLY the complete fixed LaTeX file contents without markdown code fences or commentary.",
            format!(
                "Fix all LaTeX errors in `{}`.\nDiagnostics:\n{}\n\nFile:\n{}",
                req.file_path, diags_str, file_text
            ),
        ),
        "polish" => (
            true,
            format!("AI Academic Polish ({})", req.file_path),
            "You are an academic copyeditor. Improve clarity, grammar, and conciseness while strictly preserving EVERY LaTeX command, math equation, \\label, \\ref, and \\cite key. Return ONLY the complete revised LaTeX source with no markdown fences.",
            format!("Polish `{}`:\n{}", req.file_path, file_text),
        ),
        "translate_en" => (
            true,
            format!("AI Translate to English ({})", req.file_path),
            "Translate the LaTeX document into formal academic English while preserving ALL LaTeX commands, equations, labels, and citations untouched. Return ONLY the complete LaTeX source with no markdown fences.",
            file_text.to_string(),
        ),
        "translate_vi" => (
            true,
            format!("AI Dịch sang Tiếng Việt ({})", req.file_path),
            "Dịch tài liệu LaTeX sang tiếng Việt học thuật chuẩn xác, giữ nguyên 100% lệnh LaTeX, công thức toán, \\label, \\ref và \\cite. Chỉ trả về toàn bộ mã nguồn LaTeX, không bọc markdown.",
            file_text.to_string(),
        ),
        "formula" => (
            false,
            "AI Formula Helper".to_string(),
            "You are a LaTeX math expert. Given a description, return clean LaTeX math code (e.g. \\begin{equation}...\\end{equation}) ready to insert.",
            if req.instruction.trim().is_empty() {
                "Write a clean LaTeX equation example.".to_string()
            } else {
                req.instruction.clone()
            },
        ),
        "peer_review" => (
            false,
            "AI Peer Review".to_string(),
            "You are a constructive IEEE/NeurIPS reviewer. Give concise, actionable bullet-point feedback referencing specific line numbers or sections.",
            format!("Review `{}`:\n{}", req.file_path, file_text),
        ),
        _ => (
            false,
            "AI Custom Assist".to_string(),
            "You are an expert LaTeX research assistant helping with a manuscript.",
            format!(
                "Instruction: {}\n\nActive file `{}`:\n{}",
                req.instruction, req.file_path, file_text
            ),
        ),
    };
    (is_file_rewrite, false, title, sys, usr)
}

fn line_byte_range(text: &str, start_line: usize, end_line: usize) -> Option<(usize, usize)> {
    if start_line == 0 || end_line < start_line {
        return None;
    }
    let mut line_starts = vec![0usize];
    for (idx, b) in text.bytes().enumerate() {
        if b == b'\n' {
            line_starts.push(idx + 1);
        }
    }
    let total_lines = line_starts.len();
    if start_line > total_lines {
        return None;
    }
    let start_byte = line_starts[start_line - 1];
    let end_byte = if end_line < total_lines {
        line_starts[end_line]
    } else {
        text.len()
    };
    Some((start_byte, end_byte))
}

fn splice_selection_into_file(
    file_text: &str,
    selected_text: Option<&str>,
    start_line: Option<usize>,
    end_line: Option<usize>,
    replacement: &str,
) -> String {
    if let Some(sel) = selected_text
        && !sel.is_empty()
    {
        // Prefer matching inside the exact selected line window so duplicate phrases earlier in the file are never corrupted.
        if let (Some(s1), Some(s2)) = (start_line, end_line)
            && let Some((win_start, win_end)) = line_byte_range(file_text, s1, s2)
        {
            let window = &file_text[win_start..win_end];
            if let Some(rel) = window.find(sel) {
                let abs_start = win_start + rel;
                let mut out = String::with_capacity(file_text.len() + replacement.len());
                out.push_str(&file_text[..abs_start]);
                out.push_str(replacement);
                out.push_str(&file_text[abs_start + sel.len()..]);
                return out;
            }
            // Handle CRLF file content when editor selection uses LF
            if window.contains('\r') {
                let sel_crlf = sel.replace("\r\n", "\n").replace('\n', "\r\n");
                if let Some(rel) = window.find(&sel_crlf) {
                    let abs_start = win_start + rel;
                    let rep_crlf = replacement.replace("\r\n", "\n").replace('\n', "\r\n");
                    let mut out = String::with_capacity(file_text.len() + rep_crlf.len());
                    out.push_str(&file_text[..abs_start]);
                    out.push_str(&rep_crlf);
                    out.push_str(&file_text[abs_start + sel_crlf.len()..]);
                    return out;
                }
            }
        } else if let Some(pos) = file_text.find(sel) {
            let mut out = String::with_capacity(file_text.len() + replacement.len());
            out.push_str(&file_text[..pos]);
            out.push_str(replacement);
            out.push_str(&file_text[pos + sel.len()..]);
            return out;
        }
    }
    if let (Some(s1), Some(s2)) = (start_line, end_line) {
        let lines: Vec<&str> = file_text.lines().collect();
        let lo = s1.saturating_sub(1).min(lines.len());
        let hi = s2.min(lines.len()).max(lo);
        let mut out_lines: Vec<String> = Vec::new();
        out_lines.extend(lines[..lo].iter().map(|s| (*s).to_string()));
        out_lines.push(replacement.to_string());
        out_lines.extend(lines[hi..].iter().map(|s| (*s).to_string()));
        let mut joined = out_lines.join("\n");
        if file_text.ends_with('\n') && !joined.ends_with('\n') {
            joined.push('\n');
        }
        return joined;
    }
    if let Some(sel) = selected_text
        && !sel.is_empty()
        && let Some(pos) = file_text.find(sel)
    {
        let mut out = String::with_capacity(file_text.len() + replacement.len());
        out.push_str(&file_text[..pos]);
        out.push_str(replacement);
        out.push_str(&file_text[pos + sel.len()..]);
        return out;
    }
    replacement.to_string()
}

/// Generates a clean, zero-API-key Markdown context bundle (project structure, outline, active file,
/// bibliography, and diagnostics) so users can paste full project context into any AI chat or local LLM in one click.
pub async fn get_ai_context_bundle(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ContextQuery>,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let target = q.file_path.as_deref().unwrap_or(&project.main_file);
    let files = state.db.list_files_with_content(&project_id)?;
    let content = files
        .iter()
        .find(|f| f.meta.path == target)
        .map(|f| String::from_utf8_lossy(&f.content).to_string())
        .unwrap_or_default();
    let analysis = analyze_project_structure(&state, &project_id)?;
    let latest_build = state.db.get_latest_build(&project_id)?;

    let diags_str = latest_build
        .map(|b| serde_json::to_string_pretty(&b.diagnostics).unwrap_or_else(|_| "[]".to_string()))
        .unwrap_or_else(|| "[]".to_string());

    let mut file_tree_lines: Vec<String> = files
        .iter()
        .map(|f| {
            if f.meta.is_binary {
                format!("- `{}` (binary, {} bytes)", f.meta.path, f.meta.size_bytes)
            } else {
                format!("- `{}` ({} bytes)", f.meta.path, f.meta.size_bytes)
            }
        })
        .collect();
    file_tree_lines.sort();
    let files_md = if file_tree_lines.is_empty() {
        "- *(none)*".to_string()
    } else {
        file_tree_lines.join("\n")
    };

    let outline_md = if analysis.outline.is_empty() {
        "- *(no section headings detected)*".to_string()
    } else {
        analysis
            .outline
            .iter()
            .map(|o| format!("- `{}:{}` — `\\{}{{{}}}`", o.file, o.line, o.level, o.title))
            .collect::<Vec<_>>()
            .join("\n")
    };

    const MAX_BIB_CHARS: usize = 8192;
    let mut bib_sections = Vec::new();
    let mut bib_chars_used = 0usize;
    for f in &files {
        if !f.meta.is_binary && f.meta.path.to_ascii_lowercase().ends_with(".bib") {
            let bib_text = String::from_utf8_lossy(&f.content);
            let remaining = MAX_BIB_CHARS.saturating_sub(bib_chars_used);
            if remaining == 0 {
                break;
            }
            let excerpt: String = bib_text.chars().take(remaining).collect();
            let truncated = bib_text.chars().count() > remaining;
            bib_chars_used += excerpt.chars().count();
            bib_sections.push(format!(
                "### `{}`\n```bibtex\n{}{}\n```",
                f.meta.path,
                excerpt.trim_end(),
                if truncated { "\n% ... (truncated)" } else { "" }
            ));
        }
    }
    let bib_md = if bib_sections.is_empty() {
        "_No `.bib` files in project._".to_string()
    } else {
        bib_sections.join("\n\n")
    };

    let bundle = format!(
        "# RustLaTex Project Context: {}\n\n- **Active file:** `{}` (rev #{}, ~{} words)\n- **Main file:** `{}`\n- **BibTeX keys:** {}\n- **Broken refs:** {}\n- **Undefined citations:** {}\n\n## Project Files\n{}\n\n## Outline\n{}\n\n## Bibliography\n{}\n\n## Diagnostics\n```json\n{}\n```\n\n## Source (`{}`)\n```latex\n{}\n```\n",
        project.title,
        target,
        project.revision,
        analysis.total_words,
        project.main_file,
        if analysis.bib_keys.is_empty() { "none".to_string() } else { analysis.bib_keys.join(", ") },
        if analysis.broken_refs.is_empty() { "none".to_string() } else { analysis.broken_refs.join(", ") },
        if analysis.undefined_citations.is_empty() { "none".to_string() } else { analysis.undefined_citations.join(", ") },
        files_md,
        outline_md,
        bib_md,
        diags_str,
        target,
        content,
    );

    Ok(Json(json!({
        "file_path": target,
        "bundle": bundle,
        "analysis": analysis,
    })))
}

/// Lists available models from local Ollama or any OpenAI-compatible `/models` endpoint.
pub async fn list_ai_models(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AiModelsRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let base = validate_ai_base_url(&req.base_url)?;
    let client = shared_http_client()?;

    let mut models: Vec<String> = Vec::new();
    let mut any_ok = false;
    let mut last_error: Option<String> = None;

    let models_url = format!("{}/models", base);
    let mut rb = client.get(&models_url).timeout(Duration::from_secs(10));
    if !req.api_key.trim().is_empty() {
        rb = rb.bearer_auth(req.api_key.trim());
    }
    match rb.send().await {
        Ok(resp) if resp.status().is_success() => {
            any_ok = true;
            if let Ok(v) = resp.json::<Value>().await
                && let Some(arr) = v["data"].as_array()
            {
                for m in arr {
                    if let Some(id) = m["id"].as_str() {
                        models.push(id.to_string());
                    }
                }
            }
        }
        Ok(resp) => {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            last_error = Some(format!(
                "AI provider returned HTTP {} for '{}': {}",
                status,
                models_url,
                body.chars().take(180).collect::<String>()
            ));
        }
        Err(err) => {
            last_error = Some(format!("Could not reach AI provider at '{}': {err}", models_url));
        }
    }

    // Fallback for Ollama native `/api/tags` when `/v1/models` is empty or unavailable
    if models.is_empty()
        && let Some(root) = base.strip_suffix("/v1")
    {
        let tags_url = format!("{}/api/tags", root);
        match client
            .get(&tags_url)
            .timeout(Duration::from_secs(10))
            .send()
            .await
        {
            Ok(resp) if resp.status().is_success() => {
                any_ok = true;
                if let Ok(v) = resp.json::<Value>().await
                    && let Some(arr) = v["models"].as_array()
                {
                    for m in arr {
                        if let Some(name) = m["name"].as_str() {
                            models.push(name.to_string());
                        }
                    }
                }
            }
            Ok(resp) if last_error.is_none() => {
                let status = resp.status();
                last_error = Some(format!("Ollama tags endpoint returned HTTP {}", status));
            }
            Err(err) if last_error.is_none() => {
                last_error = Some(format!("Could not reach Ollama at '{}': {err}", tags_url));
            }
            _ => {}
        }
    }

    if !any_ok {
        return Err(ApiError::bad_request(last_error.unwrap_or_else(|| {
            format!("Could not list models from '{}'", base)
        })));
    }

    models.sort();
    models.dedup();
    Ok(Json(json!({
        "base_url": base,
        "count": models.len(),
        "models": models,
    })))
}

/// BYOK / Local Ollama OpenAI-Compatible AI Copilot endpoint (non-streaming).
/// Never stores API keys; document edits automatically create Human-in-the-Loop AI Diff Proposals!
pub async fn run_ai_assist(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AiAssistRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    let base = validate_ai_base_url(&req.base_url)?;
    if req.model.trim().is_empty() {
        return Err(ApiError::bad_request(
            "Model name is required (e.g., qwen3-coder, gpt-5-mini, claude-sonnet-4.6)",
        ));
    }

    let file_text = state
        .db
        .get_file_by_path(&project_id, &req.file_path)?
        .map(|f| String::from_utf8_lossy(&f.content).to_string())
        .unwrap_or_default();
    let latest_build = state.db.get_latest_build(&project_id)?;
    let diags_str = latest_build
        .map(|b| serde_json::to_string_pretty(&b.diagnostics).unwrap_or_else(|_| "[]".to_string()))
        .unwrap_or_else(|| "[]".to_string());

    let (is_file_rewrite, is_selection, title, system_prompt, user_prompt) =
        build_task_prompts(&req, &file_text, &diags_str);
    if is_file_rewrite {
        let _editor = require_project_editor(&state.db, &headers, &project_id)?;
    }

    let endpoint = format!("{}/chat/completions", base);
    let client = shared_http_client()?;

    let mut request_builder = client
        .post(&endpoint)
        .timeout(ai_request_timeout())
        .json(&json!({
        "model": req.model.trim(),
        "temperature": 0.2,
        "messages": [
            { "role": "system", "content": system_prompt },
            { "role": "user", "content": user_prompt }
        ]
    }));
    if !req.api_key.trim().is_empty() {
        request_builder = request_builder.bearer_auth(req.api_key.trim());
    }

    let resp = request_builder
        .send()
        .await
        .map_err(|e| ApiError::bad_request(format!("Could not reach AI endpoint '{}': {e}", endpoint)))?;
    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(ApiError::bad_request(format!(
            "AI provider returned HTTP {}: {}",
            status,
            body.chars().take(240).collect::<String>()
        )));
    }

    let payload: Value = resp
        .json()
        .await
        .map_err(|e| ApiError::bad_request(format!("Invalid AI provider JSON: {e}")))?;
    let raw_reply = payload["choices"][0]["message"]["content"]
        .as_str()
        .unwrap_or("")
        .trim()
        .to_string();

    let clean_tex = clean_ai_output(&raw_reply);
    if clean_tex.is_empty() {
        return Err(ApiError::bad_request("AI provider returned an empty response"));
    }

    let mut created_proposal = None;
    if is_file_rewrite && req.submit_as_proposal {
        let proposed_full = if is_selection {
            splice_selection_into_file(
                &file_text,
                req.selected_text.as_deref(),
                req.selection_start_line,
                req.selection_end_line,
                &clean_tex,
            )
        } else {
            clean_tex.clone()
        };
        let prop = state.db.create_ai_proposal(
            &project_id,
            &req.file_path,
            &title,
            &format!(
                "Generated by {} via {} ({})",
                req.model.trim(),
                member.display_name,
                req.task
            ),
            &format!("AI Copilot ({})", req.model.trim()),
            project.revision,
            &proposed_full,
        )?;
        state
            .sync
            .broadcast_project_event(
                &project_id,
                json!({
                    "type": "proposal_created",
                    "proposal": prop,
                }),
            )
            .await;
        created_proposal = Some(prop);
    }

    Ok(Json(json!({
        "reply": clean_tex,
        "proposal": created_proposal,
    })))
}

fn process_sse_data_line(
    data: &str,
    accumulated: &mut String,
    tx: &mpsc::UnboundedSender<String>,
) -> Result<bool, String> {
    if data == "[DONE]" {
        return Ok(true);
    }
    if let Ok(v) = serde_json::from_str::<Value>(data) {
        if let Some(err_val) = v.get("error")
            && !err_val.is_null()
        {
            let msg = err_val
                .get("message")
                .and_then(|m| m.as_str())
                .or_else(|| err_val.as_str())
                .unwrap_or("Upstream AI streaming error");
            return Err(msg.to_string());
        }
        let delta_obj = &v["choices"][0]["delta"];
        if let Some(reasoning) = delta_obj["reasoning"]
            .as_str()
            .or_else(|| delta_obj["reasoning_content"].as_str())
            && !reasoning.is_empty()
        {
            let _ = tx.send(json!({ "thinking": reasoning }).to_string());
        }
        if let Some(delta) = delta_obj["content"].as_str()
            && !delta.is_empty()
        {
            accumulated.push_str(delta);
            let _ = tx.send(json!({ "delta": delta }).to_string());
        }
    }
    Ok(false)
}

/// Real-time Server-Sent Events (SSE) Streaming AI Copilot endpoint (`POST /api/projects/{id}/ai/stream`).
/// Streams token deltas live (`data: {"delta":"..."}`), optional reasoning tokens (`data: {"thinking":"..."}`),
/// and emits `data: {"done":true,"reply":...,"proposal":...}` on completion.
pub async fn stream_ai_assist(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AiAssistRequest>,
) -> Result<Response, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    let base = validate_ai_base_url(&req.base_url)?;
    if req.model.trim().is_empty() {
        return Err(ApiError::bad_request("Model name is required"));
    }

    let file_text = state
        .db
        .get_file_by_path(&project_id, &req.file_path)?
        .map(|f| String::from_utf8_lossy(&f.content).to_string())
        .unwrap_or_default();
    let latest_build = state.db.get_latest_build(&project_id)?;
    let diags_str = latest_build
        .map(|b| serde_json::to_string_pretty(&b.diagnostics).unwrap_or_else(|_| "[]".to_string()))
        .unwrap_or_else(|| "[]".to_string());

    let (is_file_rewrite, is_selection, title, system_prompt, user_prompt) =
        build_task_prompts(&req, &file_text, &diags_str);
    if is_file_rewrite {
        let _editor = require_project_editor(&state.db, &headers, &project_id)?;
    }

    let endpoint = format!("{}/chat/completions", base);
    let client = shared_http_client()?;

    let mut request_builder = client.post(&endpoint).json(&json!({
        "model": req.model.trim(),
        "temperature": 0.2,
        "stream": true,
        "messages": [
            { "role": "system", "content": system_prompt },
            { "role": "user", "content": user_prompt }
        ]
    }));
    if !req.api_key.trim().is_empty() {
        request_builder = request_builder.bearer_auth(req.api_key.trim());
    }

    let mut upstream = request_builder
        .send()
        .await
        .map_err(|e| ApiError::bad_request(format!("Could not reach AI endpoint '{}': {e}", endpoint)))?;
    if !upstream.status().is_success() {
        let status = upstream.status();
        let body = upstream.text().await.unwrap_or_default();
        return Err(ApiError::bad_request(format!(
            "AI provider returned HTTP {}: {}",
            status,
            body.chars().take(240).collect::<String>()
        )));
    }

    let is_upstream_sse = upstream
        .headers()
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .map(|ct| ct.contains("text/event-stream"))
        .unwrap_or(true);

    let (tx, rx) = mpsc::unbounded_channel::<String>();
    let state_clone = state.clone();
    let project_id_clone = project_id.clone();
    let member_name = member.display_name.clone();
    let model_name = req.model.trim().to_string();
    let task_name = req.task.clone();
    let file_path = req.file_path.clone();
    let submit_proposal = req.submit_as_proposal;
    let selected_text = req.selected_text.clone();
    let sel_start = req.selection_start_line;
    let sel_end = req.selection_end_line;
    let base_rev = project.revision;

    tokio::spawn(async move {
        let mut accumulated = String::new();
        if !is_upstream_sse {
            // Provider ignored stream:true and returned standard JSON
            if let Ok(payload) = upstream.json::<Value>().await
                && let Some(txt) = payload["choices"][0]["message"]["content"].as_str()
            {
                accumulated.push_str(txt);
                let _ = tx.send(json!({ "delta": txt }).to_string());
            }
        } else {
            // Buffer raw bytes and split on '\n' so multi-byte UTF-8 characters split across chunks never corrupt.
            let mut raw_buf: Vec<u8> = Vec::new();
            let mut stream_err: Option<String> = None;
            'stream: loop {
                match upstream.chunk().await {
                    Ok(Some(chunk)) => {
                        raw_buf.extend_from_slice(&chunk);
                        while let Some(pos) = raw_buf.iter().position(|&b| b == b'\n') {
                            let line_bytes: Vec<u8> = raw_buf.drain(..=pos).collect();
                            let line = String::from_utf8_lossy(&line_bytes).trim().to_string();
                            if let Some(data_raw) = line.strip_prefix("data:") {
                                match process_sse_data_line(data_raw.trim(), &mut accumulated, &tx) {
                                    Ok(true) => break 'stream,
                                    Ok(false) => {}
                                    Err(err_msg) => {
                                        stream_err = Some(err_msg);
                                        break 'stream;
                                    }
                                }
                            }
                        }
                    }
                    Ok(None) => {
                        let trailing = String::from_utf8_lossy(&raw_buf).trim().to_string();
                        if let Some(data_raw) = trailing.strip_prefix("data:")
                            && let Err(err_msg) =
                                process_sse_data_line(data_raw.trim(), &mut accumulated, &tx)
                        {
                            stream_err = Some(err_msg);
                        }
                        break;
                    }
                    Err(err) => {
                        stream_err = Some(format!("AI stream interrupted: {err}"));
                        break;
                    }
                }
            }
            if let Some(err_msg) = stream_err {
                let _ = tx.send(json!({ "error": err_msg }).to_string());
                return;
            }
        }

        let clean_tex = clean_ai_output(&accumulated);
        if clean_tex.is_empty() {
            let _ = tx.send(json!({ "error": "AI provider returned an empty response" }).to_string());
            return;
        }

        let mut created_proposal = None;
        if is_file_rewrite && submit_proposal {
            let proposed_full = if is_selection {
                splice_selection_into_file(
                    &file_text,
                    selected_text.as_deref(),
                    sel_start,
                    sel_end,
                    &clean_tex,
                )
            } else {
                clean_tex.clone()
            };
            match state_clone.db.create_ai_proposal(
                &project_id_clone,
                &file_path,
                &title,
                &format!("Streamed by {} via {} ({})", model_name, member_name, task_name),
                &format!("AI Copilot ({})", model_name),
                base_rev,
                &proposed_full,
            ) {
                Ok(prop) => {
                    state_clone
                        .sync
                        .broadcast_project_event(
                            &project_id_clone,
                            json!({
                                "type": "proposal_created",
                                "proposal": prop,
                            }),
                        )
                        .await;
                    created_proposal = Some(prop);
                }
                Err(err) => {
                    let _ = tx.send(
                        json!({ "error": format!("Failed to save AI proposal: {err}") }).to_string(),
                    );
                    return;
                }
            }
        }

        let _ = tx.send(
            json!({
                "done": true,
                "reply": clean_tex,
                "proposal": created_proposal,
            })
            .to_string(),
        );
    });

    let sse_stream = stream::unfold(rx, |mut rx| async move {
        rx.recv().await.map(|payload| {
            let ev = Event::default().data(payload);
            (Ok::<Event, Infallible>(ev), rx)
        })
    });

    Ok(Sse::new(sse_stream)
        .keep_alive(KeepAlive::new().interval(Duration::from_secs(10)))
        .into_response())
}

/// Multimodal Image-to-LaTeX Vision OCR (`POST /api/projects/{id}/ai/ocr`).
/// Converts screenshots of equations, handwritten math, or tables into clean LaTeX using any vision-capable
/// OpenAI-compatible model (local Ollama qwen3-vl / llama4 / gemma3, OpenAI gpt-5-mini, Gemini 2.5 Flash, OpenRouter).
pub async fn run_image_to_latex_ocr(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AiOcrRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let base = validate_ai_base_url(&req.base_url)?;
    if req.model.trim().is_empty() {
        return Err(ApiError::bad_request(
            "Vision model name is required (e.g., qwen3-vl, gpt-5-mini, gemini-2.5-flash)",
        ));
    }
    if !req.image_data_url.starts_with("data:image/") {
        return Err(ApiError::bad_request(
            "image_data_url must be a valid base64 data:image/* URL",
        ));
    }
    if req.image_data_url.len() > 12 * 1024 * 1024 {
        return Err(ApiError::bad_request("Uploaded image exceeds 12 MB limit"));
    }

    let instruction = match req.mode.as_str() {
        "table" => "Transcribe the table in this image into a clean LaTeX `booktabs` table (`\\begin{table}...\\end{table}`). Return ONLY valid LaTeX code with no markdown fences or explanation.",
        "document" => "Transcribe the academic text and math in this image into clean LaTeX source code. Return ONLY valid LaTeX code with no markdown fences.",
        _ => "Transcribe the mathematical formula or equation in this image into clean, exact LaTeX math code (use `\\begin{equation}...\\end{equation}` or `\\begin{align}...\\end{align}` for multi-line math). Return ONLY the LaTeX code with no markdown fences or commentary.",
    };

    let endpoint = format!("{}/chat/completions", base);
    let client = shared_http_client()?;

    let mut request_builder = client
        .post(&endpoint)
        .timeout(ai_request_timeout())
        .json(&json!({
        "model": req.model.trim(),
        "temperature": 0.1,
        "messages": [
            {
                "role": "user",
                "content": [
                    { "type": "text", "text": instruction },
                    { "type": "image_url", "image_url": { "url": req.image_data_url } }
                ]
            }
        ]
    }));
    if !req.api_key.trim().is_empty() {
        request_builder = request_builder.bearer_auth(req.api_key.trim());
    }

    let resp = request_builder
        .send()
        .await
        .map_err(|e| ApiError::bad_request(format!("Could not reach Vision AI endpoint '{}': {e}", endpoint)))?;
    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(ApiError::bad_request(format!(
            "Vision AI provider returned HTTP {}: {}",
            status,
            body.chars().take(240).collect::<String>()
        )));
    }

    let payload: Value = resp
        .json()
        .await
        .map_err(|e| ApiError::bad_request(format!("Invalid Vision AI JSON: {e}")))?;
    let raw = payload["choices"][0]["message"]["content"]
        .as_str()
        .unwrap_or("")
        .trim()
        .to_string();
    let latex = clean_ai_output(&raw);
    if latex.is_empty() {
        return Err(ApiError::bad_request("Vision AI returned an empty transcription"));
    }

    Ok(Json(json!({
        "latex": latex,
        "mode": req.mode,
        "model": req.model.trim(),
    })))
}

fn strip_think_tags(s: &str) -> String {
    let mut out = s.to_string();
    loop {
        let lower = out.to_ascii_lowercase();
        let Some(start) = lower.find("<think>") else {
            break;
        };
        if let Some(rel_end) = lower[start + 7..].find("</think>") {
            let end = start + 7 + rel_end + 8;
            out.replace_range(start..end, "");
        } else {
            // Unclosed leading think tag without closing tag: drop from <think> to end only if text precedes it
            if start > 0 {
                out.truncate(start);
            }
            break;
        }
    }
    out.trim().to_string()
}

fn strip_markdown_fences(s: &str) -> String {
    let trimmed = s.trim();
    if let Some(rest) = trimmed.strip_prefix("```") {
        let after_lang = rest
            .find('\n')
            .map(|idx| &rest[idx + 1..])
            .unwrap_or(rest);
        return after_lang
            .trim_end()
            .strip_suffix("```")
            .unwrap_or(after_lang)
            .trim()
            .to_string();
    }
    trimmed.to_string()
}

fn clean_ai_output(s: &str) -> String {
    strip_markdown_fences(&strip_think_tags(s))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_splice_selection_uses_line_window_for_duplicate_text() {
        let doc = "\\documentclass{article}\n\\begin{document}\nThis method is good.\n\\section{Experiments}\nWe evaluate.\nThis method is good.\n\\end{document}\n";
        let spliced = splice_selection_into_file(
            doc,
            Some("This method is good."),
            Some(6),
            Some(6),
            "Our approach achieves strong empirical performance.",
        );
        let lines: Vec<&str> = spliced.lines().collect();
        assert_eq!(lines[2], "This method is good.");
        assert_eq!(lines[5], "Our approach achieves strong empirical performance.");
    }

    #[test]
    fn test_splice_selection_partial_inline_and_crlf() {
        let doc = "Line one: alpha.\r\nLine two: alpha and beta.\r\n";
        let spliced = splice_selection_into_file(
            doc,
            Some("alpha"),
            Some(2),
            Some(2),
            "\\alpha",
        );
        assert_eq!(spliced, "Line one: alpha.\r\nLine two: \\alpha and beta.\r\n");
    }

    #[test]
    fn test_clean_ai_output_strips_think_tags_and_fences() {
        let raw = "<think>\nLet me derive this carefully...\n</think>\n\n```latex\n\\begin{equation}\nE = mc^2\n\\end{equation}\n```";
        assert_eq!(clean_ai_output(raw), "\\begin{equation}\nE = mc^2\n\\end{equation}");
    }

    #[test]
    fn test_validate_ai_base_url_rejects_invalid() {
        assert!(validate_ai_base_url("http://localhost:11434/v1/").unwrap() == "http://localhost:11434/v1");
        assert!(validate_ai_base_url("https://api.openai.com/v1").is_ok());
        assert!(validate_ai_base_url("ftp://localhost:11434/v1").is_err());
        assert!(validate_ai_base_url("http://local host/v1").is_err());
    }
}
