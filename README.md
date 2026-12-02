# RustLaTex

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)
[![Built with Rust](https://img.shields.io/badge/Built%20with-Rust-orange.svg)](Cargo.toml)
[![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28%20Stateless%20%2815%20Tools%20%C2%B7%20SSE%20%C2%B7%206%20Prompts%29-10b981.svg)](#mcp-model-context-protocol--ai-native-workflows)

**RustLaTex** is a blazing-fast, lightweight, **100% open-source and forever free (MIT)** collaborative, **AI-native & MCP-first** LaTeX IDE built with **Rust**, **Axum**, **SQLite**, **Yrs/Yjs CRDT**, **CodeMirror 6**, and **KaTeX**.

Self-host it on your own laptop, lab server, or Docker container as a single **14.6 MB** native binary — no MongoDB, no Redis, no collaborator limits, no 10-second compile timeout paywalls, and full first-class **Model Context Protocol (`2026-07-28` / MCP 2.0 Stateless + `2025-xx` dual-era compat)** support for Claude Code, Claude Desktop, Cursor, Antigravity, and local Ollama models.

---

## Why RustLaTex v0.5.0?

| Capability | Overleaf Free / Pro | Aldine (AGPL) | VS Code + LaTeX Workshop | **RustLaTex v0.5.0 (MIT)** |
|---|---|---|---|---|
| **Full-Spec MCP Server (AI Agents)** | Proprietary AI only | Basic MCP | Extensions | **MCP `2026-07-28` Stateless (`server/discover`, `subscriptions/listen` SSE, `completion/complete`, `outputSchema` + `structuredContent`, `annotations`) + `--mcp-stdio` Bridge + `2025-11-25` Compat** |
| **Human-in-the-Loop AI Diff Review** | No | No | Manual git diff | **Visual Line-by-Line AI Proposals (`propose_edit` → Diff Modal → Auto-Snapshot + Live CRDT Apply)** |
| **MCP Security & Auditability** | No | No | No | **Scoped & Revocable Agent Keys (`rlt_mcp_*`, `read`/`write`) + Live WebSocket Audit Feed + Live Inspector** |
| **Built-in AI Copilot (Local / BYOK)** | Paid Pro AI | No | Paid Copilot | **100% Free BYOK / Local Ollama Copilot (Zero Disk Key Storage) + Zero-Key AI Context Bundle** |
| **Real-time CRDT + Live Cursors** | 1 collab Free / Paid Pro | Yes (Yjs) | No | **Unlimited (Yrs/Yjs CRDT + Editor & Viewer roles)** |
| **Offline-First Editing & Auto-Merge** | No | No | Local only | **Yes (IndexedDB + `doc_epoch` + Yrs/Yjs CRDT)** |
| **Instant Live Math Preview & Hover** | No | No | Hover math only | **~60 ms KaTeX Preview + Floating Math Card + `\newcommand` + AMS Theorems + Bidirectional Sync** |
| **Error Assist & One-Click Auto-Fix** | Paid Pro AI only | Manual | Log only | **Built-in & Free (Plain hints + 1-click Auto-Fix)** |
| **DOI & arXiv BibTeX Importer + Formatter** | Paid Zotero sync | Zotero | Extension | **Built-in 1-click DOI / arXiv fetch + `.bib` formatter & duplicate detector** |
| **Git Repository & History** | Paid Pro ($200+/yr) | Native Git | Native Git | **Free Snapshots + Diff + Restore + Cloneable `.bundle` Git Repo Export** |
| **Resource Footprint** | SaaS / ~1,800 MB CE | 2 containers | ~680 MB (1 user) | **Single 14.6 MB Rust binary (8.2 MB idle / 14.7 MB for 8 active browsers)** |
| **License** | Proprietary / AGPL+Pro | AGPL-3.0 | MIT | **MIT (100% Free & Open Source)** |

### Measured Release Benchmarks (v0.5.0 Windows x64, 8 Concurrent Browsers & 25-User WS Load)

| Metric | Measured Result |
|---|---|
| Single portable release binary (embedded CodeMirror 6 + Yjs + KaTeX + MCP `2026-07-28` + SSE `--mcp-stdio` + Copilot) | **14.63 MB** |
| Server RAM at idle / with 8 concurrent browsers | **8.15 MB / 14.65 MB** |
| Keystroke → Instant KaTeX live preview (p50 / p95) | **61.6 ms / 70.8 ms** |
| Keystroke → Remote browser peer CRDT sync (p50 / p95) | **78.4 ms / 101.8 ms** |
| 25-user concurrent CRDT stress test (300 persisted SQLite WAL writes) | **588–630 writes/s** (`p50=23 ms`, `p99=40–49 ms`, 100% convergence) |
| 20-section / 20-equation / 10-table PDF build (Built-in Rust Fast-PDF) | **3 ms server / 7.7 ms E2E HTTP** |

---

## MCP (Model Context Protocol) & AI-Native Workflows

Open **⚡ MCP Studio** in the top toolbar (or the **🤖 AI & MCP Hub** sidebar) to generate scoped agent keys, inspect the live MCP `2026-07-28` server, review AI diff proposals, and watch real-time MCP tool calls.

### Full MCP `2026-07-28` (MCP 2.0 Stateless) + `2025-xx` Dual-Era Compatibility

- **Stateless Core & Discovery (`server/discover`)**:
  - Works completely statelessly with per-request `_meta["io.modelcontextprotocol/protocolVersion"]` (and `MCP-Protocol-Version` HTTP header) — no session state or `Mcp-Session-Id` required.
  - Mandatory `server/discover` advertises `supportedVersions` (`["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]`), capabilities, project-tailored `instructions`, caching hints (`ttlMs`, `cacheScope`), and `_meta["io.modelcontextprotocol/serverInfo"]`.
  - Unknown protocol versions return strict MCP `2026-07-28` **`UnsupportedProtocolVersionError` (`-32022`, HTTP `400`)** with supported version list, while OpenTelemetry `traceparent` metadata propagates cleanly through `_meta` and audit logs.
  - Dual-era backward compatibility keeps `initialize`, `notifications/initialized`, and `ping` working seamlessly for `2025-xx` clients.
- **Unified Live Push Subscriptions (`subscriptions/listen` SSE)**:
  - Clients open a single POST-response SSE stream (`subscriptions/listen`) specifying `resourcesListChanged` and `resourceSubscriptions` URIs.
  - Server immediately emits `notifications/subscriptions/acknowledged` with `io.modelcontextprotocol/subscriptionId`, then pushes live `notifications/resources/updated` and `notifications/resources/list_changed` events whenever files, builds, or review comments change — works over both Streamable HTTP AND `rustlatex --mcp-stdio`!
- **15 Annotated Tools with `outputSchema` & `structuredContent`**:
  - Every tool declares JSON Schema Draft `2020-12` **`outputSchema`** and **`annotations`** (`title`, `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`), returning both human-readable `content` (plus `resource_link` references) and typed **`structuredContent`**.
  - **Read & Navigate**: `list_files`, `read_file` (with `start_line`/`end_line` pagination), `search_project`, `get_outline_and_labels` (full TOC + broken `\ref`/`\cite` audit), `get_diagnostics`.
  - **Safe Editing & Human-in-the-Loop Diffs**: `propose_edit` (submits a visual diff proposal for human approval — even allowed on `read` keys!), `list_proposals`, `patch_file` (surgical search-and-replace with automatic pre-edit snapshot), `write_file` (full file write with automatic pre-edit snapshot).
  - **Build, Citations & Collaboration**: `compile_pdf`, `fetch_citation` (verified Crossref DOI / arXiv BibTeX — zero hallucinated references), `add_review_comment` (line-anchored live review), `post_team_chat`, `create_snapshot`, `restore_snapshot`.
- **5+ MCP Resources, URI Template & Argument Autocomplete (`completion/complete`)**:
  - `rustlatex://project/summary` — Project metadata, file list, outline, word count, broken refs/cites.
  - `rustlatex://project/diagnostics` — Latest build status, log, and structured `file:line` errors.
  - `rustlatex://project/bibliography` — Combined `.bib` sources across the project.
  - `rustlatex://project/comments` — All active & resolved review comments.
  - `rustlatex://project/files/{path}` — Dynamic URI template for any text file in the workspace.
  - `completion/complete` provides smart autocomplete for workspace file paths, academic languages, and publication venues.
- **6 Academic MCP Prompts**:
  - `fix_latex_errors`, `peer_review_manuscript`, `polish_academic_writing`, `verify_citations_and_refs`, `summarize_abstract`, `translate_academic_paper`.
- **Cache Hints**: `server/discover`, `tools/list`, `resources/list`, `resources/templates/list`, `resources/read`, and `prompts/list` return explicit `ttlMs` and `cacheScope` hints.

### Connecting Your AI Client (1-Click Config in MCP Studio)

1. **Claude Code (Streamable HTTP)**:
   ```sh
   claude mcp add --transport http rustlatex "http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp" \
     --header "Authorization: Bearer rlt_mcp_<YOUR_AGENT_KEY>"
   ```

2. **Cursor / VS Code / Windsurf (Streamable HTTP)**:
   ```json
   {
     "mcpServers": {
       "rustlatex": {
         "url": "http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp",
         "headers": { "Authorization": "Bearer rlt_mcp_<YOUR_AGENT_KEY>" }
       }
     }
   }
   ```

3. **Claude Desktop & Local Stdio Clients (Built-in `--mcp-stdio` Bridge)**:
   No Node.js or Python proxy required — the `rustlatex` binary includes a native newline-delimited JSON-RPC stdio bridge:
   ```json
   {
     "mcpServers": {
       "rustlatex": {
         "command": "rustlatex",
         "args": [
           "--mcp-stdio",
           "--url", "http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp",
           "--token", "rlt_mcp_<YOUR_AGENT_KEY>"
         ]
       }
     }
   }
   ```
   *(You can also pass `RUSTLATEX_MCP_URL` and `RUSTLATEX_MCP_TOKEN` via environment variables.)*

### Privacy-First Built-in AI Copilot & Zero-Key Context Bundle

- **Local Ollama / BYOK Copilot (`src/ai.rs`)**: Open the **🤖 AI & MCP → Copilot** sub-tab, pick **Ollama** (`http://localhost:11434/v1`), **OpenAI**, or **OpenRouter**, and run 1-click tasks (`Fix Errors`, `Polish Prose`, `To English`, `Sang Việt`, `Peer Review`, `Formula`, or custom prompts). Document rewrites automatically open as reviewable **Human-in-the-Loop AI Diff Proposals**, and API keys are **never stored on disk or in SQLite**.
- **Zero-Key AI Context Bundle**: Click **📋 Copy AI Context (No Key Needed)** (`GET /api/projects/{id}/ai/context`) to copy a clean, structured Markdown bundle (project structure, active `.tex` file, `.bib` entries, and latest build diagnostics) ready to paste into any chat LLM.

---

## Core Authoring & Collaboration Features

- **Real-Time CRDT Collaboration (`src/sync.rs`)**:
  - Rust **Yrs** backend synced with browser **Yjs + CodeMirror 6** over WebSockets with live colored multi-cursors and online team presence.
  - **Persist-before-ack guarantee**: Every CRDT update is durably committed to SQLite WAL before being acknowledged to the sender.
  - **Offline-first via IndexedDB + `doc_epoch`**: Disconnect, keep editing the same line, reconnect — all edits converge cleanly without conflict and survive server restarts, while REST/MCP overwrites increment `doc_epoch` so stale offline caches never resurrect old text.
- **Zero-Friction Access Control (`src/projects.rs`, `src/auth.rs`)**:
  - Expiring & usage-limited invite links (`/invite/<token>`) with `editor` or read-only `viewer` roles.
  - Instant invite deactivation and instant member revocation (immediately terminates live WebSockets with close code `4003` and blocks API, PDF, and ZIP access while preserving the user's unsynced local draft).
  - Scoped & revocable per-project MCP agent keys (`rlt_mcp_*`, `read` or `write` scope, optional TTL).
- **Dual-Engine Preview & Reliable PDF Builds (`src/build.rs`, `src/latex_pdf.rs`)**:
  - **Instant Preview**: Fast live academic preview powered by locally bundled **KaTeX** (zero CDN dependency!), resolving `\input`, `\cite`, `\ref`, `\newcommand` macros, AMS `theorem`/`lemma`/`proof`, `.bib` references, floating math cursor preview, and bidirectional click-to-source sync.
  - **Compiled PDF**: One active build per project keyed by saved revision. Supports **Tectonic**, **XeLaTeX**, **pdfLaTeX**, **LuaLaTeX**, AND a **zero-dependency Built-in Rust Fast-PDF Engine** (`3 ms` on 20-section papers) so you get a working multi-page PDF out of the box even with no TeX Live installed.
  - **Last-Good PDF Preservation**: If a compile fails, the previous successful PDF remains viewable with clear revision badges (`PDF rev #N` vs `Doc rev #M`) and clickable `file:line` error hints + 1-click Auto-Fixes.
- **Complete LaTeX Authoring Toolkit (`frontend/src/`)**:
  - Smart project-wide autocomplete (`\cite`, `\ref`, `\input`, `\includegraphics`, environments), real-time client linter, Project-Wide Search & Replace (`Ctrl+Shift+F`), Document Outline, BibTeX Manager with DOI/arXiv lookup & formatter, Math Symbol Palette, Visual `booktabs` Table Builder, Live Word Count, Command Palette (`Ctrl+K`), Zen Mode, Dark/Light/Sepia themes, and **English / Tiếng Việt** UI toggle.
- **Multi-File, ZIP, Git `.bundle`, History & Chat (`src/files.rs`, `src/archive.rs`, `src/git_sync.rs`, `src/history.rs`, `src/comments.rs`, `src/chat.rs`)**:
  - Upload nested `.tex`, `.bib`, `.cls`, `.sty`, and binary images with byte-for-byte ZIP import/export (path-traversal & zip-bomb protected).
  - Free named snapshots with line-by-line diffs, 1-click restore, native cloneable Git `.bundle` export, line-anchored Review Comments, and real-time Team Chat.

---

## Quick Start

### Option 1: Run Native Rust Binary (Zero Node.js or TeX Install Required)

Install [stable Rust](https://rustup.rs/), then:

```sh
git clone https://github.com/JunnDung/RustLaTex.git
cd RustLaTex
cargo run --release --locked
```

Open **http://127.0.0.1:3000** in your browser!  
All frontend assets (CodeMirror 6, Yjs, KaTeX + fonts) are embedded directly into the Rust binary.

### Option 2: Self-Host with Docker + Tectonic (Recommended for Teams)

The included [`Dockerfile`](Dockerfile) and [`docker-compose.yml`](docker-compose.yml) bundle the RustLaTex release binary with **Tectonic** for full isolated XeTeX PDF compilation:

```sh
docker compose up --build -d
```

Then open **http://127.0.0.1:3000** (or place Caddy / Nginx with HTTPS in front for Internet access).

---

## Configuration (Environment Variables)

| Variable | Default | Description |
|---|---|---|
| `RUSTLATEX_ADDR` | `127.0.0.1:3000` | Listen address (`0.0.0.0:3000` for LAN/Docker) |
| `RUSTLATEX_DB_PATH` | `data/rustlatex.db` | SQLite database file path (WAL mode) |
| `RUSTLATEX_BUILD_TIMEOUT_SECS` | `45` | Hard timeout for isolated external compiler runs |
| `RUSTLATEX_TECTONIC_BIN` | *(auto from PATH)* | Explicit path to `tectonic` binary |
| `RUSTLATEX_TECTONIC_BUNDLE` | *(unset)* | Path to local offline Tectonic bundle (`-b`) |
| `RUSTLATEX_TECTONIC_OFFLINE` | `0` | Set `1` to pass `--only-cached` and block network during builds |
| `RUSTLATEX_MCP_URL` | *(CLI flag `--url`)* | Target `/api/projects/{id}/mcp` URL when running `rustlatex --mcp-stdio` |
| `RUSTLATEX_MCP_TOKEN` | *(CLI flag `--token`)* | Scoped `rlt_mcp_*` agent token when running `rustlatex --mcp-stdio` |

---

## Development & Testing

```sh
# Run all 11 Rust release integration tests (MCP 2026-07-28 stateless/SSE, scoped keys, proposals, CRDT stress, ZIP, Git, PDF)
cargo test --release

# Strict Clippy lint check (0 warnings)
cargo clippy --all-targets -- -D warnings

# Rebuild frontend assets after editing frontend/src/*
cd frontend
npm install
npm run build
```

---

## Project Notes & License

- [Team Editor Design (Vietnamese)](docs/design.vi.md)
- [Implementation Milestones](docs/superpowers/plans/2026-12-02-team-editor.md)
- Licensed under the [MIT License](LICENSE) — 100% open-source, free forever.
