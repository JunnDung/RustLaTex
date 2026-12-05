#!/usr/bin/env node
/**
 * Repeatable Release Benchmark Harness for RustLaTex.
 *
 * Re-measures all 7 rows of the README "Measured Release Benchmarks" table live
 * against the compiled release binary with fresh disposable SQLite WAL databases:
 *   1. Release binary size (bytes & MiB) + embedded web/dist payload breakdown
 *   2. Frontend production build time (Vite + Rolldown: 1 cold + 5 warm runs)
 *   3. Server RAM at idle and with 8 concurrent isolated Chromium browsers (2 trials)
 *   4. Keystroke -> Instant KaTeX live preview latency (small & 20-sec large docs, n=40)
 *   5. Keystroke -> Remote browser peer CRDT sync latency (editor DOM & KaTeX preview, n=40)
 *   6. 25-user concurrent CRDT stress test (300 persisted writes, 100% convergence):
 *      - 6a: Rust release integration test (in-memory SQLite, n=5)
 *      - 6b: Live release binary against on-disk SQLite WAL (n=3)
 *   7. 20-section / 20-equation / 10-table Built-in Rust Fast-PDF + SyncTeX (1 cold + 30 warm)
 *
 * Usage:
 *   node scripts/benchmark-release.mjs [--headed] [--only 1,2,3,4,5,6a,6b,7] [--bin <path>] [--tmp-dir <dir>]
 */

import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');

function parseArgs(argv) {
  const opts = {
    headed: false,
    only: null,
    bin: process.env.RUSTLATEX_BENCH_BIN || null,
    tmpDir: process.env.RUSTLATEX_BENCH_TMP || null,
  };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--headed') {
      opts.headed = true;
    } else if (argv[i] === '--only' && argv[i + 1]) {
      opts.only = new Set(argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (argv[i] === '--bin' && argv[i + 1]) {
      opts.bin = resolve(argv[++i]);
    } else if (argv[i] === '--tmp-dir' && argv[i + 1]) {
      opts.tmpDir = resolve(argv[++i]);
    }
  }
  return opts;
}

const opts = parseArgs(process.argv);
const shouldRun = (id) => !opts.only || opts.only.has(id);

const targetDir = process.env.CARGO_TARGET_DIR || resolve(repoRoot, 'target');
const binExt = process.platform === 'win32' ? '.exe' : '';
const exePath = opts.bin || resolve(targetDir, 'release', `rustlatex${binExt}`);
const tmpRoot = opts.tmpDir || resolve(targetDir, 'bench-tmp');
mkdirSync(tmpRoot, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`BENCHMARK ASSERTION FAILED: ${msg}`);
}

function percentile(values, p) {
  const s = [...values].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1));
  return s[idx];
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function dirStats(rootDir) {
  let bytes = 0;
  let files = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        files += 1;
        bytes += statSync(full).size;
      }
    }
  };
  if (existsSync(rootDir)) walk(rootDir);
  return { bytes, files };
}

function sampleProcessRamMiB(pid) {
  if (process.platform === 'win32') {
    const out = execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `$p = Get-Process -Id ${pid}; [PSCustomObject]@{ ws = $p.WorkingSet64; priv = $p.PrivateMemorySize64 } | ConvertTo-Json -Compress`,
      ],
      { encoding: 'utf8' }
    ).trim();
    const obj = JSON.parse(out);
    return {
      wsMiB: obj.ws / (1024 * 1024),
      privMiB: obj.priv / (1024 * 1024),
    };
  }
  const rssKb = Number(
    execFileSync('ps', ['-o', 'rss=', '-p', String(pid)], { encoding: 'utf8' }).trim()
  );
  return {
    wsMiB: rssKb / 1024,
    privMiB: rssKb / 1024,
  };
}

async function startServer(port, dbName) {
  assert(existsSync(exePath), `Release binary not found at ${exePath}. Run 'cargo build --locked --release' first.`);
  const dbPath = resolve(tmpRoot, `${dbName}-${Date.now()}.db`);
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(dbPath + suffix)) rmSync(dbPath + suffix, { force: true });
  }
  const proc = spawn(exePath, [], {
    cwd: repoRoot,
    env: {
      ...process.env,
      RUSTLATEX_ADDR: `127.0.0.1:${port}`,
      RUSTLATEX_DB_PATH: dbPath,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  proc.stderr.on('data', (d) => {
    stderr += d.toString();
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  const t0 = performance.now();
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) {
        return {
          proc,
          pid: proc.pid,
          baseUrl,
          dbPath,
          startupMs: performance.now() - t0,
          async stop() {
            proc.kill('SIGTERM');
            await new Promise((r) => proc.once('exit', r));
            for (const suffix of ['', '-wal', '-shm']) {
              try {
                if (existsSync(dbPath + suffix)) rmSync(dbPath + suffix, { force: true });
              } catch {
                // Ignore transient file lock on shutdown
              }
            }
          },
        };
      }
    } catch {
      // Server still booting
    }
    await sleep(50);
  }
  proc.kill();
  throw new Error(`Server failed to start on ${port}: ${stderr}`);
}

function build20SecDoc() {
  const lines = [
    '\\documentclass[11pt]{article}',
    '\\title{20-Section Benchmark Document}',
    '\\author{Test Suite}',
    '\\begin{document}',
    '\\maketitle',
  ];
  for (let s = 1; s <= 20; s++) {
    lines.push(`\\section{Section ${s}: Verification}\\label{sec:s${s}}`);
    lines.push(
      `Section~\\ref{sec:s${s}} checks multi-page Fast-PDF rendering and SyncTeX consistency via Eq.~\\eqref{eq:e${s}}.`
    );
    lines.push(`\\begin{equation}\\label{eq:e${s}}`);
    lines.push(`f_${s}(x) = \\sum_{i=1}^{n} \\frac{x_i^{${s}}}{${s} + 1}`);
    lines.push('\\end{equation}');
    if (s <= 10) {
      lines.push('\\begin{table}[h]');
      lines.push(`\\caption{Stage ${s} Results}`);
      lines.push('\\begin{tabular}{lrr}');
      lines.push('\\toprule');
      lines.push('Metric & Mean & P95 \\\\');
      lines.push('\\midrule');
      lines.push(`Build ${s} & 1.5 & 2.0 \\\\`);
      lines.push('\\bottomrule');
      lines.push('\\end{tabular}');
      lines.push('\\end{table}');
    }
    lines.push('');
  }
  lines.push('\\end{document}');
  return lines.join('\n');
}

function buildPreviewLargeDoc() {
  const sections = Array.from(
    { length: 20 },
    (_, i) =>
      `\\section{Section ${i + 1}}\n\\begin{equation}\nx_${i + 1} = ${i + 1}\n\\end{equation}\n` +
      (i < 10 ? `\\begin{tabular}{ll}\nItem & Value \\\\\nA & B \\\\\n\\end{tabular}` : '')
  );
  return [
    '\\documentclass{article}',
    '\\begin{document}',
    'Typing target $x=1$',
    ...sections,
    '\\end{document}',
  ].join('\n');
}

function attachErrorGuard(page, label) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(`${label} pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${label} console.error: ${msg.text()}`);
  });
  return () => assert(errors.length === 0, errors.join('\n'));
}

async function createProjectInUi(page, baseUrl, { title, ownerName = 'Alice', template = 'blank' }) {
  await page.goto(baseUrl);
  await page.waitForSelector('#create-project-form');
  await page.click(`.template-card[data-template="${template}"]`);
  await page.fill('#new-title', title);
  await page.fill('#new-owner', ownerName);
  await page.click('#create-project-form button[type="submit"]');
  await page.waitForURL(/\/project\/[^/]+$/);
  await page.waitForSelector('#editor-mount .cm-content');
  await page.waitForFunction(() => /Synced · #\d+/.test(document.querySelector('#sync-badge')?.textContent || ''));
  await page.waitForFunction(() => (window.__rustlatexGetFullDoc?.() || '').includes('\\documentclass'));
  return page.url().split('/').pop();
}

async function replaceEditorContent(page, text) {
  await page.click('#editor-mount .cm-content');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(text);
  await page.waitForFunction((expected) => window.__rustlatexGetFullDoc?.() === expected, text);
}

async function moveCursorToLineEndMinusOne(page, lineNumber) {
  await page.click('#editor-mount .cm-content');
  await page.keyboard.press('ControlOrMeta+Home');
  await page.waitForFunction(() => (document.querySelector('#sb-pos')?.textContent || '').includes('Ln 1,'));
  for (let guard = 0; guard < lineNumber * 6 + 20; guard++) {
    const txt = await page.locator('#sb-pos').textContent();
    const m = (txt || '').match(/Ln (\d+),/);
    const cur = m ? Number(m[1]) : 1;
    if (cur === lineNumber) break;
    await page.keyboard.press(cur > lineNumber ? 'ArrowUp' : 'ArrowDown');
  }
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
}

let playwrightMod = null;
let yjsMod = null;
async function loadPlaywright() {
  if (!playwrightMod) {
    playwrightMod = await import(
      pathToFileURL(resolve(repoRoot, 'frontend/node_modules/playwright/index.mjs')).href
    );
  }
  return playwrightMod;
}
async function loadYjs() {
  if (!yjsMod) {
    yjsMod = await import(
      pathToFileURL(resolve(repoRoot, 'frontend/node_modules/yjs/dist/yjs.mjs')).href
    );
  }
  return yjsMod;
}

const results = {
  meta: {
    platform: `${process.platform}-${process.arch}`,
    node: process.version,
    headed: opts.headed,
    binaryPath: exePath,
    timestamp: new Date().toISOString(),
  },
};

// =========================================================================
// 1. Release binary size + embedded web/dist payload
// =========================================================================
if (shouldRun('1')) {
  assert(existsSync(exePath), `Release binary not found at ${exePath}`);
  const binBytes = statSync(exePath).size;
  const dist = dirStats(resolve(repoRoot, 'web/dist'));
  results.bench1_binary = {
    bytes: binBytes,
    mib: Number((binBytes / (1024 * 1024)).toFixed(2)),
    embeddedDistBytes: dist.bytes,
    embeddedDistMiB: Number((dist.bytes / (1024 * 1024)).toFixed(2)),
    embeddedDistFiles: dist.files,
  };
  console.log('[1] Release binary:', JSON.stringify(results.bench1_binary));
}

// =========================================================================
// 2. Frontend production build time (1 cold + 5 warm)
// =========================================================================
if (shouldRun('2')) {
  const isWin = process.platform === 'win32';
  const cmd = isWin ? 'cmd.exe' : 'npm';
  const args = isWin ? ['/c', 'npm', '--prefix', 'frontend', 'run', 'build'] : ['--prefix', 'frontend', 'run', 'build'];
  let coldViteMs = 0;
  let coldWallMs = 0;
  const warmViteMs = [];
  const warmWallMs = [];
  for (let i = 0; i < 6; i++) {
    const t0 = performance.now();
    const out = execFileSync(cmd, args, {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    const wall = performance.now() - t0;
    const m = out.match(/built in (\d+(?:\.\d+)?)(ms|s)/);
    assert(m, `Could not parse Vite build time from output:\n${out}`);
    const viteMs = Number(m[1]) * (m[2] === 's' ? 1000 : 1);
    if (i === 0) {
      coldViteMs = Math.round(viteMs);
      coldWallMs = Math.round(wall);
    } else {
      warmViteMs.push(Math.round(viteMs));
      warmWallMs.push(Math.round(wall));
    }
  }
  results.bench2_frontend_build = {
    coldViteMs,
    coldWallMs,
    warmN: warmViteMs.length,
    warmViteMedianMs: Math.round(median(warmViteMs)),
    warmViteMinMs: Math.min(...warmViteMs),
    warmViteMaxMs: Math.max(...warmViteMs),
    warmWallMedianMs: Math.round(median(warmWallMs)),
  };
  console.log('[2] Frontend build:', JSON.stringify(results.bench2_frontend_build));
}

// =========================================================================
// 3. Server RAM at idle and with 8 concurrent isolated browsers (2 trials)
// =========================================================================
if (shouldRun('3')) {
  const { chromium } = await loadPlaywright();
  const trials = [];
  for (let trial = 1; trial <= 2; trial++) {
    const srv = await startServer(3170 + trial, `ram-t${trial}`);
    const browser = await chromium.launch({ headless: !opts.headed });
    const contexts = [];
    try {
      await sleep(1000);
      const idleSamples = [];
      for (let i = 0; i < 5; i++) {
        idleSamples.push(sampleProcessRamMiB(srv.pid));
        await sleep(300);
      }

      const ownerCtx = await browser.newContext();
      contexts.push(ownerCtx);
      const ownerPage = await ownerCtx.newPage();
      const assertOwnerClean = attachErrorGuard(ownerPage, 'owner');
      await createProjectInUi(ownerPage, srv.baseUrl, {
        title: `RAM Bench Trial ${trial}`,
        ownerName: 'User1',
        template: 'article',
      });
      await ownerPage.click('#btn-share');
      await ownerPage.waitForSelector('#invite-create-form');
      await ownerPage.selectOption('#inv-role', 'editor');
      await ownerPage.click('#invite-create-form button[type="submit"]');
      await ownerPage.waitForSelector('#created-invite-url');
      const inviteUrl = await ownerPage.inputValue('#created-invite-url');
      await ownerPage.click('#modal-close');

      const pages = [ownerPage];
      const guards = [assertOwnerClean];
      for (let u = 2; u <= 8; u++) {
        const ctx = await browser.newContext();
        contexts.push(ctx);
        const p = await ctx.newPage();
        guards.push(attachErrorGuard(p, `User${u}`));
        await p.goto(inviteUrl);
        await p.waitForSelector('#join-form');
        await p.fill('#join-name', `User${u}`);
        await p.click('#join-form button[type="submit"]');
        await p.waitForSelector('#editor-mount .cm-content');
        await p.waitForFunction(() => /Synced · #\d+/.test(document.querySelector('#sync-badge')?.textContent || ''));
        pages.push(p);
      }

      await ownerPage.waitForFunction(
        () => document.querySelectorAll('#avatar-stack .avatar-pill').length === 8,
        null,
        { timeout: 15000 }
      );

      for (let idx = 0; idx < pages.length; idx++) {
        const p = pages[idx];
        await p.click('#editor-mount .cm-content');
        await p.keyboard.press('ControlOrMeta+Home');
        await p.keyboard.insertText(`% bench_browser_${idx + 1}\n`);
      }
      await ownerPage.waitForFunction(
        () =>
          /Synced · #\d+/.test(document.querySelector('#sync-badge')?.textContent || '') &&
          (window.__rustlatexGetFullDoc?.() || '').includes('% bench_browser_8'),
        null,
        { timeout: 15000 }
      );
      await sleep(1000);

      const loadSamples = [];
      for (let i = 0; i < 10; i++) {
        loadSamples.push(sampleProcessRamMiB(srv.pid));
        await sleep(250);
      }

      for (const assertClean of guards) assertClean();

      const tRes = {
        trial,
        startupMs: Number(srv.startupMs.toFixed(1)),
        idleWsMedianMiB: Number(median(idleSamples.map((s) => s.wsMiB)).toFixed(2)),
        idleWsPeakMiB: Number(Math.max(...idleSamples.map((s) => s.wsMiB)).toFixed(2)),
        idlePrivMedianMiB: Number(median(idleSamples.map((s) => s.privMiB)).toFixed(2)),
        browsers8WsMedianMiB: Number(median(loadSamples.map((s) => s.wsMiB)).toFixed(2)),
        browsers8WsPeakMiB: Number(Math.max(...loadSamples.map((s) => s.wsMiB)).toFixed(2)),
        browsers8PrivMedianMiB: Number(median(loadSamples.map((s) => s.privMiB)).toFixed(2)),
      };
      trials.push(tRes);
      console.log(`[3] Server RAM trial ${trial}:`, JSON.stringify(tRes));
    } finally {
      for (const c of contexts) await c.close().catch(() => {});
      await browser.close().catch(() => {});
      await srv.stop();
    }
  }
  results.bench3_ram = trials;
}

// =========================================================================
// 4. Keystroke -> Instant KaTeX live preview (small & 20-sec large, n=40)
// =========================================================================
if (shouldRun('4')) {
  const { chromium } = await loadPlaywright();
  const srv = await startServer(3174, 'katex-preview');
  const browser = await chromium.launch({ headless: !opts.headed });
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const assertClean = attachErrorGuard(page, 'preview');
    await createProjectInUi(page, srv.baseUrl, { title: 'KaTeX Preview Bench', template: 'blank' });

    const largeSrc = buildPreviewLargeDoc();
    const smallSrc = ['\\documentclass{article}', '\\begin{document}', 'Typing target $x=1$', '\\end{document}'].join('\n');

    async function measurePreview(docSrc, label) {
      await replaceEditorContent(page, docSrc);
      await page.waitForFunction(() =>
        [...document.querySelectorAll('#preview-body annotation')].some((n) => n.textContent === 'x=1')
      );
      await moveCursorToLineEndMinusOne(page, 3);
      const digits = '234567890123456789012345678901234567890123456'; // 5 warmup + 40 measured
      const domLat = [];
      const paintLat = [];
      const wallLat = [];

      for (let i = 0; i < digits.length; i++) {
        const d = digits[i];
        const expected = `x=1${d}`;
        const handle = await page.evaluateHandle(
          (exp) => ({
            result: new Promise((resolvePromise, rejectPromise) => {
              const preview = document.querySelector('#preview-body');
              let start = 0;
              const onKey = (ev) => {
                start = ev.timeStamp;
              };
              const obs = new MutationObserver(() => {
                if (start && [...preview.querySelectorAll('annotation')].some((n) => n.textContent === exp)) {
                  const domDone = performance.now() - start;
                  cleanup();
                  requestAnimationFrame(() => {
                    resolvePromise({ domMs: domDone, paintMs: performance.now() - start });
                  });
                }
              });
              const timer = setTimeout(() => {
                cleanup();
                rejectPromise(new Error(`Timeout waiting for ${exp}`));
              }, 3000);
              function cleanup() {
                clearTimeout(timer);
                obs.disconnect();
                document.removeEventListener('keydown', onKey, true);
              }
              document.addEventListener('keydown', onKey, { capture: true, once: true });
              obs.observe(preview, { childList: true, subtree: true });
            }),
          }),
          expected
        );
        const tWall0 = performance.now();
        await page.keyboard.press(d);
        const r = await handle.evaluate((h) => h.result);
        const tWall = performance.now() - tWall0;
        await handle.dispose();
        if (i >= 5) {
          domLat.push(r.domMs);
          paintLat.push(r.paintMs);
          wallLat.push(tWall);
        }
        await page.keyboard.press('Backspace');
        await page.waitForFunction(() =>
          [...document.querySelectorAll('#preview-body annotation')].some((n) => n.textContent === 'x=1')
        );
      }
      const summary = {
        label,
        n: domLat.length,
        domP50: Number(percentile(domLat, 0.5).toFixed(1)),
        domP95: Number(percentile(domLat, 0.95).toFixed(1)),
        paintP50: Number(percentile(paintLat, 0.5).toFixed(1)),
        paintP95: Number(percentile(paintLat, 0.95).toFixed(1)),
        playwrightWallP50: Number(percentile(wallLat, 0.5).toFixed(1)),
        playwrightWallP95: Number(percentile(wallLat, 0.95).toFixed(1)),
      };
      console.log(`[4] Preview (${label}):`, JSON.stringify(summary));
      return summary;
    }

    const smallRes = await measurePreview(smallSrc, 'small_1eq');
    const largeRes = await measurePreview(largeSrc, 'large_20sec_20eq_10tab');
    assertClean();
    results.bench4_preview = { headed: opts.headed, small: smallRes, large: largeRes };
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
    await srv.stop();
  }
}

// =========================================================================
// 5. Keystroke -> Remote browser peer CRDT sync (n=40)
// =========================================================================
if (shouldRun('5')) {
  const { chromium } = await loadPlaywright();
  const srv = await startServer(3175, 'peer-sync');
  const browser = await chromium.launch({ headless: !opts.headed });
  try {
    const aliceCtx = await browser.newContext();
    const bobCtx = await browser.newContext();
    const alice = await aliceCtx.newPage();
    const bob = await bobCtx.newPage();
    const assertAliceClean = attachErrorGuard(alice, 'alice');
    const assertBobClean = attachErrorGuard(bob, 'bob');

    await createProjectInUi(alice, srv.baseUrl, { title: 'Peer CRDT Sync Bench', ownerName: 'Alice', template: 'blank' });
    const docSrc = ['\\documentclass{article}', '\\begin{document}', 'Typing target $x=1$', '\\end{document}'].join('\n');
    await replaceEditorContent(alice, docSrc);
    await alice.waitForFunction(() =>
      [...document.querySelectorAll('#preview-body annotation')].some((n) => n.textContent === 'x=1')
    );

    await alice.click('#btn-share');
    await alice.waitForSelector('#invite-create-form');
    await alice.selectOption('#inv-role', 'editor');
    await alice.click('#invite-create-form button[type="submit"]');
    await alice.waitForSelector('#created-invite-url');
    const inviteUrl = await alice.inputValue('#created-invite-url');
    await alice.click('#modal-close');

    await bob.goto(inviteUrl);
    await bob.waitForSelector('#join-form');
    await bob.fill('#join-name', 'Bob');
    await bob.click('#join-form button[type="submit"]');
    await bob.waitForSelector('#editor-mount .cm-content');
    await bob.waitForFunction(() => /Synced · #\d+/.test(document.querySelector('#sync-badge')?.textContent || ''));
    await bob.waitForFunction(() =>
      [...document.querySelectorAll('#preview-body annotation')].some((n) => n.textContent === 'x=1')
    );

    const [aNow, bNow] = await Promise.all([
      alice.evaluate(() => performance.timeOrigin + performance.now()),
      bob.evaluate(() => performance.timeOrigin + performance.now()),
    ]);
    const clockDiffMs = Math.abs(aNow - bNow);

    await moveCursorToLineEndMinusOne(alice, 3);

    const digits = '234567890123456789012345678901234567890123456'; // 5 warmup + 40 measured
    const editorSyncLat = [];
    const previewSyncLat = [];
    const paintSyncLat = [];

    for (let i = 0; i < digits.length; i++) {
      const d = digits[i];
      const expected = `x=1${d}`;

      const aliceKeyHandle = await alice.evaluateHandle(() => ({
        t0: new Promise((resolvePromise) => {
          document.addEventListener(
            'keydown',
            (ev) => resolvePromise(performance.timeOrigin + ev.timeStamp),
            { capture: true, once: true }
          );
        }),
      }));

      const bobHandle = await bob.evaluateHandle(
        (exp) => ({
          result: new Promise((resolvePromise, rejectPromise) => {
            const ed = document.querySelector('#editor-mount .cm-content');
            const prev = document.querySelector('#preview-body');
            let edTime = null;
            let prevTime = null;
            const checkDone = () => {
              if (edTime !== null && prevTime !== null) {
                cleanup();
                requestAnimationFrame(() => {
                  resolvePromise({ edTime, prevTime, paintTime: performance.timeOrigin + performance.now() });
                });
              }
            };
            const edObs = new MutationObserver(() => {
              if (edTime === null && (ed.textContent || '').includes(exp)) {
                edTime = performance.timeOrigin + performance.now();
                checkDone();
              }
            });
            const prevObs = new MutationObserver(() => {
              if (prevTime === null && [...prev.querySelectorAll('annotation')].some((n) => n.textContent === exp)) {
                prevTime = performance.timeOrigin + performance.now();
                checkDone();
              }
            });
            const timer = setTimeout(() => {
              cleanup();
              rejectPromise(new Error(`Timeout waiting for peer sync ${exp}`));
            }, 5000);
            function cleanup() {
              clearTimeout(timer);
              edObs.disconnect();
              prevObs.disconnect();
            }
            edObs.observe(ed, { childList: true, subtree: true, characterData: true });
            prevObs.observe(prev, { childList: true, subtree: true });
          }),
        }),
        expected
      );

      await alice.keyboard.press(d);
      const [t0, bobTimes] = await Promise.all([
        aliceKeyHandle.evaluate((h) => h.t0),
        bobHandle.evaluate((h) => h.result),
      ]);
      await aliceKeyHandle.dispose();
      await bobHandle.dispose();

      if (i >= 5) {
        editorSyncLat.push(bobTimes.edTime - t0);
        previewSyncLat.push(bobTimes.prevTime - t0);
        paintSyncLat.push(bobTimes.paintTime - t0);
      }

      await alice.keyboard.press('Backspace');
      await bob.waitForFunction(() =>
        [...document.querySelectorAll('#preview-body annotation')].some((n) => n.textContent === 'x=1')
      );
    }

    assertAliceClean();
    assertBobClean();

    results.bench5_peer_sync = {
      headed: opts.headed,
      n: editorSyncLat.length,
      clockDiffCheckMs: Number(clockDiffMs.toFixed(2)),
      editorP50: Number(percentile(editorSyncLat, 0.5).toFixed(1)),
      editorP95: Number(percentile(editorSyncLat, 0.95).toFixed(1)),
      previewP50: Number(percentile(previewSyncLat, 0.5).toFixed(1)),
      previewP95: Number(percentile(previewSyncLat, 0.95).toFixed(1)),
      paintP50: Number(percentile(paintSyncLat, 0.5).toFixed(1)),
      paintP95: Number(percentile(paintSyncLat, 0.95).toFixed(1)),
    };
    console.log('[5] Peer CRDT sync:', JSON.stringify(results.bench5_peer_sync));

    await aliceCtx.close();
    await bobCtx.close();
  } finally {
    await browser.close().catch(() => {});
    await srv.stop();
  }
}

// =========================================================================
// 6a. 25-user CRDT stress test (Rust release integration test, :memory:, n=5)
// =========================================================================
if (shouldRun('6a')) {
  const runs = [];
  for (let i = 1; i <= 5; i++) {
    const out = execFileSync(
      'cargo',
      [
        'test',
        '--release',
        '--locked',
        '--test',
        'integration_tests',
        'test_25_concurrent_users_crdt_stress_and_convergence',
        '--',
        '--nocapture',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { ...process.env, CARGO_TARGET_DIR: targetDir },
      }
    );
    const m = out.match(
      /25-USER STRESS PASS:\s+(\d+) concurrent persisted CRDT writes in ([\d.]+)s \(([\d.]+) writes\/s\) \| persist-ack p50=([\d.]+)ms p95=([\d.]+)ms p99=([\d.]+)ms/
    );
    assert(m, `Could not parse 25-user stress output on run #${i}`);
    runs.push({
      run: i,
      writes: Number(m[1]),
      totalSecs: Number(m[2]),
      writesPerSec: Number(m[3]),
      p50Ms: Number(m[4]),
      p95Ms: Number(m[5]),
      p99Ms: Number(m[6]),
    });
  }
  results.bench6a_rust_in_memory = runs;
  console.log('[6a] Rust 25-user stress:', JSON.stringify(runs));
}

// =========================================================================
// 6b. 25-user CRDT stress test against live on-disk SQLite WAL (3 trials)
// =========================================================================
if (shouldRun('6b')) {
  const Y = await loadYjs();
  const trials = [];
  for (let trial = 1; trial <= 3; trial++) {
    const port = 3180 + trial;
    const srv = await startServer(port, `wal-stress-t${trial}`);
    try {
      const createRes = await fetch(`${srv.baseUrl}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: `WAL Stress ${trial}`, owner_name: 'Lead', template: 'blank' }),
      });
      const created = await createRes.json();
      const projectId = created.project.id;
      const ownerToken = created.member_token;

      const filesRes = await fetch(`${srv.baseUrl}/api/projects/${projectId}/files`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const files = await filesRes.json();
      const fileId = files.files[0].id;

      const invRes = await fetch(`${srv.baseUrl}/api/projects/${projectId}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ label: 'Stress', expires_in_seconds: 3600 }),
      });
      const inv = await invRes.json();

      const numUsers = 25;
      const editsPerUser = 12;
      const tokens = [ownerToken];
      for (let i = 1; i < numUsers; i++) {
        const jRes = await fetch(`${srv.baseUrl}/api/invites/${inv.token}/redeem`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ display_name: `Member${i + 1}` }),
        });
        const joined = await jRes.json();
        tokens.push(joined.member_token);
      }

      const overallStart = performance.now();
      const runUser = (uIdx, tok) =>
        new Promise((resolveUser, rejectUser) => {
          const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/projects/${projectId}?token=${tok}`);
          const doc = new Y.Doc();
          const ytext = doc.getText('content');
          const ackLat = [];
          let synced = false;
          let step = 0;
          let pendingMsgId = null;
          let sendTime = 0;
          let doneSending = false;
          let finishedWritesAt = 0;
          let drainTimer = null;

          const sendNext = () => {
            if (step >= editsPerUser) {
              doneSending = true;
              drainTimer = setTimeout(() => {
                ws.close();
                resolveUser({ text: ytext.toString(), ackLat, finishedWritesAt });
              }, 800);
              return;
            }
            const svBefore = Y.encodeStateVector(doc);
            ytext.insert(0, `% U${uIdx}_S${step}\n`);
            const delta = Y.encodeStateAsUpdate(doc, svBefore);
            pendingMsgId = `u${uIdx}-s${step}`;
            step++;
            sendTime = performance.now();
            ws.send(
              JSON.stringify({
                type: 'doc_update',
                file_id: fileId,
                update_b64: Buffer.from(delta).toString('base64'),
                client_msg_id: pendingMsgId,
              })
            );
          };

          ws.addEventListener('open', () => {
            const sv = Y.encodeStateVector(doc);
            ws.send(
              JSON.stringify({
                type: 'subscribe_file',
                file_id: fileId,
                state_vector_b64: Buffer.from(sv).toString('base64'),
              })
            );
          });

          ws.addEventListener('message', (ev) => {
            const msg = JSON.parse(ev.data.toString());
            if (!synced && msg.type === 'sync_state' && msg.file_id === fileId) {
              Y.applyUpdate(doc, new Uint8Array(Buffer.from(msg.update_b64, 'base64')));
              synced = true;
              sendNext();
            } else if (msg.type === 'doc_update' && msg.file_id === fileId) {
              Y.applyUpdate(doc, new Uint8Array(Buffer.from(msg.update_b64, 'base64')));
              if (doneSending && drainTimer) {
                clearTimeout(drainTimer);
                drainTimer = setTimeout(() => {
                  ws.close();
                  resolveUser({ text: ytext.toString(), ackLat, finishedWritesAt });
                }, 250);
              }
            } else if (msg.type === 'ack' && msg.client_msg_id === pendingMsgId) {
              ackLat.push(performance.now() - sendTime);
              pendingMsgId = null;
              if (step >= editsPerUser) finishedWritesAt = performance.now();
              sendNext();
            }
          });

          ws.addEventListener('error', (err) => rejectUser(err));
        });

      const userResults = await Promise.all(tokens.map((tok, idx) => runUser(idx, tok)));
      const totalWithDrainSecs = (performance.now() - overallStart) / 1000;
      const writePhaseSecs = (Math.max(...userResults.map((r) => r.finishedWritesAt)) - overallStart) / 1000;

      const srvFileRes = await fetch(`${srv.baseUrl}/api/projects/${projectId}/files/${fileId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const srvFile = await srvFileRes.json();
      const serverText = srvFile.content;
      let missing = 0;
      for (let u = 0; u < numUsers; u++) {
        for (let s = 0; s < editsPerUser; s++) {
          if (!serverText.includes(`% U${u}_S${s}`)) missing++;
        }
      }
      const converged = userResults.filter((r) => r.text === serverText).length;
      assert(missing === 0, `Missing ${missing} concurrent edit markers in SQLite`);
      assert(converged === numUsers, `Only ${converged}/${numUsers} clients converged`);

      const db = new DatabaseSync(srv.dbPath, { readOnly: true });
      const jm = db.prepare('PRAGMA journal_mode').get();
      db.close();
      assert(jm.journal_mode === 'wal', `Expected SQLite WAL mode, got ${jm.journal_mode}`);

      const allLat = userResults.flatMap((r) => r.ackLat);
      const tRes = {
        trial,
        journalMode: jm.journal_mode,
        writes: allLat.length,
        writePhaseSecs: Number(writePhaseSecs.toFixed(3)),
        writesPerSec: Number((allLat.length / writePhaseSecs).toFixed(1)),
        totalWithDrainSecs: Number(totalWithDrainSecs.toFixed(3)),
        p50Ms: Number(percentile(allLat, 0.5).toFixed(2)),
        p95Ms: Number(percentile(allLat, 0.95).toFixed(2)),
        p99Ms: Number(percentile(allLat, 0.99).toFixed(2)),
        convergedClients: `${converged}/${numUsers}`,
      };
      trials.push(tRes);
      console.log(`[6b] On-disk WAL stress trial ${trial}:`, JSON.stringify(tRes));
    } finally {
      await srv.stop();
    }
  }
  results.bench6b_wal_stress = trials;
}

// =========================================================================
// 7. 20-section / 20-equation / 10-table Built-in Fast-PDF + SyncTeX
// =========================================================================
if (shouldRun('7')) {
  const port = 3185;
  const srv = await startServer(port, 'fast-pdf');
  try {
    const createRes = await fetch(`${srv.baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Fast-PDF 20-Sec Bench', owner_name: 'Alice', template: 'blank' }),
    });
    const created = await createRes.json();
    const projectId = created.project.id;
    const token = created.member_token;

    const doc = build20SecDoc();
    const putRes = await fetch(`${srv.baseUrl}/api/projects/${projectId}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ path: 'main.tex', content: doc }),
    });
    assert(putRes.status === 201, `File upload failed: ${putRes.status}`);

    const agent = new http.Agent({ keepAlive: true, noDelay: true });
    const postBuild = () =>
      new Promise((resolveReq, rejectReq) => {
        const payload = JSON.stringify({ engine: 'builtin' });
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path: `/api/projects/${projectId}/builds`,
            method: 'POST',
            agent,
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
              Authorization: `Bearer ${token}`,
            },
          },
          (resp) => {
            const chunks = [];
            resp.on('data', (c) => chunks.push(c));
            resp.on('end', () => {
              try {
                resolveReq(JSON.parse(Buffer.concat(chunks).toString('utf8')));
              } catch (e) {
                rejectReq(e);
              }
            });
          }
        );
        req.on('error', rejectReq);
        req.end(payload);
      });

    let coldServerMs = 0;
    let coldHttpMs = 0;
    let pageCount = 0;
    let buildId = '';
    const warmServerMs = [];
    const warmHttpMs = [];

    for (let i = 0; i < 31; i++) {
      const t0 = performance.now();
      const bJson = await postBuild();
      const httpMs = performance.now() - t0;
      assert(bJson.build.status === 'succeeded' && bJson.build.has_synctex, `Build failed: ${JSON.stringify(bJson)}`);
      if (i === 0) {
        coldServerMs = bJson.build.duration_ms;
        coldHttpMs = httpMs;
        pageCount = bJson.build.page_count;
        buildId = bJson.build.id;
      } else {
        warmServerMs.push(bJson.build.duration_ms);
        warmHttpMs.push(httpMs);
      }
    }
    agent.destroy();

    const pdfRes = await fetch(`${srv.baseUrl}/api/projects/${projectId}/pdf?token=${token}`);
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert(pdfBuf.subarray(0, 5).toString('ascii') === '%PDF-', 'Invalid PDF header');

    const db = new DatabaseSync(srv.dbPath, { readOnly: true });
    const row = db.prepare('SELECT synctex_json FROM builds WHERE id = ?').get(buildId);
    db.close();
    const synctexAnchors = row && row.synctex_json ? JSON.parse(row.synctex_json).length : 0;

    results.bench7_fast_pdf = {
      coldServerMs,
      coldHttpMs: Number(coldHttpMs.toFixed(1)),
      warmN: warmHttpMs.length,
      warmServerP50Ms: Number(percentile(warmServerMs, 0.5).toFixed(1)),
      warmServerP95Ms: Number(percentile(warmServerMs, 0.95).toFixed(1)),
      warmHttpP50Ms: Number(percentile(warmHttpMs, 0.5).toFixed(1)),
      warmHttpP95Ms: Number(percentile(warmHttpMs, 0.95).toFixed(1)),
      pageCount,
      synctexAnchors,
      pdfBytes: pdfBuf.length,
    };
    console.log('[7] Fast-PDF + SyncTeX:', JSON.stringify(results.bench7_fast_pdf));
  } finally {
    await srv.stop();
  }
}

console.log('\n=== BENCHMARK_JSON ===');
console.log(JSON.stringify(results, null, 2));
