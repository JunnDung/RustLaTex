import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  attachRuntimeGuards,
  createProjectFromDashboard,
  expect,
  getEditorDoc,
  readSyncedRevision,
  replaceEditorContent,
  test,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 11: Git Snapshots, Diff, AI Auto-Snapshot, Restore & Cloneable .bundle Export', () => {
  test('verifies manual + AI auto-snapshots, snapshot-to-snapshot diff, multi-file restore with active path preservation, viewer role guard, git clone .bundle, and persistence', async ({
    page,
    browser,
  }) => {
    const title = `Git  -- History Verify ${Date.now()}`;
    const { projectId } = await createProjectFromDashboard(page, {
      title,
      ownerName: 'Alice',
      template: 'blank',
    });

    // 1. Open History modal on a brand-new project -> verify automatic "Initial project state" snapshot
    await page.locator('#btn-history').click();
    await expect(page.locator('.snap-item', { hasText: 'Initial project state' })).toBeVisible();
    await expect(page.locator('.snap-item')).toHaveCount(1);
    await page.locator('#modal-close').click();
    await expect(page.locator('#modal-backdrop')).toHaveCount(0);

    // 2. Edit main.tex + create a secondary file sections/notes.tex -> save Snapshot V1
    const mainV1 = [
      '\\documentclass{article}',
      '\\begin{document}',
      '\\section{Intro}',
      'Snapshot V1 baseline content.',
      '\\end{document}',
      '',
    ].join('\n');

    const rev0 = (await readSyncedRevision(page)) ?? 1;
    await replaceEditorContent(page, mainV1);
    const rev1 = await waitForPersistedRevision(page, rev0);

    // Add a secondary file via API so we verify multi-file snapshots + active-file path preservation
    const notesV1 = '\\section{Notes}\nInitial notes from V1.\n';
    const addNotesRes = await page.request.post(`/api/projects/${encodeURIComponent(projectId)}/files`, {
      data: { path: 'sections/notes.tex', content: notesV1 },
    });
    expect(addNotesRes.ok()).toBe(true);
    await expect(page.locator('.file-item:has(.file-name[title="sections/notes.tex"])')).toBeVisible();

    await page.locator('#btn-history').click();
    await page.fill('#snap-label', 'Milestone V1');
    await page.locator('#snap-create-form button[type="submit"]').click();
    await expect(page.locator('.snap-item', { hasText: 'Milestone V1' })).toBeVisible();
    await expect(page.locator('.snap-item', { hasText: 'Milestone V1' })).toContainText('2 files');
    await page.locator('#modal-close').click();

    // 3. Edit main.tex to V2 + add extra.tex -> save Snapshot V2
    const mainV2 = [
      '\\documentclass{article}',
      '\\begin{document}',
      '\\section{Intro}',
      'Snapshot V2 expanded methodology.',
      'Extra line added in V2.',
      '\\end{document}',
      '',
    ].join('\n');
    await replaceEditorContent(page, mainV2);
    await waitForPersistedRevision(page, rev1);

    const addExtraRes = await page.request.post(`/api/projects/${encodeURIComponent(projectId)}/files`, {
      data: { path: 'extra.tex', content: 'Temporary extra appendix in V2.\n' },
    });
    expect(addExtraRes.ok()).toBe(true);

    await page.locator('#btn-history').click();
    await page.fill('#snap-label', 'Milestone V2');
    await page.locator('#snap-create-form button[type="submit"]').click();
    await expect(page.locator('.snap-item', { hasText: 'Milestone V2' })).toBeVisible();
    await expect(page.locator('.snap-item', { hasText: 'Milestone V2' })).toContainText('3 files');
    await page.locator('#modal-close').click();

    // 4. Create an AI proposal and accept it via the real Review Diff modal -> verify auto-snapshot!
    const mainV3Ai = [
      '\\documentclass{article}',
      '\\begin{document}',
      '\\section{Intro}',
      'Snapshot V3 AI-polished contribution.',
      'Extra line added in V2.',
      '\\end{document}',
      '',
    ].join('\n');
    const propRes = await page.request.post(`/api/projects/${encodeURIComponent(projectId)}/proposals`, {
      data: {
        file_path: 'main.tex',
        title: 'Refine Intro Paragraph',
        proposed_content: mainV3Ai,
      },
    });
    expect(propRes.ok()).toBe(true);

    await page.locator('.rail-btn[data-tab="ai"]').click();
    await expect(page.locator('.btn-review-prop').first()).toBeVisible();
    await page.locator('.btn-review-prop').first().click();
    await expect(page.locator('#btn-prop-accept')).toBeVisible();
    await page.locator('#btn-prop-accept').click();
    await expect(page.locator('#modal-backdrop')).toHaveCount(0);
    await expect.poll(() => getEditorDoc(page)).toContain('Snapshot V3 AI-polished contribution.');

    // Open History modal -> confirm the AI auto-snapshot is listed alongside Initial, V1, and V2
    await page.locator('#btn-history').click();
    await expect(
      page.locator('.snap-item', { hasText: 'Before accepting AI edit: Refine Intro Paragraph' })
    ).toBeVisible();
    await expect(page.locator('.snap-item')).toHaveCount(4);

    // 5. Inspect Diff vs Current Workspace by clicking the Milestone V1 card directly
    const v1Card = page.locator('.snap-item', { hasText: 'Milestone V1' });
    const v2Card = page.locator('.snap-item', { hasText: 'Milestone V2' });
    const v2Id = await v2Card.getAttribute('data-id');
    expect(v2Id).toBeTruthy();

    await v1Card.click();
    await expect(v1Card).toHaveClass(/\bactive\b/);
    await expect(page.locator('#snap-diff-summary')).toContainText('Milestone V1');
    await expect(page.locator('#snap-diff-summary')).toContainText('Current Workspace');
    await expect(page.locator('#snap-diff-pane')).toContainText('Snapshot V3 AI-polished contribution.');
    await expect(page.locator('#snap-diff-pane')).toContainText('extra.tex (added)');

    // 6. Snapshot-to-Snapshot diff via the "Compare against" dropdown (V1 -> V2)
    await page.selectOption('#snap-compare-target', v2Id!);
    await expect(page.locator('#snap-diff-summary')).toContainText('Milestone V1');
    await expect(page.locator('#snap-diff-summary')).toContainText('Milestone V2');
    await expect(page.locator('#snap-diff-pane')).toContainText('Snapshot V2 expanded methodology.');
    await expect(page.locator('#snap-diff-pane')).not.toContainText('Snapshot V3 AI-polished contribution.');
    await page.locator('#modal-close').click();

    // 7. Export cloneable .bundle via MCP & Git modal and verify real `git clone` + full commit history
    await page.locator('#btn-git-mcp').click();
    await expect(page.locator('#modal-body')).toContainText('5 commits from Snapshot history');
    await expect(page.locator('#btn-dl-git-bundle')).toBeEnabled();

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#btn-dl-git-bundle').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^git-history-verify-\d+\.bundle$/);
    const dlPath = await download.path();
    expect(dlPath).toBeTruthy();
    const bundleBytes = readFileSync(dlPath!);
    expect(bundleBytes.subarray(0, 15).toString('utf8')).toBe('# v2 git bundle');

    const tmpDir = mkdtempSync(join(tmpdir(), 'rustlatex-e2e-git-history-'));
    try {
      const bFile = join(tmpDir, 'project.bundle');
      const cloneDir = join(tmpDir, 'cloned');
      writeFileSync(bFile, bundleBytes);
      execFileSync('git', ['clone', bFile, cloneDir], { stdio: 'pipe' });

      const logSubjects = execFileSync('git', ['-C', cloneDir, 'log', '--reverse', '--format=%s'], {
        encoding: 'utf8',
      })
        .trim()
        .split(/\r?\n/);
      expect(logSubjects).toHaveLength(5);
      expect(logSubjects[0]).toContain('Initial project state');
      expect(logSubjects[1]).toContain('Milestone V1');
      expect(logSubjects[2]).toContain('Milestone V2');
      expect(logSubjects[3]).toContain('Before accepting AI edit: Refine Intro Paragraph');
      expect(logSubjects[4]).toContain('Workspace state at rev #');

      const gitStatus = execFileSync('git', ['-C', cloneDir, 'status', '--short'], {
        encoding: 'utf8',
      }).trim();
      expect(gitStatus).toBe('');
      expect(existsSync(join(cloneDir, 'main.tex'))).toBe(true);
      expect(existsSync(join(cloneDir, 'sections', 'notes.tex'))).toBe(true);
      expect(existsSync(join(cloneDir, 'extra.tex'))).toBe(true);
      expect(readFileSync(join(cloneDir, 'main.tex'), 'utf8')).toContain(
        'Snapshot V3 AI-polished contribution.'
      );
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
    await page.locator('#modal-close').click();

    // 8. Switch to secondary file `sections/notes.tex`, restore Milestone V1, and verify:
    //    - Active file stays on `sections/notes.tex` even though restore mints new file UUIDs
    //    - `extra.tex` is gone, `main.tex` actually returns to Milestone V1 text
    await page.locator('.rail-btn[data-tab="files"]').click();
    await page.locator('.file-item:has(.file-name[title="sections/notes.tex"])').click();
    await expect(page.locator('#active-file-label')).toHaveText('sections/notes.tex');
    await expect.poll(() => getEditorDoc(page)).toContain('Initial notes from V1.');

    await page.locator('#btn-history').click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('.snap-item', { hasText: 'Milestone V1' }).locator('.btn-snap-restore').click();
    await expect(page.locator('#modal-backdrop')).toHaveCount(0);

    // Active file path preserved + extra.tex removed
    await expect(page.locator('#active-file-label')).toHaveText('sections/notes.tex');
    await expect(page.locator('.file-item', { hasText: 'extra.tex' })).toHaveCount(0);

    // Switch back to main.tex and confirm editor content truly reverted to V1
    await page.locator('.file-item', { hasText: 'main.tex' }).click();
    await expect(page.locator('#active-file-label')).toHaveText('main.tex');
    await expect.poll(() => getEditorDoc(page)).toBe(mainV1);

    // Re-open History modal and confirm Diff of Milestone V1 vs Current Workspace shows no differences
    await page.locator('#btn-history').click();
    await page.locator('.snap-item', { hasText: 'Milestone V1' }).locator('.btn-snap-diff').click();
    await expect(page.locator('#snap-diff-pane')).toContainText('No differences found.');
    await page.locator('#modal-close').click();

    // 9. Verify Viewer (read-only) role in History modal: create/restore hidden, diff works cleanly
    const invRes = await page.request.post(`/api/projects/${encodeURIComponent(projectId)}/invites`, {
      data: { role: 'viewer', label: 'History Viewer' },
    });
    expect(invRes.ok()).toBe(true);
    const invBody = await invRes.json();
    const viewerCtx = await browser.newContext();
    try {
      const viewerPage = await viewerCtx.newPage();
      const viewerGuard = attachRuntimeGuards(viewerPage);
      await viewerPage.goto(`/invite/${encodeURIComponent(invBody.token)}`);
      await viewerPage.fill('#join-name', 'Bob Viewer');
      await viewerPage.locator('#join-form button[type="submit"]').click();
      await expect(viewerPage).toHaveURL(new RegExp(`/project/${projectId}$`));
      await expect(viewerPage.locator('#editor-mount .cm-content')).toBeVisible();

      await viewerPage.locator('#btn-history').click();
      await expect(viewerPage.locator('#snap-readonly-notice')).toBeVisible();
      await expect(viewerPage.locator('#snap-create-form')).toHaveCount(0);
      await expect(viewerPage.locator('.btn-snap-restore')).toHaveCount(0);
      await expect(viewerPage.locator('.snap-item')).toHaveCount(4);
      await viewerPage.locator('.snap-item', { hasText: 'Milestone V2' }).click();
      await expect(viewerPage.locator('#snap-diff-pane')).toContainText('Snapshot V1 baseline content.');
      viewerGuard.assertClean();
    } finally {
      await viewerCtx.close();
    }

    // 10. Reload the page and confirm snapshots and restored editor content persist
    await page.reload();
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await expect.poll(() => getEditorDoc(page)).toBe(mainV1);
    await page.locator('#btn-history').click();
    await expect(page.locator('.snap-item')).toHaveCount(4);
    await expect(page.locator('.snap-item', { hasText: 'Milestone V1' })).toBeVisible();
  });
});
