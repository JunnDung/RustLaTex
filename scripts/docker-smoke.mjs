#!/usr/bin/env node
/**
 * Live Docker Compose self-host smoke check for RustLaTex.
 *
 * Verifies end-to-end against a running Compose stack:
 *  1. Health endpoint (/api/health) and Tectonic engine resolution (/api/capabilities)
 *  2. Project creation from template, custom file creation, and snapshot persistence
 *  3. Isolated Tectonic PDF compilation (with SyncTeX index) + forward & reverse SyncTeX jumps
 *  4. Graceful SIGTERM shutdown (ExitCode=0, no SIGKILL 137) on `docker compose stop/restart`
 *  5. Full SQLite + Tectonic cache persistence across `restart` AND `down + up`
 *
 * Usage:
 *   node scripts/docker-smoke.mjs [--project rustlatex-verify] [--port 3000] [--skip-compose]
 */

import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

function parseArgs(argv) {
  const opts = {
    project: process.env.RUSTLATEX_COMPOSE_PROJECT || 'rustlatex-smoke',
    port: Number(process.env.RUSTLATEX_PORT || 3000),
    skipCompose: false,
  };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--project' && argv[i + 1]) {
      opts.project = argv[++i];
    } else if (argv[i] === '--port' && argv[i + 1]) {
      opts.port = Number(argv[++i]);
    } else if (argv[i] === '--skip-compose') {
      opts.skipCompose = true;
    }
  }
  return opts;
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`SMOKE ASSERTION FAILED: ${msg}`);
  }
}

function runDocker(args, envOverrides = {}) {
  return execFileSync('docker', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...envOverrides },
  }).trim();
}

async function waitForHealth(baseUrl, timeoutMs = 30_000) {
  const start = performance.now();
  while (performance.now() - start < timeoutMs) {
    try {
      const resp = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(2000) });
      if (resp.ok && (await resp.text()).trim() === 'ok') {
        return Math.round(performance.now() - start);
      }
    } catch {
      // Container still booting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

async function jsonReq(url, init = {}) {
  const resp = await fetch(url, init);
  const text = await resp.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: resp.status, ok: resp.ok, headers: resp.headers, data };
}

async function main() {
  const opts = parseArgs(process.argv);
  const baseUrl = `http://127.0.0.1:${opts.port}`;
  const composeEnv = { RUSTLATEX_PORT: String(opts.port) };

  const healthMs = await waitForHealth(baseUrl);
  console.log(`[1/6] Health OK (${healthMs} ms) at ${baseUrl}`);

  const caps = await jsonReq(`${baseUrl}/api/capabilities`);
  assert(caps.ok, `GET /api/capabilities failed (${caps.status})`);
  assert(
    caps.data.resolved_auto_engine === 'tectonic',
    `Expected resolved_auto_engine=tectonic, got ${caps.data.resolved_auto_engine}`
  );
  const tec = (caps.data.engines || []).find((e) => e.id === 'tectonic');
  assert(tec && tec.available, 'Expected tectonic engine to be available');
  console.log(`[2/6] Capabilities OK (resolved_auto_engine=tectonic, version=${caps.data.version})`);

  const marker = `DOCKER-SMOKE-${Date.now()}`;
  const created = await jsonReq(`${baseUrl}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `Docker Smoke ${marker}`,
      owner_name: 'DockerVerifier',
      template: 'article',
    }),
  });
  assert(created.status === 201, `Create project failed (${created.status})`);
  const projectId = created.data.project.id;
  const authHeaders = {
    Authorization: `Bearer ${created.data.member_token}`,
    'Content-Type': 'application/json',
  };

  const addedFile = await jsonReq(`${baseUrl}/api/projects/${projectId}/files`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      path: 'sections/smoke_note.tex',
      content: `% ${marker}\n\\paragraph{Smoke Check.} Verified in container.\n`,
    }),
  });
  assert(addedFile.ok, `Add custom file failed (${addedFile.status})`);
  const fileId = addedFile.data.file.id;

  const snap = await jsonReq(`${baseUrl}/api/projects/${projectId}/snapshots`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ label: `Smoke Checkpoint ${marker}` }),
  });
  assert(snap.ok, `Create snapshot failed (${snap.status})`);
  console.log(`[3/6] Project, custom file, and snapshot created (project=${projectId})`);

  const compileStart = performance.now();
  const build = await jsonReq(`${baseUrl}/api/projects/${projectId}/builds`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ engine: 'auto' }),
  });
  const compileWallMs = Math.round(performance.now() - compileStart);
  assert(build.ok, `Compile failed HTTP ${build.status}`);
  assert(build.data.build.status === 'succeeded', `Build failed: ${JSON.stringify(build.data.build.diagnostics)}`);
  assert(build.data.build.engine === 'tectonic', `Expected tectonic, got ${build.data.build.engine}`);
  assert(build.data.build.page_count >= 2, `Expected >=2 pages, got ${build.data.build.page_count}`);
  assert(build.data.build.has_synctex === true, 'Expected has_synctex=true');

  const pdfResp = await fetch(`${baseUrl}/api/projects/${projectId}/pdf`, {
    headers: { Authorization: authHeaders.Authorization },
  });
  assert(pdfResp.ok, `GET /pdf failed (${pdfResp.status})`);
  const pdfBuf = Buffer.from(await pdfResp.arrayBuffer());
  assert(pdfBuf.subarray(0, 5).toString('ascii') === '%PDF-', 'Invalid PDF header');

  const fwd = await jsonReq(
    `${baseUrl}/api/projects/${projectId}/synctex?file=main.tex&line=12`,
    { headers: { Authorization: authHeaders.Authorization } }
  );
  assert(fwd.ok && fwd.data.engine === 'tectonic' && fwd.data.has_synctex, 'Forward SyncTeX failed');

  const rev = await jsonReq(`${baseUrl}/api/projects/${projectId}/synctex?page=2`, {
    headers: { Authorization: authHeaders.Authorization },
  });
  assert(
    rev.ok && rev.data.engine === 'tectonic' && rev.data.file && rev.data.line > 0,
    'Reverse SyncTeX failed'
  );
  console.log(
    `[4/6] Tectonic compile + SyncTeX OK (${build.data.build.duration_ms} ms server / ${compileWallMs} ms wall, ${pdfBuf.length} B PDF, rev=${rev.data.file}:${rev.data.line})`
  );

  if (opts.skipCompose) {
    console.log('[5/6] Skipping compose lifecycle checks (--skip-compose)');
    console.log('[6/6] Docker smoke check PASSED');
    return;
  }

  // Verify graceful SIGTERM shutdown (ExitCode=0, NOT 137 SIGKILL)
  const containerId = runDocker(['compose', '-p', opts.project, 'ps', '-q', 'rustlatex'], composeEnv);
  assert(containerId, `No running container found for compose project ${opts.project}`);

  const stopStart = performance.now();
  runDocker(['compose', '-p', opts.project, 'stop'], composeEnv);
  const stopMs = Math.round(performance.now() - stopStart);
  const exitCode = runDocker(['inspect', containerId, '--format', '{{.State.ExitCode}}']);
  assert(exitCode === '0', `Expected graceful SIGTERM ExitCode=0, got ${exitCode}`);

  const logsAfterStop = runDocker(['logs', '--tail', '20', containerId]);
  assert(
    logsAfterStop.includes('Shutting down RustLaTex gracefully'),
    'Expected graceful shutdown log message on SIGTERM'
  );

  runDocker(['compose', '-p', opts.project, 'start'], composeEnv);
  const startHealthMs = await waitForHealth(baseUrl);
  console.log(`[5/6] Graceful SIGTERM shutdown OK (ExitCode=0 in ${stopMs} ms, restart ready in ${startHealthMs} ms)`);

  // Verify full container recreation (`down` + `up -d`) preserves SQLite + Tectonic cache
  runDocker(['compose', '-p', opts.project, 'down'], composeEnv);
  runDocker(['compose', '-p', opts.project, 'up', '-d'], composeEnv);
  const recreateHealthMs = await waitForHealth(baseUrl);

  const afterProj = await jsonReq(`${baseUrl}/api/projects/${projectId}`, {
    headers: { Authorization: authHeaders.Authorization },
  });
  assert(afterProj.ok, 'Project missing after docker compose down + up');
  assert(afterProj.data.project.title === `Docker Smoke ${marker}`, 'Project title mismatch');
  assert(
    (afterProj.data.snapshots || []).some((s) => s.label === `Smoke Checkpoint ${marker}`),
    'Snapshot missing after container recreation'
  );

  const afterFile = await jsonReq(`${baseUrl}/api/projects/${projectId}/files/${fileId}`, {
    headers: { Authorization: authHeaders.Authorization },
  });
  assert(afterFile.ok && afterFile.data.content.includes(marker), 'Custom file content lost');

  const warmBuild = await jsonReq(`${baseUrl}/api/projects/${projectId}/builds`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ engine: 'auto' }),
  });
  assert(
    warmBuild.ok && warmBuild.data.build.status === 'succeeded' && warmBuild.data.build.engine === 'tectonic',
    'Warm Tectonic rebuild failed after down + up'
  );
  console.log(
    `[6/6] Persistence across down+up OK (ready=${recreateHealthMs} ms, warm rebuild=${warmBuild.data.build.duration_ms} ms)`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
