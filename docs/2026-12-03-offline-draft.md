# Offline draft durability validation · 2026-12-03

The 25-session collaboration validation (`docs/2026-12-03-collaboration-load.md`) documented a remaining durability gap:

> Offline recovery is tested once the draft's IndexedDB transaction commits. A hard reload before that transaction completes can interrupt an in-flight write.

This validation reproduces that mid-write draft loss live in headed Chromium on baseline `abfe505`, hardens the client-side draft persistence path with zero new runtime dependencies, adds dedicated Playwright regression coverage (`frontend/e2e/offline-draft-durability.spec.ts`), and verifies full-suite convergence against SQLite.

## Machine and protocol

Windows 11 Pro build 26200, AMD Ryzen 7 6800H (16 logical CPUs), 15.2 GiB usable RAM, Node 24.20.0, Rust 1.100.1, Playwright 1.65.2 (`chromium-1255`), Vite 8.4.1. Tests drove the local Axum release binary on loopback (`127.0.0.1:3149`) with a fresh disposable SQLite database per run stored on `D:`. Cargo shared its target directory on `D:` (`D:\Github\RustLaTex\target`). Dedicated smoke runs used one headed Chromium worker (`--headed --workers=1`). Full-suite runs used two headless Chromium workers (`--workers=2`).

## Reproduction and root cause (baseline `abfe505`)

1. Open a newly created project, wait until `Synced · #N` and initial Yjs state hydration complete.
2. Block the project WebSocket (`**/ws/projects/**` closed with code `1012`) to simulate an offline/unreachable sync server, and reload once so the editor runs offline against its local IndexedDB copy.
3. Intercept `IDBObjectStore.prototype.add` on the `rustlatex:*` `updates` store and abort the in-flight IndexedDB transaction before `tx.oncomplete`, replicating a browser hard reload interrupting an uncommitted IndexedDB write.
4. Insert `% MIDWRITE-OFFLINE-DRAFT-<ts>\n` at line 1 via keyboard input and immediately trigger a hard reload (`page.reload()`).

**Observed on baseline (`abfe505`, headed Chromium):**
- **Draft lost:** After reload, `getEditorDoc(page)` reverted completely to the starter template (`\documentclass{article} ... Write your first paragraph here.`); `MIDWRITE-OFFLINE-DRAFT-1796275981262` vanished (`has marker=false`, `abortedIdbWrites=1`).
- **Unhandled runtime error:** `y-indexeddb` invoked `lib0/indexeddb`'s `addAutoKey` without awaiting `tx.oncomplete` or attaching a rejection handler, leaking an uncaught `pageerror: AbortError: The transaction was aborted, so the request cannot be fulfilled.`.
- **False local-save acknowledgment:** `CollabEditorController` transitioned `#sync-badge` to `Offline — saved locally` immediately upon `sendWs` returning `false`, before any IndexedDB transaction committed.

## Durability fix design

Replaced the fire-and-forget `y-indexeddb` write path in `frontend/src/editor.js` with a compact, zero-dependency `DurableDraftPersistence` using the exact same IndexedDB database name (`rustlatex:${projectId}:${memberId}:${fileId}:e${docEpoch}`) and object stores (`updates`, `custom`):

- **Synchronous Write-Ahead Journal (WAL):** Every local `Y.Doc` update synchronously appends its compact base64 Yjs delta to `localStorage` (`rustlatex.draftwal.v1:${projectId}:${memberId}:${fileId}`) inside `doc.on('update')`, before any asynchronous IndexedDB transaction starts. Because Yjs updates are mathematically idempotent CRDT operations, replaying a WAL update that already reached IndexedDB is always a safe no-op.
- **Verified `IDBTransaction.oncomplete` commits:** Local and remote updates are serialized through `commitIdbUpdates()`, which resolves `true` **only** inside `tx.oncomplete` (never `req.onsuccess`), attaches explicit `req.onerror`, `tx.onabort`, and `tx.onerror` handlers so aborted mid-write transactions never throw uncaught rejections, and retries transient aborts with bounded backoff (`400 ms` up to `4000 ms`). WAL entries are pruned **only** after `tx.oncomplete` confirms durable IndexedDB persistence.
- **Unload durability flush:** `pagehide` and `beforeunload` listeners synchronously flush any pending WAL updates and snapshot an unsynced draft marker (`rustlatex.unsynced.v1:${projectId}:${memberId}:${fileId}`) before navigation tears down the page (without blocking reload with a browser modal).
- **Reload WAL replay and SQLite epoch reconciliation:** On startup, `DurableDraftPersistence._init()` reads IndexedDB plus any same-epoch WAL entries, replays the WAL idempotently into `this.doc`, commits the replayed updates durably into IndexedDB (`await tx.oncomplete`), clears the WAL only after commit, and then runs `requestServerSync()`. On reconnect (`ws.onopen`), the workspace stays in `Syncing…` until `sync_state` / `ack` confirms SQLite persistence. If the server's `doc_epoch` advanced while the client held an unsynced draft from an older epoch, stale-epoch CRDT bytes are never merged into the new epoch.

## Innovation experiment (kept)

- **Idea:**
  1. **Honest local draft status indicator:** Expose `data-draft-state` (`saving` / `saved` / `synced`) on `#sync-badge` and distinguish `Offline — saving draft…` (while an IndexedDB commit is in-flight or retrying) from `Offline — draft saved locally` (only after `tx.oncomplete` confirms durability), localized in EN and VI (`frontend/src/i18n.js`).
  2. **Superseded epoch conflict notice:** When the server replaces a file (`doc_epoch` advances) while the browser still holds an unsynced offline draft from an earlier epoch, load the authoritative SQLite epoch cleanly and surface a non-blocking `#draft-conflict-banner` with **Copy Offline Draft** (reconstructed from the old epoch's IndexedDB + WAL) and **Dismiss** controls.
- **Measured result:** Removing `y-indexeddb` from the runtime bundle shrank `collab.js` from `97.46 kB` (`29.80 kB` gzip) to `94.75 kB` (`28.86 kB` gzip); total JS across `collab.js` + `index.js` increased by only `+2.09 kB` gzip (`78.59 kB` -> `80.68 kB` gzip). Vite build remained sub-second (`682 ms`), 25-session collaboration convergence stayed steady (`848.0 / 592.5 / 558.9 ms`), and all 4 headed offline-draft scenarios plus all 25 full-suite Chromium E2E tests passed with zero runtime console errors. Kept in the commit to `main`.

## Before / After metrics

| Check | Baseline (`abfe505`) | Feature branch (`feat/offline-draft-durability`) |
| --- | --- | --- |
| JS syntax checks (`node --check`) | clean | **clean** (0.30 s) |
| Frontend Vite build (`npm --prefix frontend run build`) | clean (758 ms; wall 2.51 s; `collab`+`index` 78.59 kB gzip) | **clean** (682 ms; wall 1.98 s; `collab`+`index` 80.68 kB gzip) |
| `cargo clippy --locked --all-targets -- -D warnings` | 0 warnings (24.50 s cold worktree) | **0 warnings** (1.98 s) |
| Rust unit + integration tests (`cargo test --locked`) | 41 passed, 0 failed (40.95 s cold / 7.20 s exec) | **41 passed, 0 failed** (13.64 s / 8.22 s exec) |
| Release binary build (`cargo build --locked --release`) | clean (44.27 s) | **clean** (57.36 s) |
| Full Chromium E2E suite (`--workers=2`) | 20/21 passed (1 transient `instant-preview` race; passed 2/2 on retry) | **25 passed, 0 failed** (69.68 s) |
| Headed offline-draft smoke (`--headed --workers=1`) | **1 passed, 1 failed** (mid-write reload lost draft + `AbortError` `pageerror`) | **4 passed, 0 failed** (16.86 s) |

### Headed offline-draft timings (`--headed --workers=1`)

| Scenario | Stage | Baseline (`abfe505`) | Feature branch after fix |
| --- | --- | ---: | ---: |
| Clean offline reload | Reload -> draft restored offline | 74.3 ms | 176.6 ms (78.2 ms on first run) |
| Clean offline reload | Reconnect -> SQLite converged | 1345.6 ms | 1345.4 ms |
| Hard reload mid-IDB-write | Post-reload draft intact | **LOST (`false`) + `AbortError`** | **INTACT (209.8 ms; 74.8 ms on first run)** |
| Hard reload mid-IDB-write | Reconnect -> SQLite converged | — | **1912.4 ms (0 runtime errors)** |
| Immediate un-mocked hard reload | Reload -> draft restored offline | — | 98.2 ms |
| Immediate un-mocked hard reload | Reconnect -> SQLite converged | — | 1916.9 ms |
| Server epoch advance conflict | Reconcile to SQLite + copy/dismiss banner | — | 1.2 s total scenario |

## Timing method

Playwright measures elapsed wall time (`performance.now()`) around `page.reload()` until the expected draft text and badge state appear in the live editor, and from unblocking the WebSocket route until the SQLite-backed file API returns the exact converged document. Reconnect times include the client's exponential WebSocket reconnect backoff timer (`1000 ms` initial delay) plus `sync_state` / `ack` round-trip. All temporary SQLite databases on `D:` were removed after each run.
