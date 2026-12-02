# RustLaTex implementation plan

**Goal** A private team of five (or more) can edit LaTeX simultaneously in their browsers and share a reproducible PDF — fast, lightweight, 100% open-source (MIT) and free.

**Architecture** One self-contained Rust application (with embedded CodeMirror 6 + Yjs + KaTeX assets) serves the browser and persists project state in SQLite WAL. Isolated compiler execution (Tectonic / XeLaTeX / pdfLaTeX / LuaLaTeX + Built-in Rust Fast-PDF fallback) reads immutable project snapshots.

**Stack** Axum, SQLite (`rusqlite` bundled), CodeMirror 6, Yjs, Yrs, IndexedDB, KaTeX, and Tectonic.

**Design** [Team web editor](../../design.vi.md)

## Global constraints

Persist updates before acknowledging them. Enforce membership for every project resource. Compile with bounded resources and offline support. Preserve last-good PDF across build failures.

## Milestones

- [x] Bootstrap the Rust web service, bundled example and local draft editor. Check the home page and source over HTTP and export the edited text.
- [x] Implement projects and invitations in `src/projects.rs` and `src/auth.rs`. Exchange expiring invitation tokens for individual sessions. Integration tests cover expiration, revoking an invitation, member revocation and cross-project access.
- [x] Implement file synchronization in `src/sync.rs` and the browser editor (`frontend/src/editor.js`). Store Yrs updates in SQLite before acknowledgement, persist offline edits in IndexedDB, and broadcast ephemeral cursor positions. Verified that independent clients editing the same line converge after disconnect and server restart, and that a revoked member's live socket closes immediately (`4003`).
- [x] Implement project archive import and export in `src/archive.rs` and multi-file operations in `src/files.rs`. Preserve nested source files and binary images, validate paths and sizes, and let the owner select the main file. Verified a ZIP round trip byte-for-byte per entry and path-traversal rejection.
- [x] Implement PDF compilation in `src/build.rs` and `src/latex_pdf.rs`. Allow one active build per project, keyed by the saved revision. Support isolated Tectonic / TeX Live workers plus a zero-dependency built-in Rust Fast-PDF engine and instant KaTeX live preview. Verified successful output, stale revision tracking, clickable file:line diagnostics, and last-good PDF preservation after a failed build.
- [x] Implement free version history snapshots & visual diff (`src/history.rs`), collaborative line-anchored review comments (`src/comments.rs`), rich templates (`src/templates.rs`), BibTeX manager, symbol & visual table builder, and bilingual EN/VI themes.
- [x] Package the server and Tectonic worker for Docker operation (`Dockerfile`, `docker-compose.yml`). Verified multi-browser real-time collaborative editing, PDF/ZIP access, and live member revocation end-to-end.
