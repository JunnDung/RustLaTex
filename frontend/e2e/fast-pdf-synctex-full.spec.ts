import {
  test,
  expect,
  createProjectFromDashboard,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
  getEditorDoc,
} from './helpers';

test.describe('Flow 12: Built-in Fast-PDF full workflow (controls, multi-file SyncTeX, preservation & 1-click Auto-Fix)', () => {
  test('verifies page/zoom controls, \\clearpage multi-file SyncTeX, last-good multi-page preservation across reload, and 1-click Auto-Fixes', async ({
    page,
  }) => {
    const { projectId } = await createProjectFromDashboard(page, {
      title: 'Fast-PDF Full Verification',
      ownerName: 'Euler',
      template: 'blank',
    });

    // Explicitly select Built-in Fast-PDF engine
    const engineSelect = page.locator('#engine-select');
    await engineSelect.selectOption('builtin');

    // Create an included subfile `sections/part2.tex` via API (with session cookie)
    const part2Source = [
      '\\section{Included Methodology}',
      'This section lives in sections/part2.tex and starts on page 2 after \\texttt{clearpage}.',
      '\\begin{equation} E = mc^2 \\end{equation}',
      'Post-equation paragraph inside the included section.',
    ].join('\n');
    const createSubResp = await page.request.post(`/api/projects/${projectId}/files`, {
      data: { path: 'sections/part2.tex', content: part2Source },
    });
    expect(createSubResp.status()).toBe(201);
    await expect(page.locator('#sidebar-content')).toContainText('part2.tex');

    // Write multi-page main.tex using \clearpage, \input{./sections/part2}, and \newpage
    const mainSource = [
      '\\documentclass{article}',
      '\\title{Full Fast-PDF and SyncTeX Verification}',
      '\\author{Euler}',
      '\\begin{document}',
      '\\maketitle',
      '\\section{Opening Overview}',
      'First page introductory prose with single-line math below.',
      '\\begin{equation} a^2 + b^2 = c^2 \\end{equation}',
      '\\clearpage',
      '\\input{./sections/part2}',
      '\\newpage',
      '\\section{Final Conclusions}',
      'Third page concluding remarks.',
      '\\end{document}',
    ].join('\n');

    const revBefore = (await readSyncedRevision(page)) ?? 1;
    await replaceEditorContent(page, mainSource);
    await waitForPersistedRevision(page, revBefore);

    // 1. Compile via explicit `builtin` -> 3-page PDF + SyncTeX
    const build1Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const build1Json = await (await build1Promise).json();
    expect(build1Json.build.status).toBe('succeeded');
    expect(build1Json.build.engine).toBe('builtin');
    expect(build1Json.build.page_count).toBe(3);
    expect(build1Json.build.has_synctex).toBe(true);

    // Verify Diagnostics drawer Clean badge + Raw Log toggle
    await expect(page.locator('#diag-header')).toContainText('Clean');
    await page.locator('#btn-toggle-raw-log').click();
    await expect(page.locator('#diag-drawer')).not.toHaveClass(/\bcollapsed\b/);
    await expect(page.locator('#diag-body .raw-log-pre')).toContainText(
      'RustLaTex Built-in Fast-PDF Engine'
    );
    await expect(page.locator('#diag-body .raw-log-pre')).toContainText('3 pages');
    await page.locator('#btn-toggle-raw-log').click();
    await page.locator('#diag-header').click(); // collapse again

    // 2. Verify Page steppers (Prev/Next), Page input, and Zoom controls
    const pageInput = page.locator('#pdf-page-input');
    const prevBtn = page.locator('#btn-pdf-prev');
    const nextBtn = page.locator('#btn-pdf-next');
    const zoomSelect = page.locator('#pdf-zoom-select');
    const pdfFrame = page.locator('#preview-body iframe.pdf-frame');

    await expect(pageInput).toHaveValue('1');
    await expect(pageInput).toHaveAttribute('max', '3');
    await expect(prevBtn).toBeDisabled();
    await expect(nextBtn).toBeEnabled();

    await nextBtn.click();
    await expect(pageInput).toHaveValue('2');
    await expect(prevBtn).toBeEnabled();
    await expect(pdfFrame).toHaveAttribute('src', /#page=2&zoom=page-width$/);

    await zoomSelect.selectOption('125');
    await expect(pdfFrame).toHaveAttribute('src', /#page=2&zoom=125$/);

    await nextBtn.click();
    await expect(pageInput).toHaveValue('3');
    await expect(nextBtn).toBeDisabled();
    await expect(pdfFrame).toHaveAttribute('src', /#page=3&zoom=125$/);

    await zoomSelect.selectOption('page-fit');
    await expect(pdfFrame).toHaveAttribute('src', /#page=3&zoom=page-fit$/);

    await prevBtn.click();
    await expect(pageInput).toHaveValue('2');

    // 3. Multi-file Reverse SyncTeX: Page 2 -> switches editor to sections/part2.tex:1!
    const revPage2Promise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('page=2')
    );
    await page.locator('#btn-synctex-reverse').click();
    const revPage2 = await (await revPage2Promise).json();
    expect(revPage2.file).toBe('sections/part2.tex');
    expect(revPage2.line).toBe(1);
    await expect(page.locator('#active-file-label')).toHaveText('sections/part2.tex');
    await expect(page.locator('.toast')).toContainText('SyncTeX ← Page 2 → sections/part2.tex:1');

    // Multi-file Forward SyncTeX: move to page 1 manually, then sync cursor from sections/part2.tex -> jumps back to Page 2!
    await prevBtn.click();
    await expect(pageInput).toHaveValue('1');
    const fwdPart2Promise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/api/projects/${projectId}/synctex`) &&
        resp.url().includes('file=sections%2Fpart2.tex')
    );
    await page.locator('#btn-synctex-forward').click();
    const fwdPart2 = await (await fwdPart2Promise).json();
    expect(fwdPart2.page).toBe(2);
    await expect(pageInput).toHaveValue('2');

    // Reverse SyncTeX from Page 3 -> switches back to main.tex line 12 (\section{Final Conclusions})
    await nextBtn.click();
    await expect(pageInput).toHaveValue('3');
    await page.locator('#btn-synctex-reverse').click();
    await expect(page.locator('#active-file-label')).toHaveText('main.tex');
    await expect(page.locator('#sb-pos')).toContainText('Ln 12,');

    // 4. Introduce mismatched \begin{itemize} ... \end{enumerate} -> verify last-good PDF
    //    preserves totalPages=3 (NOT collapsed to 1!) even across reload, then 1-click Auto-Fix!
    const revGood = (await readSyncedRevision(page)) ?? revBefore + 1;
    const mismatchedMain = mainSource.replace(
      '\\end{document}',
      '\\begin{itemize}\n\\item Mismatched list item\n\\end{enumerate}\n\\end{document}'
    );
    await replaceEditorContent(page, mismatchedMain);
    await waitForPersistedRevision(page, revGood);

    // Stay on page 2 before compiling broken doc so we confirm page + totalPages are preserved
    await prevBtn.click();
    await expect(pageInput).toHaveValue('2');

    const fail1Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fail1Json = await (await fail1Promise).json();
    expect(fail1Json.build.status).toBe('failed');
    expect(fail1Json.build.page_count).toBe(0);

    // Preserved last-good PDF still shows page 2 / 3 with red error banner & auto-opened diagnostics!
    await expect(page.locator('#preview-banner-slot .preview-banner.red')).toBeVisible();
    await expect(page.locator('#diag-drawer')).not.toHaveClass(/\bcollapsed\b/);
    await expect(pageInput).toHaveValue('2');
    await expect(pageInput).toHaveAttribute('max', '3');
    await expect(page.locator('#btn-pdf-next')).toBeEnabled();

    // Reload browser and confirm last_good_page_count=3 survives reload too!
    await page.reload();
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await page.locator('#mode-pdf').click();
    await expect(page.locator('#pdf-page-input')).toHaveAttribute('max', '3');
    await expect(page.locator('#preview-banner-slot .preview-banner.red')).toBeVisible();
    await page.locator('#btn-show-errors').click();

    // Click 1-click Auto-Fix: Replace with \end{itemize}
    const fixBtn1 = page.locator('#diag-body .btn-quick-fix').first();
    await expect(fixBtn1).toContainText('Replace with \\end{itemize}');
    const revBeforeFix1 = (await readSyncedRevision(page)) ?? revGood + 1;
    await fixBtn1.click();
    await expect.poll(() => getEditorDoc(page)).toContain('\\end{itemize}');
    await expect.poll(() => getEditorDoc(page)).not.toContain('\\end{enumerate}');
    await waitForPersistedRevision(page, revBeforeFix1);

    // Recompile -> succeeds cleanly in 1 click!
    const fixed1Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fixed1Json = await (await fixed1Promise).json();
    expect(fixed1Json.build.status).toBe('succeeded');
    await expect(page.locator('#diag-header')).toContainText('Clean');
    await expect(page.locator('#preview-banner-slot .preview-banner.red')).toHaveCount(0);

    // 5. Cross-file 1-click Auto-Fix: break `sections/part2.tex` while viewing `main.tex`,
    //    compile, click Auto-Fix -> switches to `sections/part2.tex`, waits for Yjs sync, fixes it!
    const brokenPart2 = part2Source + '\n\\begin{itemize}\n\\item Unclosed in subfile\n\\end{enumerate}\n';
    const breakSubResp = await page.request.post(`/api/projects/${projectId}/files`, {
      data: { path: 'sections/part2.tex', content: brokenPart2 },
    });
    expect(breakSubResp.status()).toBe(201);
    await expect(page.locator('#active-file-label')).toHaveText('main.tex');

    const fail2Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fail2Json = await (await fail2Promise).json();
    expect(fail2Json.build.status).toBe('failed');
    await expect(page.locator('#diag-body .diag-row.error').first()).toContainText(
      'sections/part2.tex:'
    );

    const fixBtn2 = page.locator('#diag-body .btn-quick-fix').first();
    await expect(fixBtn2).toContainText('Replace with \\end{itemize}');
    await fixBtn2.click();

    // Must switch to sections/part2.tex, hydrate Yjs doc, apply replacement, and persist!
    await expect(page.locator('#active-file-label')).toHaveText('sections/part2.tex');
    await expect.poll(() => getEditorDoc(page)).toContain('\\end{itemize}');
    await expect.poll(() => getEditorDoc(page)).not.toContain('\\end{enumerate}');
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);

    const fixed2Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fixed2Json = await (await fixed2Promise).json();
    expect(fixed2Json.build.status).toBe('succeeded');
    await expect(page.locator('#diag-header')).toContainText('Clean');

    // 6. Missing \input 1-click Auto-Fix (create_file action)
    await page.locator('#sidebar-content .file-item', { hasText: 'main.tex' }).first().click();
    await expect(page.locator('#active-file-label')).toHaveText('main.tex');
    await expect.poll(() => getEditorDoc(page)).toContain('\\documentclass');
    const revBeforeMissing = (await readSyncedRevision(page)) ?? 1;
    const docWithMissing = (await getEditorDoc(page)).replace(
      '\\end{document}',
      '\\input{sections/missing_auto}\n\\end{document}'
    );
    await replaceEditorContent(page, docWithMissing);
    await waitForPersistedRevision(page, revBeforeMissing);

    const fail3Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fail3Json = await (await fail3Promise).json();
    expect(fail3Json.build.status).toBe('failed');

    const createFixBtn = page.locator('#diag-body .btn-quick-fix').first();
    await expect(createFixBtn).toContainText('Create sections/missing_auto.tex');
    await createFixBtn.click();
    await expect(page.locator('#active-file-label')).toHaveText('sections/missing_auto.tex');

    // Recompile now succeeds with the auto-created file!
    const fixed3Promise = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/projects/${projectId}/builds`) &&
        resp.request().method() === 'POST'
    );
    await page.locator('#btn-compile').click();
    const fixed3Json = await (await fixed3Promise).json();
    expect(fixed3Json.build.status).toBe('succeeded');
    await expect(page.locator('#diag-header')).toContainText('Clean');
  });
});
