import type { BrowserContext, Page } from '@playwright/test';
import { test, expect, createProjectFromDashboard, getEditorDoc, attachRuntimeGuards } from './helpers';

test('converges 25 isolated browser sessions during concurrent editing and team traffic', async ({
  browser, page: owner,
}) => {
  test.setTimeout(180_000);
  const contexts: BrowserContext[] = [];
  const guards: ReturnType<typeof attachRuntimeGuards>[] = [];
  const latency: number[] = [];
  const monitor = (page: Page) => {
    page.on('websocket', socket => {
      if (!new URL(socket.url()).pathname.startsWith('/ws/projects/')) return;
      const pending = new Map<string, number>();
      socket.on('framesent', ({ payload }) => {
        const frame = JSON.parse(payload.toString());
        if (frame.type === 'doc_update') pending.set(frame.client_msg_id, performance.now());
      });
      socket.on('framereceived', ({ payload }) => {
        const frame = JSON.parse(payload.toString());
        const sent = pending.get(frame.client_msg_id);
        if (frame.type === 'ack' && sent !== undefined) {
          latency.push(performance.now() - sent);
          pending.delete(frame.client_msg_id);
        }
      });
    });
  };

  monitor(owner);
  const { projectId } = await createProjectFromDashboard(owner, {
    title: '25-session collaboration', ownerName: 'Load 00', template: 'blank',
  });
  const api = '/api/projects/' + projectId;
  const { files } = await (await owner.request.get(api + '/files')).json();
  const file = files.find((entry: { path: string }) => entry.path === 'main.tex');
  const fileUrl = api + '/files/' + file.id;
  const initial = await getEditorDoc(owner);
  try {
    const invites = await Promise.all(['editor', 'viewer'].map(async role => {
      const response = await owner.request.post(api + '/invites', { data: { role, max_uses: 24 } });
      expect(response.status()).toBe(201);
      return (await response.json()).token;
    }));
    const peers: { page: Page; memberId: string }[] = [];
    for (let offset = 1; offset < 25; offset += 5) {
      peers.push(...await Promise.all(Array.from({ length: Math.min(5, 25 - offset) }, async (_, i) => {
        const index = offset + i;
        const context = await browser.newContext();
        contexts.push(context);
        const token = invites[Number(index === 24)];
        const response = await context.request.post('/api/invites/' + token + '/redeem', {
          data: { display_name: 'Load ' + String(index).padStart(2, '0') },
        });
        expect(response.ok()).toBe(true);
        const { member } = await response.json();
        const page = await context.newPage();
        guards.push(attachRuntimeGuards(page));
        monitor(page);
        if (index === 23) {
          await page.addInitScript(() => {
            const Original = window.WebSocket;
            window.WebSocket = class extends Original {
              constructor(url: string | URL, protocols?: string | string[]) {
                super(url, protocols);
                this.addEventListener('close', event => {
                  document.documentElement.dataset.socketCloseCode = String(event.code);
                });
              }
            };
          });
        }
        await page.goto('/project/' + projectId);
        await expect.poll(() => getEditorDoc(page)).toBe(initial);
        return { page, memberId: member.id };
      })));
    }

    const pages = [owner, ...peers.map(peer => peer.page)];
    const editors = pages.slice(0, -1);
    const viewer = pages[24];
    const revoked = pages[23];
    const offline = pages[22];
    const content = '#editor-mount .cm-content';
    const avatars = '#avatar-stack .avatar-pill';
    await Promise.all(pages.map(page => expect(page.locator(avatars)).toHaveCount(25)));
    for (const [index, page] of editors.entries()) {
      await page.locator(content).click();
      await page.keyboard.press(index % 3 ? 'Control+Home' : 'Control+End');
      await page.keyboard.press(index % 3 ? 'ArrowRight' : 'ArrowLeft');
    }
    const names = editors.map((_, index) => 'Load ' + String(index).padStart(2, '0'));
    await Promise.all(pages.map((page, index) => expect.poll(async () =>
      (await page.locator('.cm-ySelectionInfo').allTextContents()).sort(),
    ).toEqual(names.filter((_, peerIndex) => peerIndex !== index))));

    await expect(viewer.locator(content)).toHaveAttribute('contenteditable', 'false');
    await viewer.locator(content).focus();
    await viewer.keyboard.insertText('[viewer must not edit]');
    expect(await getEditorDoc(viewer)).toBe(initial);

    const markers: string[] = [];
    async function converge(active: Page[]) {
      await expect.poll(async () => {
        const [saved, ...documents] = await Promise.all([
          owner.request.get(fileUrl).then(response => response.json()),
          ...active.map(getEditorDoc),
        ]);
        return markers.every(marker => saved.content.split(marker).length === 2)
          && !saved.content.includes('[viewer must not edit]')
          && documents.every(doc => doc === saved.content);
      }, { intervals: [10, 25, 50, 100], timeout: 20_000 }).toBe(true);
    }

    for (let wave = 0; wave < 3; wave++) {
      const active = wave === 2 ? pages.filter(page => page !== revoked) : pages;
      const writers = editors.filter(page => wave !== 2 || page !== revoked);
      const started = performance.now();
      const writes = writers.map((page, index) => {
        const marker = '[load-' + wave + '-' + index + ']';
        markers.push(marker);
        return page.keyboard.insertText(marker);
      });
      const traffic = [viewer, ...editors.slice(0, 3)].flatMap((page, index) => [
        page.request.post(api + '/comments', {
          data: { file_path: file.path, line_number: 1, body: 'Review ' + wave + '/' + index },
        }),
        page.request.post(api + '/chat', { data: { body: 'Chat ' + wave + '/' + index } }),
      ]);
      const kicking = wave === 2 ? (async () => {
        const sent = performance.now();
        const response = await owner.request.delete(api + '/members/' + peers[22].memberId);
        expect(response.ok()).toBe(true);
        await expect(revoked.locator('html')).toHaveAttribute('data-socket-close-code', '4003');
        await expect(revoked.locator('#revoked-banner')).toBeVisible();
        console.log('Revocation request to observed 4003: ' + (performance.now() - sent).toFixed(1) + ' ms');
      })() : undefined;
      await Promise.all(writes);
      await converge(active);
      console.log('Wave ' + wave + ' convergence: ' + (performance.now() - started).toFixed(1) + ' ms');
      for (const response of await Promise.all(traffic)) expect(response.status()).toBe(201);
      await kicking;
    }
    await expect(owner.locator(avatars)).toHaveCount(24);
    await owner.locator('[data-tab="comments"]').click();
    await expect(owner.locator('.comment-card', { hasText: 'Review 2/0' })).toBeVisible();
    await owner.locator('[data-tab="chat"]').click();
    await expect(owner.locator('.chat-bubble', { hasText: 'Chat 2/0' })).toBeVisible();

    expect(latency.length).toBe(71);
    latency.sort((a, b) => a - b);
    console.log('Browser WebSocket persist ACK ' + JSON.stringify({
      samples: latency.length,
      ms: [0.5, 0.95, 0.99].map(p => Number(latency[Math.ceil(p * latency.length) - 1].toFixed(1))),
    }));

    // Serve HTTP during a reconnect outage so a navigation must recover the draft from IndexedDB.
    let blocked = false;
    const offlineUrl = '**/ws/projects/**';
    await offline.routeWebSocket(offlineUrl, socket => {
      if (blocked) socket.close({ code: 1012 });
      else socket.connectToServer();
    });
    await offline.reload();
    await expect.poll(() => getEditorDoc(offline)).toContain(markers[0]);
    blocked = true;
    await offline.reload();
    await expect.poll(() => getEditorDoc(offline)).toContain(markers[0]);
    const offlineDb = 'rustlatex:' + projectId + ':' + peers[21].memberId + ':' + file.id + ':e' + file.doc_epoch;
    const storedUpdates = () => offline.evaluate(dbName => new Promise<number>((resolve, reject) => {
      const open = indexedDB.open(dbName);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('updates');
        const count = tx.objectStore('updates').count();
        tx.oncomplete = () => {
          db.close();
          resolve(count.result);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
      };
    }), offlineDb);
    const beforeDraft = await storedUpdates();
    await offline.locator(content).focus();
    await offline.keyboard.press('Control+Home');
    await offline.keyboard.insertText('[offline draft]');
    await expect.poll(() => getEditorDoc(offline)).toContain('[offline draft]');
    await expect.poll(storedUpdates).toBeGreaterThan(beforeDraft);
    expect((await (await owner.request.get(fileUrl)).json()).content).not.toContain('[offline draft]');
    await offline.reload();
    await expect.poll(() => getEditorDoc(offline)).toContain('[offline draft]');
    blocked = false;
    markers.push('[offline draft]');
    const remaining = pages.filter(page => page !== revoked);
    await converge(remaining);

    blocked = true;
    await offline.reload();
    await expect.poll(() => getEditorDoc(offline)).toContain('[offline draft]');
    const saved = await (await owner.request.get(fileUrl)).json();
    const replacement = '% epoch replacement\n' + saved.content;
    const uploaded = await owner.request.post(api + '/files/upload', {
      multipart: { files: { name: file.path, mimeType: 'text/plain', buffer: Buffer.from(replacement) } },
    });
    expect(uploaded.status()).toBe(201);
    expect((await uploaded.json()).files[0].doc_epoch).toBe(saved.file.doc_epoch + 1);
    blocked = false;
    await expect.poll(async () => (await Promise.all(remaining.map(getEditorDoc)))
      .every(doc => doc === replacement), { timeout: 20_000 }).toBe(true);
    await converge(remaining);
    for (const guard of guards) guard.assertClean();
    console.log('Verified 25 members, ' + markers.length + ' unique edits, 4003 and IndexedDB/epoch recovery');
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
