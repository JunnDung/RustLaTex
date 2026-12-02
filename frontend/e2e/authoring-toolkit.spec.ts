import {
  test,
  expect,
  createProjectFromDashboard,
  getEditorDoc,
  moveCursorToLine,
  readSyncedRevision,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 9: Complete Authoring Toolkit', () => {
  test('verifies autocomplete, linter, document outline, project-wide search & replace, symbols, table builder, word goal, command palette, zen mode, themes, and EN/VI i18n', async ({
    page,
  }) => {
    test.setTimeout(90_000);

    await createProjectFromDashboard(page, {
      title: 'Authoring Toolkit E2E',
      ownerName: 'Ada',
      template: 'article',
    });

    // ------------------------------------------------------------------
    // 1. Document Outline: exact \input document order + cross-file jump
    // ------------------------------------------------------------------
    await page.click('.rail-btn[data-tab="outline"]');
    const outlineTexts = await page
      .locator('.outline-item')
      .evaluateAll((els) => els.map((e) => e.textContent?.trim()));
    expect(outlineTexts).toEqual([
      'Introduction',
      'Methodology',
      'Experimental Results',
      'Conclusion',
    ]);

    // Click Methodology (in sections/methodology.tex) -> switches active file cleanly
    await page.locator('.outline-item', { hasText: 'Methodology' }).click();
    await expect(page.locator('#active-file-label')).toHaveText('sections/methodology.tex');
    await expect.poll(() => getEditorDoc(page)).toContain('\\section{Methodology}');

    // ------------------------------------------------------------------
    // 2. Project-Wide Search & Replace (Ctrl+Shift+F)
    // ------------------------------------------------------------------
    // Focus OUTSIDE CodeMirror (rail button) and press Ctrl+Shift+F -> must open Search & focus input
    await page.locator('.rail-btn[data-tab="files"]').focus();
    await page.keyboard.press('ControlOrMeta+Shift+F');
    await expect(page.locator('.rail-btn[data-tab="search"]')).toHaveClass(/\bactive\b/);
    await expect(page.locator('#proj-search-input')).toBeFocused();

    // Search across all files for "RustLaTex" (matches in main.tex + sections/introduction.tex)
    await page.fill('#proj-search-input', 'RustLaTex');
    await expect(page.locator('.search-hit').first()).toBeVisible();
    const initialHitTexts = await page
      .locator('.search-hit')
      .evaluateAll((els) => els.map((e) => e.textContent || ''));
    expect(initialHitTexts.some((t) => t.includes('main.tex:'))).toBe(true);
    expect(initialHitTexts.some((t) => t.includes('sections/introduction.tex:'))).toBe(true);

    // Click a deep line search hit in main.tex -> verifies cold-file jump to exact target line
    const deepMainHit = page.locator('.search-hit', { hasText: /main\.tex:4\d/ }).first();
    const deepHitLabel = (await deepMainHit.textContent()) || '';
    const lineMatch = deepHitLabel.match(/main\.tex:(\d+)/);
    expect(lineMatch).not.toBeNull();
    const expectedLine = Number(lineMatch![1]);
    await deepMainHit.click();
    await expect(page.locator('#active-file-label')).toHaveText('main.tex');
    await expect(page.locator('#sb-pos')).toContainText(`Ln ${expectedLine},`);

    // Replace in File only (main.tex), leaving sections/introduction.tex untouched
    await page.fill('#proj-replace-input', 'NovaTeX');
    await page.click('#btn-replace-file');
    await expect.poll(() => getEditorDoc(page)).toContain('NovaTeX');
    await expect.poll(() => getEditorDoc(page)).not.toContain('RustLaTex');
    // sections/introduction.tex still matches "RustLaTex"
    await expect(page.locator('.search-hit')).toHaveCount(1);
    await expect(page.locator('.search-hit').first()).toContainText('sections/introduction.tex:');

    // Now test true Project-Wide Replace All across remaining files
    await page.fill('#proj-replace-input', 'NovaTeX');
    await page.click('#btn-replace-all');
    await expect(page.locator('.search-hit')).toHaveCount(0);
    await expect(page.locator('#proj-search-results')).toContainText('No matches found.');
    // Verify sections/introduction.tex actually updated
    await page.fill('#proj-search-input', 'NovaTeX');
    const replacedHits = await page
      .locator('.search-hit')
      .evaluateAll((els) => els.map((e) => e.textContent || ''));
    expect(replacedHits.some((t) => t.includes('sections/introduction.tex:'))).toBe(true);
    expect(replacedHits.some((t) => t.includes('main.tex:'))).toBe(true);

    // ------------------------------------------------------------------
    // 3. Smart Project-Wide Autocomplete (\cite, \ref, \input) & Linter
    // ------------------------------------------------------------------
    await moveCursorToLine(page, 42);
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');

    await page.keyboard.type('\\cite{');
    await expect(page.locator('.cm-tooltip-autocomplete')).toBeVisible();
    await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('lamport1994latex');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Enter');
    await page.keyboard.type('\\ref{');
    await expect(page.locator('.cm-tooltip-autocomplete')).toBeVisible();
    await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('eq:commute');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Enter');
    await page.keyboard.type('\\input{');
    await expect(page.locator('.cm-tooltip-autocomplete')).toBeVisible();
    await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('sections/methodology');
    await page.keyboard.press('Escape');

    // Clean up the 3 incomplete test lines and verify live linter flags unclosed \begin{itemize}
    await page.keyboard.press('Enter');
    await page.keyboard.type('\\begin{itemize}');
    await expect(page.locator('.cm-lint-marker-error').first()).toBeVisible();
    await page.keyboard.type('\n\\item OK\n\\end{itemize}');
    // Close our earlier partial \cite{ / \ref{ / \input{ lines cleanly by undoing or selecting
    await page.locator('#editor-mount .cm-content').click();
    await page.keyboard.press('ControlOrMeta+Z');

    // ------------------------------------------------------------------
    // 4. Math Symbol Palette insertion + live KaTeX preview
    // ------------------------------------------------------------------
    await page.click('.rail-btn[data-tab="symbols"]');
    await expect(page.locator('.symbol-btn').first()).toBeVisible();
    expect(await page.locator('.symbol-btn').count()).toBeGreaterThanOrEqual(30);

    // Insert inline math using symbols at end of Conclusion paragraph (line 42)
    await moveCursorToLine(page, 42);
    await page.keyboard.press('End');
    await page.keyboard.type(' Formula: $');
    await page.locator('.symbol-btn', { hasText: /^α$/ }).click();
    await page.keyboard.type(' + ');
    await page.locator('.symbol-btn', { hasText: /^∑$/ }).click();
    await page.locator('.symbol-btn', { hasText: /^a\/b$/ }).click();
    await page.keyboard.type('$');
    await expect.poll(() => getEditorDoc(page)).toContain('\\alpha + \\sum_{i=1}^{n} \\frac{a}{b}');
    await expect(page.locator('#preview-body .katex-error')).toHaveCount(0);

    // ------------------------------------------------------------------
    // 5. Live Word Goal Progress Bar + persistence
    // ------------------------------------------------------------------
    const goalBefore = (await page.locator('#sb-goal-label').textContent()) || '';
    expect(goalBefore).toMatch(/Goal:\s+\d+\/2500\s+\(\d+%\)/);
    page.once('dialog', async (dialog) => {
      expect(dialog.defaultValue()).toBe('2500');
      await dialog.accept('400');
    });
    await page.click('#sb-goal');
    await expect(page.locator('#sb-goal-label')).toContainText('/400 (');
    const goalWidth = await page
      .locator('#sb-goal-fill')
      .evaluate((el) => parseFloat((el as HTMLElement).style.width || '0'));
    expect(goalWidth).toBeGreaterThan(50);

    // ------------------------------------------------------------------
    // 6. Command Palette (Ctrl+K): global trigger, focus, arrows, Escape, Enter
    // ------------------------------------------------------------------
    await page.locator('#btn-share').focus();
    await page.keyboard.press('ControlOrMeta+K');
    await expect(page.locator('#cmd-input')).toBeVisible();
    await expect(page.locator('#cmd-input')).toBeFocused();

    // Pressing Escape closes the palette immediately
    await page.keyboard.press('Escape');
    await expect(page.locator('#cmd-input')).toBeHidden();

    // Open via toolbar button, navigate with ArrowDown, execute Zen Mode via Enter
    await page.click('#btn-cmd-palette');
    await expect(page.locator('#cmd-input')).toBeFocused();
    await page.fill('#cmd-input', 'Zen');
    await expect(page.locator('#cmd-list .cmd-item.active')).toContainText('Toggle Zen Mode');
    await page.keyboard.press('Enter');
    await expect(page.locator('#cmd-input')).toBeHidden();

    // ------------------------------------------------------------------
    // 7. Zen Mode + automatic exit when opening Search (Ctrl+Shift+F)
    // ------------------------------------------------------------------
    await expect(page.locator('#ide-body')).toHaveClass(/\bzen\b/);
    await expect(page.locator('#btn-zen')).toHaveClass(/\bactive\b/);
    await expect(page.locator('.sidebar')).toBeHidden();
    await expect(page.locator('.activity-rail')).toBeHidden();

    // Pressing Ctrl+Shift+F while in Zen Mode exits Zen Mode so Search is visible & focused
    await page.keyboard.press('ControlOrMeta+Shift+F');
    await expect(page.locator('#ide-body')).not.toHaveClass(/\bzen\b/);
    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.locator('#proj-search-input')).toBeFocused();

    // Toggle Zen Mode via toolbar button on & off
    await page.click('#btn-zen');
    await expect(page.locator('#ide-body')).toHaveClass(/\bzen\b/);
    await page.click('#btn-zen');
    await expect(page.locator('#ide-body')).not.toHaveClass(/\bzen\b/);

    // ------------------------------------------------------------------
    // 8. Dark / Light / Sepia Themes (in-place, preserving workspace state!)
    // ------------------------------------------------------------------
    await page.click('.rail-btn[data-tab="files"]');
    await page.locator('.file-item', { hasText: 'methodology.tex' }).click();
    await expect(page.locator('#active-file-label')).toHaveText('sections/methodology.tex');
    await page.click('.rail-btn[data-tab="symbols"]');

    const readTheme = () =>
      page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        bg: getComputedStyle(document.body).backgroundColor,
        stored: localStorage.getItem('rustlatex.theme'),
      }));

    expect((await readTheme()).theme).toBe('dark');
    await page.click('#btn-theme');
    const light = await readTheme();
    expect(light.theme).toBe('light');
    expect(light.stored).toBe('light');
    expect(light.bg).toBe('rgb(244, 246, 249)');
    // Active file and sidebar tab MUST be preserved (no workspace teardown!)
    await expect(page.locator('#active-file-label')).toHaveText('sections/methodology.tex');
    await expect(page.locator('.rail-btn[data-tab="symbols"]')).toHaveClass(/\bactive\b/);

    await page.click('#btn-theme');
    const sepia = await readTheme();
    expect(sepia.theme).toBe('sepia');
    expect(sepia.stored).toBe('sepia');
    expect(sepia.bg).toBe('rgb(239, 231, 216)');

    await page.click('#btn-theme');
    expect((await readTheme()).theme).toBe('dark');

    // ------------------------------------------------------------------
    // 9. English / Tiếng Việt UI Toggle (preserving active file & tab)
    // ------------------------------------------------------------------
    await expect(page.locator('#btn-lang')).toHaveText('EN');
    await page.click('#btn-lang');
    await expect(page.locator('#btn-lang')).toHaveText('VI');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.locator('#btn-compile')).toContainText('Biên dịch PDF');
    await expect(page.locator('#mode-instant')).toContainText('Xem trực tiếp');
    await expect(page.locator('#sb-goal-label')).toContainText('Mục tiêu:');
    await expect(page.locator('#sb-main')).toContainText('Tệp chính:');
    // Active file & sidebar tab restored across language switch
    await expect(page.locator('#active-file-label')).toHaveText('sections/methodology.tex');
    await expect(page.locator('.rail-btn[data-tab="symbols"]')).toHaveClass(/\bactive\b/);

    // Verify Dashboard is also localized in VI
    await page.click('#btn-back-dash');
    await expect(page.locator('#create-project-form')).toBeVisible();
    await expect(page.locator('.dash-hero h1')).toContainText('Soạn thảo LaTeX Cộng tác');
    await expect(page.locator('#create-project-form button[type="submit"]')).toHaveText('Tạo dự án');
    await expect(page.locator('#btn-theme')).toContainText('Giao diện:');

    // Switch back to EN cleanly
    await page.click('#btn-lang');
    await expect(page.locator('#btn-lang')).toHaveText('EN');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('Visual booktabs Table Builder preserves cells on resize, auto-adds booktabs package on Minimal template, previews, and compiles cleanly', async ({
    page,
  }) => {
    test.setTimeout(60_000);

    const { projectId } = await createProjectFromDashboard(page, {
      title: 'Booktabs Table Builder E2E',
      ownerName: 'Ada',
      template: 'blank',
    });

    const revBefore = (await readSyncedRevision(page)) ?? 1;

    // Open Symbols & Table Builder tab
    await page.click('.rail-btn[data-tab="symbols"]');
    await expect(page.locator('#tb-rows')).toBeVisible();

    // Edit cell before resizing -> resize from 3x3 to 4x4 -> edited cell value MUST persist!
    await page.locator('.tb-cell[data-r="0"][data-c="0"]').fill('Method');
    await page.locator('.tb-cell[data-r="1"][data-c="0"]').fill('RustLaTex');
    await page.fill('#tb-rows', '4');
    await page.fill('#tb-cols', '4');
    await page.click('#tb-resize');

    await expect(page.locator('.tb-cell')).toHaveCount(16);
    await expect(page.locator('.tb-cell[data-r="0"][data-c="0"]')).toHaveValue('Method');
    await expect(page.locator('.tb-cell[data-r="1"][data-c="0"]')).toHaveValue('RustLaTex');

    // Place cursor inside document body (line 7, right after "Write your first paragraph here.")
    await moveCursorToLine(page, 7);
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');

    await page.click('#tb-insert');
    await expect.poll(() => getEditorDoc(page)).toContain('\\usepackage{booktabs}');
    await expect.poll(() => getEditorDoc(page)).toContain('\\toprule');
    await expect.poll(() => getEditorDoc(page)).toContain('Method & Header 2 & Header 3 & Header 4');
    await expect.poll(() => getEditorDoc(page)).toContain('RustLaTex & R1C2 & R1C3 & R1C4');

    // Instant preview renders the table with custom cell values
    const previewTable = page.locator('#preview-body table.paper-table');
    await expect(previewTable).toBeVisible();
    await expect(previewTable).toContainText('Method');
    await expect(previewTable).toContainText('RustLaTex');

    // Persist and compile PDF with auto (Tectonic when available, else Built-in) -> must succeed with 0 errors!
    await waitForPersistedRevision(page, revBefore);
    const compileResult = await page.evaluate(async (pid) => {
      const resp = await fetch(`/api/projects/${encodeURIComponent(pid)}/builds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engine: 'auto' }),
      });
      const data = await resp.json();
      return {
        httpStatus: resp.status,
        status: data.build?.status,
        engine: data.build?.engine,
        errors: (data.build?.diagnostics || []).filter((d: { severity: string }) => d.severity === 'error'),
        pages: data.build?.page_count,
      };
    }, projectId);

    expect(compileResult.httpStatus).toBe(200);
    expect(compileResult.status).toBe('succeeded');
    expect(compileResult.errors).toEqual([]);
    expect(compileResult.pages).toBeGreaterThanOrEqual(1);
  });
});
