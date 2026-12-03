use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, HeaderValue, header},
    response::{IntoResponse, Response},
};
use serde_json::json;
use std::process::Stdio;
use std::time::Duration;
use tokio::process::Command;

use crate::{
    AppState,
    auth::{ApiError, require_project_member},
    files::TokenQuery,
};

async fn git_available() -> Option<String> {
    let out = Command::new("git")
        .arg("--version")
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
        .await
        .ok()?;
    if out.status.success() {
        Some(String::from_utf8_lossy(&out.stdout).trim().to_string())
    } else {
        None
    }
}

pub async fn get_git_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let snapshots = state.db.list_snapshots(&project_id)?;
    let git_version = git_available().await;

    Ok(Json(json!({
        "git_available": git_version.is_some(),
        "git_version": git_version,
        "commit_count": snapshots.len() + 1,
        "branch": "main",
        "project_revision": project.revision,
        "bundle_url": format!("/api/projects/{}/git/bundle", project_id),
        "clone_hint": format!("git clone {}.bundle {}", slugify(&project.title), slugify(&project.title)),
    })))
}

fn slugify(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut prev_dash = false;
    for c in s.chars() {
        if c.is_ascii_alphanumeric() || c == '_' {
            out.push(c.to_ascii_lowercase());
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    let trimmed = out.trim_matches('-');
    if trimmed.is_empty() {
        "rustlatex-repo".to_string()
    } else {
        trimmed.to_string()
    }
}

async fn run_git(
    repo_dir: &std::path::Path,
    no_hooks_dir: &std::path::Path,
    args: &[&str],
    author_name: Option<&str>,
    date: Option<&str>,
) -> Result<(), ApiError> {
    let clean_author = author_name
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("RustLaTex");
    let mut cmd = Command::new("git");
    cmd.arg("-c")
        .arg("commit.gpgsign=false")
        .arg("-c")
        .arg("core.autocrlf=false")
        .arg("-c")
        .arg("core.fsmonitor=false")
        .arg("-c")
        .arg(format!("core.hooksPath={}", no_hooks_dir.display()))
        .args(args)
        .current_dir(repo_dir)
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("GIT_AUTHOR_NAME", clean_author)
        .env("GIT_AUTHOR_EMAIL", "team@rustlatex.local")
        .env("GIT_COMMITTER_NAME", clean_author)
        .env("GIT_COMMITTER_EMAIL", "team@rustlatex.local")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    if let Some(d) = date {
        cmd.env("GIT_AUTHOR_DATE", d).env("GIT_COMMITTER_DATE", d);
    }

    let out = tokio::time::timeout(Duration::from_secs(20), cmd.output())
        .await
        .map_err(|_| ApiError::internal("Git command timed out"))?
        .map_err(|e| ApiError::internal(format!("Failed spawning git: {e}")))?;

    if !out.status.success() {
        let stderr = String::from_utf8_lossy(&out.stderr);
        return Err(ApiError::internal(format!("Git error: {}", stderr.trim())));
    }
    Ok(())
}

fn clear_working_tree(repo_dir: &std::path::Path) -> std::io::Result<()> {
    for entry in std::fs::read_dir(repo_dir)? {
        let entry = entry?;
        if entry.file_name() == ".git" {
            continue;
        }
        let p = entry.path();
        if p.is_dir() {
            std::fs::remove_dir_all(p)?;
        } else {
            std::fs::remove_file(p)?;
        }
    }
    Ok(())
}

fn is_reserved_git_path(path: &str) -> bool {
    let normalized = path.replace('\\', "/");
    if normalized.is_empty() || normalized.starts_with('/') {
        return true;
    }
    normalized
        .split('/')
        .any(|seg| seg.eq_ignore_ascii_case(".git") || seg == "..")
}

/// Materializes all project snapshots chronologically plus the current working tree into
/// a genuine Git repository and streams a portable `.bundle` that anyone can `git clone`.
pub async fn export_git_bundle(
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

    if git_available().await.is_none() {
        return Err(ApiError::bad_request(
            "Git CLI is not installed on this server. Export ZIP instead or run via Docker.",
        ));
    }

    let mut snapshots = state.db.list_snapshots(&project_id)?;
    // list_snapshots returns newest-first; replay oldest -> newest for authentic Git history
    snapshots.reverse();

    let mut snapshot_payloads = Vec::with_capacity(snapshots.len());
    for snap in &snapshots {
        if let Some((meta, files)) = state.db.get_snapshot_files(&project_id, &snap.id)? {
            snapshot_payloads.push((meta, files));
        }
    }
    let current_files = state.db.list_files_with_content(&project_id)?;

    let tmp = tempfile::tempdir().map_err(|e| ApiError::internal(format!("Tempdir error: {e}")))?;
    let repo_dir = tmp.path().join("repo");
    let no_hooks_dir = tmp.path().join("no-hooks");
    let bundle_path = tmp.path().join("project.bundle");
    std::fs::create_dir_all(&repo_dir)
        .map_err(|e| ApiError::internal(format!("Failed creating repo dir: {e}")))?;
    std::fs::create_dir_all(&no_hooks_dir)
        .map_err(|e| ApiError::internal(format!("Failed creating hooks dir: {e}")))?;

    run_git(&repo_dir, &no_hooks_dir, &["init", "-b", "main"], None, None).await?;

    for (meta, files) in snapshot_payloads {
        clear_working_tree(&repo_dir)
            .map_err(|e| ApiError::internal(format!("Tree reset failed: {e}")))?;
        for f in files {
            if is_reserved_git_path(&f.path) {
                continue;
            }
            let dest = repo_dir.join(&f.path);
            if let Some(parent) = dest.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            std::fs::write(&dest, &f.content)
                .map_err(|e| ApiError::internal(format!("Write error: {e}")))?;
        }
        run_git(
            &repo_dir,
            &no_hooks_dir,
            &["add", "-A"],
            Some(&meta.author_name),
            Some(&meta.created_at),
        )
        .await?;
        let msg = format!("{} (rev #{})", meta.label, meta.revision);
        run_git(
            &repo_dir,
            &no_hooks_dir,
            &["commit", "--allow-empty", "-m", &msg],
            Some(&meta.author_name),
            Some(&meta.created_at),
        )
        .await?;
    }

    // Write latest live workspace files as the HEAD commit
    clear_working_tree(&repo_dir)
        .map_err(|e| ApiError::internal(format!("Tree reset failed: {e}")))?;
    for f in current_files {
        if is_reserved_git_path(&f.meta.path) {
            continue;
        }
        let dest = repo_dir.join(&f.meta.path);
        if let Some(parent) = dest.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        std::fs::write(&dest, &f.content)
            .map_err(|e| ApiError::internal(format!("Write error: {e}")))?;
    }
    run_git(&repo_dir, &no_hooks_dir, &["add", "-A"], None, None).await?;
    let head_msg = format!("Workspace state at rev #{}", project.revision);
    run_git(
        &repo_dir,
        &no_hooks_dir,
        &["commit", "--allow-empty", "-m", &head_msg],
        Some("RustLaTex"),
        Some(&project.updated_at),
    )
    .await?;

    let bundle_str = bundle_path.to_string_lossy().to_string();
    run_git(
        &repo_dir,
        &no_hooks_dir,
        &["bundle", "create", &bundle_str, "--all"],
        None,
        None,
    )
    .await?;

    let bundle_bytes = std::fs::read(&bundle_path)
        .map_err(|e| ApiError::internal(format!("Failed reading git bundle: {e}")))?;

    let filename = format!("{}.bundle", slugify(&project.title));
    let mut resp = Response::new(axum::body::Body::from(bundle_bytes));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/octet-stream"),
    );
    if let Ok(cd) = HeaderValue::from_str(&format!("attachment; filename=\"{}\"", filename)) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    }
    Ok(resp)
}

#[cfg(test)]
mod tests {
    use super::{is_reserved_git_path, slugify};

    #[test]
    fn test_slugify_collapses_dashes_and_handles_empty() {
        assert_eq!(slugify("My  -- Paper!"), "my-paper");
        assert_eq!(slugify("NeurIPS_2026 Draft"), "neurips_2026-draft");
        assert_eq!(slugify("!!!"), "rustlatex-repo");
        assert_eq!(slugify("   "), "rustlatex-repo");
    }

    #[test]
    fn test_reserved_git_path_detection() {
        assert!(is_reserved_git_path(".git/config"));
        assert!(is_reserved_git_path("sub/.GIT/hooks"));
        assert!(is_reserved_git_path(".git\\HEAD"));
        assert!(is_reserved_git_path("../outside.tex"));
        assert!(is_reserved_git_path("/etc/passwd"));
        assert!(is_reserved_git_path(""));
        assert!(!is_reserved_git_path(".gitignore"));
        assert!(!is_reserved_git_path("sections/git_notes.tex"));
    }
}
