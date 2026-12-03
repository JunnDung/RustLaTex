import type { BrowserContext, Page } from '@playwright/test';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as Y from 'yjs';
import {
  test,
  expect,
  attachRuntimeGuards,
  createProjectFromDashboard,
  getEditorDoc,
  moveCursorToLine,
} from './helpers';

test.describe('Collaboration reconnect epoch convergence & cursor disambiguation', () => {
  test('live reconnect, in-flight subscribe race, and initial-connect race converge cleanly to authoritative SQLite epoch', async ({
    browser,
    page: owner,
  }) => {
    test.setTimeout(90_000);
    const ownerGuard = attachRuntimeGuards(owner);
    const { projectId } = await createProjectFromDashboard(owner, {
      title: `Reconnect Epoch Convergence ${Date.now()}`,
      ownerName: 'Owner',
      template: 'blank',
    });

    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const inviteRes = await owner.request.post(`${api}/invites`, {
      data: { role: 'editor', max_uses: 5 },
    });
    expect(inviteRes.status()).toBe(201);
    const { token } = await inviteRes.json();

    const boot = await (await owner.request.get(api)).json();
    const mainFile = (boot.files as Array<{ id: string; path: string; doc_epoch: number }>).find(
      (f) => f.path === 'main.tex'
    )!;
    const fileUrl = `${api}/files/${encodeURIComponent(mainFile.id)}`;

    const ctx = await browser.newContext();
    try {
      const redeem = await ctx.request.post(`/api/invites/${token}/redeem`, {
        data: { display_name: 'PeerReconn' },
      });
      expect(redeem.ok()).toBe(true);
      const peer = await ctx.newPage();
      const peerGuard = attachRuntimeGuards(peer);

      let wsBlocked = false;
      let holdNextStaleSubscribe = false;
      let releaseStaleSubscribe: (() => void) | null = null;
      let staleSubscribeHeld: (() => void) | null = null;
      let epochMismatchObserved = false;
      let activeWs: { close: (opts?: { code?: number }) => void } | null = null;
      let replaceOnNextConnect: (() => Promise<void>) | null = null;

      await peer.routeWebSocket('**/ws/projects/**', async (ws) => {
        if (wsBlocked) {
          ws.close({ code: 1012 });
          return;
        }
        if (replaceOnNextConnect) {
          const fn = replaceOnNextConnect;
          replaceOnNextConnect = null;
          await fn();
        }
        const server = ws.connectToServer();
        activeWs = ws;
        ws.onMessage((msg) => {
          const text = msg.toString();
          if (holdNextStaleSubscribe && text.includes('"subscribe_file"')) {
            holdNextStaleSubscribe = false;
            staleSubscribeHeld?.();
            new Promise<void>((resolve) => {
              releaseStaleSubscribe = resolve;
            }).then(() => {
              server.send(text);
            });
            return;
          }
          server.send(text);
        });
        server.onMessage((msg) => {
          const text = msg.toString();
          if (text.includes('"epoch_mismatch"')) {
            epochMismatchObserved = true;
          }
          ws.send(text);
        });
        server.onClose(() => {
          if (activeWs === ws) activeWs = null;
        });
      });

      await peer.goto(`/project/${projectId}`);
      await expect(peer.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      await expect.poll(() => getEditorDoc(peer)).toBe(await getEditorDoc(owner));

      // --- Part A: Live reconnect (no page reload) after server replaces file while peer edited offline ---
      wsBlocked = true;
      activeWs?.close({ code: 1012 });
      await expect(peer.locator('#sync-badge')).toContainText(/Offline/i);

      const offlineMarker = `OFFLINE-E1-${Date.now()}`;
      await peer.locator('#editor-mount .cm-content').click();
      await peer.keyboard.press('ControlOrMeta+Home');
      await peer.keyboard.insertText(`% ${offlineMarker}\n`);
      await expect.poll(() => getEditorDoc(peer)).toContain(offlineMarker);

      const epoch2Doc = [
        '\\documentclass{article}',
        '\\begin{document}',
        'Epoch 2 live reconnect replacement.',
        '\\end{document}',
        '',
      ].join('\n');
      const up2 = await owner.request.post(`${api}/files/upload`, {
        multipart: {
          files: { name: 'main.tex', mimeType: 'text/plain', buffer: Buffer.from(epoch2Doc) },
        },
      });
      expect(up2.status()).toBe(201);
      expect((await up2.json()).files[0].doc_epoch).toBe(2);

      const tLive = performance.now();
      wsBlocked = false;
      await expect.poll(() => getEditorDoc(peer), { timeout: 15_000 }).toBe(epoch2Doc);
      await expect(peer.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      const liveReconnectMs = performance.now() - tLive;

      await expect(peer.locator('#draft-conflict-banner')).toBeVisible();
      await peer.locator('#btn-dismiss-conflict-draft').click();
      await expect(peer.locator('#draft-conflict-banner')).toBeHidden();
      expect(await getEditorDoc(owner)).toBe(epoch2Doc);
      expect((await (await owner.request.get(fileUrl)).json()).content).toBe(epoch2Doc);

      // --- Part B: Reconnect race where server replaces file while stale epoch-2 subscribe_file is in flight ---
      wsBlocked = true;
      activeWs?.close({ code: 1012 });
      await expect(peer.locator('#sync-badge')).toContainText(/Offline/i);

      const heldPromise = new Promise<void>((resolve) => {
        staleSubscribeHeld = resolve;
      });
      holdNextStaleSubscribe = true;
      epochMismatchObserved = false;

      const tRace = performance.now();
      wsBlocked = false;
      await heldPromise;

      const epoch3Doc = [
        '\\documentclass{article}',
        '\\begin{document}',
        'Epoch 3 in-flight subscribe race replacement ONLY.',
        '\\end{document}',
        '',
      ].join('\n');
      const up3 = await owner.request.post(`${api}/files/upload`, {
        multipart: {
          files: { name: 'main.tex', mimeType: 'text/plain', buffer: Buffer.from(epoch3Doc) },
        },
      });
      expect(up3.status()).toBe(201);
      expect((await up3.json()).files[0].doc_epoch).toBe(3);

      // Release the stale epoch-2 subscribe_file frame after server is already on epoch 3
      releaseStaleSubscribe?.();

      await expect.poll(() => getEditorDoc(peer), { timeout: 15_000 }).toBe(epoch3Doc);
      await expect(peer.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      const raceReconnectMs = performance.now() - tRace;

      expect(epochMismatchObserved).toBe(true);
      expect(await getEditorDoc(owner)).toBe(epoch3Doc);
      expect((await (await owner.request.get(fileUrl)).json()).content).toBe(epoch3Doc);

      // --- Part C: Initial connect (reconnecting=false) race between GET /api/projects/:id and WS open ---
      const epoch4Doc = [
        '\\documentclass{article}',
        '\\begin{document}',
        'Epoch 4 initial-connect race replacement ONLY.',
        '\\end{document}',
        '',
      ].join('\n');
      epochMismatchObserved = false;
      replaceOnNextConnect = async () => {
        const up4 = await owner.request.post(`${api}/files/upload`, {
          multipart: {
            files: { name: 'main.tex', mimeType: 'text/plain', buffer: Buffer.from(epoch4Doc) },
          },
        });
        expect(up4.status()).toBe(201);
        expect((await up4.json()).files[0].doc_epoch).toBe(4);
      };

      const tInitRace = performance.now();
      await peer.reload();
      await expect.poll(() => getEditorDoc(peer), { timeout: 15_000 }).toBe(epoch4Doc);
      await expect(peer.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      const initRaceMs = performance.now() - tInitRace;

      expect(epochMismatchObserved).toBe(true);
      expect(await getEditorDoc(owner)).toBe(epoch4Doc);
      expect((await (await owner.request.get(fileUrl)).json()).content).toBe(epoch4Doc);

      // Verify post-recovery live collaboration still converges bidirectionally on epoch 4
      const postMarker = `POST-EPOCH4-${Date.now()}`;
      await peer.locator('#editor-mount .cm-content').click();
      await peer.keyboard.press('ControlOrMeta+End');
      await peer.keyboard.insertText(`% ${postMarker}\n`);
      await expect.poll(() => getEditorDoc(owner), { timeout: 10_000 }).toContain(postMarker);
      await expect
        .poll(async () => (await (await owner.request.get(fileUrl)).json()).content as string)
        .toContain(postMarker);

      console.log(
        `epoch reconnect convergence: live=${liveReconnectMs.toFixed(1)} ms, race=${raceReconnectMs.toFixed(1)} ms, initial-connect-race=${initRaceMs.toFixed(1)} ms`
      );
      peerGuard.assertClean();
      ownerGuard.assertClean();
    } finally {
      await ctx.close();
    }
  });

  test('assigns distinct stable member colors past 8 members, keeps cursor labels distinct under forced color/name collisions, and replays cursors on reconnect', async ({
    browser,
    page: owner,
  }) => {
    test.setTimeout(90_000);
    const ownerGuard = attachRuntimeGuards(owner);
    const { projectId } = await createProjectFromDashboard(owner, {
      title: `Cursor Disambiguation ${Date.now()}`,
      ownerName: 'Alice Zero',
      template: 'blank',
    });

    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const inviteRes = await owner.request.post(`${api}/invites`, {
      data: { role: 'editor', max_uses: 16 },
    });
    expect(inviteRes.status()).toBe(201);
    const { token } = await inviteRes.json();

    const bootOwner = await (await owner.request.get(api)).json();
    const memberColors = new Map<string, string>();
    memberColors.set(bootOwner.me.display_name, bootOwner.me.color);

    const contexts: BrowserContext[] = [];
    const guards: ReturnType<typeof attachRuntimeGuards>[] = [];
    const pages: Page[] = [owner];

    try {
      // Invite 8 more members (total 9: index 0..8, wrapping past the 8-color base palette)
      // plus 2 members who deliberately share the exact same display name ("Alex").
      const names = [
        'Member 1',
        'Member 2',
        'Member 3',
        'Member 4',
        'Member 5',
        'Member 6',
        'Member 7',
        'Ian Eight',
        'Alex',
        'Alex',
      ];

      for (const name of names) {
        const ctx = await browser.newContext();
        contexts.push(ctx);
        const redeem = await ctx.request.post(`/api/invites/${token}/redeem`, {
          data: { display_name: name },
        });
        expect(redeem.ok()).toBe(true);
        const { member } = await redeem.json();
        memberColors.set(`${member.display_name}:${member.id}`, member.color);

        // Open browser pages for the key peers we inspect live:
        // Member 1 (observer with forced raw-color collision test), Ian Eight (index 8), and both Alex peers.
        if (name === 'Member 1' || name === 'Ian Eight' || name === 'Alex') {
          const p = await ctx.newPage();
          guards.push(attachRuntimeGuards(p));
          if (name === 'Member 1') {
            // Force raw identical hex `#3b82f6` on incoming awareness frames for Alice Zero and Ian Eight
            // to prove cursor labels STILL never duplicate even when two peers share an identical color string!
            await p.routeWebSocket('**/ws/projects/**', (ws) => {
              const server = ws.connectToServer();
              server.onMessage((msg) => {
                const raw = msg.toString();
                try {
                  const parsed = JSON.parse(raw);
                  if (parsed.type === 'awareness_update' && parsed.update_b64) {
                    const doc = new Y.Doc();
                    const aw = new awarenessProtocol.Awareness(doc);
                    const bytes = Uint8Array.from(Buffer.from(parsed.update_b64, 'base64'));
                    awarenessProtocol.applyAwarenessUpdate(aw, bytes, 'test');
                    let mutated = false;
                    const ids: number[] = [];
                    aw.getStates().forEach((st, cid) => {
                      if (cid === doc.clientID) return;
                      ids.push(cid);
                      if (st?.user && (st.user.name === 'Alice Zero' || st.user.name === 'Ian Eight')) {
                        st.user.color = '#3b82f6';
                        st.user.baseColor = '#3b82f6';
                        mutated = true;
                      }
                    });
                    if (mutated && ids.length > 0) {
                      const reencoded = awarenessProtocol.encodeAwarenessUpdate(aw, ids);
                      parsed.update_b64 = Buffer.from(reencoded).toString('base64');
                      ws.send(JSON.stringify(parsed));
                      aw.destroy();
                      doc.destroy();
                      return;
                    }
                    aw.destroy();
                    doc.destroy();
                  }
                } catch {
                  // Forward unmodified
                }
                ws.send(raw);
              });
            });
          }
          await p.goto(`/project/${projectId}`);
          await expect(p.locator('#sync-badge')).toContainText(/Synced · #\d+/);
          pages.push(p);
        }
      }

      // 1. All 11 members must have distinct, deterministic hex colors (no wrap collision at index 8!)
      const allColors = Array.from(memberColors.values());
      expect(new Set(allColors).size).toBe(allColors.length);

      const observer = pages[1]; // Member 1 (has forced raw `#3b82f6` collision interceptor)
      const ianPage = pages[2]; // Ian Eight (index 8)
      const alex1 = pages[3];
      const alex2 = pages[4];

      // Check color stability across reload for Ian Eight
      const ianColorBefore = await ianPage.evaluate(
        () => document.querySelector('#avatar-stack .avatar-pill[title*="Ian Eight"]')?.getAttribute('data-color')
      );
      await ianPage.reload();
      await expect(ianPage.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      const ianColorAfter = await ianPage.evaluate(
        () => document.querySelector('#avatar-stack .avatar-pill[title*="Ian Eight"]')?.getAttribute('data-color')
      );
      expect(ianColorBefore).toBeTruthy();
      expect(ianColorAfter).toBe(ianColorBefore);

      // Verify file-tree peer presence dots show active collaborators on main.tex
      await expect(owner.locator('.file-item[data-file-id] .file-peer-dot').first()).toBeVisible();

      // Place cursors for Alice Zero, Ian Eight, Alex #1, and Alex #2 on distinct lines
      await moveCursorToLine(owner, 1);
      await moveCursorToLine(ianPage, 2);
      await moveCursorToLine(alex1, 4);
      await moveCursorToLine(alex2, 5);

      const tCursor = performance.now();
      // 2. On observer (where Alice Zero and Ian Eight were rewritten to share identical raw `#3b82f6`),
      //    all 4 remote cursor labels must be distinct and visible (opacity >= 0.9)!
      await expect
        .poll(
          async () => (await observer.locator('#editor-mount .cm-ySelectionInfo').allTextContents()).sort(),
          { timeout: 10_000 }
        )
        .toEqual(['Alex · #1', 'Alex · #2', 'Alice Zero', 'Ian Eight']);
      const cursorVerifyMs = performance.now() - tCursor;

      const observerCaretStyles = await observer.evaluate(() =>
        Array.from(document.querySelectorAll('#editor-mount .cm-ySelectionCaret')).map((el) => {
          const info = el.querySelector('.cm-ySelectionInfo');
          return {
            label: info?.textContent || '',
            infoOpacity: info ? parseFloat(getComputedStyle(info).opacity) : 0,
            bg: getComputedStyle(el).backgroundColor,
          };
        })
      );
      for (const c of observerCaretStyles) {
        expect(c.infoOpacity).toBeGreaterThanOrEqual(0.9);
      }

      // 3. On Owner (unmodified colors): Ian Eight, Alex #1, and Alex #2 have distinct computed colors AND distinct labels
      await expect
        .poll(
          async () => (await owner.locator('#editor-mount .cm-ySelectionInfo').allTextContents()).sort(),
          { timeout: 10_000 }
        )
        .toEqual(['Alex · #1', 'Alex · #2', 'Ian Eight']);
      const ownerCaretColors = await owner.evaluate(() =>
        Array.from(document.querySelectorAll('#editor-mount .cm-ySelectionCaret')).map((el) =>
          getComputedStyle(el).backgroundColor
        )
      );
      expect(new Set(ownerCaretColors).size).toBe(3);

      // 4. Reload Ian Eight and confirm existing remote cursors replay immediately upon subscribe
      await ianPage.reload();
      await expect(ianPage.locator('#sync-badge')).toContainText(/Synced · #\d+/);
      await expect
        .poll(
          async () => (await ianPage.locator('#editor-mount .cm-ySelectionInfo').allTextContents()).sort(),
          { timeout: 10_000 }
        )
        .toEqual(['Alex · #1', 'Alex · #2', 'Alice Zero']);

      console.log(
        `cursor disambiguation: ${allColors.length} unique member colors, collision-free labels verified in ${cursorVerifyMs.toFixed(1)} ms`
      );
      for (const g of guards) g.assertClean();
      ownerGuard.assertClean();
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
    }
  });
});
