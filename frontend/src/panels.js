import { t } from './i18n.js';

export const SYMBOL_GROUPS = [
  {
    name: 'Greek',
    items: [
      ['α', '\\alpha'], ['β', '\\beta'], ['γ', '\\gamma'], ['δ', '\\delta'], ['ε', '\\epsilon'],
      ['θ', '\\theta'], ['λ', '\\lambda'], ['μ', '\\mu'], ['π', '\\pi'], ['σ', '\\sigma'],
      ['τ', '\\tau'], ['φ', '\\phi'], ['ω', '\\omega'], ['Δ', '\\Delta'], ['Ω', '\\Omega'],
    ],
  },
  {
    name: 'Calculus & Logic',
    items: [
      ['∑', '\\sum_{i=1}^{n} '], ['∏', '\\prod_{i=1}^{n} '], ['∫', '\\int_{a}^{b} '], ['∂', '\\partial '], ['∇', '\\nabla '],
      ['∞', '\\infty'], ['√', '\\sqrt{}'], ['∀', '\\forall '], ['∃', '\\exists '], ['∈', '\\in '],
      ['≤', '\\leq '], ['≥', '\\geq '], ['≠', '\\neq '], ['≈', '\\approx '], ['→', '\\rightarrow '],
    ],
  },
  {
    name: 'Quick Math Templates',
    items: [
      ['a/b', '\\frac{a}{b}'], ['x²', 'x^{2}'], ['xᵢ', 'x_{i}'], ['‖x‖', '\\|x\\|_2'], ['( )', '\\left(  \\right)'],
    ],
  },
];

function escAttr(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderTableBuilderHtml(rows = 3, cols = 3, existingGrid = {}, readOnly = false) {
  let cellsHtml = '';
  for (let r = 0; r < rows; r++) {
    cellsHtml += '<tr>';
    for (let c = 0; c < cols; c++) {
      const placeholder = r === 0 ? `Header ${c + 1}` : `R${r}C${c + 1}`;
      const val = existingGrid[`${r}:${c}`] !== undefined ? existingGrid[`${r}:${c}`] : placeholder;
      cellsHtml += `<td><input type="text" class="tb-cell" data-r="${r}" data-c="${c}" value="${escAttr(val)}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`;
    }
    cellsHtml += '</tr>';
  }
  return `
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${t('tableBuilder')}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${rows}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${cols}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">${t('resizeBtn')}</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${cellsHtml}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center" ${readOnly ? 'disabled' : ''}>${t('insertTable')}</button>
    </div>
  `;
}

export function generateBooktabsLatex(rows, cols, grid) {
  const align = 'l' + 'c'.repeat(Math.max(cols - 1, 0));
  const lines = [
    '\\begin{table}[h]',
    '\\centering',
    '\\caption{Table caption}',
    '\\label{tab:custom}',
    `\\begin{tabular}{${align}}`,
    '\\toprule',
  ];
  for (let r = 0; r < rows; r++) {
    const rowCells = [];
    for (let c = 0; c < cols; c++) {
      rowCells.push(grid[`${r}:${c}`] || '');
    }
    lines.push(`${rowCells.join(' & ')} \\\\`);
    if (r === 0) lines.push('\\midrule');
  }
  lines.push('\\bottomrule', '\\end{tabular}', '\\end{table}', '');
  return lines.join('\n');
}

export function buildBibtexEntry({ type, key, author, title, venue, year }) {
  const cleanKey = (key || 'ref2026').replace(/[^a-zA-Z0-9_:-]/g, '');
  const venueField = type === 'inproceedings' ? 'booktitle' : type === 'book' ? 'publisher' : 'journal';
  return `\n@${type}{${cleanKey},\n  author = {${author}},\n  title  = {${title}},\n  ${venueField} = {${venue}},\n  year   = {${year}}\n}\n`;
}
