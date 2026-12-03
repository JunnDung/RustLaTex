import{C as e,D as t,E as n,S as r,T as i,_ as a,a as o,b as s,c,d as l,f as u,h as d,i as f,j as p,k as m,l as h,m as g,n as _,o as v,p as ee,r as y,s as b,t as x,u as S,w as te,x as C}from"./codemirror-CZcrBpKj.js";import{a as w,c as T,d as ne,f as E,i as D,l as O,n as k,o as A,p as j,r as re,s as M,t as ie,u as N}from"./collab-CYDZjA-e.js";import{t as P}from"./katex-CQAYrYvL.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var ae={en:{heroTitle:`Collaborative LaTeX.<br/>Fast, Lightweight, Forever Free.`,tagline:`Blazing-fast, lightweight, 100% open-source collaborative LaTeX IDE built in Rust.`,mitBadge:`MIT Open Source · 100% Free`,themeLabel:`Theme`,newProject:`New Project`,importZip:`Import LaTeX ZIP`,yourProjects:`Your Projects`,noProjects:`No projects yet. Create one from a template or import a LaTeX ZIP archive.`,templatesTitle:`Start from a Template`,projectTitlePlaceholder:`Project title (e.g., NeurIPS 2026 Paper)`,authorNamePlaceholder:`Your display name (e.g., Alex)`,createBtn:`Create Project`,uploadZipBtn:`Choose .zip Archive`,openBtn:`Open`,deleteBtn:`Delete`,rev:`rev`,filesCount:`files`,owner:`Owner`,editor:`Editor`,viewer:`Viewer`,readOnlyBadge:`Read-Only`,backDashboard:`Projects`,compile:`Compile PDF`,compiling:`Compiling…`,instantPreview:`Instant Preview`,compiledPdf:`Compiled PDF`,share:`Share & Team`,history:`History`,gitMcp:`MCP & Git`,readinessExport:`Readiness & Export`,tabAi:`AI & MCP`,aiProposals:`Proposals`,aiCopilot:`Copilot`,aiOcr:`OCR`,mcpFeed:`MCP Feed`,copyAiContext:`Copy AI Context`,reviewDiff:`Review Diff`,acceptApply:`Accept & Apply`,rejectProposal:`Reject`,createMcpKey:`Create Agent Key`,inspectMcp:`Inspect Live MCP`,exportZip:`Export ZIP`,downloadPdf:`PDF`,synctexForward:`Sync Cursor → PDF`,synctexReverse:`PDF → Source`,searchOpenAlex:`Search OpenAlex`,wordGoal:`Goal`,synced:`Synced`,syncing:`Syncing…`,offline:`Offline — draft saved locally`,offlineSaving:`Offline — saving draft…`,revoked:`Access revoked — local draft kept`,connecting:`Connecting…`,draftConflictPrefix:`Your offline draft from document`,draftConflictMiddle:`was superseded by server version`,copyOfflineDraft:`Copy Offline Draft`,dismiss:`Dismiss`,copiedOfflineDraft:`Copied superseded offline draft to clipboard.`,tabFiles:`Files`,tabSearch:`Search`,tabOutline:`Outline`,tabBibtex:`BibTeX`,tabSymbols:`Symbols`,tabComments:`Comments`,tabChat:`Team Chat`,doiPlaceholder:`Paste DOI (10.xxxx/...) or arXiv ID (1706.03762)`,fetchCite:`Fetch`,formatBib:`Format .bib`,chatPlaceholder:`Message your team (Enter to send)…`,searchPlaceholder:`Search across all files…`,replacePlaceholder:`Replace with…`,replaceAllBtn:`Replace in File`,replaceAllProjectBtn:`Replace All`,searchEmptyHint:`Type to search across all .tex and .bib files.`,noMatchesFound:`No matches found.`,resizeBtn:`Resize`,mainLabel:`Main`,newFile:`New File`,uploadFile:`Upload`,setMainFile:`Set as Main .tex`,mainBadge:`MAIN`,rename:`Rename`,words:`words`,diagnostics:`Build Diagnostics`,rawLog:`Raw Log`,noErrors:`No errors or warnings.`,stalePdfBanner:`Document edited since last PDF build — recompile to update PDF.`,failedPdfBanner:`Latest build failed — displaying last successful PDF.`,noPdfYet:`Click Compile PDF (Ctrl+Enter) to generate a publication-ready PDF.`,joinProject:`Join Project`,inviteHeading:`You have been invited to collaborate`,inviteExpired:`This invitation link has expired.`,inviteRevoked:`This invitation link was deactivated by the project owner.`,inviteInvalid:`Invalid invitation link.`,createInvite:`Create Invite Link`,copyLink:`Copy Link`,copied:`Copied!`,revoke:`Revoke`,members:`Team Members`,activeInvites:`Invite Links`,createSnapshot:`Save Snapshot`,snapshotLabelPlaceholder:`Snapshot label (e.g., Before reviewer edits)`,restore:`Restore`,diffAgainstCurrent:`Diff vs Current`,compareAgainst:`Compare against`,currentWorkspace:`Current Workspace`,noChanges:`No differences found.`,noSnapshots:`No snapshots yet. Save your first milestone above.`,readOnlyHistory:`Read-only viewer: you can inspect snapshots and diffs, but cannot create or restore snapshots.`,binaryChanged:`Binary file changed (no line diff available).`,emptyFile:`Empty file.`,addComment:`Add Review Comment`,commentPlaceholder:`Write a review comment for the current line…`,resolve:`Resolve`,reopen:`Reopen`,insertTable:`Insert Table`,tableBuilder:`Visual Table Builder`,addBibEntry:`Add BibTeX Entry`,engine:`Engine`,zenMode:`Zen Mode`,commandPalette:`Quick Command (Ctrl+K)`,autoCompile:`Auto`,printPdf:`Print KaTeX PDF`,revokedBanner:`Your access to this project was revoked by the owner. Your unsynced local edits remain safely stored in this browser.`},vi:{heroTitle:`Soạn thảo LaTeX Cộng tác.<br/>Siêu nhanh, Siêu nhẹ, Miễn phí Trọn đời.`,tagline:`Trình soạn thảo LaTeX cộng tác siêu nhanh, siêu nhẹ, 100% mã nguồn mở và miễn phí bằng Rust.`,mitBadge:`Mã nguồn mở MIT · Miễn phí 100%`,themeLabel:`Giao diện`,newProject:`Tạo dự án mới`,importZip:`Nhập tệp ZIP LaTeX`,yourProjects:`Dự án của bạn`,noProjects:`Chưa có dự án nào. Hãy tạo từ mẫu có sẵn hoặc nhập tệp ZIP LaTeX.`,templatesTitle:`Bắt đầu từ Mẫu có sẵn`,projectTitlePlaceholder:`Tên dự án (VD: Khóa luận tốt nghiệp 2026)`,authorNamePlaceholder:`Tên hiển thị của bạn (VD: Minh)`,createBtn:`Tạo dự án`,uploadZipBtn:`Chọn tệp .zip`,openBtn:`Mở`,deleteBtn:`Xóa`,rev:`phiên bản`,filesCount:`tệp`,owner:`Chủ sở hữu`,editor:`Thành viên`,viewer:`Chỉ xem`,readOnlyBadge:`Chỉ xem`,backDashboard:`Dự án`,compile:`Biên dịch PDF`,compiling:`Đang biên dịch…`,instantPreview:`Xem trực tiếp`,compiledPdf:`PDF đã biên dịch`,share:`Chia sẻ & Nhóm`,history:`Lịch sử`,gitMcp:`MCP & Git`,readinessExport:`Kiểm tra & Xuất`,tabAi:`AI & MCP`,aiProposals:`Đề xuất AI`,aiCopilot:`Trợ lý AI`,aiOcr:`Ảnh → TeX`,mcpFeed:`Nhật ký MCP`,copyAiContext:`Chép ngữ cảnh AI`,reviewDiff:`Xem Diff`,acceptApply:`Chấp nhận & Áp dụng`,rejectProposal:`Từ chối`,createMcpKey:`Tạo khóa Agent`,inspectMcp:`Kiểm tra MCP trực tiếp`,exportZip:`Tải ZIP`,downloadPdf:`PDF`,synctexForward:`Đồng bộ → PDF`,synctexReverse:`PDF → Mã nguồn`,searchOpenAlex:`Tìm OpenAlex`,wordGoal:`Mục tiêu`,synced:`Đã đồng bộ`,syncing:`Đang lưu…`,offline:`Ngoại tuyến — đã lưu bản nháp cục bộ`,offlineSaving:`Ngoại tuyến — đang lưu bản nháp…`,revoked:`Đã bị thu hồi quyền — giữ bản cục bộ`,connecting:`Đang kết nối…`,draftConflictPrefix:`Bản nháp ngoại tuyến từ phiên bản tài liệu`,draftConflictMiddle:`đã được thay thế bởi phiên bản máy chủ`,copyOfflineDraft:`Chép bản nháp ngoại tuyến`,dismiss:`Đóng`,copiedOfflineDraft:`Đã sao chép bản nháp ngoại tuyến vào bộ nhớ tạm.`,tabFiles:`Tệp tin`,tabSearch:`Tìm kiếm`,tabOutline:`Mục lục`,tabBibtex:`BibTeX`,tabSymbols:`Ký hiệu`,tabComments:`Góp ý`,tabChat:`Trò chuyện`,doiPlaceholder:`Dán DOI (10.xxxx/...) hoặc arXiv ID (1706.03762)`,fetchCite:`Tra cứu`,formatBib:`Chuẩn hóa .bib`,chatPlaceholder:`Nhắn cho nhóm (Enter để gửi)…`,searchPlaceholder:`Tìm trên toàn bộ dự án…`,replacePlaceholder:`Thay thế bằng…`,replaceAllBtn:`Thay trong tệp`,replaceAllProjectBtn:`Thay toàn dự án`,searchEmptyHint:`Nhập từ khóa để tìm trong tất cả tệp .tex và .bib.`,noMatchesFound:`Không tìm thấy kết quả phù hợp.`,resizeBtn:`Đổi cỡ`,mainLabel:`Tệp chính`,newFile:`Tệp mới`,uploadFile:`Tải lên`,setMainFile:`Đặt làm tệp chính`,mainBadge:`CHÍNH`,rename:`Đổi tên`,words:`từ`,diagnostics:`Lỗi & Cảnh báo`,rawLog:`Nhật ký gốc`,noErrors:`Không có lỗi hay cảnh báo nào.`,stalePdfBanner:`Tài liệu đã được sửa sau lần biên dịch PDF gần nhất — bấm Biên dịch lại.`,failedPdfBanner:`Lần biên dịch mới nhất bị lỗi — đang giữ bản PDF thành công gần nhất.`,noPdfYet:`Bấm Biên dịch PDF (Ctrl+Enter) để tạo tệp PDF hoàn chỉnh.`,joinProject:`Tham gia dự án`,inviteHeading:`Bạn được mời cộng tác trên dự án LaTeX`,inviteExpired:`Liên kết mời này đã hết hạn.`,inviteRevoked:`Liên kết mời này đã bị chủ dự án vô hiệu hóa.`,inviteInvalid:`Liên kết mời không hợp lệ.`,createInvite:`Tạo link mời`,copyLink:`Chép link`,copied:`Đã chép!`,revoke:`Thu hồi`,members:`Thành viên nhóm`,activeInvites:`Liên kết mời`,createSnapshot:`Lưu mốc phiên bản`,snapshotLabelPlaceholder:`Tên mốc (VD: Trước khi sửa góp ý)`,restore:`Khôi phục`,diffAgainstCurrent:`So sánh với hiện tại`,compareAgainst:`So sánh với`,currentWorkspace:`Bản làm việc hiện tại`,noChanges:`Không có thay đổi nào.`,noSnapshots:`Chưa có mốc phiên bản nào. Lưu mốc đầu tiên ở trên.`,readOnlyHistory:`Chế độ chỉ xem: bạn có thể xem mốc và so sánh diff, nhưng không thể tạo hoặc khôi phục mốc.`,binaryChanged:`Tệp nhị phân đã thay đổi (không có diff theo dòng).`,emptyFile:`Tệp trống.`,addComment:`Thêm góp ý`,commentPlaceholder:`Nhập góp ý cho dòng hiện tại…`,resolve:`Xong`,reopen:`Mở lại`,insertTable:`Chèn bảng`,tableBuilder:`Tạo bảng trực quan`,addBibEntry:`Thêm trích dẫn BibTeX`,engine:`Trình biên dịch`,zenMode:`Chế độ tập trung`,commandPalette:`Lệnh nhanh (Ctrl+K)`,autoCompile:`Tự động`,printPdf:`In PDF KaTeX`,revokedBanner:`Quyền truy cập dự án của bạn đã bị chủ sở hữu thu hồi. Các thay đổi chưa đồng bộ vẫn được giữ an toàn trên trình duyệt này.`}},F=localStorage.getItem(`rustlatex.lang`)||`en`;ae[F]||(F=`en`),typeof document<`u`&&(document.documentElement.lang=F);function oe(){return F}function se(e){ae[e]&&(F=e,localStorage.setItem(`rustlatex.lang`,e),typeof document<`u`&&(document.documentElement.lang=e))}function I(e){return ae[F]&&ae[F][e]||ae.en[e]||e}function L(e){let t=``,n=32768;for(let r=0;r<e.length;r+=n)t+=String.fromCharCode.apply(null,e.subarray(r,r+n));return btoa(t)}function R(e){let t=atob(e),n=new Uint8Array(t.length);for(let e=0;e<t.length;e++)n[e]=t.charCodeAt(e);return n}var ce=S.define({startState(){return{inMath:!1}},token(e,t){return e.peek()===`%`?(e.skipToEnd(),`comment`):e.match(`$$`)?(t.inMath=!t.inMath,`string`):e.peek()===`$`?(e.next(),t.inMath=!t.inMath,`string`):e.match(/\\(?:begin|end)\{[^}]*\}/)?`keyword`:e.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)?`heading`:e.match(/\\[a-zA-Z@]+\*?/)||e.match(/\\[^a-zA-Z\s]/)?t.inMath?`string`:`tagName`:e.peek()===`{`||e.peek()===`}`||e.peek()===`[`||e.peek()===`]`?(e.next(),`bracket`):(e.next(),t.inMath?`string`:null)}}),le=h.define([{tag:d.comment,class:`tok-tex-comment`},{tag:d.keyword,class:`tok-tex-env`},{tag:d.heading,class:`tok-tex-section`},{tag:d.tagName,class:`tok-tex-cmd`},{tag:d.string,class:`tok-tex-math`},{tag:d.bracket,class:`tok-tex-brace`}]),ue=[f("\\section{${Title}}\n\\label{sec:${label}}\n${}",{label:`\\section`,detail:`Numbered section`,type:`keyword`}),f("\\subsection{${Title}}\n${}",{label:`\\subsection`,detail:`Numbered subsection`,type:`keyword`}),f("\\subsubsection{${Title}}\n${}",{label:`\\subsubsection`,detail:`Sub-subsection`,type:`keyword`}),f(`\\begin{equation}
\\label{eq:\${label}}
  \${E = mc^2}
\\end{equation}`,{label:`\\begin{equation}`,detail:`Numbered equation`,type:`keyword`}),f("\\begin{align}\n  ${a} &= ${b} \\\\\n  ${c} &= ${d}\n\\end{align}",{label:`\\begin{align}`,detail:`Aligned equations`,type:`keyword`}),f(`\\begin{itemize}
  \\item \${First item}
  \\item \${Second item}
\\end{itemize}`,{label:`\\begin{itemize}`,detail:`Bulleted list`,type:`keyword`}),f(`\\begin{enumerate}
  \\item \${First item}
  \\item \${Second item}
\\end{enumerate}`,{label:`\\begin{enumerate}`,detail:`Numbered list`,type:`keyword`}),f(`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{\${image}}
\\caption{\${Caption}}
\\label{fig:\${label}}
\\end{figure}`,{label:`\\begin{figure}`,detail:`Figure with caption`,type:`keyword`}),f(`\\begin{table}[h]
\\centering
\\caption{\${Caption}}
\\label{tab:\${label}}
\\begin{tabular}{lcc}
\\toprule
\${Col 1} & \${Col 2} & \${Col 3} \\\\
\\midrule
\${A} & \${1} & \${2} \\\\
\\bottomrule
\\end{tabular}
\\end{table}`,{label:`\\begin{table}`,detail:`Booktabs table`,type:`keyword`}),f(`\\begin{abstract}
\${Summary text}
\\end{abstract}`,{label:`\\begin{abstract}`,detail:`Abstract block`,type:`keyword`}),f(`\\begin{verbatim}
\${code}
\\end{verbatim}`,{label:`\\begin{verbatim}`,detail:`Code / verbatim`,type:`keyword`}),f(`\\begin{quote}
\${Quoted text}
\\end{quote}`,{label:`\\begin{quote}`,detail:`Block quote`,type:`keyword`}),f("\\textbf{${text}}",{label:`\\textbf`,detail:`Bold text`,type:`function`}),f("\\textit{${text}}",{label:`\\textit`,detail:`Italic text`,type:`function`}),f("\\texttt{${code}}",{label:`\\texttt`,detail:`Monospace text`,type:`function`}),f("\\emph{${text}}",{label:`\\emph`,detail:`Emphasized text`,type:`function`}),f("\\underline{${text}}",{label:`\\underline`,detail:`Underlined text`,type:`function`}),f("\\href{${https://}}{${label}}",{label:`\\href`,detail:`Hyperlink`,type:`function`}),f("\\frac{${num}}{${den}}",{label:`\\frac`,detail:`Fraction`,type:`function`}),f("\\sqrt{${x}}",{label:`\\sqrt`,detail:`Square root`,type:`function`}),f("\\sum_{${i=1}}^{${n}} ${}",{label:`\\sum`,detail:`Summation`,type:`function`}),f("\\int_{${a}}^{${b}} ${} \\, dx",{label:`\\int`,detail:`Integral`,type:`function`}),f("\\lim_{${x \\to \\infty}} ${}",{label:`\\lim`,detail:`Limit`,type:`function`}),f("\\cite{${key}}",{label:`\\cite`,detail:`Citation from .bib`,type:`function`}),f("\\ref{${label}}",{label:`\\ref`,detail:`Cross-reference`,type:`function`}),f("\\eqref{${eq:label}}",{label:`\\eqref`,detail:`Equation reference`,type:`function`}),f("\\label{${key}}",{label:`\\label`,detail:`Define anchor label`,type:`function`}),f("\\input{${sections/file}}",{label:`\\input`,detail:`Include .tex file`,type:`function`}),f("\\includegraphics[width=0.8\\linewidth]{${file}}",{label:`\\includegraphics`,detail:`Insert image`,type:`function`}),f("\\usepackage{${package}}",{label:`\\usepackage`,detail:`Import LaTeX package`,type:`keyword`}),f("\\newcommand{\\${cmd}}[1]{${definition}}",{label:`\\newcommand`,detail:`Custom macro`,type:`keyword`}),f(`\\alpha`,{label:`\\alpha`,detail:`α`,type:`constant`}),f(`\\beta`,{label:`\\beta`,detail:`β`,type:`constant`}),f(`\\gamma`,{label:`\\gamma`,detail:`γ`,type:`constant`}),f(`\\delta`,{label:`\\delta`,detail:`δ`,type:`constant`}),f(`\\epsilon`,{label:`\\epsilon`,detail:`ε`,type:`constant`}),f(`\\theta`,{label:`\\theta`,detail:`θ`,type:`constant`}),f(`\\lambda`,{label:`\\lambda`,detail:`λ`,type:`constant`}),f(`\\mu`,{label:`\\mu`,detail:`μ`,type:`constant`}),f(`\\pi`,{label:`\\pi`,detail:`π`,type:`constant`}),f(`\\sigma`,{label:`\\sigma`,detail:`σ`,type:`constant`}),f(`\\omega`,{label:`\\omega`,detail:`ω`,type:`constant`}),f(`\\infty`,{label:`\\infty`,detail:`∞`,type:`constant`}),f(`\\partial`,{label:`\\partial`,detail:`∂`,type:`constant`}),f(`\\nabla`,{label:`\\nabla`,detail:`∇`,type:`constant`}),f(`\\forall`,{label:`\\forall`,detail:`∀`,type:`constant`}),f(`\\exists`,{label:`\\exists`,detail:`∃`,type:`constant`}),f(`\\in`,{label:`\\in`,detail:`∈`,type:`constant`}),f(`\\subset`,{label:`\\subset`,detail:`⊂`,type:`constant`}),f(`\\leq`,{label:`\\leq`,detail:`≤`,type:`constant`}),f(`\\geq`,{label:`\\geq`,detail:`≥`,type:`constant`}),f(`\\neq`,{label:`\\neq`,detail:`≠`,type:`constant`}),f(`\\approx`,{label:`\\approx`,detail:`≈`,type:`constant`}),f(`\\rightarrow`,{label:`\\rightarrow`,detail:`→`,type:`constant`}),f(`\\Rightarrow`,{label:`\\Rightarrow`,detail:`⇒`,type:`constant`})];function de(e){return t=>{let n=e(),r=t.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);if(r){let e=r.text.lastIndexOf(`,`),t=r.text.lastIndexOf(`{`),i=Math.max(e,t)+1,a=r.from+i,o=n.citations.map(e=>({label:e.key,detail:`${e.author||``} (${e.year||``})`.trim(),info:e.title,type:`variable`}));if(o.length>0)return{from:a,options:o,validFor:/^[^,}]*$/}}let i=t.matchBefore(/\\(?:eq)?ref\{[^}]*$/);if(i){let e=i.from+i.text.lastIndexOf(`{`)+1,t=n.labels.map(e=>({label:e.key,detail:`${e.file}:${e.line}`,type:`variable`}));if(t.length>0)return{from:e,options:t,validFor:/^[^}]*$/}}let a=t.matchBefore(/\\(?:input|include)\{[^}]*$/);if(a){let e=a.from+a.text.lastIndexOf(`{`)+1,t=n.texFiles.map(e=>({label:e.replace(/\.tex$/i,``),detail:e,type:`text`}));if(t.length>0)return{from:e,options:t,validFor:/^[^}]*$/}}let o=t.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);if(o){let e=o.from+o.text.lastIndexOf(`{`)+1,t=n.imageFiles.map(e=>({label:e,detail:`image asset`,type:`text`}));if(t.length>0)return{from:e,options:t,validFor:/^[^}]*$/}}let s=t.matchBefore(/\\[a-zA-Z{}]*$/);return!s&&!t.explicit||s&&s.from===s.to&&!t.explicit?null:{from:s?s.from:t.pos,options:ue,validFor:/^\\[a-zA-Z{}]*$/}}}function z(e){return _(t=>{let n=[],r=t.state.doc.toString(),i=r.split(`
`),a=e(),o=new Set(a.labels.map(e=>e.key)),s=new Set(a.citations.map(e=>e.key)),c=[],l=0,u=0,d=!1,f=0;for(let e=0;e<i.length;e++){let t=i[e],r=t.length,a=fe(t),p=a>=0?t.slice(0,a):t;if(d){(p.includes(`\\end{verbatim}`)||p.includes(`\\end{lstlisting}`))&&(d=!1,c.length&&(c[c.length-1].env===`verbatim`||c[c.length-1].env===`lstlisting`)&&c.pop()),f+=r+1;continue}for(let e=0;e<p.length;e++)p[e]===`\\`?e++:p[e]===`{`?(l++,u=f+e):p[e]===`}`&&(l===0?n.push({from:f+e,to:f+e+1,severity:`error`,message:`Unexpected closing '}' without matching '{'`}):l--);let m=/\\(begin|end)\{([^}]+)\}/g,h;for(;(h=m.exec(p))!==null;){let e=h[1],t=h[2].trim(),r=f+h.index,i=r+h[0].length;if(e===`begin`)(t===`verbatim`||t===`lstlisting`)&&(d=!0),c.push({env:t,from:r,to:i});else if(c.length===0)n.push({from:r,to:i,severity:`error`,message:`Unexpected \\end{${t}} without matching \\begin`});else{let e=c.pop();e.env!==t&&n.push({from:r,to:i,severity:`error`,message:`\\end{${t}} does not match open \\begin{${e.env}}`})}}if(o.size>0){let e=/\\(?:eq)?ref\{([^}]+)\}/g;for(;(h=e.exec(p))!==null;){let e=h[1].trim();o.has(e)||n.push({from:f+h.index,to:f+h.index+h[0].length,severity:`warning`,message:`Label '${e}' is not defined in this project`})}}if(s.size>0){let e=/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;for(;(h=e.exec(p))!==null;){let e=h[1].split(`,`).map(e=>e.trim()).filter(Boolean);for(let t of e)s.has(t)||n.push({from:f+h.index,to:f+h.index+h[0].length,severity:`warning`,message:`Citation '${t}' not found in .bib files`})}}f+=r+1}for(let e of c)n.push({from:e.from,to:e.to,severity:`error`,message:`Unclosed environment \\begin{${e.env}}`});return l>0&&u<r.length&&n.push({from:u,to:Math.min(u+1,r.length),severity:`error`,message:`Unclosed '{' (${l} remaining)`}),n},{delay:350})}function fe(e){for(let t=0;t<e.length;t++)if(e[t]===`%`){let n=0,r=t-1;for(;r>=0&&e[r]===`\\`;)n++,r--;if(n%2==0)return t}return-1}function pe(e){let t=e,n=t.indexOf(`\\begin{document}`);n>=0&&(t=t.slice(n+16));let r=t.indexOf(`\\end{document}`);r>=0&&(t=t.slice(0,r)),t=t.replace(/(^|[^\\])%.*$/gm,`$1`).replace(/\$\$[\s\S]*?\$\$/g,` `).replace(/\$[^$]*\$/g,` `).replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g,` `).replace(/\\[a-zA-Z@]+\*?/g,` `).replace(/[{}[\]~\\]/g,` `);let i=t.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);return i?i.length:0}var B=`updates`,me=`custom`,he=500,ge=`rustlatex.draftwal.v1:`,_e=`rustlatex.unsynced.v1:`,V=32,ve=262144,ye=`local-persistence`;function H(e){try{return typeof localStorage<`u`?localStorage.getItem(e):null}catch{return null}}function U(e,t){try{return typeof localStorage>`u`?!1:(localStorage.setItem(e,t),!0)}catch{return!1}}function be(e){try{typeof localStorage<`u`&&localStorage.removeItem(e)}catch{}}function xe(e){if(!e)return null;try{return JSON.parse(e)}catch{return null}}function Se(e){return new Promise((t,n)=>{if(typeof indexedDB>`u`){n(Error(`IndexedDB unavailable`));return}let r;try{r=indexedDB.open(e)}catch(e){n(e);return}r.onupgradeneeded=()=>{let e=r.result;e.objectStoreNames.contains(B)||e.createObjectStore(B,{autoIncrement:!0}),e.objectStoreNames.contains(me)||e.createObjectStore(me)},r.onerror=()=>n(r.error||Error(`Failed to open IndexedDB`)),r.onsuccess=()=>{let e=r.result;e.onversionchange=()=>{try{e.close()}catch{}},t(e)}})}function Ce(e){return new Promise(t=>{let n;try{n=e.transaction([B],`readonly`)}catch{t({updates:[],count:0});return}let r=n.objectStore(B),i=r.getAll(),a=r.count();i.onerror=()=>{},a.onerror=()=>{},n.oncomplete=()=>{let e=Array.isArray(i.result)?i.result:[];t({updates:e,count:typeof a.result==`number`?a.result:e.length})},n.onabort=()=>t({updates:[],count:0}),n.onerror=()=>t({updates:[],count:0})})}function we(e,t,n=null){return new Promise(r=>{let i;try{i=e.transaction([B],`readwrite`)}catch{r(!1);return}let a=!1,o=e=>{a||(a=!0,r(e))};i.oncomplete=()=>o(!0),i.onabort=()=>o(!1),i.onerror=()=>o(!1);try{let e=i.objectStore(B);if(n){let t=e.clear();t.onerror=()=>{};let r=e.add(n);r.onerror=()=>{}}else for(let n of t){let t=e.add(n);t.onerror=()=>{}}}catch{o(!1)}})}var Te=class{constructor({projectId:e,memberId:t,fileId:n,filePath:r,docEpoch:i,doc:a,onDraftStateChange:o,onEpochConflict:s}){this.projectId=e,this.memberId=t,this.fileId=n,this.filePath=r,this.docEpoch=i,this.doc=a,this.onDraftStateChange=o,this.onEpochConflict=s,this.dbName=`rustlatex:${e}:${t}:${n}:e${i}`,this.walKey=`${ge}${e}:${t}:${n}`,this.unsyncedKey=`${_e}${e}:${t}:${n}`,this.db=null,this.dbSize=0,this.ready=!1,this.destroyed=!1,this.writeSeq=0,this.committedSeq=0,this.pendingWal=[],this.pendingRemote=[],this.flushing=!1,this.retryTimer=null,this.retryDelayMs=400,this.draftState=`saved`,this.hasUnsynced=!1,this.localDurableWaiters=[],this.whenReady=this._init()}_setDraftState(e){this.draftState!==e&&(this.draftState=e,this.destroyed||this.onDraftStateChange?.(e))}_boundedDocText(){try{return this.doc.getText(`content`).toString().slice(0,ve)}catch{return``}}_compactPendingWal(){if(this.pendingWal.length<=1)return;let e=E(this.pendingWal.map(e=>e.bytes)),t=this.pendingWal[this.pendingWal.length-1].seq;this.pendingWal=[{seq:t,bytes:e,b64:L(e)}]}_writeWalSync(){if(this.pendingWal.length===0)return be(this.walKey),!0;this.pendingWal.length>V&&this._compactPendingWal();let e=()=>JSON.stringify({v:1,docEpoch:this.docEpoch,filePath:this.filePath,updatedAt:Date.now(),updates:this.pendingWal.map(e=>e.b64)});return U(this.walKey,e())?!0:this.pendingWal.length>1&&(this._compactPendingWal(),U(this.walKey,e()))}markUnsyncedLocalEdit(e=!1){this.hasUnsynced=!0;let t={v:1,docEpoch:this.docEpoch,filePath:this.filePath,updatedAt:Date.now()};e&&(t.text=this._boundedDocText()),!U(this.unsyncedKey,JSON.stringify(t))&&e&&(delete t.text,U(this.unsyncedKey,JSON.stringify(t)))}clearUnsyncedMarker(){this.hasUnsynced=!1,be(this.unsyncedKey)}hasPendingLocalWrite(){return this.pendingWal.length>0}hasUnsyncedDraft(){return this.hasUnsynced||this.pendingWal.length>0}recordUpdate(e,t){if(this.destroyed||t===ye)return;if(t===`remote`){this.pendingRemote.push(e),this.ready&&this._scheduleFlush();return}let n=++this.writeSeq,r=L(e);this.pendingWal.push({seq:n,bytes:e,b64:r}),this._writeWalSync(),this.hasUnsynced||this.markUnsyncedLocalEdit(!1),this._setDraftState(`saving`),this.ready&&this._scheduleFlush()}flushBeforeUnload(){this.pendingWal.length>0&&this._writeWalSync(),this.hasUnsynced&&this.markUnsyncedLocalEdit(!0)}async _reconstructSupersededDraft(e,t,n){let r=`rustlatex:${this.projectId}:${this.memberId}:${this.fileId}:e${e}`,i=``;try{let e=new M,n=null;try{n=await Se(r);let{updates:t}=await Ce(n);for(let n of t)n instanceof Uint8Array&&n.length>0&&O(e,n)}catch{}finally{try{n?.close()}catch{}}if(t&&Array.isArray(t.updates))for(let n of t.updates)try{let t=R(n);t.length>0&&O(e,t)}catch{}i=e.getText(`content`).toString(),e.destroy()}catch{i=``}return!i&&typeof n?.text==`string`&&(i=n.text),i}async _init(){let e=xe(H(this.walKey)),t=xe(H(this.unsyncedKey)),n=[];if(e&&e.docEpoch===this.docEpoch&&Array.isArray(e.updates)){for(let t of e.updates)if(typeof t==`string`&&t)try{let e=R(t);e.length>0&&n.push({seq:0,bytes:e,b64:t})}catch{}n.length>0&&(this.hasUnsynced=!0,this._setDraftState(`saving`))}t&&t.docEpoch===this.docEpoch&&(this.hasUnsynced=!0);let r=e&&Number(e.docEpoch)!==this.docEpoch?e:null,i=t&&Number(t.docEpoch)!==this.docEpoch?t:null;if(r||i){let e=Number(r?.docEpoch??i?.docEpoch??0);r&&be(this.walKey),i&&be(this.unsyncedKey),this._reconstructSupersededDraft(e,r,i).then(t=>{this.destroyed||this.onEpochConflict?.({oldEpoch:e,newEpoch:this.docEpoch,filePath:this.filePath,draftText:t})})}try{let e=await Se(this.dbName);if(this.destroyed){try{e.close()}catch{}return}this.db=e;let{updates:t,count:r}=await Ce(e);if(this.destroyed)return;this.dbSize=r,(t.length>0||n.length>0)&&j(this.doc,()=>{for(let e of t)if(e instanceof Uint8Array&&e.length>0)try{O(this.doc,e)}catch{}for(let e of n)try{O(this.doc,e.bytes)}catch{}},ye,!1)}catch{!this.destroyed&&n.length>0&&j(this.doc,()=>{for(let e of n)try{O(this.doc,e.bytes)}catch{}},ye,!1)}this.destroyed||(n.length>0&&(this.pendingWal=n.concat(this.pendingWal),this._writeWalSync()),this.ready=!0,this.pendingWal.length>0||this.pendingRemote.length>0?await this._flushToIdb():this._setDraftState(`saved`))}_scheduleFlush(){this.flushing||this.destroyed||!this.db||this._flushToIdb()}async _flushToIdb(){if(!(this.flushing||this.destroyed||!this.db)){this.retryTimer&&=(clearTimeout(this.retryTimer),null),this.flushing=!0;try{for(;!this.destroyed&&this.db&&(this.pendingWal.length>0||this.pendingRemote.length>0);){let e=this.pendingWal.slice(),t=this.pendingRemote.slice(),n=e.length>0?e[e.length-1].seq:-1,r=e.map(e=>e.bytes).concat(t),i=this.dbSize+r.length>=he,a=i?N(this.doc):null;if(!await we(this.db,r,a)){if(this.pendingWal.length>0&&(this._writeWalSync(),this._setDraftState(`saving`)),!this.destroyed&&!this.retryTimer){let e=this.retryDelayMs;this.retryDelayMs=Math.min(this.retryDelayMs*2,4e3),this.retryTimer=setTimeout(()=>{this.retryTimer=null,this._flushToIdb()},e)}return}this.retryDelayMs=400,this.dbSize=i?1:this.dbSize+r.length,e.length>0&&(this.committedSeq=Math.max(this.committedSeq,n),this.pendingWal=this.pendingWal.filter(e=>e.seq>n),this._writeWalSync()),t.length>0&&this.pendingRemote.splice(0,t.length),this.pendingWal.length===0&&(this._setDraftState(`saved`),this._resolveLocalWaiters())}}finally{this.flushing=!1}}}waitForLocalDurable(e=5e3){return this.ready&&this.pendingWal.length===0?Promise.resolve(!0):new Promise(t=>{let n=setTimeout(()=>t(!1),e);this.localDurableWaiters.push(()=>{clearTimeout(n),t(!0)}),this.ready&&this._scheduleFlush()})}_resolveLocalWaiters(){let e=this.localDurableWaiters.splice(0,this.localDurableWaiters.length);for(let t of e)t()}destroy(){if(this.flushBeforeUnload(),this.destroyed=!0,this.retryTimer&&=(clearTimeout(this.retryTimer),null),this._resolveLocalWaiters(),this.db){try{this.db.close()}catch{}this.db=null}}};function Ee(e){if(typeof e!=`string`||!e.trim())return`#30bced`;let t=e.match(/^var\(--rustlatex-caret-[^,]+,\s*(.+)\)$/);return(t?t[1]:e).trim()}function De(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(36)}var Oe=class{constructor({mountEl:e,projectId:t,member:n,fileId:r,filePath:i,docEpoch:a=1,readOnly:o=!1,fontSize:s=13.5,wordWrap:c=!0,initialJumpLine:l=null,sendWs:u,getProjectMeta:d,onTextChange:f,onCursorChange:p,onMathAtCursor:h,onSyncStateChange:g,onDraftStateChange:_,onEpochConflict:v,onEpochMismatch:ee,onCompileShortcut:y,onCommandPaletteShortcut:b,onProjectSearchShortcut:x}){this.mountEl=e,this.projectId=t,this.member=n,this.fileId=r,this.filePath=i,this.docEpoch=a,this.readOnly=o,this.fontSize=s,this.wordWrap=c,this.pendingJumpLine=l,this.sendWs=u,this.getProjectMeta=d,this.onTextChange=f,this.onCursorChange=p,this.onMathAtCursor=h,this.onSyncStateChange=g,this.onDraftStateChange=_,this.onEpochConflict=v,this.onEpochMismatch=ee,this.onCompileShortcut=y,this.onCommandPaletteShortcut=b,this.onProjectSearchShortcut=x,this.wrapCompartment=new m,this.themeCompartment=new m,this.doc=new M,this.ytext=this.doc.getText(`content`),this.awareness=new re(this.doc),this.undoManager=new T(this.ytext),this.pendingAcks=new Map,this.queuedUpdates=[],this.batchTimer=null,this.syncResolvers=[],this.destroyed=!1,this.idbReady=!1,this.wsSynced=!1,this.epochMismatchNotified=!1,this.msgCounter=0;let S=n.color||`#3b82f6`;this.awareness.setLocalStateField(`user`,{name:n.display_name,baseName:n.display_name,memberId:n.id,baseColor:S,color:`var(--rustlatex-caret-${n.id}-${this.doc.clientID}, ${S})`,colorLight:S+`33`}),this._onAwarenessNormalize=()=>{this.destroyed||this._normalizeRemoteAwarenessStates()},this.awareness.on(`change`,this._onAwarenessNormalize),this.persistence=new Te({projectId:t,memberId:n.id,fileId:r,filePath:i,docEpoch:a,doc:this.doc,onDraftStateChange:e=>{this.destroyed||this.onDraftStateChange?.(e)},onEpochConflict:e=>{this.destroyed||this.onEpochConflict?.(e)}}),this.persistence.whenReady.then(()=>{if(!this.destroyed){if(this.idbReady=!0,this.onTextChange(this.ytext.toString()),this.pendingJumpLine&&this.view.state.doc.lines>=this.pendingJumpLine){let e=this.pendingJumpLine;this.pendingJumpLine=null,this.jumpToLine(e)}this.requestServerSync()}}),this._onDocUpdate=(e,t)=>{this.destroyed||(this.persistence.recordUpdate(e,t),t===`remote`||t===ye?this.onTextChange(this.ytext.toString()):(this.onTextChange(this.ytext.toString()),this.enqueueLocalUpdate(e)))},this.doc.on(`update`,this._onDocUpdate),this._onPageHide=()=>{this.destroyed||(this.persistence.flushBeforeUnload(),this.wsSynced&&this.queuedUpdates.length>0&&this.flushQueuedUpdates())},window.addEventListener(`pagehide`,this._onPageHide),window.addEventListener(`beforeunload`,this._onPageHide),this._onAwarenessUpdate=({added:e,updated:t,removed:n},r)=>{if(this.destroyed||r===`remote`||!e.concat(t).concat(n).includes(this.doc.clientID))return;let i=w(this.awareness,[this.doc.clientID]);this.sendWs({type:`awareness_update`,file_id:this.fileId,doc_epoch:this.docEpoch,update_b64:L(i),client_id:this.doc.clientID})},this.awareness.on(`update`,this._onAwarenessUpdate),this.view=this._mountCodeMirror()}_normalizeRemoteAwarenessStates(){let e=[];this.awareness.getStates().forEach((t,n)=>{if(!t||!t.user)return;let r=String(t.user.baseName||t.user.name||`Anonymous`).trim()||`Anonymous`,i=t.user.baseColor||Ee(t.user.color);t.user.baseName=r,t.user.baseColor=i,e.push({clientId:n,state:t,baseName:r,baseColor:i,memberId:t.user.memberId?String(t.user.memberId):``})});let t=new Map;for(let n of e){let e=n.baseName.toLowerCase();t.has(e)||t.set(e,[]),t.get(e).push(n)}for(let e of t.values()){e.length>1&&e.sort((e,t)=>{let n=e.memberId.localeCompare(t.memberId);return n===0?e.clientId-t.clientId:n});let t=e.length>1&&e.every(t=>t.memberId&&t.memberId===e[0].memberId);for(let n=0;n<e.length;n++){let r=e[n];if(r.clientId===this.doc.clientID)continue;let i=e.length===1?r.baseName:t?`${r.baseName} (${n+1})`:`${r.baseName} · #${n+1}`;r.state.user.name=i,r.state.user.color=`var(--rustlatex-caret-c${r.clientId}-${De(i)}, ${r.baseColor})`,r.state.user.colorLight||(r.state.user.colorLight=`${r.baseColor}33`)}}}_mountCodeMirror(){this.mountEl.innerHTML=``;let d=i.of([{key:`Mod-Enter`,run:()=>(this.onCompileShortcut?.(),!0)},{key:`Mod-s`,run:()=>(this.onCompileShortcut?.(),!0)},{key:`Mod-k`,run:()=>(this.onCommandPaletteShortcut?.(),!0)},{key:`Mod-Shift-f`,run:()=>(this.onProjectSearchShortcut?.(),!0)},{key:`Mod-b`,run:e=>(W(e,`\\textbf{`,`}`),!0)},{key:`Mod-i`,run:e=>(W(e,`\\textit{`,`}`),!0)},{key:`Mod-/`,run:e=>(ke(e),!0)},{key:`Enter`,run:e=>Ae(e)}]),f=p.create({doc:this.ytext.toString(),extensions:[n(),te(),e(),C(),r(),t(),s(),ee(),l(),u(),o(),this.wrapCompartment.of(this.wordWrap?a.lineWrapping:[]),this.themeCompartment.of(a.theme({"&":{fontSize:`${this.fontSize}px`}})),p.readOnly.of(this.readOnly),a.editable.of(!this.readOnly),ce,g(le),y({override:[de(this.getProjectMeta)],activateOnTyping:!0}),z(this.getProjectMeta),x(),ie(this.ytext,this.awareness,{undoManager:this.undoManager}),d,i.of([...k,...b,...v,c]),a.updateListener.of(e=>{if(e.selectionSet||e.docChanged){let t=e.state.selection.main.head,n=e.state.doc.lineAt(t);this.onCursorChange({line:n.number,col:t-n.from+1}),this.onMathAtCursor&&this.onMathAtCursor(je(e.state.doc,t))}})]});return new a({state:f,parent:this.mountEl})}requestServerSync(){if(this.destroyed||!this.idbReady)return;let e=ne(this.doc);this.sendWs({type:`subscribe_file`,file_id:this.fileId,doc_epoch:this.docEpoch,state_vector_b64:L(e)})}handleServerSyncState(e,t,n=null){if(this.destroyed)return;if(typeof n==`number`&&n!==this.docEpoch){this.handleEpochMismatch(n);return}if(e){let t=R(e);t.length>0&&O(this.doc,t,`remote`)}if(this.wsSynced=!0,this.pendingJumpLine){let e=this.pendingJumpLine;this.pendingJumpLine=null,this.jumpToLine(e)}if(t){let e=R(t),n=N(this.doc,e);n.length>2?this.pushUpdateToServer(n):this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.persistence.clearUnsyncedMarker(),this.onSyncStateChange(`synced`),this._resolveWaiters())}else this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.persistence.clearUnsyncedMarker(),this.onSyncStateChange(`synced`),this._resolveWaiters());let r=w(this.awareness,[this.doc.clientID]);this.sendWs({type:`awareness_update`,file_id:this.fileId,doc_epoch:this.docEpoch,update_b64:L(r),client_id:this.doc.clientID})}handleRemoteUpdate(e,t=null){if(this.destroyed)return;if(typeof t==`number`&&t!==this.docEpoch){this.handleEpochMismatch(t);return}let n=R(e);n.length>0&&O(this.doc,n,`remote`)}handleEpochMismatch(e){if(this.destroyed)return;this.batchTimer&&=(clearTimeout(this.batchTimer),null);let t=this.hasUnsyncedDraft();this.wsSynced=!1,this.queuedUpdates=[],this.pendingAcks.clear(),t&&this.persistence.flushBeforeUnload(),this.epochMismatchNotified||(this.epochMismatchNotified=!0,this.onSyncStateChange(`syncing`),this.onEpochMismatch?.(e))}handleRemoteAwareness(e){if(!this.destroyed)try{let t=R(e);D(this.awareness,t,`remote`)}catch{}}handleRemoveAwareness(e){if(!this.destroyed&&e?.length)try{A(this.awareness,e,`remote`)}catch{}}enqueueLocalUpdate(e){this.queuedUpdates.push(e),this.onSyncStateChange(this.wsSynced?`syncing`:`offline`),this.batchTimer||=setTimeout(()=>this.flushQueuedUpdates(),18)}flushQueuedUpdates(){if(this.batchTimer&&=(clearTimeout(this.batchTimer),null),this.queuedUpdates.length===0)return;let e=this.queuedUpdates.splice(0,this.queuedUpdates.length),t=e.length===1?e[0]:E(e);this.pushUpdateToServer(t)}pushUpdateToServer(e){let t=`${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;this.sendWs({type:`doc_update`,file_id:this.fileId,doc_epoch:this.docEpoch,update_b64:L(e),client_msg_id:t})?(this.pendingAcks.set(t,e),this.onSyncStateChange(`syncing`)):this.onSyncStateChange(`offline`)}handleAck(e){e&&this.pendingAcks.delete(e),this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.persistence.clearUnsyncedMarker(),this.onSyncStateChange(`synced`),this._resolveWaiters())}handleDisconnected(){this.wsSynced=!1,(this.pendingAcks.size>0||this.queuedUpdates.length>0)&&this.persistence.markUnsyncedLocalEdit(!1),this.pendingAcks.clear()}hasPendingEdits(){return this.pendingAcks.size>0||this.queuedUpdates.length>0}hasUnsyncedDraft(){return this.hasPendingEdits()||this.persistence.hasUnsyncedDraft()}getDraftState(){return this.persistence.draftState}waitForLocalDurable(e=5e3){return this.persistence.waitForLocalDurable(e)}waitForPersisted(e=6e3){return this.flushQueuedUpdates(),this.pendingAcks.size===0&&this.wsSynced?Promise.resolve(!0):new Promise(t=>{let n=setTimeout(()=>t(!1),e);this.syncResolvers.push(()=>{clearTimeout(n),t(!0)})})}_resolveWaiters(){let e=this.syncResolvers.splice(0,this.syncResolvers.length);for(let t of e)t()}getText(){return this.ytext.toString()}getCurrentLine(){let e=this.view.state.selection.main.head;return this.view.state.doc.lineAt(e).number}jumpToLine(e){let t=this.view.state.doc,n=Math.max(1,Math.min(e||1,t.lines)),r=t.line(n);this.view.dispatch({selection:{anchor:r.from},effects:a.scrollIntoView(r.from,{y:`center`})}),this.view.focus()}insertText(e){if(this.readOnly)return;let t=this.view.state.selection.main;this.view.dispatch({changes:{from:t.from,to:t.to,insert:e},selection:{anchor:t.from+e.length}}),this.view.focus()}insertTextWithPackage(e,t){if(this.readOnly)return!1;let n=this.view.state.doc.toString(),r=this.view.state.selection.main,i=RegExp(`\\\\usepackage(?:\\[[^\\]]*\\])?\\{[^}]*\\b${e}\\b[^}]*\\}`),a=/\\documentclass\b/.test(n),o=n.indexOf(`\\begin{document}`);if(a&&o>=0&&!i.test(n.slice(0,o))){let n=`\\usepackage{${e}}\n`;return r.from>=o?this.view.dispatch({changes:[{from:o,to:o,insert:n},{from:r.from,to:r.to,insert:t}],selection:{anchor:r.from+n.length+t.length}}):this.view.dispatch({changes:[{from:r.from,to:r.to,insert:t},{from:o,to:o,insert:n}],selection:{anchor:r.from+t.length}}),this.view.focus(),!0}return this.insertText(t),!1}wrapSelection(e,t){this.readOnly||W(this.view,e,t)}getSelectionInfo(){if(!this.view)return null;let e=this.view.state.selection.main;return e.empty?null:{text:this.view.state.sliceDoc(e.from,e.to),startLine:this.view.state.doc.lineAt(e.from).number,endLine:this.view.state.doc.lineAt(e.to).number}}setFontSize(e){this.fontSize=e,this.view.dispatch({effects:this.themeCompartment.reconfigure(a.theme({"&":{fontSize:`${e}px`}}))})}setWordWrap(e){this.wordWrap=e,this.view.dispatch({effects:this.wrapCompartment.reconfigure(e?a.lineWrapping:[])})}replaceLine(e,t){if(this.readOnly)return;let n=this.view.state.doc,r=Math.max(1,Math.min(e,n.lines)),i=n.line(r);this.view.dispatch({changes:{from:i.from,to:i.to,insert:t},selection:{anchor:i.from}}),this.view.focus()}insertLineBefore(e,t){if(this.readOnly)return;let n=this.view.state.doc;if(e>n.lines)this.view.dispatch({changes:{from:n.length,to:n.length,insert:`\n${t}\n`}});else{let r=Math.max(1,e),i=n.line(r);this.view.dispatch({changes:{from:i.from,to:i.from,insert:`${t}\n`},selection:{anchor:i.from}})}this.view.focus()}replaceAllText(e,t,n=!1){if(this.readOnly||!e)return 0;let r=this.view.state.doc.toString(),i=e.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`),a=new RegExp(i,n?`g`:`gi`),o=[],s;for(;(s=a.exec(r))!==null;)o.push({from:s.index,to:s.index+s[0].length,insert:t});return o.length>0&&this.view.dispatch({changes:o}),o.length}destroy(e={}){e.flush===!1?(this.batchTimer&&=(clearTimeout(this.batchTimer),null),this.queuedUpdates=[],this.pendingAcks.clear()):this.flushQueuedUpdates(),this.destroyed=!0,window.removeEventListener(`pagehide`,this._onPageHide),window.removeEventListener(`beforeunload`,this._onPageHide),this.doc.off(`update`,this._onDocUpdate),this.awareness.off(`change`,this._onAwarenessNormalize),this.awareness.off(`update`,this._onAwarenessUpdate),this._resolveWaiters(),this.awareness.destroy(),this.view.destroy(),this.persistence.destroy(),this.doc.destroy()}};function W(e,t,n){let r=e.state.selection.main,i=e.state.sliceDoc(r.from,r.to),a=`${t}${i}${n}`;e.dispatch({changes:{from:r.from,to:r.to,insert:a},selection:{anchor:r.from+t.length,head:r.from+t.length+i.length}}),e.focus()}function ke(e){let{from:t,to:n}=e.state.selection.main,r=e.state.doc.lineAt(t).number,i=e.state.doc.lineAt(n).number,a=[];for(let t=r;t<=i;t++){let n=e.state.doc.line(t);if(n.text.trimStart().startsWith(`%`)){let e=n.text.indexOf(`%`),t=n.text[e+1]===` `?2:1;a.push({from:n.from+e,to:n.from+e+t,insert:``})}else a.push({from:n.from,to:n.from,insert:`% `})}e.dispatch({changes:a})}function Ae(e){let t=e.state.selection.main;if(!t.empty)return!1;let n=e.state.doc.lineAt(t.from),r=n.text.slice(0,t.from-n.from).match(/^(\s*)\\begin\{([^}]+)\}\s*$/);if(!r)return!1;let i=r[1],a=r[2].trim();if(e.state.doc.sliceString(t.from,Math.min(e.state.doc.length,t.from+400)).includes(`\\end{${a}}`))return!1;let o=`\n${i}  \n${i}\\end{${a}}`;return e.dispatch({changes:{from:t.from,to:t.to,insert:o},selection:{anchor:t.from+i.length+3}}),!0}function je(e,t){let n=e.lineAt(t),r=t-n.from,i=/\$([^$]+)\$/g,a;for(;(a=i.exec(n.text))!==null;)if(r>=a.index&&r<=a.index+a[0].length)return{tex:a[1].trim(),displayMode:!1};let o=Math.max(1,n.number-25),s=Math.min(e.lines,n.number+25),c=null,l=-1;for(let t=n.number;t>=o;t--){let r=e.line(t).text;if(r.match(/\\end\{(equation\*?|align\*?|gather\*?)\}/)&&t<n.number)break;let i=r.match(/\\begin\{(equation\*?|align\*?|gather\*?)\}/);if(i){c=i[1],l=t;break}}if(c&&l>0){let t=[];for(let n=l+1;n<=s;n++){let r=e.line(n).text;if(r.includes(`\\end{${c}}`)){let e=t.join(`
`).trim();return e?{tex:c.startsWith(`align`)?`\\begin{aligned}${e}\\end{aligned}`:e,displayMode:!0}:null}let i=r.trim();i&&!i.startsWith(`\\label{`)&&t.push(i)}}return null}function G(e){return String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function K(e){for(let t=0;t<e.length;t++)if(e[t]===`%`){let n=0,r=t-1;for(;r>=0&&e[r]===`\\`;)n++,r--;if(n%2==0)return e.slice(0,t)}return e}function Me(e,t,n={}){try{return P.renderToString(e.trim(),{displayMode:t,throwOnError:!1,strict:!1,trust:!1,macros:{...n}})}catch{return`<span style="color:#dc2626;font-family:monospace">${G(e)}</span>`}}function Ne(e){let t={},n=/\\(?:re)?newcommand\*?\{\\([a-zA-Z]+)\}(?:\[\d+\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g,r=/\\DeclareMathOperator\*?\{\\([a-zA-Z]+)\}\{([^{}]+)\}/g;for(let[i,a]of Object.entries(e||{})){if(!i.toLowerCase().endsWith(`.tex`)&&!i.toLowerCase().endsWith(`.sty`))continue;let e;for(;(e=n.exec(a))!==null;)t[`\\${e[1]}`]=e[2];for(;(e=r.exec(a))!==null;)t[`\\${e[1]}`]=`\\operatorname{${e[2]}}`}return t}function Pe(e,t,n={}){return Me(e,t,n)}function Fe(e){let t={},n=0,r=e.length;for(;n<r;){for(;n<r&&/[\s,]/.test(e[n]);)n++;if(n>=r)break;if(e[n]===`%`){for(;n<r&&e[n]!==`
`;)n++;continue}let i=n;for(;n<r&&/[a-zA-Z0-9_-]/.test(e[n]);)n++;if(n===i){n++;continue}let a=e.slice(i,n).toLowerCase();for(;n<r&&/\s/.test(e[n]);)n++;if(n>=r||e[n]!==`=`){for(;n<r&&e[n]!==`,`;)n++;continue}for(n++;n<r&&/\s/.test(e[n]);)n++;if(n>=r)break;let o=[];for(;n<r;){for(;n<r&&/\s/.test(e[n]);)n++;if(n>=r||e[n]===`,`)break;if(e[n]===`{`){n++;let t=n,i=1;for(;n<r&&i>0;)if(e[n]===`\\`&&n+1<r)n+=2;else{if(e[n]===`{`)i++;else if(e[n]===`}`&&(i--,i===0))break;n++}o.push(e.slice(t,n)),n<r&&e[n]===`}`&&n++}else if(e[n]===`"`){n++;let t=n,i=0;for(;n<r;)if(e[n]===`\\`&&n+1<r)n+=2;else{if(e[n]===`{`)i++;else if(e[n]===`}`)i=Math.max(0,i-1);else if(e[n]===`"`&&i===0)break;n++}o.push(e.slice(t,n)),n<r&&e[n]===`"`&&n++}else{let t=n;for(;n<r&&e[n]!==`,`&&e[n]!==`#`&&e[n]!==`}`;)n++;let i=e.slice(t,n).trim();i&&o.push(i)}for(;n<r&&/\s/.test(e[n]);)n++;if(n<r&&e[n]===`#`)n++;else break}a&&(t[a]=o.join(``).replace(/\s+/g,` `).replace(/[{}]/g,``).trim())}return t}function Ie(e){let t=[],n=new Map,r=new Set;for(let[i,a]of Object.entries(e)){if(!i.toLowerCase().endsWith(`.bib`))continue;let e=0,o=a.length;for(;e<o;){if(a[e]===`%`){for(;e<o&&a[e]!==`
`;)e++;continue}if(a[e]!==`@`){e++;continue}e++;let s=e;for(;e<o&&/[a-zA-Z]/.test(a[e]);)e++;if(e===s)continue;let c=a.slice(s,e).toLowerCase();for(;e<o&&/\s/.test(a[e]);)e++;if(e>=o||a[e]!==`{`&&a[e]!==`(`)continue;let l=a[e],u=l===`{`?`}`:`)`;e++;let d=e,f=1,p=!1;for(;e<o&&f>0;)if(a[e]===`\\`&&e+1<o)e+=2;else if(a[e]===`"`&&f===1)p=!p,e++;else{if(!p){if(a[e]===l)f++;else if(a[e]===u&&(f--,f===0))break}e++}let m=a.slice(d,e);if(e<o&&a[e]===u&&e++,c===`comment`||c===`preamble`||c===`string`)continue;let h=m.indexOf(`,`);if(h<0)continue;let g=m.slice(0,h).trim();if(!g||/\s/.test(g))continue;let _=Fe(m.slice(h+1)),v={type:c,key:g,file:i,author:_.author||``,title:_.title||``,venue:_.journal||_.booktitle||_.publisher||``,year:_.year||``};n.has(g)&&r.add(g),t.push(v),n.set(g,v)}}return{entries:t,byKey:n,duplicateKeys:Array.from(r).sort()}}function Le(e){return e.replace(/\\[a-zA-Z]+\{([^}]*)\}/g,`$1`).replace(/\\([&%_#$])/g,`$1`).replace(/~/g,` `).replace(/\s+/g,` `).trim()}function Re(e,t=null){let n=[],r=[],i=/\\label\{([^}]+)\}/g,a=[[`part`,`\\part*`],[`part`,`\\part`],[`chapter`,`\\chapter*`],[`chapter`,`\\chapter`],[`section`,`\\section*`],[`section`,`\\section`],[`subsection`,`\\subsection*`],[`subsection`,`\\subsection`],[`subsubsection`,`\\subsubsection*`],[`subsubsection`,`\\subsubsection`]],o=[],s=new Set;if(t&&typeof e[t]==`string`)for(let n of ze(t,e))o.push(n),s.add(n.file);let c=Object.keys(e).filter(e=>e.toLowerCase().endsWith(`.tex`)&&!s.has(e)).sort();for(let t of c){let n=String(e[t]||``).split(`
`);for(let e=0;e<n.length;e++)o.push({file:t,line:e+1,text:n[e]})}let l=!1,u=[];for(let e of o){let t=K(e.text);for(let[n,r]of a){let i=t.indexOf(r);if(i<0)continue;let a=t[i+r.length];if(a&&/[a-zA-Z*]/.test(a))continue;let o=q(t.slice(i),r);if(o!==null){n===`chapter`&&(l=!0),u.push({file:e.file,line:e.line,kind:n,title:Le(o)});break}}let n;for(i.lastIndex=0;(n=i.exec(t))!==null;)r.push({key:n[1].trim(),file:e.file,line:e.line})}let d=l?{part:1,chapter:1,section:2,subsection:3,subsubsection:3}:{part:1,chapter:1,section:1,subsection:2,subsubsection:3};for(let e of u)n.push({file:e.file,line:e.line,level:d[e.kind]||1,title:e.title});return{outline:n,labels:r}}function q(e,t){let n=e.indexOf(t);if(n<0)return null;let r=e.slice(n+t.length).trimStart();if(r.startsWith(`[`)){let e=r.indexOf(`]`);e>=0&&(r=r.slice(e+1).trimStart())}if(!r.startsWith(`{`))return null;let i=0,a=``;for(let e=0;e<r.length;e++){let t=r[e];if(t===`{`)i++,i>1&&(a+=t);else if(t===`}`){if(i--,i===0)return a;a+=t}else a+=t}return null}function ze(e,t,n=new Set){let r=t[e];if(typeof r!=`string`)return[];let i=[],a=r.split(`
`),o=/\\(?:input|include)\{([^}]+)\}/;for(let r=0;r<a.length;r++){let s=a[r],c=K(s).match(o);if(c){let e=c[1].trim().replace(/\\/g,`/`).replace(/^\.\//,``),r=t[e]===void 0?t[`${e}.tex`]===void 0?null:`${e}.tex`:e;if(r&&!n.has(r)){n.add(r),i.push(...ze(r,t,n)),n.delete(r);continue}}i.push({file:e,line:r+1,text:s})}return i}function Be({mainFile:e,filesContentMap:t,fileEntries:n,projectId:r}){let i=ze(e,t);if(i.length===0)return`<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${G(e)}</code> to see live preview.</p></div>`;let{byKey:a}=Ie(t),o=Ne(t),s=new Map(n.map(e=>[e.path,e])),c=``,l=``,u=new Date().toLocaleDateString(`en-US`,{year:`numeric`,month:`long`,day:`numeric`}),d=new Map,f=i.some(e=>/\\chapter\*?\{/.test(K(e.text))),p=0,m=0,h=0,g=0,_=0,v=0,ee=0,y=`1`,b=!1;for(let e of i){let t=K(e.text).trim();if(t.includes(`\\begin{document}`))b=!0;else{if(t.includes(`\\end{document}`))break;if(b){f&&t.includes(`\\chapter{`)?(p++,m=0,h=0,g=0,y=`${p}`):t.includes(`\\section{`)||!f&&t.includes(`\\chapter{`)?(m++,h=0,g=0,y=f?`${p}.${m}`:`${m}`):t.includes(`\\subsection{`)?(h++,g=0,y=f?`${p}.${m}.${h}`:`${m}.${h}`):t.includes(`\\subsubsection{`)?(g++,y=f?`${p}.${m}.${h}.${g}`:`${m}.${h}.${g}`):t.includes(`\\begin{equation}`)||t.includes(`\\begin{align}`)?(_++,y=`${_}`):t.includes(`\\begin{table}`)?(v++,y=`${v}`):t.includes(`\\begin{figure}`)&&(ee++,y=`${ee}`);for(let e of t.matchAll(/\\label\{([^}]+)\}/g))d.set(e[1].trim(),y)}else{let e=q(t,`\\title`);e!==null&&(c=e);let n=q(t,`\\author`);n!==null&&(l=n);let r=q(t,`\\date`);r!==null&&(u=r.replace(/\\today/g,u))}}}let x=[],S=new Set,te=[];function C(e){let t=String(e||``).trim();return/^(https?:\/\/|mailto:|#)/i.test(t)?t:`#`}function w(e){let t=[],n=e.replace(/\$([^$]+)\$/g,(e,n)=>{let r=t.length;return t.push(Me(n,!1,o)),`@@MATH${r}@@`});n=G(n),n=n.replace(/\\today\b/g,G(u)).replace(/\\\\/g,`<br/>`).replace(/\\quad\b/g,`&emsp;`).replace(/\\qquad\b/g,`&emsp;&emsp;`).replace(/\\noindent\b/g,``).replace(/~/g,`&nbsp;`).replace(/\\%/g,`%`).replace(/\\&amp;/g,`&amp;`).replace(/\\\$/g,`$`).replace(/\\_/g,`_`).replace(/\\#/g,`#`).replace(/---/g,`&mdash;`).replace(/--/g,`&ndash;`),n=n.replace(/\\footnote\{([^{}]*)\}/g,(e,t)=>{let n=te.length+1;return te.push(t),`<sup class="paper-fn-ref" title="${t.replace(/"/g,`&quot;`)}">[${n}]</sup>`}),n=n.replace(/\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}/g,(e,t)=>`<span style="color:#0f766e;font-weight:600">[${t.split(`,`).map(e=>e.trim()).filter(Boolean).map(e=>(S.has(e)||(S.add(e),x.push(e)),x.indexOf(e)+1)).join(`, `)}]</span>`),n=n.replace(/\\eqref\{([^}]+)\}/g,(e,t)=>`<span style="color:#1d4ed8">(${d.get(t.trim())??`??`})</span>`),n=n.replace(/\\ref\{([^}]+)\}/g,(e,t)=>`<span style="color:#1d4ed8">${d.get(t.trim())??`??`}</span>`);for(let e=0;e<3;e++)n=n.replace(/\\textbf\{([^{}]*)\}/g,`<strong>$1</strong>`).replace(/\\textit\{([^{}]*)\}/g,`<em>$1</em>`).replace(/\\emph\{([^{}]*)\}/g,`<em>$1</em>`).replace(/\\texttt\{([^{}]*)\}/g,`<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>`).replace(/\\underline\{([^{}]*)\}/g,`<u>$1</u>`).replace(/\\textsc\{([^{}]*)\}/g,`<span style="font-variant:small-caps">$1</span>`).replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g,(e,t,n)=>`<a href="${C(t)}" target="_blank" rel="noopener noreferrer">${n}</a>`).replace(/\\url\{([^}]*)\}/g,(e,t)=>`<a href="${C(t)}" target="_blank" rel="noopener noreferrer">${t}</a>`).replace(/\\label\{[^}]*\}/g,``);return n=n.replace(/@@MATH(\d+)@@/g,(e,n)=>t[Number(n)]||``),n}let T=[],ne=!1,E=[],D=null,O=0,k=0,A=0,j=0,re=0,M=0,ie=0,N=0,P=()=>{E.length>0&&D&&(T.push(`<p data-src-file="${G(D.file)}" data-src-line="${D.line}">${w(E.join(` `))}</p>`),E=[],D=null)};for(let e=0;e<i.length;e++){let t=i[e],n=K(t.text).trim(),a=`data-src-file="${G(t.file)}" data-src-line="${t.line}"`;if(n.includes(`\\begin{document}`)){ne=!0;continue}if(n.includes(`\\end{document}`)){P();break}if(!ne)continue;if(!n){P();continue}if(n.includes(`\\maketitle`)){P(),c&&T.push(`<div class="paper-title-block" ${a}>
            <h1>${w(c)}</h1>
            ${l?`<div class="paper-author">${w(l)}</div>`:``}
            ${u?`<div class="paper-date">${w(u)}</div>`:``}
          </div>`);continue}if(n.includes(`\\begin{abstract}`)){P();let t=[];for(e++;e<i.length&&!K(i[e].text).includes(`\\end{abstract}`);){let n=K(i[e].text).trim();n&&t.push(n),e++}T.push(`<div class="paper-abstract" ${a}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${w(t.join(` `))}</div>
        </div>`);continue}if(n.includes(`\\begin{verbatim}`)||n.includes(`\\begin{lstlisting}`)||n.includes(`\\begin{minted}`)){P();let t=n.includes(`lstlisting`)?`\\end{lstlisting}`:n.includes(`minted`)?`\\end{minted}`:`\\end{verbatim}`,r=[];for(e++;e<i.length&&!i[e].text.includes(t);)r.push(i[e].text),e++;T.push(`<pre class="paper-verbatim" ${a}><code>${G(r.join(`
`))}</code></pre>`);continue}if(n.includes(`\\begin{algorithm}`)||n.includes(`\\begin{algorithmic}`)){P();let t=n.includes(`\\begin{algorithm}`)?`\\end{algorithm}`:`\\end{algorithmic}`;N++;let r=``,o=[],s=0;for(e++;e<i.length&&!K(i[e].text).includes(t);){let t=K(i[e].text).trim(),n=q(t,`\\caption`);if(n!==null)r=n;else if(t&&!t.startsWith(`\\label{`)&&!t.startsWith(`\\begin{algorithmic}`)&&!t.startsWith(`\\end{algorithmic}`)){if(/^\\Require\b/i.test(t))o.push(`<div class="alg-io"><strong>Require:</strong> ${w(t.replace(/^\\Require\s*/i,``))}</div>`);else if(/^\\Ensure\b/i.test(t))o.push(`<div class="alg-io"><strong>Ensure:</strong> ${w(t.replace(/^\\Ensure\s*/i,``))}</div>`);else{s++;let e=t.match(/^\\(State|For|EndFor|While|EndWhile|If|ElsIf|Else|EndIf|Return)\b/i)?.[0],n;if(e){let r=e.slice(1).toLowerCase().replace(/^end/,`end `).replace(/^elsif$/,`else if`),i=t.slice(e.length).trimStart(),a=/^(for|while|if|else if)$/.test(r)&&i.startsWith(`{`)?q(t,e):null;if(r===`state`)n=w(i);else if(a!==null){let e=r===`for`||r===`while`?`do`:`then`,t=i.slice(a.length+2);n=`<strong>${r}</strong> ${w(a)} <strong>${e}</strong>${w(t)}`}else n=`<strong>${r}</strong> ${w(i)}`}else n=w(t);o.push(`<div class="alg-line"><span class="alg-ln">${s}:</span><span>${n}</span></div>`)}}e++}T.push(`<div class="paper-algorithm" ${a}>
          <div class="paper-algorithm-head"><strong>Algorithm ${N}</strong>${r?` — ${w(r)}`:``}</div>
          <div class="paper-algorithm-body">${o.join(``)}</div>
        </div>`);continue}if(n.includes(`\\begin{tcolorbox}`)){P();let t=[];for(e++;e<i.length&&!K(i[e].text).includes(`\\end{tcolorbox}`);){let n=K(i[e].text).trim();n&&t.push(n),e++}T.push(`<div class="paper-callout" ${a}>${w(t.join(` `))}</div>`);continue}if(n.includes(`\\begin{equation}`)||n.includes(`\\begin{equation*}`)||n.includes(`\\begin{align}`)||n.includes(`\\begin{align*}`)||n.startsWith(`\\[`)||n.startsWith(`$$`)){P();let t=n.includes(`\\begin{equation}`)||n.includes(`\\begin{align}`),r=n.includes(`\\begin{align`),s=n.includes(`\\begin{equation*}`)?`\\end{equation*}`:n.includes(`\\begin{equation}`)?`\\end{equation}`:n.includes(`\\begin{align*}`)?`\\end{align*}`:n.includes(`\\begin{align}`)?`\\end{align}`:n.startsWith(`\\[`)?`\\]`:`$$`,c=``;if(s===`$$`&&n.length>2&&n.slice(2).includes(`$$`)||s===`\\]`&&n.includes(`\\]`))c=n.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g,``);else{let t=[];for(e++;e<i.length&&!K(i[e].text).includes(s);){let n=K(i[e].text).trim();n&&!n.startsWith(`\\label{`)&&t.push(n),e++}c=r?`\\begin{aligned}${t.join(`
`)}\\end{aligned}`:t.join(`
`)}let l=t?`<span class="paper-eq-num">(${++re})</span>`:``;T.push(`<div class="paper-eq-row" ${a}><div class="paper-eq-body">${Me(c,!0,o)}</div>${l}</div>`);continue}if(n.includes(`\\begin{itemize}`)||n.includes(`\\begin{enumerate}`)){P();let t=n.includes(`enumerate`)?`ol`:`ul`,r=t===`ol`?`\\end{enumerate}`:`\\end{itemize}`,a=[],o=null;for(e++;e<i.length&&!K(i[e].text).includes(r);){let t=i[e],n=K(t.text).trim();n.startsWith(`\\item`)?(o&&a.push(o),o={file:t.file,line:t.line,text:n.replace(/^\\item(?:\[[^\]]*\])?\s*/,``)}):n&&o&&(o.text+=` `+n),e++}o&&a.push(o);let s=a.map(e=>`<li data-src-file="${G(e.file)}" data-src-line="${e.line}">${w(e.text)}</li>`).join(``);T.push(`<${t}>${s}</${t}>`);continue}if(n.includes(`\\begin{quote}`)){P();let t=[];for(e++;e<i.length&&!K(i[e].text).includes(`\\end{quote}`);){let n=K(i[e].text).trim();n&&t.push(n),e++}T.push(`<blockquote class="paper-quote" ${a}>${w(t.join(` `))}</blockquote>`);continue}let d=n.match(/\\begin\{(theorem|lemma|proposition|corollary|definition|remark|example|proof)\}(?:\[([^\]]+)\])?/);if(d){P();let t=d[1],n=d[2]?` (${w(d[2])})`:``,r=`\\end{${t}}`,o=[];for(e++;e<i.length&&!K(i[e].text).includes(r);){let t=K(i[e].text).trim();t&&!t.startsWith(`\\label{`)&&o.push(t),e++}let s=t[0].toUpperCase()+t.slice(1);t===`proof`?T.push(`<div class="paper-proof" ${a}><em>${s}${n}.</em> ${w(o.join(` `))}<span class="paper-qed">&#9633;</span><div style="clear:both"></div></div>`):T.push(`<div class="paper-theorem" ${a}><span class="paper-theorem-head">${s}${n}.</span>${w(o.join(` `))}</div>`);continue}if(n.includes(`\\begin{table}`)||n.includes(`\\begin{tabular}`)||n.includes(`\\begin{tabularx}`)){P();let t=n.includes(`\\begin{table}`),r=t?`\\end{table}`:n.includes(`\\begin{tabularx}`)?`\\end{tabularx}`:`\\end{tabular}`;t&&M++;let o=``,s=[],c=n.includes(`\\begin{tabular}`)||n.includes(`\\begin{tabularx}`);for(e++;e<i.length&&!K(i[e].text).includes(r);){let t=K(i[e].text).trim(),n=q(t,`\\caption`);if(n!==null&&(o=n),t.includes(`\\begin{tabular}`)||t.includes(`\\begin{tabularx}`))c=!0,e++;else if(t.includes(`\\end{tabular}`)||t.includes(`\\end{tabularx}`))c=!1,e++;else{if(c&&t&&!/^\\(?:toprule|midrule|bottomrule|hline)/.test(t)){let e=t.replace(/\\\\\s*$/,``).trim();e&&s.push(e.split(`&`).map(e=>e.trim()))}e++}}let l=s.map((e,t)=>`<tr>${e.map(e=>t===0?`<th>${w(e)}</th>`:`<td>${w(e)}</td>`).join(``)}</tr>`).join(``);T.push(`<div class="paper-table-wrap" ${a}>
          ${o?`<div class="paper-caption"><strong>Table ${Math.max(M,1)}:</strong> ${w(o)}</div>`:``}
          <table class="paper-table">${l}</table>
        </div>`);continue}if(n.includes(`\\begin{figure}`)){P(),ie++;let t=``,n=``;for(e++;e<i.length&&!K(i[e].text).includes(`\\end{figure}`);){let r=K(i[e].text).trim(),a=q(r,`\\caption`);a!==null&&(t=a);let o=r.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);o&&(n=o[1].trim()),e++}let o=Ve(n,s),c=o?`<img src="/api/projects/${encodeURIComponent(r)}/files/${encodeURIComponent(o.id)}/raw" alt="${G(t||n)}" />`:`<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${G(n)}</code></div>`;T.push(`<figure class="paper-figure" ${a}>
          ${c}
          ${t?`<figcaption class="paper-caption"><strong>Figure ${ie}:</strong> ${w(t)}</figcaption>`:``}
        </figure>`);continue}let p=q(n,`\\chapter*`);if(p!==null){P(),T.push(`<h2 ${a}>${w(p)}</h2>`);continue}let m=q(n,`\\chapter`);if(m!==null){P(),O++,k=0,A=0,j=0,T.push(`<h2 ${a}>Chapter ${O}. ${w(m)}</h2>`);continue}let h=q(n,`\\section*`);if(h!==null){P(),T.push(f?`<h3 ${a}>${w(h)}</h3>`:`<h2 ${a}>${w(h)}</h2>`);continue}let g=q(n,`\\section`);if(g!==null){P(),k++,A=0,j=0,f?T.push(`<h3 ${a}>${O}.${k} ${w(g)}</h3>`):T.push(`<h2 ${a}>${k}. ${w(g)}</h2>`);continue}let _=q(n,`\\subsection*`);if(_!==null){P(),T.push(f?`<h4 ${a}>${w(_)}</h4>`:`<h3 ${a}>${w(_)}</h3>`);continue}let v=q(n,`\\subsection`);if(v!==null){P(),A++,j=0,f?T.push(`<h4 ${a}>${O}.${k}.${A} ${w(v)}</h4>`):T.push(`<h3 ${a}>${k}.${A} ${w(v)}</h3>`);continue}let ee=q(n,`\\subsubsection*`)??q(n,`\\subsubsection`);if(ee!==null){P();let e=n.includes(`\\subsubsection*`)?``:f?`${O}.${k}.${A}.${++j} `:`${k}.${A}.${++j} `;T.push(`<h4 ${a}>${e}${w(ee)}</h4>`)}else/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(n)||(D||={file:t.file,line:t.line},E.push(n))}if(P(),te.length>0){let e=te.map((e,t)=>`<div class="paper-fn-item"><strong>[${t+1}]</strong> ${e}</div>`).join(``);T.push(`<div class="paper-footnotes">${e}</div>`)}if(x.length>0){let e=x.map((e,t)=>{let n=a.get(e);if(!n)return`<li>[${t+1}] <em>Undefined citation: ${G(e)}</em></li>`;let r=[n.author,n.title?`&ldquo;${G(n.title)}&rdquo;`:``,n.venue,n.year?`(${G(n.year)})`:``].filter(Boolean);return`<li style="margin-bottom:5px"><strong>[${t+1}]</strong> ${r.join(`, `)}</li>`}).join(``);T.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${e}</ul>`)}return`<div class="paper-sheet">${T.join(`
`)}</div>`}function Ve(e,t){if(!e)return null;let n=e.replace(/\\/g,`/`);if(t.has(n))return t.get(n);for(let e of[`png`,`jpg`,`jpeg`,`webp`,`svg`,`gif`])if(t.has(`${n}.${e}`))return t.get(`${n}.${e}`);return null}var He=[{name:`Greek`,items:[[`α`,`\\alpha`],[`β`,`\\beta`],[`γ`,`\\gamma`],[`δ`,`\\delta`],[`ε`,`\\epsilon`],[`θ`,`\\theta`],[`λ`,`\\lambda`],[`μ`,`\\mu`],[`π`,`\\pi`],[`σ`,`\\sigma`],[`τ`,`\\tau`],[`φ`,`\\phi`],[`ω`,`\\omega`],[`Δ`,`\\Delta`],[`Ω`,`\\Omega`]]},{name:`Calculus & Logic`,items:[[`∑`,`\\sum_{i=1}^{n} `],[`∏`,`\\prod_{i=1}^{n} `],[`∫`,`\\int_{a}^{b} `],[`∂`,`\\partial `],[`∇`,`\\nabla `],[`∞`,`\\infty`],[`√`,`\\sqrt{}`],[`∀`,`\\forall `],[`∃`,`\\exists `],[`∈`,`\\in `],[`≤`,`\\leq `],[`≥`,`\\geq `],[`≠`,`\\neq `],[`≈`,`\\approx `],[`→`,`\\rightarrow `]]},{name:`Quick Math Templates`,items:[[`a/b`,`\\frac{a}{b}`],[`x²`,`x^{2}`],[`xᵢ`,`x_{i}`],[`‖x‖`,`\\|x\\|_2`],[`( )`,`\\left(  \\right)`]]}];function Ue(e){return String(e??``).replace(/&/g,`&amp;`).replace(/"/g,`&quot;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`)}function We(e=3,t=3,n={},r=!1){let i=``;for(let r=0;r<e;r++){i+=`<tr>`;for(let e=0;e<t;e++){let t=r===0?`Header ${e+1}`:`R${r}C${e+1}`,a=n[`${r}:${e}`]===void 0?t:n[`${r}:${e}`];i+=`<td><input type="text" class="tb-cell" data-r="${r}" data-c="${e}" value="${Ue(a)}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`}i+=`</tr>`}return`
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${I(`tableBuilder`)}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${e}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${t}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">${I(`resizeBtn`)}</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${i}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center" ${r?`disabled`:``}>${I(`insertTable`)}</button>
    </div>
  `}function Ge(e,t,n){let r=[`\\begin{table}[h]`,`\\centering`,`\\caption{Table caption}`,`\\label{tab:custom}`,`\\begin{tabular}{${`l`+`c`.repeat(Math.max(t-1,0))}}`,`\\toprule`];for(let i=0;i<e;i++){let e=[];for(let r=0;r<t;r++)e.push(n[`${i}:${r}`]||``);r.push(`${e.join(` & `)} \\\\`),i===0&&r.push(`\\midrule`)}return r.push(`\\bottomrule`,`\\end{tabular}`,`\\end{table}`,``),r.join(`
`)}function Ke({type:e,key:t,author:n,title:r,venue:i,year:a}){return`\n@${e}{${(t||`ref2026`).replace(/[^a-zA-Z0-9_:-]/g,``)},\n  author = {${n}},\n  title  = {${r}},\n  ${e===`inproceedings`?`booktitle`:e===`book`?`publisher`:`journal`} = {${i}},\n  year   = {${a}}\n}\n`}var J=document.getElementById(`app`),qe=[`dark`,`light`,`sepia`],Y=localStorage.getItem(`rustlatex.theme`)||`dark`;qe.includes(Y)||(Y=`dark`),document.documentElement.setAttribute(`data-theme`,Y);var Je=null,Ye=null;function Xe(){Y=qe[(qe.indexOf(Y)+1)%qe.length],localStorage.setItem(`rustlatex.theme`,Y),document.documentElement.setAttribute(`data-theme`,Y);let e=document.getElementById(`btn-theme`);e&&(e.dataset.workspaceTheme?(e.title=`${I(`themeLabel`)}: ${Y}`,Z(`${I(`themeLabel`)}: ${Y}`,1600)):e.textContent=`${I(`themeLabel`)}: ${Y}`)}function Ze(){typeof Ye==`function`&&(Je=Ye()),se(oe()===`en`?`vi`:`en`),et()}function X(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function Z(e,t=2800){document.querySelectorAll(`.toast`).forEach(e=>e.remove());let n=document.createElement(`div`);n.className=`toast`,n.textContent=e,document.body.appendChild(n),setTimeout(()=>n.remove(),t)}async function Q(e,t={}){let n={credentials:`same-origin`,...t};n.body&&!(n.body instanceof FormData)&&typeof n.body==`object`&&(n.headers={"Content-Type":`application/json`,...n.headers||{}},n.body=JSON.stringify(n.body));let r=await fetch(e,n),i=(r.headers.get(`content-type`)||``).includes(`application/json`)?await r.json():await r.text();if(!r.ok){let e=Error(i&&i.message||`Request failed (${r.status})`);throw e.status=r.status,e.code=i&&i.error,e}return i}function $(e){window.location.pathname!==e&&window.history.pushState({},``,e),tt()}window.addEventListener(`popstate`,()=>tt());var Qe=null;function $e(){Qe&&=(Qe(),null)}function et(){tt()}async function tt(){$e();let e=window.location.pathname,t=e.match(/^\/project\/([^/]+)$/);if(t){await it(decodeURIComponent(t[1]));return}let n=e.match(/^\/invite\/([^/]+)$/);n?await rt(decodeURIComponent(n[1])):await nt()}async function nt(){J.innerHTML=`<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>`;try{let[e,t]=await Promise.all([Q(`/api/capabilities`),Q(`/api/session`)]),n=e.templates||[],r=e.engines||[],i=t.projects||[],a=n[0]?.id||`article`,o=r.filter(e=>e.available&&e.id!==`auto`).map(e=>e.name);J.innerHTML=`
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${X(I(`mitBadge`))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${X(o.join(`, `))}">⚙ ${X(o[0]||`Rust Fast-PDF`)}</span>
            <button id="btn-theme" class="sm">${X(I(`themeLabel`))}: ${X(Y)}</button>
            <button id="btn-lang" class="sm">${oe().toUpperCase()}</button>
          </div>
        </div>

        <div class="dash-hero">
          <div>
            <span class="badge accent">v${X(e.version)} · Yrs CRDT + SQLite + KaTeX</span>
            <h1>${I(`heroTitle`)}</h1>
            <p>${X(I(`tagline`))}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <form id="create-project-form" class="create-card">
              <strong style="font-size:13.5px">${X(I(`newProject`))}</strong>
              <input type="text" id="new-title" placeholder="${X(I(`projectTitlePlaceholder`))}" value="" required />
              <input type="text" id="new-owner" placeholder="${X(I(`authorNamePlaceholder`))}" value="${X(t.display_name||``)}" />
              <button type="submit" class="primary" style="justify-content:center">${X(I(`createBtn`))}</button>
            </form>

            <div class="zip-card">
              <strong style="font-size:13.5px">${X(I(`importZip`))}</strong>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="file" id="zip-input" accept=".zip" style="display:none" />
                <button type="button" id="btn-import-zip" style="flex:1;justify-content:center">📦 ${X(I(`uploadZipBtn`))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="dash-section-title">
          <span>${X(I(`templatesTitle`))}</span>
        </div>
        <div class="template-grid" id="template-grid">
          ${n.map((e,t)=>`
            <div class="template-card ${t===0?`selected`:``}" data-template="${X(e.id)}">
              <h3>${X(e.name)}</h3>
              <p>${X(e.description)}</p>
            </div>
          `).join(``)}
        </div>

        <div class="dash-section-title">
          <span>${X(I(`yourProjects`))} (${i.length})</span>
        </div>
        ${i.length===0?`<div style="padding:28px;text-align:center;color:var(--text-muted);background:var(--bg-elevated);border:1px dashed var(--border);border-radius:12px">${X(I(`noProjects`))}</div>`:`<div class="project-grid">
                ${i.map(e=>`
                  <div class="project-card">
                    <div class="project-card-head">
                      <h3>${X(e.title)}</h3>
                      <span class="badge ${e.role===`owner`?`accent`:``}">${X(e.role===`owner`?I(`owner`):I(`editor`))}</span>
                    </div>
                    <div class="project-card-meta">
                      <span>📄 ${X(e.main_file)}</span>
                      <span>· ${e.file_count} ${X(I(`filesCount`))}</span>
                      <span>· ${X(I(`rev`))} #${e.revision}</span>
                    </div>
                    <div class="project-card-actions">
                      <button class="primary sm btn-open-proj" data-id="${X(e.id)}" style="flex:1;justify-content:center">${X(I(`openBtn`))}</button>
                      ${e.role===`owner`?`<button class="danger sm btn-del-proj" data-id="${X(e.id)}">${X(I(`deleteBtn`))}</button>`:``}
                    </div>
                  </div>
                `).join(``)}
              </div>`}
      </div>
    `,document.getElementById(`btn-theme`).onclick=Xe,document.getElementById(`btn-lang`).onclick=Ze,document.querySelectorAll(`.template-card`).forEach(e=>{e.onclick=()=>{a=e.dataset.template,document.querySelectorAll(`.template-card`).forEach(e=>e.classList.remove(`selected`)),e.classList.add(`selected`);let t=document.getElementById(`new-title`);t.value.trim()||(t.placeholder=e.querySelector(`h3`).textContent)}}),document.getElementById(`create-project-form`).onsubmit=async e=>{e.preventDefault();let t=document.getElementById(`new-title`).value.trim()||`Untitled LaTeX Project`,n=document.getElementById(`new-owner`).value.trim()||`Owner`;try{$(`/project/${(await Q(`/api/projects`,{method:`POST`,body:{title:t,owner_name:n,template:a}})).project.id}`)}catch(e){Z(e.message)}};let s=document.getElementById(`zip-input`);document.getElementById(`btn-import-zip`).onclick=()=>s.click(),s.onchange=async()=>{let e=s.files?.[0];if(!e)return;let t=new FormData;t.append(`file`,e);let n=document.getElementById(`new-owner`).value.trim()||`Owner`;t.append(`owner_name`,n);try{Z(`Importing ZIP archive…`),$(`/project/${(await Q(`/api/projects/import-zip`,{method:`POST`,body:t})).project.id}`)}catch(e){Z(e.message)}finally{s.value=``}},document.querySelectorAll(`.btn-open-proj`).forEach(e=>{e.onclick=()=>$(`/project/${e.dataset.id}`)}),document.querySelectorAll(`.btn-del-proj`).forEach(e=>{e.onclick=async()=>{if(confirm(`Delete this project permanently?`))try{await Q(`/api/projects/${e.dataset.id}`,{method:`DELETE`}),nt()}catch(e){Z(e.message)}}})}catch(e){J.innerHTML=`<div class="dashboard"><p style="color:var(--red)">Failed to load: ${X(e.message)}</p></div>`}}async function rt(e){J.innerHTML=`<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>`;try{let t=await Q(`/api/invites/${encodeURIComponent(e)}`);if(!t.valid){let e=t.revoked?I(`inviteRevoked`):t.expired?I(`inviteExpired`):`This invitation link is no longer valid.`;J.innerHTML=`
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${X(t.project_title)}</h2>
            <div class="badge red">${X(e)}</div>
            <button id="btn-go-home">${X(I(`backDashboard`))}</button>
          </div>
        </div>
      `,document.getElementById(`btn-go-home`).onclick=()=>$(`/`);return}J.innerHTML=`
      <div class="invite-page">
        <form id="join-form" class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <div>
            <div style="font-size:12px;color:var(--text-muted)">${X(I(`inviteHeading`))}</div>
            <h2 style="margin-top:4px">${X(t.project_title)}</h2>
            ${t.label?`<span class="badge accent" style="margin-top:6px">${X(t.label)}</span>`:``}
          </div>
          <label style="display:flex;flex-direction:column;gap:5px">
            <span style="font-size:12px;color:var(--text-muted)">${X(I(`authorNamePlaceholder`))}</span>
            <input type="text" id="join-name" placeholder="e.g. Linh, David…" required autofocus />
          </label>
          <button type="submit" class="primary" style="justify-content:center">${X(I(`joinProject`))}</button>
        </form>
      </div>
    `,document.getElementById(`join-form`).onsubmit=async t=>{t.preventDefault();let n=document.getElementById(`join-name`).value.trim();try{$(`/project/${(await Q(`/api/invites/${encodeURIComponent(e)}/redeem`,{method:`POST`,body:{display_name:n}})).project.id}`)}catch(e){Z(e.message)}}}catch(e){J.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${X(I(`inviteInvalid`))}</h2>
          <p style="color:var(--text-muted)">${X(e.message)}</p>
          <button id="btn-go-home">${X(I(`backDashboard`))}</button>
        </div>
      </div>
    `,document.getElementById(`btn-go-home`).onclick=()=>$(`/`)}}async function it(e){J.innerHTML=`<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>`;let t;try{t=await Q(`/api/projects/${encodeURIComponent(e)}`)}catch(e){J.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${X(e.message)}</p>
          <button id="btn-back" class="primary">${X(I(`backDashboard`))}</button>
        </div>
      </div>
    `,document.getElementById(`btn-back`).onclick=()=>$(`/`);return}localStorage.removeItem(`rustlatex.ai.apiKey`);let n={project:t.project,me:t.me,files:t.files||[],members:t.members||[],invites:t.invites||[],latestBuild:t.latest_build||null,comments:t.comments||[],snapshots:t.snapshots||[],chatMessages:t.chat_messages||[],proposals:t.proposals||[],proposalFilter:`all`,mcpTokens:t.mcp_tokens||[],mcpAudit:t.mcp_audit||[],aiSubTab:`proposals`,aiBaseUrl:localStorage.getItem(`rustlatex.ai.baseUrl`)||`http://localhost:11434/v1`,aiModel:localStorage.getItem(`rustlatex.ai.model`)||`qwen3-coder:latest`,aiVisionModel:localStorage.getItem(`rustlatex.ai.visionModel`)||`qwen3-vl:latest`,aiApiKey:``,aiCustomInst:``,aiLastReply:``,aiStreamText:``,aiThinkingText:``,aiModels:[],aiBusy:!1,ocrImageUrl:``,ocrResult:``,ocrMode:`equation`,ocrBusy:!1,openAlexQuery:``,openAlexResults:[],openAlexBusy:!1,pdfPage:1,pdfZoom:`page-width`,lastGoodPageCount:Math.max(1,Number(t.last_good_page_count)||(t.latest_build?.status===`succeeded`?Number(t.latest_build.page_count):0)||1),lastRenderedBuildId:t.latest_build?.id||null,wordGoal:Number(localStorage.getItem(`rustlatex.goal.${e}`))||2500,readinessVenue:`neurips`,unreadChat:0,availableEngines:t.available_engines||[],isReadOnly:t.me.role===`viewer`,fontSize:Number(localStorage.getItem(`rustlatex.fontSize`))||13.5,wordWrap:localStorage.getItem(`rustlatex.wordWrap`)!==`false`,searchQuery:``,replaceQuery:``,searchResults:[],filesContentMap:{},activeFileId:null,sidebarTab:`files`,previewMode:`instant`,syncStatus:`connecting`,draftState:`saved`,draftConflict:null,accessRevoked:!1,isCompiling:!1,onlinePeers:[],cursor:{line:1,col:1},wordCount:0,diagCollapsed:!0,diagShowRaw:!1,zenMode:!1,autoCompile:!1,tbRows:3,tbCols:3,tbGrid:{},pdfCacheBust:Date.now()};if(Je&&Je.projectId===e){let e=Je;n.sidebarTab=e.sidebarTab||`files`,n.previewMode=e.previewMode||`instant`,n.zenMode=!!e.zenMode,n.searchQuery=e.searchQuery||``,n.replaceQuery=e.replaceQuery||``,n.tbRows=e.tbRows||3,n.tbCols=e.tbCols||3,n.tbGrid=e.tbGrid||{}}let r=Je&&Je.projectId===e?Je.activeFileId:null;Je=null,await Promise.all(n.files.filter(e=>!e.is_binary).map(async t=>{try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(t.id)}`);typeof r.content==`string`&&(n.filesContentMap[t.path]=r.content)}catch{}}));let i=r&&n.files.find(e=>e.id===r)||n.files.find(e=>e.path===n.project.main_file)||n.files.find(e=>!e.is_binary)||n.files[0];n.activeFileId=i?i.id:null,J.innerHTML=`
    <div class="ide-shell">
      <header class="topbar">
        <div class="topbar-left">
          <button id="btn-back-dash" class="ghost sm" title="${X(I(`backDashboard`))}">← ${X(I(`backDashboard`))}</button>
          <input id="proj-title" type="text" class="project-title-input" value="${X(n.project.title)}" ${n.me.role===`owner`?``:`readonly`} />
          <span id="sync-badge" class="badge">…</span>
          ${n.isReadOnly?`<span class="badge amber">${X(I(`readOnlyBadge`))}</span>`:``}
        </div>
        <div class="topbar-center">
          <div id="avatar-stack" class="avatar-stack"></div>
          <button id="btn-share" class="sm">👥 ${X(I(`share`))}</button>
          <button id="btn-history" class="sm">🕘 ${X(I(`history`))}</button>
          <button id="btn-readiness" class="sm">📊 ${X(I(`readinessExport`))}</button>
          <button id="btn-git-mcp" class="sm">⚡ ${X(I(`gitMcp`))}</button>
          <button id="btn-export-zip" class="sm">📦 ${X(I(`exportZip`))}</button>
          <button id="btn-download-pdf" class="sm">⬇ ${X(I(`downloadPdf`))}</button>
        </div>
        <div class="topbar-right">
          <select id="engine-select" title="${X(I(`engine`))}" style="padding:4px 7px;font-size:12px">
            ${n.availableEngines.map(e=>`<option value="${X(e.id)}" ${e.id===n.project.compiler?`selected`:``} ${e.available?``:`disabled`}>${X(e.name)}${e.available?``:` (N/A)`}</option>`).join(``)}
          </select>
          <label class="auto-toggle" title="Auto-compile PDF after edits settle">
            <input type="checkbox" id="toggle-autocompile" />
            <span>${X(I(`autoCompile`))}</span>
          </label>
          <button id="btn-compile" class="primary sm">▶ ${X(I(`compile`))}</button>
          <button id="btn-theme" class="ghost sm" data-workspace-theme="1" title="${X(I(`themeLabel`))}: ${X(Y)}">◐</button>
          <button id="btn-lang" class="ghost sm">${oe().toUpperCase()}</button>
        </div>
      </header>

      <div id="revoked-banner" class="revoked-alert" style="display:none">
        <span>⚠ ${X(I(`revokedBanner`))}</span>
        <button id="btn-revoked-home" class="sm">${X(I(`backDashboard`))}</button>
      </div>

      <div id="ide-body" class="ide-body">
        <aside class="activity-rail">
          <button class="rail-btn active" data-tab="files" title="${X(I(`tabFiles`))}">📁</button>
          <button class="rail-btn" data-tab="search" title="${X(I(`tabSearch`))} (Ctrl+Shift+F)">🔍</button>
          <button class="rail-btn" data-tab="outline" title="${X(I(`tabOutline`))}">☰</button>
          <button class="rail-btn" data-tab="bibtex" title="${X(I(`tabBibtex`))}">📚</button>
          <button class="rail-btn" data-tab="symbols" title="${X(I(`tabSymbols`))}">∑</button>
          <button class="rail-btn" data-tab="comments" title="${X(I(`tabComments`))}">💬<span id="comments-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="chat" title="${X(I(`tabChat`))}">🗨<span id="chat-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="ai" title="${X(I(`tabAi`))}">🤖<span id="proposals-badge" class="rail-badge" style="display:none">0</span></button>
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
                <button class="ghost sm" id="fmt-comment" title="${X(I(`addComment`))}">💬+</button>
              </div>
              <div class="editor-toolbar-group">
                <span id="active-file-label" class="badge" style="font-family:var(--font-mono)"></span>
                <button class="ghost sm" id="btn-font-dec" title="Smaller font">A-</button>
                <button class="ghost sm" id="btn-font-inc" title="Larger font">A+</button>
                <button class="ghost sm" id="btn-wrap" title="Toggle word wrap">↩</button>
                <button class="ghost sm" id="btn-cmd-palette" title="${X(I(`commandPalette`))}">⌘K</button>
                <button class="ghost sm" id="btn-zen" title="${X(I(`zenMode`))}">⛶</button>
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
                <button id="mode-instant" class="active">⚡ ${X(I(`instantPreview`))}</button>
                <button id="mode-pdf">📄 ${X(I(`compiledPdf`))}</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
                <button id="btn-print-katex" class="ghost sm" title="${X(I(`printPdf`))}">🖨</button>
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
          <span id="sb-words">0 ${X(I(`words`))}</span>
          <button id="sb-goal" class="word-goal-btn" title="Click to set writing word goal">
            <span id="sb-goal-label">${X(I(`wordGoal`))}: 0/${n.wordGoal}</span>
            <span class="word-goal-bar"><span id="sb-goal-fill" class="word-goal-fill" style="width:0%"></span></span>
          </button>
          <span id="sb-main">${X(I(`mainLabel`))}: ${X(n.project.main_file)}</span>
        </div>
        <div class="statusbar-group">
          <span id="sb-rev">${X(I(`rev`))} #${n.project.revision}</span>
          <span>RustLaTex v0.6 · MIT</span>
        </div>
      </footer>
    </div>
    <div id="modal-root"></div>
    <input type="file" id="hidden-file-upload" multiple style="display:none" />
  `;let a=null,o=null,s=null,c=0,l=!1,u=null,d=!1;window.__rustlatexGetFullDoc=()=>u?u.getText():null;function f(e){return n.accessRevoked||!l||!a||a.readyState!==WebSocket.OPEN?!1:(a.send(JSON.stringify(e)),!0)}function p(){let e=document.getElementById(`draft-conflict-banner`);if(!e)return;let t=n.draftConflict;if(!t){e.style.display=`none`,e.innerHTML=``,delete e.dataset.oldEpoch,delete e.dataset.newEpoch;return}e.style.display=`flex`,e.dataset.oldEpoch=String(t.oldEpoch),e.dataset.newEpoch=String(t.newEpoch),e.innerHTML=`
      <span>⚠ ${X(I(`draftConflictPrefix`))} v${X(t.oldEpoch)} (${X(t.filePath)}) ${X(I(`draftConflictMiddle`))} v${X(t.newEpoch)}.</span>
      <span style="display:flex;gap:6px;flex-shrink:0">
        ${t.draftText?`<button id="btn-copy-conflict-draft" class="sm">${X(I(`copyOfflineDraft`))}</button>`:``}
        <button id="btn-dismiss-conflict-draft" class="ghost sm">${X(I(`dismiss`))}</button>
      </span>
    `;let r=document.getElementById(`btn-copy-conflict-draft`);r&&(r.onclick=()=>{navigator.clipboard?.writeText(t.draftText).catch(()=>{}),Z(I(`copiedOfflineDraft`))});let i=document.getElementById(`btn-dismiss-conflict-draft`);i&&(i.onclick=()=>{n.draftConflict=null,p()})}function m(){let e=document.getElementById(`sync-badge`);if(!e)return;n.syncStatus===`revoked`?(e.className=`badge red`,e.dataset.draftState=n.draftState,e.innerHTML=`<span class="dot"></span> ${X(I(`revoked`))}`):n.syncStatus===`offline`?(e.className=`badge amber`,e.dataset.draftState=n.draftState,e.innerHTML=`<span class="dot"></span> ${X(n.draftState===`saving`?I(`offlineSaving`):I(`offline`))}`):n.syncStatus===`syncing`?(e.className=`badge amber`,e.dataset.draftState=n.draftState,e.innerHTML=`<span class="dot"></span> ${X(I(`syncing`))}`):n.syncStatus===`synced`?(e.className=`badge accent`,e.dataset.draftState=n.draftState===`saving`?`saving`:`synced`,e.innerHTML=`<span class="dot"></span> ${X(I(`synced`))} · #${n.project.revision}`):(e.className=`badge`,e.dataset.draftState=n.draftState,e.innerHTML=`<span class="dot"></span> ${X(I(`connecting`))}`);let t=document.getElementById(`sb-rev`);t&&(t.textContent=`${I(`rev`)} #${n.project.revision}`)}function h(){if(d||n.accessRevoked||a&&(a.readyState===WebSocket.OPEN||a.readyState===WebSocket.CONNECTING))return;let t=`${window.location.protocol===`https:`?`wss:`:`ws:`}//${window.location.host}/ws/projects/${encodeURIComponent(e)}`,r=a!==null,i=new WebSocket(t);a=i,l=!1,a.onopen=async()=>{let e=!r||await j();d||a!==i||i.readyState!==WebSocket.OPEN||(e?(l=!0,c=0,n.syncStatus=u&&(u.hasUnsyncedDraft()||!u.wsSynced)?`syncing`:`synced`,m(),u&&u.requestServerSync()):i.close())},a.onmessage=async t=>{let r;try{r=JSON.parse(t.data)}catch{return}switch(r.type){case`welcome`:typeof r.revision==`number`&&(n.project.revision=r.revision),r.last_good_revision!==void 0&&(n.project.last_good_revision=r.last_good_revision),m(),N();break;case`presence`:n.onlinePeers=r.peers||[],ye(),ve();break;case`sync_state`:typeof r.revision==`number`&&(n.project.revision=r.revision),u&&u.fileId===r.file_id&&u.handleServerSyncState(r.update_b64,r.server_sv_b64,r.doc_epoch),m();break;case`epoch_mismatch`:typeof r.revision==`number`&&(n.project.revision=r.revision),u&&u.fileId===r.file_id&&u.handleEpochMismatch(r.server_epoch),m();break;case`ack`:typeof r.revision==`number`&&(n.project.revision=r.revision),u&&u.fileId===r.file_id&&u.handleAck(r.client_msg_id),m(),N();break;case`doc_update`:if(typeof r.revision==`number`&&(n.project.revision=r.revision),u&&u.fileId===r.file_id)u.handleRemoteUpdate(r.update_b64,r.doc_epoch);else{let t=n.files.find(e=>e.id===r.file_id);t&&!t.is_binary&&Q(`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(t.id)}`).then(e=>{typeof e.content==`string`&&(n.filesContentMap[t.path]=e.content,M())}).catch(()=>{})}m(),N();break;case`awareness_update`:u&&u.fileId===r.file_id&&(typeof r.doc_epoch!=`number`||u.docEpoch===r.doc_epoch)&&u.handleRemoteAwareness(r.update_b64);break;case`awareness_remove`:u&&u.fileId===r.file_id&&u.handleRemoveAwareness(r.client_ids);break;case`file_changed`:case`files_uploaded`:case`project_restored`:if(await j(r.type===`project_restored`),r.type===`project_restored`){let e=Number(r.revision||0);e&&e===O||(e&&(O=e),Z(`Restored snapshot by ${r.restored_by||`teammate`}`))}break;case`project_updated`:if(r.project){n.project=r.project;let e=document.getElementById(`proj-title`);e&&document.activeElement!==e&&(e.value=n.project.title);let t=document.getElementById(`sb-main`);t&&(t.textContent=`${I(`mainLabel`)}: ${n.project.main_file}`),V(),M()}break;case`build_started`:n.isCompiling=!0,n.latestBuild=r.build,L();break;case`build_finished`:n.isCompiling=!1,n.latestBuild=r.build,r.build?.status===`succeeded`&&r.build.page_count>0&&(n.lastGoodPageCount=r.build.page_count),r.project&&(n.project=r.project),L(),ce(r.build.status===`failed`),N(),r.build?.id&&r.build.id!==n.lastRenderedBuildId&&(n.lastRenderedBuildId=r.build.id,r.build.status===`succeeded`&&(n.pdfCacheBust=Date.now()),n.previewMode===`pdf`&&P());break;case`comment_added`:r.comment&&!n.comments.some(e=>e.id===r.comment.id)&&(n.comments.unshift(r.comment),z(),n.sidebarTab===`comments`&&V());break;case`comment_updated`:r.comment&&(n.comments=n.comments.map(e=>e.id===r.comment.id?r.comment:e),z(),n.sidebarTab===`comments`&&V());break;case`comment_deleted`:n.comments=n.comments.filter(e=>e.id!==r.comment_id),z(),n.sidebarTab===`comments`&&V();break;case`snapshot_created`:r.snapshot&&!n.snapshots.some(e=>e.id===r.snapshot.id)&&(n.snapshots.unshift(r.snapshot),document.getElementById(`snap-list`)&&document.activeElement?.id!==`snap-label`&&xe(document.querySelector(`.snap-item.active`)?.dataset.id||null,document.getElementById(`snap-compare-target`)?.value||``));break;case`chat_message`:r.message&&!n.chatMessages.some(e=>e.id===r.message.id)&&(n.chatMessages.push(r.message),n.sidebarTab===`chat`?V():r.message.author_member_id!==n.me.id&&(n.unreadChat++,fe()));break;case`proposal_created`:r.proposal&&!n.proposals.some(e=>e.id===r.proposal.id)&&(n.proposals.unshift(r.proposal),B(),Z(`🤖 New AI Proposal: ${r.proposal.title}`),n.sidebarTab===`ai`&&V());break;case`proposal_updated`:r.proposal&&(n.proposals=n.proposals.map(e=>e.id===r.proposal.id?r.proposal:e),B(),n.sidebarTab===`ai`&&V());break;case`mcp_audit`:r.entry&&(n.mcpAudit.unshift(r.entry),n.mcpAudit.length>60&&n.mcpAudit.pop(),n.sidebarTab===`ai`&&n.aiSubTab===`feed`&&V());break;case`member_joined`:r.member&&!n.members.some(e=>e.id===r.member.id)&&(n.members.push(r.member),Z(`${r.member.display_name} joined the project`));break;case`member_revoked`:n.members=n.members.map(e=>e.id===r.member_id?{...e,revoked_at:new Date().toISOString()}:e);break;case`revoked`:g();break;case`error`:r.client_msg_id&&u&&(u.handleAck(r.client_msg_id),m()),r.message&&Z(r.message,`error`)}},a.onclose=e=>{if(d)return;if(a===i&&(l=!1),u?.handleDisconnected(),e.code===4003||n.accessRevoked){g();return}n.syncStatus=`offline`,m();let t=Math.min(1e3*1.6**c++,8e3);o=setTimeout(h,t)}}function g(){n.accessRevoked=!0,n.syncStatus=`revoked`,o&&clearTimeout(o),m();let e=document.getElementById(`revoked-banner`);e&&(e.style.display=`flex`)}let _=()=>{n.accessRevoked||h()},v=()=>{n.accessRevoked||(n.syncStatus=`offline`,m())},ee=e=>{if(n.sidebarTab!==`ai`||n.aiSubTab!==`ocr`)return;let t=Array.from(e.clipboardData?.items||[]).find(e=>e.type.startsWith(`image/`));if(!t)return;let r=t.getAsFile();if(!r)return;e.preventDefault();let i=new FileReader;i.onload=()=>{n.ocrImageUrl=String(i.result||``),n.ocrResult=``,V()},i.readAsDataURL(r)};function y(e){n.zenMode=!!e,document.getElementById(`ide-body`)?.classList.toggle(`zen`,n.zenMode),document.getElementById(`btn-zen`)?.classList.toggle(`active`,n.zenMode)}function b(e){n.zenMode&&y(!1),n.sidebarTab=e,V()}function x(){b(`search`),setTimeout(()=>{let e=document.getElementById(`proj-search-input`);e&&(e.focus(),e.select())},30)}let S=e=>{if(e.key===`Escape`&&document.getElementById(`modal-backdrop`)){e.preventDefault(),H();return}let t=e.ctrlKey||e.metaKey;t&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()===`k`?(e.preventDefault(),Ee()):t&&e.shiftKey&&!e.altKey&&e.key.toLowerCase()===`f`&&(e.preventDefault(),x())};window.addEventListener(`online`,_),window.addEventListener(`offline`,v),window.addEventListener(`paste`,ee),window.addEventListener(`keydown`,S),Ye=()=>({projectId:e,activeFileId:n.activeFileId,sidebarTab:n.sidebarTab,previewMode:n.previewMode,zenMode:n.zenMode,searchQuery:n.searchQuery,replaceQuery:n.replaceQuery,tbRows:n.tbRows,tbCols:n.tbCols,tbGrid:{...n.tbGrid}}),Qe=()=>{d=!0,Ye=null,delete window.__rustlatexGetFullDoc,o&&clearTimeout(o),s&&clearTimeout(s),window.removeEventListener(`online`,_),window.removeEventListener(`offline`,v),window.removeEventListener(`paste`,ee),window.removeEventListener(`keydown`,S),u&&=(u.destroy(),null),a&&=(a.onclose=null,a.close(),null)};function te(){let{outline:e,labels:t}=Re(n.filesContentMap,n.project.main_file),{entries:r}=Ie(n.filesContentMap);return{outline:e,labels:t,citations:r,texFiles:n.files.filter(e=>e.path.toLowerCase().endsWith(`.tex`)).map(e=>e.path),imageFiles:n.files.filter(e=>/\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(e.path)).map(e=>e.path)}}function C(t,r=null){let i=n.files.find(e=>e.id===t);if(!i)return;if(n.activeFileId===t&&u&&u.docEpoch===(i.doc_epoch||1)&&!i.is_binary){r&&u.jumpToLine(r);return}u&&=(u.destroy(),null),n.activeFileId=t;let a=document.getElementById(`editor-mount`),o=document.getElementById(`active-file-label`);if(o&&(o.textContent=i.path),V(),i.is_binary){let t=`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(i.id)}/raw`;a.innerHTML=`
        <div class="binary-viewer">
          ${i.mime_type.startsWith(`image/`)?`<img src="${t}" alt="${X(i.path)}" />`:`<div style="font-size:48px">📎</div>`}
          <div style="font-family:var(--font-mono);font-size:13px">${X(i.path)} (${(i.size_bytes/1024).toFixed(1)} KB)</div>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-img-tex" class="primary sm">Copy \\includegraphics</button>
            <a href="${t}" download="${X(i.path.split(`/`).pop())}" style="text-decoration:none"><button class="sm">Download</button></a>
          </div>
        </div>
      `,document.getElementById(`btn-copy-img-tex`).onclick=()=>{let e=`\\begin{figure}[h]\n\\centering\n\\includegraphics[width=0.8\\linewidth]{${i.path}}\n\\caption{Caption}\n\\end{figure}`;navigator.clipboard?.writeText(e),Z(`Copied \\includegraphics figure snippet!`)}}else u=new Oe({mountEl:a,projectId:e,member:n.me,fileId:i.id,filePath:i.path,docEpoch:i.doc_epoch||1,readOnly:n.isReadOnly,fontSize:n.fontSize,wordWrap:n.wordWrap,initialJumpLine:r,sendWs:f,getProjectMeta:te,onTextChange:e=>{n.filesContentMap[i.path]=e,n.wordCount=pe(e);let t=document.getElementById(`sb-words`);t&&(t.textContent=`${n.wordCount} ${I(`words`)}`),ae(),M(),(n.sidebarTab===`outline`||n.sidebarTab===`bibtex`)&&de(),n.autoCompile&&!n.accessRevoked&&(clearTimeout(s),s=setTimeout(()=>{!n.isCompiling&&!d&&R(!0)},1200))},onCursorChange:e=>{n.cursor=e;let t=document.getElementById(`sb-pos`);t&&(t.textContent=`Ln ${e.line}, Col ${e.col}`),ie(i.path,e.line),me()},onMathAtCursor:e=>{let t=document.getElementById(`math-float`);if(!t)return;if(!e||!e.tex){t.style.display=`none`;return}let r=Ne(n.filesContentMap);t.innerHTML=`<div class="math-float-label">Live KaTeX Preview</div>${Pe(e.tex,e.displayMode,r)}`,t.style.display=`block`},onSyncStateChange:e=>{n.accessRevoked||(n.syncStatus=e,m())},onDraftStateChange:e=>{n.draftState=e,m()},onEpochConflict:e=>{n.draftConflict=e,p()},onEpochMismatch:()=>{d||j(!0)},onCompileShortcut:()=>R(!1),onCommandPaletteShortcut:()=>Ee(),onProjectSearchShortcut:()=>x()}),n.draftConflict&&n.draftConflict.filePath!==i.path&&(n.draftConflict=null,p()),n.draftState=u.getDraftState(),m()}function w(e,t=null){let r=n.files.find(t=>t.path===e);r&&C(r.id,t)}let T=null,ne=!1,E=!1,D=Number(t.project?.revision||0),O=0;async function k(e=5e3){if(u&&u.hasPendingEdits())try{await u.waitForPersisted(e)}catch{}}async function A(t=!1){try{let r=n.files.find(e=>e.id===n.activeFileId)?.path||null,i=await Q(`/api/projects/${encodeURIComponent(e)}`),a=Number(i.project?.revision||0),o=a!==D;D=a,n.project=i.project,n.files=i.files||[];let s={};await Promise.all(n.files.filter(e=>!e.is_binary).map(async n=>{let r=u&&u.fileId===n.id&&u.docEpoch!==(n.doc_epoch||1);if(!(t&&o)&&!r&&u&&u.fileId===n.id){s[n.path]=u.getText();return}let i=await Q(`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(n.id)}`);typeof i.content==`string`&&(s[n.path]=i.content)})),n.filesContentMap=s;let c=n.files.find(e=>e.id===n.activeFileId),l=c&&u&&u.docEpoch!==(c.doc_epoch||1);if(t&&o||l||!c){u&&=(u.destroy({flush:!1}),null);let e=c||r&&n.files.find(e=>e.path===r)||n.files.find(e=>e.path===n.project.main_file)||n.files[0];e&&C(e.id)}else V();return M(),m(),!0}catch{return!1}}async function j(e=!1){if(T)return ne=!0,E||=e,T;T=(async()=>{let t=e;for(;;){let e=await A(t);if(!ne)return e;t=E,ne=!1,E=!1}})();try{return await T}finally{T=null}}let re=null;function M(){n.previewMode===`instant`&&(clearTimeout(re),re=setTimeout(()=>{P()},20))}function ie(e,t){if(n.previewMode!==`instant`)return;let r=document.querySelector(`#preview-body .paper-sheet`);if(!r)return;let i=r.querySelectorAll(`[data-src-file][data-src-line]`),a=null,o=-1;for(let n of i){if(n.getAttribute(`data-src-file`)!==e)continue;let r=Number(n.getAttribute(`data-src-line`));r<=t&&r>=o&&(o=r,a=n)}r.querySelectorAll(`.paper-src-active`).forEach(e=>e.classList.remove(`paper-src-active`)),a&&a.classList.add(`paper-src-active`)}function N(){let e=document.getElementById(`preview-meta`),t=document.getElementById(`preview-banner-slot`);if(!e||!t)return;let r=n.latestBuild,i=n.project.last_good_revision,a=n.project.revision,o=[];i!=null&&o.push(`<span class="badge accent">PDF rev #${i}</span>`),r&&r.duration_ms!=null&&o.push(`<span class="badge">${X(r.engine)} · ${r.duration_ms}ms</span>`),e.innerHTML=o.join(``);let s=``;if(r&&r.status===`failed`){let e=(r.diagnostics||[]).filter(e=>e.severity===`error`).length;s=`
        <div class="preview-banner red">
          <span>✕ ${X(I(`failedPdfBanner`))} (build rev #${r.source_revision}, ${e} error${e===1?``:`s`}${i==null?``:` · showing rev #${i}`})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `}else i!=null&&a>i&&(s=`
        <div class="preview-banner amber">
          <span>⚠ ${X(I(`stalePdfBanner`))} (PDF #${i} → Doc #${a})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `);t.innerHTML=s;let c=document.getElementById(`btn-show-errors`);c&&(c.onclick=()=>{n.diagCollapsed=!1,ce(!0)});let l=document.getElementById(`btn-banner-recompile`);l&&(l.onclick=()=>R())}function P(){let t=document.getElementById(`preview-body`);if(!t)return;if(n.previewMode===`instant`){let r=t.querySelector(`.preview-scroll`),i=r?r.scrollTop:0;t.innerHTML=`<div class="preview-scroll">${Be({mainFile:n.project.main_file,filesContentMap:n.filesContentMap,fileEntries:n.files,projectId:e})}</div>`;let a=t.querySelector(`.preview-scroll`);a&&(a.scrollTop=i,a.onclick=e=>{let t=e.target.closest(`[data-src-line]`);if(!t)return;let n=t.getAttribute(`data-src-file`),r=Number(t.getAttribute(`data-src-line`));n&&r&&w(n,r)});return}if(!n.project.last_good_build_id){t.innerHTML=`
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${X(I(`noPdfYet`))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${X(I(`compile`))}</button>
        </div>
      `,document.getElementById(`btn-empty-compile`).onclick=()=>R();return}let r=Math.max(1,n.lastGoodPageCount||(n.latestBuild?.status===`succeeded`?n.latestBuild.page_count:0)||1);n.pdfPage=Math.max(1,Math.min(n.pdfPage,r));let i=n.pdfZoom===`page-width`?`page-width`:n.pdfZoom,a=`/api/projects/${encodeURIComponent(e)}/pdf?b=${encodeURIComponent(n.project.last_good_build_id)}&t=${n.pdfCacheBust}#page=${n.pdfPage}&zoom=${encodeURIComponent(i)}`;t.innerHTML=`
      <div class="pdf-viewer-wrap">
        <div class="pdf-toolbar">
          <div class="pdf-toolbar-group">
            <button id="btn-synctex-forward" class="sm primary" title="Jump PDF to current editor cursor (SyncTeX)">🎯 ${X(I(`synctexForward`))}</button>
            <button id="btn-synctex-reverse" class="sm" title="Jump editor to start of this PDF page (SyncTeX)">↩ ${X(I(`synctexReverse`))}</button>
          </div>
          <div class="pdf-toolbar-group">
            <button id="btn-pdf-prev" class="sm" title="Previous page" ${n.pdfPage<=1?`disabled`:``}>‹</button>
            <label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--text-muted)">
              Pg
              <input type="number" id="pdf-page-input" min="1" max="${r}" value="${n.pdfPage}" style="width:48px;padding:2px 5px;font-size:11.5px" />
              / ${r}
            </label>
            <button id="btn-pdf-next" class="sm" title="Next page" ${n.pdfPage>=r?`disabled`:``}>›</button>
            <select id="pdf-zoom-select" style="padding:2px 5px;font-size:11.5px">
              <option value="page-width" ${n.pdfZoom===`page-width`?`selected`:``}>Fit Width</option>
              <option value="page-fit" ${n.pdfZoom===`page-fit`?`selected`:``}>Fit Page</option>
              <option value="100" ${n.pdfZoom===`100`?`selected`:``}>100%</option>
              <option value="125" ${n.pdfZoom===`125`?`selected`:``}>125%</option>
              <option value="150" ${n.pdfZoom===`150`?`selected`:``}>150%</option>
            </select>
          </div>
        </div>
        <iframe class="pdf-frame" src="${a}" title="Compiled PDF"></iframe>
      </div>
    `,document.getElementById(`btn-synctex-forward`).onclick=()=>F(),document.getElementById(`btn-synctex-reverse`).onclick=()=>se(n.pdfPage),document.getElementById(`btn-pdf-prev`).onclick=()=>{n.pdfPage>1&&(--n.pdfPage,P())},document.getElementById(`btn-pdf-next`).onclick=()=>{n.pdfPage<r&&(n.pdfPage+=1,P())},document.getElementById(`pdf-page-input`).onchange=e=>{n.pdfPage=Math.max(1,Math.min(r,Number(e.target.value)||1)),P()},document.getElementById(`pdf-zoom-select`).onchange=e=>{n.pdfZoom=e.target.value,P()}}function ae(){let e=0;for(let[t,r]of Object.entries(n.filesContentMap))t.toLowerCase().endsWith(`.tex`)&&(e+=pe(r));let t=Math.max(100,n.wordGoal||2500),r=Math.min(100,Math.round(e/t*100)),i=document.getElementById(`sb-goal-label`),a=document.getElementById(`sb-goal-fill`);i&&(i.textContent=`${I(`wordGoal`)}: ${e}/${t} (${r}%)`),a&&(a.style.width=`${r}%`)}async function F(){if(!n.project.last_good_build_id){Z(`Compile PDF first!`);return}let t=n.files.find(e=>e.id===n.activeFileId)?.path||n.project.main_file,r=u?u.getCurrentLine():n.cursor.line;try{let i=await Q(`/api/projects/${encodeURIComponent(e)}/synctex?file=${encodeURIComponent(t)}&line=${r}`);i.total_pages>0&&(n.lastGoodPageCount=i.total_pages),n.pdfPage=i.page||1,n.previewMode!==`pdf`&&(n.previewMode=`pdf`,document.getElementById(`mode-instant`)?.classList.remove(`active`),document.getElementById(`mode-pdf`)?.classList.add(`active`)),P(),Z(`SyncTeX → Page ${i.page}/${i.total_pages} (${t}:${r})`)}catch(e){Z(e.message)}}async function se(t){try{let n=await Q(`/api/projects/${encodeURIComponent(e)}/synctex?page=${t}`);n.file&&n.line?(w(n.file,n.line),Z(`SyncTeX ← Page ${n.page} → ${n.file}:${n.line}`)):Z(`No SyncTeX source anchor on this page`)}catch(e){Z(e.message)}}function L(){let e=document.getElementById(`btn-compile`);e&&(e.disabled=n.isCompiling||n.accessRevoked,e.textContent=n.isCompiling?`⏳ ${I(`compiling`)}`:`▶ ${I(`compile`)}`)}async function R(t=!1){if(!(n.isCompiling||n.accessRevoked)){n.isCompiling=!0,L();try{u&&u.hasPendingEdits()&&await u.waitForPersisted(5e3);let r=document.getElementById(`engine-select`)?.value||n.project.compiler,i=await Q(`/api/projects/${encodeURIComponent(e)}/builds`,{method:`POST`,body:{engine:r}});if(i.status===`joined_in_flight`){t||Z(`Joining active team build…`);return}n.latestBuild=i.build,n.lastRenderedBuildId=i.build?.id||null,i.project&&(n.project=i.project),i.build.status===`succeeded`?(i.build.page_count>0&&(n.lastGoodPageCount=i.build.page_count),n.pdfCacheBust=Date.now(),t||(n.previewMode=`pdf`,document.getElementById(`mode-instant`)?.classList.remove(`active`),document.getElementById(`mode-pdf`)?.classList.add(`active`),Z(`PDF compiled in ${i.build.duration_ms}ms (${i.build.engine})`))):Z(`Build failed — check diagnostics below`),ce(i.build.status===`failed`),N(),P()}catch(e){Z(e.message)}finally{n.isCompiling=!1,L()}}}function ce(e=!1){e&&(n.diagCollapsed=!1);let t=document.getElementById(`diag-drawer`),r=document.getElementById(`diag-header`),i=document.getElementById(`diag-body`);if(!t||!r||!i)return;let a=n.latestBuild?.diagnostics||[],o=a.filter(e=>e.severity===`error`).length,s=a.filter(e=>e.severity===`warning`).length;t.classList.toggle(`collapsed`,n.diagCollapsed),r.innerHTML=`
      <div style="display:flex;align-items:center;gap:8px">
        <span>${n.diagCollapsed?`▸`:`▾`} ${X(I(`diagnostics`))}</span>
        ${o?`<span class="badge red">${o} errors</span>`:``}
        ${s?`<span class="badge amber">${s} warnings</span>`:``}
        ${!o&&!s&&n.latestBuild?`<span class="badge accent">✓ Clean</span>`:``}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${n.diagShowRaw?I(`diagnostics`):I(`rawLog`)}</button>
      </div>
    `,r.onclick=e=>{e.target.closest(`#btn-toggle-raw-log`)||(n.diagCollapsed=!n.diagCollapsed,ce())};let c=document.getElementById(`btn-toggle-raw-log`);c&&(c.onclick=e=>{e.stopPropagation(),n.diagShowRaw=!n.diagShowRaw,n.diagCollapsed=!1,ce()}),n.diagCollapsed?i.style.display=`none`:(i.style.display=`block`,n.diagShowRaw?i.innerHTML=`<pre class="raw-log-pre">${X(n.latestBuild?.log_text||`No build log yet.`)}</pre>`:a.length===0?i.innerHTML=`<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${X(I(`noErrors`))}</div>`:(i.innerHTML=`
      <div class="diag-list">
        ${a.map((e,t)=>`
          <div class="diag-row ${X(e.severity)}" data-diag-idx="${t}">
            <span class="badge ${e.severity===`error`?`red`:`amber`}" style="flex-shrink:0">${X(e.file)}${e.line?`:${e.line}`:``}</span>
            <div style="min-width:0;flex:1">
              <div>${X(e.message)}</div>
              ${e.context?`<code style="font-size:11px;color:var(--text-muted)">${X(e.context)}</code>`:``}
              ${e.hint?`<div class="diag-hint">💡 ${X(e.hint)}</div>`:``}
            </div>
            ${e.quick_fix&&!n.isReadOnly?`<button class="sm primary btn-quick-fix" data-diag-idx="${t}" style="flex-shrink:0">✨ ${X(e.quick_fix.label)}</button>`:``}
          </div>
        `).join(``)}
      </div>
    `,i.querySelectorAll(`.diag-row`).forEach(e=>{e.onclick=t=>{if(t.target.closest(`.btn-quick-fix`))return;let n=a[Number(e.dataset.diagIdx)];n&&w(n.file,n.line||1)}}),i.querySelectorAll(`.btn-quick-fix`).forEach(e=>{e.onclick=async t=>{t.stopPropagation();let n=a[Number(e.dataset.diagIdx)];n&&n.quick_fix&&await le(n.quick_fix)}})))}async function le(t){try{if(t.action===`switch_engine`){let r=document.getElementById(`engine-select`);r&&(r.value=t.text),n.me.role===`owner`&&await Q(`/api/projects/${encodeURIComponent(e)}`,{method:`PATCH`,body:{compiler:t.text}}),Z(`Switched engine to ${t.text}`);return}if(t.action===`create_file`){let n=await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:t.file,content:t.text}});await j(),C(n.file.id),Z(`Created ${t.file}`);return}if(t.action===`add_bib_stub`){let r=n.files.find(e=>e.path.toLowerCase().endsWith(`.bib`)),i=r?r.path:t.file,a=n.filesContentMap[i]||``;await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:i,content:a+t.text}}),await j(),Z(`Added citation stub to ${i}`);return}if(w(t.file,t.line||1),u&&!u.wsSynced&&await u.waitForPersisted(5e3),!u)return;t.action===`replace_line`&&t.line?u.replaceLine(t.line,t.text):t.action===`insert_line`&&t.line&&u.insertLineBefore(t.line,t.text),Z(`Applied quick fix: ${t.label}`)}catch(e){Z(e.message)}}let ue=null;function de(){clearTimeout(ue),ue=setTimeout(V,250)}function z(){let e=n.comments.filter(e=>!e.resolved).length,t=document.getElementById(`comments-badge`);t&&(t.style.display=e>0?`grid`:`none`,t.textContent=String(e))}function fe(){let e=document.getElementById(`chat-badge`);e&&(e.style.display=n.unreadChat>0?`grid`:`none`,e.textContent=String(n.unreadChat))}function B(){let e=n.proposals.filter(e=>e.status===`pending`).length,t=document.getElementById(`proposals-badge`);t&&(t.style.display=e>0?`grid`:`none`,t.textContent=String(e))}function me(){if(n.sidebarTab!==`ai`||n.aiSubTab!==`copilot`)return;let e=u?.getSelectionInfo()||null,t=document.getElementById(`ai-selection-badge`);t&&(e?(t.textContent=`🎯 L${e.startLine}–${e.endLine}`,t.style.display=`inline-flex`):(t.textContent=``,t.style.display=`none`));let r=document.querySelector(`.ai-run-task[data-task="polish"]`);r&&(r.textContent=e?`✍️ Polish Sel`:`✍️ Polish`)}function he(e){let t=String(e||``).trim();if(!t)return``;if(t=t.replace(/<think>[\s\S]*?<\/think>/gi,``).trim(),t.startsWith("```")){let e=t.indexOf(`
`);t=e>=0?t.slice(e+1):t.slice(3),t=t.replace(/```$/,``).trim()}return t=t.replace(/\\label\{[^}]*\}/g,``).trim(),t=t.replace(/\\begin\{align\*?\}/g,`\\begin{aligned}`).replace(/\\end\{align\*?\}/g,`\\end{aligned}`).replace(/\\begin\{gather\*?\}/g,`\\begin{gathered}`).replace(/\\end\{gather\*?\}/g,`\\end{gathered}`),t=t.replace(/^\\begin\{equation\*?\}\s*/i,``).replace(/\s*\\end\{equation\*?\}$/i,``).replace(/^\$\$\s*/,``).replace(/\s*\$\$$/,``).replace(/^\\\[\s*/,``).replace(/\s*\\\]$/,``).trim(),t.startsWith(`$`)&&t.endsWith(`$`)&&t.length>2&&!t.slice(1,-1).includes(`$`)&&(t=t.slice(1,-1).trim()),t}function ge(e){if(!e)return;let{id:t,value:n,selectionStart:r,selectionEnd:i,selectionDirection:a}=e,o=document.getElementById(t);o.value=n,o.setSelectionRange(r,i,a),e.hadFocus&&o.focus({preventScroll:!0})}function _e(e){let t=document.getElementById(e);if(!t)return null;let{value:n,selectionStart:r,selectionEnd:i,selectionDirection:a}=t;return{id:e,value:n,selectionStart:r,selectionEnd:i,selectionDirection:a,hadFocus:t===document.activeElement}}function V(){clearTimeout(ue);let t=document.getElementById(`proj-search-input`),r=t&&document.activeElement===t;t&&(n.searchQuery=t.value);let i=document.getElementById(`sidebar-header`),a=document.getElementById(`sidebar-content`);if(i&&a){if(document.querySelectorAll(`.rail-btn`).forEach(e=>{e.classList.toggle(`active`,e.dataset.tab===n.sidebarTab)}),n.sidebarTab===`files`){i.innerHTML=`
        <span>${X(I(`tabFiles`))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${X(I(`newFile`))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${X(I(`uploadFile`))}">↑</button>
        </div>
      `,document.getElementById(`btn-new-file`).onclick=async()=>{let t=prompt(`New file path (e.g. sections/results.tex or refs.bib):`);if(t&&t.trim())try{let n=await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:t.trim(),content:``}});await j(),C(n.file.id)}catch(e){Z(e.message)}},document.getElementById(`btn-upload-file`).onclick=()=>{document.getElementById(`hidden-file-upload`).click()};let t=new Map;for(let e of n.files){let n=e.path.lastIndexOf(`/`),r=n>=0?e.path.slice(0,n):``;t.has(r)||t.set(r,[]),t.get(r).push(e)}let r=``;for(let[e,i]of t.entries()){e&&(r+=`<div class="folder-label">📂 ${X(e)}/</div>`);for(let t of i){let i=t.path===n.project.main_file,a=t.id===n.activeFileId,o=e?t.path.slice(e.length+1):t.path,s=t.is_binary?`🖼`:t.path.endsWith(`.bib`)?`📚`:`📄`;r+=`
            <div class="file-item ${a?`active`:``}" data-file-id="${X(t.id)}" style="${e?`padding-left:18px`:``}">
              <div class="file-item-left">
                <span>${s}</span>
                <span class="file-name" title="${X(t.path)}">${X(o)}</span>
                ${i?`<span class="badge accent" style="font-size:9.5px;padding:0 5px">${X(I(`mainBadge`))}</span>`:``}
              </div>
              <span class="file-peer-dots" data-file-id="${X(t.id)}"></span>
              <div class="file-item-actions">
                ${n.me.role===`owner`&&!t.is_binary&&t.path.endsWith(`.tex`)&&!i?`<button class="icon-mini btn-set-main" data-path="${X(t.path)}" title="${X(I(`setMainFile`))}">★</button>`:``}
                <button class="icon-mini btn-rename-file" data-id="${X(t.id)}" data-path="${X(t.path)}" title="${X(I(`rename`))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${X(t.id)}" data-path="${X(t.path)}" title="${X(I(`deleteBtn`))}">×</button>
              </div>
            </div>
          `}}a.innerHTML=r,ve(),a.querySelectorAll(`.file-item`).forEach(e=>{e.onclick=t=>{t.target.closest(`button`)||C(e.dataset.fileId)}}),a.querySelectorAll(`.btn-set-main`).forEach(t=>{t.onclick=async r=>{r.stopPropagation();try{let r=await Q(`/api/projects/${encodeURIComponent(e)}`,{method:`PATCH`,body:{main_file:t.dataset.path}});n.project=r.project,document.getElementById(`sb-main`).textContent=`${I(`mainLabel`)}: ${n.project.main_file}`,V(),M(),Z(`Main file set to ${t.dataset.path}`)}catch(e){Z(e.message)}}}),a.querySelectorAll(`.btn-rename-file`).forEach(t=>{t.onclick=async n=>{n.stopPropagation();let r=prompt(`Rename file to:`,t.dataset.path);if(r&&r.trim()!==t.dataset.path)try{await Q(`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(t.dataset.id)}`,{method:`PATCH`,body:{new_path:r.trim()}}),await j()}catch(e){Z(e.message)}}}),a.querySelectorAll(`.btn-del-file`).forEach(t=>{t.onclick=async n=>{if(n.stopPropagation(),confirm(`Delete ${t.dataset.path}?`))try{await Q(`/api/projects/${encodeURIComponent(e)}/files/${encodeURIComponent(t.dataset.id)}`,{method:`DELETE`}),await j()}catch(e){Z(e.message)}}})}else if(n.sidebarTab===`search`){i.innerHTML=`<span>${X(I(`tabSearch`))}</span>`,a.innerHTML=`
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <input type="text" id="proj-search-input" value="${X(n.searchQuery)}" placeholder="${X(I(`searchPlaceholder`))}" style="width:100%;font-size:12px" />
          ${n.isReadOnly?``:`<input type="text" id="proj-replace-input" value="${X(n.replaceQuery)}" placeholder="${X(I(`replacePlaceholder`))}" style="width:100%;font-size:12px" />
                 <div style="display:flex;gap:5px">
                   <button id="btn-replace-file" class="sm" style="flex:1;justify-content:center">${X(I(`replaceAllBtn`))}</button>
                   <button id="btn-replace-all" class="sm primary" style="flex:1;justify-content:center">${X(I(`replaceAllProjectBtn`))}</button>
                 </div>`}
        </div>
        <div id="proj-search-results"></div>
      `;let t=()=>{let e=(document.getElementById(`proj-search-input`)?.value||``).trim();n.searchQuery=e;let t=document.getElementById(`proj-search-results`);if(!t)return;if(!e){t.innerHTML=`<p style="color:var(--text-muted);font-size:12px">${X(I(`searchEmptyHint`))}</p>`;return}let r=e.toLowerCase(),i=[];for(let[e,t]of Object.entries(n.filesContentMap)){let n=t.split(`
`);for(let t=0;t<n.length&&!(n[t].toLowerCase().includes(r)&&(i.push({file:e,line:t+1,text:n[t].trim().slice(0,110)}),i.length>=120));t++);if(i.length>=120)break}t.innerHTML=i.length===0?`<p style="color:var(--text-muted);font-size:12px">${X(I(`noMatchesFound`))}</p>`:`<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">${i.length} match${i.length===1?``:`es`}</div>`+i.map((e,t)=>`
              <div class="search-hit" data-hit="${t}">
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent)">${X(e.file)}:${e.line}</div>
                <div style="color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${X(e.text)}</div>
              </div>
            `).join(``),t.querySelectorAll(`.search-hit`).forEach(e=>{e.onclick=()=>{let t=i[Number(e.dataset.hit)];t&&w(t.file,t.line)}})};document.getElementById(`proj-search-input`).oninput=t,r&&document.getElementById(`proj-search-input`)?.focus();let o=document.getElementById(`proj-replace-input`);o&&(o.oninput=()=>{n.replaceQuery=o.value});let s=document.getElementById(`btn-replace-file`);s&&(s.onclick=()=>{let e=document.getElementById(`proj-search-input`).value,n=document.getElementById(`proj-replace-input`).value;if(!e||!u)return;let r=u.replaceAllText(e,n,!1);Z(`Replaced ${r} occurrence${r===1?``:`s`} in current file`),t()});let c=document.getElementById(`btn-replace-all`);c&&(c.onclick=async()=>{let r=document.getElementById(`proj-search-input`).value,i=document.getElementById(`proj-replace-input`).value;if(!r)return;let a=r.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`),o=new RegExp(a,`gi`),s=n.files.find(e=>e.id===n.activeFileId)?.path||null,c=0,l=0;if(u&&s){let e=u.replaceAllText(r,i,!1);e>0&&(c+=e,l++)}let d=[];for(let e of n.files){if(e.is_binary||e.path===s)continue;let t=n.filesContentMap[e.path];if(typeof t!=`string`)continue;let r=t.match(o);if(!r||r.length===0)continue;let a=t.replace(o,()=>i);c+=r.length,l++,d.push({path:e.path,content:a})}if(d.length>0)try{for(let t of d)await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:t.path,content:t.content}}),n.filesContentMap[t.path]=t.content;await j()}catch(e){Z(e.message);return}Z(`Replaced ${c} occurrence${c===1?``:`s`} across ${l} file${l===1?``:`s`}`),t()}),t()}else if(n.sidebarTab===`outline`){let{outline:e}=te();i.innerHTML=`<span>${X(I(`tabOutline`))}</span><span class="badge">${e.length}</span>`,a.innerHTML=e.length===0?`<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>`:e.map((e,t)=>`
              <div class="outline-item outline-l${e.level}" data-idx="${t}" title="${X(e.file)}:${e.line}">
                ${X(e.title)}
              </div>
            `).join(``),a.querySelectorAll(`.outline-item`).forEach(t=>{t.onclick=()=>{let n=e[Number(t.dataset.idx)];n&&w(n.file,n.line)}})}else if(n.sidebarTab===`bibtex`){let{entries:t,duplicateKeys:r=[]}=Ie(n.filesContentMap);i.innerHTML=`
        <span>${X(I(`tabBibtex`))}</span>
        <div style="display:flex;gap:4px">
          ${n.isReadOnly?``:`<button id="btn-format-bib" class="sm" title="${X(I(`formatBib`))}">✨</button>`}
          ${n.isReadOnly?``:`<button id="btn-add-bib" class="sm">+ Add</button>`}
        </div>
      `;let o=document.getElementById(`btn-add-bib`);o&&(o.onclick=()=>Se());let s=document.getElementById(`btn-format-bib`);s&&(s.onclick=async()=>{let t=n.files.find(e=>e.path.toLowerCase().endsWith(`.bib`));if(!t)Z(`No .bib file in project`);else try{let r=n.filesContentMap[t.path]||``,i=await Q(`/api/projects/${encodeURIComponent(e)}/bibtex/format`,{method:`POST`,body:{content:r}});await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:t.path,content:i.formatted}}),await j(),V();let a=i.duplicate_keys?.length?` (Duplicates: ${i.duplicate_keys.join(`, `)})`:``;Z(`Formatted ${i.entry_count} BibTeX entries${a}`)}catch(e){Z(e.message)}});let c=e=>{for(let t=0;t<e.length;t++)if(e[t]===`%`){let n=0;for(let r=t-1;r>=0&&e[r]===`\\`;r--)n++;if(n%2==0)return e.slice(0,t)}return e},l=new Set;for(let[e,t]of Object.entries(n.filesContentMap))if(e.toLowerCase().endsWith(`.tex`))for(let e of t.split(`
`)){let t=c(e);for(let e of t.matchAll(/\\cite[a-zA-Z*]*(?:\[[^\]]*\])*\{([^}]+)\}/g))e[1].split(`,`).map(e=>e.trim()).filter(Boolean).forEach(e=>l.add(e))}let d=new Set(t.map(e=>e.key)),f=Array.from(l).filter(e=>!d.has(e)),p=Array.from(d).filter(e=>!l.has(e)),m=n.openAlexResults.length>0?`<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                <span style="font-size:11px;font-weight:700;color:var(--accent)">🌐 OpenAlex (${n.openAlexResults.length})</span>
                <button id="btn-clear-oa" class="ghost sm" style="padding:1px 5px;font-size:10.5px">Clear</button>
              </div>
              ${n.openAlexResults.map((e,t)=>`
                <div class="openalex-card">
                  <div style="font-size:11.8px;font-weight:600;line-height:1.3">${X(e.title)}</div>
                  <div style="font-size:10.8px;color:var(--text-muted)">${X(e.author.split(` and `).slice(0,3).join(`, `))}${e.author.split(` and `).length>3?` et al.`:``} · ${X(e.year)}${e.venue?` · ${X(e.venue)}`:``}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:2px">
                    <span class="badge" style="font-size:10px;padding:0 5px">${e.cited_by_count==null?X(e.source):`★ ${e.cited_by_count} cites`}</span>
                    <div style="display:flex;gap:4px">
                      ${e.oa_url?`<a href="${X(e.oa_url)}" target="_blank" rel="noopener noreferrer" style="font-size:10.5px;color:var(--blue);text-decoration:none;padding:2px 4px">Link ↗</a>`:``}
                      ${n.isReadOnly?``:`<button class="sm primary btn-import-oa" data-oa-idx="${t}" style="padding:2px 6px;font-size:10.5px">+ Import</button>`}
                    </div>
                  </div>
                </div>
              `).join(``)}
            </div>`:``;a.innerHTML=`
        ${n.isReadOnly?``:`<form id="doi-lookup-form" style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px">
                <input type="text" id="doi-input" value="${X(n.openAlexQuery)}" placeholder="DOI, arXiv ID, or paper title / topic…" style="width:100%;padding:5px 7px;font-size:11.5px" />
                <div style="display:flex;gap:4px">
                  <button type="submit" class="primary sm" style="flex:1;justify-content:center">${X(I(`fetchCite`))} DOI/arXiv</button>
                  <button type="button" id="btn-search-oa" class="sm" style="flex:1;justify-content:center" ${n.openAlexBusy?`disabled`:``}>${n.openAlexBusy?`⏳…`:`🌐 ${X(I(`searchOpenAlex`))}`}</button>
                </div>
              </form>`}
        ${f.length>0||p.length>0||r.length>0?`<div class="mcp-chip-grid" style="margin-bottom:8px">
                ${f.length>0?`<span class="badge red" title="${X(f.join(`, `))}">⚠ ${f.length} missing</span>`:``}
                ${r.length>0?`<span class="badge red" title="${X(r.join(`, `))}">⚠ ${r.length} duplicate</span>`:``}
                ${p.length>0?`<span class="badge amber" title="${X(p.join(`, `))}">ℹ ${p.length} unused</span>`:``}
              </div>`:``}
        ${m}
        <input type="text" id="bib-filter" placeholder="Filter project .bib (${t.length})…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;let h=document.getElementById(`doi-lookup-form`);h&&(h.onsubmit=async t=>{t.preventDefault();let r=document.getElementById(`doi-input`).value.trim();if(r)try{Z(`Fetching verified BibTeX…`);let t=await Q(`/api/projects/${encodeURIComponent(e)}/bibtex/lookup`,{method:`POST`,body:{query:r,append_to_bib:!0}});document.getElementById(`doi-input`).value=``,n.openAlexQuery=``,await j(),V(),Z(`Imported @${t.citation.key} (${t.citation.source}) into ${t.appended_to}`)}catch(e){Z(e.message)}});let g=document.getElementById(`btn-search-oa`);g&&(g.onclick=async()=>{let t=(document.getElementById(`doi-input`)?.value||``).trim();if(!t)Z(`Type a paper title, author, or topic to search OpenAlex`);else{n.openAlexQuery=t,n.openAlexBusy=!0,V();try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/bibtex/search`,{method:`POST`,body:{query:t,limit:6}});n.openAlexResults=r.results||[],n.openAlexResults.length===0&&Z(`No matching papers found on OpenAlex`)}catch(e){Z(e.message)}finally{n.openAlexBusy=!1,V()}}});let _=document.getElementById(`btn-clear-oa`);_&&(_.onclick=()=>{n.openAlexResults=[],V()}),a.querySelectorAll(`.btn-import-oa`).forEach(t=>{t.onclick=async()=>{let r=n.openAlexResults[Number(t.dataset.oaIdx)];if(r)try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/bibtex/append`,{method:`POST`,body:{bibtex:r.bibtex,key:r.key}});await j(),V(),Z(`Imported @${r.key} into ${t.appended_to}`)}catch(e){Z(e.message)}}});let v=(e=``)=>{let n=e.toLowerCase(),r=t.filter(e=>!n||e.key.toLowerCase().includes(n)||e.title.toLowerCase().includes(n)||e.author.toLowerCase().includes(n)),i=document.getElementById(`bib-list`);i&&(i.innerHTML=r.length===0?`<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>`:r.map(e=>`
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${X(e.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${X(e.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${X(e.title||`(Untitled)`)}</div>
                <div style="font-size:11px;color:var(--text-muted)">${X(e.author)} ${e.year?`(${X(e.year)})`:``}</div>
              </div>
            `).join(``),i.querySelectorAll(`.btn-cite-insert`).forEach(e=>{e.onclick=()=>u?.insertText(`\\cite{${e.dataset.key}}`)}))};v(),document.getElementById(`bib-filter`).oninput=e=>v(e.target.value)}else if(n.sidebarTab===`symbols`)i.innerHTML=`<span>${X(I(`tabSymbols`))}</span>`,a.innerHTML=He.map(e=>`
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${X(e.name)}</div>
          <div class="symbol-grid">
            ${e.items.map(([e,t])=>`<button class="symbol-btn" data-tex="${X(t)}" title="${X(t)}" ${n.isReadOnly?`disabled`:``}>${X(e)}</button>`).join(``)}
          </div>
        `).join(``)+We(n.tbRows,n.tbCols,n.tbGrid,n.isReadOnly),a.querySelectorAll(`.symbol-btn`).forEach(e=>{e.onclick=()=>u?.insertText(e.dataset.tex)}),a.querySelectorAll(`.tb-cell`).forEach(e=>{e.oninput=()=>{n.tbGrid[`${e.dataset.r}:${e.dataset.c}`]=e.value}}),document.getElementById(`tb-resize`).onclick=()=>{a.querySelectorAll(`.tb-cell`).forEach(e=>{n.tbGrid[`${e.dataset.r}:${e.dataset.c}`]=e.value}),n.tbRows=Math.max(2,Math.min(8,Number(document.getElementById(`tb-rows`).value)||3)),n.tbCols=Math.max(2,Math.min(6,Number(document.getElementById(`tb-cols`).value)||3)),V()},document.getElementById(`tb-insert`).onclick=()=>{if(n.isReadOnly||!u)return;let e={};a.querySelectorAll(`.tb-cell`).forEach(t=>{e[`${t.dataset.r}:${t.dataset.c}`]=t.value,n.tbGrid[`${t.dataset.r}:${t.dataset.c}`]=t.value});let t=Ge(n.tbRows,n.tbCols,e);Z(u.insertTextWithPackage(`booktabs`,t)?`Inserted booktabs table (+ \\usepackage{booktabs})!`:`Inserted booktabs table!`)};else if(n.sidebarTab===`comments`){let t=_e(`comment-input`);i.innerHTML=`<span>${X(I(`tabComments`))}</span><span class="badge">${n.comments.length}</span>`;let r=n.files.find(e=>e.id===n.activeFileId)?.path||n.project.main_file;a.innerHTML=`
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${X(r)}:${n.cursor.line}</code></div>
          <textarea id="comment-input" rows="2" placeholder="${X(I(`commentPlaceholder`))}" required></textarea>
          <button type="submit" class="primary sm" style="justify-content:center">${X(I(`addComment`))}</button>
        </form>
        <div>
          ${n.comments.length===0?`<p style="color:var(--text-muted);font-size:12px">No review comments yet.</p>`:n.comments.map(e=>`
              <div class="comment-card ${e.resolved?`resolved`:``}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:12px;color:${X(e.author_color)}">${X(e.author_name)}</span>
                  <button class="ghost sm btn-jump-comment" data-file="${X(e.file_path)}" data-line="${e.line_number}" style="font-size:11px;padding:1px 5px">${X(e.file_path)}:${e.line_number}</button>
                </div>
                <div style="font-size:12.5px;white-space:pre-wrap">${X(e.body)}</div>
                <div style="display:flex;gap:5px;justify-content:flex-end">
                  <button class="sm btn-resolve-comment" data-id="${X(e.id)}" data-next="${!e.resolved}">${X(e.resolved?I(`reopen`):I(`resolve`))}</button>
                  <button class="sm danger btn-del-comment" data-id="${X(e.id)}">×</button>
                </div>
              </div>
            `).join(``)}
        </div>
      `,ge(t),document.getElementById(`comment-form`).onsubmit=async t=>{t.preventDefault();let i=document.getElementById(`comment-input`).value,a=i.trim();if(a)try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/comments`,{method:`POST`,body:{file_path:r,line_number:u?u.getCurrentLine():n.cursor.line,body:a}});n.comments.some(e=>e.id===t.comment.id)||n.comments.unshift(t.comment);let o=document.getElementById(`comment-input`);o?.value===i&&(o.value=``),z(),V()}catch(e){Z(e.message)}},a.querySelectorAll(`.btn-jump-comment`).forEach(e=>{e.onclick=()=>w(e.dataset.file,Number(e.dataset.line))}),a.querySelectorAll(`.btn-resolve-comment`).forEach(t=>{t.onclick=async()=>{try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:`PATCH`,body:{resolved:t.dataset.next===`true`}});n.comments=n.comments.map(e=>e.id===r.comment.id?r.comment:e),z(),V()}catch(e){Z(e.message)}}}),a.querySelectorAll(`.btn-del-comment`).forEach(t=>{t.onclick=async()=>{try{await Q(`/api/projects/${encodeURIComponent(e)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:`DELETE`}),n.comments=n.comments.filter(e=>e.id!==t.dataset.id),z(),V()}catch(e){Z(e.message)}}})}else if(n.sidebarTab===`chat`){let t=_e(`chat-input`);n.unreadChat=0,fe(),i.innerHTML=`<span>${X(I(`tabChat`))}</span><span class="badge">${n.chatMessages.length}</span>`,a.innerHTML=`
        <div class="chat-wrap">
          <div class="chat-feed" id="chat-feed">
            ${n.chatMessages.length===0?`<p style="color:var(--text-muted);font-size:12px">No messages yet. Say hi to your co-authors!</p>`:n.chatMessages.map(e=>`
                <div class="chat-bubble">
                  <div class="chat-meta">
                    <strong style="color:${X(e.author_color)}">${X(e.author_name)}</strong>
                    <span style="color:var(--text-dim)">${new Date(e.created_at).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`})}</span>
                  </div>
                  <div style="white-space:pre-wrap;word-break:break-word">${X(e.body)}</div>
                </div>
              `).join(``)}
          </div>
          <form id="chat-form" style="display:flex;gap:5px">
            <input type="text" id="chat-input" placeholder="${X(I(`chatPlaceholder`))}" style="flex:1;min-width:0;font-size:12px" required />
            <button type="submit" class="primary sm">Send</button>
          </form>
        </div>
      `,ge(t);let r=document.getElementById(`chat-feed`);r&&(r.scrollTop=r.scrollHeight),document.getElementById(`chat-form`).onsubmit=async t=>{t.preventDefault();let r=document.getElementById(`chat-input`),i=r.value.trim();if(i){r.value=``;try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/chat`,{method:`POST`,body:{body:i}});n.chatMessages.some(e=>e.id===t.message.id)||n.chatMessages.push(t.message),V()}catch(e){Z(e.message)}}}}else if(n.sidebarTab===`ai`){let t=n.proposals.filter(e=>e.status===`pending`).length;i.innerHTML=`
        <span>🤖 ${X(I(`tabAi`))}</span>
        <button id="btn-open-mcp-studio" class="sm">🔌 MCP Studio</button>
      `,document.getElementById(`btn-open-mcp-studio`).onclick=()=>we();let r=`
        <div class="subtabs four">
          <button class="ai-subtab ${n.aiSubTab===`proposals`?`active`:``}" data-sub="proposals">${X(I(`aiProposals`))}${t?` (${t})`:``}</button>
          <button class="ai-subtab ${n.aiSubTab===`copilot`?`active`:``}" data-sub="copilot">${X(I(`aiCopilot`))}</button>
          <button class="ai-subtab ${n.aiSubTab===`ocr`?`active`:``}" data-sub="ocr">📷 ${X(I(`aiOcr`))}</button>
          <button class="ai-subtab ${n.aiSubTab===`feed`?`active`:``}" data-sub="feed">${X(I(`mcpFeed`))}</button>
        </div>
      `;if(n.aiSubTab===`proposals`){let e=n.proposals.length-t,i=n.proposals.filter(e=>n.proposalFilter===`pending`?e.status===`pending`:n.proposalFilter!==`history`||e.status!==`pending`),o=n.proposals.length>0?`<div class="proposal-filters" role="tablist" aria-label="Filter proposals">
                 <button type="button" class="proposal-filter-btn ${n.proposalFilter===`all`?`active`:``}" data-filter="all">All (${n.proposals.length})</button>
                 <button type="button" class="proposal-filter-btn ${n.proposalFilter===`pending`?`active`:``}" data-filter="pending">Pending (${t})</button>
                 <button type="button" class="proposal-filter-btn ${n.proposalFilter===`history`?`active`:``}" data-filter="history">History (${e})</button>
               </div>`:``,s=n.proposals.length===0?`<div style="padding:12px;color:var(--text-muted);font-size:12px;background:var(--bg-elevated);border:1px dashed var(--border);border-radius:8px">
                 No AI proposals yet.<br/><br/>Connect an MCP agent (Claude Code, Cursor, Antigravity) using <strong>propose_edit</strong> or run a streaming Copilot task to review visual diffs safely before applying!
               </div>`:i.length===0?`<div style="padding:10px;color:var(--text-muted);font-size:12px;background:var(--bg-elevated);border:1px dashed var(--border);border-radius:8px">
                   No ${n.proposalFilter===`pending`?`pending proposals`:`resolved proposals yet`}.
                 </div>`:i.map(e=>`
              <div class="proposal-card ${X(e.status)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <strong style="font-size:12.2px">${X(e.title)}</strong>
                  <span class="badge ${e.status===`pending`?`accent`:e.status===`accepted`?``:`red`}">${X(e.status)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">${X(e.file_path)} · ${X(e.agent_name)}</div>
                ${e.rationale?`<div style="font-size:11.5px;color:var(--text-muted)">${X(e.rationale)}</div>`:``}
                ${e.status!==`pending`&&e.resolved_by?`<div class="proposal-resolution">${e.status===`accepted`?`Accepted`:`Rejected`} by ${X(e.resolved_by)}</div>`:``}
                <div style="display:flex;gap:5px;margin-top:3px">
                  <button class="sm primary btn-review-prop" data-id="${X(e.id)}" style="flex:1;justify-content:center">${X(I(`reviewDiff`))}</button>
                </div>
              </div>
            `).join(``);a.innerHTML=r+o+s,a.querySelectorAll(`.proposal-filter-btn`).forEach(e=>{e.onclick=()=>{n.proposalFilter=e.dataset.filter,V()}}),a.querySelectorAll(`.btn-review-prop`).forEach(e=>{e.onclick=()=>Ce(e.dataset.id)})}else if(n.aiSubTab===`copilot`){let t=n.files.find(e=>e.id===n.activeFileId)?.path||n.project.main_file,i=u?.getSelectionInfo()||null,o=n.aiModels.length>0?`<div class="ai-model-chips" id="ai-model-chips">
                 ${n.aiModels.slice(0,12).map(e=>`<button type="button" class="ai-model-chip ${n.aiModel===e?`active`:``}" data-model="${X(e)}">${X(e)}</button>`).join(``)}
               </div>`:``;a.innerHTML=`
          ${r}
          <div style="display:flex;flex-direction:column;gap:8px">
            <button id="btn-copy-ai-ctx" class="sm" style="justify-content:center">📋 ${X(I(`copyAiContext`))} (No Key Needed)</button>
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
            <input type="text" id="ai-base-url" value="${X(n.aiBaseUrl)}" placeholder="Base URL (e.g. http://localhost:11434/v1)" style="font-size:11.5px;padding:5px 7px" />
            <input type="text" id="ai-model" list="ai-models-datalist" value="${X(n.aiModel)}" placeholder="Model (e.g. qwen3-coder:latest)" style="font-size:11.5px;padding:5px 7px" />
            <datalist id="ai-models-datalist">
              ${n.aiModels.map(e=>`<option value="${X(e)}"></option>`).join(``)}
            </datalist>
            ${o}
            <input type="password" id="ai-key" value="${X(n.aiApiKey)}" autocomplete="off" placeholder="API Key (session-only; optional for Ollama)" style="font-size:11.5px;padding:5px 7px;background:var(--bg-input);border:1px solid var(--border);border-radius:7px" />
            <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;align-items:center;gap:4px">
              <span>Target: <code>${X(t)}</code></span>
              <span id="ai-selection-badge" class="badge accent" style="font-size:10px;padding:0 5px;display:${i?`inline-flex`:`none`}">${i?`🎯 L${i.startLine}–${i.endLine}`:``}</span>
            </div>
            <div class="ai-action-grid">
              <button class="ai-run-task" data-task="fix_errors" ${n.aiBusy||n.isReadOnly?`disabled`:``}>🪄 Fix Errors</button>
              <button class="ai-run-task" data-task="polish" ${n.aiBusy||n.isReadOnly?`disabled`:``}>✍️ Polish${i?` Sel`:``}</button>
              <button class="ai-run-task" data-task="translate_en" ${n.aiBusy||n.isReadOnly?`disabled`:``}>🌐 To English</button>
              <button class="ai-run-task" data-task="translate_vi" ${n.aiBusy||n.isReadOnly?`disabled`:``}>🇻🇳 Sang Việt</button>
              <button class="ai-run-task" data-task="peer_review" ${n.aiBusy?`disabled`:``}>🔎 Peer Review</button>
              <button class="ai-run-task" data-task="formula" ${n.aiBusy?`disabled`:``}>🧮 Formula</button>
            </div>
            <textarea id="ai-custom-inst" rows="2" placeholder="Describe a formula, rewrite instruction, or question…" style="font-size:12px">${X(n.aiCustomInst)}</textarea>
            <button id="btn-ai-custom" class="primary sm" style="justify-content:center" ${n.aiBusy?`disabled`:``}>${n.aiBusy?`⚡ Streaming…`:`✨ Stream AI Assist`}</button>
            <div id="ai-stream-slot">
              ${n.aiBusy?`<div class="ai-stream-box" id="ai-stream-live">${X(n.aiStreamText||(n.aiThinkingText?`🧠 Thinking… ${n.aiThinkingText.slice(-160)}`:`Connecting to AI stream…`))}</div>`:n.aiLastReply?`<div style="display:flex;flex-direction:column;gap:5px">
                         <pre class="code-block-copy" style="max-height:180px;white-space:pre-wrap">${X(n.aiLastReply)}</pre>
                         <button id="btn-insert-ai-reply" class="sm primary" style="justify-content:center" ${n.isReadOnly?`disabled`:``}>Insert at Cursor</button>
                       </div>`:``}
            </div>
          </div>
        `;let s=document.getElementById(`ai-base-url`),c=document.getElementById(`ai-model`),l=document.getElementById(`ai-key`),d=document.getElementById(`ai-custom-inst`);s.oninput=()=>{n.aiBaseUrl=s.value.trim(),localStorage.setItem(`rustlatex.ai.baseUrl`,n.aiBaseUrl)},c.oninput=()=>{n.aiModel=c.value.trim(),localStorage.setItem(`rustlatex.ai.model`,n.aiModel)},l.oninput=()=>{n.aiApiKey=l.value},d.oninput=()=>{n.aiCustomInst=d.value},a.querySelectorAll(`.ai-model-chip`).forEach(e=>{e.onclick=()=>{let t=e.dataset.model||``;n.aiModel=t,c.value=t,localStorage.setItem(`rustlatex.ai.model`,t),a.querySelectorAll(`.ai-model-chip`).forEach(e=>{e.classList.toggle(`active`,e.dataset.model===t)})}}),document.getElementById(`btn-copy-ai-ctx`).onclick=async()=>{try{let n=await Q(`/api/projects/${encodeURIComponent(e)}/ai/context?file_path=${encodeURIComponent(t)}`);await navigator.clipboard?.writeText(n.bundle),Z(`Copied structured AI Context Bundle to clipboard!`)}catch(e){Z(e.message)}},document.getElementById(`btn-detect-models`).onclick=async()=>{let t=s.value.trim(),r=l.value.trim();n.aiBaseUrl=t,n.aiModel=c.value.trim(),n.aiApiKey=l.value,localStorage.setItem(`rustlatex.ai.baseUrl`,t),localStorage.setItem(`rustlatex.ai.model`,n.aiModel);try{let i=await Q(`/api/projects/${encodeURIComponent(e)}/ai/models`,{method:`POST`,body:{base_url:t,api_key:r}});n.aiModels=i.models||[],Z(`Detected ${n.aiModels.length} model(s) from provider`),V()}catch(e){Z(e.message,4500)}},a.querySelectorAll(`.ai-preset`).forEach(e=>{e.onclick=()=>{n.aiBaseUrl=e.dataset.url,n.aiModel=e.dataset.model,s.value=n.aiBaseUrl,c.value=n.aiModel,localStorage.setItem(`rustlatex.ai.baseUrl`,n.aiBaseUrl),localStorage.setItem(`rustlatex.ai.model`,n.aiModel)}});let f=async r=>{let i=s.value.trim(),a=c.value.trim(),o=l.value.trim(),f=d.value.trim(),p=u?.getSelectionInfo()||null;n.aiBaseUrl=i,n.aiModel=a,n.aiApiKey=l.value,n.aiCustomInst=d.value,localStorage.setItem(`rustlatex.ai.baseUrl`,i),localStorage.setItem(`rustlatex.ai.model`,a),n.aiBusy=!0,n.aiStreamText=``,n.aiThinkingText=``,V();try{let s=r===`custom`&&p&&f&&!n.isReadOnly?`selection_rewrite`:r,c=await fetch(`/api/projects/${encodeURIComponent(e)}/ai/stream`,{method:`POST`,credentials:`same-origin`,headers:{"Content-Type":`application/json`},body:JSON.stringify({base_url:i,api_key:o,model:a,task:s,file_path:t,instruction:f,submit_as_proposal:!n.isReadOnly,selected_text:p?.text||null,selection_start_line:p?.startLine||null,selection_end_line:p?.endLine||null})});if(!c.ok){let e=await c.json().catch(()=>({}));throw Error(e.message||`Stream failed (${c.status})`)}let l=c.body.getReader(),u=new TextDecoder,d=``,m=null,h=``,g=e=>{let t=e.trim();if(!t.startsWith(`data:`))return;let r=t.slice(5).trim();if(!r)return;let i;try{i=JSON.parse(r)}catch{return}if(i.error)throw Error(i.error);if(i.thinking&&(n.aiThinkingText+=i.thinking,!n.aiStreamText)){let e=document.getElementById(`ai-stream-live`);e&&(e.textContent=`🧠 Thinking… ${n.aiThinkingText.slice(-160)}`,e.scrollTop=e.scrollHeight)}if(i.delta){n.aiStreamText+=i.delta;let e=document.getElementById(`ai-stream-live`);e&&(e.textContent=n.aiStreamText,e.scrollTop=e.scrollHeight)}i.done&&(h=i.reply||n.aiStreamText,m=i.proposal||null)};for(;;){let{value:e,done:t}=await l.read();if(t){d+=u.decode(),d.trim()&&g(d);break}d+=u.decode(e,{stream:!0});let n;for(;(n=d.indexOf(`
`))>=0;){let e=d.slice(0,n);d=d.slice(n+1),g(e)}}n.aiLastReply=h||n.aiStreamText,m?(n.proposals.some(e=>e.id===m.id)||n.proposals.unshift(m),B(),Ce(m.id)):Z(`AI streaming reply ready!`)}catch(e){Z(e.message,4500)}finally{n.aiBusy=!1,V()}};a.querySelectorAll(`.ai-run-task`).forEach(e=>{e.onclick=()=>f(e.dataset.task)}),document.getElementById(`btn-ai-custom`).onclick=()=>f(`custom`);let p=document.getElementById(`btn-insert-ai-reply`);p&&(p.onclick=()=>{n.isReadOnly||(u?.insertText(n.aiLastReply),Z(`Inserted AI output at cursor`))})}else if(n.aiSubTab===`ocr`){let t=n.ocrResult&&n.ocrMode===`equation`?he(n.ocrResult):``,i=t?Pe(t,!0,Ne(n.filesContentMap)):``,o=n.aiModels.length>0?`<div class="ai-model-chips" id="ocr-model-chips">
                 ${n.aiModels.slice(0,12).map(e=>`<button type="button" class="ai-model-chip ocr-model-chip ${n.aiVisionModel===e?`active`:``}" data-model="${X(e)}">${X(e)}</button>`).join(``)}
               </div>`:``;a.innerHTML=`
          ${r}
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="font-size:11.5px;color:var(--text-muted)">Convert screenshots of handwritten math, equations, or tables to LaTeX via any Vision LLM (Ollama Qwen3-VL / GPT-5 / Gemini).</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
              <span style="font-size:10.5px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${X(n.aiBaseUrl)}">Provider: <code>${X(n.aiBaseUrl)}</code></span>
              <button id="btn-ocr-detect-models" class="ghost sm" style="padding:1px 6px;font-size:10.5px;flex-shrink:0">🔍 Models</button>
            </div>
            <input type="text" id="ocr-model" list="ocr-models-datalist" value="${X(n.aiVisionModel)}" placeholder="Vision model (e.g. qwen3-vl:latest, qwen3-vl:2b, gpt-5-mini)" style="font-size:11.5px;padding:5px 7px" />
            <datalist id="ocr-models-datalist">
              ${n.aiModels.map(e=>`<option value="${X(e)}"></option>`).join(``)}
            </datalist>
            ${o}
            <div style="display:flex;gap:4px">
              <button class="sm ocr-mode-btn ${n.ocrMode===`equation`?`primary`:``}" data-mode="equation" style="flex:1;justify-content:center">∑ Equation</button>
              <button class="sm ocr-mode-btn ${n.ocrMode===`table`?`primary`:``}" data-mode="table" style="flex:1;justify-content:center">⊞ Table</button>
              <button class="sm ocr-mode-btn ${n.ocrMode===`document`?`primary`:``}" data-mode="document" style="flex:1;justify-content:center">📄 Page</button>
            </div>
            <div id="ocr-dropzone" class="ocr-dropzone" tabindex="0">
              <input type="file" id="ocr-file-input" accept="image/*" style="display:none" />
              ${n.ocrImageUrl?`<img src="${n.ocrImageUrl}" class="ocr-preview-img" alt="OCR preview" />
                     <div style="margin-top:6px;font-size:11px">Click or paste (Ctrl+V) to replace image</div>`:`📷 Click to choose an image,<br/>drop here, or press <strong>Ctrl+V</strong> to paste a screenshot`}
            </div>
            <button id="btn-run-ocr" class="primary sm" style="justify-content:center" ${n.ocrBusy||!n.ocrImageUrl?`disabled`:``}>${n.ocrBusy?`⏳ Transcribing…`:`✨ Convert Image → LaTeX`}</button>
            ${i?`<div class="ocr-katex-box">${i}</div>`:``}
            ${n.ocrResult?`<pre class="code-block-copy" style="max-height:140px;white-space:pre-wrap">${X(n.ocrResult)}</pre>
                   <button id="btn-insert-ocr" class="primary sm" style="justify-content:center" ${n.isReadOnly?`disabled`:``}>Insert LaTeX at Cursor</button>`:``}
          </div>
        `;let s=document.getElementById(`ocr-model`);s.oninput=()=>{n.aiVisionModel=s.value.trim(),localStorage.setItem(`rustlatex.ai.visionModel`,n.aiVisionModel)},a.querySelectorAll(`.ocr-model-chip`).forEach(e=>{e.onclick=()=>{let t=e.dataset.model||``;n.aiVisionModel=t,s.value=t,localStorage.setItem(`rustlatex.ai.visionModel`,t),a.querySelectorAll(`.ocr-model-chip`).forEach(e=>{e.classList.toggle(`active`,e.dataset.model===t)})}}),document.getElementById(`btn-ocr-detect-models`).onclick=async()=>{n.aiVisionModel=s.value.trim(),localStorage.setItem(`rustlatex.ai.visionModel`,n.aiVisionModel);try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/ai/models`,{method:`POST`,body:{base_url:n.aiBaseUrl,api_key:n.aiApiKey.trim()}});n.aiModels=t.models||[],Z(`Detected ${n.aiModels.length} model(s) from provider`),V()}catch(e){Z(e.message,4500)}};let c=e=>{if(!e||!e.type.startsWith(`image/`))return;let t=new FileReader;t.onload=()=>{n.ocrImageUrl=String(t.result||``),n.ocrResult=``,V()},t.readAsDataURL(e)},l=document.getElementById(`ocr-dropzone`),d=document.getElementById(`ocr-file-input`);l.onclick=()=>d.click(),d.onchange=()=>c(d.files?.[0]),l.ondragover=e=>{e.preventDefault(),l.classList.add(`active`)},l.ondragleave=()=>l.classList.remove(`active`),l.ondrop=e=>{e.preventDefault(),l.classList.remove(`active`),c(e.dataTransfer?.files?.[0])},l.onpaste=e=>{let t=Array.from(e.clipboardData?.items||[]).find(e=>e.type.startsWith(`image/`));t&&(e.preventDefault(),c(t.getAsFile()))},a.querySelectorAll(`.ocr-mode-btn`).forEach(e=>{e.onclick=()=>{n.ocrMode=e.dataset.mode,V()}}),document.getElementById(`btn-run-ocr`).onclick=async()=>{let t=s.value.trim();n.aiVisionModel=t,localStorage.setItem(`rustlatex.ai.visionModel`,t),n.ocrBusy=!0,V();try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/ai/ocr`,{method:`POST`,body:{base_url:n.aiBaseUrl,api_key:n.aiApiKey.trim(),model:t,image_data_url:n.ocrImageUrl,mode:n.ocrMode}});n.ocrResult=r.latex||``,Z(`Image transcribed to LaTeX!`)}catch(e){Z(e.message,4500)}finally{n.ocrBusy=!1,V()}};let f=document.getElementById(`btn-insert-ocr`);f&&(f.onclick=()=>{n.isReadOnly||(u?.insertText(n.ocrResult),Z(`Inserted OCR LaTeX at cursor!`))})}else a.innerHTML=r+(n.mcpAudit.length===0?`<p style="color:var(--text-muted);font-size:12px">No MCP tool calls yet. Open <strong>MCP Studio</strong> to generate an agent key and inspect live tools.</p>`:n.mcpAudit.map(e=>`
              <div class="audit-row">
                <div style="display:flex;justify-content:space-between;gap:4px">
                  <strong style="color:var(--accent)">${X(e.tool_or_uri)}</strong>
                  <span class="badge ${e.status===`ok`?`accent`:`red`}" style="font-size:10px;padding:0 5px">${X(e.status)} · ${e.duration_ms}ms</span>
                </div>
                <div style="color:var(--text-muted)">${X(e.summary)}</div>
                <div style="font-size:10.5px;color:var(--text-dim)">${X(e.actor_name)} · ${X(e.method)}</div>
              </div>
            `).join(``));a.querySelectorAll(`.ai-subtab`).forEach(e=>{e.onclick=()=>{n.aiSubTab=e.dataset.sub,V()}})}}}function ve(){if(n.sidebarTab!==`files`)return;let e=new Map,t=new Map;for(let r of n.onlinePeers){if(!r.active_file_id||r.member_id===n.me.id)continue;t.has(r.active_file_id)||t.set(r.active_file_id,new Set);let i=t.get(r.active_file_id);i.has(r.member_id)||(i.add(r.member_id),e.has(r.active_file_id)||e.set(r.active_file_id,[]),e.get(r.active_file_id).push(r))}document.querySelectorAll(`#sidebar-content .file-peer-dots`).forEach(t=>{let n=t.dataset.fileId,r=e.get(n)||[];r.length===0?(t.innerHTML=``,t.removeAttribute(`title`)):(t.title=`Editing: ${r.map(e=>e.display_name).join(`, `)}`,t.innerHTML=r.slice(0,4).map(e=>`<span class="file-peer-dot" style="background:${X(e.color)}" data-member-id="${X(e.member_id)}"></span>`).join(``)+(r.length>4?`<span class="file-peer-more">+${r.length-4}</span>`:``))})}function ye(){let e=document.getElementById(`avatar-stack`);if(!e)return;let t=new Map;for(let e of n.onlinePeers)t.set(e.member_id,e);e.innerHTML=Array.from(t.values()).map(e=>{let t=(e.display_name||`?`).split(/\s+/).map(e=>e[0]).join(``).slice(0,2).toUpperCase(),r=n.files.find(t=>t.id===e.active_file_id)?.path||``;return`<div class="avatar-pill" data-member-id="${X(e.member_id)}" data-color="${X(e.color)}" data-file-id="${X(e.active_file_id||``)}" data-file-path="${X(r)}" style="background:${X(e.color)}" title="${X(e.display_name)}${r?` — editing ${X(r)}`:``}">${X(t)}</div>`}).join(``),e.querySelectorAll(`.avatar-pill`).forEach(e=>{e.onclick=()=>{e.dataset.fileId&&C(e.dataset.fileId)}})}function H(){let e=document.getElementById(`modal-root`);e&&(e.innerHTML=``)}function U(e,t,n=!1){let r=document.getElementById(`modal-root`);r.innerHTML=`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${n?`wide`:``}">
          <div class="modal-header">
            <span>${X(e)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${t}</div>
        </div>
      </div>
    `,document.getElementById(`modal-close`).onclick=H,document.getElementById(`modal-backdrop`).onclick=e=>{e.target.id===`modal-backdrop`&&H()}}async function be(){try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/members`);if(n.members=t.members||[],n.me.role===`owner`){let t=await Q(`/api/projects/${encodeURIComponent(e)}/invites`);n.invites=t.invites||[]}}catch(e){Z(e.message);return}let t=n.me.role===`owner`,r=n.members.map(e=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${X(e.color)}">${X((e.display_name||`?`)[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${X(e.display_name)} ${e.id===n.me.id?`(You)`:``}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${X(e.role)} ${e.revoked_at?`· Revoked`:``}</div>
          </div>
        </div>
        ${t&&e.role!==`owner`&&!e.revoked_at?`<button class="danger sm btn-revoke-member" data-id="${X(e.id)}">${X(I(`revoke`))}</button>`:e.revoked_at?`<span class="badge red">Revoked</span>`:`<span class="badge accent">${X(e.role)}</span>`}
      </div>
    `).join(``),i=t?`
      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>${X(I(`createInvite`))}</strong>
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
          <button type="submit" class="primary sm">${X(I(`createInvite`))}</button>
        </form>
        <div id="new-invite-link-box"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${X(I(`activeInvites`))}</strong>
        ${n.invites.length===0?`<span style="color:var(--text-muted);font-size:12px">No invite links created yet.</span>`:n.invites.map(e=>`
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12.2px">
                <div>
                  <strong>${X(e.label||`Invite`)}</strong>
                  <div style="color:var(--text-muted);font-size:11.5px">Used ${e.use_count}${e.max_uses?`/${e.max_uses}`:``} · Expires ${new Date(e.expires_at).toLocaleString()}</div>
                </div>
                ${e.revoked_at?`<span class="badge red">Deactivated</span>`:`<button class="danger sm btn-revoke-invite" data-id="${X(e.id)}">${X(I(`revoke`))}</button>`}
              </div>
            `).join(``)}
      </div>
    `:``;U(I(`share`),`
      ${i}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${X(I(`members`))} (${n.members.filter(e=>!e.revoked_at).length})</strong>
        ${r}
      </div>
    `);let a=document.getElementById(`invite-create-form`);a&&(a.onsubmit=async t=>{t.preventDefault();let n=document.getElementById(`inv-label`).value.trim(),r=document.getElementById(`inv-role`)?.value||`editor`,i=Number(document.getElementById(`inv-exp`).value),a=document.getElementById(`inv-max`).value.trim(),o=a?Number(a):null;try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/invites`,{method:`POST`,body:{label:n,role:r,expires_in_seconds:i,max_uses:o}}),a=`${window.location.origin}${t.invite_path}`,s=document.getElementById(`new-invite-link-box`);s.innerHTML=`
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${X(a)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${X(I(`copyLink`))}</button>
            </div>
          `,document.getElementById(`btn-copy-inv`).onclick=()=>{navigator.clipboard?.writeText(a),Z(I(`copied`))}}catch(e){Z(e.message)}}),document.querySelectorAll(`.btn-revoke-invite`).forEach(t=>{t.onclick=async()=>{try{await Q(`/api/projects/${encodeURIComponent(e)}/invites/${encodeURIComponent(t.dataset.id)}`,{method:`DELETE`}),Z(`Invite link deactivated`),be()}catch(e){Z(e.message)}}}),document.querySelectorAll(`.btn-revoke-member`).forEach(t=>{t.onclick=async()=>{if(confirm(`Revoke this member immediately? Their live connection will close.`))try{await Q(`/api/projects/${encodeURIComponent(e)}/members/${encodeURIComponent(t.dataset.id)}`,{method:`DELETE`}),Z(`Member revoked & disconnected`),be()}catch(e){Z(e.message)}}})}async function xe(t=null,r=``){try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/snapshots`);n.snapshots=t.snapshots||[]}catch(e){Z(e.message);return}let i=t||null,a=r||``,o=[`<option value="">${X(I(`currentWorkspace`))}</option>`,...n.snapshots.map(e=>`<option value="${X(e.id)}" ${a===e.id?`selected`:``}>${X(e.label)} (rev #${e.revision})</option>`)].join(``);U(`${I(`history`)} & Diff`,`
      ${n.isReadOnly?`<div class="badge" id="snap-readonly-notice">${X(I(`readOnlyHistory`))}</div>`:`<form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${X(I(`snapshotLabelPlaceholder`))}" style="flex:1" />
        <button type="submit" class="primary sm">${X(I(`createSnapshot`))}</button>
      </form>`}
      <div style="display:grid;grid-template-columns:250px 1fr;gap:14px;min-height:340px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${n.snapshots.length===0?`<p id="snap-empty-state" style="color:var(--text-muted);font-size:12.5px">${X(I(`noSnapshots`))}</p>`:n.snapshots.map(e=>`
            <div class="bib-card snap-item" data-id="${X(e.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${X(e.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${e.revision} · ${e.file_count} files · ${X(e.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(e.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button type="button" class="sm btn-snap-diff" data-id="${X(e.id)}">Diff</button>
                ${n.isReadOnly?``:`<button type="button" class="sm danger btn-snap-restore" data-id="${X(e.id)}">${X(I(`restore`))}</button>`}
              </div>
            </div>
          `).join(``)}
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;min-width:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <label for="snap-compare-target" style="font-size:12px;color:var(--text-muted);white-space:nowrap">${X(I(`compareAgainst`))}:</label>
            <select id="snap-compare-target" style="flex:1;min-width:180px">
              ${o}
            </select>
          </div>
          <div id="snap-diff-pane" style="overflow-y:auto;max-height:50vh;display:flex;flex-direction:column;gap:10px">
            <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace or another snapshot.</p>
          </div>
        </div>
      </div>
    `,!0);let s=document.getElementById(`snap-compare-target`);async function c(t){if(!t)return;i=t,document.querySelectorAll(`.snap-item`).forEach(e=>{e.classList.toggle(`active`,e.dataset.id===t)});let n=document.getElementById(`snap-diff-pane`);if(n){n.innerHTML=`<p style="color:var(--text-muted)">Computing diff…</p>`;try{let r=s?s.value:``;r||await k();let i=r?`?compare_to=${encodeURIComponent(r)}`:``,a=await Q(`/api/projects/${encodeURIComponent(e)}/snapshots/${encodeURIComponent(t)}/diff${i}`),o=(a.files||[]).reduce((e,t)=>e+(t.additions||0),0),c=(a.files||[]).reduce((e,t)=>e+(t.deletions||0),0),l=`
          <div class="diff-summary-bar" id="snap-diff-summary">
            <span><strong>${X(a.base?.label||`Snapshot`)}</strong> (rev #${a.base?.revision??`?`}) → <strong>${X(a.target_label||I(`currentWorkspace`))}</strong></span>
            <span>${(a.files||[]).length} file(s) · <span style="color:var(--accent)">+${o}</span> <span style="color:var(--red)">-${c}</span></span>
          </div>
        `;if(!a.files||a.files.length===0){n.innerHTML=`${l}<div class="badge accent">${X(I(`noChanges`))}</div>`;return}n.innerHTML=l+a.files.map(e=>`
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${X(e.path)} (${X(e.status)})</span>
                <span><span style="color:var(--accent)">+${e.additions}</span> <span style="color:var(--red)">-${e.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${e.status===`binary_changed`||e.lines.length===0&&(e.status===`added`||e.status===`deleted`)&&e.additions===0&&e.deletions===0?`<div style="padding:8px 10px;color:var(--text-muted);font-style:italic">${X(e.status===`binary_changed`?I(`binaryChanged`):I(`emptyFile`))}</div>`:e.lines.map(e=>`
                  <div class="diff-line ${X(e.tag)}">
                    <span style="color:var(--text-dim)">${e.old_line??``}</span>
                    <span style="color:var(--text-dim)">${e.new_line??``}</span>
                    <span>${e.tag===`insert`?`+`:e.tag===`delete`?`-`:` `}</span>
                    <span>${X(e.text)}</span>
                  </div>
                `).join(``)}
              </div>
            </div>
          `).join(``)}catch(e){n.innerHTML=`<p style="color:var(--red)">${X(e.message)}</p>`}}}s&&(s.onchange=()=>{a=s.value,i&&c(i)});let l=document.getElementById(`snap-create-form`);l&&(l.onsubmit=async t=>{t.preventDefault();let r=document.getElementById(`snap-label`).value.trim();try{await k();let t=await Q(`/api/projects/${encodeURIComponent(e)}/snapshots`,{method:`POST`,body:{label:r}});t?.snapshot&&!n.snapshots.some(e=>e.id===t.snapshot.id)&&n.snapshots.unshift(t.snapshot),Z(`Snapshot saved!`),xe(i,a)}catch(e){Z(e.message)}}),document.querySelectorAll(`.snap-item`).forEach(e=>{e.onclick=t=>{t.target.closest(`button`)||c(e.dataset.id)}}),document.querySelectorAll(`.btn-snap-diff`).forEach(e=>{e.onclick=()=>c(e.dataset.id)}),document.querySelectorAll(`.btn-snap-restore`).forEach(t=>{t.onclick=async()=>{if(confirm(`Restore all project files to this snapshot?`))try{let n=await Q(`/api/projects/${encodeURIComponent(e)}/snapshots/${encodeURIComponent(t.dataset.id)}/restore`,{method:`POST`}),r=Number(n?.revision||0);r&&(O=r),H(),await j(!0),Z(`Project restored to snapshot!`)}catch(e){Z(e.message)}}}),i&&n.snapshots.some(e=>e.id===i)&&c(i)}function Se(){U(I(`addBibEntry`),`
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
    `),document.getElementById(`bib-add-form`).onsubmit=async t=>{t.preventDefault();let r=Ke({type:document.getElementById(`bib-type`).value,key:document.getElementById(`bib-key`).value.trim(),author:document.getElementById(`bib-author`).value.trim(),title:document.getElementById(`bib-title`).value.trim(),venue:document.getElementById(`bib-venue`).value.trim(),year:document.getElementById(`bib-year`).value.trim()}),i=n.files.find(e=>e.path.toLowerCase().endsWith(`.bib`)),a=i?i.path:`references.bib`,o=n.filesContentMap[a]||``;try{await Q(`/api/projects/${encodeURIComponent(e)}/files`,{method:`POST`,body:{path:a,content:o+r}}),H(),await j(),V(),Z(`Added citation to ${a}`)}catch(e){Z(e.message)}}}async function Ce(t){try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/proposals/${encodeURIComponent(t)}/diff`),i=r.proposal,a=r.is_stale?`Workspace changed since rev ${i.base_revision} (now rev ${r.current_revision}). Reject or request a fresh proposal before applying.`:``;U(`🤖 AI Proposal: ${i.title}`,`
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <code style="color:var(--accent)">${X(i.file_path)}</code>
            <span class="badge" style="margin-left:6px">${X(i.agent_name)}</span>
            <span class="badge ${i.status===`pending`?`accent`:i.status===`accepted`?``:`red`}" style="margin-left:4px">${X(i.status)}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:12px">
            <span style="color:var(--accent)">+${r.additions}</span>
            <span style="color:var(--red);margin-left:6px">-${r.deletions}</span>
          </div>
        </div>
        <div id="prop-stale-banner" class="proposal-stale-banner" style="${a?``:`display:none`}">${X(a)}</div>
        ${i.rationale?`<div style="font-size:12.5px;color:var(--text-muted);background:var(--bg-panel);padding:8px 10px;border-radius:7px">${X(i.rationale)}</div>`:``}
        <div class="diff-file">
          <div class="diff-lines" style="max-height:46vh">
            ${(r.lines||[]).map(e=>`
              <div class="diff-line ${X(e.tag)}">
                <span style="color:var(--text-dim)">${e.old_line??``}</span>
                <span style="color:var(--text-dim)">${e.new_line??``}</span>
                <span>${e.tag===`insert`?`+`:e.tag===`delete`?`-`:` `}</span>
                <span>${X(e.text)}</span>
              </div>
            `).join(``)}
          </div>
        </div>
        ${i.status===`pending`&&!n.isReadOnly?`<div style="display:flex;justify-content:flex-end;gap:8px">
                 <button id="btn-prop-reject" class="danger">${X(I(`rejectProposal`))}</button>
                 <button id="btn-prop-accept" class="primary">✅ ${X(I(`acceptApply`))}</button>
               </div>`:``}
      `,!0),setTimeout(()=>{document.querySelector(`#modal-body .diff-line.insert, #modal-body .diff-line.delete`)?.scrollIntoView({block:`center`})},20);let o=document.getElementById(`btn-prop-accept`);o&&(o.onclick=async()=>{try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/proposals/${encodeURIComponent(t)}/accept`,{method:`POST`});n.proposals=n.proposals.map(e=>e.id===r.proposal.id?r.proposal:e),B(),H(),await j(!0),V(),Z(`Accepted AI edit (snapshot saved automatically)!`)}catch(e){let t=document.getElementById(`prop-stale-banner`);t&&/Workspace changed|already resolved/i.test(e.message||``)&&(t.textContent=e.message,t.style.display=``),Z(e.message)}});let s=document.getElementById(`btn-prop-reject`);s&&(s.onclick=async()=>{try{let r=await Q(`/api/projects/${encodeURIComponent(e)}/proposals/${encodeURIComponent(t)}/reject`,{method:`POST`});n.proposals=n.proposals.map(e=>e.id===r.proposal.id?r.proposal:e),B(),H(),V(),Z(`Rejected AI proposal`)}catch(e){Z(e.message)}})}catch(e){Z(e.message)}}async function we(t=null){let r=typeof t==`string`&&t.length>0?t:null,i={git_available:!1,commit_count:1,clone_hint:``};try{let[t,r]=await Promise.all([Q(`/api/projects/${encodeURIComponent(e)}/git/status`),Q(`/api/projects/${encodeURIComponent(e)}/mcp/tokens`)]);i=t,n.mcpTokens=r.tokens||[]}catch{}let a=`${window.location.origin}/api/projects/${e}/mcp`,o=r||`<CREATE_AGENT_KEY_ABOVE>`,s={http:JSON.stringify({mcpServers:{rustlatex:{url:a,headers:{Authorization:`Bearer ${o}`}}}},null,2),claudeCode:`claude mcp add --transport http rustlatex "${a}" --header "Authorization: Bearer ${o}"`,stdio:JSON.stringify({mcpServers:{rustlatex:{command:`rustlatex`,args:[`--mcp-stdio`,`--url`,a,`--token`,o]}}},null,2)},c=n.mcpTokens.length===0?`<div style="font-size:12px;color:var(--text-muted)">No scoped agent keys created yet.</div>`:n.mcpTokens.map(e=>`
          <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12px">
            <div>
              <strong>${X(e.label)}</strong>
              <span class="badge ${e.scope===`write`?`accent`:``}" style="margin-left:5px">${X(e.scope)}</span>
              <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${X(e.token_prefix)}… ${e.last_used_at?`· used ${new Date(e.last_used_at).toLocaleTimeString()}`:``}</div>
            </div>
            ${e.revoked_at?`<span class="badge red">Revoked</span>`:n.isReadOnly?``:`<button class="danger sm btn-revoke-mcp-tok" data-id="${X(e.id)}">${X(I(`revoke`))}</button>`}
          </div>
        `).join(``);U(`🔌 MCP Studio (MCP 2026-07-28 · Tasks · 18 Tools · 6 Resources · 7 Prompts · SSE) & Git`,`
      <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>🔑 Scoped MCP Agent Keys</strong>
          <button id="btn-inspect-mcp" class="sm primary">🧪 ${X(I(`inspectMcp`))}</button>
        </div>
        ${n.isReadOnly?``:`<form id="mcp-token-form" style="display:flex;gap:6px;flex-wrap:wrap">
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
                 <button type="submit" class="primary sm">${X(I(`createMcpKey`))}</button>
               </form>`}
        ${r?`<div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
                 <input type="text" id="new-mcp-secret" value="${X(r)}" readonly style="flex:1;font-family:var(--font-mono);font-size:11.5px" />
                 <button id="btn-copy-secret" class="primary sm">Copy Key</button>
               </div>`:``}
        <div style="display:flex;flex-direction:column;gap:5px">${c}</div>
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
        <pre id="mcp-cfg-code" class="code-block-copy">${X(s.http)}</pre>
        <div style="display:flex;justify-content:flex-end">
          <button id="btn-copy-mcp-cfg" class="sm">Copy Config</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>🔀 Native Git Repository Bundle (${i.commit_count} commits from Snapshot history)</strong>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button id="btn-dl-git-bundle" class="primary sm" ${i.git_available?``:`disabled`}>⬇ Download .bundle Repo</button>
          <span class="badge">${i.git_available?X(i.git_version):`git CLI not found`}</span>
        </div>
        ${i.clone_hint?`<pre class="code-block-copy">${X(i.clone_hint)}</pre>`:``}
      </div>
    `,!0);let l=document.getElementById(`mcp-token-form`);l&&(l.onsubmit=async t=>{t.preventDefault();let n=document.getElementById(`mcp-tok-label`).value.trim(),r=document.getElementById(`mcp-tok-scope`).value,i=document.getElementById(`mcp-tok-exp`).value;try{let t=await Q(`/api/projects/${encodeURIComponent(e)}/mcp/tokens`,{method:`POST`,body:{label:n,scope:r,expires_in_seconds:i?Number(i):null}});Z(`Created MCP agent key for ${t.token.label}`),we(t.secret)}catch(e){Z(e.message)}});let u=document.getElementById(`btn-copy-secret`);u&&(u.onclick=()=>{navigator.clipboard?.writeText(r),Z(`Copied MCP agent key!`)}),document.querySelectorAll(`.btn-revoke-mcp-tok`).forEach(t=>{t.onclick=async()=>{try{await Q(`/api/projects/${encodeURIComponent(e)}/mcp/tokens/${encodeURIComponent(t.dataset.id)}`,{method:`DELETE`}),Z(`MCP key revoked`),we()}catch(e){Z(e.message)}}});let d=`http`;document.querySelectorAll(`.mcp-cfg-tab`).forEach(e=>{e.onclick=()=>{d=e.dataset.cfg,document.querySelectorAll(`.mcp-cfg-tab`).forEach(e=>e.classList.remove(`active`)),e.classList.add(`active`),document.getElementById(`mcp-cfg-code`).textContent=s[d]}}),document.getElementById(`btn-copy-mcp-cfg`).onclick=()=>{navigator.clipboard?.writeText(s[d]),Z(`Copied MCP config!`)},document.getElementById(`btn-inspect-mcp`).onclick=async()=>{let t=document.getElementById(`mcp-inspect-result`);t.innerHTML=`<span style="font-size:12px;color:var(--text-muted)">Probing live MCP 2026-07-28 server via server/discover…</span>`;try{let n={"io.modelcontextprotocol/protocolVersion":`2026-07-28`,"io.modelcontextprotocol/clientInfo":{name:`rustlatex-inspector`,version:`0.6.0`},"io.modelcontextprotocol/clientCapabilities":{extensions:{"io.modelcontextprotocol/tasks":{}}}},r=(t,r,i={})=>Q(`/api/projects/${encodeURIComponent(e)}/mcp`,{method:`POST`,body:{jsonrpc:`2.0`,id:t,method:r,params:{...i,_meta:n}}}),[i,a,o,s]=await Promise.all([r(1,`server/discover`),r(2,`tools/list`),r(3,`resources/list`),r(4,`prompts/list`)]),c=i.result||{},l=c._meta?.[`io.modelcontextprotocol/serverInfo`]||{},u=c.supportedVersions||[`2026-07-28`],d=a.result?.tools||[],f=o.result?.resources||[],p=s.result?.prompts||[],m=d.filter(e=>e.outputSchema).length,h=c.capabilities||{},g=h.subscriptions?.resourceSubscriptions?`subscriptions/listen (SSE)`:``,_=h.extensions?.[`io.modelcontextprotocol/tasks`]?`io.modelcontextprotocol/tasks (MRTR)`:``;t.innerHTML=`
          <div style="background:var(--bg-panel);border:1px solid var(--accent);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:7px;font-size:12px">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
              <span><strong style="color:var(--accent)">✓ MCP Server Healthy</strong> · primary <code>${X(u[0])}</code> (MCP 2.0 Stateless) · v${X(l.version||`0.6.0`)}</span>
              <span style="font-size:11px;color:var(--text-muted)">ttlMs=${X(String(c.ttlMs??0))} · scope=${X(c.cacheScope||`private`)}</span>
            </div>
            <div class="mcp-chip-grid">
              ${u.map((e,t)=>`<span class="badge ${t===0?`accent`:``}">${X(e)}</span>`).join(``)}
              ${g?`<span class="badge accent">⚡ ${X(g)}</span>`:``}
              ${_?`<span class="badge accent">🔄 ${X(_)}</span>`:``}
              <span class="badge">📐 ${m}/${d.length} outputSchema + structuredContent</span>
              <span class="badge">✨ completion/complete</span>
            </div>
            <div><strong>Tools (${d.length}, annotated):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${d.map(e=>{let t=e.annotations||{},n=t.openWorldHint?`🌐`:t.readOnlyHint?`👁`:t.destructiveHint?`✏️`:`✨`;return`<span class="badge" title="${X(e.description||``)}">${n} ${X(e.name)}</span>`}).join(``)}</div></div>
            <div><strong>Resources (${f.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${f.map(e=>`<span class="badge">${X(e.uri)}</span>`).join(``)}</div></div>
            <div><strong>Academic Prompts (${p.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${p.map(e=>`<span class="badge accent">${X(e.name)}</span>`).join(``)}</div></div>
          </div>
        `}catch(e){t.innerHTML=`<span style="color:var(--red);font-size:12px">${X(e.message)}</span>`}};let f=document.getElementById(`btn-dl-git-bundle`);f&&(f.onclick=async()=>{await k(),window.location.href=`/api/projects/${encodeURIComponent(e)}/git/bundle`})}async function Te(t=null){t&&(n.readinessVenue=t);let r=n.readinessVenue||`neurips`;await k();let i;try{i=await Q(`/api/projects/${encodeURIComponent(e)}/readiness?venue=${encodeURIComponent(r)}`)}catch(e){Z(e.message);return}let a=i.score>=85?`var(--accent)`:i.score>=65?`var(--amber)`:`var(--red)`,o=e=>e===`pass`?`✅`:e===`error`?`❌`:e===`warning`?`⚠️`:`ℹ️`,s=i.package_preview||null;U(`📊 ${I(`readinessExport`)} — arXiv, Camera-Ready, Markdown & HTML`,`
      <div class="readiness-hero">
        <div style="display:flex;align-items:center;gap:14px">
          <div class="readiness-score" style="color:${a}">${i.score}/100</div>
          <div>
            <div style="font-weight:700;font-size:13.5px">${i.ready_for_submission?`✅ Ready for Submission`:`⚠️ Review Items Before Submitting`}</div>
            <div style="font-size:11.8px;color:var(--text-muted)">
              ${i.total_words} words · Abstract ${i.abstract_words}/${i.max_abstract_words}w · ~${i.estimated_pages}/${i.max_pages} pages (${X(i.venue)})
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <label style="font-size:11.5px;color:var(--text-muted)">Venue:</label>
          <select id="readiness-venue-select" style="padding:4px 8px;font-size:12px">
            <option value="neurips" ${r===`neurips`?`selected`:``}>NeurIPS (9p)</option>
            <option value="icml" ${r===`icml`?`selected`:``}>ICML (8p)</option>
            <option value="iclr" ${r===`iclr`?`selected`:``}>ICLR (10p)</option>
            <option value="ieee" ${r===`ieee`?`selected`:``}>IEEE Conf (6p)</option>
            <option value="acm" ${r===`acm`?`selected`:``}>ACM (10p)</option>
            <option value="thesis" ${r===`thesis`?`selected`:``}>Thesis / PhD</option>
            <option value="general" ${r===`general`?`selected`:``}>General (12p)</option>
          </select>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>Pre-Flight Checklist</strong>
        ${(i.checks||[]).map(e=>`
          <div class="readiness-check-row ${X(e.severity)}">
            <div>
              <div style="font-weight:600">${o(e.severity)} ${X(e.title)}</div>
              <div style="font-size:11.5px;color:var(--text-muted)">${X(e.detail)}</div>
            </div>
            <span class="badge ${e.severity===`pass`?`accent`:e.severity===`error`?`red`:e.severity===`warning`?`amber`:``}">${X(e.severity)}</span>
          </div>
        `).join(``)}
      </div>

      ${i.todo_leaks&&i.todo_leaks.length>0?`<div style="display:flex;flex-direction:column;gap:5px">
              <strong>⚠️ TODO / Comment Leaks (click to jump)</strong>
              <div class="mcp-chip-grid">
                ${i.todo_leaks.slice(0,10).map(e=>`<button class="sm btn-jump-todo" data-file="${X(e.file)}" data-line="${e.line}" title="${X(e.snippet||``)}">${X(e.file)}:${e.line}</button>`).join(``)}
              </div>
            </div>`:``}

      ${i.section_words&&i.section_words.length>0?`<div style="display:flex;flex-direction:column;gap:5px">
              <strong>Word Breakdown by Section</strong>
              <div class="mcp-chip-grid">
                ${i.section_words.slice(0,12).map(e=>`<span class="badge" title="${X(e.file)}:${e.line}">${X(e.title)}: <strong>${e.words}w</strong></span>`).join(``)}
              </div>
            </div>`:``}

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
        ${s?`<div id="arxiv-package-manifest" class="arxiv-manifest-strip">
                <div class="arxiv-manifest-stats">
                  <span class="badge accent">${s.packaged_files.length} packaged</span>
                  <span class="badge">${s.inlined_inputs.length} inlined</span>
                  <span class="badge">${s.excluded_junk.length} aux excluded</span>
                  <span class="badge">${s.stripped_comment_lines} comment lines stripped</span>
                </div>
                <div class="arxiv-manifest-files" title="${X(s.packaged_files.join(`, `))}">
                  Archive: ${X(s.packaged_files.slice(0,8).join(`, `))}${s.packaged_files.length>8?` +${s.packaged_files.length-8} more`:``}
                </div>
              </div>`:``}
        <div class="export-card-grid">
          <button id="btn-exp-arxiv-tgz" class="primary sm" style="justify-content:center">📦 arXiv .tar.gz</button>
          <button id="btn-exp-arxiv-zip" class="sm" style="justify-content:center">🗜 arXiv .zip</button>
          <button id="btn-exp-arxiv-tex" class="sm" style="justify-content:center">📄 Flattened .tex</button>
          <button id="btn-exp-markdown" class="sm" style="justify-content:center">📝 Markdown (.md)</button>
          <button id="btn-exp-html" class="sm" style="justify-content:center">🌐 Standalone HTML</button>
          <button id="btn-exp-git-bundle" class="sm" style="justify-content:center">🔀 Git .bundle</button>
        </div>
      </div>
    `,!0),document.getElementById(`readiness-venue-select`).onchange=e=>{Te(e.target.value)},document.querySelectorAll(`.btn-jump-todo`).forEach(e=>{e.onclick=()=>{H(),w(e.dataset.file,Number(e.dataset.line))}});let c=t=>{let n=document.getElementById(`exp-flatten`)?.checked??!0,r=document.getElementById(`exp-strip-comments`)?.checked??!0;return`/api/projects/${encodeURIComponent(e)}/export/arxiv?format=${encodeURIComponent(t)}&flatten=${n}&strip_comments=${r}`};document.getElementById(`btn-exp-arxiv-tgz`).onclick=async()=>{await k(),window.location.href=c(`tar.gz`)},document.getElementById(`btn-exp-arxiv-zip`).onclick=async()=>{await k(),window.location.href=c(`zip`)},document.getElementById(`btn-exp-arxiv-tex`).onclick=async()=>{await k(),window.location.href=c(`tex`)},document.getElementById(`btn-exp-markdown`).onclick=async()=>{await k(),window.location.href=`/api/projects/${encodeURIComponent(e)}/export/markdown`},document.getElementById(`btn-exp-html`).onclick=async()=>{await k(),window.location.href=`/api/projects/${encodeURIComponent(e)}/export/html`},document.getElementById(`btn-exp-git-bundle`).onclick=async()=>{await k(),window.location.href=`/api/projects/${encodeURIComponent(e)}/git/bundle`}}function Ee(){let{outline:e}=te(),t=[{label:`▶ Compile PDF`,hint:`Ctrl+Enter`,run:()=>R(!1)},{label:`🎯 SyncTeX: Jump Cursor to PDF Page`,hint:`SyncTeX`,run:()=>F()},{label:`📊 Publication Readiness & arXiv Export`,hint:`Modal`,run:()=>Te()},{label:`📷 Image → LaTeX Vision OCR`,hint:`AI Hub`,run:()=>{n.aiSubTab=`ocr`,b(`ai`)}},{label:`🌐 Search Academic Papers (OpenAlex)`,hint:`BibTeX`,run:()=>{b(`bibtex`),setTimeout(()=>document.getElementById(`doi-input`)?.focus(),40)}},{label:`🔍 Search Across All Files`,hint:`Ctrl+Shift+F`,run:()=>x()},{label:`🤖 Open AI & MCP Hub`,hint:`Sidebar`,run:()=>b(`ai`)},{label:`⚡ MCP Studio & Git Repo Bundle`,hint:`Modal`,run:()=>we()},{label:`🗨 Open Team Chat`,hint:`Sidebar`,run:()=>b(`chat`)},{label:`👥 Share & Team Invites`,hint:`Modal`,run:()=>be()},{label:`🕘 Version History & Diff`,hint:`Modal`,run:()=>xe()},{label:`⛶ Toggle Zen Mode`,hint:`View`,run:()=>De()},{label:`◐ Switch Theme`,hint:Y,run:()=>Xe()},...n.files.map(e=>({label:`📄 Open ${e.path}`,hint:`File`,run:()=>C(e.id)})),...e.map(e=>({label:`§ ${e.title}`,hint:`${e.file}:${e.line}`,run:()=>w(e.file,e.line)}))];U(I(`commandPalette`),`
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `);let r=[],i=0,a=()=>{document.querySelectorAll(`#cmd-list .cmd-item`).forEach((e,t)=>{let n=t===i;e.classList.toggle(`active`,n),n&&e.scrollIntoView({block:`nearest`})})},o=(e=``)=>{let n=e.toLowerCase();r=t.filter(e=>!n||e.label.toLowerCase().includes(n)||e.hint.toLowerCase().includes(n)).slice(0,24),i=0;let o=document.getElementById(`cmd-list`);o.innerHTML=r.length===0?`<div style="padding:10px;color:var(--text-muted);font-size:12px">${X(I(`noMatchesFound`))}</div>`:r.map((e,t)=>`<div class="cmd-item ${t===0?`active`:``}" data-idx="${t}"><span>${X(e.label)}</span><span class="badge">${X(e.hint)}</span></div>`).join(``),o.querySelectorAll(`.cmd-item`).forEach(e=>{e.onmouseenter=()=>{i=Number(e.dataset.idx),a()},e.onclick=()=>{let t=r[Number(e.dataset.idx)];H(),t?.run()}})};o();let s=document.getElementById(`cmd-input`);s.focus(),s.oninput=e=>o(e.target.value),s.onkeydown=e=>{if(e.key===`Escape`)e.preventDefault(),H();else if(e.key===`ArrowDown`&&r.length>0)e.preventDefault(),i=(i+1)%r.length,a();else if(e.key===`ArrowUp`&&r.length>0)e.preventDefault(),i=(i-1+r.length)%r.length,a();else if(e.key===`Enter`&&r.length>0){e.preventDefault();let t=r[i]||r[0];H(),t?.run()}}}function De(){y(!n.zenMode)}document.getElementById(`btn-back-dash`).onclick=()=>$(`/`),document.getElementById(`btn-revoked-home`).onclick=()=>$(`/`),document.getElementById(`btn-theme`).onclick=Xe,document.getElementById(`btn-lang`).onclick=Ze,document.getElementById(`btn-share`).onclick=be,document.getElementById(`btn-history`).onclick=xe,document.getElementById(`btn-readiness`).onclick=()=>Te(),document.getElementById(`btn-git-mcp`).onclick=()=>we(),document.getElementById(`sb-goal`).onclick=()=>{let t=prompt(`Set project word count goal (minimum 100):`,String(n.wordGoal));if(t===null)return;let r=Number(t);Number.isFinite(r)&&r>=100?(n.wordGoal=Math.round(r),localStorage.setItem(`rustlatex.goal.${e}`,String(n.wordGoal)),ae(),Z(`Word goal set to ${n.wordGoal} words`)):Z(`Word goal must be at least 100 words`)},document.getElementById(`btn-font-dec`).onclick=()=>{n.fontSize=Math.max(11,n.fontSize-1),localStorage.setItem(`rustlatex.fontSize`,String(n.fontSize)),u?.setFontSize(n.fontSize)},document.getElementById(`btn-font-inc`).onclick=()=>{n.fontSize=Math.min(20,n.fontSize+1),localStorage.setItem(`rustlatex.fontSize`,String(n.fontSize)),u?.setFontSize(n.fontSize)},document.getElementById(`btn-wrap`).onclick=()=>{n.wordWrap=!n.wordWrap,localStorage.setItem(`rustlatex.wordWrap`,String(n.wordWrap)),u?.setWordWrap(n.wordWrap),Z(n.wordWrap?`Word wrap ON`:`Word wrap OFF`)},document.getElementById(`btn-compile`).onclick=()=>R(!1),document.getElementById(`toggle-autocompile`).onchange=e=>{n.autoCompile=e.target.checked,Z(n.autoCompile?`Auto-compile enabled`:`Auto-compile disabled`)},document.getElementById(`btn-print-katex`).onclick=()=>{n.previewMode!==`instant`&&(n.previewMode=`instant`,document.getElementById(`mode-instant`)?.classList.add(`active`),document.getElementById(`mode-pdf`)?.classList.remove(`active`),P()),setTimeout(()=>window.print(),60)},document.getElementById(`btn-cmd-palette`).onclick=Ee,document.getElementById(`btn-zen`).onclick=De;let W=document.getElementById(`sidebar-content`);W.ondragover=e=>{e.preventDefault(),W.classList.add(`drop-active`)},W.ondragleave=()=>W.classList.remove(`drop-active`),W.ondrop=async t=>{t.preventDefault(),W.classList.remove(`drop-active`);let n=Array.from(t.dataTransfer?.files||[]);if(n.length===0)return;let r=new FormData;for(let e of n)r.append(`file`,e);try{await Q(`/api/projects/${encodeURIComponent(e)}/files/upload`,{method:`POST`,body:r}),await j(),Z(`Uploaded ${n.length} dropped file(s)`)}catch(e){Z(e.message)}},document.getElementById(`btn-export-zip`).onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(e)}/export.zip`},document.getElementById(`btn-download-pdf`).onclick=()=>{n.project.last_good_build_id?window.open(`/api/projects/${encodeURIComponent(e)}/pdf?b=${encodeURIComponent(n.project.last_good_build_id)}`,`_blank`):Z(`Compile PDF first!`)};let ke=document.getElementById(`proj-title`);n.me.role===`owner`&&(ke.onchange=async()=>{let t=ke.value.trim();if(t)try{let r=await Q(`/api/projects/${encodeURIComponent(e)}`,{method:`PATCH`,body:{title:t}});n.project=r.project}catch(e){Z(e.message)}}),document.getElementById(`engine-select`).onchange=async t=>{if(n.me.role===`owner`)try{let r=await Q(`/api/projects/${encodeURIComponent(e)}`,{method:`PATCH`,body:{compiler:t.target.value}});n.project=r.project}catch(e){Z(e.message)}},document.querySelectorAll(`.rail-btn`).forEach(e=>{e.onclick=()=>{n.sidebarTab=e.dataset.tab,V()}}),document.getElementById(`mode-instant`).onclick=()=>{n.previewMode=`instant`,document.getElementById(`mode-instant`).classList.add(`active`),document.getElementById(`mode-pdf`).classList.remove(`active`),P()},document.getElementById(`mode-pdf`).onclick=()=>{n.previewMode=`pdf`,document.getElementById(`mode-pdf`).classList.add(`active`),document.getElementById(`mode-instant`).classList.remove(`active`),P()},document.getElementById(`fmt-bold`).onclick=()=>u?.wrapSelection(`\\textbf{`,`}`),document.getElementById(`fmt-italic`).onclick=()=>u?.wrapSelection(`\\textit{`,`}`),document.getElementById(`fmt-math`).onclick=()=>u?.wrapSelection(`$`,`$`),document.getElementById(`fmt-eq`).onclick=()=>u?.insertText(`
\\begin{equation}
  E = mc^2
\\end{equation}
`),document.getElementById(`fmt-cite`).onclick=()=>{n.sidebarTab=`bibtex`,V()},document.getElementById(`fmt-comment`).onclick=()=>{n.sidebarTab=`comments`,V(),setTimeout(()=>document.getElementById(`comment-input`)?.focus(),40)};let Ae=document.getElementById(`hidden-file-upload`);Ae.onchange=async()=>{let t=Array.from(Ae.files||[]);if(t.length===0)return;let n=prompt(`Optional subfolder (leave blank for root, e.g. figures):`,``)||``,r=new FormData;n.trim()&&r.append(`folder`,n.trim());for(let e of t)r.append(`file`,e);try{await Q(`/api/projects/${encodeURIComponent(e)}/files/upload`,{method:`POST`,body:r}),await j(),Z(`Uploaded ${t.length} file(s)`)}catch(e){Z(e.message)}finally{Ae.value=``}};let je=document.getElementById(`splitter`),G=document.getElementById(`workspace-split`),K=document.getElementById(`editor-pane`),Me=document.getElementById(`preview-pane`);je.onpointerdown=e=>{e.preventDefault(),je.classList.add(`dragging`);let t=e=>{let t=G.getBoundingClientRect(),n=Math.max(.22,Math.min(.78,(e.clientX-t.left)/t.width));K.style.flex=`0 0 ${n*100}%`,Me.style.flex=`1 1 ${(1-n)*100}%`},n=()=>{je.classList.remove(`dragging`),window.removeEventListener(`pointermove`,t),window.removeEventListener(`pointerup`,n)};window.addEventListener(`pointermove`,t),window.addEventListener(`pointerup`,n)},n.zenMode&&y(!0),n.previewMode===`pdf`&&(document.getElementById(`mode-instant`)?.classList.remove(`active`),document.getElementById(`mode-pdf`)?.classList.add(`active`)),m(),z(),B(),ae(),V(),ce(!1),N(),P(),h(),n.activeFileId&&C(n.activeFileId)}tt();