import {
  test,
  expect,
  attachRuntimeGuards,
  createProjectFromDashboard,
  getEditorDoc,
  moveCursorToLine,
  readSyncedRevision,
  replaceEditorContent,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 4: Two-session CRDT collaboration with live cursors', () => {
  test('syncs live cursors and bidirectional edits across two isolated browser contexts', async ({
    page: alicePage,
    browser,
  }) => {
    const { projectId } = await createProjectFromDashboard(alicePage, {
      title: 'CRDT Two-Session E2E',
      ownerName: 'Alice',
      template: 'blank',
    });

    // Seed a deterministic document with distinct target lines for Alice (line 6) and Bob (line 8)
    const initialRev = (await readSyncedRevision(alicePage)) ?? 1;
    const starterDoc = [
      '\\documentclass{article}',
      '\\title{Collaborative CRDT Manuscript}',
      '\\author{Alice and Bob}',
      '\\begin{document}',
      '\\maketitle',
      'LineSixAnchor:',
      '',
      'LineEightAnchor:',
      '\\end{document}',
    ].join('\n');
    await replaceEditorContent(alicePage, starterDoc);
    await waitForPersistedRevision(alicePage, initialRev);

    // Alice generates a team Editor invite link from the Share modal
    await alicePage.locator('#btn-share').click();
    await expect(alicePage.locator('#invite-create-form')).toBeVisible();
    await alicePage.locator('#inv-role').selectOption('editor');
    await alicePage.locator('#invite-create-form button[type="submit"]').click();

    const inviteInput = alicePage.locator('#created-invite-url');
    await expect(inviteInput).toBeVisible();
    const inviteUrl = await inviteInput.inputValue();
    expect(inviteUrl).toContain('/invite/');
    await alicePage.locator('#modal-close').click();

    // Bob opens an isolated browser context (separate cookies + separate IndexedDB) and joins via invite
    const bobContext = await browser.newContext();
    const bobPage = await bobContext.newPage();
    const bobGuard = attachRuntimeGuards(bobPage);

    try {
      await bobPage.goto(inviteUrl);
      await expect(bobPage.locator('#join-form')).toBeVisible();
      await bobPage.fill('#join-name', 'Bob');
      await bobPage.locator('#join-form button[type="submit"]').click();

      await expect(bobPage).toHaveURL(new RegExp(`/project/${projectId}$`));
      await expect(bobPage.locator('#editor-mount .cm-content')).toBeVisible();
      await expect(bobPage.locator('#sync-badge')).toContainText(/Synced · #\d+/);

      // Both sessions should see each other in the online presence avatar stack
      await expect(alicePage.locator('#avatar-stack .avatar-pill')).toHaveCount(2);
      await expect(bobPage.locator('#avatar-stack .avatar-pill')).toHaveCount(2);
      await expect(alicePage.locator('#avatar-stack .avatar-pill[title*="Bob"]')).toBeVisible();
      await expect(bobPage.locator('#avatar-stack .avatar-pill[title*="Alice"]')).toBeVisible();

      // Verify initial CRDT state converged on Bob's side
      await expect.poll(() => getEditorDoc(bobPage)).toBe(starterDoc);

      // Position cursors on distinct lines and verify live Yjs awareness cursors render in both editors
      await moveCursorToLine(alicePage, 6);
      await moveCursorToLine(bobPage, 8);

      const bobCursorInAlice = alicePage.locator('#editor-mount .cm-ySelectionCaret');
      const aliceCursorInBob = bobPage.locator('#editor-mount .cm-ySelectionCaret');
      await expect(bobCursorInAlice.first()).toBeVisible();
      await expect(aliceCursorInBob.first()).toBeVisible();
      await expect(alicePage.locator('#editor-mount .cm-ySelectionInfo')).toContainText('Bob');
      await expect(bobPage.locator('#editor-mount .cm-ySelectionInfo')).toContainText('Alice');

      // Alice edits line 6 -> Bob's editor and KaTeX preview update live without reload
      await alicePage.keyboard.press('End');
      await alicePage.keyboard.type(' ALICE_CRDT_MARKER');

      await expect.poll(() => getEditorDoc(bobPage)).toContain('ALICE_CRDT_MARKER');
      await expect(bobPage.locator('#preview-body .paper-sheet')).toContainText(
        'ALICE_CRDT_MARKER'
      );

      // Bob edits line 8 with text + math -> Alice's editor and KaTeX preview update live
      await moveCursorToLine(bobPage, 8);
      await bobPage.keyboard.press('End');
      await bobPage.keyboard.type(' BOB_CRDT_MARKER $a^2 + b^2 = c^2$');

      await expect.poll(() => getEditorDoc(alicePage)).toContain('BOB_CRDT_MARKER');
      await expect(alicePage.locator('#preview-body .paper-sheet')).toContainText(
        'BOB_CRDT_MARKER'
      );
      await expect(alicePage.locator('#preview-body .paper-sheet .katex')).toBeVisible();

      // Wait for both sessions to report Synced and assert byte-for-byte CRDT convergence
      await expect(alicePage.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      await expect(bobPage.locator('#sync-badge')).toContainText(/Synced · #\d+/);

      await expect
        .poll(async () => {
          const [docA, docB] = await Promise.all([getEditorDoc(alicePage), getEditorDoc(bobPage)]);
          return docA === docB && docA.includes('ALICE_CRDT_MARKER') && docA.includes('BOB_CRDT_MARKER');
        })
        .toBe(true);

      bobGuard.assertClean();
    } finally {
      await bobContext.close();
    }
  });
});
