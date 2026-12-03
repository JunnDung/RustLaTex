# Collaboration reconnect & cursor disambiguation validation · 2026-12-03

Following the 25-session collaboration load validation (`docs/2026-12-03-collaboration-load.md`, commit `435a86d`) and offline draft durability hardening (`docs/2026-12-03-offline-draft.md`, commit `6125e92`), this validation probes both remaining real-time collaboration edge cases live in headed Chromium on baseline `6125e92`, fixes every issue that reproduced with zero new runtime dependencies, adds Rust + Playwright regression coverage (`frontend/e2e/collab-reconnect-cursors.spec.ts`), and verifies convergence across the full quality gate.

## Machine and protocol

Windows 11 Pro build 26200, AMD Ryzen 7 6800H (16 logical CPUs), 15.2 GiB usable RAM, Node `24.20.0`, Rust `1.100.1`, Playwright `1.65.2` (`chromium-1255`), Vite `8.4.1`. All builds shared Cargo's target directory on `D:` (`D:\Github\RustLaTex\target`), and every Playwright run drove the local Axum release binary on loopback (`127.0.0.1:3151–3154`) against a fresh disposable SQLite database on `D:` removed after each run. Dedicated smoke runs used headed Chromium (`--headed --workers=1`); full-suite runs used two headless Chromium workers (`--workers=2`).

## Live reproduction on baseline `6125e92`

### Issue 1: Live CRDT resync desync when the server replaces a file (`doc_epoch` advances)

Three multi-session scenarios were executed live in headed Chromium on unmodified `6125e92`:

1. **Sequential offline → file replacement → live WebSocket reconnect (no page reload):** Because `435a86d` refreshes `/api/projects/:id` inside `ws.onopen` when `reconnecting === true`, this strictly sequential path already converged (`peerMatchesReplacement: true`, `sqliteMatchesReplacement: true`, `#draft-conflict-banner` visible, `1843.6 ms`).
2. **In-flight reconnect race (server replaces `main.tex` between `reloadProjectFiles()` HTTP fetch and `subscribe_file` reaching `src/sync.rs`):**
   - **Observed on `6125e92` (reproduced):** `peerMatchesReplacement: false`, `ownerMatchesReplacement: false`, `sqliteMatchesReplacement: false`. The reconnecting peer's editor collapsed to `""` (0 bytes) while **both SQLite and the owner's editor were permanently corrupted with 248 bytes** (full epoch-1 document concatenated with the epoch-2 replacement).
3. **Initial-connect (`reconnecting === false`) race (server replaces `main.tex` between page `GET /api/projects/:id` and initial `ws.onopen`):**
   - **Observed on `6125e92` (reproduced):** `peerMatchesReplacement: false`, `ownerMatchesReplacement: false`, `sqliteMatchesReplacement: false`. Because `ws.onopen` skipped `reloadProjectFiles()` when `reconnecting === false` and the WebSocket CRDT protocol carried no `doc_epoch`, the peer merged epoch 2 onto its IndexedDB epoch-1 `Y.Doc` and pushed epoch 1 back to SQLite — **permanently corrupting the peer, the owner, and SQLite with doubled epoch-1 + epoch-2 text**.

**Root cause:** `doc_epoch` was previously checked only opportunistically via client-side HTTP refresh on `reconnecting === true`. Neither `SubscribeFile`, `DocUpdate`, `sync_state`, nor `persist_yrs_update` verified or enforced `doc_epoch`, and `CollabEditorController.destroy()` flushed queued epoch-1 keystrokes over the live WebSocket during epoch teardown.

### Issue 2: Duplicate cursor labels and color collisions when multiple members share a color

A 9-member headed Chromium scenario (`Alice Zero` at index 0 through `Ian Eight` at index 8) was executed live on unmodified `6125e92`:

1. **Palette wrap at index 8:** `MEMBER_COLORS` in `src/db.rs` contained only 8 colors (`MEMBER_COLORS[index % 8]`), so `Alice Zero` (index 0) and `Ian Eight` (index 8) were both assigned `#3b82f6` (`rgb(59, 130, 246)`).
2. **Label visibility and collision behavior on `6125e92`:**
   - For two distinct `member.id`s with distinct names (`Alice Zero` and `Ian Eight`), `435a86d`'s `var(--rustlatex-caret-${member.id}, ${member.color})` already prevented `y-codemirror.next` from duplicating DOM text (`Alice Zero` and `Ian Eight` both appeared in `.cm-ySelectionInfo`).
   - **However, three real gaps remained on `6125e92`:**
     - Both peers rendered with **identical computed color `rgb(59, 130, 246)`** on carets, selections, and avatar pills.
     - `.cm-ySelectionInfo` had **`computedStyle.opacity === "0"`** (inherited from `y-codemirror.next`'s `baseTheme`, hiding collaborator labels unless hovered directly over the 2px caret), making same-color carets visually indistinguishable at a glance.
     - Upstream `YRemoteCaretWidget.eq(widget)` compares only `widget.color === this.color`. Whenever two remote peers share a raw CSS color string (e.g., an external/legacy client without `--rustlatex-caret-` wrapping or two sessions of the same `member.id`) or share the same display name (e.g., two collaborators named `"Alex"`), labels still collided.

## Fix design

### 1. End-to-end epoch-aware CRDT protocol (`src/db.rs`, `src/sync.rs`, `frontend/src/editor.js`, `frontend/src/main.js`)

- **Atomic SQLite epoch guard (`src/db.rs`):** Added `Database::get_file_epoch()` and updated `Database::persist_yrs_update()` to take `expected_doc_epoch: Option<i64>` and verify `project_files.doc_epoch == expected` inside the write transaction before committing `projects`, `project_files`, or `yrs_updates`. Stale-epoch writes return `Ok(Err(actual_epoch))` without mutating SQLite.
- **Epoch-tagged room cache and WebSocket frames (`src/sync.rs`):** `ProjectRoom::docs` now caches `CachedDoc { doc_epoch, doc }` verified against SQLite's live `doc_epoch`. `SubscribeFile`, `DocUpdate`, and `AwarenessUpdate` accept optional `doc_epoch` (backward-compatible with `#[serde(default)]`). Any stale `SubscribeFile` or `DocUpdate` is rejected with a structured `epoch_mismatch` frame (`file_id`, `client_epoch`, `server_epoch`, `revision`) instead of merging across epochs; valid `sync_state`, `doc_update`, `ack`, and `awareness_update` frames carry `doc_epoch`.
- **Client-side epoch reconciliation (`frontend/src/editor.js`, `frontend/src/main.js`):** `CollabEditorController` sends `doc_epoch` on all CRDT/awareness frames, validates `serverDocEpoch` on `sync_state` and `doc_update`, handles `epoch_mismatch` by preserving any unsynced local draft (for `#draft-conflict-banner`) without flushing stale updates over the WebSocket, and triggers `reloadProjectFiles(true)`. `destroy({ flush: false })` is used on epoch teardown so queued keystrokes from a superseded epoch are never flushed onto the new epoch, and `ws.onclose` clears `wsReady = false` immediately.

### 2. Distinct stable member colors & collision-proof cursor labels (`src/db.rs`, `frontend/src/editor.js`, `frontend/src/styles.css`)

- **Stable golden-angle color assignment (`src/db.rs::pick_color`):** Preserves the curated 8-color `MEMBER_COLORS` palette for indices `0..7` and deterministically steps hue by the golden angle (`137.5078°`) with contrast-safe saturation/lightness bands for indices `>= 8`. Colors are persisted on `members.color` in SQLite, staying unique (verified across 64 members) and stable across reloads and reconnects.
- **Per-client awareness normalization & duplicate-name disambiguation (`frontend/src/editor.js`):** A synchronous `awareness.on('change')` normalizer registered before `yCollab` mounts namespaces every remote client's `user.color` by `clientId` and label hash (`var(--rustlatex-caret-c${clientId}-${hash}, ${baseColor})`) so `YRemoteCaretWidget.eq()` never reuses DOM nodes across distinct peers even when two remote peers send identical raw `#3b82f6`. Unique names render verbatim (preserving `collaboration-load.spec.ts` assertions); duplicate display names across active peers are deterministically disambiguated (`Alex · #1`, `Alex · #2`, or `Name (2)` for multi-tab sessions of the same member).
- **Visible cursor name tags (`frontend/src/styles.css`):** `.editor-mount .cm-editor .cm-ySelectionInfo` overrides `y-codemirror.next`'s `opacity: 0` base theme to `opacity: 0.92` (`1` on hover) with `pointer-events: none`.

## Innovation experiments (kept)

1. **Same-epoch awareness replay on subscribe (`src/sync.rs`):** `PeerEntry` caches each peer's latest ephemeral `(doc_epoch, update_b64)` per file in memory (cleared on disconnect, revocation, `invalidate_file`, and `invalidate_project_docs`) and replays same-epoch remote cursors to a subscribing peer right after `sync_state`. Result: after a peer reloads or reconnects, teammates' live cursors reappear immediately without waiting for them to move their cursor again.
2. **Live file-tree peer presence dots (`frontend/src/main.js`, `frontend/src/styles.css`):** Each `.file-item` displays color-coded `.file-peer-dot` indicators (updated in-place on `presence`, with tooltip `"Editing: ..."`) showing who is currently editing each file, while `.avatar-pill` exposes `data-member-id`, `data-color`, and `data-file-path`.
- **Measured impact:** Total JS across `collab.js` + `index.js` increased by only `+1.13 kB` gzip (`80.68 kB` → `81.81 kB` gzip; `index.css` `+0.08 kB` gzip). 25-session persist ACK p50/p95/p99 improved (`15.2 / 35.6 / 43.2 ms` → `10.2 / 22.7 / 23.2 ms`), and all 44 Rust tests and 27 Chromium E2E tests pass with zero warnings or console errors. Kept in the push to `main`.

## Before / After metrics

| Check | Baseline (`6125e92`) | Feature branch (`feat/collab-reconnect-cursors`) |
| --- | --- | --- |
| JS syntax checks (`node --check`) | clean (0.20 s) | **clean** (0.15 s) |
| Frontend Vite build (`npm --prefix frontend run build`) | clean (428 ms; wall 1.93 s; `collab`+`index` 80.68 kB gzip) | **clean** (564 ms; wall 1.98 s; `collab`+`index` 81.81 kB gzip) |
| `cargo clippy --locked --all-targets -- -D warnings` | 0 warnings (12.25 s) | **0 warnings** (4.07 s) |
| Rust unit + integration tests (`cargo test --locked`) | 41 passed, 0 failed (38.71 s wall / 6.08 s exec) | **44 passed, 0 failed** (30.37 s wall / 5.71 s exec) |
| Release binary build (`cargo build --locked --release`) | clean (32.78 s) | **clean** (36.53 s) |
| Full Chromium E2E suite (`--workers=2`) | 25/25 passed (90.88 s, incl. 32.14 s rebuild) | **27/27 passed** (65.77 s) |
| 25-session load (`collaboration-load.spec.ts`) ACK p50 / p95 / p99 | 15.2 / 35.6 / 43.2 ms | **10.2 / 22.7 / 23.2 ms** |
| 25-session load Wave 0 / 1 / 2 convergence | 858.4 / 476.1 / 472.9 ms | **885.5 / 514.4 / 466.8 ms** |
| Headed regression smoke (`--headed --workers=1`) | **Probe 1B & 1C desynced & corrupted SQLite; index 8 color collision + `opacity: 0` labels** | **2/2 passed** (15.23 s wall; 0 errors) |

### Headed reconnect & cursor timings (`--headed --workers=1`)

| Scenario | Baseline (`6125e92`) | After fix (`feat/collab-reconnect-cursors`) |
| --- | --- | ---: |
| Live reconnect (no reload) after offline edit + file replacement | Converged (1843.6 ms) | **Converged + conflict banner (911.3 ms)** |
| Reconnect race (file replaced while `subscribe_file` in flight) | **FAILED — peer empty `""`, SQLite & owner corrupted (248 B)** | **Converged byte-for-byte via `epoch_mismatch` (1180.5 ms)** |
| Initial-connect race (`reconnecting=false`, file replaced pre-WS) | **FAILED — peer, owner & SQLite doubled (256 B)** | **Converged byte-for-byte via `epoch_mismatch` (198.8 ms)** |
| 11-member color uniqueness + forced `#3b82f6` + duplicate `"Alex"` labels | Index 0 & 8 shared `#3b82f6`; labels hidden (`opacity: 0`) | **11/11 unique stable colors, `opacity >= 0.9`, all labels distinct (29.9 ms)** |
| Post-reload remote cursor visibility | Remote cursors absent until peers moved cursor | **Replayed immediately on subscribe** |
