import {
  test,
  expect,
  createProjectFromDashboard,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 2: Built-in Rust Fast-PDF compilation fallback', () => {
  test('compiles LaTeX to a valid PDF via the built-in Fast-PDF engine without external TeX', async ({
    page,
  }) => {
    const { projectId } = await createProjectFromDashboard(page, {
      title: 'Fast-PDF Fallback E2E',
      ownerName: 'Euler',
      template: 'blank',
    });

    // Built-in Fast-PDF engine must always be available regardless of host TeX installation
    const engineSelect = page.locator('#engine-select');
    await expect(engineSelect.locator('option[value="builtin"]')).toBeEnabled();
    await expect(engineSelect.locator('option[value="auto"]')).toBeEnabled();

    // Check host capabilities: when no external TeX binary is installed, `auto` falls back to `builtin`.
    const capsResp = await page.request.get('/api/capabilities');
    expect(capsResp.ok()).toBe(true);
    const caps = await capsResp.json();
    const externalEngines = (caps.engines as Array<{ id: string; available: boolean }>).filter(
      (e) => !['auto', 'builtin'].includes(e.id) && e.available
    );

    if (externalEngines.length === 0) {
      // Explicitly exercise the `auto` -> `builtin` fallback path on hosts without TeX
      await engineSelect.selectOption('auto');
    } else {
      // On hosts that do have TeX installed, select `builtin` explicitly so we still test Fast-PDF
      await engineSelect.selectOption('builtin');
    }

    const revBefore = (await readSyncedRevision(page)) ?? 1;
    const doc = [
      '\\documentclass{article}',
      '\\title{Fast-PDF Compilation Verification}',
      '\\author{Leonhard Euler}',
      '\\begin{document}',
      '\\maketitle',
      '\\section{Overview}',
      'This document verifies pure-Rust PDF 1.4 generation without external TeX binaries.',
      '\\begin{equation}',
      'e^{i\\pi} + 1 = 0',
      '\\end{equation}',
      '\\end{document}',
    ].join('\n');

    await replaceEditorContent(page, doc);
    await waitForPersistedRevision(page, revBefore);

    // Trigger compilation and assert the build API payload uses `builtin`
    const buildRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();

    const buildResp = await buildRespPromise;
    expect(buildResp.status()).toBe(200);
    const buildPayload = await buildResp.json();
    expect(buildPayload.build.status).toBe('succeeded');
    expect(buildPayload.build.engine).toBe('builtin');
    expect(buildPayload.build.page_count).toBeGreaterThanOrEqual(1);
    expect(buildPayload.build.has_synctex).toBe(true);

    // UI switches to Compiled PDF mode, renders the iframe, and displays clean diagnostics
    await expect(page.locator('#mode-pdf')).toHaveClass(/\bactive\b/);
    const pdfFrame = page.locator('#preview-body iframe.pdf-frame');
    await expect(pdfFrame).toBeVisible();
    await expect(pdfFrame).toHaveAttribute(
      'src',
      new RegExp(`/api/projects/${projectId}/pdf\\?b=`)
    );
    await expect(page.locator('#preview-meta')).toContainText('builtin');
    await expect(page.locator('#preview-meta')).toContainText(/PDF rev #\d+/);
    await expect(page.locator('#diag-header')).toContainText('Clean');

    // Fetch the compiled PDF endpoint directly and verify real %PDF-1.x bytes
    const pdfResp = await page.request.get(`/api/projects/${projectId}/pdf`);
    expect(pdfResp.status()).toBe(200);
    expect(pdfResp.headers()['content-type']).toContain('application/pdf');
    const pdfBytes = await pdfResp.body();
    expect(pdfBytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfBytes.byteLength).toBeGreaterThan(300);

    // Now introduce a structural LaTeX error and confirm diagnostics + last-good PDF preservation
    const revAfterGood = (await readSyncedRevision(page)) ?? revBefore + 1;
    await replaceEditorContent(
      page,
      [
        '\\documentclass{article}',
        '\\begin{document}',
        '\\begin{itemize}',
        '\\item Missing closing environment for diagnostics test.',
        '\\end{document}',
      ].join('\n')
    );
    await waitForPersistedRevision(page, revAfterGood);

    const failBuildPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const failResp = await failBuildPromise;
    expect(failResp.status()).toBe(200);
    const failPayload = await failResp.json();
    expect(failPayload.build.status).toBe('failed');
    expect(failPayload.build.diagnostics.length).toBeGreaterThan(0);

    // Diagnostics drawer opens automatically and last-good PDF remains visible with banner
    await expect(page.locator('#diag-drawer')).not.toHaveClass(/\bcollapsed\b/);
    await expect(page.locator('#diag-body .diag-row.error').first()).toBeVisible();
    await expect(page.locator('#preview-banner-slot .preview-banner.red')).toBeVisible();
    await expect(page.locator('#preview-body iframe.pdf-frame')).toBeVisible();
  });
});
