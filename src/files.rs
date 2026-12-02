use axum::{
    Json,
    extract::{Multipart, Path, Query, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use serde_json::json;

use crate::{
    AppState,
    auth::{ApiError, require_project_editor, require_project_member},
};

pub const MAX_SINGLE_FILE_BYTES: usize = 10 * 1024 * 1024; // 10 MiB

#[derive(Deserialize)]
pub struct CreateFileRequest {
    pub path: String,
    pub content: Option<String>,
}

#[derive(Deserialize)]
pub struct RenameFileRequest {
    pub new_path: String,
}

#[derive(Deserialize)]
pub struct TokenQuery {
    pub token: Option<String>,
}

/// Validates and normalizes a relative path inside a LaTeX project.
/// Rejects path traversal (`..`), absolute paths, drive prefixes, control characters, and empty segments.
pub fn normalize_project_path(raw: &str) -> Result<String, ApiError> {
    let trimmed = raw.trim().replace('\\', "/");
    let cleaned = trimmed.trim_start_matches("./");
    if cleaned.is_empty() {
        return Err(ApiError::bad_request("File path cannot be empty"));
    }
    if cleaned.len() > 240 {
        return Err(ApiError::bad_request("File path is too long"));
    }
    if cleaned.starts_with('/') || cleaned.ends_with('/') {
        return Err(ApiError::bad_request(
            "File path must be a relative file path without leading or trailing slash",
        ));
    }
    if cleaned.bytes().any(|b| b < 0x20 || b == 0x7f) {
        return Err(ApiError::bad_request("File path contains invalid control characters"));
    }
    if cleaned.contains(':') {
        return Err(ApiError::bad_request("File path cannot contain ':'"));
    }

    let mut segments = Vec::new();
    for seg in cleaned.split('/') {
        if seg.is_empty() || seg == "." || seg == ".." || seg.eq_ignore_ascii_case(".git") {
            return Err(ApiError::bad_request(format!(
                "Invalid path segment '{}' in '{}'",
                seg, raw
            )));
        }
        segments.push(seg);
    }
    if segments.len() > 12 {
        return Err(ApiError::bad_request("Directory nesting is too deep (max 12 levels)"));
    }
    Ok(segments.join("/"))
}

pub fn detect_file_type(path: &str, bytes: &[u8]) -> (bool, String) {
    let ext = path
        .rsplit('.')
        .next()
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    let text_exts = [
        "tex", "bib", "sty", "cls", "bst", "dtx", "ins", "ltx", "def", "cfg", "txt", "md", "csv",
        "json", "yaml", "yml", "xml", "svg", "tikz", "pgf", "gnuplot", "py", "r", "sh", "toml",
        "ini", "gitignore",
    ];

    if text_exts.contains(&ext.as_str()) {
        let mime = match ext.as_str() {
            "tex" | "ltx" => "application/x-tex".to_string(),
            "bib" => "application/x-bibtex".to_string(),
            "svg" => "image/svg+xml".to_string(),
            _ => mime_guess::from_path(path)
                .first_or_octet_stream()
                .essence_str()
                .to_string(),
        };
        let is_binary = ext == "svg" && std::str::from_utf8(bytes).is_err();
        return (is_binary, mime);
    }

    let binary_exts = [
        "png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "pdf", "eps", "ttf", "otf", "woff",
        "woff2", "zip", "gz", "bin",
    ];
    if binary_exts.contains(&ext.as_str()) {
        let mime = mime_guess::from_path(path)
            .first_or_octet_stream()
            .essence_str()
            .to_string();
        return (true, mime);
    }

    // Fallback: inspect bytes for NUL or invalid UTF-8
    let is_binary = bytes.contains(&0) || std::str::from_utf8(bytes).is_err();
    let mime = if is_binary {
        mime_guess::from_path(path)
            .first_or_octet_stream()
            .essence_str()
            .to_string()
    } else {
        "text/plain".to_string()
    };
    (is_binary, mime)
}

pub async fn list_files(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let files = state.db.list_files(&project_id)?;
    Ok(Json(json!({ "files": files })))
}

pub async fn get_file_content(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<TokenQuery>,
    Path((project_id, file_id)): Path<(String, String)>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let file = state
        .db
        .get_file_by_id(&project_id, &file_id)?
        .ok_or_else(|| ApiError::not_found("File not found"))?;

    if file.meta.is_binary {
        let mut resp = Response::new(axum::body::Body::from(file.content));
        if let Ok(ct) = HeaderValue::from_str(&file.meta.mime_type) {
            resp.headers_mut().insert(header::CONTENT_TYPE, ct);
        }
        return Ok(resp);
    }

    let text = String::from_utf8_lossy(&file.content).to_string();
    Ok(Json(json!({
        "file": file.meta,
        "content": text,
    }))
    .into_response())
}

pub async fn get_file_raw(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<TokenQuery>,
    Path((project_id, file_id)): Path<(String, String)>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let file = state
        .db
        .get_file_by_id(&project_id, &file_id)?
        .ok_or_else(|| ApiError::not_found("File not found"))?;

    let mut resp = Response::new(axum::body::Body::from(file.content));
    if let Ok(ct) = HeaderValue::from_str(&file.meta.mime_type) {
        resp.headers_mut().insert(header::CONTENT_TYPE, ct);
    }
    Ok(resp)
}

pub async fn create_text_file(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateFileRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let norm_path = normalize_project_path(&req.path)?;
    let content_str = req.content.unwrap_or_default();
    if content_str.len() > MAX_SINGLE_FILE_BYTES {
        return Err(ApiError::bad_request("File exceeds maximum allowed size"));
    }

    let (_, mime) = detect_file_type(&norm_path, content_str.as_bytes());
    let (file, revision) = state.db.upsert_file(
        &project_id,
        &norm_path,
        content_str.into_bytes(),
        false,
        &mime,
        Some(&member.id),
    )?;

    state.sync.invalidate_file(&project_id, &file.id).await;
    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "file_changed",
                "action": "upsert",
                "file": file,
                "revision": revision,
            }),
        )
        .await;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "file": file, "revision": revision })),
    ))
}

pub async fn upload_files(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    mut multipart: Multipart,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let mut folder_prefix = String::new();
    let mut pending: Vec<(String, Vec<u8>)> = Vec::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| ApiError::bad_request(format!("Invalid multipart payload: {e}")))?
    {
        let field_name = field.name().unwrap_or("").to_string();
        if field_name == "folder" {
            let txt = field
                .text()
                .await
                .map_err(|e| ApiError::bad_request(format!("Invalid folder field: {e}")))?;
            folder_prefix = txt.trim().trim_matches('/').replace('\\', "/");
            continue;
        }
        let filename = field
            .file_name()
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "uploaded.bin".to_string());
        let data = field
            .bytes()
            .await
            .map_err(|e| ApiError::bad_request(format!("Failed reading upload bytes: {e}")))?;
        if data.len() > MAX_SINGLE_FILE_BYTES {
            return Err(ApiError::bad_request(format!(
                "File '{}' exceeds 10 MiB limit",
                filename
            )));
        }
        pending.push((filename, data.to_vec()));
    }

    if pending.is_empty() {
        return Err(ApiError::bad_request("No files uploaded"));
    }

    let mut uploaded = Vec::new();
    let mut latest_rev = 0;
    for (filename, bytes) in pending {
        let full_raw = if folder_prefix.is_empty() {
            filename
        } else {
            format!("{}/{}", folder_prefix, filename)
        };
        let norm_path = normalize_project_path(&full_raw)?;
        let (is_binary, mime) = detect_file_type(&norm_path, &bytes);
        let (entry, rev) = state.db.upsert_file(
            &project_id,
            &norm_path,
            bytes,
            is_binary,
            &mime,
            Some(&member.id),
        )?;
        state.sync.invalidate_file(&project_id, &entry.id).await;
        latest_rev = rev;
        uploaded.push(entry);
    }

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "files_uploaded",
                "files": uploaded,
                "revision": latest_rev,
            }),
        )
        .await;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "files": uploaded, "revision": latest_rev })),
    ))
}

pub async fn rename_file(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, file_id)): Path<(String, String)>,
    Json(req): Json<RenameFileRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_editor(&state.db, &headers, &project_id)?;
    let new_path = normalize_project_path(&req.new_path)?;

    if state.db.get_file_by_path(&project_id, &new_path)?.is_some() {
        return Err(ApiError::conflict(format!(
            "A file already exists at '{}'",
            new_path
        )));
    }

    let Some((file, old_path, revision)) = state.db.rename_file(&project_id, &file_id, &new_path)? else {
        return Err(ApiError::not_found("File not found"));
    };

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "file_changed",
                "action": "rename",
                "file": file,
                "old_path": old_path,
                "revision": revision,
            }),
        )
        .await;

    Ok(Json(json!({ "file": file, "revision": revision })))
}

pub async fn delete_file(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, file_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_editor(&state.db, &headers, &project_id)?;
    let Some((path, revision)) = state.db.delete_file(&project_id, &file_id)? else {
        return Err(ApiError::not_found("File not found"));
    };

    state.sync.invalidate_file(&project_id, &file_id).await;
    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "file_changed",
                "action": "delete",
                "file_id": file_id,
                "path": path,
                "revision": revision,
            }),
        )
        .await;

    Ok(Json(json!({ "deleted": true, "path": path, "revision": revision })))
}
