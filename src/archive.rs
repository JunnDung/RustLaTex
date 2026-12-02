use axum::{
    Json,
    extract::{Multipart, Path, Query, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde_json::json;
use std::{
    collections::HashSet,
    io::{Cursor, Read, Write},
};
use zip::{CompressionMethod, ZipArchive, ZipWriter, write::SimpleFileOptions};

use crate::{
    AppState,
    auth::{
        ApiError, SESSION_COOKIE, extract_cookie, require_project_member, session_cookie_header,
    },
    files::{TokenQuery, detect_file_type, normalize_project_path},
};

pub const MAX_ZIP_UPLOAD_BYTES: usize = 25 * 1024 * 1024;
pub const MAX_ZIP_UNCOMPRESSED_BYTES: usize = 60 * 1024 * 1024;
pub const MAX_ZIP_ENTRY_BYTES: usize = 10 * 1024 * 1024;
pub const MAX_ZIP_FILE_COUNT: usize = 500;

pub struct ExtractedArchive {
    pub files: Vec<(String, Vec<u8>, bool, String)>,
    pub main_file: String,
}

/// Safely extracts and validates a ZIP archive in memory.
/// Rejects path traversal, symlinks, excessive entry counts, and zip bombs.
pub fn parse_project_zip(zip_bytes: &[u8]) -> Result<ExtractedArchive, ApiError> {
    if zip_bytes.is_empty() {
        return Err(ApiError::bad_request("Uploaded ZIP archive is empty"));
    }
    if zip_bytes.len() > MAX_ZIP_UPLOAD_BYTES {
        return Err(ApiError::bad_request(
            "ZIP archive exceeds 25 MiB compressed limit",
        ));
    }

    let reader = Cursor::new(zip_bytes);
    let mut archive = ZipArchive::new(reader)
        .map_err(|e| ApiError::bad_request(format!("Invalid ZIP archive: {e}")))?;

    if archive.len() > MAX_ZIP_FILE_COUNT * 2 {
        return Err(ApiError::bad_request(
            "ZIP archive contains too many entries",
        ));
    }

    let mut files: Vec<(String, Vec<u8>, bool, String)> = Vec::new();
    let mut seen_paths = HashSet::new();
    let mut total_uncompressed: usize = 0;

    for i in 0..archive.len() {
        let entry = archive
            .by_index(i)
            .map_err(|e| ApiError::bad_request(format!("Corrupt ZIP entry: {e}")))?;

        let raw_name = entry
            .name()
            .map_err(|e| ApiError::bad_request(format!("Invalid ZIP entry name: {e}")))?
            .replace('\\', "/");
        if raw_name.ends_with('/') || entry.is_dir() {
            continue;
        }
        // Skip macOS archive metadata artifacts
        if raw_name.starts_with("__MACOSX/") || raw_name.ends_with("/.DS_Store") || raw_name == ".DS_Store" {
            continue;
        }

        // Reject symbolic links stored in UNIX ZIP headers
        if let Some(mode) = entry.unix_mode()
            && (mode & 0o170000) == 0o120000
        {
            return Err(ApiError::bad_request(format!(
                "Symbolic links are not allowed in ZIP imports: '{}'",
                raw_name
            )));
        }

        let norm_path = normalize_project_path(&raw_name)?;
        if !seen_paths.insert(norm_path.clone()) {
            return Err(ApiError::bad_request(format!(
                "Duplicate path in ZIP archive: '{}'",
                norm_path
            )));
        }

        if files.len() >= MAX_ZIP_FILE_COUNT {
            return Err(ApiError::bad_request(format!(
                "ZIP archive exceeds maximum file count ({})",
                MAX_ZIP_FILE_COUNT
            )));
        }

        let mut buf = Vec::new();
        let mut limited = entry.take((MAX_ZIP_ENTRY_BYTES as u64) + 1);
        limited
            .read_to_end(&mut buf)
            .map_err(|e| ApiError::bad_request(format!("Failed reading '{}': {e}", norm_path)))?;

        if buf.len() > MAX_ZIP_ENTRY_BYTES {
            return Err(ApiError::bad_request(format!(
                "File '{}' exceeds 10 MiB uncompressed entry limit",
                norm_path
            )));
        }

        total_uncompressed = total_uncompressed.saturating_add(buf.len());
        if total_uncompressed > MAX_ZIP_UNCOMPRESSED_BYTES {
            return Err(ApiError::bad_request(
                "ZIP archive exceeds 60 MiB total uncompressed size limit",
            ));
        }

        let (is_binary, mime_type) = detect_file_type(&norm_path, &buf);
        files.push((norm_path, buf, is_binary, mime_type));
    }

    if files.is_empty() {
        return Err(ApiError::bad_request("ZIP archive contains no valid files"));
    }

    let main_file = detect_main_tex(&files);
    Ok(ExtractedArchive { files, main_file })
}

fn detect_main_tex(files: &[(String, Vec<u8>, bool, String)]) -> String {
    // 1. Exact main.tex
    if let Some((path, _, _, _)) = files.iter().find(|(p, _, b, _)| !b && p == "main.tex") {
        return path.clone();
    }
    // 2. Root-level .tex containing \documentclass and \begin{document}
    if let Some((path, _, _, _)) = files.iter().find(|(p, data, b, _)| {
        !b && !p.contains('/')
            && p.to_ascii_lowercase().ends_with(".tex")
            && contains_doc_root(data)
    }) {
        return path.clone();
    }
    // 3. Nested .tex containing \documentclass and \begin{document}
    if let Some((path, _, _, _)) = files.iter().find(|(p, data, b, _)| {
        !b && p.to_ascii_lowercase().ends_with(".tex") && contains_doc_root(data)
    }) {
        return path.clone();
    }
    // 4. First .tex file
    if let Some((path, _, _, _)) = files
        .iter()
        .find(|(p, _, b, _)| !b && p.to_ascii_lowercase().ends_with(".tex"))
    {
        return path.clone();
    }
    // 5. Fallback to first file
    files[0].0.clone()
}

fn contains_doc_root(data: &[u8]) -> bool {
    if let Ok(s) = std::str::from_utf8(data) {
        s.contains("\\documentclass") && s.contains("\\begin{document}")
    } else {
        false
    }
}

/// Builds a deterministic ZIP archive containing every file byte-for-byte.
pub fn build_project_zip(files: &[(String, Vec<u8>)]) -> Result<Vec<u8>, ApiError> {
    let mut cursor = Cursor::new(Vec::new());
    {
        let mut writer = ZipWriter::new(&mut cursor);
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
        for (path, content) in files {
            writer
                .start_file(path, options)
                .map_err(|e| ApiError::internal(format!("ZIP write error: {e}")))?;
            writer
                .write_all(content)
                .map_err(|e| ApiError::internal(format!("ZIP write error: {e}")))?;
        }
        writer
            .finish()
            .map_err(|e| ApiError::internal(format!("ZIP finalize error: {e}")))?;
    }
    Ok(cursor.into_inner())
}

pub async fn import_zip_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> Result<Response, ApiError> {
    let mut title = String::new();
    let mut owner_name = String::new();
    let mut zip_bytes: Option<Vec<u8>> = None;
    let mut zip_filename = String::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| ApiError::bad_request(format!("Invalid multipart payload: {e}")))?
    {
        let name = field.name().unwrap_or("").to_string();
        match name.as_str() {
            "title" => {
                title = field.text().await.unwrap_or_default().trim().to_string();
            }
            "owner_name" => {
                owner_name = field.text().await.unwrap_or_default().trim().to_string();
            }
            "file" | "archive" => {
                if let Some(fname) = field.file_name() {
                    zip_filename = fname.to_string();
                }
                let data = field
                    .bytes()
                    .await
                    .map_err(|e| ApiError::bad_request(format!("Failed reading ZIP bytes: {e}")))?;
                zip_bytes = Some(data.to_vec());
            }
            _ => {}
        }
    }

    let bytes = zip_bytes.ok_or_else(|| ApiError::bad_request("Missing 'file' ZIP upload field"))?;
    let extracted = parse_project_zip(&bytes)?;

    if title.is_empty() {
        let stem = zip_filename
            .trim_end_matches(".zip")
            .trim_end_matches(".ZIP")
            .trim();
        title = if stem.is_empty() {
            "Imported LaTeX Project".to_string()
        } else {
            stem.to_string()
        };
    }
    if owner_name.is_empty() {
        owner_name = "Owner".to_string();
    }

    let existing_cookie = extract_cookie(&headers, SESSION_COOKIE);
    let (session_id, session_token, _) = state
        .db
        .ensure_session(existing_cookie.as_deref(), Some(&owner_name))?;

    let (project, member, member_token) = state.db.create_project_with_files(
        &session_id,
        &title,
        "Imported from ZIP archive",
        &extracted.main_file,
        &owner_name,
        extracted.files,
    )?;

    let files = state.db.list_files(&project.id)?;

    let mut resp = (
        StatusCode::CREATED,
        Json(json!({
            "project": project,
            "member": member,
            "member_token": member_token,
            "files": files,
        })),
    )
        .into_response();
    resp.headers_mut()
        .insert(header::SET_COOKIE, session_cookie_header(&session_token));
    Ok(resp)
}

pub async fn export_project_zip(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<TokenQuery>,
    Path(project_id): Path<String>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let records = state.db.list_files_with_content(&project_id)?;
    let pairs: Vec<(String, Vec<u8>)> = records
        .into_iter()
        .map(|r| (r.meta.path, r.content))
        .collect();

    let zip_bytes = build_project_zip(&pairs)?;
    let safe_slug: String = project
        .title
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '-' })
        .collect();
    let slug = safe_slug.trim_matches('-');
    let filename = if slug.is_empty() {
        "rustlatex-project.zip".to_string()
    } else {
        format!("{}.zip", slug)
    };

    let mut resp = Response::new(axum::body::Body::from(zip_bytes));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/zip"),
    );
    if let Ok(cd) = HeaderValue::from_str(&format!("attachment; filename=\"{}\"", filename)) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    }
    Ok(resp)
}
