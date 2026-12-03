use chrono::{DateTime, Utc};
use rusqlite::{Connection, OptionalExtension, Transaction, params};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::Path;
use std::sync::{Arc, Mutex, MutexGuard};
use uuid::Uuid;

use crate::templates::{TemplateFile, get_template};

pub const MEMBER_COLORS: &[&str] = &[
    "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16",
];

#[derive(Clone)]
pub struct Database {
    conn: Arc<Mutex<Connection>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub title: String,
    pub description: String,
    pub main_file: String,
    pub compiler: String,
    pub revision: i64,
    pub last_good_build_id: Option<String>,
    pub last_good_revision: Option<i64>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectSummary {
    pub id: String,
    pub title: String,
    pub description: String,
    pub main_file: String,
    pub compiler: String,
    pub revision: i64,
    pub last_good_build_id: Option<String>,
    pub last_good_revision: Option<i64>,
    pub role: String,
    pub member_id: String,
    pub member_name: String,
    pub member_color: String,
    pub updated_at: String,
    pub file_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Member {
    pub id: String,
    pub project_id: String,
    pub display_name: String,
    pub role: String,
    pub color: String,
    pub revoked_at: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Invite {
    pub id: String,
    pub project_id: String,
    pub label: String,
    pub role: String,
    pub expires_at: String,
    pub max_uses: Option<i64>,
    pub use_count: i64,
    pub revoked_at: Option<String>,
    pub created_by: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileEntry {
    pub id: String,
    pub project_id: String,
    pub path: String,
    pub is_binary: bool,
    pub mime_type: String,
    pub size_bytes: i64,
    pub doc_epoch: i64,
    pub updated_at: String,
}

#[derive(Debug, Clone)]
pub struct FileRecord {
    pub meta: FileEntry,
    pub content: Vec<u8>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuickFix {
    pub label: String,
    pub action: String, // "insert_line" | "replace_line" | "create_file" | "add_bib_stub" | "switch_engine"
    pub file: String,
    pub line: Option<usize>,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagnostic {
    pub file: String,
    pub line: Option<usize>,
    pub severity: String, // "error" | "warning"
    pub message: String,
    pub context: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub quick_fix: Option<QuickFix>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub id: String,
    pub project_id: String,
    pub author_member_id: String,
    pub author_name: String,
    pub author_color: String,
    pub body: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct McpToken {
    pub id: String,
    pub project_id: String,
    pub label: String,
    pub scope: String, // "read" | "write"
    pub token_prefix: String,
    pub created_by: String,
    pub expires_at: Option<String>,
    pub revoked_at: Option<String>,
    pub last_used_at: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiProposal {
    pub id: String,
    pub project_id: String,
    pub file_path: String,
    pub title: String,
    pub rationale: String,
    pub agent_name: String,
    pub base_revision: i64,
    pub proposed_content: String,
    pub status: String, // "pending" | "accepted" | "rejected"
    pub resolved_by: Option<String>,
    pub created_at: String,
    pub resolved_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct McpAuditEntry {
    pub id: i64,
    pub project_id: String,
    pub actor_name: String,
    pub method: String,
    pub tool_or_uri: String,
    pub status: String,
    pub summary: String,
    pub duration_ms: i64,
    pub created_at: String,
}

pub struct SyncTexIndex {
    pub build_id: String,
    pub engine: String,
    pub source_revision: i64,
    pub page_count: usize,
    pub entries: Vec<SyncTexEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncTexEntry {
    pub file: String,
    pub line: usize,
    pub page: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuildRecord {
    pub id: String,
    pub project_id: String,
    pub source_revision: i64,
    pub engine: String,
    pub status: String,
    pub log_text: String,
    pub diagnostics: Vec<Diagnostic>,
    pub duration_ms: Option<i64>,
    pub has_pdf: bool,
    pub triggered_by: Option<String>,
    pub created_at: String,
    pub finished_at: Option<String>,
    #[serde(default)]
    pub page_count: usize,
    #[serde(default)]
    pub has_synctex: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapshotMeta {
    pub id: String,
    pub project_id: String,
    pub revision: i64,
    pub label: String,
    pub author_name: String,
    pub created_at: String,
    pub file_count: i64,
}

#[derive(Debug, Clone)]
pub struct SnapshotFile {
    pub path: String,
    pub is_binary: bool,
    pub mime_type: String,
    pub content: Vec<u8>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Comment {
    pub id: String,
    pub project_id: String,
    pub file_path: String,
    pub line_number: i64,
    pub author_member_id: String,
    pub author_name: String,
    pub author_color: String,
    pub body: String,
    pub resolved: bool,
    pub created_at: String,
    pub updated_at: String,
}

pub fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn generate_secret_token() -> String {
    use rand::RngExt;
    let mut bytes = [0u8; 32];
    rand::rng().fill(&mut bytes);
    hex::encode(bytes)
}

pub fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

pub fn pick_color(index: usize) -> String {
    if let Some(base) = MEMBER_COLORS.get(index) {
        return (*base).to_string();
    }
    // Golden-angle hue stepping yields deterministic, well-separated, high-contrast colors
    // for larger teams without repeating the 8-color base palette, staying stable across reconnects.
    let step = (index - MEMBER_COLORS.len() + 1) as f64;
    let hue = (217.0 + step * 137.507_764_050_037_85) % 360.0;
    let sat = match (index - MEMBER_COLORS.len()) % 3 {
        0 => 0.74,
        1 => 0.82,
        _ => 0.66,
    };
    let light = match (index - MEMBER_COLORS.len()) % 3 {
        0 => 0.45,
        1 => 0.51,
        _ => 0.41,
    };
    hsl_to_hex(hue, sat, light)
}

fn hsl_to_hex(h: f64, s: f64, l: f64) -> String {
    let c = (1.0 - (2.0 * l - 1.0).abs()) * s;
    let h_prime = (h / 60.0) % 6.0;
    let x = c * (1.0 - ((h_prime % 2.0) - 1.0).abs());
    let m = l - c / 2.0;
    let (r1, g1, b1) = match h_prime as u32 {
        0 => (c, x, 0.0),
        1 => (x, c, 0.0),
        2 => (0.0, c, x),
        3 => (0.0, x, c),
        4 => (x, 0.0, c),
        _ => (c, 0.0, x),
    };
    let to_u8 = |v: f64| ((v + m).clamp(0.0, 1.0) * 255.0).round() as u8;
    format!("#{:02x}{:02x}{:02x}", to_u8(r1), to_u8(g1), to_u8(b1))
}

impl Database {
    fn lock_conn(&self) -> MutexGuard<'_, Connection> {
        self.conn.lock().unwrap_or_else(|poisoned| {
            tracing::warn!("Recovering poisoned SQLite connection mutex");
            poisoned.into_inner()
        })
    }

    pub fn open<P: AsRef<Path>>(path: P) -> Result<Self, rusqlite::Error> {
        if let Some(parent) = path.as_ref().parent()
            && !parent.as_os_str().is_empty()
        {
            let _ = std::fs::create_dir_all(parent);
        }
        let conn = Connection::open(path)?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, rusqlite::Error> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        Ok(db)
    }

    fn init_schema(&self) -> Result<(), rusqlite::Error> {
        let conn = self.lock_conn();
        conn.execute_batch(
            r#"
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA cache_size = -16000;
            PRAGMA temp_store = MEMORY;
            PRAGMA mmap_size = 67108864;
            PRAGMA foreign_keys = ON;
            PRAGMA busy_timeout = 5000;

            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                main_file TEXT NOT NULL DEFAULT 'main.tex',
                compiler TEXT NOT NULL DEFAULT 'auto',
                revision INTEGER NOT NULL DEFAULT 1,
                last_good_build_id TEXT,
                last_good_revision INTEGER,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_sessions (
                id TEXT PRIMARY KEY,
                token_hash TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL DEFAULT 'Author',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS invites (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                token_hash TEXT NOT NULL UNIQUE,
                label TEXT NOT NULL DEFAULT '',
                role TEXT NOT NULL DEFAULT 'editor' CHECK(role IN ('editor', 'viewer')),
                expires_at TEXT NOT NULL,
                max_uses INTEGER,
                use_count INTEGER NOT NULL DEFAULT 0,
                revoked_at TEXT,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_invites_project ON invites(project_id);
            CREATE INDEX IF NOT EXISTS idx_invites_token ON invites(token_hash);

            CREATE TABLE IF NOT EXISTS members (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                display_name TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('owner', 'editor', 'viewer')),
                color TEXT NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                invite_id TEXT REFERENCES invites(id) ON DELETE SET NULL,
                revoked_at TEXT,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_members_project ON members(project_id);
            CREATE INDEX IF NOT EXISTS idx_members_token ON members(token_hash);

            CREATE TABLE IF NOT EXISTS session_memberships (
                session_id TEXT NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
                member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                PRIMARY KEY (session_id, project_id)
            );

            CREATE TABLE IF NOT EXISTS project_files (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                path TEXT NOT NULL,
                is_binary INTEGER NOT NULL DEFAULT 0,
                mime_type TEXT NOT NULL DEFAULT 'text/plain',
                content BLOB NOT NULL,
                size_bytes INTEGER NOT NULL DEFAULT 0,
                doc_epoch INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL,
                UNIQUE(project_id, path)
            );
            CREATE INDEX IF NOT EXISTS idx_files_project ON project_files(project_id);

            CREATE TABLE IF NOT EXISTS yrs_updates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                file_id TEXT NOT NULL REFERENCES project_files(id) ON DELETE CASCADE,
                update_blob BLOB NOT NULL,
                revision INTEGER NOT NULL,
                member_id TEXT,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_yrs_updates_file ON yrs_updates(file_id, id);

            CREATE TABLE IF NOT EXISTS builds (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                source_revision INTEGER NOT NULL,
                engine TEXT NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('queued', 'running', 'succeeded', 'failed')),
                pdf_blob BLOB,
                log_text TEXT NOT NULL DEFAULT '',
                diagnostics_json TEXT NOT NULL DEFAULT '[]',
                synctex_json TEXT NOT NULL DEFAULT '[]',
                page_count INTEGER NOT NULL DEFAULT 0,
                duration_ms INTEGER,
                triggered_by TEXT,
                created_at TEXT NOT NULL,
                finished_at TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_builds_project ON builds(project_id, created_at DESC);

            CREATE TABLE IF NOT EXISTS snapshots (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                revision INTEGER NOT NULL,
                label TEXT NOT NULL,
                author_name TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_snapshots_project ON snapshots(project_id, created_at DESC);

            CREATE TABLE IF NOT EXISTS snapshot_files (
                snapshot_id TEXT NOT NULL REFERENCES snapshots(id) ON DELETE CASCADE,
                path TEXT NOT NULL,
                is_binary INTEGER NOT NULL DEFAULT 0,
                mime_type TEXT NOT NULL DEFAULT 'text/plain',
                content BLOB NOT NULL,
                PRIMARY KEY (snapshot_id, path)
            );

            CREATE TABLE IF NOT EXISTS comments (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                file_path TEXT NOT NULL,
                line_number INTEGER NOT NULL,
                author_member_id TEXT NOT NULL,
                author_name TEXT NOT NULL,
                author_color TEXT NOT NULL,
                body TEXT NOT NULL,
                resolved INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_comments_project ON comments(project_id, file_path);

            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                author_member_id TEXT NOT NULL,
                author_name TEXT NOT NULL,
                author_color TEXT NOT NULL,
                body TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_chat_project ON chat_messages(project_id, created_at DESC);

            CREATE TABLE IF NOT EXISTS mcp_tokens (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                label TEXT NOT NULL,
                scope TEXT NOT NULL CHECK(scope IN ('read', 'write')),
                token_prefix TEXT NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                created_by TEXT NOT NULL,
                expires_at TEXT,
                revoked_at TEXT,
                last_used_at TEXT,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_mcp_tokens_project ON mcp_tokens(project_id);
            CREATE INDEX IF NOT EXISTS idx_mcp_tokens_hash ON mcp_tokens(token_hash);

            CREATE TABLE IF NOT EXISTS ai_proposals (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                file_path TEXT NOT NULL,
                title TEXT NOT NULL,
                rationale TEXT NOT NULL DEFAULT '',
                agent_name TEXT NOT NULL,
                base_revision INTEGER NOT NULL,
                proposed_content TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
                resolved_by TEXT,
                created_at TEXT NOT NULL,
                resolved_at TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_ai_proposals_project ON ai_proposals(project_id, created_at DESC);

            CREATE TABLE IF NOT EXISTS mcp_audit_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                actor_name TEXT NOT NULL,
                method TEXT NOT NULL,
                tool_or_uri TEXT NOT NULL,
                status TEXT NOT NULL,
                summary TEXT NOT NULL DEFAULT '',
                duration_ms INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_mcp_audit_project ON mcp_audit_log(project_id, id DESC);
            "#,
        )?;
        // Safe migrations for existing SQLite databases
        let _ = conn.execute(
            "ALTER TABLE project_files ADD COLUMN doc_epoch INTEGER NOT NULL DEFAULT 1",
            [],
        );
        let _ = conn.execute(
            "ALTER TABLE builds ADD COLUMN synctex_json TEXT NOT NULL DEFAULT '[]'",
            [],
        );
        let _ = conn.execute(
            "ALTER TABLE builds ADD COLUMN page_count INTEGER NOT NULL DEFAULT 0",
            [],
        );
        Ok(())
    }

    pub fn ensure_session(
        &self,
        existing_token: Option<&str>,
        display_name: Option<&str>,
    ) -> Result<(String, String, bool), rusqlite::Error> {
        let conn = self.lock_conn();
        if let Some(tok) = existing_token {
            let hash = hash_token(tok);
            let found: Option<String> = conn
                .query_row(
                    "SELECT id FROM user_sessions WHERE token_hash = ?1",
                    params![hash],
                    |row| row.get(0),
                )
                .optional()?;
            if let Some(session_id) = found {
                if let Some(name) = display_name
                    && !name.trim().is_empty()
                {
                    let _ = conn.execute(
                        "UPDATE user_sessions SET display_name = ?1 WHERE id = ?2",
                        params![name.trim(), session_id],
                    );
                }
                return Ok((session_id, tok.to_string(), false));
            }
        }
        let session_id = Uuid::new_v4().to_string();
        let raw_token = generate_secret_token();
        let token_hash = hash_token(&raw_token);
        let name = display_name
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("Author");
        conn.execute(
            "INSERT INTO user_sessions (id, token_hash, display_name, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![session_id, token_hash, name, now_iso()],
        )?;
        Ok((session_id, raw_token, true))
    }

    pub fn find_session_id_by_token(&self, token: &str) -> Result<Option<(String, String)>, rusqlite::Error> {
        let conn = self.lock_conn();
        let hash = hash_token(token);
        conn.query_row(
            "SELECT id, display_name FROM user_sessions WHERE token_hash = ?1",
            params![hash],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .optional()
    }

    pub fn create_project_from_template(
        &self,
        session_id: &str,
        title: &str,
        description: &str,
        template_id: &str,
        owner_name: &str,
    ) -> Result<(Project, Member, String), rusqlite::Error> {
        let tpl = get_template(template_id);
        let files: Vec<(String, Vec<u8>, bool, String)> = tpl
            .files
            .into_iter()
            .map(|f: TemplateFile| {
                (
                    f.path.to_string(),
                    f.content.to_vec(),
                    f.is_binary,
                    f.mime_type.to_string(),
                )
            })
            .collect();
        self.create_project_with_files(
            session_id,
            title,
            description,
            tpl.meta.main_file,
            owner_name,
            files,
        )
    }

    pub fn create_project_with_files(
        &self,
        session_id: &str,
        title: &str,
        description: &str,
        main_file: &str,
        owner_name: &str,
        files: Vec<(String, Vec<u8>, bool, String)>,
    ) -> Result<(Project, Member, String), rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;

        let project_id = Uuid::new_v4().to_string();
        let now = now_iso();
        tx.execute(
            "INSERT INTO projects (id, title, description, main_file, compiler, revision, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, 'auto', 1, ?5, ?5)",
            params![project_id, title.trim(), description.trim(), main_file, now],
        )?;

        let member_id = Uuid::new_v4().to_string();
        let member_token = generate_secret_token();
        let member_token_hash = hash_token(&member_token);
        let color = pick_color(0);
        let display_name = if owner_name.trim().is_empty() {
            "Owner".to_string()
        } else {
            owner_name.trim().to_string()
        };

        tx.execute(
            "INSERT INTO members (id, project_id, display_name, role, color, token_hash, created_at)
             VALUES (?1, ?2, ?3, 'owner', ?4, ?5, ?6)",
            params![member_id, project_id, display_name, color, member_token_hash, now],
        )?;

        tx.execute(
            "INSERT OR REPLACE INTO session_memberships (session_id, member_id, project_id)
             VALUES (?1, ?2, ?3)",
            params![session_id, member_id, project_id],
        )?;

        for (path, content, is_binary, mime_type) in &files {
            let file_id = Uuid::new_v4().to_string();
            let size_bytes = content.len() as i64;
            tx.execute(
                "INSERT INTO project_files (id, project_id, path, is_binary, mime_type, content, size_bytes, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                params![
                    file_id,
                    project_id,
                    path,
                    if *is_binary { 1 } else { 0 },
                    mime_type,
                    content,
                    size_bytes,
                    now
                ],
            )?;
            if !is_binary {
                let text = String::from_utf8_lossy(content);
                let initial_update = encode_initial_yrs_text(&text);
                tx.execute(
                    "INSERT INTO yrs_updates (project_id, file_id, update_blob, revision, member_id, created_at)
                     VALUES (?1, ?2, ?3, 1, ?4, ?5)",
                    params![project_id, file_id, initial_update, member_id, now],
                )?;
            }
        }

        // Create initial snapshot
        let snap_id = Uuid::new_v4().to_string();
        tx.execute(
            "INSERT INTO snapshots (id, project_id, revision, label, author_name, created_at)
             VALUES (?1, ?2, 1, 'Initial project state', ?3, ?4)",
            params![snap_id, project_id, display_name, now],
        )?;
        for (path, content, is_binary, mime_type) in &files {
            tx.execute(
                "INSERT INTO snapshot_files (snapshot_id, path, is_binary, mime_type, content)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![snap_id, path, if *is_binary { 1 } else { 0 }, mime_type, content],
            )?;
        }

        tx.commit()?;

        let project = Project {
            id: project_id.clone(),
            title: title.trim().to_string(),
            description: description.trim().to_string(),
            main_file: main_file.to_string(),
            compiler: "auto".to_string(),
            revision: 1,
            last_good_build_id: None,
            last_good_revision: None,
            created_at: now.clone(),
            updated_at: now.clone(),
        };
        let member = Member {
            id: member_id,
            project_id,
            display_name,
            role: "owner".to_string(),
            color,
            revoked_at: None,
            created_at: now,
        };
        Ok((project, member, member_token))
    }

    pub fn list_projects_for_session(&self, session_id: &str) -> Result<Vec<ProjectSummary>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT p.id, p.title, p.description, p.main_file, p.compiler, p.revision,
                    p.last_good_build_id, p.last_good_revision, m.role, m.id, m.display_name,
                    m.color, p.updated_at,
                    (SELECT COUNT(*) FROM project_files f WHERE f.project_id = p.id) AS file_count
             FROM session_memberships sm
             JOIN members m ON m.id = sm.member_id
             JOIN projects p ON p.id = sm.project_id
             WHERE sm.session_id = ?1 AND m.revoked_at IS NULL
             ORDER BY p.updated_at DESC",
        )?;
        let rows = stmt.query_map(params![session_id], |row| {
            Ok(ProjectSummary {
                id: row.get(0)?,
                title: row.get(1)?,
                description: row.get(2)?,
                main_file: row.get(3)?,
                compiler: row.get(4)?,
                revision: row.get(5)?,
                last_good_build_id: row.get(6)?,
                last_good_revision: row.get(7)?,
                role: row.get(8)?,
                member_id: row.get(9)?,
                member_name: row.get(10)?,
                member_color: row.get(11)?,
                updated_at: row.get(12)?,
                file_count: row.get(13)?,
            })
        })?;
        rows.collect()
    }

    pub fn get_project(&self, project_id: &str) -> Result<Option<Project>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT id, title, description, main_file, compiler, revision,
                    last_good_build_id, last_good_revision, created_at, updated_at
             FROM projects WHERE id = ?1",
            params![project_id],
            |row| {
                Ok(Project {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    description: row.get(2)?,
                    main_file: row.get(3)?,
                    compiler: row.get(4)?,
                    revision: row.get(5)?,
                    last_good_build_id: row.get(6)?,
                    last_good_revision: row.get(7)?,
                    created_at: row.get(8)?,
                    updated_at: row.get(9)?,
                })
            },
        )
        .optional()
    }

    pub fn update_project_settings(
        &self,
        project_id: &str,
        title: Option<&str>,
        description: Option<&str>,
        main_file: Option<&str>,
        compiler: Option<&str>,
    ) -> Result<Option<Project>, rusqlite::Error> {
        let conn = self.lock_conn();
        let now = now_iso();
        if let Some(t) = title {
            conn.execute(
                "UPDATE projects SET title = ?1, updated_at = ?2 WHERE id = ?3",
                params![t.trim(), now, project_id],
            )?;
        }
        if let Some(d) = description {
            conn.execute(
                "UPDATE projects SET description = ?1, updated_at = ?2 WHERE id = ?3",
                params![d.trim(), now, project_id],
            )?;
        }
        if let Some(mf) = main_file {
            conn.execute(
                "UPDATE projects SET main_file = ?1, updated_at = ?2 WHERE id = ?3",
                params![mf, now, project_id],
            )?;
        }
        if let Some(c) = compiler {
            conn.execute(
                "UPDATE projects SET compiler = ?1, updated_at = ?2 WHERE id = ?3",
                params![c, now, project_id],
            )?;
        }
        drop(conn);
        self.get_project(project_id)
    }

    pub fn delete_project(&self, project_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let changed = conn.execute("DELETE FROM projects WHERE id = ?1", params![project_id])?;
        Ok(changed > 0)
    }

    pub fn find_active_member_for_session(
        &self,
        session_id: &str,
        project_id: &str,
    ) -> Result<Option<Member>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT m.id, m.project_id, m.display_name, m.role, m.color, m.revoked_at, m.created_at
             FROM session_memberships sm
             JOIN members m ON m.id = sm.member_id
             WHERE sm.session_id = ?1 AND sm.project_id = ?2 AND m.revoked_at IS NULL",
            params![session_id, project_id],
            |row| {
                Ok(Member {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    display_name: row.get(2)?,
                    role: row.get(3)?,
                    color: row.get(4)?,
                    revoked_at: row.get(5)?,
                    created_at: row.get(6)?,
                })
            },
        )
        .optional()
    }

    pub fn find_active_member_by_token(
        &self,
        token: &str,
        project_id: &str,
    ) -> Result<Option<Member>, rusqlite::Error> {
        let conn = self.lock_conn();
        let hash = hash_token(token);
        conn.query_row(
            "SELECT id, project_id, display_name, role, color, revoked_at, created_at
             FROM members
             WHERE token_hash = ?1 AND project_id = ?2 AND revoked_at IS NULL",
            params![hash, project_id],
            |row| {
                Ok(Member {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    display_name: row.get(2)?,
                    role: row.get(3)?,
                    color: row.get(4)?,
                    revoked_at: row.get(5)?,
                    created_at: row.get(6)?,
                })
            },
        )
        .optional()
    }

    pub fn list_members(&self, project_id: &str) -> Result<Vec<Member>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, display_name, role, color, revoked_at, created_at
             FROM members WHERE project_id = ?1 ORDER BY created_at ASC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(Member {
                id: row.get(0)?,
                project_id: row.get(1)?,
                display_name: row.get(2)?,
                role: row.get(3)?,
                color: row.get(4)?,
                revoked_at: row.get(5)?,
                created_at: row.get(6)?,
            })
        })?;
        rows.collect()
    }

    pub fn revoke_member(&self, project_id: &str, member_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let changed = conn.execute(
            "UPDATE members SET revoked_at = ?1
             WHERE id = ?2 AND project_id = ?3 AND role != 'owner' AND revoked_at IS NULL",
            params![now_iso(), member_id, project_id],
        )?;
        Ok(changed > 0)
    }

    pub fn is_member_active(&self, project_id: &str, member_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let found: Option<i64> = conn
            .query_row(
                "SELECT 1 FROM members WHERE id = ?1 AND project_id = ?2 AND revoked_at IS NULL",
                params![member_id, project_id],
                |row| row.get(0),
            )
            .optional()?;
        Ok(found.is_some())
    }

    pub fn create_invite(
        &self,
        project_id: &str,
        created_by: &str,
        label: &str,
        role: &str,
        expires_in_secs: i64,
        max_uses: Option<i64>,
    ) -> Result<(Invite, String), rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let raw_token = generate_secret_token();
        let token_hash = hash_token(&raw_token);
        let now = Utc::now();
        let expires_at = (now + chrono::Duration::seconds(expires_in_secs)).to_rfc3339();
        let created_at = now.to_rfc3339();
        let safe_role = if role == "viewer" { "viewer" } else { "editor" };

        conn.execute(
            "INSERT INTO invites (id, project_id, token_hash, label, role, expires_at, max_uses, use_count, created_by, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, ?8, ?9)",
            params![id, project_id, token_hash, label.trim(), safe_role, expires_at, max_uses, created_by, created_at],
        )?;

        Ok((
            Invite {
                id,
                project_id: project_id.to_string(),
                label: label.trim().to_string(),
                role: safe_role.to_string(),
                expires_at,
                max_uses,
                use_count: 0,
                revoked_at: None,
                created_by: created_by.to_string(),
                created_at,
            },
            raw_token,
        ))
    }

    pub fn list_invites(&self, project_id: &str) -> Result<Vec<Invite>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, label, role, expires_at, max_uses, use_count, revoked_at, created_by, created_at
             FROM invites WHERE project_id = ?1 ORDER BY created_at DESC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(Invite {
                id: row.get(0)?,
                project_id: row.get(1)?,
                label: row.get(2)?,
                role: row.get(3)?,
                expires_at: row.get(4)?,
                max_uses: row.get(5)?,
                use_count: row.get(6)?,
                revoked_at: row.get(7)?,
                created_by: row.get(8)?,
                created_at: row.get(9)?,
            })
        })?;
        rows.collect()
    }

    pub fn revoke_invite(&self, project_id: &str, invite_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let changed = conn.execute(
            "UPDATE invites SET revoked_at = ?1 WHERE id = ?2 AND project_id = ?3 AND revoked_at IS NULL",
            params![now_iso(), invite_id, project_id],
        )?;
        Ok(changed > 0)
    }

    pub fn inspect_invite_token(&self, raw_token: &str) -> Result<Option<(Invite, String)>, rusqlite::Error> {
        let conn = self.lock_conn();
        let hash = hash_token(raw_token);
        conn.query_row(
            "SELECT i.id, i.project_id, i.label, i.role, i.expires_at, i.max_uses, i.use_count,
                    i.revoked_at, i.created_by, i.created_at, p.title
             FROM invites i
             JOIN projects p ON p.id = i.project_id
             WHERE i.token_hash = ?1",
            params![hash],
            |row| {
                Ok((
                    Invite {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        label: row.get(2)?,
                        role: row.get(3)?,
                        expires_at: row.get(4)?,
                        max_uses: row.get(5)?,
                        use_count: row.get(6)?,
                        revoked_at: row.get(7)?,
                        created_by: row.get(8)?,
                        created_at: row.get(9)?,
                    },
                    row.get(10)?,
                ))
            },
        )
        .optional()
    }

    pub fn redeem_invite(
        &self,
        raw_token: &str,
        session_id: &str,
        display_name: &str,
    ) -> Result<Result<(Project, Member, String), &'static str>, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let hash = hash_token(raw_token);

        struct InviteLookup {
            id: String,
            project_id: String,
            role: String,
            expires_at: String,
            max_uses: Option<i64>,
            use_count: i64,
            revoked_at: Option<String>,
        }
        let invite_row: Option<InviteLookup> = tx
            .query_row(
                "SELECT id, project_id, role, expires_at, max_uses, use_count, revoked_at
                 FROM invites WHERE token_hash = ?1",
                params![hash],
                |row| {
                    Ok(InviteLookup {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        role: row.get(2)?,
                        expires_at: row.get(3)?,
                        max_uses: row.get(4)?,
                        use_count: row.get(5)?,
                        revoked_at: row.get(6)?,
                    })
                },
            )
            .optional()?;

        let Some(InviteLookup {
            id: invite_id,
            project_id,
            role: invite_role,
            expires_at,
            max_uses,
            use_count,
            revoked_at,
        }) = invite_row
        else {
            return Ok(Err("invite_not_found"));
        };

        if revoked_at.is_some() {
            return Ok(Err("invite_revoked"));
        }

        if let Ok(exp) = DateTime::parse_from_rfc3339(&expires_at) {
            if Utc::now() > exp.with_timezone(&Utc) {
                return Ok(Err("invite_expired"));
            }
        } else {
            return Ok(Err("invite_expired"));
        }

        if let Some(limit) = max_uses
            && use_count >= limit
        {
            return Ok(Err("invite_exhausted"));
        }

        let member_count: i64 = tx.query_row(
            "SELECT COUNT(*) FROM members WHERE project_id = ?1",
            params![project_id],
            |row| row.get(0),
        )?;

        let member_id = Uuid::new_v4().to_string();
        let member_token = generate_secret_token();
        let member_token_hash = hash_token(&member_token);
        let color = pick_color(member_count as usize);
        let name = if display_name.trim().is_empty() {
            format!("Member {}", member_count + 1)
        } else {
            display_name.trim().to_string()
        };
        let now = now_iso();

        tx.execute(
            "INSERT INTO members (id, project_id, display_name, role, color, token_hash, invite_id, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![member_id, project_id, name, invite_role, color, member_token_hash, invite_id, now],
        )?;

        tx.execute(
            "INSERT OR REPLACE INTO session_memberships (session_id, member_id, project_id)
             VALUES (?1, ?2, ?3)",
            params![session_id, member_id, project_id],
        )?;

        tx.execute(
            "UPDATE invites SET use_count = use_count + 1 WHERE id = ?1",
            params![invite_id],
        )?;

        let project = tx.query_row(
            "SELECT id, title, description, main_file, compiler, revision,
                    last_good_build_id, last_good_revision, created_at, updated_at
             FROM projects WHERE id = ?1",
            params![project_id],
            |row| {
                Ok(Project {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    description: row.get(2)?,
                    main_file: row.get(3)?,
                    compiler: row.get(4)?,
                    revision: row.get(5)?,
                    last_good_build_id: row.get(6)?,
                    last_good_revision: row.get(7)?,
                    created_at: row.get(8)?,
                    updated_at: row.get(9)?,
                })
            },
        )?;

        tx.commit()?;

        let member = Member {
            id: member_id,
            project_id,
            display_name: name,
            role: invite_role,
            color,
            revoked_at: None,
            created_at: now,
        };
        Ok(Ok((project, member, member_token)))
    }

    // ---- File Operations ----

    pub fn list_files(&self, project_id: &str) -> Result<Vec<FileEntry>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, path, is_binary, mime_type, size_bytes, doc_epoch, updated_at
             FROM project_files WHERE project_id = ?1 ORDER BY path ASC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(FileEntry {
                id: row.get(0)?,
                project_id: row.get(1)?,
                path: row.get(2)?,
                is_binary: row.get::<_, i64>(3)? != 0,
                mime_type: row.get(4)?,
                size_bytes: row.get(5)?,
                doc_epoch: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })?;
        rows.collect()
    }

    pub fn list_files_with_content(&self, project_id: &str) -> Result<Vec<FileRecord>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, path, is_binary, mime_type, size_bytes, doc_epoch, updated_at, content
             FROM project_files WHERE project_id = ?1 ORDER BY path ASC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(FileRecord {
                meta: FileEntry {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    path: row.get(2)?,
                    is_binary: row.get::<_, i64>(3)? != 0,
                    mime_type: row.get(4)?,
                    size_bytes: row.get(5)?,
                    doc_epoch: row.get(6)?,
                    updated_at: row.get(7)?,
                },
                content: row.get(8)?,
            })
        })?;
        rows.collect()
    }

    pub fn get_file_by_id(&self, project_id: &str, file_id: &str) -> Result<Option<FileRecord>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT id, project_id, path, is_binary, mime_type, size_bytes, doc_epoch, updated_at, content
             FROM project_files WHERE project_id = ?1 AND id = ?2",
            params![project_id, file_id],
            |row| {
                Ok(FileRecord {
                    meta: FileEntry {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        path: row.get(2)?,
                        is_binary: row.get::<_, i64>(3)? != 0,
                        mime_type: row.get(4)?,
                        size_bytes: row.get(5)?,
                        doc_epoch: row.get(6)?,
                        updated_at: row.get(7)?,
                    },
                    content: row.get(8)?,
                })
            },
        )
        .optional()
    }

    pub fn get_file_by_path(&self, project_id: &str, path: &str) -> Result<Option<FileRecord>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT id, project_id, path, is_binary, mime_type, size_bytes, doc_epoch, updated_at, content
             FROM project_files WHERE project_id = ?1 AND path = ?2",
            params![project_id, path],
            |row| {
                Ok(FileRecord {
                    meta: FileEntry {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        path: row.get(2)?,
                        is_binary: row.get::<_, i64>(3)? != 0,
                        mime_type: row.get(4)?,
                        size_bytes: row.get(5)?,
                        doc_epoch: row.get(6)?,
                        updated_at: row.get(7)?,
                    },
                    content: row.get(8)?,
                })
            },
        )
        .optional()
    }

    pub fn upsert_file(
        &self,
        project_id: &str,
        path: &str,
        content: Vec<u8>,
        is_binary: bool,
        mime_type: &str,
        member_id: Option<&str>,
    ) -> Result<(FileEntry, i64), rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let result =
            Self::upsert_file_in(&tx, project_id, path, content, is_binary, mime_type, member_id)?;
        tx.commit()?;
        Ok(result)
    }

    fn upsert_file_in(
        tx: &Transaction<'_>,
        project_id: &str,
        path: &str,
        content: Vec<u8>,
        is_binary: bool,
        mime_type: &str,
        member_id: Option<&str>,
    ) -> Result<(FileEntry, i64), rusqlite::Error> {
        let now = now_iso();
        let size_bytes = content.len() as i64;

        let new_rev: i64 = tx.query_row(
            "UPDATE projects SET revision = revision + 1, updated_at = ?1 WHERE id = ?2 RETURNING revision",
            params![now, project_id],
            |row| row.get(0),
        )?;

        let existing: Option<(String, i64)> = tx
            .query_row(
                "SELECT id, doc_epoch FROM project_files WHERE project_id = ?1 AND path = ?2",
                params![project_id, path],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .optional()?;

        let (file_id, doc_epoch) = if let Some((eid, old_epoch)) = existing {
            let next_epoch = old_epoch + 1;
            tx.execute(
                "UPDATE project_files SET is_binary = ?1, mime_type = ?2, content = ?3, size_bytes = ?4, doc_epoch = ?5, updated_at = ?6
                 WHERE id = ?7",
                params![if is_binary { 1 } else { 0 }, mime_type, content, size_bytes, next_epoch, now, eid],
            )?;
            tx.execute("DELETE FROM yrs_updates WHERE file_id = ?1", params![eid])?;
            (eid, next_epoch)
        } else {
            let new_id = Uuid::new_v4().to_string();
            tx.execute(
                "INSERT INTO project_files (id, project_id, path, is_binary, mime_type, content, size_bytes, doc_epoch, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8)",
                params![new_id, project_id, path, if is_binary { 1 } else { 0 }, mime_type, content, size_bytes, now],
            )?;
            (new_id, 1)
        };

        if !is_binary {
            let text = String::from_utf8_lossy(&content);
            let initial_update = encode_initial_yrs_text(&text);
            tx.execute(
                "INSERT INTO yrs_updates (project_id, file_id, update_blob, revision, member_id, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![project_id, file_id, initial_update, new_rev, member_id, now],
            )?;
        }

        Ok((
            FileEntry {
                id: file_id,
                project_id: project_id.to_string(),
                path: path.to_string(),
                is_binary,
                mime_type: mime_type.to_string(),
                size_bytes,
                doc_epoch,
                updated_at: now,
            },
            new_rev,
        ))
    }

    pub fn rename_file(
        &self,
        project_id: &str,
        file_id: &str,
        new_path: &str,
    ) -> Result<Option<(FileEntry, String, i64)>, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let old: Option<(String, bool, String, i64, i64)> = tx
            .query_row(
                "SELECT path, is_binary, mime_type, size_bytes, doc_epoch FROM project_files WHERE id = ?1 AND project_id = ?2",
                params![file_id, project_id],
                |row| Ok((row.get(0)?, row.get::<_, i64>(1)? != 0, row.get(2)?, row.get(3)?, row.get(4)?)),
            )
            .optional()?;
        let Some((old_path, is_binary, mime_type, size_bytes, doc_epoch)) = old else {
            return Ok(None);
        };
        let now = now_iso();
        tx.execute(
            "UPDATE project_files SET path = ?1, updated_at = ?2 WHERE id = ?3",
            params![new_path, now, file_id],
        )?;
        // Update main_file if this was the main file
        tx.execute(
            "UPDATE projects SET main_file = ?1 WHERE id = ?2 AND main_file = ?3",
            params![new_path, project_id, old_path],
        )?;
        let new_rev: i64 = tx.query_row(
            "UPDATE projects SET revision = revision + 1, updated_at = ?1 WHERE id = ?2 RETURNING revision",
            params![now, project_id],
            |row| row.get(0),
        )?;
        tx.commit()?;
        Ok(Some((
            FileEntry {
                id: file_id.to_string(),
                project_id: project_id.to_string(),
                path: new_path.to_string(),
                is_binary,
                mime_type,
                size_bytes,
                doc_epoch,
                updated_at: now,
            },
            old_path,
            new_rev,
        )))
    }

    pub fn delete_file(&self, project_id: &str, file_id: &str) -> Result<Option<(String, i64)>, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let old_path: Option<String> = tx
            .query_row(
                "SELECT path FROM project_files WHERE id = ?1 AND project_id = ?2",
                params![file_id, project_id],
                |row| row.get(0),
            )
            .optional()?;
        let Some(path) = old_path else {
            return Ok(None);
        };
        tx.execute(
            "DELETE FROM project_files WHERE id = ?1 AND project_id = ?2",
            params![file_id, project_id],
        )?;
        let now = now_iso();
        let new_rev: i64 = tx.query_row(
            "UPDATE projects SET revision = revision + 1, updated_at = ?1 WHERE id = ?2 RETURNING revision",
            params![now, project_id],
            |row| row.get(0),
        )?;
        tx.commit()?;
        Ok(Some((path, new_rev)))
    }

    pub fn get_file_epoch(
        &self,
        project_id: &str,
        file_id: &str,
    ) -> Result<Option<i64>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT doc_epoch FROM project_files WHERE id = ?1 AND project_id = ?2",
            params![file_id, project_id],
            |row| row.get(0),
        )
        .optional()
    }

    pub fn load_yrs_updates(&self, file_id: &str) -> Result<Vec<Vec<u8>>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT update_blob FROM yrs_updates WHERE file_id = ?1 ORDER BY id ASC",
        )?;
        let rows = stmt.query_map(params![file_id], |row| row.get(0))?;
        rows.collect()
    }

    /// Persist a Yrs update and materialized file content inside one atomic SQLite transaction,
    /// returning `Ok(Ok(new_revision))` on success or `Ok(Err(actual_epoch))` if the file's
    /// `doc_epoch` advanced (or `0` if deleted) before commit. Must complete before acknowledging to clients.
    pub fn persist_yrs_update(
        &self,
        project_id: &str,
        file_id: &str,
        expected_doc_epoch: Option<i64>,
        update_blob: &[u8],
        materialized_text: &str,
        member_id: &str,
    ) -> Result<Result<i64, i64>, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let actual_epoch: Option<i64> = tx
            .query_row(
                "SELECT doc_epoch FROM project_files WHERE id = ?1 AND project_id = ?2",
                params![file_id, project_id],
                |row| row.get(0),
            )
            .optional()?;
        let Some(actual_epoch) = actual_epoch else {
            return Ok(Err(0));
        };
        if let Some(expected) = expected_doc_epoch
            && actual_epoch != expected
        {
            return Ok(Err(actual_epoch));
        }
        let now = now_iso();
        let new_rev: i64 = tx.query_row(
            "UPDATE projects SET revision = revision + 1, updated_at = ?1 WHERE id = ?2 RETURNING revision",
            params![now, project_id],
            |row| row.get(0),
        )?;
        let bytes = materialized_text.as_bytes();
        tx.execute(
            "UPDATE project_files SET content = ?1, size_bytes = ?2, updated_at = ?3 WHERE id = ?4 AND project_id = ?5",
            params![bytes, bytes.len() as i64, now, file_id, project_id],
        )?;
        tx.execute(
            "INSERT INTO yrs_updates (project_id, file_id, update_blob, revision, member_id, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![project_id, file_id, update_blob, new_rev, member_id, now],
        )?;
        tx.commit()?;
        Ok(Ok(new_rev))
    }

    // ---- Build Records ----

    pub fn create_build(
        &self,
        project_id: &str,
        source_revision: i64,
        engine: &str,
        triggered_by: Option<&str>,
    ) -> Result<BuildRecord, rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let now = now_iso();
        conn.execute(
            "INSERT INTO builds (id, project_id, source_revision, engine, status, log_text, diagnostics_json, triggered_by, created_at)
             VALUES (?1, ?2, ?3, ?4, 'running', '', '[]', ?5, ?6)",
            params![id, project_id, source_revision, engine, triggered_by, now],
        )?;
        Ok(BuildRecord {
            id,
            project_id: project_id.to_string(),
            source_revision,
            engine: engine.to_string(),
            status: "running".to_string(),
            log_text: String::new(),
            diagnostics: vec![],
            duration_ms: None,
            has_pdf: false,
            triggered_by: triggered_by.map(|s| s.to_string()),
            created_at: now,
            finished_at: None,
            page_count: 0,
            has_synctex: false,
        })
    }

    #[allow(clippy::too_many_arguments)]
    pub fn finish_build(
        &self,
        build_id: &str,
        project_id: &str,
        source_revision: i64,
        engine_used: &str,
        succeeded: bool,
        pdf_blob: Option<&[u8]>,
        log_text: &str,
        diagnostics: &[Diagnostic],
        duration_ms: i64,
    ) -> Result<BuildRecord, rusqlite::Error> {
        self.finish_build_with_synctex(
            build_id,
            project_id,
            source_revision,
            engine_used,
            succeeded,
            pdf_blob,
            log_text,
            diagnostics,
            &[],
            0,
            duration_ms,
        )
    }

    #[allow(clippy::too_many_arguments)]
    pub fn finish_build_with_synctex(
        &self,
        build_id: &str,
        project_id: &str,
        source_revision: i64,
        engine_used: &str,
        succeeded: bool,
        pdf_blob: Option<&[u8]>,
        log_text: &str,
        diagnostics: &[Diagnostic],
        synctex: &[SyncTexEntry],
        page_count: usize,
        duration_ms: i64,
    ) -> Result<BuildRecord, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let finished_at = now_iso();
        let status = if succeeded { "succeeded" } else { "failed" };
        let diag_json = serde_json::to_string(diagnostics).unwrap_or_else(|_| "[]".to_string());
        let synctex_json = serde_json::to_string(synctex).unwrap_or_else(|_| "[]".to_string());
        let resolved_pages = if page_count > 0 {
            page_count
        } else {
            synctex.iter().map(|s| s.page).max().unwrap_or(0)
        };

        tx.execute(
            "UPDATE builds SET engine = ?1, status = ?2, pdf_blob = ?3, log_text = ?4, diagnostics_json = ?5,
                    synctex_json = ?6, page_count = ?7, duration_ms = ?8, finished_at = ?9
             WHERE id = ?10",
            params![
                engine_used,
                status,
                pdf_blob,
                log_text,
                diag_json,
                synctex_json,
                resolved_pages as i64,
                duration_ms,
                finished_at,
                build_id
            ],
        )?;

        if succeeded && pdf_blob.is_some() {
            tx.execute(
                "UPDATE projects SET last_good_build_id = ?1, last_good_revision = ?2 WHERE id = ?3",
                params![build_id, source_revision, project_id],
            )?;
        }

        let created_at: String = tx.query_row(
            "SELECT created_at FROM builds WHERE id = ?1",
            params![build_id],
            |row| row.get(0),
        )?;
        let triggered_by: Option<String> = tx.query_row(
            "SELECT triggered_by FROM builds WHERE id = ?1",
            params![build_id],
            |row| row.get(0),
        )?;
        tx.commit()?;

        Ok(BuildRecord {
            id: build_id.to_string(),
            project_id: project_id.to_string(),
            source_revision,
            engine: engine_used.to_string(),
            status: status.to_string(),
            log_text: log_text.to_string(),
            diagnostics: diagnostics.to_vec(),
            duration_ms: Some(duration_ms),
            has_pdf: pdf_blob.is_some(),
            triggered_by,
            created_at,
            finished_at: Some(finished_at),
            page_count: resolved_pages,
            has_synctex: !synctex.is_empty(),
        })
    }

    pub fn get_latest_build(&self, project_id: &str) -> Result<Option<BuildRecord>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT id, project_id, source_revision, engine, status, log_text, diagnostics_json,
                    duration_ms, pdf_blob IS NOT NULL, triggered_by, created_at, finished_at,
                    page_count, length(synctex_json) > 2
             FROM builds WHERE project_id = ?1 ORDER BY rowid DESC LIMIT 1",
            params![project_id],
            |row| {
                let diag_str: String = row.get(6)?;
                let diagnostics = serde_json::from_str(&diag_str).unwrap_or_default();
                Ok(BuildRecord {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    source_revision: row.get(2)?,
                    engine: row.get(3)?,
                    status: row.get(4)?,
                    log_text: row.get(5)?,
                    diagnostics,
                    duration_ms: row.get(7)?,
                    has_pdf: row.get::<_, i64>(8)? != 0,
                    triggered_by: row.get(9)?,
                    created_at: row.get(10)?,
                    finished_at: row.get(11)?,
                    page_count: row.get::<_, i64>(12).unwrap_or(0).max(0) as usize,
                    has_synctex: row.get::<_, i64>(13).unwrap_or(0) != 0,
                })
            },
        )
        .optional()
    }

    pub fn list_builds(&self, project_id: &str, limit: i64) -> Result<Vec<BuildRecord>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, source_revision, engine, status, log_text, diagnostics_json,
                    duration_ms, pdf_blob IS NOT NULL, triggered_by, created_at, finished_at,
                    page_count, length(synctex_json) > 2
             FROM builds WHERE project_id = ?1 ORDER BY rowid DESC LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![project_id, limit], |row| {
            let diag_str: String = row.get(6)?;
            let diagnostics = serde_json::from_str(&diag_str).unwrap_or_default();
            Ok(BuildRecord {
                id: row.get(0)?,
                project_id: row.get(1)?,
                source_revision: row.get(2)?,
                engine: row.get(3)?,
                status: row.get(4)?,
                log_text: row.get(5)?,
                diagnostics,
                duration_ms: row.get(7)?,
                has_pdf: row.get::<_, i64>(8)? != 0,
                triggered_by: row.get(9)?,
                created_at: row.get(10)?,
                finished_at: row.get(11)?,
                page_count: row.get::<_, i64>(12).unwrap_or(0).max(0) as usize,
                has_synctex: row.get::<_, i64>(13).unwrap_or(0) != 0,
            })
        })?;
        rows.collect()
    }

    pub fn get_last_good_synctex(
        &self,
        project_id: &str,
    ) -> Result<Option<SyncTexIndex>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT b.id, b.engine, b.source_revision, b.page_count, b.synctex_json
             FROM projects p
             JOIN builds b ON b.id = p.last_good_build_id
             WHERE p.id = ?1",
            params![project_id],
            |row| {
                let raw: String = row.get(4)?;
                let entries: Vec<SyncTexEntry> = serde_json::from_str(&raw).unwrap_or_default();
                let pc = row.get::<_, i64>(3).unwrap_or(0).max(0) as usize;
                Ok(SyncTexIndex {
                    build_id: row.get(0)?,
                    engine: row.get(1)?,
                    source_revision: row.get(2)?,
                    page_count: pc,
                    entries,
                })
            },
        )
        .optional()
    }

    pub fn get_last_good_pdf(&self, project_id: &str) -> Result<Option<(String, i64, Vec<u8>)>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT b.id, b.source_revision, b.pdf_blob
             FROM projects p
             JOIN builds b ON b.id = p.last_good_build_id
             WHERE p.id = ?1 AND b.pdf_blob IS NOT NULL",
            params![project_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )
        .optional()
    }

    pub fn get_last_good_page_count(&self, project_id: &str) -> Result<Option<usize>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT b.page_count
             FROM projects p
             JOIN builds b ON b.id = p.last_good_build_id
             WHERE p.id = ?1",
            params![project_id],
            |row| Ok(row.get::<_, i64>(0).unwrap_or(0).max(0) as usize),
        )
        .optional()
    }

    // ---- Snapshots (Version History) ----

    pub fn create_snapshot(
        &self,
        project_id: &str,
        label: &str,
        author_name: &str,
    ) -> Result<SnapshotMeta, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let snapshot = Self::create_snapshot_in(&tx, project_id, label, author_name)?;
        tx.commit()?;
        Ok(snapshot)
    }

    fn create_snapshot_in(
        tx: &Transaction<'_>,
        project_id: &str,
        label: &str,
        author_name: &str,
    ) -> Result<SnapshotMeta, rusqlite::Error> {
        let revision: i64 = tx.query_row(
            "SELECT revision FROM projects WHERE id = ?1",
            params![project_id],
            |row| row.get(0),
        )?;
        let snap_id = Uuid::new_v4().to_string();
        let now = now_iso();
        let clean_label = if label.trim().is_empty() {
            format!("Snapshot at rev #{}", revision)
        } else {
            label.trim().to_string()
        };

        tx.execute(
            "INSERT INTO snapshots (id, project_id, revision, label, author_name, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![snap_id, project_id, revision, clean_label, author_name, now],
        )?;

        tx.execute(
            "INSERT INTO snapshot_files (snapshot_id, path, is_binary, mime_type, content)
             SELECT ?1, path, is_binary, mime_type, content FROM project_files WHERE project_id = ?2",
            params![snap_id, project_id],
        )?;

        let file_count: i64 = tx.query_row(
            "SELECT COUNT(*) FROM snapshot_files WHERE snapshot_id = ?1",
            params![snap_id],
            |row| row.get(0),
        )?;

        Ok(SnapshotMeta {
            id: snap_id,
            project_id: project_id.to_string(),
            revision,
            label: clean_label,
            author_name: author_name.to_string(),
            created_at: now,
            file_count,
        })
    }

    pub fn list_snapshots(&self, project_id: &str) -> Result<Vec<SnapshotMeta>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT s.id, s.project_id, s.revision, s.label, s.author_name, s.created_at,
                    (SELECT COUNT(*) FROM snapshot_files sf WHERE sf.snapshot_id = s.id)
             FROM snapshots s WHERE s.project_id = ?1 ORDER BY s.rowid DESC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(SnapshotMeta {
                id: row.get(0)?,
                project_id: row.get(1)?,
                revision: row.get(2)?,
                label: row.get(3)?,
                author_name: row.get(4)?,
                created_at: row.get(5)?,
                file_count: row.get(6)?,
            })
        })?;
        rows.collect()
    }

    pub fn get_snapshot_files(
        &self,
        project_id: &str,
        snapshot_id: &str,
    ) -> Result<Option<(SnapshotMeta, Vec<SnapshotFile>)>, rusqlite::Error> {
        let conn = self.lock_conn();
        let meta: Option<SnapshotMeta> = conn
            .query_row(
                "SELECT s.id, s.project_id, s.revision, s.label, s.author_name, s.created_at,
                        (SELECT COUNT(*) FROM snapshot_files sf WHERE sf.snapshot_id = s.id)
                 FROM snapshots s WHERE s.id = ?1 AND s.project_id = ?2",
                params![snapshot_id, project_id],
                |row| {
                    Ok(SnapshotMeta {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        revision: row.get(2)?,
                        label: row.get(3)?,
                        author_name: row.get(4)?,
                        created_at: row.get(5)?,
                        file_count: row.get(6)?,
                    })
                },
            )
            .optional()?;
        let Some(meta) = meta else {
            return Ok(None);
        };
        let mut stmt = conn.prepare(
            "SELECT path, is_binary, mime_type, content FROM snapshot_files WHERE snapshot_id = ?1 ORDER BY path ASC",
        )?;
        let files: Result<Vec<SnapshotFile>, _> = stmt
            .query_map(params![snapshot_id], |row| {
                Ok(SnapshotFile {
                    path: row.get(0)?,
                    is_binary: row.get::<_, i64>(1)? != 0,
                    mime_type: row.get(2)?,
                    content: row.get(3)?,
                })
            })?
            .collect();
        Ok(Some((meta, files?)))
    }

    pub fn restore_snapshot(
        &self,
        project_id: &str,
        snapshot_id: &str,
        member_id: &str,
    ) -> Result<Option<i64>, rusqlite::Error> {
        let Some((_, files)) = self.get_snapshot_files(project_id, snapshot_id)? else {
            return Ok(None);
        };
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let now = now_iso();
        let new_rev: i64 = tx.query_row(
            "UPDATE projects SET revision = revision + 1, updated_at = ?1 WHERE id = ?2 RETURNING revision",
            params![now, project_id],
            |row| row.get(0),
        )?;

        tx.execute("DELETE FROM project_files WHERE project_id = ?1", params![project_id])?;
        for f in files {
            let file_id = Uuid::new_v4().to_string();
            let size = f.content.len() as i64;
            tx.execute(
                "INSERT INTO project_files (id, project_id, path, is_binary, mime_type, content, size_bytes, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                params![file_id, project_id, f.path, if f.is_binary { 1 } else { 0 }, f.mime_type, f.content, size, now],
            )?;
            if !f.is_binary {
                let text = String::from_utf8_lossy(&f.content);
                let update = encode_initial_yrs_text(&text);
                tx.execute(
                    "INSERT INTO yrs_updates (project_id, file_id, update_blob, revision, member_id, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![project_id, file_id, update, new_rev, member_id, now],
                )?;
            }
        }
        tx.commit()?;
        Ok(Some(new_rev))
    }

    // ---- Collaborative Comments ----

    pub fn list_comments(&self, project_id: &str) -> Result<Vec<Comment>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, file_path, line_number, author_member_id, author_name,
                    author_color, body, resolved, created_at, updated_at
             FROM comments WHERE project_id = ?1 ORDER BY created_at DESC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(Comment {
                id: row.get(0)?,
                project_id: row.get(1)?,
                file_path: row.get(2)?,
                line_number: row.get(3)?,
                author_member_id: row.get(4)?,
                author_name: row.get(5)?,
                author_color: row.get(6)?,
                body: row.get(7)?,
                resolved: row.get::<_, i64>(8)? != 0,
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        })?;
        rows.collect()
    }

    pub fn create_comment(
        &self,
        project_id: &str,
        file_path: &str,
        line_number: i64,
        member: &Member,
        body: &str,
    ) -> Result<Comment, rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let now = now_iso();
        conn.execute(
            "INSERT INTO comments (id, project_id, file_path, line_number, author_member_id, author_name, author_color, body, resolved, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, ?9, ?9)",
            params![id, project_id, file_path, line_number, member.id, member.display_name, member.color, body.trim(), now],
        )?;
        Ok(Comment {
            id,
            project_id: project_id.to_string(),
            file_path: file_path.to_string(),
            line_number,
            author_member_id: member.id.clone(),
            author_name: member.display_name.clone(),
            author_color: member.color.clone(),
            body: body.trim().to_string(),
            resolved: false,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub fn set_comment_resolved(
        &self,
        project_id: &str,
        comment_id: &str,
        resolved: bool,
    ) -> Result<Option<Comment>, rusqlite::Error> {
        let conn = self.lock_conn();
        let now = now_iso();
        let changed = conn.execute(
            "UPDATE comments SET resolved = ?1, updated_at = ?2 WHERE id = ?3 AND project_id = ?4",
            params![if resolved { 1 } else { 0 }, now, comment_id, project_id],
        )?;
        if changed == 0 {
            return Ok(None);
        }
        conn.query_row(
            "SELECT id, project_id, file_path, line_number, author_member_id, author_name,
                    author_color, body, resolved, created_at, updated_at
             FROM comments WHERE id = ?1",
            params![comment_id],
            |row| {
                Ok(Comment {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    file_path: row.get(2)?,
                    line_number: row.get(3)?,
                    author_member_id: row.get(4)?,
                    author_name: row.get(5)?,
                    author_color: row.get(6)?,
                    body: row.get(7)?,
                    resolved: row.get::<_, i64>(8)? != 0,
                    created_at: row.get(9)?,
                    updated_at: row.get(10)?,
                })
            },
        )
        .optional()
    }

    pub fn delete_comment(&self, project_id: &str, comment_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let changed = conn.execute(
            "DELETE FROM comments WHERE id = ?1 AND project_id = ?2",
            params![comment_id, project_id],
        )?;
        Ok(changed > 0)
    }

    // ---- Team Chat ----

    pub fn list_chat_messages(&self, project_id: &str, limit: i64) -> Result<Vec<ChatMessage>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, author_member_id, author_name, author_color, body, created_at
             FROM (
               SELECT id, project_id, author_member_id, author_name, author_color, body, created_at, rowid
               FROM chat_messages WHERE project_id = ?1 ORDER BY rowid DESC LIMIT ?2
             ) ORDER BY rowid ASC",
        )?;
        let rows = stmt.query_map(params![project_id, limit], |row| {
            Ok(ChatMessage {
                id: row.get(0)?,
                project_id: row.get(1)?,
                author_member_id: row.get(2)?,
                author_name: row.get(3)?,
                author_color: row.get(4)?,
                body: row.get(5)?,
                created_at: row.get(6)?,
            })
        })?;
        rows.collect()
    }

    pub fn create_chat_message(
        &self,
        project_id: &str,
        member: &Member,
        body: &str,
    ) -> Result<ChatMessage, rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let now = now_iso();
        conn.execute(
            "INSERT INTO chat_messages (id, project_id, author_member_id, author_name, author_color, body, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![id, project_id, member.id, member.display_name, member.color, body.trim(), now],
        )?;
        Ok(ChatMessage {
            id,
            project_id: project_id.to_string(),
            author_member_id: member.id.clone(),
            author_name: member.display_name.clone(),
            author_color: member.color.clone(),
            body: body.trim().to_string(),
            created_at: now,
        })
    }

    // ---- Scoped MCP Agent Tokens ----

    pub fn create_mcp_token(
        &self,
        project_id: &str,
        created_by: &str,
        label: &str,
        scope: &str,
        expires_in_secs: Option<i64>,
    ) -> Result<(McpToken, String), rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let raw_secret = format!("rlt_mcp_{}", generate_secret_token());
        let token_prefix = raw_secret.chars().take(16).collect::<String>();
        let token_hash = hash_token(&raw_secret);
        let safe_scope = if scope == "read" { "read" } else { "write" };
        let now = Utc::now();
        let created_at = now.to_rfc3339();
        let expires_at = expires_in_secs.map(|s| (now + chrono::Duration::seconds(s)).to_rfc3339());
        let clean_label = if label.trim().is_empty() {
            "MCP Agent".to_string()
        } else {
            label.trim().to_string()
        };

        conn.execute(
            "INSERT INTO mcp_tokens (id, project_id, label, scope, token_prefix, token_hash, created_by, expires_at, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![id, project_id, clean_label, safe_scope, token_prefix, token_hash, created_by, expires_at, created_at],
        )?;

        Ok((
            McpToken {
                id,
                project_id: project_id.to_string(),
                label: clean_label,
                scope: safe_scope.to_string(),
                token_prefix,
                created_by: created_by.to_string(),
                expires_at,
                revoked_at: None,
                last_used_at: None,
                created_at,
            },
            raw_secret,
        ))
    }

    pub fn list_mcp_tokens(&self, project_id: &str) -> Result<Vec<McpToken>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, label, scope, token_prefix, created_by, expires_at, revoked_at, last_used_at, created_at
             FROM mcp_tokens WHERE project_id = ?1 ORDER BY created_at DESC",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(McpToken {
                id: row.get(0)?,
                project_id: row.get(1)?,
                label: row.get(2)?,
                scope: row.get(3)?,
                token_prefix: row.get(4)?,
                created_by: row.get(5)?,
                expires_at: row.get(6)?,
                revoked_at: row.get(7)?,
                last_used_at: row.get(8)?,
                created_at: row.get(9)?,
            })
        })?;
        rows.collect()
    }

    pub fn revoke_mcp_token(&self, project_id: &str, token_id: &str) -> Result<bool, rusqlite::Error> {
        let conn = self.lock_conn();
        let changed = conn.execute(
            "UPDATE mcp_tokens SET revoked_at = ?1 WHERE id = ?2 AND project_id = ?3 AND revoked_at IS NULL",
            params![now_iso(), token_id, project_id],
        )?;
        Ok(changed > 0)
    }

    pub fn find_active_mcp_token(&self, raw_token: &str, project_id: &str) -> Result<Option<McpToken>, rusqlite::Error> {
        let conn = self.lock_conn();
        let hash = hash_token(raw_token);
        let found: Option<McpToken> = conn
            .query_row(
                "SELECT id, project_id, label, scope, token_prefix, created_by, expires_at, revoked_at, last_used_at, created_at
                 FROM mcp_tokens
                 WHERE token_hash = ?1 AND project_id = ?2 AND revoked_at IS NULL",
                params![hash, project_id],
                |row| {
                    Ok(McpToken {
                        id: row.get(0)?,
                        project_id: row.get(1)?,
                        label: row.get(2)?,
                        scope: row.get(3)?,
                        token_prefix: row.get(4)?,
                        created_by: row.get(5)?,
                        expires_at: row.get(6)?,
                        revoked_at: row.get(7)?,
                        last_used_at: row.get(8)?,
                        created_at: row.get(9)?,
                    })
                },
            )
            .optional()?;
        if let Some(tok) = found {
            if let Some(ref exp) = tok.expires_at
                && let Ok(dt) = DateTime::parse_from_rfc3339(exp)
                && Utc::now() > dt.with_timezone(&Utc)
            {
                return Ok(None);
            }
            let should_touch = match tok.last_used_at.as_deref() {
                None => true,
                Some(ts) => DateTime::parse_from_rfc3339(ts)
                    .map(|dt| (Utc::now() - dt.with_timezone(&Utc)).num_seconds() >= 60)
                    .unwrap_or(true),
            };
            if should_touch {
                let _ = conn.execute(
                    "UPDATE mcp_tokens SET last_used_at = ?1 WHERE id = ?2",
                    params![now_iso(), tok.id],
                );
            }
            return Ok(Some(tok));
        }
        Ok(None)
    }

    // ---- Human-in-the-Loop AI Diff Proposals ----

    #[allow(clippy::too_many_arguments)]
    pub fn create_ai_proposal(
        &self,
        project_id: &str,
        file_path: &str,
        title: &str,
        rationale: &str,
        agent_name: &str,
        base_revision: i64,
        proposed_content: &str,
    ) -> Result<AiProposal, rusqlite::Error> {
        let conn = self.lock_conn();
        let id = Uuid::new_v4().to_string();
        let now = now_iso();
        conn.execute(
            "INSERT INTO ai_proposals (id, project_id, file_path, title, rationale, agent_name, base_revision, proposed_content, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending', ?9)",
            params![id, project_id, file_path, title.trim(), rationale.trim(), agent_name.trim(), base_revision, proposed_content, now],
        )?;
        Ok(AiProposal {
            id,
            project_id: project_id.to_string(),
            file_path: file_path.to_string(),
            title: title.trim().to_string(),
            rationale: rationale.trim().to_string(),
            agent_name: agent_name.trim().to_string(),
            base_revision,
            proposed_content: proposed_content.to_string(),
            status: "pending".to_string(),
            resolved_by: None,
            created_at: now,
            resolved_at: None,
        })
    }

    pub fn list_ai_proposals(&self, project_id: &str) -> Result<Vec<AiProposal>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, file_path, title, rationale, agent_name, base_revision,
                    proposed_content, status, resolved_by, created_at, resolved_at
             FROM ai_proposals WHERE project_id = ?1 ORDER BY rowid DESC LIMIT 50",
        )?;
        let rows = stmt.query_map(params![project_id], |row| {
            Ok(AiProposal {
                id: row.get(0)?,
                project_id: row.get(1)?,
                file_path: row.get(2)?,
                title: row.get(3)?,
                rationale: row.get(4)?,
                agent_name: row.get(5)?,
                base_revision: row.get(6)?,
                proposed_content: row.get(7)?,
                status: row.get(8)?,
                resolved_by: row.get(9)?,
                created_at: row.get(10)?,
                resolved_at: row.get(11)?,
            })
        })?;
        rows.collect()
    }

    pub fn get_ai_proposal(&self, project_id: &str, proposal_id: &str) -> Result<Option<AiProposal>, rusqlite::Error> {
        let conn = self.lock_conn();
        conn.query_row(
            "SELECT id, project_id, file_path, title, rationale, agent_name, base_revision,
                    proposed_content, status, resolved_by, created_at, resolved_at
             FROM ai_proposals WHERE id = ?1 AND project_id = ?2",
            params![proposal_id, project_id],
            |row| {
                Ok(AiProposal {
                    id: row.get(0)?,
                    project_id: row.get(1)?,
                    file_path: row.get(2)?,
                    title: row.get(3)?,
                    rationale: row.get(4)?,
                    agent_name: row.get(5)?,
                    base_revision: row.get(6)?,
                    proposed_content: row.get(7)?,
                    status: row.get(8)?,
                    resolved_by: row.get(9)?,
                    created_at: row.get(10)?,
                    resolved_at: row.get(11)?,
                })
            },
        )
        .optional()
    }

    /// Resolve and apply an unchanged proposal atomically with its pre-edit snapshot.
    pub(crate) fn apply_ai_proposal(
        &self,
        proposal: &mut AiProposal,
        snapshot_label: &str,
        author: &str,
        member_id: Option<&str>,
        mime_type: &str,
    ) -> Result<Option<(SnapshotMeta, FileEntry, i64)>, rusqlite::Error> {
        let mut conn = self.lock_conn();
        let tx = conn.transaction()?;
        let now = now_iso();
        let changed = tx.execute(
            "UPDATE ai_proposals SET status = 'accepted', resolved_by = ?1, resolved_at = ?2
             WHERE id = ?3 AND project_id = ?4 AND status = 'pending'
               AND base_revision = (SELECT revision FROM projects WHERE id = ?4)",
            params![author, now, proposal.id, proposal.project_id],
        )?;
        if changed == 0 {
            return Ok(None);
        }

        let snapshot = Self::create_snapshot_in(&tx, &proposal.project_id, snapshot_label, author)?;
        let (file, revision) = Self::upsert_file_in(
            &tx,
            &proposal.project_id,
            &proposal.file_path,
            proposal.proposed_content.as_bytes().to_vec(),
            false,
            mime_type,
            member_id,
        )?;
        tx.commit()?;
        proposal.status = "accepted".to_string();
        proposal.resolved_by = Some(author.to_string());
        proposal.resolved_at = Some(now);
        Ok(Some((snapshot, file, revision)))
    }

    pub fn resolve_ai_proposal(
        &self,
        project_id: &str,
        proposal_id: &str,
        status: &str,
        resolved_by: &str,
    ) -> Result<Option<AiProposal>, rusqlite::Error> {
        let conn = self.lock_conn();
        let now = now_iso();
        let changed = conn.execute(
            "UPDATE ai_proposals SET status = ?1, resolved_by = ?2, resolved_at = ?3
             WHERE id = ?4 AND project_id = ?5 AND status = 'pending'",
            params![status, resolved_by, now, proposal_id, project_id],
        )?;
        drop(conn);
        if changed == 0 {
            return Ok(None);
        }
        self.get_ai_proposal(project_id, proposal_id)
    }

    // ---- MCP Live Audit Log ----

    #[allow(clippy::too_many_arguments)]
    pub fn record_mcp_audit(
        &self,
        project_id: &str,
        actor_name: &str,
        method: &str,
        tool_or_uri: &str,
        status: &str,
        summary: &str,
        duration_ms: i64,
    ) -> Result<McpAuditEntry, rusqlite::Error> {
        let conn = self.lock_conn();
        let now = now_iso();
        conn.execute(
            "INSERT INTO mcp_audit_log (project_id, actor_name, method, tool_or_uri, status, summary, duration_ms, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![project_id, actor_name, method, tool_or_uri, status, summary, duration_ms, now],
        )?;
        let id = conn.last_insert_rowid();
        Ok(McpAuditEntry {
            id,
            project_id: project_id.to_string(),
            actor_name: actor_name.to_string(),
            method: method.to_string(),
            tool_or_uri: tool_or_uri.to_string(),
            status: status.to_string(),
            summary: summary.to_string(),
            duration_ms,
            created_at: now,
        })
    }

    pub fn list_mcp_audit(&self, project_id: &str, limit: i64) -> Result<Vec<McpAuditEntry>, rusqlite::Error> {
        let conn = self.lock_conn();
        let mut stmt = conn.prepare(
            "SELECT id, project_id, actor_name, method, tool_or_uri, status, summary, duration_ms, created_at
             FROM mcp_audit_log WHERE project_id = ?1 ORDER BY id DESC LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![project_id, limit], |row| {
            Ok(McpAuditEntry {
                id: row.get(0)?,
                project_id: row.get(1)?,
                actor_name: row.get(2)?,
                method: row.get(3)?,
                tool_or_uri: row.get(4)?,
                status: row.get(5)?,
                summary: row.get(6)?,
                duration_ms: row.get(7)?,
                created_at: row.get(8)?,
            })
        })?;
        rows.collect()
    }
}

pub fn encode_initial_yrs_text(text: &str) -> Vec<u8> {
    use yrs::{Doc, ReadTxn, StateVector, Text, Transact};
    let doc = Doc::new();
    let ytext = doc.get_or_insert_text("content");
    {
        let mut txn = doc.transact_mut();
        if !text.is_empty() {
            // Normalize CRLF/CR to LF so Yrs offsets stay aligned with CodeMirror 6's LF line model
            let normalized = text.replace("\r\n", "\n").replace('\r', "\n");
            ytext.insert(&mut txn, 0, &normalized);
        }
    }
    let txn = doc.transact();
    txn.encode_state_as_update_v1(&StateVector::default())
}

#[cfg(test)]
mod tests {
    use super::{Database, MEMBER_COLORS, encode_initial_yrs_text, pick_color};
    use std::collections::HashSet;
    use yrs::{Doc, GetString, Transact, Update, updates::decoder::Decode};

    #[test]
    fn test_encode_initial_yrs_text_normalizes_crlf() {
        let update = encode_initial_yrs_text("\\documentclass{article}\r\n\\begin{document}\r\nHi\r\\end{document}\r\n");
        let doc = Doc::new();
        let ytext = doc.get_or_insert_text("content");
        {
            let mut txn = doc.transact_mut();
            let decoded = Update::decode_v1(&update).expect("valid Yrs v1 update");
            let _ = txn.apply_update(decoded);
        }
        let txn = doc.transact();
        assert_eq!(
            ytext.get_string(&txn),
            "\\documentclass{article}\n\\begin{document}\nHi\n\\end{document}\n"
        );
    }

    #[test]
    fn test_pick_color_distinct_and_deterministic_past_base_palette() {
        let mut seen = HashSet::new();
        for idx in 0..64 {
            let color = pick_color(idx);
            assert!(
                color.len() == 7 && color.starts_with('#') && color[1..].chars().all(|c| c.is_ascii_hexdigit()),
                "invalid hex color for index {idx}: {color}"
            );
            if let Some(&expected) = MEMBER_COLORS.get(idx) {
                assert_eq!(color, expected);
            }
            assert_eq!(color, pick_color(idx), "color must be deterministic for index {idx}");
            assert!(
                seen.insert(color.clone()),
                "duplicate color {color} at member index {idx}"
            );
        }
    }

    #[test]
    fn test_persist_yrs_update_rejects_stale_doc_epoch_atomically() {
        let db = Database::open_in_memory().expect("in-memory db");
        let (session_id, _, _) = db.ensure_session(None, Some("Owner")).expect("session");
        let (project, owner, _) = db
            .create_project_from_template(&session_id, "Epoch Guard", "", "blank", "Owner")
            .expect("project");
        let files = db.list_files(&project.id).expect("files");
        let main = files.iter().find(|f| f.path == "main.tex").expect("main.tex");
        assert_eq!(main.doc_epoch, 1);

        // Replace file -> advances doc_epoch to 2
        let replacement = "\\documentclass{article}\n\\begin{document}\nEpoch 2 only.\n\\end{document}\n";
        let (replaced, rev_after_replace) = db
            .upsert_file(
                &project.id,
                "main.tex",
                replacement.as_bytes().to_vec(),
                false,
                "application/x-tex",
                Some(&owner.id),
            )
            .expect("upsert");
        assert_eq!(replaced.doc_epoch, 2);

        // Stale epoch-1 CRDT update must be rejected without altering SQLite content or revision
        let stale_blob = encode_initial_yrs_text("STALE EPOCH 1 CONTENT");
        let res = db
            .persist_yrs_update(
                &project.id,
                &main.id,
                Some(1),
                &stale_blob,
                "STALE EPOCH 1 CONTENT",
                &owner.id,
            )
            .expect("db call succeeds");
        assert_eq!(res, Err(2));

        let stored = db.get_file_by_id(&project.id, &main.id).expect("read").expect("exists");
        assert_eq!(String::from_utf8_lossy(&stored.content), replacement);
        assert_eq!(db.get_project(&project.id).expect("proj").unwrap().revision, rev_after_replace);
    }
}
