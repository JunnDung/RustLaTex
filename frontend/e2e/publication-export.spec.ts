import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  test,
  expect,
  createProjectFromDashboard,
  getEditorDoc,
  replaceEditorContent,
  readSyncedRevision,
  waitForPersistedRevision,
} from './helpers';

test.describe('Flow 8: Publication Readiness, OpenAlex Literature Search, BibTeX Audit & Multi-Format Export', () => {
  test('verifies BibTeX sidebar (OpenAlex cards, +Import, comment-aware audit badges, formatter), Readiness modal (venue budgets, section words, TODO jump), and all 6 downloadable export formats', async ({
    page,
  }) => {
    const { projectId } = await createProjectFromDashboard(page, {
      title: 'Publication Export E2E Paper',
      ownerName: 'Alice',
      template: 'neurips',
    });

    // Inject realistic publication edge cases into main.tex
    const origMain = await getEditorDoc(page);
    const revBefore = (await readSyncedRevision(page)) ?? 1;
    const patchedMain =
      '%!TEX program = xelatex\n' +
      origMain.replace(
        '\\input{sections/method}',
        [
          '\\input{./sections/method}',
          '% TODO: strip private reviewer note before arXiv upload',
          '% \\cite{commented2026}',
          'Our method achieves 98.5\\% accuracy \\cite{missing2026}.',
        ].join('\n')
      );
    await replaceEditorContent(page, patchedMain);
    await waitForPersistedRevision(page, revBefore);

    // Add an auxiliary junk file that must be excluded from arXiv bundles
    const junkResp = await page.request.post(
      `/api/projects/${encodeURIComponent(projectId)}/files`,
      { data: { path: 'main.aux', content: '\\relax\n' } }
    );
    expect(junkResp.ok()).toBe(true);

    // 1. Open BibTeX sidebar and confirm live comment-aware citation audit badges
    await page.click('.rail-btn[data-tab="bibtex"]');
    await expect(page.locator('#doi-lookup-form')).toBeVisible();

    const missingBadge = page.locator('#sidebar-content .badge.red', { hasText: 'missing' });
    await expect(missingBadge).toContainText('1 missing');
    const missingTitle = (await missingBadge.getAttribute('title')) || '';
    expect(missingTitle).toContain('missing2026');
    expect(missingTitle).not.toContain('commented2026');

    const unusedBadge = page.locator('#sidebar-content .badge.amber', { hasText: 'unused' });
    await expect(unusedBadge).toContainText('1 unused');
    expect((await unusedBadge.getAttribute('title')) || '').toContain('knuth1984tex');

    // 2. Deterministic OpenAlex search UI card verification (+ citation count, OA link, et al., +Import -> real backend append)
    await page.route(`**/api/projects/${encodeURIComponent(projectId)}/bibtex/search`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          query: 'Attention Is All You Need',
          source: 'openalex',
          count: 1,
          results: [
            {
              source: 'openalex',
              key: 'vaswani2017attention',
              title: 'Attention Is All You Need',
              author: 'Ashish Vaswani and Noam Shazeer and Niki Parmar and Jakob Uszkoreit',
              year: '2017',
              venue: 'NeurIPS',
              doi: '10.48550/arXiv.1706.03762',
              cited_by_count: 129312,
              oa_url: 'https://arxiv.org/abs/1706.03762',
              bibtex:
                '@inproceedings{vaswani2017attention,\n  author    = {Ashish Vaswani and Noam Shazeer and Niki Parmar and Jakob Uszkoreit},\n  title     = {{Attention Is All You Need}},\n  booktitle = {NeurIPS},\n  year      = {2017},\n  doi       = {10.48550/arXiv.1706.03762}\n}',
            },
          ],
        }),
      });
    });

    await page.fill('#doi-input', 'Attention Is All You Need');
    await page.click('#btn-search-oa');

    const oaCard = page.locator('.openalex-card').first();
    await expect(oaCard).toBeVisible();
    await expect(oaCard).toContainText('Attention Is All You Need');
    await expect(oaCard).toContainText('et al.');
    await expect(oaCard).toContainText('129312 cites');
    await expect(oaCard.locator('a[href="https://arxiv.org/abs/1706.03762"]')).toBeVisible();

    // Click + Import (calls the REAL backend /bibtex/append endpoint)
    await oaCard.locator('.btn-import-oa').click();
    await expect(page.locator('#bib-list')).toContainText('vaswani2017attention');

    // Run 1-click BibTeX formatter (calls REAL backend /bibtex/format + saves)
    await page.click('#btn-format-bib');
    await expect(page.locator('.toast')).toContainText(/Formatted 4 BibTeX entries/);

    // 3. Open Publication Readiness & Export modal
    await page.click('#btn-readiness');
    await expect(page.locator('#modal-root .readiness-score')).toBeVisible();
    await expect(page.locator('#modal-body')).toContainText('NeurIPS');
    await expect(page.locator('#modal-body')).toContainText('/9 pages');
    await expect(page.locator('#modal-body')).toContainText('Method & Theoretical Guarantees');

    // Switch venue budget to IEEE (6p) and confirm live recalculation
    await page.selectOption('#readiness-venue-select', 'ieee');
    await expect(page.locator('#modal-body')).toContainText('IEEE Conference');
    await expect(page.locator('#modal-body')).toContainText('/6 pages');

    // 4. Download all 6 formats via the real 1-click modal buttons and inspect actual bytes
    const downloadAndRead = async (buttonSelector: string): Promise<{ filename: string; bytes: Buffer }> => {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click(buttonSelector),
      ]);
      const p = await download.path();
      expect(p, `Expected download file path for ${buttonSelector}`).not.toBeNull();
      return {
        filename: download.suggestedFilename(),
        bytes: readFileSync(p!),
      };
    };

    const tgz = await downloadAndRead('#btn-exp-arxiv-tgz');
    expect(tgz.filename).toMatch(/-arxiv\.tar\.gz$/);
    expect(tgz.bytes[0]).toBe(0x1f);
    expect(tgz.bytes[1]).toBe(0x8b);

    const zip = await downloadAndRead('#btn-exp-arxiv-zip');
    expect(zip.filename).toMatch(/-arxiv\.zip$/);
    expect(zip.bytes[0]).toBe(0x50);
    expect(zip.bytes[1]).toBe(0x4b);

    const flatTex = await downloadAndRead('#btn-exp-arxiv-tex');
    expect(flatTex.filename).toMatch(/-arxiv\.tex$/);
    const flatText = flatTex.bytes.toString('utf8');
    expect(flatText).toContain('%!TEX program = xelatex');
    expect(flatText).toContain('Strong Eventual Convergence');
    expect(flatText).toContain('98.5\\% accuracy');
    expect(flatText).not.toContain('strip private reviewer note');

    const md = await downloadAndRead('#btn-exp-markdown');
    expect(md.filename).toMatch(/\.md$/);
    const mdText = md.bytes.toString('utf8');
    expect(mdText).toContain('# Sparse State-Space Collaborative Optimization');
    expect(mdText).toContain('## Method & Theoretical Guarantees');
    expect(mdText).toContain('$50\\times$');
    expect(mdText).toContain('| --- | --- | --- | --- |');
    expect(mdText).not.toContain('\\input{');

    const html = await downloadAndRead('#btn-exp-html');
    expect(html.filename).toMatch(/\.html$/);
    const htmlText = html.bytes.toString('utf8');
    expect(htmlText).toContain('<!DOCTYPE html>');
    expect(htmlText).toContain('<table>');
    expect(htmlText).toContain('<thead><tr><th>Configuration</th>');
    expect(htmlText).toContain('<blockquote>');
    expect(htmlText).toContain('@media print');
    expect(htmlText).not.toContain('<p>| Configuration');

    const bundle = await downloadAndRead('#btn-exp-git-bundle');
    expect(bundle.filename).toMatch(/\.bundle$/);
    expect(bundle.bytes.subarray(0, 15).toString('utf8')).toBe('# v2 git bundle');

    // Clone the downloaded .bundle with real `git clone` to confirm it is a working Git repo
    const tmpDir = mkdtempSync(join(tmpdir(), 'rustlatex-e2e-bundle-'));
    try {
      const bFile = join(tmpDir, 'exported.bundle');
      const cloneDir = join(tmpDir, 'cloned');
      writeFileSync(bFile, bundle.bytes);
      execFileSync('git', ['clone', bFile, cloneDir], { stdio: 'pipe' });
      expect(existsSync(join(cloneDir, 'main.tex'))).toBe(true);
      expect(existsSync(join(cloneDir, 'references.bib'))).toBe(true);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }

    // 5. Clickable TODO leak button closes modal and jumps editor cursor to the TODO line
    const todoBtn = page.locator('.btn-jump-todo').first();
    await expect(todoBtn).toBeVisible();
    const expectedLine = await todoBtn.getAttribute('data-line');
    await todoBtn.click();
    await expect(page.locator('#modal-backdrop')).toHaveCount(0);
    await expect(page.locator('#sb-pos')).toContainText(`Ln ${expectedLine},`);
  });
});
