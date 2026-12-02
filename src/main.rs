use rustlatex::{AppState, build_router, db::Database};
use std::{
    env, io,
    io::{BufRead, Write},
    time::Duration,
};
use tokio::net::TcpListener;
use tracing_subscriber::{EnvFilter, fmt};

#[tokio::main]
async fn main() -> io::Result<()> {
    let args: Vec<String> = env::args().collect();
    if args.iter().any(|a| a == "--mcp-stdio") {
        return run_mcp_stdio_bridge(&args).await;
    }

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

/// Zero-dependency native stdio-to-Streamable-HTTP MCP bridge built directly into `rustlatex`.
/// Usage:
///   rustlatex --mcp-stdio --url http://127.0.0.1:3000/api/projects/<id>/mcp --token <rlt_mcp_...>
/// Or set RUSTLATEX_MCP_URL and RUSTLATEX_MCP_TOKEN environment variables.
async fn run_mcp_stdio_bridge(args: &[String]) -> io::Result<()> {
    let mut url = env::var("RUSTLATEX_MCP_URL").unwrap_or_default();
    let mut token = env::var("RUSTLATEX_MCP_TOKEN").unwrap_or_default();

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--url" if i + 1 < args.len() => {
                url = args[i + 1].clone();
                i += 2;
            }
            "--token" if i + 1 < args.len() => {
                token = args[i + 1].clone();
                i += 2;
            }
            _ => i += 1,
        }
    }

    if url.trim().is_empty() {
        eprintln!("Usage: rustlatex --mcp-stdio --url <MCP_ENDPOINT_URL> --token <MCP_TOKEN>");
        return Err(io::Error::new(io::ErrorKind::InvalidInput, "Missing --url"));
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(60))
        .build()
        .map_err(|e| io::Error::other(format!("HTTP client init failed: {e}")))?;

    let stdin = io::stdin();
    let mut stdout = io::stdout();

    for line_res in stdin.lock().lines() {
        let line = line_res?;
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let Ok(json_body) = serde_json::from_str::<serde_json::Value>(trimmed) else {
            eprintln!("[rustlatex-mcp-stdio] Ignoring invalid JSON line");
            continue;
        };

        let mut req = client
            .post(&url)
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .json(&json_body);
        if !token.trim().is_empty() {
            req = req.bearer_auth(token.trim());
        }

        match req.send().await {
            Ok(resp) => {
                let status = resp.status();
                let text = resp.text().await.unwrap_or_default();
                if status == reqwest::StatusCode::ACCEPTED || text.trim().is_empty() {
                    continue;
                }
                if !status.is_success() {
                    let id = json_body.get("id").cloned().unwrap_or(serde_json::Value::Null);
                    let err_rpc = serde_json::json!({
                        "jsonrpc": "2.0",
                        "id": id,
                        "error": {
                            "code": -32000,
                            "message": format!("HTTP {}: {}", status.as_u16(), text.trim())
                        }
                    });
                    writeln!(stdout, "{}", err_rpc)?;
                } else {
                    writeln!(stdout, "{}", text.trim())?;
                }
                stdout.flush()?;
            }
            Err(err) => {
                let id = json_body.get("id").cloned().unwrap_or(serde_json::Value::Null);
                let err_rpc = serde_json::json!({
                    "jsonrpc": "2.0",
                    "id": id,
                    "error": {
                        "code": -32001,
                        "message": format!("Bridge connection error: {err}")
                    }
                });
                writeln!(stdout, "{}", err_rpc)?;
                stdout.flush()?;
            }
        }
    }
    Ok(())
}
