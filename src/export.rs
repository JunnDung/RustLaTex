use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, HeaderValue, header},
    response::{IntoResponse, Response},
};
use flate2::{Compression, write::GzEncoder};
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{
    collections::{HashMap, HashSet},
    io::Write,
    sync::LazyLock,
    time::{SystemTime, UNIX_EPOCH},
};

use crate::{
    AppState,
    archive::build_project_zip,
    auth::{ApiError, require_project_member},
    bibtex::compute_bibliography_audit,
    mcp::analyze_project_structure,
};

static RE_INPUT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\(?:input|include)\{([^}]+)\}").unwrap());
static RE_IMG: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}").unwrap());
static RE_SECTION_WORD: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\\(chapter|section|subsection)\*?\{([^}]+)\}").unwrap()
});
static RE_TODO: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)\b(TODO|FIXME|XXX|HACK)\b").unwrap());
static RE_MD_FMT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\\(textbf|textit|emph|texttt|underline)\{([^{}]*)\}").unwrap()
});
static RE_MD_HREF: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\href\{([^}]+)\}\{([^}]+)\}").unwrap());
static RE_MD_URL: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\url\{([^}]+)\}").unwrap());
static RE_MD_CITE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}").unwrap());
static RE_MD_REF: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\(?:eq)?ref\{([^}]+)\}").unwrap());

#[derive(Debug, Clone, Serialize)]
pub struct ReadinessCheck {
    pub id: String,
    pub severity: String, // "pass" | "info" | "warning" | "error"
    pub title: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct SectionWordStat {
    pub file: String,
    pub line: usize,
    pub title: String,
    pub words: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct TodoLeak {
    pub file: String,
    pub line: usize,
    pub snippet: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ReadinessReport {
    pub project_id: String,
    pub project_title: String,
    pub venue: String,
    pub score: u8,
    pub ready_for_submission: bool,
    pub total_words: usize,
    pub abstract_words: usize,
    pub max_abstract_words: usize,
    pub estimated_pages: usize,
    pub compiled_pages: Option<usize>,
    pub max_pages: usize,
    pub file_count: usize,
    pub unresolved_comments: usize,
    pub broken_refs: Vec<String>,
    pub undefined_citations: Vec<String>,
    pub unused_bib_entries: Vec<String>,
    pub duplicate_bib_keys: Vec<String>,
    pub missing_figures: Vec<String>,
    pub absolute_figure_paths: Vec<String>,
    pub todo_leaks: Vec<TodoLeak>,
    pub section_words: Vec<SectionWordStat>,
    pub checks: Vec<ReadinessCheck>,
}

fn venue_limits(venue: &str) -> (&'static str, usize, usize, usize) {
    match venue.to_ascii_lowercase().as_str() {
        "neurips" => ("NeurIPS", 9, 250, 550),
        "icml" => ("ICML", 8, 250, 580),
        "iclr" => ("ICLR", 10, 250, 550),
        "ieee" => ("IEEE Conference", 6, 250, 750),
        "acm" => ("ACM", 10, 250, 620),
        "thesis" => ("Thesis / Dissertation", 120, 500, 400),
        _ => ("General Manuscript", 12, 300, 500),
    }
}

fn strip_comment_preserve_escaped(line: &str) -> &str {
    let bytes = line.as_bytes();
    for (idx, &b) in bytes.iter().enumerate() {
        if b == b'%' {
            let mut bs = 0usize;
            let mut j = idx;
            while j > 0 && bytes[j - 1] == b'\\' {
                bs += 1;
                j -= 1;
            }
            if bs.is_multiple_of(2) {
                return &line[..idx];
            }
        }
    }
    line
}

fn count_prose_words(s: &str) -> usize {
    s.split_whitespace()
        .filter(|w| !w.starts_with('\\') && w.chars().any(|c| c.is_alphabetic()))
        .count()
}

fn resolve_asset_exists(raw: &str, known: &HashSet<String>) -> bool {
    let norm = raw.trim().replace('\\', "/").trim_start_matches("./").to_string();
    if known.contains(&norm) {
        return true;
    }
    for ext in ["png", "jpg", "jpeg", "pdf", "eps", "svg", "webp"] {
        if known.contains(&format!("{}.{}", norm, ext)) {
            return true;
        }
    }
    false
}

/// Comprehensive pre-flight publication & arXiv readiness analyzer.
pub fn analyze_manuscript_readiness(
    state: &AppState,
    project_id: &str,
    venue_opt: Option<&str>,
) -> Result<ReadinessReport, ApiError> {
    let project = state
        .db
        .get_project(project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let files = state.db.list_files_with_content(project_id)?;
    let comments = state.db.list_comments(project_id)?;
    let unresolved_comments = comments.iter().filter(|c| !c.resolved).count();
    let latest_build = state.db.get_latest_build(project_id)?;
    let compiled_pages = latest_build
        .as_ref()
        .filter(|b| b.status == "succeeded" && b.page_count > 0)
        .map(|b| b.page_count);

    let structure = analyze_project_structure(state, project_id)?;
    let bib_audit = compute_bibliography_audit(state, project_id)?;

    let (venue_name, max_pages, max_abstract_words, words_per_page) =
        venue_limits(venue_opt.unwrap_or("general"));

    let known_paths: HashSet<String> = files.iter().map(|f| f.meta.path.clone()).collect();

    let mut missing_figures = Vec::new();
    let mut absolute_figure_paths = Vec::new();
    let mut todo_leaks = Vec::new();
    let mut abstract_words = 0usize;
    let mut section_words: Vec<SectionWordStat> = Vec::new();

    for f in &files {
        if f.meta.is_binary || !f.meta.path.to_ascii_lowercase().ends_with(".tex") {
            continue;
        }
        let text = String::from_utf8_lossy(&f.content);
        let mut in_abstract = false;
        let mut current_sec: Option<SectionWordStat> = None;

        for (idx, raw) in text.lines().enumerate() {
            let line_no = idx + 1;
            if RE_TODO.is_match(raw) && todo_leaks.len() < 40 {
                todo_leaks.push(TodoLeak {
                    file: f.meta.path.clone(),
                    line: line_no,
                    snippet: raw.trim().chars().take(120).collect(),
                });
            }

            let active = strip_comment_preserve_escaped(raw);
            if active.contains("\\begin{abstract}") {
                in_abstract = true;
            }
            if in_abstract {
                abstract_words += count_prose_words(active);
            }
            if active.contains("\\end{abstract}") {
                in_abstract = false;
            }

            for cap in RE_IMG.captures_iter(active) {
                let p = cap[1].trim().to_string();
                if p.starts_with('/')
                    || p.starts_with("C:\\")
                    || p.starts_with("D:\\")
                    || p.contains(":\\")
                {
                    absolute_figure_paths.push(p.clone());
                } else if !resolve_asset_exists(&p, &known_paths) {
                    missing_figures.push(p);
                }
            }

            if let Some(cap) = RE_SECTION_WORD.captures(active) {
                if let Some(prev) = current_sec.take() {
                    section_words.push(prev);
                }
                current_sec = Some(SectionWordStat {
                    file: f.meta.path.clone(),
                    line: line_no,
                    title: cap[2].trim().to_string(),
                    words: 0,
                });
            } else if let Some(ref mut cur) = current_sec {
                cur.words += count_prose_words(active);
            }
        }
        if let Some(prev) = current_sec.take() {
            section_words.push(prev);
        }
    }

    missing_figures.sort();
    missing_figures.dedup();
    absolute_figure_paths.sort();
    absolute_figure_paths.dedup();

    let estimated_pages = compiled_pages.unwrap_or_else(|| {
        ((structure.total_words as f64) / (words_per_page as f64))
            .ceil()
            .max(1.0) as usize
    });

    let mut score: i32 = 100;
    let mut checks = Vec::new();

    if structure.broken_refs.is_empty() {
        checks.push(ReadinessCheck {
            id: "refs".into(),
            severity: "pass".into(),
            title: "Cross-references valid".into(),
            detail: format!("All {} labels resolve cleanly.", structure.defined_labels.len()),
        });
    } else {
        score -= 15;
        checks.push(ReadinessCheck {
            id: "refs".into(),
            severity: "error".into(),
            title: format!("{} broken \\ref / \\eqref target(s)", structure.broken_refs.len()),
            detail: structure.broken_refs.join(", "),
        });
    }

    if bib_audit.undefined_citations.is_empty() {
        checks.push(ReadinessCheck {
            id: "citations".into(),
            severity: "pass".into(),
            title: "All citations grounded in .bib".into(),
            detail: format!("{} cited key(s) matched.", bib_audit.cited_keys.len()),
        });
    } else {
        score -= 15;
        checks.push(ReadinessCheck {
            id: "citations".into(),
            severity: "error".into(),
            title: format!("{} undefined \\cite key(s)", bib_audit.undefined_citations.len()),
            detail: bib_audit.undefined_citations.join(", "),
        });
    }

    if missing_figures.is_empty() && absolute_figure_paths.is_empty() {
        checks.push(ReadinessCheck {
            id: "figures".into(),
            severity: "pass".into(),
            title: "Figure paths arXiv-safe".into(),
            detail: "No missing images or machine-local absolute paths detected.".into(),
        });
    } else {
        if !missing_figures.is_empty() {
            score -= 15;
            checks.push(ReadinessCheck {
                id: "missing_figures".into(),
                severity: "error".into(),
                title: format!("{} missing figure asset(s)", missing_figures.len()),
                detail: missing_figures.join(", "),
            });
        }
        if !absolute_figure_paths.is_empty() {
            score -= 10;
            checks.push(ReadinessCheck {
                id: "abs_figures".into(),
                severity: "error".into(),
                title: "Absolute figure paths found (rejected by arXiv)".into(),
                detail: absolute_figure_paths.join(", "),
            });
        }
    }

    if !bib_audit.duplicate_keys.is_empty() {
        score -= 6;
        checks.push(ReadinessCheck {
            id: "dup_bib".into(),
            severity: "warning".into(),
            title: format!("{} duplicate BibTeX key(s)", bib_audit.duplicate_keys.len()),
            detail: bib_audit.duplicate_keys.join(", "),
        });
    }

    if !bib_audit.unused_entries.is_empty() {
        score -= 3;
        checks.push(ReadinessCheck {
            id: "unused_bib".into(),
            severity: "info".into(),
            title: format!("{} unused .bib entry(s)", bib_audit.unused_entries.len()),
            detail: bib_audit.unused_entries.join(", "),
        });
    }

    if todo_leaks.is_empty() {
        checks.push(ReadinessCheck {
            id: "todo_leaks".into(),
            severity: "pass".into(),
            title: "No TODO / FIXME leaks".into(),
            detail: "Clean for public arXiv source release.".into(),
        });
    } else {
        score -= 8;
        checks.push(ReadinessCheck {
            id: "todo_leaks".into(),
            severity: "warning".into(),
            title: format!("{} TODO/FIXME marker(s) detected", todo_leaks.len()),
            detail: todo_leaks
                .iter()
                .take(4)
                .map(|t| format!("{}:{}", t.file, t.line))
                .collect::<Vec<_>>()
                .join(", "),
        });
    }

    if unresolved_comments > 0 {
        score -= 8;
        checks.push(ReadinessCheck {
            id: "review_comments".into(),
            severity: "warning".into(),
            title: format!("{} unresolved review comment(s)", unresolved_comments),
            detail: "Resolve open co-author comments before final camera-ready export.".into(),
        });
    } else {
        checks.push(ReadinessCheck {
            id: "review_comments".into(),
            severity: "pass".into(),
            title: "All review comments resolved".into(),
            detail: "Zero open inline review threads.".into(),
        });
    }

    if abstract_words == 0 {
        score -= 5;
        checks.push(ReadinessCheck {
            id: "abstract".into(),
            severity: "info".into(),
            title: "No \\begin{abstract} block found".into(),
            detail: "Add an abstract environment for conference or arXiv submissions.".into(),
        });
    } else if abstract_words > max_abstract_words {
        score -= 6;
        checks.push(ReadinessCheck {
            id: "abstract".into(),
            severity: "warning".into(),
            title: format!("Abstract exceeds {} limit", venue_name),
            detail: format!("{} words (recommended <= {} words).", abstract_words, max_abstract_words),
        });
    } else {
        checks.push(ReadinessCheck {
            id: "abstract".into(),
            severity: "pass".into(),
            title: "Abstract length within limit".into(),
            detail: format!("{} / {} words.", abstract_words, max_abstract_words),
        });
    }

    if estimated_pages > max_pages {
        score -= 10;
        checks.push(ReadinessCheck {
            id: "page_limit".into(),
            severity: "warning".into(),
            title: format!("Estimated length exceeds {} page limit", venue_name),
            detail: format!("~{} pages vs {} page limit.", estimated_pages, max_pages),
        });
    } else {
        checks.push(ReadinessCheck {
            id: "page_limit".into(),
            severity: "pass".into(),
            title: format!("Length fits {} budget", venue_name),
            detail: format!("~{} / {} pages.", estimated_pages, max_pages),
        });
    }

    let final_score = score.clamp(0, 100) as u8;
    let has_errors = checks.iter().any(|c| c.severity == "error");

    Ok(ReadinessReport {
        project_id: project.id,
        project_title: project.title,
        venue: venue_name.to_string(),
        score: final_score,
        ready_for_submission: !has_errors && final_score >= 80,
        total_words: structure.total_words,
        abstract_words,
        max_abstract_words,
        estimated_pages,
        compiled_pages,
        max_pages,
        file_count: files.len(),
        unresolved_comments,
        broken_refs: structure.broken_refs,
        undefined_citations: bib_audit.undefined_citations,
        unused_bib_entries: bib_audit.unused_entries,
        duplicate_bib_keys: bib_audit.duplicate_keys,
        missing_figures,
        absolute_figure_paths,
        todo_leaks,
        section_words,
        checks,
    })
}

#[derive(Deserialize, Default)]
pub struct ReadinessQuery {
    pub venue: Option<String>,
}

pub async fn get_readiness_report(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ReadinessQuery>,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let report = analyze_manuscript_readiness(&state, &project_id, q.venue.as_deref())?;
    Ok(Json(report))
}

// ---------------- Flattening, Comment Stripping & arXiv Packager ----------------

/// Strips TeX comments while preserving escaped `\%` and optional `%!TEX` magic directives.
pub fn strip_latex_comments(source: &str) -> String {
    let mut out = Vec::new();
    for line in source.lines() {
        let trimmed = line.trim_start();
        if trimmed.starts_with("%!TEX") || trimmed.starts_with("%!BIB") {
            out.push(line.to_string());
            continue;
        }
        if trimmed.starts_with('%') {
            // Drop full-line comments cleanly to avoid leaking private notes on arXiv
            continue;
        }
        let cleaned = strip_comment_preserve_escaped(line).trim_end();
        out.push(cleaned.to_string());
    }
    let mut joined = out.join("\n");
    if !joined.ends_with('\n') {
        joined.push('\n');
    }
    joined
}

/// Recursively flattens `\input{...}` and `\include{...}` into a single self-contained `.tex` file.
pub fn flatten_latex_source(
    entry_path: &str,
    files: &HashMap<String, String>,
    strip_comments: bool,
) -> (String, Vec<String>) {
    let mut included = Vec::new();
    let mut stack = HashSet::new();
    stack.insert(entry_path.to_string());
    let flat = flatten_recursive(entry_path, files, &mut stack, &mut included);
    let final_tex = if strip_comments {
        strip_latex_comments(&flat)
    } else {
        flat
    };
    (final_tex, included)
}

fn flatten_recursive(
    path: &str,
    files: &HashMap<String, String>,
    stack: &mut HashSet<String>,
    included: &mut Vec<String>,
) -> String {
    let Some(content) = files.get(path) else {
        return String::new();
    };
    let mut out = Vec::new();
    for line in content.lines() {
        let active = strip_comment_preserve_escaped(line);
        if let Some(cap) = RE_INPUT.captures(active) {
            let raw_target = cap[1].trim().replace('\\', "/");
            let resolved = if files.contains_key(&raw_target) {
                Some(raw_target)
            } else if files.contains_key(&format!("{}.tex", raw_target)) {
                Some(format!("{}.tex", raw_target))
            } else {
                None
            };
            if let Some(target_path) = resolved
                && !stack.contains(&target_path)
            {
                stack.insert(target_path.clone());
                included.push(target_path.clone());
                out.push(flatten_recursive(&target_path, files, stack, included));
                stack.remove(&target_path);
                continue;
            }
        }
        out.push(line.to_string());
    }
    out.join("\n")
}

/// Builds a standards-compliant POSIX ustar `.tar.gz` archive in pure Rust (zero external tools).
pub fn build_tar_gz(files: &[(String, Vec<u8>)]) -> Result<Vec<u8>, ApiError> {
    let mut tar_buf: Vec<u8> = Vec::new();
    let mtime = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(1_760_000_000);

    for (path, content) in files {
        let clean_name = path.trim_start_matches('/').replace('\\', "/");
        if clean_name.is_empty() {
            continue;
        }
        let mut header = [0u8; 512];
        let name_bytes = clean_name.as_bytes();
        if name_bytes.len() <= 100 {
            header[..name_bytes.len()].copy_from_slice(name_bytes);
        } else if let Some(split_pos) = clean_name.rfind('/') {
            let prefix = &clean_name[..split_pos];
            let base = &clean_name[split_pos + 1..];
            let pb = prefix.as_bytes();
            let bb = base.as_bytes();
            let b_len = bb.len().min(100);
            let p_len = pb.len().min(155);
            header[..b_len].copy_from_slice(&bb[..b_len]);
            header[345..345 + p_len].copy_from_slice(&pb[..p_len]);
        } else {
            let b_len = name_bytes.len().min(100);
            header[..b_len].copy_from_slice(&name_bytes[..b_len]);
        }

        header[100..108].copy_from_slice(b"0000644\0");
        header[108..116].copy_from_slice(b"0000000\0");
        header[116..124].copy_from_slice(b"0000000\0");
        let size_oct = format!("{:011o}\0", content.len());
        header[124..136].copy_from_slice(&size_oct.as_bytes()[..12]);
        let mtime_oct = format!("{:011o}\0", mtime);
        header[136..148].copy_from_slice(&mtime_oct.as_bytes()[..12]);
        header[148..156].copy_from_slice(b"        ");
        header[156] = b'0';
        header[257..263].copy_from_slice(b"ustar\0");
        header[263..265].copy_from_slice(b"00");

        let checksum: u32 = header.iter().map(|&b| b as u32).sum();
        let chk_str = format!("{:06o}\0 ", checksum);
        header[148..156].copy_from_slice(&chk_str.as_bytes()[..8]);

        tar_buf.extend_from_slice(&header);
        tar_buf.extend_from_slice(content);
        let rem = content.len() % 512;
        if rem != 0 {
            tar_buf.resize(tar_buf.len() + (512 - rem), 0);
        }
    }
    // POSIX tar EOF marker: two 512-byte zero blocks
    tar_buf.resize(tar_buf.len() + 1024, 0);

    let mut enc = GzEncoder::new(Vec::new(), Compression::default());
    enc.write_all(&tar_buf)
        .map_err(|e| ApiError::internal(format!("gzip write error: {e}")))?;
    enc.finish()
        .map_err(|e| ApiError::internal(format!("gzip finish error: {e}")))
}

pub struct ArxivPackageResult {
    pub files: Vec<(String, Vec<u8>)>,
    pub flattened_inputs: Vec<String>,
    pub excluded_files: Vec<String>,
    pub archive_bytes: Vec<u8>,
    pub format: String,
    pub filename: String,
}

fn is_arxiv_junk(path: &str) -> bool {
    let low = path.to_ascii_lowercase();
    for ext in [
        ".aux", ".log", ".out", ".toc", ".lof", ".lot", ".fls", ".fdb_latexmk", ".synctex.gz",
        ".synctex", ".blg", ".nav", ".snm", ".vrb", ".bak",
    ] {
        if low.ends_with(ext) {
            return true;
        }
    }
    low.ends_with('~') || low.starts_with(".git/")
}

pub fn build_arxiv_package(
    state: &AppState,
    project_id: &str,
    flatten: bool,
    strip_comments: bool,
    format: &str,
) -> Result<ArxivPackageResult, ApiError> {
    let project = state
        .db
        .get_project(project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let records = state.db.list_files_with_content(project_id)?;

    let text_map: HashMap<String, String> = records
        .iter()
        .filter(|r| !r.meta.is_binary)
        .map(|r| {
            (
                r.meta.path.clone(),
                String::from_utf8_lossy(&r.content).to_string(),
            )
        })
        .collect();

    let mut packaged: Vec<(String, Vec<u8>)> = Vec::new();
    let mut flattened_inputs: Vec<String> = Vec::new();
    let mut excluded_files: Vec<String> = Vec::new();

    let main_stem_pdf = format!(
        "{}.pdf",
        project
            .main_file
            .strip_suffix(".tex")
            .unwrap_or(&project.main_file)
    );

    if flatten {
        let (flat_main, inlined) = flatten_latex_source(&project.main_file, &text_map, strip_comments);
        let inlined_set: HashSet<String> = inlined.iter().cloned().collect();
        flattened_inputs = inlined;
        packaged.push((project.main_file.clone(), flat_main.into_bytes()));

        for r in records {
            if r.meta.path == project.main_file {
                continue;
            }
            if inlined_set.contains(&r.meta.path) {
                excluded_files.push(format!("{} (inlined into {})", r.meta.path, project.main_file));
                continue;
            }
            if is_arxiv_junk(&r.meta.path) || r.meta.path == main_stem_pdf {
                excluded_files.push(r.meta.path);
                continue;
            }
            let bytes = if !r.meta.is_binary
                && strip_comments
                && r.meta.path.to_ascii_lowercase().ends_with(".tex")
            {
                strip_latex_comments(&String::from_utf8_lossy(&r.content)).into_bytes()
            } else {
                r.content
            };
            packaged.push((r.meta.path, bytes));
        }
    } else {
        for r in records {
            if is_arxiv_junk(&r.meta.path) || r.meta.path == main_stem_pdf {
                excluded_files.push(r.meta.path);
                continue;
            }
            let bytes = if !r.meta.is_binary
                && strip_comments
                && r.meta.path.to_ascii_lowercase().ends_with(".tex")
            {
                strip_latex_comments(&String::from_utf8_lossy(&r.content)).into_bytes()
            } else {
                r.content
            };
            packaged.push((r.meta.path, bytes));
        }
    }

    let slug = slugify_title(&project.title);
    let (fmt, ext, archive_bytes) = if format.eq_ignore_ascii_case("zip") {
        ("zip".to_string(), "zip", build_project_zip(&packaged)?)
    } else if format.eq_ignore_ascii_case("tex") {
        let main_bytes = packaged
            .iter()
            .find(|(p, _)| p == &project.main_file)
            .map(|(_, b)| b.clone())
            .unwrap_or_default();
        ("tex".to_string(), "tex", main_bytes)
    } else {
        ("tar.gz".to_string(), "tar.gz", build_tar_gz(&packaged)?)
    };

    Ok(ArxivPackageResult {
        files: packaged,
        flattened_inputs,
        excluded_files,
        archive_bytes,
        format: fmt,
        filename: format!("{}-arxiv.{}", slug, ext),
    })
}

#[derive(Deserialize, Default)]
pub struct ArxivExportQuery {
    pub format: Option<String>, // "tar.gz" | "zip" | "tex"
    pub flatten: Option<bool>,
    pub strip_comments: Option<bool>,
    pub token: Option<String>,
}

pub async fn export_arxiv_archive(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ArxivExportQuery>,
    Path(project_id): Path<String>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let flatten = q.flatten.unwrap_or(true);
    let strip_comments = q.strip_comments.unwrap_or(true);
    let fmt = q.format.as_deref().unwrap_or("tar.gz");
    let pkg = build_arxiv_package(&state, &project_id, flatten, strip_comments, fmt)?;

    let content_type = match pkg.format.as_str() {
        "zip" => "application/zip",
        "tex" => "application/x-tex; charset=utf-8",
        _ => "application/gzip",
    };
    let mut resp = Response::new(axum::body::Body::from(pkg.archive_bytes));
    resp.headers_mut()
        .insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
    if let Ok(cd) = HeaderValue::from_str(&format!("attachment; filename=\"{}\"", pkg.filename)) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    }
    Ok(resp)
}

// ---------------- Clean LaTeX -> Markdown & Standalone HTML Exporters ----------------

fn convert_inline_tex_to_md(raw: &str) -> String {
    let mut s = raw.to_string();
    for _ in 0..3 {
        let next = RE_MD_FMT
            .replace_all(&s, |c: &regex::Captures| match &c[1] {
                "textbf" => format!("**{}**", &c[2]),
                "textit" | "emph" => format!("*{}*", &c[2]),
                "texttt" => format!("`{}`", &c[2]),
                "underline" => format!("<u>{}</u>", &c[2]),
                _ => c[2].to_string(),
            })
            .to_string();
        if next == s {
            break;
        }
        s = next;
    }
    s = RE_MD_HREF.replace_all(&s, "[$2]($1)").to_string();
    s = RE_MD_URL.replace_all(&s, "<$1>").to_string();
    s = RE_MD_CITE.replace_all(&s, "[$1]").to_string();
    s = RE_MD_REF.replace_all(&s, "($1)").to_string();
    s = s
        .replace("\\%", "%")
        .replace("\\&", "&")
        .replace("\\_", "_")
        .replace("~", " ");
    s
}

fn extract_braced(s: &str, cmd: &str) -> Option<String> {
    let idx = s.find(cmd)?;
    let mut rest = s[idx + cmd.len()..].trim_start();
    if let Some(after_opt) = rest.strip_prefix('[')
        && let Some(end_opt) = after_opt.find(']')
    {
        rest = after_opt[end_opt + 1..].trim_start();
    }
    let rest = rest.strip_prefix('{')?;
    let mut depth = 1usize;
    let mut out = String::new();
    for ch in rest.chars() {
        match ch {
            '{' => {
                depth += 1;
                out.push(ch);
            }
            '}' => {
                depth -= 1;
                if depth == 0 {
                    return Some(out);
                }
                out.push(ch);
            }
            _ => out.push(ch),
        }
    }
    None
}

/// Converts a multi-file LaTeX manuscript into clean GitHub-Flavored Markdown preserving `$...$` math.
pub fn convert_latex_to_markdown(flattened_tex: &str) -> String {
    let mut out: Vec<String> = Vec::new();
    let mut title = String::new();
    let mut author = String::new();
    let mut in_doc = false;
    let mut in_math = false;
    let mut in_code = false;
    let mut in_abstract = false;

    for raw in flattened_tex.lines() {
        let active = strip_comment_preserve_escaped(raw);
        let t = active.trim();

        if !in_doc {
            if t.contains("\\begin{document}") {
                in_doc = true;
            } else {
                if let Some(ti) = extract_braced(t, "\\title") {
                    title = convert_inline_tex_to_md(&ti);
                }
                if let Some(au) = extract_braced(t, "\\author") {
                    author = convert_inline_tex_to_md(&au.replace("\\\\", " · "));
                }
            }
            continue;
        }
        if t.contains("\\end{document}") {
            break;
        }

        if t.contains("\\maketitle") {
            if !title.is_empty() {
                out.push(format!("# {}\n", title));
            }
            if !author.is_empty() {
                out.push(format!("*{}*\n", author));
            }
            continue;
        }

        if t.contains("\\begin{verbatim}") || t.contains("\\begin{lstlisting}") || t.contains("\\begin{minted}") {
            in_code = true;
            out.push("```".to_string());
            continue;
        }
        if t.contains("\\end{verbatim}") || t.contains("\\end{lstlisting}") || t.contains("\\end{minted}") {
            in_code = false;
            out.push("```\n".to_string());
            continue;
        }
        if in_code {
            out.push(raw.to_string());
            continue;
        }

        if t.contains("\\begin{equation") || t.contains("\\begin{align") {
            in_math = true;
            out.push("$$".to_string());
            continue;
        }
        if t.contains("\\end{equation") || t.contains("\\end{align") {
            in_math = false;
            out.push("$$\n".to_string());
            continue;
        }
        if in_math {
            if !t.starts_with("\\label{") {
                out.push(t.to_string());
            }
            continue;
        }

        if t.contains("\\begin{abstract}") {
            in_abstract = true;
            out.push("> **Abstract.**".to_string());
            continue;
        }
        if t.contains("\\end{abstract}") {
            in_abstract = false;
            out.push(String::new());
            continue;
        }
        if in_abstract {
            if !t.is_empty() {
                out.push(format!("> {}", convert_inline_tex_to_md(t)));
            }
            continue;
        }

        if let Some(h) = extract_braced(t, "\\chapter*").or_else(|| extract_braced(t, "\\chapter")) {
            out.push(format!("\n# {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) = extract_braced(t, "\\section*").or_else(|| extract_braced(t, "\\section")) {
            out.push(format!("\n## {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) = extract_braced(t, "\\subsection*").or_else(|| extract_braced(t, "\\subsection")) {
            out.push(format!("\n### {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) =
            extract_braced(t, "\\subsubsection*").or_else(|| extract_braced(t, "\\subsubsection"))
        {
            out.push(format!("\n#### {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }

        if let Some(rest) = t.strip_prefix("\\item") {
            out.push(format!("- {}", convert_inline_tex_to_md(rest.trim())));
            continue;
        }

        if t.starts_with("\\begin{")
            || t.starts_with("\\end{")
            || t.starts_with("\\label{")
            || t.starts_with("\\centering")
            || t.starts_with("\\bibliographystyle")
            || t.starts_with("\\bibliography")
            || t.starts_with("\\tableofcontents")
            || t.starts_with("\\toprule")
            || t.starts_with("\\midrule")
            || t.starts_with("\\bottomrule")
        {
            continue;
        }

        if let Some(cap) = extract_braced(t, "\\caption") {
            out.push(format!("*{}*\n", convert_inline_tex_to_md(&cap)));
            continue;
        }

        if t.contains('&') && t.ends_with("\\\\") {
            let cells: Vec<String> = t
                .trim_end_matches("\\\\")
                .split('&')
                .map(|c| convert_inline_tex_to_md(c.trim()))
                .collect();
            out.push(format!("| {} |", cells.join(" | ")));
            continue;
        }

        if t.is_empty() {
            out.push(String::new());
        } else {
            out.push(convert_inline_tex_to_md(t));
        }
    }

    format!("{}\n", out.join("\n").trim())
}

pub async fn export_markdown(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ArxivExportQuery>,
    Path(project_id): Path<String>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let records = state.db.list_files_with_content(&project_id)?;
    let text_map: HashMap<String, String> = records
        .iter()
        .filter(|r| !r.meta.is_binary)
        .map(|r| {
            (
                r.meta.path.clone(),
                String::from_utf8_lossy(&r.content).to_string(),
            )
        })
        .collect();
    let (flat, _) = flatten_latex_source(&project.main_file, &text_map, true);
    let md = convert_latex_to_markdown(&flat);
    let filename = format!("{}.md", slugify_title(&project.title));

    let mut resp = Response::new(axum::body::Body::from(md));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/markdown; charset=utf-8"),
    );
    if let Ok(cd) = HeaderValue::from_str(&format!("attachment; filename=\"{}\"", filename)) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    }
    Ok(resp)
}

pub async fn export_standalone_html(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<ArxivExportQuery>,
    Path(project_id): Path<String>,
) -> Result<Response, ApiError> {
    let _member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;
    let records = state.db.list_files_with_content(&project_id)?;
    let text_map: HashMap<String, String> = records
        .iter()
        .filter(|r| !r.meta.is_binary)
        .map(|r| {
            (
                r.meta.path.clone(),
                String::from_utf8_lossy(&r.content).to_string(),
            )
        })
        .collect();
    let (flat, _) = flatten_latex_source(&project.main_file, &text_map, true);
    let md = convert_latex_to_markdown(&flat);

    let mut body_html = String::new();
    for line in md.lines() {
        let esc_line = html_escape(line);
        if let Some(h) = esc_line.strip_prefix("# ") {
            body_html.push_str(&format!("<h1>{}</h1>\n", h));
        } else if let Some(h) = esc_line.strip_prefix("## ") {
            body_html.push_str(&format!("<h2>{}</h2>\n", h));
        } else if let Some(h) = esc_line.strip_prefix("### ") {
            body_html.push_str(&format!("<h3>{}</h3>\n", h));
        } else if let Some(h) = esc_line.strip_prefix("#### ") {
            body_html.push_str(&format!("<h4>{}</h4>\n", h));
        } else if let Some(q_line) = esc_line.strip_prefix("&gt; ") {
            body_html.push_str(&format!("<blockquote>{}</blockquote>\n", q_line));
        } else if let Some(li) = esc_line.strip_prefix("- ") {
            body_html.push_str(&format!("<li>{}</li>\n", li));
        } else if !esc_line.trim().is_empty() {
            body_html.push_str(&format!("<p>{}</p>\n", esc_line));
        }
    }

    let html = format!(
        r#"<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{}</title>
<style>
  body {{ max-width: 780px; margin: 40px auto; padding: 0 24px; font-family: Georgia, "Times New Roman", serif; line-height: 1.68; color: #111827; background: #fff; }}
  h1 {{ font-size: 26px; border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; }}
  h2 {{ font-size: 19px; margin-top: 28px; }}
  blockquote {{ border-left: 3px solid #10b981; padding-left: 14px; color: #374151; margin: 14px 0; }}
  code, pre {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f3f4f6; border-radius: 4px; }}
  @media print {{ body {{ margin: 0; max-width: none; }} }}
</style>
</head>
<body>
{}
<footer style="margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280">Exported from RustLaTex v{}</footer>
</body>
</html>"#,
        html_escape(&project.title),
        body_html,
        env!("CARGO_PKG_VERSION")
    );

    let filename = format!("{}.html", slugify_title(&project.title));
    let mut resp = Response::new(axum::body::Body::from(html));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/html; charset=utf-8"),
    );
    if let Ok(cd) = HeaderValue::from_str(&format!("attachment; filename=\"{}\"", filename)) {
        resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    }
    Ok(resp)
}

fn html_escape(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn slugify_title(s: &str) -> String {
    let raw: String = s
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect();
    let trimmed = raw.trim_matches('-');
    if trimmed.is_empty() {
        "rustlatex-paper".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn readiness_summary_json(report: &ReadinessReport) -> serde_json::Value {
    json!({
        "venue": report.venue,
        "score": report.score,
        "ready_for_submission": report.ready_for_submission,
        "total_words": report.total_words,
        "abstract_words": report.abstract_words,
        "estimated_pages": report.estimated_pages,
        "max_pages": report.max_pages,
        "broken_refs": report.broken_refs,
        "undefined_citations": report.undefined_citations,
        "unused_bib_entries": report.unused_bib_entries,
        "missing_figures": report.missing_figures,
        "absolute_figure_paths": report.absolute_figure_paths,
        "todo_leaks_count": report.todo_leaks.len(),
        "unresolved_comments": report.unresolved_comments,
        "checks": report.checks,
    })
}
