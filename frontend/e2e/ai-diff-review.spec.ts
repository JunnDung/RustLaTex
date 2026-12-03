import { test, expect } from '@playwright/test';
import {
  attachRuntimeGuards, createProjectFromDashboard, getEditorDoc,
  readSyncedRevision, replaceEditorContent, waitForPersistedRevision,
} from './helpers';

const source = '\\documentclass{article}\n\\begin{document}\nOriginal claim.\n\\end{document}\n';
const proposed = source.replace('Original claim.', 'Revised claim.');

for (const decision of ['accept', 'reject', 'conflict'] as const) {
  test(`MCP diff review: ${decision}`, async ({ page: owner, browser, request }) => {
    // The conflict case deliberately receives HTTP 409 in the browser.
    const ownerGuard = decision === 'conflict' ? undefined : attachRuntimeGuards(owner);
    const { projectId } = await createProjectFromDashboard(owner, { title: `Diff review ${decision}` });
    const api = `/api/projects/${projectId}`;
    const revision = (await readSyncedRevision(owner))!;
    await replaceEditorContent(owner, source);
    await waitForPersistedRevision(owner, revision);
    const context = await browser.newContext();
    try {
      const peer = await context.newPage();
      const peerGuard = attachRuntimeGuards(peer);
      const invite = await owner.request.post(`${api}/invites`, { data: { role: 'editor' } });
      expect(invite.status()).toBe(201);
      await peer.goto(`/invite/${(await invite.json()).token}`);
      await peer.locator('#join-name').fill('Bob');
      await peer.locator('#join-form button[type="submit"]').click();
      await expect(peer.locator('#sync-badge')).toContainText('Synced');
      await expect.poll(() => getEditorDoc(peer)).toBe(source);
      await expect(owner.locator('#avatar-stack .avatar-pill')).toHaveCount(2);

      const token = await owner.request.post(`${api}/mcp/tokens`, {
        data: { label: 'Review Bot', scope: 'write' },
      });
      expect(token.status()).toBe(201);
      const { secret } = await token.json();
      async function rpc(method: string, params: object) {
        const response = await request.post(`${api}/mcp`, {
          headers: { Authorization: `Bearer ${secret}` },
          data: { jsonrpc: '2.0', id: method, method, params },
        });
        expect(response.ok()).toBe(true);
        const body = await response.json();
        expect(body.error).toBeUndefined();
        return body.result;
      }
      async function snapshots() {
        const response = await owner.request.get(`${api}/snapshots`);
        expect(response.ok()).toBe(true);
        return (await response.json()).snapshots;
      }
      const initialSnapshots = await snapshots();
      await owner.locator('.rail-btn[data-tab="ai"]').click();
      await peer.locator('.rail-btn[data-tab="ai"]').click();
      const title = `Revise claim (${decision})`;
      const sentAt = performance.now();
      const proposal = await rpc('tools/call', {
        name: 'propose_edit',
        arguments: { path: 'main.tex', title, proposed_content: proposed, await_approval: true },
      });
      const taskParams = { taskId: proposal.task.taskId };
      expect(proposal.task.status).toBe('input_required');
      const card = (page: typeof owner) => page.locator('.proposal-card').filter({ hasText: title });
      await expect(card(owner)).toHaveClass(/\bpending\b/);
      const listedMs = performance.now() - sentAt;
      await expect(card(peer)).toHaveClass(/\bpending\b/);
      const pending = await rpc('tasks/get', taskParams);
      expect(pending.status).toBe('input_required');
      expect(pending.inputRequests[`approve_${proposal.proposal_id}`].method).toBe('elicitation/create');
      const openedAt = performance.now();
      await card(owner).locator('.btn-review-prop').click();
      const diff = owner.locator('#modal-body .diff-line');
      await expect(diff).toHaveCount(5);
      expect(await diff.locator('span').allTextContents()).toEqual([
        '1', '1', ' ', '\\documentclass{article}',
        '2', '2', ' ', '\\begin{document}',
        '3', '', '-', 'Original claim.',
        '', '3', '+', 'Revised claim.',
        '4', '4', ' ', '\\end{document}',
      ]);
      const diffMs = performance.now() - openedAt;
      let expected = source;
      if (decision === 'conflict') {
        expected = source.replace('Original claim.', 'Peer amended the claim.');
        const peerRevision = (await readSyncedRevision(peer))!;
        await replaceEditorContent(peer, expected);
        await waitForPersistedRevision(peer, peerRevision);
        await expect.poll(() => getEditorDoc(owner)).toBe(expected);
      }

      const action = decision === 'reject' ? 'reject' : 'accept';
      const responsePromise = owner.waitForResponse(r => r.url().endsWith(
        `/proposals/${proposal.proposal_id}/${action}`,
      ) && r.request().method() === 'POST');
      const clickedAt = performance.now();
      await owner.locator(`#btn-prop-${action}`).click();
      const response = await responsePromise;
      const responseMs = performance.now() - clickedAt;
      if (decision === 'accept') {
        expect(response.status()).toBe(200);
        await expect.poll(() => getEditorDoc(peer), { intervals: [10, 20, 50] }).toBe(proposed);
        console.log(`diff-review accept: click to peer editor ${(performance.now() - clickedAt).toFixed(1)} ms`);
      }
      console.log(`diff-review ${decision}: MCP to card ${listedMs.toFixed(1)} ms, click to diff assertion ${diffMs.toFixed(1)} ms, decision to HTTP response ${responseMs.toFixed(1)} ms (HTTP ${response.status()})`);
      expect(response.status()).toBe(decision === 'conflict' ? 409 : 200);
      const task = await rpc('tasks/get', taskParams);
      console.log(`diff-review ${decision}: click to tasks/get ${(performance.now() - clickedAt).toFixed(1)} ms`);
      const actualSnapshots = await snapshots();
      if (decision === 'conflict') {
        await expect(owner.locator('.toast')).toContainText('Workspace changed');
        await expect(owner.locator('#prop-stale-banner')).toBeVisible();
        await expect(owner.locator('#prop-stale-banner')).toContainText('Workspace changed');
        expect(task.status).toBe('input_required');
        await expect(card(peer)).toHaveClass(/\bpending\b/);
        // Re-opening the stale proposal immediately warns before any Accept click
        await owner.locator('#modal-close').click();
        await card(owner).locator('.btn-review-prop').click();
        await expect(owner.locator('#prop-stale-banner')).toBeVisible();
        await expect(owner.locator('#prop-stale-banner')).toContainText('Workspace changed since rev');
        const remoteApproval = await request.post(`${api}/mcp`, {
          headers: { Authorization: `Bearer ${secret}` },
          data: {
            jsonrpc: '2.0', id: 'approve-stale', method: 'tasks/update',
            params: {
              ...taskParams,
              inputResponses: {
                [`approve_${proposal.proposal_id}`]: { action: 'accept', content: { decision: 'accept' } },
              },
            },
          },
        });
        expect(remoteApproval.ok()).toBe(true);
        expect((await remoteApproval.json()).error).toMatchObject({ code: -32009, message: expect.stringContaining('Workspace changed') });
        expect((await rpc('tasks/get', taskParams)).status).toBe('input_required');
        expect(actualSnapshots).toEqual(initialSnapshots);
        expect(await snapshots()).toEqual(initialSnapshots);
      } else {
        const status = decision === 'accept' ? 'accepted' : 'rejected';
        await expect(owner.locator('#modal-backdrop')).toHaveCount(0);
        await expect(card(owner)).toHaveClass(new RegExp(`\\b${status}\\b`));
        await expect(card(peer)).toHaveClass(new RegExp(`\\b${status}\\b`));
        await expect(card(owner).locator('.proposal-resolution')).toContainText(
          `${decision === 'accept' ? 'Accepted' : 'Rejected'} by Alice`,
        );
        // Proposal History filter separates resolved proposals from pending queue
        await owner.locator('.proposal-filter-btn[data-filter="pending"]').click();
        await expect(card(owner)).toHaveCount(0);
        await owner.locator('.proposal-filter-btn[data-filter="history"]').click();
        await expect(card(owner)).toHaveCount(1);
        await owner.locator('.proposal-filter-btn[data-filter="all"]').click();
        // Rejection is a completed elicitation carrying a rejected proposal.
        expect(task.status).toBe('completed');
        expect(task.inputRequests).toBeUndefined();
        expect(task.result.structuredContent).toMatchObject({ proposal_id: proposal.proposal_id, status, resolved_by: 'Alice' });
        if (decision === 'accept') {
          expected = proposed;
          expect(actualSnapshots).toHaveLength(initialSnapshots.length + 1);
          await owner.locator('#btn-history').click();
          await expect(owner.locator('.snap-item').filter({ hasText: `Before accepting AI edit: ${title}` })).toBeVisible();
          const snapshotDiff = await owner.request.get(`${api}/snapshots/${actualSnapshots[0].id}/diff`);
          expect(snapshotDiff.ok()).toBe(true);
          const { files } = await snapshotDiff.json();
          expect(files.find((file: { path: string }) => file.path === 'main.tex').lines)
            .toEqual(expect.arrayContaining([expect.objectContaining({ tag: 'delete', text: 'Original claim.' })]));
        } else {
          expect(actualSnapshots).toEqual(initialSnapshots);
        }
      }
      await expect.poll(() => getEditorDoc(owner)).toBe(expected);
      expect(await getEditorDoc(peer)).toBe(expected);
      ownerGuard?.assertClean();
      peerGuard.assertClean();
    } finally {
      await context.close();
    }
  });
}
