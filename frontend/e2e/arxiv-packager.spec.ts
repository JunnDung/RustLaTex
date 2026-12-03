import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import {
  test,
  expect,
  createProjectFromDashboard,
} from './helpers';

function makeValidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (const byte of buf) {
      c ^= byte;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 2; // RGB color type
  const stride = 1 + width * 3;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: None
    for (let x = 0; x < width; x++) {
      const off = y * stride + 1 + x * 3;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function extractZipToDir(zipPath: string, destDir: string): string[] {
  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`,
      ],
      { stdio: 'pipe' }
    );
  } else {
    execFileSync('unzip', ['-q', '-o', zipPath, '-d', destDir], { stdio: 'pipe' });
  }
  const pyOrPs =
    process.platform === 'win32'
      ? execFileSync(
          'powershell',
          [
            '-NoProfile',
            '-Command',
            `(Get-ChildItem -LiteralPath '${destDir.replace(/'/g, "''")}' -Recurse -File | ForEach-Object { $_.FullName.Substring('${destDir.replace(/'/g, "''")}'.Length + 1).Replace('\\', '/') }) | Sort-Object`,
          ],
          { encoding: 'utf8' }
        )
      : execFileSync('find', [destDir, '-type', 'f'], { encoding: 'utf8' });
  return pyOrPs
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

test.describe('arXiv Packager, Venue Readiness Audit & Markdown/HTML Export', () => {
  test('verifies venue readiness audit, TODO-leak precision, flattened/comment-stripped arXiv .tar.gz & .zip with Tectonic PDF build, and Markdown/HTML export', async ({
    page,
    context,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    const { projectId } = await createProjectFromDashboard(page, {
      title: 'ArXiv Packager Verification Paper',
      ownerName: 'Alice',
      template: 'blank',
    });

    // Seed realistic multi-section manuscript
    const mainTex = [
      '%!TEX program = xelatex',
      '\\documentclass[11pt]{article}',
      '\\usepackage{amsmath,amssymb,amsthm,booktabs,graphicx,hyperref}',
      '\\graphicspath{{figures/}}',
      '\\newtheorem{theorem}{Theorem}',
      '\\title{Sparse Latent Routing for Collaborative TeX Synthesis}',
      '\\author{Alice Researcher \\\\ Systems Lab}',
      '\\date{2026}',
      '\\begin{document}',
      '\\maketitle',
      '\\begin{abstract}',
      'We present a deterministic compilation and packaging pipeline for multi-section academic manuscripts. Our system validates venue readiness budgets, eliminates leaked draft markers, resolves nested source inclusions, and generates self-contained archives that compile cleanly with external TeX engines while preserving mathematical fidelity across Markdown and HTML exports.',
      '\\end{abstract}',
      '\\input{sections/intro}',
      '\\include{sections/method}',
      '\\input{./sections/experiments}',
      '\\bibliographystyle{plain}',
      '\\bibliography{references}',
      '\\end{document}',
      '',
    ].join('\n');

    const introTex = [
      '\\section{Introduction}\\label{sec:intro}',
      '% TODO: remove internal drafting note before arXiv upload',
      'Modern collaborative writing relies on attention architectures \\cite{vaswani2017attention} and deep residual blocks \\cite{he2016deep}.',
      'Unlike an ad-hoc hack or Hack\'s law heuristic, our methodology supports todonotes cleanly and reaches $98.5\\%$ accuracy with $\\text{my\\_var} = E / c^2$.',
      'We achieve 98.5\\% precision in production. % TODO: verify inline leaked comment is stripped',
      '% \\cite{ghost2026}',
      '',
    ].join('\n');

    const methodTex = [
      '\\section{Method \\& Architecture}\\label{sec:method}',
      '\\begin{theorem}[Convergence]',
      'Under Lipschitz smoothness, the optimization trajectory converges globally.',
      '\\end{theorem}',
      '\\begin{equation}',
      '\\mathcal{L}(\\theta) = \\sum_{i=1}^{N} \\| f_\\theta(x_i) - y_i \\|_2^2 \\label{eq:loss}',
      '\\end{equation}',
      '\\begin{align}',
      '\\alpha_t &= \\beta_t + \\gamma_t \\\\',
      '\\delta_t &= \\alpha_t^2',
      '\\end{align}',
      '\\begin{figure}[h]',
      '\\centering',
      '\\includegraphics[width=0.6\\linewidth]{figures/architecture.png}',
      '\\caption{System architecture overview.}\\label{fig:arch}',
      '\\end{figure}',
      '% \\begin{verbatim}',
      '% TODO: secret reviewer 2 critique must never leak',
      '% \\end{verbatim}',
      '\\begin{verbatim}',
      'printf("100% verbatim % preserved");',
      '\\end{verbatim}',
      '\\input{subsections/ablation}',
      '',
    ].join('\n');

    const ablationTex = [
      '\\subsection{Ablation Analysis}\\label{sec:ablation}',
      '% FIXME: double check appendix hyperparameter table',
      'As introduced in Section~\\ref{sec:intro}, Eq.~\\eqref{eq:loss} and Fig.~\\ref{fig:arch} match Table~\\ref{tab:results}.',
      '',
    ].join('\n');

    const experimentsTex = [
      '\\section{Experiments}\\label{sec:exp}',
      '\\begin{figure}[h]',
      '\\centering',
      '\\includegraphics[width=0.5\\linewidth]{curve}',
      '\\caption{Convergence curve via graphicspath.}\\label{fig:curve}',
      '\\end{figure}',
      '\\begin{table}[h]',
      '\\centering',
      '\\caption{Benchmark comparison across models.}\\label{tab:results}',
      '\\begin{tabular}{lcc}',
      '\\toprule',
      'Model & Accuracy (\\%) & Params \\\\',
      '\\midrule',
      'Baseline A & 84.2\\% & 12M \\\\ \\hline',
      'Method \\& Theory & 91.7\\% & 8M \\\\',
      'Ours (Final) & \\textbf{96.4\\%} & \\textbf{6M} \\\\',
      '\\bottomrule',
      '\\end{tabular}',
      '\\end{table}',
      '\\begin{table}[h]',
      '\\centering',
      '\\caption{Compact latency summary.}\\label{tab:latency}',
      '\\begin{tabular}{lr}',
      'Engine & Time (ms) \\\\',
      '\\hline',
      'RustLaTex & 3',
      '\\end{tabular}',
      '\\end{table}',
      '',
    ].join('\n');

    const referencesBib = [
      '@inproceedings{vaswani2017attention,',
      '  author = {Ashish Vaswani and Noam Shazeer and Niki Parmar and Jakob Uszkoreit},',
      '  title = {Attention Is All You Need},',
      '  booktitle = {NeurIPS},',
      '  year = {2017}',
      '}',
      '',
      '@inproceedings{he2016deep,',
      '  author = {Kaiming He and Xiangyu Zhang and Shaoqing Ren and Jian Sun},',
      '  title = {Deep Residual Learning for Image Recognition},',
      '  booktitle = {CVPR},',
      '  year = {2016}',
      '}',
      '',
      '@book{knuth1984tex,',
      '  author = {Donald E. Knuth},',
      '  title = {The TeXbook},',
      '  publisher = {Addison-Wesley},',
      '  year = {1984}',
      '}',
      '',
    ].join('\n');

    const upsertFile = async (path: string, content: string) => {
      const resp = await page.request.post(
        `/api/projects/${encodeURIComponent(projectId)}/files`,
        { data: { path, content } }
      );
      expect(resp.ok(), `Failed creating ${path}: ${resp.status()}`).toBe(true);
    };

    await upsertFile('main.tex', mainTex);
    await upsertFile('sections/intro.tex', introTex);
    await upsertFile('sections/method.tex', methodTex);
    await upsertFile('sections/subsections/ablation.tex', ablationTex);
    await upsertFile('sections/experiments.tex', experimentsTex);
    await upsertFile('references.bib', referencesBib);

    // Upload two real spec-valid binary PNG figures (verified by libpng in Tectonic & Chromium)
    const pngBytes = makeValidPng(8, 8, 16, 185, 129);
    for (const fname of ['architecture.png', 'curve.png']) {
      const up = await page.request.post(
        `/api/projects/${encodeURIComponent(projectId)}/files/upload`,
        {
          multipart: {
            folder: 'figures',
            file: {
              name: fname,
              mimeType: 'image/png',
              buffer: pngBytes,
            },
          },
        }
      );
      expect(up.ok(), `Failed uploading figures/${fname}: ${up.status()}`).toBe(true);
    }

    // Seed auxiliary junk files that must be excluded from arXiv bundles
    for (const junk of ['main.aux', 'main.log', 'main.out', 'main.synctex.gz', 'main.pdf']) {
      await upsertFile(junk, `JUNK ${junk}\n`);
    }

    await page.reload();
    await expect(page.locator('#btn-readiness')).toBeVisible();

    // 1. Run Venue Readiness Audit across NeurIPS, ICML, and IEEE in headed Chromium
    const tAuditStart = performance.now();
    await page.click('#btn-readiness');
    await expect(page.locator('#modal-root .readiness-score')).toBeVisible();
    const auditOpenMs = performance.now() - tAuditStart;

    const neuripsResp = await page.request.get(
      `/api/projects/${encodeURIComponent(projectId)}/readiness?venue=neurips`
    );
    expect(neuripsResp.ok()).toBe(true);
    const neurips = await neuripsResp.json();

    // Score breakdown: 100 - 3 (1 unused bib: knuth1984tex) - 8 (TODO leaks) = 89
    // Crucially: zero broken refs, zero undefined cites (ghost2026 ignored), zero missing figures (graphicspath resolved!)
    expect(neurips.venue).toBe('NeurIPS');
    expect(neurips.max_pages).toBe(9);
    expect(neurips.broken_refs).toEqual([]);
    expect(neurips.undefined_citations).toEqual([]);
    expect(neurips.unused_bib_entries).toEqual(['knuth1984tex']);
    expect(neurips.missing_figures).toEqual([]);
    expect(neurips.absolute_figure_paths).toEqual([]);
    expect(neurips.score).toBe(89);
    expect(neurips.ready_for_submission).toBe(true);

    // TODO-leak detector precision: must flag ONLY the 4 real TODO/FIXME comments, NOT prose "ad-hoc hack" or "Hack's law" or "todonotes"
    const todoSnippets: string[] = neurips.todo_leaks.map((t: { snippet: string }) => t.snippet);
    expect(neurips.todo_leaks.length).toBe(4);
    expect(todoSnippets.some((s) => s.includes('remove internal drafting note'))).toBe(true);
    expect(todoSnippets.some((s) => s.includes('verify inline leaked comment'))).toBe(true);
    expect(todoSnippets.some((s) => s.includes('secret reviewer 2 critique'))).toBe(true);
    expect(todoSnippets.some((s) => s.includes('double check appendix hyperparameter'))).toBe(true);
    expect(todoSnippets.some((s) => s.toLowerCase().includes('ad-hoc hack'))).toBe(false);
    expect(todoSnippets.some((s) => s.toLowerCase().includes('todonotes'))).toBe(false);

    // Verify per-check breakdown and arXiv package manifest preview in modal UI
    await expect(page.locator('#modal-root .readiness-score')).toHaveText('89/100');
    await expect(page.locator('#modal-body')).toContainText('NeurIPS');
    await expect(page.locator('#modal-body')).toContainText('/9 pages');
    await expect(page.locator('#modal-body')).toContainText('Figure paths arXiv-safe');
    await expect(page.locator('#modal-body')).toContainText('4 TODO/FIXME marker(s) detected');
    const manifest = page.locator('#arxiv-package-manifest');
    await expect(manifest).toBeVisible();
    await expect(manifest).toContainText('4 packaged');
    await expect(manifest).toContainText('4 inlined');
    await expect(manifest).toContainText('5 aux excluded');
    await expect(manifest).toContainText('figures/architecture.png');
    await expect(manifest).toContainText('figures/curve.png');

    // Switch to ICML (8p) and IEEE (6p) in the live UI
    await page.selectOption('#readiness-venue-select', 'icml');
    await expect(page.locator('#modal-body')).toContainText('ICML');
    await expect(page.locator('#modal-body')).toContainText('/8 pages');

    await page.selectOption('#readiness-venue-select', 'ieee');
    await expect(page.locator('#modal-body')).toContainText('IEEE Conference');
    await expect(page.locator('#modal-body')).toContainText('/6 pages');

    // 2. Download arXiv .tar.gz, .zip, and flattened .tex from modal buttons
    const downloadAndRead = async (
      buttonSelector: string
    ): Promise<{ filename: string; bytes: Buffer; ms: number }> => {
      const t0 = performance.now();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click(buttonSelector),
      ]);
      const p = await download.path();
      expect(p).not.toBeNull();
      const ms = performance.now() - t0;
      return {
        filename: download.suggestedFilename(),
        bytes: readFileSync(p!),
        ms,
      };
    };

    const tgz = await downloadAndRead('#btn-exp-arxiv-tgz');
    const zip = await downloadAndRead('#btn-exp-arxiv-zip');
    const md = await downloadAndRead('#btn-exp-markdown');
    const html = await downloadAndRead('#btn-exp-html');

    const tmpRoot = mkdtempSync(join(tmpdir(), 'rustlatex-arxiv-verify-'));
    let tectonicMs = 0;
    let pdfSize = 0;
    try {
      // Extract .tar.gz with real system `tar`
      const tgzPath = join(tmpRoot, tgz.filename);
      const tgzDir = join(tmpRoot, 'extracted-tgz');
      writeFileSync(tgzPath, tgz.bytes);
      const tgzList = execFileSync('tar', ['-tzf', tgzPath], { encoding: 'utf8' })
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .sort();
      expect(tgzList).toEqual([
        'figures/architecture.png',
        'figures/curve.png',
        'main.tex',
        'references.bib',
      ]);

      mkdirSync(tgzDir, { recursive: true });
      execFileSync('tar', ['-xzf', tgzPath, '-C', tgzDir], { stdio: 'pipe' });

      const tgzMain = readFileSync(join(tgzDir, 'main.tex'), 'utf8');
      // Flattened & comment-stripped checks
      expect(tgzMain).toContain('%!TEX program = xelatex');
      expect(tgzMain).toContain('\\section{Introduction}');
      expect(tgzMain).toContain('\\section{Method \\& Architecture}');
      expect(tgzMain).toContain('\\subsection{Ablation Analysis}');
      expect(tgzMain).toContain('\\section{Experiments}');
      expect(tgzMain).toContain('98.5\\% precision');
      expect(tgzMain).toContain('printf("100% verbatim % preserved");');
      expect(tgzMain).not.toContain('\\input{');
      expect(tgzMain).not.toContain('\\include{');
      expect(tgzMain).not.toContain('TODO');
      expect(tgzMain).not.toContain('FIXME');
      expect(tgzMain).not.toContain('secret reviewer 2 critique');
      expect(tgzMain).not.toContain('remove internal drafting note');
      expect(tgzMain).not.toContain('verify inline leaked comment');
      expect(tgzMain).not.toContain('ghost2026');

      // Figures binary byte-for-byte integrity
      expect(readFileSync(join(tgzDir, 'figures/architecture.png')).equals(pngBytes)).toBe(true);
      expect(readFileSync(join(tgzDir, 'figures/curve.png')).equals(pngBytes)).toBe(true);

      // Extract .zip and confirm exact same contents
      const zipPath = join(tmpRoot, zip.filename);
      const zipDir = join(tmpRoot, 'extracted-zip');
      writeFileSync(zipPath, zip.bytes);
      const zipList = extractZipToDir(zipPath, zipDir);
      expect(zipList).toEqual([
        'figures/architecture.png',
        'figures/curve.png',
        'main.tex',
        'references.bib',
      ]);
      expect(readFileSync(join(zipDir, 'main.tex'), 'utf8')).toBe(tgzMain);

      // Compile extracted arXiv package with Tectonic (the project's TeX engine path)
      const tTex = performance.now();
      execFileSync('tectonic', ['main.tex'], {
        cwd: tgzDir,
        stdio: 'pipe',
        timeout: 120_000,
      });
      tectonicMs = performance.now() - tTex;
      const builtPdfPath = join(tgzDir, 'main.pdf');
      expect(existsSync(builtPdfPath)).toBe(true);
      const pdfBytes = readFileSync(builtPdfPath);
      pdfSize = pdfBytes.length;
      expect(pdfBytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
      expect(pdfSize).toBeGreaterThan(2000);
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }

    // 3. Verify Markdown export: sections, equations, tables, figures, citations
    const mdText = md.bytes.toString('utf8');
    expect(mdText).toContain('# Sparse Latent Routing for Collaborative TeX Synthesis');
    expect(mdText).toContain('## Introduction');
    expect(mdText).toContain('## Method & Architecture');
    expect(mdText).toContain('### Ablation Analysis');
    expect(mdText).toContain('## Experiments');
    // Inline math preserves \% and \_ (must not corrupt TeX math!)
    expect(mdText).toContain('$98.5\\%$');
    expect(mdText).toContain('$\\text{my\\_var} = E / c^2$');
    // Display equation must not leak \label{eq:loss}
    expect(mdText).toContain('\\mathcal{L}(\\theta)');
    expect(mdText).not.toContain('\\label{eq:loss}');
    expect(mdText).toContain('\\begin{aligned}');
    // Table: escaped \& does not split cells; \\ \hline row included; final row without \\ included!
    expect(mdText).toContain('| Model | Accuracy (%) | Params |');
    expect(mdText).toContain('| --- | --- | --- |');
    expect(mdText).toContain('| Baseline A | 84.2% | 12M |');
    expect(mdText).toContain('| Method & Theory | 91.7% | 8M |');
    expect(mdText).toContain('| Ours (Final) | **96.4%** | **6M** |');
    expect(mdText).toContain('| Engine | Time (ms) |\n| --- | --- |\n| RustLaTex | 3 |');
    // Figures resolved through \graphicspath
    expect(mdText).toContain('![Figure](figures/architecture.png)');
    expect(mdText).toContain('![Figure](figures/curve.png)');
    // Citations & References section (cited entries included, uncited knuth1984tex omitted)
    expect(mdText).toContain('[vaswani2017attention]');
    expect(mdText).toContain('[he2016deep]');
    expect(mdText).toContain('## References');
    expect(mdText).toContain('Attention Is All You Need');
    expect(mdText).toContain('Deep Residual Learning for Image Recognition');
    expect(mdText).not.toContain('knuth1984tex');
    expect(mdText).not.toContain('\\input{');
    expect(mdText).not.toContain('secret reviewer 2 critique');

    // 4. Verify Standalone HTML export + open in a live browser page to verify rendered DOM
    const htmlText = html.bytes.toString('utf8');
    expect(htmlText).toContain('<!DOCTYPE html>');
    expect(htmlText).toContain('@media print');
    expect(htmlText).not.toContain('![Figure](');
    expect(htmlText).not.toContain('\\label{eq:loss}');

    const htmlPage = await context.newPage();
    try {
      await htmlPage.setContent(htmlText, { waitUntil: 'domcontentloaded' });
      await expect(htmlPage.locator('h1')).toContainText(
        'Sparse Latent Routing for Collaborative TeX Synthesis'
      );
      // Introduction, Method & Architecture, Experiments, References
      await expect(htmlPage.locator('h2')).toHaveCount(4);
      await expect(htmlPage.locator('h3')).toContainText('Ablation Analysis');
      await expect(htmlPage.locator('blockquote')).toContainText(
        'deterministic compilation and packaging pipeline'
      );
      await expect(htmlPage.locator('.math-inline')).toHaveCount(2);
      await expect(htmlPage.locator('.math-block')).toHaveCount(2);
      // First table has 3 header cells and 3 body rows; second table has 2 header cells and 1 body row (final row without \\)
      const firstTable = htmlPage.locator('table').nth(0);
      await expect(firstTable.locator('thead th')).toHaveCount(3);
      await expect(firstTable.locator('tbody tr')).toHaveCount(3);
      await expect(firstTable.locator('tbody tr').nth(1).locator('td').first()).toHaveText(
        'Method & Theory'
      );
      await expect(firstTable.locator('tbody tr').nth(2).locator('td').first()).toHaveText(
        'Ours (Final)'
      );
      const secondTable = htmlPage.locator('table').nth(1);
      await expect(secondTable.locator('tbody tr')).toHaveCount(1);
      await expect(secondTable.locator('tbody tr td').nth(0)).toHaveText('RustLaTex');
      await expect(secondTable.locator('tbody tr td').nth(1)).toHaveText('3');
      // Figures must render as real embedded <figure><img> + <figcaption> (not raw markdown syntax!)
      await expect(htmlPage.locator('figure img')).toHaveCount(2);
      await expect(htmlPage.locator('figure figcaption')).toHaveCount(2);
      const imgLoaded = await htmlPage.evaluate(() =>
        Array.from(document.querySelectorAll('figure img')).every(
          (img) =>
            img.src.startsWith('data:image/png;base64,') &&
            img.complete &&
            img.naturalWidth > 0
        )
      );
      expect(imgLoaded).toBe(true);
      await expect(htmlPage.locator('body')).toContainText('Attention Is All You Need');
      await expect(htmlPage.locator('body')).toContainText(
        'Deep Residual Learning for Image Recognition'
      );
    } finally {
      await htmlPage.close();
    }

    expect(consoleErrors).toEqual([]);
    console.log(
      JSON.stringify({
        auditOpenMs: Number(auditOpenMs.toFixed(1)),
        tgzMs: Number(tgz.ms.toFixed(1)),
        tgzBytes: tgz.bytes.length,
        zipMs: Number(zip.ms.toFixed(1)),
        zipBytes: zip.bytes.length,
        mdMs: Number(md.ms.toFixed(1)),
        mdBytes: md.bytes.length,
        htmlMs: Number(html.ms.toFixed(1)),
        htmlBytes: html.bytes.length,
        tectonicMs: Number(tectonicMs.toFixed(1)),
        pdfBytes: pdfSize,
      })
    );
  });
});
