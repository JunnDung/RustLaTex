import { defineConfig, devices } from '@playwright/test';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(frontendDir, '..');
const port = Number(process.env.RUSTLATEX_E2E_PORT || 3133);
const baseURL = process.env.RUSTLATEX_E2E_BASE_URL || `http://127.0.0.1:${port}`;
const dbPath =
  process.env.RUSTLATEX_DB_PATH ||
  resolve(repoRoot, 'target', 'playwright-e2e', 'rustlatex-e2e.db');

function newestMtimeMs(targetPath: string): number {
  if (!existsSync(targetPath)) return 0;
  const st = statSync(targetPath);
  if (!st.isDirectory()) return st.mtimeMs;
  let newest = st.mtimeMs;
  for (const entry of readdirSync(targetPath, { withFileTypes: true })) {
    const child = resolve(targetPath, entry.name);
    const childMtime = newestMtimeMs(child);
    if (childMtime > newest) newest = childMtime;
  }
  return newest;
}

/**
 * Avoids rewriting `web/dist` when frontend sources have not changed since the last build.
 * Because `src/web.rs` embeds `web/dist` via `rust-embed`, skipping redundant Vite writes
 * prevents Cargo from needlessly recompiling the release binary on every E2E run while still
 * rebuilding automatically whenever any frontend input changes (or when forced via env var).
 */
function needsFrontendBuild(): boolean {
  if (process.env.RUSTLATEX_E2E_FORCE_FRONTEND_BUILD === '1') return true;
  const distIndex = resolve(repoRoot, 'web', 'dist', 'index.html');
  const distAssets = resolve(repoRoot, 'web', 'dist', 'assets');
  if (!existsSync(distIndex) || !existsSync(distAssets)) return true;
  if (readdirSync(distAssets).length === 0) return true;

  const distMtime = statSync(distIndex).mtimeMs;
  const frontendInputs = [
    resolve(frontendDir, 'index.html'),
    resolve(frontendDir, 'vite.config.js'),
    resolve(frontendDir, 'package.json'),
    resolve(frontendDir, 'src'),
  ];
  return frontendInputs.some((p) => newestMtimeMs(p) > distMtime);
}

const serverCommand = needsFrontendBuild()
  ? 'npm --prefix frontend run build && cargo run --release --locked'
  : 'cargo run --release --locked';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.RUSTLATEX_E2E_BASE_URL
    ? undefined
    : {
        // Follows the repo's documented build + launch path:
        // frontend Vite build into web/dist (when stale), then release Rust binary with embedded assets.
        command: serverCommand,
        cwd: repoRoot,
        url: `${baseURL}/api/health`,
        reuseExistingServer: process.env.RUSTLATEX_E2E_REUSE_SERVER === '1',
        timeout: 240_000,
        stdout: 'pipe',
        stderr: 'pipe',
        env: {
          ...process.env,
          RUSTLATEX_ADDR: `127.0.0.1:${port}`,
          RUSTLATEX_DB_PATH: dbPath,
        },
      },
});
