use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use flate2::read::GzDecoder;
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{
    collections::{HashMap, HashSet},
    env,
    io::Read,
    path::{Path as StdPath, PathBuf},
    process::Stdio,
    sync::{Arc, LazyLock, Mutex},
    time::{Duration, Instant},
};
use tokio::process::Command;

use crate::{
    AppState,
    auth::{ApiError, require_project_member},
    db::{BuildRecord, Diagnostic, QuickFix, SyncTexEntry},
    files::TokenQuery,
    latex_pdf::compile_latex_builtin,
};

#[derive(Debug, Clone, Serialize)]
pub struct EngineInfo {
    pub id: String,
    pub name: String,
    pub available: bool,
    pub description: String,
}

#[derive(Clone, Default)]
pub struct BuildCoordinator {
    active: Arc<Mutex<HashMap<String, String>>>,
}

pub struct BuildGuard {
    active: Arc<Mutex<HashMap<String, String>>>,
    project_id: String,
    released: bool,
}

impl BuildGuard {
    pub fn set_build_id(&self, build_id: &str) {
        let mut guard = self.active.lock().unwrap_or_else(|e| e.into_inner());
        guard.insert(self.project_id.clone(), build_id.to_string());
    }

    pub fn release(mut self) {
        let mut guard = self.active.lock().unwrap_or_else(|e| e.into_inner());
        guard.remove(&self.project_id);
        self.released = true;
    }
}

impl Drop for BuildGuard {
    fn drop(&mut self) {
        if !self.released {
            let mut guard = self.active.lock().unwrap_or_else(|e| e.into_inner());
            guard.remove(&self.project_id);
        }
    }
}

impl BuildCoordinator {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn try_acquire(&self, project_id: &str, placeholder: &str) -> Result<BuildGuard, String> {
        let mut guard = self.active.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(existing) = guard.get(project_id) {
            return Err(existing.clone());
        }
        guard.insert(project_id.to_string(), placeholder.to_string());
        Ok(BuildGuard {
            active: Arc::clone(&self.active),
            project_id: project_id.to_string(),
            released: false,
        })
    }

    pub fn is_active(&self, project_id: &str) -> bool {
        let guard = self.active.lock().unwrap_or_else(|e| e.into_inner());
        guard.contains_key(project_id)
    }
}

#[derive(Deserialize, Default)]
pub struct TriggerBuildRequest {
    pub engine: Option<String>,
}

fn find_binary(env_override: Option<&str>, name: &str) -> Option<PathBuf> {
    if let Some(var) = env_override
        && let Ok(p) = env::var(var)
    {
        let trimmed = p.trim();
        if !trimmed.is_empty() {
            let pb = PathBuf::from(trimmed);
            return pb.is_file().then_some(pb);
        }
    }
    let path_var = env::var_os("PATH")?;
    for dir in env::split_paths(&path_var) {
        let candidate = dir.join(name);
        if candidate.is_file() {
            return Some(candidate);
        }
        #[cfg(windows)]
        {
            let exe = dir.join(format!("{}.exe", name));
            if exe.is_file() {
                return Some(exe);
            }
        }
    }
    None
}

pub fn detect_available_engines() -> Vec<EngineInfo> {
    let has_tectonic = find_binary(Some("RUSTLATEX_TECTONIC_BIN"), "tectonic").is_some();
    let has_xelatex = find_binary(None, "xelatex").is_some();
    let has_pdflatex = find_binary(None, "pdflatex").is_some();
    let has_lualatex = find_binary(None, "lualatex").is_some();
    let auto_target_label = if has_tectonic {
        "Tectonic"
    } else if has_xelatex {
        "XeLaTeX"
    } else if has_pdflatex {
        "pdfLaTeX"
    } else if has_lualatex {
        "LuaLaTeX"
    } else {
        "Fast-PDF"
    };

    vec![
        EngineInfo {
            id: "auto".to_string(),
            name: format!("Auto ({})", auto_target_label),
            available: true,
            description: "Uses Tectonic / XeLaTeX / pdfLaTeX / LuaLaTeX if installed, else built-in Rust Fast-PDF engine.".to_string(),
        },
        EngineInfo {
            id: "tectonic".to_string(),
            name: "Tectonic (Rust TeX)".to_string(),
            available: has_tectonic,
            description: "Modern self-contained XeTeX-based engine with isolated offline compilation.".to_string(),
        },
        EngineInfo {
            id: "xelatex".to_string(),
            name: "XeLaTeX".to_string(),
            available: has_xelatex,
            description: "Full Unicode & OpenType font TeX Live engine.".to_string(),
        },
        EngineInfo {
            id: "pdflatex".to_string(),
            name: "pdfLaTeX".to_string(),
            available: has_pdflatex,
            description: "Classic TeX Live PDF compiler.".to_string(),
        },
        EngineInfo {
            id: "lualatex".to_string(),
            name: "LuaLaTeX".to_string(),
            available: has_lualatex,
            description: "Modern Lua-scriptable TeX Live compiler.".to_string(),
        },
        EngineInfo {
            id: "builtin".to_string(),
            name: "Rust Fast-PDF (Built-in)".to_string(),
            available: true,
            description: "Zero-dependency embedded pure-Rust LaTeX validator & fast PDF generator (<5ms).".to_string(),
        },
    ]
}

pub fn resolve_engine(requested: &str) -> Result<String, ApiError> {
    match requested {
        "auto" => {
            if find_binary(Some("RUSTLATEX_TECTONIC_BIN"), "tectonic").is_some() {
                Ok("tectonic".to_string())
            } else if find_binary(None, "xelatex").is_some() {
                Ok("xelatex".to_string())
            } else if find_binary(None, "pdflatex").is_some() {
                Ok("pdflatex".to_string())
            } else if find_binary(None, "lualatex").is_some() {
                Ok("lualatex".to_string())
            } else {
                Ok("builtin".to_string())
            }
        }
        "tectonic" => {
            if find_binary(Some("RUSTLATEX_TECTONIC_BIN"), "tectonic").is_some() {
                Ok("tectonic".to_string())
            } else {
                Err(ApiError::bad_request(
                    "Tectonic is not installed on this server. Select 'auto' or 'builtin', or run via Docker.",
                ))
            }
        }
        "xelatex" | "pdflatex" | "lualatex" => {
            if find_binary(None, requested).is_some() {
                Ok(requested.to_string())
            } else {
                Err(ApiError::bad_request(format!(
                    "'{}' is not installed on this server.",
                    requested
                )))
            }
        }
        "builtin" => Ok("builtin".to_string()),
        _ => Err(ApiError::bad_request(format!(
            "Unsupported compiler engine '{}'",
            requested
        ))),
    }
}

pub async fn trigger_build(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    body: Option<Json<TriggerBuildRequest>>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_member(&state.db, &headers, None, &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    let requested_engine = body
        .and_then(|b| b.0.engine)
        .unwrap_or_else(|| project.compiler.clone());
    let engine = resolve_engine(&requested_engine)?;

    // Enforce ONE active build per project; if already building, seamlessly join the active build.
    // The RAII BuildGuard ensures the slot is always released on errors, panics, or cancellation.
    let build_guard = match state.builds.try_acquire(&project_id, "pending") {
        Ok(guard) => guard,
        Err(_active_id) => {
            let latest = state.db.get_latest_build(&project_id)?;
            return Ok((
                StatusCode::ACCEPTED,
                Json(json!({
                    "status": "joined_in_flight",
                    "build": latest,
                    "project": project,
                })),
            ));
        }
    };

    // Snapshot committed files & revision atomically from SQLite
    let source_revision = project.revision;
    let main_file = project.main_file.clone();
    let files_list = state.db.list_files_with_content(&project_id)?;

    let build_row = state.db.create_build(
        &project_id,
        source_revision,
        &engine,
        Some(&member.display_name),
    )?;
    build_guard.set_build_id(&build_row.id);

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "build_started",
                "build": build_row,
            }),
        )
        .await;

    let file_map: HashMap<String, Vec<u8>> = files_list
        .into_iter()
        .map(|f| (f.meta.path, f.content))
        .collect();

    let started = Instant::now();
    let result = run_isolated_compile(&engine, &main_file, &file_map).await;
    let duration_ms = started.elapsed().as_millis() as i64;

    let finished_build: BuildRecord = state.db.finish_build_with_synctex(
        &build_row.id,
        &project_id,
        source_revision,
        &engine,
        result.succeeded,
        result.pdf.as_deref(),
        &result.log,
        &result.diagnostics,
        &result.synctex,
        result.page_count,
        duration_ms,
    )?;

    build_guard.release();

    let updated_project = state.db.get_project(&project_id)?;

    state
        .sync
        .broadcast_project_event(
            &project_id,
            json!({
                "type": "build_finished",
                "build": finished_build,
                "project": updated_project,
            }),
        )
        .await;

    Ok((
        StatusCode::OK,
        Json(json!({
            "build": finished_build,
            "project": updated_project,
        })),
    ))
}

pub async fn get_builds(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let builds = state.db.list_builds(&project_id, 20)?;
    let project = state.db.get_project(&project_id)?;
    Ok(Json(json!({
        "builds": builds,
        "latest": builds.first(),
        "project": project,
    })))
}

pub async fn get_latest_pdf(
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
    let Some((build_id, build_rev, pdf_bytes)) = state.db.get_last_good_pdf(&project_id)? else {
        return Err(ApiError::not_found("No successful PDF build available yet"));
    };

    let mut resp = Response::new(axum::body::Body::from(pdf_bytes));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/pdf"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("no-store"),
    );
    if let Ok(v) = HeaderValue::from_str(&build_id) {
        resp.headers_mut().insert("X-RustLaTex-Build-Id", v);
    }
    if let Ok(v) = HeaderValue::from_str(&build_rev.to_string()) {
        resp.headers_mut().insert("X-RustLaTex-Build-Revision", v);
    }
    if let Ok(v) = HeaderValue::from_str(&project.revision.to_string()) {
        resp.headers_mut().insert("X-RustLaTex-Current-Revision", v);
    }
    Ok(resp)
}

#[derive(Deserialize, Default)]
pub struct SyncTexQuery {
    pub file: Option<String>,
    pub line: Option<usize>,
    pub page: Option<usize>,
    pub token: Option<String>,
}

/// Forward (file+line -> PDF page) & reverse (PDF page -> file+line) SyncTeX lookup
/// backed by both external TeX `.synctex.gz` and Built-in Fast-PDF source maps.
pub async fn lookup_synctex(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<SyncTexQuery>,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let Some(idx) = state.db.get_last_good_synctex(&project_id)? else {
        return Err(ApiError::not_found("No compiled PDF SyncTeX index available yet"));
    };
    let build_id = idx.build_id;
    let engine = idx.engine;
    let build_rev = idx.source_revision;
    let page_count = idx.page_count;
    let entries = idx.entries;

    let total_pages = page_count.max(entries.iter().map(|e| e.page).max().unwrap_or(1));

    // Forward SyncTeX: source file + line -> PDF page
    if let Some(ref file_raw) = q.file {
        let target_line = q.line.unwrap_or(1);
        let norm = file_raw.replace('\\', "/").trim_start_matches("./").to_string();
        let mut best: Option<&SyncTexEntry> = None;
        let mut best_dist = usize::MAX;
        for e in &entries {
            if e.file == norm || e.file.ends_with(&format!("/{}", norm)) {
                let dist = e.line.abs_diff(target_line);
                // Prefer the closest line <= target_line on ties
                let better = dist < best_dist
                    || (dist == best_dist
                        && best.map(|b| e.line <= target_line && b.line > target_line).unwrap_or(false));
                if better {
                    best_dist = dist;
                    best = Some(e);
                }
            }
        }
        let page = best.map(|e| e.page).unwrap_or(1).clamp(1, total_pages);
        return Ok(Json(json!({
            "mode": "forward",
            "build_id": build_id,
            "engine": engine,
            "build_revision": build_rev,
            "total_pages": total_pages,
            "file": norm,
            "line": target_line,
            "page": page,
            "matched_line": best.map(|e| e.line),
            "has_synctex": !entries.is_empty(),
        })));
    }

    // Reverse SyncTeX: PDF page -> source file + lines
    if let Some(page_req) = q.page {
        let clamped = page_req.clamp(1, total_pages);
        let matches: Vec<&SyncTexEntry> = entries.iter().filter(|e| e.page == clamped).collect();
        let primary = matches
            .first()
            .copied()
            .or_else(|| entries.iter().min_by_key(|e| e.page.abs_diff(clamped)));
        return Ok(Json(json!({
            "mode": "reverse",
            "build_id": build_id,
            "engine": engine,
            "build_revision": build_rev,
            "total_pages": total_pages,
            "page": clamped,
            "file": primary.map(|e| e.file.clone()),
            "line": primary.map(|e| e.line),
            "targets": matches.into_iter().take(20).cloned().collect::<Vec<_>>(),
            "has_synctex": !entries.is_empty(),
        })));
    }

    Ok(Json(json!({
        "mode": "summary",
        "build_id": build_id,
        "engine": engine,
        "build_revision": build_rev,
        "total_pages": total_pages,
        "entries_count": entries.len(),
        "has_synctex": !entries.is_empty(),
    })))
}

pub struct CompileResult {
    pub succeeded: bool,
    pub pdf: Option<Vec<u8>>,
    pub log: String,
    pub diagnostics: Vec<Diagnostic>,
    pub synctex: Vec<SyncTexEntry>,
    pub page_count: usize,
}

pub async fn run_isolated_compile(
    engine: &str,
    main_file: &str,
    files: &HashMap<String, Vec<u8>>,
) -> CompileResult {
    if engine == "builtin" {
        let files_owned = files.clone();
        let main_owned = main_file.to_string();
        let out = tokio::task::spawn_blocking(move || {
            compile_latex_builtin(&files_owned, &main_owned)
        })
        .await;
        return match out {
            Ok(o) => CompileResult {
                succeeded: o.succeeded,
                pdf: o.pdf,
                log: o.log,
                diagnostics: o.diagnostics,
                synctex: o.synctex,
                page_count: o.page_count,
            },
            Err(e) => CompileResult {
                succeeded: false,
                pdf: None,
                log: format!("Internal build worker panic: {e}"),
                diagnostics: vec![Diagnostic {
                    file: main_file.to_string(),
                    line: Some(1),
                    severity: "error".to_string(),
                    message: format!("Internal build error: {e}"),
                    context: None,
                    hint: None,
                    quick_fix: None,
                }],
                synctex: vec![],
                page_count: 0,
            },
        };
    }

    // External isolated worker (Tectonic / XeLaTeX / pdfLaTeX / LuaLaTeX)
    let timeout_secs: u64 = env::var("RUSTLATEX_BUILD_TIMEOUT_SECS")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(45)
        .clamp(5, 300);

    let temp_root = match tempfile::tempdir() {
        Ok(d) => d,
        Err(e) => {
            return CompileResult {
                succeeded: false,
                pdf: None,
                log: format!("Failed to create isolated temp dir: {e}"),
                diagnostics: vec![],
                synctex: vec![],
                page_count: 0,
            };
        }
    };
    let src_dir = temp_root.path().join("src");
    let out_dir = temp_root.path().join("out");
    if let Err(e) = std::fs::create_dir_all(&src_dir).and_then(|_| std::fs::create_dir_all(&out_dir)) {
        return CompileResult {
            succeeded: false,
            pdf: None,
            log: format!("Failed preparing build dirs: {e}"),
            diagnostics: vec![],
            synctex: vec![],
            page_count: 0,
        };
    }

    // Write immutable project snapshot to isolated src_dir
    for (rel_path, content) in files {
        let dest = src_dir.join(rel_path);
        if let Some(parent) = dest.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        if let Err(e) = std::fs::write(&dest, content) {
            return CompileResult {
                succeeded: false,
                pdf: None,
                log: format!("Failed writing snapshot file '{}': {e}", rel_path),
                diagnostics: vec![],
                synctex: vec![],
                page_count: 0,
            };
        }
    }

    let main_path = src_dir.join(main_file);
    if !main_path.is_file() {
        return CompileResult {
            succeeded: false,
            pdf: None,
            log: format!("Main file '{}' does not exist in snapshot.", main_file),
            diagnostics: vec![Diagnostic {
                file: main_file.to_string(),
                line: Some(1),
                severity: "error".to_string(),
                message: format!("Main file '{}' not found", main_file),
                context: None,
                hint: Some("Choose an existing .tex file as Main File from the sidebar.".to_string()),
                quick_fix: None,
            }],
            synctex: vec![],
            page_count: 0,
        };
    }

    let mut cmd = if engine == "tectonic" {
        let bin = find_binary(Some("RUSTLATEX_TECTONIC_BIN"), "tectonic")
            .unwrap_or_else(|| PathBuf::from("tectonic"));
        let mut c = Command::new(bin);
        c.arg("--outdir").arg(&out_dir);
        c.arg("--keep-logs");
        c.arg("--synctex");
        if let Ok(bundle) = env::var("RUSTLATEX_TECTONIC_BUNDLE")
            && !bundle.trim().is_empty()
        {
            c.arg("-b").arg(bundle.trim());
        } else if env::var("RUSTLATEX_TECTONIC_OFFLINE").ok().as_deref() == Some("1") {
            c.arg("--only-cached");
        }
        c.arg(&main_path);
        c
    } else {
        let bin = find_binary(None, engine).unwrap_or_else(|| PathBuf::from(engine));
        let mut c = Command::new(bin);
        c.arg("-no-shell-escape")
            .arg("-interaction=nonstopmode")
            .arg("-file-line-error")
            .arg("-halt-on-error")
            .arg("-synctex=1")
            .arg("-output-directory")
            .arg(&out_dir)
            .arg(&main_path);
        c
    };

    cmd.current_dir(&src_dir)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    // Strip proxy env vars when offline bundle mode is active
    if env::var("RUSTLATEX_TECTONIC_OFFLINE").ok().as_deref() == Some("1") {
        cmd.env("HTTP_PROXY", "http://127.0.0.1:0")
            .env("HTTPS_PROXY", "http://127.0.0.1:0");
    }

    let output = match tokio::time::timeout(Duration::from_secs(timeout_secs), cmd.output()).await {
        Ok(Ok(out)) => out,
        Ok(Err(e)) => {
            return CompileResult {
                succeeded: false,
                pdf: None,
                log: format!("Failed to spawn compiler '{}': {e}", engine),
                diagnostics: vec![Diagnostic {
                    file: main_file.to_string(),
                    line: Some(1),
                    severity: "error".to_string(),
                    message: format!("Compiler '{}' execution failed: {e}", engine),
                    context: None,
                    hint: Some("Switch engine to 'auto' or 'builtin', or run RustLaTex via Docker with Tectonic.".to_string()),
                    quick_fix: Some(QuickFix {
                        label: "Switch to Built-in Fast-PDF".to_string(),
                        action: "switch_engine".to_string(),
                        file: main_file.to_string(),
                        line: None,
                        text: "builtin".to_string(),
                    }),
                }],
                synctex: vec![],
                page_count: 0,
            };
        }
        Err(_) => {
            let hint = if engine == "tectonic" {
                "First Tectonic build downloads TeX packages (warm the cache once or raise RUSTLATEX_BUILD_TIMEOUT_SECS); also check for infinite TeX macro loops."
            } else {
                "Check for infinite TeX macro loops or raise RUSTLATEX_BUILD_TIMEOUT_SECS."
            };
            return CompileResult {
                succeeded: false,
                pdf: None,
                log: format!(
                    "Compilation timed out after {} seconds (killed isolated worker).",
                    timeout_secs
                ),
                diagnostics: vec![Diagnostic {
                    file: main_file.to_string(),
                    line: None,
                    severity: "error".to_string(),
                    message: format!("Build exceeded {}s timeout limit", timeout_secs),
                    context: None,
                    hint: Some(hint.to_string()),
                    quick_fix: None,
                }],
                synctex: vec![],
                page_count: 0,
            };
        }
    };

    let stem = StdPath::new(main_file)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("main");
    let pdf_path = out_dir.join(format!("{}.pdf", stem));
    let log_path = out_dir.join(format!("{}.log", stem));
    let synctex_gz_path = out_dir.join(format!("{}.synctex.gz", stem));
    let synctex_plain_path = out_dir.join(format!("{}.synctex", stem));

    let mut combined_log = String::new();
    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    if !stdout.is_empty() {
        combined_log.push_str(&stdout);
        combined_log.push('\n');
    }
    if !stderr.is_empty() {
        combined_log.push_str(&stderr);
        combined_log.push('\n');
    }
    if let Ok(log_file) = std::fs::read_to_string(&log_path) {
        combined_log.push_str("\n--- TeX Log ---\n");
        combined_log.push_str(&log_file);
    }

    let known_files: HashSet<String> = files.keys().cloned().collect();
    let diagnostics = parse_tex_log(&combined_log, main_file, &known_files);

    if output.status.success()
        && let Ok(pdf_bytes) = std::fs::read(&pdf_path)
        && pdf_bytes.starts_with(b"%PDF")
    {
        let synctex_raw = read_synctex_text(&synctex_gz_path, &synctex_plain_path);
        let (synctex, page_count) = if let Some(raw) = synctex_raw {
            parse_synctex_text(&raw, &known_files, main_file)
        } else {
            (vec![], 1)
        };
        return CompileResult {
            succeeded: true,
            pdf: Some(pdf_bytes),
            log: combined_log,
            diagnostics,
            synctex,
            page_count,
        };
    }

    let mut final_diags = diagnostics;
    if !final_diags.iter().any(|d| d.severity == "error") {
        final_diags.push(Diagnostic {
            file: main_file.to_string(),
            line: None,
            severity: "error".to_string(),
            message: format!("Compilation with '{}' failed (exit {:?})", engine, output.status.code()),
            context: None,
            hint: Some("Open the Raw Log tab for complete compiler output.".to_string()),
            quick_fix: None,
        });
    }

    CompileResult {
        succeeded: false,
        pdf: None,
        log: combined_log,
        diagnostics: final_diags,
        synctex: vec![],
        page_count: 0,
    }
}

fn read_synctex_text(gz_path: &StdPath, plain_path: &StdPath) -> Option<String> {
    if let Ok(bytes) = std::fs::read(gz_path) {
        let mut decoder = GzDecoder::new(&bytes[..]);
        let mut text = String::new();
        if decoder.read_to_string(&mut text).is_ok() && !text.is_empty() {
            return Some(text);
        }
    }
    std::fs::read_to_string(plain_path).ok()
}

/// Parses standard SyncTeX v1 text (from `tectonic --synctex`, `pdflatex/xelatex/lualatex -synctex=1`)
/// into deduplicated `(file, line, page)` anchors for bidirectional PDF/Source navigation.
///
/// Filters TeX output-routine shipout wrapper boxes (`[tag,line:...` opened at the start of each
/// page when `\clearpage`, `\end{document}`, or page overflow triggers `\shipout`) so reverse
/// SyncTeX jumps to the first real typeset content on each page and forward SyncTeX does not
/// attribute overflow trigger lines to the previous page.
pub fn parse_synctex_text(
    raw: &str,
    known_files: &HashSet<String>,
    main_file: &str,
) -> (Vec<SyncTexEntry>, usize) {
    const MAX_ENTRIES: usize = 4000;
    let mut tag_to_file: HashMap<usize, String> = HashMap::new();
    let mut entries: Vec<SyncTexEntry> = Vec::new();
    let mut current_page: usize = 0;
    let mut max_page: usize = 1;

    let mut shipout_wrapper: Option<(usize, usize)> = None;
    let mut page_primary: Vec<SyncTexEntry> = Vec::new();
    let mut page_primary_seen: HashSet<(String, usize)> = HashSet::new();
    let mut page_wrapper: Vec<SyncTexEntry> = Vec::new();
    let mut page_wrapper_seen: HashSet<(String, usize)> = HashSet::new();

    let flush_page = |entries: &mut Vec<SyncTexEntry>,
                      primary: &mut Vec<SyncTexEntry>,
                      primary_seen: &mut HashSet<(String, usize)>,
                      wrapper: &mut Vec<SyncTexEntry>,
                      wrapper_seen: &mut HashSet<(String, usize)>,
                      shipout: &mut Option<(usize, usize)>| {
        let source = if !primary.is_empty() {
            primary.drain(..)
        } else {
            wrapper.drain(..)
        };
        for item in source {
            if entries.len() >= MAX_ENTRIES {
                break;
            }
            entries.push(item);
        }
        primary.clear();
        primary_seen.clear();
        wrapper.clear();
        wrapper_seen.clear();
        *shipout = None;
    };

    for raw_line in raw.lines() {
        let line = raw_line.trim();
        if let Some(rest) = line.strip_prefix("Input:") {
            if let Some((tag_str, path_str)) = rest.split_once(':')
                && let Ok(tag) = tag_str.trim().parse::<usize>()
            {
                let norm = path_str.trim().replace('\\', "/");
                if let Some(matched) = resolve_known_file_opt(&norm, known_files) {
                    tag_to_file.insert(tag, matched);
                } else if path_matches_suffix(&norm, main_file) {
                    tag_to_file.insert(tag, main_file.to_string());
                }
            }
            continue;
        }
        if let Some(rest) = line.strip_prefix('{')
            && let Ok(p) = rest.trim().parse::<usize>()
        {
            flush_page(
                &mut entries,
                &mut page_primary,
                &mut page_primary_seen,
                &mut page_wrapper,
                &mut page_wrapper_seen,
                &mut shipout_wrapper,
            );
            current_page = p;
            if p > max_page {
                max_page = p;
            }
            continue;
        }
        if let Some(rest) = line.strip_prefix('}')
            && rest.trim().parse::<usize>().is_ok()
        {
            flush_page(
                &mut entries,
                &mut page_primary,
                &mut page_primary_seen,
                &mut page_wrapper,
                &mut page_wrapper_seen,
                &mut shipout_wrapper,
            );
            current_page = 0;
            continue;
        }
        if current_page == 0 || entries.len() >= MAX_ENTRIES {
            continue;
        }
        // Standard SyncTeX node records: h<tag>,<line>:..., v<tag>,<line>:..., x<tag>,<line>:..., (<tag>,<line>:..., [<tag>,<line>:...
        let first = line.as_bytes().first().copied().unwrap_or(0);
        if matches!(first, b'h' | b'v' | b'x' | b'k' | b'g' | b'$' | b'(' | b'[')
            && let Some(colon) = line.find(':')
        {
            let head = &line[1..colon];
            if let Some((tag_s, line_s)) = head.split_once(',')
                && let (Ok(tag), Ok(src_line)) = (tag_s.parse::<usize>(), line_s.parse::<usize>())
                && src_line > 0
            {
                // TeX's page shipout container opens with `[tag,line:` immediately under `{p`.
                if first == b'['
                    && shipout_wrapper.is_none()
                    && page_primary.is_empty()
                    && page_wrapper.is_empty()
                {
                    shipout_wrapper = Some((tag, src_line));
                }
                if let Some(file) = tag_to_file.get(&tag) {
                    let is_leaf_content = matches!(first, b'g' | b'x' | b'$' | b'v');
                    let is_wrapper = !is_leaf_content && shipout_wrapper == Some((tag, src_line));
                    if is_wrapper {
                        if page_wrapper_seen.insert((file.clone(), src_line)) {
                            page_wrapper.push(SyncTexEntry {
                                file: file.clone(),
                                line: src_line,
                                page: current_page,
                            });
                        }
                    } else if page_primary_seen.insert((file.clone(), src_line)) {
                        page_primary.push(SyncTexEntry {
                            file: file.clone(),
                            line: src_line,
                            page: current_page,
                        });
                    }
                }
            }
        }
    }

    flush_page(
        &mut entries,
        &mut page_primary,
        &mut page_primary_seen,
        &mut page_wrapper,
        &mut page_wrapper_seen,
        &mut shipout_wrapper,
    );
    (entries, max_page)
}

fn path_matches_suffix(normalized_path: &str, candidate: &str) -> bool {
    let trimmed = normalized_path.trim_start_matches("./");
    let cand = candidate.trim_start_matches("./");
    if trimmed == cand {
        return true;
    }
    trimmed
        .strip_suffix(cand)
        .is_some_and(|prefix| prefix.ends_with('/'))
}

fn resolve_known_file_opt(raw: &str, known: &HashSet<String>) -> Option<String> {
    let trimmed = raw.trim_start_matches("./");
    if known.contains(trimmed) {
        return Some(trimmed.to_string());
    }
    known
        .iter()
        .filter(|k| path_matches_suffix(trimmed, k))
        .max_by(|a, b| a.len().cmp(&b.len()).then_with(|| a.cmp(b)))
        .cloned()
}

static RE_LOG_FILE_LINE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^(?:error:\s*)?((?:[A-Za-z]:[\\/][^:\r\n]+\.tex|[^\s:]+\.tex)):(\d+):\s*(.+)$")
        .unwrap()
});
static RE_LOG_WARN_LINE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"Warning:\s*(.+?)\s+on input line\s+(\d+)").unwrap());
static RE_LOG_LNUM: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^l\.(\d+)\s*(.*)$").unwrap());

fn normalize_diag_msg(msg: &str) -> String {
    msg.trim()
        .trim_end_matches('.')
        .to_ascii_lowercase()
}

fn push_dedup_diagnostic(diagnostics: &mut Vec<Diagnostic>, incoming: Diagnostic, main_file: &str) {
    let incoming_norm = normalize_diag_msg(&incoming.message);
    if let Some(existing) = diagnostics.iter_mut().find(|d| {
        d.severity == incoming.severity
            && d.line == incoming.line
            && normalize_diag_msg(&d.message) == incoming_norm
    }) {
        if existing.file == main_file && incoming.file != main_file {
            existing.file = incoming.file;
        }
        if existing.context.is_none() && incoming.context.is_some() {
            existing.context = incoming.context;
        }
        if existing.hint.is_none() && incoming.hint.is_some() {
            existing.hint = incoming.hint;
        }
        if existing.quick_fix.is_none() && incoming.quick_fix.is_some() {
            existing.quick_fix = incoming.quick_fix;
        }
        return;
    }
    diagnostics.push(incoming);
}

/// Parses TeX, pdfLaTeX, XeLaTeX, LuaLaTeX, and Tectonic compiler logs into clickable
/// file:line diagnostics, including engine incompatibility hints.
pub fn parse_tex_log(
    log: &str,
    main_file: &str,
    known_files: &HashSet<String>,
) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    let re_file_line = &*RE_LOG_FILE_LINE;
    let re_warn_line = &*RE_LOG_WARN_LINE;
    let re_lnum = &*RE_LOG_LNUM;

    let lines: Vec<&str> = log.lines().collect();
    let mut i = 0;
    while i < lines.len() {
        let line = lines[i].trim();

        if let Some(cap) = re_file_line.captures(line) {
            let raw_path = cap[1].replace('\\', "/");
            let file = resolve_known_file(&raw_path, known_files, main_file);
            let line_num = cap[2].parse::<usize>().ok();
            let msg = cap[3].trim().to_string();
            let hint = suggest_tex_hint(&msg);
            push_dedup_diagnostic(
                &mut diagnostics,
                Diagnostic {
                    file,
                    line: line_num,
                    severity: "error".to_string(),
                    message: msg,
                    context: None,
                    hint,
                    quick_fix: None,
                },
                main_file,
            );
            i += 1;
            continue;
        }

        if let Some(err_msg) = line.strip_prefix("! ") {
            let mut found_line = None;
            let mut context = None;
            for lookahead in lines.iter().skip(i + 1).take(6) {
                let t = lookahead.trim();
                if let Some(lcap) = re_lnum.captures(t) {
                    found_line = lcap[1].parse::<usize>().ok();
                    let ctx = lcap[2].trim();
                    if !ctx.is_empty() {
                        context = Some(ctx.to_string());
                    }
                    break;
                }
            }
            let msg = err_msg.trim().to_string();
            let hint = suggest_tex_hint(&msg);
            push_dedup_diagnostic(
                &mut diagnostics,
                Diagnostic {
                    file: main_file.to_string(),
                    line: found_line,
                    severity: "error".to_string(),
                    message: msg,
                    context,
                    hint,
                    quick_fix: None,
                },
                main_file,
            );
            i += 1;
            continue;
        }

        if let Some(cap) = re_warn_line.captures(line) {
            let msg = cap[1].trim().to_string();
            let hint = suggest_tex_hint(&msg);
            push_dedup_diagnostic(
                &mut diagnostics,
                Diagnostic {
                    file: main_file.to_string(),
                    line: cap[2].parse::<usize>().ok(),
                    severity: "warning".to_string(),
                    message: msg,
                    context: None,
                    hint,
                    quick_fix: None,
                },
                main_file,
            );
        }

        i += 1;
    }

    // Engine incompatibility diagnostics
    if log.contains("fontspec requires XeTeX or LuaTeX")
        || log.contains("Fatal Package fontspec Error")
    {
        push_dedup_diagnostic(
            &mut diagnostics,
            Diagnostic {
                file: main_file.to_string(),
                line: Some(1),
                severity: "error".to_string(),
                message: "Engine incompatibility: this template requires XeLaTeX, LuaLaTeX, or Tectonic (fontspec is not supported by pdfLaTeX).".to_string(),
                context: None,
                hint: Some("Switch your project's compiler engine to Tectonic, XeLaTeX, or LuaLaTeX.".to_string()),
                quick_fix: Some(QuickFix {
                    label: "Switch engine to auto (Tectonic/XeLaTeX)".to_string(),
                    action: "switch_engine".to_string(),
                    file: main_file.to_string(),
                    line: None,
                    text: "auto".to_string(),
                }),
            },
            main_file,
        );
    }

    diagnostics
}

fn suggest_tex_hint(msg: &str) -> Option<String> {
    let low = msg.to_ascii_lowercase();
    if low.contains("missing $") {
        Some("Math commands (like \\alpha, _, ^) must be wrapped inside $...$ or \\begin{equation}.".to_string())
    } else if low.contains("undefined control sequence") {
        Some("Check command spelling or add the required \\usepackage{...} in the preamble.".to_string())
    } else if low.contains("reference") && low.contains("undefined") {
        Some("Ensure a matching \\label{...} exists and compile twice if using pdfLaTeX.".to_string())
    } else if low.contains("citation") && low.contains("undefined") {
        Some("Add the missing BibTeX entry in your .bib file (or fetch via DOI/arXiv).".to_string())
    } else if low.contains("extra }") || low.contains("too many }'s") {
        Some("Remove the extra closing '}' or escape a literal brace as '\\}'.".to_string())
    } else {
        None
    }
}

fn resolve_known_file(raw: &str, known: &HashSet<String>, fallback: &str) -> String {
    resolve_known_file_opt(raw, known).unwrap_or_else(|| fallback.to_string())
}
