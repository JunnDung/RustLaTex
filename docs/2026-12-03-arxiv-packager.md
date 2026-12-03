# arXiv packager, venue readiness audit & Markdown/HTML export validation · 2026-12-03

Following the live validations for collaboration load (`435a86d`), instant preview (`cd4175b`), human-in-the-loop AI diff review (`abfe505`), offline draft durability (`6125e92`), and collaboration reconnect & cursor disambiguation (`7daddc8`), this validation exercises the next headline README capability — **Live 0–100 Venue Readiness Audit, TODO-Leak Detector, 1-Click arXiv `.tar.gz`/`.zip` (Flattened + Comment-Stripped), and Markdown/HTML Export** — live in headed Chromium against the local Axum release binary on baseline `7daddc8`, fixes every reproduced defect with zero new runtime dependencies, adds Rust unit/integration and Playwright E2E regression coverage (`frontend/e2e/arxiv-packager.spec.ts`), and verifies end-to-end PDF compilation of the extracted arXiv archive using Tectonic.

## Machine and protocol

Windows 11 Pro build 26200, AMD Ryzen 7 6800H (16 logical CPUs), 15.2 GiB usable RAM, Node `24.20.0`, Rust `1.100.1`, Tectonic `0.17.0`, Playwright `1.65.2`, Vite `8.4.1`. All Cargo builds used `CARGO_TARGET_DIR=D:\Github\RustLaTex\target`. Every browser and diagnostic run drove the local Axum release binary on loopback (`127.0.0.1:3155–3160`) against a fresh disposable SQLite database on `D:` removed after each run. Dedicated smoke tests ran in headed Chromium (`--headed --workers=1`); full-suite E2E runs used two Chromium workers (`--workers=2`).

The multi-section verification fixture seeds `main.tex` (`%!TEX program = xelatex`, `\graphicspath{{figures/}}`, `\input{sections/intro}`, `\include{sections/method}`, `\input{./sections/experiments}`, `\bibliography{references}`), nested relative inclusion (`sections/subsections/ablation.tex`), inline and display equations (`$98.5\%$`, `$\text{my\_var}$`, `\begin{equation}` with inline `\label{eq:loss}`, `\begin{align}`), two real binary PNG figures (`figures/architecture.png` referenced by path and `figures/curve.png` referenced via `\graphicspath` without extension), `booktabs` + plain `tabular` tables (escaped `\&`, `\\ \hline`, and a final row without trailing `\\`), BibTeX citations (`vaswani2017attention`, `he2016deep`, plus unused `knuth1984tex` and commented-out `% \cite{ghost2026}`), four genuine TODO/FIXME comments (including an inline comment and a comment inside a commented-out `% \begin{verbatim}` block), non-TODO prose traps (`"ad-hoc hack"`, `"Hack's law"`, `"methodology"`, `"todonotes"`), a real `\begin{verbatim}` block containing `%`, and five auxiliary junk files (`main.aux`, `main.log`, `main.out`, `main.synctex.gz`, `main.pdf`).

## Live reproduction on baseline `7daddc8`

Running both the headed Chromium spec (`frontend/e2e/arxiv-packager.spec.ts`) and a non-stopping diagnostic probe against unmodified `7daddc8` reproduced six distinct defects:

1. **False missing figures under `\graphicspath` (`src/export.rs`):** `resolve_asset_exists()` checked only direct project paths and ignored `\graphicspath{{figures/}}`, falsely flagging `missing_figures: ["curve"]`. This deducted `-15` points (dropping the NeurIPS score from `89/100` to `74/100`) and flipped `ready_for_submission` from `true` to `false`.
2. **TODO-leak detector false positives on normal English prose & math/verbatim word inflation (`src/export.rs`):** `RE_TODO = (?i)\b(TODO|FIXME|XXX|HACK)\b` scanned raw lines uniformly, falsely flagging `"Unlike an ad-hoc hack or Hack's law heuristic..."` in `sections/intro.tex:4` (`5` leaks reported instead of `4`). In addition, `walk_tex_file()` did not skip `verbatim` or display-math blocks, inflating `Method & Architecture` prose count from `13` to `27` words.
3. **Commented-out `% \begin{verbatim}` caused full comment & TODO leakage in arXiv packages (`src/export.rs`):** `strip_latex_comments()` checked `trimmed.contains("\\begin{verbatim}")` *before* checking `trimmed.starts_with('%')`. As a result, `% \begin{verbatim}` entered verbatim mode and leaked `% TODO: secret reviewer 2 critique must never leak` directly into the exported `main.tex` inside both `.tar.gz` and `.zip` (`leakedSecretCritique: true`, `leakedTODO: true`). Single-line `\begin{verbatim}...\end{verbatim}` blocks containing `%` and `%`-encoded URLs in `\url{...}` were similarly vulnerable, and `flatten_recursive()` expanded `\input{...}` even inside `verbatim` listings.
4. **Markdown export math corruption, leaked `\label`, broken tables, and missing bibliography (`src/export.rs`):**
   - `convert_inline_tex_to_md()` ran `\% -> %` and `\_ -> _` inside inline math, corrupting `$98.5\%$` into `$98.5%$` and `$\text{my\_var}$` into `$\text{my_var}$`.
   - Inline `\label{eq:loss}` on the same line as equation content leaked into `$$ ... $$`.
   - `tabular` conversion broke on three valid LaTeX patterns: `Baseline A & 84.2\% & 12M \\ \hline` was dropped out of the table; `Method \& Theory & 91.7\% & 8M \\` split on escaped `\&` into 4 broken columns (`| Method \ | Theory | 91.7% | 8M |`); and a final row omitting `\\` was dropped outside the table.
   - `\includegraphics{curve}` emitted unresolved `![Figure](curve)`, and `\bibliography{references}` was discarded with no References section.
5. **Standalone HTML export leaked raw Markdown images (`src/export.rs`):** `render_markdown_to_html()` had no handler for `![alt](src)`, emitting literal `<p>![Figure](figures/architecture.png)</p>` and `<p>![Figure](curve)</p>` (`hasRawMarkdownImg: true`, `hasImgTag: false`) instead of `<figure><img><figcaption>` elements with self-contained embedded images.
6. **Stale editor buffer risk on Readiness modal and downloads (`frontend/src/main.js`):** Only `#btn-exp-git-bundle` called `flushPendingEditorEdits()`, while `openReadinessExportModal()` and the arXiv/Markdown/HTML export buttons did not.

## Fix design (zero new runtime dependencies)

- **`\graphicspath` resolution & verbatim/math-aware readiness walker (`src/export.rs`):** Added `extract_graphicspaths()` and `resolve_asset_path()` so figures declared via `\graphicspath{{...}}` resolve cleanly in readiness checks, Markdown export, and HTML export. Updated `walk_tex_file()` to skip `verbatim`/`lstlisting`/`minted` blocks (comment-aware) and exclude display-math environments from section prose word counts.
- **Precision TODO-leak detection (`src/export.rs::line_has_todo_leak`):** Splits each non-verbatim line into `(active, comment)` via `split_comment_preserve_escaped()` (protecting `\%` and `%` inside `\url{...}`). Flags `TODO|FIXME|XXX|HACK` case-insensitively inside non-magic `%` comments, all-caps `TODO|FIXME|XXX|HACK` in active text, and `\todo`/`\fixme` commands outside `\newcommand`/`\renewcommand`/`\def` definitions — eliminating false positives on `"ad-hoc hack"` and `"Hack's law"`.
- **Hardened comment stripping & flattening (`src/export.rs::strip_latex_comments`, `flatten_recursive`):** Evaluates `%!TEX`/`%!BIB` directives and full-line `%` comments *before* verbatim open detection so `% \begin{verbatim}` never toggles verbatim mode. Handles single-line `\begin{verbatim}...\end{verbatim}` with `%` in its body via `verbatim_close_end()`, strips trailing comments after `\end{...}`, protects `%` in `\url{...}`, and prevents `flatten_recursive()` from expanding `\input`/`\include` inside verbatim environments while preserving surrounding line text.
- **Fidelity-preserving Markdown & Standalone HTML export (`src/export.rs`):**
  - `convert_inline_tex_to_md()` splits alternating prose and `$...$` inline math segments so TeX math tokens (`\%`, `\_`, `\&`, `~`) remain untouched.
  - Strips inline `\label{...}` inside display equations, handles single-line `$$...$$` and `\begin{abstract}...\end{abstract}`, and parses `tabular`/`longtable` rows with `split_unescaped_ampersands()` + `strip_tabular_row_suffix()` (supporting `\\ \hline`, escaped `\&`, and final rows without `\\`).
  - Resolves `\includegraphics` paths via `\graphicspath` and appends a formatted `## References` section for cited `.bib` entries via `crate::bibtex::parse_bibtex_entries`.
  - `render_markdown_to_html_with_images()` emits semantic `<figure><img ... /><figcaption>...</figcaption></figure>` blocks, and `export_standalone_html()` embeds local project PNG/JPEG/WEBP/GIF/SVG assets (up to 5 MiB) as base64 `data:` URIs using the existing `base64` dependency so downloaded standalone `.html` files render figures offline.
- **Frontend flush hygiene (`frontend/src/main.js`):** Calls `await flushPendingEditorEdits()` before auditing readiness and before triggering arXiv/Markdown/HTML downloads.
- **Regression coverage:** Added 4 unit tests in `src/export.rs`, 1 end-to-end integration test in `tests/integration_tests.rs`, and the full headed Chromium verification spec `frontend/e2e/arxiv-packager.spec.ts` (including `tar -tzf`/`-xzf`, `.zip` extraction, live `tectonic main.tex` PDF compilation, and live Chromium DOM verification of the exported standalone HTML).

## Innovation experiment (kept)

- **Idea:** Compute a lightweight `ArxivPackagePreview` (`packaged_files`, `inlined_inputs`, `excluded_junk`, `stripped_comment_lines`) inside `analyze_manuscript_readiness()` using the already-loaded project files (zero extra SQLite queries or HTTP requests) and render an inline `#arxiv-package-manifest` summary strip in the Readiness & Export modal above the 1-click export buttons, alongside snippet tooltips (`title`) on `.btn-jump-todo` chips.
- **Measured result:** Frontend bundle grew by only `+0.21 kB` gzip JS (`index.js` `52.95 kB` → `53.16 kB`) and `+0.05 kB` gzip CSS (`6.10 kB` → `6.15 kB`); `GET /readiness` wall latency stayed `22.28 ms` (vs `23.76 ms` baseline); zero Clippy warnings, zero console errors, and all 49 Rust tests + 28 Chromium E2E tests pass. Kept in the push to `main`.

## Before / After metrics

### Quality gate

| Check | Baseline (`7daddc8`) | Feature branch (`feat/arxiv-packager-verify`) |
| --- | --- | --- |
| Frontend Vite build (`npm --prefix frontend run build`) | clean (`614 ms` Vite / `2.47 s` wall; `index.js` `52.95 kB` gzip) | **clean** (`546 ms` Vite / `2.40 s` wall; `index.js` `53.16 kB` gzip) |
| `cargo clippy --locked --all-targets -- -D warnings` | 0 warnings (`11.03 s`) | **0 warnings** (`4.07 s`) |
| Rust unit + integration tests (`cargo test --locked`) | 44 passed, 0 failed (`19` unit + `25` integration; `46.36 s` wall / `7.70 s` exec) | **49 passed, 0 failed** (`23` unit + `26` integration; `22.67 s` wall / `6.72 s` exec) |
| Release binary build (`cargo build --locked --release`) | clean (`35.74 s`) | **clean** (`39.70 s`) |
| Full Chromium E2E suite (`--workers=2`) | 27/27 passed (`75.06 s`) | **28/28 passed** (`74.15 s`) |
| Headed Chromium arXiv packager smoke (`--headed --workers=1`) | **0/1 failed** (`missing_figures: ["curve"]`, false TODO leak, leaked `% TODO` in archive, broken Markdown/HTML) | **1/1 passed** (`8.5 s`; `10.03 s` wall; 0 console errors) |

### Live readiness, arXiv packager & export metrics

| Measurement (direct HTTP probe & headed Chromium) | Baseline (`7daddc8`) | After fix (`feat/arxiv-packager-verify`) |
| --- | --- | --- |
| NeurIPS readiness score / `ready_for_submission` | `74/100` / `false` (false missing `curve`) | **`89/100` / `true`** (`missing_figures: []`) |
| TODO-leak precision (4 real comments vs prose traps) | 5 flagged (false positive on `"ad-hoc hack"`) | **4/4 exact** (0 false positives) |
| `GET /readiness?venue=neurips` latency | `23.76 ms` | **`22.28 ms`** (includes `package_preview` manifest) |
| arXiv `.tar.gz` latency / size / comment leaks | `9.46 ms` / `1,856 B` / **LEAKED** (`% \begin{verbatim}` + `% TODO`) | **`1.75 ms` / `1,815 B` / 0 leaks** |
| arXiv `.zip` latency / size / comment leaks | `14.69 ms` / `2,207 B` / **LEAKED** | **`6.20 ms` / `2,165 B` / 0 leaks** |
| Headed Chromium `.tar.gz` / `.zip` download + Tectonic PDF build | Failed probe before build; archive leaked comments | `.tar.gz` `264.6 ms` (`1,877 B`), `.zip` `318.5 ms` (`2,236 B`), **Tectonic 0.17.0 built valid `45,860 B` `%PDF-` in `1,889.2 ms`** |
| Markdown `.md` export latency / size / fidelity | `17.03 ms` / `1,669 B` / corrupted math, leaked `\label`, broken table, no References | **`17.98 ms` / `1,936 B` / intact math, 0 leaked `\label`, valid GFM tables, `## References`** |
| Standalone `.html` export latency / size / rendered figures | `15.31 ms` / `3,883 B` / raw `![Figure](...)`, `0` `<img>` tags | **`15.14 ms` / `4,734 B` / `2` embedded `data:image/png;base64` `<figure><img><figcaption>` verified in Chromium** |
