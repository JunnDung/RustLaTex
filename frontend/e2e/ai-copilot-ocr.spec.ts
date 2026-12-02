import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  test,
  expect,
  createProjectFromDashboard,
  getEditorDoc,
  replaceEditorContent,
  waitForPersistedRevision,
  readSyncedRevision,
} from './helpers';

interface MockAiServer {
  baseUrl: string;
  close: () => Promise<void>;
  seenAuthHeaders: string[];
}

const TEST_SENTINEL_KEY = 'sk-e2e-never-persist-key-9876';

// Minimal valid 1x1 PNG bytes for deterministic Vision OCR upload test
const TINY_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

async function startMockAiProvider(): Promise<MockAiServer> {
  const seenAuthHeaders: string[] = [];

  const server: Server = createServer((req, res) => {
    const auth = req.headers.authorization || '';
    if (auth) seenAuthHeaders.push(auth);

    if (req.method === 'GET' && req.url === '/v1/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: [
            { id: 'qwen3:1.7b' },
            { id: 'qwen3-coder:latest' },
            { id: 'qwen3-vl:2b' },
          ],
        })
      );
      return;
    }

    if (req.method === 'POST' && req.url === '/v1/chat/completions') {
      let bodyStr = '';
      req.on('data', (chunk) => {
        bodyStr += chunk.toString();
      });
      req.on('end', () => {
        const body = JSON.parse(bodyStr || '{}');
        const isVision = Array.isArray(body?.messages?.[0]?.content);
        if (isVision) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content:
                      '<think>Transcribing equation...</think>\n```latex\n\\begin{align}\nE &= mc^2 \\label{eq:einstein} \\\\\nF &= ma\n\\end{align}\n```',
                  },
                },
              ],
            })
          );
          return;
        }

        if (body.stream) {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          });
          const events = [
            JSON.stringify({
              choices: [{ delta: { content: '', reasoning: 'Polishing academic tone...' } }],
            }),
            JSON.stringify({
              choices: [{ delta: { content: 'Our method ' } }],
            }),
            JSON.stringify({
              choices: [{ delta: { content: 'delivers strong empirical gains.' } }],
            }),
          ];
          let idx = 0;
          const tick = () => {
            if (idx < events.length) {
              res.write(`data: ${events[idx++]}\n\n`);
              setTimeout(tick, 35);
            } else {
              res.write('data: [DONE]\n\n');
              res.end();
            }
          };
          tick();
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            choices: [{ message: { content: '\\begin{equation}\nE = mc^2\n\\end{equation}' } }],
          })
        );
      });
      return;
    }

    res.writeHead(404);
    res.end('not found');
  });

  const mockHost = process.env.RUSTLATEX_E2E_MOCK_HOST?.trim();
  const bindHost = mockHost ? '0.0.0.0' : '127.0.0.1';
  const publicHost = mockHost || '127.0.0.1';
  await new Promise<void>((resolve) => server.listen(0, bindHost, resolve));
  const addr = server.address() as AddressInfo;
  return {
    baseUrl: `http://${publicHost}:${addr.port}/v1`,
    seenAuthHeaders,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test.describe('Flow 7: Streaming AI Copilot, Selection Rewrite Diff Modal, Vision OCR & Privacy', () => {
  test('verifies presets, model detection, SSE selection rewrite diff modal, OCR KaTeX insert, context bundle, and zero key persistence', async ({
    page,
  }) => {
    const mockAi = await startMockAiProvider();
    try {
      const { projectId } = await createProjectFromDashboard(page, {
        title: 'AI Copilot & OCR E2E',
        ownerName: 'Alice',
        template: 'article',
      });

      // 1. Verify Zero-Key AI Context Bundle returns full structured Markdown without any API key
      const ctxResp = await page.request.get(
        `/api/projects/${encodeURIComponent(projectId)}/ai/context?file_path=main.tex`
      );
      expect(ctxResp.status()).toBe(200);
      const ctxJson = await ctxResp.json();
      expect(ctxJson.bundle).toContain('## Project Files');
      expect(ctxJson.bundle).toContain('## Outline');
      expect(ctxJson.bundle).toContain('## Bibliography');
      expect(ctxJson.bundle).toContain('## Diagnostics');
      expect(ctxJson.bundle).toContain('## Source (`main.tex`)');

      // Put a document with a duplicated sentence on lines 3 and 6 so we verify surgical line-windowed splicing
      const revBeforeEdit = (await readSyncedRevision(page)) ?? 1;
      const docSource = [
        '\\documentclass{article}',
        '\\begin{document}',
        'This method is good.',
        '\\section{Experiments}',
        'Evaluation notes.',
        'This method is good.',
        '\\end{document}',
      ].join('\n');
      await replaceEditorContent(page, docSource);
      await waitForPersistedRevision(page, revBeforeEdit);

      // 2. Open AI & MCP -> Copilot subtab and verify presets
      await page.click('.rail-btn[data-tab="ai"]');
      await page.click('.ai-subtab[data-sub="copilot"]');

      await page.locator('.ai-preset', { hasText: 'OpenAI' }).click();
      await expect(page.locator('#ai-base-url')).toHaveValue('https://api.openai.com/v1');
      await expect(page.locator('#ai-model')).toHaveValue('gpt-5-mini');

      await page.locator('.ai-preset', { hasText: 'OpenRouter' }).click();
      await expect(page.locator('#ai-base-url')).toHaveValue('https://openrouter.ai/api/v1');
      await expect(page.locator('#ai-model')).toHaveValue('anthropic/claude-sonnet-4.6');

      await page.locator('.ai-preset', { hasText: 'Gemini' }).click();
      await expect(page.locator('#ai-base-url')).toHaveValue(
        'https://generativelanguage.googleapis.com/v1beta/openai'
      );
      await expect(page.locator('#ai-model')).toHaveValue('gemini-2.5-flash');

      await page.locator('.ai-preset', { hasText: 'Ollama' }).click();
      await expect(page.locator('#ai-base-url')).toHaveValue('http://localhost:11434/v1');
      await expect(page.locator('#ai-model')).toHaveValue('qwen3-coder:latest');

      // 3. Configure local mock provider + transient session key and click 🔍 Models
      await page.fill('#ai-base-url', mockAi.baseUrl);
      await page.fill('#ai-key', TEST_SENTINEL_KEY);
      await page.click('#btn-detect-models');

      // Inputs must be preserved across re-render and clickable model chips must appear
      await expect(page.locator('#ai-base-url')).toHaveValue(mockAi.baseUrl);
      await expect(page.locator('#ai-key')).toHaveValue(TEST_SENTINEL_KEY);
      const qwenChip = page.locator('#ai-model-chips .ai-model-chip', { hasText: 'qwen3:1.7b' });
      await expect(qwenChip).toBeVisible();
      await qwenChip.click();
      await expect(page.locator('#ai-model')).toHaveValue('qwen3:1.7b');

      // 4. Select line 6 ("This method is good.") in CodeMirror 6 and confirm live selection badge updates
      const editorContent = page.locator('#editor-mount .cm-content');
      await editorContent.click();
      await page.keyboard.press('ControlOrMeta+Home');
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('ArrowDown');
      }
      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+End');

      await expect(page.locator('#ai-selection-badge')).toBeVisible();
      await expect(page.locator('#ai-selection-badge')).toContainText('L6');
      await expect(page.locator('.ai-run-task[data-task="polish"]')).toContainText('Polish Sel');

      // 5. Run Streaming SSE selection rewrite -> Human-in-the-Loop Diff Modal opens automatically
      await page.click('.ai-run-task[data-task="polish"]');
      await expect(page.locator('#modal-root .modal-header')).toContainText('AI Selection Rewrite', {
        timeout: 15_000,
      });
      await expect(page.locator('#modal-body .diff-line.delete')).toContainText(
        'This method is good.'
      );
      await expect(page.locator('#modal-body .diff-line.insert')).toContainText(
        'Our method delivers strong empirical gains.'
      );

      // Accept & Apply proposal -> updates ONLY line 6, preserving line 3 intact
      await page.click('#btn-prop-accept');
      await expect(page.locator('#modal-backdrop')).toHaveCount(0);
      await expect.poll(() => getEditorDoc(page)).toContain(
        'Our method delivers strong empirical gains.'
      );
      const updatedLines = (await getEditorDoc(page)).split('\n');
      expect(updatedLines[2]).toBe('This method is good.');
      expect(updatedLines[5]).toBe('Our method delivers strong empirical gains.');

      // 6. Switch to 📷 OCR subtab: default model must NOT be overwritten by Copilot's text model
      await page.click('.ai-subtab[data-sub="ocr"]');
      await expect(page.locator('#ocr-model')).toHaveValue('qwen3-vl:latest');

      // Pick detected vision model chip, upload PNG, transcribe, verify KaTeX render & Insert at Cursor
      await page.locator('#ocr-model-chips .ocr-model-chip', { hasText: 'qwen3-vl:2b' }).click();
      await expect(page.locator('#ocr-model')).toHaveValue('qwen3-vl:2b');

      await page.setInputFiles('#ocr-file-input', {
        name: 'equation.png',
        mimeType: 'image/png',
        buffer: TINY_PNG_BYTES,
      });
      await expect(page.locator('.ocr-preview-img')).toBeVisible();
      await page.click('#btn-run-ocr');

      await expect(page.locator('.ocr-katex-box .katex')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('.ocr-katex-box .katex-error')).toHaveCount(0);

      // Move cursor to end of editor and click Insert LaTeX at Cursor
      await editorContent.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.click('#btn-insert-ocr');
      await expect.poll(() => getEditorDoc(page)).toContain('E &= mc^2');

      // 7. Privacy verification: API key was sent in-memory to provider, NEVER saved in localStorage/sessionStorage
      expect(mockAi.seenAuthHeaders).toContain(`Bearer ${TEST_SENTINEL_KEY}`);
      const storageAudit = await page.evaluate((sentinel) => {
        const lsDump = JSON.stringify(Object.entries(localStorage));
        const ssDump = JSON.stringify(Object.entries(sessionStorage));
        return {
          inLocalStorage: lsDump.includes(sentinel) || localStorage.getItem('rustlatex.ai.apiKey') !== null,
          inSessionStorage: ssDump.includes(sentinel),
        };
      }, TEST_SENTINEL_KEY);
      expect(storageAudit.inLocalStorage).toBe(false);
      expect(storageAudit.inSessionStorage).toBe(false);
    } finally {
      await mockAi.close();
    }
  });
});
