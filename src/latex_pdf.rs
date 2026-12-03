use chrono::Utc;
use regex::Regex;
use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;
use std::sync::LazyLock;

use crate::db::{Diagnostic, QuickFix, SyncTexEntry};

static RE_INPUT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\(?:input|include)\{([^}]+)\}").unwrap());
static RE_BEGIN: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\begin\{([^}]+)\}").unwrap());
static RE_END: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\end\{([^}]+)\}").unwrap());
static RE_ERR_CMD: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\(undefined\w*|errmessage|PackageError|ClassError|invalidcommand)\b").unwrap());
static RE_IMG: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}").unwrap());
static RE_BIB_ENTRY: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?s)@\w+\s*\{\s*([^,\s]+)\s*,(.*?)\n\s*\}").unwrap());
static RE_BIB_FIELD: LazyLock<Regex> = LazyLock::new(|| Regex::new(r#"(?is)(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")"#).unwrap());
static RE_LABEL: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\label\{([^}]+)\}").unwrap());
static RE_CITE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\cite(?:\[[^\]]*\])?\{([^}]+)\}").unwrap());
static RE_EQREF: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\eqref\{([^}]+)\}").unwrap());
static RE_REF: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\ref\{([^}]+)\}").unwrap());
static RE_FMT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\\(?:textbf|textit|texttt|emph|underline|text|mathrm|mathbf|mathcal|mathbb|url)\{([^{}]*)\}").unwrap()
});
static RE_HREF: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\href\{[^}]*\}\{([^{}]*)\}").unwrap());
static RE_INLINE_MATH: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\$([^$]+)\$").unwrap());
static RE_ACCENT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r#"\\['`^"~c]\{?([a-zA-Z])\}?"#).unwrap());
static RE_SPACES2: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\s{2,}").unwrap());
static RE_FRAC: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\frac\{([^{}]*)\}\{([^{}]*)\}").unwrap());
static RE_MATH_TEXT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\\(?:text|mathrm|mathbf|mathcal|mathbb)\{([^{}]*)\}").unwrap());
static RE_SPACES: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\s+").unwrap());

pub struct BuiltinCompileOutput {
    pub succeeded: bool,
    pub pdf: Option<Vec<u8>>,
    pub log: String,
    pub diagnostics: Vec<Diagnostic>,
    pub synctex: Vec<SyncTexEntry>,
    pub page_count: usize,
}

#[derive(Debug, Clone)]
struct LocatedBlock {
    file: String,
    line: usize,
    block: Block,
}

#[derive(Debug, Clone)]
struct SourceLine {
    file: String,
    line_num: usize,
    text: String,
}

#[derive(Debug, Clone)]
struct BibEntry {
    author: String,
    title: String,
    venue: String,
    year: String,
}

#[derive(Debug, Clone)]
enum Block {
    Title {
        title: String,
        author: String,
        date: String,
    },
    Abstract(String),
    Heading {
        level: u8, // 1=section, 2=subsection, 3=subsubsection
        number: String,
        text: String,
    },
    Paragraph(String),
    ListItem {
        bullet: String,
        text: String,
    },
    DisplayMath {
        content: String,
        number: Option<usize>,
    },
    Verbatim(Vec<String>),
    Quote(String),
    Theorem {
        header: String,
        body: String,
        is_proof: bool,
    },
    Table {
        caption: Option<String>,
        rows: Vec<Vec<String>>,
    },
    Figure {
        caption: Option<String>,
        path: String,
        jpeg_bytes: Option<(Vec<u8>, u32, u32)>,
    },
    PageBreak,
}

/// Compiles a multi-file LaTeX project in pure Rust without external TeX binaries.
/// Validates structural LaTeX syntax, resolves \input/\include, \label/\ref, \cite/.bib,
/// and produces a spec-compliant multi-page PDF 1.4 document.
pub fn compile_latex_builtin(
    files: &HashMap<String, Vec<u8>>,
    main_file: &str,
) -> BuiltinCompileOutput {
    let mut diagnostics = Vec::new();
    let mut log_lines = vec![
        format!("RustLaTex Built-in Fast-PDF Engine v{}", env!("CARGO_PKG_VERSION")),
        format!("Compiling main file: {}", main_file),
    ];

    let Some(main_bytes) = files.get(main_file) else {
        diagnostics.push(Diagnostic {
            file: main_file.to_string(),
            line: Some(1),
            severity: "error".to_string(),
            message: format!("Main file '{}' not found in project", main_file),
            context: None,
            hint: Some("Select an existing .tex file as Main File from the sidebar (★ icon) or create this file.".to_string()),
            quick_fix: Some(QuickFix {
                label: format!("Create '{}'", main_file),
                action: "create_file".to_string(),
                file: main_file.to_string(),
                line: Some(1),
                text: "\\documentclass{article}\n\\begin{document}\nHello RustLaTex!\n\\end{document}\n".to_string(),
            }),
        });
        log_lines.push(format!("! Main file '{}' not found.", main_file));
        return BuiltinCompileOutput {
            succeeded: false,
            pdf: None,
            log: log_lines.join("\n"),
            diagnostics,
            synctex: vec![],
            page_count: 0,
        };
    };

    let main_text = String::from_utf8_lossy(main_bytes).to_string();

    // 1. Expand \input and \include recursively while preserving (file, line) provenance
    let mut expanded_lines = Vec::new();
    let mut include_stack = vec![main_file.to_string()];
    expand_file_lines(
        main_file,
        &main_text,
        files,
        &mut include_stack,
        &mut expanded_lines,
        &mut diagnostics,
    );

    // 2. Validate structural LaTeX syntax across expanded lines
    validate_latex_structure(&expanded_lines, files, &mut diagnostics);

    let has_errors = diagnostics.iter().any(|d| d.severity == "error");
    if has_errors {
        for d in &diagnostics {
            log_lines.push(format!(
                "{}:{}: {}: {}",
                d.file,
                d.line.unwrap_or(1),
                d.severity,
                d.message
            ));
        }
        log_lines.push("Compilation aborted due to LaTeX errors.".to_string());
        return BuiltinCompileOutput {
            succeeded: false,
            pdf: None,
            log: log_lines.join("\n"),
            diagnostics,
            synctex: vec![],
            page_count: 0,
        };
    }

    // 3. Parse bibliography files (.bib)
    let bib_entries = parse_all_bib_files(files);

    // 4. Parse document AST & resolve labels/references/citations
    let blocks = parse_document_blocks(&expanded_lines, files, &bib_entries, &mut diagnostics);

    for d in &diagnostics {
        log_lines.push(format!(
            "{}:{}: {}: {}",
            d.file,
            d.line.unwrap_or(1),
            d.severity,
            d.message
        ));
    }

    // 5. Render blocks into a multi-page PDF 1.4 byte stream + accurate SyncTeX page map
    let (pdf_bytes, page_count, synctex) = render_blocks_to_pdf(&blocks);
    log_lines.push(format!(
        "Output written: {} pages, {} bytes, {} SyncTeX anchors (Built-in Rust Fast-PDF Engine).",
        page_count,
        pdf_bytes.len(),
        synctex.len(),
    ));

    BuiltinCompileOutput {
        succeeded: true,
        pdf: Some(pdf_bytes),
        log: log_lines.join("\n"),
        diagnostics,
        synctex,
        page_count,
    }
}

fn strip_comment(line: &str) -> &str {
    let bytes = line.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            // Check if escaped with odd number of backslashes
            let mut bs = 0;
            let mut j = i;
            while j > 0 && bytes[j - 1] == b'\\' {
                bs += 1;
                j -= 1;
            }
            if bs % 2 == 0 {
                return &line[..i];
            }
        }
        i += 1;
    }
    line
}

fn expand_file_lines(
    current_file: &str,
    text: &str,
    files: &HashMap<String, Vec<u8>>,
    stack: &mut Vec<String>,
    out: &mut Vec<SourceLine>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let re_input = &*RE_INPUT;
    for (idx, raw_line) in text.lines().enumerate() {
        let line_num = idx + 1;
        let active = strip_comment(raw_line);
        if let Some(cap) = re_input.captures(active) {
            let target_raw = cap[1]
                .trim()
                .replace('\\', "/")
                .trim_start_matches("./")
                .to_string();
            let candidate = if files.contains_key(&target_raw) {
                Some(target_raw.clone())
            } else {
                let with_tex = format!("{}.tex", target_raw);
                if files.contains_key(&with_tex) {
                    Some(with_tex)
                } else {
                    None
                }
            };
            if let Some(resolved) = candidate {
                if stack.contains(&resolved) {
                    diagnostics.push(Diagnostic {
                        file: current_file.to_string(),
                        line: Some(line_num),
                        severity: "error".to_string(),
                        message: format!("Circular \\input detected for '{}'", resolved),
                        context: Some(raw_line.trim().to_string()),
                        hint: Some("Remove one of the recursive \\input/\\include statements to break the cycle.".to_string()),
                        quick_fix: None,
                    });
                } else if let Some(bytes) = files.get(&resolved) {
                    let sub_text = String::from_utf8_lossy(bytes);
                    stack.push(resolved.clone());
                    expand_file_lines(&resolved, &sub_text, files, stack, out, diagnostics);
                    stack.pop();
                }
            } else {
                let target_file = if target_raw.ends_with(".tex") {
                    target_raw.clone()
                } else {
                    format!("{}.tex", target_raw)
                };
                diagnostics.push(Diagnostic {
                    file: current_file.to_string(),
                    line: Some(line_num),
                    severity: "error".to_string(),
                    message: format!("File '{}' not found for \\input/\\include", target_raw),
                    context: Some(raw_line.trim().to_string()),
                    hint: Some(format!("Create '{}' in the project or fix the relative path.", target_file)),
                    quick_fix: Some(QuickFix {
                        label: format!("Create {}", target_file),
                        action: "create_file".to_string(),
                        file: target_file.clone(),
                        line: Some(1),
                        text: format!("% {}\n\\section{{New Section}}\nWrite content here.\n", target_file),
                    }),
                });
            }
        } else {
            out.push(SourceLine {
                file: current_file.to_string(),
                line_num,
                text: raw_line.to_string(),
            });
        }
    }
}

fn validate_latex_structure(
    lines: &[SourceLine],
    files: &HashMap<String, Vec<u8>>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let re_begin = &*RE_BEGIN;
    let re_end = &*RE_END;
    let re_err_cmd = &*RE_ERR_CMD;
    let re_img = &*RE_IMG;

    let mut has_begin_doc = false;
    let mut has_end_doc = false;
    let mut env_stack: Vec<(String, String, usize)> = Vec::new();
    let mut brace_stack: Vec<(String, usize)> = Vec::new();
    let mut in_verbatim = false;

    for sl in lines {
        let active = strip_comment(&sl.text);

        if in_verbatim {
            if active.contains("\\end{verbatim}") || active.contains("\\end{lstlisting}") {
                in_verbatim = false;
                if let Some((top_env, _, _)) = env_stack.last()
                    && (top_env == "verbatim" || top_env == "lstlisting")
                {
                    env_stack.pop();
                }
            }
            continue;
        }

        // Check explicit error control sequences
        if let Some(m) = re_err_cmd.captures(active) {
            diagnostics.push(Diagnostic {
                file: sl.file.clone(),
                line: Some(sl.line_num),
                severity: "error".to_string(),
                message: format!("Undefined control sequence \\{}", &m[1]),
                context: Some(sl.text.trim().to_string()),
                hint: Some(format!("Check spelling of \\{} or define it with \\newcommand.", &m[1])),
                quick_fix: Some(QuickFix {
                    label: format!("Comment out line {}", sl.line_num),
                    action: "replace_line".to_string(),
                    file: sl.file.clone(),
                    line: Some(sl.line_num),
                    text: format!("% {}", sl.text),
                }),
            });
        }

        // Check missing images (warning)
        for cap in re_img.captures_iter(active) {
            let p = cap[1].trim();
            if resolve_image_path(p, files).is_none() {
                diagnostics.push(Diagnostic {
                    file: sl.file.clone(),
                    line: Some(sl.line_num),
                    severity: "warning".to_string(),
                    message: format!("Image file '{}' not found in project", p),
                    context: Some(sl.text.trim().to_string()),
                    hint: Some("Drag & drop the image into the Files sidebar or verify its relative path.".to_string()),
                    quick_fix: None,
                });
            }
        }

        // Check brace balance
        let chars: Vec<char> = active.chars().collect();
        let mut i = 0;
        while i < chars.len() {
            if chars[i] == '\\' {
                i += 2;
                continue;
            }
            if chars[i] == '{' {
                brace_stack.push((sl.file.clone(), sl.line_num));
            } else if chars[i] == '}' && brace_stack.pop().is_none() {
                let fixed_line = sl.text.replacen('}', "", 1);
                diagnostics.push(Diagnostic {
                    file: sl.file.clone(),
                    line: Some(sl.line_num),
                    severity: "error".to_string(),
                    message: "Extra closing brace '}' without matching '{'".to_string(),
                    context: Some(sl.text.trim().to_string()),
                    hint: Some("Remove the unmatched '}' or escape it as '\\}' if meant literally.".to_string()),
                    quick_fix: Some(QuickFix {
                        label: "Remove extra '}'".to_string(),
                        action: "replace_line".to_string(),
                        file: sl.file.clone(),
                        line: Some(sl.line_num),
                        text: fixed_line,
                    }),
                });
            }
            i += 1;
        }

        // Collect all \begin and \end occurrences in order on the line
        let mut tokens: Vec<(usize, bool, String)> = Vec::new();
        for cap in re_begin.captures_iter(active) {
            let m = cap.get(0).unwrap();
            tokens.push((m.start(), true, cap[1].trim().to_string()));
        }
        for cap in re_end.captures_iter(active) {
            let m = cap.get(0).unwrap();
            tokens.push((m.start(), false, cap[1].trim().to_string()));
        }
        tokens.sort_by_key(|t| t.0);

        for (_, is_begin, env) in tokens {
            if is_begin {
                if env == "document" {
                    has_begin_doc = true;
                }
                if env == "verbatim" || env == "lstlisting" {
                    in_verbatim = true;
                }
                env_stack.push((env, sl.file.clone(), sl.line_num));
            } else {
                if env == "document" {
                    has_end_doc = true;
                }
                match env_stack.pop() {
                    Some((open_env, _, _)) if open_env == env => {}
                    Some((open_env, open_file, open_line)) => {
                        let closes_outer = env == "document"
                            || env_stack.iter().any(|(stacked, _, _)| stacked == &env);
                        let (qf_label, qf_action, qf_text) = if closes_outer {
                            (
                                format!("Insert \\end{{{}}} before line {}", open_env, sl.line_num),
                                "insert_line".to_string(),
                                format!("\\end{{{}}}", open_env),
                            )
                        } else {
                            let fixed = sl.text.replace(
                                &format!("\\end{{{}}}", env),
                                &format!("\\end{{{}}}", open_env),
                            );
                            (
                                format!("Replace with \\end{{{}}}", open_env),
                                "replace_line".to_string(),
                                fixed,
                            )
                        };
                        if closes_outer && env != "document" {
                            // If closing an outer environment that is immediately beneath open_env,
                            // pop it too so we do not emit a cascading false error for it.
                            if env_stack
                                .last()
                                .is_some_and(|(stacked, _, _)| stacked == &env)
                            {
                                env_stack.pop();
                            }
                        }
                        diagnostics.push(Diagnostic {
                            file: sl.file.clone(),
                            line: Some(sl.line_num),
                            severity: "error".to_string(),
                            message: format!(
                                "\\end{{{}}} does not match open \\begin{{{}}} (opened at {}:{})",
                                env, open_env, open_file, open_line
                            ),
                            context: Some(sl.text.trim().to_string()),
                            hint: Some(format!("Close '{}' before closing '{}', or rename \\end{{{}}} to \\end{{{}}}.", open_env, env, env, open_env)),
                            quick_fix: Some(QuickFix {
                                label: qf_label,
                                action: qf_action,
                                file: sl.file.clone(),
                                line: Some(sl.line_num),
                                text: qf_text,
                            }),
                        });
                    }
                    None => {
                        diagnostics.push(Diagnostic {
                            file: sl.file.clone(),
                            line: Some(sl.line_num),
                            severity: "error".to_string(),
                            message: format!("Unexpected \\end{{{}}} without matching \\begin", env),
                            context: Some(sl.text.trim().to_string()),
                            hint: Some(format!("Remove stray \\end{{{}}} or add \\begin{{{}}} above it.", env, env)),
                            quick_fix: Some(QuickFix {
                                label: format!("Remove stray \\end{{{}}}", env),
                                action: "replace_line".to_string(),
                                file: sl.file.clone(),
                                line: Some(sl.line_num),
                                text: sl.text.replace(&format!("\\end{{{}}}", env), ""),
                            }),
                        });
                    }
                }
            }
        }
    }

    if !has_begin_doc {
        let f = lines
            .first()
            .map(|l| l.file.clone())
            .unwrap_or_else(|| "main.tex".to_string());
        diagnostics.push(Diagnostic {
            file: f.clone(),
            line: Some(1),
            severity: "error".to_string(),
            message: "Missing \\begin{document}".to_string(),
            context: None,
            hint: Some("Every standalone LaTeX document needs \\begin{document} ... \\end{document}.".to_string()),
            quick_fix: Some(QuickFix {
                label: "Insert \\begin{document}".to_string(),
                action: "insert_line".to_string(),
                file: f,
                line: Some(2),
                text: "\\begin{document}".to_string(),
            }),
        });
    } else if !has_end_doc {
        let last = lines.last();
        let f = last
            .map(|l| l.file.clone())
            .unwrap_or_else(|| "main.tex".to_string());
        let ln = last.map(|l| l.line_num).unwrap_or(1);
        diagnostics.push(Diagnostic {
            file: f.clone(),
            line: Some(ln),
            severity: "error".to_string(),
            message: "Missing \\end{document}".to_string(),
            context: None,
            hint: Some("Append \\end{document} at the end of your main .tex file.".to_string()),
            quick_fix: Some(QuickFix {
                label: "Append \\end{document}".to_string(),
                action: "insert_line".to_string(),
                file: f,
                line: Some(ln + 1),
                text: "\\end{document}".to_string(),
            }),
        });
    }

    for (env, file, line) in env_stack {
        if env == "document" && has_end_doc {
            continue;
        }
        diagnostics.push(Diagnostic {
            file: file.clone(),
            line: Some(line),
            severity: "error".to_string(),
            message: format!("Unclosed environment \\begin{{{}}}", env),
            context: None,
            hint: Some(format!("Add matching \\end{{{}}} after this block.", env)),
            quick_fix: Some(QuickFix {
                label: format!("Insert \\end{{{}}}", env),
                action: "insert_line".to_string(),
                file,
                line: Some(line + 1),
                text: format!("\\end{{{}}}", env),
            }),
        });
    }

    if let Some((file, line)) = brace_stack.last() {
        diagnostics.push(Diagnostic {
            file: file.clone(),
            line: Some(*line),
            severity: "error".to_string(),
            message: "Unclosed brace '{' — missing matching '}'".to_string(),
            context: None,
            hint: Some("Check command arguments on or after this line for a missing '}'.".to_string()),
            quick_fix: None,
        });
    }
}

fn detect_theorem_env(trimmed: &str) -> Option<(&'static str, String)> {
    let envs = [
        ("theorem", "Theorem"),
        ("lemma", "Lemma"),
        ("proposition", "Proposition"),
        ("corollary", "Corollary"),
        ("definition", "Definition"),
        ("remark", "Remark"),
        ("example", "Example"),
        ("proof", "Proof"),
    ];
    for (env, label) in envs {
        let needle = format!("\\begin{{{}}}", env);
        if let Some(pos) = trimmed.find(&needle) {
            let after = trimmed[pos + needle.len()..].trim();
            if let Some(rest) = after.strip_prefix('[')
                && let Some(end) = rest.find(']')
            {
                let opt = clean_inline_tex(&rest[..end]);
                if !opt.is_empty() {
                    return Some((env, format!("{} ({})", label, opt)));
                }
            }
            return Some((env, label.to_string()));
        }
    }
    None
}

fn resolve_image_path(raw: &str, files: &HashMap<String, Vec<u8>>) -> Option<String> {
    let norm = raw.trim().replace('\\', "/");
    if files.contains_key(&norm) {
        return Some(norm);
    }
    for ext in ["png", "jpg", "jpeg", "pdf", "svg", "eps"] {
        let cand = format!("{}.{}", norm, ext);
        if files.contains_key(&cand) {
            return Some(cand);
        }
    }
    None
}

fn parse_all_bib_files(files: &HashMap<String, Vec<u8>>) -> HashMap<String, BibEntry> {
    let mut map = HashMap::new();
    let re_entry = &*RE_BIB_ENTRY;
    let re_field = &*RE_BIB_FIELD;

    for (path, bytes) in files {
        if !path.to_ascii_lowercase().ends_with(".bib") {
            continue;
        }
        let text = String::from_utf8_lossy(bytes);
        for cap in re_entry.captures_iter(&text) {
            let key = cap[1].trim().to_string();
            let body = &cap[2];
            let mut author = String::new();
            let mut title = String::new();
            let mut venue = String::new();
            let mut year = String::new();

            for fcap in re_field.captures_iter(body) {
                let fname = fcap[1].to_ascii_lowercase();
                let fval = fcap
                    .get(2)
                    .or_else(|| fcap.get(3))
                    .map(|m| m.as_str().trim().replace('\n', " "))
                    .unwrap_or_default();
                let cleaned = clean_inline_tex(&fval);
                match fname.as_str() {
                    "author" => author = cleaned,
                    "title" => title = cleaned,
                    "journal" | "booktitle" | "publisher" => {
                        if venue.is_empty() {
                            venue = cleaned;
                        }
                    }
                    "year" => year = cleaned,
                    _ => {}
                }
            }
            map.insert(
                key,
                BibEntry {
                    author,
                    title,
                    venue,
                    year,
                },
            );
        }
    }
    map
}

fn extract_braced_arg(s: &str, cmd: &str) -> Option<String> {
    let idx = s.find(cmd)?;
    let rest = &s[idx + cmd.len()..];
    let rest = rest.trim_start();
    // Skip optional [...]
    let rest = if let Some(after_open) = rest.strip_prefix('[') {
        if let Some(close) = after_open.find(']') {
            after_open[close + 1..].trim_start()
        } else {
            rest
        }
    } else {
        rest
    };
    let mut chars = rest.chars();
    if chars.next()? != '{' {
        return None;
    }
    let mut depth = 1usize;
    let mut out = String::new();
    for ch in chars {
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

fn parse_document_blocks(
    lines: &[SourceLine],
    files: &HashMap<String, Vec<u8>>,
    bib_entries: &HashMap<String, BibEntry>,
    diagnostics: &mut Vec<Diagnostic>,
) -> Vec<LocatedBlock> {
    let mut title = String::new();
    let mut author = String::new();
    let mut date = Utc::now().format("%B %e, %Y").to_string();

    // First pass: metadata + label numbering
    let mut labels: HashMap<String, String> = HashMap::new();
    let mut sec_num = 0usize;
    let mut subsec_num = 0usize;
    let mut subsub_num = 0usize;
    let mut eq_num = 0usize;
    let mut tab_num = 0usize;
    let mut fig_num = 0usize;
    let mut current_anchor = "1".to_string();
    let mut in_doc = false;

    let re_label = &*RE_LABEL;
    for sl in lines {
        let active = strip_comment(&sl.text).trim();
        if active.contains("\\begin{document}") {
            in_doc = true;
            continue;
        }
        if active.contains("\\end{document}") {
            break;
        }
        if !in_doc {
            if let Some(t) = extract_braced_arg(active, "\\title") {
                title = clean_inline_tex(&t);
            }
            if let Some(a) = extract_braced_arg(active, "\\author") {
                author = clean_inline_tex(&a);
            }
            if let Some(d) = extract_braced_arg(active, "\\date") {
                let cleaned = clean_inline_tex(&d);
                date = cleaned;
            }
            continue;
        }

        if active.contains("\\section{") || active.contains("\\chapter{") {
            sec_num += 1;
            subsec_num = 0;
            subsub_num = 0;
            current_anchor = format!("{}", sec_num);
        } else if active.contains("\\subsection{") {
            subsec_num += 1;
            subsub_num = 0;
            current_anchor = format!("{}.{}", sec_num, subsec_num);
        } else if active.contains("\\subsubsection{") {
            subsub_num += 1;
            current_anchor = format!("{}.{}.{}", sec_num, subsec_num, subsub_num);
        } else if active.contains("\\begin{equation}") || active.contains("\\begin{align}") {
            eq_num += 1;
            current_anchor = format!("{}", eq_num);
        } else if active.contains("\\begin{table}") {
            tab_num += 1;
            current_anchor = format!("{}", tab_num);
        } else if active.contains("\\begin{figure}") {
            fig_num += 1;
            current_anchor = format!("{}", fig_num);
        }

        for cap in re_label.captures_iter(active) {
            labels.insert(cap[1].trim().to_string(), current_anchor.clone());
        }
    }

    // Second pass: build blocks with (file, line) provenance and collect citations
    let mut cited_order: Vec<String> = Vec::new();
    let mut cited_set: HashSet<String> = HashSet::new();
    let mut blocks: Vec<LocatedBlock> = Vec::new();

    let mut sec = 0usize;
    let mut subsec = 0usize;
    let mut subsub = 0usize;
    let mut eq = 0usize;
    let mut tab = 0usize;
    let mut fig = 0usize;

    let re_img = &*RE_IMG;
    let mut in_body = false;
    let mut para_buf = String::new();
    let mut para_origin: Option<(String, usize)> = None;
    let mut i = 0usize;

    let push_blk = |blocks: &mut Vec<LocatedBlock>, file: &str, line: usize, block: Block| {
        blocks.push(LocatedBlock {
            file: file.to_string(),
            line,
            block,
        });
    };

    let flush_para = |buf: &mut String,
                      origin: &mut Option<(String, usize)>,
                      blocks: &mut Vec<LocatedBlock>| {
        let trimmed = buf.trim();
        if !trimmed.is_empty() {
            let (f, ln) = origin
                .take()
                .unwrap_or_else(|| ("main.tex".to_string(), 1));
            blocks.push(LocatedBlock {
                file: f,
                line: ln,
                block: Block::Paragraph(trimmed.to_string()),
            });
        } else {
            *origin = None;
        }
        buf.clear();
    };

    while i < lines.len() {
        let sl = &lines[i];
        let origin_file = sl.file.clone();
        let origin_line = sl.line_num;
        let active = strip_comment(&sl.text);
        let trimmed = active.trim();

        if trimmed.contains("\\begin{document}") {
            in_body = true;
            i += 1;
            continue;
        }
        if trimmed.contains("\\end{document}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            break;
        }
        if !in_body {
            i += 1;
            continue;
        }

        if trimmed.is_empty() {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            i += 1;
            continue;
        }

        if trimmed.contains("\\maketitle") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            if !title.is_empty() {
                push_blk(
                    &mut blocks,
                    &origin_file,
                    origin_line,
                    Block::Title {
                        title: title.clone(),
                        author: author.clone(),
                        date: date.clone(),
                    },
                );
            }
            i += 1;
            continue;
        }

        // Abstract environment
        if trimmed.contains("\\begin{abstract}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let mut abs_lines = Vec::new();
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains("\\end{abstract}") {
                    break;
                }
                if !l.is_empty() {
                    abs_lines.push(resolve_inline_refs(
                        l,
                        &lines[i],
                        &labels,
                        bib_entries,
                        &mut cited_order,
                        &mut cited_set,
                        diagnostics,
                    ));
                }
                i += 1;
            }
            push_blk(&mut blocks, &origin_file, origin_line, Block::Abstract(abs_lines.join(" ")));
            i += 1;
            continue;
        }

        // Verbatim / lstlisting / minted / algorithm
        if trimmed.contains("\\begin{verbatim}")
            || trimmed.contains("\\begin{lstlisting}")
            || trimmed.contains("\\begin{minted}")
            || trimmed.contains("\\begin{algorithm}")
        {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let end_marker = if trimmed.contains("lstlisting") {
                "\\end{lstlisting}"
            } else if trimmed.contains("minted") {
                "\\end{minted}"
            } else if trimmed.contains("algorithm") {
                "\\end{algorithm}"
            } else {
                "\\end{verbatim}"
            };
            let mut code_lines = Vec::new();
            i += 1;
            while i < lines.len() {
                if lines[i].text.contains(end_marker) {
                    break;
                }
                let raw_l = lines[i].text.trim();
                if end_marker == "\\end{algorithm}" {
                    if let Some(cap) = extract_braced_arg(raw_l, "\\caption") {
                        code_lines.push(format!("Algorithm: {}", clean_inline_tex(&cap)));
                    } else if !raw_l.starts_with("\\label{")
                        && !raw_l.starts_with("\\begin{algorithmic}")
                        && !raw_l.starts_with("\\end{algorithmic}")
                    {
                        let cleaned = raw_l
                            .replace("\\State ", "  ")
                            .replace("\\Require ", "Require: ")
                            .replace("\\Ensure ", "Ensure: ")
                            .replace("\\For{", "for ")
                            .replace("\\EndFor", "end for")
                            .replace("\\If{", "if ")
                            .replace("\\EndIf", "end if")
                            .replace("\\Return ", "return ");
                        if !cleaned.trim().is_empty() {
                            code_lines.push(clean_inline_tex(&cleaned));
                        }
                    }
                } else {
                    code_lines.push(lines[i].text.clone());
                }
                i += 1;
            }
            push_blk(&mut blocks, &origin_file, origin_line, Block::Verbatim(code_lines));
            i += 1;
            continue;
        }

        // Display math environments
        if trimmed.contains("\\begin{equation}")
            || trimmed.contains("\\begin{equation*}")
            || trimmed.contains("\\begin{align}")
            || trimmed.contains("\\begin{align*}")
            || trimmed.starts_with("\\[")
            || trimmed.starts_with("$$")
        {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let numbered = trimmed.contains("\\begin{equation}") || trimmed.contains("\\begin{align}");
            let (start_tag, end_tag) = if trimmed.contains("\\begin{equation*}") {
                ("\\begin{equation*}", "\\end{equation*}")
            } else if trimmed.contains("\\begin{equation}") {
                ("\\begin{equation}", "\\end{equation}")
            } else if trimmed.contains("\\begin{align*}") {
                ("\\begin{align*}", "\\end{align*}")
            } else if trimmed.contains("\\begin{align}") {
                ("\\begin{align}", "\\end{align}")
            } else if trimmed.starts_with("\\[") {
                ("\\[", "\\]")
            } else {
                ("$$", "$$")
            };
            let mut math_buf = Vec::new();
            let same_line_single = if end_tag == "$$" {
                trimmed.len() > 2 && trimmed[2..].contains("$$")
            } else if let Some(s_pos) = trimmed.find(start_tag) {
                trimmed[s_pos + start_tag.len()..].contains(end_tag)
            } else {
                false
            };
            if same_line_single {
                let inner = if end_tag == "$$" {
                    trimmed.trim_start_matches("$$").trim_end_matches("$$")
                } else if let Some(s_pos) = trimmed.find(start_tag) {
                    let after = &trimmed[s_pos + start_tag.len()..];
                    after
                        .find(end_tag)
                        .map(|e_pos| &after[..e_pos])
                        .unwrap_or(after)
                } else {
                    trimmed
                };
                let cleaned_inner = RE_LABEL.replace_all(inner, "");
                if !cleaned_inner.trim().is_empty() {
                    math_buf.push(cleaned_inner.trim().to_string());
                }
            } else {
                // Capture any inline content on the opening line after \begin{...}
                if let Some(s_pos) = trimmed.find(start_tag) {
                    let tail = RE_LABEL.replace_all(&trimmed[s_pos + start_tag.len()..], "");
                    if !tail.trim().is_empty() {
                        math_buf.push(tail.trim().to_string());
                    }
                }
                i += 1;
                while i < lines.len() {
                    let l = strip_comment(&lines[i].text).trim();
                    if let Some(e_pos) = l.find(end_tag) {
                        let before = RE_LABEL.replace_all(&l[..e_pos], "");
                        if !before.trim().is_empty() {
                            math_buf.push(before.trim().to_string());
                        }
                        break;
                    }
                    if !l.starts_with("\\label{") && !l.is_empty() {
                        math_buf.push(l.to_string());
                    }
                    i += 1;
                }
            }
            let num = if numbered {
                eq += 1;
                Some(eq)
            } else {
                None
            };
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::DisplayMath {
                    content: format_math_readable(&math_buf.join(" ")),
                    number: num,
                },
            );
            i += 1;
            continue;
        }

        // Lists: itemize / enumerate
        if trimmed.contains("\\begin{itemize}") || trimmed.contains("\\begin{enumerate}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let is_enum = trimmed.contains("enumerate");
            let end_tag = if is_enum {
                "\\end{enumerate}"
            } else {
                "\\end{itemize}"
            };
            let mut item_idx = 0usize;
            let mut cur_item = String::new();
            let mut cur_item_line = origin_line;
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains(end_tag) {
                    if !cur_item.is_empty() {
                        let bullet = if is_enum {
                            format!("{}.", item_idx)
                        } else {
                            "-".to_string()
                        };
                        push_blk(
                            &mut blocks,
                            &origin_file,
                            cur_item_line,
                            Block::ListItem {
                                bullet,
                                text: cur_item.trim().to_string(),
                            },
                        );
                    }
                    break;
                }
                if let Some(after_item) = l.strip_prefix("\\item") {
                    if !cur_item.is_empty() {
                        let bullet = if is_enum {
                            format!("{}.", item_idx)
                        } else {
                            "-".to_string()
                        };
                        push_blk(
                            &mut blocks,
                            &origin_file,
                            cur_item_line,
                            Block::ListItem {
                                bullet,
                                text: cur_item.trim().to_string(),
                            },
                        );
                        cur_item.clear();
                    }
                    cur_item_line = lines[i].line_num;
                    item_idx += 1;
                    let text_part = after_item
                        .trim()
                        .trim_start_matches('[')
                        .trim();
                    let resolved = resolve_inline_refs(
                        text_part,
                        &lines[i],
                        &labels,
                        bib_entries,
                        &mut cited_order,
                        &mut cited_set,
                        diagnostics,
                    );
                    cur_item.push_str(&resolved);
                } else if !l.is_empty() {
                    if !cur_item.is_empty() {
                        cur_item.push(' ');
                    }
                    cur_item.push_str(&resolve_inline_refs(
                        l,
                        &lines[i],
                        &labels,
                        bib_entries,
                        &mut cited_order,
                        &mut cited_set,
                        diagnostics,
                    ));
                }
                i += 1;
            }
            i += 1;
            continue;
        }

        // Quote environment
        if trimmed.contains("\\begin{quote}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let mut qbuf = Vec::new();
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains("\\end{quote}") {
                    break;
                }
                if !l.is_empty() {
                    qbuf.push(resolve_inline_refs(
                        l,
                        &lines[i],
                        &labels,
                        bib_entries,
                        &mut cited_order,
                        &mut cited_set,
                        diagnostics,
                    ));
                }
                i += 1;
            }
            push_blk(&mut blocks, &origin_file, origin_line, Block::Quote(qbuf.join(" ")));
            i += 1;
            continue;
        }

        // AMS Theorem-like & Proof environments
        if let Some((thm_env, thm_title)) = detect_theorem_env(trimmed) {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let end_tag = format!("\\end{{{}}}", thm_env);
            let is_proof = thm_env == "proof";
            let mut tbuf = Vec::new();
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains(&end_tag) {
                    break;
                }
                if !l.is_empty() && !l.starts_with("\\label{") {
                    tbuf.push(resolve_inline_refs(
                        l,
                        &lines[i],
                        &labels,
                        bib_entries,
                        &mut cited_order,
                        &mut cited_set,
                        diagnostics,
                    ));
                }
                i += 1;
            }
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Theorem {
                    header: thm_title,
                    body: tbuf.join(" "),
                    is_proof,
                },
            );
            i += 1;
            continue;
        }

        // Table / tabular
        if trimmed.contains("\\begin{table}") || trimmed.contains("\\begin{tabular}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            let is_table_env = trimmed.contains("\\begin{table}");
            let end_tag = if is_table_env {
                "\\end{table}"
            } else {
                "\\end{tabular}"
            };
            let mut caption: Option<String> = None;
            let mut rows: Vec<Vec<String>> = Vec::new();
            let mut in_tabular = trimmed.contains("\\begin{tabular}");
            if is_table_env {
                tab += 1;
            }
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains(end_tag) {
                    break;
                }
                if let Some(c) = extract_braced_arg(l, "\\caption") {
                    caption = Some(format!("Table {}: {}", tab.max(1), clean_inline_tex(&c)));
                }
                if l.contains("\\begin{tabular}") {
                    in_tabular = true;
                    i += 1;
                    continue;
                }
                if l.contains("\\end{tabular}") {
                    in_tabular = false;
                    i += 1;
                    continue;
                }
                if in_tabular
                    && !l.is_empty()
                    && !l.starts_with("\\toprule")
                    && !l.starts_with("\\midrule")
                    && !l.starts_with("\\bottomrule")
                    && !l.starts_with("\\hline")
                {
                    let row_str = l.trim_end_matches("\\\\").trim();
                    if !row_str.is_empty() {
                        let cells: Vec<String> = row_str
                            .split('&')
                            .map(|c| clean_inline_tex(c.trim()))
                            .collect();
                        rows.push(cells);
                    }
                }
                i += 1;
            }
            push_blk(&mut blocks, &origin_file, origin_line, Block::Table { caption, rows });
            i += 1;
            continue;
        }

        // Figure environment
        if trimmed.contains("\\begin{figure}") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            fig += 1;
            let mut caption = None;
            let mut img_path = String::new();
            i += 1;
            while i < lines.len() {
                let l = strip_comment(&lines[i].text).trim();
                if l.contains("\\end{figure}") {
                    break;
                }
                if let Some(c) = extract_braced_arg(l, "\\caption") {
                    caption = Some(format!("Figure {}: {}", fig, clean_inline_tex(&c)));
                }
                if let Some(cap) = re_img.captures(l) {
                    img_path = cap[1].trim().to_string();
                }
                i += 1;
            }
            let jpeg_bytes = resolve_image_path(&img_path, files)
                .and_then(|resolved| files.get(&resolved))
                .and_then(|bytes| parse_jpeg_dimensions(bytes).map(|(w, h)| (bytes.clone(), w, h)));
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Figure {
                    caption,
                    path: img_path,
                    jpeg_bytes,
                },
            );
            i += 1;
            continue;
        }

        // Headings
        if let Some(h) = extract_braced_arg(trimmed, "\\section*")
            .or_else(|| extract_braced_arg(trimmed, "\\chapter*"))
        {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 1,
                    number: String::new(),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }
        if let Some(h) = extract_braced_arg(trimmed, "\\section")
            .or_else(|| extract_braced_arg(trimmed, "\\chapter"))
        {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            sec += 1;
            subsec = 0;
            subsub = 0;
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 1,
                    number: format!("{}.", sec),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }
        if let Some(h) = extract_braced_arg(trimmed, "\\subsection*") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 2,
                    number: String::new(),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }
        if let Some(h) = extract_braced_arg(trimmed, "\\subsection") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            subsec += 1;
            subsub = 0;
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 2,
                    number: format!("{}.{}", sec, subsec),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }
        if let Some(h) = extract_braced_arg(trimmed, "\\subsubsection*") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 3,
                    number: String::new(),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }
        if let Some(h) = extract_braced_arg(trimmed, "\\subsubsection") {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            subsub += 1;
            push_blk(
                &mut blocks,
                &origin_file,
                origin_line,
                Block::Heading {
                    level: 3,
                    number: format!("{}.{}.{}", sec, subsec, subsub),
                    text: clean_inline_tex(&h),
                },
            );
            i += 1;
            continue;
        }

        // Explicit page breaks
        if trimmed.starts_with("\\newpage")
            || trimmed.starts_with("\\clearpage")
            || trimmed.starts_with("\\pagebreak")
        {
            flush_para(&mut para_buf, &mut para_origin, &mut blocks);
            push_blk(&mut blocks, &origin_file, origin_line, Block::PageBreak);
            i += 1;
            continue;
        }

        // Skip standalone structural directives
        if trimmed.starts_with("\\label{")
            || trimmed.starts_with("\\bibliographystyle{")
            || trimmed.starts_with("\\bibliography{")
            || trimmed.starts_with("\\tableofcontents")
            || trimmed.starts_with("\\centering")
        {
            i += 1;
            continue;
        }

        let resolved = resolve_inline_refs(
            trimmed,
            sl,
            &labels,
            bib_entries,
            &mut cited_order,
            &mut cited_set,
            diagnostics,
        );
        if !resolved.is_empty() {
            if para_origin.is_none() {
                para_origin = Some((origin_file, origin_line));
            }
            if !para_buf.is_empty() {
                para_buf.push(' ');
            }
            para_buf.push_str(&resolved);
        }
        i += 1;
    }

    flush_para(&mut para_buf, &mut para_origin, &mut blocks);

    // Append References section if any citations were used
    if !cited_order.is_empty() {
        let fallback_file = lines
            .first()
            .map(|l| l.file.as_str())
            .unwrap_or("main.tex");
        let fallback_line = lines.last().map(|l| l.line_num).unwrap_or(1);
        push_blk(
            &mut blocks,
            fallback_file,
            fallback_line,
            Block::Heading {
                level: 1,
                number: String::new(),
                text: "References".to_string(),
            },
        );
        for (idx, key) in cited_order.iter().enumerate() {
            let entry_text = if let Some(b) = bib_entries.get(key) {
                let mut parts = Vec::new();
                if !b.author.is_empty() {
                    parts.push(b.author.clone());
                }
                if !b.title.is_empty() {
                    parts.push(format!("\"{}\"", b.title));
                }
                if !b.venue.is_empty() {
                    parts.push(b.venue.clone());
                }
                if !b.year.is_empty() {
                    parts.push(format!("({})", b.year));
                }
                parts.join(", ")
            } else {
                format!("Undefined citation key: {}", key)
            };
            push_blk(
                &mut blocks,
                fallback_file,
                fallback_line,
                Block::ListItem {
                    bullet: format!("[{}]", idx + 1),
                    text: entry_text,
                },
            );
        }
    }

    blocks
}

fn resolve_inline_refs(
    raw: &str,
    sl: &SourceLine,
    labels: &HashMap<String, String>,
    bib_entries: &HashMap<String, BibEntry>,
    cited_order: &mut Vec<String>,
    cited_set: &mut HashSet<String>,
    diagnostics: &mut Vec<Diagnostic>,
) -> String {
    let re_cite = &*RE_CITE;
    let re_eqref = &*RE_EQREF;
    let re_ref = &*RE_REF;

    let s = re_cite
        .replace_all(raw, |caps: &regex::Captures| {
            let keys: Vec<&str> = caps[1].split(',').map(str::trim).filter(|k| !k.is_empty()).collect();
            let mut nums = Vec::new();
            for k in keys {
                if !cited_set.contains(k) {
                    cited_set.insert(k.to_string());
                    cited_order.push(k.to_string());
                }
                if !bib_entries.contains_key(k) {
                    diagnostics.push(Diagnostic {
                        file: sl.file.clone(),
                        line: Some(sl.line_num),
                        severity: "warning".to_string(),
                        message: format!("Citation '{}' is undefined in .bib files", k),
                        context: Some(sl.text.trim().to_string()),
                        hint: Some("Import this paper via DOI/arXiv in the BibTeX sidebar or add a stub entry.".to_string()),
                        quick_fix: Some(QuickFix {
                            label: format!("Add '{}' stub to references.bib", k),
                            action: "add_bib_stub".to_string(),
                            file: "references.bib".to_string(),
                            line: None,
                            text: format!("\n@misc{{{},\n  author = {{Author}},\n  title  = {{Title}},\n  year   = {{2026}}\n}}\n", k),
                        }),
                    });
                }
                let pos = cited_order.iter().position(|x| x == k).unwrap_or(0) + 1;
                nums.push(pos.to_string());
            }
            format!("[{}]", nums.join(", "))
        })
        .to_string();

    let s = re_eqref
        .replace_all(&s, |caps: &regex::Captures| {
            let k = caps[1].trim();
            match labels.get(k) {
                Some(n) => format!("({})", n),
                None => {
                    diagnostics.push(Diagnostic {
                        file: sl.file.clone(),
                        line: Some(sl.line_num),
                        severity: "warning".to_string(),
                        message: format!("Reference '{}' is undefined", k),
                        context: Some(sl.text.trim().to_string()),
                        hint: Some(format!("Add \\label{{{}}} to the target section, equation, figure, or table.", k)),
                        quick_fix: None,
                    });
                    "(??)".to_string()
                }
            }
        })
        .to_string();

    let s = re_ref
        .replace_all(&s, |caps: &regex::Captures| {
            let k = caps[1].trim();
            match labels.get(k) {
                Some(n) => n.clone(),
                None => {
                    diagnostics.push(Diagnostic {
                        file: sl.file.clone(),
                        line: Some(sl.line_num),
                        severity: "warning".to_string(),
                        message: format!("Reference '{}' is undefined", k),
                        context: Some(sl.text.trim().to_string()),
                        hint: Some(format!("Add \\label{{{}}} to the target section, equation, figure, or table.", k)),
                        quick_fix: None,
                    });
                    "??".to_string()
                }
            }
        })
        .to_string();

    clean_inline_tex(&s)
}

fn clean_inline_tex(input: &str) -> String {
    let mut s = input
        .replace("\\today", &Utc::now().format("%B %e, %Y").to_string())
        .replace("\\\\", "  ")
        .replace("\\quad", "  ")
        .replace("\\qquad", "    ")
        .replace("~", " ")
        .replace("\\%", "%")
        .replace("\\&", "&")
        .replace("\\$", "$")
        .replace("\\_", "_")
        .replace("\\#", "#")
        .replace("---", " - ")
        .replace("--", "-");

    // Unwrap common formatting commands recursively
    let re_fmt = &*RE_FMT;
    for _ in 0..4 {
        let next = re_fmt.replace_all(&s, "$1").to_string();
        if next == s {
            break;
        }
        s = next;
    }
    let re_href = &*RE_HREF;
    s = re_href.replace_all(&s, "$1").to_string();

    let re_label = &*RE_LABEL;
    s = re_label.replace_all(&s, "").to_string();

    // Format inline math $...$
    let re_inline_math = &*RE_INLINE_MATH;
    s = re_inline_math
        .replace_all(&s, |caps: &regex::Captures| format_math_readable(&caps[1]))
        .to_string();

    // Clean stray LaTeX spacing/accents
    let re_accent = &*RE_ACCENT;
    s = re_accent.replace_all(&s, "$1").to_string();

    let re_spaces = &*RE_SPACES2;
    re_spaces.replace_all(s.trim(), " ").to_string()
}

fn format_math_readable(expr: &str) -> String {
    let mut s = expr.to_string();
    let re_frac = &*RE_FRAC;
    for _ in 0..3 {
        let next = re_frac.replace_all(&s, "($1)/($2)").to_string();
        if next == s {
            break;
        }
        s = next;
    }
    let re_text = &*RE_MATH_TEXT;
    s = re_text.replace_all(&s, "$1").to_string();

    let replacements = [
        ("\\left", ""),
        ("\\right", ""),
        ("\\sum", "Sum"),
        ("\\int", "Int"),
        ("\\prod", "Prod"),
        ("\\infty", "inf"),
        ("\\alpha", "alpha"),
        ("\\beta", "beta"),
        ("\\gamma", "gamma"),
        ("\\delta", "delta"),
        ("\\epsilon", "eps"),
        ("\\lambda", "lambda"),
        ("\\theta", "theta"),
        ("\\tau", "tau"),
        ("\\sigma", "sigma"),
        ("\\omega", "omega"),
        ("\\pi", "pi"),
        ("\\ell", "l"),
        ("\\circ", " o "),
        ("\\cup", " U "),
        ("\\cap", " n "),
        ("\\equiv", " == "),
        ("\\neq", " != "),
        ("\\leq", " <= "),
        ("\\geq", " >= "),
        ("\\rightarrow", " -> "),
        ("\\leftarrow", " <- "),
        ("\\Rightarrow", " => "),
        ("\\cdot", " * "),
        ("\\times", " x "),
        ("\\|", "||"),
        ("\\hat", "^"),
        ("\\tilde", "~"),
        ("\\_", "_"),
        ("{", ""),
        ("}", ""),
    ];
    for (from, to) in replacements {
        s = s.replace(from, to);
    }
    let re_spaces = &*RE_SPACES;
    re_spaces.replace_all(s.trim(), " ").to_string()
}

/// Parse JPEG width & height from SOF0/SOF2 markers for real PDF image embedding.
fn parse_jpeg_dimensions(data: &[u8]) -> Option<(u32, u32)> {
    if data.len() < 4 || data[0] != 0xFF || data[1] != 0xD8 {
        return None;
    }
    let mut i = 2usize;
    while i + 9 < data.len() {
        if data[i] != 0xFF {
            i += 1;
            continue;
        }
        let marker = data[i + 1];
        if marker == 0xC0 || marker == 0xC1 || marker == 0xC2 {
            let h = u16::from_be_bytes([data[i + 5], data[i + 6]]) as u32;
            let w = u16::from_be_bytes([data[i + 7], data[i + 8]]) as u32;
            if w > 0 && h > 0 {
                return Some((w, h));
            }
            return None;
        }
        if i + 3 >= data.len() {
            break;
        }
        let seg_len = u16::from_be_bytes([data[i + 2], data[i + 3]]) as usize;
        if seg_len < 2 {
            break;
        }
        i += 2 + seg_len;
    }
    None
}

// ---------------- Minimal Spec-Compliant Multi-Page PDF 1.4 Writer ----------------

const PAGE_W: f32 = 595.28; // A4 width in pt
const PAGE_H: f32 = 841.89; // A4 height in pt
const MARGIN_X: f32 = 64.0;
const MARGIN_TOP: f32 = 68.0;
const MARGIN_BOTTOM: f32 = 64.0;
const CONTENT_W: f32 = PAGE_W - 2.0 * MARGIN_X;

struct PdfImageObj {
    name: String,
    bytes: Vec<u8>,
    width: u32,
    height: u32,
}

struct PdfBuilder {
    pages: Vec<String>,
    current: String,
    y: f32,
    images: Vec<PdfImageObj>,
    first_draw_page: Option<usize>,
}

impl PdfBuilder {
    fn new() -> Self {
        Self {
            pages: Vec::new(),
            current: String::with_capacity(4096),
            y: PAGE_H - MARGIN_TOP,
            images: Vec::new(),
            first_draw_page: None,
        }
    }

    fn note_draw(&mut self) {
        if self.first_draw_page.is_none() {
            self.first_draw_page = Some(self.pages.len() + 1);
        }
    }

    fn ensure_space(&mut self, needed: f32) {
        if self.y - needed < MARGIN_BOTTOM {
            self.new_page();
        }
    }

    fn new_page(&mut self) {
        if !self.current.is_empty() {
            let finished = std::mem::replace(&mut self.current, String::with_capacity(4096));
            self.pages.push(finished);
        }
        self.y = PAGE_H - MARGIN_TOP;
    }

    fn draw_text_line(&mut self, font: &str, size: f32, x: f32, y: f32, text: &str) {
        self.note_draw();
        let escaped = pdf_escape_string(&to_pdf_safe_ascii(text));
        let _ = writeln!(
            self.current,
            "BT /{} {:.1} Tf 1 0 0 1 {:.2} {:.2} Tm ({}) Tj ET",
            font, size, x, y, escaped
        );
    }

    fn draw_centered_text(&mut self, font: &str, size: f32, text: &str, leading: f32) {
        let max_chars = ((CONTENT_W / (size * 0.50)) as usize).max(20);
        for line in wrap_text(text, max_chars) {
            self.ensure_space(leading);
            let approx_w = line.len() as f32 * size * 0.48;
            let x = (PAGE_W - approx_w).max(MARGIN_X) / 2.0;
            self.draw_text_line(font, size, x, self.y, &line);
            self.y -= leading;
        }
    }

    fn draw_wrapped(&mut self, font: &str, size: f32, indent: f32, text: &str, leading: f32) {
        let avail = (CONTENT_W - indent).max(120.0);
        let char_factor = if font == "F4" { 0.60 } else { 0.48 };
        let max_chars = ((avail / (size * char_factor)) as usize).max(20);
        for line in wrap_text(text, max_chars) {
            self.ensure_space(leading);
            self.draw_text_line(font, size, MARGIN_X + indent, self.y, &line);
            self.y -= leading;
        }
    }

    fn draw_hrule(&mut self, y: f32, x1: f32, x2: f32, width: f32) {
        self.note_draw();
        let _ = writeln!(
            self.current,
            "q 0.45 0.48 0.52 RG {:.2} w {:.2} {:.2} m {:.2} {:.2} l S Q",
            width, x1, y, x2, y
        );
    }

    fn finalize(mut self) -> (Vec<u8>, usize) {
        if !self.current.is_empty() || self.pages.is_empty() {
            let last = std::mem::take(&mut self.current);
            self.pages.push(last);
        }

        let page_count = self.pages.len();
        // Add subtle page numbers to each page
        for (idx, stream) in self.pages.iter_mut().enumerate() {
            let label = format!("{}", idx + 1);
            let x = PAGE_W / 2.0 - (label.len() as f32 * 2.5);
            stream.push_str(&format!(
                "BT /F1 9.5 Tf 0.4 0.4 0.4 rg 1 0 0 1 {:.2} 34.00 Tm ({}) Tj 0 0 0 rg ET\n",
                x, label
            ));
        }

        // Object layout:
        // 1: Catalog
        // 2: Pages
        // 3: F1 Times-Roman
        // 4: F2 Times-Bold
        // 5: F3 Times-Italic
        // 6: F4 Courier
        // 7..7+img_count: Image XObjects
        // Next: pairs of (Page obj, Content stream obj)
        let mut objects: Vec<Vec<u8>> = Vec::new();
        let img_start_id = 7usize;
        let first_page_obj_id = img_start_id + self.images.len();

        let page_ids: Vec<usize> = (0..page_count).map(|i| first_page_obj_id + i * 2).collect();
        let kids_str = page_ids
            .iter()
            .map(|id| format!("{} 0 R", id))
            .collect::<Vec<_>>()
            .join(" ");

        objects.push(b"<< /Type /Catalog /Pages 2 0 R >>".to_vec());
        objects.push(format!("<< /Type /Pages /Kids [{}] /Count {} >>", kids_str, page_count).into_bytes());
        objects.push(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>".to_vec());
        objects.push(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>".to_vec());
        objects.push(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>".to_vec());
        objects.push(b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>".to_vec());

        // Image XObjects
        let mut xobj_entries = Vec::new();
        for (idx, img) in self.images.iter().enumerate() {
            let obj_id = img_start_id + idx;
            xobj_entries.push(format!("/{} {} 0 R", img.name, obj_id));
            let mut obj = format!(
                "<< /Type /XObject /Subtype /Image /Width {} /Height {} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {} >>\nstream\n",
                img.width,
                img.height,
                img.bytes.len()
            )
            .into_bytes();
            obj.extend_from_slice(&img.bytes);
            obj.extend_from_slice(b"\nendstream");
            objects.push(obj);
        }

        let xobj_dict = if xobj_entries.is_empty() {
            String::new()
        } else {
            format!(" /XObject << {} >>", xobj_entries.join(" "))
        };

        for (i, stream) in self.pages.iter().enumerate() {
            let content_id = first_page_obj_id + i * 2 + 1;
            let page_dict = format!(
                "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {:.2} {:.2}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >>{} >> /Contents {} 0 R >>",
                PAGE_W, PAGE_H, xobj_dict, content_id
            );
            objects.push(page_dict.into_bytes());
            let stream_bytes = stream.as_bytes();
            let mut content_obj = format!("<< /Length {} >>\nstream\n", stream_bytes.len()).into_bytes();
            content_obj.extend_from_slice(stream_bytes);
            content_obj.extend_from_slice(b"\nendstream");
            objects.push(content_obj);
        }

        let mut pdf = Vec::new();
        pdf.extend_from_slice(b"%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
        let mut offsets = vec![0usize];

        for (idx, body) in objects.iter().enumerate() {
            offsets.push(pdf.len());
            pdf.extend_from_slice(format!("{} 0 obj\n", idx + 1).as_bytes());
            pdf.extend_from_slice(body);
            pdf.extend_from_slice(b"\nendobj\n");
        }

        let xref_offset = pdf.len();
        pdf.extend_from_slice(format!("xref\n0 {}\n", objects.len() + 1).as_bytes());
        pdf.extend_from_slice(b"0000000000 65535 f \n");
        for off in &offsets[1..] {
            pdf.extend_from_slice(format!("{:010} 00000 n \n", off).as_bytes());
        }
        pdf.extend_from_slice(
            format!(
                "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{}\n%%EOF\n",
                objects.len() + 1,
                xref_offset
            )
            .as_bytes(),
        );
        (pdf, page_count)
    }
}

fn render_blocks_to_pdf(blocks: &[LocatedBlock]) -> (Vec<u8>, usize, Vec<SyncTexEntry>) {
    let mut b = PdfBuilder::new();
    let mut synctex: Vec<SyncTexEntry> = Vec::new();
    let mut seen_sync: HashSet<(String, usize, usize)> = HashSet::new();

    for lb in blocks {
        let block = &lb.block;
        if matches!(block, Block::PageBreak) {
            b.new_page();
            continue;
        }
        // Track the actual 1-based page where this block first emits PDF graphics/text
        // (after any initial ensure_space() page break) so page-boundary SyncTeX is exact.
        b.first_draw_page = None;
        match block {
            Block::Title {
                title,
                author,
                date,
            } => {
                b.draw_centered_text("F2", 18.0, title, 23.0);
                b.y -= 4.0;
                if !author.is_empty() {
                    b.draw_centered_text("F1", 11.5, author, 15.0);
                }
                if !date.is_empty() {
                    b.draw_centered_text("F3", 10.5, date, 14.0);
                }
                b.y -= 6.0;
                b.draw_hrule(b.y, MARGIN_X, PAGE_W - MARGIN_X, 0.6);
                b.y -= 18.0;
            }
            Block::Abstract(text) => {
                b.ensure_space(48.0);
                b.draw_centered_text("F2", 11.0, "Abstract", 15.0);
                b.draw_wrapped("F3", 10.2, 24.0, text, 14.0);
                b.y -= 12.0;
            }
            Block::Heading {
                level,
                number,
                text,
            } => {
                let (size, gap_before, gap_after) = match level {
                    1 => (14.0, 14.0, 6.0),
                    2 => (12.0, 11.0, 4.0),
                    _ => (11.0, 9.0, 3.0),
                };
                b.y -= gap_before;
                b.ensure_space(size + gap_after + 24.0);
                let label = if number.is_empty() {
                    text.clone()
                } else {
                    format!("{}  {}", number, text)
                };
                b.draw_wrapped("F2", size, 0.0, &label, size + 4.0);
                b.y -= gap_after;
            }
            Block::Paragraph(text) => {
                b.draw_wrapped("F1", 11.0, 0.0, text, 15.0);
                b.y -= 7.0;
            }
            Block::ListItem { bullet, text } => {
                b.ensure_space(16.0);
                b.draw_text_line("F2", 10.5, MARGIN_X + 10.0, b.y, bullet);
                b.draw_wrapped("F1", 10.8, 30.0, text, 14.5);
                b.y -= 3.0;
            }
            Block::DisplayMath { content, number } => {
                b.y -= 4.0;
                b.ensure_space(28.0);
                let approx_w = (content.len() as f32 * 5.2).min(CONTENT_W - 60.0);
                let x = (PAGE_W - approx_w) / 2.0;
                b.draw_text_line("F3", 11.0, x.max(MARGIN_X + 12.0), b.y, content);
                if let Some(n) = number {
                    let tag = format!("({})", n);
                    b.draw_text_line("F1", 10.5, PAGE_W - MARGIN_X - 24.0, b.y, &tag);
                }
                b.y -= 20.0;
            }
            Block::Verbatim(lines) => {
                b.y -= 4.0;
                for l in lines {
                    b.ensure_space(13.0);
                    b.draw_text_line("F4", 9.0, MARGIN_X + 10.0, b.y, l);
                    b.y -= 12.5;
                }
                b.y -= 6.0;
            }
            Block::Quote(text) => {
                b.draw_wrapped("F3", 10.5, 22.0, text, 14.5);
                b.y -= 8.0;
            }
            Block::Theorem {
                header,
                body,
                is_proof,
            } => {
                b.y -= 4.0;
                let suffix = if *is_proof { " [QED]" } else { "" };
                let full = format!("{}. {}{}", header, body, suffix);
                let font = if *is_proof { "F1" } else { "F3" };
                b.draw_wrapped(font, 10.6, 12.0, &full, 14.5);
                b.y -= 8.0;
            }
            Block::Table { caption, rows } => {
                b.y -= 6.0;
                if let Some(cap) = caption {
                    b.draw_centered_text("F2", 10.0, cap, 14.0);
                    b.y -= 2.0;
                }
                if !rows.is_empty() {
                    let cols = rows.iter().map(|r| r.len()).max().unwrap_or(1).max(1);
                    let col_w = CONTENT_W / cols as f32;
                    b.ensure_space(20.0);
                    b.draw_hrule(b.y + 8.0, MARGIN_X, PAGE_W - MARGIN_X, 0.9);
                    for (ridx, row) in rows.iter().enumerate() {
                        b.ensure_space(16.0);
                        let font = if ridx == 0 { "F2" } else { "F1" };
                        for (cidx, cell) in row.iter().enumerate() {
                            let x = MARGIN_X + (cidx as f32) * col_w + 4.0;
                            let max_c = ((col_w / 5.5) as usize).max(6);
                            let truncated = if cell.chars().count() > max_c {
                                let prefix: String =
                                    cell.chars().take(max_c.saturating_sub(3)).collect();
                                format!("{}...", prefix)
                            } else {
                                cell.clone()
                            };
                            b.draw_text_line(font, 9.8, x, b.y, &truncated);
                        }
                        b.y -= 15.0;
                        if ridx == 0 {
                            b.draw_hrule(b.y + 9.0, MARGIN_X, PAGE_W - MARGIN_X, 0.5);
                        }
                    }
                    b.draw_hrule(b.y + 9.0, MARGIN_X, PAGE_W - MARGIN_X, 0.9);
                    b.y -= 10.0;
                }
            }
            Block::Figure {
                caption,
                path,
                jpeg_bytes,
            } => {
                b.y -= 6.0;
                if let Some((bytes, w, h)) = jpeg_bytes {
                    let max_w = CONTENT_W * 0.78;
                    let max_h = 220.0;
                    let scale = (max_w / *w as f32).min(max_h / *h as f32).min(1.0);
                    let dw = *w as f32 * scale;
                    let dh = *h as f32 * scale;
                    b.ensure_space(dh + 28.0);
                    let img_name = format!("Im{}", b.images.len() + 1);
                    b.images.push(PdfImageObj {
                        name: img_name.clone(),
                        bytes: bytes.clone(),
                        width: *w,
                        height: *h,
                    });
                    let x = (PAGE_W - dw) / 2.0;
                    let y_bottom = b.y - dh;
                    b.note_draw();
                    let _ = writeln!(
                        b.current,
                        "q {:.2} 0 0 {:.2} {:.2} {:.2} cm /{} Do Q",
                        dw, dh, x, y_bottom, img_name
                    );
                    b.y = y_bottom - 14.0;
                } else {
                    b.ensure_space(54.0);
                    let box_h = 34.0;
                    b.note_draw();
                    let _ = writeln!(
                        b.current,
                        "q 0.94 0.96 0.98 rg {:.2} {:.2} {:.2} {:.2} re f 0.7 0.75 0.8 RG 0.6 w {:.2} {:.2} {:.2} {:.2} re S Q",
                        MARGIN_X + 40.0,
                        b.y - box_h + 10.0,
                        CONTENT_W - 80.0,
                        box_h,
                        MARGIN_X + 40.0,
                        b.y - box_h + 10.0,
                        CONTENT_W - 80.0,
                        box_h
                    );
                    b.draw_centered_text(
                        "F3",
                        9.5,
                        &format!("[Figure Asset: {}]", if path.is_empty() { "image" } else { path }),
                        16.0,
                    );
                    b.y -= 14.0;
                }
                if let Some(cap) = caption {
                    b.draw_centered_text("F3", 9.8, cap, 14.0);
                }
                b.y -= 8.0;
            }
            Block::PageBreak => {}
        }
        let start_page = b.first_draw_page.unwrap_or(b.pages.len() + 1);
        let end_page = b.pages.len() + 1;
        if seen_sync.insert((lb.file.clone(), lb.line, start_page)) {
            synctex.push(SyncTexEntry {
                file: lb.file.clone(),
                line: lb.line,
                page: start_page,
            });
        }
        if end_page != start_page && seen_sync.insert((lb.file.clone(), lb.line, end_page)) {
            synctex.push(SyncTexEntry {
                file: lb.file.clone(),
                line: lb.line,
                page: end_page,
            });
        }
    }
    let (pdf, page_count) = b.finalize();
    (pdf, page_count, synctex)
}

fn wrap_text(text: &str, max_chars: usize) -> Vec<String> {
    let mut lines = Vec::new();
    let mut current = String::new();
    for word in text.split_whitespace() {
        if current.is_empty() {
            current.push_str(word);
        } else if current.len() + 1 + word.len() <= max_chars {
            current.push(' ');
            current.push_str(word);
        } else {
            lines.push(std::mem::take(&mut current));
            current.push_str(word);
        }
    }
    if !current.is_empty() {
        lines.push(current);
    }
    if lines.is_empty() {
        lines.push(String::new());
    }
    lines
}

fn pdf_escape_string(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 8);
    for ch in s.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '(' => out.push_str("\\("),
            ')' => out.push_str("\\)"),
            c if c.is_ascii() && (c as u8) >= 0x20 && (c as u8) <= 0x7E => out.push(c),
            _ => out.push(' '),
        }
    }
    out
}

/// Maps extended Unicode (including Vietnamese & European diacritics and typographic quotes)
/// to clean ASCII for PDF Type1 standard fonts when external XeTeX/Tectonic is not installed.
fn to_pdf_safe_ascii(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        if ch.is_ascii() {
            out.push(ch);
            continue;
        }
        let mapped: &str = match ch {
            'à' | 'á' | 'ạ' | 'ả' | 'ã' | 'â' | 'ầ' | 'ấ' | 'ậ' | 'ẩ' | 'ẫ' | 'ă' | 'ằ' | 'ắ'
            | 'ặ' | 'ẳ' | 'ẵ' | 'ä' | 'å' => "a",
            'À' | 'Á' | 'Ạ' | 'Ả' | 'Ã' | 'Â' | 'Ầ' | 'Ấ' | 'Ậ' | 'Ẩ' | 'Ẫ' | 'Ă' | 'Ằ' | 'Ắ'
            | 'Ặ' | 'Ẳ' | 'Ẵ' | 'Ä' | 'Å' => "A",
            'è' | 'é' | 'ẹ' | 'ẻ' | 'ẽ' | 'ê' | 'ề' | 'ế' | 'ệ' | 'ể' | 'ễ' | 'ë' => "e",
            'È' | 'É' | 'Ẹ' | 'Ẻ' | 'Ẽ' | 'Ê' | 'Ề' | 'Ế' | 'Ệ' | 'Ể' | 'Ễ' | 'Ë' => "E",
            'ì' | 'í' | 'ị' | 'ỉ' | 'ĩ' | 'î' | 'ï' => "i",
            'Ì' | 'Í' | 'Ị' | 'Ỉ' | 'Ĩ' | 'Î' | 'Ï' => "I",
            'ò' | 'ó' | 'ọ' | 'ỏ' | 'õ' | 'ô' | 'ồ' | 'ố' | 'ộ' | 'ổ' | 'ỗ' | 'ơ' | 'ờ' | 'ớ'
            | 'ợ' | 'ở' | 'ỡ' | 'ö' => "o",
            'Ò' | 'Ó' | 'Ọ' | 'Ỏ' | 'Õ' | 'Ô' | 'Ồ' | 'Ố' | 'Ộ' | 'Ổ' | 'Ỗ' | 'Ơ' | 'Ờ' | 'Ớ'
            | 'Ợ' | 'Ở' | 'Ỡ' | 'Ö' => "O",
            'ù' | 'ú' | 'ụ' | 'ủ' | 'ũ' | 'ư' | 'ừ' | 'ứ' | 'ự' | 'ử' | 'ữ' | 'û' | 'ü' => "u",
            'Ù' | 'Ú' | 'Ụ' | 'Ủ' | 'Ũ' | 'Ư' | 'Ừ' | 'Ứ' | 'Ự' | 'Ử' | 'Ữ' | 'Û' | 'Ü' => "U",
            'ỳ' | 'ý' | 'ỵ' | 'ỷ' | 'ỹ' | 'ÿ' => "y",
            'Ỳ' | 'Ý' | 'Ỵ' | 'Ỷ' | 'Ỹ' => "Y",
            'đ' => "d",
            'Đ' => "D",
            'ç' => "c",
            'Ç' => "C",
            'ñ' => "n",
            'Ñ' => "N",
            '—' | '–' => "-",
            '“' | '”' => "\"",
            '‘' | '’' => "'",
            '•' => "-",
            '…' => "...",
            _ => "?",
        };
        out.push_str(mapped);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_clearpage_newpage_dot_slash_input_and_single_line_equation() {
        let mut files = HashMap::new();
        files.insert(
            "sections/part2.tex".to_string(),
            b"\\section{Included Part Two}\nContent from included file.\n".to_vec(),
        );
        files.insert(
            "main.tex".to_string(),
            concat!(
                "\\documentclass{article}\n",
                "\\begin{document}\n",
                "\\section{Page One}\n",
                "\\begin{equation} E = mc^2 \\end{equation}\n",
                "\\section{Still Page One}\n",
                "Text after single-line equation.\n",
                "\\clearpage\n",
                "\\input{./sections/part2}\n",
                "\\newpage\n",
                "\\section{Page Three}\n",
                "Final page content.\n",
                "\\end{document}\n",
            )
            .as_bytes()
            .to_vec(),
        );

        let out = compile_latex_builtin(&files, "main.tex");
        assert!(out.succeeded, "expected success, got: {:?}", out.diagnostics);
        assert_eq!(out.page_count, 3, "expected 3 pages via \\clearpage and \\newpage");
        let pdf_text = String::from_utf8_lossy(out.pdf.as_deref().unwrap());
        assert!(pdf_text.contains("E = mc^2"), "single-line equation must render");
        assert!(pdf_text.contains("Still Page One"), "heading after single-line eq must not be swallowed");
        assert!(pdf_text.contains("Included Part Two"), "./sections/part2 must resolve");
        assert!(pdf_text.contains("Page Three"));

        // Verify exact SyncTeX pages across all 3 pages and across included file
        assert!(
            out.synctex.iter().any(|e| e.file == "main.tex" && e.line == 3 && e.page == 1),
            "Page One heading should be on page 1: {:?}",
            out.synctex
        );
        assert!(
            out.synctex
                .iter()
                .any(|e| e.file == "sections/part2.tex" && e.line == 1 && e.page == 2),
            "Included Part Two should be on page 2: {:?}",
            out.synctex
        );
        assert!(
            !out.synctex
                .iter()
                .any(|e| e.file == "sections/part2.tex" && e.page == 1),
            "Included Part Two must not be falsely attributed to page 1: {:?}",
            out.synctex
        );
        assert!(
            out.synctex.iter().any(|e| e.file == "main.tex" && e.line == 10 && e.page == 3),
            "Page Three heading should be on page 3: {:?}",
            out.synctex
        );
    }

    #[test]
    fn test_synctex_page_boundary_has_no_off_by_one_for_headings() {
        let mut src = String::from(
            "\\documentclass{article}\n\\title{Boundary Test}\n\\begin{document}\n\\maketitle\n",
        );
        for s in 1..=20 {
            src.push_str(&format!("\\section{{Section {s}}}\n"));
            src.push_str(&format!(
                "Paragraph for section {s} with deterministic content to trigger realistic page breaks.\n"
            ));
            src.push_str(&format!("\\begin{{equation}}\nx_{s} = {s} + 1\n\\end{{equation}}\n"));
            if s <= 10 {
                src.push_str("\\begin{table}[h]\n\\begin{tabular}{lr}\nA & 1 \\\\\nB & 2 \\\\\n\\end{tabular}\n\\end{table}\n");
            }
            src.push('\n');
        }
        src.push_str("\\end{document}\n");

        let mut files = HashMap::new();
        files.insert("main.tex".to_string(), src.as_bytes().to_vec());
        let out = compile_latex_builtin(&files, "main.tex");
        assert!(out.succeeded);
        assert!(out.page_count >= 3);

        // No single-line section heading should ever be attributed to two different pages
        for (idx, line) in src.lines().enumerate() {
            if line.starts_with("\\section{") {
                let ln = idx + 1;
                let pages: Vec<usize> = out
                    .synctex
                    .iter()
                    .filter(|e| e.file == "main.tex" && e.line == ln)
                    .map(|e| e.page)
                    .collect();
                assert_eq!(
                    pages.len(),
                    1,
                    "Section heading at line {ln} ({line}) must belong to exactly 1 page, got {pages:?}"
                );
            }
        }
    }

    #[test]
    fn test_mismatched_env_quick_fix_replaces_typo_and_inserts_before_outer() {
        // Case 1: Typo \begin{itemize} ... \end{enumerate} -> replace_line fixes in 1 click
        let mut files = HashMap::new();
        files.insert(
            "main.tex".to_string(),
            "\\documentclass{article}\n\\begin{document}\n\\begin{itemize}\n\\item One\n\\end{enumerate}\n\\end{document}\n"
                .as_bytes()
                .to_vec(),
        );
        let out = compile_latex_builtin(&files, "main.tex");
        assert!(!out.succeeded);
        let qf = out.diagnostics[0].quick_fix.as_ref().expect("quick_fix");
        assert_eq!(qf.action, "replace_line");
        assert_eq!(qf.line, Some(5));
        assert_eq!(qf.text, "\\end{itemize}");

        // Applying the quick_fix must make the document compile cleanly
        let fixed_lines: Vec<String> = String::from_utf8_lossy(&files["main.tex"])
            .lines()
            .enumerate()
            .map(|(i, l)| if i + 1 == 5 { qf.text.clone() } else { l.to_string() })
            .collect();
        files.insert("main.tex".to_string(), fixed_lines.join("\n").into_bytes());
        assert!(compile_latex_builtin(&files, "main.tex").succeeded);

        // Case 2: Unclosed \begin{itemize} before \end{document} -> insert_line
        files.insert(
            "main.tex".to_string(),
            "\\documentclass{article}\n\\begin{document}\n\\begin{itemize}\n\\item One\n\\end{document}\n"
                .as_bytes()
                .to_vec(),
        );
        let out2 = compile_latex_builtin(&files, "main.tex");
        assert!(!out2.succeeded);
        let qf2 = out2.diagnostics[0].quick_fix.as_ref().expect("quick_fix");
        assert_eq!(qf2.action, "insert_line");
        assert_eq!(qf2.line, Some(5));
        assert_eq!(qf2.text, "\\end{itemize}");
    }
}
