use axum::{
    http::{HeaderValue, StatusCode, Uri, header},
    response::{Html, IntoResponse, Response},
};
use rust_embed::Embed;

#[derive(Embed)]
#[folder = "web/dist/"]
struct DistAssets;

pub async fn serve_static_or_spa(uri: Uri) -> Response {
    let raw_path = uri.path().trim_start_matches('/');
    let path = if raw_path.is_empty() {
        "index.html"
    } else {
        raw_path
    };

    if let Some(file) = DistAssets::get(path) {
        return asset_response(path, file.data.into_owned());
    }

    // SPA fallback for client routes (/project/:id, /invite/:token, etc.)
    if !path.starts_with("api/") && !path.starts_with("ws/") {
        if let Some(index) = DistAssets::get("index.html") {
            return asset_response("index.html", index.data.into_owned());
        }
        return Html(include_str!("../web/index.html")).into_response();
    }

    StatusCode::NOT_FOUND.into_response()
}

fn asset_response(path: &str, bytes: Vec<u8>) -> Response {
    let mime = mime_guess::from_path(path).first_or_octet_stream();
    let mut resp = Response::new(axum::body::Body::from(bytes));
    if let Ok(ct) = HeaderValue::from_str(mime.as_ref()) {
        resp.headers_mut().insert(header::CONTENT_TYPE, ct);
    }
    if path.starts_with("assets/") {
        resp.headers_mut().insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=31536000, immutable"),
        );
    } else {
        resp.headers_mut().insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-cache"),
        );
    }
    resp
}
