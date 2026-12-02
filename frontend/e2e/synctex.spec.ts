import {
  test,
  expect,
  createProjectFromDashboard,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
  moveCursorToLine,
} from './helpers';

function buildMultiPageDocument(): { source: string; lateSectionLine: number } {
  const lines: string[] = [
    '\\documentclass{article}',
    '\\title{Multi-Page SyncTeX Verification Paper}',
    '\\author{SyncTeX Suite}',
    '\\begin{document}',
    '\\maketitle',
  ];

  let lateSectionLine = 1;
  // 14 substantial sections ensure the Built-in Fast-PDF engine spans multiple pages (>= 2)
  for (let i = 1; i <= 14; i++) {
    if (i === 13) {
      lateSectionLine = lines.length + 1; // 1-based line number of Section 13
    }
    lines.push(`\\section{Section ${i}: Deterministic SyncTeX Anchor}`);
    lines.push(
      `Paragraph A for section ${i}. RustLaTex records exact source file and line provenance for every typeset block so forward and reverse SyncTeX jumps land accurately across page boundaries.`
    );
    lines.push('');
    lines.push(
      `Paragraph B for section ${i}. Additional deterministic filler prose to force realistic vertical pagination across pages in the embedded pure-Rust Fast-PDF renderer without needing external TeX binaries.`
    );
    lines.push('');
  }

  lines.push('\\end{document}');
  return { source: lines.join('\n'), lateSectionLine };
}

test.describe('Flow 3: Forward and reverse SyncTeX', () => {
  test('jumps from editor line to PDF page (forward) and from PDF page back to editor line (reverse)', async ({
    page,
  }) => {
    const { projectId } = await createProjectFromDashboard(page, {
      title: 'SyncTeX Bidirectional E2E',
      ownerName: 'Gauss',
      template: 'blank',
    });

    await page.locator('#engine-select').selectOption('builtin');

    const { source, lateSectionLine } = buildMultiPageDocument();
    const revBefore = (await readSyncedRevision(page)) ?? 1;
    await replaceEditorContent(page, source);
    await waitForPersistedRevision(page, revBefore);

    // Compile multi-page PDF via built-in Fast-PDF
    const buildRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const buildResp = await buildRespPromise;
    expect(buildResp.status()).toBe(200);
    const buildJson = await buildResp.json();
    expect(buildJson.build.status).toBe('succeeded');
    expect(buildJson.build.has_synctex).toBe(true);
    expect(buildJson.build.page_count).toBeGreaterThanOrEqual(2);

    const pageInput = page.locator('#pdf-page-input');
    await expect(pageInput).toBeVisible();
    await expect(pageInput).toHaveValue('1');

    // ---- Forward SyncTeX: move cursor to lateSectionLine (on page >= 2) -> Sync Cursor -> PDF ----
    await moveCursorToLine(page, lateSectionLine);

    const fwdRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('file=main.tex') &&
        resp.url().includes(`line=${lateSectionLine}`)
    );
    await page.locator('#btn-synctex-forward').click();

    const fwdResp = await fwdRespPromise;
    expect(fwdResp.status()).toBe(200);
    const fwdData = await fwdResp.json();
    expect(fwdData.mode).toBe('forward');
    expect(fwdData.has_synctex).toBe(true);
    expect(fwdData.page).toBeGreaterThanOrEqual(2);
    expect(fwdData.matched_line).toBeTruthy();

    const targetPage = String(fwdData.page);
    await expect(pageInput).toHaveValue(targetPage);
    await expect(page.locator('#preview-body iframe.pdf-frame')).toHaveAttribute(
      'src',
      new RegExp(`#page=${targetPage}&`)
    );
    await expect(page.locator('.toast')).toContainText(`SyncTeX → Page ${targetPage}/`);

    // ---- Reverse SyncTeX: reset cursor to line 1, jump from PDF page >= 2 back to source ----
    await moveCursorToLine(page, 1);

    // Confirm PDF viewer is still on page >= 2 (explicitly set page 2 to exercise page selector too)
    await pageInput.fill('2');
    await pageInput.dispatchEvent('change');
    await expect(page.locator('#preview-body iframe.pdf-frame')).toHaveAttribute(
      'src',
      /#page=2&/
    );

    const revRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('page=2')
    );
    await page.locator('#btn-synctex-reverse').click();

    const revResp = await revRespPromise;
    expect(revResp.status()).toBe(200);
    const revData = await revResp.json();
    expect(revData.mode).toBe('reverse');
    expect(revData.file).toBe('main.tex');
    expect(revData.line).toBeGreaterThan(1);

    // CodeMirror cursor jumped from line 1 to the reverse SyncTeX source line for page 2
    await expect(page.locator('#sb-pos')).toContainText(`Ln ${revData.line},`);
    await expect(page.locator('.toast')).toContainText(
      `SyncTeX ← Page 2 → main.tex:${revData.line}`
    );
  });
});
