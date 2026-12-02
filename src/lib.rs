pub mod ai;
pub mod archive;
pub mod auth;
pub mod bibtex;
pub mod build;
pub mod chat;
pub mod comments;
pub mod db;
pub mod export;
pub mod files;
pub mod git_sync;
pub mod history;
pub mod latex_pdf;
pub mod mcp;
pub mod projects;
pub mod sync;
pub mod templates;
pub mod web;

use axum::{
    Router,
    extract::DefaultBodyLimit,
    routing::{delete, get, patch, post},
};
use std::{sync::LazyLock, time::Duration};
use tower_http::trace::TraceLayer;

use crate::{
    auth::ApiError,
    build::BuildCoordinator,
    db::Database,
    mcp::McpTaskStore,
    sync::SyncHub,
};

static SHARED_HTTP_CLIENT: LazyLock<Result<reqwest::Client, String>> = LazyLock::new(|| {
    reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(15))
        .pool_max_idle_per_host(8)
        .user_agent(format!(
            "RustLaTex/{} (https://github.com/JunnDung/RustLaTex; mailto:team@rustlatex.local)",
            env!("CARGO_PKG_VERSION")
        ))
        .build()
        .map_err(|e| format!("HTTP client error: {e}"))
});

/// Returns a lazily-initialized, connection-pooled HTTP client shared across AI, BibTeX, and MCP handlers.
/// Callers set per-request timeouts via `.timeout(...)` (or omit it for long-lived SSE streams).
pub fn shared_http_client() -> Result<&'static reqwest::Client, ApiError> {
    SHARED_HTTP_CLIENT
        .as_ref()
        .map_err(|msg| ApiError::internal(msg.clone()))
}

#[derive(Clone)]
pub struct AppState {
    pub db: Database,
    pub sync: SyncHub,
    pub builds: BuildCoordinator,
    pub tasks: McpTaskStore,
}

impl AppState {
    pub fn new(db: Database) -> Self {
        Self {
            db,
            sync: SyncHub::new(),
            builds: BuildCoordinator::new(),
            tasks: McpTaskStore::new(),
        }
    }
}

pub fn build_router(state: AppState) -> Router {
    Router::new()
        // Health & metadata
        .route("/api/health", get(|| async { "ok" }))
        .route("/api/capabilities", get(projects::get_capabilities))
        .route("/api/session", get(projects::get_session_info))
        // Legacy example route kept for backwards compatibility
        .route(
            "/example.tex",
            get(|| async { include_str!("../examples/article/main.tex") }),
        )
        // Projects & ZIP import
        .route(
            "/api/projects",
            get(projects::list_projects).post(projects::create_project),
        )
        .route(
            "/api/projects/import-zip",
            post(archive::import_zip_project)
                .layer(DefaultBodyLimit::max(archive::MAX_ZIP_UPLOAD_BYTES + 1024 * 1024)),
        )
        .route(
            "/api/projects/{project_id}",
            get(projects::get_project)
                .patch(projects::update_project)
                .delete(projects::delete_project),
        )
        // Invitations & members
        .route(
            "/api/projects/{project_id}/invites",
            get(projects::list_invites).post(projects::create_invite),
        )
        .route(
            "/api/projects/{project_id}/invites/{invite_id}",
            delete(projects::revoke_invite),
        )
        .route("/api/invites/{token}", get(projects::inspect_invite))
        .route("/api/invites/{token}/redeem", post(projects::redeem_invite))
        .route(
            "/api/projects/{project_id}/members",
            get(projects::list_members),
        )
        .route(
            "/api/projects/{project_id}/members/{member_id}",
            delete(projects::revoke_member),
        )
        // Project files & binary uploads
        .route(
            "/api/projects/{project_id}/files",
            get(files::list_files).post(files::create_text_file),
        )
        .route(
            "/api/projects/{project_id}/files/upload",
            post(files::upload_files)
                .layer(DefaultBodyLimit::max(archive::MAX_ZIP_UPLOAD_BYTES)),
        )
        .route(
            "/api/projects/{project_id}/files/{file_id}",
            get(files::get_file_content)
                .patch(files::rename_file)
                .delete(files::delete_file),
        )
        .route(
            "/api/projects/{project_id}/files/{file_id}/raw",
            get(files::get_file_raw),
        )
        // ZIP export
        .route(
            "/api/projects/{project_id}/export.zip",
            get(archive::export_project_zip),
        )
        // PDF compilation, artifact & SyncTeX bidirectional jump
        .route(
            "/api/projects/{project_id}/builds",
            get(build::get_builds).post(build::trigger_build),
        )
        .route("/api/projects/{project_id}/pdf", get(build::get_latest_pdf))
        .route("/api/projects/{project_id}/synctex", get(build::lookup_synctex))
        // Publication Readiness & Multi-Format Export (arXiv .tar.gz/.zip/.tex, Markdown, HTML)
        .route(
            "/api/projects/{project_id}/readiness",
            get(export::get_readiness_report),
        )
        .route(
            "/api/projects/{project_id}/export/arxiv",
            get(export::export_arxiv_archive),
        )
        .route(
            "/api/projects/{project_id}/export/markdown",
            get(export::export_markdown),
        )
        .route(
            "/api/projects/{project_id}/export/html",
            get(export::export_standalone_html),
        )
        // Version History (Snapshots & Diffs)
        .route(
            "/api/projects/{project_id}/snapshots",
            get(history::list_snapshots).post(history::create_snapshot),
        )
        .route(
            "/api/projects/{project_id}/snapshots/{snapshot_id}/diff",
            get(history::diff_snapshot),
        )
        .route(
            "/api/projects/{project_id}/snapshots/{snapshot_id}/restore",
            post(history::restore_snapshot),
        )
        // Collaborative Review Comments
        .route(
            "/api/projects/{project_id}/comments",
            get(comments::list_comments).post(comments::create_comment),
        )
        .route(
            "/api/projects/{project_id}/comments/{comment_id}",
            patch(comments::update_comment).delete(comments::delete_comment),
        )
        // Team Chat
        .route(
            "/api/projects/{project_id}/chat",
            get(chat::list_chat).post(chat::send_chat),
        )
        // Project-Wide Search & Full-Spec MCP Server + Keys + Audit + Proposals + AI Assist
        .route(
            "/api/projects/{project_id}/search",
            get(mcp::search_project_files),
        )
        .route(
            "/api/projects/{project_id}/mcp",
            post(mcp::mcp_endpoint).get(mcp::mcp_method_not_allowed),
        )
        .route(
            "/api/projects/{project_id}/mcp/tokens",
            get(mcp::list_mcp_tokens).post(mcp::create_mcp_token),
        )
        .route(
            "/api/projects/{project_id}/mcp/tokens/{token_id}",
            delete(mcp::revoke_mcp_token),
        )
        .route(
            "/api/projects/{project_id}/mcp/audit",
            get(mcp::list_mcp_audit),
        )
        .route(
            "/api/projects/{project_id}/proposals",
            get(mcp::list_proposals).post(mcp::create_proposal),
        )
        .route(
            "/api/projects/{project_id}/proposals/{proposal_id}/diff",
            get(mcp::diff_proposal),
        )
        .route(
            "/api/projects/{project_id}/proposals/{proposal_id}/accept",
            post(mcp::accept_proposal),
        )
        .route(
            "/api/projects/{project_id}/proposals/{proposal_id}/reject",
            post(mcp::reject_proposal),
        )
        .route(
            "/api/projects/{project_id}/ai/context",
            get(ai::get_ai_context_bundle),
        )
        .route(
            "/api/projects/{project_id}/ai/models",
            post(ai::list_ai_models),
        )
        .route(
            "/api/projects/{project_id}/ai/assist",
            post(ai::run_ai_assist),
        )
        .route(
            "/api/projects/{project_id}/ai/stream",
            post(ai::stream_ai_assist),
        )
        .route(
            "/api/projects/{project_id}/ai/ocr",
            post(ai::run_image_to_latex_ocr)
                .layer(DefaultBodyLimit::max(14 * 1024 * 1024)),
        )
        // DOI / arXiv / OpenAlex Literature Search, Citation Audit & BibTeX Formatter
        .route(
            "/api/projects/{project_id}/bibtex/lookup",
            post(bibtex::lookup_citation),
        )
        .route(
            "/api/projects/{project_id}/bibtex/search",
            post(bibtex::search_literature),
        )
        .route(
            "/api/projects/{project_id}/bibtex/append",
            post(bibtex::append_citation),
        )
        .route(
            "/api/projects/{project_id}/bibtex/audit",
            get(bibtex::audit_bibliography),
        )
        .route(
            "/api/projects/{project_id}/bibtex/format",
            post(bibtex::format_bibtex),
        )
        // Native Git History Bundle Export
        .route(
            "/api/projects/{project_id}/git/status",
            get(git_sync::get_git_status),
        )
        .route(
            "/api/projects/{project_id}/git/bundle",
            get(git_sync::export_git_bundle),
        )
        // Real-time Yrs CRDT WebSocket
        .route("/ws/projects/{project_id}", get(sync::ws_project_handler))
        // Embedded Frontend SPA
        .fallback(web::serve_static_or_spa)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

#[cfg(test)]
mod tests {
    use super::shared_http_client;

    #[test]
    fn test_shared_http_client_reuses_singleton() {
        let c1 = shared_http_client().expect("shared client init");
        let c2 = shared_http_client().expect("shared client reuse");
        assert!(std::ptr::eq(c1, c2));
    }
}
