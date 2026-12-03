import katex from 'katex';
import 'katex/dist/katex.min.css';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripComment(line) {
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '%') {
      let bs = 0;
      let j = i - 1;
      while (j >= 0 && line[j] === '\\') {
        bs++;
        j--;
      }
      if (bs % 2 === 0) return line.slice(0, i);
    }
  }
  return line;
}

function renderKatexSafe(tex, displayMode, macros = {}) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      macros: { ...macros },
    });
  } catch {
    return `<span style="color:#dc2626;font-family:monospace">${escapeHtml(tex)}</span>`;
  }
}

export function extractMathMacros(filesContentMap) {
  const macros = {};
  const newcmdRe = /\\(?:re)?newcommand\*?\{\\([a-zA-Z]+)\}(?:\[\d+\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g;
  const mathOpRe = /\\DeclareMathOperator\*?\{\\([a-zA-Z]+)\}\{([^{}]+)\}/g;
  for (const [path, text] of Object.entries(filesContentMap || {})) {
    if (!path.toLowerCase().endsWith('.tex') && !path.toLowerCase().endsWith('.sty')) continue;
    let m;
    while ((m = newcmdRe.exec(text)) !== null) {
      macros[`\\${m[1]}`] = m[2];
    }
    while ((m = mathOpRe.exec(text)) !== null) {
      macros[`\\${m[1]}`] = `\\operatorname{${m[2]}}`;
    }
  }
  return macros;
}

export function renderMathSnippetHtml(tex, displayMode, macros = {}) {
  return renderKatexSafe(tex, displayMode, macros);
}

function parseBibFieldsBalanced(body) {
  const fields = {};
  let i = 0;
  const len = body.length;
  while (i < len) {
    while (i < len && /[\s,]/.test(body[i])) i++;
    if (i >= len) break;
    if (body[i] === '%') {
      while (i < len && body[i] !== '\n') i++;
      continue;
    }
    const nameStart = i;
    while (i < len && /[a-zA-Z0-9_-]/.test(body[i])) i++;
    if (i === nameStart) {
      i++;
      continue;
    }
    const fname = body.slice(nameStart, i).toLowerCase();
    while (i < len && /\s/.test(body[i])) i++;
    if (i >= len || body[i] !== '=') {
      while (i < len && body[i] !== ',') i++;
      continue;
    }
    i++; // '='
    while (i < len && /\s/.test(body[i])) i++;
    if (i >= len) break;

    const parts = [];
    while (i < len) {
      while (i < len && /\s/.test(body[i])) i++;
      if (i >= len || body[i] === ',') break;
      if (body[i] === '{') {
        i++;
        const start = i;
        let depth = 1;
        while (i < len && depth > 0) {
          if (body[i] === '\\' && i + 1 < len) {
            i += 2;
            continue;
          }
          if (body[i] === '{') depth++;
          else if (body[i] === '}') {
            depth--;
            if (depth === 0) break;
          }
          i++;
        }
        parts.push(body.slice(start, i));
        if (i < len && body[i] === '}') i++;
      } else if (body[i] === '"') {
        i++;
        const start = i;
        let depth = 0;
        while (i < len) {
          if (body[i] === '\\' && i + 1 < len) {
            i += 2;
            continue;
          }
          if (body[i] === '{') depth++;
          else if (body[i] === '}') depth = Math.max(0, depth - 1);
          else if (body[i] === '"' && depth === 0) break;
          i++;
        }
        parts.push(body.slice(start, i));
        if (i < len && body[i] === '"') i++;
      } else {
        const start = i;
        while (i < len && body[i] !== ',' && body[i] !== '#' && body[i] !== '}') i++;
        const tok = body.slice(start, i).trim();
        if (tok) parts.push(tok);
      }
      while (i < len && /\s/.test(body[i])) i++;
      if (i < len && body[i] === '#') {
        i++;
        continue;
      }
      break;
    }
    if (fname) {
      fields[fname] = parts.join('').replace(/\s+/g, ' ').replace(/[{}]/g, '').trim();
    }
  }
  return fields;
}

export function parseBibEntries(filesContentMap) {
  const entries = [];
  const byKey = new Map();
  const duplicateKeys = new Set();

  for (const [path, text] of Object.entries(filesContentMap)) {
    if (!path.toLowerCase().endsWith('.bib')) continue;
    let i = 0;
    const len = text.length;
    while (i < len) {
      if (text[i] === '%') {
        while (i < len && text[i] !== '\n') i++;
        continue;
      }
      if (text[i] !== '@') {
        i++;
        continue;
      }
      i++; // '@'
      const typeStart = i;
      while (i < len && /[a-zA-Z]/.test(text[i])) i++;
      if (i === typeStart) continue;
      const type = text.slice(typeStart, i).toLowerCase();
      while (i < len && /\s/.test(text[i])) i++;
      if (i >= len || (text[i] !== '{' && text[i] !== '(')) continue;
      const openDelim = text[i];
      const closeDelim = openDelim === '{' ? '}' : ')';
      i++;
      const start = i;
      let depth = 1;
      let inQuotes = false;
      while (i < len && depth > 0) {
        if (text[i] === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (text[i] === '"' && depth === 1) {
          inQuotes = !inQuotes;
          i++;
          continue;
        }
        if (!inQuotes) {
          if (text[i] === openDelim) depth++;
          else if (text[i] === closeDelim) {
            depth--;
            if (depth === 0) break;
          }
        }
        i++;
      }
      const inner = text.slice(start, i);
      if (i < len && text[i] === closeDelim) i++;
      if (type === 'comment' || type === 'preamble' || type === 'string') continue;

      const commaIdx = inner.indexOf(',');
      if (commaIdx < 0) continue;
      const key = inner.slice(0, commaIdx).trim();
      if (!key || /\s/.test(key)) continue;
      const fields = parseBibFieldsBalanced(inner.slice(commaIdx + 1));
      const item = {
        type,
        key,
        file: path,
        author: fields.author || '',
        title: fields.title || '',
        venue: fields.journal || fields.booktitle || fields.publisher || '',
        year: fields.year || '',
      };
      if (byKey.has(key)) duplicateKeys.add(key);
      entries.push(item);
      byKey.set(key, item);
    }
  }
  return { entries, byKey, duplicateKeys: Array.from(duplicateKeys).sort() };
}

function cleanOutlineTitle(raw) {
  return raw
    .replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1')
    .replace(/\\([&%_#$])/g, '$1')
    .replace(/~/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractProjectOutlineAndLabels(filesContentMap, mainFile = null) {
  const outline = [];
  const labels = [];
  const labelRe = /\\label\{([^}]+)\}/g;
  const headingCmds = [
    ['part', '\\part*'],
    ['part', '\\part'],
    ['chapter', '\\chapter*'],
    ['chapter', '\\chapter'],
    ['section', '\\section*'],
    ['section', '\\section'],
    ['subsection', '\\subsection*'],
    ['subsection', '\\subsection'],
    ['subsubsection', '\\subsubsection*'],
    ['subsubsection', '\\subsubsection'],
  ];

  // Collect lines in document \input/\include order starting from mainFile,
  // then append any unreferenced .tex files sorted alphabetically.
  const orderedLines = [];
  const visitedFiles = new Set();
  if (mainFile && typeof filesContentMap[mainFile] === 'string') {
    for (const sl of expandFiles(mainFile, filesContentMap)) {
      orderedLines.push(sl);
      visitedFiles.add(sl.file);
    }
  }
  const remainingFiles = Object.keys(filesContentMap)
    .filter((f) => f.toLowerCase().endsWith('.tex') && !visitedFiles.has(f))
    .sort();
  for (const file of remainingFiles) {
    const lines = String(filesContentMap[file] || '').split('\n');
    for (let i = 0; i < lines.length; i++) {
      orderedLines.push({ file, line: i + 1, text: lines[i] });
    }
  }

  let hasChapter = false;
  const rawHeadings = [];
  for (const sl of orderedLines) {
    const active = stripComment(sl.text);
    for (const [kind, cmd] of headingCmds) {
      const idx = active.indexOf(cmd);
      if (idx < 0) continue;
      // Ensure \section does not match \section* or \sectionfoo
      const afterCmd = active[idx + cmd.length];
      if (afterCmd && /[a-zA-Z*]/.test(afterCmd)) continue;
      const extracted = extractBraced(active.slice(idx), cmd);
      if (extracted !== null) {
        if (kind === 'chapter') hasChapter = true;
        rawHeadings.push({
          file: sl.file,
          line: sl.line,
          kind,
          title: cleanOutlineTitle(extracted),
        });
        break;
      }
    }
    let lm;
    labelRe.lastIndex = 0;
    while ((lm = labelRe.exec(active)) !== null) {
      labels.push({ key: lm[1].trim(), file: sl.file, line: sl.line });
    }
  }

  const levelMap = hasChapter
    ? { part: 1, chapter: 1, section: 2, subsection: 3, subsubsection: 3 }
    : { part: 1, chapter: 1, section: 1, subsection: 2, subsubsection: 3 };
  for (const h of rawHeadings) {
    outline.push({
      file: h.file,
      line: h.line,
      level: levelMap[h.kind] || 1,
      title: h.title,
    });
  }
  return { outline, labels };
}

function extractBraced(str, cmd) {
  const idx = str.indexOf(cmd);
  if (idx < 0) return null;
  let rest = str.slice(idx + cmd.length).trimStart();
  if (rest.startsWith('[')) {
    const close = rest.indexOf(']');
    if (close >= 0) rest = rest.slice(close + 1).trimStart();
  }
  if (!rest.startsWith('{')) return null;
  let depth = 0;
  let out = '';
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (ch === '{') {
      depth++;
      if (depth > 1) out += ch;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return out;
      out += ch;
    } else {
      out += ch;
    }
  }
  return null;
}

function expandFiles(filePath, filesContentMap, stack = new Set()) {
  const text = filesContentMap[filePath];
  if (typeof text !== 'string') return [];
  const out = [];
  const lines = text.split('\n');
  const inputRe = /\\(?:input|include)\{([^}]+)\}/;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const active = stripComment(raw);
    const m = active.match(inputRe);
    if (m) {
      const target = m[1].trim().replace(/\\/g, '/').replace(/^\.\//, '');
      const resolved =
        filesContentMap[target] !== undefined
          ? target
          : filesContentMap[`${target}.tex`] !== undefined
            ? `${target}.tex`
            : null;
      if (resolved && !stack.has(resolved)) {
        stack.add(resolved);
        out.push(...expandFiles(resolved, filesContentMap, stack));
        stack.delete(resolved);
        continue;
      }
    }
    out.push({ file: filePath, line: i + 1, text: raw });
  }
  return out;
}

/**
 * Renders live academic LaTeX preview with KaTeX math, multi-file \input resolution,
 * live images, cross-references, BibTeX bibliography, and source-line anchors for click-to-jump.
 */
export function renderInstantLatexHtml({
  mainFile,
  filesContentMap,
  fileEntries,
  projectId,
}) {
  const expanded = expandFiles(mainFile, filesContentMap);
  if (expanded.length === 0) {
    return `<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${escapeHtml(mainFile)}</code> to see live preview.</p></div>`;
  }

  const { byKey: bibMap } = parseBibEntries(filesContentMap);
  const mathMacros = extractMathMacros(filesContentMap);
  const fileByPath = new Map(fileEntries.map((f) => [f.path, f]));

  // Pass 1: Preamble metadata & label numbers
  let title = '';
  let author = '';
  let date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const labelNums = new Map();
  const hasChapters = expanded.some((sl) => /\\chapter\*?\{/.test(stripComment(sl.text)));
  let chapN = 0, secN = 0, subN = 0, subsubN = 0, eqN = 0, tabN = 0, figN = 0;
  let anchor = '1';
  let inDoc = false;

  for (const sl of expanded) {
    const t = stripComment(sl.text).trim();
    if (t.includes('\\begin{document}')) { inDoc = true; continue; }
    if (t.includes('\\end{document}')) break;
    if (!inDoc) {
      const ti = extractBraced(t, '\\title');
      if (ti !== null) title = ti;
      const au = extractBraced(t, '\\author');
      if (au !== null) author = au;
      const da = extractBraced(t, '\\date');
      if (da !== null) date = da.replace(/\\today/g, date);
      continue;
    }
    if (hasChapters && t.includes('\\chapter{')) {
      chapN++; secN = 0; subN = 0; subsubN = 0; anchor = `${chapN}`;
    } else if (t.includes('\\section{') || (!hasChapters && t.includes('\\chapter{'))) {
      secN++; subN = 0; subsubN = 0; anchor = hasChapters ? `${chapN}.${secN}` : `${secN}`;
    } else if (t.includes('\\subsection{')) {
      subN++; subsubN = 0; anchor = hasChapters ? `${chapN}.${secN}.${subN}` : `${secN}.${subN}`;
    } else if (t.includes('\\subsubsection{')) {
      subsubN++; anchor = hasChapters ? `${chapN}.${secN}.${subN}.${subsubN}` : `${secN}.${subN}.${subsubN}`;
    } else if (t.includes('\\begin{equation}') || t.includes('\\begin{align}')) {
      eqN++; anchor = `${eqN}`;
    } else if (t.includes('\\begin{table}')) {
      tabN++; anchor = `${tabN}`;
    } else if (t.includes('\\begin{figure}')) {
      figN++; anchor = `${figN}`;
    }
    for (const m of t.matchAll(/\\label\{([^}]+)\}/g)) {
      labelNums.set(m[1].trim(), anchor);
    }
  }

  const citedOrder = [];
  const citedSet = new Set();
  const footnotes = [];

  function sanitizeHref(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (/^(https?:\/\/|mailto:|#)/i.test(trimmed)) return trimmed;
    return '#';
  }

  function formatInline(raw) {
    // Protect inline math $...$ before HTML escaping
    const mathSlots = [];
    let s = raw.replace(/\$([^$]+)\$/g, (_, expr) => {
      const idx = mathSlots.length;
      mathSlots.push(renderKatexSafe(expr, false, mathMacros));
      return `@@MATH${idx}@@`;
    });

    s = escapeHtml(s);
    s = s
      .replace(/\\today\b/g, escapeHtml(date))
      .replace(/\\\\/g, '<br/>')
      .replace(/\\quad\b/g, '&emsp;')
      .replace(/\\qquad\b/g, '&emsp;&emsp;')
      .replace(/\\noindent\b/g, '')
      .replace(/~/g, '&nbsp;')
      .replace(/\\%/g, '%')
      .replace(/\\&amp;/g, '&amp;')
      .replace(/\\\$/g, '$')
      .replace(/\\_/g, '_')
      .replace(/\\#/g, '#')
      .replace(/---/g, '&mdash;')
      .replace(/--/g, '&ndash;');

    // Footnotes
    s = s.replace(/\\footnote\{([^{}]*)\}/g, (_, body) => {
      const n = footnotes.length + 1;
      footnotes.push(body);
      return `<sup class="paper-fn-ref" title="${body.replace(/"/g, '&quot;')}">[${n}]</sup>`;
    });

    // Resolve citations
    s = s.replace(/\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}/g, (_, keyStr) => {
      const keys = keyStr.split(',').map((k) => k.trim()).filter(Boolean);
      const nums = keys.map((k) => {
        if (!citedSet.has(k)) {
          citedSet.add(k);
          citedOrder.push(k);
        }
        return citedOrder.indexOf(k) + 1;
      });
      return `<span style="color:#0f766e;font-weight:600">[${nums.join(', ')}]</span>`;
    });

    // Resolve references
    s = s.replace(/\\eqref\{([^}]+)\}/g, (_, k) => {
      const num = labelNums.get(k.trim());
      return `<span style="color:#1d4ed8">(${num ?? '??'})</span>`;
    });
    s = s.replace(/\\ref\{([^}]+)\}/g, (_, k) => {
      const num = labelNums.get(k.trim());
      return `<span style="color:#1d4ed8">${num ?? '??'}</span>`;
    });

    // Inline formatting commands (loop for nesting)
    for (let pass = 0; pass < 3; pass++) {
      s = s
        .replace(/\\textbf\{([^{}]*)\}/g, '<strong>$1</strong>')
        .replace(/\\textit\{([^{}]*)\}/g, '<em>$1</em>')
        .replace(/\\emph\{([^{}]*)\}/g, '<em>$1</em>')
        .replace(/\\texttt\{([^{}]*)\}/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>')
        .replace(/\\underline\{([^{}]*)\}/g, '<u>$1</u>')
        .replace(/\\textsc\{([^{}]*)\}/g, '<span style="font-variant:small-caps">$1</span>')
        .replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g, (_, u, label) => `<a href="${sanitizeHref(u)}" target="_blank" rel="noopener noreferrer">${label}</a>`)
        .replace(/\\url\{([^}]*)\}/g, (_, u) => `<a href="${sanitizeHref(u)}" target="_blank" rel="noopener noreferrer">${u}</a>`)
        .replace(/\\label\{[^}]*\}/g, '');
    }

    s = s.replace(/@@MATH(\d+)@@/g, (_, idx) => mathSlots[Number(idx)] || '');
    return s;
  }

  // Pass 2: Build HTML body
  const parts = [];
  let inBody = false;
  let paraLines = [];
  let paraOrigin = null;
  let chap = 0, sec = 0, sub = 0, subsub = 0, eq = 0, tab = 0, fig = 0, alg = 0;

  const flushPara = () => {
    if (paraLines.length > 0 && paraOrigin) {
      parts.push(
        `<p data-src-file="${escapeHtml(paraOrigin.file)}" data-src-line="${paraOrigin.line}">${formatInline(paraLines.join(' '))}</p>`
      );
      paraLines = [];
      paraOrigin = null;
    }
  };

  for (let i = 0; i < expanded.length; i++) {
    const sl = expanded[i];
    const t = stripComment(sl.text).trim();
    const attr = `data-src-file="${escapeHtml(sl.file)}" data-src-line="${sl.line}"`;

    if (t.includes('\\begin{document}')) { inBody = true; continue; }
    if (t.includes('\\end{document}')) { flushPara(); break; }
    if (!inBody) continue;

    if (!t) { flushPara(); continue; }

    if (t.includes('\\maketitle')) {
      flushPara();
      if (title) {
        parts.push(
          `<div class="paper-title-block" ${attr}>
            <h1>${formatInline(title)}</h1>
            ${author ? `<div class="paper-author">${formatInline(author)}</div>` : ''}
            ${date ? `<div class="paper-date">${formatInline(date)}</div>` : ''}
          </div>`
        );
      }
      continue;
    }

    // Abstract
    if (t.includes('\\begin{abstract}')) {
      flushPara();
      const buf = [];
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes('\\end{abstract}')) {
        const l = stripComment(expanded[i].text).trim();
        if (l) buf.push(l);
        i++;
      }
      parts.push(
        `<div class="paper-abstract" ${attr}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${formatInline(buf.join(' '))}</div>
        </div>`
      );
      continue;
    }

    // Verbatim / lstlisting / minted
    if (t.includes('\\begin{verbatim}') || t.includes('\\begin{lstlisting}') || t.includes('\\begin{minted}')) {
      flushPara();
      const endTag = t.includes('lstlisting')
        ? '\\end{lstlisting}'
        : t.includes('minted')
          ? '\\end{minted}'
          : '\\end{verbatim}';
      const code = [];
      i++;
      while (i < expanded.length && !expanded[i].text.includes(endTag)) {
        code.push(expanded[i].text);
        i++;
      }
      parts.push(`<pre class="paper-verbatim" ${attr}><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    // Algorithm / Algorithmic pseudocode box (NeurIPS / ICML / IEEE style)
    if (t.includes('\\begin{algorithm}') || t.includes('\\begin{algorithmic}')) {
      flushPara();
      const isOuter = t.includes('\\begin{algorithm}');
      const endTag = isOuter ? '\\end{algorithm}' : '\\end{algorithmic}';
      alg++;
      let caption = '';
      const steps = [];
      let lineNum = 0;
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes(endTag)) {
        const l = stripComment(expanded[i].text).trim();
        const cap = extractBraced(l, '\\caption');
        if (cap !== null) {
          caption = cap;
        } else if (
          l &&
          !l.startsWith('\\label{') &&
          !l.startsWith('\\begin{algorithmic}') &&
          !l.startsWith('\\end{algorithmic}')
        ) {
          if (/^\\Require\b/i.test(l)) {
            steps.push(`<div class="alg-io"><strong>Require:</strong> ${formatInline(l.replace(/^\\Require\s*/i, ''))}</div>`);
          } else if (/^\\Ensure\b/i.test(l)) {
            steps.push(`<div class="alg-io"><strong>Ensure:</strong> ${formatInline(l.replace(/^\\Ensure\s*/i, ''))}</div>`);
          } else {
            lineNum++;
            const command = l.match(/^\\(State|For|EndFor|While|EndWhile|If|ElsIf|Else|EndIf|Return)\b/i)?.[0];
            let rendered;
            if (command) {
              const keyword = command.slice(1).toLowerCase()
                .replace(/^end/, 'end ').replace(/^elsif$/, 'else if');
              const tail = l.slice(command.length).trimStart();
              const condition = /^(for|while|if|else if)$/.test(keyword) && tail.startsWith('{')
                ? extractBraced(l, command)
                : null;
              if (keyword === 'state') {
                rendered = formatInline(tail);
              } else if (condition !== null) {
                const joiner = keyword === 'for' || keyword === 'while' ? 'do' : 'then';
                const remainder = tail.slice(condition.length + 2);
                rendered = `<strong>${keyword}</strong> ${formatInline(condition)} <strong>${joiner}</strong>${formatInline(remainder)}`;
              } else {
                rendered = `<strong>${keyword}</strong> ${formatInline(tail)}`;
              }
            } else {
              rendered = formatInline(l);
            }
            steps.push(
              `<div class="alg-line"><span class="alg-ln">${lineNum}:</span><span>${rendered}</span></div>`
            );
          }
        }
        i++;
      }
      parts.push(
        `<div class="paper-algorithm" ${attr}>
          <div class="paper-algorithm-head"><strong>Algorithm ${alg}</strong>${caption ? ` — ${formatInline(caption)}` : ''}</div>
          <div class="paper-algorithm-body">${steps.join('')}</div>
        </div>`
      );
      continue;
    }

    // Callout / tcolorbox
    if (t.includes('\\begin{tcolorbox}')) {
      flushPara();
      const buf = [];
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes('\\end{tcolorbox}')) {
        const l = stripComment(expanded[i].text).trim();
        if (l) buf.push(l);
        i++;
      }
      parts.push(`<div class="paper-callout" ${attr}>${formatInline(buf.join(' '))}</div>`);
      continue;
    }

    // Display Math
    if (
      t.includes('\\begin{equation}') ||
      t.includes('\\begin{equation*}') ||
      t.includes('\\begin{align}') ||
      t.includes('\\begin{align*}') ||
      t.startsWith('\\[') ||
      t.startsWith('$$')
    ) {
      flushPara();
      const numbered = t.includes('\\begin{equation}') || t.includes('\\begin{align}');
      const isAlign = t.includes('\\begin{align');
      const endTag = t.includes('\\begin{equation*}')
        ? '\\end{equation*}'
        : t.includes('\\begin{equation}')
          ? '\\end{equation}'
          : t.includes('\\begin{align*}')
            ? '\\end{align*}'
            : t.includes('\\begin{align}')
              ? '\\end{align}'
              : t.startsWith('\\[')
                ? '\\]'
                : '$$';
      let expr = '';
      if ((endTag === '$$' && t.length > 2 && t.slice(2).includes('$$')) || (endTag === '\\]' && t.includes('\\]'))) {
        expr = t.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g, '');
      } else {
        const buf = [];
        i++;
        while (i < expanded.length && !stripComment(expanded[i].text).includes(endTag)) {
          const l = stripComment(expanded[i].text).trim();
          if (l && !l.startsWith('\\label{')) buf.push(l);
          i++;
        }
        expr = isAlign ? `\\begin{aligned}${buf.join('\n')}\\end{aligned}` : buf.join('\n');
      }
      const numHtml = numbered ? `<span class="paper-eq-num">(${++eq})</span>` : '';
      parts.push(
        `<div class="paper-eq-row" ${attr}><div class="paper-eq-body">${renderKatexSafe(expr, true, mathMacros)}</div>${numHtml}</div>`
      );
      continue;
    }

    // Lists
    if (t.includes('\\begin{itemize}') || t.includes('\\begin{enumerate}')) {
      flushPara();
      const tag = t.includes('enumerate') ? 'ol' : 'ul';
      const endTag = tag === 'ol' ? '\\end{enumerate}' : '\\end{itemize}';
      const items = [];
      let cur = null;
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes(endTag)) {
        const slItem = expanded[i];
        const l = stripComment(slItem.text).trim();
        if (l.startsWith('\\item')) {
          if (cur) items.push(cur);
          cur = {
            file: slItem.file,
            line: slItem.line,
            text: l.replace(/^\\item(?:\[[^\]]*\])?\s*/, ''),
          };
        } else if (l && cur) {
          cur.text += ' ' + l;
        }
        i++;
      }
      if (cur) items.push(cur);
      const liHtml = items
        .map((it) => `<li data-src-file="${escapeHtml(it.file)}" data-src-line="${it.line}">${formatInline(it.text)}</li>`)
        .join('');
      parts.push(`<${tag}>${liHtml}</${tag}>`);
      continue;
    }

    // Quote
    if (t.includes('\\begin{quote}')) {
      flushPara();
      const buf = [];
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes('\\end{quote}')) {
        const l = stripComment(expanded[i].text).trim();
        if (l) buf.push(l);
        i++;
      }
      parts.push(`<blockquote class="paper-quote" ${attr}>${formatInline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // AMS Theorem / Lemma / Proposition / Corollary / Definition / Remark / Example / Proof
    const thmMatch = t.match(/\\begin\{(theorem|lemma|proposition|corollary|definition|remark|example|proof)\}(?:\[([^\]]+)\])?/);
    if (thmMatch) {
      flushPara();
      const env = thmMatch[1];
      const optTitle = thmMatch[2] ? ` (${formatInline(thmMatch[2])})` : '';
      const endTag = `\\end{${env}}`;
      const buf = [];
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes(endTag)) {
        const l = stripComment(expanded[i].text).trim();
        if (l && !l.startsWith('\\label{')) buf.push(l);
        i++;
      }
      const labelTitle = env[0].toUpperCase() + env.slice(1);
      if (env === 'proof') {
        parts.push(
          `<div class="paper-proof" ${attr}><em>${labelTitle}${optTitle}.</em> ${formatInline(buf.join(' '))}<span class="paper-qed">&#9633;</span><div style="clear:both"></div></div>`
        );
      } else {
        parts.push(
          `<div class="paper-theorem" ${attr}><span class="paper-theorem-head">${labelTitle}${optTitle}.</span>${formatInline(buf.join(' '))}</div>`
        );
      }
      continue;
    }

    // Table / tabular / tabularx
    if (t.includes('\\begin{table}') || t.includes('\\begin{tabular}') || t.includes('\\begin{tabularx}')) {
      flushPara();
      const isTable = t.includes('\\begin{table}');
      const endTag = isTable ? '\\end{table}' : t.includes('\\begin{tabularx}') ? '\\end{tabularx}' : '\\end{tabular}';
      if (isTable) tab++;
      let caption = '';
      const rows = [];
      let inTabular = t.includes('\\begin{tabular}') || t.includes('\\begin{tabularx}');
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes(endTag)) {
        const l = stripComment(expanded[i].text).trim();
        const cap = extractBraced(l, '\\caption');
        if (cap !== null) caption = cap;
        if (l.includes('\\begin{tabular}') || l.includes('\\begin{tabularx}')) { inTabular = true; i++; continue; }
        if (l.includes('\\end{tabular}') || l.includes('\\end{tabularx}')) { inTabular = false; i++; continue; }
        if (inTabular && l && !/^\\(?:toprule|midrule|bottomrule|hline)/.test(l)) {
          const cleanRow = l.replace(/\\\\\s*$/, '').trim();
          if (cleanRow) {
            rows.push(cleanRow.split('&').map((c) => c.trim()));
          }
        }
        i++;
      }
      const rowsHtml = rows
        .map((r, rIdx) => `<tr>${r.map((c) => (rIdx === 0 ? `<th>${formatInline(c)}</th>` : `<td>${formatInline(c)}</td>`)).join('')}</tr>`)
        .join('');
      parts.push(
        `<div class="paper-table-wrap" ${attr}>
          ${caption ? `<div class="paper-caption"><strong>Table ${Math.max(tab, 1)}:</strong> ${formatInline(caption)}</div>` : ''}
          <table class="paper-table">${rowsHtml}</table>
        </div>`
      );
      continue;
    }

    // Figure
    if (t.includes('\\begin{figure}')) {
      flushPara();
      fig++;
      let caption = '';
      let imgPath = '';
      i++;
      while (i < expanded.length && !stripComment(expanded[i].text).includes('\\end{figure}')) {
        const l = stripComment(expanded[i].text).trim();
        const cap = extractBraced(l, '\\caption');
        if (cap !== null) caption = cap;
        const im = l.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);
        if (im) imgPath = im[1].trim();
        i++;
      }
      const resolvedFile = resolveProjectImage(imgPath, fileByPath);
      const mediaHtml = resolvedFile
        ? `<img src="/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(resolvedFile.id)}/raw" alt="${escapeHtml(caption || imgPath)}" />`
        : `<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${escapeHtml(imgPath)}</code></div>`;
      parts.push(
        `<figure class="paper-figure" ${attr}>
          ${mediaHtml}
          ${caption ? `<figcaption class="paper-caption"><strong>Figure ${fig}:</strong> ${formatInline(caption)}</figcaption>` : ''}
        </figure>`
      );
      continue;
    }

    // Headings
    const chStar = extractBraced(t, '\\chapter*');
    if (chStar !== null) {
      flushPara();
      parts.push(`<h2 ${attr}>${formatInline(chStar)}</h2>`);
      continue;
    }
    const ch = extractBraced(t, '\\chapter');
    if (ch !== null) {
      flushPara();
      chap++; sec = 0; sub = 0; subsub = 0;
      parts.push(`<h2 ${attr}>Chapter ${chap}. ${formatInline(ch)}</h2>`);
      continue;
    }
    const h1Star = extractBraced(t, '\\section*');
    if (h1Star !== null) {
      flushPara();
      parts.push(hasChapters ? `<h3 ${attr}>${formatInline(h1Star)}</h3>` : `<h2 ${attr}>${formatInline(h1Star)}</h2>`);
      continue;
    }
    const h1 = extractBraced(t, '\\section');
    if (h1 !== null) {
      flushPara();
      sec++; sub = 0; subsub = 0;
      if (hasChapters) {
        parts.push(`<h3 ${attr}>${chap}.${sec} ${formatInline(h1)}</h3>`);
      } else {
        parts.push(`<h2 ${attr}>${sec}. ${formatInline(h1)}</h2>`);
      }
      continue;
    }
    const h2Star = extractBraced(t, '\\subsection*');
    if (h2Star !== null) {
      flushPara();
      parts.push(hasChapters ? `<h4 ${attr}>${formatInline(h2Star)}</h4>` : `<h3 ${attr}>${formatInline(h2Star)}</h3>`);
      continue;
    }
    const h2 = extractBraced(t, '\\subsection');
    if (h2 !== null) {
      flushPara();
      sub++; subsub = 0;
      if (hasChapters) {
        parts.push(`<h4 ${attr}>${chap}.${sec}.${sub} ${formatInline(h2)}</h4>`);
      } else {
        parts.push(`<h3 ${attr}>${sec}.${sub} ${formatInline(h2)}</h3>`);
      }
      continue;
    }
    const h3 = extractBraced(t, '\\subsubsection*') ?? extractBraced(t, '\\subsubsection');
    if (h3 !== null) {
      flushPara();
      const prefix = t.includes('\\subsubsection*')
        ? ''
        : hasChapters
          ? `${chap}.${sec}.${sub}.${++subsub} `
          : `${sec}.${sub}.${++subsub} `;
      parts.push(`<h4 ${attr}>${prefix}${formatInline(h3)}</h4>`);
      continue;
    }

    if (/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(t)) {
      continue;
    }

    if (!paraOrigin) paraOrigin = { file: sl.file, line: sl.line };
    paraLines.push(t);
  }
  flushPara();

  // Render Footnotes if any
  if (footnotes.length > 0) {
    const fnHtml = footnotes
      .map((fn, idx) => `<div class="paper-fn-item"><strong>[${idx + 1}]</strong> ${fn}</div>`)
      .join('');
    parts.push(`<div class="paper-footnotes">${fnHtml}</div>`);
  }

  // Render References if citations exist
  if (citedOrder.length > 0) {
    const refs = citedOrder
      .map((key, idx) => {
        const b = bibMap.get(key);
        if (!b) return `<li>[${idx + 1}] <em>Undefined citation: ${escapeHtml(key)}</em></li>`;
        const bits = [b.author, b.title ? `&ldquo;${escapeHtml(b.title)}&rdquo;` : '', b.venue, b.year ? `(${escapeHtml(b.year)})` : ''].filter(Boolean);
        return `<li style="margin-bottom:5px"><strong>[${idx + 1}]</strong> ${bits.join(', ')}</li>`;
      })
      .join('');
    parts.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${refs}</ul>`);
  }

  return `<div class="paper-sheet">${parts.join('\n')}</div>`;
}

function resolveProjectImage(rawPath, fileByPath) {
  if (!rawPath) return null;
  const norm = rawPath.replace(/\\/g, '/');
  if (fileByPath.has(norm)) return fileByPath.get(norm);
  for (const ext of ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif']) {
    if (fileByPath.has(`${norm}.${ext}`)) return fileByPath.get(`${norm}.${ext}`);
  }
  return null;
}
