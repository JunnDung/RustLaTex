import { test, expect, createProjectFromDashboard } from './helpers';

interface TemplateExpectation {
  id: string;
  name: string;
  expectedTitle: string;
  expectedHeading: string;
  expectKatex: boolean;
  expectTable?: boolean;
  expectAlgorithm?: boolean;
  expectTheorem?: boolean;
  expectedOutlineFirst?: string;
}

const ALL_TEMPLATES: TemplateExpectation[] = [
  {
    id: 'article',
    name: 'Multi-File Research Article',
    expectedTitle: 'Fast, Local-First Collaborative Typesetting with RustLaTex',
    expectedHeading: '1. Introduction',
    expectKatex: true,
    expectTable: true,
    expectedOutlineFirst: 'Introduction',
  },
  {
    id: 'ieee',
    name: 'IEEE Conference Paper',
    expectedTitle: 'Deterministic Collaborative Compilation for Modern TeX Workflows',
    expectedHeading: '1. Introduction',
    expectKatex: true,
    expectedOutlineFirst: 'Introduction',
  },
  {
    id: 'neurips',
    name: 'NeurIPS / ICLR ML Paper',
    expectedTitle: 'Sparse State-Space Collaborative Optimization for Fast Document Synthesis',
    expectedHeading: 'Method & Theoretical Guarantees',
    expectKatex: true,
    expectTable: true,
    expectAlgorithm: true,
    expectTheorem: true,
    expectedOutlineFirst: 'Introduction',
  },
  {
    id: 'thesis',
    name: "Master's / PhD Thesis",
    expectedTitle: 'Local-First Collaborative Systems for Reproducible Scientific Authoring',
    expectedHeading: 'Chapter 1. Introduction',
    expectKatex: true,
    expectedOutlineFirst: 'Introduction',
  },
  {
    id: 'vn-report',
    name: 'Báo cáo Khoa học (Tiếng Việt)',
    expectedTitle: 'Báo cáo Nghiên cứu: Hệ thống Soạn thảo LaTeX Cộng tác Mã nguồn Mở',
    expectedHeading: '1. Tổng quan Hệ thống',
    expectKatex: true,
    expectedOutlineFirst: 'Tổng quan Hệ thống',
  },
  {
    id: 'resume',
    name: 'Modern Academic & Tech CV',
    expectedTitle: 'Alex Nguyen',
    expectedHeading: '1. Summary',
    expectKatex: true,
    expectedOutlineFirst: 'Summary',
  },
  {
    id: 'slides',
    name: 'Presentation Slides',
    expectedTitle: 'RustLaTex: Lightning-Fast Open-Source LaTeX',
    expectedHeading: '1. Slide 1: Why Another LaTeX Editor?',
    expectKatex: true,
    expectedOutlineFirst: 'Slide 1: Why Another LaTeX Editor?',
  },
  {
    id: 'blank',
    name: 'Minimal Article',
    expectedTitle: 'Team report',
    expectedHeading: '1. Introduction',
    expectKatex: false,
    expectedOutlineFirst: 'Introduction',
  },
];

test.describe('Flow 10: All 8 Built-in Academic Templates', () => {
  test('creates a project from every built-in template and verifies open, KaTeX preview, outline, and PDF compilation (auto + builtin)', async ({
    page,
  }) => {
    test.setTimeout(120_000);

    // Confirm dashboard advertises all 8 templates
    await page.goto('/');
    await expect(page.locator('.template-card')).toHaveCount(8);

    for (const tpl of ALL_TEMPLATES) {
      const { projectId } = await createProjectFromDashboard(page, {
        title: `Template E2E: ${tpl.id}`,
        ownerName: 'Verifier',
        template: tpl.id,
      });

      // 1. Instant KaTeX preview renders title, heading, math, zero KaTeX errors, zero broken ?? refs
      const preview = page.locator('#preview-body .paper-sheet');
      await expect(preview, `Preview sheet missing for template ${tpl.id}`).toBeVisible();
      await expect(preview, `Title missing for template ${tpl.id}`).toContainText(tpl.expectedTitle);
      await expect(preview, `Heading missing for template ${tpl.id}`).toContainText(
        tpl.expectedHeading
      );
      await expect(
        preview.locator('.katex-error'),
        `KaTeX error in template ${tpl.id}`
      ).toHaveCount(0);
      const previewText = (await preview.textContent()) || '';
      expect(previewText, `Broken ?? reference in template ${tpl.id}`).not.toContain('??');

      if (tpl.expectKatex) {
        await expect(
          preview.locator('.katex').first(),
          `Expected KaTeX math in template ${tpl.id}`
        ).toBeVisible();
      }
      if (tpl.expectTable) {
        await expect(preview.locator('table.paper-table').first()).toBeVisible();
      }
      if (tpl.expectAlgorithm) {
        await expect(preview.locator('.paper-algorithm').first()).toBeVisible();
      }
      if (tpl.expectTheorem) {
        await expect(preview.locator('.paper-theorem').first()).toBeVisible();
      }

      // 2. Document Outline starts with the first document-order heading
      if (tpl.expectedOutlineFirst) {
        await page.click('.rail-btn[data-tab="outline"]');
        await expect(page.locator('.outline-item').first()).toHaveText(tpl.expectedOutlineFirst);
        // On thesis template, verify chapter/section hierarchy (outline-l1 vs outline-l2)
        if (tpl.id === 'thesis') {
          await expect(page.locator('.outline-item').nth(0)).toHaveClass(/\boutline-l1\b/);
          await expect(page.locator('.outline-item').nth(1)).toHaveClass(/\boutline-l2\b/);
        }
        // On neurips template, verify clean unescaped '&' in outline title
        if (tpl.id === 'neurips') {
          await expect(page.locator('.outline-item').nth(1)).toHaveText(
            'Method & Theoretical Guarantees'
          );
        }
      }

      // 3. Compile with both `auto` (Tectonic if installed, else Built-in) and `builtin` (Fast-PDF)
      for (const engine of ['auto', 'builtin'] as const) {
        const res = await page.evaluate(
          async ({ pid, eng }) => {
            const r = await fetch(`/api/projects/${encodeURIComponent(pid)}/builds`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ engine: eng }),
            });
            const data = await r.json();
            let pdfHeader = '';
            let pdfBytes = 0;
            if (data.build?.status === 'succeeded') {
              const pr = await fetch(
                `/api/projects/${encodeURIComponent(pid)}/pdf?b=${encodeURIComponent(data.build.id)}`
              );
              const ab = await pr.arrayBuffer();
              pdfBytes = ab.byteLength;
              pdfHeader = new TextDecoder().decode(ab.slice(0, 5));
            }
            return {
              http: r.status,
              status: data.build?.status,
              engine: data.build?.engine,
              pages: data.build?.page_count || 0,
              errors: (data.build?.diagnostics || []).filter(
                (d: { severity: string }) => d.severity === 'error'
              ),
              pdfHeader,
              pdfBytes,
            };
          },
          { pid: projectId, eng: engine }
        );

        expect(res.http, `${tpl.id} (${engine}) HTTP status`).toBe(200);
        expect(res.status, `${tpl.id} (${engine}) build status`).toBe('succeeded');
        expect(res.errors, `${tpl.id} (${engine}) error diagnostics`).toEqual([]);
        expect(res.pages, `${tpl.id} (${engine}) page count`).toBeGreaterThanOrEqual(1);
        expect(res.pdfHeader, `${tpl.id} (${engine}) PDF magic bytes`).toBe('%PDF-');
        expect(res.pdfBytes, `${tpl.id} (${engine}) PDF size`).toBeGreaterThan(500);
      }
    }
  });
});
