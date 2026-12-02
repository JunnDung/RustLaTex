use axum::{
    Json,
    extract::{Path, Query, State},
    http::HeaderMap,
    response::IntoResponse,
};
use serde::Deserialize;
use serde_json::{Value, json};
use std::time::Duration;

use crate::{
    AppState,
    auth::{ApiError, require_project_editor, require_project_member},
    mcp::analyze_project_structure,
};

#[derive(Deserialize)]
pub struct ContextQuery {
    pub file_path: Option<String>,
}

#[derive(Deserialize)]
pub struct AiAssistRequest {
    /// OpenAI-compatible base URL (e.g. http://localhost:11434/v1 for local Ollama,
    /// https://api.openai.com/v1, https://openrouter.ai/api/v1)
    pub base_url: String,
    /// Transient API key (optional for local Ollama; NEVER logged or stored on disk!)
    #[serde(default)]
    pub api_key: String,
    pub model: String,
    /// "fix_errors" | "polish" | "translate_en" | "translate_vi" | "formula" | "peer_review" | "custom"
    pub task: String,
    pub file_path: String,
    #[serde(default)]
    pub instruction: String,
    #[serde(default = "default_true")]
    pub submit_as_proposal: bool,
}

fn default_true() -> bool {
    true
}

/// Generates a clean, zero-API-key Markdown context bundle (active file + diagnostics + outline + citations)
/// so users can paste full project context into any AI chat or local LLM in one click.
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
    let content = state
        .db
        .get_file_by_path(&project_id, target)?
        .map(|f| String::from_utf8_lossy(&f.content).to_string())
        .unwrap_or_default();
    let analysis = analyze_project_structure(&state, &project_id)?;
    let latest_build = state.db.get_latest_build(&project_id)?;

    let diags_str = latest_build
        .map(|b| serde_json::to_string_pretty(&b.diagnostics).unwrap_or_else(|_| "[]".to_string()))
        .unwrap_or_else(|| "[]".to_string());

    let bundle = format!(
        "# RustLaTex Project Context: {}\n\n- **Active file:** `{}` (rev #{}, ~{} words)\n- **Main file:** `{}`\n- **BibTeX keys:** {}\n- **Broken refs:** {}\n- **Undefined citations:** {}\n\n## Diagnostics\n```json\n{}\n```\n\n## Source (`{}`)\n```latex\n{}\n```\n",
        project.title,
        target,
        project.revision,
        analysis.total_words,
        project.main_file,
        if analysis.bib_keys.is_empty() { "none".to_string() } else { analysis.bib_keys.join(", ") },
        if analysis.broken_refs.is_empty() { "none".to_string() } else { analysis.broken_refs.join(", ") },
        if analysis.undefined_citations.is_empty() { "none".to_string() } else { analysis.undefined_citations.join(", ") },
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

/// BYOK / Local Ollama OpenAI-Compatible AI Copilot endpoint.
/// Never stores API keys; document edits automatically create Human-in-the-Loop AI Diff Proposals!
pub async fn run_ai_assist(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AiAssistRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    let base = req.base_url.trim().trim_end_matches('/');
    if !(base.starts_with("http://") || base.starts_with("https://")) {
        return Err(ApiError::bad_request("AI Base URL must start with http:// or https://"));
    }
    if req.model.trim().is_empty() {
        return Err(ApiError::bad_request("Model name is required (e.g., qwen2.5-coder, llama3.2, gpt-4o-mini)"));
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

    let (is_file_rewrite, title, system_prompt, user_prompt) = match req.task.as_str() {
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
            file_text.clone(),
        ),
        "translate_vi" => (
            true,
            format!("AI Dịch sang Tiếng Việt ({})", req.file_path),
            "Dịch tài liệu LaTeX sang tiếng Việt học thuật chuẩn xác, giữ nguyên 100% lệnh LaTeX, công thức toán, \\label, \\ref và \\cite. Chỉ trả về toàn bộ mã nguồn LaTeX, không bọc markdown.",
            file_text.clone(),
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

    let endpoint = format!("{}/chat/completions", base);
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(60))
        .build()
        .map_err(|e| ApiError::internal(format!("HTTP client error: {e}")))?;

    let mut request_builder = client.post(&endpoint).json(&json!({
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

    if raw_reply.is_empty() {
        return Err(ApiError::bad_request("AI provider returned an empty response"));
    }

    let clean_tex = strip_markdown_fences(&raw_reply);
    let mut created_proposal = None;
    if is_file_rewrite && req.submit_as_proposal {
        let prop = state.db.create_ai_proposal(
            &project_id,
            &req.file_path,
            &title,
            &format!("Generated by {} via {} ({})", req.model.trim(), member.display_name, req.task),
            &format!("AI Copilot ({})", req.model.trim()),
            project.revision,
            &clean_tex,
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
