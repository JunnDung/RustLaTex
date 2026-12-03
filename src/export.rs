use axum::{
    Json,
    extract::{Path, Query, State},
    http::{HeaderMap, HeaderValue, header},
    response::{IntoResponse, Response},
};
use base64::Engine as _;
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
    bibtex::{ParsedBibEntry, compute_bibliography_audit, parse_bibtex_entries},
    mcp::analyze_project_structure,
};

static RE_INPUT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\(?:input|include)\{([^}]+)\}").unwrap());
static RE_IMG: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}").unwrap());
static RE_SECTION_WORD: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\\(chapter|section|subsection)\*?\{([^}]+)\}").unwrap()
});
static RE_TODO_COMMENT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)\b(TODO|FIXME|XXX|HACK)\b").unwrap());
static RE_TODO_ACTIVE_UPPER: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\b(TODO|FIXME|XXX|HACK)\b").unwrap());
static RE_TODO_ACTIVE_CMD: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)\\(?:todo|fixme)\b").unwrap());
static RE_TODO_MACRO_DEF: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\\(?:(?:re)?newcommand\*?\s*\{\s*\\(?:todo|fixme)\b|def\s*\\(?:todo|fixme)\b)")
        .unwrap()
});
static RE_INLINE_LABEL: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\label\{[^}]*\}").unwrap());
static RE_MD_IMG_LINE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^!\[([^\]]*)\]\(([^)]+)\)$").unwrap());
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
static RE_WORD_SKIP_CMD: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(
        r"\\(?:label|ref|eqref|cite[a-zA-Z*]*|bibliography|bibliographystyle|input|include|includegraphics|begin|end|usepackage|documentclass)(?:\[[^\]]*\])*\{[^}]*\}",
    )
    .unwrap()
});
static RE_WORD_INLINE_MATH: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\$[^$]*\$").unwrap());
static RE_WORD_CMD_NAME: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\[a-zA-Z@]+\*?").unwrap());
static RE_HTML_LINK: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\[([^\]]+)\]\((https?://[^)\s]+)\)").unwrap());
static RE_HTML_AUTOLINK: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"&lt;(https?://[^&\s]+)&gt;").unwrap());
static RE_HTML_CODE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"`([^`]+)`").unwrap());
static RE_HTML_BOLD: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\*\*([^*]+)\*\*").unwrap());
static RE_HTML_ITALIC: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\*([^*\n]+)\*").unwrap());
static RE_HTML_UNDERLINE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"&lt;u&gt;(.*?)&lt;/u&gt;").unwrap());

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
pub struct ArxivPackagePreview {
    pub packaged_files: Vec<String>,
    pub inlined_inputs: Vec<String>,
    pub excluded_junk: Vec<String>,
    pub stripped_comment_lines: usize,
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
    pub package_preview: ArxivPackagePreview,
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

/// Splits a LaTeX line into `(active_code, optional_comment)` while preserving escaped `\%`
/// and `%` characters inside `\url{...}`.
fn split_comment_preserve_escaped(line: &str) -> (&str, Option<&str>) {
    let bytes = line.as_bytes();
    let mut i = 0usize;
    while i < bytes.len() {
        // Protect literal `%` inside `\url{...}` (which uses verbatim catcodes in LaTeX)
        if line[i..].starts_with("\\url{") {
            i += 5;
            let mut depth = 1usize;
            while i < bytes.len() && depth > 0 {
                if bytes[i] == b'\\' && i + 1 < bytes.len() {
                    i += 2;
                    continue;
                }
                if bytes[i] == b'{' {
                    depth += 1;
                } else if bytes[i] == b'}' {
                    depth -= 1;
                }
                i += 1;
            }
            continue;
        }
        if bytes[i] == b'%' {
            let mut bs = 0usize;
            let mut j = i;
            while j > 0 && bytes[j - 1] == b'\\' {
                bs += 1;
                j -= 1;
            }
            if bs.is_multiple_of(2) {
                return (&line[..i], Some(&line[i..]));
            }
        }
        i += 1;
    }
    (line, None)
}

fn strip_comment_preserve_escaped(line: &str) -> &str {
    split_comment_preserve_escaped(line).0
}

fn is_verbatim_open(active: &str) -> bool {
    active.contains("\\begin{verbatim}")
        || active.contains("\\begin{lstlisting}")
        || active.contains("\\begin{minted}")
}

fn verbatim_close_end(line: &str) -> Option<usize> {
    for tag in ["\\end{verbatim}", "\\end{lstlisting}", "\\end{minted}"] {
        if let Some(pos) = line.find(tag) {
            return Some(pos + tag.len());
        }
    }
    None
}

fn is_verbatim_close(line: &str) -> bool {
    verbatim_close_end(line).is_some()
}

/// Detects genuine TODO/FIXME/XXX/HACK leaks while avoiding false positives on normal
/// lowercase/titlecase English prose (e.g. `"ad-hoc hack"` or `"Hack's law"`) or macro
/// definitions (`\newcommand{\todo}`).
pub fn line_has_todo_leak(raw: &str) -> bool {
    let (active, comment) = split_comment_preserve_escaped(raw);
    if let Some(c) = comment {
        let ct = c.trim_start();
        if !(ct.starts_with("%!TEX") || ct.starts_with("%!BIB")) && RE_TODO_COMMENT.is_match(c) {
            return true;
        }
    }
    if RE_TODO_ACTIVE_UPPER.is_match(active) {
        return true;
    }
    if RE_TODO_ACTIVE_CMD.is_match(active) && !RE_TODO_MACRO_DEF.is_match(active) {
        return true;
    }
    false
}

fn count_prose_words(s: &str) -> usize {
    let cleaned = RE_WORD_SKIP_CMD.replace_all(s, " ");
    let cleaned = RE_WORD_INLINE_MATH.replace_all(&cleaned, " ");
    let cleaned = RE_WORD_CMD_NAME.replace_all(&cleaned, " ");
    cleaned
        .split(|c: char| !(c.is_alphanumeric() || c == '-' || c == '\''))
        .filter(|w| w.chars().any(|c| c.is_alphabetic()))
        .count()
}

/// Counts body prose words in a LaTeX source file (ignoring preamble before `\begin{document}`,
/// content after `\end{document}`, `%` comments, math spans, and non-prose command arguments,
/// while preserving words inside formatting commands like `\textbf{...}`).
pub fn count_latex_prose_words(text: &str) -> usize {
    let has_doc = text.contains("\\begin{document}");
    let mut in_doc = !has_doc;
    let mut in_display_math = false;
    let mut total = 0usize;

    for raw in text.lines() {
        let active = strip_comment_preserve_escaped(raw);
        let t = active.trim();
        if !in_doc {
            if let Some(idx) = active.find("\\begin{document}") {
                in_doc = true;
                let rest = &active[idx + "\\begin{document}".len()..];
                total += count_prose_words(rest);
            }
            continue;
        }
        if let Some(idx) = active.find("\\end{document}") {
            total += count_prose_words(&active[..idx]);
            break;
        }
        if t.contains("\\begin{equation")
            || t.contains("\\begin{align")
            || t.contains("\\begin{gather")
            || t == "$$"
            || t.starts_with("\\[")
        {
            if !(t.contains("\\end{equation")
                || t.contains("\\end{align")
                || t.contains("\\end{gather")
                || t.contains("\\]"))
            {
                in_display_math = true;
            }
            continue;
        }
        if in_display_math {
            if t.contains("\\end{equation")
                || t.contains("\\end{align")
                || t.contains("\\end{gather")
                || t == "$$"
                || t.contains("\\]")
            {
                in_display_math = false;
            }
            continue;
        }
        total += count_prose_words(active);
    }

    total
}

fn clean_section_title(raw: &str) -> String {
    let mut s = raw.trim().to_string();
    for _ in 0..3 {
        let next = RE_MD_FMT.replace_all(&s, "$2").to_string();
        if next == s {
            break;
        }
        s = next;
    }
    s.replace("\\&", "&")
        .replace("\\%", "%")
        .replace("\\_", "_")
        .replace("\\$", "$")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn resolve_tex_input(
    current_file: &str,
    raw_target: &str,
    files: &HashMap<String, String>,
) -> Option<String> {
    let norm = raw_target
        .trim()
        .replace('\\', "/")
        .trim_start_matches("./")
        .to_string();
    if norm.is_empty() {
        return None;
    }
    if files.contains_key(&norm) {
        return Some(norm);
    }
    let with_ext = format!("{}.tex", norm);
    if files.contains_key(&with_ext) {
        return Some(with_ext);
    }
    if let Some((parent, _)) = current_file.rsplit_once('/') {
        let rel = format!("{}/{}", parent, norm);
        if files.contains_key(&rel) {
            return Some(rel);
        }
        let rel_ext = format!("{}/{}.tex", parent, norm);
        if files.contains_key(&rel_ext) {
            return Some(rel_ext);
        }
    }
    None
}

/// Extracts directory prefixes declared via `\graphicspath{{figures/}{images/}}`.
fn extract_graphicspaths(tex_map: &HashMap<String, String>) -> Vec<String> {
    let mut dirs: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut paths: Vec<&String> = tex_map.keys().collect();
    paths.sort();

    for p in paths {
        let Some(content) = tex_map.get(p) else {
            continue;
        };
        let mut in_verbatim = false;
        for raw in content.lines() {
            if in_verbatim {
                if is_verbatim_close(raw) {
                    in_verbatim = false;
                }
                continue;
            }
            let active = strip_comment_preserve_escaped(raw);
            if is_verbatim_open(active) {
                if !is_verbatim_close(raw) {
                    in_verbatim = true;
                }
                continue;
            }
            if let Some(outer) = extract_braced(active, "\\graphicspath") {
                let mut rest = outer.as_str();
                while let Some(open) = rest.find('{') {
                    let after_open = &rest[open + 1..];
                    if let Some(close) = after_open.find('}') {
                        let raw_dir = after_open[..close].trim().replace('\\', "/");
                        let norm = raw_dir.trim_start_matches("./").trim_end_matches('/');
                        let prefix = if norm.is_empty() {
                            String::new()
                        } else {
                            format!("{}/", norm)
                        };
                        if !prefix.is_empty() && seen.insert(prefix.clone()) {
                            dirs.push(prefix);
                        }
                        rest = &after_open[close + 1..];
                    } else {
                        break;
                    }
                }
            }
        }
    }
    dirs
}

fn resolve_asset_path(
    raw: &str,
    known: &HashSet<String>,
    graphicspaths: &[String],
) -> Option<String> {
    let norm = raw
        .trim()
        .replace('\\', "/")
        .trim_start_matches("./")
        .to_string();
    if norm.is_empty() {
        return None;
    }
    let try_candidate = |candidate: &str| -> Option<String> {
        if known.contains(candidate) {
            return Some(candidate.to_string());
        }
        for ext in ["png", "jpg", "jpeg", "pdf", "eps", "svg", "webp", "gif"] {
            let with_ext = format!("{}.{}", candidate, ext);
            if known.contains(&with_ext) {
                return Some(with_ext);
            }
        }
        None
    };

    if let Some(found) = try_candidate(&norm) {
        return Some(found);
    }
    for gp in graphicspaths {
        let prefixed = format!("{}{}", gp, norm);
        if let Some(found) = try_candidate(&prefixed) {
            return Some(found);
        }
    }
    None
}

fn resolve_asset_exists(raw: &str, known: &HashSet<String>, graphicspaths: &[String]) -> bool {
    resolve_asset_path(raw, known, graphicspaths).is_some()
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
    let tex_map: HashMap<String, String> = files
        .iter()
        .filter(|f| !f.meta.is_binary && f.meta.path.to_ascii_lowercase().ends_with(".tex"))
        .map(|f| (f.meta.path.clone(), String::from_utf8_lossy(&f.content).to_string()))
        .collect();
    let graphicspaths = extract_graphicspaths(&tex_map);

    let mut missing_figures = Vec::new();
    let mut absolute_figure_paths = Vec::new();
    let mut todo_leaks = Vec::new();

    // Walk .tex lines in document order starting from main_file (following \input/\include),
    // then scan any unreferenced .tex files so section word breakdown matches reading order.
    struct WalkState {
        in_abstract: bool,
        current_sec: Option<SectionWordStat>,
        abstract_words: usize,
        section_words: Vec<SectionWordStat>,
        missing_figures: Vec<String>,
        absolute_figure_paths: Vec<String>,
        todo_leaks: Vec<TodoLeak>,
        visited: HashSet<String>,
    }

    fn walk_tex_file(
        path: &str,
        tex_map: &HashMap<String, String>,
        known_paths: &HashSet<String>,
        graphicspaths: &[String],
        stack: &mut HashSet<String>,
        ws: &mut WalkState,
    ) {
        let Some(text) = tex_map.get(path) else {
            return;
        };
        ws.visited.insert(path.to_string());
        let has_doc = text.contains("\\begin{document}");
        let mut in_doc = !has_doc;
        let mut in_verbatim = false;
        let mut in_display_math = false;

        for (idx, raw) in text.lines().enumerate() {
            let line_no = idx + 1;
            if in_verbatim {
                if is_verbatim_close(raw) {
                    in_verbatim = false;
                }
                continue;
            }

            let active = strip_comment_preserve_escaped(raw);
            if is_verbatim_open(active) {
                if !is_verbatim_close(raw) {
                    in_verbatim = true;
                }
                continue;
            }

            if line_has_todo_leak(raw) && ws.todo_leaks.len() < 40 {
                ws.todo_leaks.push(TodoLeak {
                    file: path.to_string(),
                    line: line_no,
                    snippet: raw.trim().chars().take(120).collect(),
                });
            }

            if !in_doc {
                if active.contains("\\begin{document}") {
                    in_doc = true;
                }
                continue;
            }
            if active.contains("\\end{document}") {
                break;
            }

            // Follow \input / \include inline in document order
            if let Some(cap) = RE_INPUT.captures(active)
                && let Some(target_path) = resolve_tex_input(path, &cap[1], tex_map)
                && !stack.contains(&target_path)
            {
                stack.insert(target_path.clone());
                walk_tex_file(
                    &target_path,
                    tex_map,
                    known_paths,
                    graphicspaths,
                    stack,
                    ws,
                );
                stack.remove(&target_path);
                continue;
            }

            if let Some(start_idx) = active.find("\\begin{abstract}") {
                ws.in_abstract = true;
                let after = &active[start_idx + "\\begin{abstract}".len()..];
                if let Some(end_idx) = after.find("\\end{abstract}") {
                    ws.abstract_words += count_prose_words(&after[..end_idx]);
                    ws.in_abstract = false;
                } else {
                    ws.abstract_words += count_prose_words(after);
                }
            } else if ws.in_abstract {
                if let Some(end_idx) = active.find("\\end{abstract}") {
                    ws.abstract_words += count_prose_words(&active[..end_idx]);
                    ws.in_abstract = false;
                } else {
                    ws.abstract_words += count_prose_words(active);
                }
            }

            for cap in RE_IMG.captures_iter(active) {
                let p = cap[1].trim().to_string();
                if p.starts_with('/')
                    || p.starts_with("C:\\")
                    || p.starts_with("D:\\")
                    || p.contains(":\\")
                {
                    ws.absolute_figure_paths.push(p.clone());
                } else if !resolve_asset_exists(&p, known_paths, graphicspaths) {
                    ws.missing_figures.push(p);
                }
            }

            let trimmed = active.trim();
            if trimmed.contains("\\begin{equation")
                || trimmed.contains("\\begin{align")
                || trimmed.contains("\\begin{gather")
                || trimmed == "$$"
                || trimmed.starts_with("\\[")
            {
                if !(trimmed.contains("\\end{equation")
                    || trimmed.contains("\\end{align")
                    || trimmed.contains("\\end{gather")
                    || trimmed.contains("\\]"))
                {
                    in_display_math = true;
                }
                continue;
            }
            if in_display_math {
                if trimmed.contains("\\end{equation")
                    || trimmed.contains("\\end{align")
                    || trimmed.contains("\\end{gather")
                    || trimmed == "$$"
                    || trimmed.contains("\\]")
                {
                    in_display_math = false;
                }
                continue;
            }

            if let Some(cap) = RE_SECTION_WORD.captures(active) {
                if let Some(prev) = ws.current_sec.take() {
                    ws.section_words.push(prev);
                }
                ws.current_sec = Some(SectionWordStat {
                    file: path.to_string(),
                    line: line_no,
                    title: clean_section_title(&cap[2]),
                    words: 0,
                });
            } else if let Some(ref mut cur) = ws.current_sec {
                cur.words += count_prose_words(active);
            }
        }
    }

    let mut ws = WalkState {
        in_abstract: false,
        current_sec: None,
        abstract_words: 0,
        section_words: Vec::new(),
        missing_figures: Vec::new(),
        absolute_figure_paths: Vec::new(),
        todo_leaks: Vec::new(),
        visited: HashSet::new(),
    };
    let mut stack = HashSet::new();
    if tex_map.contains_key(&project.main_file) {
        stack.insert(project.main_file.clone());
        walk_tex_file(
            &project.main_file,
            &tex_map,
            &known_paths,
            &graphicspaths,
            &mut stack,
            &mut ws,
        );
        stack.remove(&project.main_file);
        if let Some(prev) = ws.current_sec.take() {
            ws.section_words.push(prev);
        }
    }

    // Visit any unreferenced .tex files in deterministic path order
    let mut remaining: Vec<String> = tex_map
        .keys()
        .filter(|p| !ws.visited.contains(*p))
        .cloned()
        .collect();
    remaining.sort();
    for path in remaining {
        ws.in_abstract = false;
        stack.insert(path.clone());
        walk_tex_file(
            &path,
            &tex_map,
            &known_paths,
            &graphicspaths,
            &mut stack,
            &mut ws,
        );
        stack.remove(&path);
        if let Some(prev) = ws.current_sec.take() {
            ws.section_words.push(prev);
        }
    }

    // Build lightweight arXiv package manifest preview (reuses already-loaded project files)
    let package_preview = {
        let text_map_all: HashMap<String, String> = files
            .iter()
            .filter(|r| !r.meta.is_binary)
            .map(|r| {
                (
                    r.meta.path.clone(),
                    String::from_utf8_lossy(&r.content).to_string(),
                )
            })
            .collect();
        let (unstripped_flat, mut inlined) =
            flatten_latex_source(&project.main_file, &text_map_all, false);
        let inlined_set: HashSet<String> = inlined.iter().cloned().collect();
        inlined.sort();
        inlined.dedup();
        let mut stripped_comment_lines = count_stripped_comment_lines(&unstripped_flat);

        let main_stem_pdf = format!(
            "{}.pdf",
            project
                .main_file
                .strip_suffix(".tex")
                .unwrap_or(&project.main_file)
        );
        let mut packaged_files = vec![project.main_file.clone()];
        let mut excluded_junk = Vec::new();
        for r in &files {
            if r.meta.path == project.main_file || inlined_set.contains(&r.meta.path) {
                continue;
            }
            if is_arxiv_junk(&r.meta.path) || r.meta.path == main_stem_pdf {
                excluded_junk.push(r.meta.path.clone());
                continue;
            }
            if !r.meta.is_binary && r.meta.path.to_ascii_lowercase().ends_with(".tex") {
                stripped_comment_lines +=
                    count_stripped_comment_lines(&String::from_utf8_lossy(&r.content));
            }
            packaged_files.push(r.meta.path.clone());
        }
        packaged_files.sort();
        excluded_junk.sort();
        ArxivPackagePreview {
            packaged_files,
            inlined_inputs: inlined,
            excluded_junk,
            stripped_comment_lines,
        }
    };

    missing_figures.extend(ws.missing_figures);
    absolute_figure_paths.extend(ws.absolute_figure_paths);
    todo_leaks.extend(ws.todo_leaks);
    let abstract_words = ws.abstract_words;
    let section_words = ws.section_words;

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
        package_preview,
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

/// Counts how many lines have full-line or inline comments stripped by `strip_latex_comments`.
fn count_stripped_comment_lines(source: &str) -> usize {
    let mut stripped = 0usize;
    let mut in_verbatim = false;
    for line in source.lines() {
        if in_verbatim {
            if is_verbatim_close(line) {
                in_verbatim = false;
            }
            continue;
        }
        let trimmed = line.trim_start();
        if trimmed.starts_with("%!TEX") || trimmed.starts_with("%!BIB") {
            continue;
        }
        if trimmed.starts_with('%') {
            stripped += 1;
            continue;
        }
        let (active, comment) = split_comment_preserve_escaped(line);
        if is_verbatim_open(active) {
            if let Some(close_end) = verbatim_close_end(line) {
                if split_comment_preserve_escaped(&line[close_end..]).1.is_some() {
                    stripped += 1;
                }
            } else {
                in_verbatim = true;
            }
            continue;
        }
        if comment.is_some() {
            stripped += 1;
        }
    }
    stripped
}

/// Strips TeX comments while preserving escaped `\%`, `%` inside `\url{...}`,
/// `%!TEX`/`%!BIB` magic directives, and verbatim/code environments (`verbatim`, `lstlisting`, `minted`).
/// Full-line comments (including commented-out `% \begin{verbatim}`) are dropped before verbatim detection.
pub fn strip_latex_comments(source: &str) -> String {
    let mut out = Vec::new();
    let mut in_verbatim = false;
    for line in source.lines() {
        if in_verbatim {
            out.push(line.to_string());
            if is_verbatim_close(line) {
                in_verbatim = false;
            }
            continue;
        }
        let trimmed = line.trim_start();
        if trimmed.starts_with("%!TEX") || trimmed.starts_with("%!BIB") {
            out.push(line.to_string());
            continue;
        }
        if trimmed.starts_with('%') {
            // Drop full-line comments cleanly before verbatim checks so `% \begin{verbatim}` never leaks
            continue;
        }
        let active = strip_comment_preserve_escaped(line);
        if is_verbatim_open(active) {
            if let Some(close_end) = verbatim_close_end(line) {
                // Single-line verbatim environment: preserve verbatim body (including `%`)
                // and strip any comment after `\end{...}`
                let tail = strip_comment_preserve_escaped(&line[close_end..]);
                let combined = format!("{}{}", &line[..close_end], tail);
                out.push(combined.trim_end().to_string());
            } else {
                in_verbatim = true;
                out.push(line.to_string());
            }
            continue;
        }
        let cleaned = active.trim_end();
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
    let mut in_verbatim = false;
    for line in content.lines() {
        if in_verbatim {
            out.push(line.to_string());
            if is_verbatim_close(line) {
                in_verbatim = false;
            }
            continue;
        }
        let trimmed = line.trim_start();
        if trimmed.starts_with('%') {
            out.push(line.to_string());
            continue;
        }
        let (active, comment) = split_comment_preserve_escaped(line);
        if is_verbatim_open(active) {
            if !is_verbatim_close(line) {
                in_verbatim = true;
            }
            out.push(line.to_string());
            continue;
        }

        if RE_INPUT.is_match(active) {
            let mut replaced = String::new();
            let mut last = 0usize;
            let mut any_expanded = false;
            for cap in RE_INPUT.captures_iter(active) {
                let m = cap.get(0).unwrap();
                if let Some(target_path) = resolve_tex_input(path, &cap[1], files)
                    && !stack.contains(&target_path)
                {
                    replaced.push_str(&active[last..m.start()]);
                    stack.insert(target_path.clone());
                    included.push(target_path.clone());
                    let inner = flatten_recursive(&target_path, files, stack, included);
                    replaced.push_str(&inner);
                    stack.remove(&target_path);
                    last = m.end();
                    any_expanded = true;
                }
            }
            if any_expanded {
                replaced.push_str(&active[last..]);
                if let Some(c) = comment {
                    // Keep trailing comment only when non-empty surrounding text exists;
                    // standalone `\input{foo} % note` preserves the note on its own line so
                    // strip_comments=false keeps it while strip_comments=true drops it cleanly.
                    if replaced.trim().is_empty() {
                        replaced.push_str(c);
                    } else {
                        replaced.push('\n');
                        replaced.push_str(c);
                    }
                }
                out.push(replaced);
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

fn convert_inline_prose_to_md(raw: &str) -> String {
    let mut s = RE_INLINE_LABEL.replace_all(raw, "").to_string();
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

/// Converts inline LaTeX formatting to Markdown while leaving `$...$` inline math spans untouched
/// so TeX sequences like `\%` and `\_` inside math are never corrupted.
fn convert_inline_tex_to_md(raw: &str) -> String {
    let mut result = String::with_capacity(raw.len() + 8);
    let bytes = raw.as_bytes();
    let mut i = 0usize;
    let mut seg_start = 0usize;

    let is_unescaped_dollar = |idx: usize| -> bool {
        if bytes[idx] != b'$' {
            return false;
        }
        let mut bs = 0usize;
        let mut j = idx;
        while j > 0 && bytes[j - 1] == b'\\' {
            bs += 1;
            j -= 1;
        }
        bs.is_multiple_of(2)
    };

    while i < bytes.len() {
        if is_unescaped_dollar(i) {
            // Find matching unescaped closing `$`
            let mut end = None;
            let mut k = i + 1;
            while k < bytes.len() {
                if is_unescaped_dollar(k) {
                    end = Some(k);
                    break;
                }
                k += 1;
            }
            if let Some(end_idx) = end
                && end_idx > i + 1
            {
                result.push_str(&convert_inline_prose_to_md(&raw[seg_start..i]));
                result.push_str(&raw[i..=end_idx]);
                i = end_idx + 1;
                seg_start = i;
                continue;
            }
        }
        i += 1;
    }
    if seg_start < raw.len() {
        result.push_str(&convert_inline_prose_to_md(&raw[seg_start..]));
    }
    result
}

/// Splits a LaTeX tabular row on unescaped `&` column separators while preserving `\&`.
fn split_unescaped_ampersands(row: &str) -> Vec<&str> {
    let bytes = row.as_bytes();
    let mut parts = Vec::new();
    let mut start = 0usize;
    for (idx, &b) in bytes.iter().enumerate() {
        if b == b'&' {
            let mut bs = 0usize;
            let mut j = idx;
            while j > 0 && bytes[j - 1] == b'\\' {
                bs += 1;
                j -= 1;
            }
            if bs.is_multiple_of(2) {
                parts.push(&row[start..idx]);
                start = idx + 1;
            }
        }
    }
    parts.push(&row[start..]);
    parts
}

/// Strips trailing LaTeX tabular row breaks (`\\`, `\\[4pt]`) and inline rules (`\hline`, `\midrule`, `\bottomrule`, `\toprule`, `\cline{...}`).
fn strip_tabular_row_suffix(line: &str) -> &str {
    let mut s = line.trim();
    loop {
        let prev = s;
        for rule in ["\\hline", "\\midrule", "\\bottomrule", "\\toprule"] {
            if let Some(rest) = s.strip_suffix(rule) {
                s = rest.trim_end();
            }
        }
        if let Some(idx) = s.rfind("\\cline{")
            && s.ends_with('}')
        {
            s = s[..idx].trim_end();
        }
        if let Some(idx) = s.rfind("\\\\") {
            let after = s[idx + 2..].trim();
            if after.is_empty() || (after.starts_with('[') && after.ends_with(']')) {
                s = s[..idx].trim_end();
            }
        }
        if s == prev {
            break;
        }
    }
    s
}

fn clean_bib_field_value(raw: &str) -> String {
    raw.replace(['{', '}'], "")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn format_bib_reference_md(entry: &ParsedBibEntry) -> String {
    let get = |name: &str| -> Option<String> {
        entry
            .fields
            .iter()
            .find(|(k, _)| k.eq_ignore_ascii_case(name))
            .map(|(_, v)| clean_bib_field_value(v))
            .filter(|v| !v.is_empty())
    };
    let author = get("author").unwrap_or_else(|| "Unknown".to_string());
    let year = get("year");
    let title = get("title").unwrap_or_else(|| entry.key.clone());
    let venue = get("booktitle")
        .or_else(|| get("journal"))
        .or_else(|| get("publisher"));

    let mut line = format!("- **[{}]** {}", entry.key, author);
    if let Some(yr) = year {
        line.push_str(&format!(" ({})", yr));
    }
    line.push_str(&format!(". *{}*.", title));
    if let Some(v) = venue {
        line.push_str(&format!(" {}.", v));
    }
    line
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

fn extract_optional_bracket(s: &str, env_cmd: &str) -> Option<String> {
    let idx = s.find(env_cmd)?;
    let rest = s[idx + env_cmd.len()..].trim_start();
    let after = rest.strip_prefix('[')?;
    let end = after.find(']')?;
    let inner = after[..end].trim();
    if inner.is_empty() {
        None
    } else {
        Some(inner.to_string())
    }
}

/// Converts a multi-file LaTeX manuscript into clean GitHub-Flavored Markdown preserving `$...$` and `$$...$$` math.
pub fn convert_latex_to_markdown(flattened_tex: &str) -> String {
    convert_latex_to_markdown_with_context(flattened_tex, &HashSet::new(), &[], &[])
}

fn convert_latex_to_markdown_with_context(
    flattened_tex: &str,
    known_paths: &HashSet<String>,
    graphicspaths: &[String],
    bib_entries: &[ParsedBibEntry],
) -> String {
    let mut out: Vec<String> = Vec::new();
    let mut title = String::new();
    let mut author = String::new();
    let mut in_doc = false;
    let mut in_math = false;
    let mut in_align = false;
    let mut in_code = false;
    let mut in_abstract = false;
    let mut in_tabular = false;
    let mut table_row_idx = 0usize;
    let mut cited_order: Vec<String> = Vec::new();
    let mut cited_seen: HashSet<String> = HashSet::new();
    let mut emitted_references = false;

    let bib_map: HashMap<String, &ParsedBibEntry> = bib_entries
        .iter()
        .map(|e| (e.key.clone(), e))
        .collect();

    let close_table = |table_row_idx: &mut usize| {
        *table_row_idx = 0;
    };

    let record_citations = |text: &str, cited_order: &mut Vec<String>, cited_seen: &mut HashSet<String>| {
        for cap in RE_MD_CITE.captures_iter(text) {
            for key in cap[1].split(',').map(str::trim).filter(|k| !k.is_empty()) {
                if cited_seen.insert(key.to_string()) {
                    cited_order.push(key.to_string());
                }
            }
        }
    };

    let emit_references_section = |out: &mut Vec<String>,
                                   cited_order: &[String],
                                   bib_map: &HashMap<String, &ParsedBibEntry>,
                                   emitted: &mut bool| {
        if *emitted || bib_map.is_empty() {
            return;
        }
        let resolved: Vec<&ParsedBibEntry> = cited_order
            .iter()
            .filter_map(|k| bib_map.get(k).copied())
            .collect();
        if resolved.is_empty() {
            return;
        }
        *emitted = true;
        out.push("\n## References\n".to_string());
        for entry in resolved {
            out.push(format_bib_reference_md(entry));
        }
        out.push(String::new());
    };

    for raw in flattened_tex.lines() {
        if in_code {
            if is_verbatim_close(raw) {
                in_code = false;
                out.push("```\n".to_string());
            } else {
                out.push(raw.to_string());
            }
            continue;
        }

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
            close_table(&mut table_row_idx);
            if !title.is_empty() {
                out.push(format!("# {}\n", title));
            }
            if !author.is_empty() {
                out.push(format!("*{}*\n", author));
            }
            continue;
        }

        if is_verbatim_open(t) {
            close_table(&mut table_row_idx);
            if is_verbatim_close(t) {
                out.push("```".to_string());
                out.push(t.to_string());
                out.push("```\n".to_string());
            } else {
                in_code = true;
                out.push("```".to_string());
            }
            continue;
        }

        // Single-line $$ ... $$ display math
        if let Some(inner) = t
            .strip_prefix("$$")
            .and_then(|rest| rest.strip_suffix("$$"))
            && !inner.trim().is_empty()
        {
            close_table(&mut table_row_idx);
            let clean_inner = RE_INLINE_LABEL.replace_all(inner, "");
            out.push("$$".to_string());
            out.push(clean_inner.trim().to_string());
            out.push("$$\n".to_string());
            continue;
        }

        // Single-line or multi-line \[ ... \] display math
        if let Some(rest) = t.strip_prefix("\\[") {
            close_table(&mut table_row_idx);
            if let Some(inner) = rest.strip_suffix("\\]") {
                let clean_inner = RE_INLINE_LABEL.replace_all(inner, "");
                out.push("$$".to_string());
                out.push(clean_inner.trim().to_string());
                out.push("$$\n".to_string());
            } else {
                in_math = true;
                in_align = false;
                out.push("$$".to_string());
                let clean_rest = RE_INLINE_LABEL.replace_all(rest, "");
                if !clean_rest.trim().is_empty() {
                    out.push(clean_rest.trim().to_string());
                }
            }
            continue;
        }
        if in_math && t == "\\]" {
            in_math = false;
            in_align = false;
            out.push("$$\n".to_string());
            continue;
        }

        if t.contains("\\begin{equation") || t.contains("\\begin{align") || t.contains("\\begin{gather") {
            close_table(&mut table_row_idx);
            let is_align = t.contains("\\begin{align");
            let single_line_end = t.find("\\end{equation")
                .or_else(|| t.find("\\end{align"))
                .or_else(|| t.find("\\end{gather"));
            if let Some(end_pos) = single_line_end {
                if let Some(start_brace) = t.find('}')
                    && start_brace < end_pos
                {
                    let inner = RE_INLINE_LABEL.replace_all(&t[start_brace + 1..end_pos], "");
                    let inner = inner.trim();
                    out.push("$$".to_string());
                    if is_align {
                        out.push("\\begin{aligned}".to_string());
                        out.push(inner.to_string());
                        out.push("\\end{aligned}".to_string());
                    } else {
                        out.push(inner.to_string());
                    }
                    out.push("$$\n".to_string());
                }
                continue;
            }
            in_math = true;
            in_align = is_align;
            out.push("$$".to_string());
            if in_align {
                out.push("\\begin{aligned}".to_string());
            }
            continue;
        }
        if t.contains("\\end{equation") || t.contains("\\end{align") || t.contains("\\end{gather") {
            in_math = false;
            if in_align {
                out.push("\\end{aligned}".to_string());
                in_align = false;
            }
            out.push("$$\n".to_string());
            continue;
        }
        if in_math {
            let cleaned = RE_INLINE_LABEL.replace_all(t, "");
            let cleaned = cleaned.trim();
            if !cleaned.is_empty() {
                out.push(cleaned.to_string());
            }
            continue;
        }

        if let Some(abs_start) = t.find("\\begin{abstract}") {
            close_table(&mut table_row_idx);
            out.push("> **Abstract.**".to_string());
            let after = &t[abs_start + "\\begin{abstract}".len()..];
            if let Some(abs_end) = after.find("\\end{abstract}") {
                let body = after[..abs_end].trim();
                if !body.is_empty() {
                    record_citations(body, &mut cited_order, &mut cited_seen);
                    out.push(format!("> {}", convert_inline_tex_to_md(body)));
                }
                out.push(String::new());
            } else {
                in_abstract = true;
                let body = after.trim();
                if !body.is_empty() {
                    record_citations(body, &mut cited_order, &mut cited_seen);
                    out.push(format!("> {}", convert_inline_tex_to_md(body)));
                }
            }
            continue;
        }
        if let Some(abs_end) = t.find("\\end{abstract}") {
            let before = t[..abs_end].trim();
            if !before.is_empty() {
                record_citations(before, &mut cited_order, &mut cited_seen);
                out.push(format!("> {}", convert_inline_tex_to_md(before)));
            }
            in_abstract = false;
            out.push(String::new());
            continue;
        }
        if in_abstract {
            if !t.is_empty() {
                record_citations(t, &mut cited_order, &mut cited_seen);
                out.push(format!("> {}", convert_inline_tex_to_md(t)));
            }
            continue;
        }

        // Academic theorem-like environments & proofs
        let mut matched_env = false;
        for (env_name, label) in [
            ("theorem", "Theorem"),
            ("lemma", "Lemma"),
            ("proposition", "Proposition"),
            ("corollary", "Corollary"),
            ("definition", "Definition"),
            ("remark", "Remark"),
        ] {
            let open = format!("\\begin{{{}}}", env_name);
            if t.starts_with(&open) {
                close_table(&mut table_row_idx);
                if let Some(opt) = extract_optional_bracket(t, &open) {
                    out.push(format!("\n**{} ({}).**", label, convert_inline_tex_to_md(&opt)));
                } else {
                    out.push(format!("\n**{}.**", label));
                }
                matched_env = true;
                break;
            }
        }
        if matched_env {
            continue;
        }
        if t.starts_with("\\begin{proof}") {
            close_table(&mut table_row_idx);
            out.push("\n*Proof.*".to_string());
            continue;
        }

        // Algorithmic pseudocode directives
        if let Some(rest) = t.strip_prefix("\\Require") {
            record_citations(rest, &mut cited_order, &mut cited_seen);
            out.push(format!("- **Require:** {}", convert_inline_tex_to_md(rest.trim())));
            continue;
        }
        if let Some(rest) = t.strip_prefix("\\Ensure") {
            record_citations(rest, &mut cited_order, &mut cited_seen);
            out.push(format!("- **Ensure:** {}", convert_inline_tex_to_md(rest.trim())));
            continue;
        }
        if let Some(rest) = t.strip_prefix("\\State") {
            record_citations(rest, &mut cited_order, &mut cited_seen);
            out.push(format!("- {}", convert_inline_tex_to_md(rest.trim())));
            continue;
        }

        if let Some(h) = extract_braced(t, "\\chapter*").or_else(|| extract_braced(t, "\\chapter")) {
            close_table(&mut table_row_idx);
            out.push(format!("\n# {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) = extract_braced(t, "\\section*").or_else(|| extract_braced(t, "\\section")) {
            close_table(&mut table_row_idx);
            out.push(format!("\n## {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) = extract_braced(t, "\\subsection*").or_else(|| extract_braced(t, "\\subsection")) {
            close_table(&mut table_row_idx);
            out.push(format!("\n### {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }
        if let Some(h) =
            extract_braced(t, "\\subsubsection*").or_else(|| extract_braced(t, "\\subsubsection"))
        {
            close_table(&mut table_row_idx);
            out.push(format!("\n#### {}\n", convert_inline_tex_to_md(&h)));
            continue;
        }

        if let Some(cap) = RE_IMG.captures(t) {
            close_table(&mut table_row_idx);
            let raw_path = cap[1].trim();
            let resolved = resolve_asset_path(raw_path, known_paths, graphicspaths)
                .unwrap_or_else(|| raw_path.to_string());
            out.push(format!("![Figure]({})", resolved));
            continue;
        }

        if let Some(rest) = t.strip_prefix("\\item") {
            close_table(&mut table_row_idx);
            record_citations(rest, &mut cited_order, &mut cited_seen);
            out.push(format!("- {}", convert_inline_tex_to_md(rest.trim())));
            continue;
        }

        if t.starts_with("\\begin{tabular") || t.starts_with("\\begin{longtable") {
            close_table(&mut table_row_idx);
            in_tabular = true;
            continue;
        }
        if t.starts_with("\\end{tabular") || t.starts_with("\\end{longtable") || t.starts_with("\\end{table") {
            close_table(&mut table_row_idx);
            in_tabular = false;
            continue;
        }

        if t.starts_with("\\bibliography{") || t.starts_with("\\printbibliography") {
            close_table(&mut table_row_idx);
            emit_references_section(&mut out, &cited_order, &bib_map, &mut emitted_references);
            continue;
        }

        if t.starts_with("\\begin{")
            || t.starts_with("\\end{")
            || t.starts_with("\\label{")
            || t.starts_with("\\centering")
            || t.starts_with("\\bibliographystyle")
            || t.starts_with("\\tableofcontents")
            || t.starts_with("\\toprule")
            || t.starts_with("\\midrule")
            || t.starts_with("\\bottomrule")
            || t.starts_with("\\hline")
            || t.starts_with("\\cline")
            || t.starts_with("\\cmidrule")
        {
            continue;
        }

        if let Some(cap) = extract_braced(t, "\\caption") {
            close_table(&mut table_row_idx);
            record_citations(&cap, &mut cited_order, &mut cited_seen);
            out.push(format!("*{}*\n", convert_inline_tex_to_md(&cap)));
            continue;
        }

        if in_tabular {
            let row_body = strip_tabular_row_suffix(t);
            let raw_cells = split_unescaped_ampersands(row_body);
            if raw_cells.len() >= 2 {
                record_citations(row_body, &mut cited_order, &mut cited_seen);
                let cells: Vec<String> = raw_cells
                    .into_iter()
                    .map(|c| convert_inline_tex_to_md(c.trim()).replace('|', "\\|"))
                    .collect();
                out.push(format!("| {} |", cells.join(" | ")));
                if table_row_idx == 0 {
                    let sep: Vec<&str> = cells.iter().map(|_| "---").collect();
                    out.push(format!("| {} |", sep.join(" | ")));
                }
                table_row_idx += 1;
                continue;
            }
        }

        close_table(&mut table_row_idx);
        if t.is_empty() {
            out.push(String::new());
        } else {
            record_citations(t, &mut cited_order, &mut cited_seen);
            let converted = convert_inline_tex_to_md(t);
            if !converted.trim().is_empty() {
                out.push(converted);
            }
        }
    }

    emit_references_section(&mut out, &cited_order, &bib_map, &mut emitted_references);

    // Collapse runs of >1 blank line for crisp GFM output
    let mut compact: Vec<String> = Vec::with_capacity(out.len());
    let mut prev_blank = false;
    for chunk in out.join("\n").lines() {
        let blank = chunk.trim().is_empty();
        if blank && prev_blank {
            continue;
        }
        compact.push(chunk.to_string());
        prev_blank = blank;
    }
    format!("{}\n", compact.join("\n").trim())
}

fn collect_project_bib_entries(records: &[crate::db::FileRecord]) -> Vec<ParsedBibEntry> {
    let mut entries = Vec::new();
    for r in records {
        if !r.meta.is_binary && r.meta.path.to_ascii_lowercase().ends_with(".bib") {
            let text = String::from_utf8_lossy(&r.content);
            entries.extend(parse_bibtex_entries(&text));
        }
    }
    entries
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
    let known_paths: HashSet<String> = records.iter().map(|r| r.meta.path.clone()).collect();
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
    let graphicspaths = extract_graphicspaths(&text_map);
    let bib_entries = collect_project_bib_entries(&records);
    let (flat, _) = flatten_latex_source(&project.main_file, &text_map, true);
    let md = convert_latex_to_markdown_with_context(&flat, &known_paths, &graphicspaths, &bib_entries);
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

/// Renders inline Markdown formatting (`**bold**`, `*italic*`, `` `code` ``, links, `<u>`)
/// to safe HTML while protecting `$...$` math spans from markdown emphasis mangling.
fn render_inline_md_to_html(line: &str) -> String {
    // Split line into alternating prose and `$...$` inline math segments
    let mut result = String::with_capacity(line.len() + 16);
    let bytes = line.as_bytes();
    let mut i = 0usize;
    let mut seg_start = 0usize;

    let format_prose = |prose: &str| -> String {
        let mut s = html_escape(prose);
        s = RE_HTML_UNDERLINE.replace_all(&s, "<u>$1</u>").to_string();
        s = RE_HTML_CODE.replace_all(&s, "<code>$1</code>").to_string();
        s = RE_HTML_LINK
            .replace_all(&s, "<a href=\"$2\" rel=\"noopener noreferrer\">$1</a>")
            .to_string();
        s = RE_HTML_AUTOLINK
            .replace_all(&s, "<a href=\"$1\" rel=\"noopener noreferrer\">$1</a>")
            .to_string();
        s = RE_HTML_BOLD.replace_all(&s, "<strong>$1</strong>").to_string();
        s = RE_HTML_ITALIC.replace_all(&s, "<em>$1</em>").to_string();
        s
    };

    while i < bytes.len() {
        if bytes[i] == b'$'
            && (i == 0 || bytes[i - 1] != b'\\')
            && let Some(rel_end) = line[i + 1..].find('$')
        {
            let end = i + 1 + rel_end;
            if end > i + 1 {
                result.push_str(&format_prose(&line[seg_start..i]));
                result.push_str("<span class=\"math-inline\">");
                result.push_str(&html_escape(&line[i..=end]));
                result.push_str("</span>");
                i = end + 1;
                seg_start = i;
                continue;
            }
        }
        i += 1;
    }
    if seg_start < line.len() {
        result.push_str(&format_prose(&line[seg_start..]));
    }
    result
}

fn is_md_table_separator(line: &str) -> bool {
    let t = line.trim();
    if !(t.starts_with('|') && t.ends_with('|')) {
        return false;
    }
    let inner = &t[1..t.len() - 1];
    let cells: Vec<&str> = inner.split('|').map(str::trim).collect();
    !cells.is_empty()
        && cells
            .iter()
            .all(|c| !c.is_empty() && c.chars().all(|ch| ch == '-' || ch == ':'))
}

fn parse_md_table_cells(line: &str) -> Vec<String> {
    let t = line.trim();
    let inner = t
        .strip_prefix('|')
        .unwrap_or(t)
        .strip_suffix('|')
        .unwrap_or(t);
    let mut cells = Vec::new();
    let mut cur = String::new();
    let mut chars = inner.chars().peekable();
    while let Some(ch) = chars.next() {
        if ch == '\\' && chars.peek() == Some(&'|') {
            chars.next();
            cur.push('|');
        } else if ch == '|' {
            cells.push(cur.trim().to_string());
            cur.clear();
        } else {
            cur.push(ch);
        }
    }
    cells.push(cur.trim().to_string());
    cells
}

/// Converts exported GitHub-Flavored Markdown into clean, semantic standalone HTML.
pub fn render_markdown_to_html(md: &str) -> String {
    render_markdown_to_html_with_images(md, &|src| src.to_string())
}

fn render_markdown_to_html_with_images(
    md: &str,
    resolve_img: &dyn Fn(&str) -> String,
) -> String {
    let mut body = String::new();
    let lines: Vec<&str> = md.lines().collect();
    let mut i = 0usize;

    while i < lines.len() {
        let line = lines[i];
        let trimmed = line.trim();

        if trimmed.is_empty() {
            i += 1;
            continue;
        }

        // Fenced code blocks ```
        if trimmed.starts_with("```") {
            i += 1;
            let mut code_lines = Vec::new();
            while i < lines.len() && !lines[i].trim().starts_with("```") {
                code_lines.push(html_escape(lines[i]));
                i += 1;
            }
            if i < lines.len() {
                i += 1;
            }
            body.push_str(&format!("<pre><code>{}</code></pre>\n", code_lines.join("\n")));
            continue;
        }

        // Display math blocks $$ ... $$
        if trimmed == "$$" {
            i += 1;
            let mut math_lines = Vec::new();
            while i < lines.len() && lines[i].trim() != "$$" {
                math_lines.push(html_escape(lines[i]));
                i += 1;
            }
            if i < lines.len() {
                i += 1;
            }
            body.push_str(&format!(
                "<div class=\"math-block\">$$\n{}\n$$</div>\n",
                math_lines.join("\n")
            ));
            continue;
        }

        // Standalone Markdown image lines ![alt](src) with optional following *caption*
        if let Some(cap) = RE_MD_IMG_LINE.captures(trimmed) {
            let alt = cap[1].trim();
            let raw_src = cap[2].trim();
            let resolved_src = resolve_img(raw_src);
            i += 1;
            let mut caption_html = String::new();
            if i < lines.len() {
                let next_t = lines[i].trim();
                if next_t.len() > 2
                    && next_t.starts_with('*')
                    && next_t.ends_with('*')
                    && !next_t.starts_with("**")
                {
                    let inner_cap = &next_t[1..next_t.len() - 1];
                    caption_html = format!(
                        "\n  <figcaption>{}</figcaption>",
                        render_inline_md_to_html(inner_cap)
                    );
                    i += 1;
                }
            }
            body.push_str(&format!(
                "<figure>\n  <img src=\"{}\" alt=\"{}\" />{}\n</figure>\n",
                html_escape(&resolved_src),
                html_escape(alt),
                caption_html
            ));
            continue;
        }

        // Headings
        if let Some(h) = trimmed.strip_prefix("# ") {
            body.push_str(&format!("<h1>{}</h1>\n", render_inline_md_to_html(h)));
            i += 1;
            continue;
        }
        if let Some(h) = trimmed.strip_prefix("## ") {
            body.push_str(&format!("<h2>{}</h2>\n", render_inline_md_to_html(h)));
            i += 1;
            continue;
        }
        if let Some(h) = trimmed.strip_prefix("### ") {
            body.push_str(&format!("<h3>{}</h3>\n", render_inline_md_to_html(h)));
            i += 1;
            continue;
        }
        if let Some(h) = trimmed.strip_prefix("#### ") {
            body.push_str(&format!("<h4>{}</h4>\n", render_inline_md_to_html(h)));
            i += 1;
            continue;
        }

        // Grouped blockquotes
        if trimmed.starts_with("> ") || trimmed == ">" {
            let mut q_lines = Vec::new();
            while i < lines.len() {
                let qt = lines[i].trim();
                if let Some(rest) = qt.strip_prefix("> ") {
                    q_lines.push(format!("<p>{}</p>", render_inline_md_to_html(rest)));
                    i += 1;
                } else if qt == ">" {
                    i += 1;
                } else {
                    break;
                }
            }
            body.push_str(&format!("<blockquote>\n{}\n</blockquote>\n", q_lines.join("\n")));
            continue;
        }

        // Grouped unordered lists
        if trimmed.starts_with("- ") {
            let mut items = Vec::new();
            while i < lines.len() {
                if let Some(li) = lines[i].trim().strip_prefix("- ") {
                    items.push(format!("  <li>{}</li>", render_inline_md_to_html(li)));
                    i += 1;
                } else {
                    break;
                }
            }
            body.push_str(&format!("<ul>\n{}\n</ul>\n", items.join("\n")));
            continue;
        }

        // GFM tables
        if trimmed.starts_with('|') && trimmed.ends_with('|') {
            let mut table_lines = Vec::new();
            while i < lines.len() {
                let lt = lines[i].trim();
                if lt.starts_with('|') && lt.ends_with('|') {
                    table_lines.push(lt);
                    i += 1;
                } else {
                    break;
                }
            }
            if !table_lines.is_empty() {
                body.push_str("<table>\n");
                let has_sep = table_lines.len() >= 2 && is_md_table_separator(table_lines[1]);
                if has_sep {
                    let headers = parse_md_table_cells(table_lines[0]);
                    body.push_str("  <thead><tr>");
                    for cell in headers {
                        body.push_str(&format!("<th>{}</th>", render_inline_md_to_html(&cell)));
                    }
                    body.push_str("</tr></thead>\n  <tbody>\n");
                    for row in &table_lines[2..] {
                        if is_md_table_separator(row) {
                            continue;
                        }
                        body.push_str("    <tr>");
                        for cell in parse_md_table_cells(row) {
                            body.push_str(&format!("<td>{}</td>", render_inline_md_to_html(&cell)));
                        }
                        body.push_str("</tr>\n");
                    }
                    body.push_str("  </tbody>\n");
                } else {
                    body.push_str("  <tbody>\n");
                    for row in &table_lines {
                        body.push_str("    <tr>");
                        for cell in parse_md_table_cells(row) {
                            body.push_str(&format!("<td>{}</td>", render_inline_md_to_html(&cell)));
                        }
                        body.push_str("</tr>\n");
                    }
                    body.push_str("  </tbody>\n");
                }
                body.push_str("</table>\n");
            }
            continue;
        }

        // Regular paragraph line
        body.push_str(&format!("<p>{}</p>\n", render_inline_md_to_html(trimmed)));
        i += 1;
    }

    body
}

const MAX_INLINE_HTML_IMAGE_BYTES: usize = 5 * 1024 * 1024;

fn inline_image_data_uri(
    raw_src: &str,
    records_by_path: &HashMap<String, &[u8]>,
    known_paths: &HashSet<String>,
    graphicspaths: &[String],
) -> String {
    let Some(resolved) = resolve_asset_path(raw_src, known_paths, graphicspaths) else {
        return raw_src.to_string();
    };
    let Some(&bytes) = records_by_path.get(&resolved) else {
        return resolved;
    };
    if bytes.is_empty() || bytes.len() > MAX_INLINE_HTML_IMAGE_BYTES {
        return resolved;
    }
    let low = resolved.to_ascii_lowercase();
    let mime = if low.ends_with(".png") {
        "image/png"
    } else if low.ends_with(".jpg") || low.ends_with(".jpeg") {
        "image/jpeg"
    } else if low.ends_with(".webp") {
        "image/webp"
    } else if low.ends_with(".gif") {
        "image/gif"
    } else if low.ends_with(".svg") {
        "image/svg+xml"
    } else {
        return resolved;
    };
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    format!("data:{};base64,{}", mime, b64)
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
    let known_paths: HashSet<String> = records.iter().map(|r| r.meta.path.clone()).collect();
    let records_by_path: HashMap<String, &[u8]> = records
        .iter()
        .map(|r| (r.meta.path.clone(), r.content.as_slice()))
        .collect();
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
    let graphicspaths = extract_graphicspaths(&text_map);
    let bib_entries = collect_project_bib_entries(&records);
    let (flat, _) = flatten_latex_source(&project.main_file, &text_map, true);
    let md = convert_latex_to_markdown_with_context(&flat, &known_paths, &graphicspaths, &bib_entries);
    let body_html = render_markdown_to_html_with_images(&md, &|src| {
        inline_image_data_uri(src, &records_by_path, &known_paths, &graphicspaths)
    });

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
  h3 {{ font-size: 16px; margin-top: 20px; }}
  blockquote {{ border-left: 3px solid #10b981; padding: 6px 14px; color: #374151; background: #f9fafb; margin: 14px 0; }}
  blockquote p {{ margin: 4px 0; }}
  ul {{ padding-left: 22px; }}
  li {{ margin: 4px 0; }}
  figure {{ margin: 18px 0; text-align: center; }}
  figure img {{ max-width: 100%; height: auto; border: 1px solid #e5e7eb; border-radius: 4px; }}
  figcaption {{ margin-top: 6px; font-size: 13px; color: #4b5563; font-style: italic; }}
  table {{ width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }}
  th, td {{ border: 1px solid #d1d5db; padding: 6px 10px; text-align: left; }}
  thead th {{ background: #f3f4f6; font-weight: 700; }}
  pre {{ padding: 12px; overflow-x: auto; }}
  code, pre {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f3f4f6; border-radius: 4px; }}
  code {{ padding: 1px 4px; font-size: 0.92em; }}
  .math-block {{ margin: 14px 0; padding: 10px 14px; background: #f8fafc; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; overflow-x: auto; }}
  .math-inline {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }}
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_flatten_handles_dot_slash_nested_inputs_and_preserves_tex_magic_and_verbatim() {
        let mut files = HashMap::new();
        files.insert(
            "main.tex".into(),
            "%!TEX program = xelatex\n\\documentclass{article}\n\\begin{document}\n% secret note\n\\input{./sections/intro}\n\\begin{verbatim}\nprintf(\"100% verbatim % comment\");\n\\end{verbatim}\nAchieves 98.5\\% accuracy % inline note\n\\end{document}\n".into(),
        );
        files.insert(
            "sections/intro.tex".into(),
            "\\section{Intro}\n\\include{sub}\n".into(),
        );
        files.insert(
            "sections/sub.tex".into(),
            "Nested content here.\n".into(),
        );

        let (flat, inlined) = flatten_latex_source("main.tex", &files, true);
        assert_eq!(inlined, vec!["sections/intro.tex", "sections/sub.tex"]);
        assert!(flat.contains("%!TEX program = xelatex"));
        assert!(flat.contains("\\section{Intro}"));
        assert!(flat.contains("Nested content here."));
        assert!(flat.contains("printf(\"100% verbatim % comment\");"));
        assert!(flat.contains("Achieves 98.5\\% accuracy"));
        assert!(!flat.contains("secret note"));
        assert!(!flat.contains("inline note"));
    }

    #[test]
    fn test_markdown_and_html_preserve_math_gfm_tables_and_formatting() {
        let tex = r#"\documentclass{article}
\title{Sparse Optimization}
\author{Alice \\ Open Lab}
\begin{document}
\maketitle
\begin{abstract}
We optimize $x_i * y_j$ with \textbf{strong} bounds.
\end{abstract}
\section{Method \& Proofs}
\begin{theorem}[Convergence]
Always converges.
\end{theorem}
\begin{align}
a &= b + c \\
d &= e
\end{align}
\begin{table}[h]
\begin{tabular}{lr}
\toprule
Method & Latency (ms) \\
\midrule
Baseline & 310 \\
RustLaTex & \textbf{3} \\
\bottomrule
\end{tabular}
\end{table}
\begin{itemize}
  \item First \emph{bullet} item
  \item Second item
\end{itemize}
\end{document}
"#;
        let md = convert_latex_to_markdown(tex);
        assert!(md.contains("# Sparse Optimization"));
        assert!(md.contains("## Method & Proofs"));
        assert!(md.contains("**Theorem (Convergence).**"));
        assert!(md.contains("$$\n\\begin{aligned}\na &= b + c \\\\\nd &= e\n\\end{aligned}\n$$"));
        assert!(md.contains("| Method | Latency (ms) |\n| --- | --- |\n| Baseline | 310 |"));
        assert!(md.contains("$x_i * y_j$"));

        let html = render_markdown_to_html(&md);
        assert!(html.contains("<h1>Sparse Optimization</h1>"));
        assert!(html.contains("<h2>Method &amp; Proofs</h2>"));
        assert!(html.contains("<blockquote>"));
        assert!(html.contains("<span class=\"math-inline\">$x_i * y_j$</span>"));
        assert!(html.contains("<strong>strong</strong>"));
        assert!(html.contains("<table>"));
        assert!(html.contains("<thead><tr><th>Method</th><th>Latency (ms)</th></tr></thead>"));
        assert!(html.contains("<td><strong>3</strong></td>"));
        assert!(html.contains("<ul>\n  <li>First <em>bullet</em> item</li>"));
        assert!(html.contains("<div class=\"math-block\">$$"));
        // Must not leak raw markdown asterisks or pipe tables
        assert!(!html.contains("<p>| Method"));
        assert!(!html.contains("**strong**"));
    }

    #[test]
    fn test_count_latex_prose_words_ignores_preamble_and_counts_formatted_words() {
        let tex = r#"\documentclass{article}
\usepackage{amsmath}
\title{Ignored Preamble Title Words}
\begin{document}
\section{Introduction}
We present \textbf{RustLaTex}, a fast editor \cite{lamport1994latex} with $E = mc^2$.
% comment words ignored
\end{document}
"#;
        // Body prose words: Introduction (1) + We present RustLaTex a fast editor with (7) = 8
        assert_eq!(count_latex_prose_words(tex), 8);
    }

    #[test]
    fn test_strip_comments_ignores_commented_verbatim_single_line_verbatim_and_url_percent() {
        let src = r#"%!TEX program = xelatex
\documentclass{article}
\begin{document}
% \begin{verbatim}
% TODO: secret critique must never leak
% \end{verbatim}
\begin{verbatim}inline 100% ok\end{verbatim} % trailing note stripped
See \url{https://example.com/a%20b} for details. % another secret
\begin{verbatim}
\input{should_not_expand}
printf("100% verbatim % ok");
\end{verbatim}
\end{document}
"#;
        let mut files = HashMap::new();
        files.insert("main.tex".into(), src.into());
        files.insert("should_not_expand.tex".into(), "EXPANDED!".into());

        let (flat, inlined) = flatten_latex_source("main.tex", &files, true);
        assert!(inlined.is_empty());
        assert!(flat.contains("%!TEX program = xelatex"));
        assert!(!flat.contains("secret critique"));
        assert!(!flat.contains("trailing note stripped"));
        assert!(!flat.contains("another secret"));
        assert!(flat.contains("\\url{https://example.com/a%20b}"));
        assert!(flat.contains("\\input{should_not_expand}"));
        assert!(!flat.contains("EXPANDED!"));
        assert!(flat.contains("printf(\"100% verbatim % ok\");"));
    }

    #[test]
    fn test_todo_leak_detector_precision_comments_vs_prose_and_macros() {
        // Real leaks (must flag)
        assert!(line_has_todo_leak("% TODO: strip before arXiv"));
        assert!(line_has_todo_leak("% fixme: tighten bound"));
        assert!(line_has_todo_leak("Precision 98.5\\%. % hack: temporary"));
        assert!(line_has_todo_leak("TODO: finish Section 4"));
        assert!(line_has_todo_leak("We will \\todo{add ablation} soon."));

        // Non-leaks (must NOT flag)
        assert!(!line_has_todo_leak("Unlike an ad-hoc hack or Hack's law heuristic."));
        assert!(!line_has_todo_leak("Our methodology supports todonotes cleanly."));
        assert!(!line_has_todo_leak("%!TEX program = xelatex"));
        assert!(!line_has_todo_leak("\\newcommand{\\todo}[1]{\\textbf{#1}}"));
    }

    #[test]
    fn test_graphicspath_extraction_and_asset_resolution() {
        let mut tex_map = HashMap::new();
        tex_map.insert(
            "main.tex".into(),
            "\\documentclass{article}\n\\graphicspath{{figures/}{./figs/}}\n\\begin{document}\\end{document}\n".into(),
        );
        let gps = extract_graphicspaths(&tex_map);
        assert_eq!(gps, vec!["figures/".to_string(), "figs/".to_string()]);

        let known: HashSet<String> = ["figures/curve.png".into(), "figs/diagram.pdf".into()]
            .into_iter()
            .collect();
        assert_eq!(
            resolve_asset_path("curve", &known, &gps).as_deref(),
            Some("figures/curve.png")
        );
        assert_eq!(
            resolve_asset_path("diagram", &known, &gps).as_deref(),
            Some("figs/diagram.pdf")
        );
        assert_eq!(resolve_asset_path("missing_fig", &known, &gps), None);
    }

    #[test]
    fn test_markdown_and_html_tables_math_images_labels_and_references() {
        let tex = r#"\documentclass{article}
\graphicspath{{figures/}}
\title{Audit Test}
\begin{document}
\maketitle
\section{Intro}\label{sec:intro}
We cite \cite{vaswani2017attention} and reach $98.5\%$ with $\text{my\_var}$.
\begin{equation}
E = mc^2 \label{eq:einstein}
\end{equation}
\begin{figure}[h]
\includegraphics{curve}
\caption{Training curve.}\label{fig:curve}
\end{figure}
\begin{tabular}{lcc}
\toprule
Model & Accuracy (\%) & Params \\
\midrule
Baseline A & 84.2\% & 12M \\ \hline
Method \& Theory & 91.7\% & 8M \\
Ours & \textbf{96.4\%} & \textbf{6M}
\end{tabular}
\bibliography{references}
\end{document}
"#;
        let known: HashSet<String> = ["figures/curve.png".into()].into_iter().collect();
        let gps = vec!["figures/".to_string()];
        let bib = parse_bibtex_entries(
            r#"@inproceedings{vaswani2017attention,
  author = {Ashish Vaswani},
  title = {{Attention Is All You Need}},
  booktitle = {NeurIPS},
  year = {2017}
}
@book{knuth1984tex,
  author = {Donald Knuth},
  title = {The TeXbook},
  year = {1984}
}"#,
        );

        let md = convert_latex_to_markdown_with_context(tex, &known, &gps, &bib);
        assert!(md.contains("$98.5\\%$"));
        assert!(md.contains("$\\text{my\\_var}$"));
        assert!(!md.contains("\\label{eq:einstein}"));
        assert!(md.contains("![Figure](figures/curve.png)"));
        assert!(md.contains("| Model | Accuracy (%) | Params |\n| --- | --- | --- |\n| Baseline A | 84.2% | 12M |\n| Method & Theory | 91.7% | 8M |\n| Ours | **96.4%** | **6M** |"));
        assert!(md.contains("## References"));
        assert!(md.contains("**[vaswani2017attention]** Ashish Vaswani (2017). *Attention Is All You Need*. NeurIPS."));
        assert!(!md.contains("knuth1984tex"));

        let html = render_markdown_to_html(&md);
        assert!(html.contains("<figure>\n  <img src=\"figures/curve.png\" alt=\"Figure\" />\n  <figcaption>Training curve.</figcaption>\n</figure>"));
        assert!(!html.contains("![Figure]("));
        assert!(html.contains("<td>Method &amp; Theory</td>"));
        assert!(html.contains("<td><strong>96.4%</strong></td>"));
        assert!(html.contains("<h2>References</h2>"));
    }
}
