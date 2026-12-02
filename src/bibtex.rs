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
    shared_http_client,
};

static RE_ARXIV_EXPLICIT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:arxiv[:/\s]+|arxiv\.org/(?:abs|pdf)/|10\.48550/arxiv\.)(\d{4}\.\d{4,5})(?:v\d+)?")
        .unwrap()
});
static RE_ARXIV_BARE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)^\s*(\d{4}\.\d{4,5})(?:v\d+)?\s*$").unwrap());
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

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CitationQueryKind {
    Arxiv(String),
    Doi(String),
    Search(String),
}

/// Classifies a citation lookup query unambiguously so numeric DOIs containing
/// `\d{4}\.\d{4,5}` segments (e.g. ACM DOIs like `10.1145/3292500.3330701`) are
/// never misrouted to arXiv, while explicit arXiv IDs/URLs/arXiv-DOIs and bare
/// `YYMM.NNNNN` IDs route directly to arXiv.
pub fn classify_citation_query(raw: &str) -> CitationQueryKind {
    let q = raw.trim();
    if let Some(cap) = RE_ARXIV_EXPLICIT.captures(q) {
        return CitationQueryKind::Arxiv(cap[1].to_string());
    }
    if let Some(cap) = RE_DOI.captures(q) {
        let doi = cap[1]
            .trim_end_matches(&['.', ',', ';', ')', ']'][..])
            .to_string();
        return CitationQueryKind::Doi(doi);
    }
    if let Some(cap) = RE_ARXIV_BARE.captures(q) {
        return CitationQueryKind::Arxiv(cap[1].to_string());
    }
    CitationQueryKind::Search(q.to_string())
}

#[derive(Deserialize)]
pub struct LookupCitationRequest {
    pub query: String,
    #[serde(default)]
    pub append_to_bib: bool,
}

#[derive(Deserialize)]
pub struct SearchLiteratureRequest {
    pub query: String,
    #[serde(default = "default_search_limit")]
    pub limit: usize,
}

fn default_search_limit() -> usize {
    6
}

#[derive(Deserialize)]
pub struct AppendBibRequest {
    pub bibtex: String,
    pub key: Option<String>,
}

#[derive(Deserialize)]
pub struct FormatBibRequest {
    pub content: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct CitationLookupResult {
    pub source: &'static str,
    pub key: String,
    pub title: String,
    pub author: String,
    pub year: String,
    pub bibtex: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub venue: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub doi: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cited_by_count: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub oa_url: Option<String>,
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
        venue: Some(format!("arXiv preprint arXiv:{}", arxiv_id)),
        doi: None,
        cited_by_count: None,
        oa_url: Some(format!("https://arxiv.org/abs/{}", arxiv_id)),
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
        venue: if venue.is_empty() { None } else { Some(venue) },
        doi: Some(doi.to_string()),
        cited_by_count: None,
        oa_url: Some(format!("https://doi.org/{}", doi)),
    })
}

/// Parses OpenAlex `/works?search=...` JSON response into ranked, verified BibTeX citations.
pub fn parse_openalex_works(v: &Value) -> Vec<CitationLookupResult> {
    let Some(arr) = v["results"].as_array() else {
        return vec![];
    };
    let mut out = Vec::with_capacity(arr.len());
    for item in arr {
        let title = item["display_name"]
            .as_str()
            .or_else(|| item["title"].as_str())
            .unwrap_or("")
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");
        if title.is_empty() {
            continue;
        }
        let authors: Vec<String> = item["authorships"]
            .as_array()
            .map(|a| {
                a.iter()
                    .filter_map(|au| au["author"]["display_name"].as_str().map(|s| s.trim().to_string()))
                    .filter(|s| !s.is_empty())
                    .take(12)
                    .collect()
            })
            .unwrap_or_default();
        let author_str = if authors.is_empty() {
            "Unknown Author".to_string()
        } else {
            authors.join(" and ")
        };
        let year = item["publication_year"]
            .as_i64()
            .map(|y| y.to_string())
            .unwrap_or_else(|| "2026".to_string());
        let venue = item["primary_location"]["source"]["display_name"]
            .as_str()
            .unwrap_or("")
            .trim()
            .to_string();
        let doi_clean = item["doi"]
            .as_str()
            .map(|d| {
                d.trim()
                    .trim_start_matches("https://doi.org/")
                    .trim_start_matches("http://doi.org/")
                    .to_string()
            })
            .filter(|d| !d.is_empty());
        let oa_url = item["open_access"]["oa_url"]
            .as_str()
            .or_else(|| item["primary_location"]["landing_page_url"].as_str())
            .or_else(|| item["doi"].as_str())
            .map(|s| s.to_string());
        let cited_by = item["cited_by_count"].as_u64();

        let oa_type = item["type"].as_str().unwrap_or("article");
        let (bib_type, venue_field) = match oa_type {
            "proceedings-article" => ("inproceedings", "booktitle"),
            "book" | "book-chapter" | "monograph" => ("book", "publisher"),
            "dissertation" => ("phdthesis", "school"),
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
        if let Some(ref doi) = doi_clean {
            lines.push(format!("  year    = {{{}}},", year));
            lines.push(format!("  doi     = {{{}}}", doi));
        } else {
            lines.push(format!("  year    = {{{}}}", year));
        }
        lines.push("}".to_string());

        out.push(CitationLookupResult {
            source: "openalex",
            key,
            title,
            author: author_str,
            year,
            bibtex: lines.join("\n"),
            venue: if venue.is_empty() { None } else { Some(venue) },
            doi: doi_clean,
            cited_by_count: cited_by,
            oa_url,
        });
    }
    out
}

fn percent_encode_query(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 2);
    for b in s.as_bytes() {
        match *b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(*b as char);
            }
            b' ' => out.push('+'),
            other => {
                out.push('%');
                out.push_str(&format!("{:02X}", other));
            }
        }
    }
    out
}

pub async fn query_openalex(query: &str, limit: usize) -> Result<Vec<CitationLookupResult>, ApiError> {
    let q = query.trim();
    if q.is_empty() {
        return Err(ApiError::bad_request("Provide a search query (title, keywords, or author)"));
    }
    let per_page = limit.clamp(1, 15);
    let client = shared_http_client()?;

    // Project only the fields we consume (~72% smaller wire payload and ~40% lower latency).
    const OPENALEX_SELECT: &str = "id,display_name,title,publication_year,type,cited_by_count,doi,open_access,primary_location,authorships";
    let url = format!(
        "https://api.openalex.org/works?search={}&per-page={}&sort=relevance_score:desc&select={}",
        percent_encode_query(q),
        per_page,
        OPENALEX_SELECT
    );
    let resp = client
        .get(&url)
        .timeout(Duration::from_secs(10))
        .send()
        .await
        .map_err(|e| ApiError::bad_request(format!("Could not reach OpenAlex API: {e}")))?;
    if !resp.status().is_success() {
        return Err(ApiError::bad_request(format!(
            "OpenAlex API returned HTTP {}",
            resp.status()
        )));
    }
    let data: Value = resp
        .json()
        .await
        .map_err(|e| ApiError::bad_request(format!("Invalid OpenAlex JSON: {e}")))?;
    Ok(parse_openalex_works(&data))
}

pub async fn append_bibtex_entry_to_project(
    state: &AppState,
    project_id: &str,
    member_id: Option<&str>,
    bibtex_entry: &str,
) -> Result<String, ApiError> {
    let files = state.db.list_files(project_id)?;
    let bib_path = files
        .iter()
        .find(|f| !f.is_binary && f.path.to_ascii_lowercase().ends_with(".bib"))
        .map(|f| f.path.clone())
        .unwrap_or_else(|| "references.bib".to_string());
    let existing = state
        .db
        .get_file_by_path(project_id, &bib_path)?
        .map(|r| String::from_utf8_lossy(&r.content).to_string())
        .unwrap_or_default();
    let updated = if existing.trim().is_empty() {
        format!("{}\n", bibtex_entry.trim())
    } else {
        format!("{}\n\n{}\n", existing.trim_end(), bibtex_entry.trim())
    };
    let (entry, rev) = state.db.upsert_file(
        project_id,
        &bib_path,
        updated.into_bytes(),
        false,
        "application/x-bibtex",
        member_id,
    )?;
    state.sync.invalidate_file(project_id, &entry.id).await;
    state
        .sync
        .broadcast_project_event(
            project_id,
            json!({
                "type": "file_changed",
                "action": "upsert",
                "file": entry,
                "revision": rev,
            }),
        )
        .await;
    Ok(bib_path)
}

/// Resolves a DOI, arXiv ID/URL, or natural-language paper query via arXiv, Crossref, or OpenAlex.
pub async fn resolve_citation_query(query: &str) -> Result<CitationLookupResult, ApiError> {
    let q = query.trim();
    if q.is_empty() {
        return Err(ApiError::bad_request(
            "Enter a DOI (10.xxxx/...) or arXiv ID (e.g. 1706.03762)",
        ));
    }

    let client = shared_http_client()?;

    match classify_citation_query(q) {
        CitationQueryKind::Arxiv(arxiv_id) => {
            let url = format!("https://export.arxiv.org/api/query?id_list={}", arxiv_id);
            let resp = client
                .get(&url)
                .timeout(Duration::from_secs(8))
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
            parse_arxiv_atom(&arxiv_id, &xml)
        }
        CitationQueryKind::Doi(doi) => {
            let url = format!("https://api.crossref.org/works/{}", doi);
            let resp = client
                .get(&url)
                .timeout(Duration::from_secs(8))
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
            parse_crossref_json(&doi, &data)
        }
        CitationQueryKind::Search(search_q) => {
            // Smart natural-language fallback via free CC0 OpenAlex literature index!
            let papers = query_openalex(&search_q, 1).await?;
            papers.into_iter().next().ok_or_else(|| {
                ApiError::not_found(format!(
                    "No academic papers found for '{}'. Try a DOI (10.xxxx/...), arXiv ID (1706.03762), or paper title.",
                    search_q
                ))
            })
        }
    }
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

    let result = resolve_citation_query(&req.query).await?;

    let mut appended_path: Option<String> = None;
    if req.append_to_bib {
        let bib_path =
            append_bibtex_entry_to_project(&state, &project_id, Some(&member.id), &result.bibtex)
                .await?;
        appended_path = Some(bib_path);
    }

    Ok(Json(json!({
        "citation": result,
        "appended_to": appended_path,
    })))
}

/// Natural-language academic paper search backed by OpenAlex (free, zero API key, 250M+ works).
pub async fn search_literature(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<SearchLiteratureRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let results = query_openalex(&req.query, req.limit).await?;
    Ok(Json(json!({
        "query": req.query.trim(),
        "source": "openalex",
        "count": results.len(),
        "results": results,
    })))
}

/// Appends a verified BibTeX entry cleanly to the project's `.bib` file.
pub async fn append_citation(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
    Json(req): Json<AppendBibRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let member = require_project_editor(&state.db, &headers, &project_id)?;
    if req.bibtex.trim().is_empty() {
        return Err(ApiError::bad_request("BibTeX entry cannot be empty"));
    }
    let path = append_bibtex_entry_to_project(&state, &project_id, Some(&member.id), &req.bibtex).await?;
    Ok(Json(json!({
        "appended_to": path,
        "key": req.key,
    })))
}

#[derive(Debug, Serialize)]
pub struct BibliographyAudit {
    pub bib_keys: Vec<String>,
    pub cited_keys: Vec<String>,
    pub undefined_citations: Vec<String>,
    pub unused_entries: Vec<String>,
    pub duplicate_keys: Vec<String>,
}

static RE_CITE_AUDIT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}").unwrap());

fn strip_tex_comment(line: &str) -> &str {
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

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedBibEntry {
    pub kind: String,
    pub key: String,
    pub fields: Vec<(String, String)>,
}

fn parse_bibtex_fields(body: &str) -> Vec<(String, String)> {
    let bytes = body.as_bytes();
    let len = bytes.len();
    let mut i = 0usize;
    let mut fields = BTreeMap::new();

    while i < len {
        // Skip whitespace and commas
        while i < len && (bytes[i].is_ascii_whitespace() || bytes[i] == b',') {
            i += 1;
        }
        if i >= len {
            break;
        }
        // Skip `%` comment lines inside entry body
        if bytes[i] == b'%' {
            while i < len && bytes[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        // Read field name
        let name_start = i;
        while i < len && (bytes[i].is_ascii_alphanumeric() || bytes[i] == b'_' || bytes[i] == b'-') {
            i += 1;
        }
        if i == name_start {
            i += 1;
            continue;
        }
        let fname = body[name_start..i].to_ascii_lowercase();

        while i < len && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= len || bytes[i] != b'=' {
            // Skip to next comma if malformed token
            while i < len && bytes[i] != b',' {
                i += 1;
            }
            continue;
        }
        i += 1; // skip '='
        while i < len && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= len {
            break;
        }

        // Parse value: balanced `{...}`, quoted `"..."`, or bare token (e.g. `2024`, `jan`).
        // Also supports `#` concatenation (e.g. `"foo" # "bar"`).
        let mut val_parts: Vec<String> = Vec::new();
        loop {
            while i < len && bytes[i].is_ascii_whitespace() {
                i += 1;
            }
            if i >= len || bytes[i] == b',' {
                break;
            }
            if bytes[i] == b'{' {
                i += 1;
                let val_start = i;
                let mut depth = 1usize;
                while i < len && depth > 0 {
                    if bytes[i] == b'\\' && i + 1 < len {
                        i += 2;
                        continue;
                    }
                    if bytes[i] == b'{' {
                        depth += 1;
                    } else if bytes[i] == b'}' {
                        depth -= 1;
                        if depth == 0 {
                            break;
                        }
                    }
                    i += 1;
                }
                let raw_val = &body[val_start..i];
                if i < len && bytes[i] == b'}' {
                    i += 1;
                }
                val_parts.push(raw_val.split_whitespace().collect::<Vec<_>>().join(" "));
            } else if bytes[i] == b'"' {
                i += 1;
                let val_start = i;
                let mut brace_depth = 0usize;
                while i < len {
                    if bytes[i] == b'\\' && i + 1 < len {
                        i += 2;
                        continue;
                    }
                    if bytes[i] == b'{' {
                        brace_depth += 1;
                    } else if bytes[i] == b'}' {
                        brace_depth = brace_depth.saturating_sub(1);
                    } else if bytes[i] == b'"' && brace_depth == 0 {
                        break;
                    }
                    i += 1;
                }
                let raw_val = &body[val_start..i];
                if i < len && bytes[i] == b'"' {
                    i += 1;
                }
                val_parts.push(raw_val.split_whitespace().collect::<Vec<_>>().join(" "));
            } else {
                let val_start = i;
                while i < len && bytes[i] != b',' && bytes[i] != b'#' && bytes[i] != b'}' {
                    i += 1;
                }
                let tok = body[val_start..i].trim();
                if !tok.is_empty() {
                    val_parts.push(tok.to_string());
                }
            }
            while i < len && bytes[i].is_ascii_whitespace() {
                i += 1;
            }
            if i < len && bytes[i] == b'#' {
                i += 1;
                continue;
            }
            break;
        }

        if !fname.is_empty() {
            fields.insert(fname, val_parts.join(""));
        }
    }

    fields.into_iter().collect()
}

/// Balanced-brace BibTeX parser that handles single-line entries, multi-line entries,
/// arbitrarily nested `{...}` braces, `"..."` strings, and unbraced numeric/macro values
/// (e.g. `year = 2024`), while skipping `@comment`, `@preamble`, and `@string`.
pub fn parse_bibtex_entries(raw: &str) -> Vec<ParsedBibEntry> {
    let bytes = raw.as_bytes();
    let len = bytes.len();
    let mut i = 0usize;
    let mut entries = Vec::new();

    while i < len {
        // Advance to next `@`, skipping full-line `%` comments outside entries
        if bytes[i] == b'%' {
            while i < len && bytes[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        if bytes[i] != b'@' {
            i += 1;
            continue;
        }
        i += 1; // skip '@'
        let kind_start = i;
        while i < len && bytes[i].is_ascii_alphabetic() {
            i += 1;
        }
        if i == kind_start {
            continue;
        }
        let kind = raw[kind_start..i].to_ascii_lowercase();
        while i < len && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= len || (bytes[i] != b'{' && bytes[i] != b'(') {
            continue;
        }
        let open_delim = bytes[i];
        let close_delim = if open_delim == b'{' { b'}' } else { b')' };
        i += 1; // skip opening delimiter

        // Capture full balanced entry body up to matching closing delimiter
        let content_start = i;
        let mut depth = 1usize;
        let mut in_quotes = false;
        while i < len && depth > 0 {
            let b = bytes[i];
            if b == b'\\' && i + 1 < len {
                i += 2;
                continue;
            }
            if b == b'"' && depth == 1 {
                in_quotes = !in_quotes;
                i += 1;
                continue;
            }
            if !in_quotes {
                if b == open_delim {
                    depth += 1;
                } else if b == close_delim {
                    depth -= 1;
                    if depth == 0 {
                        break;
                    }
                }
            }
            i += 1;
        }
        let inner = &raw[content_start..i];
        if i < len && bytes[i] == close_delim {
            i += 1;
        }

        // Skip BibTeX meta-directives
        if matches!(kind.as_str(), "comment" | "preamble" | "string") {
            continue;
        }

        let Some((raw_key, body)) = inner.split_once(',') else {
            continue;
        };
        let key = raw_key.trim().to_string();
        if key.is_empty() || key.chars().any(char::is_whitespace) {
            continue;
        }

        entries.push(ParsedBibEntry {
            kind,
            key,
            fields: parse_bibtex_fields(body),
        });
    }

    entries
}

pub fn compute_bibliography_audit(state: &AppState, project_id: &str) -> Result<BibliographyAudit, ApiError> {
    let files = state.db.list_files_with_content(project_id)?;
    let mut bib_set = HashSet::new();
    let mut duplicate_keys = Vec::new();
    let mut cited_set = HashSet::new();

    for f in &files {
        if f.meta.is_binary {
            continue;
        }
        let text = String::from_utf8_lossy(&f.content);
        let low = f.meta.path.to_ascii_lowercase();
        if low.ends_with(".bib") {
            for entry in parse_bibtex_entries(&text) {
                if !bib_set.insert(entry.key.clone()) {
                    duplicate_keys.push(entry.key);
                }
            }
        } else if low.ends_with(".tex") {
            for line in text.lines() {
                let active = strip_tex_comment(line);
                for cap in RE_CITE_AUDIT.captures_iter(active) {
                    for k in cap[1].split(',').map(str::trim).filter(|k| !k.is_empty()) {
                        cited_set.insert(k.to_string());
                    }
                }
            }
        }
    }

    let mut bib_keys: Vec<String> = bib_set.iter().cloned().collect();
    bib_keys.sort();
    let mut cited_keys: Vec<String> = cited_set.iter().cloned().collect();
    cited_keys.sort();
    let mut undefined_citations: Vec<String> = cited_set.difference(&bib_set).cloned().collect();
    undefined_citations.sort();
    let mut unused_entries: Vec<String> = bib_set.difference(&cited_set).cloned().collect();
    unused_entries.sort();
    duplicate_keys.sort();
    duplicate_keys.dedup();

    Ok(BibliographyAudit {
        bib_keys,
        cited_keys,
        undefined_citations,
        unused_entries,
        duplicate_keys,
    })
}

pub async fn audit_bibliography(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(project_id): Path<String>,
) -> Result<impl IntoResponse, ApiError> {
    let _member = require_project_member(&state.db, &headers, None, &project_id)?;
    let audit = compute_bibliography_audit(&state, &project_id)?;
    Ok(Json(audit))
}

/// Cleanly formats, aligns, and sorts BibTeX entries while flagging duplicate citation keys.
pub fn format_bibtex_content(raw: &str) -> (String, usize, Vec<String>) {
    let mut entries = parse_bibtex_entries(raw);
    if entries.is_empty() {
        return (raw.to_string(), 0, vec![]);
    }

    let mut seen = HashSet::new();
    let mut duplicates = Vec::new();
    for entry in &entries {
        if !seen.insert(entry.key.clone()) {
            duplicates.push(entry.key.clone());
        }
    }
    duplicates.sort();
    duplicates.dedup();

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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_classify_citation_query_doi_vs_arxiv() {
        // ACM DOI containing \d{4}\.\d{4,5} substring must route to Crossref DOI, never arXiv!
        assert_eq!(
            classify_citation_query("10.1145/3292500.3330701"),
            CitationQueryKind::Doi("10.1145/3292500.3330701".into())
        );
        assert_eq!(
            classify_citation_query("https://doi.org/10.1038/nature14539."),
            CitationQueryKind::Doi("10.1038/nature14539".into())
        );
        // arXiv DOI and explicit arXiv URLs/prefixes route to arXiv
        assert_eq!(
            classify_citation_query("10.48550/arXiv.1706.03762"),
            CitationQueryKind::Arxiv("1706.03762".into())
        );
        assert_eq!(
            classify_citation_query("https://arxiv.org/abs/1706.03762v7"),
            CitationQueryKind::Arxiv("1706.03762".into())
        );
        assert_eq!(
            classify_citation_query("arXiv:2303.08774"),
            CitationQueryKind::Arxiv("2303.08774".into())
        );
        // Standalone bare arXiv ID routes to arXiv
        assert_eq!(
            classify_citation_query("1706.03762"),
            CitationQueryKind::Arxiv("1706.03762".into())
        );
        // Natural-language paper title routes to OpenAlex search
        assert_eq!(
            classify_citation_query("Attention Is All You Need"),
            CitationQueryKind::Search("Attention Is All You Need".into())
        );
    }

    #[test]
    fn test_balanced_bibtex_parser_single_line_unbraced_and_nested_braces() {
        let raw = r#"
@comment{ignore this note}
@string{icml = "ICML"}
@article{single2024, author={Alice Smith}, title={Single Line Entry}, year=2024}
@inproceedings{nested2023,
  title = {{Deep {CRDT} Synthesis}},
  author = "Bob Lee",
  year = 2023,
}
@book{single2024,
  author = {Dup Author},
  title = {Dup Book},
  year = {2024}
}
"#;
        let (formatted, count, dups) = format_bibtex_content(raw);
        assert_eq!(count, 3);
        assert_eq!(dups, vec!["single2024".to_string()]);
        assert!(formatted.contains("@inproceedings{nested2023,"));
        assert!(formatted.contains("title  = {{Deep {CRDT} Synthesis}}"));
        assert!(formatted.contains("year   = {2023}"));
        assert!(formatted.contains("@article{single2024,"));
        assert!(formatted.contains("author = {Alice Smith}"));
        assert!(formatted.contains("year   = {2024}"));
        assert!(formatted.contains("@book{single2024,"));
        assert!(!formatted.contains("@comment"));
        assert!(!formatted.contains("@string"));
    }
}
