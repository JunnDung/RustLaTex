import{S as Ue,H as De,t as fe,s as $,k as je,b as Fe,a as ye,l as ze,h as He,c as Ne,d as Oe,e as We,r as Ze,f as Xe,i as Ke,g as Ve,j as Ye,m as Ge,n as Qe,o as Je,p as et,q as tt,u as nt,v as it,w as at}from"./codemirror-YUdsCnD-.js";import{D as st,A as ot,U as lt,I as rt,e as Le,y as ct,a as dt,b as pt,c as _e,d as mt,f as ut,r as ft,m as bt}from"./collab-DQuUPVOj.js";import{k as ht}from"./katex-Dc8nsIP1.js";(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const c of document.querySelectorAll('link[rel="modulepreload"]'))l(c);new MutationObserver(c=>{for(const f of c)if(f.type==="childList")for(const w of f.addedNodes)w.tagName==="LINK"&&w.rel==="modulepreload"&&l(w)}).observe(document,{childList:!0,subtree:!0});function e(c){const f={};return c.integrity&&(f.integrity=c.integrity),c.referrerPolicy&&(f.referrerPolicy=c.referrerPolicy),c.crossOrigin==="use-credentials"?f.credentials="include":c.crossOrigin==="anonymous"?f.credentials="omit":f.credentials="same-origin",f}function l(c){if(c.ep)return;c.ep=!0;const f=e(c);fetch(c.href,f)}})();const ge={en:{tagline:"Blazing-fast, lightweight, 100% open-source collaborative LaTeX IDE built in Rust.",mitBadge:"MIT Open Source · 100% Free",newProject:"New Project",importZip:"Import LaTeX ZIP",yourProjects:"Your Projects",noProjects:"No projects yet. Create one from a template or import a LaTeX ZIP archive.",templatesTitle:"Start from a Template",projectTitlePlaceholder:"Project title (e.g., NeurIPS 2026 Paper)",authorNamePlaceholder:"Your display name (e.g., Alex)",createBtn:"Create Project",uploadZipBtn:"Choose .zip Archive",openBtn:"Open",deleteBtn:"Delete",rev:"rev",filesCount:"files",owner:"Owner",editor:"Editor",backDashboard:"Projects",compile:"Compile PDF",compiling:"Compiling…",instantPreview:"Instant Preview",compiledPdf:"Compiled PDF",share:"Share & Team",history:"History",exportZip:"Export ZIP",downloadPdf:"PDF",synced:"Synced",syncing:"Syncing…",offline:"Offline — saved locally",revoked:"Access revoked — local draft kept",connecting:"Connecting…",tabFiles:"Files",tabOutline:"Outline",tabBibtex:"BibTeX",tabSymbols:"Symbols",tabComments:"Comments",newFile:"New File",uploadFile:"Upload",setMainFile:"Set as Main .tex",mainBadge:"MAIN",rename:"Rename",words:"words",diagnostics:"Build Diagnostics",rawLog:"Raw Log",noErrors:"No errors or warnings.",stalePdfBanner:"Document edited since last PDF build — recompile to update PDF.",failedPdfBanner:"Latest build failed — displaying last successful PDF.",noPdfYet:"Click Compile PDF (Ctrl+Enter) to generate a publication-ready PDF.",joinProject:"Join Project",inviteHeading:"You have been invited to collaborate",inviteExpired:"This invitation link has expired.",inviteRevoked:"This invitation link was deactivated by the project owner.",inviteInvalid:"Invalid invitation link.",createInvite:"Create Invite Link",copyLink:"Copy Link",copied:"Copied!",revoke:"Revoke",members:"Team Members",activeInvites:"Invite Links",createSnapshot:"Save Snapshot",snapshotLabelPlaceholder:"Snapshot label (e.g., Before reviewer edits)",restore:"Restore",diffAgainstCurrent:"Diff vs Current",noChanges:"No differences from current workspace.",addComment:"Add Review Comment",commentPlaceholder:"Write a review comment for the current line…",resolve:"Resolve",reopen:"Reopen",insertTable:"Insert Table",tableBuilder:"Visual Table Builder",addBibEntry:"Add BibTeX Entry",engine:"Engine",zenMode:"Zen Mode",commandPalette:"Quick Command (Ctrl+K)",autoCompile:"Auto",printPdf:"Print KaTeX PDF",revokedBanner:"Your access to this project was revoked by the owner. Your unsynced local edits remain safely stored in this browser."},vi:{tagline:"Trình soạn thảo LaTeX cộng tác siêu nhanh, siêu nhẹ, 100% mã nguồn mở và miễn phí bằng Rust.",mitBadge:"Mã nguồn mở MIT · Miễn phí 100%",newProject:"Tạo dự án mới",importZip:"Nhập tệp ZIP LaTeX",yourProjects:"Dự án của bạn",noProjects:"Chưa có dự án nào. Hãy tạo từ mẫu có sẵn hoặc nhập tệp ZIP LaTeX.",templatesTitle:"Bắt đầu từ Mẫu có sẵn",projectTitlePlaceholder:"Tên dự án (VD: Khóa luận tốt nghiệp 2026)",authorNamePlaceholder:"Tên hiển thị của bạn (VD: Minh)",createBtn:"Tạo dự án",uploadZipBtn:"Chọn tệp .zip",openBtn:"Mở",deleteBtn:"Xóa",rev:"phiên bản",filesCount:"tệp",owner:"Chủ sở hữu",editor:"Thành viên",backDashboard:"Dự án",compile:"Biên dịch PDF",compiling:"Đang biên dịch…",instantPreview:"Xem trực tiếp",compiledPdf:"PDF đã biên dịch",share:"Chia sẻ & Nhóm",history:"Lịch sử",exportZip:"Tải ZIP",downloadPdf:"PDF",synced:"Đã đồng bộ",syncing:"Đang lưu…",offline:"Ngoại tuyến — đã lưu cục bộ",revoked:"Đã bị thu hồi quyền — giữ bản cục bộ",connecting:"Đang kết nối…",tabFiles:"Tệp tin",tabOutline:"Mục lục",tabBibtex:"BibTeX",tabSymbols:"Ký hiệu",tabComments:"Góp ý",newFile:"Tệp mới",uploadFile:"Tải lên",setMainFile:"Đặt làm tệp chính",mainBadge:"CHÍNH",rename:"Đổi tên",words:"từ",diagnostics:"Lỗi & Cảnh báo",rawLog:"Nhật ký gốc",noErrors:"Không có lỗi hay cảnh báo nào.",stalePdfBanner:"Tài liệu đã được sửa sau lần biên dịch PDF gần nhất — bấm Biên dịch lại.",failedPdfBanner:"Lần biên dịch mới nhất bị lỗi — đang giữ bản PDF thành công gần nhất.",noPdfYet:"Bấm Biên dịch PDF (Ctrl+Enter) để tạo tệp PDF hoàn chỉnh.",joinProject:"Tham gia dự án",inviteHeading:"Bạn được mời cộng tác trên dự án LaTeX",inviteExpired:"Liên kết mời này đã hết hạn.",inviteRevoked:"Liên kết mời này đã bị chủ dự án vô hiệu hóa.",inviteInvalid:"Liên kết mời không hợp lệ.",createInvite:"Tạo link mời",copyLink:"Chép link",copied:"Đã chép!",revoke:"Thu hồi",members:"Thành viên nhóm",activeInvites:"Liên kết mời",createSnapshot:"Lưu mốc phiên bản",snapshotLabelPlaceholder:"Tên mốc (VD: Trước khi sửa góp ý)",restore:"Khôi phục",diffAgainstCurrent:"So sánh với hiện tại",noChanges:"Không có thay đổi so với bản hiện tại.",addComment:"Thêm góp ý",commentPlaceholder:"Nhập góp ý cho dòng hiện tại…",resolve:"Xong",reopen:"Mở lại",insertTable:"Chèn bảng",tableBuilder:"Tạo bảng trực quan",addBibEntry:"Thêm trích dẫn BibTeX",engine:"Trình biên dịch",zenMode:"Chế độ tập trung",commandPalette:"Lệnh nhanh (Ctrl+K)",autoCompile:"Tự động",printPdf:"In PDF KaTeX",revokedBanner:"Quyền truy cập dự án của bạn đã bị chủ sở hữu thu hồi. Các thay đổi chưa đồng bộ vẫn được giữ an toàn trên trình duyệt này."}};let be=localStorage.getItem("rustlatex.lang")||"en";ge[be]||(be="en");function Be(){return be}function gt(o){ge[o]&&(be=o,localStorage.setItem("rustlatex.lang",o))}function u(o){return ge[be]&&ge[be][o]||ge.en[o]||o}function ve(o){let n="";for(let l=0;l<o.length;l+=32768)n+=String.fromCharCode.apply(null,o.subarray(l,l+32768));return btoa(n)}function $e(o){const n=atob(o),e=new Uint8Array(n.length);for(let l=0;l<n.length;l++)e[l]=n.charCodeAt(l);return e}const yt=Ue.define({startState(){return{inMath:!1}},token(o,n){return o.peek()==="%"?(o.skipToEnd(),"comment"):o.match("$$")?(n.inMath=!n.inMath,"string"):o.peek()==="$"?(o.next(),n.inMath=!n.inMath,"string"):o.match(/\\(?:begin|end)\{[^}]*\}/)?"keyword":o.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)?"heading":o.match(/\\[a-zA-Z@]+\*?/)||o.match(/\\[^a-zA-Z\s]/)?n.inMath?"string":"tagName":o.peek()==="{"||o.peek()==="}"||o.peek()==="["||o.peek()==="]"?(o.next(),"bracket"):(o.next(),n.inMath?"string":null)}}),vt=De.define([{tag:fe.comment,class:"tok-tex-comment"},{tag:fe.keyword,class:"tok-tex-env"},{tag:fe.heading,class:"tok-tex-section"},{tag:fe.tagName,class:"tok-tex-cmd"},{tag:fe.string,class:"tok-tex-math"},{tag:fe.bracket,class:"tok-tex-brace"}]),$t=[$("\\section{${Title}}\n\\label{sec:${label}}\n${}",{label:"\\section",detail:"Numbered section",type:"keyword"}),$("\\subsection{${Title}}\n${}",{label:"\\subsection",detail:"Numbered subsection",type:"keyword"}),$("\\subsubsection{${Title}}\n${}",{label:"\\subsubsection",detail:"Sub-subsection",type:"keyword"}),$(`\\begin{equation}
\\label{eq:\${label}}
  \${E = mc^2}
\\end{equation}`,{label:"\\begin{equation}",detail:"Numbered equation",type:"keyword"}),$("\\begin{align}\n  ${a} &= ${b} \\\\\n  ${c} &= ${d}\n\\end{align}",{label:"\\begin{align}",detail:"Aligned equations",type:"keyword"}),$(`\\begin{itemize}
  \\item \${First item}
  \\item \${Second item}
\\end{itemize}`,{label:"\\begin{itemize}",detail:"Bulleted list",type:"keyword"}),$(`\\begin{enumerate}
  \\item \${First item}
  \\item \${Second item}
\\end{enumerate}`,{label:"\\begin{enumerate}",detail:"Numbered list",type:"keyword"}),$(`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{\${image}}
\\caption{\${Caption}}
\\label{fig:\${label}}
\\end{figure}`,{label:"\\begin{figure}",detail:"Figure with caption",type:"keyword"}),$(`\\begin{table}[h]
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
\\end{table}`,{label:"\\begin{table}",detail:"Booktabs table",type:"keyword"}),$(`\\begin{abstract}
\${Summary text}
\\end{abstract}`,{label:"\\begin{abstract}",detail:"Abstract block",type:"keyword"}),$(`\\begin{verbatim}
\${code}
\\end{verbatim}`,{label:"\\begin{verbatim}",detail:"Code / verbatim",type:"keyword"}),$(`\\begin{quote}
\${Quoted text}
\\end{quote}`,{label:"\\begin{quote}",detail:"Block quote",type:"keyword"}),$("\\textbf{${text}}",{label:"\\textbf",detail:"Bold text",type:"function"}),$("\\textit{${text}}",{label:"\\textit",detail:"Italic text",type:"function"}),$("\\texttt{${code}}",{label:"\\texttt",detail:"Monospace text",type:"function"}),$("\\emph{${text}}",{label:"\\emph",detail:"Emphasized text",type:"function"}),$("\\underline{${text}}",{label:"\\underline",detail:"Underlined text",type:"function"}),$("\\href{${https://}}{${label}}",{label:"\\href",detail:"Hyperlink",type:"function"}),$("\\frac{${num}}{${den}}",{label:"\\frac",detail:"Fraction",type:"function"}),$("\\sqrt{${x}}",{label:"\\sqrt",detail:"Square root",type:"function"}),$("\\sum_{${i=1}}^{${n}} ${}",{label:"\\sum",detail:"Summation",type:"function"}),$("\\int_{${a}}^{${b}} ${} \\, dx",{label:"\\int",detail:"Integral",type:"function"}),$("\\lim_{${x \\to \\infty}} ${}",{label:"\\lim",detail:"Limit",type:"function"}),$("\\cite{${key}}",{label:"\\cite",detail:"Citation from .bib",type:"function"}),$("\\ref{${label}}",{label:"\\ref",detail:"Cross-reference",type:"function"}),$("\\eqref{${eq:label}}",{label:"\\eqref",detail:"Equation reference",type:"function"}),$("\\label{${key}}",{label:"\\label",detail:"Define anchor label",type:"function"}),$("\\input{${sections/file}}",{label:"\\input",detail:"Include .tex file",type:"function"}),$("\\includegraphics[width=0.8\\linewidth]{${file}}",{label:"\\includegraphics",detail:"Insert image",type:"function"}),$("\\usepackage{${package}}",{label:"\\usepackage",detail:"Import LaTeX package",type:"keyword"}),$("\\newcommand{\\${cmd}}[1]{${definition}}",{label:"\\newcommand",detail:"Custom macro",type:"keyword"}),$("\\alpha",{label:"\\alpha",detail:"α",type:"constant"}),$("\\beta",{label:"\\beta",detail:"β",type:"constant"}),$("\\gamma",{label:"\\gamma",detail:"γ",type:"constant"}),$("\\delta",{label:"\\delta",detail:"δ",type:"constant"}),$("\\epsilon",{label:"\\epsilon",detail:"ε",type:"constant"}),$("\\theta",{label:"\\theta",detail:"θ",type:"constant"}),$("\\lambda",{label:"\\lambda",detail:"λ",type:"constant"}),$("\\mu",{label:"\\mu",detail:"μ",type:"constant"}),$("\\pi",{label:"\\pi",detail:"π",type:"constant"}),$("\\sigma",{label:"\\sigma",detail:"σ",type:"constant"}),$("\\omega",{label:"\\omega",detail:"ω",type:"constant"}),$("\\infty",{label:"\\infty",detail:"∞",type:"constant"}),$("\\partial",{label:"\\partial",detail:"∂",type:"constant"}),$("\\nabla",{label:"\\nabla",detail:"∇",type:"constant"}),$("\\forall",{label:"\\forall",detail:"∀",type:"constant"}),$("\\exists",{label:"\\exists",detail:"∃",type:"constant"}),$("\\in",{label:"\\in",detail:"∈",type:"constant"}),$("\\subset",{label:"\\subset",detail:"⊂",type:"constant"}),$("\\leq",{label:"\\leq",detail:"≤",type:"constant"}),$("\\geq",{label:"\\geq",detail:"≥",type:"constant"}),$("\\neq",{label:"\\neq",detail:"≠",type:"constant"}),$("\\approx",{label:"\\approx",detail:"≈",type:"constant"}),$("\\rightarrow",{label:"\\rightarrow",detail:"→",type:"constant"}),$("\\Rightarrow",{label:"\\Rightarrow",detail:"⇒",type:"constant"})];function xt(o){return n=>{const e=o(),l=n.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);if(l){const d=l.text.lastIndexOf(","),g=l.text.lastIndexOf("{"),C=Math.max(d,g)+1,k=l.from+C,T=e.citations.map(I=>({label:I.key,detail:`${I.author||""} (${I.year||""})`.trim(),info:I.title,type:"variable"}));if(T.length>0)return{from:k,options:T,validFor:/^[^,}]*$/}}const c=n.matchBefore(/\\(?:eq)?ref\{[^}]*$/);if(c){const d=c.from+c.text.lastIndexOf("{")+1,g=e.labels.map(C=>({label:C.key,detail:`${C.file}:${C.line}`,type:"variable"}));if(g.length>0)return{from:d,options:g,validFor:/^[^}]*$/}}const f=n.matchBefore(/\\(?:input|include)\{[^}]*$/);if(f){const d=f.from+f.text.lastIndexOf("{")+1,g=e.texFiles.map(C=>({label:C.replace(/\.tex$/i,""),detail:C,type:"text"}));if(g.length>0)return{from:d,options:g,validFor:/^[^}]*$/}}const w=n.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);if(w){const d=w.from+w.text.lastIndexOf("{")+1,g=e.imageFiles.map(C=>({label:C,detail:"image asset",type:"text"}));if(g.length>0)return{from:d,options:g,validFor:/^[^}]*$/}}const x=n.matchBefore(/\\[a-zA-Z{}]*$/);return!x&&!n.explicit||x&&x.from===x.to&&!n.explicit?null:{from:x?x.from:n.pos,options:$t,validFor:/^\\[a-zA-Z{}]*$/}}}function wt(o){return at(n=>{const e=[],l=n.state.doc.toString(),c=l.split(`
`),f=o(),w=new Set(f.labels.map(I=>I.key)),x=new Set(f.citations.map(I=>I.key)),d=[];let g=0,C=0,k=!1,T=0;for(let I=0;I<c.length;I++){const H=c[I],Y=H.length,te=kt(H),q=te>=0?H.slice(0,te):H;if(k){(q.includes("\\end{verbatim}")||q.includes("\\end{lstlisting}"))&&(k=!1,d.length&&(d[d.length-1].env==="verbatim"||d[d.length-1].env==="lstlisting")&&d.pop()),T+=Y+1;continue}for(let F=0;F<q.length;F++){if(q[F]==="\\"){F++;continue}q[F]==="{"?(g++,C=T+F):q[F]==="}"&&(g===0?e.push({from:T+F,to:T+F+1,severity:"error",message:"Unexpected closing '}' without matching '{'"}):g--)}const ne=/\\(begin|end)\{([^}]+)\}/g;let M;for(;(M=ne.exec(q))!==null;){const F=M[1],j=M[2].trim(),R=T+M.index,G=R+M[0].length;if(F==="begin")(j==="verbatim"||j==="lstlisting")&&(k=!0),d.push({env:j,from:R,to:G});else if(d.length===0)e.push({from:R,to:G,severity:"error",message:`Unexpected \\end{${j}} without matching \\begin`});else{const V=d.pop();V.env!==j&&e.push({from:R,to:G,severity:"error",message:`\\end{${j}} does not match open \\begin{${V.env}}`})}}if(w.size>0){const F=/\\(?:eq)?ref\{([^}]+)\}/g;for(;(M=F.exec(q))!==null;){const j=M[1].trim();w.has(j)||e.push({from:T+M.index,to:T+M.index+M[0].length,severity:"warning",message:`Label '${j}' is not defined in this project`})}}if(x.size>0){const F=/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;for(;(M=F.exec(q))!==null;){const j=M[1].split(",").map(R=>R.trim()).filter(Boolean);for(const R of j)x.has(R)||e.push({from:T+M.index,to:T+M.index+M[0].length,severity:"warning",message:`Citation '${R}' not found in .bib files`})}}T+=Y+1}for(const I of d)e.push({from:I.from,to:I.to,severity:"error",message:`Unclosed environment \\begin{${I.env}}`});return g>0&&C<l.length&&e.push({from:C,to:Math.min(C+1,l.length),severity:"error",message:`Unclosed '{' (${g} remaining)`}),e},{delay:350})}function kt(o){for(let n=0;n<o.length;n++)if(o[n]==="%"){let e=0,l=n-1;for(;l>=0&&o[l]==="\\";)e++,l--;if(e%2===0)return n}return-1}function Ct(o){let n=o;const e=n.indexOf("\\begin{document}");e>=0&&(n=n.slice(e+16));const l=n.indexOf("\\end{document}");l>=0&&(n=n.slice(0,l)),n=n.replace(/(^|[^\\])%.*$/gm,"$1").replace(/\$\$[\s\S]*?\$\$/g," ").replace(/\$[^$]*\$/g," ").replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g," ").replace(/\\[a-zA-Z@]+\*?/g," ").replace(/[{}[\]~\\]/g," ");const c=n.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);return c?c.length:0}class Tt{constructor({mountEl:n,projectId:e,member:l,fileId:c,filePath:f,sendWs:w,getProjectMeta:x,onTextChange:d,onCursorChange:g,onSyncStateChange:C,onCompileShortcut:k,onCommandPaletteShortcut:T}){this.mountEl=n,this.projectId=e,this.member=l,this.fileId=c,this.filePath=f,this.sendWs=w,this.getProjectMeta=x,this.onTextChange=d,this.onCursorChange=g,this.onSyncStateChange=C,this.onCompileShortcut=k,this.onCommandPaletteShortcut=T,this.doc=new st,this.ytext=this.doc.getText("content"),this.awareness=new ot(this.doc),this.undoManager=new lt(this.ytext),this.pendingAcks=new Map,this.queuedUpdates=[],this.batchTimer=null,this.syncResolvers=[],this.destroyed=!1,this.idbReady=!1,this.wsSynced=!1,this.msgCounter=0,this.awareness.setLocalStateField("user",{name:l.display_name,color:l.color,colorLight:l.color+"33"});const I=`rustlatex:${e}:${l.id}:${c}`;this.idb=new rt(I,this.doc),this.idb.whenSynced.then(()=>{this.destroyed||(this.idbReady=!0,this.onTextChange(this.ytext.toString()),this.requestServerSync())}),this._onDocUpdate=(H,Y)=>{if(!this.destroyed){if(Y==="remote"||Y===this.idb){this.onTextChange(this.ytext.toString());return}this.onTextChange(this.ytext.toString()),this.enqueueLocalUpdate(H)}},this.doc.on("update",this._onDocUpdate),this._onAwarenessUpdate=({added:H,updated:Y,removed:te},q)=>{if(this.destroyed||q==="remote"||!H.concat(Y).concat(te).includes(this.doc.clientID))return;const M=Le(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:ve(M),client_id:this.doc.clientID})},this.awareness.on("update",this._onAwarenessUpdate),this.view=this._mountCodeMirror()}_mountCodeMirror(){this.mountEl.innerHTML="";const n=je.of([{key:"Mod-Enter",run:()=>{var l;return(l=this.onCompileShortcut)==null||l.call(this),!0}},{key:"Mod-s",run:()=>{var l;return(l=this.onCompileShortcut)==null||l.call(this),!0}},{key:"Mod-k",run:()=>{var l;return(l=this.onCommandPaletteShortcut)==null||l.call(this),!0}},{key:"Mod-b",run:l=>(Te(l,"\\textbf{","}"),!0)},{key:"Mod-i",run:l=>(Te(l,"\\textit{","}"),!0)},{key:"Mod-/",run:l=>(Et(l),!0)},{key:"Enter",run:l=>It(l)}]),e=Fe.create({doc:this.ytext.toString(),extensions:[ze(),He(),Ne(),Oe(),We(),Ze(),Xe(),Ke(),Ve(),Ye(),Ge(),ye.lineWrapping,yt,Qe(vt),Je({override:[xt(this.getProjectMeta)],activateOnTyping:!0}),wt(this.getProjectMeta),et(),ct(this.ytext,this.awareness,{undoManager:this.undoManager}),n,je.of([...dt,...tt,...nt,it]),ye.updateListener.of(l=>{if(l.selectionSet||l.docChanged){const c=l.state.selection.main.head,f=l.state.doc.lineAt(c);this.onCursorChange({line:f.number,col:c-f.from+1})}})]});return new ye({state:e,parent:this.mountEl})}requestServerSync(){if(this.destroyed||!this.idbReady)return;const n=pt(this.doc);this.sendWs({type:"subscribe_file",file_id:this.fileId,state_vector_b64:ve(n)})}handleServerSyncState(n,e){if(this.destroyed)return;if(n){const c=$e(n);c.length>0&&_e(this.doc,c,"remote")}if(this.wsSynced=!0,e){const c=$e(e),f=mt(this.doc,c);f.length>2?this.pushUpdateToServer(f):this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}else this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters());const l=Le(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:ve(l),client_id:this.doc.clientID})}handleRemoteUpdate(n){if(this.destroyed)return;const e=$e(n);e.length>0&&_e(this.doc,e,"remote")}handleRemoteAwareness(n){if(!this.destroyed)try{const e=$e(n);ut(this.awareness,e,"remote")}catch{}}handleRemoveAwareness(n){if(!(this.destroyed||!(n!=null&&n.length)))try{ft(this.awareness,n,"remote")}catch{}}enqueueLocalUpdate(n){this.queuedUpdates.push(n),this.onSyncStateChange("syncing"),this.batchTimer||(this.batchTimer=setTimeout(()=>this.flushQueuedUpdates(),18))}flushQueuedUpdates(){if(this.batchTimer&&(clearTimeout(this.batchTimer),this.batchTimer=null),this.queuedUpdates.length===0)return;const n=this.queuedUpdates.splice(0,this.queuedUpdates.length),e=n.length===1?n[0]:bt(n);this.pushUpdateToServer(e)}pushUpdateToServer(n){const e=`${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;this.pendingAcks.set(e,n),this.sendWs({type:"doc_update",file_id:this.fileId,update_b64:ve(n),client_msg_id:e})?this.onSyncStateChange("syncing"):this.onSyncStateChange("offline")}handleAck(n){n&&this.pendingAcks.delete(n),this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}handleDisconnected(){this.wsSynced=!1}hasPendingEdits(){return this.pendingAcks.size>0||this.queuedUpdates.length>0}waitForPersisted(n=6e3){return this.flushQueuedUpdates(),this.pendingAcks.size===0&&this.wsSynced?Promise.resolve(!0):new Promise(e=>{const l=setTimeout(()=>e(!1),n);this.syncResolvers.push(()=>{clearTimeout(l),e(!0)})})}_resolveWaiters(){const n=this.syncResolvers.splice(0,this.syncResolvers.length);for(const e of n)e()}getText(){return this.ytext.toString()}getCurrentLine(){const n=this.view.state.selection.main.head;return this.view.state.doc.lineAt(n).number}jumpToLine(n){const e=this.view.state.doc,l=Math.max(1,Math.min(n||1,e.lines)),c=e.line(l);this.view.dispatch({selection:{anchor:c.from},effects:ye.scrollIntoView(c.from,{y:"center"})}),this.view.focus()}insertText(n){const e=this.view.state.selection.main;this.view.dispatch({changes:{from:e.from,to:e.to,insert:n},selection:{anchor:e.from+n.length}}),this.view.focus()}wrapSelection(n,e){Te(this.view,n,e)}destroy(){this.flushQueuedUpdates(),this.destroyed=!0,this.doc.off("update",this._onDocUpdate),this.awareness.off("update",this._onAwarenessUpdate),this._resolveWaiters(),this.awareness.destroy(),this.view.destroy(),this.idb.destroy(),this.doc.destroy()}}function Te(o,n,e){const l=o.state.selection.main,c=o.state.sliceDoc(l.from,l.to),f=`${n}${c}${e}`;o.dispatch({changes:{from:l.from,to:l.to,insert:f},selection:{anchor:l.from+n.length,head:l.from+n.length+c.length}}),o.focus()}function Et(o){const{from:n,to:e}=o.state.selection.main,l=o.state.doc.lineAt(n).number,c=o.state.doc.lineAt(e).number,f=[];for(let w=l;w<=c;w++){const x=o.state.doc.line(w);if(x.text.trimStart().startsWith("%")){const d=x.text.indexOf("%"),g=x.text[d+1]===" "?2:1;f.push({from:x.from+d,to:x.from+d+g,insert:""})}else f.push({from:x.from,to:x.from,insert:"% "})}o.dispatch({changes:f})}function It(o){const n=o.state.selection.main;if(!n.empty)return!1;const e=o.state.doc.lineAt(n.from),c=e.text.slice(0,n.from-e.from).match(/^(\s*)\\begin\{([^}]+)\}\s*$/);if(!c)return!1;const f=c[1],w=c[2].trim();if(o.state.doc.sliceString(n.from,Math.min(o.state.doc.length,n.from+400)).includes(`\\end{${w}}`))return!1;const d=`
${f}  
${f}\\end{${w}}`;return o.dispatch({changes:{from:n.from,to:n.to,insert:d},selection:{anchor:n.from+f.length+3}}),!0}function J(o){return String(o).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function K(o){for(let n=0;n<o.length;n++)if(o[n]==="%"){let e=0,l=n-1;for(;l>=0&&o[l]==="\\";)e++,l--;if(e%2===0)return o.slice(0,n)}return o}function Me(o,n){try{return ht.renderToString(o.trim(),{displayMode:n,throwOnError:!1,strict:!1,trust:!1})}catch{return`<span style="color:#dc2626;font-family:monospace">${J(o)}</span>`}}function Ee(o){const n=[],e=new Map,l=/@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\s*\}/g,c=/(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")/gi;for(const[f,w]of Object.entries(o)){if(!f.toLowerCase().endsWith(".bib"))continue;let x;for(;(x=l.exec(w))!==null;){const d=x[1].toLowerCase(),g=x[2].trim(),C=x[3],k={type:d,key:g,file:f,author:"",title:"",venue:"",year:""};let T;for(;(T=c.exec(C))!==null;){const I=T[1].toLowerCase(),H=(T[2]??T[3]??"").replace(/\s+/g," ").replace(/[{}]/g,"").trim();I==="author"?k.author=H:I==="title"?k.title=H:(I==="journal"||I==="booktitle"||I==="publisher")&&!k.venue?k.venue=H:I==="year"&&(k.year=H)}n.push(k),e.set(g,k)}}return{entries:n,byKey:e}}function Bt(o){const n=[],e=[],l=/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/,c=/\\label\{([^}]+)\}/g;for(const[f,w]of Object.entries(o)){if(!f.toLowerCase().endsWith(".tex"))continue;const x=w.split(`
`);for(let d=0;d<x.length;d++){const g=K(x[d]),C=g.match(l);if(C){const T={part:1,chapter:1,section:1,subsection:2,subsubsection:3};n.push({file:f,line:d+1,level:T[C[1]]||1,title:C[2].replace(/\\[a-zA-Z]+\{([^}]*)\}/g,"$1").trim()})}let k;for(;(k=c.exec(g))!==null;)e.push({key:k[1].trim(),file:f,line:d+1})}}return{outline:n,labels:e}}function Q(o,n){const e=o.indexOf(n);if(e<0)return null;let l=o.slice(e+n.length).trimStart();if(l.startsWith("[")){const w=l.indexOf("]");w>=0&&(l=l.slice(w+1).trimStart())}if(!l.startsWith("{"))return null;let c=0,f="";for(let w=0;w<l.length;w++){const x=l[w];if(x==="{")c++,c>1&&(f+=x);else if(x==="}"){if(c--,c===0)return f;f+=x}else f+=x}return null}function Pe(o,n,e=new Set){const l=n[o];if(typeof l!="string")return[];const c=[],f=l.split(`
`),w=/\\(?:input|include)\{([^}]+)\}/;for(let x=0;x<f.length;x++){const d=f[x],C=K(d).match(w);if(C){const k=C[1].trim().replace(/\\/g,"/"),T=n[k]!==void 0?k:n[`${k}.tex`]!==void 0?`${k}.tex`:null;if(T&&!e.has(T)){e.add(T),c.push(...Pe(T,n,e)),e.delete(T);continue}}c.push({file:o,line:x+1,text:d})}return c}function St({mainFile:o,filesContentMap:n,fileEntries:e,projectId:l}){const c=Pe(o,n);if(c.length===0)return`<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${J(o)}</code> to see live preview.</p></div>`;const{byKey:f}=Ee(n),w=new Map(e.map(v=>[v.path,v]));let x="",d="",g=new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});const C=new Map;let k=0,T=0,I=0,H=0,Y=0,te=0,q="1",ne=!1;for(const v of c){const _=K(v.text).trim();if(_.includes("\\begin{document}")){ne=!0;continue}if(_.includes("\\end{document}"))break;if(!ne){const h=Q(_,"\\title");h!==null&&(x=h);const S=Q(_,"\\author");S!==null&&(d=S);const N=Q(_,"\\date");N!==null&&(g=N.replace(/\\today/g,g));continue}_.includes("\\section{")||_.includes("\\chapter{")?(k++,T=0,I=0,q=`${k}`):_.includes("\\subsection{")?(T++,I=0,q=`${k}.${T}`):_.includes("\\subsubsection{")?(I++,q=`${k}.${T}.${I}`):_.includes("\\begin{equation}")||_.includes("\\begin{align}")?(H++,q=`${H}`):_.includes("\\begin{table}")?(Y++,q=`${Y}`):_.includes("\\begin{figure}")&&(te++,q=`${te}`);for(const h of _.matchAll(/\\label\{([^}]+)\}/g))C.set(h[1].trim(),q)}const M=[],F=new Set;function j(v){const _=[];let h=v.replace(/\$([^$]+)\$/g,(S,N)=>{const le=_.length;return _.push(Me(N,!1)),`@@MATH${le}@@`});h=J(h),h=h.replace(/\\today\b/g,J(g)).replace(/\\\\/g,"<br/>").replace(/\\quad\b/g,"&emsp;").replace(/\\qquad\b/g,"&emsp;&emsp;").replace(/~/g,"&nbsp;").replace(/\\%/g,"%").replace(/\\&amp;/g,"&amp;").replace(/\\\$/g,"$").replace(/\\_/g,"_").replace(/\\#/g,"#").replace(/---/g,"&mdash;").replace(/--/g,"&ndash;"),h=h.replace(/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g,(S,N)=>`<span style="color:#0f766e;font-weight:600">[${N.split(",").map(Z=>Z.trim()).filter(Boolean).map(Z=>(F.has(Z)||(F.add(Z),M.push(Z)),M.indexOf(Z)+1)).join(", ")}]</span>`),h=h.replace(/\\eqref\{([^}]+)\}/g,(S,N)=>`<span style="color:#1d4ed8">(${C.get(N.trim())??"??"})</span>`),h=h.replace(/\\ref\{([^}]+)\}/g,(S,N)=>`<span style="color:#1d4ed8">${C.get(N.trim())??"??"}</span>`);for(let S=0;S<3;S++)h=h.replace(/\\textbf\{([^{}]*)\}/g,"<strong>$1</strong>").replace(/\\textit\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\emph\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\texttt\{([^{}]*)\}/g,'<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>').replace(/\\underline\{([^{}]*)\}/g,"<u>$1</u>").replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$2</a>').replace(/\\url\{([^}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\\label\{[^}]*\}/g,"");return h=h.replace(/@@MATH(\d+)@@/g,(S,N)=>_[Number(N)]||""),h}const R=[];let G=!1,V=[],ie=null,ae=0,se=0,me=0,Ce=0,oe=0,z=0;const O=()=>{V.length>0&&ie&&(R.push(`<p data-src-file="${J(ie.file)}" data-src-line="${ie.line}">${j(V.join(" "))}</p>`),V=[],ie=null)};for(let v=0;v<c.length;v++){const _=c[v],h=K(_.text).trim(),S=`data-src-file="${J(_.file)}" data-src-line="${_.line}"`;if(h.includes("\\begin{document}")){G=!0;continue}if(h.includes("\\end{document}")){O();break}if(!G)continue;if(!h){O();continue}if(h.includes("\\maketitle")){O(),x&&R.push(`<div class="paper-title-block" ${S}>
            <h1>${j(x)}</h1>
            ${d?`<div class="paper-author">${j(d)}</div>`:""}
            ${g?`<div class="paper-date">${j(g)}</div>`:""}
          </div>`);continue}if(h.includes("\\begin{abstract}")){O();const A=[];for(v++;v<c.length&&!K(c[v].text).includes("\\end{abstract}");){const D=K(c[v].text).trim();D&&A.push(D),v++}R.push(`<div class="paper-abstract" ${S}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${j(A.join(" "))}</div>
        </div>`);continue}if(h.includes("\\begin{verbatim}")||h.includes("\\begin{lstlisting}")){O();const A=h.includes("lstlisting")?"\\end{lstlisting}":"\\end{verbatim}",D=[];for(v++;v<c.length&&!c[v].text.includes(A);)D.push(c[v].text),v++;R.push(`<pre class="paper-verbatim" ${S}><code>${J(D.join(`
`))}</code></pre>`);continue}if(h.includes("\\begin{equation}")||h.includes("\\begin{equation*}")||h.includes("\\begin{align}")||h.includes("\\begin{align*}")||h.startsWith("\\[")||h.startsWith("$$")){O();const A=h.includes("\\begin{equation}")||h.includes("\\begin{align}"),D=h.includes("\\begin{align"),X=h.includes("\\begin{equation*}")?"\\end{equation*}":h.includes("\\begin{equation}")?"\\end{equation}":h.includes("\\begin{align*}")?"\\end{align*}":h.includes("\\begin{align}")?"\\end{align}":h.startsWith("\\[")?"\\]":"$$";let W="";if(X==="$$"&&h.length>2&&h.slice(2).includes("$$")||X==="\\]"&&h.includes("\\]"))W=h.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g,"");else{const a=[];for(v++;v<c.length&&!K(c[v].text).includes(X);){const p=K(c[v].text).trim();p&&!p.startsWith("\\label{")&&a.push(p),v++}W=D?`\\begin{aligned}${a.join(`
`)}\\end{aligned}`:a.join(`
`)}const ee=A?`<span class="paper-eq-num">(${++Ce})</span>`:"";R.push(`<div class="paper-eq-row" ${S}><div class="paper-eq-body">${Me(W,!0)}</div>${ee}</div>`);continue}if(h.includes("\\begin{itemize}")||h.includes("\\begin{enumerate}")){O();const A=h.includes("enumerate")?"ol":"ul",D=A==="ol"?"\\end{enumerate}":"\\end{itemize}",X=[];let W=null;for(v++;v<c.length&&!K(c[v].text).includes(D);){const a=c[v],p=K(a.text).trim();p.startsWith("\\item")?(W&&X.push(W),W={file:a.file,line:a.line,text:p.replace(/^\\item(?:\[[^\]]*\])?\s*/,"")}):p&&W&&(W.text+=" "+p),v++}W&&X.push(W);const ee=X.map(a=>`<li data-src-file="${J(a.file)}" data-src-line="${a.line}">${j(a.text)}</li>`).join("");R.push(`<${A}>${ee}</${A}>`);continue}if(h.includes("\\begin{quote}")){O();const A=[];for(v++;v<c.length&&!K(c[v].text).includes("\\end{quote}");){const D=K(c[v].text).trim();D&&A.push(D),v++}R.push(`<blockquote class="paper-quote" ${S}>${j(A.join(" "))}</blockquote>`);continue}if(h.includes("\\begin{table}")||h.includes("\\begin{tabular}")){O();const A=h.includes("\\begin{table}"),D=A?"\\end{table}":"\\end{tabular}";A&&oe++;let X="";const W=[];let ee=h.includes("\\begin{tabular}");for(v++;v<c.length&&!K(c[v].text).includes(D);){const p=K(c[v].text).trim(),m=Q(p,"\\caption");if(m!==null&&(X=m),p.includes("\\begin{tabular}")){ee=!0,v++;continue}if(p.includes("\\end{tabular}")){ee=!1,v++;continue}if(ee&&p&&!/^\\(?:toprule|midrule|bottomrule|hline)/.test(p)){const s=p.replace(/\\\\\s*$/,"").trim();s&&W.push(s.split("&").map(t=>t.trim()))}v++}const a=W.map((p,m)=>`<tr>${p.map(s=>m===0?`<th>${j(s)}</th>`:`<td>${j(s)}</td>`).join("")}</tr>`).join("");R.push(`<div class="paper-table-wrap" ${S}>
          ${X?`<div class="paper-caption"><strong>Table ${Math.max(oe,1)}:</strong> ${j(X)}</div>`:""}
          <table class="paper-table">${a}</table>
        </div>`);continue}if(h.includes("\\begin{figure}")){O(),z++;let A="",D="";for(v++;v<c.length&&!K(c[v].text).includes("\\end{figure}");){const ee=K(c[v].text).trim(),a=Q(ee,"\\caption");a!==null&&(A=a);const p=ee.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);p&&(D=p[1].trim()),v++}const X=jt(D,w),W=X?`<img src="/api/projects/${encodeURIComponent(l)}/files/${encodeURIComponent(X.id)}/raw" alt="${J(A||D)}" />`:`<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${J(D)}</code></div>`;R.push(`<figure class="paper-figure" ${S}>
          ${W}
          ${A?`<figcaption class="paper-caption"><strong>Figure ${z}:</strong> ${j(A)}</figcaption>`:""}
        </figure>`);continue}const N=Q(h,"\\section*")??Q(h,"\\chapter*");if(N!==null){O(),R.push(`<h2 ${S}>${j(N)}</h2>`);continue}const le=Q(h,"\\section")??Q(h,"\\chapter");if(le!==null){O(),ae++,se=0,me=0,R.push(`<h2 ${S}>${ae}. ${j(le)}</h2>`);continue}const ue=Q(h,"\\subsection*");if(ue!==null){O(),R.push(`<h3 ${S}>${j(ue)}</h3>`);continue}const Z=Q(h,"\\subsection");if(Z!==null){O(),se++,me=0,R.push(`<h3 ${S}>${ae}.${se} ${j(Z)}</h3>`);continue}const he=Q(h,"\\subsubsection*")??Q(h,"\\subsubsection");if(he!==null){O();const A=h.includes("\\subsubsection*")?"":`${ae}.${se}.${++me} `;R.push(`<h4 ${S}>${A}${j(he)}</h4>`);continue}/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(h)||(ie||(ie={file:_.file,line:_.line}),V.push(h))}if(O(),M.length>0){const v=M.map((_,h)=>{const S=f.get(_);if(!S)return`<li>[${h+1}] <em>Undefined citation: ${J(_)}</em></li>`;const N=[S.author,S.title?`&ldquo;${J(S.title)}&rdquo;`:"",S.venue,S.year?`(${J(S.year)})`:""].filter(Boolean);return`<li style="margin-bottom:5px"><strong>[${h+1}]</strong> ${N.join(", ")}</li>`}).join("");R.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${v}</ul>`)}return`<div class="paper-sheet">${R.join(`
`)}</div>`}function jt(o,n){if(!o)return null;const e=o.replace(/\\/g,"/");if(n.has(e))return n.get(e);for(const l of["png","jpg","jpeg","webp","svg","gif"])if(n.has(`${e}.${l}`))return n.get(`${e}.${l}`);return null}const Lt=[{name:"Greek",items:[["α","\\alpha"],["β","\\beta"],["γ","\\gamma"],["δ","\\delta"],["ε","\\epsilon"],["θ","\\theta"],["λ","\\lambda"],["μ","\\mu"],["π","\\pi"],["σ","\\sigma"],["τ","\\tau"],["φ","\\phi"],["ω","\\omega"],["Δ","\\Delta"],["Ω","\\Omega"]]},{name:"Calculus & Logic",items:[["∑","\\sum_{i=1}^{n} "],["∏","\\prod_{i=1}^{n} "],["∫","\\int_{a}^{b} "],["∂","\\partial "],["∇","\\nabla "],["∞","\\infty"],["√","\\sqrt{}"],["∀","\\forall "],["∃","\\exists "],["∈","\\in "],["≤","\\leq "],["≥","\\geq "],["≠","\\neq "],["≈","\\approx "],["→","\\rightarrow "]]},{name:"Quick Math Templates",items:[["a/b","\\frac{a}{b}"],["x²","x^{2}"],["xᵢ","x_{i}"],["‖x‖","\\|x\\|_2"],["( )","\\left(  \\right)"]]}];function _t(o=3,n=3){let e="";for(let l=0;l<o;l++){e+="<tr>";for(let c=0;c<n;c++){const f=l===0?`Header ${c+1}`:`R${l}C${c+1}`;e+=`<td><input type="text" class="tb-cell" data-r="${l}" data-c="${c}" value="${f}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`}e+="</tr>"}return`
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${u("tableBuilder")}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${o}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${n}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">Resize</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${e}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center">${u("insertTable")}</button>
    </div>
  `}function Mt(o,n,e){const c=["\\begin{table}[h]","\\centering","\\caption{Table caption}","\\label{tab:custom}",`\\begin{tabular}{${"l"+"c".repeat(Math.max(n-1,0))}}`,"\\toprule"];for(let f=0;f<o;f++){const w=[];for(let x=0;x<n;x++)w.push(e[`${f}:${x}`]||"");c.push(`${w.join(" & ")} \\\\`),f===0&&c.push("\\midrule")}return c.push("\\bottomrule","\\end{tabular}","\\end{table}",""),c.join(`
`)}function Pt({type:o,key:n,author:e,title:l,venue:c,year:f}){const w=(n||"ref2026").replace(/[^a-zA-Z0-9_:-]/g,"");return`
@${o}{${w},
  author = {${e}},
  title  = {${l}},
  ${o==="inproceedings"?"booktitle":o==="book"?"publisher":"journal"} = {${c}},
  year   = {${f}}
}
`}const re=document.getElementById("app"),xe=["dark","light","sepia"];let de=localStorage.getItem("rustlatex.theme")||"dark";xe.includes(de)||(de="dark");document.documentElement.setAttribute("data-theme",de);function Ie(){de=xe[(xe.indexOf(de)+1)%xe.length],localStorage.setItem("rustlatex.theme",de),document.documentElement.setAttribute("data-theme",de),qe()}function Re(){gt(Be()==="en"?"vi":"en"),qe()}function i(o){return String(o??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function E(o,n=2800){document.querySelectorAll(".toast").forEach(l=>l.remove());const e=document.createElement("div");e.className="toast",e.textContent=o,document.body.appendChild(e),setTimeout(()=>e.remove(),n)}async function L(o,n={}){const e={credentials:"same-origin",...n};e.body&&!(e.body instanceof FormData)&&typeof e.body=="object"&&(e.headers={"Content-Type":"application/json",...e.headers||{}},e.body=JSON.stringify(e.body));const l=await fetch(o,e),f=(l.headers.get("content-type")||"").includes("application/json")?await l.json():await l.text();if(!l.ok){const w=new Error(f&&f.message||`Request failed (${l.status})`);throw w.status=l.status,w.code=f&&f.error,w}return f}function pe(o){window.location.pathname!==o&&window.history.pushState({},"",o),ke()}window.addEventListener("popstate",()=>ke());let we=null;function Rt(){we&&(we(),we=null)}function qe(){ke()}async function ke(){Rt();const o=window.location.pathname,n=o.match(/^\/project\/([^/]+)$/);if(n){await At(decodeURIComponent(n[1]));return}const e=o.match(/^\/invite\/([^/]+)$/);if(e){await qt(decodeURIComponent(e[1]));return}await Ae()}async function Ae(){var o;re.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>';try{const[n,e]=await Promise.all([L("/api/capabilities"),L("/api/session")]),l=n.templates||[],c=n.engines||[],f=e.projects||[];let w=((o=l[0])==null?void 0:o.id)||"article";const x=c.filter(g=>g.available&&g.id!=="auto").map(g=>g.name);re.innerHTML=`
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${i(u("mitBadge"))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${i(x.join(", "))}">⚙ ${i(x[0]||"Rust Fast-PDF")}</span>
            <button id="btn-theme" class="sm">Theme: ${i(de)}</button>
            <button id="btn-lang" class="sm">${Be().toUpperCase()}</button>
          </div>
        </div>

        <div class="dash-hero">
          <div>
            <span class="badge accent">v${i(n.version)} · Yrs CRDT + SQLite + KaTeX</span>
            <h1>Collaborative LaTeX.<br/>Fast, Lightweight, Forever Free.</h1>
            <p>${i(u("tagline"))}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <form id="create-project-form" class="create-card">
              <strong style="font-size:13.5px">${i(u("newProject"))}</strong>
              <input type="text" id="new-title" placeholder="${i(u("projectTitlePlaceholder"))}" value="" required />
              <input type="text" id="new-owner" placeholder="${i(u("authorNamePlaceholder"))}" value="${i(e.display_name||"")}" />
              <button type="submit" class="primary" style="justify-content:center">${i(u("createBtn"))}</button>
            </form>

            <div class="zip-card">
              <strong style="font-size:13.5px">${i(u("importZip"))}</strong>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="file" id="zip-input" accept=".zip" style="display:none" />
                <button type="button" id="btn-import-zip" style="flex:1;justify-content:center">📦 ${i(u("uploadZipBtn"))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="dash-section-title">
          <span>${i(u("templatesTitle"))}</span>
        </div>
        <div class="template-grid" id="template-grid">
          ${l.map((g,C)=>`
            <div class="template-card ${C===0?"selected":""}" data-template="${i(g.id)}">
              <h3>${i(g.name)}</h3>
              <p>${i(g.description)}</p>
            </div>
          `).join("")}
        </div>

        <div class="dash-section-title">
          <span>${i(u("yourProjects"))} (${f.length})</span>
        </div>
        ${f.length===0?`<div style="padding:28px;text-align:center;color:var(--text-muted);background:var(--bg-elevated);border:1px dashed var(--border);border-radius:12px">${i(u("noProjects"))}</div>`:`<div class="project-grid">
                ${f.map(g=>`
                  <div class="project-card">
                    <div class="project-card-head">
                      <h3>${i(g.title)}</h3>
                      <span class="badge ${g.role==="owner"?"accent":""}">${i(g.role==="owner"?u("owner"):u("editor"))}</span>
                    </div>
                    <div class="project-card-meta">
                      <span>📄 ${i(g.main_file)}</span>
                      <span>· ${g.file_count} ${i(u("filesCount"))}</span>
                      <span>· ${i(u("rev"))} #${g.revision}</span>
                    </div>
                    <div class="project-card-actions">
                      <button class="primary sm btn-open-proj" data-id="${i(g.id)}" style="flex:1;justify-content:center">${i(u("openBtn"))}</button>
                      ${g.role==="owner"?`<button class="danger sm btn-del-proj" data-id="${i(g.id)}">${i(u("deleteBtn"))}</button>`:""}
                    </div>
                  </div>
                `).join("")}
              </div>`}
      </div>
    `,document.getElementById("btn-theme").onclick=Ie,document.getElementById("btn-lang").onclick=Re,document.querySelectorAll(".template-card").forEach(g=>{g.onclick=()=>{w=g.dataset.template,document.querySelectorAll(".template-card").forEach(k=>k.classList.remove("selected")),g.classList.add("selected");const C=document.getElementById("new-title");C.value.trim()||(C.placeholder=g.querySelector("h3").textContent)}}),document.getElementById("create-project-form").onsubmit=async g=>{g.preventDefault();const C=document.getElementById("new-title").value.trim()||"Untitled LaTeX Project",k=document.getElementById("new-owner").value.trim()||"Owner";try{const T=await L("/api/projects",{method:"POST",body:{title:C,owner_name:k,template:w}});pe(`/project/${T.project.id}`)}catch(T){E(T.message)}};const d=document.getElementById("zip-input");document.getElementById("btn-import-zip").onclick=()=>d.click(),d.onchange=async()=>{var T;const g=(T=d.files)==null?void 0:T[0];if(!g)return;const C=new FormData;C.append("file",g);const k=document.getElementById("new-owner").value.trim()||"Owner";C.append("owner_name",k);try{E("Importing ZIP archive…");const I=await L("/api/projects/import-zip",{method:"POST",body:C});pe(`/project/${I.project.id}`)}catch(I){E(I.message)}finally{d.value=""}},document.querySelectorAll(".btn-open-proj").forEach(g=>{g.onclick=()=>pe(`/project/${g.dataset.id}`)}),document.querySelectorAll(".btn-del-proj").forEach(g=>{g.onclick=async()=>{if(confirm("Delete this project permanently?"))try{await L(`/api/projects/${g.dataset.id}`,{method:"DELETE"}),Ae()}catch(C){E(C.message)}}})}catch(n){re.innerHTML=`<div class="dashboard"><p style="color:var(--red)">Failed to load: ${i(n.message)}</p></div>`}}async function qt(o){re.innerHTML='<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>';try{const n=await L(`/api/invites/${encodeURIComponent(o)}`);if(!n.valid){const e=n.revoked?u("inviteRevoked"):n.expired?u("inviteExpired"):"This invitation link is no longer valid.";re.innerHTML=`
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${i(n.project_title)}</h2>
            <div class="badge red">${i(e)}</div>
            <button id="btn-go-home">${i(u("backDashboard"))}</button>
          </div>
        </div>
      `,document.getElementById("btn-go-home").onclick=()=>pe("/");return}re.innerHTML=`
      <div class="invite-page">
        <form id="join-form" class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <div>
            <div style="font-size:12px;color:var(--text-muted)">${i(u("inviteHeading"))}</div>
            <h2 style="margin-top:4px">${i(n.project_title)}</h2>
            ${n.label?`<span class="badge accent" style="margin-top:6px">${i(n.label)}</span>`:""}
          </div>
          <label style="display:flex;flex-direction:column;gap:5px">
            <span style="font-size:12px;color:var(--text-muted)">${i(u("authorNamePlaceholder"))}</span>
            <input type="text" id="join-name" placeholder="e.g. Linh, David…" required autofocus />
          </label>
          <button type="submit" class="primary" style="justify-content:center">${i(u("joinProject"))}</button>
        </form>
      </div>
    `,document.getElementById("join-form").onsubmit=async e=>{e.preventDefault();const l=document.getElementById("join-name").value.trim();try{const c=await L(`/api/invites/${encodeURIComponent(o)}/redeem`,{method:"POST",body:{display_name:l}});pe(`/project/${c.project.id}`)}catch(c){E(c.message)}}}catch(n){re.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${i(u("inviteInvalid"))}</h2>
          <p style="color:var(--text-muted)">${i(n.message)}</p>
          <button id="btn-go-home">${i(u("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-go-home").onclick=()=>pe("/")}}async function At(o){re.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>';let n;try{n=await L(`/api/projects/${encodeURIComponent(o)}`)}catch(a){re.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${i(a.message)}</p>
          <button id="btn-back" class="primary">${i(u("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-back").onclick=()=>pe("/");return}const e={project:n.project,me:n.me,files:n.files||[],members:n.members||[],invites:n.invites||[],latestBuild:n.latest_build||null,comments:n.comments||[],snapshots:n.snapshots||[],availableEngines:n.available_engines||[],filesContentMap:{},activeFileId:null,sidebarTab:"files",previewMode:"instant",syncStatus:"connecting",accessRevoked:!1,isCompiling:!1,onlinePeers:[],cursor:{line:1,col:1},wordCount:0,diagCollapsed:!0,diagShowRaw:!1,zenMode:!1,autoCompile:!1,tbRows:3,tbCols:3,pdfCacheBust:Date.now()};await Promise.all(e.files.filter(a=>!a.is_binary).map(async a=>{try{const p=await L(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(a.id)}`);typeof p.content=="string"&&(e.filesContentMap[a.path]=p.content)}catch{}}));const l=e.files.find(a=>a.path===e.project.main_file)||e.files.find(a=>!a.is_binary)||e.files[0];e.activeFileId=l?l.id:null,re.innerHTML=`
    <div class="ide-shell">
      <header class="topbar">
        <div class="topbar-left">
          <button id="btn-back-dash" class="ghost sm" title="${i(u("backDashboard"))}">← ${i(u("backDashboard"))}</button>
          <input id="proj-title" type="text" class="project-title-input" value="${i(e.project.title)}" ${e.me.role!=="owner"?"readonly":""} />
          <span id="sync-badge" class="badge">…</span>
        </div>
        <div class="topbar-center">
          <div id="avatar-stack" class="avatar-stack"></div>
          <button id="btn-share" class="sm">👥 ${i(u("share"))}</button>
          <button id="btn-history" class="sm">🕘 ${i(u("history"))}</button>
          <button id="btn-export-zip" class="sm">📦 ${i(u("exportZip"))}</button>
          <button id="btn-download-pdf" class="sm">⬇ ${i(u("downloadPdf"))}</button>
        </div>
        <div class="topbar-right">
          <select id="engine-select" title="${i(u("engine"))}" style="padding:4px 7px;font-size:12px">
            ${e.availableEngines.map(a=>`<option value="${i(a.id)}" ${a.id===e.project.compiler?"selected":""} ${a.available?"":"disabled"}>${i(a.name)}${a.available?"":" (N/A)"}</option>`).join("")}
          </select>
          <label class="auto-toggle" title="Auto-compile PDF after edits settle">
            <input type="checkbox" id="toggle-autocompile" />
            <span>${i(u("autoCompile"))}</span>
          </label>
          <button id="btn-compile" class="primary sm">▶ ${i(u("compile"))}</button>
          <button id="btn-theme" class="ghost sm" title="Theme">◐</button>
          <button id="btn-lang" class="ghost sm">${Be().toUpperCase()}</button>
        </div>
      </header>

      <div id="revoked-banner" class="revoked-alert" style="display:none">
        <span>⚠ ${i(u("revokedBanner"))}</span>
        <button id="btn-revoked-home" class="sm">${i(u("backDashboard"))}</button>
      </div>

      <div id="ide-body" class="ide-body">
        <aside class="activity-rail">
          <button class="rail-btn active" data-tab="files" title="${i(u("tabFiles"))}">📁</button>
          <button class="rail-btn" data-tab="outline" title="${i(u("tabOutline"))}">☰</button>
          <button class="rail-btn" data-tab="bibtex" title="${i(u("tabBibtex"))}">📚</button>
          <button class="rail-btn" data-tab="symbols" title="${i(u("tabSymbols"))}">∑</button>
          <button class="rail-btn" data-tab="comments" title="${i(u("tabComments"))}">💬<span id="comments-badge" class="rail-badge" style="display:none">0</span></button>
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
                <button class="ghost sm" id="fmt-comment" title="${i(u("addComment"))}">💬+</button>
              </div>
              <div class="editor-toolbar-group">
                <span id="active-file-label" class="badge" style="font-family:var(--font-mono)"></span>
                <button class="ghost sm" id="btn-cmd-palette" title="${i(u("commandPalette"))}">⌘K</button>
                <button class="ghost sm" id="btn-zen" title="${i(u("zenMode"))}">⛶</button>
              </div>
            </div>
            <div id="editor-mount" class="editor-mount"></div>
            <div id="diag-drawer" class="diag-drawer collapsed">
              <div id="diag-header" class="diag-header"></div>
              <div id="diag-body" style="display:none;overflow:auto;flex:1"></div>
            </div>
          </section>

          <div class="splitter" id="splitter"></div>

          <section class="preview-pane" id="preview-pane">
            <div class="preview-header">
              <div class="segmented">
                <button id="mode-instant" class="active">⚡ ${i(u("instantPreview"))}</button>
                <button id="mode-pdf">📄 ${i(u("compiledPdf"))}</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
                <button id="btn-print-katex" class="ghost sm" title="${i(u("printPdf"))}">🖨</button>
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
          <span id="sb-words">0 ${i(u("words"))}</span>
          <span id="sb-main">Main: ${i(e.project.main_file)}</span>
        </div>
        <div class="statusbar-group">
          <span id="sb-rev">${i(u("rev"))} #${e.project.revision}</span>
          <span>RustLaTex · MIT</span>
        </div>
      </footer>
    </div>
    <div id="modal-root"></div>
    <input type="file" id="hidden-file-upload" multiple style="display:none" />
  `;let c=null,f=null,w=null,x=0,d=null,g=!1;window.__rustlatexGetFullDoc=()=>d?d.getText():null;function C(a){return e.accessRevoked||!c||c.readyState!==WebSocket.OPEN?!1:(c.send(JSON.stringify(a)),!0)}function k(){const a=document.getElementById("sync-badge");if(!a)return;e.syncStatus==="revoked"?(a.className="badge red",a.innerHTML=`<span class="dot"></span> ${i(u("revoked"))}`):e.syncStatus==="offline"?(a.className="badge amber",a.innerHTML=`<span class="dot"></span> ${i(u("offline"))}`):e.syncStatus==="syncing"?(a.className="badge amber",a.innerHTML=`<span class="dot"></span> ${i(u("syncing"))}`):e.syncStatus==="synced"?(a.className="badge accent",a.innerHTML=`<span class="dot"></span> ${i(u("synced"))} · #${e.project.revision}`):(a.className="badge",a.innerHTML=`<span class="dot"></span> ${i(u("connecting"))}`);const p=document.getElementById("sb-rev");p&&(p.textContent=`${u("rev")} #${e.project.revision}`)}function T(){if(g||e.accessRevoked||c&&(c.readyState===WebSocket.OPEN||c.readyState===WebSocket.CONNECTING))return;const p=`${window.location.protocol==="https:"?"wss:":"ws:"}//${window.location.host}/ws/projects/${encodeURIComponent(o)}`;c=new WebSocket(p),c.onopen=()=>{x=0,e.syncStatus=d!=null&&d.hasPendingEdits()?"syncing":"synced",k(),d&&d.requestServerSync()},c.onmessage=async m=>{let s;try{s=JSON.parse(m.data)}catch{return}switch(s.type){case"welcome":typeof s.revision=="number"&&(e.project.revision=s.revision),s.last_good_revision!==void 0&&(e.project.last_good_revision=s.last_good_revision),k(),G();break;case"presence":e.onlinePeers=s.peers||[],O();break;case"sync_state":typeof s.revision=="number"&&(e.project.revision=s.revision),d&&d.fileId===s.file_id&&d.handleServerSyncState(s.update_b64,s.server_sv_b64),k();break;case"ack":typeof s.revision=="number"&&(e.project.revision=s.revision),d&&d.fileId===s.file_id&&d.handleAck(s.client_msg_id),k(),G();break;case"doc_update":if(typeof s.revision=="number"&&(e.project.revision=s.revision),d&&d.fileId===s.file_id)d.handleRemoteUpdate(s.update_b64);else{const t=e.files.find(r=>r.id===s.file_id);t&&!t.is_binary&&L(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(t.id)}`).then(r=>{typeof r.content=="string"&&(e.filesContentMap[t.path]=r.content,j())}).catch(()=>{})}k(),G();break;case"awareness_update":d&&d.fileId===s.file_id&&d.handleRemoteAwareness(s.update_b64);break;case"awareness_remove":d&&d.fileId===s.file_id&&d.handleRemoveAwareness(s.client_ids);break;case"file_changed":case"files_uploaded":case"project_restored":await M(s.type==="project_restored"),s.type==="project_restored"&&E(`Restored snapshot by ${s.restored_by||"teammate"}`);break;case"project_updated":if(s.project){e.project=s.project;const t=document.getElementById("proj-title");t&&document.activeElement!==t&&(t.value=e.project.title);const r=document.getElementById("sb-main");r&&(r.textContent=`Main: ${e.project.main_file}`),z(),j()}break;case"build_started":e.isCompiling=!0,e.latestBuild=s.build,ie();break;case"build_finished":e.isCompiling=!1,e.latestBuild=s.build,s.project&&(e.project=s.project),e.pdfCacheBust=Date.now(),ie(),se(s.build.status==="failed"),G(),e.previewMode==="pdf"&&V();break;case"comment_added":s.comment&&!e.comments.some(t=>t.id===s.comment.id)&&(e.comments.unshift(s.comment),oe(),e.sidebarTab==="comments"&&z());break;case"comment_updated":s.comment&&(e.comments=e.comments.map(t=>t.id===s.comment.id?s.comment:t),oe(),e.sidebarTab==="comments"&&z());break;case"comment_deleted":e.comments=e.comments.filter(t=>t.id!==s.comment_id),oe(),e.sidebarTab==="comments"&&z();break;case"snapshot_created":s.snapshot&&!e.snapshots.some(t=>t.id===s.snapshot.id)&&e.snapshots.unshift(s.snapshot);break;case"member_joined":s.member&&!e.members.some(t=>t.id===s.member.id)&&(e.members.push(s.member),E(`${s.member.display_name} joined the project`));break;case"member_revoked":e.members=e.members.map(t=>t.id===s.member_id?{...t,revoked_at:new Date().toISOString()}:t);break;case"revoked":I();break}},c.onclose=m=>{if(g)return;if(d==null||d.handleDisconnected(),m.code===4003||e.accessRevoked){I();return}e.syncStatus="offline",k();const s=Math.min(1e3*Math.pow(1.6,x++),8e3);f=setTimeout(T,s)}}function I(){e.accessRevoked=!0,e.syncStatus="revoked",f&&clearTimeout(f),k();const a=document.getElementById("revoked-banner");a&&(a.style.display="flex")}const H=()=>{e.accessRevoked||T()},Y=()=>{e.accessRevoked||(e.syncStatus="offline",k())};window.addEventListener("online",H),window.addEventListener("offline",Y),we=()=>{g=!0,delete window.__rustlatexGetFullDoc,f&&clearTimeout(f),w&&clearTimeout(w),window.removeEventListener("online",H),window.removeEventListener("offline",Y),d&&(d.destroy(),d=null),c&&(c.onclose=null,c.close(),c=null)};function te(){const{outline:a,labels:p}=Bt(e.filesContentMap),{entries:m}=Ee(e.filesContentMap),s=e.files.filter(r=>r.path.toLowerCase().endsWith(".tex")).map(r=>r.path),t=e.files.filter(r=>/\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(r.path)).map(r=>r.path);return{outline:a,labels:p,citations:m,texFiles:s,imageFiles:t}}function q(a,p=null){const m=e.files.find(b=>b.id===a);if(!m)return;if(e.activeFileId===a&&d&&!m.is_binary){p&&d.jumpToLine(p);return}d&&(d.destroy(),d=null),e.activeFileId=a;const t=document.getElementById("editor-mount"),r=document.getElementById("active-file-label");if(r&&(r.textContent=m.path),z(),m.is_binary){const b=`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(m.id)}/raw`,y=m.mime_type.startsWith("image/");t.innerHTML=`
        <div class="binary-viewer">
          ${y?`<img src="${b}" alt="${i(m.path)}" />`:'<div style="font-size:48px">📎</div>'}
          <div style="font-family:var(--font-mono);font-size:13px">${i(m.path)} (${(m.size_bytes/1024).toFixed(1)} KB)</div>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-img-tex" class="primary sm">Copy \\includegraphics</button>
            <a href="${b}" download="${i(m.path.split("/").pop())}" style="text-decoration:none"><button class="sm">Download</button></a>
          </div>
        </div>
      `,document.getElementById("btn-copy-img-tex").onclick=()=>{var B;const P=`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{${m.path}}
\\caption{Caption}
\\end{figure}`;(B=navigator.clipboard)==null||B.writeText(P),E("Copied \\includegraphics figure snippet!")};return}d=new Tt({mountEl:t,projectId:o,member:e.me,fileId:m.id,filePath:m.path,sendWs:C,getProjectMeta:te,onTextChange:b=>{e.filesContentMap[m.path]=b,e.wordCount=Ct(b);const y=document.getElementById("sb-words");y&&(y.textContent=`${e.wordCount} ${u("words")}`),j(),(e.sidebarTab==="outline"||e.sidebarTab==="bibtex")&&Ce(),e.autoCompile&&!e.accessRevoked&&(clearTimeout(w),w=setTimeout(()=>{!e.isCompiling&&!g&&ae(!0)},1200))},onCursorChange:b=>{e.cursor=b;const y=document.getElementById("sb-pos");y&&(y.textContent=`Ln ${b.line}, Col ${b.col}`),R(m.path,b.line)},onSyncStateChange:b=>{e.accessRevoked||(e.syncStatus=b,k())},onCompileShortcut:()=>ae(),onCommandPaletteShortcut:()=>le()}),p&&setTimeout(()=>d==null?void 0:d.jumpToLine(p),80)}function ne(a,p=null){const m=e.files.find(s=>s.path===a);m&&q(m.id,p)}async function M(a=!1){try{const p=await L(`/api/projects/${encodeURIComponent(o)}`);e.project=p.project,e.files=p.files||[];const m={};if(await Promise.all(e.files.filter(s=>!s.is_binary).map(async s=>{if(!a&&d&&d.fileId===s.id){m[s.path]=d.getText();return}const t=await L(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(s.id)}`);typeof t.content=="string"&&(m[s.path]=t.content)})),e.filesContentMap=m,a||!e.files.some(s=>s.id===e.activeFileId)){d&&(d.destroy(),d=null);const s=e.files.find(t=>t.path===e.project.main_file)||e.files[0];s&&q(s.id)}else z();j(),k()}catch{}}let F=null;function j(){e.previewMode==="instant"&&(clearTimeout(F),F=setTimeout(()=>{V()},20))}function R(a,p){if(e.previewMode!=="instant")return;const m=document.querySelector("#preview-body .paper-sheet");if(!m)return;const s=m.querySelectorAll("[data-src-file][data-src-line]");let t=null,r=-1;for(const b of s){if(b.getAttribute("data-src-file")!==a)continue;const y=Number(b.getAttribute("data-src-line"));y<=p&&y>=r&&(r=y,t=b)}m.querySelectorAll(".paper-src-active").forEach(b=>b.classList.remove("paper-src-active")),t&&t.classList.add("paper-src-active")}function G(){const a=document.getElementById("preview-meta"),p=document.getElementById("preview-banner-slot");if(!a||!p)return;const m=e.latestBuild,s=e.project.last_good_revision,t=e.project.revision;let r=[];s!=null&&r.push(`<span class="badge accent">PDF rev #${s}</span>`),m&&m.duration_ms!=null&&r.push(`<span class="badge">${i(m.engine)} · ${m.duration_ms}ms</span>`),a.innerHTML=r.join("");let b="";if(m&&m.status==="failed"){const B=(m.diagnostics||[]).filter(U=>U.severity==="error").length;b=`
        <div class="preview-banner red">
          <span>✕ ${i(u("failedPdfBanner"))} (build rev #${m.source_revision}, ${B} error${B===1?"":"s"}${s!=null?` · showing rev #${s}`:""})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `}else s!=null&&t>s&&(b=`
        <div class="preview-banner amber">
          <span>⚠ ${i(u("stalePdfBanner"))} (PDF #${s} → Doc #${t})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `);p.innerHTML=b;const y=document.getElementById("btn-show-errors");y&&(y.onclick=()=>{e.diagCollapsed=!1,se(!0)});const P=document.getElementById("btn-banner-recompile");P&&(P.onclick=()=>ae())}function V(){const a=document.getElementById("preview-body");if(!a)return;if(e.previewMode==="instant"){const m=a.querySelector(".preview-scroll"),s=m?m.scrollTop:0,t=St({mainFile:e.project.main_file,filesContentMap:e.filesContentMap,fileEntries:e.files,projectId:o});a.innerHTML=`<div class="preview-scroll">${t}</div>`;const r=a.querySelector(".preview-scroll");r&&(r.scrollTop=s,r.onclick=b=>{const y=b.target.closest("[data-src-line]");if(!y)return;const P=y.getAttribute("data-src-file"),B=Number(y.getAttribute("data-src-line"));P&&B&&ne(P,B)});return}if(!e.project.last_good_build_id){a.innerHTML=`
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${i(u("noPdfYet"))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${i(u("compile"))}</button>
        </div>
      `,document.getElementById("btn-empty-compile").onclick=()=>ae();return}const p=`/api/projects/${encodeURIComponent(o)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}&t=${e.pdfCacheBust}`;a.innerHTML=`<iframe class="pdf-frame" src="${p}" title="Compiled PDF"></iframe>`}function ie(){const a=document.getElementById("btn-compile");a&&(a.disabled=e.isCompiling||e.accessRevoked,a.textContent=e.isCompiling?`⏳ ${u("compiling")}`:`▶ ${u("compile")}`)}async function ae(a=!1){var p,m,s;if(!(e.isCompiling||e.accessRevoked)){e.isCompiling=!0,ie();try{d&&d.hasPendingEdits()&&await d.waitForPersisted(5e3);const t=((p=document.getElementById("engine-select"))==null?void 0:p.value)||e.project.compiler,r=await L(`/api/projects/${encodeURIComponent(o)}/builds`,{method:"POST",body:{engine:t}});if(r.status==="joined_in_flight"){a||E("Joining active team build…");return}e.latestBuild=r.build,r.project&&(e.project=r.project),e.pdfCacheBust=Date.now(),r.build.status==="succeeded"?a||(e.previewMode="pdf",(m=document.getElementById("mode-instant"))==null||m.classList.remove("active"),(s=document.getElementById("mode-pdf"))==null||s.classList.add("active"),E(`PDF compiled in ${r.build.duration_ms}ms (${r.build.engine})`)):E("Build failed — check diagnostics below"),se(r.build.status==="failed"),G(),V()}catch(t){E(t.message)}finally{e.isCompiling=!1,ie()}}}function se(a=!1){var P,B;a&&(e.diagCollapsed=!1);const p=document.getElementById("diag-drawer"),m=document.getElementById("diag-header"),s=document.getElementById("diag-body");if(!p||!m||!s)return;const t=((P=e.latestBuild)==null?void 0:P.diagnostics)||[],r=t.filter(U=>U.severity==="error").length,b=t.filter(U=>U.severity==="warning").length;p.classList.toggle("collapsed",e.diagCollapsed),m.innerHTML=`
      <div style="display:flex;align-items:center;gap:8px">
        <span>${e.diagCollapsed?"▸":"▾"} ${i(u("diagnostics"))}</span>
        ${r?`<span class="badge red">${r} errors</span>`:""}
        ${b?`<span class="badge amber">${b} warnings</span>`:""}
        ${!r&&!b&&e.latestBuild?'<span class="badge accent">✓ Clean</span>':""}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${e.diagShowRaw?u("diagnostics"):u("rawLog")}</button>
      </div>
    `,m.onclick=U=>{U.target.closest("#btn-toggle-raw-log")||(e.diagCollapsed=!e.diagCollapsed,se())};const y=document.getElementById("btn-toggle-raw-log");if(y&&(y.onclick=U=>{U.stopPropagation(),e.diagShowRaw=!e.diagShowRaw,e.diagCollapsed=!1,se()}),e.diagCollapsed){s.style.display="none";return}if(s.style.display="block",e.diagShowRaw){s.innerHTML=`<pre class="raw-log-pre">${i(((B=e.latestBuild)==null?void 0:B.log_text)||"No build log yet.")}</pre>`;return}if(t.length===0){s.innerHTML=`<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${i(u("noErrors"))}</div>`;return}s.innerHTML=`
      <div class="diag-list">
        ${t.map((U,ce)=>`
          <div class="diag-row ${i(U.severity)}" data-diag-idx="${ce}">
            <span class="badge ${U.severity==="error"?"red":"amber"}" style="flex-shrink:0">${i(U.file)}${U.line?`:${U.line}`:""}</span>
            <div style="min-width:0">
              <div>${i(U.message)}</div>
              ${U.context?`<code style="font-size:11px;color:var(--text-muted)">${i(U.context)}</code>`:""}
            </div>
          </div>
        `).join("")}
      </div>
    `,s.querySelectorAll(".diag-row").forEach(U=>{U.onclick=()=>{const ce=t[Number(U.dataset.diagIdx)];ce&&ne(ce.file,ce.line||1)}})}let me=null;function Ce(){clearTimeout(me),me=setTimeout(z,250)}function oe(){const a=e.comments.filter(m=>!m.resolved).length,p=document.getElementById("comments-badge");p&&(p.style.display=a>0?"grid":"none",p.textContent=String(a))}function z(){var m;const a=document.getElementById("sidebar-header"),p=document.getElementById("sidebar-content");if(!(!a||!p)){if(document.querySelectorAll(".rail-btn").forEach(s=>{s.classList.toggle("active",s.dataset.tab===e.sidebarTab)}),e.sidebarTab==="files"){a.innerHTML=`
        <span>${i(u("tabFiles"))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${i(u("newFile"))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${i(u("uploadFile"))}">↑</button>
        </div>
      `,document.getElementById("btn-new-file").onclick=async()=>{const r=prompt("New file path (e.g. sections/results.tex or refs.bib):");if(!(!r||!r.trim()))try{const b=await L(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:r.trim(),content:""}});await M(),q(b.file.id)}catch(b){E(b.message)}},document.getElementById("btn-upload-file").onclick=()=>{document.getElementById("hidden-file-upload").click()};const s=new Map;for(const r of e.files){const b=r.path.lastIndexOf("/"),y=b>=0?r.path.slice(0,b):"";s.has(y)||s.set(y,[]),s.get(y).push(r)}let t="";for(const[r,b]of s.entries()){r&&(t+=`<div class="folder-label">📂 ${i(r)}/</div>`);for(const y of b){const P=y.path===e.project.main_file,B=y.id===e.activeFileId,U=r?y.path.slice(r.length+1):y.path,ce=y.is_binary?"🖼":y.path.endsWith(".bib")?"📚":"📄";t+=`
            <div class="file-item ${B?"active":""}" data-file-id="${i(y.id)}" style="${r?"padding-left:18px":""}">
              <div class="file-item-left">
                <span>${ce}</span>
                <span class="file-name" title="${i(y.path)}">${i(U)}</span>
                ${P?`<span class="badge accent" style="font-size:9.5px;padding:0 5px">${i(u("mainBadge"))}</span>`:""}
              </div>
              <div class="file-item-actions">
                ${e.me.role==="owner"&&!y.is_binary&&y.path.endsWith(".tex")&&!P?`<button class="icon-mini btn-set-main" data-path="${i(y.path)}" title="${i(u("setMainFile"))}">★</button>`:""}
                <button class="icon-mini btn-rename-file" data-id="${i(y.id)}" data-path="${i(y.path)}" title="${i(u("rename"))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${i(y.id)}" data-path="${i(y.path)}" title="${i(u("deleteBtn"))}">×</button>
              </div>
            </div>
          `}}p.innerHTML=t,p.querySelectorAll(".file-item").forEach(r=>{r.onclick=b=>{b.target.closest("button")||q(r.dataset.fileId)}}),p.querySelectorAll(".btn-set-main").forEach(r=>{r.onclick=async b=>{b.stopPropagation();try{const y=await L(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{main_file:r.dataset.path}});e.project=y.project,document.getElementById("sb-main").textContent=`Main: ${e.project.main_file}`,z(),j(),E(`Main file set to ${r.dataset.path}`)}catch(y){E(y.message)}}}),p.querySelectorAll(".btn-rename-file").forEach(r=>{r.onclick=async b=>{b.stopPropagation();const y=prompt("Rename file to:",r.dataset.path);if(!(!y||y.trim()===r.dataset.path))try{await L(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(r.dataset.id)}`,{method:"PATCH",body:{new_path:y.trim()}}),await M()}catch(P){E(P.message)}}}),p.querySelectorAll(".btn-del-file").forEach(r=>{r.onclick=async b=>{if(b.stopPropagation(),!!confirm(`Delete ${r.dataset.path}?`))try{await L(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(r.dataset.id)}`,{method:"DELETE"}),await M()}catch(y){E(y.message)}}});return}if(e.sidebarTab==="outline"){const{outline:s}=te();a.innerHTML=`<span>${i(u("tabOutline"))}</span><span class="badge">${s.length}</span>`,p.innerHTML=s.length===0?'<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>':s.map((t,r)=>`
              <div class="outline-item outline-l${t.level}" data-idx="${r}" title="${i(t.file)}:${t.line}">
                ${i(t.title)}
              </div>
            `).join(""),p.querySelectorAll(".outline-item").forEach(t=>{t.onclick=()=>{const r=s[Number(t.dataset.idx)];r&&ne(r.file,r.line)}});return}if(e.sidebarTab==="bibtex"){const{entries:s}=Ee(e.filesContentMap);a.innerHTML=`
        <span>${i(u("tabBibtex"))}</span>
        <button id="btn-add-bib" class="sm">+ Add</button>
      `,document.getElementById("btn-add-bib").onclick=()=>N(),p.innerHTML=`
        <input type="text" id="bib-filter" placeholder="Filter citations…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;const t=(r="")=>{const b=r.toLowerCase(),y=s.filter(B=>!b||B.key.toLowerCase().includes(b)||B.title.toLowerCase().includes(b)||B.author.toLowerCase().includes(b)),P=document.getElementById("bib-list");P&&(P.innerHTML=y.length===0?'<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>':y.map(B=>`
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${i(B.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${i(B.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${i(B.title||"(Untitled)")}</div>
                <div style="font-size:11px;color:var(--text-muted)">${i(B.author)} ${B.year?`(${i(B.year)})`:""}</div>
              </div>
            `).join(""),P.querySelectorAll(".btn-cite-insert").forEach(B=>{B.onclick=()=>d==null?void 0:d.insertText(`\\cite{${B.dataset.key}}`)}))};t(),document.getElementById("bib-filter").oninput=r=>t(r.target.value);return}if(e.sidebarTab==="symbols"){a.innerHTML=`<span>${i(u("tabSymbols"))}</span>`;const s=Lt.map(t=>`
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${i(t.name)}</div>
          <div class="symbol-grid">
            ${t.items.map(([r,b])=>`<button class="symbol-btn" data-tex="${i(b)}" title="${i(b)}">${i(r)}</button>`).join("")}
          </div>
        `).join("");p.innerHTML=s+_t(e.tbRows,e.tbCols),p.querySelectorAll(".symbol-btn").forEach(t=>{t.onclick=()=>d==null?void 0:d.insertText(t.dataset.tex)}),document.getElementById("tb-resize").onclick=()=>{e.tbRows=Math.max(2,Math.min(8,Number(document.getElementById("tb-rows").value)||3)),e.tbCols=Math.max(2,Math.min(6,Number(document.getElementById("tb-cols").value)||3)),z()},document.getElementById("tb-insert").onclick=()=>{const t={};p.querySelectorAll(".tb-cell").forEach(b=>{t[`${b.dataset.r}:${b.dataset.c}`]=b.value});const r=Mt(e.tbRows,e.tbCols,t);d==null||d.insertText(r),E("Inserted booktabs table!")};return}if(e.sidebarTab==="comments"){a.innerHTML=`<span>${i(u("tabComments"))}</span><span class="badge">${e.comments.length}</span>`;const s=((m=e.files.find(t=>t.id===e.activeFileId))==null?void 0:m.path)||e.project.main_file;p.innerHTML=`
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${i(s)}:${e.cursor.line}</code></div>
          <textarea id="comment-input" rows="2" placeholder="${i(u("commentPlaceholder"))}" required></textarea>
          <button type="submit" class="primary sm" style="justify-content:center">${i(u("addComment"))}</button>
        </form>
        <div>
          ${e.comments.length===0?'<p style="color:var(--text-muted);font-size:12px">No review comments yet.</p>':e.comments.map(t=>`
              <div class="comment-card ${t.resolved?"resolved":""}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:12px;color:${i(t.author_color)}">${i(t.author_name)}</span>
                  <button class="ghost sm btn-jump-comment" data-file="${i(t.file_path)}" data-line="${t.line_number}" style="font-size:11px;padding:1px 5px">${i(t.file_path)}:${t.line_number}</button>
                </div>
                <div style="font-size:12.5px;white-space:pre-wrap">${i(t.body)}</div>
                <div style="display:flex;gap:5px;justify-content:flex-end">
                  <button class="sm btn-resolve-comment" data-id="${i(t.id)}" data-next="${!t.resolved}">${i(t.resolved?u("reopen"):u("resolve"))}</button>
                  <button class="sm danger btn-del-comment" data-id="${i(t.id)}">×</button>
                </div>
              </div>
            `).join("")}
        </div>
      `,document.getElementById("comment-form").onsubmit=async t=>{t.preventDefault();const r=document.getElementById("comment-input").value.trim();if(r)try{const b=await L(`/api/projects/${encodeURIComponent(o)}/comments`,{method:"POST",body:{file_path:s,line_number:d?d.getCurrentLine():e.cursor.line,body:r}});e.comments.some(y=>y.id===b.comment.id)||e.comments.unshift(b.comment),oe(),z()}catch(b){E(b.message)}},p.querySelectorAll(".btn-jump-comment").forEach(t=>{t.onclick=()=>ne(t.dataset.file,Number(t.dataset.line))}),p.querySelectorAll(".btn-resolve-comment").forEach(t=>{t.onclick=async()=>{try{const r=await L(`/api/projects/${encodeURIComponent(o)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:"PATCH",body:{resolved:t.dataset.next==="true"}});e.comments=e.comments.map(b=>b.id===r.comment.id?r.comment:b),oe(),z()}catch(r){E(r.message)}}}),p.querySelectorAll(".btn-del-comment").forEach(t=>{t.onclick=async()=>{try{await L(`/api/projects/${encodeURIComponent(o)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),e.comments=e.comments.filter(r=>r.id!==t.dataset.id),oe(),z()}catch(r){E(r.message)}}})}}}function O(){const a=document.getElementById("avatar-stack");if(!a)return;const p=new Map;for(const m of e.onlinePeers)p.set(m.member_id,m);a.innerHTML=Array.from(p.values()).map(m=>{var r;const s=(m.display_name||"?").split(/\s+/).map(b=>b[0]).join("").slice(0,2).toUpperCase(),t=((r=e.files.find(b=>b.id===m.active_file_id))==null?void 0:r.path)||"";return`<div class="avatar-pill" data-file-id="${i(m.active_file_id||"")}" style="background:${i(m.color)}" title="${i(m.display_name)}${t?` — editing ${i(t)}`:""}">${i(s)}</div>`}).join(""),a.querySelectorAll(".avatar-pill").forEach(m=>{m.onclick=()=>{m.dataset.fileId&&q(m.dataset.fileId)}})}function v(){const a=document.getElementById("modal-root");a&&(a.innerHTML="")}function _(a,p,m=!1){const s=document.getElementById("modal-root");s.innerHTML=`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${m?"wide":""}">
          <div class="modal-header">
            <span>${i(a)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${p}</div>
        </div>
      </div>
    `,document.getElementById("modal-close").onclick=v,document.getElementById("modal-backdrop").onclick=t=>{t.target.id==="modal-backdrop"&&v()}}async function h(){try{const t=await L(`/api/projects/${encodeURIComponent(o)}/members`);if(e.members=t.members||[],e.me.role==="owner"){const r=await L(`/api/projects/${encodeURIComponent(o)}/invites`);e.invites=r.invites||[]}}catch(t){E(t.message);return}const a=e.me.role==="owner",p=e.members.map(t=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${i(t.color)}">${i((t.display_name||"?")[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${i(t.display_name)} ${t.id===e.me.id?"(You)":""}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${i(t.role)} ${t.revoked_at?"· Revoked":""}</div>
          </div>
        </div>
        ${a&&t.role!=="owner"&&!t.revoked_at?`<button class="danger sm btn-revoke-member" data-id="${i(t.id)}">${i(u("revoke"))}</button>`:t.revoked_at?'<span class="badge red">Revoked</span>':`<span class="badge accent">${i(t.role)}</span>`}
      </div>
    `).join(""),m=a?`
      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>${i(u("createInvite"))}</strong>
        <form id="invite-create-form" style="display:flex;gap:8px;flex-wrap:wrap">
          <input type="text" id="inv-label" placeholder="Label (e.g., Co-authors)" value="Team Invite" style="flex:1;min-width:140px" />
          <select id="inv-exp">
            <option value="3600">1 hour</option>
            <option value="86400" selected>24 hours</option>
            <option value="604800">7 days</option>
          </select>
          <input type="number" id="inv-max" placeholder="Max uses" min="1" max="50" style="width:92px" />
          <button type="submit" class="primary sm">${i(u("createInvite"))}</button>
        </form>
        <div id="new-invite-link-box"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${i(u("activeInvites"))}</strong>
        ${e.invites.length===0?'<span style="color:var(--text-muted);font-size:12px">No invite links created yet.</span>':e.invites.map(t=>`
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12.2px">
                <div>
                  <strong>${i(t.label||"Invite")}</strong>
                  <div style="color:var(--text-muted);font-size:11.5px">Used ${t.use_count}${t.max_uses?`/${t.max_uses}`:""} · Expires ${new Date(t.expires_at).toLocaleString()}</div>
                </div>
                ${t.revoked_at?'<span class="badge red">Deactivated</span>':`<button class="danger sm btn-revoke-invite" data-id="${i(t.id)}">${i(u("revoke"))}</button>`}
              </div>
            `).join("")}
      </div>
    `:"";_(u("share"),`
      ${m}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${i(u("members"))} (${e.members.filter(t=>!t.revoked_at).length})</strong>
        ${p}
      </div>
    `);const s=document.getElementById("invite-create-form");s&&(s.onsubmit=async t=>{t.preventDefault();const r=document.getElementById("inv-label").value.trim(),b=Number(document.getElementById("inv-exp").value),y=document.getElementById("inv-max").value.trim(),P=y?Number(y):null;try{const B=await L(`/api/projects/${encodeURIComponent(o)}/invites`,{method:"POST",body:{label:r,expires_in_seconds:b,max_uses:P}}),U=`${window.location.origin}${B.invite_path}`,ce=document.getElementById("new-invite-link-box");ce.innerHTML=`
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${i(U)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${i(u("copyLink"))}</button>
            </div>
          `,document.getElementById("btn-copy-inv").onclick=()=>{var Se;(Se=navigator.clipboard)==null||Se.writeText(U),E(u("copied"))}}catch(B){E(B.message)}}),document.querySelectorAll(".btn-revoke-invite").forEach(t=>{t.onclick=async()=>{try{await L(`/api/projects/${encodeURIComponent(o)}/invites/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),E("Invite link deactivated"),h()}catch(r){E(r.message)}}}),document.querySelectorAll(".btn-revoke-member").forEach(t=>{t.onclick=async()=>{if(confirm("Revoke this member immediately? Their live connection will close."))try{await L(`/api/projects/${encodeURIComponent(o)}/members/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),E("Member revoked & disconnected"),h()}catch(r){E(r.message)}}})}async function S(){try{const a=await L(`/api/projects/${encodeURIComponent(o)}/snapshots`);e.snapshots=a.snapshots||[]}catch(a){E(a.message);return}_(`${u("history")} & Diff`,`
      <form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${i(u("snapshotLabelPlaceholder"))}" style="flex:1" />
        <button type="submit" class="primary sm">${i(u("createSnapshot"))}</button>
      </form>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:14px;min-height:320px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${e.snapshots.map(a=>`
            <div class="bib-card snap-item" data-id="${i(a.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${i(a.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${a.revision} · ${i(a.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(a.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button class="sm btn-snap-diff" data-id="${i(a.id)}">Diff</button>
                <button class="sm danger btn-snap-restore" data-id="${i(a.id)}">${i(u("restore"))}</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div id="snap-diff-pane" style="overflow-y:auto;max-height:56vh;display:flex;flex-direction:column;gap:10px">
          <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace.</p>
        </div>
      </div>
    `,!0),document.getElementById("snap-create-form").onsubmit=async a=>{a.preventDefault();const p=document.getElementById("snap-label").value.trim();try{await L(`/api/projects/${encodeURIComponent(o)}/snapshots`,{method:"POST",body:{label:p}}),E("Snapshot saved!"),S()}catch(m){E(m.message)}},document.querySelectorAll(".btn-snap-diff").forEach(a=>{a.onclick=async()=>{const p=document.getElementById("snap-diff-pane");p.innerHTML='<p style="color:var(--text-muted)">Computing diff…</p>';try{const m=await L(`/api/projects/${encodeURIComponent(o)}/snapshots/${encodeURIComponent(a.dataset.id)}/diff`);if(!m.files||m.files.length===0){p.innerHTML=`<div class="badge accent">${i(u("noChanges"))}</div>`;return}p.innerHTML=m.files.map(s=>`
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${i(s.path)} (${i(s.status)})</span>
                <span><span style="color:var(--accent)">+${s.additions}</span> <span style="color:var(--red)">-${s.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${s.lines.map(t=>`
                  <div class="diff-line ${i(t.tag)}">
                    <span style="color:var(--text-dim)">${t.old_line??""}</span>
                    <span style="color:var(--text-dim)">${t.new_line??""}</span>
                    <span>${t.tag==="insert"?"+":t.tag==="delete"?"-":" "}</span>
                    <span>${i(t.text)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}catch(m){p.innerHTML=`<p style="color:var(--red)">${i(m.message)}</p>`}}}),document.querySelectorAll(".btn-snap-restore").forEach(a=>{a.onclick=async()=>{if(confirm("Restore all project files to this snapshot?"))try{await L(`/api/projects/${encodeURIComponent(o)}/snapshots/${encodeURIComponent(a.dataset.id)}/restore`,{method:"POST"}),v(),await M(!0),E("Project restored to snapshot!")}catch(p){E(p.message)}}})}function N(){_(u("addBibEntry"),`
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
    `),document.getElementById("bib-add-form").onsubmit=async a=>{a.preventDefault();const p=Pt({type:document.getElementById("bib-type").value,key:document.getElementById("bib-key").value.trim(),author:document.getElementById("bib-author").value.trim(),title:document.getElementById("bib-title").value.trim(),venue:document.getElementById("bib-venue").value.trim(),year:document.getElementById("bib-year").value.trim()}),m=e.files.find(r=>r.path.toLowerCase().endsWith(".bib")),s=m?m.path:"references.bib",t=e.filesContentMap[s]||"";try{await L(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:s,content:t+p}}),v(),await M(),z(),E(`Added citation to ${s}`)}catch(r){E(r.message)}}}function le(){const{outline:a}=te(),p=[{label:"▶ Compile PDF",hint:"Ctrl+Enter",run:()=>ae()},{label:"👥 Share & Team Invites",hint:"Modal",run:()=>h()},{label:"🕘 Version History & Diff",hint:"Modal",run:()=>S()},{label:"⛶ Toggle Zen Mode",hint:"View",run:()=>ue()},{label:"◐ Switch Theme",hint:de,run:()=>Ie()},...e.files.map(t=>({label:`📄 Open ${t.path}`,hint:"File",run:()=>q(t.id)})),...a.map(t=>({label:`§ ${t.title}`,hint:`${t.file}:${t.line}`,run:()=>ne(t.file,t.line)}))];_(u("commandPalette"),`
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" autofocus style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `);const m=(t="")=>{const r=t.toLowerCase(),b=p.filter(P=>!r||P.label.toLowerCase().includes(r)||P.hint.toLowerCase().includes(r)),y=document.getElementById("cmd-list");y.innerHTML=b.slice(0,24).map((P,B)=>`<div class="cmd-item" data-idx="${B}"><span>${i(P.label)}</span><span class="badge">${i(P.hint)}</span></div>`).join(""),y.querySelectorAll(".cmd-item").forEach(P=>{P.onclick=()=>{var B;v(),(B=b[Number(P.dataset.idx)])==null||B.run()}})};m();const s=document.getElementById("cmd-input");s.oninput=t=>m(t.target.value),s.onkeydown=t=>{var r;t.key==="Escape"&&v(),t.key==="Enter"&&((r=document.querySelector("#cmd-list .cmd-item"))==null||r.click())}}function ue(){var a;e.zenMode=!e.zenMode,(a=document.getElementById("ide-body"))==null||a.classList.toggle("zen",e.zenMode)}document.getElementById("btn-back-dash").onclick=()=>pe("/"),document.getElementById("btn-revoked-home").onclick=()=>pe("/"),document.getElementById("btn-theme").onclick=Ie,document.getElementById("btn-lang").onclick=Re,document.getElementById("btn-share").onclick=h,document.getElementById("btn-history").onclick=S,document.getElementById("btn-compile").onclick=()=>ae(!1),document.getElementById("toggle-autocompile").onchange=a=>{e.autoCompile=a.target.checked,E(e.autoCompile?"Auto-compile enabled":"Auto-compile disabled")},document.getElementById("btn-print-katex").onclick=()=>{var a,p;e.previewMode!=="instant"&&(e.previewMode="instant",(a=document.getElementById("mode-instant"))==null||a.classList.add("active"),(p=document.getElementById("mode-pdf"))==null||p.classList.remove("active"),V()),setTimeout(()=>window.print(),60)},document.getElementById("btn-cmd-palette").onclick=le,document.getElementById("btn-zen").onclick=ue;const Z=document.getElementById("sidebar-content");Z.ondragover=a=>{a.preventDefault(),Z.classList.add("drop-active")},Z.ondragleave=()=>Z.classList.remove("drop-active"),Z.ondrop=async a=>{var s;a.preventDefault(),Z.classList.remove("drop-active");const p=Array.from(((s=a.dataTransfer)==null?void 0:s.files)||[]);if(p.length===0)return;const m=new FormData;for(const t of p)m.append("file",t);try{await L(`/api/projects/${encodeURIComponent(o)}/files/upload`,{method:"POST",body:m}),await M(),E(`Uploaded ${p.length} dropped file(s)`)}catch(t){E(t.message)}},document.getElementById("btn-export-zip").onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(o)}/export.zip`},document.getElementById("btn-download-pdf").onclick=()=>{if(!e.project.last_good_build_id){E("Compile PDF first!");return}window.open(`/api/projects/${encodeURIComponent(o)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}`,"_blank")};const he=document.getElementById("proj-title");e.me.role==="owner"&&(he.onchange=async()=>{const a=he.value.trim();if(a)try{const p=await L(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{title:a}});e.project=p.project}catch(p){E(p.message)}}),document.getElementById("engine-select").onchange=async a=>{if(e.me.role==="owner")try{const p=await L(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{compiler:a.target.value}});e.project=p.project}catch(p){E(p.message)}},document.querySelectorAll(".rail-btn").forEach(a=>{a.onclick=()=>{e.sidebarTab=a.dataset.tab,z()}}),document.getElementById("mode-instant").onclick=()=>{e.previewMode="instant",document.getElementById("mode-instant").classList.add("active"),document.getElementById("mode-pdf").classList.remove("active"),V()},document.getElementById("mode-pdf").onclick=()=>{e.previewMode="pdf",document.getElementById("mode-pdf").classList.add("active"),document.getElementById("mode-instant").classList.remove("active"),V()},document.getElementById("fmt-bold").onclick=()=>d==null?void 0:d.wrapSelection("\\textbf{","}"),document.getElementById("fmt-italic").onclick=()=>d==null?void 0:d.wrapSelection("\\textit{","}"),document.getElementById("fmt-math").onclick=()=>d==null?void 0:d.wrapSelection("$","$"),document.getElementById("fmt-eq").onclick=()=>d==null?void 0:d.insertText(`
\\begin{equation}
  E = mc^2
\\end{equation}
`),document.getElementById("fmt-cite").onclick=()=>{e.sidebarTab="bibtex",z()},document.getElementById("fmt-comment").onclick=()=>{e.sidebarTab="comments",z(),setTimeout(()=>{var a;return(a=document.getElementById("comment-input"))==null?void 0:a.focus()},40)};const A=document.getElementById("hidden-file-upload");A.onchange=async()=>{const a=Array.from(A.files||[]);if(a.length===0)return;const p=prompt("Optional subfolder (leave blank for root, e.g. figures):","")||"",m=new FormData;p.trim()&&m.append("folder",p.trim());for(const s of a)m.append("file",s);try{await L(`/api/projects/${encodeURIComponent(o)}/files/upload`,{method:"POST",body:m}),await M(),E(`Uploaded ${a.length} file(s)`)}catch(s){E(s.message)}finally{A.value=""}};const D=document.getElementById("splitter"),X=document.getElementById("workspace-split"),W=document.getElementById("editor-pane"),ee=document.getElementById("preview-pane");D.onpointerdown=a=>{a.preventDefault(),D.classList.add("dragging");const p=s=>{const t=X.getBoundingClientRect(),r=Math.max(.22,Math.min(.78,(s.clientX-t.left)/t.width));W.style.flex=`0 0 ${r*100}%`,ee.style.flex=`1 1 ${(1-r)*100}%`},m=()=>{D.classList.remove("dragging"),window.removeEventListener("pointermove",p),window.removeEventListener("pointerup",m)};window.addEventListener("pointermove",p),window.addEventListener("pointerup",m)},k(),oe(),z(),se(!1),G(),V(),T(),e.activeFileId&&q(e.activeFileId)}ke();
