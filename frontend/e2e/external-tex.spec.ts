import {
  test,
  expect,
  createProjectFromDashboard,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
  moveCursorToLine,
} from './helpers';

interface EngineCapability {
  id: string;
  name: string;
  available: boolean;
  description: string;
}

interface CapabilitiesPayload {
  engines: EngineCapability[];
  resolved_auto_engine?: string;
}

async function detectExternalEngine(
  request: import('@playwright/test').APIRequestContext
): Promise<EngineCapability | null> {
  const resp = await request.get('/api/capabilities');
  expect(resp.ok()).toBe(true);
  const caps = (await resp.json()) as CapabilitiesPayload;
  const external = (caps.engines || []).find(
    (e) => !['auto', 'builtin'].includes(e.id) && e.available
  );
  return external ?? null;
}

function buildExternalMultiPageDocument(): {
  source: string;
  page1SectionLine: number;
  page2SectionLine: number;
  endDocLine: number;
} {
  const lines = [
    '\\documentclass[11pt]{article}',
    '\\usepackage{amsmath,amssymb,amsthm}',
    '\\usepackage{booktabs}',
    '\\usepackage{hyperref}',
    '',
    '\\newtheorem{theorem}{Theorem}',
    '',
    '\\title{External TeX Engine E2E Verification}',
    '\\author{RustLaTex Playwright Suite}',
    '\\date{2026}',
    '',
    '\\begin{document}',
    '\\maketitle',
    '',
    '\\section{Foundations}\\label{sec:foundations}',
    'This document exercises real external TeX typesetting with packages, math, cross-references to Section~\\ref{sec:evaluation} and Equation~\\eqref{eq:identity}, and bidirectional SyncTeX.',
    '',
    '\\begin{equation}\\label{eq:identity}',
    'e^{i\\pi} + 1 = 0',
    '\\end{equation}',
    '',
    '\\begin{theorem}[Convergence]',
    'Every finite state-based CRDT join-semilattice converges deterministically.',
    '\\end{theorem}',
    '',
    '\\clearpage',
    '\\section{Evaluation and Comparison}\\label{sec:evaluation}',
    'As stated in Section~\\ref{sec:foundations}, Equation~\\eqref{eq:identity} connects fundamental constants across pages.',
    '',
    '\\begin{table}[h]',
    '\\centering',
    '\\caption{Compiler Engine Comparison}',
    '\\label{tab:engines}',
    '\\begin{tabular}{lr}',
    '\\toprule',
    'Engine & Mode \\\\',
    '\\midrule',
    'Tectonic & External XeTeX \\\\',
    'Fast-PDF & Built-in Rust \\\\',
    '\\bottomrule',
    '\\end{tabular}',
    '\\end{table}',
    '',
    'Table~\\ref{tab:engines} verifies multi-page external compilation and SyncTeX accuracy.',
    '\\end{document}',
  ];

  const page1SectionLine = lines.findIndex((l) => l.startsWith('\\section{Foundations}')) + 1;
  const page2SectionLine =
    lines.findIndex((l) => l.startsWith('\\section{Evaluation and Comparison}')) + 1;
  const endDocLine = lines.length;

  return {
    source: lines.join('\n'),
    page1SectionLine,
    page2SectionLine,
    endDocLine,
  };
}

test.describe('Flow 6: External TeX engine compilation, selector & SyncTeX', () => {
  test('compiles multi-page math/packages via auto -> external engine, switches engines, and surfaces clean error diagnostics', async ({
    page,
  }) => {
    const external = await detectExternalEngine(page.request);
    test.skip(
      !external,
      'No external TeX binary (tectonic/xelatex/pdflatex/lualatex) installed on this host — skipping external-engine compile E2E.'
    );
    const externalEngine = external!.id;

    // Dashboard shows the detected external engine badge
    await page.goto('/');
    await expect(page.locator('.dash-nav')).toContainText(external!.name);

    const { projectId } = await createProjectFromDashboard(page, {
      title: 'External TeX Compile E2E',
      ownerName: 'Knuth',
      template: 'blank',
    });

    // Engine selector exposes both `auto` (resolving to external) and the explicit external engine
    const engineSelect = page.locator('#engine-select');
    await expect(engineSelect.locator(`option[value="${externalEngine}"]`)).toBeEnabled();
    await expect(engineSelect.locator('option[value="auto"]')).toContainText('Auto (');
    await engineSelect.selectOption('auto');

    const { source } = buildExternalMultiPageDocument();
    const revBefore = (await readSyncedRevision(page)) ?? 1;
    await replaceEditorContent(page, source);
    await waitForPersistedRevision(page, revBefore);

    // Compile with `auto` -> must pick the external engine and produce a multi-page PDF + SyncTeX
    const autoBuildPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();

    const autoBuildResp = await autoBuildPromise;
    expect(autoBuildResp.status()).toBe(200);
    const autoBuildJson = await autoBuildResp.json();
    expect(autoBuildJson.build.status).toBe('succeeded');
    expect(autoBuildJson.build.engine).toBe(externalEngine);
    expect(autoBuildJson.build.page_count).toBeGreaterThanOrEqual(2);
    expect(autoBuildJson.build.has_synctex).toBe(true);

    await expect(page.locator('#mode-pdf')).toHaveClass(/\bactive\b/);
    await expect(page.locator('#preview-meta')).toContainText(externalEngine);
    await expect(page.locator('#diag-header')).toContainText('Clean');
    await expect(page.locator('#preview-body iframe.pdf-frame')).toBeVisible();

    const pdfResp = await page.request.get(`/api/projects/${projectId}/pdf`);
    expect(pdfResp.status()).toBe(200);
    expect(pdfResp.headers()['content-type']).toContain('application/pdf');
    const extPdfBytes = await pdfResp.body();
    expect(extPdfBytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(extPdfBytes.byteLength).toBeGreaterThan(2000);

    // Explicit switch to `builtin` Fast-PDF works alongside the external engine
    await engineSelect.selectOption('builtin');
    const builtinBuildPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const builtinBuildJson = await (await builtinBuildPromise).json();
    expect(builtinBuildJson.build.status).toBe('succeeded');
    expect(builtinBuildJson.build.engine).toBe('builtin');
    await expect(page.locator('#preview-meta')).toContainText('builtin');

    // Switch explicitly back to the external engine and verify clean error diagnostics + last-good PDF preservation
    await engineSelect.selectOption(externalEngine);
    const extGoodPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const extGoodJson = await (await extGoodPromise).json();
    expect(extGoodJson.build.status).toBe('succeeded');
    expect(extGoodJson.build.engine).toBe(externalEngine);

    const revAfterGood = (await readSyncedRevision(page)) ?? revBefore + 1;
    const brokenSource = [
      '\\documentclass{article}',
      '\\begin{document}',
      '\\section{Broken External Build}',
      'Intentional error: \\nonexistentmacro{boom}',
      '\\end{document}',
    ].join('\n');
    await replaceEditorContent(page, brokenSource);
    await waitForPersistedRevision(page, revAfterGood);

    const failPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const failResp = await failPromise;
    expect(failResp.status()).toBe(200);
    const failJson = await failResp.json();
    expect(failJson.build.status).toBe('failed');
    expect(failJson.build.engine).toBe(externalEngine);
    expect(failJson.build.diagnostics.length).toBeGreaterThan(0);
    expect(
      (failJson.build.diagnostics as Array<{ severity: string; line: number | null }>).some(
        (d) => d.severity === 'error' && d.line === 4
      )
    ).toBe(true);

    // Diagnostics drawer opens cleanly and preserves the last-good external PDF
    await expect(page.locator('#diag-drawer')).not.toHaveClass(/\bcollapsed\b/);
    await expect(page.locator('#diag-body .diag-row.error').first()).toBeVisible();
    await expect(page.locator('#preview-banner-slot .preview-banner.red')).toBeVisible();
    await expect(page.locator('#preview-body iframe.pdf-frame')).toBeVisible();
  });

  test('executes forward and reverse SyncTeX across pages via the external TeX engine', async ({
    page,
  }) => {
    const external = await detectExternalEngine(page.request);
    test.skip(
      !external,
      'No external TeX binary (tectonic/xelatex/pdflatex/lualatex) installed on this host — skipping external-engine SyncTeX E2E.'
    );
    const externalEngine = external!.id;

    const { projectId } = await createProjectFromDashboard(page, {
      title: 'External TeX SyncTeX E2E',
      ownerName: 'Lamport',
      template: 'blank',
    });

    await page.locator('#engine-select').selectOption('auto');

    const { source, page2SectionLine, endDocLine } = buildExternalMultiPageDocument();
    const revBefore = (await readSyncedRevision(page)) ?? 1;
    await replaceEditorContent(page, source);
    await waitForPersistedRevision(page, revBefore);

    const buildPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const buildJson = await (await buildPromise).json();
    expect(buildJson.build.status).toBe('succeeded');
    expect(buildJson.build.engine).toBe(externalEngine);
    expect(buildJson.build.has_synctex).toBe(true);
    expect(buildJson.build.page_count).toBeGreaterThanOrEqual(2);

    const pageInput = page.locator('#pdf-page-input');
    await expect(pageInput).toBeVisible();
    await expect(pageInput).toHaveValue('1');

    // Forward SyncTeX: move cursor to Page 2 section line -> jump PDF to Page 2
    await moveCursorToLine(page, page2SectionLine);
    const fwdPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('file=main.tex') &&
        resp.url().includes(`line=${page2SectionLine}`)
    );
    await page.locator('#btn-synctex-forward').click();
    const fwdResp = await fwdPromise;
    expect(fwdResp.status()).toBe(200);
    const fwdData = await fwdResp.json();
    expect(fwdData.mode).toBe('forward');
    expect(fwdData.engine).toBe(externalEngine);
    expect(fwdData.has_synctex).toBe(true);
    expect(fwdData.page).toBe(2);
    expect(fwdData.matched_line).toBeTruthy();

    await expect(pageInput).toHaveValue('2');
    await expect(page.locator('#preview-body iframe.pdf-frame')).toHaveAttribute('src', /#page=2&/);
    await expect(page.locator('.toast')).toContainText('SyncTeX → Page 2/');

    // Reverse SyncTeX: move cursor back to line 1, then jump from PDF Page 2 -> Page 2 source content
    await moveCursorToLine(page, 1);
    const revPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('page=2')
    );
    await page.locator('#btn-synctex-reverse').click();
    const revResp = await revPromise;
    expect(revResp.status()).toBe(200);
    const revData = await revResp.json();
    expect(revData.mode).toBe('reverse');
    expect(revData.engine).toBe(externalEngine);
    expect(revData.file).toBe('main.tex');
    // Must land on real Page 2 content, never on `\end{document}` shipout wrapper
    expect(revData.line).toBeGreaterThanOrEqual(page2SectionLine);
    expect(revData.line).toBeLessThan(endDocLine);

    await expect(page.locator('#sb-pos')).toContainText(`Ln ${revData.line},`);
    await expect(page.locator('.toast')).toContainText(
      `SyncTeX ← Page 2 → main.tex:${revData.line}`
    );
  });
});
