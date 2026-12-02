use axum::{
    Json,
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde_json::json;

use crate::db::{Database, Member};

pub const SESSION_COOKIE: &str = "rustlatex_session";

#[derive(Debug)]
pub struct ApiError {
    pub status: StatusCode,
    pub code: &'static str,
    pub message: String,
}

impl ApiError {
    pub fn new(status: StatusCode, code: &'static str, message: impl Into<String>) -> Self {
        Self {
            status,
            code,
            message: message.into(),
        }
    }

    pub fn bad_request(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::BAD_REQUEST, "bad_request", msg)
    }

    pub fn unauthorized(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::UNAUTHORIZED, "unauthorized", msg)
    }

    pub fn forbidden(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::FORBIDDEN, "forbidden", msg)
    }

    pub fn not_found(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::NOT_FOUND, "not_found", msg)
    }

    pub fn conflict(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::CONFLICT, "conflict", msg)
    }

    pub fn internal(msg: impl Into<String>) -> Self {
        Self::new(StatusCode::INTERNAL_SERVER_ERROR, "internal_error", msg)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (
            self.status,
            Json(json!({
                "error": self.code,
                "message": self.message
            })),
        )
            .into_response()
    }
}

impl From<rusqlite::Error> for ApiError {
    fn from(err: rusqlite::Error) -> Self {
        ApiError::internal(format!("Database error: {err}"))
    }
}

pub fn extract_cookie(headers: &HeaderMap, name: &str) -> Option<String> {
    let raw = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in raw.split(';') {
        let part = part.trim();
        if let Some((k, v)) = part.split_once('=')
            && k.trim() == name
        {
            let val = v.trim();
            if !val.is_empty() {
                return Some(val.to_string());
            }
        }
    }
    None
}

pub fn extract_bearer(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::AUTHORIZATION)?.to_str().ok()?;
    raw.strip_prefix("Bearer ")
        .or_else(|| raw.strip_prefix("bearer "))
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub fn session_cookie_header(token: &str) -> HeaderValue {
    let safe_token: String = token
        .chars()
        .filter(|c| c.is_ascii_graphic() && *c != ';' && *c != '"')
        .collect();
    let val = format!(
        "{}={}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000",
        SESSION_COOKIE, safe_token
    );
    HeaderValue::from_str(&val).unwrap_or_else(|_| {
        HeaderValue::from_static("rustlatex_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
    })
}

/// Authenticate a request against a specific project, checking both Bearer token
/// (individual member token or session token) and the `rustlatex_session` cookie.
/// Also accepts an optional query token (used by WebSockets or embedded PDF/download links).
pub fn require_project_member(
    db: &Database,
    headers: &HeaderMap,
    query_token: Option<&str>,
    project_id: &str,
) -> Result<Member, ApiError> {
    let mut candidates = Vec::new();
    if let Some(t) = query_token.filter(|s| !s.is_empty()) {
        candidates.push(t.to_string());
    }
    if let Some(t) = extract_bearer(headers) {
        candidates.push(t);
    }
    if let Some(t) = extract_cookie(headers, SESSION_COOKIE) {
        candidates.push(t);
    }

    if candidates.is_empty() {
        return Err(ApiError::unauthorized("Authentication required"));
    }

    for token in &candidates {
        if let Some(member) = db.find_active_member_by_token(token, project_id)? {
            return Ok(member);
        }
        if let Some((session_id, _)) = db.find_session_id_by_token(token)?
            && let Some(member) = db.find_active_member_for_session(&session_id, project_id)?
        {
            return Ok(member);
        }
    }

    Err(ApiError::forbidden(
        "Access denied: membership missing or revoked for this project",
    ))
}

pub fn require_project_owner(
    db: &Database,
    headers: &HeaderMap,
    project_id: &str,
) -> Result<Member, ApiError> {
    let member = require_project_member(db, headers, None, project_id)?;
    if member.role != "owner" {
        return Err(ApiError::forbidden("Only the project owner can perform this action"));
    }
    Ok(member)
}

pub fn require_project_editor(
    db: &Database,
    headers: &HeaderMap,
    project_id: &str,
) -> Result<Member, ApiError> {
    let member = require_project_member(db, headers, None, project_id)?;
    if member.role == "viewer" {
        return Err(ApiError::forbidden(
            "Read-only viewers cannot modify project files or snapshots",
        ));
    }
    Ok(member)
}

pub fn resolve_existing_session(
    db: &Database,
    headers: &HeaderMap,
) -> Result<Option<(String, String)>, ApiError> {
    if let Some(tok) = extract_bearer(headers)
        && let Some(s) = db.find_session_id_by_token(&tok)?
    {
        return Ok(Some(s));
    }
    if let Some(tok) = extract_cookie(headers, SESSION_COOKIE)
        && let Some(s) = db.find_session_id_by_token(&tok)?
    {
        return Ok(Some(s));
    }
    Ok(None)
}
