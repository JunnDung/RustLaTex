# Collaboration load validation · 2026-12-03

Windows PC with 16 logical CPUs, 15.2 GiB installed RAM, and about 7.0 GiB free at preflight. Chromium ran 25 independent contexts against one local release-mode Axum process and a disposable SQLite database. Each context had its own session and IndexedDB. The project had one owner, 23 editors and one viewer.

The existing Rust integration benchmark performs 300 writes across 25 protocol clients. The browser scenario covers a different workload with CodeMirror, Yjs, live caret rendering, team traffic and reconnects.

The Playwright spec groups concurrent keyboard edits into three waves at two insertion points. Four members, including the viewer, post comments and chat in each wave. Every active browser must match the full text returned by the SQLite-backed file API, with each expected marker appearing exactly once. The owner revokes an editor during the third wave, and the browser must receive WebSocket close code 4003. Independent checks reload an offline draft from IndexedDB, sync it after reconnect, and verify the new document after a file replacement increments its epoch.

## Defects found

- Reconnect opened CRDT sync before refreshing file metadata. After a replacement during an outage, the offline browser merged stale Yjs state with the new epoch. The reconnect now refreshes file metadata before sending collaboration messages and retries if that refresh fails.
- CodeMirror's caret widget compares colors when reusing DOM nodes. Repeated palette colors yielded repeated names even though the correct number of carets appeared. Member-specific CSS color values preserve the palette and distinguish the widgets.

## Measurement

Wave convergence includes Playwright dispatch and polling. ACK latency is measured from the browser's outbound WebSocket frame to the corresponding persist acknowledgment, as observed by Playwright. Revocation timing includes the HTTP request and the browser assertion. Server CPU is sampled approximately every 200 ms over the dedicated scenario and expressed as a percentage of one logical CPU. Working set is the release server's process RSS. These localhost samples include browser and harness scheduling effects.

| Quality check | Baseline on 2153d0f | Feature branch |
| --- | ---: | ---: |
| Frontend production build (command wall time) | 1.47 s | 1.28 s |
| Locked debug build (command wall time) | 24.75 s | 0.68 s |
| Locked Rust tests | 40 passed in 23.90 s | 40 passed in 6.37 s |
| Locked all-target Clippy with warnings denied | 9.55 s | 0.85 s |

Cargo shared its target directory across the runs. The first checkout build recompiled the crate, so these gate timings reflect cache state and do not establish a build-speed improvement. The frontend is JavaScript. The gate checks changed modules with Node syntax checks, builds with Vite, and executes the TypeScript specs through Playwright.

The full Chromium suite passed 15/15 on the baseline in 79.47 s and 16/16 on the feature branch in 78.78 s. There were zero Rust or Vite warnings and zero compiler errors in the passing gates. The baseline Playwright runner printed a Node color-environment warning, which the subsequent gates avoided by clearing the conflicting variable.

| Dedicated browser-load check | Baseline on 2153d0f | Feature branch |
| --- | ---: | ---: |
| Simultaneous members | 25 | 25 |
| Wave convergence (ms) | 751.4 / 443.6 / 440.4 | 848.6 / 517.1 / 710.0 |
| Persist ACK p50 / p95 / p99 (ms, 71 samples) | 8.3 / 510.6 / 581.0 | 23.1 / 442.2 / 563.5 |
| Revocation to observed close 4003 (ms) | 432.6 | 705.8 |
| Server CPU mean / sampled peak (one-core %) | 6.4 / 216.3 | 11.0 / 275.6 |
| Peak server working set (MiB) | 25.4 | 26.2 |
| Cursor names | Repeated at shared palette colors | Every editor's name verified across sessions |
| Offline file-epoch replacement | Diverged after reconnect | Every active browser matched SQLite |
| Edit markers observed exactly once | 72 before epoch replacement | 72 through epoch replacement |

The baseline metrics come from a diagnostic run that continued after checking caret count so it could exercise the rest of the scenario. Its failure prolonged the sampling window, which makes its mean CPU lower than a like-for-like successful run. ACK tails and wave timings varied across runs. The feature branch's full-suite run observed 28.4 / 557.9 / 572.4 ms for ACKs and 827.2 / 539.9 / 391.6 ms for convergence. These are point measurements on localhost.

The final browser run verified 12 review comments and 12 chat writes, read-only editing for the viewer, active-editor carets and member presence, and zero missing, repeated or divergent edit markers. Offline recovery is tested once the draft's IndexedDB transaction commits. A hard reload before that transaction completes can interrupt an in-flight write.

Test servers and their temporary databases were removed after the runs. The harness adds no runtime dependency.
