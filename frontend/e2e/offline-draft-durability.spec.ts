import {
  test,
  expect,
  createProjectFromDashboard,
  getEditorDoc,
  readSyncedRevision,
  waitForPersistedRevision,
} from './helpers';

test.describe('Offline draft durability', () => {
  test('clean offline reload restores draft from IndexedDB and syncs to SQLite', async ({
    page,
  }) => {
    let wsBlocked = false;
    await page.routeWebSocket('**/ws/projects/**', (socket) => {
      if (wsBlocked) {
        socket.close({ code: 1012 });
      } else {
        socket.connectToServer();
      }
    });

    const { projectId } = await createProjectFromDashboard(page, {
      title: `Offline Clean Reload ${Date.now()}`,
      ownerName: 'Ada',
      template: 'blank',
    });

    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const boot = await (await page.request.get(api)).json();
    const mainFile = (boot.files as Array<{ id: string; path: string; doc_epoch: number }>).find(
      (f) => f.path === 'main.tex'
    )!;
    const fileUrl = `${api}/files/${encodeURIComponent(mainFile.id)}`;
    const dbName = `rustlatex:${projectId}:${boot.me.id}:${mainFile.id}:e${mainFile.doc_epoch}`;

    const countIdbUpdates = () =>
      page.evaluate(
        (name) =>
          new Promise<number>((resolve, reject) => {
            const req = indexedDB.open(name);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('updates', 'readonly');
              const c = tx.objectStore('updates').count();
              tx.oncomplete = () => {
                db.close();
                resolve(c.result);
              };
              tx.onabort = () => {
                db.close();
                reject(tx.error);
              };
            };
          }),
        dbName
      );

    // Go offline (block WebSocket) and reload once so initial doc is hydrated cleanly offline
    wsBlocked = true;
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Offline — draft saved locally/);
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'saved');

    const beforeCount = await countIdbUpdates();
    const marker = `CLEAN-OFFLINE-DRAFT-${Date.now()}`;
    await page.locator('#editor-mount .cm-content').click();
    await page.keyboard.press('ControlOrMeta+Home');
    await page.keyboard.insertText(`% ${marker}\n`);
    await expect.poll(() => getEditorDoc(page)).toContain(marker);

    // Wait for durable IndexedDB commit and honest UI badge acknowledgment
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'saved');
    await expect(page.locator('#sync-badge')).toContainText(/Offline — draft saved locally/);
    await expect.poll(countIdbUpdates).toBeGreaterThan(beforeCount);

    // Server SQLite must not have the offline edit yet
    expect((await (await page.request.get(fileUrl)).json()).content).not.toContain(marker);

    // Clean reload while still offline
    const tReload = performance.now();
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect.poll(() => getEditorDoc(page)).toContain(marker);
    const offlineRestoreMs = performance.now() - tReload;

    // Reconnect and verify convergence to SQLite
    const tSync = performance.now();
    wsBlocked = false;
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'synced');
    await expect
      .poll(async () => (await (await page.request.get(fileUrl)).json()).content as string)
      .toContain(marker);
    const reconnectSyncMs = performance.now() - tSync;

    const finalEditor = await getEditorDoc(page);
    const finalSqlite = (await (await page.request.get(fileUrl)).json()).content as string;
    expect(finalEditor).toBe(finalSqlite);
    console.log(
      `offline clean-reload: restore=${offlineRestoreMs.toFixed(1)} ms, reconnect-to-SQLite=${reconnectSyncMs.toFixed(1)} ms`
    );
  });

  test('hard reload mid-IndexedDB-write preserves offline draft, avoids false save ack, and syncs to SQLite', async ({
    page,
  }) => {
    let wsBlocked = false;
    await page.routeWebSocket('**/ws/projects/**', (socket) => {
      if (wsBlocked) {
        socket.close({ code: 1012 });
      } else {
        socket.connectToServer();
      }
    });

    const { projectId } = await createProjectFromDashboard(page, {
      title: `Offline MidWrite Reload ${Date.now()}`,
      ownerName: 'Grace',
      template: 'blank',
    });

    const revBefore = (await readSyncedRevision(page)) ?? 1;
    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const boot = await (await page.request.get(api)).json();
    const mainFile = (boot.files as Array<{ id: string; path: string; doc_epoch: number }>).find(
      (f) => f.path === 'main.tex'
    )!;
    const fileUrl = `${api}/files/${encodeURIComponent(mainFile.id)}`;
    const dbName = `rustlatex:${projectId}:${boot.me.id}:${mainFile.id}:e${mainFile.doc_epoch}`;

    // Go offline and verify baseline editor is ready offline
    wsBlocked = true;
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Offline — draft saved locally/);

    const countIdbUpdates = () =>
      page.evaluate(
        (name) =>
          new Promise<number>((resolve, reject) => {
            const req = indexedDB.open(name);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('updates', 'readonly');
              const c = tx.objectStore('updates').count();
              tx.oncomplete = () => {
                db.close();
                resolve(c.result);
              };
              tx.onabort = () => {
                db.close();
                reject(tx.error);
              };
            };
          }),
        dbName
      );
    const idbCountBefore = await countIdbUpdates();

    // Simulate an in-flight IndexedDB `updates` transaction being interrupted/aborted by a hard reload
    // before `tx.oncomplete` can fire.
    await page.evaluate(() => {
      const origAdd = IDBObjectStore.prototype.add;
      (window as unknown as { __abortedIdbWrites?: number }).__abortedIdbWrites = 0;
      IDBObjectStore.prototype.add = function (...args: Parameters<IDBObjectStore['add']>) {
        if (this.name === 'updates' && this.transaction?.db?.name?.startsWith('rustlatex:')) {
          (window as unknown as { __abortedIdbWrites: number }).__abortedIdbWrites += 1;
          const req = origAdd.apply(this, args);
          try {
            this.transaction.abort();
          } catch {
            // Transaction may already be aborting
          }
          return req;
        }
        return origAdd.apply(this, args);
      };
    });

    const marker = `MIDWRITE-OFFLINE-DRAFT-${Date.now()}`;
    await page.locator('#editor-mount .cm-content').click();
    await page.keyboard.press('ControlOrMeta+Home');
    await page.keyboard.insertText(`% ${marker}\n`);
    await expect.poll(() => getEditorDoc(page)).toContain(marker);

    // Confirm the IndexedDB transaction was genuinely aborted before commit
    const abortedCount = await page.evaluate(
      () => (window as unknown as { __abortedIdbWrites?: number }).__abortedIdbWrites ?? 0
    );
    expect(abortedCount).toBeGreaterThan(0);

    // UI must NEVER claim the draft is saved locally while the IDB commit has not completed
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'saving');
    await expect(page.locator('#sync-badge')).toContainText(/Offline — saving draft/);

    // Hard reload immediately while still offline (before any IDB commit succeeds)
    const tReload = performance.now();
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();

    // WAL replay must restore the exact draft immediately and commit it durably to IndexedDB
    await expect.poll(() => getEditorDoc(page), { timeout: 5000 }).toContain(marker);
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'saved');
    await expect(page.locator('#sync-badge')).toContainText(/Offline — draft saved locally/);
    const midWriteRestoreMs = performance.now() - tReload;

    // IndexedDB must now contain the replayed update (surviving a second reload with empty WAL)
    await expect.poll(countIdbUpdates).toBeGreaterThan(idbCountBefore);
    expect((await (await page.request.get(fileUrl)).json()).content).not.toContain(marker);

    // Reconnect and verify the recovered draft reconciles with SQLite
    const tSync = performance.now();
    wsBlocked = false;
    await waitForPersistedRevision(page, revBefore);
    await expect(page.locator('#sync-badge')).toHaveAttribute('data-draft-state', 'synced');
    await expect
      .poll(async () => (await (await page.request.get(fileUrl)).json()).content as string)
      .toContain(marker);
    const reconnectSyncMs = performance.now() - tSync;

    const finalEditor = await getEditorDoc(page);
    const finalSqlite = (await (await page.request.get(fileUrl)).json()).content as string;
    expect(finalEditor).toBe(finalSqlite);
    console.log(
      `offline mid-write-reload: restore=${midWriteRestoreMs.toFixed(1)} ms, reconnect-to-SQLite=${reconnectSyncMs.toFixed(1)} ms, abortedIdbWrites=${abortedCount}`
    );
  });

  test('immediate un-mocked hard reload right after offline edit preserves draft through SQLite sync', async ({
    page,
  }) => {
    let wsBlocked = false;
    await page.routeWebSocket('**/ws/projects/**', (socket) => {
      if (wsBlocked) {
        socket.close({ code: 1012 });
      } else {
        socket.connectToServer();
      }
    });

    const { projectId } = await createProjectFromDashboard(page, {
      title: `Offline Instant Reload ${Date.now()}`,
      ownerName: 'Alan',
      template: 'blank',
    });

    const revBefore = (await readSyncedRevision(page)) ?? 1;
    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const boot = await (await page.request.get(api)).json();
    const mainFile = (boot.files as Array<{ id: string; path: string; doc_epoch: number }>).find(
      (f) => f.path === 'main.tex'
    )!;
    const fileUrl = `${api}/files/${encodeURIComponent(mainFile.id)}`;

    wsBlocked = true;
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Offline/i);

    // Edit offline and trigger hard reload immediately with zero wait for IndexedDB commit
    const marker = `INSTANT-RELOAD-DRAFT-${Date.now()}`;
    await page.locator('#editor-mount .cm-content').click();
    await page.keyboard.press('ControlOrMeta+Home');
    await page.keyboard.insertText(`% ${marker}\n`);

    const tReload = performance.now();
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect.poll(() => getEditorDoc(page), { timeout: 5000 }).toContain(marker);
    const instantRestoreMs = performance.now() - tReload;

    wsBlocked = false;
    const tSync = performance.now();
    await waitForPersistedRevision(page, revBefore);
    await expect
      .poll(async () => (await (await page.request.get(fileUrl)).json()).content as string)
      .toContain(marker);
    const reconnectSyncMs = performance.now() - tSync;

    expect(await getEditorDoc(page)).toBe(
      ((await (await page.request.get(fileUrl)).json()).content as string)
    );
    console.log(
      `offline instant-reload: restore=${instantRestoreMs.toFixed(1)} ms, reconnect-to-SQLite=${reconnectSyncMs.toFixed(1)} ms`
    );
  });

  test('server epoch advance during offline draft reconciles cleanly to SQLite and surfaces conflict notice', async ({
    page,
  }) => {
    let wsBlocked = false;
    await page.routeWebSocket('**/ws/projects/**', (socket) => {
      if (wsBlocked) {
        socket.close({ code: 1012 });
      } else {
        socket.connectToServer();
      }
    });

    const { projectId } = await createProjectFromDashboard(page, {
      title: `Offline Epoch Conflict ${Date.now()}`,
      ownerName: 'Emmy',
      template: 'blank',
    });

    const api = `/api/projects/${encodeURIComponent(projectId)}`;
    const boot = await (await page.request.get(api)).json();
    const mainFile = (boot.files as Array<{ id: string; path: string; doc_epoch: number }>).find(
      (f) => f.path === 'main.tex'
    )!;
    const fileUrl = `${api}/files/${encodeURIComponent(mainFile.id)}`;

    // Go offline and create an unsynced local draft on epoch 1
    wsBlocked = true;
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Offline/i);

    const staleMarker = `SUPERSEDED-EPOCH1-DRAFT-${Date.now()}`;
    await page.locator('#editor-mount .cm-content').click();
    await page.keyboard.press('ControlOrMeta+Home');
    await page.keyboard.insertText(`% ${staleMarker}\n`);
    await expect.poll(() => getEditorDoc(page)).toContain(staleMarker);

    // Server replaces main.tex while client is offline, advancing doc_epoch to 2
    const serverReplacement = [
      '\\documentclass{article}',
      '\\begin{document}',
      'Authoritative SQLite epoch 2 replacement.',
      '\\end{document}',
      '',
    ].join('\n');
    const uploadResp = await page.request.post(`${api}/files/upload`, {
      multipart: {
        files: {
          name: mainFile.path,
          mimeType: 'text/plain',
          buffer: Buffer.from(serverReplacement),
        },
      },
    });
    expect(uploadResp.status()).toBe(201);
    const uploadJson = await uploadResp.json();
    expect(uploadJson.files[0].doc_epoch).toBe(mainFile.doc_epoch + 1);

    // Reload and reconnect: editor must match SQLite epoch 2 cleanly (no stale CRDT corruption)
    // and surface the non-blocking epoch conflict notice so the user can copy/dismiss their old draft.
    wsBlocked = false;
    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await expect.poll(() => getEditorDoc(page)).toBe(serverReplacement);

    const banner = page.locator('#draft-conflict-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-old-epoch', String(mainFile.doc_epoch));
    await expect(banner).toHaveAttribute('data-new-epoch', String(mainFile.doc_epoch + 1));
    await expect(page.locator('#btn-copy-conflict-draft')).toBeVisible();

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.locator('#btn-copy-conflict-draft').click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain(staleMarker);

    await page.locator('#btn-dismiss-conflict-draft').click();
    await expect(banner).toBeHidden();

    // Confirm SQLite matches editor exactly and conflict notice does not re-appear on reload
    const finalSqlite = (await (await page.request.get(fileUrl)).json()).content as string;
    expect(finalSqlite).toBe(serverReplacement);
    expect(await getEditorDoc(page)).toBe(finalSqlite);

    await page.reload();
    await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
    await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
    await expect(banner).toBeHidden();
    expect(await getEditorDoc(page)).toBe(serverReplacement);
  });
});
