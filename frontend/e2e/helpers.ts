import { test as base, expect, type Page } from '@playwright/test';

export interface PageErrorCollector {
  assertClean: () => void;
}

/**
 * Attaches strict runtime-health listeners (uncaught pageerror, console.error,
 * and unexpected HTTP 5xx responses) to any Playwright Page.
 */
export function attachRuntimeGuards(page: Page): PageErrorCollector {
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  page.on('response', (resp) => {
    if (resp.status() >= 500) {
      errors.push(`HTTP ${resp.status()} on ${resp.url()}`);
    }
  });

  return {
    assertClean() {
      expect(errors, `Unexpected runtime errors:\n${errors.join('\n')}`).toEqual([]);
    },
  };
}

export const test = base.extend<{ runtimeGuard: PageErrorCollector }>({
  runtimeGuard: [
    async ({ page }, use) => {
      const guard = attachRuntimeGuards(page);
      await use(guard);
      guard.assertClean();
    },
    { auto: true },
  ],
});

export { expect };

export interface CreatedProject {
  projectId: string;
}

/**
 * Creates a new project through the real Dashboard UI and waits until
 * CodeMirror 6 and the Yrs/Yjs WebSocket sync are ready.
 */
export async function createProjectFromDashboard(
  page: Page,
  opts: { title: string; ownerName?: string; template?: string }
): Promise<CreatedProject> {
  const { title, ownerName = 'Alice', template = 'blank' } = opts;

  await page.goto('/');
  await expect(page.locator('#create-project-form')).toBeVisible();

  const templateCard = page.locator(`.template-card[data-template="${template}"]`);
  await expect(templateCard).toBeVisible();
  await templateCard.click();
  await expect(templateCard).toHaveClass(/\bselected\b/);

  await page.fill('#new-title', title);
  await page.fill('#new-owner', ownerName);
  await page.locator('#create-project-form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/project\/[^/]+$/);
  await expect(page.locator('#editor-mount .cm-content')).toBeVisible();
  await expect(page.locator('#sync-badge')).toContainText(/Synced · #\d+/);
  // Wait for initial Yjs `sync_state` hydration so subsequent edits replace, rather than race with, the starter doc
  await expect.poll(() => getEditorDoc(page)).toContain('\\documentclass');

  const match = page.url().match(/\/project\/([^/?#]+)$/);
  expect(match, 'Expected workspace URL to include project ID').not.toBeNull();
  return { projectId: decodeURIComponent(match![1]) };
}

/**
 * Reads the current revision number shown in `#sync-badge` (`Synced · #N`),
 * or null if the badge is not currently in the Synced state.
 */
export async function readSyncedRevision(page: Page): Promise<number | null> {
  const text = (await page.locator('#sync-badge').textContent()) || '';
  const match = text.match(/Synced · #(\d+)/);
  return match ? Number(match[1]) : null;
}

/**
 * Waits until `#sync-badge` reports `Synced` at a revision strictly greater
 * than `previousRevision`, confirming the server persisted the Yjs update to SQLite.
 */
export async function waitForPersistedRevision(
  page: Page,
  previousRevision: number
): Promise<number> {
  let latestRev = previousRevision;
  await expect
    .poll(
      async () => {
        const rev = await readSyncedRevision(page);
        if (rev !== null) latestRev = rev;
        return rev !== null && rev > previousRevision;
      },
      { message: `Expected Synced revision to advance beyond #${previousRevision}` }
    )
    .toBe(true);
  return latestRev;
}

/**
 * Reads the full active document string from the workspace's CodeMirror/Yjs controller.
 */
export async function getEditorDoc(page: Page): Promise<string> {
  return await page.evaluate(() => {
    const fn = (window as unknown as { __rustlatexGetFullDoc?: () => string | null })
      .__rustlatexGetFullDoc;
    return typeof fn === 'function' ? fn() ?? '' : '';
  });
}

/**
 * Replaces the entire active document inside CodeMirror 6 via real keyboard selection
 * and CDP text insertion, then waits until the document reflects the new content.
 */
export async function replaceEditorContent(page: Page, latexSource: string): Promise<void> {
  const editor = page.locator('#editor-mount .cm-content');
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(latexSource);
  await expect.poll(() => getEditorDoc(page)).toBe(latexSource);
}

async function readCursorLine(page: Page): Promise<number> {
  const text = (await page.locator('#sb-pos').textContent()) || '';
  const match = text.match(/Ln (\d+),/);
  return match ? Number(match[1]) : 1;
}

/**
 * Moves the CodeMirror 6 cursor to a specific 1-based logical line number using real keyboard
 * navigation, accounting for soft word-wrapping in CodeMirror 6.
 */
export async function moveCursorToLine(page: Page, lineNumber: number): Promise<void> {
  const editor = page.locator('#editor-mount .cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+Home');
  await expect(page.locator('#sb-pos')).toContainText('Ln 1,');

  let guard = 0;
  while (guard++ < lineNumber * 6 + 20) {
    const cur = await readCursorLine(page);
    if (cur === lineNumber) return;
    if (cur > lineNumber) {
      await page.keyboard.press('ArrowUp');
    } else {
      await page.keyboard.press('ArrowDown');
    }
  }
  await expect(page.locator('#sb-pos')).toContainText(`Ln ${lineNumber},`);
}
