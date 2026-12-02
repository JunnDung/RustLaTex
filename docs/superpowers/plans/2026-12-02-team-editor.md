# RustLaTex implementation plan

**Goal** A private team of five can edit LaTeX simultaneously in their browsers and share a reproducible PDF.

**Architecture** One Rust application serves the browser and persists project state in SQLite. A separate restricted compiler reads immutable project snapshots.

**Stack** Axum, SQLite, Monaco, Yjs, Yrs, IndexedDB and Tectonic.

**Design** [Team web editor](../../design.vi.md)

## Global constraints

Persist updates before acknowledging them. Enforce membership for every project resource. Compile with no network and bounded resources. Use a compatible example project for initial acceptance.

## Milestones

- [x] Bootstrap the Rust web service, bundled example and local draft editor. Check the home page and source over HTTP and export the edited text.
- [ ] Implement projects and invitations in `src/projects.rs`. Exchange expiring invitation tokens for individual sessions. Integration tests must cover expiration, revoking an invitation, member revocation and cross-project access.
- [ ] Implement file synchronization in `src/sync.rs` and the browser editor. Store Yrs updates in SQLite before acknowledgement, persist offline edits in IndexedDB, and broadcast ephemeral cursor positions. Verify that two independent browsers editing the same line converge after disconnect and restart. A revoked member's live socket must close.
- [ ] Implement project archive import and export in `src/archive.rs`. Preserve nested source files and images, validate paths and sizes, and let the owner select the main file. Verify a ZIP round trip byte-for-byte per entry.
- [ ] Implement PDF compilation in `src/build.rs`. Allow one active build per project, keyed by the saved revision. Use an isolated Tectonic worker with local resources. Verify successful output, stale revision display during concurrent edits, clickable file errors and last-good PDF after a failed build.
- [ ] Package the server and worker for local Docker operation. Run a five-browser editing session against a multi-file project and verify PDF/ZIP access after member revocation. Public deployment requires a separately chosen HTTPS host.
