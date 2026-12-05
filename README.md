# RustLaTex

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)
[![Built with Rust](https://img.shields.io/badge/Built%20with-Rust-orange.svg)](Cargo.toml)
[![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28%20Stateless%20%2B%20Tasks%20%2818%20Tools%20%C2%B7%20SSE%20%C2%B7%207%20Prompts%29-10b981.svg)](#mcp-model-context-protocol--ai-native-workflows)

**RustLaTex** is a blazing-fast, lightweight, **100% open-source and forever free (MIT)** collaborative, **AI-native & MCP-first** LaTeX IDE built with **Rust**, **Axum**, **SQLite**, **Yrs/Yjs CRDT**, **CodeMirror 6**, **Vite 8 (Rolldown)**, and **KaTeX 0.19**.

Self-host it on your own laptop, lab server, or Docker container as a single **16.3 MB** native binary — no MongoDB, no Redis, no collaborator limits, no 10-second compile timeout paywalls, and full first-class **Model Context Protocol (`2026-07-28` Stateless Core + Official `io.modelcontextprotocol/tasks` MRTR Extension + `2025-xx` dual-era compat)** support for Claude Code, Claude Desktop, Cursor, Antigravity, and local Ollama models.

---

## Why RustLaTex v0.6.0?

| Capability | Overleaf Free / Pro | Aldine (AGPL) | VS Code + LaTeX Workshop | **RustLaTex v0.6.0 (MIT)** |
|---|---|---|---|---|
| **Full-Spec MCP Server (AI Agents)** | Proprietary AI only | Basic MCP | Extensions | **MCP `2026-07-28` Stateless + Official `io.modelcontextprotocol/tasks` (MRTR `input_required`), 18 Annotated Tools (`outputSchema` + `structuredContent`), `subscriptions/listen` SSE, `completion/complete` + `--mcp-stdio` Bridge** |
| **Streaming AI Copilot + Image-to-LaTeX OCR** | Paid Pro AI | No | Paid Copilot + Mathpix | **100% Free SSE Streaming BYOK / Local Ollama Copilot (Qwen3 / GPT-5 / Claude 4.6 / Gemini 2.5), Selection-Aware Rewrites, Auto Model Detection & Multimodal Vision Image→LaTeX OCR** |
| **Human-in-the-Loop AI Diff Review** | No | No | Manual git diff | **Visual Line-by-Line AI Proposals (`propose_edit` → Diff Modal → Auto-Snapshot + Live CRDT Apply + MCP MRTR Sync)** |
| **Literature Search & Citations** | Paid Zotero sync | Zotero | Extension | **Free 250M+ Paper Search via OpenAlex + 1-click DOI / arXiv BibTeX + Missing/Unused Citation Audit & Formatter** |
| **Publication Readiness & arXiv Packager** | Manual | Manual | CLI scripts | **Live 0–100 Venue Readiness Audit (NeurIPS/ICML/ICLR/IEEE/ACM/Thesis), TODO-Leak Detector & 1-Click arXiv `.tar.gz`/`.zip` (Flattened + Comment-Stripped), Markdown & HTML Export** |
| **Bidirectional PDF SyncTeX** | Yes | Yes | Yes | **Built-in Forward & Reverse SyncTeX (`tectonic --synctex`, `pdflatex -synctex=1`, AND Built-in Rust Fast-PDF Line Map)** |
| **Real-time CRDT + Live Cursors** | 1 collab Free / Paid Pro | Yes (Yjs) | No | **Unlimited (Yrs/Yjs CRDT + Offline IndexedDB + Editor & Viewer roles)** |
| **Instant Live Math & Algorithm Preview** | No | No | Hover math only | **~25–34 ms KaTeX 0.19 Preview (`algorithm`, `theorem`, `lstlisting`/`minted`, `\footnote`, `\newcommand`, Floating Math Card, Click-to-Source)** |
| **Git Repository & History** | Paid Pro ($200+/yr) | Native Git | Native Git | **Free Snapshots + Diff + Restore + Cloneable `.bundle` Git Repo Export** |
| **Resource Footprint** | SaaS / ~1,800 MB CE | 2 containers | ~680 MB (1 user) | **Single 16.3 MB Rust binary (8.7 MB idle / 15.1 MB for 8 active browsers)** |
| **License** | Proprietary / AGPL+Pro | AGPL-3.0 | MIT | **MIT (100% Free & Open Source)** |

### Measured Release Benchmarks (v0.6.0 Windows x64, Rust Unit & Integration Suite + Headed Chromium)

| Metric | Measured Result |
|---|---|
| Single portable release binary (embedded CodeMirror 6 + Yjs + KaTeX 0.19 + Vite 8 + MCP `2026-07-28` + Tasks MRTR + SyncTeX + arXiv `.tar.gz` + Streaming Copilot/OCR) | **16.32 MB** (`17,115,136` bytes; `1.97 MB` embedded `web/dist` across 66 files) |
| Frontend production build time (Vite 8.4.1 + Rolldown) | **411 ms** warm median (`407–419 ms`, `n=5`; cold `532 ms`) |
| Server RAM at idle / with 8 concurrent browsers | **8.74 MB / 15.13 MB** RSS (`2.57 MB / 6.89 MB` private, 2-trial median) |
| Keystroke → Instant KaTeX live preview (p50 / p95, `n=40`) | **25.3 ms / 29.3 ms** painted small (`23.9 / 26.7 ms` DOM) · **33.9 ms / 38.3 ms** painted 20-sec doc (`32.4 / 36.4 ms` DOM) |
| Keystroke → Remote browser peer CRDT sync (p50 / p95, `n=40`) | **22.6 ms / 23.7 ms** remote editor DOM · **44.8 ms / 46.3 ms** remote painted KaTeX preview |
| 25-user concurrent CRDT stress test (300 persisted SQLite WAL writes) | **657–903 writes/s** live disk WAL (`p50=9.1–14.7 ms`, `p99=64–107 ms`, 100% convergence) · **475–605 writes/s** Rust in-memory suite (`p50=23.5–32.7 ms`, `p99=40–59 ms`) |
| 20-section / 20-equation / 10-table PDF build + SyncTeX index (Built-in Rust Fast-PDF) | **1 ms p50 server (`p95=3 ms`) / 2.8–4.1 ms p50 E2E HTTP** (`p95=3.7–5.6 ms`, cold `10–11 ms` server, 4-page PDF + 71 SyncTeX anchors) |

> Reproduce every figure locally against a compiled release binary with `node scripts/benchmark-release.mjs --headed` (or `npm --prefix frontend run bench:release`). Full methodology and machine protocol: [`docs/2026-12-03-benchmarks.md`](docs/2026-12-03-benchmarks.md).

---

## MCP (Model Context Protocol) & AI-Native Workflows

Open **⚡ MCP & Git** in the top toolbar (or the **🤖 AI & MCP** sidebar) to generate scoped agent keys, inspect the live MCP `2026-07-28` server, review AI diff proposals, transcribe screenshots to LaTeX, and watch real-time MCP tool calls.

### Full MCP `2026-07-28` (Stateless Core + Official Tasks Extension + `2025-xx` Dual-Era Compat)

- **Stateless Core, Discovery (`server/discover`) & Routing Headers**:
  - Works 100% statelessly with per-request `_meta["io.modelcontextprotocol/protocolVersion"]`, `MCP-Protocol-Version`, `Mcp-Method`, and `Mcp-Name` headers — no session state or handshake required.
  - Mandatory `server/discover` advertises `supportedVersions` (`["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]`), `capabilities`, `extensions["io.modelcontextprotocol/tasks"]`, project-tailored `instructions`, caching hints (`ttlMs`, `cacheScope`), and `_meta["io.modelcontextprotocol/serverInfo"]`.
  - Unknown protocol versions return strict MCP `2026-07-28` **`UnsupportedProtocolVersionError` (`-32022`, HTTP `400`)**, while OpenTelemetry `traceparent` metadata propagates cleanly into responses and audit logs.
  - Dual-era backward compatibility keeps `initialize`, `notifications/initialized`, and `ping` working seamlessly for `2025-xx` clients.
- **Official Tasks Extension (`io.modelcontextprotocol/tasks`, SEP-2663) & MRTR `input_required`**:
  - Supports **`tasks/get`**, **`tasks/update`**, and **`tasks/cancel`** across standard lifecycle states (`working`, `input_required`, `completed`, `failed`, `cancelled`).
  - **Async Background Compiles**: Calling `compile_pdf` with `async_task: true` (or tasks client capability) immediately returns `CreateTaskResult` (`resultType: "task"`, `taskId`, `pollIntervalMs`, `ttlMs`); polling `tasks/get` returns the final build result inline once complete.
  - **Human-in-the-Loop MRTR (`input_required`)**: Calling `propose_edit` with `await_approval: true` enters `input_required` with an `elicitation/create` payload and syncs live with human Accept/Reject clicks in RustLaTex's Diff UI or via `tasks/update`.
- **Unified Live Push Subscriptions (`subscriptions/listen` SSE)**:
  - Single POST-response SSE stream emitting `notifications/subscriptions/acknowledged` followed by live `notifications/resources/updated` and `notifications/resources/list_changed` events over both Streamable HTTP AND `rustlatex --mcp-stdio`.
- **18 Annotated Tools with `outputSchema` & `structuredContent`**:
  - Every tool declares JSON Schema Draft `2020-12` **`outputSchema`** and **`annotations`** (`title`, `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`), returning both human-readable `content` (plus `resource_link`) and typed **`structuredContent`**.
  - **Read & Navigate**: `list_files`, `read_file` (with line pagination), `search_project`, `get_outline_and_labels`, `get_diagnostics`.
  - **Safe Editing & Human-in-the-Loop Diffs**: `propose_edit` (with optional `await_approval` MRTR task), `list_proposals`, `patch_file`, `write_file`.
  - **Build, Literature & Publication**: `compile_pdf` (with optional `engine` override and `async_task`), `search_literature` (free OpenAlex 250M+ paper search), `fetch_citation` (verified DOI / arXiv / OpenAlex fallback), `audit_manuscript_readiness` (venue & arXiv pre-flight score), `export_arxiv_package` (flattened, comment-stripped `.tar.gz`/`.zip`).
  - **Collaboration & History**: `add_review_comment`, `post_team_chat`, `create_snapshot`, `restore_snapshot`.
- **5 Built-in Resources + Project File Template & Argument Autocomplete (`completion/complete`)**:
  - `rustlatex://project/summary`, `rustlatex://project/diagnostics`, `rustlatex://project/bibliography`, `rustlatex://project/comments`, `rustlatex://project/readiness`, plus `rustlatex://project/files/{path}` (enumerating every non-binary file in the project).
- **7 Academic MCP Prompts**:
  - `fix_latex_errors`, `peer_review_manuscript`, `polish_academic_writing`, `verify_citations_and_refs`, `summarize_abstract`, `translate_academic_paper`, `prepare_arxiv_submission`.

### Running the MCP Server & Connecting a Client

1. **Start the RustLaTex server** (embeds the Streamable HTTP MCP server on the same port):
   ```sh
   RUSTLATEX_ADDR=127.0.0.1:3000 RUSTLATEX_DB_PATH=data/rustlatex.db cargo run --release --locked
   # Or run the compiled binary directly:
   ./target/release/rustlatex
   ```

2. **Create a project and mint a scoped MCP token (`rlt_mcp_*`)**:
   - **Via UI**: Open `http://127.0.0.1:3000`, create/open a project, click **⚡ MCP & Git**, pick scope (`write` for direct edits + proposals + compile, or `read` for read-only + safe diff proposals), and click **Create MCP Key** (copies ready-to-use client configs).
   - **Via REST API** (for headless/automated setups):
     ```sh
     # 1) Create a project (returns project.id and member_token)
     curl -sS -X POST http://127.0.0.1:3000/api/projects \
       -H "Content-Type: application/json" \
       -d '{"title":"My Paper","owner_name":"Alice","template":"neurips"}'

     # 2) Mint a scoped MCP agent token (returns secret: "rlt_mcp_...")
     curl -sS -X POST http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp/tokens \
       -H "Authorization: Bearer <MEMBER_TOKEN>" \
       -H "Content-Type: application/json" \
       -d '{"label":"Claude Code","scope":"write","expires_in_seconds":604800}'
     ```

3. **Streamable HTTP Endpoint & Headers**:
   - **Endpoint**: `POST http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp` (`GET` returns HTTP `405 Method Not Allowed` with `Allow: POST` per the Streamable HTTP spec).
   - **Headers**:

     | Header | Required | Purpose |
     |---|---|---|
     | `Authorization` | Yes | `Bearer rlt_mcp_<YOUR_AGENT_KEY>` (or a project member token) |
     | `Content-Type` | Yes | `application/json` (JSON-RPC 2.0 request payload) |
     | `Accept` | Recommended | `application/json, text/event-stream` (`text/event-stream` for `subscriptions/listen` SSE) |
     | `MCP-Protocol-Version` | Optional | Defaults to `2026-07-28`; supports `2026-07-28`, `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05` (unknown versions return HTTP `400` / JSON-RPC `-32022`) |
     | `Mcp-Method` / `Mcp-Name` | Optional | Stateless routing headers (sent automatically by `--mcp-stdio`) |
     | `traceparent` | Optional | W3C OpenTelemetry trace context (echoed in response `_meta.traceparent` and audit logs) |

4. **Connect Your AI Client (1-Click Config in MCP Studio)**:
   - **Claude Code (Streamable HTTP)**:
     ```sh
     claude mcp add --transport http rustlatex "http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp" \
       --header "Authorization: Bearer rlt_mcp_<YOUR_AGENT_KEY>"
     ```
   - **Cursor / VS Code / Windsurf (Streamable HTTP)**:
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
   - **Claude Desktop & Local Stdio Clients (Built-in `--mcp-stdio` Bridge)**:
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
     Or launch the bridge directly with environment variables:
     ```sh
     RUSTLATEX_MCP_URL="http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp" \
     RUSTLATEX_MCP_TOKEN="rlt_mcp_<YOUR_AGENT_KEY>" \
     rustlatex --mcp-stdio
     ```
   - **MCP Inspector (`@modelcontextprotocol/inspector`)**: Select **Streamable HTTP**, set URL to `http://127.0.0.1:3000/api/projects/<PROJECT_ID>/mcp`, and add header `Authorization: Bearer rlt_mcp_<YOUR_AGENT_KEY>` (or select **STDIO** with command `rustlatex` and args `--mcp-stdio --url ... --token ...`).

### Privacy-First Streaming AI Copilot & Image-to-LaTeX Vision OCR

- **Live SSE Streaming Copilot (`src/ai.rs`)**: Open **🤖 AI & MCP → Copilot**, choose a preset (**Ollama `qwen3-coder:latest`**, **OpenAI `gpt-5-mini`**, **OpenRouter `anthropic/claude-sonnet-4.6`**, or **Google Gemini `gemini-2.5-flash`**) or click **🔍 Models** to auto-detect local/provider models as clickable chips. Highlight any passage in the editor for surgical **Selection-Aware Rewrites** (line-windowed splicing preserves duplicate text elsewhere in the file), watch thinking status and output tokens stream live over SSE, and review every document rewrite in the **Human-in-the-Loop Diff Modal** (auto-snapshot before apply). API keys are held **strictly in memory for the current session** and are **never stored in `localStorage`, on disk, or in SQLite**.
- **Image-to-LaTeX Vision OCR (`🤖 AI & MCP → 📷 OCR`)**: Paste (`Ctrl+V` anywhere in the OCR tab), drop, or upload a screenshot of handwritten math, textbook equations, or tables → transcribe via any Vision LLM (e.g., local Ollama `qwen3-vl:2b` / `qwen3-vl:latest`, `gpt-5-mini`, `gemini-2.5-flash`) → inspect the **live KaTeX render** (`equation`, `align`, `gather` supported) and insert at cursor in one click.
- **Zero-Key AI Context Bundle**: Click **📋 Copy AI Context (No Key Needed)** (`GET /api/projects/{id}/ai/context`) to copy a structured Markdown bundle (project files, section outline, active `.tex`, `.bib` entries, and latest build diagnostics) for any external LLM chat.

#### Running Copilot & Vision OCR Locally with Ollama (100% Free & Private)

1. **Install and start Ollama** (listens on `http://localhost:11434`):
   ```sh
   # Start the local Ollama daemon (if the desktop app isn't already running)
   ollama serve
   ```
2. **Pull a local text/coding model for Copilot and a Vision model for OCR**:
   ```sh
   # Copilot text/LaTeX model (choose qwen3-coder for best quality, or lightweight qwen3:1.7b for ~1.4 GB VRAM)
   ollama pull qwen3-coder
   # Lightweight alternative: ollama pull qwen3:1.7b

   # Vision OCR model (qwen3-vl:2b is ~1.9 GB and fits easily on 6 GB GPUs; or pull qwen3-vl for larger size)
   ollama pull qwen3-vl:2b
   ```
3. **Connect inside RustLaTex**:
   - Open a project → click **🤖 AI & MCP** in the left rail → **Copilot** tab.
   - Click the **Ollama (Qwen3)** preset (`http://localhost:11434/v1`), leave **API Key** blank, and click **🔍 Models** to detect installed models and pick one from the clickable chips.
   - Highlight lines in the editor to see the live `🎯 Lx–y` badge, click **✍️ Polish Sel** (or enter a custom rewrite prompt), watch tokens stream over SSE, and click **✅ Accept & Apply** in the Diff Modal.
   - Switch to **📷 OCR**, pick your vision model (e.g. `qwen3-vl:2b`), choose **∑ Equation**, **⊞ Table**, or **📄 Page**, paste (`Ctrl+V`) / drop / upload an image, click **✨ Convert Image → LaTeX**, verify the live KaTeX preview, and click **Insert LaTeX at Cursor**.
   - Optional: raise `RUSTLATEX_AI_TIMEOUT_SECS` (default `180`) if running large local vision models on CPU.

---

## Publication Readiness, OpenAlex Literature Search & Multi-Format Export

- **OpenAlex Academic Paper Search (`src/bibtex.rs`)**: Search 250M+ peer-reviewed papers by title, topic, or author directly in the **📚 BibTeX** sidebar (free, zero API key, CC0 metadata with citation counts & OA links; uses OpenAlex `select=` field projection for ~72% smaller responses) alongside DOI (Crossref) / arXiv fetch, comment-aware missing/unused/duplicate citation audit badges, and 1-click balanced-brace `.bib` formatting.
- **Publication Readiness & arXiv Packager (`src/export.rs`, `src/git_sync.rs`)**: Open **📊 Readiness & Export** in the top bar for a live **0–100 submission score** against venue budgets (**NeurIPS 9p**, **ICML 8p**, **ICLR 10p**, **IEEE 6p**, **ACM 10p**, **Thesis 120p**), document-order section word-count breakdown, clickable TODO/comment-leak warnings, and 1-click downloads:
  - **arXiv `.tar.gz` / `.zip` / Flattened `.tex`** (recursively inlines `\input`/`\include` including `./` and relative subpaths, safely strips `%` comments while preserving `\%`, `%!TEX`/`%!BIB` magic directives, and verbatim code blocks, and excludes auxiliary junk files such as `.aux`, `.log`, `.out`, `.synctex.gz`, and root `.pdf`).
  - **Clean GitHub-Flavored Markdown (`.md`)** preserving `$...$` / `$$...$$` (`aligned`) math, headings, theorems, lists, and valid GFM tables (`| --- |`).
  - **Standalone Printable HTML (`.html`)** with semantic headings, tables, lists, blockquotes, code blocks, preserved math spans, and `@media print` styling, plus a native cloneable **Git `.bundle`** containing snapshot commit history.

### Verifying Literature Search, Readiness & Exports Locally (Zero API Keys Required)

OpenAlex, Crossref DOI, and arXiv lookups work out of the box with **no API key, account, or sign-up**:

1. **Start RustLaTex** (`cargo run --release --locked`) and create a multi-section project (e.g., **NeurIPS / ICLR ML Paper** or **Multi-File Research Article**).
2. **BibTeX Sidebar (`📚`)**:
   - Enter a topic/title (e.g. `Attention Is All You Need`) and click **🌐 Search OpenAlex** → verify papers return with citation counts and OA `Link ↗`, then click **+ Import** to append to `references.bib`.
   - Paste an arXiv ID (`1706.03762`) or DOI (`10.1038/nature14539` or `10.1145/3292500.3330701`) and click **Fetch DOI/arXiv** → verify formatted BibTeX is appended cleanly.
   - Check live **missing / unused / duplicate** citation badges and click **✨** (`Format .bib`) to sort and align all entries.
3. **Readiness & Export Modal (`📊 Readiness & Export`)**:
   - Switch between venue budgets (**NeurIPS**, **ICML**, **ICLR**, **IEEE**, **ACM**, **Thesis**), review the 0–100 score, section word counts, and click any TODO/comment-leak chip to jump directly to the source line.
   - Download all 6 formats (**arXiv `.tar.gz`**, **arXiv `.zip`**, **Flattened `.tex`**, **Markdown `.md`**, **Standalone HTML `.html`**, and **Git `.bundle`**) and verify locally:
     ```sh
     tar -tzf <paper>-arxiv.tar.gz          # confirms inlined main.tex, references.bib, and no aux junk
     git clone <paper>.bundle cloned-paper  # clones full snapshot commit history as a standard Git repo
     ```

---

## Core Authoring & Collaboration Features

- **Real-Time CRDT Collaboration (`src/sync.rs`)**: Rust **Yrs** + browser **Yjs + CodeMirror 6** over WebSockets with live colored multi-cursors, **persist-before-ack** SQLite WAL durability, offline-first **IndexedDB + `doc_epoch`**, and instant member revocation (`4003`).
- **Dual-Engine Preview & Bidirectional SyncTeX (`src/build.rs`, `src/latex_pdf.rs`)**:
  - **Instant Preview**: Locally bundled **KaTeX 0.19** resolving `\input`, `\cite`, `\ref`, `\newcommand`, AMS `theorem`/`proof`, `algorithm`/`algorithmic`, `lstlisting`/`minted`, `tcolorbox`, `\footnote`, floating math hover card, and click-to-source sync.
  - **Compiled PDF + SyncTeX**: Supports **Tectonic (`--synctex`)**, **XeLaTeX / pdfLaTeX / LuaLaTeX (`-synctex=1`)**, AND a **zero-dependency Built-in Rust Fast-PDF Engine** with automatic source-to-page SyncTeX anchors, forward/reverse SyncTeX buttons (`🎯 Sync Cursor → PDF` / `↩ PDF → Source`), page/zoom controls, last-good PDF preservation, and 1-click Error Auto-Fixes.
- **8 Built-in Academic Templates (`src/templates.rs`)**: Multi-File Research Article, **NeurIPS / ICLR ML Paper**, **Master's / PhD Thesis**, IEEE Conference Paper, Báo cáo Khoa học (Tiếng Việt), Modern Academic & Tech CV, Presentation Slides, and Minimal Article.
- **Complete Authoring Toolkit**: Smart project-wide autocomplete (`\cite`, `\ref`, `\input`, `\includegraphics`), live linter, Project-Wide Search & Replace (`Ctrl+Shift+F`), Document Outline, Math Symbol Palette, Visual `booktabs` Table Builder, **Live Word Goal Progress Bar**, Command Palette (`Ctrl+K`), Zen Mode, Dark/Light/Sepia themes, and **English / Tiếng Việt** UI toggle.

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
All frontend assets (CodeMirror 6, Yjs, KaTeX 0.19 + fonts) are embedded directly into the Rust binary.

### Option 2: Self-Host with Docker + Tectonic (Recommended for Teams)

The included [`Dockerfile`](Dockerfile) (Node 24 LTS + Rust + static musl **Tectonic 0.17.0** for `amd64`/`arm64`, **310 MB** lean runtime image, unprivileged user, graceful `SIGTERM` shutdown) and [`docker-compose.yml`](docker-compose.yml) bundle RustLaTex with **Tectonic** for full isolated XeTeX PDF compilation + SyncTeX, persistent SQLite storage (`/data`), and a persistent Tectonic bundle cache (`/var/cache/tectonic`):

```sh
# Build and start in the background on http://127.0.0.1:3000
docker compose up --build -d

# Or bind a custom host port if 3000 is already in use:
RUSTLATEX_PORT=3080 docker compose up --build -d

# Verify health and resolved TeX engine ("resolved_auto_engine": "tectonic")
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS http://127.0.0.1:3000/api/capabilities
```

#### Verified Docker Operations & Notes

- **First-run Tectonic cache warm-up**: On a fresh `tectonic_cache` volume, the very first TeX compilation downloads the LaTeX format and requested packages into `/var/cache/tectonic` (~44 MB, ~2–4 minutes depending on network speed). `docker-compose.yml` defaults `RUSTLATEX_BUILD_TIMEOUT_SECS=300` so the first build succeeds out of the box; all subsequent warm builds complete in **~1.6–2.5 s** (virtually identical to native Tectonic).
- **Air-gapped offline builds**: Once the cache volume is warm, restart with `RUSTLATEX_TECTONIC_OFFLINE=1 docker compose up -d` to pass `--only-cached` and block outbound network access during compiles.
- **Data & cache persistence**: SQLite WAL state (`rustlatex_data` → `/data`) and TeX packages (`tectonic_cache` → `/var/cache/tectonic`) survive both `docker compose restart` and `docker compose down && docker compose up -d`. `rustlatex` handles Unix `SIGTERM` cleanly (`ExitCode=0` in `<1 s`) so SQLite flushes on shutdown.
- **Connecting containerized Copilot & Vision OCR to host Ollama**: `docker-compose.yml` maps `host.docker.internal:host-gateway`, so set the Copilot/OCR Base URL to `http://host.docker.internal:11434/v1` when Ollama runs on the Docker host.
- **Automated Docker smoke check & E2E verification**:
  ```sh
  # Verify health, Tectonic capabilities, PDF + SyncTeX, graceful SIGTERM (ExitCode=0), and persistence across down+up:
  node scripts/docker-smoke.mjs --project rustlatex-smoke --port 3080

  # Run the full 12-spec Playwright E2E suite against the running container:
  RUSTLATEX_E2E_BASE_URL=http://127.0.0.1:3080 \
  RUSTLATEX_E2E_MOCK_HOST=host.docker.internal \
  npm --prefix frontend run test:e2e
  ```

### External TeX Engine Setup (Windows & Native Hosts)

RustLaTex works out of the box with **zero external TeX binaries** using its built-in Rust Fast-PDF engine, and automatically upgrades to full TeX typesetting + `.synctex.gz` SyncTeX whenever an external engine is installed.

#### Engine Discovery, Selection & Fallback

- **Discovery order (`auto`)**: `tectonic` (`RUSTLATEX_TECTONIC_BIN` if set, otherwise `PATH`) → `xelatex` → `pdflatex` → `lualatex` → `builtin` (Rust Fast-PDF).
- **UI & API transparency**: `GET /api/capabilities` reports every engine's availability plus `resolved_auto_engine`, and the toolbar selector labels `auto` dynamically (e.g. `Auto (Tectonic)` or `Auto (Fast-PDF)`). Both REST builds (`POST /api/projects/{id}/builds`) and MCP `compile_pdf` (sync and async `io.modelcontextprotocol/tasks`) honor the requested `engine` or project compiler.
- **No external engine installed**: `auto` transparently falls back to `builtin` (Rust Fast-PDF, `<5 ms`, zero dependencies, with line-level SyncTeX). Unavailable engines appear disabled as `(N/A)` in the UI and return HTTP `400` if explicitly requested via API or MCP.

#### Installing Tectonic on Windows (Official Release Binary, MIT)

Install the official prebuilt Windows x64 binary (`tectonic 0.17.0`, matching the [`Dockerfile`](Dockerfile)) into `%USERPROFILE%\.cargo\bin` (already on `PATH` for Rust installs; no administrator privileges required):

```powershell
$url = "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.17.0/tectonic-0.17.0-x86_64-pc-windows-msvc.zip"
$zip = Join-Path $env:TEMP "tectonic.zip"
$dir = Join-Path $env:TEMP "tectonic-extract"
Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
Expand-Archive -Path $zip -DestinationPath $dir -Force
Copy-Item (Join-Path $dir "tectonic.exe") (Join-Path $env:USERPROFILE ".cargo\bin\tectonic.exe") -Force
Remove-Item -Force $zip; Remove-Item -Recurse -Force $dir
tectonic --version
```

Alternatively, place `tectonic.exe` anywhere and point `RUSTLATEX_TECTONIC_BIN` to its full file path.

> **First-run cache warm-up:** Tectonic downloads its LaTeX format and requested TeX packages on the very first compilation (~2–4 minutes depending on network speed, which can exceed the default `RUSTLATEX_BUILD_TIMEOUT_SECS=45`). Run `tectonic` once on a sample `.tex` file (or temporarily raise `RUSTLATEX_BUILD_TIMEOUT_SECS=300`) to warm the local cache. Subsequent builds reuse the cache in ~0.7–1.7 seconds, and you can set `RUSTLATEX_TECTONIC_OFFLINE=1` to enforce cached-only offline builds.

---

## Configuration (Environment Variables)

| Variable | Default | Description |
|---|---|---|
| `RUSTLATEX_ADDR` | `127.0.0.1:3000` | Listen address (`0.0.0.0:3000` for LAN/Docker) |
| `RUSTLATEX_DB_PATH` | `data/rustlatex.db` | SQLite database file path (WAL mode) |
| `RUSTLATEX_BUILD_TIMEOUT_SECS` | `45` | Hard timeout for isolated external compiler runs |
| `RUSTLATEX_TECTONIC_BIN` | *(auto from PATH)* | Explicit path to `tectonic` binary (when set non-empty, used strictly without `PATH` fallback) |
| `RUSTLATEX_TECTONIC_BUNDLE` | *(unset)* | Path to local offline Tectonic bundle (`-b`) |
| `RUSTLATEX_TECTONIC_OFFLINE` | `0` | Set `1` to pass `--only-cached` and block network during builds |
| `RUSTLATEX_MCP_URL` | *(CLI flag `--url`)* | Target `/api/projects/{id}/mcp` URL when running `rustlatex --mcp-stdio` |
| `RUSTLATEX_MCP_TOKEN` | *(CLI flag `--token`)* | Scoped `rlt_mcp_*` agent token when running `rustlatex --mcp-stdio` |
| `RUSTLATEX_AI_TIMEOUT_SECS` | `180` | Timeout (seconds, `15–600`) for non-streaming Copilot & Vision OCR requests |

---

## Development & Testing

```sh
# Run all Rust unit & integration tests (MCP 2026-07-28 + Tasks MRTR + SSE, SyncTeX, OpenAlex, arXiv .tar.gz, Streaming AI + OCR, CRDT stress)
cargo test --locked

# Strict Clippy lint check (0 warnings)
cargo clippy --all-targets --locked -- -D warnings

# Rebuild frontend assets after editing frontend/src/* (Vite 8 + Rolldown)
cd frontend
npm install
npm run build

# Install Chromium once (if not already present) and run the checked-in Playwright E2E suite
npx playwright install chromium
npm run test:e2e
```

### Playwright E2E Suite (`frontend/playwright.config.ts`, `frontend/e2e/`)

The Chromium E2E suite automatically builds stale frontend assets (via `npm run build`), launches the release binary (`cargo run --release --locked`) on `127.0.0.1:3133` with an isolated SQLite database under `target/playwright-e2e/`, and verifies all twelve user flows end-to-end:

- `frontend/e2e/editor-katex.spec.ts` — Opening the app, editing LaTeX in CodeMirror 6, live KaTeX 0.19 preview, word counter, and floating math preview card.
- `frontend/e2e/fast-pdf.spec.ts` — Compiling to a valid PDF via the built-in Rust Fast-PDF fallback path (`auto` → `builtin` when TeX is absent, or explicit `builtin`), diagnostics drawer, and last-good PDF preservation on syntax error.
- `frontend/e2e/synctex.spec.ts` — Multi-page forward SyncTeX (`Sync Cursor → PDF`) and reverse SyncTeX (`PDF → Source`) jumps on Built-in Fast-PDF.
- `frontend/e2e/collaboration.spec.ts` — Isolated Chromium sessions verify invite links, online avatars, Yjs awareness cursors, bidirectional edits, and concurrent insertions at the same position.
- `frontend/e2e/team-editor.spec.ts` — Owner, Editor, and Viewer sessions verify live review and chat, draft preservation, read-only source access for Viewers, and snapshot creation for Owners and Editors.
- `frontend/e2e/persistence.spec.ts` — SQLite WAL durability across browser reload and a cold browser context without IndexedDB.
- `frontend/e2e/external-tex.spec.ts` — Live external TeX compilation (`auto` → `tectonic`/TeX Live), engine switching (`auto` / `builtin` / explicit external), deduplicated error diagnostics with last-good PDF preservation, and multi-page forward/reverse SyncTeX. Skips gracefully with an explicit reason when no external TeX binary is installed (e.g. TeX-free CI).
- `frontend/e2e/ai-copilot-ocr.spec.ts` — Zero-Key AI Context Bundle, provider presets, `🔍 Models` auto-detection chips, live selection-aware SSE streaming rewrite → Human-in-the-Loop Diff Modal accept, Vision OCR upload → live KaTeX render → Insert at Cursor, and zero API key persistence (`localStorage` / `sessionStorage`).
- `frontend/e2e/publication-export.spec.ts` — BibTeX sidebar (OpenAlex search cards, `+ Import`, comment-aware missing/unused audit badges, 1-click `.bib` formatter), Readiness & Export modal (venue budgets, document-order section word counts, clickable TODO jump), and real byte verification of all 6 export formats (arXiv `.tar.gz`/`.zip`/flattened `.tex`, GFM `.md`, standalone printable `.html`, and `git clone`-verified `.bundle`).
- `frontend/e2e/authoring-toolkit.spec.ts` — Complete authoring toolkit end-to-end: smart project-wide autocomplete (`\cite`, `\ref`, `\input`) + live linter, document-order Outline navigation across `\input` files, global `Ctrl+Shift+F` Project-Wide Search & Replace (current file & project-wide Replace All), Math Symbol Palette insertion, Visual `booktabs` Table Builder (cell preservation on resize + automatic `\usepackage{booktabs}` injection + PDF compile), Live Word Goal Progress Bar, keyboard-driven Command Palette (`Ctrl+K`, arrows, `Escape`, `Enter`), Zen Mode (with auto-exit on Search), state-preserving Dark/Light/Sepia themes, and English / Tiếng Việt UI toggle.
- `frontend/e2e/templates.spec.ts` — Creates projects from all 8 built-in academic templates via the Dashboard UI and verifies live opening, KaTeX preview (zero KaTeX errors / zero `??` refs), document-order Outline (including Thesis chapter/section hierarchy), and PDF compilation via both `auto` (Tectonic/external TeX) and `builtin` (Rust Fast-PDF).
- `frontend/e2e/git-history.spec.ts` — End-to-end Git snapshots & version history: automatic initial snapshot, manual multi-file snapshots, AI proposal accept auto-snapshot (`snapshot_created` live broadcast), snapshot-vs-workspace and snapshot-to-snapshot (`?compare_to=`) diffs, multi-file snapshot restore with active file path preservation, read-only Viewer role guard, `git clone`-verified `.bundle` export with full chronological commit log, and persistence across reload.
- `frontend/e2e/fast-pdf-synctex-full.spec.ts` — Full Built-in Fast-PDF & SyncTeX workflow: explicit `builtin` compilation across `\clearpage`/`\newpage`, `\input{./...}` relative paths, and single-line equations; Prev/Next page steppers, page input, and zoom controls (`#page=N&zoom=Z`); multi-file forward & reverse SyncTeX; Raw Log drawer; last-good multi-page preservation across reload; and 1-click Error Auto-Fixes (mismatched environment replacement, cross-file Yjs-synced fix, and missing `\input` file creation).

Optional environment variables: `RUSTLATEX_E2E_PORT` (default `3133`), `RUSTLATEX_E2E_BASE_URL` (attach to an already-running native or Docker server), `RUSTLATEX_E2E_MOCK_HOST` (e.g. `host.docker.internal` when running Flow 7 against Docker), `RUSTLATEX_E2E_FORCE_FRONTEND_BUILD=1` (force a fresh Vite build before launch).

---

## Project Notes & License

- [Team Editor Design (Vietnamese)](docs/design.vi.md)
- [Implementation Milestones](docs/superpowers/plans/2026-12-02-team-editor.md)
- Licensed under the [MIT License](LICENSE) — 100% open-source, free forever.
