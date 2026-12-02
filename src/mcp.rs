use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, HeaderValue, StatusCode},
    response::{
        IntoResponse, Response,
        sse::{Event, KeepAlive, Sse},
    },
};
use futures_util::stream;
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use similar::{ChangeTag, TextDiff};
use std::{
    collections::{HashMap, HashSet},
    convert::Infallible,
    sync::LazyLock,
    time::{Duration, Instant},
};
use uuid::Uuid;

use crate::{
    AppState,
    auth::{
        ApiError, extract_bearer, require_project_editor, require_project_member,
        require_project_owner,
    },
    bibtex::{parse_arxiv_atom, parse_crossref_json},
    db::Member,
    files::{detect_file_type, normalize_project_path},
    latex_pdf::compile_latex_builtin,
};

static RE_OUTLINE_SEC: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}").unwrap()
});
static RE_LABEL: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\label\{([^}]+)\}").unwrap());
static RE_REF: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\(?:eq)?ref\{([^}]+)\}").unwrap());
static RE_CITE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\cite(?:\[[^\]]*\])?\{([^}]+)\}").unwrap());
static RE_BIB_KEY: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"@\w+\s*\{\s*([^,\s]+)\s*,").unwrap());
static RE_ARXIV_ID: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:arxiv[:/\s]+|arxiv\.org/(?:abs|pdf)/)?(\d{4}\.\d{4,5})(?:v\d+)?").unwrap()
});
static RE_DOI_ID: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)(10\.\d{4,9}/[^\s\}]+)").unwrap());

// ---------------- Project-Wide Search ----------------

#[derive(Deserialize)]
pub struct SearchQuery {
    pub q: String,
    #[serde(default)]
    pub case_sensitive: bool,
}

#[derive(Serialize)]
pub struct SearchMatch {
    pub file_id: String,
    pub file_path: String,
    pub line: usize,
    pub col: usize,
    pub text: String,
}

pub async fn search_project_files(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<SearchQuery>,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let matches = run_project_search(&state, &project_id, &query.q, query.case_sensitive)?;
    Ok(Json(json!({ "matches": matches })))
}

pub fn run_project_search(
    state: &AppState,
    project_id: &str,
    q: &str,
    case_sensitive: bool,
) -> Result<Vec<SearchMatch>, ApiError> {
    let needle = q.trim();
    if needle.is_empty() {
        return Ok(vec![]);
    }
    let needle_low = needle.to_ascii_lowercase();
    let files = state.db.list_files_with_content(project_id)?;
    let mut out = Vec::new();
    for f in files {
        if f.meta.is_binary {
            continue;
        }
        let text = String::from_utf8_lossy(&f.content);
        for (idx, line) in text.lines().enumerate() {
            let pos = if case_sensitive {
                line.find(needle)
            } else {
                line.to_ascii_lowercase().find(&needle_low)
            };
            if let Some(col) = pos {
                out.push(SearchMatch {
                    file_id: f.meta.id.clone(),
                    file_path: f.meta.path.clone(),
                    line: idx + 1,
                    col: col + 1,
                    text: line.trim().chars().take(180).collect(),
                });
                if out.len() >= 200 {
                    return Ok(out);
                }
            }
        }
    }
    Ok(out)
}

// ---------------- Outline, Labels, Citations & Health Analysis ----------------

#[derive(Serialize)]
pub struct OutlineItem {
    pub file: String,
    pub line: usize,
    pub level: String,
    pub title: String,
}

#[derive(Serialize)]
pub struct ProjectAnalysis {
    pub outline: Vec<OutlineItem>,
    pub defined_labels: Vec<String>,
    pub broken_refs: Vec<String>,
    pub bib_keys: Vec<String>,
    pub undefined_citations: Vec<String>,
    pub total_words: usize,
}

pub fn analyze_project_structure(state: &AppState, project_id: &str) -> Result<ProjectAnalysis, ApiError> {
    let files = state.db.list_files_with_content(project_id)?;
    let mut outline = Vec::new();
    let mut labels = HashSet::new();
    let mut refs = HashSet::new();
    let mut cites = HashSet::new();
    let mut bib_keys = HashSet::new();
    let mut total_words = 0usize;

    for f in &files {
        if f.meta.is_binary {
            continue;
        }
        let text = String::from_utf8_lossy(&f.content);
        let low = f.meta.path.to_ascii_lowercase();
        if low.ends_with(".bib") {
            for cap in RE_BIB_KEY.captures_iter(&text) {
                bib_keys.insert(cap[1].trim().to_string());
            }
            continue;
        }
        if !low.ends_with(".tex") {
            continue;
        }
        for (idx, raw) in text.lines().enumerate() {
            let active = raw.split('%').next().unwrap_or("");
            if let Some(cap) = RE_OUTLINE_SEC.captures(active) {
                outline.push(OutlineItem {
                    file: f.meta.path.clone(),
                    line: idx + 1,
                    level: cap[1].to_string(),
                    title: cap[2].trim().to_string(),
                });
            }
            for cap in RE_LABEL.captures_iter(active) {
                labels.insert(cap[1].trim().to_string());
            }
            for cap in RE_REF.captures_iter(active) {
                refs.insert(cap[1].trim().to_string());
            }
            for cap in RE_CITE.captures_iter(active) {
                for k in cap[1].split(',').map(str::trim).filter(|k| !k.is_empty()) {
                    cites.insert(k.to_string());
                }
            }
            // Approximate word count for non-command prose words
            for word in active.split_whitespace() {
                if !word.starts_with('\\') && word.chars().any(|c| c.is_alphabetic()) {
                    total_words += 1;
                }
            }
        }
    }

    let mut defined_labels: Vec<String> = labels.iter().cloned().collect();
    defined_labels.sort();
    let mut broken_refs: Vec<String> = refs.difference(&labels).cloned().collect();
    broken_refs.sort();
    let mut sorted_bib: Vec<String> = bib_keys.iter().cloned().collect();
    sorted_bib.sort();
    let mut undefined_citations: Vec<String> = cites.difference(&bib_keys).cloned().collect();
    undefined_citations.sort();

    Ok(ProjectAnalysis {
        outline,
        defined_labels,
        broken_refs,
        bib_keys: sorted_bib,
        undefined_citations,
        total_words,
    })
}

// ---------------- Scoped MCP Agent Tokens & Audit REST API ----------------

#[derive(Deserialize)]
pub struct CreateMcpTokenRequest {
    pub label: Option<String>,
    pub scope: Option<String>, // "read" | "write"
    pub expires_in_seconds: Option<i64>,
}

pub async fn list_mcp_tokens(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let tokens = state.db.list_mcp_tokens(&project_id)?;
    Ok(Json(json!({ "tokens": tokens })))
}

pub async fn create_mcp_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateMcpTokenRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let scope = req.scope.as_deref().unwrap_or("write");
    if !matches!(scope, "read" | "write") {
        return Err(ApiError::bad_request("MCP token scope must be 'read' or 'write'"));
    }
    let expires = req.expires_in_seconds.map(|s| s.clamp(60, 365 * 86400));
    let (token_meta, secret) = state.db.create_mcp_token(
        &project_id,
        &member.display_name,
        req.label.as_deref().unwrap_or("MCP Agent"),
        scope,
        expires,
    )?;
    Ok((
        StatusCode::CREATED,
        Json(json!({
            "token": token_meta,
            "secret": secret,
        })),
    ))
}

pub async fn revoke_mcp_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, token_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner_or_editor = require_project_owner(&state.db, &headers, &project_id)
        .or_else(|_| require_project_editor(&state.db, &headers, &project_id))?;
    let ok = state.db.revoke_mcp_token(&project_id, &token_id)?;
    if !ok {
        return Err(ApiError::not_found("MCP token not found or already revoked"));
    }
    Ok(Json(json!({ "revoked": true, "token_id": token_id })))
}

pub async fn list_mcp_audit(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let entries = state.db.list_mcp_audit(&project_id, 60)?;
    Ok(Json(json!({ "entries": entries })))
}

// ---------------- Human-in-the-Loop AI Diff Proposals REST API ----------------

#[derive(Deserialize)]
pub struct CreateProposalRequest {
    pub file_path: String,
    pub title: Option<String>,
    pub rationale: Option<String>,
    pub agent_name: Option<String>,
    pub proposed_content: String,
}

pub async fn list_proposals(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let proposals = state.db.list_ai_proposals(&project_id)?;
    Ok(Json(json!({ "proposals": proposals })))
}

pub async fn create_proposal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateProposalRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let norm = normalize_project_path(&req.file_path)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let title = req
        .title
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("AI Suggested Edit");
    let agent = req
        .agent_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(&member.display_name);

    let proposal = state.db.create_ai_proposal(
        &project_id,
        &norm,
        title,
        req.rationale.as_deref().unwrap_or(""),
        agent,
        project.revision,
        &req.proposed_content,
    )?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "proposal_created",
                "proposal": proposal,
            }),
        )
        .await;

    Ok((StatusCode::CREATED, Json(json!({ "proposal": proposal }))))
}

pub async fn diff_proposal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, proposal_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let Some(prop) = state.db.get_ai_proposal(&project_id, &proposal_id)? else {
        return Err(ApiError::not_found("Proposal not found"));
    };
    let current_text = state
        .db
        .get_file_by_path(&project_id, &prop.file_path)?
        .map(|f| String::from_utf8_lossy(&f.content).to_string())
        .unwrap_or_default();

    let diff = TextDiff::from_lines(&current_text, &prop.proposed_content);
    let mut lines = Vec::new();
    let mut additions = 0usize;
    let mut deletions = 0usize;
    for change in diff.iter_all_changes() {
        let tag = match change.tag() {
            ChangeTag::Equal => "equal",
            ChangeTag::Insert => {
                additions += 1;
                "insert"
            }
            ChangeTag::Delete => {
                deletions += 1;
                "delete"
            }
        };
        lines.push(json!({
            "tag": tag,
            "old_line": change.old_index().map(|i| i + 1),
            "new_line": change.new_index().map(|i| i + 1),
            "text": change.value().trim_end_matches(&['\r', '\n'][..]),
        }));
    }

    Ok(Json(json!({
        "proposal": prop,
        "additions": additions,
        "deletions": deletions,
        "lines": lines,
    })))
}

pub async fn accept_proposal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, proposal_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let Some(prop) = state.db.get_ai_proposal(&project_id, &proposal_id)? else {
        return Err(ApiError::not_found("Proposal not found"));
    };
    if prop.status != "pending" {
        return Err(ApiError::conflict(format!(
            "Proposal is already '{}'",
            prop.status
        )));
    }

    // Safety invariant: always snapshot before accepting an AI edit!
    let _ = state.db.create_snapshot(
        &project_id,
        &format!("Before accepting AI edit: {}", prop.title),
        &member.display_name,
    );

    let (_, mime) = detect_file_type(&prop.file_path, prop.proposed_content.as_bytes());
    let (file, rev) = state.db.upsert_file(
        &project_id,
        &prop.file_path,
        prop.proposed_content.into_bytes(),
        false,
        &mime,
        Some(&member.id),
    )?;
    state.sync.invalidate_file(&project_id, &file.id).await;

    let updated = state
        .db
        .resolve_ai_proposal(&project_id, &proposal_id, "accepted", &member.display_name)?
        .ok_or_else(|| ApiError::conflict("Proposal already resolved"))?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "file_changed",
                "action": "upsert",
                "file": file,
                "revision": rev,
            }),
        )
        .await;
    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "proposal_updated",
                "proposal": updated,
            }),
        )
        .await;

    Ok(Json(json!({
        "proposal": updated,
        "file": file,
        "revision": rev,
    })))
}

pub async fn reject_proposal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, proposal_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let Some(updated) =
        state
            .db
            .resolve_ai_proposal(&project_id, &proposal_id, "rejected", &member.display_name)?
    else {
        return Err(ApiError::not_found("Pending proposal not found"));
    };

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "proposal_updated",
                "proposal": updated,
            }),
        )
        .await;

    Ok(Json(json!({ "proposal": updated })))
}

// ---------------- Full-Spec MCP 2026-07-28 (MCP 2.0 Stateless) + Legacy Dual-Era Server ----------------

pub const LATEST_MCP_VERSION: &str = "2026-07-28";
pub const SUPPORTED_MCP_VERSIONS: &[&str] = &[
    "2026-07-28",
    "2025-11-25",
    "2025-06-18",
    "2025-03-26",
    "2024-11-05",
];

struct McpActor {
    name: String,
    can_write: bool,
    member: Option<Member>,
}

fn authenticate_mcp(
    state: &AppState,
    headers: &HeaderMap,
    project_id: &str,
) -> Result<McpActor, ApiError> {
    if let Some(bearer) = extract_bearer(headers)
        && bearer.starts_with("rlt_mcp_")
    {
        if let Some(tok) = state.db.find_active_mcp_token(&bearer, project_id)? {
            return Ok(McpActor {
                name: format!("{} (MCP)", tok.label),
                can_write: tok.scope == "write",
                member: None,
            });
        }
        return Err(ApiError::forbidden(
            "Invalid, expired, or revoked MCP agent token for this project",
        ));
    }

    let member = require_project_member(&state.db, headers, None, project_id)?;
    Ok(McpActor {
        name: format!("{} (MCP)", member.display_name),
        can_write: member.role != "viewer",
        member: Some(member),
    })
}

#[derive(Deserialize)]
pub struct JsonRpcRequest {
    #[allow(dead_code)]
    pub jsonrpc: Option<String>,
    pub id: Option<Value>,
    pub method: String,
    #[serde(default)]
    pub params: Value,
    #[serde(default, rename = "_meta")]
    pub meta: Option<Value>,
}

fn extract_requested_version<'a>(headers: &'a HeaderMap, req: &'a JsonRpcRequest) -> Option<&'a str> {
    req.params
        .get("_meta")
        .and_then(|m| m.get("io.modelcontextprotocol/protocolVersion"))
        .and_then(|v| v.as_str())
        .or_else(|| {
            req.meta
                .as_ref()
                .and_then(|m| m.get("io.modelcontextprotocol/protocolVersion"))
                .and_then(|v| v.as_str())
        })
        .or_else(|| {
            headers
                .get("mcp-protocol-version")
                .and_then(|v| v.to_str().ok())
        })
}

fn extract_traceparent<'a>(headers: &'a HeaderMap, req: &'a JsonRpcRequest) -> Option<&'a str> {
    req.params
        .get("_meta")
        .and_then(|m| m.get("traceparent"))
        .and_then(|v| v.as_str())
        .or_else(|| {
            req.meta
                .as_ref()
                .and_then(|m| m.get("traceparent"))
                .and_then(|v| v.as_str())
        })
        .or_else(|| headers.get("traceparent").and_then(|v| v.to_str().ok()))
}

fn server_info_meta() -> Value {
    json!({
        "name": "rustlatex-mcp",
        "version": env!("CARGO_PKG_VERSION"),
        "title": "RustLaTex Collaborative LaTeX MCP Server",
    })
}

fn protocol_header_value(version: &str) -> HeaderValue {
    HeaderValue::from_str(version).unwrap_or_else(|_| HeaderValue::from_static(LATEST_MCP_VERSION))
}

fn rpc_ok_response(
    id: Option<Value>,
    version: &str,
    mut result: Value,
    traceparent: Option<&str>,
) -> Response {
    if let Some(obj) = result.as_object_mut() {
        let meta = obj
            .entry("_meta".to_string())
            .or_insert_with(|| json!({}));
        if let Some(meta_obj) = meta.as_object_mut() {
            meta_obj
                .entry("io.modelcontextprotocol/serverInfo".to_string())
                .or_insert_with(server_info_meta);
            if let Some(tp) = traceparent {
                meta_obj
                    .entry("traceparent".to_string())
                    .or_insert_with(|| Value::String(tp.to_string()));
            }
        }
    }
    let mut resp = Json(json!({
        "jsonrpc": "2.0",
        "id": id.unwrap_or(Value::Null),
        "result": result,
    }))
    .into_response();
    resp.headers_mut()
        .insert("MCP-Protocol-Version", protocol_header_value(version));
    resp
}

fn rpc_err_response(
    id: Option<Value>,
    version: &str,
    code: i64,
    message: impl Into<String>,
) -> Response {
    let mut resp = Json(json!({
        "jsonrpc": "2.0",
        "id": id.unwrap_or(Value::Null),
        "error": {
            "code": code,
            "message": message.into(),
        }
    }))
    .into_response();
    resp.headers_mut()
        .insert("MCP-Protocol-Version", protocol_header_value(version));
    resp
}

/// MCP 2026-07-28 UnsupportedProtocolVersionError (JSON-RPC code -32022, HTTP 400 Bad Request)
fn rpc_unsupported_version_response(id: Option<Value>, requested: &str) -> Response {
    let mut resp = (
        StatusCode::BAD_REQUEST,
        Json(json!({
            "jsonrpc": "2.0",
            "id": id.unwrap_or(Value::Null),
            "error": {
                "code": -32022,
                "message": "Unsupported protocol version",
                "data": {
                    "supported": SUPPORTED_MCP_VERSIONS,
                    "requested": requested,
                }
            }
        })),
    )
        .into_response();
    resp.headers_mut().insert(
        "MCP-Protocol-Version",
        HeaderValue::from_static(LATEST_MCP_VERSION),
    );
    resp
}

fn tool_text_result(text: String, is_error: bool) -> Value {
    json!({
        "content": [{ "type": "text", "text": text }],
        "isError": is_error,
    })
}

fn tool_structured_result(
    text: String,
    structured: Value,
    resource_link: Option<(&str, &str)>,
    is_error: bool,
) -> Value {
    let mut content = vec![json!({ "type": "text", "text": text })];
    if let Some((uri, name)) = resource_link {
        content.push(json!({
            "type": "resource_link",
            "uri": uri,
            "name": name,
        }));
    }
    json!({
        "content": content,
        "structuredContent": structured,
        "isError": is_error,
    })
}

#[allow(clippy::too_many_arguments)]
async fn log_and_broadcast_audit(
    state: &AppState,
    project_id: &str,
    actor: &str,
    method: &str,
    target: &str,
    status: &str,
    summary: &str,
    started: Instant,
) {
    let ms = started.elapsed().as_millis() as i64;
    if let Ok(entry) = state
        .db
        .record_mcp_audit(project_id, actor, method, target, status, summary, ms)
    {
        state
            .sync
            .broadcast_project_event(
                project_id,
                json!({
                    "type": "mcp_audit",
                    "entry": entry,
                }),
            )
            .await;
    }
}

/// Full-Spec Streamable HTTP MCP 2026-07-28 (Stateless Core + Dual-Era 2025 Backward Compatibility)
/// Supports `server/discover`, `subscriptions/listen` (SSE), `completion/complete`, 15 Annotated Tools
/// with `outputSchema` & `structuredContent`, 5+ Resources, and 6 Academic Prompts.
pub async fn mcp_endpoint(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<JsonRpcRequest>,
) -> Result<Response, ApiError> {
    let actor = authenticate_mcp(&state, &headers, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let started = Instant::now();

    let traceparent = extract_traceparent(&headers, &req).map(|s| s.to_string());
    let explicit_ver = extract_requested_version(&headers, &req).map(|s| s.to_string());

    // MCP 2026-07-28 stateless per-request version validation:
    // Reject unknown explicit protocol versions with UnsupportedProtocolVersionError (-32022)
    // (except on `initialize` / `server/discover` which perform version negotiation / discovery).
    let negotiated_ver: String = if let Some(ref v) = explicit_ver {
        if SUPPORTED_MCP_VERSIONS.contains(&v.as_str()) {
            v.clone()
        } else if matches!(req.method.as_str(), "initialize" | "server/discover") {
            LATEST_MCP_VERSION.to_string()
        } else {
            return Ok(rpc_unsupported_version_response(req.id, v));
        }
    } else {
        LATEST_MCP_VERSION.to_string()
    };

    let tp_ref = traceparent.as_deref();

    match req.method.as_str() {
        // Legacy Streamable HTTP notification acknowledgement (2025-xx clients)
        "notifications/initialized" | "notifications/cancelled" => {
            let mut resp = StatusCode::ACCEPTED.into_response();
            resp.headers_mut()
                .insert("MCP-Protocol-Version", protocol_header_value(&negotiated_ver));
            Ok(resp)
        }
        "ping" => {
            let mut resp = Json(json!({
                "jsonrpc": "2.0",
                "id": req.id.unwrap_or(Value::Null),
                "result": {},
            }))
            .into_response();
            resp.headers_mut()
                .insert("MCP-Protocol-Version", protocol_header_value(&negotiated_ver));
            Ok(resp)
        }

        // ---------------- MCP 2026-07-28 Mandatory Stateless Server Discovery ----------------
        "server/discover" => {
            let result = json!({
                "supportedVersions": SUPPORTED_MCP_VERSIONS,
                "capabilities": {
                    "tools": { "listChanged": false },
                    "resources": { "subscribe": true, "listChanged": true },
                    "prompts": { "listChanged": false },
                    "completions": {},
                    "subscriptions": {
                        "resourcesListChanged": true,
                        "resourceSubscriptions": true,
                        "toolsListChanged": false,
                        "promptsListChanged": false,
                    }
                },
                "instructions": format!(
                    "RustLaTex MCP 2026-07-28 server for project '{}'. Prefer `propose_edit` for substantive prose or translation changes so human co-authors review visual diffs; use `patch_file` for surgical syntax fixes and always verify with `compile_pdf`. Use `fetch_citation` for verified DOI/arXiv BibTeX.",
                    project.title
                ),
                "ttlMs": 300000,
                "cacheScope": "private",
            });
            Ok(rpc_ok_response(req.id, &negotiated_ver, result, tp_ref))
        }

        // ---------------- Legacy 2025-xx Handshake (Dual-Era Backward Compatibility) ----------------
        "initialize" => {
            let requested = req.params["protocolVersion"]
                .as_str()
                .or(explicit_ver.as_deref())
                .unwrap_or(LATEST_MCP_VERSION);
            let negotiated = if SUPPORTED_MCP_VERSIONS.contains(&requested) {
                requested
            } else {
                LATEST_MCP_VERSION
            };
            Ok(rpc_ok_response(
                req.id,
                negotiated,
                json!({
                    "protocolVersion": negotiated,
                    "capabilities": {
                        "tools": { "listChanged": false },
                        "resources": { "subscribe": true, "listChanged": true },
                        "prompts": { "listChanged": false },
                        "completions": {},
                    },
                    "serverInfo": {
                        "name": "rustlatex-mcp",
                        "version": env!("CARGO_PKG_VERSION"),
                        "title": "RustLaTex Collaborative LaTeX MCP Server",
                        "description": "RustLaTex AI-native collaborative LaTeX MCP server (MCP 2026-07-28 stateless + 2025-11-25 compat) with 15 annotated tools, structured outputs, live subscriptions, resources, academic prompts, and human-in-the-loop diff proposals."
                    },
                    "instructions": format!(
                        "Prefer `propose_edit` when making substantive prose or translation changes to '{}' so human co-authors can review visual diffs. Use `patch_file` for surgical syntax fixes and always verify with `compile_pdf`.",
                        project.title
                    )
                }),
                tp_ref,
            ))
        }

        // ---------------- MCP 2026-07-28 Unified Live Subscriptions Stream (SSE) ----------------
        "subscriptions/listen" => {
            let want_res_list = req.params["resourcesListChanged"].as_bool().unwrap_or(false);
            let want_tools_list = req.params["toolsListChanged"].as_bool().unwrap_or(false);
            let want_prompts_list = req.params["promptsListChanged"].as_bool().unwrap_or(false);
            let subscribed_uris: Vec<String> = req.params["resourceSubscriptions"]
                .as_array()
                .map(|arr| {
                    arr.iter()
                        .filter_map(|v| v.as_str().map(|s| s.to_string()))
                        .collect()
                })
                .unwrap_or_default();

            let sub_id = req
                .id
                .clone()
                .unwrap_or_else(|| Value::String(Uuid::new_v4().to_string()));
            let rx = state.sync.subscribe_project_events(&project_id).await;

            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "subscriptions/listen",
                &format!("{} uri(s)", subscribed_uris.len()),
                "ok",
                "Opened MCP 2026-07-28 live subscription SSE stream",
                started,
            )
            .await;

            let ack_msg = json!({
                "jsonrpc": "2.0",
                "method": "notifications/subscriptions/acknowledged",
                "params": {
                    "_meta": {
                        "io.modelcontextprotocol/subscriptionId": sub_id,
                    },
                    "notifications": {
                        "resourcesListChanged": want_res_list,
                        "resourceSubscriptions": subscribed_uris,
                        "toolsListChanged": false,
                        "promptsListChanged": false,
                    }
                }
            });
            let _ = (want_tools_list, want_prompts_list);

            let sub_set: HashSet<String> = subscribed_uris.into_iter().collect();
            let sse_stream = stream::unfold(
                (Some(ack_msg), rx, sub_id, want_res_list, sub_set),
                |(mut pending_ack, mut rx, sub_id, want_res_list, sub_set)| async move {
                    if let Some(ack) = pending_ack.take() {
                        let ev = Event::default().data(ack.to_string());
                        return Some((
                            Ok::<Event, Infallible>(ev),
                            (None, rx, sub_id, want_res_list, sub_set),
                        ));
                    }

                    loop {
                        match rx.recv().await {
                            Ok(evt) => {
                                let ev_type = evt["type"].as_str().unwrap_or("");
                                let mut out_notif: Option<Value> = None;
                                match ev_type {
                                    "file_changed" => {
                                        let path = evt["file"]["path"].as_str().unwrap_or("");
                                        let file_uri = format!("rustlatex://project/files/{}", path);
                                        if sub_set.contains(&file_uri) || sub_set.contains("rustlatex://project/summary") {
                                            let uri = if sub_set.contains(&file_uri) {
                                                file_uri
                                            } else {
                                                "rustlatex://project/summary".to_string()
                                            };
                                            out_notif = Some(json!({
                                                "jsonrpc": "2.0",
                                                "method": "notifications/resources/updated",
                                                "params": {
                                                    "uri": uri,
                                                    "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                                }
                                            }));
                                        } else if want_res_list {
                                            out_notif = Some(json!({
                                                "jsonrpc": "2.0",
                                                "method": "notifications/resources/list_changed",
                                                "params": {
                                                    "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                                }
                                            }));
                                        }
                                    }
                                    "project_restored" => {
                                        if want_res_list {
                                            out_notif = Some(json!({
                                                "jsonrpc": "2.0",
                                                "method": "notifications/resources/list_changed",
                                                "params": {
                                                    "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                                }
                                            }));
                                        } else if sub_set.contains("rustlatex://project/summary") {
                                            out_notif = Some(json!({
                                                "jsonrpc": "2.0",
                                                "method": "notifications/resources/updated",
                                                "params": {
                                                    "uri": "rustlatex://project/summary",
                                                    "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                                }
                                            }));
                                        }
                                    }
                                    "build_finished"
                                        if sub_set.contains("rustlatex://project/diagnostics") =>
                                    {
                                        out_notif = Some(json!({
                                            "jsonrpc": "2.0",
                                            "method": "notifications/resources/updated",
                                            "params": {
                                                "uri": "rustlatex://project/diagnostics",
                                                "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                            }
                                        }));
                                    }
                                    "comment_added" | "comment_updated"
                                        if sub_set.contains("rustlatex://project/comments") =>
                                    {
                                        out_notif = Some(json!({
                                            "jsonrpc": "2.0",
                                            "method": "notifications/resources/updated",
                                            "params": {
                                                "uri": "rustlatex://project/comments",
                                                "_meta": { "io.modelcontextprotocol/subscriptionId": sub_id }
                                            }
                                        }));
                                    }
                                    _ => {}
                                }
                                if let Some(msg) = out_notif {
                                    let ev = Event::default().data(msg.to_string());
                                    return Some((
                                        Ok::<Event, Infallible>(ev),
                                        (None, rx, sub_id, want_res_list, sub_set),
                                    ));
                                }
                            }
                            Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => continue,
                            Err(tokio::sync::broadcast::error::RecvError::Closed) => return None,
                        }
                    }
                },
            );

            let mut resp = Sse::new(sse_stream)
                .keep_alive(KeepAlive::new().interval(Duration::from_secs(15)))
                .into_response();
            resp.headers_mut()
                .insert("MCP-Protocol-Version", protocol_header_value(&negotiated_ver));
            Ok(resp)
        }

        // ---------------- MCP Argument Completions ----------------
        "completion/complete" => {
            let ref_type = req.params["ref"]["type"].as_str().unwrap_or("");
            let arg_name = req.params["argument"]["name"].as_str().unwrap_or("");
            let prefix = req.params["argument"]["value"]
                .as_str()
                .unwrap_or("")
                .to_lowercase();

            let mut candidates: Vec<String> = Vec::new();
            if arg_name == "file_path" || arg_name == "path" || ref_type == "ref/resource" {
                let files = state.db.list_files(&project_id)?;
                candidates.extend(files.into_iter().filter(|f| !f.is_binary).map(|f| f.path));
            } else if arg_name == "target_language" {
                candidates.extend(
                    ["English", "Vietnamese", "French", "German", "Japanese", "Chinese", "Spanish"]
                        .into_iter()
                        .map(String::from),
                );
            } else if arg_name == "venue" {
                candidates.extend(
                    ["NeurIPS", "ICML", "ICLR", "CVPR", "IEEE Transactions", "ACM", "Nature", "Master/PhD Thesis"]
                        .into_iter()
                        .map(String::from),
                );
            }

            let matched: Vec<String> = candidates
                .into_iter()
                .filter(|c| prefix.is_empty() || c.to_lowercase().contains(&prefix))
                .take(20)
                .collect();
            let total = matched.len();
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                json!({
                    "completion": {
                        "values": matched,
                        "total": total,
                        "hasMore": false,
                    }
                }),
                tp_ref,
            ))
        }

        // ---------------- MCP Resources ----------------
        "resources/list" => {
            let files = state.db.list_files(&project_id)?;
            let mut resources = vec![
                json!({
                    "uri": "rustlatex://project/summary",
                    "name": "Project Summary & Outline",
                    "description": "Metadata, revision, section outline, labels, broken refs, and word count.",
                    "mimeType": "application/json",
                    "annotations": { "audience": ["assistant", "user"], "priority": 0.9 }
                }),
                json!({
                    "uri": "rustlatex://project/diagnostics",
                    "name": "Latest Build Diagnostics",
                    "description": "Errors, warnings, plain-language hints, quick fixes, and build log.",
                    "mimeType": "application/json",
                    "annotations": { "audience": ["assistant"], "priority": 0.9 }
                }),
                json!({
                    "uri": "rustlatex://project/bibliography",
                    "name": "Project Bibliography (.bib)",
                    "description": "Combined BibTeX entries across all project .bib files.",
                    "mimeType": "application/x-bibtex",
                    "annotations": { "audience": ["assistant"], "priority": 0.7 }
                }),
                json!({
                    "uri": "rustlatex://project/comments",
                    "name": "Open Review Comments",
                    "description": "Line-anchored collaborative peer review comments.",
                    "mimeType": "application/json",
                    "annotations": { "audience": ["assistant", "user"], "priority": 0.8 }
                }),
            ];
            for f in files {
                if !f.is_binary {
                    resources.push(json!({
                        "uri": format!("rustlatex://project/files/{}", f.path),
                        "name": f.path,
                        "description": format!("LaTeX project file ({} bytes)", f.size_bytes),
                        "mimeType": f.mime_type,
                        "size": f.size_bytes,
                    }));
                }
            }
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                json!({
                    "resources": resources,
                    "ttlMs": 15000,
                    "cacheScope": "private",
                }),
                tp_ref,
            ))
        }
        "resources/templates/list" => Ok(rpc_ok_response(
            req.id,
            &negotiated_ver,
            json!({
                "resourceTemplates": [
                    {
                        "uriTemplate": "rustlatex://project/files/{path}",
                        "name": "Project Text File",
                        "description": "Read any text file in the project by relative path (e.g. main.tex, sections/intro.tex, references.bib).",
                        "mimeType": "application/x-tex"
                    }
                ],
                "ttlMs": 300000,
                "cacheScope": "private",
            }),
            tp_ref,
        )),
        "resources/read" => {
            let uri = req.params["uri"].as_str().unwrap_or("");
            let content = read_mcp_resource(&state, &project_id, uri)?;
            let trace_note = tp_ref.map(|t| format!(" (trace {})", &t[..t.len().min(16)])).unwrap_or_default();
            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "resources/read",
                uri,
                "ok",
                &format!("Read project resource{}", trace_note),
                started,
            )
            .await;
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                json!({
                    "contents": [content],
                    "ttlMs": 5000,
                    "cacheScope": "private",
                }),
                tp_ref,
            ))
        }
        // ---------------- MCP Prompts ----------------
        "prompts/list" => Ok(rpc_ok_response(
            req.id,
            &negotiated_ver,
            json!({
                "prompts": [
                    {
                        "name": "fix_latex_errors",
                        "title": "Fix LaTeX Errors",
                        "description": "Analyze latest LaTeX compilation errors and fix them surgically with patch_file + compile_pdf verification.",
                        "arguments": []
                    },
                    {
                        "name": "peer_review_manuscript",
                        "title": "Academic Peer Review",
                        "description": "Perform a rigorous academic peer review and post constructive line-anchored comments via add_review_comment.",
                        "arguments": [
                            { "name": "venue", "description": "Target venue (e.g., NeurIPS, IEEE, Thesis)", "required": false }
                        ]
                    },
                    {
                        "name": "polish_academic_writing",
                        "title": "Polish Academic Prose",
                        "description": "Improve clarity, conciseness, and academic tone while preserving all math and citations via a reviewable propose_edit diff.",
                        "arguments": [
                            { "name": "file_path", "description": "Target .tex file path (defaults to main_file)", "required": false }
                        ]
                    },
                    {
                        "name": "verify_citations_and_refs",
                        "title": "Verify Citations & Cross-Refs",
                        "description": "Audit every \\cite and \\ref across all files, fix broken labels, and fetch authentic BibTeX via fetch_citation (never hallucinate citations).",
                        "arguments": []
                    },
                    {
                        "name": "summarize_abstract",
                        "title": "Draft / Tighten Abstract",
                        "description": "Draft or tighten an academic abstract based on the manuscript outline and content.",
                        "arguments": [
                            { "name": "max_words", "description": "Maximum word count (default 180)", "required": false }
                        ]
                    },
                    {
                        "name": "translate_academic_paper",
                        "title": "Translate Academic Paper",
                        "description": "Translate a LaTeX file between languages (e.g. Vietnamese <-> English) preserving every command, equation, label, and citation via propose_edit.",
                        "arguments": [
                            { "name": "file_path", "description": "Target .tex file", "required": false },
                            { "name": "target_language", "description": "Target language (e.g. English, Vietnamese)", "required": true }
                        ]
                    }
                ],
                "ttlMs": 300000,
                "cacheScope": "public",
            }),
            tp_ref,
        )),
        "prompts/get" => {
            let name = req.params["name"].as_str().unwrap_or("");
            let args = &req.params["arguments"];
            let prompt_resp = build_mcp_prompt(&state, &project_id, name, args)?;
            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "prompts/get",
                name,
                "ok",
                "Loaded academic prompt template",
                started,
            )
            .await;
            Ok(rpc_ok_response(req.id, &negotiated_ver, prompt_resp, tp_ref))
        }
        // ---------------- MCP Tools ----------------
        "tools/list" => Ok(rpc_ok_response(
            req.id,
            &negotiated_ver,
            json!({
                "tools": mcp_tool_definitions(),
                "ttlMs": 300000,
                "cacheScope": "public",
            }),
            tp_ref,
        )),
        "tools/call" => {
            let tool_name = req.params["name"].as_str().unwrap_or("");
            let args = &req.params["arguments"];
            let (result_val, audit_summary) =
                execute_mcp_tool(&state, &project_id, &actor, tool_name, args).await?;
            let status = if result_val["isError"].as_bool().unwrap_or(false) {
                "error"
            } else {
                "ok"
            };
            let trace_note = tp_ref.map(|t| format!(" [trace:{}]", &t[..t.len().min(16)])).unwrap_or_default();
            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "tools/call",
                tool_name,
                status,
                &format!("{}{}", audit_summary, trace_note),
                started,
            )
            .await;
            Ok(rpc_ok_response(req.id, &negotiated_ver, result_val, tp_ref))
        }
        other => Ok(rpc_err_response(
            req.id,
            &negotiated_ver,
            -32601,
            format!("Unsupported MCP method '{}'", other),
        )),
    }
}

fn read_mcp_resource(state: &AppState, project_id: &str, uri: &str) -> Result<Value, ApiError> {
    if uri == "rustlatex://project/summary" {
        let project = state.db.get_project(project_id)?;
        let files = state.db.list_files(project_id)?;
        let analysis = analyze_project_structure(state, project_id)?;
        return Ok(json!({
            "uri": uri,
            "mimeType": "application/json",
            "text": serde_json::to_string_pretty(&json!({
                "project": project,
                "files": files,
                "analysis": analysis,
            })).unwrap_or_default(),
        }));
    }
    if uri == "rustlatex://project/diagnostics" {
        let latest = state.db.get_latest_build(project_id)?;
        return Ok(json!({
            "uri": uri,
            "mimeType": "application/json",
            "text": serde_json::to_string_pretty(&latest).unwrap_or_else(|_| "null".to_string()),
        }));
    }
    if uri == "rustlatex://project/bibliography" {
        let files = state.db.list_files_with_content(project_id)?;
        let combined: Vec<String> = files
            .into_iter()
            .filter(|f| !f.meta.is_binary && f.meta.path.to_ascii_lowercase().ends_with(".bib"))
            .map(|f| format!("% === {} ===\n{}", f.meta.path, String::from_utf8_lossy(&f.content)))
            .collect();
        return Ok(json!({
            "uri": uri,
            "mimeType": "application/x-bibtex",
            "text": combined.join("\n\n"),
        }));
    }
    if uri == "rustlatex://project/comments" {
        let comments = state.db.list_comments(project_id)?;
        return Ok(json!({
            "uri": uri,
            "mimeType": "application/json",
            "text": serde_json::to_string_pretty(&comments).unwrap_or_default(),
        }));
    }
    if let Some(rel_path) = uri.strip_prefix("rustlatex://project/files/") {
        let Some(f) = state.db.get_file_by_path(project_id, rel_path)? else {
            return Err(ApiError::not_found(format!("Resource file '{}' not found", rel_path)));
        };
        if f.meta.is_binary {
            return Err(ApiError::bad_request(format!("'{}' is a binary file", rel_path)));
        }
        return Ok(json!({
            "uri": uri,
            "mimeType": f.meta.mime_type,
            "text": String::from_utf8_lossy(&f.content).to_string(),
        }));
    }
    Err(ApiError::not_found(format!("Unknown MCP resource URI '{}'", uri)))
}

fn build_mcp_prompt(
    state: &AppState,
    project_id: &str,
    name: &str,
    args: &Value,
) -> Result<Value, ApiError> {
    let project = state
        .db
        .get_project(project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let target_file = args["file_path"]
        .as_str()
        .filter(|s| !s.is_empty())
        .unwrap_or(&project.main_file);

    let prompt_text = match name {
        "fix_latex_errors" => {
            let latest = state.db.get_latest_build(project_id)?;
            let diag_json = serde_json::to_string_pretty(&latest.map(|b| b.diagnostics))
                .unwrap_or_else(|_| "[]".to_string());
            format!(
                "You are an expert LaTeX engineer working on '{}'.\n\nLatest build diagnostics:\n```json\n{}\n```\n\n1. Inspect affected files with `read_file`.\n2. Fix the root causes surgically with `patch_file` (or `propose_edit` if changes are large).\n3. Run `compile_pdf` to verify zero errors remain.",
                project.title, diag_json
            )
        }
        "peer_review_manuscript" => {
            let venue = args["venue"].as_str().unwrap_or("top-tier academic conference");
            let analysis = analyze_project_structure(state, project_id)?;
            format!(
                "Act as a rigorous yet constructive peer reviewer for {}. Project: '{}' (~{} words).\nOutline:\n{}\n\nRead the sections with `read_file`, check clarity, mathematical rigor, and citations, then anchor specific actionable feedback directly on relevant lines using `add_review_comment`.",
                venue,
                project.title,
                analysis.total_words,
                serde_json::to_string_pretty(&analysis.outline).unwrap_or_default()
            )
        }
        "polish_academic_writing" => {
            let content = state
                .db
                .get_file_by_path(project_id, target_file)?
                .map(|f| String::from_utf8_lossy(&f.content).to_string())
                .unwrap_or_default();
            format!(
                "Polish the academic prose in `{}` for clarity, flow, and precision.\nSTRICT RULES: Preserve ALL LaTeX commands, equations, \\label, \\ref, and \\cite keys untouched. Submit the revised file using `propose_edit` so the human authors can review the visual diff.\n\nCurrent content of `{}`:\n```latex\n{}\n```",
                target_file, target_file, content
            )
        }
        "verify_citations_and_refs" => {
            let analysis = analyze_project_structure(state, project_id)?;
            format!(
                "Audit cross-references and citations for '{}'.\nBroken \\ref keys: {:?}\nUndefined \\cite keys: {:?}\nExisting .bib keys: {:?}\n\nNEVER invent fake BibTeX. Use `fetch_citation` with real DOIs or arXiv IDs to import authentic entries, and fix broken labels with `patch_file`.",
                project.title,
                analysis.broken_refs,
                analysis.undefined_citations,
                analysis.bib_keys
            )
        }
        "summarize_abstract" => {
            let max_words = args["max_words"].as_str().unwrap_or("180");
            let analysis = analyze_project_structure(state, project_id)?;
            format!(
                "Draft or tighten the \\begin{{abstract}} of '{}' to at most {} words based on the manuscript sections ({:?}). Submit your revision using `propose_edit` on `{}`.",
                project.title, max_words, analysis.outline.len(), project.main_file
            )
        }
        "translate_academic_paper" => {
            let lang = args["target_language"].as_str().unwrap_or("English");
            format!(
                "Translate `{}` into natural, formal academic {} while keeping EVERY LaTeX command, math environment, \\label, \\ref, and \\cite key intact. Read the file with `read_file` and submit the full translation via `propose_edit` for human review.",
                target_file, lang
            )
        }
        _ => return Err(ApiError::not_found(format!("Unknown MCP prompt '{}'", name))),
    };

    Ok(json!({
        "description": format!("RustLaTex academic prompt: {}", name),
        "messages": [
            {
                "role": "user",
                "content": {
                    "type": "text",
                    "text": prompt_text
                }
            }
        ]
    }))
}

fn mcp_tool_definitions() -> Value {
    json!([
        {
            "name": "list_files",
            "title": "List Project Files",
            "description": "List all files in the RustLaTex project along with main_file, revision, and last_good_revision.",
            "inputSchema": { "type": "object", "properties": {} },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "project": { "type": "object" },
                    "files": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["project", "files"]
            },
            "annotations": {
                "title": "List Project Files",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "read_file",
            "title": "Read Project File",
            "description": "Read a project text file by relative path. Optionally pass start_line and end_line (1-based) to read a slice cleanly.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "start_line": { "type": "integer" },
                    "end_line": { "type": "integer" }
                },
                "required": ["path"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "content": { "type": "string" },
                    "total_lines": { "type": "integer" }
                },
                "required": ["path", "content", "total_lines"]
            },
            "annotations": {
                "title": "Read Project File",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "patch_file",
            "title": "Surgically Patch File",
            "description": "Surgically patch a .tex/.bib file by replacing an exact old_text substring with new_text (auto-snapshots before writing and syncs live to all browsers).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "old_text": { "type": "string" },
                    "new_text": { "type": "string" },
                    "summary": { "type": "string" }
                },
                "required": ["path", "old_text", "new_text"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "patched": { "type": "boolean" },
                    "path": { "type": "string" },
                    "revision": { "type": "integer" },
                    "matches_found": { "type": "integer" }
                },
                "required": ["patched", "path", "revision"]
            },
            "annotations": {
                "title": "Surgically Patch File",
                "readOnlyHint": false,
                "destructiveHint": true,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "write_file",
            "title": "Write / Overwrite File",
            "description": "Create or overwrite an entire .tex/.bib file. Automatically creates a revertible snapshot first and broadcasts live to all browsers.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "content": { "type": "string" },
                    "summary": { "type": "string" }
                },
                "required": ["path", "content"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "saved": { "type": "boolean" },
                    "path": { "type": "string" },
                    "revision": { "type": "integer" }
                },
                "required": ["saved", "path", "revision"]
            },
            "annotations": {
                "title": "Write / Overwrite File",
                "readOnlyHint": false,
                "destructiveHint": true,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "propose_edit",
            "title": "Submit Human-in-the-Loop AI Diff Proposal",
            "description": "Submit a Human-in-the-Loop AI Diff Proposal for a file. Teammates see a visual green/red diff in RustLaTex and can Accept or Reject with one click.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "title": { "type": "string" },
                    "rationale": { "type": "string" },
                    "proposed_content": { "type": "string" }
                },
                "required": ["path", "title", "proposed_content"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "proposal_id": { "type": "string" },
                    "status": { "type": "string" },
                    "path": { "type": "string" },
                    "message": { "type": "string" }
                },
                "required": ["proposal_id", "status", "path"]
            },
            "annotations": {
                "title": "Submit AI Diff Proposal",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "list_proposals",
            "title": "List AI Diff Proposals",
            "description": "List AI Diff Proposals and their current human review status (pending, accepted, rejected).",
            "inputSchema": { "type": "object", "properties": {} },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "proposals": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["proposals"]
            },
            "annotations": {
                "title": "List AI Diff Proposals",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "compile_pdf",
            "title": "Compile LaTeX to PDF",
            "description": "Compile the project and return build status, duration, and clickable diagnostics with hints and quick fixes.",
            "inputSchema": { "type": "object", "properties": {} },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "status": { "type": "string" },
                    "engine": { "type": "string" },
                    "duration_ms": { "type": ["integer", "null"] },
                    "diagnostics": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["id", "status", "diagnostics"]
            },
            "annotations": {
                "title": "Compile LaTeX to PDF",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "get_diagnostics",
            "title": "Get Latest Build Diagnostics",
            "description": "Get structured diagnostics, hints, quick fixes, and raw log from the latest build.",
            "inputSchema": { "type": "object", "properties": {} },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "latest_build": { "type": ["object", "null"] }
                },
                "required": ["latest_build"]
            },
            "annotations": {
                "title": "Get Latest Build Diagnostics",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "search_project",
            "title": "Search Across All Project Files",
            "description": "Search across all text files in the project and return matching file:line snippets.",
            "inputSchema": {
                "type": "object",
                "properties": { "query": { "type": "string" } },
                "required": ["query"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "query": { "type": "string" },
                    "hits": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["query", "hits"]
            },
            "annotations": {
                "title": "Search Project",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "get_outline_and_labels",
            "title": "Analyze Outline, Labels & Citations",
            "description": "Return the full section outline, defined \\label keys, broken \\ref keys, .bib keys, undefined \\cite keys, and word count.",
            "inputSchema": { "type": "object", "properties": {} },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "outline": { "type": "array", "items": { "type": "object" } },
                    "labels": { "type": "array", "items": { "type": "string" } },
                    "broken_refs": { "type": "array", "items": { "type": "string" } },
                    "bib_keys": { "type": "array", "items": { "type": "string" } },
                    "undefined_cites": { "type": "array", "items": { "type": "string" } },
                    "total_words": { "type": "integer" }
                },
                "required": ["outline", "broken_refs", "undefined_cites", "total_words"]
            },
            "annotations": {
                "title": "Analyze Outline & Citations",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "fetch_citation",
            "title": "Fetch Verified BibTeX (DOI / arXiv)",
            "description": "Fetch verified BibTeX from Crossref (DOI) or arXiv API so you never hallucinate citations. Optionally appends directly to references.bib.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "query": { "type": "string", "description": "DOI (10.xxxx/...) or arXiv ID (e.g. 1706.03762)" },
                    "append_to_bib": { "type": "boolean" }
                },
                "required": ["query"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "key": { "type": "string" },
                    "title": { "type": "string" },
                    "year": { "type": "string" },
                    "bibtex": { "type": "string" }
                },
                "required": ["key", "bibtex"]
            },
            "annotations": {
                "title": "Fetch Verified BibTeX",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": true
            }
        },
        {
            "name": "add_review_comment",
            "title": "Add Line-Anchored Review Comment",
            "description": "Attach a collaborative peer-review comment to a specific file and line number visible live to the team.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "file_path": { "type": "string" },
                    "line_number": { "type": "integer" },
                    "body": { "type": "string" }
                },
                "required": ["file_path", "line_number", "body"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "file_path": { "type": "string" },
                    "line_number": { "type": "integer" },
                    "body": { "type": "string" }
                },
                "required": ["id", "file_path", "line_number", "body"]
            },
            "annotations": {
                "title": "Add Review Comment",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "post_team_chat",
            "title": "Post to Live Team Chat",
            "description": "Post a status update or question to the project's live Team Chat.",
            "inputSchema": {
                "type": "object",
                "properties": { "body": { "type": "string" } },
                "required": ["body"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "body": { "type": "string" }
                },
                "required": ["id", "body"]
            },
            "annotations": {
                "title": "Post Team Chat",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "create_snapshot",
            "title": "Save Version Snapshot",
            "description": "Save a named project snapshot checkpoint in Version History.",
            "inputSchema": {
                "type": "object",
                "properties": { "label": { "type": "string" } }
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "label": { "type": "string" },
                    "revision": { "type": "integer" }
                },
                "required": ["id", "label", "revision"]
            },
            "annotations": {
                "title": "Save Version Snapshot",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": false,
                "openWorldHint": false
            }
        },
        {
            "name": "restore_snapshot",
            "title": "Restore Version Snapshot",
            "description": "Restore all project files to an earlier snapshot by snapshot_id.",
            "inputSchema": {
                "type": "object",
                "properties": { "snapshot_id": { "type": "string" } },
                "required": ["snapshot_id"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "restored": { "type": "boolean" },
                    "revision": { "type": "integer" }
                },
                "required": ["restored", "revision"]
            },
            "annotations": {
                "title": "Restore Version Snapshot",
                "readOnlyHint": false,
                "destructiveHint": true,
                "idempotentHint": true,
                "openWorldHint": false
            }
        }
    ])
}

async fn execute_mcp_tool(
    state: &AppState,
    project_id: &str,
    actor: &McpActor,
    tool_name: &str,
    args: &Value,
) -> Result<(Value, String), ApiError> {
    match tool_name {
        "list_files" => {
            let project = state.db.get_project(project_id)?;
            let files = state.db.list_files(project_id)?;
            let count = files.len();
            let structured = json!({ "project": project, "files": files });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&structured).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/summary", "Project Summary")),
                    false,
                ),
                format!("Listed {} files", count),
            ))
        }
        "read_file" => {
            let Some(path) = args["path"].as_str() else {
                return Ok((tool_text_result("Missing 'path'".to_string(), true), "Missing path".to_string()));
            };
            match state.db.get_file_by_path(project_id, path)? {
                Some(f) if !f.meta.is_binary => {
                    let full = String::from_utf8_lossy(&f.content).to_string();
                    let total_lines = full.lines().count();
                    let start = args["start_line"].as_u64().map(|n| n.max(1) as usize);
                    let end = args["end_line"].as_u64().map(|n| n.max(1) as usize);
                    let out = if start.is_some() || end.is_some() {
                        let lines: Vec<&str> = full.lines().collect();
                        let s = start.unwrap_or(1).saturating_sub(1).min(lines.len());
                        let e = end.unwrap_or(lines.len()).min(lines.len());
                        lines[s..e]
                            .iter()
                            .enumerate()
                            .map(|(i, l)| format!("{}: {}", s + i + 1, l))
                            .collect::<Vec<_>>()
                            .join("\n")
                    } else {
                        full
                    };
                    let file_uri = format!("rustlatex://project/files/{}", f.meta.path);
                    let structured = json!({
                        "path": f.meta.path,
                        "content": out,
                        "total_lines": total_lines,
                    });
                    Ok((
                        tool_structured_result(out, structured, Some((&file_uri, &f.meta.path)), false),
                        format!("Read {}", path),
                    ))
                }
                Some(_) => Ok((tool_text_result(format!("'{}' is binary", path), true), format!("Binary {}", path))),
                None => Ok((tool_text_result(format!("File '{}' not found", path), true), format!("Not found {}", path))),
            }
        }
        "patch_file" => {
            if !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot patch files".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            let Some(raw_path) = args["path"].as_str() else {
                return Ok((tool_text_result("Missing 'path'".to_string(), true), "Missing path".to_string()));
            };
            let Some(old_text) = args["old_text"].as_str() else {
                return Ok((tool_text_result("Missing 'old_text'".to_string(), true), "Missing old_text".to_string()));
            };
            let Some(new_text) = args["new_text"].as_str() else {
                return Ok((tool_text_result("Missing 'new_text'".to_string(), true), "Missing new_text".to_string()));
            };
            let norm = normalize_project_path(raw_path)?;
            let Some(existing) = state.db.get_file_by_path(project_id, &norm)? else {
                return Ok((tool_text_result(format!("File '{}' not found", norm), true), "File not found".to_string()));
            };
            let cur = String::from_utf8_lossy(&existing.content).to_string();
            let count = cur.matches(old_text).count();
            if count == 0 {
                return Ok((
                    tool_text_result("Patch failed: 'old_text' not found in file".to_string(), true),
                    format!("Patch miss on {}", norm),
                ));
            }
            let updated = cur.replacen(old_text, new_text, 1);
            let summary = args["summary"].as_str().unwrap_or("Before MCP patch_file");
            let _ = state.db.create_snapshot(project_id, summary, &actor.name);
            let (_, mime) = detect_file_type(&norm, updated.as_bytes());
            let (entry, rev) = state.db.upsert_file(
                project_id,
                &norm,
                updated.into_bytes(),
                false,
                &mime,
                actor.member.as_ref().map(|m| m.id.as_str()),
            )?;
            state.sync.invalidate_file(project_id, &entry.id).await;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({
                        "type": "file_changed",
                        "action": "upsert",
                        "file": entry,
                        "revision": rev,
                    }),
                )
                .await;
            let file_uri = format!("rustlatex://project/files/{}", norm);
            let structured = json!({
                "patched": true,
                "path": norm,
                "revision": rev,
                "matches_found": count,
            });
            Ok((
                tool_structured_result(
                    structured.to_string(),
                    structured,
                    Some((&file_uri, &norm)),
                    false,
                ),
                format!("Patched {} (rev #{})", norm, rev),
            ))
        }
        "write_file" => {
            if !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot write files".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            let Some(raw_path) = args["path"].as_str() else {
                return Ok((tool_text_result("Missing 'path'".to_string(), true), "Missing path".to_string()));
            };
            let Some(content) = args["content"].as_str() else {
                return Ok((tool_text_result("Missing 'content'".to_string(), true), "Missing content".to_string()));
            };
            let norm = normalize_project_path(raw_path)?;
            let summary = args["summary"].as_str().unwrap_or("Before MCP write_file");
            let _ = state.db.create_snapshot(project_id, summary, &actor.name);
            let (_, mime) = detect_file_type(&norm, content.as_bytes());
            let (entry, rev) = state.db.upsert_file(
                project_id,
                &norm,
                content.as_bytes().to_vec(),
                false,
                &mime,
                actor.member.as_ref().map(|m| m.id.as_str()),
            )?;
            state.sync.invalidate_file(project_id, &entry.id).await;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({
                        "type": "file_changed",
                        "action": "upsert",
                        "file": entry,
                        "revision": rev,
                    }),
                )
                .await;
            let file_uri = format!("rustlatex://project/files/{}", norm);
            let structured = json!({ "saved": true, "path": norm, "revision": rev });
            Ok((
                tool_structured_result(
                    structured.to_string(),
                    structured,
                    Some((&file_uri, &norm)),
                    false,
                ),
                format!("Wrote {} (rev #{})", norm, rev),
            ))
        }
        "propose_edit" => {
            let Some(raw_path) = args["path"].as_str() else {
                return Ok((tool_text_result("Missing 'path'".to_string(), true), "Missing path".to_string()));
            };
            let Some(proposed) = args["proposed_content"].as_str() else {
                return Ok((tool_text_result("Missing 'proposed_content'".to_string(), true), "Missing content".to_string()));
            };
            let norm = normalize_project_path(raw_path)?;
            let project = state
                .db
                .get_project(project_id)?
                .ok_or_else(|| ApiError::not_found("Project not found"))?;
            let title = args["title"].as_str().unwrap_or("AI Proposed Edit");
            let rationale = args["rationale"].as_str().unwrap_or("");
            let prop = state.db.create_ai_proposal(
                project_id,
                &norm,
                title,
                rationale,
                &actor.name,
                project.revision,
                proposed,
            )?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({
                        "type": "proposal_created",
                        "proposal": prop,
                    }),
                )
                .await;
            let file_uri = format!("rustlatex://project/files/{}", norm);
            let structured = json!({
                "proposal_id": prop.id,
                "status": "pending",
                "path": norm,
                "message": "Submitted for human diff review in RustLaTex UI."
            });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&structured).unwrap_or_default(),
                    structured,
                    Some((&file_uri, &norm)),
                    false,
                ),
                format!("Proposed edit on {}: {}", norm, title),
            ))
        }
        "list_proposals" => {
            let list = state.db.list_ai_proposals(project_id)?;
            let count = list.len();
            let structured = json!({ "proposals": list });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&list).unwrap_or_default(),
                    structured,
                    None,
                    false,
                ),
                format!("Listed {} proposals", count),
            ))
        }
        "compile_pdf" => {
            let project = state
                .db
                .get_project(project_id)?
                .ok_or_else(|| ApiError::not_found("Project not found"))?;
            let files = state.db.list_files_with_content(project_id)?;
            let map: HashMap<String, Vec<u8>> =
                files.into_iter().map(|f| (f.meta.path, f.content)).collect();
            let build_row =
                state
                    .db
                    .create_build(project_id, project.revision, "builtin", Some(&actor.name))?;
            let t0 = Instant::now();
            let out = compile_latex_builtin(&map, &project.main_file);
            let ms = t0.elapsed().as_millis() as i64;
            let finished = state.db.finish_build(
                &build_row.id,
                project_id,
                project.revision,
                "builtin",
                out.succeeded,
                out.pdf.as_deref(),
                &out.log,
                &out.diagnostics,
                ms,
            )?;
            let updated_proj = state.db.get_project(project_id)?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({
                        "type": "build_finished",
                        "build": finished,
                        "project": updated_proj,
                    }),
                )
                .await;
            let structured = serde_json::to_value(&finished).unwrap_or_else(|_| json!({}));
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&finished).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/diagnostics", "Latest Build Diagnostics")),
                    !out.succeeded,
                ),
                format!(
                    "Compiled ({}, {}ms)",
                    if out.succeeded { "succeeded" } else { "failed" },
                    ms
                ),
            ))
        }
        "get_diagnostics" => {
            let latest = state.db.get_latest_build(project_id)?;
            let structured = json!({ "latest_build": latest });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&latest).unwrap_or_else(|_| "null".to_string()),
                    structured,
                    Some(("rustlatex://project/diagnostics", "Latest Build Diagnostics")),
                    false,
                ),
                "Read latest build diagnostics".to_string(),
            ))
        }
        "search_project" => {
            let q = args["query"].as_str().unwrap_or("");
            let hits = run_project_search(state, project_id, q, false)?;
            let n = hits.len();
            let structured = json!({ "query": q, "hits": hits });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&hits).unwrap_or_default(),
                    structured,
                    None,
                    false,
                ),
                format!("Searched '{}' ({} hits)", q, n),
            ))
        }
        "get_outline_and_labels" => {
            let analysis = analyze_project_structure(state, project_id)?;
            let secs = analysis.outline.len();
            let structured = serde_json::to_value(&analysis).unwrap_or_else(|_| json!({}));
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&analysis).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/summary", "Project Summary & Outline")),
                    false,
                ),
                format!("Analyzed outline ({} sections)", secs),
            ))
        }
        "fetch_citation" => {
            let q = args["query"].as_str().unwrap_or("").trim();
            if q.is_empty() {
                return Ok((tool_text_result("Missing 'query'".to_string(), true), "Missing query".to_string()));
            }
            let append = args["append_to_bib"].as_bool().unwrap_or(false);
            if append && !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot modify .bib".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            let client = reqwest::Client::builder()
                .timeout(Duration::from_secs(8))
                .user_agent(format!("RustLaTex/{}", env!("CARGO_PKG_VERSION")))
                .build()
                .map_err(|e| ApiError::internal(format!("HTTP error: {e}")))?;

            let res = if let Some(cap) = RE_ARXIV_ID.captures(q) {
                let id = cap[1].to_string();
                let resp = client
                    .get(format!("https://export.arxiv.org/api/query?id_list={}", id))
                    .send()
                    .await
                    .map_err(|e| ApiError::bad_request(format!("arXiv error: {e}")))?;
                let xml = resp.text().await.unwrap_or_default();
                parse_arxiv_atom(&id, &xml)
            } else if let Some(cap) = RE_DOI_ID.captures(q) {
                let doi = cap[1].trim_end_matches(&['.', ',', ';'][..]).to_string();
                let resp = client
                    .get(format!("https://api.crossref.org/works/{}", doi))
                    .send()
                    .await
                    .map_err(|e| ApiError::bad_request(format!("Crossref error: {e}")))?;
                let data: Value = resp.json().await.unwrap_or(Value::Null);
                parse_crossref_json(&doi, &data)
            } else {
                Err(ApiError::bad_request("Provide a valid DOI or arXiv ID"))
            };

            match res {
                Ok(cite) => {
                    if append {
                        let files = state.db.list_files(project_id)?;
                        let bib_path = files
                            .iter()
                            .find(|f| !f.is_binary && f.path.to_ascii_lowercase().ends_with(".bib"))
                            .map(|f| f.path.clone())
                            .unwrap_or_else(|| "references.bib".to_string());
                        let existing = state
                            .db
                            .get_file_by_path(project_id, &bib_path)?
                            .map(|r| String::from_utf8_lossy(&r.content).to_string())
                            .unwrap_or_default();
                        let updated = format!("{}\n\n{}\n", existing.trim_end(), cite.bibtex);
                        let (entry, rev) = state.db.upsert_file(
                            project_id,
                            &bib_path,
                            updated.into_bytes(),
                            false,
                            "application/x-bibtex",
                            None,
                        )?;
                        state.sync.invalidate_file(project_id, &entry.id).await;
                        state
                            .sync
                            .broadcast_project_event(
                                project_id,
                                json!({ "type": "file_changed", "action": "upsert", "file": entry, "revision": rev }),
                            )
                            .await;
                    }
                    let key = cite.key.clone();
                    let structured = serde_json::to_value(&cite).unwrap_or_else(|_| json!({}));
                    Ok((
                        tool_structured_result(
                            serde_json::to_string_pretty(&cite).unwrap_or_default(),
                            structured,
                            Some(("rustlatex://project/bibliography", "Project Bibliography")),
                            false,
                        ),
                        format!("Fetched citation @{}", key),
                    ))
                }
                Err(e) => Ok((tool_text_result(e.message, true), "Citation fetch failed".to_string())),
            }
        }
        "add_review_comment" => {
            let file_path = args["file_path"].as_str().unwrap_or("main.tex");
            let line = args["line_number"].as_i64().unwrap_or(1).max(1);
            let body = args["body"].as_str().unwrap_or("").trim();
            if body.is_empty() {
                return Ok((tool_text_result("Comment body cannot be empty".to_string(), true), "Empty comment".to_string()));
            }
            let pseudo_member = actor.member.clone().unwrap_or(Member {
                id: "mcp-agent".to_string(),
                project_id: project_id.to_string(),
                display_name: actor.name.clone(),
                role: "editor".to_string(),
                color: "#8b5cf6".to_string(),
                revoked_at: None,
                created_at: String::new(),
            });
            let comment = state
                .db
                .create_comment(project_id, file_path, line, &pseudo_member, body)?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({ "type": "comment_added", "comment": comment }),
                )
                .await;
            let structured = serde_json::to_value(&comment).unwrap_or_else(|_| json!({}));
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&comment).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/comments", "Open Review Comments")),
                    false,
                ),
                format!("Commented on {}:{}", file_path, line),
            ))
        }
        "post_team_chat" => {
            let body = args["body"].as_str().unwrap_or("").trim();
            if body.is_empty() {
                return Ok((tool_text_result("Chat body cannot be empty".to_string(), true), "Empty chat".to_string()));
            }
            let pseudo_member = actor.member.clone().unwrap_or(Member {
                id: "mcp-agent".to_string(),
                project_id: project_id.to_string(),
                display_name: actor.name.clone(),
                role: "editor".to_string(),
                color: "#8b5cf6".to_string(),
                revoked_at: None,
                created_at: String::new(),
            });
            let msg = state.db.create_chat_message(project_id, &pseudo_member, body)?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({ "type": "chat_message", "message": msg }),
                )
                .await;
            let structured = serde_json::to_value(&msg).unwrap_or_else(|_| json!({}));
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&msg).unwrap_or_default(),
                    structured,
                    None,
                    false,
                ),
                "Posted to team chat".to_string(),
            ))
        }
        "create_snapshot" => {
            if !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot create snapshots".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            let label = args["label"].as_str().unwrap_or("MCP Checkpoint");
            let snap = state.db.create_snapshot(project_id, label, &actor.name)?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({ "type": "snapshot_created", "snapshot": snap }),
                )
                .await;
            let structured = serde_json::to_value(&snap).unwrap_or_else(|_| json!({}));
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&snap).unwrap_or_default(),
                    structured,
                    None,
                    false,
                ),
                format!("Saved snapshot '{}'", snap.label),
            ))
        }
        "restore_snapshot" => {
            if !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot restore snapshots".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            let Some(sid) = args["snapshot_id"].as_str() else {
                return Ok((tool_text_result("Missing 'snapshot_id'".to_string(), true), "Missing snapshot_id".to_string()));
            };
            let Some(rev) = state.db.restore_snapshot(project_id, sid, "mcp-agent")? else {
                return Ok((tool_text_result("Snapshot not found".to_string(), true), "Snapshot not found".to_string()));
            };
            state.sync.invalidate_project_docs(project_id).await;
            let files = state.db.list_files(project_id)?;
            state
                .sync
                .broadcast_project_event(
                    project_id,
                    json!({
                        "type": "project_restored",
                        "snapshot_id": sid,
                        "revision": rev,
                        "files": files,
                        "restored_by": actor.name,
                    }),
                )
                .await;
            let structured = json!({ "restored": true, "revision": rev });
            Ok((
                tool_structured_result(structured.to_string(), structured, None, false),
                format!("Restored snapshot {}", sid),
            ))
        }
        other => Ok((
            tool_text_result(format!("Unknown MCP tool '{}'", other), true),
            format!("Unknown tool {}", other),
        )),
    }
}
