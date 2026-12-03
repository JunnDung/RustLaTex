import { Compartment, EditorState } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightActiveLine,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
} from '@codemirror/view';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import {
  StreamLanguage,
  HighlightStyle,
  syntaxHighlighting,
  bracketMatching,
  foldGutter,
  indentOnInput,
} from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { autocompletion, snippetCompletion } from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import { yCollab, yUndoManagerKeymap } from 'y-codemirror.next';

// ---------------- Base64 helpers for Yjs binary updates ----------------

export function uint8ToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToUint8(b64) {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

// ---------------- Lightweight LaTeX Syntax Highlighter ----------------

const latexStreamMode = StreamLanguage.define({
  startState() {
    return { inMath: false };
  },
  token(stream, state) {
    if (stream.peek() === '%') {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('$$')) {
      state.inMath = !state.inMath;
      return 'string';
    }
    if (stream.peek() === '$') {
      stream.next();
      state.inMath = !state.inMath;
      return 'string';
    }
    if (stream.match(/\\(?:begin|end)\{[^}]*\}/)) {
      return 'keyword';
    }
    if (stream.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)) {
      return 'heading';
    }
    if (stream.match(/\\[a-zA-Z@]+\*?/) || stream.match(/\\[^a-zA-Z\s]/)) {
      return state.inMath ? 'string' : 'tagName';
    }
    if (stream.peek() === '{' || stream.peek() === '}' || stream.peek() === '[' || stream.peek() === ']') {
      stream.next();
      return 'bracket';
    }
    stream.next();
    return state.inMath ? 'string' : null;
  },
});

const latexHighlightStyle = HighlightStyle.define([
  { tag: tags.comment, class: 'tok-tex-comment' },
  { tag: tags.keyword, class: 'tok-tex-env' },
  { tag: tags.heading, class: 'tok-tex-section' },
  { tag: tags.tagName, class: 'tok-tex-cmd' },
  { tag: tags.string, class: 'tok-tex-math' },
  { tag: tags.bracket, class: 'tok-tex-brace' },
]);

// ---------------- Rich LaTeX Snippets & Project-Wide Autocomplete ----------------

const LATEX_SNIPPETS = [
  snippetCompletion('\\section{${Title}}\n\\label{sec:${label}}\n${}', { label: '\\section', detail: 'Numbered section', type: 'keyword' }),
  snippetCompletion('\\subsection{${Title}}\n${}', { label: '\\subsection', detail: 'Numbered subsection', type: 'keyword' }),
  snippetCompletion('\\subsubsection{${Title}}\n${}', { label: '\\subsubsection', detail: 'Sub-subsection', type: 'keyword' }),
  snippetCompletion('\\begin{equation}\n\\label{eq:${label}}\n  ${E = mc^2}\n\\end{equation}', { label: '\\begin{equation}', detail: 'Numbered equation', type: 'keyword' }),
  snippetCompletion('\\begin{align}\n  ${a} &= ${b} \\\\\n  ${c} &= ${d}\n\\end{align}', { label: '\\begin{align}', detail: 'Aligned equations', type: 'keyword' }),
  snippetCompletion('\\begin{itemize}\n  \\item ${First item}\n  \\item ${Second item}\n\\end{itemize}', { label: '\\begin{itemize}', detail: 'Bulleted list', type: 'keyword' }),
  snippetCompletion('\\begin{enumerate}\n  \\item ${First item}\n  \\item ${Second item}\n\\end{enumerate}', { label: '\\begin{enumerate}', detail: 'Numbered list', type: 'keyword' }),
  snippetCompletion('\\begin{figure}[h]\n\\centering\n\\includegraphics[width=0.8\\linewidth]{${image}}\n\\caption{${Caption}}\n\\label{fig:${label}}\n\\end{figure}', { label: '\\begin{figure}', detail: 'Figure with caption', type: 'keyword' }),
  snippetCompletion('\\begin{table}[h]\n\\centering\n\\caption{${Caption}}\n\\label{tab:${label}}\n\\begin{tabular}{lcc}\n\\toprule\n${Col 1} & ${Col 2} & ${Col 3} \\\\\n\\midrule\n${A} & ${1} & ${2} \\\\\n\\bottomrule\n\\end{tabular}\n\\end{table}', { label: '\\begin{table}', detail: 'Booktabs table', type: 'keyword' }),
  snippetCompletion('\\begin{abstract}\n${Summary text}\n\\end{abstract}', { label: '\\begin{abstract}', detail: 'Abstract block', type: 'keyword' }),
  snippetCompletion('\\begin{verbatim}\n${code}\n\\end{verbatim}', { label: '\\begin{verbatim}', detail: 'Code / verbatim', type: 'keyword' }),
  snippetCompletion('\\begin{quote}\n${Quoted text}\n\\end{quote}', { label: '\\begin{quote}', detail: 'Block quote', type: 'keyword' }),
  snippetCompletion('\\textbf{${text}}', { label: '\\textbf', detail: 'Bold text', type: 'function' }),
  snippetCompletion('\\textit{${text}}', { label: '\\textit', detail: 'Italic text', type: 'function' }),
  snippetCompletion('\\texttt{${code}}', { label: '\\texttt', detail: 'Monospace text', type: 'function' }),
  snippetCompletion('\\emph{${text}}', { label: '\\emph', detail: 'Emphasized text', type: 'function' }),
  snippetCompletion('\\underline{${text}}', { label: '\\underline', detail: 'Underlined text', type: 'function' }),
  snippetCompletion('\\href{${https://}}{${label}}', { label: '\\href', detail: 'Hyperlink', type: 'function' }),
  snippetCompletion('\\frac{${num}}{${den}}', { label: '\\frac', detail: 'Fraction', type: 'function' }),
  snippetCompletion('\\sqrt{${x}}', { label: '\\sqrt', detail: 'Square root', type: 'function' }),
  snippetCompletion('\\sum_{${i=1}}^{${n}} ${}', { label: '\\sum', detail: 'Summation', type: 'function' }),
  snippetCompletion('\\int_{${a}}^{${b}} ${} \\, dx', { label: '\\int', detail: 'Integral', type: 'function' }),
  snippetCompletion('\\lim_{${x \\to \\infty}} ${}', { label: '\\lim', detail: 'Limit', type: 'function' }),
  snippetCompletion('\\cite{${key}}', { label: '\\cite', detail: 'Citation from .bib', type: 'function' }),
  snippetCompletion('\\ref{${label}}', { label: '\\ref', detail: 'Cross-reference', type: 'function' }),
  snippetCompletion('\\eqref{${eq:label}}', { label: '\\eqref', detail: 'Equation reference', type: 'function' }),
  snippetCompletion('\\label{${key}}', { label: '\\label', detail: 'Define anchor label', type: 'function' }),
  snippetCompletion('\\input{${sections/file}}', { label: '\\input', detail: 'Include .tex file', type: 'function' }),
  snippetCompletion('\\includegraphics[width=0.8\\linewidth]{${file}}', { label: '\\includegraphics', detail: 'Insert image', type: 'function' }),
  snippetCompletion('\\usepackage{${package}}', { label: '\\usepackage', detail: 'Import LaTeX package', type: 'keyword' }),
  snippetCompletion('\\newcommand{\\${cmd}}[1]{${definition}}', { label: '\\newcommand', detail: 'Custom macro', type: 'keyword' }),
  snippetCompletion('\\alpha', { label: '\\alpha', detail: 'α', type: 'constant' }),
  snippetCompletion('\\beta', { label: '\\beta', detail: 'β', type: 'constant' }),
  snippetCompletion('\\gamma', { label: '\\gamma', detail: 'γ', type: 'constant' }),
  snippetCompletion('\\delta', { label: '\\delta', detail: 'δ', type: 'constant' }),
  snippetCompletion('\\epsilon', { label: '\\epsilon', detail: 'ε', type: 'constant' }),
  snippetCompletion('\\theta', { label: '\\theta', detail: 'θ', type: 'constant' }),
  snippetCompletion('\\lambda', { label: '\\lambda', detail: 'λ', type: 'constant' }),
  snippetCompletion('\\mu', { label: '\\mu', detail: 'μ', type: 'constant' }),
  snippetCompletion('\\pi', { label: '\\pi', detail: 'π', type: 'constant' }),
  snippetCompletion('\\sigma', { label: '\\sigma', detail: 'σ', type: 'constant' }),
  snippetCompletion('\\omega', { label: '\\omega', detail: 'ω', type: 'constant' }),
  snippetCompletion('\\infty', { label: '\\infty', detail: '∞', type: 'constant' }),
  snippetCompletion('\\partial', { label: '\\partial', detail: '∂', type: 'constant' }),
  snippetCompletion('\\nabla', { label: '\\nabla', detail: '∇', type: 'constant' }),
  snippetCompletion('\\forall', { label: '\\forall', detail: '∀', type: 'constant' }),
  snippetCompletion('\\exists', { label: '\\exists', detail: '∃', type: 'constant' }),
  snippetCompletion('\\in', { label: '\\in', detail: '∈', type: 'constant' }),
  snippetCompletion('\\subset', { label: '\\subset', detail: '⊂', type: 'constant' }),
  snippetCompletion('\\leq', { label: '\\leq', detail: '≤', type: 'constant' }),
  snippetCompletion('\\geq', { label: '\\geq', detail: '≥', type: 'constant' }),
  snippetCompletion('\\neq', { label: '\\neq', detail: '≠', type: 'constant' }),
  snippetCompletion('\\approx', { label: '\\approx', detail: '≈', type: 'constant' }),
  snippetCompletion('\\rightarrow', { label: '\\rightarrow', detail: '→', type: 'constant' }),
  snippetCompletion('\\Rightarrow', { label: '\\Rightarrow', detail: '⇒', type: 'constant' }),
];

function createLatexCompleter(getProjectMeta) {
  return (context) => {
    const meta = getProjectMeta();

    // 1. Inside \cite{...}
    const citeMatch = context.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);
    if (citeMatch) {
      const lastComma = citeMatch.text.lastIndexOf(',');
      const braceIdx = citeMatch.text.lastIndexOf('{');
      const startOffset = Math.max(lastComma, braceIdx) + 1;
      const from = citeMatch.from + startOffset;
      const options = meta.citations.map((c) => ({
        label: c.key,
        detail: `${c.author || ''} (${c.year || ''})`.trim(),
        info: c.title,
        type: 'variable',
      }));
      if (options.length > 0) {
        return { from, options, validFor: /^[^,}]*$/ };
      }
    }

    // 2. Inside \ref{...} or \eqref{...}
    const refMatch = context.matchBefore(/\\(?:eq)?ref\{[^}]*$/);
    if (refMatch) {
      const from = refMatch.from + refMatch.text.lastIndexOf('{') + 1;
      const options = meta.labels.map((l) => ({
        label: l.key,
        detail: `${l.file}:${l.line}`,
        type: 'variable',
      }));
      if (options.length > 0) {
        return { from, options, validFor: /^[^}]*$/ };
      }
    }

    // 3. Inside \input{...} or \include{...}
    const inputMatch = context.matchBefore(/\\(?:input|include)\{[^}]*$/);
    if (inputMatch) {
      const from = inputMatch.from + inputMatch.text.lastIndexOf('{') + 1;
      const options = meta.texFiles.map((p) => ({
        label: p.replace(/\.tex$/i, ''),
        detail: p,
        type: 'text',
      }));
      if (options.length > 0) {
        return { from, options, validFor: /^[^}]*$/ };
      }
    }

    // 4. Inside \includegraphics{...}
    const imgMatch = context.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);
    if (imgMatch) {
      const from = imgMatch.from + imgMatch.text.lastIndexOf('{') + 1;
      const options = meta.imageFiles.map((p) => ({
        label: p,
        detail: 'image asset',
        type: 'text',
      }));
      if (options.length > 0) {
        return { from, options, validFor: /^[^}]*$/ };
      }
    }

    // 5. LaTeX commands starting with \
    const cmdMatch = context.matchBefore(/\\[a-zA-Z{}]*$/);
    if (!cmdMatch && !context.explicit) return null;
    if (cmdMatch && cmdMatch.from === cmdMatch.to && !context.explicit) return null;
    return {
      from: cmdMatch ? cmdMatch.from : context.pos,
      options: LATEX_SNIPPETS,
      validFor: /^\\[a-zA-Z{}]*$/,
    };
  };
}

// ---------------- Real-time Client-Side LaTeX Linter ----------------

function createLatexLinter(getProjectMeta) {
  return linter((view) => {
    const diagnostics = [];
    const text = view.state.doc.toString();
    const lines = text.split('\n');
    const meta = getProjectMeta();
    const labelSet = new Set(meta.labels.map((l) => l.key));
    const citeSet = new Set(meta.citations.map((c) => c.key));

    const envStack = [];
    let braceDepth = 0;
    let lastOpenBraceOffset = 0;
    let inVerbatim = false;
    let offset = 0;

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const lineLen = raw.length;
      const commentIdx = findUnescapedComment(raw);
      const active = commentIdx >= 0 ? raw.slice(0, commentIdx) : raw;

      if (inVerbatim) {
        if (active.includes('\\end{verbatim}') || active.includes('\\end{lstlisting}')) {
          inVerbatim = false;
          if (envStack.length && (envStack[envStack.length - 1].env === 'verbatim' || envStack[envStack.length - 1].env === 'lstlisting')) {
            envStack.pop();
          }
        }
        offset += lineLen + 1;
        continue;
      }

      // Check braces
      for (let c = 0; c < active.length; c++) {
        if (active[c] === '\\') {
          c++;
          continue;
        }
        if (active[c] === '{') {
          braceDepth++;
          lastOpenBraceOffset = offset + c;
        } else if (active[c] === '}') {
          if (braceDepth === 0) {
            diagnostics.push({
              from: offset + c,
              to: offset + c + 1,
              severity: 'error',
              message: "Unexpected closing '}' without matching '{'",
            });
          } else {
            braceDepth--;
          }
        }
      }

      // Check environments
      const envRegex = /\\(begin|end)\{([^}]+)\}/g;
      let m;
      while ((m = envRegex.exec(active)) !== null) {
        const kind = m[1];
        const env = m[2].trim();
        const from = offset + m.index;
        const to = from + m[0].length;
        if (kind === 'begin') {
          if (env === 'verbatim' || env === 'lstlisting') inVerbatim = true;
          envStack.push({ env, from, to });
        } else {
          if (envStack.length === 0) {
            diagnostics.push({
              from,
              to,
              severity: 'error',
              message: `Unexpected \\end{${env}} without matching \\begin`,
            });
          } else {
            const top = envStack.pop();
            if (top.env !== env) {
              diagnostics.push({
                from,
                to,
                severity: 'error',
                message: `\\end{${env}} does not match open \\begin{${top.env}}`,
              });
            }
          }
        }
      }

      // Check undefined \ref / \eqref
      if (labelSet.size > 0) {
        const refRegex = /\\(?:eq)?ref\{([^}]+)\}/g;
        while ((m = refRegex.exec(active)) !== null) {
          const key = m[1].trim();
          if (!labelSet.has(key)) {
            diagnostics.push({
              from: offset + m.index,
              to: offset + m.index + m[0].length,
              severity: 'warning',
              message: `Label '${key}' is not defined in this project`,
            });
          }
        }
      }

      // Check undefined \cite
      if (citeSet.size > 0) {
        const citeRegex = /\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;
        while ((m = citeRegex.exec(active)) !== null) {
          const keys = m[1].split(',').map((s) => s.trim()).filter(Boolean);
          for (const k of keys) {
            if (!citeSet.has(k)) {
              diagnostics.push({
                from: offset + m.index,
                to: offset + m.index + m[0].length,
                severity: 'warning',
                message: `Citation '${k}' not found in .bib files`,
              });
            }
          }
        }
      }

      offset += lineLen + 1;
    }

    for (const unclosed of envStack) {
      diagnostics.push({
        from: unclosed.from,
        to: unclosed.to,
        severity: 'error',
        message: `Unclosed environment \\begin{${unclosed.env}}`,
      });
    }

    if (braceDepth > 0 && lastOpenBraceOffset < text.length) {
      diagnostics.push({
        from: lastOpenBraceOffset,
        to: Math.min(lastOpenBraceOffset + 1, text.length),
        severity: 'error',
        message: `Unclosed '{' (${braceDepth} remaining)`,
      });
    }

    return diagnostics;
  }, { delay: 350 });
}

function findUnescapedComment(line) {
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '%') {
      let bs = 0;
      let j = i - 1;
      while (j >= 0 && line[j] === '\\') {
        bs++;
        j--;
      }
      if (bs % 2 === 0) return i;
    }
  }
  return -1;
}

// ---------------- Academic Word Count ----------------

export function countLatexWords(text) {
  let body = text;
  const startIdx = body.indexOf('\\begin{document}');
  if (startIdx >= 0) body = body.slice(startIdx + 16);
  const endIdx = body.indexOf('\\end{document}');
  if (endIdx >= 0) body = body.slice(0, endIdx);

  // Strip comments, math blocks, and LaTeX commands
  body = body
    .replace(/(^|[^\\])%.*$/gm, '$1')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g, ' ')
    .replace(/\\[a-zA-Z@]+\*?/g, ' ')
    .replace(/[{}[\]~\\]/g, ' ');

  const words = body.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);
  return words ? words.length : 0;
}

// ---------------- Durable Local Draft Persistence (Synchronous WAL + Verified IndexedDB) ----------------

const IDB_UPDATES_STORE = 'updates';
const IDB_CUSTOM_STORE = 'custom';
const IDB_TRIM_THRESHOLD = 500;
const WAL_KEY_PREFIX = 'rustlatex.draftwal.v1:';
const UNSYNCED_KEY_PREFIX = 'rustlatex.unsynced.v1:';
const MAX_WAL_UNMERGED_ENTRIES = 32;
const MAX_UNSYNCED_TEXT_CHARS = 256 * 1024;
const LOCAL_PERSISTENCE_ORIGIN = 'local-persistence';

function safeStorageGet(key) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeStorageRemove(key) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    // Ignore storage unavailability
  }
}

function safeParseJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function openDraftDb(name) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    let req;
    try {
      req = indexedDB.open(name);
    } catch (err) {
      reject(err);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_UPDATES_STORE)) {
        db.createObjectStore(IDB_UPDATES_STORE, { autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(IDB_CUSTOM_STORE)) {
        db.createObjectStore(IDB_CUSTOM_STORE);
      }
    };
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch {
          // Ignore close errors
        }
      };
      resolve(db);
    };
  });
}

function readAllIdbUpdates(db) {
  return new Promise((resolve) => {
    let tx;
    try {
      tx = db.transaction([IDB_UPDATES_STORE], 'readonly');
    } catch {
      resolve({ updates: [], count: 0 });
      return;
    }
    const store = tx.objectStore(IDB_UPDATES_STORE);
    const getAllReq = store.getAll();
    const countReq = store.count();
    getAllReq.onerror = () => {};
    countReq.onerror = () => {};
    tx.oncomplete = () => {
      const updates = Array.isArray(getAllReq.result) ? getAllReq.result : [];
      const count = typeof countReq.result === 'number' ? countReq.result : updates.length;
      resolve({ updates, count });
    };
    tx.onabort = () => resolve({ updates: [], count: 0 });
    tx.onerror = () => resolve({ updates: [], count: 0 });
  });
}

/**
 * Writes updates to IndexedDB and resolves `true` ONLY when `tx.oncomplete` fires.
 * Aborted/failed transactions resolve `false` without throwing unhandled rejections.
 */
function commitIdbUpdates(db, updates, compactState = null) {
  return new Promise((resolve) => {
    let tx;
    try {
      tx = db.transaction([IDB_UPDATES_STORE], 'readwrite');
    } catch {
      resolve(false);
      return;
    }
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    tx.oncomplete = () => finish(true);
    tx.onabort = () => finish(false);
    tx.onerror = () => finish(false);

    try {
      const store = tx.objectStore(IDB_UPDATES_STORE);
      if (compactState) {
        const clearReq = store.clear();
        clearReq.onerror = () => {};
        const addReq = store.add(compactState);
        addReq.onerror = () => {};
      } else {
        for (const u of updates) {
          const addReq = store.add(u);
          addReq.onerror = () => {};
        }
      }
    } catch {
      finish(false);
    }
  });
}

class DurableDraftPersistence {
  constructor({
    projectId,
    memberId,
    fileId,
    filePath,
    docEpoch,
    doc,
    onDraftStateChange,
    onEpochConflict,
  }) {
    this.projectId = projectId;
    this.memberId = memberId;
    this.fileId = fileId;
    this.filePath = filePath;
    this.docEpoch = docEpoch;
    this.doc = doc;
    this.onDraftStateChange = onDraftStateChange;
    this.onEpochConflict = onEpochConflict;

    this.dbName = `rustlatex:${projectId}:${memberId}:${fileId}:e${docEpoch}`;
    this.walKey = `${WAL_KEY_PREFIX}${projectId}:${memberId}:${fileId}`;
    this.unsyncedKey = `${UNSYNCED_KEY_PREFIX}${projectId}:${memberId}:${fileId}`;

    this.db = null;
    this.dbSize = 0;
    this.ready = false;
    this.destroyed = false;
    this.writeSeq = 0;
    this.committedSeq = 0;
    this.pendingWal = []; // Array<{ seq: number, bytes: Uint8Array, b64: string }>
    this.pendingRemote = []; // Array<Uint8Array>
    this.flushing = false;
    this.retryTimer = null;
    this.retryDelayMs = 400;
    this.draftState = 'saved'; // 'saving' | 'saved'
    this.hasUnsynced = false;
    this.localDurableWaiters = [];

    this.whenReady = this._init();
  }

  _setDraftState(next) {
    if (this.draftState === next) return;
    this.draftState = next;
    if (!this.destroyed) {
      this.onDraftStateChange?.(next);
    }
  }

  _boundedDocText() {
    try {
      return this.doc.getText('content').toString().slice(0, MAX_UNSYNCED_TEXT_CHARS);
    } catch {
      return '';
    }
  }

  _compactPendingWal() {
    if (this.pendingWal.length <= 1) return;
    const merged = Y.mergeUpdates(this.pendingWal.map((e) => e.bytes));
    const lastSeq = this.pendingWal[this.pendingWal.length - 1].seq;
    this.pendingWal = [{ seq: lastSeq, bytes: merged, b64: uint8ToBase64(merged) }];
  }

  _writeWalSync() {
    if (this.pendingWal.length === 0) {
      safeStorageRemove(this.walKey);
      return true;
    }
    if (this.pendingWal.length > MAX_WAL_UNMERGED_ENTRIES) {
      this._compactPendingWal();
    }
    const buildPayload = () =>
      JSON.stringify({
        v: 1,
        docEpoch: this.docEpoch,
        filePath: this.filePath,
        updatedAt: Date.now(),
        updates: this.pendingWal.map((e) => e.b64),
      });
    if (safeStorageSet(this.walKey, buildPayload())) {
      return true;
    }
    if (this.pendingWal.length > 1) {
      this._compactPendingWal();
      return safeStorageSet(this.walKey, buildPayload());
    }
    return false;
  }

  markUnsyncedLocalEdit(includeText = false) {
    this.hasUnsynced = true;
    const payload = {
      v: 1,
      docEpoch: this.docEpoch,
      filePath: this.filePath,
      updatedAt: Date.now(),
    };
    if (includeText) {
      payload.text = this._boundedDocText();
    }
    if (!safeStorageSet(this.unsyncedKey, JSON.stringify(payload)) && includeText) {
      delete payload.text;
      safeStorageSet(this.unsyncedKey, JSON.stringify(payload));
    }
  }

  clearUnsyncedMarker() {
    this.hasUnsynced = false;
    safeStorageRemove(this.unsyncedKey);
  }

  hasPendingLocalWrite() {
    return this.pendingWal.length > 0;
  }

  hasUnsyncedDraft() {
    return this.hasUnsynced || this.pendingWal.length > 0;
  }

  recordUpdate(update, origin) {
    if (this.destroyed || origin === LOCAL_PERSISTENCE_ORIGIN) return;
    if (origin === 'remote') {
      this.pendingRemote.push(update);
      if (this.ready) this._scheduleFlush();
      return;
    }
    const seq = ++this.writeSeq;
    const b64 = uint8ToBase64(update);
    this.pendingWal.push({ seq, bytes: update, b64 });
    // Synchronous write-ahead journal guarantees survival even if a hard reload aborts IDB mid-write.
    this._writeWalSync();
    if (!this.hasUnsynced) {
      this.markUnsyncedLocalEdit(false);
    }
    // Never acknowledge as locally saved until IndexedDB `tx.oncomplete` actually commits.
    this._setDraftState('saving');
    if (this.ready) this._scheduleFlush();
  }

  flushBeforeUnload() {
    if (this.pendingWal.length > 0) {
      this._writeWalSync();
    }
    if (this.hasUnsynced) {
      this.markUnsyncedLocalEdit(true);
    }
  }

  async _reconstructSupersededDraft(oldEpoch, staleWal, staleUnsynced) {
    const oldDbName = `rustlatex:${this.projectId}:${this.memberId}:${this.fileId}:e${oldEpoch}`;
    let reconstructed = '';
    try {
      const oldDoc = new Y.Doc();
      let oldDb = null;
      try {
        oldDb = await openDraftDb(oldDbName);
        const { updates } = await readAllIdbUpdates(oldDb);
        for (const u of updates) {
          if (u instanceof Uint8Array && u.length > 0) {
            Y.applyUpdate(oldDoc, u);
          }
        }
      } catch {
        // Ignore if old IndexedDB does not exist or cannot be opened
      } finally {
        try {
          oldDb?.close();
        } catch {
          // Ignore close errors
        }
      }
      if (staleWal && Array.isArray(staleWal.updates)) {
        for (const b64 of staleWal.updates) {
          try {
            const bytes = base64ToUint8(b64);
            if (bytes.length > 0) Y.applyUpdate(oldDoc, bytes);
          } catch {
            // Skip malformed entry
          }
        }
      }
      reconstructed = oldDoc.getText('content').toString();
      oldDoc.destroy();
    } catch {
      reconstructed = '';
    }
    if (!reconstructed && typeof staleUnsynced?.text === 'string') {
      reconstructed = staleUnsynced.text;
    }
    return reconstructed;
  }

  async _init() {
    const wal = safeParseJson(safeStorageGet(this.walKey));
    const unsynced = safeParseJson(safeStorageGet(this.unsyncedKey));

    const recoveredWalEntries = [];
    if (wal && wal.docEpoch === this.docEpoch && Array.isArray(wal.updates)) {
      for (const b64 of wal.updates) {
        if (typeof b64 !== 'string' || !b64) continue;
        try {
          const bytes = base64ToUint8(b64);
          if (bytes.length > 0) {
            recoveredWalEntries.push({ seq: 0, bytes, b64 });
          }
        } catch {
          // Ignore corrupt WAL entry
        }
      }
      if (recoveredWalEntries.length > 0) {
        this.hasUnsynced = true;
        this._setDraftState('saving');
      }
    }
    if (unsynced && unsynced.docEpoch === this.docEpoch) {
      this.hasUnsynced = true;
    }

    const staleWal = wal && Number(wal.docEpoch) !== this.docEpoch ? wal : null;
    const staleUnsynced = unsynced && Number(unsynced.docEpoch) !== this.docEpoch ? unsynced : null;
    if (staleWal || staleUnsynced) {
      const oldEpoch = Number(staleWal?.docEpoch ?? staleUnsynced?.docEpoch ?? 0);
      if (staleWal) safeStorageRemove(this.walKey);
      if (staleUnsynced) safeStorageRemove(this.unsyncedKey);
      this._reconstructSupersededDraft(oldEpoch, staleWal, staleUnsynced).then((draftText) => {
        if (!this.destroyed) {
          this.onEpochConflict?.({
            oldEpoch,
            newEpoch: this.docEpoch,
            filePath: this.filePath,
            draftText,
          });
        }
      });
    }

    try {
      const db = await openDraftDb(this.dbName);
      if (this.destroyed) {
        try {
          db.close();
        } catch {
          // Ignore
        }
        return;
      }
      this.db = db;
      const { updates: idbUpdates, count } = await readAllIdbUpdates(db);
      if (this.destroyed) return;
      this.dbSize = count;

      if (idbUpdates.length > 0 || recoveredWalEntries.length > 0) {
        Y.transact(
          this.doc,
          () => {
            for (const u of idbUpdates) {
              if (u instanceof Uint8Array && u.length > 0) {
                try {
                  Y.applyUpdate(this.doc, u);
                } catch {
                  // Skip corrupt stored update
                }
              }
            }
            for (const entry of recoveredWalEntries) {
              try {
                Y.applyUpdate(this.doc, entry.bytes);
              } catch {
                // Skip corrupt WAL update
              }
            }
          },
          LOCAL_PERSISTENCE_ORIGIN,
          false
        );
      }
    } catch {
      // IndexedDB unavailable — still replay synchronous WAL updates into Y.Doc so nothing is lost.
      if (!this.destroyed && recoveredWalEntries.length > 0) {
        Y.transact(
          this.doc,
          () => {
            for (const entry of recoveredWalEntries) {
              try {
                Y.applyUpdate(this.doc, entry.bytes);
              } catch {
                // Skip corrupt WAL update
              }
            }
          },
          LOCAL_PERSISTENCE_ORIGIN,
          false
        );
      }
    }

    if (this.destroyed) return;

    if (recoveredWalEntries.length > 0) {
      this.pendingWal = recoveredWalEntries.concat(this.pendingWal);
      this._writeWalSync();
    }

    this.ready = true;

    if (this.pendingWal.length > 0 || this.pendingRemote.length > 0) {
      await this._flushToIdb();
    } else {
      this._setDraftState('saved');
    }
  }

  _scheduleFlush() {
    if (this.flushing || this.destroyed || !this.db) return;
    this._flushToIdb();
  }

  async _flushToIdb() {
    if (this.flushing || this.destroyed || !this.db) return;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.flushing = true;
    try {
      while (!this.destroyed && this.db && (this.pendingWal.length > 0 || this.pendingRemote.length > 0)) {
        const walBatch = this.pendingWal.slice();
        const remoteBatch = this.pendingRemote.slice();
        const batchMaxSeq = walBatch.length > 0 ? walBatch[walBatch.length - 1].seq : -1;
        const updatesToWrite = walBatch.map((e) => e.bytes).concat(remoteBatch);
        const shouldCompact = this.dbSize + updatesToWrite.length >= IDB_TRIM_THRESHOLD;
        const compactState = shouldCompact ? Y.encodeStateAsUpdate(this.doc) : null;

        const committed = await commitIdbUpdates(this.db, updatesToWrite, compactState);
        if (!committed) {
          // Transaction aborted/errored: keep WAL intact and never acknowledge as saved.
          if (this.pendingWal.length > 0) {
            this._writeWalSync();
            this._setDraftState('saving');
          }
          if (!this.destroyed && !this.retryTimer) {
            const delay = this.retryDelayMs;
            this.retryDelayMs = Math.min(this.retryDelayMs * 2, 4000);
            this.retryTimer = setTimeout(() => {
              this.retryTimer = null;
              this._flushToIdb();
            }, delay);
          }
          return;
        }

        this.retryDelayMs = 400;
        this.dbSize = shouldCompact ? 1 : this.dbSize + updatesToWrite.length;
        if (walBatch.length > 0) {
          this.committedSeq = Math.max(this.committedSeq, batchMaxSeq);
          this.pendingWal = this.pendingWal.filter((e) => e.seq > batchMaxSeq);
          this._writeWalSync();
        }
        if (remoteBatch.length > 0) {
          this.pendingRemote.splice(0, remoteBatch.length);
        }
        if (this.pendingWal.length === 0) {
          this._setDraftState('saved');
          this._resolveLocalWaiters();
        }
      }
    } finally {
      this.flushing = false;
    }
  }

  waitForLocalDurable(timeoutMs = 5000) {
    if (this.ready && this.pendingWal.length === 0) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      this.localDurableWaiters.push(() => {
        clearTimeout(timer);
        resolve(true);
      });
      if (this.ready) this._scheduleFlush();
    });
  }

  _resolveLocalWaiters() {
    const waiters = this.localDurableWaiters.splice(0, this.localDurableWaiters.length);
    for (const fn of waiters) fn();
  }

  destroy() {
    this.flushBeforeUnload();
    this.destroyed = true;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this._resolveLocalWaiters();
    if (this.db) {
      try {
        this.db.close();
      } catch {
        // Ignore close errors
      }
      this.db = null;
    }
  }
}

// ---------------- Collaborative File Session (Yjs + Durable WAL/IndexedDB + CodeMirror 6) ----------------

function extractRawCaretColor(color) {
  if (typeof color !== 'string' || !color.trim()) return '#30bced';
  const m = color.match(/^var\(--rustlatex-caret-[^,]+,\s*(.+)\)$/);
  return (m ? m[1] : color).trim();
}

function tinyLabelHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export class CollabEditorController {
  constructor({
    mountEl,
    projectId,
    member,
    fileId,
    filePath,
    docEpoch = 1,
    readOnly = false,
    fontSize = 13.5,
    wordWrap = true,
    initialJumpLine = null,
    sendWs,
    getProjectMeta,
    onTextChange,
    onCursorChange,
    onMathAtCursor,
    onSyncStateChange,
    onDraftStateChange,
    onEpochConflict,
    onEpochMismatch,
    onCompileShortcut,
    onCommandPaletteShortcut,
    onProjectSearchShortcut,
  }) {
    this.mountEl = mountEl;
    this.projectId = projectId;
    this.member = member;
    this.fileId = fileId;
    this.filePath = filePath;
    this.docEpoch = docEpoch;
    this.readOnly = readOnly;
    this.fontSize = fontSize;
    this.wordWrap = wordWrap;
    this.pendingJumpLine = initialJumpLine;
    this.sendWs = sendWs;
    this.getProjectMeta = getProjectMeta;
    this.onTextChange = onTextChange;
    this.onCursorChange = onCursorChange;
    this.onMathAtCursor = onMathAtCursor;
    this.onSyncStateChange = onSyncStateChange;
    this.onDraftStateChange = onDraftStateChange;
    this.onEpochConflict = onEpochConflict;
    this.onEpochMismatch = onEpochMismatch;
    this.onCompileShortcut = onCompileShortcut;
    this.onCommandPaletteShortcut = onCommandPaletteShortcut;
    this.onProjectSearchShortcut = onProjectSearchShortcut;
    this.wrapCompartment = new Compartment();
    this.themeCompartment = new Compartment();

    this.doc = new Y.Doc();
    this.ytext = this.doc.getText('content');
    this.awareness = new awarenessProtocol.Awareness(this.doc);
    this.undoManager = new Y.UndoManager(this.ytext);
    this.pendingAcks = new Map(); // clientMsgId -> { update, resolve }
    this.queuedUpdates = []; // micro-batched local Yjs updates
    this.batchTimer = null;
    this.syncResolvers = [];
    this.destroyed = false;
    this.idbReady = false;
    this.wsSynced = false;
    this.epochMismatchNotified = false;
    this.msgCounter = 0;

    const baseColor = member.color || '#3b82f6';
    this.awareness.setLocalStateField('user', {
      name: member.display_name,
      baseName: member.display_name,
      memberId: member.id,
      baseColor,
      // y-codemirror reuses caret widgets by color only; include member + client identity in the CSS value.
      color: `var(--rustlatex-caret-${member.id}-${this.doc.clientID}, ${baseColor})`,
      colorLight: baseColor + '33',
    });

    // Register BEFORE mounting CodeMirror/yCollab so remote awareness states always have unique
    // widget color keys (even when peers share a raw palette color) and disambiguated duplicate names.
    this._onAwarenessNormalize = () => {
      if (this.destroyed) return;
      this._normalizeRemoteAwarenessStates();
    };
    this.awareness.on('change', this._onAwarenessNormalize);

    this.persistence = new DurableDraftPersistence({
      projectId,
      memberId: member.id,
      fileId,
      filePath,
      docEpoch,
      doc: this.doc,
      onDraftStateChange: (draftState) => {
        if (!this.destroyed) {
          this.onDraftStateChange?.(draftState);
        }
      },
      onEpochConflict: (info) => {
        if (!this.destroyed) {
          this.onEpochConflict?.(info);
        }
      },
    });

    this.persistence.whenReady.then(() => {
      if (this.destroyed) return;
      this.idbReady = true;
      this.onTextChange(this.ytext.toString());
      if (this.pendingJumpLine && this.view.state.doc.lines >= this.pendingJumpLine) {
        const ln = this.pendingJumpLine;
        this.pendingJumpLine = null;
        this.jumpToLine(ln);
      }
      this.requestServerSync();
    });

    this._onDocUpdate = (update, origin) => {
      if (this.destroyed) return;
      this.persistence.recordUpdate(update, origin);
      if (origin === 'remote' || origin === LOCAL_PERSISTENCE_ORIGIN) {
        this.onTextChange(this.ytext.toString());
        return;
      }
      this.onTextChange(this.ytext.toString());
      this.enqueueLocalUpdate(update);
    };
    this.doc.on('update', this._onDocUpdate);

    this._onPageHide = () => {
      if (this.destroyed) return;
      this.persistence.flushBeforeUnload();
      if (this.wsSynced && this.queuedUpdates.length > 0) {
        this.flushQueuedUpdates();
      }
    };
    window.addEventListener('pagehide', this._onPageHide);
    window.addEventListener('beforeunload', this._onPageHide);

    this._onAwarenessUpdate = ({ added, updated, removed }, origin) => {
      if (this.destroyed || origin === 'remote') return;
      const changed = added.concat(updated).concat(removed);
      if (!changed.includes(this.doc.clientID)) return;
      const encoded = awarenessProtocol.encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
      this.sendWs({
        type: 'awareness_update',
        file_id: this.fileId,
        doc_epoch: this.docEpoch,
        update_b64: uint8ToBase64(encoded),
        client_id: this.doc.clientID,
      });
    };
    this.awareness.on('update', this._onAwarenessUpdate);

    this.view = this._mountCodeMirror();
  }

  _normalizeRemoteAwarenessStates() {
    const entries = [];
    this.awareness.getStates().forEach((st, clientId) => {
      if (!st || !st.user) return;
      const baseName = String(st.user.baseName || st.user.name || 'Anonymous').trim() || 'Anonymous';
      const baseColor = st.user.baseColor || extractRawCaretColor(st.user.color);
      st.user.baseName = baseName;
      st.user.baseColor = baseColor;
      entries.push({
        clientId,
        state: st,
        baseName,
        baseColor,
        memberId: st.user.memberId ? String(st.user.memberId) : '',
      });
    });

    const groups = new Map();
    for (const entry of entries) {
      const key = entry.baseName.toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(entry);
    }

    for (const group of groups.values()) {
      if (group.length > 1) {
        group.sort((a, b) => {
          const cmp = a.memberId.localeCompare(b.memberId);
          return cmp !== 0 ? cmp : a.clientId - b.clientId;
        });
      }
      const sameMemberOnly =
        group.length > 1 && group.every((e) => e.memberId && e.memberId === group[0].memberId);
      for (let i = 0; i < group.length; i++) {
        const entry = group[i];
        if (entry.clientId === this.doc.clientID) continue;
        const resolvedName =
          group.length === 1
            ? entry.baseName
            : sameMemberOnly
              ? `${entry.baseName} (${i + 1})`
              : `${entry.baseName} · #${i + 1}`;
        entry.state.user.name = resolvedName;
        entry.state.user.color = `var(--rustlatex-caret-c${entry.clientId}-${tinyLabelHash(resolvedName)}, ${entry.baseColor})`;
        if (!entry.state.user.colorLight) {
          entry.state.user.colorLight = `${entry.baseColor}33`;
        }
      }
    }
  }

  _mountCodeMirror() {
    this.mountEl.innerHTML = '';
    const customKeys = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          this.onCompileShortcut?.();
          return true;
        },
      },
      {
        key: 'Mod-s',
        run: () => {
          this.onCompileShortcut?.();
          return true;
        },
      },
      {
        key: 'Mod-k',
        run: () => {
          this.onCommandPaletteShortcut?.();
          return true;
        },
      },
      {
        key: 'Mod-Shift-f',
        run: () => {
          this.onProjectSearchShortcut?.();
          return true;
        },
      },
      {
        key: 'Mod-b',
        run: (view) => {
          wrapSelection(view, '\\textbf{', '}');
          return true;
        },
      },
      {
        key: 'Mod-i',
        run: (view) => {
          wrapSelection(view, '\\textit{', '}');
          return true;
        },
      },
      {
        key: 'Mod-/',
        run: (view) => {
          toggleLatexComment(view);
          return true;
        },
      },
      {
        key: 'Enter',
        run: (view) => autoCloseBeginEnv(view),
      },
    ]);

    const state = EditorState.create({
      doc: this.ytext.toString(),
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        dropCursor(),
        rectangularSelection(),
        crosshairCursor(),
        indentOnInput(),
        bracketMatching(),
        foldGutter(),
        highlightSelectionMatches(),
        this.wrapCompartment.of(this.wordWrap ? EditorView.lineWrapping : []),
        this.themeCompartment.of(EditorView.theme({ '&': { fontSize: `${this.fontSize}px` } })),
        EditorState.readOnly.of(this.readOnly),
        EditorView.editable.of(!this.readOnly),
        latexStreamMode,
        syntaxHighlighting(latexHighlightStyle),
        autocompletion({
          override: [createLatexCompleter(this.getProjectMeta)],
          activateOnTyping: true,
        }),
        createLatexLinter(this.getProjectMeta),
        lintGutter(),
        yCollab(this.ytext, this.awareness, { undoManager: this.undoManager }),
        customKeys,
        keymap.of([...yUndoManagerKeymap, ...defaultKeymap, ...searchKeymap, indentWithTab]),
        EditorView.updateListener.of((u) => {
          if (u.selectionSet || u.docChanged) {
            const head = u.state.selection.main.head;
            const line = u.state.doc.lineAt(head);
            this.onCursorChange({
              line: line.number,
              col: head - line.from + 1,
            });
            if (this.onMathAtCursor) {
              this.onMathAtCursor(extractMathAtPosition(u.state.doc, head));
            }
          }
        }),
      ],
    });

    return new EditorView({
      state,
      parent: this.mountEl,
    });
  }

  requestServerSync() {
    if (this.destroyed || !this.idbReady) return;
    const sv = Y.encodeStateVector(this.doc);
    this.sendWs({
      type: 'subscribe_file',
      file_id: this.fileId,
      doc_epoch: this.docEpoch,
      state_vector_b64: uint8ToBase64(sv),
    });
  }

  handleServerSyncState(updateB64, serverSvB64, serverDocEpoch = null) {
    if (this.destroyed) return;
    if (typeof serverDocEpoch === 'number' && serverDocEpoch !== this.docEpoch) {
      this.handleEpochMismatch(serverDocEpoch);
      return;
    }
    if (updateB64) {
      const serverDiff = base64ToUint8(updateB64);
      if (serverDiff.length > 0) {
        Y.applyUpdate(this.doc, serverDiff, 'remote');
      }
    }
    this.wsSynced = true;
    if (this.pendingJumpLine) {
      const ln = this.pendingJumpLine;
      this.pendingJumpLine = null;
      this.jumpToLine(ln);
    }

    // Push any local offline IndexedDB/WAL edits that the server does not yet have!
    if (serverSvB64) {
      const serverSv = base64ToUint8(serverSvB64);
      const localMissing = Y.encodeStateAsUpdate(this.doc, serverSv);
      // Empty Yjs v1 update is 2 bytes ([0, 0])
      if (localMissing.length > 2) {
        this.pushUpdateToServer(localMissing);
      } else if (this.pendingAcks.size === 0 && this.queuedUpdates.length === 0) {
        this.persistence.clearUnsyncedMarker();
        this.onSyncStateChange('synced');
        this._resolveWaiters();
      }
    } else if (this.pendingAcks.size === 0 && this.queuedUpdates.length === 0) {
      this.persistence.clearUnsyncedMarker();
      this.onSyncStateChange('synced');
      this._resolveWaiters();
    }

    // Broadcast our awareness presence on this file
    const encoded = awarenessProtocol.encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
    this.sendWs({
      type: 'awareness_update',
      file_id: this.fileId,
      doc_epoch: this.docEpoch,
      update_b64: uint8ToBase64(encoded),
      client_id: this.doc.clientID,
    });
  }

  handleRemoteUpdate(updateB64, serverDocEpoch = null) {
    if (this.destroyed) return;
    if (typeof serverDocEpoch === 'number' && serverDocEpoch !== this.docEpoch) {
      this.handleEpochMismatch(serverDocEpoch);
      return;
    }
    const bytes = base64ToUint8(updateB64);
    if (bytes.length > 0) {
      Y.applyUpdate(this.doc, bytes, 'remote');
    }
  }

  handleEpochMismatch(serverEpoch) {
    if (this.destroyed) return;
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    const hadUnsynced = this.hasUnsyncedDraft();
    this.wsSynced = false;
    this.queuedUpdates = [];
    this.pendingAcks.clear();
    if (hadUnsynced) {
      this.persistence.flushBeforeUnload();
    }
    if (!this.epochMismatchNotified) {
      this.epochMismatchNotified = true;
      this.onSyncStateChange('syncing');
      this.onEpochMismatch?.(serverEpoch);
    }
  }

  handleRemoteAwareness(updateB64) {
    if (this.destroyed) return;
    try {
      const bytes = base64ToUint8(updateB64);
      awarenessProtocol.applyAwarenessUpdate(this.awareness, bytes, 'remote');
    } catch {
      // Ignore malformed ephemeral awareness frames
    }
  }

  handleRemoveAwareness(clientIds) {
    if (this.destroyed || !clientIds?.length) return;
    try {
      awarenessProtocol.removeAwarenessStates(this.awareness, clientIds, 'remote');
    } catch {
      // Ignore
    }
  }

  enqueueLocalUpdate(update) {
    this.queuedUpdates.push(update);
    this.onSyncStateChange(this.wsSynced ? 'syncing' : 'offline');
    if (!this.batchTimer) {
      this.batchTimer = setTimeout(() => this.flushQueuedUpdates(), 18);
    }
  }

  flushQueuedUpdates() {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    if (this.queuedUpdates.length === 0) return;
    const batch = this.queuedUpdates.splice(0, this.queuedUpdates.length);
    const merged = batch.length === 1 ? batch[0] : Y.mergeUpdates(batch);
    this.pushUpdateToServer(merged);
  }

  pushUpdateToServer(update) {
    const clientMsgId = `${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;
    const sent = this.sendWs({
      type: 'doc_update',
      file_id: this.fileId,
      doc_epoch: this.docEpoch,
      update_b64: uint8ToBase64(update),
      client_msg_id: clientMsgId,
    });
    if (sent) {
      this.pendingAcks.set(clientMsgId, update);
      this.onSyncStateChange('syncing');
    } else {
      this.onSyncStateChange('offline');
    }
  }

  handleAck(clientMsgId) {
    if (clientMsgId) {
      this.pendingAcks.delete(clientMsgId);
    }
    if (this.pendingAcks.size === 0 && this.queuedUpdates.length === 0) {
      this.persistence.clearUnsyncedMarker();
      this.onSyncStateChange('synced');
      this._resolveWaiters();
    }
  }

  handleDisconnected() {
    this.wsSynced = false;
    // Clear in-flight IDs from the closed socket; local edits remain in Y.Doc + WAL/IndexedDB
    // and will reconcile cleanly via state vector upon reconnect.
    if (this.pendingAcks.size > 0 || this.queuedUpdates.length > 0) {
      this.persistence.markUnsyncedLocalEdit(false);
    }
    this.pendingAcks.clear();
  }

  hasPendingEdits() {
    return this.pendingAcks.size > 0 || this.queuedUpdates.length > 0;
  }

  hasUnsyncedDraft() {
    return this.hasPendingEdits() || this.persistence.hasUnsyncedDraft();
  }

  getDraftState() {
    return this.persistence.draftState;
  }

  waitForLocalDurable(timeoutMs = 5000) {
    return this.persistence.waitForLocalDurable(timeoutMs);
  }

  waitForPersisted(timeoutMs = 6000) {
    this.flushQueuedUpdates();
    if (this.pendingAcks.size === 0 && this.wsSynced) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      this.syncResolvers.push(() => {
        clearTimeout(timer);
        resolve(true);
      });
    });
  }

  _resolveWaiters() {
    const list = this.syncResolvers.splice(0, this.syncResolvers.length);
    for (const fn of list) fn();
  }

  getText() {
    return this.ytext.toString();
  }

  getCurrentLine() {
    const head = this.view.state.selection.main.head;
    return this.view.state.doc.lineAt(head).number;
  }

  jumpToLine(lineNumber) {
    const doc = this.view.state.doc;
    const clamped = Math.max(1, Math.min(lineNumber || 1, doc.lines));
    const line = doc.line(clamped);
    this.view.dispatch({
      selection: { anchor: line.from },
      effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
    });
    this.view.focus();
  }

  insertText(snippet) {
    if (this.readOnly) return;
    const sel = this.view.state.selection.main;
    this.view.dispatch({
      changes: { from: sel.from, to: sel.to, insert: snippet },
      selection: { anchor: sel.from + snippet.length },
    });
    this.view.focus();
  }

  /**
   * Inserts `snippet` at the cursor and, if this file is a standalone LaTeX document
   * (`\documentclass` + `\begin{document}`) missing `\usepackage{pkgName}`, atomically
   * adds `\usepackage{pkgName}` before `\begin{document}` so Tectonic/LaTeX compiles cleanly.
   * Returns true if the package declaration was added.
   */
  insertTextWithPackage(pkgName, snippet) {
    if (this.readOnly) return false;
    const docText = this.view.state.doc.toString();
    const sel = this.view.state.selection.main;
    const pkgRe = new RegExp(`\\\\usepackage(?:\\[[^\\]]*\\])?\\{[^}]*\\b${pkgName}\\b[^}]*\\}`);
    const hasDocClass = /\\documentclass\b/.test(docText);
    const beginDocIdx = docText.indexOf('\\begin{document}');

    if (hasDocClass && beginDocIdx >= 0 && !pkgRe.test(docText.slice(0, beginDocIdx))) {
      const pkgLine = `\\usepackage{${pkgName}}\n`;
      if (sel.from >= beginDocIdx) {
        this.view.dispatch({
          changes: [
            { from: beginDocIdx, to: beginDocIdx, insert: pkgLine },
            { from: sel.from, to: sel.to, insert: snippet },
          ],
          selection: { anchor: sel.from + pkgLine.length + snippet.length },
        });
      } else {
        this.view.dispatch({
          changes: [
            { from: sel.from, to: sel.to, insert: snippet },
            { from: beginDocIdx, to: beginDocIdx, insert: pkgLine },
          ],
          selection: { anchor: sel.from + snippet.length },
        });
      }
      this.view.focus();
      return true;
    }

    this.insertText(snippet);
    return false;
  }

  wrapSelection(before, after) {
    if (this.readOnly) return;
    wrapSelection(this.view, before, after);
  }

  getSelectionInfo() {
    if (!this.view) return null;
    const sel = this.view.state.selection.main;
    if (sel.empty) return null;
    const text = this.view.state.sliceDoc(sel.from, sel.to);
    const startLine = this.view.state.doc.lineAt(sel.from).number;
    const endLine = this.view.state.doc.lineAt(sel.to).number;
    return { text, startLine, endLine };
  }

  setFontSize(px) {
    this.fontSize = px;
    this.view.dispatch({
      effects: this.themeCompartment.reconfigure(
        EditorView.theme({ '&': { fontSize: `${px}px` } })
      ),
    });
  }

  setWordWrap(enabled) {
    this.wordWrap = enabled;
    this.view.dispatch({
      effects: this.wrapCompartment.reconfigure(enabled ? EditorView.lineWrapping : []),
    });
  }

  replaceLine(lineNumber, newText) {
    if (this.readOnly) return;
    const doc = this.view.state.doc;
    const clamped = Math.max(1, Math.min(lineNumber, doc.lines));
    const line = doc.line(clamped);
    this.view.dispatch({
      changes: { from: line.from, to: line.to, insert: newText },
      selection: { anchor: line.from },
    });
    this.view.focus();
  }

  insertLineBefore(lineNumber, text) {
    if (this.readOnly) return;
    const doc = this.view.state.doc;
    if (lineNumber > doc.lines) {
      this.view.dispatch({
        changes: { from: doc.length, to: doc.length, insert: `\n${text}\n` },
      });
    } else {
      const clamped = Math.max(1, lineNumber);
      const line = doc.line(clamped);
      this.view.dispatch({
        changes: { from: line.from, to: line.from, insert: `${text}\n` },
        selection: { anchor: line.from },
      });
    }
    this.view.focus();
  }

  replaceAllText(searchStr, replacement, caseSensitive = false) {
    if (this.readOnly || !searchStr) return 0;
    const src = this.view.state.doc.toString();
    const escaped = searchStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
    const changes = [];
    let m;
    while ((m = re.exec(src)) !== null) {
      changes.push({ from: m.index, to: m.index + m[0].length, insert: replacement });
    }
    if (changes.length > 0) {
      this.view.dispatch({ changes });
    }
    return changes.length;
  }

  destroy(opts = {}) {
    if (opts.flush !== false) {
      this.flushQueuedUpdates();
    } else {
      if (this.batchTimer) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }
      this.queuedUpdates = [];
      this.pendingAcks.clear();
    }
    this.destroyed = true;
    window.removeEventListener('pagehide', this._onPageHide);
    window.removeEventListener('beforeunload', this._onPageHide);
    this.doc.off('update', this._onDocUpdate);
    this.awareness.off('change', this._onAwarenessNormalize);
    this.awareness.off('update', this._onAwarenessUpdate);
    this._resolveWaiters();
    this.awareness.destroy();
    this.view.destroy();
    this.persistence.destroy();
    this.doc.destroy();
  }
}

function wrapSelection(view, before, after) {
  const sel = view.state.selection.main;
  const selected = view.state.sliceDoc(sel.from, sel.to);
  const replacement = `${before}${selected}${after}`;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: replacement },
    selection: {
      anchor: sel.from + before.length,
      head: sel.from + before.length + selected.length,
    },
  });
  view.focus();
}

function toggleLatexComment(view) {
  const { from, to } = view.state.selection.main;
  const startLine = view.state.doc.lineAt(from).number;
  const endLine = view.state.doc.lineAt(to).number;
  const changes = [];
  for (let ln = startLine; ln <= endLine; ln++) {
    const line = view.state.doc.line(ln);
    if (line.text.trimStart().startsWith('%')) {
      const idx = line.text.indexOf('%');
      const removeLen = line.text[idx + 1] === ' ' ? 2 : 1;
      changes.push({ from: line.from + idx, to: line.from + idx + removeLen, insert: '' });
    } else {
      changes.push({ from: line.from, to: line.from, insert: '% ' });
    }
  }
  view.dispatch({ changes });
}

function autoCloseBeginEnv(view) {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const line = view.state.doc.lineAt(sel.from);
  const beforeCursor = line.text.slice(0, sel.from - line.from);
  const m = beforeCursor.match(/^(\s*)\\begin\{([^}]+)\}\s*$/);
  if (!m) return false;
  const indent = m[1];
  const env = m[2].trim();
  const restDoc = view.state.doc.sliceString(sel.from, Math.min(view.state.doc.length, sel.from + 400));
  if (restDoc.includes(`\\end{${env}}`)) return false;
  const insert = `\n${indent}  \n${indent}\\end{${env}}`;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert },
    selection: { anchor: sel.from + indent.length + 3 },
  });
  return true;
}

/** Detects whether the editor cursor is inside an inline ($...$) or display math block. */
function extractMathAtPosition(doc, pos) {
  const line = doc.lineAt(pos);
  const col = pos - line.from;

  // 1. Check inline $...$ on current line
  const reInline = /\$([^$]+)\$/g;
  let m;
  while ((m = reInline.exec(line.text)) !== null) {
    if (col >= m.index && col <= m.index + m[0].length) {
      return { tex: m[1].trim(), displayMode: false };
    }
  }

  // 2. Check enclosing \begin{equation|align|gather}...\end{...} within +/-25 lines
  const startLn = Math.max(1, line.number - 25);
  const endLn = Math.min(doc.lines, line.number + 25);
  let openEnv = null;
  let openLine = -1;
  for (let ln = line.number; ln >= startLn; ln--) {
    const txt = doc.line(ln).text;
    const endM = txt.match(/\\end\{(equation\*?|align\*?|gather\*?)\}/);
    if (endM && ln < line.number) break;
    const begM = txt.match(/\\begin\{(equation\*?|align\*?|gather\*?)\}/);
    if (begM) {
      openEnv = begM[1];
      openLine = ln;
      break;
    }
  }
  if (openEnv && openLine > 0) {
    const body = [];
    for (let ln = openLine + 1; ln <= endLn; ln++) {
      const txt = doc.line(ln).text;
      if (txt.includes(`\\end{${openEnv}}`)) {
        const inner = body.join('\n').trim();
        if (!inner) return null;
        const tex = openEnv.startsWith('align') ? `\\begin{aligned}${inner}\\end{aligned}` : inner;
        return { tex, displayMode: true };
      }
      const trimmed = txt.trim();
      if (trimmed && !trimmed.startsWith('\\label{')) body.push(trimmed);
    }
  }
  return null;
}
