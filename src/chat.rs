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
pub struct SendChatRequest {
    pub body: String,
}

pub async fn list_chat(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let messages = state.db.list_chat_messages(&project_id, 100)?;
    Ok(Json(json!({ "messages": messages })))
}

pub async fn send_chat(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<SendChatRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let trimmed = req.body.trim();
    if trimmed.is_empty() {
        return Err(ApiError::bad_request("Chat message cannot be empty"));
    }
    if trimmed.chars().count() > 2000 {
        return Err(ApiError::bad_request("Chat message is too long (max 2000 chars)"));
    }
    let msg = state.db.create_chat_message(&project_id, &member, trimmed)?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "chat_message",
                "message": msg,
            }),
        )
        .await;

    Ok((StatusCode::CREATED, Json(json!({ "message": msg }))))
}
