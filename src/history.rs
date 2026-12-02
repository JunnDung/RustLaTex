use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use similar::{ChangeTag, TextDiff};
use std::collections::{BTreeSet, HashMap};

use crate::{
    AppState,
    auth::{ApiError, require_project_editor, require_project_member},
};

#[derive(Deserialize)]
pub struct CreateSnapshotRequest {
    pub label: Option<String>,
}

#[derive(Deserialize)]
pub struct DiffQuery {
    pub compare_to: Option<String>,
}

#[derive(Serialize)]
pub struct DiffLine {
    pub tag: &'static str, // "equal" | "insert" | "delete"
    pub old_line: Option<usize>,
    pub new_line: Option<usize>,
    pub text: String,
}

#[derive(Serialize)]
pub struct FileDiff {
    pub path: String,
    pub status: &'static str, // "modified" | "added" | "deleted" | "binary_changed" | "unchanged"
    pub additions: usize,
    pub deletions: usize,
    pub lines: Vec<DiffLine>,
}

pub async fn list_snapshots(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let snapshots = state.db.list_snapshots(&project_id)?;
    Ok(Json(json!({ "snapshots": snapshots })))
}

pub async fn create_snapshot(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<CreateSnapshotRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let label = req.label.as_deref().unwrap_or("");
    let snapshot = state
        .db
        .create_snapshot(&project_id, label, &member.display_name)?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "snapshot_created",
                "snapshot": snapshot,
            }),
        )
        .await;

    Ok((StatusCode::CREATED, Json(json!({ "snapshot": snapshot }))))
}

pub async fn diff_snapshot(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<DiffQuery>,
    Path((project_id, snapshot_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let Some((base_meta, base_files)) = state.db.get_snapshot_files(&project_id, &snapshot_id)? else {
        return Err(ApiError::not_found("Snapshot not found"));
    };

    let (target_label, target_map): (String, HashMap<String, (bool, Vec<u8>)>) =
        if let Some(other_id) = q.compare_to.as_deref().filter(|s| !s.is_empty()) {
            let Some((other_meta, other_files)) =
                state.db.get_snapshot_files(&project_id, other_id)?
            else {
                return Err(ApiError::not_found("Comparison snapshot not found"));
            };
            (
                other_meta.label,
                other_files
                    .into_iter()
                    .map(|f| (f.path, (f.is_binary, f.content)))
                    .collect(),
            )
        } else {
            let current = state.db.list_files_with_content(&project_id)?;
            (
                "Current Workspace".to_string(),
                current
                    .into_iter()
                    .map(|f| (f.meta.path, (f.meta.is_binary, f.content)))
                    .collect(),
            )
        };

    let base_map: HashMap<String, (bool, Vec<u8>)> = base_files
        .into_iter()
        .map(|f| (f.path, (f.is_binary, f.content)))
        .collect();

    let mut all_paths = BTreeSet::new();
    for k in base_map.keys() {
        all_paths.insert(k.clone());
    }
    for k in target_map.keys() {
        all_paths.insert(k.clone());
    }

    let mut diffs = Vec::new();
    for path in all_paths {
        let left = base_map.get(&path);
        let right = target_map.get(&path);

        match (left, right) {
            (Some((lb, lbytes)), Some((rb, rbytes))) => {
                if lbytes == rbytes {
                    continue;
                }
                if *lb || *rb {
                    diffs.push(FileDiff {
                        path,
                        status: "binary_changed",
                        additions: 0,
                        deletions: 0,
                        lines: vec![],
                    });
                    continue;
                }
                let ltxt = String::from_utf8_lossy(lbytes);
                let rtxt = String::from_utf8_lossy(rbytes);
                let (lines, additions, deletions) = compute_line_diff(&ltxt, &rtxt);
                diffs.push(FileDiff {
                    path,
                    status: "modified",
                    additions,
                    deletions,
                    lines,
                });
            }
            (None, Some((rb, rbytes))) => {
                if *rb {
                    diffs.push(FileDiff {
                        path,
                        status: "added",
                        additions: 0,
                        deletions: 0,
                        lines: vec![],
                    });
                } else {
                    let rtxt = String::from_utf8_lossy(rbytes);
                    let (lines, additions, deletions) = compute_line_diff("", &rtxt);
                    diffs.push(FileDiff {
                        path,
                        status: "added",
                        additions,
                        deletions,
                        lines,
                    });
                }
            }
            (Some((lb, lbytes)), None) => {
                if *lb {
                    diffs.push(FileDiff {
                        path,
                        status: "deleted",
                        additions: 0,
                        deletions: 0,
                        lines: vec![],
                    });
                } else {
                    let ltxt = String::from_utf8_lossy(lbytes);
                    let (lines, additions, deletions) = compute_line_diff(&ltxt, "");
                    diffs.push(FileDiff {
                        path,
                        status: "deleted",
                        additions,
                        deletions,
                        lines,
                    });
                }
            }
            (None, None) => {}
        }
    }

    Ok(Json(json!({
        "base": base_meta,
        "target_label": target_label,
        "files": diffs,
    })))
}

fn compute_line_diff(old: &str, new: &str) -> (Vec<DiffLine>, usize, usize) {
    let diff = TextDiff::from_lines(old, new);
    let mut lines = Vec::new();
    let mut additions = 0;
    let mut deletions = 0;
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
        lines.push(DiffLine {
            tag,
            old_line: change.old_index().map(|i| i + 1),
            new_line: change.new_index().map(|i| i + 1),
            text: change.value().trim_end_matches(&['\r', '\n'][..]).to_string(),
        });
    }
    (lines, additions, deletions)
}

pub async fn restore_snapshot(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((project_id, snapshot_id)): Path<(String, String)>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    let Some(new_rev) = state
        .db
        .restore_snapshot(&project_id, &snapshot_id, &member.id)?
    else {
        return Err(ApiError::not_found("Snapshot not found"));
    };

    // Clear cached Yrs docs so all connected browsers cleanly re-sync from restored state
    state.sync.invalidate_project_docs(&project_id).await;
    let files = state.db.list_files(&project_id)?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "project_restored",
                "snapshot_id": snapshot_id,
                "revision": new_rev,
                "files": files,
                "restored_by": member.display_name,
            }),
        )
        .await;

    Ok(Json(json!({
        "restored": true,
        "revision": new_rev,
        "files": files,
    })))
}
