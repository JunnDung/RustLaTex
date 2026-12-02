use rustlatex::{AppState, build_router, db::Database, mcp::LATEST_MCP_VERSION};
use std::{
    collections::HashMap,
    env, io,
    io::{BufRead, Write},
    sync::{Arc, Mutex},
    time::Duration,
};
use tokio::{net::TcpListener, task::JoinHandle};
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
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sigterm) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sigterm.recv().await;
        } else {
            std::future::pending::<()>().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
    tracing::info!("Shutting down RustLaTex gracefully...");
}

/// Zero-dependency native stdio-to-Streamable-HTTP MCP 2026-07-28 bridge built into `rustlatex`.
/// Supports stateless per-request metadata, `server/discover`, `subscriptions/listen` live SSE streams,
/// and legacy `2025-xx` backward compatibility.
/// Usage:
///   rustlatex --mcp-stdio --url http://127.0.0.1:3000/api/projects/<id>/mcp --token <rlt_mcp_...>
/// Or set RUSTLATEX_MCP_URL and RUSTLATEX_MCP_TOKEN environment variables.
async fn run_mcp_stdio_bridge(args: &[String]) -> io::Result<()> {
    let mut url = env::var("RUSTLATEX_MCP_URL").unwrap_or_default();
    let mut token = env::var("RUSTLATEX_MCP_TOKEN").unwrap_or_default();

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--url" => {
                let Some(val) = args.get(i + 1) else {
                    eprintln!("Error: --url requires a value");
                    return Err(io::Error::new(
                        io::ErrorKind::InvalidInput,
                        "Missing value for --url",
                    ));
                };
                url = val.clone();
                i += 2;
            }
            "--token" => {
                let Some(val) = args.get(i + 1) else {
                    eprintln!("Error: --token requires a value");
                    return Err(io::Error::new(
                        io::ErrorKind::InvalidInput,
                        "Missing value for --token",
                    ));
                };
                token = val.clone();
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

    // Separate client without a hard total-request timeout for long-lived `subscriptions/listen` SSE streams
    let stream_client = reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(15))
        .build()
        .map_err(|e| io::Error::other(format!("HTTP stream client init failed: {e}")))?;

    let stdout = Arc::new(Mutex::new(io::stdout()));
    let mut active_streams: HashMap<String, JoinHandle<()>> = HashMap::new();

    let (line_tx, mut line_rx) = tokio::sync::mpsc::unbounded_channel::<String>();
    std::thread::spawn(move || {
        let stdin = io::stdin();
        for line in stdin.lock().lines().map_while(Result::ok) {
            if line_tx.send(line).is_err() {
                break;
            }
        }
    });

    while let Some(line) = line_rx.recv().await {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let Ok(json_body) = serde_json::from_str::<serde_json::Value>(trimmed) else {
            eprintln!("[rustlatex-mcp-stdio] Ignoring invalid JSON line");
            continue;
        };

        let method = json_body["method"].as_str().unwrap_or("");

        // Cancel a running `subscriptions/listen` SSE task if client sends `notifications/cancelled`
        if method == "notifications/cancelled"
            && let Some(req_id) = json_body["params"].get("requestId")
        {
            let key = req_id.to_string();
            if let Some(handle) = active_streams.remove(&key) {
                handle.abort();
            }
        }

        // Determine protocol version header to send (respect explicit client version if set)
        let proto_ver = json_body["params"]["_meta"]["io.modelcontextprotocol/protocolVersion"]
            .as_str()
            .or_else(|| json_body["_meta"]["io.modelcontextprotocol/protocolVersion"].as_str())
            .or_else(|| {
                if method == "initialize" {
                    json_body["params"]["protocolVersion"].as_str()
                } else {
                    None
                }
            })
            .unwrap_or(LATEST_MCP_VERSION);

        let is_stream_req = method == "subscriptions/listen";
        let http = if is_stream_req { &stream_client } else { &client };

        let mut req = http
            .post(&url)
            .header("Content-Type", "application/json")
            .header("Accept", "application/json, text/event-stream")
            .header("MCP-Protocol-Version", proto_ver)
            .json(&json_body);
        if !method.is_empty() {
            req = req.header("Mcp-Method", method);
        }
        if let Some(tool_or_prompt) = json_body["params"]["name"].as_str()
            && !tool_or_prompt.is_empty()
        {
            req = req.header("Mcp-Name", tool_or_prompt);
        }
        if !token.trim().is_empty() {
            req = req.bearer_auth(token.trim());
        }

        match req.send().await {
            Ok(mut resp) => {
                let status = resp.status();
                let is_sse = resp
                    .headers()
                    .get("content-type")
                    .and_then(|v| v.to_str().ok())
                    .map(|ct| ct.contains("text/event-stream"))
                    .unwrap_or(false);

                if is_sse && status.is_success() {
                    let stdout_clone = Arc::clone(&stdout);
                    let sub_key = json_body
                        .get("id")
                        .map(|v| v.to_string())
                        .unwrap_or_else(|| "default".to_string());
                    let handle = tokio::spawn(async move {
                        let mut buf = String::new();
                        while let Ok(Some(chunk)) = resp.chunk().await {
                            buf.push_str(&String::from_utf8_lossy(&chunk));
                            while let Some(pos) = buf.find('\n') {
                                let raw_line = buf[..pos].trim_end_matches('\r').to_string();
                                buf.drain(..=pos);
                                if let Some(data) = raw_line.strip_prefix("data:") {
                                    let payload = data.trim();
                                    if !payload.is_empty()
                                        && let Ok(mut out) = stdout_clone.lock()
                                    {
                                        let _ = writeln!(out, "{}", payload);
                                        let _ = out.flush();
                                    }
                                }
                            }
                        }
                    });
                    active_streams.insert(sub_key, handle);
                    continue;
                }

                let text = resp.text().await.unwrap_or_default();
                if status == reqwest::StatusCode::ACCEPTED || text.trim().is_empty() {
                    continue;
                }
                let is_notification = json_body.get("id").is_none();
                if !status.is_success() {
                    if is_notification {
                        eprintln!(
                            "[rustlatex-mcp-stdio] Notification '{}' failed with HTTP {}: {}",
                            method,
                            status.as_u16(),
                            text.trim()
                        );
                        continue;
                    }
                    // Forward valid JSON-RPC protocol errors (e.g., -32022 UnsupportedProtocolVersionError) verbatim!
                    let is_jsonrpc_err = serde_json::from_str::<serde_json::Value>(text.trim())
                        .ok()
                        .and_then(|v| v.get("error").cloned())
                        .is_some();
                    if let Ok(mut out) = stdout.lock() {
                        if is_jsonrpc_err {
                            writeln!(out, "{}", text.trim())?;
                        } else {
                            let id = json_body.get("id").cloned().unwrap_or(serde_json::Value::Null);
                            let err_rpc = serde_json::json!({
                                "jsonrpc": "2.0",
                                "id": id,
                                "error": {
                                    "code": -32000,
                                    "message": format!("HTTP {}: {}", status.as_u16(), text.trim())
                                }
                            });
                            writeln!(out, "{}", err_rpc)?;
                        }
                        out.flush()?;
                    }
                } else if !is_notification
                    && let Ok(mut out) = stdout.lock()
                {
                    writeln!(out, "{}", text.trim())?;
                    out.flush()?;
                }
            }
            Err(err) => {
                if json_body.get("id").is_none() {
                    eprintln!("[rustlatex-mcp-stdio] Notification '{}' error: {err}", method);
                    continue;
                }
                let id = json_body.get("id").cloned().unwrap_or(serde_json::Value::Null);
                let err_rpc = serde_json::json!({
                    "jsonrpc": "2.0",
                    "id": id,
                    "error": {
                        "code": -32001,
                        "message": format!("Bridge connection error: {err}")
                    }
                });
                if let Ok(mut out) = stdout.lock() {
                    writeln!(out, "{}", err_rpc)?;
                    out.flush()?;
                }
            }
        }
    }

    for (_, handle) in active_streams {
        handle.abort();
    }
    Ok(())
}
