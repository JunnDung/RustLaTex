# Instant preview validation · 2026-12-03

Chromium 159.0.8154.6 exercised the production frontend bundle served by a local release-mode Axum process on Windows 11 Pro. The PC has a Ryzen 7 6800H with 16 logical CPUs and 15.2 GiB usable RAM. The dedicated timing runs used headed Chromium and one Playwright 1.65.2 worker, with no CPU throttling. Each run used a disposable SQLite database and fresh browser contexts. The second browser context joined as an editor through the workspace invite.

The rich preview fixture covers an included TeX file, a BibTeX citation, a numbered cross-reference, a custom math macro, inline and display KaTeX, an AMS theorem and proof, an algorithm with numbered steps, two code listing formats, a callout and a numbered footnote. It checks the floating math card with the cursor inside a macro and clicks an included paragraph to open its source at line 3. A keyboard edit in that file must update the rendered paragraph.

The large fixture contains 20 sections, 20 display equations and 10 tables. The scenario checks a rapid sequence of local keystrokes and a remote editor's keystroke. The owner's preview must show the new equation and remove its previous value while retaining all 20 display equations.

## Defect found

The baseline rendered literal `<strong>` tags around algorithm keywords because the inline formatter escaped those tags along with the LaTeX body. The preview now formats the source fragments before adding its own keyword markup. The spec checks the actual bold DOM nodes, including the uppercase commands used by the classic `algorithmic` package.

## Measurement

The Playwright harness uses Chromium keyboard input in the CodeMirror editor. For each of 40 digit insertions it measures from the browser's keydown timestamp to the observer notification for the matching KaTeX MathML annotation. It waits for the preview to return to the original equation between samples. This measures DOM availability, excludes Playwright's polling interval and stops before paint. The small fixture has one inline equation. The large fixture repeats the same measurement with the large document loaded.

The README release benchmark is 61.6 ms p50 and 70.8 ms p95. The historical timing protocol is unspecified in that benchmark. The dedicated localhost samples below should be compared as a separate measurement.

| Headed Chromium keyboard to preview | Baseline on 435a86d | Feature branch |
| --- | ---: | ---: |
| Small document p50 / p95 | 25.0 / 28.5 ms | 24.0 / 26.0 ms |
| Large document p50 / p95 | 38.8 / 46.0 ms | 32.6 / 39.0 ms |
| Dedicated browser scenarios | 1 passed, 1 failed | 2 passed |

The reusable timing harness measures the preview rather than the Playwright assertion loop. The production debounce remains 20 ms. The lower numbers in the follow-up run are single-run observations and do not establish a speedup from the algorithm rendering fix.

| Quality check | Baseline on 435a86d | Feature branch |
| --- | ---: | ---: |
| Frontend production build | 1.48 s | 1.36 s |
| Locked debug build | 23.65 s | 0.81 s |
| Locked Rust tests | 40 passed in 22.71 s | 40 passed in 8.83 s |
| Locked all-target Clippy with warnings denied | 11.09 s | 1.01 s |
| Full Chromium suite, two workers | 16 passed in 103.30 s | 18 passed in 83.46 s |

Gate timings are command wall times. The first attempt exhausted disk space on C:. The passing runs used the shared Cargo cache on D:, and build times reflect cache state. The passing gates had no Rust or Vite warnings or errors. The baseline Chromium runner printed a Node color-environment warning, resolved by removing the conflicting variable in later runs.

The browser suite also passed the 25-member collaboration scenario, Fast-PDF and external SyncTeX, Git snapshot and restore, toolkit and template regressions. Test servers were stopped and the disposable databases were removed.
