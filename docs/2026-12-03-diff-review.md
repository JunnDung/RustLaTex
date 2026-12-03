# Human-in-the-loop AI diff review · 2026-12-03

The MCP verification at `5b74906` exercised `propose_edit`, task resolution and approval through the REST endpoint. The Copilot verification at `1cd0533cb` exercised streaming, selection rewrite acceptance and OCR. The Git history spec already checked an AI pre-accept snapshot, and the Team Editor spec checked collaboration roles, comments and chat. The new spec (`frontend/e2e/ai-diff-review.spec.ts`) connects an MCP MRTR approval task, the Diff Modal, the pre-edit snapshot contents, and an open peer CRDT editor in the same live headed browser scenario.

## Machine and protocol

Windows 11 Pro build 26200, AMD Ryzen 7 6800H (16 logical CPUs), 15.2 GiB usable RAM, Node 24.20.0, Rust 1.100.1, Playwright 1.65.2 and Chromium 159.0.8154.6. Vite 8.4.1 built the embedded frontend. Tests drove the local Axum release binary on loopback (`127.0.0.1:3147`) with a fresh SQLite database for each run. The owner (`Alice`) and peer (`Bob`) used separate browser contexts, joined using an editor invite, and stayed on their original pages throughout each decision. The agent used a scoped write token and direct JSON-RPC requests, independent of the owner's session. Dedicated smoke runs used one headed Chromium worker (`--headed --workers=1`). Full-suite runs used two headless Chromium workers (`--workers=2`). Production data and external LLM provider calls were untouched.

## Observed behavior and defect fixed

- **Accept.** The proposal appeared as `pending` in both sessions. Opening the Diff Modal rendered exact equal, deleted, and inserted lines with old and new line numbers. Clicking Accept updated both editors live and created one pre-edit snapshot (`Before accepting AI edit: ...`) whose diff contained the pre-edit `Original claim.` line. The server broadcast `snapshot_created`, `file_changed`, and `proposal_updated`, and the peer rehydrated the new Yjs document epoch without manual reload. The next MCP `tasks/get` returned `completed` with `status: "accepted"` and `resolved_by: "Alice"`.
- **Reject.** Both sessions displayed `rejected` with reviewer attribution (`Rejected by Alice`), both documents retained the original text, and the snapshot count stayed fixed. `tasks/get` returned `completed` with `status: "rejected"` (rejection is a completed elicitation carrying a rejected proposal; explicit `tasks/cancel` is covered in the MCP protocol tests).
- **Conflict (defect discovered and fixed).** With the Diff Modal open, the peer replaced the same line (`Peer amended the claim.`) and the test waited for a persisted revision and live delivery to the owner before clicking Accept.
  - **Before fix (baseline):** Browser Accept returned **HTTP 200** and silently overwrote the peer's persisted edit with `Revised claim.`.
  - **Fix:** `Database::apply_ai_proposal` (`src/db.rs`) now checks `status = 'pending'` and `base_revision = (SELECT revision FROM projects WHERE id = ?)` and commits proposal acceptance, pre-edit snapshot creation, and file replacement inside a single SQLite transaction. Both browser `POST /proposals/:id/accept` and MCP `tasks/update` share `apply_proposal` (`src/mcp.rs`), so neither path can bypass the conflict check. Browser Accept returns **HTTP 409** (`error: "conflict"`, `"Workspace changed..."`) and MCP `tasks/update` returns JSON-RPC error **`-32009`**. The proposal stays `pending`, the MRTR task stays `input_required`, both editors retain the peer's edit, and no snapshot is added. Rejecting a stale proposal remains allowed so reviewers can dismiss it cleanly.
  - **Regression tests:** `frontend/e2e/ai-diff-review.spec.ts` (`MCP diff review: conflict`) and `tests/integration_tests.rs` (`test_ai_proposal_conflict_blocks_stale_accept_and_preserves_state`).
  - **Scope note:** Freshness is checked against the project-wide revision, so a persisted edit in another file also requires a fresh proposal.

## Innovation experiment (kept)

- **Idea:** Add proactive staleness metadata (`current_revision`, `is_stale`) to `GET /api/projects/:id/proposals/:pid/diff`, render an inline `#prop-stale-banner` warning in the Diff Modal both on initial open of a stale proposal and on HTTP 409 conflict, and add a Proposal History filter (`All` / `Pending` / `History`) with `Accepted/Rejected by <reviewer>` attribution in the AI Proposals sidebar.
- **Measured result:** Frontend Vite bundle stayed compact (`index.js` 177.09 kB / 48.79 kB gzip; built in 452 ms), zero Clippy or runtime console warnings, and all 41 Rust tests + 21 Chromium E2E tests + 3 headed diff-review scenarios passed with no latency regression (accept click-to-peer remained ~129–234 ms). Kept in the commit to `main`.

## Before / After metrics

| Check | Baseline (before fix) | Branch after fix + experiment |
| --- | --- | --- |
| Rust unit + integration tests | 40 passed, 0 failed (17 unit + 23 integration) | **41 passed, 0 failed** (17 unit + 24 integration, 14.6 s) |
| `cargo clippy --locked --all-targets -- -D warnings` | 0 warnings | **0 warnings** (2.5 s) |
| Frontend Vite build (`npm --prefix frontend run build`) | clean | **clean** (452 ms; `index.js` 48.79 kB gzip) |
| Release binary build (`cargo build --locked --release`) | clean | **clean** (40.6 s) |
| Full Chromium E2E suite (`--workers=2`) | 18 passed, 0 failed | **21 passed, 0 failed** (57.7 s) |
| Dedicated headed diff-review smoke (`--headed --workers=1`) | **2 passed, 1 failed** (`conflict` returned HTTP 200 and overwrote peer edit) | **3 passed, 0 failed** (10.5 s) |

### Headed diff-review timings (`--headed --workers=1`)

| Scenario | Stage | Baseline (before fix) | Branch after fix |
| --- | --- | ---: | ---: |
| `accept` | MCP `propose_edit` -> proposal card | 23.8 ms | 20.4 ms |
| `accept` | Click Review -> diff lines verified | 75.4 ms | 67.0 ms |
| `accept` | Click Accept -> HTTP 200 | 129.0 ms | 130.3 ms |
| `accept` | Click Accept -> peer CRDT editor updated | 188.3 ms | 234.1 ms |
| `accept` | Click Accept -> MCP `tasks/get` completed | 194.3 ms | 239.0 ms |
| `reject` | MCP `propose_edit` -> proposal card | 19.9 ms | 19.7 ms |
| `reject` | Click Review -> diff lines verified | 61.6 ms | 66.2 ms |
| `reject` | Click Reject -> HTTP 200 | 31.4 ms | 29.1 ms |
| `reject` | Click Reject -> MCP `tasks/get` completed | 37.9 ms | 35.9 ms |
| `conflict` | MCP `propose_edit` -> proposal card | 24.3 ms | 21.5 ms |
| `conflict` | Click Review -> diff lines verified | 67.9 ms | 74.3 ms |
| `conflict` | Click Accept -> HTTP response | 18.4 ms (HTTP 200 — **BUG**) | **16.6 ms (HTTP 409)** |
| `conflict` | Click Accept -> MCP `tasks/get` (`input_required`) | — | 22.4 ms |

## Timing method

Playwright measures elapsed wall time (`performance.now()`) from immediately before each operation until its response or assertion. MCP-to-card starts before the JSON-RPC request. Opening the diff ends after checking the rendered line contents. Decision-to-HTTP-response starts before the Playwright click. Peer delivery ends at the first successful editor-content poll (`10/20/50 ms` intervals). The `tasks/get` sample includes preceding assertions in that scenario, including the peer check on Accept. These are single samples per scenario and include browser automation overhead.
