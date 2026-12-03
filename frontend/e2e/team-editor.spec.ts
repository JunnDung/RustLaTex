import { test, expect, attachRuntimeGuards, createProjectFromDashboard, getEditorDoc } from './helpers';

test('broadcasts review and chat while enforcing team roles', async ({ page: owner, browser }) => {
  const { projectId } = await createProjectFromDashboard(owner, {
    title: 'Team Editor E2E', ownerName: 'Alice', template: 'blank',
  });
  const api = `/api/projects/${projectId}`;
  const editorContext = await browser.newContext();
  const viewerContext = await browser.newContext();
  try {
    const editor = await editorContext.newPage();
    const viewer = await viewerContext.newPage();
    const guards = [attachRuntimeGuards(editor), attachRuntimeGuards(viewer)];
    for (const [page, role, name] of [[editor, 'editor', 'Bob'], [viewer, 'viewer', 'Carol']] as const) {
      const invite = await owner.request.post(`${api}/invites`, { data: { role } });
      expect(invite.status()).toBe(201);
      await page.goto(`/invite/${(await invite.json()).token}`);
      await page.locator('#join-name').fill(name);
      await page.locator('#join-form button[type="submit"]').click();
      await expect(page.locator('#sync-badge')).toContainText(/Synced/);
      const denied = await page.request.post(`${api}/invites`, { data: { role: 'viewer' } });
      expect(denied.status()).toBe(403);
    }
    await expect(owner.locator('#avatar-stack .avatar-pill')).toHaveCount(3);

    const content = viewer.locator('#editor-mount .cm-content');
    await expect(content).toHaveAttribute('contenteditable', 'false');
    const before = await getEditorDoc(viewer);
    await content.click();
    await viewer.keyboard.insertText('Viewer edit');
    expect(await getEditorDoc(viewer)).toBe(before);

    for (const page of [owner, editor, viewer]) await page.locator('[data-tab="comments"]').click();
    await owner.locator('#comment-input').fill('Owner review draft');
    await viewer.locator('#comment-input').fill('Check the opening paragraph');
    await viewer.locator('#comment-form button').click();
    const review = 'Check the opening paragraph';
    await expect(owner.locator('.comment-card')).toContainText(review);
    await expect(owner.locator('#comment-input')).toHaveValue('Owner review draft');
    await expect(owner.locator('#comment-input')).toBeFocused();
    await editor.locator('.comment-card').filter({ hasText: review }).locator('.btn-resolve-comment').click();
    await expect(owner.locator('.comment-card.resolved')).toContainText(review);
    await expect(viewer.locator('.comment-card.resolved')).toContainText(review);

    for (const page of [owner, editor]) await page.locator('[data-tab="chat"]').click();
    await owner.locator('#chat-input').fill('Owner chat draft');
    await editor.locator('#chat-input').fill('Review complete');
    await editor.locator('#chat-form button').click();
    await expect(owner.locator('.chat-bubble')).toContainText('Review complete');
    await expect(owner.locator('#chat-input')).toHaveValue('Owner chat draft');
    await expect(owner.locator('#chat-input')).toBeFocused();
    await expect(viewer.locator('#chat-badge')).toHaveText('1');
    await viewer.locator('[data-tab="chat"]').click();
    await expect(viewer.locator('.chat-bubble')).toContainText('Review complete');

    for (const [page, name] of [[owner, 'Owner'], [editor, 'Editor']] as const) {
      await page.locator('#btn-history').click();
      await page.locator('#snap-label').fill(`${name} checkpoint`);
      await page.locator('#snap-create-form button[type="submit"]').click();
      await expect(page.locator('.snap-item', { hasText: `${name} checkpoint` })).toBeVisible();
      await page.locator('#modal-close').click();
    }
    for (const guard of guards) guard.assertClean();
  } finally {
    await Promise.all([editorContext.close(), viewerContext.close()]);
  }
});
