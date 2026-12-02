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
    sync::{Arc, LazyLock},
    time::{Duration, Instant},
};
use tokio::sync::Mutex as AsyncMutex;
use uuid::Uuid;

use crate::{
    AppState,
    auth::{
        ApiError, extract_bearer, require_project_editor, require_project_member,
        require_project_owner,
    },
    bibtex::{
        append_bibtex_entry_to_project, parse_arxiv_atom, parse_crossref_json, query_openalex,
    },
    build::{resolve_engine, run_isolated_compile},
    db::{Member, now_iso},
    export::{analyze_manuscript_readiness, build_arxiv_package, readiness_summary_json},
    files::{MAX_SINGLE_FILE_BYTES, detect_file_type, normalize_project_path},
    shared_http_client,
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

fn strip_tex_comment(line: &str) -> &str {
    let bytes = line.as_bytes();
    for (idx, &b) in bytes.iter().enumerate() {
        if b == b'%' {
            let mut bs = 0usize;
            let mut j = idx;
            while j > 0 && bytes[j - 1] == b'\\' {
                bs += 1;
                j -= 1;
            }
            if bs.is_multiple_of(2) {
                return &line[..idx];
            }
        }
    }
    line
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
            let active = strip_tex_comment(raw);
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
    if req.proposed_content.len() > MAX_SINGLE_FILE_BYTES {
        return Err(ApiError::bad_request(
            "Proposed content exceeds 10 MiB maximum file size",
        ));
    }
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

// ---------------- MCP 2026-07-28 Official Tasks Extension (io.modelcontextprotocol/tasks) ----------------

#[derive(Debug, Clone, Serialize)]
pub struct McpTaskRecord {
    pub task_id: String,
    pub project_id: String,
    pub tool_name: String,
    /// Standard MCP 2026-07-28 lifecycle: working | input_required | completed | failed | cancelled
    pub status: String,
    pub status_message: Option<String>,
    pub created_at: String,
    pub last_updated_at: String,
    pub ttl_ms: u64,
    pub poll_interval_ms: u64,
    pub result: Option<Value>,
    pub error: Option<Value>,
    pub input_requests: Option<Value>,
    pub linked_proposal_id: Option<String>,
}

impl McpTaskRecord {
    pub fn to_wire_summary(&self) -> Value {
        let mut obj = json!({
            "taskId": self.task_id,
            "status": self.status,
            "createdAt": self.created_at,
            "lastUpdatedAt": self.last_updated_at,
            "ttlMs": self.ttl_ms,
            "pollIntervalMs": self.poll_interval_ms,
        });
        if let Some(ref msg) = self.status_message {
            obj["statusMessage"] = Value::String(msg.clone());
        }
        obj
    }

    pub fn to_get_response(&self) -> Value {
        let mut obj = self.to_wire_summary();
        if self.status == "input_required"
            && let Some(ref reqs) = self.input_requests
        {
            obj["inputRequests"] = reqs.clone();
        }
        if self.status == "completed"
            && let Some(ref res) = self.result
        {
            obj["result"] = res.clone();
        }
        if self.status == "failed"
            && let Some(ref err) = self.error
        {
            obj["error"] = err.clone();
        }
        obj
    }
}

#[derive(Clone, Default)]
pub struct McpTaskStore {
    inner: Arc<AsyncMutex<HashMap<String, McpTaskRecord>>>,
}

impl McpTaskStore {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn create(&self, record: McpTaskRecord) -> McpTaskRecord {
        let mut map = self.inner.lock().await;
        // Evict oldest finished tasks if map grows large
        if map.len() > 256 {
            let remove_keys: Vec<String> = map
                .iter()
                .filter(|(_, v)| matches!(v.status.as_str(), "completed" | "failed" | "cancelled"))
                .take(64)
                .map(|(k, _)| k.clone())
                .collect();
            for k in remove_keys {
                map.remove(&k);
            }
        }
        map.insert(record.task_id.clone(), record.clone());
        record
    }

    pub async fn get(&self, project_id: &str, task_id: &str) -> Option<McpTaskRecord> {
        let map = self.inner.lock().await;
        map.get(task_id)
            .filter(|r| r.project_id == project_id)
            .cloned()
    }

    pub async fn complete(&self, task_id: &str, result: Value, message: impl Into<String>) {
        let mut map = self.inner.lock().await;
        if let Some(rec) = map.get_mut(task_id) {
            if rec.status == "cancelled" {
                return;
            }
            rec.status = "completed".to_string();
            rec.status_message = Some(message.into());
            rec.result = Some(result);
            rec.input_requests = None;
            rec.last_updated_at = now_iso();
        }
    }

    pub async fn fail(&self, task_id: &str, message: impl Into<String>) {
        let mut map = self.inner.lock().await;
        if let Some(rec) = map.get_mut(task_id) {
            if rec.status == "cancelled" {
                return;
            }
            let msg = message.into();
            rec.status = "failed".to_string();
            rec.status_message = Some(msg.clone());
            rec.error = Some(json!({ "code": -32000, "message": msg }));
            rec.input_requests = None;
            rec.last_updated_at = now_iso();
        }
    }

    pub async fn cancel(&self, project_id: &str, task_id: &str) -> Option<McpTaskRecord> {
        let mut map = self.inner.lock().await;
        let rec = map.get_mut(task_id)?;
        if rec.project_id != project_id {
            return None;
        }
        if !matches!(rec.status.as_str(), "completed" | "failed" | "cancelled") {
            rec.status = "cancelled".to_string();
            rec.status_message = Some("Cancelled by MCP client".to_string());
            rec.input_requests = None;
            rec.last_updated_at = now_iso();
        }
        Some(rec.clone())
    }
}

fn client_supports_tasks(req: &JsonRpcRequest) -> bool {
    let check = |meta: &Value| {
        meta.get("io.modelcontextprotocol/clientCapabilities")
            .and_then(|c| c.get("extensions"))
            .and_then(|e| e.get("io.modelcontextprotocol/tasks"))
            .is_some()
    };
    req.params.get("_meta").map(check).unwrap_or(false)
        || req.meta.as_ref().map(check).unwrap_or(false)
}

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
/// Supports `server/discover`, `subscriptions/listen` (SSE), `completion/complete`, 18 Annotated Tools
/// with `outputSchema` & `structuredContent`, 5+ Resources, and 7 Academic Prompts.
pub async fn mcp_method_not_allowed() -> Response {
    let mut resp = (
        StatusCode::METHOD_NOT_ALLOWED,
        Json(json!({
            "error": "method_not_allowed",
            "message": "Use HTTP POST with JSON-RPC 2.0 on /api/projects/{project_id}/mcp (including subscriptions/listen for SSE)."
        })),
    )
        .into_response();
    resp.headers_mut()
        .insert("Allow", HeaderValue::from_static("POST"));
    resp.headers_mut().insert(
        "MCP-Protocol-Version",
        HeaderValue::from_static(LATEST_MCP_VERSION),
    );
    resp
}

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
        // JSON-RPC / Streamable HTTP notifications (2025-xx and 2026-07-28 clients)
        m if m.starts_with("notifications/") => {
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
                    },
                    "extensions": {
                        "io.modelcontextprotocol/tasks": {
                            "version": "2026-07-28",
                            "methods": ["tasks/get", "tasks/update", "tasks/cancel"],
                            "mrtrInputRequired": true,
                        }
                    }
                },
                "instructions": format!(
                    "RustLaTex MCP 2026-07-28 server (v{}) for project '{}'. Supports 18 annotated tools, OpenAlex literature search (`search_literature`), publication readiness audit (`audit_manuscript_readiness`), arXiv packager (`export_arxiv_package`), live `subscriptions/listen` SSE, and `io.modelcontextprotocol/tasks` (including `input_required` human diff approval). Prefer `propose_edit` for substantive prose changes and verify fixes with `compile_pdf`.",
                    env!("CARGO_PKG_VERSION"),
                    project.title
                ),
                "ttlMs": 300000,
                "cacheScope": "private",
            });
            Ok(rpc_ok_response(req.id, &negotiated_ver, result, tp_ref))
        }

        // ---------------- MCP 2026-07-28 Official Tasks Extension (SEP-2663) ----------------
        "tasks/get" => {
            let task_id = req.params["taskId"].as_str().unwrap_or("").trim();
            if task_id.is_empty() {
                return Ok(rpc_err_response(req.id, &negotiated_ver, -32602, "Missing 'taskId'"));
            }
            let Some(mut task) = state.tasks.get(&project_id, task_id).await else {
                return Ok(rpc_err_response(
                    req.id,
                    &negotiated_ver,
                    -32004,
                    format!("Task '{}' not found", task_id),
                ));
            };
            // Sync live human approval status if this task is waiting on an AI Diff Proposal!
            if task.status == "input_required"
                && let Some(ref pid) = task.linked_proposal_id
                && let Ok(Some(prop)) = state.db.get_ai_proposal(&project_id, pid)
                && prop.status != "pending"
            {
                let structured = json!({
                    "proposal_id": prop.id,
                    "status": prop.status,
                    "path": prop.file_path,
                    "resolved_by": prop.resolved_by,
                    "message": format!("Human reviewer {} the AI proposal.", prop.status),
                });
                let tool_res = tool_structured_result(
                    serde_json::to_string_pretty(&structured).unwrap_or_default(),
                    structured,
                    Some((&format!("rustlatex://project/files/{}", prop.file_path), &prop.file_path)),
                    false,
                );
                state
                    .tasks
                    .complete(task_id, tool_res.clone(), format!("Proposal {}", prop.status))
                    .await;
                task.status = "completed".to_string();
                task.status_message = Some(format!("Proposal {}", prop.status));
                task.result = Some(tool_res);
                task.input_requests = None;
            }
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                task.to_get_response(),
                tp_ref,
            ))
        }
        "tasks/update" => {
            let task_id = req.params["taskId"].as_str().unwrap_or("").trim();
            if task_id.is_empty() {
                return Ok(rpc_err_response(req.id, &negotiated_ver, -32602, "Missing 'taskId'"));
            }
            let Some(task) = state.tasks.get(&project_id, task_id).await else {
                return Ok(rpc_err_response(
                    req.id,
                    &negotiated_ver,
                    -32004,
                    format!("Task '{}' not found", task_id),
                ));
            };
            if task.status != "input_required" {
                return Ok(rpc_err_response(
                    req.id,
                    &negotiated_ver,
                    -32602,
                    format!("Task '{}' is in state '{}', not 'input_required'", task_id, task.status),
                ));
            }
            // Extract MRTR decision from inputResponses.<key>.action or .content.decision
            let responses = &req.params["inputResponses"];
            let mut decision = "reject".to_string();
            if let Some(obj) = responses.as_object() {
                for (_, val) in obj {
                    if let Some(act) = val["action"].as_str() {
                        if act == "accept" {
                            decision = val["content"]["decision"]
                                .as_str()
                                .unwrap_or("accept")
                                .to_ascii_lowercase();
                        } else {
                            decision = "reject".to_string();
                        }
                        break;
                    }
                }
            }
            if let Some(ref pid) = task.linked_proposal_id {
                let existing_prop = state.db.get_ai_proposal(&project_id, pid)?;
                let file_path = existing_prop
                    .as_ref()
                    .map(|p| p.file_path.clone())
                    .unwrap_or_default();
                let (final_status, resolved_by, msg) = match existing_prop {
                    Some(prop) if prop.status != "pending" => (
                        prop.status.clone(),
                        prop.resolved_by.unwrap_or_else(|| actor.name.clone()),
                        format!("Proposal already {} by human reviewer.", prop.status),
                    ),
                    Some(prop) => {
                        if decision == "accept" {
                            if !actor.can_write {
                                return Ok(rpc_err_response(
                                    req.id,
                                    &negotiated_ver,
                                    -32003,
                                    "Read-only token cannot accept a proposal via tasks/update",
                                ));
                            }
                            let _ = state.db.create_snapshot(
                                &project_id,
                                &format!("Before accepting AI edit (MCP task): {}", prop.title),
                                &actor.name,
                            );
                            let (_, mime) =
                                detect_file_type(&prop.file_path, prop.proposed_content.as_bytes());
                            let (file, rev) = state.db.upsert_file(
                                &project_id,
                                &prop.file_path,
                                prop.proposed_content.into_bytes(),
                                false,
                                &mime,
                                actor.member.as_ref().map(|m| m.id.as_str()),
                            )?;
                            state.sync.invalidate_file(&project_id, &file.id).await;
                            let resolved_prop = state.db.resolve_ai_proposal(
                                &project_id,
                                pid,
                                "accepted",
                                &actor.name,
                            )?;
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
                            if let Some(updated_prop) = resolved_prop {
                                state
                                    .sync
                                    .broadcast_project_event(
                                        &project_id,
                                        json!({
                                            "type": "proposal_updated",
                                            "proposal": updated_prop,
                                        }),
                                    )
                                    .await;
                            }
                            (
                                "accepted".to_string(),
                                actor.name.clone(),
                                "Proposal accepted via MCP tasks/update (MRTR).".to_string(),
                            )
                        } else {
                            if let Some(updated_prop) = state.db.resolve_ai_proposal(
                                &project_id,
                                pid,
                                "rejected",
                                &actor.name,
                            )? {
                                state
                                    .sync
                                    .broadcast_project_event(
                                        &project_id,
                                        json!({
                                            "type": "proposal_updated",
                                            "proposal": updated_prop,
                                        }),
                                    )
                                    .await;
                            }
                            (
                                "rejected".to_string(),
                                actor.name.clone(),
                                "Proposal rejected via MCP tasks/update (MRTR).".to_string(),
                            )
                        }
                    }
                    None => (
                        if decision == "accept" { "accepted" } else { "rejected" }.to_string(),
                        actor.name.clone(),
                        "Proposal resolved via MCP tasks/update (MRTR).".to_string(),
                    ),
                };
                let structured = json!({
                    "proposal_id": pid,
                    "status": final_status,
                    "path": file_path,
                    "resolved_by": resolved_by,
                    "message": msg,
                });
                let file_uri = (!file_path.is_empty())
                    .then(|| format!("rustlatex://project/files/{}", file_path));
                let tool_res = tool_structured_result(
                    serde_json::to_string_pretty(&structured).unwrap_or_default(),
                    structured,
                    file_uri.as_deref().map(|u| (u, file_path.as_str())),
                    false,
                );
                state
                    .tasks
                    .complete(task_id, tool_res, format!("Proposal {}", final_status))
                    .await;
            }
            let Some(updated) = state.tasks.get(&project_id, task_id).await else {
                return Ok(rpc_err_response(
                    req.id,
                    &negotiated_ver,
                    -32004,
                    format!("Task '{}' not found", task_id),
                ));
            };
            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "tasks/update",
                task_id,
                "ok",
                &format!("Resumed input_required task ({})", decision),
                started,
            )
            .await;
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                updated.to_get_response(),
                tp_ref,
            ))
        }
        "tasks/cancel" => {
            let task_id = req.params["taskId"].as_str().unwrap_or("").trim();
            if task_id.is_empty() {
                return Ok(rpc_err_response(req.id, &negotiated_ver, -32602, "Missing 'taskId'"));
            }
            let Some(cancelled) = state.tasks.cancel(&project_id, task_id).await else {
                return Ok(rpc_err_response(
                    req.id,
                    &negotiated_ver,
                    -32004,
                    format!("Task '{}' not found", task_id),
                ));
            };
            log_and_broadcast_audit(
                &state,
                &project_id,
                &actor.name,
                "tasks/cancel",
                task_id,
                "ok",
                "Cancelled MCP task",
                started,
            )
            .await;
            Ok(rpc_ok_response(
                req.id,
                &negotiated_ver,
                cancelled.to_wire_summary(),
                tp_ref,
            ))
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
                        "extensions": {
                            "io.modelcontextprotocol/tasks": {
                                "version": "2026-07-28",
                                "methods": ["tasks/get", "tasks/update", "tasks/cancel"],
                                "mrtrInputRequired": true,
                            }
                        }
                    },
                    "serverInfo": {
                        "name": "rustlatex-mcp",
                        "version": env!("CARGO_PKG_VERSION"),
                        "title": "RustLaTex Collaborative LaTeX MCP Server",
                        "description": "RustLaTex AI-native collaborative LaTeX MCP server (MCP 2026-07-28 stateless + 2025-11-25 compat) with 18 annotated tools, official io.modelcontextprotocol/tasks MRTR, structured outputs, live SSE subscriptions, resources, academic prompts, and human-in-the-loop diff proposals."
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
                                        let path = evt["file"]["path"]
                                            .as_str()
                                            .or_else(|| evt["path"].as_str())
                                            .unwrap_or("");
                                        let old_path = evt["old_path"].as_str().unwrap_or("");
                                        let file_uri = format!("rustlatex://project/files/{}", path);
                                        let old_uri = (!old_path.is_empty())
                                            .then(|| format!("rustlatex://project/files/{}", old_path));
                                        let matched_uri = if !path.is_empty() && sub_set.contains(&file_uri) {
                                            Some(file_uri)
                                        } else if let Some(ou) = old_uri.filter(|u| sub_set.contains(u)) {
                                            Some(ou)
                                        } else if sub_set.contains("rustlatex://project/summary") {
                                            Some("rustlatex://project/summary".to_string())
                                        } else {
                                            None
                                        };
                                        if let Some(uri) = matched_uri {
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
                json!({
                    "uri": "rustlatex://project/readiness",
                    "name": "Publication & arXiv Readiness Report",
                    "description": "Live 0-100 submission readiness score, venue page limits, broken refs/cites, unused BibTeX, missing figures, and TODO leak audit.",
                    "mimeType": "application/json",
                    "annotations": { "audience": ["assistant", "user"], "priority": 0.85 }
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
            let content = match read_mcp_resource(&state, &project_id, uri) {
                Ok(c) => c,
                Err(e) => {
                    let code = if e.status == StatusCode::NOT_FOUND { -32002 } else { -32602 };
                    return Ok(rpc_err_response(req.id, &negotiated_ver, code, e.message));
                }
            };
            let trace_note = tp_ref
                .map(|t| format!(" (trace {})", t.chars().take(16).collect::<String>()))
                .unwrap_or_default();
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
            MCP_PROMPTS_LIST_RESULT.clone(),
            tp_ref,
        )),
        "prompts/get" => {
            let name = req.params["name"].as_str().unwrap_or("");
            let args = &req.params["arguments"];
            let prompt_resp = match build_mcp_prompt(&state, &project_id, name, args) {
                Ok(p) => p,
                Err(e) => {
                    return Ok(rpc_err_response(req.id, &negotiated_ver, -32602, e.message));
                }
            };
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
            MCP_TOOLS_LIST_RESULT.clone(),
            tp_ref,
        )),
        "tools/call" => {
            let tool_name = req.params["name"].as_str().unwrap_or("");
            let args = &req.params["arguments"];
            let supports_tasks = client_supports_tasks(&req) || req.params.get("task").is_some();

            // MCP 2026-07-28 Server-Directed Async Tasks (`io.modelcontextprotocol/tasks`):
            // 1) Async background PDF compilation (`compile_pdf` with `async_task: true` or task request)
            if tool_name == "compile_pdf"
                && (args["async_task"].as_bool().unwrap_or(false)
                    || (supports_tasks && args["async_task"].as_bool() != Some(false)))
            {
                let task_id = format!("task_{}", Uuid::new_v4().simple());
                let now = now_iso();
                let record = state
                    .tasks
                    .create(McpTaskRecord {
                        task_id: task_id.clone(),
                        project_id: project_id.clone(),
                        tool_name: "compile_pdf".to_string(),
                        status: "working".to_string(),
                        status_message: Some("Compiling LaTeX project in background...".to_string()),
                        created_at: now.clone(),
                        last_updated_at: now,
                        ttl_ms: 300_000,
                        poll_interval_ms: 200,
                        result: None,
                        error: None,
                        input_requests: None,
                        linked_proposal_id: None,
                    })
                    .await;

                let state_bg = state.clone();
                let pid_bg = project_id.clone();
                let actor_name = actor.name.clone();
                let tid_bg = task_id.clone();
                let req_engine_arg = args["engine"]
                    .as_str()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(str::to_string);
                tokio::spawn(async move {
                    let Ok(Some(proj)) = state_bg.db.get_project(&pid_bg) else {
                        state_bg.tasks.fail(&tid_bg, "Project not found").await;
                        return;
                    };
                    let requested_engine = req_engine_arg.unwrap_or_else(|| proj.compiler.clone());
                    let engine = match resolve_engine(&requested_engine) {
                        Ok(e) => e,
                        Err(err) => {
                            state_bg.tasks.fail(&tid_bg, err.message).await;
                            return;
                        }
                    };
                    let Ok(files) = state_bg.db.list_files_with_content(&pid_bg) else {
                        state_bg.tasks.fail(&tid_bg, "Failed reading project files").await;
                        return;
                    };
                    let map: HashMap<String, Vec<u8>> =
                        files.into_iter().map(|f| (f.meta.path, f.content)).collect();
                    let Ok(build_row) = state_bg.db.create_build(
                        &pid_bg,
                        proj.revision,
                        &engine,
                        Some(&actor_name),
                    ) else {
                        state_bg.tasks.fail(&tid_bg, "Failed creating build record").await;
                        return;
                    };
                    let t0 = Instant::now();
                    let out = run_isolated_compile(&engine, &proj.main_file, &map).await;
                    let ms = t0.elapsed().as_millis() as i64;
                    let Ok(finished) = state_bg.db.finish_build_with_synctex(
                        &build_row.id,
                        &pid_bg,
                        proj.revision,
                        &engine,
                        out.succeeded,
                        out.pdf.as_deref(),
                        &out.log,
                        &out.diagnostics,
                        &out.synctex,
                        out.page_count,
                        ms,
                    ) else {
                        state_bg.tasks.fail(&tid_bg, "Failed saving build record").await;
                        return;
                    };
                    let updated_proj = state_bg.db.get_project(&pid_bg).ok().flatten();
                    state_bg
                        .sync
                        .broadcast_project_event(
                            &pid_bg,
                            json!({
                                "type": "build_finished",
                                "build": finished,
                                "project": updated_proj,
                            }),
                        )
                        .await;
                    let structured = serde_json::to_value(&finished).unwrap_or_else(|_| json!({}));
                    let tool_res = tool_structured_result(
                        serde_json::to_string_pretty(&finished).unwrap_or_default(),
                        structured,
                        Some(("rustlatex://project/diagnostics", "Latest Build Diagnostics")),
                        !out.succeeded,
                    );
                    state_bg
                        .tasks
                        .complete(
                            &tid_bg,
                            tool_res,
                            format!(
                                "Compiled {} ({} pages, {}ms)",
                                if out.succeeded { "successfully" } else { "with errors" },
                                out.page_count,
                                ms
                            ),
                        )
                        .await;
                });

                log_and_broadcast_audit(
                    &state,
                    &project_id,
                    &actor.name,
                    "tools/call",
                    "compile_pdf (task)",
                    "ok",
                    &format!("Spawned MCP 2026-07-28 async task {}", task_id),
                    started,
                )
                .await;
                return Ok(rpc_ok_response(
                    req.id,
                    &negotiated_ver,
                    json!({
                        "resultType": "task",
                        "task": record.to_wire_summary(),
                    }),
                    tp_ref,
                ));
            }

            // 2) Human-in-the-Loop MRTR `input_required` task (`propose_edit` with `await_approval: true`)
            if tool_name == "propose_edit" && args["await_approval"].as_bool().unwrap_or(false) {
                let Some(raw_path) = args["path"].as_str() else {
                    return Ok(rpc_ok_response(
                        req.id,
                        &negotiated_ver,
                        tool_text_result("Missing 'path'".to_string(), true),
                        tp_ref,
                    ));
                };
                let Some(proposed) = args["proposed_content"].as_str() else {
                    return Ok(rpc_ok_response(
                        req.id,
                        &negotiated_ver,
                        tool_text_result("Missing 'proposed_content'".to_string(), true),
                        tp_ref,
                    ));
                };
                let norm = match normalize_project_path(raw_path) {
                    Ok(p) => p,
                    Err(e) => {
                        return Ok(rpc_ok_response(
                            req.id,
                            &negotiated_ver,
                            tool_text_result(e.message, true),
                            tp_ref,
                        ));
                    }
                };
                if proposed.len() > MAX_SINGLE_FILE_BYTES {
                    return Ok(rpc_ok_response(
                        req.id,
                        &negotiated_ver,
                        tool_text_result("Proposed content exceeds 10 MiB limit".to_string(), true),
                        tp_ref,
                    ));
                }
                let title = args["title"].as_str().unwrap_or("AI Proposed Edit");
                let rationale = args["rationale"].as_str().unwrap_or("");
                let prop = state.db.create_ai_proposal(
                    &project_id,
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
                        &project_id,
                        json!({ "type": "proposal_created", "proposal": prop }),
                    )
                    .await;

                let task_id = format!("task_{}", Uuid::new_v4().simple());
                let input_req_id = format!("approve_{}", prop.id);
                let now = now_iso();
                let record = state
                    .tasks
                    .create(McpTaskRecord {
                        task_id: task_id.clone(),
                        project_id: project_id.clone(),
                        tool_name: "propose_edit".to_string(),
                        status: "input_required".to_string(),
                        status_message: Some(format!(
                            "Awaiting human diff approval for '{}' on {}",
                            title, norm
                        )),
                        created_at: now.clone(),
                        last_updated_at: now,
                        ttl_ms: 600_000,
                        poll_interval_ms: 500,
                        result: None,
                        error: None,
                        input_requests: Some(json!({
                            input_req_id: {
                                "method": "elicitation/create",
                                "params": {
                                    "message": format!("Approve AI edit '{}' on {}? (Accept/Reject in RustLaTex UI or submit via tasks/update)", title, norm),
                                    "requestedSchema": {
                                        "type": "object",
                                        "properties": {
                                            "decision": {
                                                "type": "string",
                                                "enum": ["accept", "reject"]
                                            }
                                        },
                                        "required": ["decision"]
                                    }
                                }
                            }
                        })),
                        linked_proposal_id: Some(prop.id.clone()),
                    })
                    .await;

                log_and_broadcast_audit(
                    &state,
                    &project_id,
                    &actor.name,
                    "tools/call",
                    "propose_edit (mrtr)",
                    "ok",
                    &format!("Created input_required approval task {} for {}", task_id, norm),
                    started,
                )
                .await;
                return Ok(rpc_ok_response(
                    req.id,
                    &negotiated_ver,
                    json!({
                        "resultType": "task",
                        "task": record.to_wire_summary(),
                        "proposal_id": prop.id,
                    }),
                    tp_ref,
                ));
            }

            let (result_val, audit_summary) =
                execute_mcp_tool(&state, &project_id, &actor, tool_name, args).await?;
            let status = if result_val["isError"].as_bool().unwrap_or(false) {
                "error"
            } else {
                "ok"
            };
            let trace_note = tp_ref
                .map(|t| format!(" [trace:{}]", t.chars().take(16).collect::<String>()))
                .unwrap_or_default();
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
    if uri == "rustlatex://project/readiness" {
        let report = analyze_manuscript_readiness(state, project_id, None)?;
        return Ok(json!({
            "uri": uri,
            "mimeType": "application/json",
            "text": serde_json::to_string_pretty(&report).unwrap_or_default(),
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
        "prepare_arxiv_submission" => {
            let venue = args["venue"].as_str().unwrap_or("NeurIPS");
            let report = analyze_manuscript_readiness(state, project_id, Some(venue))?;
            format!(
                "Prepare '{}' for arXiv / {} camera-ready submission.\nCurrent Readiness Score: {}/100 ({} words, ~{}/{} pages).\nBroken refs: {:?}\nUndefined citations: {:?}\nMissing figures: {:?}\nTODO comment leaks: {}\n\n1. Call `audit_manuscript_readiness` for full details.\n2. Fix broken refs, fetch verified citations via `search_literature` or `fetch_citation`, and clean TODO markers.\n3. Verify with `compile_pdf`.\n4. Run `export_arxiv_package` with `flatten: true, strip_comments: true` to build the submission bundle.",
                project.title,
                venue,
                report.score,
                report.total_words,
                report.estimated_pages,
                report.max_pages,
                report.broken_refs,
                report.undefined_citations,
                report.missing_figures,
                report.todo_leaks.len()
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

static MCP_PROMPTS_LIST_RESULT: LazyLock<Value> = LazyLock::new(|| {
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
            },
            {
                "name": "prepare_arxiv_submission",
                "title": "Prepare arXiv / Camera-Ready Submission",
                "description": "Audit manuscript readiness, fix broken refs/citations/TODOs, verify compilation, and package a clean flattened arXiv bundle.",
                "arguments": [
                    { "name": "venue", "description": "Target venue (NeurIPS, ICML, ICLR, IEEE, ACM, Thesis)", "required": false }
                ]
            }
        ],
        "ttlMs": 300000,
        "cacheScope": "public",
    })
});

static MCP_TOOLS_LIST_RESULT: LazyLock<Value> = LazyLock::new(|| {
    json!({
        "tools": build_mcp_tool_definitions(),
        "ttlMs": 300000,
        "cacheScope": "public",
    })
});

fn build_mcp_tool_definitions() -> Value {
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
            "description": "Submit a Human-in-the-Loop AI Diff Proposal for a file. Teammates see a visual green/red diff in RustLaTex and can Accept or Reject with one click. Set await_approval=true for MCP 2026-07-28 input_required task tracking.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "path": { "type": "string" },
                    "title": { "type": "string" },
                    "rationale": { "type": "string" },
                    "proposed_content": { "type": "string" },
                    "await_approval": { "type": "boolean" }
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
            "description": "Compile the project and return build status, duration, page count, SyncTeX availability, and clickable diagnostics with hints and quick fixes. Supports engine override (auto, tectonic, xelatex, pdflatex, lualatex, builtin) and MCP 2026-07-28 async_task mode.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "engine": {
                        "type": "string",
                        "description": "Optional compiler engine override (auto, tectonic, xelatex, pdflatex, lualatex, or builtin). Defaults to the project compiler."
                    },
                    "async_task": { "type": "boolean", "description": "If true, returns a CreateTaskResult handle immediately for polling via tasks/get." }
                }
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "status": { "type": "string" },
                    "engine": { "type": "string" },
                    "source_revision": { "type": "integer" },
                    "duration_ms": { "type": ["integer", "null"] },
                    "has_pdf": { "type": "boolean" },
                    "page_count": { "type": "integer" },
                    "has_synctex": { "type": "boolean" },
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
                    "defined_labels": { "type": "array", "items": { "type": "string" } },
                    "broken_refs": { "type": "array", "items": { "type": "string" } },
                    "bib_keys": { "type": "array", "items": { "type": "string" } },
                    "undefined_citations": { "type": "array", "items": { "type": "string" } },
                    "total_words": { "type": "integer" }
                },
                "required": ["outline", "defined_labels", "broken_refs", "bib_keys", "undefined_citations", "total_words"]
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
        },
        {
            "name": "search_literature",
            "title": "Search Academic Literature (OpenAlex)",
            "description": "Search 250M+ real academic papers on OpenAlex by topic, title, or author (free, zero API key) and return verified DOIs, citation counts, and ready-to-insert BibTeX.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "query": { "type": "string", "description": "Paper title, research topic, or author query" },
                    "limit": { "type": "integer", "description": "Number of papers to return (1-10, default 5)" },
                    "append_first_to_bib": { "type": "boolean", "description": "Optionally append the top match to references.bib" }
                },
                "required": ["query"]
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "query": { "type": "string" },
                    "source": { "type": "string" },
                    "count": { "type": "integer" },
                    "results": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["query", "count", "results"]
            },
            "annotations": {
                "title": "Search Academic Literature",
                "readOnlyHint": false,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": true
            }
        },
        {
            "name": "audit_manuscript_readiness",
            "title": "Audit Publication & arXiv Readiness",
            "description": "Run a comprehensive pre-flight publication check: 0-100 readiness score, venue page/abstract budget (NeurIPS/ICML/ICLR/IEEE/ACM/Thesis), broken refs, undefined/unused citations, missing figures, absolute paths, and TODO comment leaks.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "venue": { "type": "string", "description": "Target venue: neurips, icml, iclr, ieee, acm, thesis, or general" }
                }
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "venue": { "type": "string" },
                    "score": { "type": "integer" },
                    "ready_for_submission": { "type": "boolean" },
                    "total_words": { "type": "integer" },
                    "estimated_pages": { "type": "integer" },
                    "checks": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["venue", "score", "ready_for_submission", "checks"]
            },
            "annotations": {
                "title": "Audit Publication Readiness",
                "readOnlyHint": true,
                "destructiveHint": false,
                "idempotentHint": true,
                "openWorldHint": false
            }
        },
        {
            "name": "export_arxiv_package",
            "title": "Build arXiv Submission Package",
            "description": "Flatten \\input files, strip private TeX comments, remove auxiliary junk, verify archive integrity, and report the submission manifest & download URL (.tar.gz or .zip).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "flatten": { "type": "boolean", "description": "Flatten \\input/\\include into main .tex (default true)" },
                    "strip_comments": { "type": "boolean", "description": "Strip private % comments while preserving \\% and %!TEX (default true)" },
                    "format": { "type": "string", "description": "tar.gz (default), zip, or tex" }
                }
            },
            "outputSchema": {
                "type": "object",
                "properties": {
                    "filename": { "type": "string" },
                    "format": { "type": "string" },
                    "archive_bytes": { "type": "integer" },
                    "included_files": { "type": "array", "items": { "type": "string" } },
                    "flattened_inputs": { "type": "array", "items": { "type": "string" } },
                    "excluded_files": { "type": "array", "items": { "type": "string" } },
                    "download_url": { "type": "string" }
                },
                "required": ["filename", "format", "archive_bytes", "included_files", "download_url"]
            },
            "annotations": {
                "title": "Build arXiv Package",
                "readOnlyHint": true,
                "destructiveHint": false,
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
                    if let (Some(s_req), Some(e_req)) = (start, end)
                        && s_req > e_req
                    {
                        return Ok((
                            tool_text_result(
                                format!(
                                    "Invalid line range: start_line ({}) cannot exceed end_line ({})",
                                    s_req, e_req
                                ),
                                true,
                            ),
                            "Invalid line range".to_string(),
                        ));
                    }
                    let out = if start.is_some() || end.is_some() {
                        let lines: Vec<&str> = full.lines().collect();
                        let s = start.unwrap_or(1).saturating_sub(1).min(lines.len());
                        let e = end.unwrap_or(lines.len()).min(lines.len()).max(s);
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
            let norm = match normalize_project_path(raw_path) {
                Ok(p) => p,
                Err(e) => return Ok((tool_text_result(e.message, true), "Invalid path".to_string())),
            };
            if old_text.is_empty() {
                return Ok((
                    tool_text_result("Patch failed: 'old_text' cannot be empty".to_string(), true),
                    format!("Empty old_text on {}", norm),
                ));
            }
            let Some(existing) = state.db.get_file_by_path(project_id, &norm)? else {
                return Ok((tool_text_result(format!("File '{}' not found", norm), true), "File not found".to_string()));
            };
            if existing.meta.is_binary {
                return Ok((
                    tool_text_result(format!("Cannot patch binary file '{}'", norm), true),
                    format!("Binary {}", norm),
                ));
            }
            let cur = String::from_utf8_lossy(&existing.content).to_string();
            let count = cur.matches(old_text).count();
            if count == 0 {
                return Ok((
                    tool_text_result("Patch failed: 'old_text' not found in file".to_string(), true),
                    format!("Patch miss on {}", norm),
                ));
            }
            let updated = cur.replacen(old_text, new_text, 1);
            if updated.len() > MAX_SINGLE_FILE_BYTES {
                return Ok((
                    tool_text_result("Patched file exceeds 10 MiB limit".to_string(), true),
                    format!("Oversized patch on {}", norm),
                ));
            }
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
            let norm = match normalize_project_path(raw_path) {
                Ok(p) => p,
                Err(e) => return Ok((tool_text_result(e.message, true), "Invalid path".to_string())),
            };
            if content.len() > MAX_SINGLE_FILE_BYTES {
                return Ok((
                    tool_text_result("File content exceeds 10 MiB limit".to_string(), true),
                    format!("Oversized write on {}", norm),
                ));
            }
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
            let norm = match normalize_project_path(raw_path) {
                Ok(p) => p,
                Err(e) => return Ok((tool_text_result(e.message, true), "Invalid path".to_string())),
            };
            if proposed.len() > MAX_SINGLE_FILE_BYTES {
                return Ok((
                    tool_text_result("Proposed content exceeds 10 MiB limit".to_string(), true),
                    format!("Oversized proposal on {}", norm),
                ));
            }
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
            let requested_engine = args["engine"]
                .as_str()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string)
                .unwrap_or_else(|| project.compiler.clone());
            let engine = match resolve_engine(&requested_engine) {
                Ok(e) => e,
                Err(e) => {
                    return Ok((
                        tool_text_result(e.message, true),
                        format!("Invalid engine '{}'", requested_engine),
                    ));
                }
            };
            let files = state.db.list_files_with_content(project_id)?;
            let map: HashMap<String, Vec<u8>> =
                files.into_iter().map(|f| (f.meta.path, f.content)).collect();
            let build_row =
                state
                    .db
                    .create_build(project_id, project.revision, &engine, Some(&actor.name))?;
            let t0 = Instant::now();
            let out = run_isolated_compile(&engine, &project.main_file, &map).await;
            let ms = t0.elapsed().as_millis() as i64;
            let finished = state.db.finish_build_with_synctex(
                &build_row.id,
                project_id,
                project.revision,
                &engine,
                out.succeeded,
                out.pdf.as_deref(),
                &out.log,
                &out.diagnostics,
                &out.synctex,
                out.page_count,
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
                    "Compiled with {} ({}, {}ms)",
                    engine,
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
            let client = shared_http_client()?;

            let res = if let Some(cap) = RE_ARXIV_ID.captures(q) {
                let id = cap[1].to_string();
                match client
                    .get(format!("https://export.arxiv.org/api/query?id_list={}", id))
                    .timeout(Duration::from_secs(8))
                    .send()
                    .await
                {
                    Ok(resp) if resp.status().is_success() => {
                        let xml = resp.text().await.unwrap_or_default();
                        parse_arxiv_atom(&id, &xml)
                    }
                    Ok(resp) => Err(ApiError::bad_request(format!(
                        "arXiv API returned HTTP {}",
                        resp.status()
                    ))),
                    Err(e) => Err(ApiError::bad_request(format!("Could not reach arXiv API: {e}"))),
                }
            } else if let Some(cap) = RE_DOI_ID.captures(q) {
                let doi = cap[1].trim_end_matches(&['.', ',', ';'][..]).to_string();
                match client
                    .get(format!("https://api.crossref.org/works/{}", doi))
                    .timeout(Duration::from_secs(8))
                    .send()
                    .await
                {
                    Ok(resp) if resp.status().is_success() => {
                        let data: Value = resp.json().await.unwrap_or(Value::Null);
                        parse_crossref_json(&doi, &data)
                    }
                    Ok(resp) => Err(ApiError::not_found(format!(
                        "DOI '{}' not found (HTTP {})",
                        doi,
                        resp.status()
                    ))),
                    Err(e) => Err(ApiError::bad_request(format!(
                        "Could not reach Crossref DOI API: {e}"
                    ))),
                }
            } else {
                // Fallback to OpenAlex natural-language lookup
                match query_openalex(q, 1).await {
                    Ok(mut list) => list
                        .drain(..)
                        .next()
                        .ok_or_else(|| ApiError::not_found("No matching paper found on OpenAlex")),
                    Err(e) => Err(e),
                }
            };

            match res {
                Ok(cite) => {
                    if append {
                        let _ = append_bibtex_entry_to_project(
                            state,
                            project_id,
                            actor.member.as_ref().map(|m| m.id.as_str()),
                            &cite.bibtex,
                        )
                        .await?;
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
            let file_path = args["file_path"].as_str().unwrap_or("main.tex").trim();
            if file_path.is_empty() {
                return Ok((tool_text_result("Comment file_path cannot be empty".to_string(), true), "Empty file_path".to_string()));
            }
            let line = args["line_number"].as_i64().unwrap_or(1).max(1);
            let body = args["body"].as_str().unwrap_or("").trim();
            if body.is_empty() {
                return Ok((tool_text_result("Comment body cannot be empty".to_string(), true), "Empty comment".to_string()));
            }
            if body.chars().count() > 4000 {
                return Ok((tool_text_result("Comment body is too long (max 4000 chars)".to_string(), true), "Comment too long".to_string()));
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
            if body.chars().count() > 2000 {
                return Ok((tool_text_result("Chat message is too long (max 2000 chars)".to_string(), true), "Chat too long".to_string()));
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
            let Some(rev) = state.db.restore_snapshot(
                project_id,
                sid,
                actor.member.as_ref().map(|m| m.id.as_str()).unwrap_or("mcp-agent"),
            )? else {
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
        "search_literature" => {
            let q = args["query"].as_str().unwrap_or("").trim();
            if q.is_empty() {
                return Ok((
                    tool_text_result("Missing 'query'".to_string(), true),
                    "Missing query".to_string(),
                ));
            }
            let limit = args["limit"].as_u64().unwrap_or(5).clamp(1, 10) as usize;
            let append_first = args["append_first_to_bib"].as_bool().unwrap_or(false);
            if append_first && !actor.can_write {
                return Ok((
                    tool_text_result("Forbidden: read-only token cannot modify .bib".to_string(), true),
                    "Denied (read-only)".to_string(),
                ));
            }
            match query_openalex(q, limit).await {
                Ok(results) => {
                    if append_first
                        && let Some(first) = results.first()
                    {
                        let _ = append_bibtex_entry_to_project(
                            state,
                            project_id,
                            actor.member.as_ref().map(|m| m.id.as_str()),
                            &first.bibtex,
                        )
                        .await?;
                    }
                    let count = results.len();
                    let structured = json!({
                        "query": q,
                        "source": "openalex",
                        "count": count,
                        "results": results,
                    });
                    Ok((
                        tool_structured_result(
                            serde_json::to_string_pretty(&structured).unwrap_or_default(),
                            structured,
                            Some(("rustlatex://project/bibliography", "Project Bibliography")),
                            false,
                        ),
                        format!("OpenAlex search '{}' ({} papers)", q, count),
                    ))
                }
                Err(e) => Ok((
                    tool_text_result(e.message, true),
                    "OpenAlex search failed".to_string(),
                )),
            }
        }
        "audit_manuscript_readiness" => {
            let venue = args["venue"].as_str();
            let report = analyze_manuscript_readiness(state, project_id, venue)?;
            let score = report.score;
            let structured = readiness_summary_json(&report);
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&report).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/readiness", "Publication Readiness Report")),
                    false,
                ),
                format!("Readiness audit: {}/100 ({})", score, report.venue),
            ))
        }
        "export_arxiv_package" => {
            let flatten = args["flatten"].as_bool().unwrap_or(true);
            let strip_comments = args["strip_comments"].as_bool().unwrap_or(true);
            let format = args["format"].as_str().unwrap_or("tar.gz");
            let pkg = match build_arxiv_package(state, project_id, flatten, strip_comments, format) {
                Ok(p) => p,
                Err(e) => {
                    return Ok((
                        tool_text_result(e.message, true),
                        format!("Export failed ({})", format),
                    ));
                }
            };
            let included_files: Vec<String> = pkg.files.iter().map(|(p, _)| p.clone()).collect();
            let download_url = format!(
                "/api/projects/{}/export/arxiv?format={}&flatten={}&strip_comments={}",
                project_id, pkg.format, flatten, strip_comments
            );
            let structured = json!({
                "filename": pkg.filename,
                "format": pkg.format,
                "archive_bytes": pkg.archive_bytes.len(),
                "included_files": included_files,
                "flattened_inputs": pkg.flattened_inputs,
                "excluded_files": pkg.excluded_files,
                "download_url": download_url,
            });
            Ok((
                tool_structured_result(
                    serde_json::to_string_pretty(&structured).unwrap_or_default(),
                    structured,
                    Some(("rustlatex://project/readiness", "Publication Readiness Report")),
                    false,
                ),
                format!("Packaged {} ({} bytes)", pkg.filename, pkg.archive_bytes.len()),
            ))
        }
        other => Ok((
            tool_text_result(format!("Unknown MCP tool '{}'", other), true),
            format!("Unknown tool {}", other),
        )),
    }
}
