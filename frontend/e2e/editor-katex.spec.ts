import {
  test,
  expect,
  createProjectFromDashboard,
  getEditorDoc,
  moveCursorToLine,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 1: CodeMirror 6 LaTeX editing & live KaTeX preview', () => {
  test('opens the app, edits LaTeX in CodeMirror 6, and updates KaTeX preview live', async ({
    page,
  }) => {
    await createProjectFromDashboard(page, {
      title: 'KaTeX Live Preview E2E',
      ownerName: 'Ada',
      template: 'blank',
    });

    // Instant KaTeX preview mode is active by default
    await expect(page.locator('#mode-instant')).toHaveClass(/\bactive\b/);
    await expect(page.locator('#preview-body .paper-sheet')).toBeVisible();

    const revBefore = (await readSyncedRevision(page)) ?? 1;

    const deterministicDoc = [
      '\\documentclass{article}',
      '\\title{Deterministic Quantum Optics Notes}',
      '\\author{Ada Lovelace}',
      '\\begin{document}',
      '\\maketitle',
      '\\section{Energy Equivalence}',
      'The relativistic dispersion relation is $E = mc^2 + \\alpha\\beta$.',
      '\\begin{equation}',
      '\\int_0^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}',
      '\\end{equation}',
      '\\end{document}',
    ].join('\n');

    await replaceEditorContent(page, deterministicDoc);

    // Also type a live sentence with real keystrokes at the end of line 7 (the prose/math line)
    await moveCursorToLine(page, 7);
    await page.keyboard.press('End');
    await page.keyboard.type(' Verified live keystroke marker.');

    // Verify full doc includes both pasted structure and typed suffix
    await expect.poll(() => getEditorDoc(page)).toContain('Verified live keystroke marker.');

    // Verify live KaTeX preview updates with title, section heading, prose, and rendered math
    const preview = page.locator('#preview-body .paper-sheet');
    await expect(preview).toContainText('Deterministic Quantum Optics Notes');
    await expect(preview).toContainText('Energy Equivalence');
    await expect(preview).toContainText('Verified live keystroke marker.');

    // KaTeX must render both inline and display equations into .katex DOM nodes
    const katexNodes = preview.locator('.katex');
    await expect(katexNodes.first()).toBeVisible();
    await expect(preview.locator('.katex-display')).toBeVisible();
    await expect(preview).toContainText('π');

    // Status bar word count updates to a positive count
    await expect(page.locator('#sb-words')).not.toHaveText(/^0 words$/);

    // Floating math hover card appears when the cursor is inside inline math ($E = mc^2 ...$)
    await page.keyboard.press('Home');
    const lineText = 'The relativistic dispersion relation is $E = mc^2';
    for (let i = 0; i < lineText.indexOf('$') + 3; i++) {
      await page.keyboard.press('ArrowRight');
    }
    const mathFloat = page.locator('#math-float');
    await expect(mathFloat).toBeVisible();
    await expect(mathFloat.locator('.katex')).toBeVisible();

    // Confirm edit persisted cleanly to the server
    await waitForPersistedRevision(page, revBefore);
  });
});
