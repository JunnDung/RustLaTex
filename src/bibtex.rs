use axum::{
    Json,
    extract::{Path, State},
    http::HeaderMap,
    response::IntoResponse,
};
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    collections::{BTreeMap, HashSet},
    sync::LazyLock,
    time::Duration,
};

use crate::{
    AppState,
    auth::{ApiError, require_project_editor, require_project_member},
};

static RE_ARXIV: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)(?:arxiv[:/\s]+|arxiv\.org/(?:abs|pdf)/)?(\d{4}\.\d{4,5})(?:v\d+)?").unwrap());
static RE_DOI: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)(10\.\d{4,9}/[^\s\}]+)").unwrap());
static RE_XML_ENTRY: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?s)<entry>(.*?)</entry>").unwrap());
static RE_XML_TITLE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?s)<title>(.*?)</title>").unwrap());
static RE_XML_AUTHOR: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?s)<author>\s*<name>(.*?)</name>").unwrap());
static RE_XML_PUBLISHED: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"<published>(\d{4})").unwrap());
static RE_BIB_PARSE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?s)@(\w+)\s*\{\s*([^,\s]+)\s*,(.*?)\n\s*\}").unwrap());
static RE_BIB_FIELD: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"(?is)(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")"#).unwrap());

#[derive(Deserialize)]
pub struct LookupCitationRequest {
    pub query: String,
    #[serde(default)]
    pub append_to_bib: bool,
}

#[derive(Deserialize)]
pub struct FormatBibRequest {
    pub content: String,
}

#[derive(Debug, Serialize)]
pub struct CitationLookupResult {
    pub source: &'static str,
    pub key: String,
    pub title: String,
    pub author: String,
    pub year: String,
    pub bibtex: String,
}

fn make_citation_key(author: &str, year: &str, title: &str) -> String {
    let first_author = author
        .split(" and ")
        .next()
        .unwrap_or("ref")
        .split_whitespace()
        .last()
        .unwrap_or("ref")
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect::<String>()
        .to_ascii_lowercase();
    let first_word = title
        .split_whitespace()
        .find(|w| w.len() > 3 && w.chars().all(|c| c.is_ascii_alphabetic()))
        .unwrap_or("paper")
        .to_ascii_lowercase();
    let yr: String = year.chars().filter(|c| c.is_ascii_digit()).take(4).collect();
    format!(
        "{}{}{}",
        if first_author.is_empty() { "ref" } else { &first_author },
        if yr.is_empty() { "2026" } else { &yr },
        first_word
    )
}

pub fn parse_arxiv_atom(arxiv_id: &str, xml: &str) -> Result<CitationLookupResult, ApiError> {
    let entry_body = RE_XML_ENTRY
        .captures(xml)
        .and_then(|c| c.get(1))
        .map(|m| m.as_str())
        .ok_or_else(|| ApiError::not_found(format!("arXiv paper '{}' not found", arxiv_id)))?;

    let title = RE_XML_TITLE
        .captures(entry_body)
        .map(|c| c[1].split_whitespace().collect::<Vec<_>>().join(" "))
        .unwrap_or_else(|| format!("arXiv:{}", arxiv_id));

    let authors: Vec<String> = RE_XML_AUTHOR
        .captures_iter(entry_body)
        .map(|c| c[1].trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    let author_str = if authors.is_empty() {
        "Unknown Author".to_string()
    } else {
        authors.join(" and ")
    };

    let year = RE_XML_PUBLISHED
        .captures(entry_body)
        .map(|c| c[1].to_string())
        .unwrap_or_else(|| "2026".to_string());

    let key = make_citation_key(&author_str, &year, &title);
    let bibtex = format!(
        "@article{{{key},\n  author        = {{{author_str}}},\n  title         = {{{{{title}}}}},\n  journal       = {{arXiv preprint arXiv:{arxiv_id}}},\n  year          = {{{year}}},\n  eprint        = {{{arxiv_id}}},\n  archivePrefix = {{arXiv}}\n}}"
    );

    Ok(CitationLookupResult {
        source: "arxiv",
        key,
        title,
        author: author_str,
        year,
        bibtex,
    })
}

pub fn parse_crossref_json(doi: &str, v: &Value) -> Result<CitationLookupResult, ApiError> {
    let msg = v
        .get("message")
        .ok_or_else(|| ApiError::not_found(format!("DOI '{}' not found on Crossref", doi)))?;

    let title = msg["title"]
        .as_array()
        .and_then(|a| a.first())
        .and_then(|t| t.as_str())
        .unwrap_or("Untitled")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");

    let authors: Vec<String> = msg["author"]
        .as_array()
        .map(|arr| {
            arr.iter()
                .filter_map(|a| {
                    let family = a["family"].as_str().unwrap_or("").trim();
                    let given = a["given"].as_str().unwrap_or("").trim();
                    if family.is_empty() && given.is_empty() {
                        a["name"].as_str().map(|s| s.trim().to_string())
                    } else if given.is_empty() {
                        Some(family.to_string())
                    } else {
                        Some(format!("{} {}", given, family))
                    }
                })
                .collect()
        })
        .unwrap_or_default();
    let author_str = if authors.is_empty() {
        "Unknown Author".to_string()
    } else {
        authors.join(" and ")
    };

    let year = msg["published-print"]["date-parts"][0][0]
        .as_i64()
        .or_else(|| msg["published-online"]["date-parts"][0][0].as_i64())
        .or_else(|| msg["issued"]["date-parts"][0][0].as_i64())
        .map(|y| y.to_string())
        .unwrap_or_else(|| "2026".to_string());

    let venue = msg["container-title"]
        .as_array()
        .and_then(|a| a.first())
        .and_then(|s| s.as_str())
        .unwrap_or("")
        .to_string();

    let kind = msg["type"].as_str().unwrap_or("article");
    let (bib_type, venue_field) = match kind {
        "proceedings-article" => ("inproceedings", "booktitle"),
        "book" | "monograph" => ("book", "publisher"),
        _ => ("article", "journal"),
    };

    let key = make_citation_key(&author_str, &year, &title);
    let mut lines = vec![
        format!("@{}{{{},", bib_type, key),
        format!("  author  = {{{}}},", author_str),
        format!("  title   = {{{{{}}}}},", title),
    ];
    if !venue.is_empty() {
        lines.push(format!("  {} = {{{}}},", venue_field, venue));
    }
    lines.push(format!("  year    = {{{}}},", year));
    lines.push(format!("  doi     = {{{}}}", doi));
    lines.push("}".to_string());

    Ok(CitationLookupResult {
        source: "crossref",
        key,
        title,
        author: author_str,
        year,
        bibtex: lines.join("\n"),
    })
}

pub async fn lookup_citation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<LookupCitationRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = if req.append_to_bib {
        require_project_editor(&state.db, &headers, &project_id)?
    } else {
        require_project_member(&state.db, &headers, None, &project_id)?
    };

    let q = req.query.trim();
    if q.is_empty() {
        return Err(ApiError::bad_request("Enter a DOI (10.xxxx/...) or arXiv ID (e.g. 1706.03762)"));
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(8))
        .user_agent(format!("RustLaTex/{} (https://github.com/JunnDung/RustLaTex)", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| ApiError::internal(format!("HTTP client error: {e}")))?;

    let result = if let Some(cap) = RE_ARXIV.captures(q) {
        let arxiv_id = cap[1].to_string();
        let url = format!("https://export.arxiv.org/api/query?id_list={}", arxiv_id);
        let resp = client
            .get(&url)
            .send()
            .await
            .map_err(|e| ApiError::bad_request(format!("Could not reach arXiv API: {e}")))?;
        if !resp.status().is_success() {
            return Err(ApiError::bad_request(format!(
                "arXiv API returned HTTP {}",
                resp.status()
            )));
        }
        let xml = resp
            .text()
            .await
            .map_err(|e| ApiError::bad_request(format!("Failed reading arXiv response: {e}")))?;
        parse_arxiv_atom(&arxiv_id, &xml)?
    } else if let Some(cap) = RE_DOI.captures(q) {
        let doi = cap[1].trim_end_matches(&['.', ',', ';'][..]).to_string();
        let url = format!("https://api.crossref.org/works/{}", doi);
        let resp = client
            .get(&url)
            .send()
            .await
            .map_err(|e| ApiError::bad_request(format!("Could not reach Crossref DOI API: {e}")))?;
        if !resp.status().is_success() {
            return Err(ApiError::not_found(format!(
                "DOI '{}' not found (HTTP {})",
                doi,
                resp.status()
            )));
        }
        let data: Value = resp
            .json()
            .await
            .map_err(|e| ApiError::bad_request(format!("Invalid Crossref JSON: {e}")))?;
        parse_crossref_json(&doi, &data)?
    } else {
        return Err(ApiError::bad_request(
            "Unrecognized identifier. Provide a DOI (e.g., 10.1145/3290605) or arXiv ID (e.g., 1706.03762).",
        ));
    };

    let mut appended_path: Option<String> = None;
    if req.append_to_bib {
        let files = state.db.list_files(&project_id)?;
        let bib_path = files
            .iter()
            .find(|f| !f.is_binary && f.path.to_ascii_lowercase().ends_with(".bib"))
            .map(|f| f.path.clone())
            .unwrap_or_else(|| "references.bib".to_string());
        let existing = state
            .db
            .get_file_by_path(&project_id, &bib_path)?
            .map(|r| String::from_utf8_lossy(&r.content).to_string())
            .unwrap_or_default();
        let updated = if existing.trim().is_empty() {
            format!("{}\n", result.bibtex)
        } else {
            format!("{}\n\n{}\n", existing.trim_end(), result.bibtex)
        };
        let (entry, rev) = state.db.upsert_file(
            &project_id,
            &bib_path,
            updated.into_bytes(),
            false,
            "application/x-bibtex",
            Some(&member.id),
        )?;
        state.sync.invalidate_file(&project_id, &entry.id).await;
        state
            .sync
            .broadcast_project_event(
                &project_id,
                json!({
                    "type": "file_changed",
                    "action": "upsert",
                    "file": entry,
                    "revision": rev,
                }),
            )
            .await;
        appended_path = Some(bib_path);
    }

    Ok(Json(json!({
        "citation": result,
        "appended_to": appended_path,
    })))
}

/// Cleanly formats, aligns, and sorts BibTeX entries while flagging duplicate citation keys.
pub fn format_bibtex_content(raw: &str) -> (String, usize, Vec<String>) {
    struct ParsedBibEntry {
        key: String,
        kind: String,
        fields: Vec<(String, String)>,
    }

    let mut entries: Vec<ParsedBibEntry> = Vec::new();
    let mut seen = HashSet::new();
    let mut duplicates = Vec::new();

    for cap in RE_BIB_PARSE.captures_iter(raw) {
        let kind = cap[1].to_ascii_lowercase();
        let key = cap[2].trim().to_string();
        if !seen.insert(key.clone()) {
            duplicates.push(key.clone());
        }
        let mut fields = BTreeMap::new();
        for fcap in RE_BIB_FIELD.captures_iter(&cap[3]) {
            let fname = fcap[1].to_ascii_lowercase();
            let fval = fcap
                .get(2)
                .or_else(|| fcap.get(3))
                .map(|m| m.as_str().split_whitespace().collect::<Vec<_>>().join(" "))
                .unwrap_or_default();
            fields.insert(fname, fval);
        }
        entries.push(ParsedBibEntry {
            key,
            kind,
            fields: fields.into_iter().collect(),
        });
    }

    if entries.is_empty() {
        return (raw.to_string(), 0, vec![]);
    }

    entries.sort_by_key(|a| a.key.to_ascii_lowercase());

    let mut blocks = Vec::with_capacity(entries.len());
    for entry in &entries {
        let max_len = entry.fields.iter().map(|(k, _)| k.len()).max().unwrap_or(6);
        let mut lines = vec![format!("@{}{{{},", entry.kind, entry.key)];
        for (idx, (fname, fval)) in entry.fields.iter().enumerate() {
            let comma = if idx + 1 < entry.fields.len() { "," } else { "" };
            lines.push(format!("  {:width$} = {{{}}}{}", fname, fval, comma, width = max_len));
        }
        lines.push("}".to_string());
        blocks.push(lines.join("\n"));
    }

    (format!("{}\n", blocks.join("\n\n")), entries.len(), duplicates)
}

pub async fn format_bibtex(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<FormatBibRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let (formatted, count, duplicate_keys) = format_bibtex_content(&req.content);
    Ok(Json(json!({
        "formatted": formatted,
        "entry_count": count,
        "duplicate_keys": duplicate_keys,
    })))
}
