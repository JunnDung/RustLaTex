import{S as rt,H as ct,t as Te,s as I,C as Xe,k as Ze,b as Ve,l as dt,h as pt,c as ut,d as mt,e as ft,r as bt,f as ht,i as gt,g as yt,j as vt,m as $t,a as $e,n as xt,o as wt,p as kt,q as Ct,u as Tt,v as St,w as It}from"./codemirror-D-JpkRvo.js";import{D as Et,A as Bt,U as Mt,I as _t,e as Ge,y as jt,a as Pt,b as Lt,c as Ye,d as Rt,f as At,r as zt,m as Ut}from"./collab-CccqoYn1.js";import{k as Ot}from"./katex-Dc8nsIP1.js";(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const d of document.querySelectorAll('link[rel="modulepreload"]'))r(d);new MutationObserver(d=>{for(const h of d)if(h.type==="childList")for(const k of h.addedNodes)k.tagName==="LINK"&&k.rel==="modulepreload"&&r(k)}).observe(document,{childList:!0,subtree:!0});function e(d){const h={};return d.integrity&&(h.integrity=d.integrity),d.referrerPolicy&&(h.referrerPolicy=d.referrerPolicy),d.crossOrigin==="use-credentials"?h.credentials="include":d.crossOrigin==="anonymous"?h.credentials="omit":h.credentials="same-origin",h}function r(d){if(d.ep)return;d.ep=!0;const h=e(d);fetch(d.href,h)}})();const Me={en:{tagline:"Blazing-fast, lightweight, 100% open-source collaborative LaTeX IDE built in Rust.",mitBadge:"MIT Open Source · 100% Free",newProject:"New Project",importZip:"Import LaTeX ZIP",yourProjects:"Your Projects",noProjects:"No projects yet. Create one from a template or import a LaTeX ZIP archive.",templatesTitle:"Start from a Template",projectTitlePlaceholder:"Project title (e.g., NeurIPS 2026 Paper)",authorNamePlaceholder:"Your display name (e.g., Alex)",createBtn:"Create Project",uploadZipBtn:"Choose .zip Archive",openBtn:"Open",deleteBtn:"Delete",rev:"rev",filesCount:"files",owner:"Owner",editor:"Editor",viewer:"Viewer",readOnlyBadge:"Read-Only",backDashboard:"Projects",compile:"Compile PDF",compiling:"Compiling…",instantPreview:"Instant Preview",compiledPdf:"Compiled PDF",share:"Share & Team",history:"History",gitMcp:"MCP & Git",tabAi:"AI & MCP",aiProposals:"Proposals",aiCopilot:"Copilot",mcpFeed:"MCP Feed",copyAiContext:"Copy AI Context",reviewDiff:"Review Diff",acceptApply:"Accept & Apply",rejectProposal:"Reject",createMcpKey:"Create Agent Key",inspectMcp:"Inspect Live MCP",exportZip:"Export ZIP",downloadPdf:"PDF",synced:"Synced",syncing:"Syncing…",offline:"Offline — saved locally",revoked:"Access revoked — local draft kept",connecting:"Connecting…",tabFiles:"Files",tabSearch:"Search",tabOutline:"Outline",tabBibtex:"BibTeX",tabSymbols:"Symbols",tabComments:"Comments",tabChat:"Team Chat",doiPlaceholder:"Paste DOI (10.xxxx/...) or arXiv ID (1706.03762)",fetchCite:"Fetch",formatBib:"Format .bib",chatPlaceholder:"Message your team (Enter to send)…",searchPlaceholder:"Search across all files…",replacePlaceholder:"Replace with…",replaceAllBtn:"Replace in File",newFile:"New File",uploadFile:"Upload",setMainFile:"Set as Main .tex",mainBadge:"MAIN",rename:"Rename",words:"words",diagnostics:"Build Diagnostics",rawLog:"Raw Log",noErrors:"No errors or warnings.",stalePdfBanner:"Document edited since last PDF build — recompile to update PDF.",failedPdfBanner:"Latest build failed — displaying last successful PDF.",noPdfYet:"Click Compile PDF (Ctrl+Enter) to generate a publication-ready PDF.",joinProject:"Join Project",inviteHeading:"You have been invited to collaborate",inviteExpired:"This invitation link has expired.",inviteRevoked:"This invitation link was deactivated by the project owner.",inviteInvalid:"Invalid invitation link.",createInvite:"Create Invite Link",copyLink:"Copy Link",copied:"Copied!",revoke:"Revoke",members:"Team Members",activeInvites:"Invite Links",createSnapshot:"Save Snapshot",snapshotLabelPlaceholder:"Snapshot label (e.g., Before reviewer edits)",restore:"Restore",diffAgainstCurrent:"Diff vs Current",noChanges:"No differences from current workspace.",addComment:"Add Review Comment",commentPlaceholder:"Write a review comment for the current line…",resolve:"Resolve",reopen:"Reopen",insertTable:"Insert Table",tableBuilder:"Visual Table Builder",addBibEntry:"Add BibTeX Entry",engine:"Engine",zenMode:"Zen Mode",commandPalette:"Quick Command (Ctrl+K)",autoCompile:"Auto",printPdf:"Print KaTeX PDF",revokedBanner:"Your access to this project was revoked by the owner. Your unsynced local edits remain safely stored in this browser."},vi:{tagline:"Trình soạn thảo LaTeX cộng tác siêu nhanh, siêu nhẹ, 100% mã nguồn mở và miễn phí bằng Rust.",mitBadge:"Mã nguồn mở MIT · Miễn phí 100%",newProject:"Tạo dự án mới",importZip:"Nhập tệp ZIP LaTeX",yourProjects:"Dự án của bạn",noProjects:"Chưa có dự án nào. Hãy tạo từ mẫu có sẵn hoặc nhập tệp ZIP LaTeX.",templatesTitle:"Bắt đầu từ Mẫu có sẵn",projectTitlePlaceholder:"Tên dự án (VD: Khóa luận tốt nghiệp 2026)",authorNamePlaceholder:"Tên hiển thị của bạn (VD: Minh)",createBtn:"Tạo dự án",uploadZipBtn:"Chọn tệp .zip",openBtn:"Mở",deleteBtn:"Xóa",rev:"phiên bản",filesCount:"tệp",owner:"Chủ sở hữu",editor:"Thành viên",viewer:"Chỉ xem",readOnlyBadge:"Chỉ xem",backDashboard:"Dự án",compile:"Biên dịch PDF",compiling:"Đang biên dịch…",instantPreview:"Xem trực tiếp",compiledPdf:"PDF đã biên dịch",share:"Chia sẻ & Nhóm",history:"Lịch sử",gitMcp:"MCP & Git",tabAi:"AI & MCP",aiProposals:"Đề xuất AI",aiCopilot:"Trợ lý AI",mcpFeed:"Nhật ký MCP",copyAiContext:"Chép ngữ cảnh AI",reviewDiff:"Xem Diff",acceptApply:"Chấp nhận & Áp dụng",rejectProposal:"Từ chối",createMcpKey:"Tạo khóa Agent",inspectMcp:"Kiểm tra MCP trực tiếp",exportZip:"Tải ZIP",downloadPdf:"PDF",synced:"Đã đồng bộ",syncing:"Đang lưu…",offline:"Ngoại tuyến — đã lưu cục bộ",revoked:"Đã bị thu hồi quyền — giữ bản cục bộ",connecting:"Đang kết nối…",tabFiles:"Tệp tin",tabSearch:"Tìm kiếm",tabOutline:"Mục lục",tabBibtex:"BibTeX",tabSymbols:"Ký hiệu",tabComments:"Góp ý",tabChat:"Trò chuyện",doiPlaceholder:"Dán DOI (10.xxxx/...) hoặc arXiv ID (1706.03762)",fetchCite:"Tra cứu",formatBib:"Chuẩn hóa .bib",chatPlaceholder:"Nhắn cho nhóm (Enter để gửi)…",searchPlaceholder:"Tìm trên toàn bộ dự án…",replacePlaceholder:"Thay thế bằng…",replaceAllBtn:"Thay trong tệp",newFile:"Tệp mới",uploadFile:"Tải lên",setMainFile:"Đặt làm tệp chính",mainBadge:"CHÍNH",rename:"Đổi tên",words:"từ",diagnostics:"Lỗi & Cảnh báo",rawLog:"Nhật ký gốc",noErrors:"Không có lỗi hay cảnh báo nào.",stalePdfBanner:"Tài liệu đã được sửa sau lần biên dịch PDF gần nhất — bấm Biên dịch lại.",failedPdfBanner:"Lần biên dịch mới nhất bị lỗi — đang giữ bản PDF thành công gần nhất.",noPdfYet:"Bấm Biên dịch PDF (Ctrl+Enter) để tạo tệp PDF hoàn chỉnh.",joinProject:"Tham gia dự án",inviteHeading:"Bạn được mời cộng tác trên dự án LaTeX",inviteExpired:"Liên kết mời này đã hết hạn.",inviteRevoked:"Liên kết mời này đã bị chủ dự án vô hiệu hóa.",inviteInvalid:"Liên kết mời không hợp lệ.",createInvite:"Tạo link mời",copyLink:"Chép link",copied:"Đã chép!",revoke:"Thu hồi",members:"Thành viên nhóm",activeInvites:"Liên kết mời",createSnapshot:"Lưu mốc phiên bản",snapshotLabelPlaceholder:"Tên mốc (VD: Trước khi sửa góp ý)",restore:"Khôi phục",diffAgainstCurrent:"So sánh với hiện tại",noChanges:"Không có thay đổi so với bản hiện tại.",addComment:"Thêm góp ý",commentPlaceholder:"Nhập góp ý cho dòng hiện tại…",resolve:"Xong",reopen:"Mở lại",insertTable:"Chèn bảng",tableBuilder:"Tạo bảng trực quan",addBibEntry:"Thêm trích dẫn BibTeX",engine:"Trình biên dịch",zenMode:"Chế độ tập trung",commandPalette:"Lệnh nhanh (Ctrl+K)",autoCompile:"Tự động",printPdf:"In PDF KaTeX",revokedBanner:"Quyền truy cập dự án của bạn đã bị chủ sở hữu thu hồi. Các thay đổi chưa đồng bộ vẫn được giữ an toàn trên trình duyệt này."}};let Se=localStorage.getItem("rustlatex.lang")||"en";Me[Se]||(Se="en");function Fe(){return Se}function Dt(a){Me[a]&&(Se=a,localStorage.setItem("rustlatex.lang",a))}function m(a){return Me[Se]&&Me[Se][a]||Me.en[a]||a}function je(a){let n="";for(let r=0;r<a.length;r+=32768)n+=String.fromCharCode.apply(null,a.subarray(r,r+32768));return btoa(n)}function Pe(a){const n=atob(a),e=new Uint8Array(n.length);for(let r=0;r<n.length;r++)e[r]=n.charCodeAt(r);return e}const qt=rt.define({startState(){return{inMath:!1}},token(a,n){return a.peek()==="%"?(a.skipToEnd(),"comment"):a.match("$$")?(n.inMath=!n.inMath,"string"):a.peek()==="$"?(a.next(),n.inMath=!n.inMath,"string"):a.match(/\\(?:begin|end)\{[^}]*\}/)?"keyword":a.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)?"heading":a.match(/\\[a-zA-Z@]+\*?/)||a.match(/\\[^a-zA-Z\s]/)?n.inMath?"string":"tagName":a.peek()==="{"||a.peek()==="}"||a.peek()==="["||a.peek()==="]"?(a.next(),"bracket"):(a.next(),n.inMath?"string":null)}}),Ft=ct.define([{tag:Te.comment,class:"tok-tex-comment"},{tag:Te.keyword,class:"tok-tex-env"},{tag:Te.heading,class:"tok-tex-section"},{tag:Te.tagName,class:"tok-tex-cmd"},{tag:Te.string,class:"tok-tex-math"},{tag:Te.bracket,class:"tok-tex-brace"}]),Ht=[I("\\section{${Title}}\n\\label{sec:${label}}\n${}",{label:"\\section",detail:"Numbered section",type:"keyword"}),I("\\subsection{${Title}}\n${}",{label:"\\subsection",detail:"Numbered subsection",type:"keyword"}),I("\\subsubsection{${Title}}\n${}",{label:"\\subsubsection",detail:"Sub-subsection",type:"keyword"}),I(`\\begin{equation}
\\label{eq:\${label}}
  \${E = mc^2}
\\end{equation}`,{label:"\\begin{equation}",detail:"Numbered equation",type:"keyword"}),I("\\begin{align}\n  ${a} &= ${b} \\\\\n  ${c} &= ${d}\n\\end{align}",{label:"\\begin{align}",detail:"Aligned equations",type:"keyword"}),I(`\\begin{itemize}
  \\item \${First item}
  \\item \${Second item}
\\end{itemize}`,{label:"\\begin{itemize}",detail:"Bulleted list",type:"keyword"}),I(`\\begin{enumerate}
  \\item \${First item}
  \\item \${Second item}
\\end{enumerate}`,{label:"\\begin{enumerate}",detail:"Numbered list",type:"keyword"}),I(`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{\${image}}
\\caption{\${Caption}}
\\label{fig:\${label}}
\\end{figure}`,{label:"\\begin{figure}",detail:"Figure with caption",type:"keyword"}),I(`\\begin{table}[h]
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
\\end{table}`,{label:"\\begin{table}",detail:"Booktabs table",type:"keyword"}),I(`\\begin{abstract}
\${Summary text}
\\end{abstract}`,{label:"\\begin{abstract}",detail:"Abstract block",type:"keyword"}),I(`\\begin{verbatim}
\${code}
\\end{verbatim}`,{label:"\\begin{verbatim}",detail:"Code / verbatim",type:"keyword"}),I(`\\begin{quote}
\${Quoted text}
\\end{quote}`,{label:"\\begin{quote}",detail:"Block quote",type:"keyword"}),I("\\textbf{${text}}",{label:"\\textbf",detail:"Bold text",type:"function"}),I("\\textit{${text}}",{label:"\\textit",detail:"Italic text",type:"function"}),I("\\texttt{${code}}",{label:"\\texttt",detail:"Monospace text",type:"function"}),I("\\emph{${text}}",{label:"\\emph",detail:"Emphasized text",type:"function"}),I("\\underline{${text}}",{label:"\\underline",detail:"Underlined text",type:"function"}),I("\\href{${https://}}{${label}}",{label:"\\href",detail:"Hyperlink",type:"function"}),I("\\frac{${num}}{${den}}",{label:"\\frac",detail:"Fraction",type:"function"}),I("\\sqrt{${x}}",{label:"\\sqrt",detail:"Square root",type:"function"}),I("\\sum_{${i=1}}^{${n}} ${}",{label:"\\sum",detail:"Summation",type:"function"}),I("\\int_{${a}}^{${b}} ${} \\, dx",{label:"\\int",detail:"Integral",type:"function"}),I("\\lim_{${x \\to \\infty}} ${}",{label:"\\lim",detail:"Limit",type:"function"}),I("\\cite{${key}}",{label:"\\cite",detail:"Citation from .bib",type:"function"}),I("\\ref{${label}}",{label:"\\ref",detail:"Cross-reference",type:"function"}),I("\\eqref{${eq:label}}",{label:"\\eqref",detail:"Equation reference",type:"function"}),I("\\label{${key}}",{label:"\\label",detail:"Define anchor label",type:"function"}),I("\\input{${sections/file}}",{label:"\\input",detail:"Include .tex file",type:"function"}),I("\\includegraphics[width=0.8\\linewidth]{${file}}",{label:"\\includegraphics",detail:"Insert image",type:"function"}),I("\\usepackage{${package}}",{label:"\\usepackage",detail:"Import LaTeX package",type:"keyword"}),I("\\newcommand{\\${cmd}}[1]{${definition}}",{label:"\\newcommand",detail:"Custom macro",type:"keyword"}),I("\\alpha",{label:"\\alpha",detail:"α",type:"constant"}),I("\\beta",{label:"\\beta",detail:"β",type:"constant"}),I("\\gamma",{label:"\\gamma",detail:"γ",type:"constant"}),I("\\delta",{label:"\\delta",detail:"δ",type:"constant"}),I("\\epsilon",{label:"\\epsilon",detail:"ε",type:"constant"}),I("\\theta",{label:"\\theta",detail:"θ",type:"constant"}),I("\\lambda",{label:"\\lambda",detail:"λ",type:"constant"}),I("\\mu",{label:"\\mu",detail:"μ",type:"constant"}),I("\\pi",{label:"\\pi",detail:"π",type:"constant"}),I("\\sigma",{label:"\\sigma",detail:"σ",type:"constant"}),I("\\omega",{label:"\\omega",detail:"ω",type:"constant"}),I("\\infty",{label:"\\infty",detail:"∞",type:"constant"}),I("\\partial",{label:"\\partial",detail:"∂",type:"constant"}),I("\\nabla",{label:"\\nabla",detail:"∇",type:"constant"}),I("\\forall",{label:"\\forall",detail:"∀",type:"constant"}),I("\\exists",{label:"\\exists",detail:"∃",type:"constant"}),I("\\in",{label:"\\in",detail:"∈",type:"constant"}),I("\\subset",{label:"\\subset",detail:"⊂",type:"constant"}),I("\\leq",{label:"\\leq",detail:"≤",type:"constant"}),I("\\geq",{label:"\\geq",detail:"≥",type:"constant"}),I("\\neq",{label:"\\neq",detail:"≠",type:"constant"}),I("\\approx",{label:"\\approx",detail:"≈",type:"constant"}),I("\\rightarrow",{label:"\\rightarrow",detail:"→",type:"constant"}),I("\\Rightarrow",{label:"\\Rightarrow",detail:"⇒",type:"constant"})];function Nt(a){return n=>{const e=a(),r=n.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);if(r){const l=r.text.lastIndexOf(","),v=r.text.lastIndexOf("{"),T=Math.max(l,v)+1,B=r.from+T,j=e.citations.map(P=>({label:P.key,detail:`${P.author||""} (${P.year||""})`.trim(),info:P.title,type:"variable"}));if(j.length>0)return{from:B,options:j,validFor:/^[^,}]*$/}}const d=n.matchBefore(/\\(?:eq)?ref\{[^}]*$/);if(d){const l=d.from+d.text.lastIndexOf("{")+1,v=e.labels.map(T=>({label:T.key,detail:`${T.file}:${T.line}`,type:"variable"}));if(v.length>0)return{from:l,options:v,validFor:/^[^}]*$/}}const h=n.matchBefore(/\\(?:input|include)\{[^}]*$/);if(h){const l=h.from+h.text.lastIndexOf("{")+1,v=e.texFiles.map(T=>({label:T.replace(/\.tex$/i,""),detail:T,type:"text"}));if(v.length>0)return{from:l,options:v,validFor:/^[^}]*$/}}const k=n.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);if(k){const l=k.from+k.text.lastIndexOf("{")+1,v=e.imageFiles.map(T=>({label:T,detail:"image asset",type:"text"}));if(v.length>0)return{from:l,options:v,validFor:/^[^}]*$/}}const C=n.matchBefore(/\\[a-zA-Z{}]*$/);return!C&&!n.explicit||C&&C.from===C.to&&!n.explicit?null:{from:C?C.from:n.pos,options:Ht,validFor:/^\\[a-zA-Z{}]*$/}}}function Wt(a){return It(n=>{const e=[],r=n.state.doc.toString(),d=r.split(`
`),h=a(),k=new Set(h.labels.map(P=>P.key)),C=new Set(h.citations.map(P=>P.key)),l=[];let v=0,T=0,B=!1,j=0;for(let P=0;P<d.length;P++){const X=d[P],le=X.length,re=Kt(X),Z=re>=0?X.slice(0,re):X;if(B){(Z.includes("\\end{verbatim}")||Z.includes("\\end{lstlisting}"))&&(B=!1,l.length&&(l[l.length-1].env==="verbatim"||l[l.length-1].env==="lstlisting")&&l.pop()),j+=le+1;continue}for(let F=0;F<Z.length;F++){if(Z[F]==="\\"){F++;continue}Z[F]==="{"?(v++,T=j+F):Z[F]==="}"&&(v===0?e.push({from:j+F,to:j+F+1,severity:"error",message:"Unexpected closing '}' without matching '{'"}):v--)}const Y=/\\(begin|end)\{([^}]+)\}/g;let R;for(;(R=Y.exec(Z))!==null;){const F=R[1],H=R[2].trim(),A=j+R.index,U=A+R[0].length;if(F==="begin")(H==="verbatim"||H==="lstlisting")&&(B=!0),l.push({env:H,from:A,to:U});else if(l.length===0)e.push({from:A,to:U,severity:"error",message:`Unexpected \\end{${H}} without matching \\begin`});else{const ne=l.pop();ne.env!==H&&e.push({from:A,to:U,severity:"error",message:`\\end{${H}} does not match open \\begin{${ne.env}}`})}}if(k.size>0){const F=/\\(?:eq)?ref\{([^}]+)\}/g;for(;(R=F.exec(Z))!==null;){const H=R[1].trim();k.has(H)||e.push({from:j+R.index,to:j+R.index+R[0].length,severity:"warning",message:`Label '${H}' is not defined in this project`})}}if(C.size>0){const F=/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;for(;(R=F.exec(Z))!==null;){const H=R[1].split(",").map(A=>A.trim()).filter(Boolean);for(const A of H)C.has(A)||e.push({from:j+R.index,to:j+R.index+R[0].length,severity:"warning",message:`Citation '${A}' not found in .bib files`})}}j+=le+1}for(const P of l)e.push({from:P.from,to:P.to,severity:"error",message:`Unclosed environment \\begin{${P.env}}`});return v>0&&T<r.length&&e.push({from:T,to:Math.min(T+1,r.length),severity:"error",message:`Unclosed '{' (${v} remaining)`}),e},{delay:350})}function Kt(a){for(let n=0;n<a.length;n++)if(a[n]==="%"){let e=0,r=n-1;for(;r>=0&&a[r]==="\\";)e++,r--;if(e%2===0)return n}return-1}function Xt(a){let n=a;const e=n.indexOf("\\begin{document}");e>=0&&(n=n.slice(e+16));const r=n.indexOf("\\end{document}");r>=0&&(n=n.slice(0,r)),n=n.replace(/(^|[^\\])%.*$/gm,"$1").replace(/\$\$[\s\S]*?\$\$/g," ").replace(/\$[^$]*\$/g," ").replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g," ").replace(/\\[a-zA-Z@]+\*?/g," ").replace(/[{}[\]~\\]/g," ");const d=n.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);return d?d.length:0}class Zt{constructor({mountEl:n,projectId:e,member:r,fileId:d,filePath:h,docEpoch:k=1,readOnly:C=!1,fontSize:l=13.5,wordWrap:v=!0,sendWs:T,getProjectMeta:B,onTextChange:j,onCursorChange:P,onMathAtCursor:X,onSyncStateChange:le,onCompileShortcut:re,onCommandPaletteShortcut:Z,onProjectSearchShortcut:Y}){this.mountEl=n,this.projectId=e,this.member=r,this.fileId=d,this.filePath=h,this.docEpoch=k,this.readOnly=C,this.fontSize=l,this.wordWrap=v,this.sendWs=T,this.getProjectMeta=B,this.onTextChange=j,this.onCursorChange=P,this.onMathAtCursor=X,this.onSyncStateChange=le,this.onCompileShortcut=re,this.onCommandPaletteShortcut=Z,this.onProjectSearchShortcut=Y,this.wrapCompartment=new Xe,this.themeCompartment=new Xe,this.doc=new Et,this.ytext=this.doc.getText("content"),this.awareness=new Bt(this.doc),this.undoManager=new Mt(this.ytext),this.pendingAcks=new Map,this.queuedUpdates=[],this.batchTimer=null,this.syncResolvers=[],this.destroyed=!1,this.idbReady=!1,this.wsSynced=!1,this.msgCounter=0,this.awareness.setLocalStateField("user",{name:r.display_name,color:r.color,colorLight:r.color+"33"});const R=`rustlatex:${e}:${r.id}:${d}:e${k}`;this.idb=new _t(R,this.doc),this.idb.whenSynced.then(()=>{this.destroyed||(this.idbReady=!0,this.onTextChange(this.ytext.toString()),this.requestServerSync())}),this._onDocUpdate=(F,H)=>{if(!this.destroyed){if(H==="remote"||H===this.idb){this.onTextChange(this.ytext.toString());return}this.onTextChange(this.ytext.toString()),this.enqueueLocalUpdate(F)}},this.doc.on("update",this._onDocUpdate),this._onAwarenessUpdate=({added:F,updated:H,removed:A},U)=>{if(this.destroyed||U==="remote"||!F.concat(H).concat(A).includes(this.doc.clientID))return;const ce=Ge(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:je(ce),client_id:this.doc.clientID})},this.awareness.on("update",this._onAwarenessUpdate),this.view=this._mountCodeMirror()}_mountCodeMirror(){this.mountEl.innerHTML="";const n=Ze.of([{key:"Mod-Enter",run:()=>{var r;return(r=this.onCompileShortcut)==null||r.call(this),!0}},{key:"Mod-s",run:()=>{var r;return(r=this.onCompileShortcut)==null||r.call(this),!0}},{key:"Mod-k",run:()=>{var r;return(r=this.onCommandPaletteShortcut)==null||r.call(this),!0}},{key:"Mod-Shift-f",run:()=>{var r;return(r=this.onProjectSearchShortcut)==null||r.call(this),!0}},{key:"Mod-b",run:r=>(Ue(r,"\\textbf{","}"),!0)},{key:"Mod-i",run:r=>(Ue(r,"\\textit{","}"),!0)},{key:"Mod-/",run:r=>(Vt(r),!0)},{key:"Enter",run:r=>Gt(r)}]),e=Ve.create({doc:this.ytext.toString(),extensions:[dt(),pt(),ut(),mt(),ft(),bt(),ht(),gt(),yt(),vt(),$t(),this.wrapCompartment.of(this.wordWrap?$e.lineWrapping:[]),this.themeCompartment.of($e.theme({"&":{fontSize:`${this.fontSize}px`}})),Ve.readOnly.of(this.readOnly),$e.editable.of(!this.readOnly),qt,xt(Ft),wt({override:[Nt(this.getProjectMeta)],activateOnTyping:!0}),Wt(this.getProjectMeta),kt(),jt(this.ytext,this.awareness,{undoManager:this.undoManager}),n,Ze.of([...Pt,...Ct,...Tt,St]),$e.updateListener.of(r=>{if(r.selectionSet||r.docChanged){const d=r.state.selection.main.head,h=r.state.doc.lineAt(d);this.onCursorChange({line:h.number,col:d-h.from+1}),this.onMathAtCursor&&this.onMathAtCursor(Yt(r.state.doc,d))}})]});return new $e({state:e,parent:this.mountEl})}requestServerSync(){if(this.destroyed||!this.idbReady)return;const n=Lt(this.doc);this.sendWs({type:"subscribe_file",file_id:this.fileId,state_vector_b64:je(n)})}handleServerSyncState(n,e){if(this.destroyed)return;if(n){const d=Pe(n);d.length>0&&Ye(this.doc,d,"remote")}if(this.wsSynced=!0,e){const d=Pe(e),h=Rt(this.doc,d);h.length>2?this.pushUpdateToServer(h):this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}else this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters());const r=Ge(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:je(r),client_id:this.doc.clientID})}handleRemoteUpdate(n){if(this.destroyed)return;const e=Pe(n);e.length>0&&Ye(this.doc,e,"remote")}handleRemoteAwareness(n){if(!this.destroyed)try{const e=Pe(n);At(this.awareness,e,"remote")}catch{}}handleRemoveAwareness(n){if(!(this.destroyed||!(n!=null&&n.length)))try{zt(this.awareness,n,"remote")}catch{}}enqueueLocalUpdate(n){this.queuedUpdates.push(n),this.onSyncStateChange("syncing"),this.batchTimer||(this.batchTimer=setTimeout(()=>this.flushQueuedUpdates(),18))}flushQueuedUpdates(){if(this.batchTimer&&(clearTimeout(this.batchTimer),this.batchTimer=null),this.queuedUpdates.length===0)return;const n=this.queuedUpdates.splice(0,this.queuedUpdates.length),e=n.length===1?n[0]:Ut(n);this.pushUpdateToServer(e)}pushUpdateToServer(n){const e=`${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;this.pendingAcks.set(e,n),this.sendWs({type:"doc_update",file_id:this.fileId,update_b64:je(n),client_msg_id:e})?this.onSyncStateChange("syncing"):this.onSyncStateChange("offline")}handleAck(n){n&&this.pendingAcks.delete(n),this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}handleDisconnected(){this.wsSynced=!1}hasPendingEdits(){return this.pendingAcks.size>0||this.queuedUpdates.length>0}waitForPersisted(n=6e3){return this.flushQueuedUpdates(),this.pendingAcks.size===0&&this.wsSynced?Promise.resolve(!0):new Promise(e=>{const r=setTimeout(()=>e(!1),n);this.syncResolvers.push(()=>{clearTimeout(r),e(!0)})})}_resolveWaiters(){const n=this.syncResolvers.splice(0,this.syncResolvers.length);for(const e of n)e()}getText(){return this.ytext.toString()}getCurrentLine(){const n=this.view.state.selection.main.head;return this.view.state.doc.lineAt(n).number}jumpToLine(n){const e=this.view.state.doc,r=Math.max(1,Math.min(n||1,e.lines)),d=e.line(r);this.view.dispatch({selection:{anchor:d.from},effects:$e.scrollIntoView(d.from,{y:"center"})}),this.view.focus()}insertText(n){const e=this.view.state.selection.main;this.view.dispatch({changes:{from:e.from,to:e.to,insert:n},selection:{anchor:e.from+n.length}}),this.view.focus()}wrapSelection(n,e){this.readOnly||Ue(this.view,n,e)}setFontSize(n){this.fontSize=n,this.view.dispatch({effects:this.themeCompartment.reconfigure($e.theme({"&":{fontSize:`${n}px`}}))})}setWordWrap(n){this.wordWrap=n,this.view.dispatch({effects:this.wrapCompartment.reconfigure(n?$e.lineWrapping:[])})}replaceLine(n,e){if(this.readOnly)return;const r=this.view.state.doc,d=Math.max(1,Math.min(n,r.lines)),h=r.line(d);this.view.dispatch({changes:{from:h.from,to:h.to,insert:e},selection:{anchor:h.from}}),this.view.focus()}insertLineBefore(n,e){if(this.readOnly)return;const r=this.view.state.doc;if(n>r.lines)this.view.dispatch({changes:{from:r.length,to:r.length,insert:`
${e}
`}});else{const d=Math.max(1,n),h=r.line(d);this.view.dispatch({changes:{from:h.from,to:h.from,insert:`${e}
`},selection:{anchor:h.from}})}this.view.focus()}replaceAllText(n,e,r=!1){if(this.readOnly||!n)return 0;const d=this.view.state.doc.toString(),h=n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),k=new RegExp(h,r?"g":"gi"),C=[];let l;for(;(l=k.exec(d))!==null;)C.push({from:l.index,to:l.index+l[0].length,insert:e});return C.length>0&&this.view.dispatch({changes:C}),C.length}destroy(){this.flushQueuedUpdates(),this.destroyed=!0,this.doc.off("update",this._onDocUpdate),this.awareness.off("update",this._onAwarenessUpdate),this._resolveWaiters(),this.awareness.destroy(),this.view.destroy(),this.idb.destroy(),this.doc.destroy()}}function Ue(a,n,e){const r=a.state.selection.main,d=a.state.sliceDoc(r.from,r.to),h=`${n}${d}${e}`;a.dispatch({changes:{from:r.from,to:r.to,insert:h},selection:{anchor:r.from+n.length,head:r.from+n.length+d.length}}),a.focus()}function Vt(a){const{from:n,to:e}=a.state.selection.main,r=a.state.doc.lineAt(n).number,d=a.state.doc.lineAt(e).number,h=[];for(let k=r;k<=d;k++){const C=a.state.doc.line(k);if(C.text.trimStart().startsWith("%")){const l=C.text.indexOf("%"),v=C.text[l+1]===" "?2:1;h.push({from:C.from+l,to:C.from+l+v,insert:""})}else h.push({from:C.from,to:C.from,insert:"% "})}a.dispatch({changes:h})}function Gt(a){const n=a.state.selection.main;if(!n.empty)return!1;const e=a.state.doc.lineAt(n.from),d=e.text.slice(0,n.from-e.from).match(/^(\s*)\\begin\{([^}]+)\}\s*$/);if(!d)return!1;const h=d[1],k=d[2].trim();if(a.state.doc.sliceString(n.from,Math.min(a.state.doc.length,n.from+400)).includes(`\\end{${k}}`))return!1;const l=`
${h}  
${h}\\end{${k}}`;return a.dispatch({changes:{from:n.from,to:n.to,insert:l},selection:{anchor:n.from+h.length+3}}),!0}function Yt(a,n){const e=a.lineAt(n),r=n-e.from,d=/\$([^$]+)\$/g;let h;for(;(h=d.exec(e.text))!==null;)if(r>=h.index&&r<=h.index+h[0].length)return{tex:h[1].trim(),displayMode:!1};const k=Math.max(1,e.number-25),C=Math.min(a.lines,e.number+25);let l=null,v=-1;for(let T=e.number;T>=k;T--){const B=a.line(T).text;if(B.match(/\\end\{(equation\*?|align\*?|gather\*?)\}/)&&T<e.number)break;const P=B.match(/\\begin\{(equation\*?|align\*?|gather\*?)\}/);if(P){l=P[1],v=T;break}}if(l&&v>0){const T=[];for(let B=v+1;B<=C;B++){const j=a.line(B).text;if(j.includes(`\\end{${l}}`)){const X=T.join(`
`).trim();return X?{tex:l.startsWith("align")?`\\begin{aligned}${X}\\end{aligned}`:X,displayMode:!0}:null}const P=j.trim();P&&!P.startsWith("\\label{")&&T.push(P)}}return null}function oe(a){return String(a).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function J(a){for(let n=0;n<a.length;n++)if(a[n]==="%"){let e=0,r=n-1;for(;r>=0&&a[r]==="\\";)e++,r--;if(e%2===0)return a.slice(0,n)}return a}function Oe(a,n,e={}){try{return Ot.renderToString(a.trim(),{displayMode:n,throwOnError:!1,strict:!1,trust:!1,macros:{...e}})}catch{return`<span style="color:#dc2626;font-family:monospace">${oe(a)}</span>`}}function Qe(a){const n={},e=/\\(?:re)?newcommand\*?\{\\([a-zA-Z]+)\}(?:\[\d+\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g,r=/\\DeclareMathOperator\*?\{\\([a-zA-Z]+)\}\{([^{}]+)\}/g;for(const[d,h]of Object.entries(a||{})){if(!d.toLowerCase().endsWith(".tex")&&!d.toLowerCase().endsWith(".sty"))continue;let k;for(;(k=e.exec(h))!==null;)n[`\\${k[1]}`]=k[2];for(;(k=r.exec(h))!==null;)n[`\\${k[1]}`]=`\\operatorname{${k[2]}}`}return n}function Qt(a,n,e={}){return Oe(a,n,e)}function De(a){const n=[],e=new Map,r=/@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\s*\}/g,d=/(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")/gi;for(const[h,k]of Object.entries(a)){if(!h.toLowerCase().endsWith(".bib"))continue;let C;for(;(C=r.exec(k))!==null;){const l=C[1].toLowerCase(),v=C[2].trim(),T=C[3],B={type:l,key:v,file:h,author:"",title:"",venue:"",year:""};let j;for(;(j=d.exec(T))!==null;){const P=j[1].toLowerCase(),X=(j[2]??j[3]??"").replace(/\s+/g," ").replace(/[{}]/g,"").trim();P==="author"?B.author=X:P==="title"?B.title=X:(P==="journal"||P==="booktitle"||P==="publisher")&&!B.venue?B.venue=X:P==="year"&&(B.year=X)}n.push(B),e.set(v,B)}}return{entries:n,byKey:e}}function Jt(a){const n=[],e=[],r=/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/,d=/\\label\{([^}]+)\}/g;for(const[h,k]of Object.entries(a)){if(!h.toLowerCase().endsWith(".tex"))continue;const C=k.split(`
`);for(let l=0;l<C.length;l++){const v=J(C[l]),T=v.match(r);if(T){const j={part:1,chapter:1,section:1,subsection:2,subsubsection:3};n.push({file:h,line:l+1,level:j[T[1]]||1,title:T[2].replace(/\\[a-zA-Z]+\{([^}]*)\}/g,"$1").trim()})}let B;for(;(B=d.exec(v))!==null;)e.push({key:B[1].trim(),file:h,line:l+1})}}return{outline:n,labels:e}}function ae(a,n){const e=a.indexOf(n);if(e<0)return null;let r=a.slice(e+n.length).trimStart();if(r.startsWith("[")){const k=r.indexOf("]");k>=0&&(r=r.slice(k+1).trimStart())}if(!r.startsWith("{"))return null;let d=0,h="";for(let k=0;k<r.length;k++){const C=r[k];if(C==="{")d++,d>1&&(h+=C);else if(C==="}"){if(d--,d===0)return h;h+=C}else h+=C}return null}function Je(a,n,e=new Set){const r=n[a];if(typeof r!="string")return[];const d=[],h=r.split(`
`),k=/\\(?:input|include)\{([^}]+)\}/;for(let C=0;C<h.length;C++){const l=h[C],T=J(l).match(k);if(T){const B=T[1].trim().replace(/\\/g,"/"),j=n[B]!==void 0?B:n[`${B}.tex`]!==void 0?`${B}.tex`:null;if(j&&!e.has(j)){e.add(j),d.push(...Je(j,n,e)),e.delete(j);continue}}d.push({file:a,line:C+1,text:l})}return d}function en({mainFile:a,filesContentMap:n,fileEntries:e,projectId:r}){const d=Je(a,n);if(d.length===0)return`<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${oe(a)}</code> to see live preview.</p></div>`;const{byKey:h}=De(n),k=Qe(n),C=new Map(e.map(g=>[g.path,g]));let l="",v="",T=new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});const B=new Map;let j=0,P=0,X=0,le=0,re=0,Z=0,Y="1",R=!1;for(const g of d){const D=J(g.text).trim();if(D.includes("\\begin{document}")){R=!0;continue}if(D.includes("\\end{document}"))break;if(!R){const y=ae(D,"\\title");y!==null&&(l=y);const L=ae(D,"\\author");L!==null&&(v=L);const W=ae(D,"\\date");W!==null&&(T=W.replace(/\\today/g,T));continue}D.includes("\\section{")||D.includes("\\chapter{")?(j++,P=0,X=0,Y=`${j}`):D.includes("\\subsection{")?(P++,X=0,Y=`${j}.${P}`):D.includes("\\subsubsection{")?(X++,Y=`${j}.${P}.${X}`):D.includes("\\begin{equation}")||D.includes("\\begin{align}")?(le++,Y=`${le}`):D.includes("\\begin{table}")?(re++,Y=`${re}`):D.includes("\\begin{figure}")&&(Z++,Y=`${Z}`);for(const y of D.matchAll(/\\label\{([^}]+)\}/g))B.set(y[1].trim(),Y)}const F=[],H=new Set;function A(g){const D=[];let y=g.replace(/\$([^$]+)\$/g,(L,W)=>{const pe=D.length;return D.push(Oe(W,!1,k)),`@@MATH${pe}@@`});y=oe(y),y=y.replace(/\\today\b/g,oe(T)).replace(/\\\\/g,"<br/>").replace(/\\quad\b/g,"&emsp;").replace(/\\qquad\b/g,"&emsp;&emsp;").replace(/~/g,"&nbsp;").replace(/\\%/g,"%").replace(/\\&amp;/g,"&amp;").replace(/\\\$/g,"$").replace(/\\_/g,"_").replace(/\\#/g,"#").replace(/---/g,"&mdash;").replace(/--/g,"&ndash;"),y=y.replace(/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g,(L,W)=>`<span style="color:#0f766e;font-weight:600">[${W.split(",").map(se=>se.trim()).filter(Boolean).map(se=>(H.has(se)||(H.add(se),F.push(se)),F.indexOf(se)+1)).join(", ")}]</span>`),y=y.replace(/\\eqref\{([^}]+)\}/g,(L,W)=>`<span style="color:#1d4ed8">(${B.get(W.trim())??"??"})</span>`),y=y.replace(/\\ref\{([^}]+)\}/g,(L,W)=>`<span style="color:#1d4ed8">${B.get(W.trim())??"??"}</span>`);for(let L=0;L<3;L++)y=y.replace(/\\textbf\{([^{}]*)\}/g,"<strong>$1</strong>").replace(/\\textit\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\emph\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\texttt\{([^{}]*)\}/g,'<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>').replace(/\\underline\{([^{}]*)\}/g,"<u>$1</u>").replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$2</a>').replace(/\\url\{([^}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\\label\{[^}]*\}/g,"");return y=y.replace(/@@MATH(\d+)@@/g,(L,W)=>D[Number(W)]||""),y}const U=[];let ne=!1,ce=[],ie=null,de=0,we=0,ke=0,ze=0,ue=0,Ie=0;const N=()=>{ce.length>0&&ie&&(U.push(`<p data-src-file="${oe(ie.file)}" data-src-line="${ie.line}">${A(ce.join(" "))}</p>`),ce=[],ie=null)};for(let g=0;g<d.length;g++){const D=d[g],y=J(D.text).trim(),L=`data-src-file="${oe(D.file)}" data-src-line="${D.line}"`;if(y.includes("\\begin{document}")){ne=!0;continue}if(y.includes("\\end{document}")){N();break}if(!ne)continue;if(!y){N();continue}if(y.includes("\\maketitle")){N(),l&&U.push(`<div class="paper-title-block" ${L}>
            <h1>${A(l)}</h1>
            ${v?`<div class="paper-author">${A(v)}</div>`:""}
            ${T?`<div class="paper-date">${A(T)}</div>`:""}
          </div>`);continue}if(y.includes("\\begin{abstract}")){N();const O=[];for(g++;g<d.length&&!J(d[g].text).includes("\\end{abstract}");){const q=J(d[g].text).trim();q&&O.push(q),g++}U.push(`<div class="paper-abstract" ${L}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${A(O.join(" "))}</div>
        </div>`);continue}if(y.includes("\\begin{verbatim}")||y.includes("\\begin{lstlisting}")){N();const O=y.includes("lstlisting")?"\\end{lstlisting}":"\\end{verbatim}",q=[];for(g++;g<d.length&&!d[g].text.includes(O);)q.push(d[g].text),g++;U.push(`<pre class="paper-verbatim" ${L}><code>${oe(q.join(`
`))}</code></pre>`);continue}if(y.includes("\\begin{equation}")||y.includes("\\begin{equation*}")||y.includes("\\begin{align}")||y.includes("\\begin{align*}")||y.startsWith("\\[")||y.startsWith("$$")){N();const O=y.includes("\\begin{equation}")||y.includes("\\begin{align}"),q=y.includes("\\begin{align"),Q=y.includes("\\begin{equation*}")?"\\end{equation*}":y.includes("\\begin{equation}")?"\\end{equation}":y.includes("\\begin{align*}")?"\\end{align*}":y.includes("\\begin{align}")?"\\end{align}":y.startsWith("\\[")?"\\]":"$$";let K="";if(Q==="$$"&&y.length>2&&y.slice(2).includes("$$")||Q==="\\]"&&y.includes("\\]"))K=y.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g,"");else{const V=[];for(g++;g<d.length&&!J(d[g].text).includes(Q);){const G=J(d[g].text).trim();G&&!G.startsWith("\\label{")&&V.push(G),g++}K=q?`\\begin{aligned}${V.join(`
`)}\\end{aligned}`:V.join(`
`)}const ee=O?`<span class="paper-eq-num">(${++ze})</span>`:"";U.push(`<div class="paper-eq-row" ${L}><div class="paper-eq-body">${Oe(K,!0,k)}</div>${ee}</div>`);continue}if(y.includes("\\begin{itemize}")||y.includes("\\begin{enumerate}")){N();const O=y.includes("enumerate")?"ol":"ul",q=O==="ol"?"\\end{enumerate}":"\\end{itemize}",Q=[];let K=null;for(g++;g<d.length&&!J(d[g].text).includes(q);){const V=d[g],G=J(V.text).trim();G.startsWith("\\item")?(K&&Q.push(K),K={file:V.file,line:V.line,text:G.replace(/^\\item(?:\[[^\]]*\])?\s*/,"")}):G&&K&&(K.text+=" "+G),g++}K&&Q.push(K);const ee=Q.map(V=>`<li data-src-file="${oe(V.file)}" data-src-line="${V.line}">${A(V.text)}</li>`).join("");U.push(`<${O}>${ee}</${O}>`);continue}if(y.includes("\\begin{quote}")){N();const O=[];for(g++;g<d.length&&!J(d[g].text).includes("\\end{quote}");){const q=J(d[g].text).trim();q&&O.push(q),g++}U.push(`<blockquote class="paper-quote" ${L}>${A(O.join(" "))}</blockquote>`);continue}const W=y.match(/\\begin\{(theorem|lemma|proposition|corollary|definition|remark|example|proof)\}(?:\[([^\]]+)\])?/);if(W){N();const O=W[1],q=W[2]?` (${A(W[2])})`:"",Q=`\\end{${O}}`,K=[];for(g++;g<d.length&&!J(d[g].text).includes(Q);){const V=J(d[g].text).trim();V&&!V.startsWith("\\label{")&&K.push(V),g++}const ee=O[0].toUpperCase()+O.slice(1);O==="proof"?U.push(`<div class="paper-proof" ${L}><em>${ee}${q}.</em> ${A(K.join(" "))}<span class="paper-qed">&#9633;</span><div style="clear:both"></div></div>`):U.push(`<div class="paper-theorem" ${L}><span class="paper-theorem-head">${ee}${q}.</span>${A(K.join(" "))}</div>`);continue}if(y.includes("\\begin{table}")||y.includes("\\begin{tabular}")){N();const O=y.includes("\\begin{table}"),q=O?"\\end{table}":"\\end{tabular}";O&&ue++;let Q="";const K=[];let ee=y.includes("\\begin{tabular}");for(g++;g<d.length&&!J(d[g].text).includes(q);){const G=J(d[g].text).trim(),Ce=ae(G,"\\caption");if(Ce!==null&&(Q=Ce),G.includes("\\begin{tabular}")){ee=!0,g++;continue}if(G.includes("\\end{tabular}")){ee=!1,g++;continue}if(ee&&G&&!/^\\(?:toprule|midrule|bottomrule|hline)/.test(G)){const i=G.replace(/\\\\\s*$/,"").trim();i&&K.push(i.split("&").map(u=>u.trim()))}g++}const V=K.map((G,Ce)=>`<tr>${G.map(i=>Ce===0?`<th>${A(i)}</th>`:`<td>${A(i)}</td>`).join("")}</tr>`).join("");U.push(`<div class="paper-table-wrap" ${L}>
          ${Q?`<div class="paper-caption"><strong>Table ${Math.max(ue,1)}:</strong> ${A(Q)}</div>`:""}
          <table class="paper-table">${V}</table>
        </div>`);continue}if(y.includes("\\begin{figure}")){N(),Ie++;let O="",q="";for(g++;g<d.length&&!J(d[g].text).includes("\\end{figure}");){const ee=J(d[g].text).trim(),V=ae(ee,"\\caption");V!==null&&(O=V);const G=ee.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);G&&(q=G[1].trim()),g++}const Q=tn(q,C),K=Q?`<img src="/api/projects/${encodeURIComponent(r)}/files/${encodeURIComponent(Q.id)}/raw" alt="${oe(O||q)}" />`:`<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${oe(q)}</code></div>`;U.push(`<figure class="paper-figure" ${L}>
          ${K}
          ${O?`<figcaption class="paper-caption"><strong>Figure ${Ie}:</strong> ${A(O)}</figcaption>`:""}
        </figure>`);continue}const pe=ae(y,"\\section*")??ae(y,"\\chapter*");if(pe!==null){N(),U.push(`<h2 ${L}>${A(pe)}</h2>`);continue}const Ee=ae(y,"\\section")??ae(y,"\\chapter");if(Ee!==null){N(),de++,we=0,ke=0,U.push(`<h2 ${L}>${de}. ${A(Ee)}</h2>`);continue}const se=ae(y,"\\subsection*");if(se!==null){N(),U.push(`<h3 ${L}>${A(se)}</h3>`);continue}const ye=ae(y,"\\subsection");if(ye!==null){N(),we++,ke=0,U.push(`<h3 ${L}>${de}.${we} ${A(ye)}</h3>`);continue}const Be=ae(y,"\\subsubsection*")??ae(y,"\\subsubsection");if(Be!==null){N();const O=y.includes("\\subsubsection*")?"":`${de}.${we}.${++ke} `;U.push(`<h4 ${L}>${O}${A(Be)}</h4>`);continue}/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(y)||(ie||(ie={file:D.file,line:D.line}),ce.push(y))}if(N(),F.length>0){const g=F.map((D,y)=>{const L=h.get(D);if(!L)return`<li>[${y+1}] <em>Undefined citation: ${oe(D)}</em></li>`;const W=[L.author,L.title?`&ldquo;${oe(L.title)}&rdquo;`:"",L.venue,L.year?`(${oe(L.year)})`:""].filter(Boolean);return`<li style="margin-bottom:5px"><strong>[${y+1}]</strong> ${W.join(", ")}</li>`}).join("");U.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${g}</ul>`)}return`<div class="paper-sheet">${U.join(`
`)}</div>`}function tn(a,n){if(!a)return null;const e=a.replace(/\\/g,"/");if(n.has(e))return n.get(e);for(const r of["png","jpg","jpeg","webp","svg","gif"])if(n.has(`${e}.${r}`))return n.get(`${e}.${r}`);return null}const nn=[{name:"Greek",items:[["α","\\alpha"],["β","\\beta"],["γ","\\gamma"],["δ","\\delta"],["ε","\\epsilon"],["θ","\\theta"],["λ","\\lambda"],["μ","\\mu"],["π","\\pi"],["σ","\\sigma"],["τ","\\tau"],["φ","\\phi"],["ω","\\omega"],["Δ","\\Delta"],["Ω","\\Omega"]]},{name:"Calculus & Logic",items:[["∑","\\sum_{i=1}^{n} "],["∏","\\prod_{i=1}^{n} "],["∫","\\int_{a}^{b} "],["∂","\\partial "],["∇","\\nabla "],["∞","\\infty"],["√","\\sqrt{}"],["∀","\\forall "],["∃","\\exists "],["∈","\\in "],["≤","\\leq "],["≥","\\geq "],["≠","\\neq "],["≈","\\approx "],["→","\\rightarrow "]]},{name:"Quick Math Templates",items:[["a/b","\\frac{a}{b}"],["x²","x^{2}"],["xᵢ","x_{i}"],["‖x‖","\\|x\\|_2"],["( )","\\left(  \\right)"]]}];function an(a=3,n=3){let e="";for(let r=0;r<a;r++){e+="<tr>";for(let d=0;d<n;d++){const h=r===0?`Header ${d+1}`:`R${r}C${d+1}`;e+=`<td><input type="text" class="tb-cell" data-r="${r}" data-c="${d}" value="${h}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`}e+="</tr>"}return`
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${m("tableBuilder")}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${a}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${n}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">Resize</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${e}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center">${m("insertTable")}</button>
    </div>
  `}function on(a,n,e){const d=["\\begin{table}[h]","\\centering","\\caption{Table caption}","\\label{tab:custom}",`\\begin{tabular}{${"l"+"c".repeat(Math.max(n-1,0))}}`,"\\toprule"];for(let h=0;h<a;h++){const k=[];for(let C=0;C<n;C++)k.push(e[`${h}:${C}`]||"");d.push(`${k.join(" & ")} \\\\`),h===0&&d.push("\\midrule")}return d.push("\\bottomrule","\\end{tabular}","\\end{table}",""),d.join(`
`)}function sn({type:a,key:n,author:e,title:r,venue:d,year:h}){const k=(n||"ref2026").replace(/[^a-zA-Z0-9_:-]/g,"");return`
@${a}{${k},
  author = {${e}},
  title  = {${r}},
  ${a==="inproceedings"?"booktitle":a==="book"?"publisher":"journal"} = {${d}},
  year   = {${h}}
}
`}const be=document.getElementById("app"),Le=["dark","light","sepia"];let he=localStorage.getItem("rustlatex.theme")||"dark";Le.includes(he)||(he="dark");document.documentElement.setAttribute("data-theme",he);function qe(){he=Le[(Le.indexOf(he)+1)%Le.length],localStorage.setItem("rustlatex.theme",he),document.documentElement.setAttribute("data-theme",he),tt()}function et(){Dt(Fe()==="en"?"vi":"en"),tt()}function t(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function x(a,n=2800){document.querySelectorAll(".toast").forEach(r=>r.remove());const e=document.createElement("div");e.className="toast",e.textContent=a,document.body.appendChild(e),setTimeout(()=>e.remove(),n)}async function _(a,n={}){const e={credentials:"same-origin",...n};e.body&&!(e.body instanceof FormData)&&typeof e.body=="object"&&(e.headers={"Content-Type":"application/json",...e.headers||{}},e.body=JSON.stringify(e.body));const r=await fetch(a,e),h=(r.headers.get("content-type")||"").includes("application/json")?await r.json():await r.text();if(!r.ok){const k=new Error(h&&h.message||`Request failed (${r.status})`);throw k.status=r.status,k.code=h&&h.error,k}return h}function ge(a){window.location.pathname!==a&&window.history.pushState({},"",a),Ae()}window.addEventListener("popstate",()=>Ae());let Re=null;function ln(){Re&&(Re(),Re=null)}function tt(){Ae()}async function Ae(){ln();const a=window.location.pathname,n=a.match(/^\/project\/([^/]+)$/);if(n){await cn(decodeURIComponent(n[1]));return}const e=a.match(/^\/invite\/([^/]+)$/);if(e){await rn(decodeURIComponent(e[1]));return}await nt()}async function nt(){var a;be.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>';try{const[n,e]=await Promise.all([_("/api/capabilities"),_("/api/session")]),r=n.templates||[],d=n.engines||[],h=e.projects||[];let k=((a=r[0])==null?void 0:a.id)||"article";const C=d.filter(v=>v.available&&v.id!=="auto").map(v=>v.name);be.innerHTML=`
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${t(m("mitBadge"))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${t(C.join(", "))}">⚙ ${t(C[0]||"Rust Fast-PDF")}</span>
            <button id="btn-theme" class="sm">Theme: ${t(he)}</button>
            <button id="btn-lang" class="sm">${Fe().toUpperCase()}</button>
          </div>
        </div>

        <div class="dash-hero">
          <div>
            <span class="badge accent">v${t(n.version)} · Yrs CRDT + SQLite + KaTeX</span>
            <h1>Collaborative LaTeX.<br/>Fast, Lightweight, Forever Free.</h1>
            <p>${t(m("tagline"))}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <form id="create-project-form" class="create-card">
              <strong style="font-size:13.5px">${t(m("newProject"))}</strong>
              <input type="text" id="new-title" placeholder="${t(m("projectTitlePlaceholder"))}" value="" required />
              <input type="text" id="new-owner" placeholder="${t(m("authorNamePlaceholder"))}" value="${t(e.display_name||"")}" />
              <button type="submit" class="primary" style="justify-content:center">${t(m("createBtn"))}</button>
            </form>

            <div class="zip-card">
              <strong style="font-size:13.5px">${t(m("importZip"))}</strong>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="file" id="zip-input" accept=".zip" style="display:none" />
                <button type="button" id="btn-import-zip" style="flex:1;justify-content:center">📦 ${t(m("uploadZipBtn"))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="dash-section-title">
          <span>${t(m("templatesTitle"))}</span>
        </div>
        <div class="template-grid" id="template-grid">
          ${r.map((v,T)=>`
            <div class="template-card ${T===0?"selected":""}" data-template="${t(v.id)}">
              <h3>${t(v.name)}</h3>
              <p>${t(v.description)}</p>
            </div>
          `).join("")}
        </div>

        <div class="dash-section-title">
          <span>${t(m("yourProjects"))} (${h.length})</span>
        </div>
        ${h.length===0?`<div style="padding:28px;text-align:center;color:var(--text-muted);background:var(--bg-elevated);border:1px dashed var(--border);border-radius:12px">${t(m("noProjects"))}</div>`:`<div class="project-grid">
                ${h.map(v=>`
                  <div class="project-card">
                    <div class="project-card-head">
                      <h3>${t(v.title)}</h3>
                      <span class="badge ${v.role==="owner"?"accent":""}">${t(v.role==="owner"?m("owner"):m("editor"))}</span>
                    </div>
                    <div class="project-card-meta">
                      <span>📄 ${t(v.main_file)}</span>
                      <span>· ${v.file_count} ${t(m("filesCount"))}</span>
                      <span>· ${t(m("rev"))} #${v.revision}</span>
                    </div>
                    <div class="project-card-actions">
                      <button class="primary sm btn-open-proj" data-id="${t(v.id)}" style="flex:1;justify-content:center">${t(m("openBtn"))}</button>
                      ${v.role==="owner"?`<button class="danger sm btn-del-proj" data-id="${t(v.id)}">${t(m("deleteBtn"))}</button>`:""}
                    </div>
                  </div>
                `).join("")}
              </div>`}
      </div>
    `,document.getElementById("btn-theme").onclick=qe,document.getElementById("btn-lang").onclick=et,document.querySelectorAll(".template-card").forEach(v=>{v.onclick=()=>{k=v.dataset.template,document.querySelectorAll(".template-card").forEach(B=>B.classList.remove("selected")),v.classList.add("selected");const T=document.getElementById("new-title");T.value.trim()||(T.placeholder=v.querySelector("h3").textContent)}}),document.getElementById("create-project-form").onsubmit=async v=>{v.preventDefault();const T=document.getElementById("new-title").value.trim()||"Untitled LaTeX Project",B=document.getElementById("new-owner").value.trim()||"Owner";try{const j=await _("/api/projects",{method:"POST",body:{title:T,owner_name:B,template:k}});ge(`/project/${j.project.id}`)}catch(j){x(j.message)}};const l=document.getElementById("zip-input");document.getElementById("btn-import-zip").onclick=()=>l.click(),l.onchange=async()=>{var j;const v=(j=l.files)==null?void 0:j[0];if(!v)return;const T=new FormData;T.append("file",v);const B=document.getElementById("new-owner").value.trim()||"Owner";T.append("owner_name",B);try{x("Importing ZIP archive…");const P=await _("/api/projects/import-zip",{method:"POST",body:T});ge(`/project/${P.project.id}`)}catch(P){x(P.message)}finally{l.value=""}},document.querySelectorAll(".btn-open-proj").forEach(v=>{v.onclick=()=>ge(`/project/${v.dataset.id}`)}),document.querySelectorAll(".btn-del-proj").forEach(v=>{v.onclick=async()=>{if(confirm("Delete this project permanently?"))try{await _(`/api/projects/${v.dataset.id}`,{method:"DELETE"}),nt()}catch(T){x(T.message)}}})}catch(n){be.innerHTML=`<div class="dashboard"><p style="color:var(--red)">Failed to load: ${t(n.message)}</p></div>`}}async function rn(a){be.innerHTML='<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>';try{const n=await _(`/api/invites/${encodeURIComponent(a)}`);if(!n.valid){const e=n.revoked?m("inviteRevoked"):n.expired?m("inviteExpired"):"This invitation link is no longer valid.";be.innerHTML=`
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${t(n.project_title)}</h2>
            <div class="badge red">${t(e)}</div>
            <button id="btn-go-home">${t(m("backDashboard"))}</button>
          </div>
        </div>
      `,document.getElementById("btn-go-home").onclick=()=>ge("/");return}be.innerHTML=`
      <div class="invite-page">
        <form id="join-form" class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <div>
            <div style="font-size:12px;color:var(--text-muted)">${t(m("inviteHeading"))}</div>
            <h2 style="margin-top:4px">${t(n.project_title)}</h2>
            ${n.label?`<span class="badge accent" style="margin-top:6px">${t(n.label)}</span>`:""}
          </div>
          <label style="display:flex;flex-direction:column;gap:5px">
            <span style="font-size:12px;color:var(--text-muted)">${t(m("authorNamePlaceholder"))}</span>
            <input type="text" id="join-name" placeholder="e.g. Linh, David…" required autofocus />
          </label>
          <button type="submit" class="primary" style="justify-content:center">${t(m("joinProject"))}</button>
        </form>
      </div>
    `,document.getElementById("join-form").onsubmit=async e=>{e.preventDefault();const r=document.getElementById("join-name").value.trim();try{const d=await _(`/api/invites/${encodeURIComponent(a)}/redeem`,{method:"POST",body:{display_name:r}});ge(`/project/${d.project.id}`)}catch(d){x(d.message)}}}catch(n){be.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${t(m("inviteInvalid"))}</h2>
          <p style="color:var(--text-muted)">${t(n.message)}</p>
          <button id="btn-go-home">${t(m("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-go-home").onclick=()=>ge("/")}}async function cn(a){be.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>';let n;try{n=await _(`/api/projects/${encodeURIComponent(a)}`)}catch(i){be.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${t(i.message)}</p>
          <button id="btn-back" class="primary">${t(m("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-back").onclick=()=>ge("/");return}const e={project:n.project,me:n.me,files:n.files||[],members:n.members||[],invites:n.invites||[],latestBuild:n.latest_build||null,comments:n.comments||[],snapshots:n.snapshots||[],chatMessages:n.chat_messages||[],proposals:n.proposals||[],mcpTokens:n.mcp_tokens||[],mcpAudit:n.mcp_audit||[],aiSubTab:"proposals",aiLastReply:"",aiBusy:!1,unreadChat:0,availableEngines:n.available_engines||[],isReadOnly:n.me.role==="viewer",fontSize:Number(localStorage.getItem("rustlatex.fontSize"))||13.5,wordWrap:localStorage.getItem("rustlatex.wordWrap")!=="false",searchQuery:"",searchResults:[],filesContentMap:{},activeFileId:null,sidebarTab:"files",previewMode:"instant",syncStatus:"connecting",accessRevoked:!1,isCompiling:!1,onlinePeers:[],cursor:{line:1,col:1},wordCount:0,diagCollapsed:!0,diagShowRaw:!1,zenMode:!1,autoCompile:!1,tbRows:3,tbCols:3,pdfCacheBust:Date.now()};await Promise.all(e.files.filter(i=>!i.is_binary).map(async i=>{try{const u=await _(`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(i.id)}`);typeof u.content=="string"&&(e.filesContentMap[i.path]=u.content)}catch{}}));const r=e.files.find(i=>i.path===e.project.main_file)||e.files.find(i=>!i.is_binary)||e.files[0];e.activeFileId=r?r.id:null,be.innerHTML=`
    <div class="ide-shell">
      <header class="topbar">
        <div class="topbar-left">
          <button id="btn-back-dash" class="ghost sm" title="${t(m("backDashboard"))}">← ${t(m("backDashboard"))}</button>
          <input id="proj-title" type="text" class="project-title-input" value="${t(e.project.title)}" ${e.me.role!=="owner"?"readonly":""} />
          <span id="sync-badge" class="badge">…</span>
          ${e.isReadOnly?`<span class="badge amber">${t(m("readOnlyBadge"))}</span>`:""}
        </div>
        <div class="topbar-center">
          <div id="avatar-stack" class="avatar-stack"></div>
          <button id="btn-share" class="sm">👥 ${t(m("share"))}</button>
          <button id="btn-history" class="sm">🕘 ${t(m("history"))}</button>
          <button id="btn-git-mcp" class="sm">⚡ ${t(m("gitMcp"))}</button>
          <button id="btn-export-zip" class="sm">📦 ${t(m("exportZip"))}</button>
          <button id="btn-download-pdf" class="sm">⬇ ${t(m("downloadPdf"))}</button>
        </div>
        <div class="topbar-right">
          <select id="engine-select" title="${t(m("engine"))}" style="padding:4px 7px;font-size:12px">
            ${e.availableEngines.map(i=>`<option value="${t(i.id)}" ${i.id===e.project.compiler?"selected":""} ${i.available?"":"disabled"}>${t(i.name)}${i.available?"":" (N/A)"}</option>`).join("")}
          </select>
          <label class="auto-toggle" title="Auto-compile PDF after edits settle">
            <input type="checkbox" id="toggle-autocompile" />
            <span>${t(m("autoCompile"))}</span>
          </label>
          <button id="btn-compile" class="primary sm">▶ ${t(m("compile"))}</button>
          <button id="btn-theme" class="ghost sm" title="Theme">◐</button>
          <button id="btn-lang" class="ghost sm">${Fe().toUpperCase()}</button>
        </div>
      </header>

      <div id="revoked-banner" class="revoked-alert" style="display:none">
        <span>⚠ ${t(m("revokedBanner"))}</span>
        <button id="btn-revoked-home" class="sm">${t(m("backDashboard"))}</button>
      </div>

      <div id="ide-body" class="ide-body">
        <aside class="activity-rail">
          <button class="rail-btn active" data-tab="files" title="${t(m("tabFiles"))}">📁</button>
          <button class="rail-btn" data-tab="search" title="${t(m("tabSearch"))} (Ctrl+Shift+F)">🔍</button>
          <button class="rail-btn" data-tab="outline" title="${t(m("tabOutline"))}">☰</button>
          <button class="rail-btn" data-tab="bibtex" title="${t(m("tabBibtex"))}">📚</button>
          <button class="rail-btn" data-tab="symbols" title="${t(m("tabSymbols"))}">∑</button>
          <button class="rail-btn" data-tab="comments" title="${t(m("tabComments"))}">💬<span id="comments-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="chat" title="${t(m("tabChat"))}">🗨<span id="chat-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="ai" title="${t(m("tabAi"))}">🤖<span id="proposals-badge" class="rail-badge" style="display:none">0</span></button>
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
                <button class="ghost sm" id="fmt-comment" title="${t(m("addComment"))}">💬+</button>
              </div>
              <div class="editor-toolbar-group">
                <span id="active-file-label" class="badge" style="font-family:var(--font-mono)"></span>
                <button class="ghost sm" id="btn-font-dec" title="Smaller font">A-</button>
                <button class="ghost sm" id="btn-font-inc" title="Larger font">A+</button>
                <button class="ghost sm" id="btn-wrap" title="Toggle word wrap">↩</button>
                <button class="ghost sm" id="btn-cmd-palette" title="${t(m("commandPalette"))}">⌘K</button>
                <button class="ghost sm" id="btn-zen" title="${t(m("zenMode"))}">⛶</button>
              </div>
            </div>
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
                <button id="mode-instant" class="active">⚡ ${t(m("instantPreview"))}</button>
                <button id="mode-pdf">📄 ${t(m("compiledPdf"))}</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
                <button id="btn-print-katex" class="ghost sm" title="${t(m("printPdf"))}">🖨</button>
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
          <span id="sb-words">0 ${t(m("words"))}</span>
          <span id="sb-main">Main: ${t(e.project.main_file)}</span>
        </div>
        <div class="statusbar-group">
          <span id="sb-rev">${t(m("rev"))} #${e.project.revision}</span>
          <span>RustLaTex · MIT</span>
        </div>
      </footer>
    </div>
    <div id="modal-root"></div>
    <input type="file" id="hidden-file-upload" multiple style="display:none" />
  `;let d=null,h=null,k=null,C=0,l=null,v=!1;window.__rustlatexGetFullDoc=()=>l?l.getText():null;function T(i){return e.accessRevoked||!d||d.readyState!==WebSocket.OPEN?!1:(d.send(JSON.stringify(i)),!0)}function B(){const i=document.getElementById("sync-badge");if(!i)return;e.syncStatus==="revoked"?(i.className="badge red",i.innerHTML=`<span class="dot"></span> ${t(m("revoked"))}`):e.syncStatus==="offline"?(i.className="badge amber",i.innerHTML=`<span class="dot"></span> ${t(m("offline"))}`):e.syncStatus==="syncing"?(i.className="badge amber",i.innerHTML=`<span class="dot"></span> ${t(m("syncing"))}`):e.syncStatus==="synced"?(i.className="badge accent",i.innerHTML=`<span class="dot"></span> ${t(m("synced"))} · #${e.project.revision}`):(i.className="badge",i.innerHTML=`<span class="dot"></span> ${t(m("connecting"))}`);const u=document.getElementById("sb-rev");u&&(u.textContent=`${m("rev")} #${e.project.revision}`)}function j(){if(v||e.accessRevoked||d&&(d.readyState===WebSocket.OPEN||d.readyState===WebSocket.CONNECTING))return;const u=`${window.location.protocol==="https:"?"wss:":"ws:"}//${window.location.host}/ws/projects/${encodeURIComponent(a)}`;d=new WebSocket(u),d.onopen=()=>{C=0,e.syncStatus=l!=null&&l.hasPendingEdits()?"syncing":"synced",B(),l&&l.requestServerSync()},d.onmessage=async f=>{let c;try{c=JSON.parse(f.data)}catch{return}switch(c.type){case"welcome":typeof c.revision=="number"&&(e.project.revision=c.revision),c.last_good_revision!==void 0&&(e.project.last_good_revision=c.last_good_revision),B(),U();break;case"presence":e.onlinePeers=c.peers||[],D();break;case"sync_state":typeof c.revision=="number"&&(e.project.revision=c.revision),l&&l.fileId===c.file_id&&l.handleServerSyncState(c.update_b64,c.server_sv_b64),B();break;case"ack":typeof c.revision=="number"&&(e.project.revision=c.revision),l&&l.fileId===c.file_id&&l.handleAck(c.client_msg_id),B(),U();break;case"doc_update":if(typeof c.revision=="number"&&(e.project.revision=c.revision),l&&l.fileId===c.file_id)l.handleRemoteUpdate(c.update_b64);else{const s=e.files.find(o=>o.id===c.file_id);s&&!s.is_binary&&_(`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(s.id)}`).then(o=>{typeof o.content=="string"&&(e.filesContentMap[s.path]=o.content,H())}).catch(()=>{})}B(),U();break;case"awareness_update":l&&l.fileId===c.file_id&&l.handleRemoteAwareness(c.update_b64);break;case"awareness_remove":l&&l.fileId===c.file_id&&l.handleRemoveAwareness(c.client_ids);break;case"file_changed":case"files_uploaded":case"project_restored":await R(c.type==="project_restored"),c.type==="project_restored"&&x(`Restored snapshot by ${c.restored_by||"teammate"}`);break;case"project_updated":if(c.project){e.project=c.project;const s=document.getElementById("proj-title");s&&document.activeElement!==s&&(s.value=e.project.title);const o=document.getElementById("sb-main");o&&(o.textContent=`Main: ${e.project.main_file}`),g(),H()}break;case"build_started":e.isCompiling=!0,e.latestBuild=c.build,ce();break;case"build_finished":e.isCompiling=!1,e.latestBuild=c.build,c.project&&(e.project=c.project),e.pdfCacheBust=Date.now(),ce(),de(c.build.status==="failed"),U(),e.previewMode==="pdf"&&ne();break;case"comment_added":c.comment&&!e.comments.some(s=>s.id===c.comment.id)&&(e.comments.unshift(c.comment),ue(),e.sidebarTab==="comments"&&g());break;case"comment_updated":c.comment&&(e.comments=e.comments.map(s=>s.id===c.comment.id?c.comment:s),ue(),e.sidebarTab==="comments"&&g());break;case"comment_deleted":e.comments=e.comments.filter(s=>s.id!==c.comment_id),ue(),e.sidebarTab==="comments"&&g();break;case"snapshot_created":c.snapshot&&!e.snapshots.some(s=>s.id===c.snapshot.id)&&e.snapshots.unshift(c.snapshot);break;case"chat_message":c.message&&!e.chatMessages.some(s=>s.id===c.message.id)&&(e.chatMessages.push(c.message),e.sidebarTab==="chat"?g():c.message.author_member_id!==e.me.id&&(e.unreadChat++,Ie()));break;case"proposal_created":c.proposal&&!e.proposals.some(s=>s.id===c.proposal.id)&&(e.proposals.unshift(c.proposal),N(),x(`🤖 New AI Proposal: ${c.proposal.title}`),e.sidebarTab==="ai"&&g());break;case"proposal_updated":c.proposal&&(e.proposals=e.proposals.map(s=>s.id===c.proposal.id?c.proposal:s),N(),e.sidebarTab==="ai"&&g());break;case"mcp_audit":c.entry&&(e.mcpAudit.unshift(c.entry),e.mcpAudit.length>60&&e.mcpAudit.pop(),e.sidebarTab==="ai"&&e.aiSubTab==="feed"&&g());break;case"member_joined":c.member&&!e.members.some(s=>s.id===c.member.id)&&(e.members.push(c.member),x(`${c.member.display_name} joined the project`));break;case"member_revoked":e.members=e.members.map(s=>s.id===c.member_id?{...s,revoked_at:new Date().toISOString()}:s);break;case"revoked":P();break}},d.onclose=f=>{if(v)return;if(l==null||l.handleDisconnected(),f.code===4003||e.accessRevoked){P();return}e.syncStatus="offline",B();const c=Math.min(1e3*Math.pow(1.6,C++),8e3);h=setTimeout(j,c)}}function P(){e.accessRevoked=!0,e.syncStatus="revoked",h&&clearTimeout(h),B();const i=document.getElementById("revoked-banner");i&&(i.style.display="flex")}const X=()=>{e.accessRevoked||j()},le=()=>{e.accessRevoked||(e.syncStatus="offline",B())};window.addEventListener("online",X),window.addEventListener("offline",le),Re=()=>{v=!0,delete window.__rustlatexGetFullDoc,h&&clearTimeout(h),k&&clearTimeout(k),window.removeEventListener("online",X),window.removeEventListener("offline",le),l&&(l.destroy(),l=null),d&&(d.onclose=null,d.close(),d=null)};function re(){const{outline:i,labels:u}=Jt(e.filesContentMap),{entries:f}=De(e.filesContentMap),c=e.files.filter(o=>o.path.toLowerCase().endsWith(".tex")).map(o=>o.path),s=e.files.filter(o=>/\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(o.path)).map(o=>o.path);return{outline:i,labels:u,citations:f,texFiles:c,imageFiles:s}}function Z(i,u=null){const f=e.files.find(p=>p.id===i);if(!f)return;if(e.activeFileId===i&&l&&l.docEpoch===(f.doc_epoch||1)&&!f.is_binary){u&&l.jumpToLine(u);return}l&&(l.destroy(),l=null),e.activeFileId=i;const s=document.getElementById("editor-mount"),o=document.getElementById("active-file-label");if(o&&(o.textContent=f.path),g(),f.is_binary){const p=`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(f.id)}/raw`,b=f.mime_type.startsWith("image/");s.innerHTML=`
        <div class="binary-viewer">
          ${b?`<img src="${p}" alt="${t(f.path)}" />`:'<div style="font-size:48px">📎</div>'}
          <div style="font-family:var(--font-mono);font-size:13px">${t(f.path)} (${(f.size_bytes/1024).toFixed(1)} KB)</div>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-img-tex" class="primary sm">Copy \\includegraphics</button>
            <a href="${p}" download="${t(f.path.split("/").pop())}" style="text-decoration:none"><button class="sm">Download</button></a>
          </div>
        </div>
      `,document.getElementById("btn-copy-img-tex").onclick=()=>{var M;const $=`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{${f.path}}
\\caption{Caption}
\\end{figure}`;(M=navigator.clipboard)==null||M.writeText($),x("Copied \\includegraphics figure snippet!")};return}l=new Zt({mountEl:s,projectId:a,member:e.me,fileId:f.id,filePath:f.path,docEpoch:f.doc_epoch||1,readOnly:e.isReadOnly,fontSize:e.fontSize,wordWrap:e.wordWrap,sendWs:T,getProjectMeta:re,onTextChange:p=>{e.filesContentMap[f.path]=p,e.wordCount=Xt(p);const b=document.getElementById("sb-words");b&&(b.textContent=`${e.wordCount} ${m("words")}`),H(),(e.sidebarTab==="outline"||e.sidebarTab==="bibtex")&&ze(),e.autoCompile&&!e.accessRevoked&&(clearTimeout(k),k=setTimeout(()=>{!e.isCompiling&&!v&&ie(!0)},1200))},onCursorChange:p=>{e.cursor=p;const b=document.getElementById("sb-pos");b&&(b.textContent=`Ln ${p.line}, Col ${p.col}`),A(f.path,p.line)},onMathAtCursor:p=>{const b=document.getElementById("math-float");if(!b)return;if(!p||!p.tex){b.style.display="none";return}const $=Qe(e.filesContentMap);b.innerHTML=`<div class="math-float-label">Live KaTeX Preview</div>${Qt(p.tex,p.displayMode,$)}`,b.style.display="block"},onSyncStateChange:p=>{e.accessRevoked||(e.syncStatus=p,B())},onCompileShortcut:()=>ie(!1),onCommandPaletteShortcut:()=>Be(),onProjectSearchShortcut:()=>{e.sidebarTab="search",g(),setTimeout(()=>{var p;return(p=document.getElementById("proj-search-input"))==null?void 0:p.focus()},40)}}),u&&setTimeout(()=>l==null?void 0:l.jumpToLine(u),80)}function Y(i,u=null){const f=e.files.find(c=>c.path===i);f&&Z(f.id,u)}async function R(i=!1){try{const u=await _(`/api/projects/${encodeURIComponent(a)}`);e.project=u.project,e.files=u.files||[];const f={};await Promise.all(e.files.filter(o=>!o.is_binary).map(async o=>{const p=l&&l.fileId===o.id&&l.docEpoch!==(o.doc_epoch||1);if(!i&&!p&&l&&l.fileId===o.id){f[o.path]=l.getText();return}const b=await _(`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(o.id)}`);typeof b.content=="string"&&(f[o.path]=b.content)})),e.filesContentMap=f;const c=e.files.find(o=>o.id===e.activeFileId),s=c&&l&&l.docEpoch!==(c.doc_epoch||1);if(i||s||!c){l&&(l.destroy(),l=null);const o=c||e.files.find(p=>p.path===e.project.main_file)||e.files[0];o&&Z(o.id)}else g();H(),B()}catch{}}let F=null;function H(){e.previewMode==="instant"&&(clearTimeout(F),F=setTimeout(()=>{ne()},20))}function A(i,u){if(e.previewMode!=="instant")return;const f=document.querySelector("#preview-body .paper-sheet");if(!f)return;const c=f.querySelectorAll("[data-src-file][data-src-line]");let s=null,o=-1;for(const p of c){if(p.getAttribute("data-src-file")!==i)continue;const b=Number(p.getAttribute("data-src-line"));b<=u&&b>=o&&(o=b,s=p)}f.querySelectorAll(".paper-src-active").forEach(p=>p.classList.remove("paper-src-active")),s&&s.classList.add("paper-src-active")}function U(){const i=document.getElementById("preview-meta"),u=document.getElementById("preview-banner-slot");if(!i||!u)return;const f=e.latestBuild,c=e.project.last_good_revision,s=e.project.revision;let o=[];c!=null&&o.push(`<span class="badge accent">PDF rev #${c}</span>`),f&&f.duration_ms!=null&&o.push(`<span class="badge">${t(f.engine)} · ${f.duration_ms}ms</span>`),i.innerHTML=o.join("");let p="";if(f&&f.status==="failed"){const M=(f.diagnostics||[]).filter(E=>E.severity==="error").length;p=`
        <div class="preview-banner red">
          <span>✕ ${t(m("failedPdfBanner"))} (build rev #${f.source_revision}, ${M} error${M===1?"":"s"}${c!=null?` · showing rev #${c}`:""})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `}else c!=null&&s>c&&(p=`
        <div class="preview-banner amber">
          <span>⚠ ${t(m("stalePdfBanner"))} (PDF #${c} → Doc #${s})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `);u.innerHTML=p;const b=document.getElementById("btn-show-errors");b&&(b.onclick=()=>{e.diagCollapsed=!1,de(!0)});const $=document.getElementById("btn-banner-recompile");$&&($.onclick=()=>ie())}function ne(){const i=document.getElementById("preview-body");if(!i)return;if(e.previewMode==="instant"){const f=i.querySelector(".preview-scroll"),c=f?f.scrollTop:0,s=en({mainFile:e.project.main_file,filesContentMap:e.filesContentMap,fileEntries:e.files,projectId:a});i.innerHTML=`<div class="preview-scroll">${s}</div>`;const o=i.querySelector(".preview-scroll");o&&(o.scrollTop=c,o.onclick=p=>{const b=p.target.closest("[data-src-line]");if(!b)return;const $=b.getAttribute("data-src-file"),M=Number(b.getAttribute("data-src-line"));$&&M&&Y($,M)});return}if(!e.project.last_good_build_id){i.innerHTML=`
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${t(m("noPdfYet"))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${t(m("compile"))}</button>
        </div>
      `,document.getElementById("btn-empty-compile").onclick=()=>ie();return}const u=`/api/projects/${encodeURIComponent(a)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}&t=${e.pdfCacheBust}`;i.innerHTML=`<iframe class="pdf-frame" src="${u}" title="Compiled PDF"></iframe>`}function ce(){const i=document.getElementById("btn-compile");i&&(i.disabled=e.isCompiling||e.accessRevoked,i.textContent=e.isCompiling?`⏳ ${m("compiling")}`:`▶ ${m("compile")}`)}async function ie(i=!1){var u,f,c;if(!(e.isCompiling||e.accessRevoked)){e.isCompiling=!0,ce();try{l&&l.hasPendingEdits()&&await l.waitForPersisted(5e3);const s=((u=document.getElementById("engine-select"))==null?void 0:u.value)||e.project.compiler,o=await _(`/api/projects/${encodeURIComponent(a)}/builds`,{method:"POST",body:{engine:s}});if(o.status==="joined_in_flight"){i||x("Joining active team build…");return}e.latestBuild=o.build,o.project&&(e.project=o.project),e.pdfCacheBust=Date.now(),o.build.status==="succeeded"?i||(e.previewMode="pdf",(f=document.getElementById("mode-instant"))==null||f.classList.remove("active"),(c=document.getElementById("mode-pdf"))==null||c.classList.add("active"),x(`PDF compiled in ${o.build.duration_ms}ms (${o.build.engine})`)):x("Build failed — check diagnostics below"),de(o.build.status==="failed"),U(),ne()}catch(s){x(s.message)}finally{e.isCompiling=!1,ce()}}}function de(i=!1){var $,M;i&&(e.diagCollapsed=!1);const u=document.getElementById("diag-drawer"),f=document.getElementById("diag-header"),c=document.getElementById("diag-body");if(!u||!f||!c)return;const s=(($=e.latestBuild)==null?void 0:$.diagnostics)||[],o=s.filter(E=>E.severity==="error").length,p=s.filter(E=>E.severity==="warning").length;u.classList.toggle("collapsed",e.diagCollapsed),f.innerHTML=`
      <div style="display:flex;align-items:center;gap:8px">
        <span>${e.diagCollapsed?"▸":"▾"} ${t(m("diagnostics"))}</span>
        ${o?`<span class="badge red">${o} errors</span>`:""}
        ${p?`<span class="badge amber">${p} warnings</span>`:""}
        ${!o&&!p&&e.latestBuild?'<span class="badge accent">✓ Clean</span>':""}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${e.diagShowRaw?m("diagnostics"):m("rawLog")}</button>
      </div>
    `,f.onclick=E=>{E.target.closest("#btn-toggle-raw-log")||(e.diagCollapsed=!e.diagCollapsed,de())};const b=document.getElementById("btn-toggle-raw-log");if(b&&(b.onclick=E=>{E.stopPropagation(),e.diagShowRaw=!e.diagShowRaw,e.diagCollapsed=!1,de()}),e.diagCollapsed){c.style.display="none";return}if(c.style.display="block",e.diagShowRaw){c.innerHTML=`<pre class="raw-log-pre">${t(((M=e.latestBuild)==null?void 0:M.log_text)||"No build log yet.")}</pre>`;return}if(s.length===0){c.innerHTML=`<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${t(m("noErrors"))}</div>`;return}c.innerHTML=`
      <div class="diag-list">
        ${s.map((E,w)=>`
          <div class="diag-row ${t(E.severity)}" data-diag-idx="${w}">
            <span class="badge ${E.severity==="error"?"red":"amber"}" style="flex-shrink:0">${t(E.file)}${E.line?`:${E.line}`:""}</span>
            <div style="min-width:0;flex:1">
              <div>${t(E.message)}</div>
              ${E.context?`<code style="font-size:11px;color:var(--text-muted)">${t(E.context)}</code>`:""}
              ${E.hint?`<div class="diag-hint">💡 ${t(E.hint)}</div>`:""}
            </div>
            ${E.quick_fix&&!e.isReadOnly?`<button class="sm primary btn-quick-fix" data-diag-idx="${w}" style="flex-shrink:0">✨ ${t(E.quick_fix.label)}</button>`:""}
          </div>
        `).join("")}
      </div>
    `,c.querySelectorAll(".diag-row").forEach(E=>{E.onclick=w=>{if(w.target.closest(".btn-quick-fix"))return;const S=s[Number(E.dataset.diagIdx)];S&&Y(S.file,S.line||1)}}),c.querySelectorAll(".btn-quick-fix").forEach(E=>{E.onclick=async w=>{w.stopPropagation();const S=s[Number(E.dataset.diagIdx)];S&&S.quick_fix&&await we(S.quick_fix)}})}async function we(i){try{if(i.action==="switch_engine"){const u=document.getElementById("engine-select");u&&(u.value=i.text),e.me.role==="owner"&&await _(`/api/projects/${encodeURIComponent(a)}`,{method:"PATCH",body:{compiler:i.text}}),x(`Switched engine to ${i.text}`);return}if(i.action==="create_file"){const u=await _(`/api/projects/${encodeURIComponent(a)}/files`,{method:"POST",body:{path:i.file,content:i.text}});await R(),Z(u.file.id),x(`Created ${i.file}`);return}if(i.action==="add_bib_stub"){const u=e.files.find(s=>s.path.toLowerCase().endsWith(".bib")),f=u?u.path:i.file,c=e.filesContentMap[f]||"";await _(`/api/projects/${encodeURIComponent(a)}/files`,{method:"POST",body:{path:f,content:c+i.text}}),await R(),x(`Added citation stub to ${f}`);return}Y(i.file,i.line||1),setTimeout(()=>{l&&(i.action==="replace_line"&&i.line?l.replaceLine(i.line,i.text):i.action==="insert_line"&&i.line&&l.insertLineBefore(i.line,i.text),x(`Applied quick fix: ${i.label}`))},90)}catch(u){x(u.message)}}let ke=null;function ze(){clearTimeout(ke),ke=setTimeout(g,250)}function ue(){const i=e.comments.filter(f=>!f.resolved).length,u=document.getElementById("comments-badge");u&&(u.style.display=i>0?"grid":"none",u.textContent=String(i))}function Ie(){const i=document.getElementById("chat-badge");i&&(i.style.display=e.unreadChat>0?"grid":"none",i.textContent=String(e.unreadChat))}function N(){const i=e.proposals.filter(f=>f.status==="pending").length,u=document.getElementById("proposals-badge");u&&(u.style.display=i>0?"grid":"none",u.textContent=String(i))}function g(){var f,c;const i=document.getElementById("sidebar-header"),u=document.getElementById("sidebar-content");if(!(!i||!u)){if(document.querySelectorAll(".rail-btn").forEach(s=>{s.classList.toggle("active",s.dataset.tab===e.sidebarTab)}),e.sidebarTab==="files"){i.innerHTML=`
        <span>${t(m("tabFiles"))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${t(m("newFile"))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${t(m("uploadFile"))}">↑</button>
        </div>
      `,document.getElementById("btn-new-file").onclick=async()=>{const p=prompt("New file path (e.g. sections/results.tex or refs.bib):");if(!(!p||!p.trim()))try{const b=await _(`/api/projects/${encodeURIComponent(a)}/files`,{method:"POST",body:{path:p.trim(),content:""}});await R(),Z(b.file.id)}catch(b){x(b.message)}},document.getElementById("btn-upload-file").onclick=()=>{document.getElementById("hidden-file-upload").click()};const s=new Map;for(const p of e.files){const b=p.path.lastIndexOf("/"),$=b>=0?p.path.slice(0,b):"";s.has($)||s.set($,[]),s.get($).push(p)}let o="";for(const[p,b]of s.entries()){p&&(o+=`<div class="folder-label">📂 ${t(p)}/</div>`);for(const $ of b){const M=$.path===e.project.main_file,E=$.id===e.activeFileId,w=p?$.path.slice(p.length+1):$.path,S=$.is_binary?"🖼":$.path.endsWith(".bib")?"📚":"📄";o+=`
            <div class="file-item ${E?"active":""}" data-file-id="${t($.id)}" style="${p?"padding-left:18px":""}">
              <div class="file-item-left">
                <span>${S}</span>
                <span class="file-name" title="${t($.path)}">${t(w)}</span>
                ${M?`<span class="badge accent" style="font-size:9.5px;padding:0 5px">${t(m("mainBadge"))}</span>`:""}
              </div>
              <div class="file-item-actions">
                ${e.me.role==="owner"&&!$.is_binary&&$.path.endsWith(".tex")&&!M?`<button class="icon-mini btn-set-main" data-path="${t($.path)}" title="${t(m("setMainFile"))}">★</button>`:""}
                <button class="icon-mini btn-rename-file" data-id="${t($.id)}" data-path="${t($.path)}" title="${t(m("rename"))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${t($.id)}" data-path="${t($.path)}" title="${t(m("deleteBtn"))}">×</button>
              </div>
            </div>
          `}}u.innerHTML=o,u.querySelectorAll(".file-item").forEach(p=>{p.onclick=b=>{b.target.closest("button")||Z(p.dataset.fileId)}}),u.querySelectorAll(".btn-set-main").forEach(p=>{p.onclick=async b=>{b.stopPropagation();try{const $=await _(`/api/projects/${encodeURIComponent(a)}`,{method:"PATCH",body:{main_file:p.dataset.path}});e.project=$.project,document.getElementById("sb-main").textContent=`Main: ${e.project.main_file}`,g(),H(),x(`Main file set to ${p.dataset.path}`)}catch($){x($.message)}}}),u.querySelectorAll(".btn-rename-file").forEach(p=>{p.onclick=async b=>{b.stopPropagation();const $=prompt("Rename file to:",p.dataset.path);if(!(!$||$.trim()===p.dataset.path))try{await _(`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(p.dataset.id)}`,{method:"PATCH",body:{new_path:$.trim()}}),await R()}catch(M){x(M.message)}}}),u.querySelectorAll(".btn-del-file").forEach(p=>{p.onclick=async b=>{if(b.stopPropagation(),!!confirm(`Delete ${p.dataset.path}?`))try{await _(`/api/projects/${encodeURIComponent(a)}/files/${encodeURIComponent(p.dataset.id)}`,{method:"DELETE"}),await R()}catch($){x($.message)}}});return}if(e.sidebarTab==="search"){i.innerHTML=`<span>${t(m("tabSearch"))}</span>`,u.innerHTML=`
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <input type="text" id="proj-search-input" value="${t(e.searchQuery)}" placeholder="${t(m("searchPlaceholder"))}" style="width:100%;font-size:12px" />
          ${e.isReadOnly?"":`<div style="display:flex;gap:5px">
                  <input type="text" id="proj-replace-input" placeholder="${t(m("replacePlaceholder"))}" style="flex:1;min-width:0;font-size:12px" />
                  <button id="btn-replace-file" class="sm">${t(m("replaceAllBtn"))}</button>
                </div>`}
        </div>
        <div id="proj-search-results"></div>
      `;const s=()=>{var E;const p=(((E=document.getElementById("proj-search-input"))==null?void 0:E.value)||"").trim();e.searchQuery=p;const b=document.getElementById("proj-search-results");if(!b)return;if(!p){b.innerHTML='<p style="color:var(--text-muted);font-size:12px">Type to search across all .tex and .bib files.</p>';return}const $=p.toLowerCase(),M=[];for(const[w,S]of Object.entries(e.filesContentMap)){const z=S.split(`
`);for(let te=0;te<z.length&&!(z[te].toLowerCase().includes($)&&(M.push({file:w,line:te+1,text:z[te].trim().slice(0,110)}),M.length>=120));te++);if(M.length>=120)break}b.innerHTML=M.length===0?'<p style="color:var(--text-muted);font-size:12px">No matches found.</p>':`<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">${M.length} match${M.length===1?"":"es"}</div>`+M.map((w,S)=>`
              <div class="search-hit" data-hit="${S}">
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent)">${t(w.file)}:${w.line}</div>
                <div style="color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t(w.text)}</div>
              </div>
            `).join(""),b.querySelectorAll(".search-hit").forEach(w=>{w.onclick=()=>{const S=M[Number(w.dataset.hit)];S&&Y(S.file,S.line)}})};document.getElementById("proj-search-input").oninput=s;const o=document.getElementById("btn-replace-file");o&&(o.onclick=()=>{const p=document.getElementById("proj-search-input").value,b=document.getElementById("proj-replace-input").value;if(!p||!l)return;const $=l.replaceAllText(p,b,!1);x(`Replaced ${$} occurrence${$===1?"":"s"} in current file`),s()}),s();return}if(e.sidebarTab==="outline"){const{outline:s}=re();i.innerHTML=`<span>${t(m("tabOutline"))}</span><span class="badge">${s.length}</span>`,u.innerHTML=s.length===0?'<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>':s.map((o,p)=>`
              <div class="outline-item outline-l${o.level}" data-idx="${p}" title="${t(o.file)}:${o.line}">
                ${t(o.title)}
              </div>
            `).join(""),u.querySelectorAll(".outline-item").forEach(o=>{o.onclick=()=>{const p=s[Number(o.dataset.idx)];p&&Y(p.file,p.line)}});return}if(e.sidebarTab==="bibtex"){const{entries:s}=De(e.filesContentMap);i.innerHTML=`
        <span>${t(m("tabBibtex"))}</span>
        <div style="display:flex;gap:4px">
          ${e.isReadOnly?"":`<button id="btn-format-bib" class="sm" title="${t(m("formatBib"))}">✨</button>`}
          ${e.isReadOnly?"":'<button id="btn-add-bib" class="sm">+ Add</button>'}
        </div>
      `;const o=document.getElementById("btn-add-bib");o&&(o.onclick=()=>Ee());const p=document.getElementById("btn-format-bib");p&&(p.onclick=async()=>{var E;const M=e.files.find(w=>w.path.toLowerCase().endsWith(".bib"));if(!M){x("No .bib file in project");return}try{const w=e.filesContentMap[M.path]||"",S=await _(`/api/projects/${encodeURIComponent(a)}/bibtex/format`,{method:"POST",body:{content:w}});await _(`/api/projects/${encodeURIComponent(a)}/files`,{method:"POST",body:{path:M.path,content:S.formatted}}),await R(),g();const z=(E=S.duplicate_keys)!=null&&E.length?` (Duplicates: ${S.duplicate_keys.join(", ")})`:"";x(`Formatted ${S.entry_count} BibTeX entries${z}`)}catch(w){x(w.message)}}),u.innerHTML=`
        ${e.isReadOnly?"":`<form id="doi-lookup-form" style="display:flex;gap:4px;margin-bottom:8px">
                <input type="text" id="doi-input" placeholder="${t(m("doiPlaceholder"))}" style="flex:1;min-width:0;padding:5px 7px;font-size:11.5px" />
                <button type="submit" class="primary sm">${t(m("fetchCite"))}</button>
              </form>`}
        <input type="text" id="bib-filter" placeholder="Filter citations…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;const b=document.getElementById("doi-lookup-form");b&&(b.onsubmit=async M=>{M.preventDefault();const E=document.getElementById("doi-input").value.trim();if(E)try{x("Fetching BibTeX from DOI / arXiv…");const w=await _(`/api/projects/${encodeURIComponent(a)}/bibtex/lookup`,{method:"POST",body:{query:E,append_to_bib:!0}});document.getElementById("doi-input").value="",await R(),g(),x(`Imported @${w.citation.key} into ${w.appended_to}`)}catch(w){x(w.message)}});const $=(M="")=>{const E=M.toLowerCase(),w=s.filter(z=>!E||z.key.toLowerCase().includes(E)||z.title.toLowerCase().includes(E)||z.author.toLowerCase().includes(E)),S=document.getElementById("bib-list");S&&(S.innerHTML=w.length===0?'<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>':w.map(z=>`
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${t(z.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${t(z.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${t(z.title||"(Untitled)")}</div>
                <div style="font-size:11px;color:var(--text-muted)">${t(z.author)} ${z.year?`(${t(z.year)})`:""}</div>
              </div>
            `).join(""),S.querySelectorAll(".btn-cite-insert").forEach(z=>{z.onclick=()=>l==null?void 0:l.insertText(`\\cite{${z.dataset.key}}`)}))};$(),document.getElementById("bib-filter").oninput=M=>$(M.target.value);return}if(e.sidebarTab==="symbols"){i.innerHTML=`<span>${t(m("tabSymbols"))}</span>`;const s=nn.map(o=>`
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${t(o.name)}</div>
          <div class="symbol-grid">
            ${o.items.map(([p,b])=>`<button class="symbol-btn" data-tex="${t(b)}" title="${t(b)}">${t(p)}</button>`).join("")}
          </div>
        `).join("");u.innerHTML=s+an(e.tbRows,e.tbCols),u.querySelectorAll(".symbol-btn").forEach(o=>{o.onclick=()=>l==null?void 0:l.insertText(o.dataset.tex)}),document.getElementById("tb-resize").onclick=()=>{e.tbRows=Math.max(2,Math.min(8,Number(document.getElementById("tb-rows").value)||3)),e.tbCols=Math.max(2,Math.min(6,Number(document.getElementById("tb-cols").value)||3)),g()},document.getElementById("tb-insert").onclick=()=>{const o={};u.querySelectorAll(".tb-cell").forEach(b=>{o[`${b.dataset.r}:${b.dataset.c}`]=b.value});const p=on(e.tbRows,e.tbCols,o);l==null||l.insertText(p),x("Inserted booktabs table!")};return}if(e.sidebarTab==="comments"){i.innerHTML=`<span>${t(m("tabComments"))}</span><span class="badge">${e.comments.length}</span>`;const s=((f=e.files.find(o=>o.id===e.activeFileId))==null?void 0:f.path)||e.project.main_file;u.innerHTML=`
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${t(s)}:${e.cursor.line}</code></div>
          <textarea id="comment-input" rows="2" placeholder="${t(m("commentPlaceholder"))}" required></textarea>
          <button type="submit" class="primary sm" style="justify-content:center">${t(m("addComment"))}</button>
        </form>
        <div>
          ${e.comments.length===0?'<p style="color:var(--text-muted);font-size:12px">No review comments yet.</p>':e.comments.map(o=>`
              <div class="comment-card ${o.resolved?"resolved":""}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:12px;color:${t(o.author_color)}">${t(o.author_name)}</span>
                  <button class="ghost sm btn-jump-comment" data-file="${t(o.file_path)}" data-line="${o.line_number}" style="font-size:11px;padding:1px 5px">${t(o.file_path)}:${o.line_number}</button>
                </div>
                <div style="font-size:12.5px;white-space:pre-wrap">${t(o.body)}</div>
                <div style="display:flex;gap:5px;justify-content:flex-end">
                  <button class="sm btn-resolve-comment" data-id="${t(o.id)}" data-next="${!o.resolved}">${t(o.resolved?m("reopen"):m("resolve"))}</button>
                  <button class="sm danger btn-del-comment" data-id="${t(o.id)}">×</button>
                </div>
              </div>
            `).join("")}
        </div>
      `,document.getElementById("comment-form").onsubmit=async o=>{o.preventDefault();const p=document.getElementById("comment-input").value.trim();if(p)try{const b=await _(`/api/projects/${encodeURIComponent(a)}/comments`,{method:"POST",body:{file_path:s,line_number:l?l.getCurrentLine():e.cursor.line,body:p}});e.comments.some($=>$.id===b.comment.id)||e.comments.unshift(b.comment),ue(),g()}catch(b){x(b.message)}},u.querySelectorAll(".btn-jump-comment").forEach(o=>{o.onclick=()=>Y(o.dataset.file,Number(o.dataset.line))}),u.querySelectorAll(".btn-resolve-comment").forEach(o=>{o.onclick=async()=>{try{const p=await _(`/api/projects/${encodeURIComponent(a)}/comments/${encodeURIComponent(o.dataset.id)}`,{method:"PATCH",body:{resolved:o.dataset.next==="true"}});e.comments=e.comments.map(b=>b.id===p.comment.id?p.comment:b),ue(),g()}catch(p){x(p.message)}}}),u.querySelectorAll(".btn-del-comment").forEach(o=>{o.onclick=async()=>{try{await _(`/api/projects/${encodeURIComponent(a)}/comments/${encodeURIComponent(o.dataset.id)}`,{method:"DELETE"}),e.comments=e.comments.filter(p=>p.id!==o.dataset.id),ue(),g()}catch(p){x(p.message)}}});return}if(e.sidebarTab==="chat"){e.unreadChat=0,Ie(),i.innerHTML=`<span>${t(m("tabChat"))}</span><span class="badge">${e.chatMessages.length}</span>`,u.innerHTML=`
        <div class="chat-wrap">
          <div class="chat-feed" id="chat-feed">
            ${e.chatMessages.length===0?'<p style="color:var(--text-muted);font-size:12px">No messages yet. Say hi to your co-authors!</p>':e.chatMessages.map(o=>`
                <div class="chat-bubble">
                  <div class="chat-meta">
                    <strong style="color:${t(o.author_color)}">${t(o.author_name)}</strong>
                    <span style="color:var(--text-dim)">${new Date(o.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
                  </div>
                  <div style="white-space:pre-wrap;word-break:break-word">${t(o.body)}</div>
                </div>
              `).join("")}
          </div>
          <form id="chat-form" style="display:flex;gap:5px">
            <input type="text" id="chat-input" placeholder="${t(m("chatPlaceholder"))}" style="flex:1;min-width:0;font-size:12px" required />
            <button type="submit" class="primary sm">Send</button>
          </form>
        </div>
      `;const s=document.getElementById("chat-feed");s&&(s.scrollTop=s.scrollHeight),document.getElementById("chat-form").onsubmit=async o=>{o.preventDefault();const p=document.getElementById("chat-input"),b=p.value.trim();if(b){p.value="";try{const $=await _(`/api/projects/${encodeURIComponent(a)}/chat`,{method:"POST",body:{body:b}});e.chatMessages.some(M=>M.id===$.message.id)||e.chatMessages.push($.message),g()}catch($){x($.message)}}};return}if(e.sidebarTab==="ai"){const s=e.proposals.filter(p=>p.status==="pending").length;i.innerHTML=`
        <span>🤖 ${t(m("tabAi"))}</span>
        <button id="btn-open-mcp-studio" class="sm">🔌 MCP Studio</button>
      `,document.getElementById("btn-open-mcp-studio").onclick=()=>ye();const o=`
        <div class="subtabs">
          <button class="ai-subtab ${e.aiSubTab==="proposals"?"active":""}" data-sub="proposals">${t(m("aiProposals"))}${s?` (${s})`:""}</button>
          <button class="ai-subtab ${e.aiSubTab==="copilot"?"active":""}" data-sub="copilot">${t(m("aiCopilot"))}</button>
          <button class="ai-subtab ${e.aiSubTab==="feed"?"active":""}" data-sub="feed">${t(m("mcpFeed"))}</button>
        </div>
      `;if(e.aiSubTab==="proposals"){const p=e.proposals.length===0?`<div style="padding:12px;color:var(--text-muted);font-size:12px;background:var(--bg-elevated);border:1px dashed var(--border);border-radius:8px">
                 No AI proposals yet.<br/><br/>Connect an MCP agent (Claude Code, Cursor, Antigravity) using <strong>propose_edit</strong> or run a Copilot task to review visual diffs safely before applying!
               </div>`:e.proposals.map(b=>`
              <div class="proposal-card ${t(b.status)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <strong style="font-size:12.2px">${t(b.title)}</strong>
                  <span class="badge ${b.status==="pending"?"accent":b.status==="accepted"?"":"red"}">${t(b.status)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">${t(b.file_path)} · ${t(b.agent_name)}</div>
                ${b.rationale?`<div style="font-size:11.5px;color:var(--text-muted)">${t(b.rationale)}</div>`:""}
                <div style="display:flex;gap:5px;margin-top:3px">
                  <button class="sm primary btn-review-prop" data-id="${t(b.id)}" style="flex:1;justify-content:center">${t(m("reviewDiff"))}</button>
                </div>
              </div>
            `).join("");u.innerHTML=o+p,u.querySelectorAll(".btn-review-prop").forEach(b=>{b.onclick=()=>se(b.dataset.id)})}else if(e.aiSubTab==="copilot"){const p=localStorage.getItem("rustlatex.ai.baseUrl")||"http://localhost:11434/v1",b=localStorage.getItem("rustlatex.ai.model")||"qwen2.5-coder:7b",$=localStorage.getItem("rustlatex.ai.apiKey")||"",M=((c=e.files.find(S=>S.id===e.activeFileId))==null?void 0:c.path)||e.project.main_file;u.innerHTML=`
          ${o}
          <div style="display:flex;flex-direction:column;gap:8px">
            <button id="btn-copy-ai-ctx" class="sm" style="justify-content:center">📋 ${t(m("copyAiContext"))} (No Key Needed)</button>
            <div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-top:2px">BYOK / Local Ollama (OpenAI-Compatible)</div>
            <div style="display:flex;gap:4px">
              <button class="sm ai-preset" data-url="http://localhost:11434/v1" data-model="qwen2.5-coder:7b" style="flex:1;justify-content:center">Ollama</button>
              <button class="sm ai-preset" data-url="https://api.openai.com/v1" data-model="gpt-4o-mini" style="flex:1;justify-content:center">OpenAI</button>
              <button class="sm ai-preset" data-url="https://openrouter.ai/api/v1" data-model="anthropic/claude-3.5-sonnet" style="flex:1;justify-content:center">OpenRouter</button>
            </div>
            <input type="text" id="ai-base-url" value="${t(p)}" placeholder="Base URL (e.g. http://localhost:11434/v1)" style="font-size:11.5px;padding:5px 7px" />
            <input type="text" id="ai-model" value="${t(b)}" placeholder="Model (e.g. qwen2.5-coder:7b)" style="font-size:11.5px;padding:5px 7px" />
            <input type="password" id="ai-key" value="${t($)}" placeholder="API Key (optional for local Ollama)" style="font-size:11.5px;padding:5px 7px;background:var(--bg-input);border:1px solid var(--border);border-radius:7px" />
            <div style="font-size:11px;color:var(--text-muted)">Target: <code>${t(M)}</code></div>
            <div class="ai-action-grid">
              <button class="ai-run-task" data-task="fix_errors" ${e.aiBusy||e.isReadOnly?"disabled":""}>🪄 Fix Errors</button>
              <button class="ai-run-task" data-task="polish" ${e.aiBusy||e.isReadOnly?"disabled":""}>✍️ Polish Prose</button>
              <button class="ai-run-task" data-task="translate_en" ${e.aiBusy||e.isReadOnly?"disabled":""}>🌐 To English</button>
              <button class="ai-run-task" data-task="translate_vi" ${e.aiBusy||e.isReadOnly?"disabled":""}>🇻🇳 Sang Việt</button>
              <button class="ai-run-task" data-task="peer_review" ${e.aiBusy?"disabled":""}>🔎 Peer Review</button>
              <button class="ai-run-task" data-task="formula" ${e.aiBusy?"disabled":""}>🧮 Formula</button>
            </div>
            <textarea id="ai-custom-inst" rows="2" placeholder="Describe a formula or custom LaTeX request…" style="font-size:12px"></textarea>
            <button id="btn-ai-custom" class="primary sm" style="justify-content:center" ${e.aiBusy?"disabled":""}>${e.aiBusy?"⏳ Running AI…":"✨ Run Custom Assist"}</button>
            ${e.aiLastReply?`<div style="display:flex;flex-direction:column;gap:5px">
                     <pre class="code-block-copy" style="max-height:180px;white-space:pre-wrap">${t(e.aiLastReply)}</pre>
                     <button id="btn-insert-ai-reply" class="sm primary" style="justify-content:center">Insert at Cursor</button>
                   </div>`:""}
          </div>
        `,document.getElementById("btn-copy-ai-ctx").onclick=async()=>{var S;try{const z=await _(`/api/projects/${encodeURIComponent(a)}/ai/context?file_path=${encodeURIComponent(M)}`);await((S=navigator.clipboard)==null?void 0:S.writeText(z.bundle)),x("Copied structured AI Context Bundle to clipboard!")}catch(z){x(z.message)}},u.querySelectorAll(".ai-preset").forEach(S=>{S.onclick=()=>{document.getElementById("ai-base-url").value=S.dataset.url,document.getElementById("ai-model").value=S.dataset.model,localStorage.setItem("rustlatex.ai.baseUrl",S.dataset.url),localStorage.setItem("rustlatex.ai.model",S.dataset.model)}});const E=async S=>{const z=document.getElementById("ai-base-url").value.trim(),te=document.getElementById("ai-model").value.trim(),me=document.getElementById("ai-key").value.trim(),_e=document.getElementById("ai-custom-inst").value.trim();localStorage.setItem("rustlatex.ai.baseUrl",z),localStorage.setItem("rustlatex.ai.model",te),localStorage.setItem("rustlatex.ai.apiKey",me),e.aiBusy=!0,g();try{const fe=await _(`/api/projects/${encodeURIComponent(a)}/ai/assist`,{method:"POST",body:{base_url:z,api_key:me,model:te,task:S,file_path:M,instruction:_e,submit_as_proposal:!0}});e.aiLastReply=fe.reply||"",fe.proposal?(e.proposals.some(ve=>ve.id===fe.proposal.id)||e.proposals.unshift(fe.proposal),N(),se(fe.proposal.id)):x("AI reply ready!")}catch(fe){x(fe.message,4500)}finally{e.aiBusy=!1,g()}};u.querySelectorAll(".ai-run-task").forEach(S=>{S.onclick=()=>E(S.dataset.task)}),document.getElementById("btn-ai-custom").onclick=()=>E("custom");const w=document.getElementById("btn-insert-ai-reply");w&&(w.onclick=()=>{l==null||l.insertText(e.aiLastReply),x("Inserted AI output at cursor")})}else{const p=e.mcpAudit.length===0?'<p style="color:var(--text-muted);font-size:12px">No MCP tool calls yet. Open <strong>MCP Studio</strong> to generate an agent key and inspect live tools.</p>':e.mcpAudit.map(b=>`
              <div class="audit-row">
                <div style="display:flex;justify-content:space-between;gap:4px">
                  <strong style="color:var(--accent)">${t(b.tool_or_uri)}</strong>
                  <span class="badge ${b.status==="ok"?"accent":"red"}" style="font-size:10px;padding:0 5px">${t(b.status)} · ${b.duration_ms}ms</span>
                </div>
                <div style="color:var(--text-muted)">${t(b.summary)}</div>
                <div style="font-size:10.5px;color:var(--text-dim)">${t(b.actor_name)} · ${t(b.method)}</div>
              </div>
            `).join("");u.innerHTML=o+p}u.querySelectorAll(".ai-subtab").forEach(p=>{p.onclick=()=>{e.aiSubTab=p.dataset.sub,g()}})}}}function D(){const i=document.getElementById("avatar-stack");if(!i)return;const u=new Map;for(const f of e.onlinePeers)u.set(f.member_id,f);i.innerHTML=Array.from(u.values()).map(f=>{var o;const c=(f.display_name||"?").split(/\s+/).map(p=>p[0]).join("").slice(0,2).toUpperCase(),s=((o=e.files.find(p=>p.id===f.active_file_id))==null?void 0:o.path)||"";return`<div class="avatar-pill" data-file-id="${t(f.active_file_id||"")}" style="background:${t(f.color)}" title="${t(f.display_name)}${s?` — editing ${t(s)}`:""}">${t(c)}</div>`}).join(""),i.querySelectorAll(".avatar-pill").forEach(f=>{f.onclick=()=>{f.dataset.fileId&&Z(f.dataset.fileId)}})}function y(){const i=document.getElementById("modal-root");i&&(i.innerHTML="")}function L(i,u,f=!1){const c=document.getElementById("modal-root");c.innerHTML=`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${f?"wide":""}">
          <div class="modal-header">
            <span>${t(i)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${u}</div>
        </div>
      </div>
    `,document.getElementById("modal-close").onclick=y,document.getElementById("modal-backdrop").onclick=s=>{s.target.id==="modal-backdrop"&&y()}}async function W(){try{const s=await _(`/api/projects/${encodeURIComponent(a)}/members`);if(e.members=s.members||[],e.me.role==="owner"){const o=await _(`/api/projects/${encodeURIComponent(a)}/invites`);e.invites=o.invites||[]}}catch(s){x(s.message);return}const i=e.me.role==="owner",u=e.members.map(s=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${t(s.color)}">${t((s.display_name||"?")[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${t(s.display_name)} ${s.id===e.me.id?"(You)":""}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${t(s.role)} ${s.revoked_at?"· Revoked":""}</div>
          </div>
        </div>
        ${i&&s.role!=="owner"&&!s.revoked_at?`<button class="danger sm btn-revoke-member" data-id="${t(s.id)}">${t(m("revoke"))}</button>`:s.revoked_at?'<span class="badge red">Revoked</span>':`<span class="badge accent">${t(s.role)}</span>`}
      </div>
    `).join(""),f=i?`
      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>${t(m("createInvite"))}</strong>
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
          <button type="submit" class="primary sm">${t(m("createInvite"))}</button>
        </form>
        <div id="new-invite-link-box"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${t(m("activeInvites"))}</strong>
        ${e.invites.length===0?'<span style="color:var(--text-muted);font-size:12px">No invite links created yet.</span>':e.invites.map(s=>`
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12.2px">
                <div>
                  <strong>${t(s.label||"Invite")}</strong>
                  <div style="color:var(--text-muted);font-size:11.5px">Used ${s.use_count}${s.max_uses?`/${s.max_uses}`:""} · Expires ${new Date(s.expires_at).toLocaleString()}</div>
                </div>
                ${s.revoked_at?'<span class="badge red">Deactivated</span>':`<button class="danger sm btn-revoke-invite" data-id="${t(s.id)}">${t(m("revoke"))}</button>`}
              </div>
            `).join("")}
      </div>
    `:"";L(m("share"),`
      ${f}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${t(m("members"))} (${e.members.filter(s=>!s.revoked_at).length})</strong>
        ${u}
      </div>
    `);const c=document.getElementById("invite-create-form");c&&(c.onsubmit=async s=>{var E;s.preventDefault();const o=document.getElementById("inv-label").value.trim(),p=((E=document.getElementById("inv-role"))==null?void 0:E.value)||"editor",b=Number(document.getElementById("inv-exp").value),$=document.getElementById("inv-max").value.trim(),M=$?Number($):null;try{const w=await _(`/api/projects/${encodeURIComponent(a)}/invites`,{method:"POST",body:{label:o,role:p,expires_in_seconds:b,max_uses:M}}),S=`${window.location.origin}${w.invite_path}`,z=document.getElementById("new-invite-link-box");z.innerHTML=`
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${t(S)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${t(m("copyLink"))}</button>
            </div>
          `,document.getElementById("btn-copy-inv").onclick=()=>{var te;(te=navigator.clipboard)==null||te.writeText(S),x(m("copied"))}}catch(w){x(w.message)}}),document.querySelectorAll(".btn-revoke-invite").forEach(s=>{s.onclick=async()=>{try{await _(`/api/projects/${encodeURIComponent(a)}/invites/${encodeURIComponent(s.dataset.id)}`,{method:"DELETE"}),x("Invite link deactivated"),W()}catch(o){x(o.message)}}}),document.querySelectorAll(".btn-revoke-member").forEach(s=>{s.onclick=async()=>{if(confirm("Revoke this member immediately? Their live connection will close."))try{await _(`/api/projects/${encodeURIComponent(a)}/members/${encodeURIComponent(s.dataset.id)}`,{method:"DELETE"}),x("Member revoked & disconnected"),W()}catch(o){x(o.message)}}})}async function pe(){try{const i=await _(`/api/projects/${encodeURIComponent(a)}/snapshots`);e.snapshots=i.snapshots||[]}catch(i){x(i.message);return}L(`${m("history")} & Diff`,`
      <form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${t(m("snapshotLabelPlaceholder"))}" style="flex:1" />
        <button type="submit" class="primary sm">${t(m("createSnapshot"))}</button>
      </form>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:14px;min-height:320px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${e.snapshots.map(i=>`
            <div class="bib-card snap-item" data-id="${t(i.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${t(i.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${i.revision} · ${t(i.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(i.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button class="sm btn-snap-diff" data-id="${t(i.id)}">Diff</button>
                <button class="sm danger btn-snap-restore" data-id="${t(i.id)}">${t(m("restore"))}</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div id="snap-diff-pane" style="overflow-y:auto;max-height:56vh;display:flex;flex-direction:column;gap:10px">
          <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace.</p>
        </div>
      </div>
    `,!0),document.getElementById("snap-create-form").onsubmit=async i=>{i.preventDefault();const u=document.getElementById("snap-label").value.trim();try{await _(`/api/projects/${encodeURIComponent(a)}/snapshots`,{method:"POST",body:{label:u}}),x("Snapshot saved!"),pe()}catch(f){x(f.message)}},document.querySelectorAll(".btn-snap-diff").forEach(i=>{i.onclick=async()=>{const u=document.getElementById("snap-diff-pane");u.innerHTML='<p style="color:var(--text-muted)">Computing diff…</p>';try{const f=await _(`/api/projects/${encodeURIComponent(a)}/snapshots/${encodeURIComponent(i.dataset.id)}/diff`);if(!f.files||f.files.length===0){u.innerHTML=`<div class="badge accent">${t(m("noChanges"))}</div>`;return}u.innerHTML=f.files.map(c=>`
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${t(c.path)} (${t(c.status)})</span>
                <span><span style="color:var(--accent)">+${c.additions}</span> <span style="color:var(--red)">-${c.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${c.lines.map(s=>`
                  <div class="diff-line ${t(s.tag)}">
                    <span style="color:var(--text-dim)">${s.old_line??""}</span>
                    <span style="color:var(--text-dim)">${s.new_line??""}</span>
                    <span>${s.tag==="insert"?"+":s.tag==="delete"?"-":" "}</span>
                    <span>${t(s.text)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}catch(f){u.innerHTML=`<p style="color:var(--red)">${t(f.message)}</p>`}}}),document.querySelectorAll(".btn-snap-restore").forEach(i=>{i.onclick=async()=>{if(confirm("Restore all project files to this snapshot?"))try{await _(`/api/projects/${encodeURIComponent(a)}/snapshots/${encodeURIComponent(i.dataset.id)}/restore`,{method:"POST"}),y(),await R(!0),x("Project restored to snapshot!")}catch(u){x(u.message)}}})}function Ee(){L(m("addBibEntry"),`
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
    `),document.getElementById("bib-add-form").onsubmit=async i=>{i.preventDefault();const u=sn({type:document.getElementById("bib-type").value,key:document.getElementById("bib-key").value.trim(),author:document.getElementById("bib-author").value.trim(),title:document.getElementById("bib-title").value.trim(),venue:document.getElementById("bib-venue").value.trim(),year:document.getElementById("bib-year").value.trim()}),f=e.files.find(o=>o.path.toLowerCase().endsWith(".bib")),c=f?f.path:"references.bib",s=e.filesContentMap[c]||"";try{await _(`/api/projects/${encodeURIComponent(a)}/files`,{method:"POST",body:{path:c,content:s+u}}),y(),await R(),g(),x(`Added citation to ${c}`)}catch(o){x(o.message)}}}async function se(i){try{const u=await _(`/api/projects/${encodeURIComponent(a)}/proposals/${encodeURIComponent(i)}/diff`),f=u.proposal;L(`🤖 AI Proposal: ${f.title}`,`
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <code style="color:var(--accent)">${t(f.file_path)}</code>
            <span class="badge" style="margin-left:6px">${t(f.agent_name)}</span>
            <span class="badge ${f.status==="pending"?"accent":f.status==="accepted"?"":"red"}" style="margin-left:4px">${t(f.status)}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:12px">
            <span style="color:var(--accent)">+${u.additions}</span>
            <span style="color:var(--red);margin-left:6px">-${u.deletions}</span>
          </div>
        </div>
        ${f.rationale?`<div style="font-size:12.5px;color:var(--text-muted);background:var(--bg-panel);padding:8px 10px;border-radius:7px">${t(f.rationale)}</div>`:""}
        <div class="diff-file">
          <div class="diff-lines" style="max-height:46vh">
            ${(u.lines||[]).map(o=>`
              <div class="diff-line ${t(o.tag)}">
                <span style="color:var(--text-dim)">${o.old_line??""}</span>
                <span style="color:var(--text-dim)">${o.new_line??""}</span>
                <span>${o.tag==="insert"?"+":o.tag==="delete"?"-":" "}</span>
                <span>${t(o.text)}</span>
              </div>
            `).join("")}
          </div>
        </div>
        ${f.status==="pending"&&!e.isReadOnly?`<div style="display:flex;justify-content:flex-end;gap:8px">
                 <button id="btn-prop-reject" class="danger">${t(m("rejectProposal"))}</button>
                 <button id="btn-prop-accept" class="primary">✅ ${t(m("acceptApply"))}</button>
               </div>`:""}
      `,!0),setTimeout(()=>{var o;(o=document.querySelector("#modal-body .diff-line.insert, #modal-body .diff-line.delete"))==null||o.scrollIntoView({block:"center"})},20);const c=document.getElementById("btn-prop-accept");c&&(c.onclick=async()=>{try{const o=await _(`/api/projects/${encodeURIComponent(a)}/proposals/${encodeURIComponent(i)}/accept`,{method:"POST"});e.proposals=e.proposals.map(p=>p.id===o.proposal.id?o.proposal:p),N(),y(),await R(!0),g(),x("Accepted AI edit (snapshot saved automatically)!")}catch(o){x(o.message)}});const s=document.getElementById("btn-prop-reject");s&&(s.onclick=async()=>{try{const o=await _(`/api/projects/${encodeURIComponent(a)}/proposals/${encodeURIComponent(i)}/reject`,{method:"POST"});e.proposals=e.proposals.map(p=>p.id===o.proposal.id?o.proposal:p),N(),y(),g(),x("Rejected AI proposal")}catch(o){x(o.message)}})}catch(u){x(u.message)}}async function ye(i=null){const u=typeof i=="string"&&i.length>0?i:null;let f={git_available:!1,commit_count:1,clone_hint:""};try{const[w,S]=await Promise.all([_(`/api/projects/${encodeURIComponent(a)}/git/status`),_(`/api/projects/${encodeURIComponent(a)}/mcp/tokens`)]);f=w,e.mcpTokens=S.tokens||[]}catch{}const c=`${window.location.origin}/api/projects/${a}/mcp`,s=u||"<CREATE_AGENT_KEY_ABOVE>",o={http:JSON.stringify({mcpServers:{rustlatex:{url:c,headers:{Authorization:`Bearer ${s}`}}}},null,2),claudeCode:`claude mcp add --transport http rustlatex "${c}" --header "Authorization: Bearer ${s}"`,stdio:JSON.stringify({mcpServers:{rustlatex:{command:"rustlatex",args:["--mcp-stdio","--url",c,"--token",s]}}},null,2)},p=e.mcpTokens.length===0?'<div style="font-size:12px;color:var(--text-muted)">No scoped agent keys created yet.</div>':e.mcpTokens.map(w=>`
          <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12px">
            <div>
              <strong>${t(w.label)}</strong>
              <span class="badge ${w.scope==="write"?"accent":""}" style="margin-left:5px">${t(w.scope)}</span>
              <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${t(w.token_prefix)}… ${w.last_used_at?`· used ${new Date(w.last_used_at).toLocaleTimeString()}`:""}</div>
            </div>
            ${w.revoked_at?'<span class="badge red">Revoked</span>':e.isReadOnly?"":`<button class="danger sm btn-revoke-mcp-tok" data-id="${t(w.id)}">${t(m("revoke"))}</button>`}
          </div>
        `).join("");L("🔌 MCP Studio (Full Spec: 15 Tools · 5 Resources · 6 Prompts) & Git Export",`
      <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>🔑 Scoped MCP Agent Keys</strong>
          <button id="btn-inspect-mcp" class="sm primary">🧪 ${t(m("inspectMcp"))}</button>
        </div>
        ${e.isReadOnly?"":`<form id="mcp-token-form" style="display:flex;gap:6px;flex-wrap:wrap">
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
                 <button type="submit" class="primary sm">${t(m("createMcpKey"))}</button>
               </form>`}
        ${u?`<div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
                 <input type="text" id="new-mcp-secret" value="${t(u)}" readonly style="flex:1;font-family:var(--font-mono);font-size:11.5px" />
                 <button id="btn-copy-secret" class="primary sm">Copy Key</button>
               </div>`:""}
        <div style="display:flex;flex-direction:column;gap:5px">${p}</div>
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
        <pre id="mcp-cfg-code" class="code-block-copy">${t(o.http)}</pre>
        <div style="display:flex;justify-content:flex-end">
          <button id="btn-copy-mcp-cfg" class="sm">Copy Config</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>🔀 Native Git Repository Bundle (${f.commit_count} commits from Snapshot history)</strong>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button id="btn-dl-git-bundle" class="primary sm" ${f.git_available?"":"disabled"}>⬇ Download .bundle Repo</button>
          <span class="badge">${f.git_available?t(f.git_version):"git CLI not found"}</span>
        </div>
        ${f.clone_hint?`<pre class="code-block-copy">${t(f.clone_hint)}</pre>`:""}
      </div>
    `,!0);const b=document.getElementById("mcp-token-form");b&&(b.onsubmit=async w=>{w.preventDefault();const S=document.getElementById("mcp-tok-label").value.trim(),z=document.getElementById("mcp-tok-scope").value,te=document.getElementById("mcp-tok-exp").value;try{const me=await _(`/api/projects/${encodeURIComponent(a)}/mcp/tokens`,{method:"POST",body:{label:S,scope:z,expires_in_seconds:te?Number(te):null}});x(`Created MCP agent key for ${me.token.label}`),ye(me.secret)}catch(me){x(me.message)}});const $=document.getElementById("btn-copy-secret");$&&($.onclick=()=>{var w;(w=navigator.clipboard)==null||w.writeText(u),x("Copied MCP agent key!")}),document.querySelectorAll(".btn-revoke-mcp-tok").forEach(w=>{w.onclick=async()=>{try{await _(`/api/projects/${encodeURIComponent(a)}/mcp/tokens/${encodeURIComponent(w.dataset.id)}`,{method:"DELETE"}),x("MCP key revoked"),ye()}catch(S){x(S.message)}}});let M="http";document.querySelectorAll(".mcp-cfg-tab").forEach(w=>{w.onclick=()=>{M=w.dataset.cfg,document.querySelectorAll(".mcp-cfg-tab").forEach(S=>S.classList.remove("active")),w.classList.add("active"),document.getElementById("mcp-cfg-code").textContent=o[M]}}),document.getElementById("btn-copy-mcp-cfg").onclick=()=>{var w;(w=navigator.clipboard)==null||w.writeText(o[M]),x("Copied MCP config!")},document.getElementById("btn-inspect-mcp").onclick=async()=>{var S,z,te,me,_e,fe;const w=document.getElementById("mcp-inspect-result");w.innerHTML='<span style="font-size:12px;color:var(--text-muted)">Probing live MCP server…</span>';try{const ve=(xe,st,lt={})=>_(`/api/projects/${encodeURIComponent(a)}/mcp`,{method:"POST",body:{jsonrpc:"2.0",id:xe,method:st,params:lt}}),[He,it,at,ot]=await Promise.all([ve(1,"initialize",{protocolVersion:"2025-11-25"}),ve(2,"tools/list"),ve(3,"resources/list"),ve(4,"prompts/list")]),Ne=((S=it.result)==null?void 0:S.tools)||[],We=((z=at.result)==null?void 0:z.resources)||[],Ke=((te=ot.result)==null?void 0:te.prompts)||[];w.innerHTML=`
          <div style="background:var(--bg-panel);border:1px solid var(--accent);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:7px;font-size:12px">
            <div><strong style="color:var(--accent)">✓ MCP Server Healthy</strong> · protocol <code>${t((me=He.result)==null?void 0:me.protocolVersion)}</code> · v${t((fe=(_e=He.result)==null?void 0:_e.serverInfo)==null?void 0:fe.version)}</div>
            <div><strong>Tools (${Ne.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${Ne.map(xe=>`<span class="badge">${t(xe.name)}</span>`).join("")}</div></div>
            <div><strong>Resources (${We.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${We.map(xe=>`<span class="badge">${t(xe.uri)}</span>`).join("")}</div></div>
            <div><strong>Academic Prompts (${Ke.length}):</strong> <div class="mcp-chip-grid" style="margin-top:4px">${Ke.map(xe=>`<span class="badge accent">${t(xe.name)}</span>`).join("")}</div></div>
          </div>
        `}catch(ve){w.innerHTML=`<span style="color:var(--red);font-size:12px">${t(ve.message)}</span>`}};const E=document.getElementById("btn-dl-git-bundle");E&&(E.onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(a)}/git/bundle`})}function Be(){const{outline:i}=re(),u=[{label:"▶ Compile PDF",hint:"Ctrl+Enter",run:()=>ie(!1)},{label:"🔍 Search Across All Files",hint:"Ctrl+Shift+F",run:()=>{e.sidebarTab="search",g(),setTimeout(()=>{var s;return(s=document.getElementById("proj-search-input"))==null?void 0:s.focus()},40)}},{label:"🤖 Open AI & MCP Hub",hint:"Sidebar",run:()=>{e.sidebarTab="ai",g()}},{label:"⚡ MCP Studio & Git Repo Bundle",hint:"Modal",run:()=>ye()},{label:"🗨 Open Team Chat",hint:"Sidebar",run:()=>{e.sidebarTab="chat",g()}},{label:"👥 Share & Team Invites",hint:"Modal",run:()=>W()},{label:"🕘 Version History & Diff",hint:"Modal",run:()=>pe()},{label:"⛶ Toggle Zen Mode",hint:"View",run:()=>O()},{label:"◐ Switch Theme",hint:he,run:()=>qe()},...e.files.map(s=>({label:`📄 Open ${s.path}`,hint:"File",run:()=>Z(s.id)})),...i.map(s=>({label:`§ ${s.title}`,hint:`${s.file}:${s.line}`,run:()=>Y(s.file,s.line)}))];L(m("commandPalette"),`
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" autofocus style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `);const f=(s="")=>{const o=s.toLowerCase(),p=u.filter($=>!o||$.label.toLowerCase().includes(o)||$.hint.toLowerCase().includes(o)),b=document.getElementById("cmd-list");b.innerHTML=p.slice(0,24).map(($,M)=>`<div class="cmd-item" data-idx="${M}"><span>${t($.label)}</span><span class="badge">${t($.hint)}</span></div>`).join(""),b.querySelectorAll(".cmd-item").forEach($=>{$.onclick=()=>{var M;y(),(M=p[Number($.dataset.idx)])==null||M.run()}})};f();const c=document.getElementById("cmd-input");c.oninput=s=>f(s.target.value),c.onkeydown=s=>{var o;s.key==="Escape"&&y(),s.key==="Enter"&&((o=document.querySelector("#cmd-list .cmd-item"))==null||o.click())}}function O(){var i;e.zenMode=!e.zenMode,(i=document.getElementById("ide-body"))==null||i.classList.toggle("zen",e.zenMode)}document.getElementById("btn-back-dash").onclick=()=>ge("/"),document.getElementById("btn-revoked-home").onclick=()=>ge("/"),document.getElementById("btn-theme").onclick=qe,document.getElementById("btn-lang").onclick=et,document.getElementById("btn-share").onclick=W,document.getElementById("btn-history").onclick=pe,document.getElementById("btn-git-mcp").onclick=()=>ye(),document.getElementById("btn-font-dec").onclick=()=>{e.fontSize=Math.max(11,e.fontSize-1),localStorage.setItem("rustlatex.fontSize",String(e.fontSize)),l==null||l.setFontSize(e.fontSize)},document.getElementById("btn-font-inc").onclick=()=>{e.fontSize=Math.min(20,e.fontSize+1),localStorage.setItem("rustlatex.fontSize",String(e.fontSize)),l==null||l.setFontSize(e.fontSize)},document.getElementById("btn-wrap").onclick=()=>{e.wordWrap=!e.wordWrap,localStorage.setItem("rustlatex.wordWrap",String(e.wordWrap)),l==null||l.setWordWrap(e.wordWrap),x(e.wordWrap?"Word wrap ON":"Word wrap OFF")},document.getElementById("btn-compile").onclick=()=>ie(!1),document.getElementById("toggle-autocompile").onchange=i=>{e.autoCompile=i.target.checked,x(e.autoCompile?"Auto-compile enabled":"Auto-compile disabled")},document.getElementById("btn-print-katex").onclick=()=>{var i,u;e.previewMode!=="instant"&&(e.previewMode="instant",(i=document.getElementById("mode-instant"))==null||i.classList.add("active"),(u=document.getElementById("mode-pdf"))==null||u.classList.remove("active"),ne()),setTimeout(()=>window.print(),60)},document.getElementById("btn-cmd-palette").onclick=Be,document.getElementById("btn-zen").onclick=O;const q=document.getElementById("sidebar-content");q.ondragover=i=>{i.preventDefault(),q.classList.add("drop-active")},q.ondragleave=()=>q.classList.remove("drop-active"),q.ondrop=async i=>{var c;i.preventDefault(),q.classList.remove("drop-active");const u=Array.from(((c=i.dataTransfer)==null?void 0:c.files)||[]);if(u.length===0)return;const f=new FormData;for(const s of u)f.append("file",s);try{await _(`/api/projects/${encodeURIComponent(a)}/files/upload`,{method:"POST",body:f}),await R(),x(`Uploaded ${u.length} dropped file(s)`)}catch(s){x(s.message)}},document.getElementById("btn-export-zip").onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(a)}/export.zip`},document.getElementById("btn-download-pdf").onclick=()=>{if(!e.project.last_good_build_id){x("Compile PDF first!");return}window.open(`/api/projects/${encodeURIComponent(a)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}`,"_blank")};const Q=document.getElementById("proj-title");e.me.role==="owner"&&(Q.onchange=async()=>{const i=Q.value.trim();if(i)try{const u=await _(`/api/projects/${encodeURIComponent(a)}`,{method:"PATCH",body:{title:i}});e.project=u.project}catch(u){x(u.message)}}),document.getElementById("engine-select").onchange=async i=>{if(e.me.role==="owner")try{const u=await _(`/api/projects/${encodeURIComponent(a)}`,{method:"PATCH",body:{compiler:i.target.value}});e.project=u.project}catch(u){x(u.message)}},document.querySelectorAll(".rail-btn").forEach(i=>{i.onclick=()=>{e.sidebarTab=i.dataset.tab,g()}}),document.getElementById("mode-instant").onclick=()=>{e.previewMode="instant",document.getElementById("mode-instant").classList.add("active"),document.getElementById("mode-pdf").classList.remove("active"),ne()},document.getElementById("mode-pdf").onclick=()=>{e.previewMode="pdf",document.getElementById("mode-pdf").classList.add("active"),document.getElementById("mode-instant").classList.remove("active"),ne()},document.getElementById("fmt-bold").onclick=()=>l==null?void 0:l.wrapSelection("\\textbf{","}"),document.getElementById("fmt-italic").onclick=()=>l==null?void 0:l.wrapSelection("\\textit{","}"),document.getElementById("fmt-math").onclick=()=>l==null?void 0:l.wrapSelection("$","$"),document.getElementById("fmt-eq").onclick=()=>l==null?void 0:l.insertText(`
\\begin{equation}
  E = mc^2
\\end{equation}
`),document.getElementById("fmt-cite").onclick=()=>{e.sidebarTab="bibtex",g()},document.getElementById("fmt-comment").onclick=()=>{e.sidebarTab="comments",g(),setTimeout(()=>{var i;return(i=document.getElementById("comment-input"))==null?void 0:i.focus()},40)};const K=document.getElementById("hidden-file-upload");K.onchange=async()=>{const i=Array.from(K.files||[]);if(i.length===0)return;const u=prompt("Optional subfolder (leave blank for root, e.g. figures):","")||"",f=new FormData;u.trim()&&f.append("folder",u.trim());for(const c of i)f.append("file",c);try{await _(`/api/projects/${encodeURIComponent(a)}/files/upload`,{method:"POST",body:f}),await R(),x(`Uploaded ${i.length} file(s)`)}catch(c){x(c.message)}finally{K.value=""}};const ee=document.getElementById("splitter"),V=document.getElementById("workspace-split"),G=document.getElementById("editor-pane"),Ce=document.getElementById("preview-pane");ee.onpointerdown=i=>{i.preventDefault(),ee.classList.add("dragging");const u=c=>{const s=V.getBoundingClientRect(),o=Math.max(.22,Math.min(.78,(c.clientX-s.left)/s.width));G.style.flex=`0 0 ${o*100}%`,Ce.style.flex=`1 1 ${(1-o)*100}%`},f=()=>{ee.classList.remove("dragging"),window.removeEventListener("pointermove",u),window.removeEventListener("pointerup",f)};window.addEventListener("pointermove",u),window.addEventListener("pointerup",f)},B(),ue(),N(),g(),de(!1),U(),ne(),j(),e.activeFileId&&Z(e.activeFileId)}Ae();
