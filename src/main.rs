use rustlatex::{AppState, build_router, db::Database};
use std::{env, io};
use tokio::net::TcpListener;
use tracing_subscriber::{EnvFilter, fmt};

#[tokio::main]
async fn main() -> io::Result<()> {
    fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("rustlatex=info,tower_http=warn")),
        )
        .init();

    let address = env::var("RUSTLATEX_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".into());
    let db_path = env::var("RUSTLATEX_DB_PATH").unwrap_or_else(|_| "data/rustlatex.db".into());

    let db = Database::open(&db_path).map_err(|e| {
        io::Error::other(format!("Failed to open SQLite database at '{}': {e}", db_path))
    })?;

    let state = AppState::new(db);
    let app = build_router(state);

    let listener = TcpListener::bind(&address).await?;
    let local_addr = listener.local_addr()?;
    println!("RustLaTex listening on http://{}", local_addr);
    tracing::info!("SQLite database: {}", db_path);

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("Shutting down RustLaTex gracefully...");
}
