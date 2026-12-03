import './styles.css';
import { t, getLang, setLang } from './i18n.js';
import { CollabEditorController, countLatexWords } from './editor.js';
import {
  renderInstantLatexHtml,
  parseBibEntries,
  extractProjectOutlineAndLabels,
  extractMathMacros,
  renderMathSnippetHtml,
} from './preview.js';
import {
  SYMBOL_GROUPS,
  renderTableBuilderHtml,
  generateBooktabsLatex,
  buildBibtexEntry,
} from './panels.js';

const appEl = document.getElementById('app');

// ---------------- Theme & Helpers ----------------

const THEMES = ['dark', 'light', 'sepia'];
let currentTheme = localStorage.getItem('rustlatex.theme') || 'dark';
if (!THEMES.includes(currentTheme)) currentTheme = 'dark';
document.documentElement.setAttribute('data-theme', currentTheme);

let pendingWorkspaceRestore = null;
let captureWorkspaceState = null;

function cycleTheme() {
  currentTheme = THEMES[(THEMES.indexOf(currentTheme) + 1) % THEMES.length];
  localStorage.setItem('rustlatex.theme', currentTheme);
  document.documentElement.setAttribute('data-theme', currentTheme);
  const btn = document.getElementById('btn-theme');
  if (btn) {
    if (btn.dataset.workspaceTheme) {
      btn.title = `${t('themeLabel')}: ${currentTheme}`;
      showToast(`${t('themeLabel')}: ${currentTheme}`, 1600);
    } else {
      btn.textContent = `${t('themeLabel')}: ${currentTheme}`;
    }
  }
}

function toggleLang() {
  if (typeof captureWorkspaceState === 'function') {
    pendingWorkspaceRestore = captureWorkspaceState();
  }
  setLang(getLang() === 'en' ? 'vi' : 'en');
  rerenderCurrentRoute();
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg, duration = 2800) {
  document.querySelectorAll('.toast').forEach((n) => n.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

async function api(url, opts = {}) {
  const init = {
    credentials: 'same-origin',
    ...opts,
  };
  if (init.body && !(init.body instanceof FormData) && typeof init.body === 'object') {
    init.headers = { 'Content-Type': 'application/json', ...(init.headers || {}) };
    init.body = JSON.stringify(init.body);
  }
  const resp = await fetch(url, init);
  const ct = resp.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await resp.json() : await resp.text();
  if (!resp.ok) {
    const err = new Error((data && data.message) || `Request failed (${resp.status})`);
    err.status = resp.status;
    err.code = data && data.error;
    throw err;
  }
  return data;
}

function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  route();
}

window.addEventListener('popstate', () => route());

let activeWorkspaceCleanup = null;

function cleanupWorkspace() {
  if (activeWorkspaceCleanup) {
    activeWorkspaceCleanup();
    activeWorkspaceCleanup = null;
  }
}

function rerenderCurrentRoute() {
  route();
}

async function route() {
  cleanupWorkspace();
  const path = window.location.pathname;
  const projectMatch = path.match(/^\/project\/([^/]+)$/);
  if (projectMatch) {
    await renderWorkspace(decodeURIComponent(projectMatch[1]));
    return;
  }
  const inviteMatch = path.match(/^\/invite\/([^/]+)$/);
  if (inviteMatch) {
    await renderInvitePage(decodeURIComponent(inviteMatch[1]));
    return;
  }
  await renderDashboard();
}

// ---------------- Dashboard View ----------------

async function renderDashboard() {
  appEl.innerHTML = `<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>`;
  try {
    const [caps, session] = await Promise.all([api('/api/capabilities'), api('/api/session')]);
    const templates = caps.templates || [];
    const engines = caps.engines || [];
    const projects = session.projects || [];
    let selectedTemplate = templates[0]?.id || 'article';

    const activeEngineNames = engines.filter((e) => e.available && e.id !== 'auto').map((e) => e.name);

    appEl.innerHTML = `
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${esc(t('mitBadge'))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${esc(activeEngineNames.join(', '))}">⚙ ${esc(activeEngineNames[0] || 'Rust Fast-PDF')}</span>
            <button id="btn-theme" class="sm">${esc(t('themeLabel'))}: ${esc(currentTheme)}</button>
            <button id="btn-lang" class="sm">${getLang().toUpperCase()}</button>
          </div>
        </div>

        <div class="dash-hero">
          <div>
            <span class="badge accent">v${esc(caps.version)} · Yrs CRDT + SQLite + KaTeX</span>
            <h1>${t('heroTitle')}</h1>
            <p>${esc(t('tagline'))}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <form id="create-project-form" class="create-card">
              <strong style="font-size:13.5px">${esc(t('newProject'))}</strong>
              <input type="text" id="new-title" placeholder="${esc(t('projectTitlePlaceholder'))}" value="" required />
              <input type="text" id="new-owner" placeholder="${esc(t('authorNamePlaceholder'))}" value="${esc(session.display_name || '')}" />
              <button type="submit" class="primary" style="justify-content:center">${esc(t('createBtn'))}</button>
            </form>

            <div class="zip-card">
              <strong style="font-size:13.5px">${esc(t('importZip'))}</strong>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="file" id="zip-input" accept=".zip" style="display:none" />
                <button type="button" id="btn-import-zip" style="flex:1;justify-content:center">📦 ${esc(t('uploadZipBtn'))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="dash-section-title">
          <span>${esc(t('templatesTitle'))}</span>
        </div>
        <div class="template-grid" id="template-grid">
          ${templates
            .map(
              (tpl, idx) => `
            <div class="template-card ${idx === 0 ? 'selected' : ''}" data-template="${esc(tpl.id)}">
              <h3>${esc(tpl.name)}</h3>
              <p>${esc(tpl.description)}</p>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="dash-section-title">
          <span>${esc(t('yourProjects'))} (${projects.length})</span>
        </div>
        ${
          projects.length === 0
            ? `<div style="padding:28px;text-align:center;color:var(--text-muted);background:var(--bg-elevated);border:1px dashed var(--border);border-radius:12px">${esc(t('noProjects'))}</div>`
            : `<div class="project-grid">
                ${projects
                  .map(
                    (p) => `
                  <div class="project-card">
                    <div class="project-card-head">
                      <h3>${esc(p.title)}</h3>
                      <span class="badge ${p.role === 'owner' ? 'accent' : ''}">${esc(p.role === 'owner' ? t('owner') : t('editor'))}</span>
                    </div>
                    <div class="project-card-meta">
                      <span>📄 ${esc(p.main_file)}</span>
                      <span>· ${p.file_count} ${esc(t('filesCount'))}</span>
                      <span>· ${esc(t('rev'))} #${p.revision}</span>
                    </div>
                    <div class="project-card-actions">
                      <button class="primary sm btn-open-proj" data-id="${esc(p.id)}" style="flex:1;justify-content:center">${esc(t('openBtn'))}</button>
                      ${
                        p.role === 'owner'
                          ? `<button class="danger sm btn-del-proj" data-id="${esc(p.id)}">${esc(t('deleteBtn'))}</button>`
                          : ''
                      }
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;

    document.getElementById('btn-theme').onclick = cycleTheme;
    document.getElementById('btn-lang').onclick = toggleLang;

    document.querySelectorAll('.template-card').forEach((card) => {
      card.onclick = () => {
        selectedTemplate = card.dataset.template;
        document.querySelectorAll('.template-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        const titleInput = document.getElementById('new-title');
        if (!titleInput.value.trim()) {
          titleInput.placeholder = card.querySelector('h3').textContent;
        }
      };
    });

    document.getElementById('create-project-form').onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById('new-title').value.trim() || 'Untitled LaTeX Project';
      const owner_name = document.getElementById('new-owner').value.trim() || 'Owner';
      try {
        const res = await api('/api/projects', {
          method: 'POST',
          body: { title, owner_name, template: selectedTemplate },
        });
        navigate(`/project/${res.project.id}`);
      } catch (err) {
        showToast(err.message);
      }
    };

    const zipInput = document.getElementById('zip-input');
    document.getElementById('btn-import-zip').onclick = () => zipInput.click();
    zipInput.onchange = async () => {
      const file = zipInput.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      const ownerName = document.getElementById('new-owner').value.trim() || 'Owner';
      fd.append('owner_name', ownerName);
      try {
        showToast('Importing ZIP archive…');
        const res = await api('/api/projects/import-zip', { method: 'POST', body: fd });
        navigate(`/project/${res.project.id}`);
      } catch (err) {
        showToast(err.message);
      } finally {
        zipInput.value = '';
      }
    };

    document.querySelectorAll('.btn-open-proj').forEach((btn) => {
      btn.onclick = () => navigate(`/project/${btn.dataset.id}`);
    });
    document.querySelectorAll('.btn-del-proj').forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm('Delete this project permanently?')) return;
        try {
          await api(`/api/projects/${btn.dataset.id}`, { method: 'DELETE' });
          renderDashboard();
        } catch (err) {
          showToast(err.message);
        }
      };
    });
  } catch (err) {
    appEl.innerHTML = `<div class="dashboard"><p style="color:var(--red)">Failed to load: ${esc(err.message)}</p></div>`;
  }
}

// ---------------- Invite Redemption View ----------------

async function renderInvitePage(token) {
  appEl.innerHTML = `<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>`;
  try {
    const info = await api(`/api/invites/${encodeURIComponent(token)}`);
    if (!info.valid) {
      const reason = info.revoked
        ? t('inviteRevoked')
        : info.expired
          ? t('inviteExpired')
          : 'This invitation link is no longer valid.';
      appEl.innerHTML = `
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${esc(info.project_title)}</h2>
            <div class="badge red">${esc(reason)}</div>
            <button id="btn-go-home">${esc(t('backDashboard'))}</button>
          </div>
        </div>
      `;
      document.getElementById('btn-go-home').onclick = () => navigate('/');
      return;
    }

    appEl.innerHTML = `
      <div class="invite-page">
        <form id="join-form" class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <div>
            <div style="font-size:12px;color:var(--text-muted)">${esc(t('inviteHeading'))}</div>
            <h2 style="margin-top:4px">${esc(info.project_title)}</h2>
            ${info.label ? `<span class="badge accent" style="margin-top:6px">${esc(info.label)}</span>` : ''}
          </div>
          <label style="display:flex;flex-direction:column;gap:5px">
            <span style="font-size:12px;color:var(--text-muted)">${esc(t('authorNamePlaceholder'))}</span>
            <input type="text" id="join-name" placeholder="e.g. Linh, David…" required autofocus />
          </label>
          <button type="submit" class="primary" style="justify-content:center">${esc(t('joinProject'))}</button>
        </form>
      </div>
    `;

    document.getElementById('join-form').onsubmit = async (e) => {
      e.preventDefault();
      const display_name = document.getElementById('join-name').value.trim();
      try {
        const res = await api(`/api/invites/${encodeURIComponent(token)}/redeem`, {
          method: 'POST',
          body: { display_name },
        });
        navigate(`/project/${res.project.id}`);
      } catch (err) {
        showToast(err.message);
      }
    };
  } catch (err) {
    appEl.innerHTML = `
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${esc(t('inviteInvalid'))}</h2>
          <p style="color:var(--text-muted)">${esc(err.message)}</p>
          <button id="btn-go-home">${esc(t('backDashboard'))}</button>
        </div>
      </div>
    `;
    document.getElementById('btn-go-home').onclick = () => navigate('/');
  }
}

// ---------------- Full Collaborative IDE Workspace ----------------

async function renderWorkspace(projectId) {
  appEl.innerHTML = `<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>`;

  let boot;
  try {
    boot = await api(`/api/projects/${encodeURIComponent(projectId)}`);
  } catch (err) {
    appEl.innerHTML = `
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${esc(err.message)}</p>
          <button id="btn-back" class="primary">${esc(t('backDashboard'))}</button>
        </div>
      </div>
    `;
    document.getElementById('btn-back').onclick = () => navigate('/');
    return;
  }

  // Never persist AI API keys to browser storage; scrub any legacy key from older builds.
  localStorage.removeItem('rustlatex.ai.apiKey');

  // Workspace live state
  const state = {
    project: boot.project,
    me: boot.me,
    files: boot.files || [],
    members: boot.members || [],
    invites: boot.invites || [],
    latestBuild: boot.latest_build || null,
    comments: boot.comments || [],
    snapshots: boot.snapshots || [],
    chatMessages: boot.chat_messages || [],
    proposals: boot.proposals || [],
    proposalFilter: 'all', // 'all' | 'pending' | 'history'
    mcpTokens: boot.mcp_tokens || [],
    mcpAudit: boot.mcp_audit || [],
    aiSubTab: 'proposals', // 'proposals' | 'copilot' | 'ocr' | 'feed'
    aiBaseUrl: localStorage.getItem('rustlatex.ai.baseUrl') || 'http://localhost:11434/v1',
    aiModel: localStorage.getItem('rustlatex.ai.model') || 'qwen3-coder:latest',
    aiVisionModel: localStorage.getItem('rustlatex.ai.visionModel') || 'qwen3-vl:latest',
    aiApiKey: '', // Strictly in-memory for the active session; never written to disk/localStorage/SQLite
    aiCustomInst: '',
    aiLastReply: '',
    aiStreamText: '',
    aiThinkingText: '',
    aiModels: [],
    aiBusy: false,
    ocrImageUrl: '',
    ocrResult: '',
    ocrMode: 'equation',
    ocrBusy: false,
    openAlexQuery: '',
    openAlexResults: [],
    openAlexBusy: false,
    pdfPage: 1,
    pdfZoom: 'page-width',
    lastGoodPageCount: Math.max(
      1,
      Number(boot.last_good_page_count) ||
        (boot.latest_build?.status === 'succeeded' ? Number(boot.latest_build.page_count) : 0) ||
        1
    ),
    lastRenderedBuildId: boot.latest_build?.id || null,
    wordGoal: Number(localStorage.getItem(`rustlatex.goal.${projectId}`)) || 2500,
    readinessVenue: 'neurips',
    unreadChat: 0,
    availableEngines: boot.available_engines || [],
    isReadOnly: boot.me.role === 'viewer',
    fontSize: Number(localStorage.getItem('rustlatex.fontSize')) || 13.5,
    wordWrap: localStorage.getItem('rustlatex.wordWrap') !== 'false',
    searchQuery: '',
    replaceQuery: '',
    searchResults: [],
    filesContentMap: {}, // path -> string (for instant preview & autocomplete)
    activeFileId: null,
    sidebarTab: 'files',
    previewMode: 'instant', // 'instant' | 'pdf'
    syncStatus: 'connecting', // 'connecting' | 'synced' | 'syncing' | 'offline' | 'revoked'
    draftState: 'saved', // 'saving' | 'saved'
    draftConflict: null, // { oldEpoch, newEpoch, filePath, draftText } | null
    accessRevoked: false,
    isCompiling: false,
    onlinePeers: [],
    cursor: { line: 1, col: 1 },
    wordCount: 0,
    diagCollapsed: true,
    diagShowRaw: false,
    zenMode: false,
    autoCompile: false,
    tbRows: 3,
    tbCols: 3,
    tbGrid: {},
    pdfCacheBust: Date.now(),
  };

  if (pendingWorkspaceRestore && pendingWorkspaceRestore.projectId === projectId) {
    const r = pendingWorkspaceRestore;
    state.sidebarTab = r.sidebarTab || 'files';
    state.previewMode = r.previewMode || 'instant';
    state.zenMode = !!r.zenMode;
    state.searchQuery = r.searchQuery || '';
    state.replaceQuery = r.replaceQuery || '';
    state.tbRows = r.tbRows || 3;
    state.tbCols = r.tbCols || 3;
    state.tbGrid = r.tbGrid || {};
  }
  const restoreFileId =
    pendingWorkspaceRestore && pendingWorkspaceRestore.projectId === projectId
      ? pendingWorkspaceRestore.activeFileId
      : null;
  pendingWorkspaceRestore = null;

  // Preload all text files so Instant Preview, Outline, BibTeX, and \ref autocomplete work across the entire project!
  await Promise.all(
    state.files
      .filter((f) => !f.is_binary)
      .map(async (f) => {
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(f.id)}`);
          if (typeof res.content === 'string') {
            state.filesContentMap[f.path] = res.content;
          }
        } catch {
          // ignore
        }
      })
  );

  // Pick initial file (restored file if switching lang, else main_file, else first text file)
  const mainEntry =
    (restoreFileId && state.files.find((f) => f.id === restoreFileId)) ||
    state.files.find((f) => f.path === state.project.main_file) ||
    state.files.find((f) => !f.is_binary) ||
    state.files[0];
  state.activeFileId = mainEntry ? mainEntry.id : null;

  // Build static workspace DOM shell once
  appEl.innerHTML = `
    <div class="ide-shell">
      <header class="topbar">
        <div class="topbar-left">
          <button id="btn-back-dash" class="ghost sm" title="${esc(t('backDashboard'))}">← ${esc(t('backDashboard'))}</button>
          <input id="proj-title" type="text" class="project-title-input" value="${esc(state.project.title)}" ${state.me.role !== 'owner' ? 'readonly' : ''} />
          <span id="sync-badge" class="badge">…</span>
          ${state.isReadOnly ? `<span class="badge amber">${esc(t('readOnlyBadge'))}</span>` : ''}
        </div>
        <div class="topbar-center">
          <div id="avatar-stack" class="avatar-stack"></div>
          <button id="btn-share" class="sm">👥 ${esc(t('share'))}</button>
          <button id="btn-history" class="sm">🕘 ${esc(t('history'))}</button>
          <button id="btn-readiness" class="sm">📊 ${esc(t('readinessExport'))}</button>
          <button id="btn-git-mcp" class="sm">⚡ ${esc(t('gitMcp'))}</button>
          <button id="btn-export-zip" class="sm">📦 ${esc(t('exportZip'))}</button>
          <button id="btn-download-pdf" class="sm">⬇ ${esc(t('downloadPdf'))}</button>
        </div>
        <div class="topbar-right">
          <select id="engine-select" title="${esc(t('engine'))}" style="padding:4px 7px;font-size:12px">
            ${state.availableEngines
              .map(
                (e) =>
                  `<option value="${esc(e.id)}" ${e.id === state.project.compiler ? 'selected' : ''} ${!e.available ? 'disabled' : ''}>${esc(e.name)}${!e.available ? ' (N/A)' : ''}</option>`
              )
              .join('')}
          </select>
          <label class="auto-toggle" title="Auto-compile PDF after edits settle">
            <input type="checkbox" id="toggle-autocompile" />
            <span>${esc(t('autoCompile'))}</span>
          </label>
          <button id="btn-compile" class="primary sm">▶ ${esc(t('compile'))}</button>
          <button id="btn-theme" class="ghost sm" data-workspace-theme="1" title="${esc(t('themeLabel'))}: ${esc(currentTheme)}">◐</button>
          <button id="btn-lang" class="ghost sm">${getLang().toUpperCase()}</button>
        </div>
      </header>

      <div id="revoked-banner" class="revoked-alert" style="display:none">
        <span>⚠ ${esc(t('revokedBanner'))}</span>
        <button id="btn-revoked-home" class="sm">${esc(t('backDashboard'))}</button>
      </div>

      <div id="ide-body" class="ide-body">
        <aside class="activity-rail">
          <button class="rail-btn active" data-tab="files" title="${esc(t('tabFiles'))}">📁</button>
          <button class="rail-btn" data-tab="search" title="${esc(t('tabSearch'))} (Ctrl+Shift+F)">🔍</button>
          <button class="rail-btn" data-tab="outline" title="${esc(t('tabOutline'))}">☰</button>
          <button class="rail-btn" data-tab="bibtex" title="${esc(t('tabBibtex'))}">📚</button>
          <button class="rail-btn" data-tab="symbols" title="${esc(t('tabSymbols'))}">∑</button>
          <button class="rail-btn" data-tab="comments" title="${esc(t('tabComments'))}">💬<span id="comments-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="chat" title="${esc(t('tabChat'))}">🗨<span id="chat-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="ai" title="${esc(t('tabAi'))}">🤖<span id="proposals-badge" class="rail-badge" style="display:none">0</span></button>
        </aside>

        <aside class="sidebar">
          <div id="sidebar-header" class="sidebar-header"></div>
          <div id="sidebar-content" class="sidebar-content"></div>
        </aside>

        <div class="workspace-split" id="workspace-split">
          <section class="editor-pane" id="editor-pane">
            <div class="editor-toolbar">
              <div class="editor-toolbar-group">
                <button class="ghost sm" id="fmt-bold" title="Bold (Ctrl+B)"><b>B</b></button>
                <button class="ghost sm" id="fmt-italic" title="Italic (Ctrl+I)"><i>I</i></button>
                <button class="ghost sm" id="fmt-math" title="Inline Math">$x$</button>
                <button class="ghost sm" id="fmt-eq" title="Equation Block">Eq</button>
                <button class="ghost sm" id="fmt-cite" title="Insert Citation">\\cite</button>
                <button class="ghost sm" id="fmt-comment" title="${esc(t('addComment'))}">💬+</button>
              </div>
              <div class="editor-toolbar-group">
                <span id="active-file-label" class="badge" style="font-family:var(--font-mono)"></span>
                <button class="ghost sm" id="btn-font-dec" title="Smaller font">A-</button>
                <button class="ghost sm" id="btn-font-inc" title="Larger font">A+</button>
                <button class="ghost sm" id="btn-wrap" title="Toggle word wrap">↩</button>
                <button class="ghost sm" id="btn-cmd-palette" title="${esc(t('commandPalette'))}">⌘K</button>
                <button class="ghost sm" id="btn-zen" title="${esc(t('zenMode'))}">⛶</button>
              </div>
            </div>
            <div id="draft-conflict-banner" class="preview-banner amber" style="display:none"></div>
            <div style="flex:1;position:relative;min-height:0;display:flex;flex-direction:column">
              <div id="editor-mount" class="editor-mount"></div>
              <div id="math-float" class="math-float-preview" style="display:none"></div>
            </div>
            <div id="diag-drawer" class="diag-drawer collapsed">
              <div id="diag-header" class="diag-header"></div>
              <div id="diag-body" style="display:none;overflow:auto;flex:1"></div>
            </div>
          </section>

          <div class="splitter" id="splitter"></div>

          <section class="preview-pane" id="preview-pane">
            <div class="preview-header">
              <div class="segmented">
                <button id="mode-instant" class="active">⚡ ${esc(t('instantPreview'))}</button>
                <button id="mode-pdf">📄 ${esc(t('compiledPdf'))}</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
                <button id="btn-print-katex" class="ghost sm" title="${esc(t('printPdf'))}">🖨</button>
              </div>
            </div>
            <div id="preview-banner-slot"></div>
            <div id="preview-body" style="flex:1;display:flex;min-height:0;overflow:hidden"></div>
          </section>
        </div>
      </div>

      <footer class="statusbar">
        <div class="statusbar-group">
          <span id="sb-pos">Ln 1, Col 1</span>
          <span id="sb-words">0 ${esc(t('words'))}</span>
          <button id="sb-goal" class="word-goal-btn" title="Click to set writing word goal">
            <span id="sb-goal-label">${esc(t('wordGoal'))}: 0/${state.wordGoal}</span>
            <span class="word-goal-bar"><span id="sb-goal-fill" class="word-goal-fill" style="width:0%"></span></span>
          </button>
          <span id="sb-main">${esc(t('mainLabel'))}: ${esc(state.project.main_file)}</span>
        </div>
        <div class="statusbar-group">
          <span id="sb-rev">${esc(t('rev'))} #${state.project.revision}</span>
          <span>RustLaTex v0.6 · MIT</span>
        </div>
      </footer>
    </div>
    <div id="modal-root"></div>
    <input type="file" id="hidden-file-upload" multiple style="display:none" />
  `;

  // ---------------- WebSocket Connection with Auto-Reconnect ----------------

  let ws = null;
  let reconnectTimer = null;
  let autoCompileTimer = null;
  let reconnectAttempts = 0;
  let wsReady = false;
  let editorCtrl = null;
  let disposed = false;

  window.__rustlatexGetFullDoc = () => (editorCtrl ? editorCtrl.getText() : null);

  function sendWs(payload) {
    if (state.accessRevoked || !wsReady || !ws || ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }

  function renderDraftConflictBanner() {
    const el = document.getElementById('draft-conflict-banner');
    if (!el) return;
    const conflict = state.draftConflict;
    if (!conflict) {
      el.style.display = 'none';
      el.innerHTML = '';
      delete el.dataset.oldEpoch;
      delete el.dataset.newEpoch;
      return;
    }
    el.style.display = 'flex';
    el.dataset.oldEpoch = String(conflict.oldEpoch);
    el.dataset.newEpoch = String(conflict.newEpoch);
    el.innerHTML = `
      <span>⚠ ${esc(t('draftConflictPrefix'))} v${esc(conflict.oldEpoch)} (${esc(conflict.filePath)}) ${esc(t('draftConflictMiddle'))} v${esc(conflict.newEpoch)}.</span>
      <span style="display:flex;gap:6px;flex-shrink:0">
        ${conflict.draftText ? `<button id="btn-copy-conflict-draft" class="sm">${esc(t('copyOfflineDraft'))}</button>` : ''}
        <button id="btn-dismiss-conflict-draft" class="ghost sm">${esc(t('dismiss'))}</button>
      </span>
    `;
    const copyBtn = document.getElementById('btn-copy-conflict-draft');
    if (copyBtn) {
      copyBtn.onclick = () => {
        navigator.clipboard?.writeText(conflict.draftText).catch(() => {});
        showToast(t('copiedOfflineDraft'));
      };
    }
    const dismissBtn = document.getElementById('btn-dismiss-conflict-draft');
    if (dismissBtn) {
      dismissBtn.onclick = () => {
        state.draftConflict = null;
        renderDraftConflictBanner();
      };
    }
  }

  function updateSyncBadge() {
    const el = document.getElementById('sync-badge');
    if (!el) return;
    if (state.syncStatus === 'revoked') {
      el.className = 'badge red';
      el.dataset.draftState = state.draftState;
      el.innerHTML = `<span class="dot"></span> ${esc(t('revoked'))}`;
    } else if (state.syncStatus === 'offline') {
      el.className = 'badge amber';
      el.dataset.draftState = state.draftState;
      const label = state.draftState === 'saving' ? t('offlineSaving') : t('offline');
      el.innerHTML = `<span class="dot"></span> ${esc(label)}`;
    } else if (state.syncStatus === 'syncing') {
      el.className = 'badge amber';
      el.dataset.draftState = state.draftState;
      el.innerHTML = `<span class="dot"></span> ${esc(t('syncing'))}`;
    } else if (state.syncStatus === 'synced') {
      el.className = 'badge accent';
      el.dataset.draftState = state.draftState === 'saving' ? 'saving' : 'synced';
      el.innerHTML = `<span class="dot"></span> ${esc(t('synced'))} · #${state.project.revision}`;
    } else {
      el.className = 'badge';
      el.dataset.draftState = state.draftState;
      el.innerHTML = `<span class="dot"></span> ${esc(t('connecting'))}`;
    }
    const revEl = document.getElementById('sb-rev');
    if (revEl) revEl.textContent = `${t('rev')} #${state.project.revision}`;
  }

  function connectWs() {
    if (disposed || state.accessRevoked) return;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/projects/${encodeURIComponent(projectId)}`;
    const reconnecting = ws !== null;
    const socket = new WebSocket(url);
    ws = socket;
    wsReady = false;

    ws.onopen = async () => {
      // File replacements can advance doc_epoch while this client is offline.
      const filesReady = !reconnecting || await reloadProjectFiles();
      if (disposed || ws !== socket || socket.readyState !== WebSocket.OPEN) return;
      if (!filesReady) {
        socket.close();
        return;
      }
      wsReady = true;
      reconnectAttempts = 0;
      state.syncStatus =
        editorCtrl && (editorCtrl.hasUnsyncedDraft() || !editorCtrl.wsSynced) ? 'syncing' : 'synced';
      updateSyncBadge();
      if (editorCtrl) {
        editorCtrl.requestServerSync();
      }
    };

    ws.onmessage = async (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      switch (msg.type) {
        case 'welcome':
          if (typeof msg.revision === 'number') state.project.revision = msg.revision;
          if (msg.last_good_revision !== undefined) state.project.last_good_revision = msg.last_good_revision;
          updateSyncBadge();
          renderPreviewBannerAndMeta();
          break;
        case 'presence':
          state.onlinePeers = msg.peers || [];
          renderAvatars();
          updateFilePeerDots();
          break;
        case 'sync_state':
          if (typeof msg.revision === 'number') state.project.revision = msg.revision;
          if (editorCtrl && editorCtrl.fileId === msg.file_id) {
            editorCtrl.handleServerSyncState(msg.update_b64, msg.server_sv_b64, msg.doc_epoch);
          }
          updateSyncBadge();
          break;
        case 'epoch_mismatch':
          if (typeof msg.revision === 'number') state.project.revision = msg.revision;
          if (editorCtrl && editorCtrl.fileId === msg.file_id) {
            editorCtrl.handleEpochMismatch(msg.server_epoch);
          }
          updateSyncBadge();
          break;
        case 'ack':
          if (typeof msg.revision === 'number') state.project.revision = msg.revision;
          if (editorCtrl && editorCtrl.fileId === msg.file_id) {
            editorCtrl.handleAck(msg.client_msg_id);
          }
          updateSyncBadge();
          renderPreviewBannerAndMeta();
          break;
        case 'doc_update':
          if (typeof msg.revision === 'number') state.project.revision = msg.revision;
          if (editorCtrl && editorCtrl.fileId === msg.file_id) {
            editorCtrl.handleRemoteUpdate(msg.update_b64, msg.doc_epoch);
          } else {
            // Background text file updated by teammate: refresh cache for instant preview
            const f = state.files.find((x) => x.id === msg.file_id);
            if (f && !f.is_binary) {
              api(`/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(f.id)}`)
                .then((r) => {
                  if (typeof r.content === 'string') {
                    state.filesContentMap[f.path] = r.content;
                    scheduleInstantPreview();
                  }
                })
                .catch(() => {});
            }
          }
          updateSyncBadge();
          renderPreviewBannerAndMeta();
          break;
        case 'awareness_update':
          if (
            editorCtrl &&
            editorCtrl.fileId === msg.file_id &&
            (typeof msg.doc_epoch !== 'number' || editorCtrl.docEpoch === msg.doc_epoch)
          ) {
            editorCtrl.handleRemoteAwareness(msg.update_b64);
          }
          break;
        case 'awareness_remove':
          if (editorCtrl && editorCtrl.fileId === msg.file_id) {
            editorCtrl.handleRemoveAwareness(msg.client_ids);
          }
          break;
        case 'file_changed':
        case 'files_uploaded':
        case 'project_restored':
          await reloadProjectFiles(msg.type === 'project_restored');
          if (msg.type === 'project_restored') {
            const restoredRev = Number(msg.revision || 0);
            if (!restoredRev || restoredRev !== lastRestoredRevision) {
              if (restoredRev) lastRestoredRevision = restoredRev;
              showToast(`Restored snapshot by ${msg.restored_by || 'teammate'}`);
            }
          }
          break;
        case 'project_updated':
          if (msg.project) {
            state.project = msg.project;
            const titleEl = document.getElementById('proj-title');
            if (titleEl && document.activeElement !== titleEl) titleEl.value = state.project.title;
            const sbMain = document.getElementById('sb-main');
            if (sbMain) sbMain.textContent = `${t('mainLabel')}: ${state.project.main_file}`;
            renderSidebar();
            scheduleInstantPreview();
          }
          break;
        case 'build_started':
          state.isCompiling = true;
          state.latestBuild = msg.build;
          updateCompileButton();
          break;
        case 'build_finished':
          state.isCompiling = false;
          state.latestBuild = msg.build;
          if (msg.build?.status === 'succeeded' && msg.build.page_count > 0) {
            state.lastGoodPageCount = msg.build.page_count;
          }
          if (msg.project) state.project = msg.project;
          updateCompileButton();
          renderDiagnosticsDrawer(msg.build.status === 'failed');
          renderPreviewBannerAndMeta();
          if (msg.build?.id && msg.build.id !== state.lastRenderedBuildId) {
            state.lastRenderedBuildId = msg.build.id;
            if (msg.build.status === 'succeeded') {
              state.pdfCacheBust = Date.now();
            }
            if (state.previewMode === 'pdf') {
              renderPreviewBody();
            }
          }
          break;
        case 'comment_added':
          if (msg.comment && !state.comments.some((c) => c.id === msg.comment.id)) {
            state.comments.unshift(msg.comment);
            updateCommentsBadge();
            if (state.sidebarTab === 'comments') renderSidebar();
          }
          break;
        case 'comment_updated':
          if (msg.comment) {
            state.comments = state.comments.map((c) => (c.id === msg.comment.id ? msg.comment : c));
            updateCommentsBadge();
            if (state.sidebarTab === 'comments') renderSidebar();
          }
          break;
        case 'comment_deleted':
          state.comments = state.comments.filter((c) => c.id !== msg.comment_id);
          updateCommentsBadge();
          if (state.sidebarTab === 'comments') renderSidebar();
          break;
        case 'snapshot_created':
          if (msg.snapshot && !state.snapshots.some((s) => s.id === msg.snapshot.id)) {
            state.snapshots.unshift(msg.snapshot);
            if (
              document.getElementById('snap-list') &&
              document.activeElement?.id !== 'snap-label'
            ) {
              const curBase = document.querySelector('.snap-item.active')?.dataset.id || null;
              const curTarget = document.getElementById('snap-compare-target')?.value || '';
              openHistoryModal(curBase, curTarget);
            }
          }
          break;
        case 'chat_message':
          if (msg.message && !state.chatMessages.some((m) => m.id === msg.message.id)) {
            state.chatMessages.push(msg.message);
            if (state.sidebarTab === 'chat') {
              renderSidebar();
            } else if (msg.message.author_member_id !== state.me.id) {
              state.unreadChat++;
              updateChatBadge();
            }
          }
          break;
        case 'proposal_created':
          if (msg.proposal && !state.proposals.some((p) => p.id === msg.proposal.id)) {
            state.proposals.unshift(msg.proposal);
            updateProposalsBadge();
            showToast(`🤖 New AI Proposal: ${msg.proposal.title}`);
            if (state.sidebarTab === 'ai') renderSidebar();
          }
          break;
        case 'proposal_updated':
          if (msg.proposal) {
            state.proposals = state.proposals.map((p) => (p.id === msg.proposal.id ? msg.proposal : p));
            updateProposalsBadge();
            if (state.sidebarTab === 'ai') renderSidebar();
          }
          break;
        case 'mcp_audit':
          if (msg.entry) {
            state.mcpAudit.unshift(msg.entry);
            if (state.mcpAudit.length > 60) state.mcpAudit.pop();
            if (state.sidebarTab === 'ai' && state.aiSubTab === 'feed') renderSidebar();
          }
          break;
        case 'member_joined':
          if (msg.member && !state.members.some((m) => m.id === msg.member.id)) {
            state.members.push(msg.member);
            showToast(`${msg.member.display_name} joined the project`);
          }
          break;
        case 'member_revoked':
          state.members = state.members.map((m) =>
            m.id === msg.member_id ? { ...m, revoked_at: new Date().toISOString() } : m
          );
          break;
        case 'revoked':
          handleRevoked();
          break;
        case 'error':
          if (msg.client_msg_id && editorCtrl) {
            editorCtrl.handleAck(msg.client_msg_id);
            updateSyncBadge();
          }
          if (msg.message) {
            showToast(msg.message, 'error');
          }
          break;
      }
    };

    ws.onclose = (ev) => {
      if (disposed) return;
      if (ws === socket) {
        wsReady = false;
      }
      editorCtrl?.handleDisconnected();
      if (ev.code === 4003 || state.accessRevoked) {
        handleRevoked();
        return;
      }
      state.syncStatus = 'offline';
      updateSyncBadge();
      const delay = Math.min(1000 * Math.pow(1.6, reconnectAttempts++), 8000);
      reconnectTimer = setTimeout(connectWs, delay);
    };
  }

  function handleRevoked() {
    state.accessRevoked = true;
    state.syncStatus = 'revoked';
    if (reconnectTimer) clearTimeout(reconnectTimer);
    updateSyncBadge();
    const banner = document.getElementById('revoked-banner');
    if (banner) banner.style.display = 'flex';
  }

  const onBrowserOnline = () => {
    if (!state.accessRevoked) connectWs();
  };
  const onBrowserOffline = () => {
    if (!state.accessRevoked) {
      state.syncStatus = 'offline';
      updateSyncBadge();
    }
  };
  const onGlobalOcrPaste = (ev) => {
    if (state.sidebarTab !== 'ai' || state.aiSubTab !== 'ocr') return;
    const items = Array.from(ev.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (!imgItem) return;
    const file = imgItem.getAsFile();
    if (!file) return;
    ev.preventDefault();
    const reader = new FileReader();
    reader.onload = () => {
      state.ocrImageUrl = String(reader.result || '');
      state.ocrResult = '';
      renderSidebar();
    };
    reader.readAsDataURL(file);
  };
  function setZenMode(enabled) {
    state.zenMode = !!enabled;
    document.getElementById('ide-body')?.classList.toggle('zen', state.zenMode);
    document.getElementById('btn-zen')?.classList.toggle('active', state.zenMode);
  }

  function openSidebarTab(tab) {
    if (state.zenMode) setZenMode(false);
    state.sidebarTab = tab;
    renderSidebar();
  }

  function openProjectSearch() {
    openSidebarTab('search');
    setTimeout(() => {
      const inp = document.getElementById('proj-search-input');
      if (inp) {
        inp.focus();
        inp.select();
      }
    }, 30);
  }

  const onGlobalKeydown = (ev) => {
    if (ev.key === 'Escape' && document.getElementById('modal-backdrop')) {
      ev.preventDefault();
      closeModal();
      return;
    }
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      openCommandPalette();
      return;
    }
    if (mod && ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'f') {
      ev.preventDefault();
      openProjectSearch();
    }
  };
  window.addEventListener('online', onBrowserOnline);
  window.addEventListener('offline', onBrowserOffline);
  window.addEventListener('paste', onGlobalOcrPaste);
  window.addEventListener('keydown', onGlobalKeydown);

  captureWorkspaceState = () => ({
    projectId,
    activeFileId: state.activeFileId,
    sidebarTab: state.sidebarTab,
    previewMode: state.previewMode,
    zenMode: state.zenMode,
    searchQuery: state.searchQuery,
    replaceQuery: state.replaceQuery,
    tbRows: state.tbRows,
    tbCols: state.tbCols,
    tbGrid: { ...state.tbGrid },
  });

  activeWorkspaceCleanup = () => {
    disposed = true;
    captureWorkspaceState = null;
    delete window.__rustlatexGetFullDoc;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (autoCompileTimer) clearTimeout(autoCompileTimer);
    window.removeEventListener('online', onBrowserOnline);
    window.removeEventListener('offline', onBrowserOffline);
    window.removeEventListener('paste', onGlobalOcrPaste);
    window.removeEventListener('keydown', onGlobalKeydown);
    if (editorCtrl) {
      editorCtrl.destroy();
      editorCtrl = null;
    }
    if (ws) {
      ws.onclose = null;
      ws.close();
      ws = null;
    }
  };

  // ---------------- Project Meta (for Autocomplete & Linter) ----------------

  function getProjectMeta() {
    const { outline, labels } = extractProjectOutlineAndLabels(
      state.filesContentMap,
      state.project.main_file
    );
    const { entries: citations } = parseBibEntries(state.filesContentMap);
    const texFiles = state.files.filter((f) => f.path.toLowerCase().endsWith('.tex')).map((f) => f.path);
    const imageFiles = state.files
      .filter((f) => /\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(f.path))
      .map((f) => f.path);
    return { outline, labels, citations, texFiles, imageFiles };
  }

  // ---------------- Open File in CodeMirror 6 or Binary Viewer ----------------

  function openFile(fileId, jumpLine = null) {
    const file = state.files.find((f) => f.id === fileId);
    if (!file) return;

    const sameFile =
      state.activeFileId === fileId &&
      editorCtrl &&
      editorCtrl.docEpoch === (file.doc_epoch || 1) &&
      !file.is_binary;
    if (sameFile) {
      if (jumpLine) editorCtrl.jumpToLine(jumpLine);
      return;
    }

    if (editorCtrl) {
      editorCtrl.destroy();
      editorCtrl = null;
    }

    state.activeFileId = fileId;
    const mount = document.getElementById('editor-mount');
    const fileLabel = document.getElementById('active-file-label');
    if (fileLabel) fileLabel.textContent = file.path;

    renderSidebar();

    if (file.is_binary) {
      const rawUrl = `/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(file.id)}/raw`;
      const isImg = file.mime_type.startsWith('image/');
      mount.innerHTML = `
        <div class="binary-viewer">
          ${isImg ? `<img src="${rawUrl}" alt="${esc(file.path)}" />` : `<div style="font-size:48px">📎</div>`}
          <div style="font-family:var(--font-mono);font-size:13px">${esc(file.path)} (${(file.size_bytes / 1024).toFixed(1)} KB)</div>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-img-tex" class="primary sm">Copy \\includegraphics</button>
            <a href="${rawUrl}" download="${esc(file.path.split('/').pop())}" style="text-decoration:none"><button class="sm">Download</button></a>
          </div>
        </div>
      `;
      document.getElementById('btn-copy-img-tex').onclick = () => {
        const snippet = `\\begin{figure}[h]\n\\centering\n\\includegraphics[width=0.8\\linewidth]{${file.path}}\n\\caption{Caption}\n\\end{figure}`;
        navigator.clipboard?.writeText(snippet);
        showToast('Copied \\includegraphics figure snippet!');
      };
      return;
    }

    editorCtrl = new CollabEditorController({
      mountEl: mount,
      projectId,
      member: state.me,
      fileId: file.id,
      filePath: file.path,
      docEpoch: file.doc_epoch || 1,
      readOnly: state.isReadOnly,
      fontSize: state.fontSize,
      wordWrap: state.wordWrap,
      initialJumpLine: jumpLine,
      sendWs,
      getProjectMeta,
      onTextChange: (text) => {
        state.filesContentMap[file.path] = text;
        state.wordCount = countLatexWords(text);
        const wEl = document.getElementById('sb-words');
        if (wEl) wEl.textContent = `${state.wordCount} ${t('words')}`;
        updateWordGoalBar();
        scheduleInstantPreview();
        if (state.sidebarTab === 'outline' || state.sidebarTab === 'bibtex') {
          scheduleSidebarRefresh();
        }
        if (state.autoCompile && !state.accessRevoked) {
          clearTimeout(autoCompileTimer);
          autoCompileTimer = setTimeout(() => {
            if (!state.isCompiling && !disposed) triggerCompile(true);
          }, 1200);
        }
      },
      onCursorChange: (pos) => {
        state.cursor = pos;
        const posEl = document.getElementById('sb-pos');
        if (posEl) posEl.textContent = `Ln ${pos.line}, Col ${pos.col}`;
        highlightPreviewForCursor(file.path, pos.line);
        updateCopilotSelectionUi();
      },
      onMathAtCursor: (mathInfo) => {
        const floatEl = document.getElementById('math-float');
        if (!floatEl) return;
        if (!mathInfo || !mathInfo.tex) {
          floatEl.style.display = 'none';
          return;
        }
        const macros = extractMathMacros(state.filesContentMap);
        floatEl.innerHTML = `<div class="math-float-label">Live KaTeX Preview</div>${renderMathSnippetHtml(mathInfo.tex, mathInfo.displayMode, macros)}`;
        floatEl.style.display = 'block';
      },
      onSyncStateChange: (status) => {
        if (!state.accessRevoked) {
          state.syncStatus = status;
          updateSyncBadge();
        }
      },
      onDraftStateChange: (draftState) => {
        state.draftState = draftState;
        updateSyncBadge();
      },
      onEpochConflict: (info) => {
        state.draftConflict = info;
        renderDraftConflictBanner();
      },
      onEpochMismatch: () => {
        if (!disposed) {
          reloadProjectFiles(true);
        }
      },
      onCompileShortcut: () => triggerCompile(false),
      onCommandPaletteShortcut: () => openCommandPalette(),
      onProjectSearchShortcut: () => openProjectSearch(),
    });
    if (state.draftConflict && state.draftConflict.filePath !== file.path) {
      state.draftConflict = null;
      renderDraftConflictBanner();
    }
    state.draftState = editorCtrl.getDraftState();
    updateSyncBadge();
  }

  function openFileByPath(path, jumpLine = null) {
    const found = state.files.find((f) => f.path === path);
    if (found) openFile(found.id, jumpLine);
  }

  let reloadFilesDrainPromise = null;
  let reloadFilesQueued = false;
  let reloadFilesQueuedForce = false;
  let lastLoadedProjectRevision = Number(boot.project?.revision || 0);
  let lastRestoredRevision = 0;

  async function flushPendingEditorEdits(timeoutMs = 5000) {
    if (editorCtrl && editorCtrl.hasPendingEdits()) {
      try {
        await editorCtrl.waitForPersisted(timeoutMs);
      } catch {
        // Proceed with server state if offline/timed out
      }
    }
  }

  async function runReloadProjectFiles(forceReopen = false) {
    try {
      const prevActivePath =
        state.files.find((f) => f.id === state.activeFileId)?.path || null;
      const fresh = await api(`/api/projects/${encodeURIComponent(projectId)}`);
      const freshRev = Number(fresh.project?.revision || 0);
      const revChanged = freshRev !== lastLoadedProjectRevision;
      lastLoadedProjectRevision = freshRev;
      state.project = fresh.project;
      state.files = fresh.files || [];
      const newMap = {};
      await Promise.all(
        state.files
          .filter((f) => !f.is_binary)
          .map(async (f) => {
            const fEpochChanged =
              editorCtrl && editorCtrl.fileId === f.id && editorCtrl.docEpoch !== (f.doc_epoch || 1);
            if (!(forceReopen && revChanged) && !fEpochChanged && editorCtrl && editorCtrl.fileId === f.id) {
              newMap[f.path] = editorCtrl.getText();
              return;
            }
            const r = await api(`/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(f.id)}`);
            if (typeof r.content === 'string') newMap[f.path] = r.content;
          })
      );
      state.filesContentMap = newMap;
      const activeFresh = state.files.find((f) => f.id === state.activeFileId);
      const epochChanged =
        activeFresh && editorCtrl && editorCtrl.docEpoch !== (activeFresh.doc_epoch || 1);
      if ((forceReopen && revChanged) || epochChanged || !activeFresh) {
        if (editorCtrl) {
          editorCtrl.destroy({ flush: false });
          editorCtrl = null;
        }
        const next =
          activeFresh ||
          (prevActivePath && state.files.find((f) => f.path === prevActivePath)) ||
          state.files.find((f) => f.path === state.project.main_file) ||
          state.files[0];
        if (next) openFile(next.id);
      } else {
        renderSidebar();
      }
      scheduleInstantPreview();
      updateSyncBadge();
      return true;
    } catch {
      return false;
    }
  }

  async function reloadProjectFiles(forceReopen = false) {
    if (reloadFilesDrainPromise) {
      reloadFilesQueued = true;
      reloadFilesQueuedForce = reloadFilesQueuedForce || forceReopen;
      return reloadFilesDrainPromise;
    }
    reloadFilesDrainPromise = (async () => {
      let nextForce = forceReopen;
      while (true) {
        const loaded = await runReloadProjectFiles(nextForce);
        if (!reloadFilesQueued) return loaded;
        nextForce = reloadFilesQueuedForce;
        reloadFilesQueued = false;
        reloadFilesQueuedForce = false;
      }
    })();
    try {
      return await reloadFilesDrainPromise;
    } finally {
      reloadFilesDrainPromise = null;
    }
  }

  // ---------------- Preview Pane (Instant KaTeX + Compiled PDF) ----------------

  let previewTimer = null;
  function scheduleInstantPreview() {
    if (state.previewMode !== 'instant') return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      renderPreviewBody();
    }, 20);
  }

  function highlightPreviewForCursor(filePath, lineNum) {
    if (state.previewMode !== 'instant') return;
    const sheet = document.querySelector('#preview-body .paper-sheet');
    if (!sheet) return;
    const nodes = sheet.querySelectorAll('[data-src-file][data-src-line]');
    let best = null;
    let bestLine = -1;
    for (const el of nodes) {
      if (el.getAttribute('data-src-file') !== filePath) continue;
      const ln = Number(el.getAttribute('data-src-line'));
      if (ln <= lineNum && ln >= bestLine) {
        bestLine = ln;
        best = el;
      }
    }
    sheet.querySelectorAll('.paper-src-active').forEach((n) => n.classList.remove('paper-src-active'));
    if (best) {
      best.classList.add('paper-src-active');
    }
  }

  function renderPreviewBannerAndMeta() {
    const metaEl = document.getElementById('preview-meta');
    const bannerSlot = document.getElementById('preview-banner-slot');
    if (!metaEl || !bannerSlot) return;

    const latest = state.latestBuild;
    const goodRev = state.project.last_good_revision;
    const curRev = state.project.revision;

    let metaBits = [];
    if (goodRev != null) {
      metaBits.push(`<span class="badge accent">PDF rev #${goodRev}</span>`);
    }
    if (latest && latest.duration_ms != null) {
      metaBits.push(`<span class="badge">${esc(latest.engine)} · ${latest.duration_ms}ms</span>`);
    }
    metaEl.innerHTML = metaBits.join('');

    let bannerHtml = '';
    if (latest && latest.status === 'failed') {
      const errCount = (latest.diagnostics || []).filter((d) => d.severity === 'error').length;
      bannerHtml = `
        <div class="preview-banner red">
          <span>✕ ${esc(t('failedPdfBanner'))} (build rev #${latest.source_revision}, ${errCount} error${errCount === 1 ? '' : 's'}${goodRev != null ? ` · showing rev #${goodRev}` : ''})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `;
    } else if (goodRev != null && curRev > goodRev) {
      bannerHtml = `
        <div class="preview-banner amber">
          <span>⚠ ${esc(t('stalePdfBanner'))} (PDF #${goodRev} → Doc #${curRev})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `;
    }
    bannerSlot.innerHTML = bannerHtml;
    const showErrBtn = document.getElementById('btn-show-errors');
    if (showErrBtn) {
      showErrBtn.onclick = () => {
        state.diagCollapsed = false;
        renderDiagnosticsDrawer(true);
      };
    }
    const recompBtn = document.getElementById('btn-banner-recompile');
    if (recompBtn) recompBtn.onclick = () => triggerCompile();
  }

  function renderPreviewBody() {
    const body = document.getElementById('preview-body');
    if (!body) return;

    if (state.previewMode === 'instant') {
      const scrollEl = body.querySelector('.preview-scroll');
      const prevScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      const html = renderInstantLatexHtml({
        mainFile: state.project.main_file,
        filesContentMap: state.filesContentMap,
        fileEntries: state.files,
        projectId,
      });
      body.innerHTML = `<div class="preview-scroll">${html}</div>`;
      const nextScroll = body.querySelector('.preview-scroll');
      if (nextScroll) {
        nextScroll.scrollTop = prevScrollTop;
        nextScroll.onclick = (e) => {
          const target = e.target.closest('[data-src-line]');
          if (!target) return;
          const file = target.getAttribute('data-src-file');
          const line = Number(target.getAttribute('data-src-line'));
          if (file && line) openFileByPath(file, line);
        };
      }
      return;
    }

    // Compiled PDF view with Bidirectional SyncTeX Toolbar
    if (!state.project.last_good_build_id) {
      body.innerHTML = `
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${esc(t('noPdfYet'))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${esc(t('compile'))}</button>
        </div>
      `;
      document.getElementById('btn-empty-compile').onclick = () => triggerCompile();
      return;
    }

    const totalPages = Math.max(
      1,
      state.lastGoodPageCount ||
        (state.latestBuild?.status === 'succeeded' ? state.latestBuild.page_count : 0) ||
        1
    );
    state.pdfPage = Math.max(1, Math.min(state.pdfPage, totalPages));
    const zoomParam = state.pdfZoom === 'page-width' ? 'page-width' : state.pdfZoom;
    const pdfUrl = `/api/projects/${encodeURIComponent(projectId)}/pdf?b=${encodeURIComponent(state.project.last_good_build_id)}&t=${state.pdfCacheBust}#page=${state.pdfPage}&zoom=${encodeURIComponent(zoomParam)}`;
    body.innerHTML = `
      <div class="pdf-viewer-wrap">
        <div class="pdf-toolbar">
          <div class="pdf-toolbar-group">
            <button id="btn-synctex-forward" class="sm primary" title="Jump PDF to current editor cursor (SyncTeX)">🎯 ${esc(t('synctexForward'))}</button>
            <button id="btn-synctex-reverse" class="sm" title="Jump editor to start of this PDF page (SyncTeX)">↩ ${esc(t('synctexReverse'))}</button>
          </div>
          <div class="pdf-toolbar-group">
            <button id="btn-pdf-prev" class="sm" title="Previous page" ${state.pdfPage <= 1 ? 'disabled' : ''}>‹</button>
            <label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--text-muted)">
              Pg
              <input type="number" id="pdf-page-input" min="1" max="${totalPages}" value="${state.pdfPage}" style="width:48px;padding:2px 5px;font-size:11.5px" />
              / ${totalPages}
            </label>
            <button id="btn-pdf-next" class="sm" title="Next page" ${state.pdfPage >= totalPages ? 'disabled' : ''}>›</button>
            <select id="pdf-zoom-select" style="padding:2px 5px;font-size:11.5px">
              <option value="page-width" ${state.pdfZoom === 'page-width' ? 'selected' : ''}>Fit Width</option>
              <option value="page-fit" ${state.pdfZoom === 'page-fit' ? 'selected' : ''}>Fit Page</option>
              <option value="100" ${state.pdfZoom === '100' ? 'selected' : ''}>100%</option>
              <option value="125" ${state.pdfZoom === '125' ? 'selected' : ''}>125%</option>
              <option value="150" ${state.pdfZoom === '150' ? 'selected' : ''}>150%</option>
            </select>
          </div>
        </div>
        <iframe class="pdf-frame" src="${pdfUrl}" title="Compiled PDF"></iframe>
      </div>
    `;

    document.getElementById('btn-synctex-forward').onclick = () => syncCursorToPdf();
    document.getElementById('btn-synctex-reverse').onclick = () => syncPdfPageToSource(state.pdfPage);
    document.getElementById('btn-pdf-prev').onclick = () => {
      if (state.pdfPage > 1) {
        state.pdfPage -= 1;
        renderPreviewBody();
      }
    };
    document.getElementById('btn-pdf-next').onclick = () => {
      if (state.pdfPage < totalPages) {
        state.pdfPage += 1;
        renderPreviewBody();
      }
    };
    document.getElementById('pdf-page-input').onchange = (e) => {
      state.pdfPage = Math.max(1, Math.min(totalPages, Number(e.target.value) || 1));
      renderPreviewBody();
    };
    document.getElementById('pdf-zoom-select').onchange = (e) => {
      state.pdfZoom = e.target.value;
      renderPreviewBody();
    };
  }

  function updateWordGoalBar() {
    let totalWords = 0;
    for (const [p, txt] of Object.entries(state.filesContentMap)) {
      if (p.toLowerCase().endsWith('.tex')) totalWords += countLatexWords(txt);
    }
    const goal = Math.max(100, state.wordGoal || 2500);
    const pct = Math.min(100, Math.round((totalWords / goal) * 100));
    const lbl = document.getElementById('sb-goal-label');
    const fill = document.getElementById('sb-goal-fill');
    if (lbl) lbl.textContent = `${t('wordGoal')}: ${totalWords}/${goal} (${pct}%)`;
    if (fill) fill.style.width = `${pct}%`;
  }

  async function syncCursorToPdf() {
    if (!state.project.last_good_build_id) {
      showToast('Compile PDF first!');
      return;
    }
    const curFile = state.files.find((f) => f.id === state.activeFileId)?.path || state.project.main_file;
    const curLine = editorCtrl ? editorCtrl.getCurrentLine() : state.cursor.line;
    try {
      const res = await api(
        `/api/projects/${encodeURIComponent(projectId)}/synctex?file=${encodeURIComponent(curFile)}&line=${curLine}`
      );
      if (res.total_pages > 0) state.lastGoodPageCount = res.total_pages;
      state.pdfPage = res.page || 1;
      if (state.previewMode !== 'pdf') {
        state.previewMode = 'pdf';
        document.getElementById('mode-instant')?.classList.remove('active');
        document.getElementById('mode-pdf')?.classList.add('active');
      }
      renderPreviewBody();
      showToast(`SyncTeX → Page ${res.page}/${res.total_pages} (${curFile}:${curLine})`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function syncPdfPageToSource(page) {
    try {
      const res = await api(`/api/projects/${encodeURIComponent(projectId)}/synctex?page=${page}`);
      if (res.file && res.line) {
        openFileByPath(res.file, res.line);
        showToast(`SyncTeX ← Page ${res.page} → ${res.file}:${res.line}`);
      } else {
        showToast('No SyncTeX source anchor on this page');
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  // ---------------- Compile Trigger (Wait-for-save first!) ----------------

  function updateCompileButton() {
    const btn = document.getElementById('btn-compile');
    if (!btn) return;
    btn.disabled = state.isCompiling || state.accessRevoked;
    btn.textContent = state.isCompiling ? `⏳ ${t('compiling')}` : `▶ ${t('compile')}`;
  }

  async function triggerCompile(silent = false) {
    if (state.isCompiling || state.accessRevoked) return;
    state.isCompiling = true;
    updateCompileButton();

    try {
      // Wait for local Yjs updates to be persisted in SQLite before snapshotting for compile!
      if (editorCtrl && editorCtrl.hasPendingEdits()) {
        await editorCtrl.waitForPersisted(5000);
      }
      const engine = document.getElementById('engine-select')?.value || state.project.compiler;
      const res = await api(`/api/projects/${encodeURIComponent(projectId)}/builds`, {
        method: 'POST',
        body: { engine },
      });
      if (res.status === 'joined_in_flight') {
        if (!silent) showToast('Joining active team build…');
        return;
      }
      state.latestBuild = res.build;
      state.lastRenderedBuildId = res.build?.id || null;
      if (res.project) state.project = res.project;
      if (res.build.status === 'succeeded') {
        if (res.build.page_count > 0) state.lastGoodPageCount = res.build.page_count;
        state.pdfCacheBust = Date.now();
        if (!silent) {
          state.previewMode = 'pdf';
          document.getElementById('mode-instant')?.classList.remove('active');
          document.getElementById('mode-pdf')?.classList.add('active');
          showToast(`PDF compiled in ${res.build.duration_ms}ms (${res.build.engine})`);
        }
      } else {
        showToast('Build failed — check diagnostics below');
      }
      renderDiagnosticsDrawer(res.build.status === 'failed');
      renderPreviewBannerAndMeta();
      renderPreviewBody();
    } catch (err) {
      showToast(err.message);
    } finally {
      state.isCompiling = false;
      updateCompileButton();
    }
  }

  // ---------------- Diagnostics Bottom Drawer ----------------

  function renderDiagnosticsDrawer(forceOpen = false) {
    if (forceOpen) state.diagCollapsed = false;
    const drawer = document.getElementById('diag-drawer');
    const header = document.getElementById('diag-header');
    const body = document.getElementById('diag-body');
    if (!drawer || !header || !body) return;

    const diags = state.latestBuild?.diagnostics || [];
    const errCount = diags.filter((d) => d.severity === 'error').length;
    const warnCount = diags.filter((d) => d.severity === 'warning').length;

    drawer.classList.toggle('collapsed', state.diagCollapsed);
    header.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px">
        <span>${state.diagCollapsed ? '▸' : '▾'} ${esc(t('diagnostics'))}</span>
        ${errCount ? `<span class="badge red">${errCount} errors</span>` : ''}
        ${warnCount ? `<span class="badge amber">${warnCount} warnings</span>` : ''}
        ${!errCount && !warnCount && state.latestBuild ? `<span class="badge accent">✓ Clean</span>` : ''}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${state.diagShowRaw ? t('diagnostics') : t('rawLog')}</button>
      </div>
    `;

    header.onclick = (e) => {
      if (e.target.closest('#btn-toggle-raw-log')) return;
      state.diagCollapsed = !state.diagCollapsed;
      renderDiagnosticsDrawer();
    };
    const rawBtn = document.getElementById('btn-toggle-raw-log');
    if (rawBtn) {
      rawBtn.onclick = (e) => {
        e.stopPropagation();
        state.diagShowRaw = !state.diagShowRaw;
        state.diagCollapsed = false;
        renderDiagnosticsDrawer();
      };
    }

    if (state.diagCollapsed) {
      body.style.display = 'none';
      return;
    }
    body.style.display = 'block';

    if (state.diagShowRaw) {
      body.innerHTML = `<pre class="raw-log-pre">${esc(state.latestBuild?.log_text || 'No build log yet.')}</pre>`;
      return;
    }

    if (diags.length === 0) {
      body.innerHTML = `<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${esc(t('noErrors'))}</div>`;
      return;
    }

    body.innerHTML = `
      <div class="diag-list">
        ${diags
          .map(
            (d, idx) => `
          <div class="diag-row ${esc(d.severity)}" data-diag-idx="${idx}">
            <span class="badge ${d.severity === 'error' ? 'red' : 'amber'}" style="flex-shrink:0">${esc(d.file)}${d.line ? `:${d.line}` : ''}</span>
            <div style="min-width:0;flex:1">
              <div>${esc(d.message)}</div>
              ${d.context ? `<code style="font-size:11px;color:var(--text-muted)">${esc(d.context)}</code>` : ''}
              ${d.hint ? `<div class="diag-hint">💡 ${esc(d.hint)}</div>` : ''}
            </div>
            ${
              d.quick_fix && !state.isReadOnly
                ? `<button class="sm primary btn-quick-fix" data-diag-idx="${idx}" style="flex-shrink:0">✨ ${esc(d.quick_fix.label)}</button>`
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
    `;

    body.querySelectorAll('.diag-row').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('.btn-quick-fix')) return;
        const d = diags[Number(row.dataset.diagIdx)];
        if (d) openFileByPath(d.file, d.line || 1);
      };
    });
    body.querySelectorAll('.btn-quick-fix').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const d = diags[Number(btn.dataset.diagIdx)];
        if (d && d.quick_fix) await applyQuickFix(d.quick_fix);
      };
    });
  }

  async function applyQuickFix(qf) {
    try {
      if (qf.action === 'switch_engine') {
        const sel = document.getElementById('engine-select');
        if (sel) sel.value = qf.text;
        if (state.me.role === 'owner') {
          await api(`/api/projects/${encodeURIComponent(projectId)}`, {
            method: 'PATCH',
            body: { compiler: qf.text },
          });
        }
        showToast(`Switched engine to ${qf.text}`);
        return;
      }
      if (qf.action === 'create_file') {
        const res = await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
          method: 'POST',
          body: { path: qf.file, content: qf.text },
        });
        await reloadProjectFiles();
        openFile(res.file.id);
        showToast(`Created ${qf.file}`);
        return;
      }
      if (qf.action === 'add_bib_stub') {
        const bibFile = state.files.find((f) => f.path.toLowerCase().endsWith('.bib'));
        const targetPath = bibFile ? bibFile.path : qf.file;
        const existing = state.filesContentMap[targetPath] || '';
        await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
          method: 'POST',
          body: { path: targetPath, content: existing + qf.text },
        });
        await reloadProjectFiles();
        showToast(`Added citation stub to ${targetPath}`);
        return;
      }
      openFileByPath(qf.file, qf.line || 1);
      if (editorCtrl && !editorCtrl.wsSynced) {
        await editorCtrl.waitForPersisted(5000);
      }
      if (!editorCtrl) return;
      if (qf.action === 'replace_line' && qf.line) {
        editorCtrl.replaceLine(qf.line, qf.text);
      } else if (qf.action === 'insert_line' && qf.line) {
        editorCtrl.insertLineBefore(qf.line, qf.text);
      }
      showToast(`Applied quick fix: ${qf.label}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  // ---------------- Sidebar Rendering ----------------

  let sidebarRefreshTimer = null;
  function scheduleSidebarRefresh() {
    clearTimeout(sidebarRefreshTimer);
    sidebarRefreshTimer = setTimeout(renderSidebar, 250);
  }

  function updateCommentsBadge() {
    const openCount = state.comments.filter((c) => !c.resolved).length;
    const badge = document.getElementById('comments-badge');
    if (!badge) return;
    badge.style.display = openCount > 0 ? 'grid' : 'none';
    badge.textContent = String(openCount);
  }

  function updateChatBadge() {
    const badge = document.getElementById('chat-badge');
    if (!badge) return;
    badge.style.display = state.unreadChat > 0 ? 'grid' : 'none';
    badge.textContent = String(state.unreadChat);
  }

  function updateProposalsBadge() {
    const pendingCount = state.proposals.filter((p) => p.status === 'pending').length;
    const badge = document.getElementById('proposals-badge');
    if (!badge) return;
    badge.style.display = pendingCount > 0 ? 'grid' : 'none';
    badge.textContent = String(pendingCount);
  }

  function updateCopilotSelectionUi() {
    if (state.sidebarTab !== 'ai' || state.aiSubTab !== 'copilot') return;
    const selInfo = editorCtrl?.getSelectionInfo() || null;
    const badge = document.getElementById('ai-selection-badge');
    if (badge) {
      if (selInfo) {
        badge.textContent = `🎯 L${selInfo.startLine}–${selInfo.endLine}`;
        badge.style.display = 'inline-flex';
      } else {
        badge.textContent = '';
        badge.style.display = 'none';
      }
    }
    const polishBtn = document.querySelector('.ai-run-task[data-task="polish"]');
    if (polishBtn) {
      polishBtn.textContent = selInfo ? '✍️ Polish Sel' : '✍️ Polish';
    }
  }

  function prepareOcrKatexSource(rawLatex) {
    let s = String(rawLatex || '').trim();
    if (!s) return '';
    // Strip optional <think> blocks and markdown code fences defensively
    s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (s.startsWith('```')) {
      const nl = s.indexOf('\n');
      s = nl >= 0 ? s.slice(nl + 1) : s.slice(3);
      s = s.replace(/```$/, '').trim();
    }
    // Remove \label{...} which KaTeX renders as an error
    s = s.replace(/\\label\{[^}]*\}/g, '').trim();
    // Convert top-level align/gather environments to KaTeX-compatible aligned/gathered
    s = s
      .replace(/\\begin\{align\*?\}/g, '\\begin{aligned}')
      .replace(/\\end\{align\*?\}/g, '\\end{aligned}')
      .replace(/\\begin\{gather\*?\}/g, '\\begin{gathered}')
      .replace(/\\end\{gather\*?\}/g, '\\end{gathered}');
    // Unwrap outer equation / display / inline math delimiters
    s = s
      .replace(/^\\begin\{equation\*?\}\s*/i, '')
      .replace(/\s*\\end\{equation\*?\}$/i, '')
      .replace(/^\$\$\s*/, '')
      .replace(/\s*\$\$$/, '')
      .replace(/^\\\[\s*/, '')
      .replace(/\s*\\\]$/, '')
      .trim();
    if (s.startsWith('$') && s.endsWith('$') && s.length > 2 && !s.slice(1, -1).includes('$')) {
      s = s.slice(1, -1).trim();
    }
    return s;
  }

  function restoreComposer(previous) {
    if (!previous) return;
    const { id, value, selectionStart, selectionEnd, selectionDirection } = previous;
    const replacement = document.getElementById(id);
    replacement.value = value;
    replacement.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
    if (previous.hadFocus) replacement.focus({ preventScroll: true });
  }

  function captureComposer(id) {
    const input = document.getElementById(id);
    if (!input) return null;
    const { value, selectionStart, selectionEnd, selectionDirection } = input;
    return { id, value, selectionStart, selectionEnd, selectionDirection, hadFocus: input === document.activeElement };
  }

  function renderSidebar() {
    clearTimeout(sidebarRefreshTimer);
    const prevSearchInput = document.getElementById('proj-search-input');
    const prevSearchFocused = prevSearchInput && document.activeElement === prevSearchInput;
    if (prevSearchInput) state.searchQuery = prevSearchInput.value;
    const head = document.getElementById('sidebar-header');
    const content = document.getElementById('sidebar-content');
    if (!head || !content) return;

    document.querySelectorAll('.rail-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === state.sidebarTab);
    });

    if (state.sidebarTab === 'files') {
      head.innerHTML = `
        <span>${esc(t('tabFiles'))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${esc(t('newFile'))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${esc(t('uploadFile'))}">↑</button>
        </div>
      `;
      document.getElementById('btn-new-file').onclick = async () => {
        const path = prompt('New file path (e.g. sections/results.tex or refs.bib):');
        if (!path || !path.trim()) return;
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
            method: 'POST',
            body: { path: path.trim(), content: '' },
          });
          await reloadProjectFiles();
          openFile(res.file.id);
        } catch (err) {
          showToast(err.message);
        }
      };
      document.getElementById('btn-upload-file').onclick = () => {
        document.getElementById('hidden-file-upload').click();
      };

      // Group files by directory
      const grouped = new Map();
      for (const f of state.files) {
        const idx = f.path.lastIndexOf('/');
        const dir = idx >= 0 ? f.path.slice(0, idx) : '';
        if (!grouped.has(dir)) grouped.set(dir, []);
        grouped.get(dir).push(f);
      }

      let html = '';
      for (const [dir, list] of grouped.entries()) {
        if (dir) {
          html += `<div class="folder-label">📂 ${esc(dir)}/</div>`;
        }
        for (const f of list) {
          const isMain = f.path === state.project.main_file;
          const isActive = f.id === state.activeFileId;
          const baseName = dir ? f.path.slice(dir.length + 1) : f.path;
          const icon = f.is_binary ? '🖼' : f.path.endsWith('.bib') ? '📚' : '📄';
          html += `
            <div class="file-item ${isActive ? 'active' : ''}" data-file-id="${esc(f.id)}" style="${dir ? 'padding-left:18px' : ''}">
              <div class="file-item-left">
                <span>${icon}</span>
                <span class="file-name" title="${esc(f.path)}">${esc(baseName)}</span>
                ${isMain ? `<span class="badge accent" style="font-size:9.5px;padding:0 5px">${esc(t('mainBadge'))}</span>` : ''}
              </div>
              <span class="file-peer-dots" data-file-id="${esc(f.id)}"></span>
              <div class="file-item-actions">
                ${
                  state.me.role === 'owner' && !f.is_binary && f.path.endsWith('.tex') && !isMain
                    ? `<button class="icon-mini btn-set-main" data-path="${esc(f.path)}" title="${esc(t('setMainFile'))}">★</button>`
                    : ''
                }
                <button class="icon-mini btn-rename-file" data-id="${esc(f.id)}" data-path="${esc(f.path)}" title="${esc(t('rename'))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${esc(f.id)}" data-path="${esc(f.path)}" title="${esc(t('deleteBtn'))}">×</button>
              </div>
            </div>
          `;
        }
      }
      content.innerHTML = html;
      updateFilePeerDots();

      content.querySelectorAll('.file-item').forEach((item) => {
        item.onclick = (e) => {
          if (e.target.closest('button')) return;
          openFile(item.dataset.fileId);
        };
      });
      content.querySelectorAll('.btn-set-main').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}`, {
              method: 'PATCH',
              body: { main_file: btn.dataset.path },
            });
            state.project = res.project;
            document.getElementById('sb-main').textContent = `${t('mainLabel')}: ${state.project.main_file}`;
            renderSidebar();
            scheduleInstantPreview();
            showToast(`Main file set to ${btn.dataset.path}`);
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      content.querySelectorAll('.btn-rename-file').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          const nextPath = prompt('Rename file to:', btn.dataset.path);
          if (!nextPath || nextPath.trim() === btn.dataset.path) return;
          try {
            await api(`/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(btn.dataset.id)}`, {
              method: 'PATCH',
              body: { new_path: nextPath.trim() },
            });
            await reloadProjectFiles();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      content.querySelectorAll('.btn-del-file').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          if (!confirm(`Delete ${btn.dataset.path}?`)) return;
          try {
            await api(`/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(btn.dataset.id)}`, {
              method: 'DELETE',
            });
            await reloadProjectFiles();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      return;
    }

    if (state.sidebarTab === 'search') {
      head.innerHTML = `<span>${esc(t('tabSearch'))}</span>`;
      content.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <input type="text" id="proj-search-input" value="${esc(state.searchQuery)}" placeholder="${esc(t('searchPlaceholder'))}" style="width:100%;font-size:12px" />
          ${
            !state.isReadOnly
              ? `<input type="text" id="proj-replace-input" value="${esc(state.replaceQuery)}" placeholder="${esc(t('replacePlaceholder'))}" style="width:100%;font-size:12px" />
                 <div style="display:flex;gap:5px">
                   <button id="btn-replace-file" class="sm" style="flex:1;justify-content:center">${esc(t('replaceAllBtn'))}</button>
                   <button id="btn-replace-all" class="sm primary" style="flex:1;justify-content:center">${esc(t('replaceAllProjectBtn'))}</button>
                 </div>`
              : ''
          }
        </div>
        <div id="proj-search-results"></div>
      `;

      const runSearch = () => {
        const q = (document.getElementById('proj-search-input')?.value || '').trim();
        state.searchQuery = q;
        const box = document.getElementById('proj-search-results');
        if (!box) return;
        if (!q) {
          box.innerHTML = `<p style="color:var(--text-muted);font-size:12px">${esc(t('searchEmptyHint'))}</p>`;
          return;
        }
        const ql = q.toLowerCase();
        const hits = [];
        for (const [fpath, text] of Object.entries(state.filesContentMap)) {
          const lines = text.split('\n');
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase().includes(ql)) {
              hits.push({ file: fpath, line: i + 1, text: lines[i].trim().slice(0, 110) });
              if (hits.length >= 120) break;
            }
          }
          if (hits.length >= 120) break;
        }
        box.innerHTML =
          hits.length === 0
            ? `<p style="color:var(--text-muted);font-size:12px">${esc(t('noMatchesFound'))}</p>`
            : `<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">${hits.length} match${hits.length === 1 ? '' : 'es'}</div>` +
              hits
                .map(
                  (h, idx) => `
              <div class="search-hit" data-hit="${idx}">
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent)">${esc(h.file)}:${h.line}</div>
                <div style="color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(h.text)}</div>
              </div>
            `
                )
                .join('');
        box.querySelectorAll('.search-hit').forEach((el) => {
          el.onclick = () => {
            const h = hits[Number(el.dataset.hit)];
            if (h) openFileByPath(h.file, h.line);
          };
        });
      };

      document.getElementById('proj-search-input').oninput = runSearch;
      if (prevSearchFocused) document.getElementById('proj-search-input')?.focus();
      const repInp = document.getElementById('proj-replace-input');
      if (repInp) {
        repInp.oninput = () => {
          state.replaceQuery = repInp.value;
        };
      }
      const repBtn = document.getElementById('btn-replace-file');
      if (repBtn) {
        repBtn.onclick = () => {
          const q = document.getElementById('proj-search-input').value;
          const rep = document.getElementById('proj-replace-input').value;
          if (!q || !editorCtrl) return;
          const n = editorCtrl.replaceAllText(q, rep, false);
          showToast(`Replaced ${n} occurrence${n === 1 ? '' : 's'} in current file`);
          runSearch();
        };
      }
      const repAllBtn = document.getElementById('btn-replace-all');
      if (repAllBtn) {
        repAllBtn.onclick = async () => {
          const q = document.getElementById('proj-search-input').value;
          const rep = document.getElementById('proj-replace-input').value;
          if (!q) return;
          const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const re = new RegExp(escaped, 'gi');
          const activePath = state.files.find((f) => f.id === state.activeFileId)?.path || null;
          let totalCount = 0;
          let filesTouched = 0;

          if (editorCtrl && activePath) {
            const n = editorCtrl.replaceAllText(q, rep, false);
            if (n > 0) {
              totalCount += n;
              filesTouched++;
            }
          }

          const updates = [];
          for (const f of state.files) {
            if (f.is_binary || f.path === activePath) continue;
            const src = state.filesContentMap[f.path];
            if (typeof src !== 'string') continue;
            const matches = src.match(re);
            if (!matches || matches.length === 0) continue;
            const nextContent = src.replace(re, () => rep);
            totalCount += matches.length;
            filesTouched++;
            updates.push({ path: f.path, content: nextContent });
          }

          if (updates.length > 0) {
            try {
              for (const u of updates) {
                await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
                  method: 'POST',
                  body: { path: u.path, content: u.content },
                });
                state.filesContentMap[u.path] = u.content;
              }
              await reloadProjectFiles();
            } catch (err) {
              showToast(err.message);
              return;
            }
          }
          showToast(
            `Replaced ${totalCount} occurrence${totalCount === 1 ? '' : 's'} across ${filesTouched} file${filesTouched === 1 ? '' : 's'}`
          );
          runSearch();
        };
      }
      runSearch();
      return;
    }

    if (state.sidebarTab === 'outline') {
      const { outline } = getProjectMeta();
      head.innerHTML = `<span>${esc(t('tabOutline'))}</span><span class="badge">${outline.length}</span>`;
      content.innerHTML =
        outline.length === 0
          ? `<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>`
          : outline
              .map(
                (o, i) => `
              <div class="outline-item outline-l${o.level}" data-idx="${i}" title="${esc(o.file)}:${o.line}">
                ${esc(o.title)}
              </div>
            `
              )
              .join('');
      content.querySelectorAll('.outline-item').forEach((el) => {
        el.onclick = () => {
          const item = outline[Number(el.dataset.idx)];
          if (item) openFileByPath(item.file, item.line);
        };
      });
      return;
    }

    if (state.sidebarTab === 'bibtex') {
      const { entries, duplicateKeys = [] } = parseBibEntries(state.filesContentMap);
      head.innerHTML = `
        <span>${esc(t('tabBibtex'))}</span>
        <div style="display:flex;gap:4px">
          ${!state.isReadOnly ? `<button id="btn-format-bib" class="sm" title="${esc(t('formatBib'))}">✨</button>` : ''}
          ${!state.isReadOnly ? `<button id="btn-add-bib" class="sm">+ Add</button>` : ''}
        </div>
      `;
      const addBibBtn = document.getElementById('btn-add-bib');
      if (addBibBtn) addBibBtn.onclick = () => openAddBibModal();
      const fmtBibBtn = document.getElementById('btn-format-bib');
      if (fmtBibBtn) {
        fmtBibBtn.onclick = async () => {
          const bibFile = state.files.find((f) => f.path.toLowerCase().endsWith('.bib'));
          if (!bibFile) {
            showToast('No .bib file in project');
            return;
          }
          try {
            const cur = state.filesContentMap[bibFile.path] || '';
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/bibtex/format`, {
              method: 'POST',
              body: { content: cur },
            });
            await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
              method: 'POST',
              body: { path: bibFile.path, content: res.formatted },
            });
            await reloadProjectFiles();
            renderSidebar();
            const dupNote = res.duplicate_keys?.length ? ` (Duplicates: ${res.duplicate_keys.join(', ')})` : '';
            showToast(`Formatted ${res.entry_count} BibTeX entries${dupNote}`);
          } catch (err) {
            showToast(err.message);
          }
        };
      }
      // Live project-wide citation audit (missing in .bib vs unused in .bib, ignoring % comments)
      const stripTexLineComment = (line) => {
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '%') {
            let bs = 0;
            for (let j = i - 1; j >= 0 && line[j] === '\\'; j--) bs++;
            if (bs % 2 === 0) return line.slice(0, i);
          }
        }
        return line;
      };
      const citedKeys = new Set();
      for (const [p, txt] of Object.entries(state.filesContentMap)) {
        if (!p.toLowerCase().endsWith('.tex')) continue;
        for (const rawLine of txt.split('\n')) {
          const active = stripTexLineComment(rawLine);
          for (const m of active.matchAll(/\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}/g)) {
            m[1].split(',').map((k) => k.trim()).filter(Boolean).forEach((k) => citedKeys.add(k));
          }
        }
      }
      const bibKeySet = new Set(entries.map((e) => e.key));
      const missingKeys = Array.from(citedKeys).filter((k) => !bibKeySet.has(k));
      const unusedKeys = Array.from(bibKeySet).filter((k) => !citedKeys.has(k));

      const openAlexHtml =
        state.openAlexResults.length > 0
          ? `<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                <span style="font-size:11px;font-weight:700;color:var(--accent)">🌐 OpenAlex (${state.openAlexResults.length})</span>
                <button id="btn-clear-oa" class="ghost sm" style="padding:1px 5px;font-size:10.5px">Clear</button>
              </div>
              ${state.openAlexResults
                .map(
                  (p, idx) => `
                <div class="openalex-card">
                  <div style="font-size:11.8px;font-weight:600;line-height:1.3">${esc(p.title)}</div>
                  <div style="font-size:10.8px;color:var(--text-muted)">${esc(p.author.split(' and ').slice(0, 3).join(', '))}${p.author.split(' and ').length > 3 ? ' et al.' : ''} · ${esc(p.year)}${p.venue ? ` · ${esc(p.venue)}` : ''}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:2px">
                    <span class="badge" style="font-size:10px;padding:0 5px">${p.cited_by_count != null ? `★ ${p.cited_by_count} cites` : esc(p.source)}</span>
                    <div style="display:flex;gap:4px">
                      ${p.oa_url ? `<a href="${esc(p.oa_url)}" target="_blank" rel="noopener noreferrer" style="font-size:10.5px;color:var(--blue);text-decoration:none;padding:2px 4px">Link ↗</a>` : ''}
                      ${!state.isReadOnly ? `<button class="sm primary btn-import-oa" data-oa-idx="${idx}" style="padding:2px 6px;font-size:10.5px">+ Import</button>` : ''}
                    </div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : '';

      content.innerHTML = `
        ${
          !state.isReadOnly
            ? `<form id="doi-lookup-form" style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px">
                <input type="text" id="doi-input" value="${esc(state.openAlexQuery)}" placeholder="DOI, arXiv ID, or paper title / topic…" style="width:100%;padding:5px 7px;font-size:11.5px" />
                <div style="display:flex;gap:4px">
                  <button type="submit" class="primary sm" style="flex:1;justify-content:center">${esc(t('fetchCite'))} DOI/arXiv</button>
                  <button type="button" id="btn-search-oa" class="sm" style="flex:1;justify-content:center" ${state.openAlexBusy ? 'disabled' : ''}>${state.openAlexBusy ? '⏳…' : `🌐 ${esc(t('searchOpenAlex'))}`}</button>
                </div>
              </form>`
            : ''
        }
        ${
          missingKeys.length > 0 || unusedKeys.length > 0 || duplicateKeys.length > 0
            ? `<div class="mcp-chip-grid" style="margin-bottom:8px">
                ${missingKeys.length > 0 ? `<span class="badge red" title="${esc(missingKeys.join(', '))}">⚠ ${missingKeys.length} missing</span>` : ''}
                ${duplicateKeys.length > 0 ? `<span class="badge red" title="${esc(duplicateKeys.join(', '))}">⚠ ${duplicateKeys.length} duplicate</span>` : ''}
                ${unusedKeys.length > 0 ? `<span class="badge amber" title="${esc(unusedKeys.join(', '))}">ℹ ${unusedKeys.length} unused</span>` : ''}
              </div>`
            : ''
        }
        ${openAlexHtml}
        <input type="text" id="bib-filter" placeholder="Filter project .bib (${entries.length})…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;
      const doiForm = document.getElementById('doi-lookup-form');
      if (doiForm) {
        doiForm.onsubmit = async (e) => {
          e.preventDefault();
          const q = document.getElementById('doi-input').value.trim();
          if (!q) return;
          try {
            showToast('Fetching verified BibTeX…');
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/bibtex/lookup`, {
              method: 'POST',
              body: { query: q, append_to_bib: true },
            });
            document.getElementById('doi-input').value = '';
            state.openAlexQuery = '';
            await reloadProjectFiles();
            renderSidebar();
            showToast(`Imported @${res.citation.key} (${res.citation.source}) into ${res.appended_to}`);
          } catch (err) {
            showToast(err.message);
          }
        };
      }
      const oaBtn = document.getElementById('btn-search-oa');
      if (oaBtn) {
        oaBtn.onclick = async () => {
          const q = (document.getElementById('doi-input')?.value || '').trim();
          if (!q) {
            showToast('Type a paper title, author, or topic to search OpenAlex');
            return;
          }
          state.openAlexQuery = q;
          state.openAlexBusy = true;
          renderSidebar();
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/bibtex/search`, {
              method: 'POST',
              body: { query: q, limit: 6 },
            });
            state.openAlexResults = res.results || [];
            if (state.openAlexResults.length === 0) showToast('No matching papers found on OpenAlex');
          } catch (err) {
            showToast(err.message);
          } finally {
            state.openAlexBusy = false;
            renderSidebar();
          }
        };
      }
      const clearOa = document.getElementById('btn-clear-oa');
      if (clearOa) {
        clearOa.onclick = () => {
          state.openAlexResults = [];
          renderSidebar();
        };
      }
      content.querySelectorAll('.btn-import-oa').forEach((btn) => {
        btn.onclick = async () => {
          const paper = state.openAlexResults[Number(btn.dataset.oaIdx)];
          if (!paper) return;
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/bibtex/append`, {
              method: 'POST',
              body: { bibtex: paper.bibtex, key: paper.key },
            });
            await reloadProjectFiles();
            renderSidebar();
            showToast(`Imported @${paper.key} into ${res.appended_to}`);
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      const renderBibList = (q = '') => {
        const ql = q.toLowerCase();
        const filtered = entries.filter(
          (e) =>
            !ql ||
            e.key.toLowerCase().includes(ql) ||
            e.title.toLowerCase().includes(ql) ||
            e.author.toLowerCase().includes(ql)
        );
        const listEl = document.getElementById('bib-list');
        if (!listEl) return;
        listEl.innerHTML =
          filtered.length === 0
            ? `<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>`
            : filtered
                .map(
                  (e) => `
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${esc(e.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${esc(e.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${esc(e.title || '(Untitled)')}</div>
                <div style="font-size:11px;color:var(--text-muted)">${esc(e.author)} ${e.year ? `(${esc(e.year)})` : ''}</div>
              </div>
            `
                )
                .join('');
        listEl.querySelectorAll('.btn-cite-insert').forEach((btn) => {
          btn.onclick = () => editorCtrl?.insertText(`\\cite{${btn.dataset.key}}`);
        });
      };
      renderBibList();
      document.getElementById('bib-filter').oninput = (e) => renderBibList(e.target.value);
      return;
    }

    if (state.sidebarTab === 'symbols') {
      head.innerHTML = `<span>${esc(t('tabSymbols'))}</span>`;
      const groupsHtml = SYMBOL_GROUPS.map(
        (g) => `
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${esc(g.name)}</div>
          <div class="symbol-grid">
            ${g.items
              .map(
                ([glyph, tex]) =>
                  `<button class="symbol-btn" data-tex="${esc(tex)}" title="${esc(tex)}" ${state.isReadOnly ? 'disabled' : ''}>${esc(glyph)}</button>`
              )
              .join('')}
          </div>
        `
      ).join('');
      content.innerHTML =
        groupsHtml + renderTableBuilderHtml(state.tbRows, state.tbCols, state.tbGrid, state.isReadOnly);
      content.querySelectorAll('.symbol-btn').forEach((btn) => {
        btn.onclick = () => editorCtrl?.insertText(btn.dataset.tex);
      });
      content.querySelectorAll('.tb-cell').forEach((inp) => {
        inp.oninput = () => {
          state.tbGrid[`${inp.dataset.r}:${inp.dataset.c}`] = inp.value;
        };
      });
      document.getElementById('tb-resize').onclick = () => {
        content.querySelectorAll('.tb-cell').forEach((inp) => {
          state.tbGrid[`${inp.dataset.r}:${inp.dataset.c}`] = inp.value;
        });
        state.tbRows = Math.max(2, Math.min(8, Number(document.getElementById('tb-rows').value) || 3));
        state.tbCols = Math.max(2, Math.min(6, Number(document.getElementById('tb-cols').value) || 3));
        renderSidebar();
      };
      document.getElementById('tb-insert').onclick = () => {
        if (state.isReadOnly || !editorCtrl) return;
        const grid = {};
        content.querySelectorAll('.tb-cell').forEach((inp) => {
          grid[`${inp.dataset.r}:${inp.dataset.c}`] = inp.value;
          state.tbGrid[`${inp.dataset.r}:${inp.dataset.c}`] = inp.value;
        });
        const latex = generateBooktabsLatex(state.tbRows, state.tbCols, grid);
        const addedPkg = editorCtrl.insertTextWithPackage('booktabs', latex);
        showToast(addedPkg ? 'Inserted booktabs table (+ \\usepackage{booktabs})!' : 'Inserted booktabs table!');
      };
      return;
    }

    if (state.sidebarTab === 'comments') {
      const draft = captureComposer('comment-input');
      head.innerHTML = `<span>${esc(t('tabComments'))}</span><span class="badge">${state.comments.length}</span>`;
      const curFile = state.files.find((f) => f.id === state.activeFileId)?.path || state.project.main_file;
      content.innerHTML = `
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${esc(curFile)}:${state.cursor.line}</code></div>
          <textarea id="comment-input" rows="2" placeholder="${esc(t('commentPlaceholder'))}" required></textarea>
          <button type="submit" class="primary sm" style="justify-content:center">${esc(t('addComment'))}</button>
        </form>
        <div>
          ${
            state.comments.length === 0
              ? `<p style="color:var(--text-muted);font-size:12px">No review comments yet.</p>`
              : state.comments
                  .map(
                    (c) => `
              <div class="comment-card ${c.resolved ? 'resolved' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:12px;color:${esc(c.author_color)}">${esc(c.author_name)}</span>
                  <button class="ghost sm btn-jump-comment" data-file="${esc(c.file_path)}" data-line="${c.line_number}" style="font-size:11px;padding:1px 5px">${esc(c.file_path)}:${c.line_number}</button>
                </div>
                <div style="font-size:12.5px;white-space:pre-wrap">${esc(c.body)}</div>
                <div style="display:flex;gap:5px;justify-content:flex-end">
                  <button class="sm btn-resolve-comment" data-id="${esc(c.id)}" data-next="${!c.resolved}">${esc(c.resolved ? t('reopen') : t('resolve'))}</button>
                  <button class="sm danger btn-del-comment" data-id="${esc(c.id)}">×</button>
                </div>
              </div>
            `
                  )
                  .join('')
          }
        </div>
      `;

      restoreComposer(draft);
      document.getElementById('comment-form').onsubmit = async (e) => {
        e.preventDefault();
        const raw = document.getElementById('comment-input').value;
        const body = raw.trim();
        if (!body) return;
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/comments`, {
            method: 'POST',
            body: {
              file_path: curFile,
              line_number: editorCtrl ? editorCtrl.getCurrentLine() : state.cursor.line,
              body,
            },
          });
          if (!state.comments.some((c) => c.id === res.comment.id)) {
            state.comments.unshift(res.comment);
          }
          const input = document.getElementById('comment-input');
          if (input?.value === raw) input.value = '';
          updateCommentsBadge();
          renderSidebar();
        } catch (err) {
          showToast(err.message);
        }
      };

      content.querySelectorAll('.btn-jump-comment').forEach((btn) => {
        btn.onclick = () => openFileByPath(btn.dataset.file, Number(btn.dataset.line));
      });
      content.querySelectorAll('.btn-resolve-comment').forEach((btn) => {
        btn.onclick = async () => {
          try {
            const res = await api(
              `/api/projects/${encodeURIComponent(projectId)}/comments/${encodeURIComponent(btn.dataset.id)}`,
              { method: 'PATCH', body: { resolved: btn.dataset.next === 'true' } }
            );
            state.comments = state.comments.map((c) => (c.id === res.comment.id ? res.comment : c));
            updateCommentsBadge();
            renderSidebar();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      content.querySelectorAll('.btn-del-comment').forEach((btn) => {
        btn.onclick = async () => {
          try {
            await api(
              `/api/projects/${encodeURIComponent(projectId)}/comments/${encodeURIComponent(btn.dataset.id)}`,
              { method: 'DELETE' }
            );
            state.comments = state.comments.filter((c) => c.id !== btn.dataset.id);
            updateCommentsBadge();
            renderSidebar();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      return;
    }

    if (state.sidebarTab === 'chat') {
      const draft = captureComposer('chat-input');
      state.unreadChat = 0;
      updateChatBadge();
      head.innerHTML = `<span>${esc(t('tabChat'))}</span><span class="badge">${state.chatMessages.length}</span>`;
      content.innerHTML = `
        <div class="chat-wrap">
          <div class="chat-feed" id="chat-feed">
            ${
              state.chatMessages.length === 0
                ? `<p style="color:var(--text-muted);font-size:12px">No messages yet. Say hi to your co-authors!</p>`
                : state.chatMessages
                    .map(
                      (m) => `
                <div class="chat-bubble">
                  <div class="chat-meta">
                    <strong style="color:${esc(m.author_color)}">${esc(m.author_name)}</strong>
                    <span style="color:var(--text-dim)">${new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div style="white-space:pre-wrap;word-break:break-word">${esc(m.body)}</div>
                </div>
              `
                    )
                    .join('')
            }
          </div>
          <form id="chat-form" style="display:flex;gap:5px">
            <input type="text" id="chat-input" placeholder="${esc(t('chatPlaceholder'))}" style="flex:1;min-width:0;font-size:12px" required />
            <button type="submit" class="primary sm">Send</button>
          </form>
        </div>
      `;
      restoreComposer(draft);
      const feed = document.getElementById('chat-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
      document.getElementById('chat-form').onsubmit = async (e) => {
        e.preventDefault();
        const inp = document.getElementById('chat-input');
        const body = inp.value.trim();
        if (!body) return;
        inp.value = '';
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/chat`, {
            method: 'POST',
            body: { body },
          });
          if (!state.chatMessages.some((m) => m.id === res.message.id)) {
            state.chatMessages.push(res.message);
          }
          renderSidebar();
        } catch (err) {
          showToast(err.message);
        }
      };
      return;
    }

    if (state.sidebarTab === 'ai') {
      const pendingCount = state.proposals.filter((p) => p.status === 'pending').length;
      head.innerHTML = `
        <span>🤖 ${esc(t('tabAi'))}</span>
        <button id="btn-open-mcp-studio" class="sm">🔌 MCP Studio</button>
      `;
      document.getElementById('btn-open-mcp-studio').onclick = () => openGitMcpModal();

      const subTabsHtml = `
        <div class="subtabs four">
          <button class="ai-subtab ${state.aiSubTab === 'proposals' ? 'active' : ''}" data-sub="proposals">${esc(t('aiProposals'))}${pendingCount ? ` (${pendingCount})` : ''}</button>
          <button class="ai-subtab ${state.aiSubTab === 'copilot' ? 'active' : ''}" data-sub="copilot">${esc(t('aiCopilot'))}</button>
          <button class="ai-subtab ${state.aiSubTab === 'ocr' ? 'active' : ''}" data-sub="ocr">📷 ${esc(t('aiOcr'))}</button>
          <button class="ai-subtab ${state.aiSubTab === 'feed' ? 'active' : ''}" data-sub="feed">${esc(t('mcpFeed'))}</button>
        </div>
      `;

      if (state.aiSubTab === 'proposals') {
        const historyCount = state.proposals.length - pendingCount;
        const filteredProposals = state.proposals.filter((p) => {
          if (state.proposalFilter === 'pending') return p.status === 'pending';
          if (state.proposalFilter === 'history') return p.status !== 'pending';
          return true;
        });
        const filterHtml =
          state.proposals.length > 0
            ? `<div class="proposal-filters" role="tablist" aria-label="Filter proposals">
                 <button type="button" class="proposal-filter-btn ${state.proposalFilter === 'all' ? 'active' : ''}" data-filter="all">All (${state.proposals.length})</button>
                 <button type="button" class="proposal-filter-btn ${state.proposalFilter === 'pending' ? 'active' : ''}" data-filter="pending">Pending (${pendingCount})</button>
                 <button type="button" class="proposal-filter-btn ${state.proposalFilter === 'history' ? 'active' : ''}" data-filter="history">History (${historyCount})</button>
               </div>`
            : '';
        const listHtml =
          state.proposals.length === 0
            ? `<div style="padding:12px;color:var(--text-muted);font-size:12px;background:var(--bg-elevated);border:1px dashed var(--border);border-radius:8px">
                 No AI proposals yet.<br/><br/>Connect an MCP agent (Claude Code, Cursor, Antigravity) using <strong>propose_edit</strong> or run a streaming Copilot task to review visual diffs safely before applying!
               </div>`
            : filteredProposals.length === 0
              ? `<div style="padding:10px;color:var(--text-muted);font-size:12px;background:var(--bg-elevated);border:1px dashed var(--border);border-radius:8px">
                   No ${state.proposalFilter === 'pending' ? 'pending proposals' : 'resolved proposals yet'}.
                 </div>`
              : filteredProposals
                  .map(
                    (p) => `
              <div class="proposal-card ${esc(p.status)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <strong style="font-size:12.2px">${esc(p.title)}</strong>
                  <span class="badge ${p.status === 'pending' ? 'accent' : p.status === 'accepted' ? '' : 'red'}">${esc(p.status)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">${esc(p.file_path)} · ${esc(p.agent_name)}</div>
                ${p.rationale ? `<div style="font-size:11.5px;color:var(--text-muted)">${esc(p.rationale)}</div>` : ''}
                ${p.status !== 'pending' && p.resolved_by ? `<div class="proposal-resolution">${p.status === 'accepted' ? 'Accepted' : 'Rejected'} by ${esc(p.resolved_by)}</div>` : ''}
                <div style="display:flex;gap:5px;margin-top:3px">
                  <button class="sm primary btn-review-prop" data-id="${esc(p.id)}" style="flex:1;justify-content:center">${esc(t('reviewDiff'))}</button>
                </div>
              </div>
            `
                  )
                  .join('');
        content.innerHTML = subTabsHtml + filterHtml + listHtml;
        content.querySelectorAll('.proposal-filter-btn').forEach((btn) => {
          btn.onclick = () => {
            state.proposalFilter = btn.dataset.filter;
            renderSidebar();
          };
        });
        content.querySelectorAll('.btn-review-prop').forEach((btn) => {
          btn.onclick = () => openProposalDiffModal(btn.dataset.id);
        });
      } else if (state.aiSubTab === 'copilot') {
        const curFile = state.files.find((f) => f.id === state.activeFileId)?.path || state.project.main_file;
        const selInfo = editorCtrl?.getSelectionInfo() || null;
        const modelChipsHtml =
          state.aiModels.length > 0
            ? `<div class="ai-model-chips" id="ai-model-chips">
                 ${state.aiModels
                   .slice(0, 12)
                   .map(
                     (m) =>
                       `<button type="button" class="ai-model-chip ${state.aiModel === m ? 'active' : ''}" data-model="${esc(m)}">${esc(m)}</button>`
                   )
                   .join('')}
               </div>`
            : '';

        content.innerHTML = `
          ${subTabsHtml}
          <div style="display:flex;flex-direction:column;gap:8px">
            <button id="btn-copy-ai-ctx" class="sm" style="justify-content:center">📋 ${esc(t('copyAiContext'))} (No Key Needed)</button>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px">
              <span style="font-size:11px;color:var(--text-muted);font-weight:700">Streaming BYOK / Local Ollama</span>
              <button id="btn-detect-models" class="ghost sm" style="padding:1px 6px;font-size:10.5px">🔍 Models</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
              <button class="sm ai-preset" data-url="http://localhost:11434/v1" data-model="qwen3-coder:latest" style="justify-content:center">Ollama (Qwen3)</button>
              <button class="sm ai-preset" data-url="https://api.openai.com/v1" data-model="gpt-5-mini" style="justify-content:center">OpenAI (GPT-5)</button>
              <button class="sm ai-preset" data-url="https://openrouter.ai/api/v1" data-model="anthropic/claude-sonnet-4.6" style="justify-content:center">OpenRouter</button>
              <button class="sm ai-preset" data-url="https://generativelanguage.googleapis.com/v1beta/openai" data-model="gemini-2.5-flash" style="justify-content:center">Gemini</button>
            </div>
            <input type="text" id="ai-base-url" value="${esc(state.aiBaseUrl)}" placeholder="Base URL (e.g. http://localhost:11434/v1)" style="font-size:11.5px;padding:5px 7px" />
            <input type="text" id="ai-model" list="ai-models-datalist" value="${esc(state.aiModel)}" placeholder="Model (e.g. qwen3-coder:latest)" style="font-size:11.5px;padding:5px 7px" />
            <datalist id="ai-models-datalist">
              ${state.aiModels.map((m) => `<option value="${esc(m)}"></option>`).join('')}
            </datalist>
            ${modelChipsHtml}
            <input type="password" id="ai-key" value="${esc(state.aiApiKey)}" autocomplete="off" placeholder="API Key (session-only; optional for Ollama)" style="font-size:11.5px;padding:5px 7px;background:var(--bg-input);border:1px solid var(--border);border-radius:7px" />
            <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;align-items:center;gap:4px">
              <span>Target: <code>${esc(curFile)}</code></span>
              <span id="ai-selection-badge" class="badge accent" style="font-size:10px;padding:0 5px;display:${selInfo ? 'inline-flex' : 'none'}">${selInfo ? `🎯 L${selInfo.startLine}–${selInfo.endLine}` : ''}</span>
            </div>
            <div class="ai-action-grid">
              <button class="ai-run-task" data-task="fix_errors" ${state.aiBusy || state.isReadOnly ? 'disabled' : ''}>🪄 Fix Errors</button>
              <button class="ai-run-task" data-task="polish" ${state.aiBusy || state.isReadOnly ? 'disabled' : ''}>✍️ Polish${selInfo ? ' Sel' : ''}</button>
              <button class="ai-run-task" data-task="translate_en" ${state.aiBusy || state.isReadOnly ? 'disabled' : ''}>🌐 To English</button>
              <button class="ai-run-task" data-task="translate_vi" ${state.aiBusy || state.isReadOnly ? 'disabled' : ''}>🇻🇳 Sang Việt</button>
              <button class="ai-run-task" data-task="peer_review" ${state.aiBusy ? 'disabled' : ''}>🔎 Peer Review</button>
              <button class="ai-run-task" data-task="formula" ${state.aiBusy ? 'disabled' : ''}>🧮 Formula</button>
            </div>
            <textarea id="ai-custom-inst" rows="2" placeholder="Describe a formula, rewrite instruction, or question…" style="font-size:12px">${esc(state.aiCustomInst)}</textarea>
            <button id="btn-ai-custom" class="primary sm" style="justify-content:center" ${state.aiBusy ? 'disabled' : ''}>${state.aiBusy ? '⚡ Streaming…' : '✨ Stream AI Assist'}</button>
            <div id="ai-stream-slot">
              ${
                state.aiBusy
                  ? `<div class="ai-stream-box" id="ai-stream-live">${esc(state.aiStreamText || (state.aiThinkingText ? `🧠 Thinking… ${state.aiThinkingText.slice(-160)}` : 'Connecting to AI stream…'))}</div>`
                  : state.aiLastReply
                    ? `<div style="display:flex;flex-direction:column;gap:5px">
                         <pre class="code-block-copy" style="max-height:180px;white-space:pre-wrap">${esc(state.aiLastReply)}</pre>
                         <button id="btn-insert-ai-reply" class="sm primary" style="justify-content:center" ${state.isReadOnly ? 'disabled' : ''}>Insert at Cursor</button>
                       </div>`
                    : ''
              }
            </div>
          </div>
        `;

        const baseInput = document.getElementById('ai-base-url');
        const modelInput = document.getElementById('ai-model');
        const keyInput = document.getElementById('ai-key');
        const instInput = document.getElementById('ai-custom-inst');
        baseInput.oninput = () => {
          state.aiBaseUrl = baseInput.value.trim();
          localStorage.setItem('rustlatex.ai.baseUrl', state.aiBaseUrl);
        };
        modelInput.oninput = () => {
          state.aiModel = modelInput.value.trim();
          localStorage.setItem('rustlatex.ai.model', state.aiModel);
        };
        keyInput.oninput = () => {
          // Strictly in-memory; never saved to localStorage or disk!
          state.aiApiKey = keyInput.value;
        };
        instInput.oninput = () => {
          state.aiCustomInst = instInput.value;
        };

        content.querySelectorAll('.ai-model-chip').forEach((chip) => {
          chip.onclick = () => {
            const chosen = chip.dataset.model || '';
            state.aiModel = chosen;
            modelInput.value = chosen;
            localStorage.setItem('rustlatex.ai.model', chosen);
            content.querySelectorAll('.ai-model-chip').forEach((c) => {
              c.classList.toggle('active', c.dataset.model === chosen);
            });
          };
        });

        document.getElementById('btn-copy-ai-ctx').onclick = async () => {
          try {
            const res = await api(
              `/api/projects/${encodeURIComponent(projectId)}/ai/context?file_path=${encodeURIComponent(curFile)}`
            );
            await navigator.clipboard?.writeText(res.bundle);
            showToast('Copied structured AI Context Bundle to clipboard!');
          } catch (err) {
            showToast(err.message);
          }
        };

        document.getElementById('btn-detect-models').onclick = async () => {
          const base_url = baseInput.value.trim();
          const api_key = keyInput.value.trim();
          state.aiBaseUrl = base_url;
          state.aiModel = modelInput.value.trim();
          state.aiApiKey = keyInput.value;
          localStorage.setItem('rustlatex.ai.baseUrl', base_url);
          localStorage.setItem('rustlatex.ai.model', state.aiModel);
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/ai/models`, {
              method: 'POST',
              body: { base_url, api_key },
            });
            state.aiModels = res.models || [];
            showToast(`Detected ${state.aiModels.length} model(s) from provider`);
            renderSidebar();
          } catch (err) {
            showToast(err.message, 4500);
          }
        };

        content.querySelectorAll('.ai-preset').forEach((btn) => {
          btn.onclick = () => {
            state.aiBaseUrl = btn.dataset.url;
            state.aiModel = btn.dataset.model;
            baseInput.value = state.aiBaseUrl;
            modelInput.value = state.aiModel;
            localStorage.setItem('rustlatex.ai.baseUrl', state.aiBaseUrl);
            localStorage.setItem('rustlatex.ai.model', state.aiModel);
          };
        });

        const runAi = async (task) => {
          const base_url = baseInput.value.trim();
          const model = modelInput.value.trim();
          const api_key = keyInput.value.trim();
          const instruction = instInput.value.trim();
          const liveSel = editorCtrl?.getSelectionInfo() || null;
          state.aiBaseUrl = base_url;
          state.aiModel = model;
          state.aiApiKey = keyInput.value;
          state.aiCustomInst = instInput.value;
          localStorage.setItem('rustlatex.ai.baseUrl', base_url);
          localStorage.setItem('rustlatex.ai.model', model);
          state.aiBusy = true;
          state.aiStreamText = '';
          state.aiThinkingText = '';
          renderSidebar();

          try {
            const effectiveTask =
              task === 'custom' && liveSel && instruction && !state.isReadOnly
                ? 'selection_rewrite'
                : task;
            const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}/ai/stream`, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                base_url,
                api_key,
                model,
                task: effectiveTask,
                file_path: curFile,
                instruction,
                submit_as_proposal: !state.isReadOnly,
                selected_text: liveSel?.text || null,
                selection_start_line: liveSel?.startLine || null,
                selection_end_line: liveSel?.endLine || null,
              }),
            });
            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              throw new Error(errData.message || `Stream failed (${resp.status})`);
            }
            const reader = resp.body.getReader();
            const decoder = new TextDecoder();
            let buf = '';
            let finalProposal = null;
            let finalReply = '';
            const handleSseLine = (rawLine) => {
              const line = rawLine.trim();
              if (!line.startsWith('data:')) return;
              const raw = line.slice(5).trim();
              if (!raw) return;
              let ev;
              try {
                ev = JSON.parse(raw);
              } catch {
                return;
              }
              if (ev.error) throw new Error(ev.error);
              if (ev.thinking) {
                state.aiThinkingText += ev.thinking;
                if (!state.aiStreamText) {
                  const liveBox = document.getElementById('ai-stream-live');
                  if (liveBox) {
                    liveBox.textContent = `🧠 Thinking… ${state.aiThinkingText.slice(-160)}`;
                    liveBox.scrollTop = liveBox.scrollHeight;
                  }
                }
              }
              if (ev.delta) {
                state.aiStreamText += ev.delta;
                const liveBox = document.getElementById('ai-stream-live');
                if (liveBox) {
                  liveBox.textContent = state.aiStreamText;
                  liveBox.scrollTop = liveBox.scrollHeight;
                }
              }
              if (ev.done) {
                finalReply = ev.reply || state.aiStreamText;
                finalProposal = ev.proposal || null;
              }
            };
            while (true) {
              const { value, done } = await reader.read();
              if (done) {
                buf += decoder.decode();
                if (buf.trim()) handleSseLine(buf);
                break;
              }
              buf += decoder.decode(value, { stream: true });
              let nl;
              while ((nl = buf.indexOf('\n')) >= 0) {
                const line = buf.slice(0, nl);
                buf = buf.slice(nl + 1);
                handleSseLine(line);
              }
            }
            state.aiLastReply = finalReply || state.aiStreamText;
            if (finalProposal) {
              if (!state.proposals.some((p) => p.id === finalProposal.id)) {
                state.proposals.unshift(finalProposal);
              }
              updateProposalsBadge();
              openProposalDiffModal(finalProposal.id);
            } else {
              showToast('AI streaming reply ready!');
            }
          } catch (err) {
            showToast(err.message, 4500);
          } finally {
            state.aiBusy = false;
            renderSidebar();
          }
        };

        content.querySelectorAll('.ai-run-task').forEach((btn) => {
          btn.onclick = () => runAi(btn.dataset.task);
        });
        document.getElementById('btn-ai-custom').onclick = () => runAi('custom');
        const insBtn = document.getElementById('btn-insert-ai-reply');
        if (insBtn) {
          insBtn.onclick = () => {
            if (state.isReadOnly) return;
            editorCtrl?.insertText(state.aiLastReply);
            showToast('Inserted AI output at cursor');
          };
        }
      } else if (state.aiSubTab === 'ocr') {
        const ocrKatexTex =
          state.ocrResult && state.ocrMode === 'equation'
            ? prepareOcrKatexSource(state.ocrResult)
            : '';
        const katexPreview = ocrKatexTex
          ? renderMathSnippetHtml(ocrKatexTex, true, extractMathMacros(state.filesContentMap))
          : '';
        const visionChipsHtml =
          state.aiModels.length > 0
            ? `<div class="ai-model-chips" id="ocr-model-chips">
                 ${state.aiModels
                   .slice(0, 12)
                   .map(
                     (m) =>
                       `<button type="button" class="ai-model-chip ocr-model-chip ${state.aiVisionModel === m ? 'active' : ''}" data-model="${esc(m)}">${esc(m)}</button>`
                   )
                   .join('')}
               </div>`
            : '';

        content.innerHTML = `
          ${subTabsHtml}
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="font-size:11.5px;color:var(--text-muted)">Convert screenshots of handwritten math, equations, or tables to LaTeX via any Vision LLM (Ollama Qwen3-VL / GPT-5 / Gemini).</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
              <span style="font-size:10.5px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(state.aiBaseUrl)}">Provider: <code>${esc(state.aiBaseUrl)}</code></span>
              <button id="btn-ocr-detect-models" class="ghost sm" style="padding:1px 6px;font-size:10.5px;flex-shrink:0">🔍 Models</button>
            </div>
            <input type="text" id="ocr-model" list="ocr-models-datalist" value="${esc(state.aiVisionModel)}" placeholder="Vision model (e.g. qwen3-vl:latest, qwen3-vl:2b, gpt-5-mini)" style="font-size:11.5px;padding:5px 7px" />
            <datalist id="ocr-models-datalist">
              ${state.aiModels.map((m) => `<option value="${esc(m)}"></option>`).join('')}
            </datalist>
            ${visionChipsHtml}
            <div style="display:flex;gap:4px">
              <button class="sm ocr-mode-btn ${state.ocrMode === 'equation' ? 'primary' : ''}" data-mode="equation" style="flex:1;justify-content:center">∑ Equation</button>
              <button class="sm ocr-mode-btn ${state.ocrMode === 'table' ? 'primary' : ''}" data-mode="table" style="flex:1;justify-content:center">⊞ Table</button>
              <button class="sm ocr-mode-btn ${state.ocrMode === 'document' ? 'primary' : ''}" data-mode="document" style="flex:1;justify-content:center">📄 Page</button>
            </div>
            <div id="ocr-dropzone" class="ocr-dropzone" tabindex="0">
              <input type="file" id="ocr-file-input" accept="image/*" style="display:none" />
              ${
                state.ocrImageUrl
                  ? `<img src="${state.ocrImageUrl}" class="ocr-preview-img" alt="OCR preview" />
                     <div style="margin-top:6px;font-size:11px">Click or paste (Ctrl+V) to replace image</div>`
                  : `📷 Click to choose an image,<br/>drop here, or press <strong>Ctrl+V</strong> to paste a screenshot`
              }
            </div>
            <button id="btn-run-ocr" class="primary sm" style="justify-content:center" ${state.ocrBusy || !state.ocrImageUrl ? 'disabled' : ''}>${state.ocrBusy ? '⏳ Transcribing…' : '✨ Convert Image → LaTeX'}</button>
            ${
              katexPreview
                ? `<div class="ocr-katex-box">${katexPreview}</div>`
                : ''
            }
            ${
              state.ocrResult
                ? `<pre class="code-block-copy" style="max-height:140px;white-space:pre-wrap">${esc(state.ocrResult)}</pre>
                   <button id="btn-insert-ocr" class="primary sm" style="justify-content:center" ${state.isReadOnly ? 'disabled' : ''}>Insert LaTeX at Cursor</button>`
                : ''
            }
          </div>
        `;

        const ocrModelInput = document.getElementById('ocr-model');
        ocrModelInput.oninput = () => {
          state.aiVisionModel = ocrModelInput.value.trim();
          localStorage.setItem('rustlatex.ai.visionModel', state.aiVisionModel);
        };
        content.querySelectorAll('.ocr-model-chip').forEach((chip) => {
          chip.onclick = () => {
            const chosen = chip.dataset.model || '';
            state.aiVisionModel = chosen;
            ocrModelInput.value = chosen;
            localStorage.setItem('rustlatex.ai.visionModel', chosen);
            content.querySelectorAll('.ocr-model-chip').forEach((c) => {
              c.classList.toggle('active', c.dataset.model === chosen);
            });
          };
        });
        document.getElementById('btn-ocr-detect-models').onclick = async () => {
          state.aiVisionModel = ocrModelInput.value.trim();
          localStorage.setItem('rustlatex.ai.visionModel', state.aiVisionModel);
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/ai/models`, {
              method: 'POST',
              body: { base_url: state.aiBaseUrl, api_key: state.aiApiKey.trim() },
            });
            state.aiModels = res.models || [];
            showToast(`Detected ${state.aiModels.length} model(s) from provider`);
            renderSidebar();
          } catch (err) {
            showToast(err.message, 4500);
          }
        };

        const readImageFile = (file) => {
          if (!file || !file.type.startsWith('image/')) return;
          const reader = new FileReader();
          reader.onload = () => {
            state.ocrImageUrl = String(reader.result || '');
            state.ocrResult = '';
            renderSidebar();
          };
          reader.readAsDataURL(file);
        };

        const dz = document.getElementById('ocr-dropzone');
        const finp = document.getElementById('ocr-file-input');
        dz.onclick = () => finp.click();
        finp.onchange = () => readImageFile(finp.files?.[0]);
        dz.ondragover = (e) => {
          e.preventDefault();
          dz.classList.add('active');
        };
        dz.ondragleave = () => dz.classList.remove('active');
        dz.ondrop = (e) => {
          e.preventDefault();
          dz.classList.remove('active');
          readImageFile(e.dataTransfer?.files?.[0]);
        };
        dz.onpaste = (e) => {
          const items = Array.from(e.clipboardData?.items || []);
          const imgItem = items.find((it) => it.type.startsWith('image/'));
          if (imgItem) {
            e.preventDefault();
            readImageFile(imgItem.getAsFile());
          }
        };
        content.querySelectorAll('.ocr-mode-btn').forEach((btn) => {
          btn.onclick = () => {
            state.ocrMode = btn.dataset.mode;
            renderSidebar();
          };
        });
        document.getElementById('btn-run-ocr').onclick = async () => {
          const model = ocrModelInput.value.trim();
          state.aiVisionModel = model;
          localStorage.setItem('rustlatex.ai.visionModel', model);
          state.ocrBusy = true;
          renderSidebar();
          try {
            const res = await api(`/api/projects/${encodeURIComponent(projectId)}/ai/ocr`, {
              method: 'POST',
              body: {
                base_url: state.aiBaseUrl,
                api_key: state.aiApiKey.trim(),
                model,
                image_data_url: state.ocrImageUrl,
                mode: state.ocrMode,
              },
            });
            state.ocrResult = res.latex || '';
            showToast('Image transcribed to LaTeX!');
          } catch (err) {
            showToast(err.message, 4500);
          } finally {
            state.ocrBusy = false;
            renderSidebar();
          }
        };
        const insOcr = document.getElementById('btn-insert-ocr');
        if (insOcr) {
          insOcr.onclick = () => {
            if (state.isReadOnly) return;
            editorCtrl?.insertText(state.ocrResult);
            showToast('Inserted OCR LaTeX at cursor!');
          };
        }
      } else {
        // Live MCP Audit Feed
        const feedHtml =
          state.mcpAudit.length === 0
            ? `<p style="color:var(--text-muted);font-size:12px">No MCP tool calls yet. Open <strong>MCP Studio</strong> to generate an agent key and inspect live tools.</p>`
            : state.mcpAudit
                .map(
                  (e) => `
              <div class="audit-row">
                <div style="display:flex;justify-content:space-between;gap:4px">
                  <strong style="color:var(--accent)">${esc(e.tool_or_uri)}</strong>
                  <span class="badge ${e.status === 'ok' ? 'accent' : 'red'}" style="font-size:10px;padding:0 5px">${esc(e.status)} · ${e.duration_ms}ms</span>
                </div>
                <div style="color:var(--text-muted)">${esc(e.summary)}</div>
                <div style="font-size:10.5px;color:var(--text-dim)">${esc(e.actor_name)} · ${esc(e.method)}</div>
              </div>
            `
                )
                .join('');
        content.innerHTML = subTabsHtml + feedHtml;
      }

      content.querySelectorAll('.ai-subtab').forEach((btn) => {
        btn.onclick = () => {
          state.aiSubTab = btn.dataset.sub;
          renderSidebar();
        };
      });
    }
  }

  function updateFilePeerDots() {
    if (state.sidebarTab !== 'files') return;
    const byFile = new Map();
    const seenPerFile = new Map();
    for (const p of state.onlinePeers) {
      if (!p.active_file_id || p.member_id === state.me.id) continue;
      if (!seenPerFile.has(p.active_file_id)) seenPerFile.set(p.active_file_id, new Set());
      const seen = seenPerFile.get(p.active_file_id);
      if (seen.has(p.member_id)) continue;
      seen.add(p.member_id);
      if (!byFile.has(p.active_file_id)) byFile.set(p.active_file_id, []);
      byFile.get(p.active_file_id).push(p);
    }
    document.querySelectorAll('#sidebar-content .file-peer-dots').forEach((slot) => {
      const fid = slot.dataset.fileId;
      const peers = byFile.get(fid) || [];
      if (peers.length === 0) {
        slot.innerHTML = '';
        slot.removeAttribute('title');
        return;
      }
      const names = peers.map((p) => p.display_name).join(', ');
      slot.title = `Editing: ${names}`;
      slot.innerHTML = peers
        .slice(0, 4)
        .map(
          (p) =>
            `<span class="file-peer-dot" style="background:${esc(p.color)}" data-member-id="${esc(p.member_id)}"></span>`
        )
        .join('') + (peers.length > 4 ? `<span class="file-peer-more">+${peers.length - 4}</span>` : '');
    });
  }

  function renderAvatars() {
    const stack = document.getElementById('avatar-stack');
    if (!stack) return;
    // Deduplicate by member_id
    const seen = new Map();
    for (const p of state.onlinePeers) {
      seen.set(p.member_id, p);
    }
    stack.innerHTML = Array.from(seen.values())
      .map((p) => {
        const initials = (p.display_name || '?')
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        const file = state.files.find((f) => f.id === p.active_file_id)?.path || '';
        return `<div class="avatar-pill" data-member-id="${esc(p.member_id)}" data-color="${esc(p.color)}" data-file-id="${esc(p.active_file_id || '')}" data-file-path="${esc(file)}" style="background:${esc(p.color)}" title="${esc(p.display_name)}${file ? ` — editing ${esc(file)}` : ''}">${esc(initials)}</div>`;
      })
      .join('');
    stack.querySelectorAll('.avatar-pill').forEach((el) => {
      el.onclick = () => {
        if (el.dataset.fileId) openFile(el.dataset.fileId);
      };
    });
  }

  // ---------------- Modals (Share/Team, History/Diff, Add BibTeX, Command Palette) ----------------

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function showModal(title, bodyHtml, wide = false) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${wide ? 'wide' : ''}">
          <div class="modal-header">
            <span>${esc(title)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    };
  }

  async function openShareModal() {
    try {
      const mRes = await api(`/api/projects/${encodeURIComponent(projectId)}/members`);
      state.members = mRes.members || [];
      if (state.me.role === 'owner') {
        const iRes = await api(`/api/projects/${encodeURIComponent(projectId)}/invites`);
        state.invites = iRes.invites || [];
      }
    } catch (err) {
      showToast(err.message);
      return;
    }

    const isOwner = state.me.role === 'owner';
    const membersHtml = state.members
      .map(
        (m) => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${esc(m.color)}">${esc((m.display_name || '?')[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${esc(m.display_name)} ${m.id === state.me.id ? '(You)' : ''}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${esc(m.role)} ${m.revoked_at ? '· Revoked' : ''}</div>
          </div>
        </div>
        ${
          isOwner && m.role !== 'owner' && !m.revoked_at
            ? `<button class="danger sm btn-revoke-member" data-id="${esc(m.id)}">${esc(t('revoke'))}</button>`
            : m.revoked_at
              ? `<span class="badge red">Revoked</span>`
              : `<span class="badge accent">${esc(m.role)}</span>`
        }
      </div>
    `
      )
      .join('');

    const invitesSection = isOwner
      ? `
      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>${esc(t('createInvite'))}</strong>
        <form id="invite-create-form" style="display:flex;gap:8px;flex-wrap:wrap">
          <input type="text" id="inv-label" placeholder="Label (e.g., Co-authors)" value="Team Invite" style="flex:1;min-width:130px" />
          <select id="inv-role">
            <option value="editor" selected>Editor</option>
            <option value="viewer">Viewer (Read-Only)</option>
          </select>
          <select id="inv-exp">
            <option value="3600">1 hour</option>
            <option value="86400" selected>24 hours</option>
            <option value="604800">7 days</option>
          </select>
          <input type="number" id="inv-max" placeholder="Max uses" min="1" max="50" style="width:86px" />
          <button type="submit" class="primary sm">${esc(t('createInvite'))}</button>
        </form>
        <div id="new-invite-link-box"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${esc(t('activeInvites'))}</strong>
        ${
          state.invites.length === 0
            ? `<span style="color:var(--text-muted);font-size:12px">No invite links created yet.</span>`
            : state.invites
                .map(
                  (inv) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12.2px">
                <div>
                  <strong>${esc(inv.label || 'Invite')}</strong>
                  <div style="color:var(--text-muted);font-size:11.5px">Used ${inv.use_count}${inv.max_uses ? `/${inv.max_uses}` : ''} · Expires ${new Date(inv.expires_at).toLocaleString()}</div>
                </div>
                ${
                  inv.revoked_at
                    ? `<span class="badge red">Deactivated</span>`
                    : `<button class="danger sm btn-revoke-invite" data-id="${esc(inv.id)}">${esc(t('revoke'))}</button>`
                }
              </div>
            `
                )
                .join('')
        }
      </div>
    `
      : '';

    showModal(
      t('share'),
      `
      ${invitesSection}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${esc(t('members'))} (${state.members.filter((m) => !m.revoked_at).length})</strong>
        ${membersHtml}
      </div>
    `
    );

    const form = document.getElementById('invite-create-form');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const label = document.getElementById('inv-label').value.trim();
        const role = document.getElementById('inv-role')?.value || 'editor';
        const expires_in_seconds = Number(document.getElementById('inv-exp').value);
        const maxVal = document.getElementById('inv-max').value.trim();
        const max_uses = maxVal ? Number(maxVal) : null;
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/invites`, {
            method: 'POST',
            body: { label, role, expires_in_seconds, max_uses },
          });
          const fullUrl = `${window.location.origin}${res.invite_path}`;
          const box = document.getElementById('new-invite-link-box');
          box.innerHTML = `
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${esc(fullUrl)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${esc(t('copyLink'))}</button>
            </div>
          `;
          document.getElementById('btn-copy-inv').onclick = () => {
            navigator.clipboard?.writeText(fullUrl);
            showToast(t('copied'));
          };
        } catch (err) {
          showToast(err.message);
        }
      };
    }

    document.querySelectorAll('.btn-revoke-invite').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api(`/api/projects/${encodeURIComponent(projectId)}/invites/${encodeURIComponent(btn.dataset.id)}`, {
            method: 'DELETE',
          });
          showToast('Invite link deactivated');
          openShareModal();
        } catch (err) {
          showToast(err.message);
        }
      };
    });

    document.querySelectorAll('.btn-revoke-member').forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm('Revoke this member immediately? Their live connection will close.')) return;
        try {
          await api(`/api/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(btn.dataset.id)}`, {
            method: 'DELETE',
          });
          showToast('Member revoked & disconnected');
          openShareModal();
        } catch (err) {
          showToast(err.message);
        }
      };
    });
  }

  async function openHistoryModal(initialBaseId = null, initialCompareTo = '') {
    try {
      const res = await api(`/api/projects/${encodeURIComponent(projectId)}/snapshots`);
      state.snapshots = res.snapshots || [];
    } catch (err) {
      showToast(err.message);
      return;
    }

    let selectedSnapId = initialBaseId || null;
    let compareToId = initialCompareTo || '';

    const compareOptions = [
      `<option value="">${esc(t('currentWorkspace'))}</option>`,
      ...state.snapshots.map(
        (s) =>
          `<option value="${esc(s.id)}" ${compareToId === s.id ? 'selected' : ''}>${esc(s.label)} (rev #${s.revision})</option>`
      ),
    ].join('');

    showModal(
      `${t('history')} & Diff`,
      `
      ${
        state.isReadOnly
          ? `<div class="badge" id="snap-readonly-notice">${esc(t('readOnlyHistory'))}</div>`
          : `<form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${esc(t('snapshotLabelPlaceholder'))}" style="flex:1" />
        <button type="submit" class="primary sm">${esc(t('createSnapshot'))}</button>
      </form>`
      }
      <div style="display:grid;grid-template-columns:250px 1fr;gap:14px;min-height:340px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${
            state.snapshots.length === 0
              ? `<p id="snap-empty-state" style="color:var(--text-muted);font-size:12.5px">${esc(t('noSnapshots'))}</p>`
              : state.snapshots
                  .map(
                    (s) => `
            <div class="bib-card snap-item" data-id="${esc(s.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${esc(s.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${s.revision} · ${s.file_count} files · ${esc(s.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(s.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button type="button" class="sm btn-snap-diff" data-id="${esc(s.id)}">Diff</button>
                ${
                  state.isReadOnly
                    ? ''
                    : `<button type="button" class="sm danger btn-snap-restore" data-id="${esc(s.id)}">${esc(t('restore'))}</button>`
                }
              </div>
            </div>
          `
                  )
                  .join('')
          }
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;min-width:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <label for="snap-compare-target" style="font-size:12px;color:var(--text-muted);white-space:nowrap">${esc(t('compareAgainst'))}:</label>
            <select id="snap-compare-target" style="flex:1;min-width:180px">
              ${compareOptions}
            </select>
          </div>
          <div id="snap-diff-pane" style="overflow-y:auto;max-height:50vh;display:flex;flex-direction:column;gap:10px">
            <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace or another snapshot.</p>
          </div>
        </div>
      </div>
    `,
      true
    );

    const compareSelect = document.getElementById('snap-compare-target');

    async function loadSnapshotDiff(snapId) {
      if (!snapId) return;
      selectedSnapId = snapId;
      document.querySelectorAll('.snap-item').forEach((el) => {
        el.classList.toggle('active', el.dataset.id === snapId);
      });
      const diffPane = document.getElementById('snap-diff-pane');
      if (!diffPane) return;
      diffPane.innerHTML = `<p style="color:var(--text-muted)">Computing diff…</p>`;
      try {
        const targetId = compareSelect ? compareSelect.value : '';
        if (!targetId) {
          await flushPendingEditorEdits();
        }
        const qs = targetId ? `?compare_to=${encodeURIComponent(targetId)}` : '';
        const d = await api(
          `/api/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(snapId)}/diff${qs}`
        );
        const totalAdd = (d.files || []).reduce((acc, f) => acc + (f.additions || 0), 0);
        const totalDel = (d.files || []).reduce((acc, f) => acc + (f.deletions || 0), 0);
        const summaryBar = `
          <div class="diff-summary-bar" id="snap-diff-summary">
            <span><strong>${esc(d.base?.label || 'Snapshot')}</strong> (rev #${d.base?.revision ?? '?'}) → <strong>${esc(d.target_label || t('currentWorkspace'))}</strong></span>
            <span>${(d.files || []).length} file(s) · <span style="color:var(--accent)">+${totalAdd}</span> <span style="color:var(--red)">-${totalDel}</span></span>
          </div>
        `;
        if (!d.files || d.files.length === 0) {
          diffPane.innerHTML = `${summaryBar}<div class="badge accent">${esc(t('noChanges'))}</div>`;
          return;
        }
        diffPane.innerHTML =
          summaryBar +
          d.files
            .map(
              (f) => `
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${esc(f.path)} (${esc(f.status)})</span>
                <span><span style="color:var(--accent)">+${f.additions}</span> <span style="color:var(--red)">-${f.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${
                  f.status === 'binary_changed' || (f.lines.length === 0 && (f.status === 'added' || f.status === 'deleted') && f.additions === 0 && f.deletions === 0)
                    ? `<div style="padding:8px 10px;color:var(--text-muted);font-style:italic">${esc(f.status === 'binary_changed' ? t('binaryChanged') : t('emptyFile'))}</div>`
                    : f.lines
                        .map(
                          (ln) => `
                  <div class="diff-line ${esc(ln.tag)}">
                    <span style="color:var(--text-dim)">${ln.old_line ?? ''}</span>
                    <span style="color:var(--text-dim)">${ln.new_line ?? ''}</span>
                    <span>${ln.tag === 'insert' ? '+' : ln.tag === 'delete' ? '-' : ' '}</span>
                    <span>${esc(ln.text)}</span>
                  </div>
                `
                        )
                        .join('')
                }
              </div>
            </div>
          `
            )
            .join('');
      } catch (err) {
        diffPane.innerHTML = `<p style="color:var(--red)">${esc(err.message)}</p>`;
      }
    }

    if (compareSelect) {
      compareSelect.onchange = () => {
        compareToId = compareSelect.value;
        if (selectedSnapId) loadSnapshotDiff(selectedSnapId);
      };
    }

    const createForm = document.getElementById('snap-create-form');
    if (createForm) {
      createForm.onsubmit = async (e) => {
        e.preventDefault();
        const label = document.getElementById('snap-label').value.trim();
        try {
          await flushPendingEditorEdits();
          const created = await api(`/api/projects/${encodeURIComponent(projectId)}/snapshots`, {
            method: 'POST',
            body: { label },
          });
          if (created?.snapshot && !state.snapshots.some((s) => s.id === created.snapshot.id)) {
            state.snapshots.unshift(created.snapshot);
          }
          showToast('Snapshot saved!');
          openHistoryModal(selectedSnapId, compareToId);
        } catch (err) {
          showToast(err.message);
        }
      };
    }

    document.querySelectorAll('.snap-item').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('button')) return;
        loadSnapshotDiff(card.dataset.id);
      };
    });

    document.querySelectorAll('.btn-snap-diff').forEach((btn) => {
      btn.onclick = () => loadSnapshotDiff(btn.dataset.id);
    });

    document.querySelectorAll('.btn-snap-restore').forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm('Restore all project files to this snapshot?')) return;
        try {
          const res = await api(
            `/api/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(btn.dataset.id)}/restore`,
            { method: 'POST' }
          );
          const restoredRev = Number(res?.revision || 0);
          if (restoredRev) lastRestoredRevision = restoredRev;
          closeModal();
          await reloadProjectFiles(true);
          showToast('Project restored to snapshot!');
        } catch (err) {
          showToast(err.message);
        }
      };
    });

    if (selectedSnapId && state.snapshots.some((s) => s.id === selectedSnapId)) {
      loadSnapshotDiff(selectedSnapId);
    }
  }

  function openAddBibModal() {
    showModal(
      t('addBibEntry'),
      `
      <form id="bib-add-form" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="bib-type">
            <option value="article">Article</option>
            <option value="inproceedings">Conference Paper</option>
            <option value="book">Book</option>
            <option value="misc">Misc / Preprint</option>
          </select>
          <input type="text" id="bib-key" placeholder="Citation key (e.g. vaswani2017)" required />
        </div>
        <input type="text" id="bib-author" placeholder="Authors (e.g. Ashish Vaswani and Noam Shazeer)" required />
        <input type="text" id="bib-title" placeholder="Title" required />
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px">
          <input type="text" id="bib-venue" placeholder="Journal / Conference / Publisher" />
          <input type="text" id="bib-year" placeholder="Year (2026)" value="2026" />
        </div>
        <button type="submit" class="primary" style="justify-content:center">Append to references.bib</button>
      </form>
    `
    );

    document.getElementById('bib-add-form').onsubmit = async (e) => {
      e.preventDefault();
      const entry = buildBibtexEntry({
        type: document.getElementById('bib-type').value,
        key: document.getElementById('bib-key').value.trim(),
        author: document.getElementById('bib-author').value.trim(),
        title: document.getElementById('bib-title').value.trim(),
        venue: document.getElementById('bib-venue').value.trim(),
        year: document.getElementById('bib-year').value.trim(),
      });
      const bibFile = state.files.find((f) => f.path.toLowerCase().endsWith('.bib'));
      const targetPath = bibFile ? bibFile.path : 'references.bib';
      const existing = state.filesContentMap[targetPath] || '';
      try {
        await api(`/api/projects/${encodeURIComponent(projectId)}/files`, {
          method: 'POST',
          body: { path: targetPath, content: existing + entry },
        });
        closeModal();
        await reloadProjectFiles();
        renderSidebar();
        showToast(`Added citation to ${targetPath}`);
      } catch (err) {
        showToast(err.message);
      }
    };
  }

  async function openProposalDiffModal(proposalId) {
    try {
      const data = await api(
        `/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(proposalId)}/diff`
      );
      const p = data.proposal;
      const staleBannerText = data.is_stale
        ? `Workspace changed since rev ${p.base_revision} (now rev ${data.current_revision}). Reject or request a fresh proposal before applying.`
        : '';
      showModal(
        `🤖 AI Proposal: ${p.title}`,
        `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <code style="color:var(--accent)">${esc(p.file_path)}</code>
            <span class="badge" style="margin-left:6px">${esc(p.agent_name)}</span>
            <span class="badge ${p.status === 'pending' ? 'accent' : p.status === 'accepted' ? '' : 'red'}" style="margin-left:4px">${esc(p.status)}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:12px">
            <span style="color:var(--accent)">+${data.additions}</span>
            <span style="color:var(--red);margin-left:6px">-${data.deletions}</span>
          </div>
        </div>
        <div id="prop-stale-banner" class="proposal-stale-banner" style="${staleBannerText ? '' : 'display:none'}">${esc(staleBannerText)}</div>
        ${p.rationale ? `<div style="font-size:12.5px;color:var(--text-muted);background:var(--bg-panel);padding:8px 10px;border-radius:7px">${esc(p.rationale)}</div>` : ''}
        <div class="diff-file">
          <div class="diff-lines" style="max-height:46vh">
            ${(data.lines || [])
              .map(
                (ln) => `
              <div class="diff-line ${esc(ln.tag)}">
                <span style="color:var(--text-dim)">${ln.old_line ?? ''}</span>
                <span style="color:var(--text-dim)">${ln.new_line ?? ''}</span>
                <span>${ln.tag === 'insert' ? '+' : ln.tag === 'delete' ? '-' : ' '}</span>
                <span>${esc(ln.text)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        ${
          p.status === 'pending' && !state.isReadOnly
            ? `<div style="display:flex;justify-content:flex-end;gap:8px">
                 <button id="btn-prop-reject" class="danger">${esc(t('rejectProposal'))}</button>
                 <button id="btn-prop-accept" class="primary">✅ ${esc(t('acceptApply'))}</button>
               </div>`
            : ''
        }
      `,
        true
      );
      setTimeout(() => {
        document
          .querySelector('#modal-body .diff-line.insert, #modal-body .diff-line.delete')
          ?.scrollIntoView({ block: 'center' });
      }, 20);

      const acc = document.getElementById('btn-prop-accept');
      if (acc) {
        acc.onclick = async () => {
          try {
            const res = await api(
              `/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(proposalId)}/accept`,
              { method: 'POST' }
            );
            state.proposals = state.proposals.map((x) => (x.id === res.proposal.id ? res.proposal : x));
            updateProposalsBadge();
            closeModal();
            await reloadProjectFiles(true);
            renderSidebar();
            showToast('Accepted AI edit (snapshot saved automatically)!');
          } catch (err) {
            const banner = document.getElementById('prop-stale-banner');
            if (banner && /Workspace changed|already resolved/i.test(err.message || '')) {
              banner.textContent = err.message;
              banner.style.display = '';
            }
            showToast(err.message);
          }
        };
      }
      const rej = document.getElementById('btn-prop-reject');
      if (rej) {
        rej.onclick = async () => {
          try {
            const res = await api(
              `/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(proposalId)}/reject`,
              { method: 'POST' }
            );
            state.proposals = state.proposals.map((x) => (x.id === res.proposal.id ? res.proposal : x));
            updateProposalsBadge();
            closeModal();
            renderSidebar();
            showToast('Rejected AI proposal');
          } catch (err) {
            showToast(err.message);
          }
        };
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function openGitMcpModal(newlyCreatedSecret = null) {
    const freshSecret =
      typeof newlyCreatedSecret === 'string' && newlyCreatedSecret.length > 0
        ? newlyCreatedSecret
        : null;
    let gitStatus = { git_available: false, commit_count: 1, clone_hint: '' };
    try {
      const [gs, toks] = await Promise.all([
        api(`/api/projects/${encodeURIComponent(projectId)}/git/status`),
        api(`/api/projects/${encodeURIComponent(projectId)}/mcp/tokens`),
      ]);
      gitStatus = gs;
      state.mcpTokens = toks.tokens || [];
    } catch {
      // ignore
    }
    const mcpUrl = `${window.location.origin}/api/projects/${projectId}/mcp`;
    const displayToken = freshSecret || '<CREATE_AGENT_KEY_ABOVE>';

    const configs = {
      http: JSON.stringify(
        {
          mcpServers: {
            rustlatex: {
              url: mcpUrl,
              headers: { Authorization: `Bearer ${displayToken}` },
            },
          },
        },
        null,
        2
      ),
      claudeCode: `claude mcp add --transport http rustlatex "${mcpUrl}" --header "Authorization: Bearer ${displayToken}"`,
      stdio: JSON.stringify(
        {
          mcpServers: {
            rustlatex: {
              command: 'rustlatex',
              args: ['--mcp-stdio', '--url', mcpUrl, '--token', displayToken],
            },
          },
        },
        null,
        2
      ),
    };

    const tokensHtml =
      state.mcpTokens.length === 0
        ? `<div style="font-size:12px;color:var(--text-muted)">No scoped agent keys created yet.</div>`
        : state.mcpTokens
            .map(
              (tk) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12px">
            <div>
              <strong>${esc(tk.label)}</strong>
              <span class="badge ${tk.scope === 'write' ? 'accent' : ''}" style="margin-left:5px">${esc(tk.scope)}</span>
              <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${esc(tk.token_prefix)}… ${tk.last_used_at ? `· used ${new Date(tk.last_used_at).toLocaleTimeString()}` : ''}</div>
            </div>
            ${
              tk.revoked_at
                ? `<span class="badge red">Revoked</span>`
                : !state.isReadOnly
                  ? `<button class="danger sm btn-revoke-mcp-tok" data-id="${esc(tk.id)}">${esc(t('revoke'))}</button>`
                  : ''
            }
          </div>
        `
            )
            .join('');

    showModal(
      '🔌 MCP Studio (MCP 2026-07-28 · Tasks · 18 Tools · 6 Resources · 7 Prompts · SSE) & Git',
      `
      <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>🔑 Scoped MCP Agent Keys</strong>
          <button id="btn-inspect-mcp" class="sm primary">🧪 ${esc(t('inspectMcp'))}</button>
        </div>
        ${
          !state.isReadOnly
            ? `<form id="mcp-token-form" style="display:flex;gap:6px;flex-wrap:wrap">
                 <input type="text" id="mcp-tok-label" placeholder="Agent name (e.g. Claude Code, Cursor)" value="Claude Code" style="flex:1;min-width:150px" />
                 <select id="mcp-tok-scope">
                   <option value="write" selected>write (Direct Edit + Proposals + Compile)</option>
                   <option value="read">read (Read-Only + Safe Diff Proposals)</option>
                 </select>
                 <select id="mcp-tok-exp">
                   <option value="">No expiry</option>
                   <option value="86400">24 hours</option>
                   <option value="604800" selected>7 days</option>
                   <option value="2592000">30 days</option>
                 </select>
                 <button type="submit" class="primary sm">${esc(t('createMcpKey'))}</button>
               </form>`
            : ''
        }
        ${
          freshSecret
            ? `<div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
                 <input type="text" id="new-mcp-secret" value="${esc(freshSecret)}" readonly style="flex:1;font-family:var(--font-mono);font-size:11.5px" />
                 <button id="btn-copy-secret" class="primary sm">Copy Key</button>
               </div>`
            : ''
        }
        <div style="display:flex;flex-direction:column;gap:5px">${tokensHtml}</div>
        <div id="mcp-inspect-result"></div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <strong>⚡ 1-Click Client Configs (Streamable HTTP &amp; --mcp-stdio)</strong>
          <div class="segmented">
            <button class="mcp-cfg-tab active" data-cfg="http">Cursor / VS Code / HTTP</button>
            <button class="mcp-cfg-tab" data-cfg="claudeCode">Claude Code CLI</button>
            <button class="mcp-cfg-tab" data-cfg="stdio">Claude Desktop (stdio)</button>
          </div>
        </div>
        <pre id="mcp-cfg-code" class="code-block-copy">${esc(configs.http)}</pre>
        <div style="display:flex;justify-content:flex-end">
          <button id="btn-copy-mcp-cfg" class="sm">Copy Config</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>🔀 Native Git Repository Bundle (${gitStatus.commit_count} commits from Snapshot history)</strong>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button id="btn-dl-git-bundle" class="primary sm" ${!gitStatus.git_available ? 'disabled' : ''}>⬇ Download .bundle Repo</button>
          <span class="badge">${gitStatus.git_available ? esc(gitStatus.git_version) : 'git CLI not found'}</span>
        </div>
        ${gitStatus.clone_hint ? `<pre class="code-block-copy">${esc(gitStatus.clone_hint)}</pre>` : ''}
      </div>
    `,
      true
    );

    const form = document.getElementById('mcp-token-form');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const label = document.getElementById('mcp-tok-label').value.trim();
        const scope = document.getElementById('mcp-tok-scope').value;
        const expVal = document.getElementById('mcp-tok-exp').value;
        try {
          const res = await api(`/api/projects/${encodeURIComponent(projectId)}/mcp/tokens`, {
            method: 'POST',
            body: { label, scope, expires_in_seconds: expVal ? Number(expVal) : null },
          });
          showToast(`Created MCP agent key for ${res.token.label}`);
          openGitMcpModal(res.secret);
        } catch (err) {
          showToast(err.message);
        }
      };
    }

    const copySec = document.getElementById('btn-copy-secret');
    if (copySec) {
      copySec.onclick = () => {
        navigator.clipboard?.writeText(freshSecret);
        showToast('Copied MCP agent key!');
      };
    }

    document.querySelectorAll('.btn-revoke-mcp-tok').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api(`/api/projects/${encodeURIComponent(projectId)}/mcp/tokens/${encodeURIComponent(btn.dataset.id)}`, {
            method: 'DELETE',
          });
          showToast('MCP key revoked');
          openGitMcpModal();
        } catch (err) {
          showToast(err.message);
        }
      };
    });

    let activeCfg = 'http';
    document.querySelectorAll('.mcp-cfg-tab').forEach((btn) => {
      btn.onclick = () => {
        activeCfg = btn.dataset.cfg;
        document.querySelectorAll('.mcp-cfg-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('mcp-cfg-code').textContent = configs[activeCfg];
      };
    });
    document.getElementById('btn-copy-mcp-cfg').onclick = () => {
      navigator.clipboard?.writeText(configs[activeCfg]);
      showToast('Copied MCP config!');
    };

    document.getElementById('btn-inspect-mcp').onclick = async () => {
      const box = document.getElementById('mcp-inspect-result');
      box.innerHTML = `<span style="font-size:12px;color:var(--text-muted)">Probing live MCP 2026-07-28 server via server/discover…</span>`;
      try {
        const meta2026 = {
          'io.modelcontextprotocol/protocolVersion': '2026-07-28',
          'io.modelcontextprotocol/clientInfo': { name: 'rustlatex-inspector', version: '0.6.0' },
          'io.modelcontextprotocol/clientCapabilities': {
            extensions: { 'io.modelcontextprotocol/tasks': {} },
          },
        };
        const rpc = (id, method, params = {}) =>
          api(`/api/projects/${encodeURIComponent(projectId)}/mcp`, {
            method: 'POST',
            body: { jsonrpc: '2.0', id, method, params: { ...params, _meta: meta2026 } },
          });
        const [discR, toolsR, resR, promR] = await Promise.all([
          rpc(1, 'server/discover'),
          rpc(2, 'tools/list'),
          rpc(3, 'resources/list'),
          rpc(4, 'prompts/list'),
        ]);
        const disc = discR.result || {};
        const srvInfo = disc._meta?.['io.modelcontextprotocol/serverInfo'] || {};
        const versions = disc.supportedVersions || ['2026-07-28'];
        const tools = toolsR.result?.tools || [];
        const resources = resR.result?.resources || [];
        const prompts = promR.result?.prompts || [];
        const schemaCount = tools.filter((x) => x.outputSchema).length;
        const caps = disc.capabilities || {};
        const subCap = caps.subscriptions?.resourceSubscriptions ? 'subscriptions/listen (SSE)' : '';
        const tasksCap = caps.extensions?.['io.modelcontextprotocol/tasks'] ? 'io.modelcontextprotocol/tasks (MRTR)' : '';
        box.innerHTML = `
          <div style="background:var(--bg-panel);border:1px solid var(--accent);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:7px;font-size:12px">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
              <span><strong style="color:var(--accent)">✓ MCP Server Healthy</strong> · primary <code>${esc(versions[0])}</code> (MCP 2.0 Stateless) · v${esc(srvInfo.version || '0.6.0')}</span>
              <span style="font-size:11px;color:var(--text-muted)">ttlMs=${esc(String(disc.ttlMs ?? 0))} · scope=${esc(disc.cacheScope || 'private')}</span>
            </div>
            <div class="mcp-chip-grid">
              ${versions.map((v, idx) => `<span class="badge ${idx === 0 ? 'accent' : ''}">${esc(v)}</span>`).join('')}
              ${subCap ? `<span class="badge accent">⚡ ${esc(subCap)}</span>` : ''}
              ${tasksCap ? `<span class="badge accent">🔄 ${esc(tasksCap)}</span>` : ''}
              <span class="badge">📐 ${schemaCount}/${tools.length} outputSchema + structuredContent</span>
              <span class="badge">✨ completion/complete</span>
            </div>
            <div><strong>Tools (${tools.length}, annotated):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${tools.map((x) => {
              const a = x.annotations || {};
              const tag = a.openWorldHint ? '🌐' : a.readOnlyHint ? '👁' : a.destructiveHint ? '✏️' : '✨';
              return `<span class="badge" title="${esc(x.description || '')}">${tag} ${esc(x.name)}</span>`;
            }).join('')}</div></div>
            <div><strong>Resources (${resources.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${resources.map((x) => `<span class="badge">${esc(x.uri)}</span>`).join('')}</div></div>
            <div><strong>Academic Prompts (${prompts.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${prompts.map((x) => `<span class="badge accent">${esc(x.name)}</span>`).join('')}</div></div>
          </div>
        `;
      } catch (err) {
        box.innerHTML = `<span style="color:var(--red);font-size:12px">${esc(err.message)}</span>`;
      }
    };

    const dlBtn = document.getElementById('btn-dl-git-bundle');
    if (dlBtn) {
      dlBtn.onclick = async () => {
        await flushPendingEditorEdits();
        window.location.href = `/api/projects/${encodeURIComponent(projectId)}/git/bundle`;
      };
    }
  }

  async function openReadinessExportModal(venueOverride = null) {
    if (venueOverride) state.readinessVenue = venueOverride;
    const venue = state.readinessVenue || 'neurips';
    await flushPendingEditorEdits();
    let rep;
    try {
      rep = await api(
        `/api/projects/${encodeURIComponent(projectId)}/readiness?venue=${encodeURIComponent(venue)}`
      );
    } catch (err) {
      showToast(err.message);
      return;
    }

    const scoreColor = rep.score >= 85 ? 'var(--accent)' : rep.score >= 65 ? 'var(--amber)' : 'var(--red)';
    const sevIcon = (sev) => (sev === 'pass' ? '✅' : sev === 'error' ? '❌' : sev === 'warning' ? '⚠️' : 'ℹ️');
    const pkg = rep.package_preview || null;

    showModal(
      `📊 ${t('readinessExport')} — arXiv, Camera-Ready, Markdown & HTML`,
      `
      <div class="readiness-hero">
        <div style="display:flex;align-items:center;gap:14px">
          <div class="readiness-score" style="color:${scoreColor}">${rep.score}/100</div>
          <div>
            <div style="font-weight:700;font-size:13.5px">${rep.ready_for_submission ? '✅ Ready for Submission' : '⚠️ Review Items Before Submitting'}</div>
            <div style="font-size:11.8px;color:var(--text-muted)">
              ${rep.total_words} words · Abstract ${rep.abstract_words}/${rep.max_abstract_words}w · ~${rep.estimated_pages}/${rep.max_pages} pages (${esc(rep.venue)})
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <label style="font-size:11.5px;color:var(--text-muted)">Venue:</label>
          <select id="readiness-venue-select" style="padding:4px 8px;font-size:12px">
            <option value="neurips" ${venue === 'neurips' ? 'selected' : ''}>NeurIPS (9p)</option>
            <option value="icml" ${venue === 'icml' ? 'selected' : ''}>ICML (8p)</option>
            <option value="iclr" ${venue === 'iclr' ? 'selected' : ''}>ICLR (10p)</option>
            <option value="ieee" ${venue === 'ieee' ? 'selected' : ''}>IEEE Conf (6p)</option>
            <option value="acm" ${venue === 'acm' ? 'selected' : ''}>ACM (10p)</option>
            <option value="thesis" ${venue === 'thesis' ? 'selected' : ''}>Thesis / PhD</option>
            <option value="general" ${venue === 'general' ? 'selected' : ''}>General (12p)</option>
          </select>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>Pre-Flight Checklist</strong>
        ${(rep.checks || [])
          .map(
            (c) => `
          <div class="readiness-check-row ${esc(c.severity)}">
            <div>
              <div style="font-weight:600">${sevIcon(c.severity)} ${esc(c.title)}</div>
              <div style="font-size:11.5px;color:var(--text-muted)">${esc(c.detail)}</div>
            </div>
            <span class="badge ${c.severity === 'pass' ? 'accent' : c.severity === 'error' ? 'red' : c.severity === 'warning' ? 'amber' : ''}">${esc(c.severity)}</span>
          </div>
        `
          )
          .join('')}
      </div>

      ${
        rep.todo_leaks && rep.todo_leaks.length > 0
          ? `<div style="display:flex;flex-direction:column;gap:5px">
              <strong>⚠️ TODO / Comment Leaks (click to jump)</strong>
              <div class="mcp-chip-grid">
                ${rep.todo_leaks
                  .slice(0, 10)
                  .map(
                    (tk) =>
                      `<button class="sm btn-jump-todo" data-file="${esc(tk.file)}" data-line="${tk.line}" title="${esc(tk.snippet || '')}">${esc(tk.file)}:${tk.line}</button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        rep.section_words && rep.section_words.length > 0
          ? `<div style="display:flex;flex-direction:column;gap:5px">
              <strong>Word Breakdown by Section</strong>
              <div class="mcp-chip-grid">
                ${rep.section_words
                  .slice(0, 12)
                  .map(
                    (s) =>
                      `<span class="badge" title="${esc(s.file)}:${s.line}">${esc(s.title)}: <strong>${s.words}w</strong></span>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <strong>🚀 1-Click arXiv & Multi-Format Export</strong>
          <div style="display:flex;gap:12px;font-size:12px">
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
              <input type="checkbox" id="exp-flatten" checked /> Flatten \\input files
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
              <input type="checkbox" id="exp-strip-comments" checked /> Strip % comments
            </label>
          </div>
        </div>
        ${
          pkg
            ? `<div id="arxiv-package-manifest" class="arxiv-manifest-strip">
                <div class="arxiv-manifest-stats">
                  <span class="badge accent">${pkg.packaged_files.length} packaged</span>
                  <span class="badge">${pkg.inlined_inputs.length} inlined</span>
                  <span class="badge">${pkg.excluded_junk.length} aux excluded</span>
                  <span class="badge">${pkg.stripped_comment_lines} comment lines stripped</span>
                </div>
                <div class="arxiv-manifest-files" title="${esc(pkg.packaged_files.join(', '))}">
                  Archive: ${esc(pkg.packaged_files.slice(0, 8).join(', '))}${pkg.packaged_files.length > 8 ? ` +${pkg.packaged_files.length - 8} more` : ''}
                </div>
              </div>`
            : ''
        }
        <div class="export-card-grid">
          <button id="btn-exp-arxiv-tgz" class="primary sm" style="justify-content:center">📦 arXiv .tar.gz</button>
          <button id="btn-exp-arxiv-zip" class="sm" style="justify-content:center">🗜 arXiv .zip</button>
          <button id="btn-exp-arxiv-tex" class="sm" style="justify-content:center">📄 Flattened .tex</button>
          <button id="btn-exp-markdown" class="sm" style="justify-content:center">📝 Markdown (.md)</button>
          <button id="btn-exp-html" class="sm" style="justify-content:center">🌐 Standalone HTML</button>
          <button id="btn-exp-git-bundle" class="sm" style="justify-content:center">🔀 Git .bundle</button>
        </div>
      </div>
    `,
      true
    );

    document.getElementById('readiness-venue-select').onchange = (e) => {
      openReadinessExportModal(e.target.value);
    };
    document.querySelectorAll('.btn-jump-todo').forEach((btn) => {
      btn.onclick = () => {
        closeModal();
        openFileByPath(btn.dataset.file, Number(btn.dataset.line));
      };
    });
    const buildArxivUrl = (fmt) => {
      const flatten = document.getElementById('exp-flatten')?.checked ?? true;
      const strip = document.getElementById('exp-strip-comments')?.checked ?? true;
      return `/api/projects/${encodeURIComponent(projectId)}/export/arxiv?format=${encodeURIComponent(fmt)}&flatten=${flatten}&strip_comments=${strip}`;
    };
    document.getElementById('btn-exp-arxiv-tgz').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = buildArxivUrl('tar.gz');
    };
    document.getElementById('btn-exp-arxiv-zip').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = buildArxivUrl('zip');
    };
    document.getElementById('btn-exp-arxiv-tex').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = buildArxivUrl('tex');
    };
    document.getElementById('btn-exp-markdown').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = `/api/projects/${encodeURIComponent(projectId)}/export/markdown`;
    };
    document.getElementById('btn-exp-html').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = `/api/projects/${encodeURIComponent(projectId)}/export/html`;
    };
    document.getElementById('btn-exp-git-bundle').onclick = async () => {
      await flushPendingEditorEdits();
      window.location.href = `/api/projects/${encodeURIComponent(projectId)}/git/bundle`;
    };
  }

  function openCommandPalette() {
    const { outline } = getProjectMeta();
    const commands = [
      { label: '▶ Compile PDF', hint: 'Ctrl+Enter', run: () => triggerCompile(false) },
      { label: '🎯 SyncTeX: Jump Cursor to PDF Page', hint: 'SyncTeX', run: () => syncCursorToPdf() },
      { label: '📊 Publication Readiness & arXiv Export', hint: 'Modal', run: () => openReadinessExportModal() },
      { label: '📷 Image → LaTeX Vision OCR', hint: 'AI Hub', run: () => { state.aiSubTab = 'ocr'; openSidebarTab('ai'); } },
      { label: '🌐 Search Academic Papers (OpenAlex)', hint: 'BibTeX', run: () => { openSidebarTab('bibtex'); setTimeout(() => document.getElementById('doi-input')?.focus(), 40); } },
      { label: '🔍 Search Across All Files', hint: 'Ctrl+Shift+F', run: () => openProjectSearch() },
      { label: '🤖 Open AI & MCP Hub', hint: 'Sidebar', run: () => openSidebarTab('ai') },
      { label: '⚡ MCP Studio & Git Repo Bundle', hint: 'Modal', run: () => openGitMcpModal() },
      { label: '🗨 Open Team Chat', hint: 'Sidebar', run: () => openSidebarTab('chat') },
      { label: '👥 Share & Team Invites', hint: 'Modal', run: () => openShareModal() },
      { label: '🕘 Version History & Diff', hint: 'Modal', run: () => openHistoryModal() },
      { label: '⛶ Toggle Zen Mode', hint: 'View', run: () => toggleZen() },
      { label: '◐ Switch Theme', hint: currentTheme, run: () => cycleTheme() },
      ...state.files.map((f) => ({
        label: `📄 Open ${f.path}`,
        hint: 'File',
        run: () => openFile(f.id),
      })),
      ...outline.map((o) => ({
        label: `§ ${o.title}`,
        hint: `${o.file}:${o.line}`,
        run: () => openFileByPath(o.file, o.line),
      })),
    ];

    showModal(
      t('commandPalette'),
      `
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `
    );

    let visibleHits = [];
    let selectedIdx = 0;

    const updateActiveItem = () => {
      const items = document.querySelectorAll('#cmd-list .cmd-item');
      items.forEach((el, i) => {
        const isAct = i === selectedIdx;
        el.classList.toggle('active', isAct);
        if (isAct) el.scrollIntoView({ block: 'nearest' });
      });
    };

    const renderList = (q = '') => {
      const ql = q.toLowerCase();
      visibleHits = commands
        .filter((c) => !ql || c.label.toLowerCase().includes(ql) || c.hint.toLowerCase().includes(ql))
        .slice(0, 24);
      selectedIdx = 0;
      const list = document.getElementById('cmd-list');
      list.innerHTML =
        visibleHits.length === 0
          ? `<div style="padding:10px;color:var(--text-muted);font-size:12px">${esc(t('noMatchesFound'))}</div>`
          : visibleHits
              .map(
                (c, i) =>
                  `<div class="cmd-item ${i === 0 ? 'active' : ''}" data-idx="${i}"><span>${esc(c.label)}</span><span class="badge">${esc(c.hint)}</span></div>`
              )
              .join('');
      list.querySelectorAll('.cmd-item').forEach((el) => {
        el.onmouseenter = () => {
          selectedIdx = Number(el.dataset.idx);
          updateActiveItem();
        };
        el.onclick = () => {
          const hit = visibleHits[Number(el.dataset.idx)];
          closeModal();
          hit?.run();
        };
      });
    };
    renderList();
    const inp = document.getElementById('cmd-input');
    inp.focus();
    inp.oninput = (e) => renderList(e.target.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowDown' && visibleHits.length > 0) {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % visibleHits.length;
        updateActiveItem();
      } else if (e.key === 'ArrowUp' && visibleHits.length > 0) {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + visibleHits.length) % visibleHits.length;
        updateActiveItem();
      } else if (e.key === 'Enter' && visibleHits.length > 0) {
        e.preventDefault();
        const hit = visibleHits[selectedIdx] || visibleHits[0];
        closeModal();
        hit?.run();
      }
    };
  }

  function toggleZen() {
    setZenMode(!state.zenMode);
  }

  // ---------------- Wire Up All Workspace Controls ----------------

  document.getElementById('btn-back-dash').onclick = () => navigate('/');
  document.getElementById('btn-revoked-home').onclick = () => navigate('/');
  document.getElementById('btn-theme').onclick = cycleTheme;
  document.getElementById('btn-lang').onclick = toggleLang;
  document.getElementById('btn-share').onclick = openShareModal;
  document.getElementById('btn-history').onclick = openHistoryModal;
  document.getElementById('btn-readiness').onclick = () => openReadinessExportModal();
  document.getElementById('btn-git-mcp').onclick = () => openGitMcpModal();
  document.getElementById('sb-goal').onclick = () => {
    const next = prompt('Set project word count goal (minimum 100):', String(state.wordGoal));
    if (next === null) return;
    const parsed = Number(next);
    if (Number.isFinite(parsed) && parsed >= 100) {
      state.wordGoal = Math.round(parsed);
      localStorage.setItem(`rustlatex.goal.${projectId}`, String(state.wordGoal));
      updateWordGoalBar();
      showToast(`Word goal set to ${state.wordGoal} words`);
    } else {
      showToast('Word goal must be at least 100 words');
    }
  };
  document.getElementById('btn-font-dec').onclick = () => {
    state.fontSize = Math.max(11, state.fontSize - 1);
    localStorage.setItem('rustlatex.fontSize', String(state.fontSize));
    editorCtrl?.setFontSize(state.fontSize);
  };
  document.getElementById('btn-font-inc').onclick = () => {
    state.fontSize = Math.min(20, state.fontSize + 1);
    localStorage.setItem('rustlatex.fontSize', String(state.fontSize));
    editorCtrl?.setFontSize(state.fontSize);
  };
  document.getElementById('btn-wrap').onclick = () => {
    state.wordWrap = !state.wordWrap;
    localStorage.setItem('rustlatex.wordWrap', String(state.wordWrap));
    editorCtrl?.setWordWrap(state.wordWrap);
    showToast(state.wordWrap ? 'Word wrap ON' : 'Word wrap OFF');
  };
  document.getElementById('btn-compile').onclick = () => triggerCompile(false);
  document.getElementById('toggle-autocompile').onchange = (e) => {
    state.autoCompile = e.target.checked;
    showToast(state.autoCompile ? 'Auto-compile enabled' : 'Auto-compile disabled');
  };
  document.getElementById('btn-print-katex').onclick = () => {
    if (state.previewMode !== 'instant') {
      state.previewMode = 'instant';
      document.getElementById('mode-instant')?.classList.add('active');
      document.getElementById('mode-pdf')?.classList.remove('active');
      renderPreviewBody();
    }
    setTimeout(() => window.print(), 60);
  };
  document.getElementById('btn-cmd-palette').onclick = openCommandPalette;
  document.getElementById('btn-zen').onclick = toggleZen;

  // Drag & Drop file/image upload onto sidebar
  const sidebarDrop = document.getElementById('sidebar-content');
  sidebarDrop.ondragover = (e) => {
    e.preventDefault();
    sidebarDrop.classList.add('drop-active');
  };
  sidebarDrop.ondragleave = () => sidebarDrop.classList.remove('drop-active');
  sidebarDrop.ondrop = async (e) => {
    e.preventDefault();
    sidebarDrop.classList.remove('drop-active');
    const dropped = Array.from(e.dataTransfer?.files || []);
    if (dropped.length === 0) return;
    const fd = new FormData();
    for (const f of dropped) fd.append('file', f);
    try {
      await api(`/api/projects/${encodeURIComponent(projectId)}/files/upload`, {
        method: 'POST',
        body: fd,
      });
      await reloadProjectFiles();
      showToast(`Uploaded ${dropped.length} dropped file(s)`);
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById('btn-export-zip').onclick = () => {
    window.location.href = `/api/projects/${encodeURIComponent(projectId)}/export.zip`;
  };
  document.getElementById('btn-download-pdf').onclick = () => {
    if (!state.project.last_good_build_id) {
      showToast('Compile PDF first!');
      return;
    }
    window.open(`/api/projects/${encodeURIComponent(projectId)}/pdf?b=${encodeURIComponent(state.project.last_good_build_id)}`, '_blank');
  };

  const titleInput = document.getElementById('proj-title');
  if (state.me.role === 'owner') {
    titleInput.onchange = async () => {
      const next = titleInput.value.trim();
      if (!next) return;
      try {
        const res = await api(`/api/projects/${encodeURIComponent(projectId)}`, {
          method: 'PATCH',
          body: { title: next },
        });
        state.project = res.project;
      } catch (err) {
        showToast(err.message);
      }
    };
  }

  document.getElementById('engine-select').onchange = async (e) => {
    if (state.me.role === 'owner') {
      try {
        const res = await api(`/api/projects/${encodeURIComponent(projectId)}`, {
          method: 'PATCH',
          body: { compiler: e.target.value },
        });
        state.project = res.project;
      } catch (err) {
        showToast(err.message);
      }
    }
  };

  document.querySelectorAll('.rail-btn').forEach((btn) => {
    btn.onclick = () => {
      state.sidebarTab = btn.dataset.tab;
      renderSidebar();
    };
  });

  document.getElementById('mode-instant').onclick = () => {
    state.previewMode = 'instant';
    document.getElementById('mode-instant').classList.add('active');
    document.getElementById('mode-pdf').classList.remove('active');
    renderPreviewBody();
  };
  document.getElementById('mode-pdf').onclick = () => {
    state.previewMode = 'pdf';
    document.getElementById('mode-pdf').classList.add('active');
    document.getElementById('mode-instant').classList.remove('active');
    renderPreviewBody();
  };

  // Formatting toolbar shortcuts
  document.getElementById('fmt-bold').onclick = () => editorCtrl?.wrapSelection('\\textbf{', '}');
  document.getElementById('fmt-italic').onclick = () => editorCtrl?.wrapSelection('\\textit{', '}');
  document.getElementById('fmt-math').onclick = () => editorCtrl?.wrapSelection('$', '$');
  document.getElementById('fmt-eq').onclick = () =>
    editorCtrl?.insertText('\n\\begin{equation}\n  E = mc^2\n\\end{equation}\n');
  document.getElementById('fmt-cite').onclick = () => {
    state.sidebarTab = 'bibtex';
    renderSidebar();
  };
  document.getElementById('fmt-comment').onclick = () => {
    state.sidebarTab = 'comments';
    renderSidebar();
    setTimeout(() => document.getElementById('comment-input')?.focus(), 40);
  };

  // Multi-file upload handler
  const uploadInput = document.getElementById('hidden-file-upload');
  uploadInput.onchange = async () => {
    const files = Array.from(uploadInput.files || []);
    if (files.length === 0) return;
    const folder = prompt('Optional subfolder (leave blank for root, e.g. figures):', '') || '';
    const fd = new FormData();
    if (folder.trim()) fd.append('folder', folder.trim());
    for (const f of files) fd.append('file', f);
    try {
      await api(`/api/projects/${encodeURIComponent(projectId)}/files/upload`, {
        method: 'POST',
        body: fd,
      });
      await reloadProjectFiles();
      showToast(`Uploaded ${files.length} file(s)`);
    } catch (err) {
      showToast(err.message);
    } finally {
      uploadInput.value = '';
    }
  };

  // Resizable vertical splitter
  const splitter = document.getElementById('splitter');
  const splitContainer = document.getElementById('workspace-split');
  const editorPane = document.getElementById('editor-pane');
  const previewPane = document.getElementById('preview-pane');
  splitter.onpointerdown = (ev) => {
    ev.preventDefault();
    splitter.classList.add('dragging');
    const onMove = (m) => {
      const rect = splitContainer.getBoundingClientRect();
      const ratio = Math.max(0.22, Math.min(0.78, (m.clientX - rect.left) / rect.width));
      editorPane.style.flex = `0 0 ${ratio * 100}%`;
      previewPane.style.flex = `1 1 ${(1 - ratio) * 100}%`;
    };
    const onUp = () => {
      splitter.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Initial render + connect WebSocket + open main file
  if (state.zenMode) setZenMode(true);
  if (state.previewMode === 'pdf') {
    document.getElementById('mode-instant')?.classList.remove('active');
    document.getElementById('mode-pdf')?.classList.add('active');
  }
  updateSyncBadge();
  updateCommentsBadge();
  updateProposalsBadge();
  updateWordGoalBar();
  renderSidebar();
  renderDiagnosticsDrawer(false);
  renderPreviewBannerAndMeta();
  renderPreviewBody();
  connectWs();
  if (state.activeFileId) {
    openFile(state.activeFileId);
  }
}

route();
