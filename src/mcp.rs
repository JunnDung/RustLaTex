use axum::{
    Json,
    extract::{Path, Query, State},
    http::HeaderMap,
    response::IntoResponse,
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;

use crate::{
    AppState,
    auth::{ApiError, require_project_member},
    files::{detect_file_type, normalize_project_path},
    latex_pdf::compile_latex_builtin,
};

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

/// Fast project-wide search across all text files (.tex, .bib, .sty, .cls).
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

fn run_project_search(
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

// ---------------- Native JSON-RPC 2.0 Model Context Protocol (MCP) Endpoint ----------------

#[derive(Deserialize)]
pub struct JsonRpcRequest {
    #[allow(dead_code)]
    pub jsonrpc: Option<String>,
    pub id: Option<Value>,
    pub method: String,
    #[serde(default)]
    pub params: Value,
}

fn rpc_ok(id: Option<Value>, result: Value) -> Json<Value> {
    Json(json!({
        "jsonrpc": "2.0",
        "id": id.unwrap_or(Value::Null),
        "result": result,
    }))
}

fn rpc_err(id: Option<Value>, code: i64, message: impl Into<String>) -> Json<Value> {
    Json(json!({
        "jsonrpc": "2.0",
        "id": id.unwrap_or(Value::Null),
        "error": {
            "code": code,
            "message": message.into(),
        }
    }))
}

fn tool_text_result(text: String, is_error: bool) -> Value {
    json!({
        "content": [{ "type": "text", "text": text }],
        "isError": is_error,
    })
}

/// Built-in MCP (Model Context Protocol) JSON-RPC 2.0 server scoped to a single project.
/// Every AI write automatically captures a revertible snapshot and syncs live to connected browsers!
pub async fn mcp_endpoint(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<JsonRpcRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let _project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    match req.method.as_str() {
        "initialize" => Ok(rpc_ok(
            req.id,
            json!({
                "protocolVersion": "2024-11-05",
                "capabilities": { "tools": {} },
                "serverInfo": {
                    "name": "rustlatex-mcp",
                    "version": env!("CARGO_PKG_VERSION"),
                }
            }),
        )),
        "tools/list" => Ok(rpc_ok(
            req.id,
            json!({
                "tools": [
                    {
                        "name": "list_files",
                        "description": "List all files in the RustLaTex project along with main_file and revision.",
                        "inputSchema": { "type": "object", "properties": {} }
                    },
                    {
                        "name": "read_file",
                        "description": "Read the full UTF-8 content of a text file in the project by relative path.",
                        "inputSchema": {
                            "type": "object",
                            "properties": { "path": { "type": "string" } },
                            "required": ["path"]
                        }
                    },
                    {
                        "name": "write_file",
                        "description": "Create or update a .tex/.bib file. Automatically creates a revertible snapshot first and broadcasts live to all connected browser teammates.",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "path": { "type": "string" },
                                "content": { "type": "string" },
                                "summary": { "type": "string" }
                            },
                            "required": ["path", "content"]
                        }
                    },
                    {
                        "name": "compile_pdf",
                        "description": "Compile the LaTeX project and return build status, duration, and clickable diagnostics with hints and quick fixes.",
                        "inputSchema": { "type": "object", "properties": {} }
                    },
                    {
                        "name": "get_diagnostics",
                        "description": "Get diagnostics and raw log from the latest build of this project.",
                        "inputSchema": { "type": "object", "properties": {} }
                    },
                    {
                        "name": "search_project",
                        "description": "Search for a query string across all text files in the project.",
                        "inputSchema": {
                            "type": "object",
                            "properties": { "query": { "type": "string" } },
                            "required": ["query"]
                        }
                    }
                ]
            }),
        )),
        "tools/call" => {
            let tool_name = req.params["name"].as_str().unwrap_or("");
            let args = &req.params["arguments"];
            match tool_name {
                "list_files" => {
                    let project = state.db.get_project(&project_id)?;
                    let files = state.db.list_files(&project_id)?;
                    Ok(rpc_ok(
                        req.id,
                        tool_text_result(
                            serde_json::to_string_pretty(&json!({
                                "project": project,
                                "files": files,
                            }))
                            .unwrap_or_default(),
                            false,
                        ),
                    ))
                }
                "read_file" => {
                    let Some(path) = args["path"].as_str() else {
                        return Ok(rpc_ok(
                            req.id,
                            tool_text_result("Missing required argument 'path'".to_string(), true),
                        ));
                    };
                    match state.db.get_file_by_path(&project_id, path)? {
                        Some(f) if !f.meta.is_binary => Ok(rpc_ok(
                            req.id,
                            tool_text_result(String::from_utf8_lossy(&f.content).to_string(), false),
                        )),
                        Some(_) => Ok(rpc_ok(
                            req.id,
                            tool_text_result(format!("'{}' is a binary asset", path), true),
                        )),
                        None => Ok(rpc_ok(
                            req.id,
                            tool_text_result(format!("File '{}' not found", path), true),
                        )),
                    }
                }
                "write_file" => {
                    if member.role == "viewer" {
                        return Ok(rpc_ok(
                            req.id,
                            tool_text_result("Forbidden: read-only viewer token cannot write files".to_string(), true),
                        ));
                    }
                    let Some(raw_path) = args["path"].as_str() else {
                        return Ok(rpc_ok(
                            req.id,
                            tool_text_result("Missing 'path'".to_string(), true),
                        ));
                    };
                    let Some(content) = args["content"].as_str() else {
                        return Ok(rpc_ok(
                            req.id,
                            tool_text_result("Missing 'content'".to_string(), true),
                        ));
                    };
                    let norm_path = match normalize_project_path(raw_path) {
                        Ok(p) => p,
                        Err(e) => {
                            return Ok(rpc_ok(req.id, tool_text_result(e.message, true)));
                        }
                    };

                    // Always capture a revertible snapshot before AI/MCP modifications!
                    let summary = args["summary"].as_str().unwrap_or("Before MCP/AI edit");
                    let _ = state
                        .db
                        .create_snapshot(&project_id, summary, &format!("{} (MCP)", member.display_name));

                    let (_, mime) = detect_file_type(&norm_path, content.as_bytes());
                    let (entry, rev) = state.db.upsert_file(
                        &project_id,
                        &norm_path,
                        content.as_bytes().to_vec(),
                        false,
                        &mime,
                        Some(&member.id),
                    )?;
                    state.sync.invalidate_file(&project_id, &entry.id).await;
                    state
                        .sync
                        .broadcast_project_event(
                            &project_id,
                            json!({
                                "type": "project_restored",
                                "revision": rev,
                                "restored_by": format!("{} (MCP)", member.display_name),
                            }),
                        )
                        .await;
                    Ok(rpc_ok(
                        req.id,
                        tool_text_result(
                            json!({ "saved": true, "path": norm_path, "revision": rev }).to_string(),
                            false,
                        ),
                    ))
                }
                "compile_pdf" => {
                    let project = state
                        .db
                        .get_project(&project_id)?
                        .ok_or_else(|| ApiError::not_found("Project not found"))?;
                    let files = state.db.list_files_with_content(&project_id)?;
                    let map: HashMap<String, Vec<u8>> =
                        files.into_iter().map(|f| (f.meta.path, f.content)).collect();
                    let build_row = state.db.create_build(
                        &project_id,
                        project.revision,
                        "builtin",
                        Some(&format!("{} (MCP)", member.display_name)),
                    )?;
                    let started = std::time::Instant::now();
                    let out = compile_latex_builtin(&map, &project.main_file);
                    let ms = started.elapsed().as_millis() as i64;
                    let finished = state.db.finish_build(
                        &build_row.id,
                        &project_id,
                        project.revision,
                        "builtin",
                        out.succeeded,
                        out.pdf.as_deref(),
                        &out.log,
                        &out.diagnostics,
                        ms,
                    )?;
                    let updated_proj = state.db.get_project(&project_id)?;
                    state
                        .sync
                        .broadcast_project_event(
                            &project_id,
                            json!({
                                "type": "build_finished",
                                "build": finished,
                                "project": updated_proj,
                            }),
                        )
                        .await;
                    Ok(rpc_ok(
                        req.id,
                        tool_text_result(
                            serde_json::to_string_pretty(&finished).unwrap_or_default(),
                            !out.succeeded,
                        ),
                    ))
                }
                "get_diagnostics" => {
                    let latest = state.db.get_latest_build(&project_id)?;
                    Ok(rpc_ok(
                        req.id,
                        tool_text_result(
                            serde_json::to_string_pretty(&latest).unwrap_or_else(|_| "null".to_string()),
                            false,
                        ),
                    ))
                }
                "search_project" => {
                    let q = args["query"].as_str().unwrap_or("");
                    let hits = run_project_search(&state, &project_id, q, false)?;
                    Ok(rpc_ok(
                        req.id,
                        tool_text_result(serde_json::to_string_pretty(&hits).unwrap_or_default(), false),
                    ))
                }
                other => Ok(rpc_err(req.id, -32601, format!("Unknown MCP tool '{}'", other))),
            }
        }
        other => Ok(rpc_err(req.id, -32601, format!("Unsupported MCP method '{}'", other))),
    }
}
