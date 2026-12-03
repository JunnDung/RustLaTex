import {
  test, expect, attachRuntimeGuards, createProjectFromDashboard, getEditorDoc,
  moveCursorToLine, replaceEditorContent,
} from './helpers';

const richDocument = String.raw`\documentclass{article}
\newcommand{\energy}{E=mc^2}
\begin{document}
\input{sections/preview}

See section \ref{sec:included} and \cite{knuth}.
Inline $\energy$.

\begin{equation}
x^2 + y^2 = z^2
\end{equation}
\begin{theorem}[Sample theorem]
The sum is positive.
\end{theorem}
\begin{proof}
Add two positive terms.
\end{proof}
\begin{algorithm}
\caption{Count items}
\begin{algorithmic}
\FOR{$i=1$ to $n$}
\STATE Count one item
\ENDFOR
\RETURN $n$
\end{algorithmic}
\end{algorithm}
\begin{lstlisting}
if x < y { count += 1; }
\end{lstlisting}
\begin{minted}{python}
print("<preview>")
\end{minted}
\begin{tcolorbox}
Remember to count every item.
\end{tcolorbox}
Text with a note.\footnote{A numbered note.}
\bibliography{references}
\end{document}`;

test('renders rich KaTeX constructs and navigates to the included source', async ({ page }) => {
  const { projectId } = await createProjectFromDashboard(page, { title: 'Rich Instant Preview' });
  for (const [path, content] of [
    ['sections/preview.tex', String.raw`\section{Included section}\label{sec:included}

Included source marker.`],
    ['references.bib', '@book{knuth, author={Donald Knuth}, title={The TeXbook}, year={1984}}'],
  ]) {
    const response = await page.request.post(`/api/projects/${projectId}/files`, { data: { path, content } });
    expect(response.status()).toBe(201);
  }
  await replaceEditorContent(page, richDocument);
  const sheet = page.locator('#preview-body .paper-sheet');
  await expect(sheet.getByRole('heading', { name: /Included section/ })).toBeVisible();
  await expect(sheet).toContainText('See section 1 and [1]. Inline');
  await expect(sheet).toContainText('The TeXbook');
  await expect(sheet.locator('annotation').filter({ hasText: /^\\energy$/ })).toHaveCount(1);
  await expect(sheet.getByText(/See section 1 and/).locator('.katex-html')).toHaveText('E=mc2');
  await expect(sheet.locator('.katex-display')).toHaveCount(1);
  await expect(sheet.locator('.katex-error')).toHaveCount(0);
  await expect(sheet.locator('.paper-theorem')).toContainText('Sample theorem');
  await expect(sheet.locator('.paper-proof .paper-qed')).toBeVisible();
  await expect(sheet.locator('.paper-algorithm-head')).toContainText('Count items');
  await expect(sheet.locator('.paper-algorithm-body')).toContainText('Count one item');
  await expect(sheet.locator('.alg-line strong')).toHaveText(['for', 'do', 'end for', 'return']);
  await expect(sheet.locator('.alg-line strong').filter({ hasText: /^return$/ })).toBeVisible();
  await expect(sheet.locator('.paper-verbatim')).toHaveText(['if x < y { count += 1; }', 'print("<preview>")']);
  await expect(sheet.locator('.paper-callout')).toContainText('Remember to count every item.');
  await expect(sheet.locator('.paper-fn-ref')).toHaveText('[1]');
  await expect(sheet.locator('.paper-fn-item')).toContainText('A numbered note.');

  await moveCursorToLine(page, 7);
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#math-float .katex')).toBeVisible();
  await expect(page.locator('#math-float annotation')).toHaveText(String.raw`\energy`);

  await sheet.getByText('Included source marker.').click();
  await expect(page.locator('#sb-pos')).toContainText('Ln 3,');
  await expect.poll(() => getEditorDoc(page)).toContain('Included source marker.');
  await page.keyboard.press('End');
  await page.keyboard.type(' Updated.');
  await expect(sheet).toContainText('Included source marker. Updated.');
});

function largeDocument() {
  const sections = Array.from({ length: 20 }, (_, i) => String.raw`\section{Section ${i + 1}}
\begin{equation}
x_${i + 1} = ${i + 1}
\end{equation}
${i < 10 ? String.raw`\begin{tabular}{ll}
Item & Value \\
A & B \\
\end{tabular}` : ''}`);
  return [String.raw`\documentclass{article}
\begin{document}
Typing target $x=1$`, ...sections, String.raw`\end{document}`].join('\n');
}

async function measureTyping(page: Parameters<typeof moveCursorToLine>[0], label: string) {
  await moveCursorToLine(page, 3);
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  const latencies: number[] = [];
  for (const digit of '2345678901234567890123456789012345678901') {
    const measurement = await page.evaluateHandle(expected => ({ elapsed: new Promise<number>((resolve, reject) => {
      const preview = document.querySelector('#preview-body')!;
      let start = 0;
      const onKey = (event: KeyboardEvent) => { start = event.timeStamp; };
      const observer = new MutationObserver(() => {
        if (start && [...preview.querySelectorAll('annotation')].some(node => node.textContent === expected)) {
          cleanup();
          resolve(performance.now() - start);
        }
      });
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error(`Preview did not render ${expected}`));
      }, 3000);
      function cleanup() {
        window.clearTimeout(timeout);
        observer.disconnect();
        document.removeEventListener('keydown', onKey, true);
      }
      document.addEventListener('keydown', onKey, { capture: true, once: true });
      observer.observe(preview, { childList: true, subtree: true });
    }) }), `x=1${digit}`);
    await page.keyboard.press(digit);
    latencies.push(await measurement.evaluate(result => result.elapsed));
    await measurement.dispose();
    await page.keyboard.press('Backspace');
    await page.waitForFunction(() => [...document.querySelectorAll('#preview-body annotation')]
      .some(node => node.textContent === 'x=1'));
  }
  const sorted = latencies.sort((a, b) => a - b);
  const percentile = (p: number) => sorted[Math.ceil(p * sorted.length) - 1].toFixed(1);
  console.log(`${label} keyboard → DOM (n=${sorted.length}): p50 ${percentile(0.5)} ms / p95 ${percentile(0.95)} ms`);
}

test('updates a large preview from keyboard input and a remote editor', async ({ page, browser }) => {
  await createProjectFromDashboard(page, { title: 'Large Collaborative Instant Preview' });
  const source = largeDocument();
  const small = [source.split('\n').slice(0, 3).join('\n'), String.raw`\end{document}`].join('\n');
  const sheet = page.locator('#preview-body .paper-sheet');
  await replaceEditorContent(page, small);
  await expect(sheet.locator('annotation').filter({ hasText: /^x=1$/ })).toHaveCount(1);
  await measureTyping(page, 'Small preview');

  await replaceEditorContent(page, source);
  await expect(sheet.getByRole('heading', { name: /Section \d+/ })).toHaveCount(20);
  await expect(sheet.locator('.katex-display')).toHaveCount(20);
  await expect(sheet.getByRole('table')).toHaveCount(10);
  await measureTyping(page, 'Large preview');
  await page.keyboard.type('234', { delay: 10 });
  await expect(sheet.locator('annotation').filter({ hasText: /^x=1234$/ })).toHaveCount(1);
  await replaceEditorContent(page, source);

  await page.locator('#btn-share').click();
  await page.locator('#inv-role').selectOption('editor');
  await page.locator('#invite-create-form button[type="submit"]').click();
  const invite = page.locator('#created-invite-url');
  await expect(invite).toBeVisible();
  const context = await browser.newContext();
  try {
    const peer = await context.newPage();
    const guard = attachRuntimeGuards(peer);
    await peer.goto(await invite.inputValue());
    await peer.fill('#join-name', 'Preview peer');
    await peer.locator('#join-form button[type="submit"]').click();
    await expect.poll(() => getEditorDoc(peer)).toBe(source);
    await page.locator('#modal-close').click();
    await moveCursorToLine(peer, 3);
    await peer.keyboard.press('End');
    await peer.keyboard.press('ArrowLeft');
    await peer.keyboard.press('7');
    await expect(sheet.locator('annotation').filter({ hasText: /^x=17$/ })).toHaveCount(1);
    await expect(sheet.locator('annotation').filter({ hasText: /^x=1$/ })).toHaveCount(0);
    await expect(sheet.locator('.katex-display')).toHaveCount(20);
    guard.assertClean();
  } finally {
    await context.close();
  }
});
