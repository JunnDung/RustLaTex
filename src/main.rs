use axum::{Router, response::Html, routing::get};
use std::{env, io};
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> io::Result<()> {
    let address = env::var("RUSTLATEX_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".into());
    let listener = TcpListener::bind(address).await?;
    println!("RustLaTex listening on http://{}", listener.local_addr()?);
    let app = Router::new()
        .route(
            "/",
            get(|| async { Html(include_str!("../web/index.html")) }),
        )
        .route(
            "/example.tex",
            get(|| async { include_str!("../examples/article/main.tex") }),
        );
    axum::serve(listener, app).await
}
