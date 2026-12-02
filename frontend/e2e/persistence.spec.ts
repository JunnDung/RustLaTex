import {
  test,
  expect,
  attachRuntimeGuards,
  createProjectFromDashboard,
  getEditorDoc,
  readSyncedRevision,
  replaceEditorContent,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 5: SQLite persistence across reload', () => {
  test('persists edits to SQLite across page reload and cold browser context without IndexedDB', async ({
    page,
    browser,
  }) => {
    const projectTitle = `SQLite Persistence E2E ${Date.now()}`;
    const { projectId } = await createProjectFromDashboard(page, {
      title: projectTitle,
      ownerName: 'Noether',
      template: 'blank',
    });

    const revBefore = (await readSyncedRevision(page)) ?? 1;
    const persistedDoc = [
      '\\documentclass{article}',
      '\\title{SQLite WAL Durability Check}',
      '\\author{Emmy Noether}',
      '\\begin{document}',
      '\\maketitle',
      '\\section{Conservation Law}',
      'Deterministic marker: SQLITE-PERSIST-TOKEN-2026.',
      'Series identity: $\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$.',
      '\\end{document}',
    ].join('\n');

    await replaceEditorContent(page, persistedDoc);
    await waitForPersistedRevision(page, revBefore);

    // Poll backend SQLite API until the persisted main.tex matches exact final text
    const projResp = await page.request.get(`/api/projects/${encodeURIComponent(projectId)}`);
    expect(projResp.ok()).toBe(true);
    const projJson = await projResp.json();
    const mainFile = (projJson.files as Array<{ id: string; path: string }>).find(
      (f) => f.path === 'main.tex'
    );
    expect(mainFile, 'Expected main.tex file metadata').toBeTruthy();

    await expect
      .poll(async () => {
        const fileResp = await page.request.get(
          `/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(mainFile!.id)}`
        );
        if (!fileResp.ok()) return '';
        const fileJson = await fileResp.json();
        return fileJson.content as string;
      })
      .toBe(persistedDoc);

    const settledProjResp = await page.request.get(`/api/projects/${encodeURIComponent(projectId)}`);
    expect(settledProjResp.ok()).toBe(true);
    const settledProj = await settledProjResp.json();
    const revAfter = settledProj.project.revision as number;
    expect(revAfter).toBeGreaterThan(revBefore);

    // 1. Standard browser reload in the same context
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await expect.poll(() => getEditorDoc(page)).toBe(persistedDoc);
    await expect(page.locator('#preview-body .paper-sheet')).toContainText(
      'SQLITE-PERSIST-TOKEN-2026'
    );
    await expect(page.locator('#preview-body .paper-sheet .katex')).toBeVisible();

    // 2. Cold browser context (empty IndexedDB & localStorage) with only the session cookie:
    // proves the persisted document is served directly from SQLite, not client-side IndexedDB.
    const cookies = await page.context().cookies();
    const coldContext = await browser.newContext();
    await coldContext.addCookies(cookies);
    const coldPage = await coldContext.newPage();
    const coldGuard = attachRuntimeGuards(coldPage);

    try {
      await coldPage.goto(`/project/${encodeURIComponent(projectId)}`);
      await expect(coldPage.locator('#editor-mount .cm-content')).toBeVisible();
      await expect.poll(() => getEditorDoc(coldPage)).toBe(persistedDoc);

      let coldRev = 0;
      await expect
        .poll(async () => {
          const rev = await readSyncedRevision(coldPage);
          if (rev !== null) coldRev = rev;
          return rev !== null && rev >= revAfter;
        })
        .toBe(true);

      await expect(coldPage.locator('#preview-body .paper-sheet')).toContainText(
        'SQLITE-PERSIST-TOKEN-2026'
      );
      await expect(coldPage.locator('#preview-body .paper-sheet .katex')).toBeVisible();

      // Navigate back to Dashboard and verify the persisted project & revision appear in SQLite list
      await coldPage.locator('#btn-back-dash').click();
      await expect(coldPage).toHaveURL(/\/$/);
      const card = coldPage.locator('.project-card', { hasText: projectTitle });
      await expect(card).toBeVisible();
      await expect(card).toContainText(`rev #${coldRev}`);

      coldGuard.assertClean();
    } finally {
      await coldContext.close();
    }
  });
});
