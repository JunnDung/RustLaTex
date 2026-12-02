use axum::{
    Json,
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
};
use serde::Deserialize;
use serde_json::json;

use crate::{
    AppState,
    auth::{ApiError, require_project_member},
};

#[derive(Deserialize)]
pub struct CreateCommentRequest {
    pub file_path: String,
    pub line_number: i64,
    pub body: String,
}

#[derive(Deserialize)]
pub struct UpdateCommentRequest {
    pub resolved: bool,
}

pub async fn list_comments(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let comments = state.db.list_comments(&project_id)?;
    Ok(Json(json!({ "comments": comments })))
}

pub async fn create_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateCommentRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let file_path = req.file_path.trim();
    if file_path.is_empty() {
        return Err(ApiError::bad_request("Comment file_path cannot be empty"));
    }
    let body = req.body.trim();
    if body.is_empty() {
        return Err(ApiError::bad_request("Comment body cannot be empty"));
    }
    if body.chars().count() > 4000 {
        return Err(ApiError::bad_request("Comment body is too long (max 4000 chars)"));
    }
    let line = req.line_number.max(1);
    let comment = state
        .db
        .create_comment(&project_id, file_path, line, &member, body)?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "comment_added",
                "comment": comment,
            }),
        )
        .await;

    Ok((StatusCode::CREATED, Json(json!({ "comment": comment }))))
}

pub async fn update_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(String, String)>,
    Json(req): Json<UpdateCommentRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let Some(comment) = state
        .db
        .set_comment_resolved(&project_id, &comment_id, req.resolved)?
    else {
        return Err(ApiError::not_found("Comment not found"));
    };

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "comment_updated",
                "comment": comment,
            }),
        )
        .await;

    Ok(Json(json!({ "comment": comment })))
}

pub async fn delete_comment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, comment_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let ok = state.db.delete_comment(&project_id, &comment_id)?;
    if !ok {
        return Err(ApiError::not_found("Comment not found"));
    }

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "comment_deleted",
                "comment_id": comment_id,
            }),
        )
        .await;

    Ok(Json(json!({ "deleted": true })))
}
