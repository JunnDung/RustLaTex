use axum::{
    Json,
    extract::{Path, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use serde_json::json;

use crate::{
    AppState,
    auth::{
        ApiError, SESSION_COOKIE, extract_cookie, require_project_member, require_project_owner,
        resolve_existing_session, session_cookie_header,
    },
    build::{detect_available_engines, resolve_engine},
    templates::list_templates,
};

#[derive(Deserialize)]
pub struct CreateProjectRequest {
    pub title: Option<String>,
    pub description: Option<String>,
    pub template: Option<String>,
    pub owner_name: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdateProjectRequest {
    pub title: Option<String>,
    pub description: Option<String>,
    pub main_file: Option<String>,
    pub compiler: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateInviteRequest {
    pub label: Option<String>,
    pub role: Option<String>,
    pub expires_in_seconds: Option<i64>,
    pub max_uses: Option<i64>,
}

#[derive(Deserialize)]
pub struct RedeemInviteRequest {
    pub display_name: Option<String>,
}

pub async fn get_capabilities() -> impl IntoResponse {
    let resolved_auto = resolve_engine("auto").unwrap_or_else(|_| "builtin".to_string());
    Json(json!({
        "templates": list_templates(),
        "engines": detect_available_engines(),
        "resolved_auto_engine": resolved_auto,
        "version": env!("CARGO_PKG_VERSION"),
        "license": "MIT",
    }))
}

pub async fn get_session_info(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, ApiError> {
    if let Some((session_id, display_name)) = resolve_existing_session(&state.db, &headers)? {
        let projects = state.db.list_projects_for_session(&session_id)?;
        Ok(Json(json!({
            "authenticated": true,
            "display_name": display_name,
            "projects": projects,
        })))
    } else {
        Ok(Json(json!({
            "authenticated": false,
            "display_name": null,
            "projects": [],
        })))
    }
}

pub async fn list_projects(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, ApiError> {
    let Some((session_id, _)) = resolve_existing_session(&state.db, &headers)? else {
        return Ok(Json(json!({ "projects": [] })));
    };
    let projects = state.db.list_projects_for_session(&session_id)?;
    Ok(Json(json!({ "projects": projects })))
}

pub async fn create_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateProjectRequest>,
) -> Result<Response, ApiError> {
    let existing_cookie = extract_cookie(&headers, SESSION_COOKIE);
    let owner_name = req
        .owner_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Owner");
    let (session_id, session_token, _) = state
        .db
        .ensure_session(existing_cookie.as_deref(), Some(owner_name))?;

    let title = req
        .title
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Untitled LaTeX Project");
    let description = req.description.as_deref().unwrap_or("");
    let template_id = req.template.as_deref().unwrap_or("article");

    let (project, member, member_token) = state.db.create_project_from_template(
        &session_id,
        title,
        description,
        template_id,
        owner_name,
    )?;

    let mut resp = (
        StatusCode::CREATED,
        Json(json!({
            "project": project,
            "member": member,
            "member_token": member_token,
        })),
    )
        .into_response();
    resp.headers_mut()
        .insert(header::SET_COOKIE, session_cookie_header(&session_token));
    Ok(resp)
}

pub async fn get_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let files = state.db.list_files(&project_id)?;
    let members = state.db.list_members(&project_id)?;
    let latest_build = state.db.get_latest_build(&project_id)?;
    let last_good_page_count = state.db.get_last_good_page_count(&project_id)?;
    let invites = if member.role == "owner" {
        state.db.list_invites(&project_id)?
    } else {
        vec![]
    };
    let comments = state.db.list_comments(&project_id)?;
    let snapshots = state.db.list_snapshots(&project_id)?;
    let chat_messages = state.db.list_chat_messages(&project_id, 100)?;
    let proposals = state.db.list_ai_proposals(&project_id)?;
    let mcp_tokens = state.db.list_mcp_tokens(&project_id)?;
    let mcp_audit = state.db.list_mcp_audit(&project_id, 50)?;

    Ok(Json(json!({
        "project": project,
        "me": member,
        "files": files,
        "members": members,
        "invites": invites,
        "latest_build": latest_build,
        "last_good_page_count": last_good_page_count,
        "comments": comments,
        "snapshots": snapshots,
        "chat_messages": chat_messages,
        "proposals": proposals,
        "mcp_tokens": mcp_tokens,
        "mcp_audit": mcp_audit,
        "available_engines": detect_available_engines(),
    })))
}

pub async fn update_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<UpdateProjectRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner = require_project_owner(&state.db, &headers, &project_id)?;

    if let Some(ref t) = req.title
        && t.trim().is_empty()
    {
        return Err(ApiError::bad_request("Project title cannot be empty"));
    }
    if let Some(ref mf) = req.main_file {
        let exists = state.db.get_file_by_path(&project_id, mf)?.is_some();
        if !exists {
            return Err(ApiError::bad_request(format!(
                "Main file '{}' does not exist in project",
                mf
            )));
        }
    }
    if let Some(ref c) = req.compiler
        && !matches!(
            c.as_str(),
            "auto" | "tectonic" | "xelatex" | "pdflatex" | "lualatex" | "builtin"
        )
    {
        return Err(ApiError::bad_request("Unsupported compiler engine"));
    }

    let project = state
        .db
        .update_project_settings(
            &project_id,
            req.title.as_deref(),
            req.description.as_deref(),
            req.main_file.as_deref(),
            req.compiler.as_deref(),
        )?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "project_updated",
                "project": project,
            }),
        )
        .await;

    Ok(Json(json!({ "project": project })))
}

pub async fn delete_project(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner = require_project_owner(&state.db, &headers, &project_id)?;
    state.sync.disconnect_project(&project_id).await;
    let deleted = state.db.delete_project(&project_id)?;
    if !deleted {
        return Err(ApiError::not_found("Project not found"));
    }
    Ok(Json(json!({ "deleted": true })))
}

pub async fn create_invite(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateInviteRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let owner = require_project_owner(&state.db, &headers, &project_id)?;
    let expires_in = req.expires_in_seconds.unwrap_or(86400).clamp(1, 30 * 86400);
    if let Some(max_uses) = req.max_uses
        && max_uses <= 0
    {
        return Err(ApiError::bad_request("max_uses must be positive"));
    }

    let role = req.role.as_deref().unwrap_or("editor");
    if !matches!(role, "editor" | "viewer") {
        return Err(ApiError::bad_request("Invite role must be 'editor' or 'viewer'"));
    }

    let (invite, token) = state.db.create_invite(
        &project_id,
        &owner.id,
        req.label.as_deref().unwrap_or("Team Invite"),
        role,
        expires_in,
        req.max_uses,
    )?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "invite": invite,
            "token": token,
            "invite_path": format!("/invite/{}", token),
        })),
    ))
}

pub async fn list_invites(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner = require_project_owner(&state.db, &headers, &project_id)?;
    let invites = state.db.list_invites(&project_id)?;
    Ok(Json(json!({ "invites": invites })))
}

pub async fn revoke_invite(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, invite_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner = require_project_owner(&state.db, &headers, &project_id)?;
    let ok = state.db.revoke_invite(&project_id, &invite_id)?;
    if !ok {
        return Err(ApiError::not_found("Invite not found or already revoked"));
    }
    Ok(Json(json!({ "revoked": true, "invite_id": invite_id })))
}

pub async fn inspect_invite(
    State(state): State<AppState>,
    Path(token): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let Some((invite, project_title)) = state.db.inspect_invite_token(&token)? else {
        return Err(ApiError::not_found("Invitation link is invalid"));
    };
    let expired = chrono::DateTime::parse_from_rfc3339(&invite.expires_at)
        .map(|dt| chrono::Utc::now() > dt.with_timezone(&chrono::Utc))
        .unwrap_or(true);
    let exhausted = invite.max_uses.is_some_and(|m| invite.use_count >= m);
    let active = invite.revoked_at.is_none() && !expired && !exhausted;

    Ok(Json(json!({
        "valid": active,
        "expired": expired,
        "revoked": invite.revoked_at.is_some(),
        "exhausted": exhausted,
        "project_title": project_title,
        "label": invite.label,
        "role": invite.role,
        "expires_at": invite.expires_at,
    })))
}

pub async fn redeem_invite(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(token): Path<String>,
    Json(req): Json<RedeemInviteRequest>,
) -> Result<Response, ApiError> {
    let existing_cookie = extract_cookie(&headers, SESSION_COOKIE);
    let display_name = req.display_name.as_deref().unwrap_or("");
    let (session_id, session_token, _) = state
        .db
        .ensure_session(existing_cookie.as_deref(), Some(display_name))?;

    match state.db.redeem_invite(&token, &session_id, display_name)? {
        Ok((project, member, member_token)) => {
            state
                .sync
                .broadcast_project_event(
                    &project.id,
                    json!({
                        "type": "member_joined",
                        "member": member,
                    }),
                )
                .await;
            let mut resp = (
                StatusCode::OK,
                Json(json!({
                    "project": project,
                    "member": member,
                    "member_token": member_token,
                })),
            )
                .into_response();
            resp.headers_mut()
                .insert(header::SET_COOKIE, session_cookie_header(&session_token));
            Ok(resp)
        }
        Err("invite_not_found") => Err(ApiError::not_found("Invitation not found")),
        Err("invite_revoked") => Err(ApiError::new(
            StatusCode::GONE,
            "invite_revoked",
            "Invitation link has been deactivated",
        )),
        Err("invite_expired") => Err(ApiError::new(
            StatusCode::GONE,
            "invite_expired",
            "Invitation link has expired",
        )),
        Err("invite_exhausted") => Err(ApiError::new(
            StatusCode::GONE,
            "invite_exhausted",
            "Invitation link has reached its usage limit",
        )),
        Err(other) => Err(ApiError::bad_request(other)),
    }
}

pub async fn list_members(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let members = state.db.list_members(&project_id)?;
    Ok(Json(json!({ "members": members })))
}

pub async fn revoke_member(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, member_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _owner = require_project_owner(&state.db, &headers, &project_id)?;
    let ok = state.db.revoke_member(&project_id, &member_id)?;
    if !ok {
        return Err(ApiError::bad_request(
            "Member not found, already revoked, or cannot revoke project owner",
        ));
    }

    // Immediately terminate all live WebSocket connections of this member for this project!
    state.sync.kick_member(&project_id, &member_id).await;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "member_revoked",
                "member_id": member_id,
            }),
        )
        .await;

    Ok(Json(json!({ "revoked": true, "member_id": member_id })))
}
