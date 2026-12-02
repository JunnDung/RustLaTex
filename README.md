# RustLaTex

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)
[![Built with Rust](https://img.shields.io/badge/Built%20with-Rust-orange.svg)](Cargo.toml)

**RustLaTex** is a blazing-fast, lightweight, **100% open-source and forever free (MIT)** collaborative LaTeX IDE built with **Rust**, **Axum**, **SQLite**, **Yrs/Yjs CRDT**, **CodeMirror 6**, and **KaTeX**.

Self-host it on your own laptop, lab server, or Docker container as a single native binary — no MongoDB, no Redis, no collaborator limits, and no 10-second compile timeout paywalls.

---

## Why RustLaTex v0.3.0?

| Capability | Overleaf Free / Pro | Aldine (AGPL) | VS Code + LaTeX Workshop | **RustLaTex v0.3.0 (MIT)** |
|---|---|---|---|---|
| **Real-time CRDT + Live Cursors** | 1 collab Free / Paid Pro | Yes (Yjs) | No | **Unlimited (Yrs/Yjs CRDT + Editor & Viewer roles)** |
| **Offline-First Editing & Auto-Merge** | No | No | Local only | **Yes (IndexedDB + `doc_epoch` + CRDT)** |
| **Instant Live Math Preview & Hover** | No | No | Hover math only | **52ms KaTeX Preview + Floating Math Card + `\newcommand` + AMS Theorems + Bidirectional Sync** |
| **Error Assist & One-Click Auto-Fix** | Paid Pro AI only | Manual / MCP | Log only | **Built-in & Free (Plain hints + 1-click Auto-Fix)** |
| **DOI & arXiv BibTeX Importer + Formatter** | Paid Zotero sync | Zotero | Extension | **Built-in 1-click DOI / arXiv fetch + `.bib` formatter & duplicate detector** |
| **Git Repository & History** | Paid Pro ($200+/yr) | Native Git | Native Git | **Free Snapshots + Diff + Restore + Cloneable `.bundle` Git Repo Export** |
| **Native AI / MCP (JSON-RPC 2.0)** | Proprietary AI | Optional MCP | Extensions | **Built-in `/mcp` endpoint (auto-snapshot before AI edits + live browser sync)** |
| **Review Comments & Team Chat** | Paid Pro | Comments | No | **Built-in & Free (Line-anchored Comments + Live Team Chat)** |
| **Resource Footprint** | SaaS / ~1,800 MB CE | 2 containers | ~680 MB (1 user) | **Single 13.3 MB Rust binary (8 MB idle / 14.5 MB for 8 active browsers)** |
| **License** | Proprietary / AGPL+Pro | AGPL-3.0 | MIT | **MIT (100% Free & Open Source)** |

### Measured Release Benchmarks (v0.3.0 Windows x64, 8 Concurrent Browsers & 25-User WS Load)

| Metric | Measured Result |
|---|---|
| Single portable release binary (embedded CodeMirror 6 + Yjs + KaTeX + MCP + Git + DOI/arXiv) | **13.26 MB** |
| Server cold startup | **43.9 ms** |
| Server RAM at idle / with 8 concurrent browsers | **8.01 MB / 14.47 MB** |
| Keystroke → Instant KaTeX live preview (p50 / p95) | **52.0 ms / 75.6 ms** |
| Keystroke → Remote browser peer CRDT sync (p50 / p95) | **71.4 ms / 97.9 ms** |
| 25-user concurrent CRDT stress test (300 persisted SQLite WAL writes) | **620.8 writes/s** (`p50=22.7 ms`, `p99=38.1 ms`, 100% convergence) |
| 20-section / 20-equation / 10-table PDF build (Built-in Rust Fast-PDF) | **3 ms server / 7.4 ms E2E HTTP** |

---

## Key Features

- **Real-Time CRDT Collaboration (`src/sync.rs`)**:
  - Rust **Yrs** backend synced with browser **Yjs + CodeMirror 6** over WebSockets with live colored multi-cursors and online team presence.
  - **Persist-before-ack guarantee**: Every CRDT update is durably committed to SQLite WAL before being acknowledged to the sender.
  - **Offline-first via IndexedDB**: Disconnect, keep editing the same line, reconnect — all edits converge cleanly without conflict and survive server restarts.
- **Zero-Friction Access Control (`src/projects.rs`, `src/auth.rs`)**:
  - Expiring & usage-limited invite links (`/invite/<token>`) exchanging for individual member sessions.
  - Instant invite deactivation and instant member revocation (immediately terminates live WebSockets with close code `4003` and blocks API, PDF, and ZIP access while preserving the user's unsynced local draft).
  - Strict cross-project isolation enforced on every endpoint.
- **Dual-Engine Preview & Reliable PDF Builds (`src/build.rs`, `src/latex_pdf.rs`)**:
  - **Instant Preview**: Sub-16ms live academic preview powered by locally bundled **KaTeX** (zero CDN dependency!), resolving `\input`, `\cite`, `\ref`, `.bib` references, and images — click any paragraph, section, or equation to jump straight to its source line.
  - **Compiled PDF**: One active build per project keyed by saved revision. Supports **Tectonic** (isolated offline-capable Rust XeTeX engine), **XeLaTeX**, **pdfLaTeX**, **LuaLaTeX**, AND a **zero-dependency Built-in Rust Fast-PDF Engine** so you get a working multi-page PDF out of the box even with no TeX Live installed.
  - **Last-Good PDF Preservation**: If a compile fails, the previous successful PDF remains viewable with clear revision badges (`PDF rev #N` vs `Doc rev #M`) and clickable `file:line` error diagnostics.
- **Complete LaTeX Authoring Toolkit (`frontend/src/`)**:
  - Project-wide smart autocomplete for LaTeX commands/environments, `\cite{...}` from `.bib`, `\ref{...}`/`\eqref{...}` from `\label{...}`, `\input{...}`, and `\includegraphics{...}`.
  - Real-time client-side linter (unclosed braces, mismatched environments, undefined refs/cites), auto-closing `\begin{env}`, Document Outline/TOC, BibTeX Manager, Math Symbol Palette, Visual `booktabs` Table Builder, Live Academic Word Count, Command Palette (`Ctrl+K`), Zen Mode, Dark/Light/Sepia themes, and **English / Tiếng Việt** UI toggle.
- **Full Multi-File & ZIP Round-Trip (`src/files.rs`, `src/archive.rs`)**:
  - Upload nested `.tex`, `.bib`, `.cls`, `.sty`, and binary images (PNG/JPEG/SVG/PDF) with built-in asset preview.
  - Byte-for-byte accurate ZIP import/export with path-traversal, symlink, and zip-bomb protection.
- **Free Version History & Review Comments (`src/history.rs`, `src/comments.rs`)**:
  - Create named snapshots, inspect line-by-line diffs per file, and restore with one click.
  - Post, jump to, resolve, and reopen line-anchored collaborative review comments.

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

---

## Development & Testing

```sh
# Run all Rust unit & integration tests (projects, invites, Yrs CRDT convergence, ZIP round-trip, PDF builds, snapshots)
cargo test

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
