import{S as Re,H as Ae,t as pe,s as $,k as Te,b as qe,a as he,l as De,h as Ue,c as Fe,d as ze,e as He,r as Ne,f as Oe,i as We,g as Ze,j as Xe,m as Ke,n as Ve,o as Ye,p as Ge,q as Je,u as Qe,v as et,w as tt}from"./codemirror-YUdsCnD-.js";import{D as nt,A as it,U as at,I as st,e as Be,y as ot,a as lt,b as rt,c as Se,d as ct,f as dt,r as pt}from"./collab-oAtJm9ik.js";import{k as mt}from"./katex-Dc8nsIP1.js";(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))l(r);new MutationObserver(r=>{for(const f of r)if(f.type==="childList")for(const k of f.addedNodes)k.tagName==="LINK"&&k.rel==="modulepreload"&&l(k)}).observe(document,{childList:!0,subtree:!0});function e(r){const f={};return r.integrity&&(f.integrity=r.integrity),r.referrerPolicy&&(f.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?f.credentials="include":r.crossOrigin==="anonymous"?f.credentials="omit":f.credentials="same-origin",f}function l(r){if(r.ep)return;r.ep=!0;const f=e(r);fetch(r.href,f)}})();const ue={en:{tagline:"Blazing-fast, lightweight, 100% open-source collaborative LaTeX IDE built in Rust.",mitBadge:"MIT Open Source · 100% Free",newProject:"New Project",importZip:"Import LaTeX ZIP",yourProjects:"Your Projects",noProjects:"No projects yet. Create one from a template or import a LaTeX ZIP archive.",templatesTitle:"Start from a Template",projectTitlePlaceholder:"Project title (e.g., NeurIPS 2026 Paper)",authorNamePlaceholder:"Your display name (e.g., Alex)",createBtn:"Create Project",uploadZipBtn:"Choose .zip Archive",openBtn:"Open",deleteBtn:"Delete",rev:"rev",filesCount:"files",owner:"Owner",editor:"Editor",backDashboard:"Projects",compile:"Compile PDF",compiling:"Compiling…",instantPreview:"Instant Preview",compiledPdf:"Compiled PDF",share:"Share & Team",history:"History",exportZip:"Export ZIP",downloadPdf:"PDF",synced:"Synced",syncing:"Syncing…",offline:"Offline — saved locally",revoked:"Access revoked — local draft kept",connecting:"Connecting…",tabFiles:"Files",tabOutline:"Outline",tabBibtex:"BibTeX",tabSymbols:"Symbols",tabComments:"Comments",newFile:"New File",uploadFile:"Upload",setMainFile:"Set as Main .tex",mainBadge:"MAIN",rename:"Rename",words:"words",diagnostics:"Build Diagnostics",rawLog:"Raw Log",noErrors:"No errors or warnings.",stalePdfBanner:"Document edited since last PDF build — recompile to update PDF.",failedPdfBanner:"Latest build failed — displaying last successful PDF.",noPdfYet:"Click Compile PDF (Ctrl+Enter) to generate a publication-ready PDF.",joinProject:"Join Project",inviteHeading:"You have been invited to collaborate",inviteExpired:"This invitation link has expired.",inviteRevoked:"This invitation link was deactivated by the project owner.",inviteInvalid:"Invalid invitation link.",createInvite:"Create Invite Link",copyLink:"Copy Link",copied:"Copied!",revoke:"Revoke",members:"Team Members",activeInvites:"Invite Links",createSnapshot:"Save Snapshot",snapshotLabelPlaceholder:"Snapshot label (e.g., Before reviewer edits)",restore:"Restore",diffAgainstCurrent:"Diff vs Current",noChanges:"No differences from current workspace.",addComment:"Add Review Comment",commentPlaceholder:"Write a review comment for the current line…",resolve:"Resolve",reopen:"Reopen",insertTable:"Insert Table",tableBuilder:"Visual Table Builder",addBibEntry:"Add BibTeX Entry",engine:"Engine",zenMode:"Zen Mode",commandPalette:"Quick Command (Ctrl+K)",revokedBanner:"Your access to this project was revoked by the owner. Your unsynced local edits remain safely stored in this browser."},vi:{tagline:"Trình soạn thảo LaTeX cộng tác siêu nhanh, siêu nhẹ, 100% mã nguồn mở và miễn phí bằng Rust.",mitBadge:"Mã nguồn mở MIT · Miễn phí 100%",newProject:"Tạo dự án mới",importZip:"Nhập tệp ZIP LaTeX",yourProjects:"Dự án của bạn",noProjects:"Chưa có dự án nào. Hãy tạo từ mẫu có sẵn hoặc nhập tệp ZIP LaTeX.",templatesTitle:"Bắt đầu từ Mẫu có sẵn",projectTitlePlaceholder:"Tên dự án (VD: Khóa luận tốt nghiệp 2026)",authorNamePlaceholder:"Tên hiển thị của bạn (VD: Minh)",createBtn:"Tạo dự án",uploadZipBtn:"Chọn tệp .zip",openBtn:"Mở",deleteBtn:"Xóa",rev:"phiên bản",filesCount:"tệp",owner:"Chủ sở hữu",editor:"Thành viên",backDashboard:"Dự án",compile:"Biên dịch PDF",compiling:"Đang biên dịch…",instantPreview:"Xem trực tiếp",compiledPdf:"PDF đã biên dịch",share:"Chia sẻ & Nhóm",history:"Lịch sử",exportZip:"Tải ZIP",downloadPdf:"PDF",synced:"Đã đồng bộ",syncing:"Đang lưu…",offline:"Ngoại tuyến — đã lưu cục bộ",revoked:"Đã bị thu hồi quyền — giữ bản cục bộ",connecting:"Đang kết nối…",tabFiles:"Tệp tin",tabOutline:"Mục lục",tabBibtex:"BibTeX",tabSymbols:"Ký hiệu",tabComments:"Góp ý",newFile:"Tệp mới",uploadFile:"Tải lên",setMainFile:"Đặt làm tệp chính",mainBadge:"CHÍNH",rename:"Đổi tên",words:"từ",diagnostics:"Lỗi & Cảnh báo",rawLog:"Nhật ký gốc",noErrors:"Không có lỗi hay cảnh báo nào.",stalePdfBanner:"Tài liệu đã được sửa sau lần biên dịch PDF gần nhất — bấm Biên dịch lại.",failedPdfBanner:"Lần biên dịch mới nhất bị lỗi — đang giữ bản PDF thành công gần nhất.",noPdfYet:"Bấm Biên dịch PDF (Ctrl+Enter) để tạo tệp PDF hoàn chỉnh.",joinProject:"Tham gia dự án",inviteHeading:"Bạn được mời cộng tác trên dự án LaTeX",inviteExpired:"Liên kết mời này đã hết hạn.",inviteRevoked:"Liên kết mời này đã bị chủ dự án vô hiệu hóa.",inviteInvalid:"Liên kết mời không hợp lệ.",createInvite:"Tạo link mời",copyLink:"Chép link",copied:"Đã chép!",revoke:"Thu hồi",members:"Thành viên nhóm",activeInvites:"Liên kết mời",createSnapshot:"Lưu mốc phiên bản",snapshotLabelPlaceholder:"Tên mốc (VD: Trước khi sửa góp ý)",restore:"Khôi phục",diffAgainstCurrent:"So sánh với hiện tại",noChanges:"Không có thay đổi so với bản hiện tại.",addComment:"Thêm góp ý",commentPlaceholder:"Nhập góp ý cho dòng hiện tại…",resolve:"Xong",reopen:"Mở lại",insertTable:"Chèn bảng",tableBuilder:"Tạo bảng trực quan",addBibEntry:"Thêm trích dẫn BibTeX",engine:"Trình biên dịch",zenMode:"Chế độ tập trung",commandPalette:"Lệnh nhanh (Ctrl+K)",revokedBanner:"Quyền truy cập dự án của bạn đã bị chủ sở hữu thu hồi. Các thay đổi chưa đồng bộ vẫn được giữ an toàn trên trình duyệt này."}};let me=localStorage.getItem("rustlatex.lang")||"en";ue[me]||(me="en");function Ee(){return me}function ut(s){ue[s]&&(me=s,localStorage.setItem("rustlatex.lang",s))}function u(s){return ue[me]&&ue[me][s]||ue.en[s]||s}function ge(s){let n="";for(let l=0;l<s.length;l+=32768)n+=String.fromCharCode.apply(null,s.subarray(l,l+32768));return btoa(n)}function ye(s){const n=atob(s),e=new Uint8Array(n.length);for(let l=0;l<n.length;l++)e[l]=n.charCodeAt(l);return e}const ft=Re.define({startState(){return{inMath:!1}},token(s,n){return s.peek()==="%"?(s.skipToEnd(),"comment"):s.match("$$")?(n.inMath=!n.inMath,"string"):s.peek()==="$"?(s.next(),n.inMath=!n.inMath,"string"):s.match(/\\(?:begin|end)\{[^}]*\}/)?"keyword":s.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)?"heading":s.match(/\\[a-zA-Z@]+\*?/)||s.match(/\\[^a-zA-Z\s]/)?n.inMath?"string":"tagName":s.peek()==="{"||s.peek()==="}"||s.peek()==="["||s.peek()==="]"?(s.next(),"bracket"):(s.next(),n.inMath?"string":null)}}),bt=Ae.define([{tag:pe.comment,class:"tok-tex-comment"},{tag:pe.keyword,class:"tok-tex-env"},{tag:pe.heading,class:"tok-tex-section"},{tag:pe.tagName,class:"tok-tex-cmd"},{tag:pe.string,class:"tok-tex-math"},{tag:pe.bracket,class:"tok-tex-brace"}]),ht=[$("\\section{${Title}}\n\\label{sec:${label}}\n${}",{label:"\\section",detail:"Numbered section",type:"keyword"}),$("\\subsection{${Title}}\n${}",{label:"\\subsection",detail:"Numbered subsection",type:"keyword"}),$("\\subsubsection{${Title}}\n${}",{label:"\\subsubsection",detail:"Sub-subsection",type:"keyword"}),$(`\\begin{equation}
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
\\end{quote}`,{label:"\\begin{quote}",detail:"Block quote",type:"keyword"}),$("\\textbf{${text}}",{label:"\\textbf",detail:"Bold text",type:"function"}),$("\\textit{${text}}",{label:"\\textit",detail:"Italic text",type:"function"}),$("\\texttt{${code}}",{label:"\\texttt",detail:"Monospace text",type:"function"}),$("\\emph{${text}}",{label:"\\emph",detail:"Emphasized text",type:"function"}),$("\\underline{${text}}",{label:"\\underline",detail:"Underlined text",type:"function"}),$("\\href{${https://}}{${label}}",{label:"\\href",detail:"Hyperlink",type:"function"}),$("\\frac{${num}}{${den}}",{label:"\\frac",detail:"Fraction",type:"function"}),$("\\sqrt{${x}}",{label:"\\sqrt",detail:"Square root",type:"function"}),$("\\sum_{${i=1}}^{${n}} ${}",{label:"\\sum",detail:"Summation",type:"function"}),$("\\int_{${a}}^{${b}} ${} \\, dx",{label:"\\int",detail:"Integral",type:"function"}),$("\\lim_{${x \\to \\infty}} ${}",{label:"\\lim",detail:"Limit",type:"function"}),$("\\cite{${key}}",{label:"\\cite",detail:"Citation from .bib",type:"function"}),$("\\ref{${label}}",{label:"\\ref",detail:"Cross-reference",type:"function"}),$("\\eqref{${eq:label}}",{label:"\\eqref",detail:"Equation reference",type:"function"}),$("\\label{${key}}",{label:"\\label",detail:"Define anchor label",type:"function"}),$("\\input{${sections/file}}",{label:"\\input",detail:"Include .tex file",type:"function"}),$("\\includegraphics[width=0.8\\linewidth]{${file}}",{label:"\\includegraphics",detail:"Insert image",type:"function"}),$("\\usepackage{${package}}",{label:"\\usepackage",detail:"Import LaTeX package",type:"keyword"}),$("\\newcommand{\\${cmd}}[1]{${definition}}",{label:"\\newcommand",detail:"Custom macro",type:"keyword"}),$("\\alpha",{label:"\\alpha",detail:"α",type:"constant"}),$("\\beta",{label:"\\beta",detail:"β",type:"constant"}),$("\\gamma",{label:"\\gamma",detail:"γ",type:"constant"}),$("\\delta",{label:"\\delta",detail:"δ",type:"constant"}),$("\\epsilon",{label:"\\epsilon",detail:"ε",type:"constant"}),$("\\theta",{label:"\\theta",detail:"θ",type:"constant"}),$("\\lambda",{label:"\\lambda",detail:"λ",type:"constant"}),$("\\mu",{label:"\\mu",detail:"μ",type:"constant"}),$("\\pi",{label:"\\pi",detail:"π",type:"constant"}),$("\\sigma",{label:"\\sigma",detail:"σ",type:"constant"}),$("\\omega",{label:"\\omega",detail:"ω",type:"constant"}),$("\\infty",{label:"\\infty",detail:"∞",type:"constant"}),$("\\partial",{label:"\\partial",detail:"∂",type:"constant"}),$("\\nabla",{label:"\\nabla",detail:"∇",type:"constant"}),$("\\forall",{label:"\\forall",detail:"∀",type:"constant"}),$("\\exists",{label:"\\exists",detail:"∃",type:"constant"}),$("\\in",{label:"\\in",detail:"∈",type:"constant"}),$("\\subset",{label:"\\subset",detail:"⊂",type:"constant"}),$("\\leq",{label:"\\leq",detail:"≤",type:"constant"}),$("\\geq",{label:"\\geq",detail:"≥",type:"constant"}),$("\\neq",{label:"\\neq",detail:"≠",type:"constant"}),$("\\approx",{label:"\\approx",detail:"≈",type:"constant"}),$("\\rightarrow",{label:"\\rightarrow",detail:"→",type:"constant"}),$("\\Rightarrow",{label:"\\Rightarrow",detail:"⇒",type:"constant"})];function gt(s){return n=>{const e=s(),l=n.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);if(l){const w=l.text.lastIndexOf(","),g=l.text.lastIndexOf("{"),v=Math.max(w,g)+1,I=l.from+v,C=e.citations.map(T=>({label:T.key,detail:`${T.author||""} (${T.year||""})`.trim(),info:T.title,type:"variable"}));if(C.length>0)return{from:I,options:C,validFor:/^[^,}]*$/}}const r=n.matchBefore(/\\(?:eq)?ref\{[^}]*$/);if(r){const w=r.from+r.text.lastIndexOf("{")+1,g=e.labels.map(v=>({label:v.key,detail:`${v.file}:${v.line}`,type:"variable"}));if(g.length>0)return{from:w,options:g,validFor:/^[^}]*$/}}const f=n.matchBefore(/\\(?:input|include)\{[^}]*$/);if(f){const w=f.from+f.text.lastIndexOf("{")+1,g=e.texFiles.map(v=>({label:v.replace(/\.tex$/i,""),detail:v,type:"text"}));if(g.length>0)return{from:w,options:g,validFor:/^[^}]*$/}}const k=n.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);if(k){const w=k.from+k.text.lastIndexOf("{")+1,g=e.imageFiles.map(v=>({label:v,detail:"image asset",type:"text"}));if(g.length>0)return{from:w,options:g,validFor:/^[^}]*$/}}const c=n.matchBefore(/\\[a-zA-Z{}]*$/);return!c&&!n.explicit||c&&c.from===c.to&&!n.explicit?null:{from:c?c.from:n.pos,options:ht,validFor:/^\\[a-zA-Z{}]*$/}}}function yt(s){return tt(n=>{const e=[],l=n.state.doc.toString(),r=l.split(`
`),f=s(),k=new Set(f.labels.map(T=>T.key)),c=new Set(f.citations.map(T=>T.key)),w=[];let g=0,v=0,I=!1,C=0;for(let T=0;T<r.length;T++){const N=r[T],X=N.length,Z=vt(N),A=Z>=0?N.slice(0,Z):N;if(I){(A.includes("\\end{verbatim}")||A.includes("\\end{lstlisting}"))&&(I=!1,w.length&&(w[w.length-1].env==="verbatim"||w[w.length-1].env==="lstlisting")&&w.pop()),C+=X+1;continue}for(let U=0;U<A.length;U++){if(A[U]==="\\"){U++;continue}A[U]==="{"?(g++,v=C+U):A[U]==="}"&&(g===0?e.push({from:C+U,to:C+U+1,severity:"error",message:"Unexpected closing '}' without matching '{'"}):g--)}const K=/\\(begin|end)\{([^}]+)\}/g;let q;for(;(q=K.exec(A))!==null;){const U=q[1],S=q[2].trim(),_=C+q.index,ee=_+q[0].length;if(U==="begin")(S==="verbatim"||S==="lstlisting")&&(I=!0),w.push({env:S,from:_,to:ee});else if(w.length===0)e.push({from:_,to:ee,severity:"error",message:`Unexpected \\end{${S}} without matching \\begin`});else{const V=w.pop();V.env!==S&&e.push({from:_,to:ee,severity:"error",message:`\\end{${S}} does not match open \\begin{${V.env}}`})}}if(k.size>0){const U=/\\(?:eq)?ref\{([^}]+)\}/g;for(;(q=U.exec(A))!==null;){const S=q[1].trim();k.has(S)||e.push({from:C+q.index,to:C+q.index+q[0].length,severity:"warning",message:`Label '${S}' is not defined in this project`})}}if(c.size>0){const U=/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;for(;(q=U.exec(A))!==null;){const S=q[1].split(",").map(_=>_.trim()).filter(Boolean);for(const _ of S)c.has(_)||e.push({from:C+q.index,to:C+q.index+q[0].length,severity:"warning",message:`Citation '${_}' not found in .bib files`})}}C+=X+1}for(const T of w)e.push({from:T.from,to:T.to,severity:"error",message:`Unclosed environment \\begin{${T.env}}`});return g>0&&v<l.length&&e.push({from:v,to:Math.min(v+1,l.length),severity:"error",message:`Unclosed '{' (${g} remaining)`}),e},{delay:350})}function vt(s){for(let n=0;n<s.length;n++)if(s[n]==="%"){let e=0,l=n-1;for(;l>=0&&s[l]==="\\";)e++,l--;if(e%2===0)return n}return-1}function $t(s){let n=s;const e=n.indexOf("\\begin{document}");e>=0&&(n=n.slice(e+16));const l=n.indexOf("\\end{document}");l>=0&&(n=n.slice(0,l)),n=n.replace(/(^|[^\\])%.*$/gm,"$1").replace(/\$\$[\s\S]*?\$\$/g," ").replace(/\$[^$]*\$/g," ").replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g," ").replace(/\\[a-zA-Z@]+\*?/g," ").replace(/[{}[\]~\\]/g," ");const r=n.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);return r?r.length:0}class xt{constructor({mountEl:n,projectId:e,member:l,fileId:r,filePath:f,sendWs:k,getProjectMeta:c,onTextChange:w,onCursorChange:g,onSyncStateChange:v,onCompileShortcut:I,onCommandPaletteShortcut:C}){this.mountEl=n,this.projectId=e,this.member=l,this.fileId=r,this.filePath=f,this.sendWs=k,this.getProjectMeta=c,this.onTextChange=w,this.onCursorChange=g,this.onSyncStateChange=v,this.onCompileShortcut=I,this.onCommandPaletteShortcut=C,this.doc=new nt,this.ytext=this.doc.getText("content"),this.awareness=new it(this.doc),this.undoManager=new at(this.ytext),this.pendingAcks=new Map,this.syncResolvers=[],this.destroyed=!1,this.idbReady=!1,this.wsSynced=!1,this.msgCounter=0,this.awareness.setLocalStateField("user",{name:l.display_name,color:l.color,colorLight:l.color+"33"});const T=`rustlatex:${e}:${l.id}:${r}`;this.idb=new st(T,this.doc),this.idb.whenSynced.then(()=>{this.destroyed||(this.idbReady=!0,this.onTextChange(this.ytext.toString()),this.requestServerSync())}),this._onDocUpdate=(N,X)=>{if(!this.destroyed){if(X==="remote"||X===this.idb){this.onTextChange(this.ytext.toString());return}this.onTextChange(this.ytext.toString()),this.pushUpdateToServer(N)}},this.doc.on("update",this._onDocUpdate),this._onAwarenessUpdate=({added:N,updated:X,removed:Z},A)=>{if(this.destroyed||A==="remote"||!N.concat(X).concat(Z).includes(this.doc.clientID))return;const q=Be(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:ge(q),client_id:this.doc.clientID})},this.awareness.on("update",this._onAwarenessUpdate),this.view=this._mountCodeMirror()}_mountCodeMirror(){this.mountEl.innerHTML="";const n=Te.of([{key:"Mod-Enter",run:()=>{var l;return(l=this.onCompileShortcut)==null||l.call(this),!0}},{key:"Mod-s",run:()=>{var l;return(l=this.onCompileShortcut)==null||l.call(this),!0}},{key:"Mod-k",run:()=>{var l;return(l=this.onCommandPaletteShortcut)==null||l.call(this),!0}},{key:"Mod-b",run:l=>(we(l,"\\textbf{","}"),!0)},{key:"Mod-i",run:l=>(we(l,"\\textit{","}"),!0)},{key:"Mod-/",run:l=>(wt(l),!0)},{key:"Enter",run:l=>kt(l)}]),e=qe.create({doc:this.ytext.toString(),extensions:[De(),Ue(),Fe(),ze(),He(),Ne(),Oe(),We(),Ze(),Xe(),Ke(),he.lineWrapping,ft,Ve(bt),Ye({override:[gt(this.getProjectMeta)],activateOnTyping:!0}),yt(this.getProjectMeta),Ge(),ot(this.ytext,this.awareness,{undoManager:this.undoManager}),n,Te.of([...lt,...Je,...Qe,et]),he.updateListener.of(l=>{if(l.selectionSet||l.docChanged){const r=l.state.selection.main.head,f=l.state.doc.lineAt(r);this.onCursorChange({line:f.number,col:r-f.from+1})}})]});return new he({state:e,parent:this.mountEl})}requestServerSync(){if(this.destroyed||!this.idbReady)return;const n=rt(this.doc);this.sendWs({type:"subscribe_file",file_id:this.fileId,state_vector_b64:ge(n)})}handleServerSyncState(n,e){if(this.destroyed)return;if(n){const r=ye(n);r.length>0&&Se(this.doc,r,"remote")}if(this.wsSynced=!0,e){const r=ye(e),f=ct(this.doc,r);f.length>2?this.pushUpdateToServer(f):this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}else this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters());const l=Be(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:ge(l),client_id:this.doc.clientID})}handleRemoteUpdate(n){if(this.destroyed)return;const e=ye(n);e.length>0&&Se(this.doc,e,"remote")}handleRemoteAwareness(n){if(!this.destroyed)try{const e=ye(n);dt(this.awareness,e,"remote")}catch{}}handleRemoveAwareness(n){if(!(this.destroyed||!(n!=null&&n.length)))try{pt(this.awareness,n,"remote")}catch{}}pushUpdateToServer(n){const e=`${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;this.pendingAcks.set(e,n),this.sendWs({type:"doc_update",file_id:this.fileId,update_b64:ge(n),client_msg_id:e})?this.onSyncStateChange("syncing"):this.onSyncStateChange("offline")}handleAck(n){n&&this.pendingAcks.delete(n),this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}handleDisconnected(){this.wsSynced=!1}hasPendingEdits(){return this.pendingAcks.size>0}waitForPersisted(n=6e3){return this.pendingAcks.size===0&&this.wsSynced?Promise.resolve(!0):new Promise(e=>{const l=setTimeout(()=>e(!1),n);this.syncResolvers.push(()=>{clearTimeout(l),e(!0)})})}_resolveWaiters(){const n=this.syncResolvers.splice(0,this.syncResolvers.length);for(const e of n)e()}getText(){return this.ytext.toString()}getCurrentLine(){const n=this.view.state.selection.main.head;return this.view.state.doc.lineAt(n).number}jumpToLine(n){const e=this.view.state.doc,l=Math.max(1,Math.min(n||1,e.lines)),r=e.line(l);this.view.dispatch({selection:{anchor:r.from},effects:he.scrollIntoView(r.from,{y:"center"})}),this.view.focus()}insertText(n){const e=this.view.state.selection.main;this.view.dispatch({changes:{from:e.from,to:e.to,insert:n},selection:{anchor:e.from+n.length}}),this.view.focus()}wrapSelection(n,e){we(this.view,n,e)}destroy(){this.destroyed=!0,this.doc.off("update",this._onDocUpdate),this.awareness.off("update",this._onAwarenessUpdate),this._resolveWaiters(),this.awareness.destroy(),this.view.destroy(),this.idb.destroy(),this.doc.destroy()}}function we(s,n,e){const l=s.state.selection.main,r=s.state.sliceDoc(l.from,l.to),f=`${n}${r}${e}`;s.dispatch({changes:{from:l.from,to:l.to,insert:f},selection:{anchor:l.from+n.length,head:l.from+n.length+r.length}}),s.focus()}function wt(s){const{from:n,to:e}=s.state.selection.main,l=s.state.doc.lineAt(n).number,r=s.state.doc.lineAt(e).number,f=[];for(let k=l;k<=r;k++){const c=s.state.doc.line(k);if(c.text.trimStart().startsWith("%")){const w=c.text.indexOf("%"),g=c.text[w+1]===" "?2:1;f.push({from:c.from+w,to:c.from+w+g,insert:""})}else f.push({from:c.from,to:c.from,insert:"% "})}s.dispatch({changes:f})}function kt(s){const n=s.state.selection.main;if(!n.empty)return!1;const e=s.state.doc.lineAt(n.from),r=e.text.slice(0,n.from-e.from).match(/^(\s*)\\begin\{([^}]+)\}\s*$/);if(!r)return!1;const f=r[1],k=r[2].trim();if(s.state.doc.sliceString(n.from,Math.min(s.state.doc.length,n.from+400)).includes(`\\end{${k}}`))return!1;const w=`
${f}  
${f}\\end{${k}}`;return s.dispatch({changes:{from:n.from,to:n.to,insert:w},selection:{anchor:n.from+f.length+3}}),!0}function Q(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function W(s){for(let n=0;n<s.length;n++)if(s[n]==="%"){let e=0,l=n-1;for(;l>=0&&s[l]==="\\";)e++,l--;if(e%2===0)return s.slice(0,n)}return s}function je(s,n){try{return mt.renderToString(s.trim(),{displayMode:n,throwOnError:!1,strict:!1,trust:!1})}catch{return`<span style="color:#dc2626;font-family:monospace">${Q(s)}</span>`}}function ke(s){const n=[],e=new Map,l=/@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\s*\}/g,r=/(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")/gi;for(const[f,k]of Object.entries(s)){if(!f.toLowerCase().endsWith(".bib"))continue;let c;for(;(c=l.exec(k))!==null;){const w=c[1].toLowerCase(),g=c[2].trim(),v=c[3],I={type:w,key:g,file:f,author:"",title:"",venue:"",year:""};let C;for(;(C=r.exec(v))!==null;){const T=C[1].toLowerCase(),N=(C[2]??C[3]??"").replace(/\s+/g," ").replace(/[{}]/g,"").trim();T==="author"?I.author=N:T==="title"?I.title=N:(T==="journal"||T==="booktitle"||T==="publisher")&&!I.venue?I.venue=N:T==="year"&&(I.year=N)}n.push(I),e.set(g,I)}}return{entries:n,byKey:e}}function Ct(s){const n=[],e=[],l=/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/,r=/\\label\{([^}]+)\}/g;for(const[f,k]of Object.entries(s)){if(!f.toLowerCase().endsWith(".tex"))continue;const c=k.split(`
`);for(let w=0;w<c.length;w++){const g=W(c[w]),v=g.match(l);if(v){const C={part:1,chapter:1,section:1,subsection:2,subsubsection:3};n.push({file:f,line:w+1,level:C[v[1]]||1,title:v[2].replace(/\\[a-zA-Z]+\{([^}]*)\}/g,"$1").trim()})}let I;for(;(I=r.exec(g))!==null;)e.push({key:I[1].trim(),file:f,line:w+1})}}return{outline:n,labels:e}}function J(s,n){const e=s.indexOf(n);if(e<0)return null;let l=s.slice(e+n.length).trimStart();if(l.startsWith("[")){const k=l.indexOf("]");k>=0&&(l=l.slice(k+1).trimStart())}if(!l.startsWith("{"))return null;let r=0,f="";for(let k=0;k<l.length;k++){const c=l[k];if(c==="{")r++,r>1&&(f+=c);else if(c==="}"){if(r--,r===0)return f;f+=c}else f+=c}return null}function _e(s,n,e=new Set){const l=n[s];if(typeof l!="string")return[];const r=[],f=l.split(`
`),k=/\\(?:input|include)\{([^}]+)\}/;for(let c=0;c<f.length;c++){const w=f[c],v=W(w).match(k);if(v){const I=v[1].trim().replace(/\\/g,"/"),C=n[I]!==void 0?I:n[`${I}.tex`]!==void 0?`${I}.tex`:null;if(C&&!e.has(C)){e.add(C),r.push(..._e(C,n,e)),e.delete(C);continue}}r.push({file:s,line:c+1,text:w})}return r}function Et({mainFile:s,filesContentMap:n,fileEntries:e,projectId:l}){const r=_e(s,n);if(r.length===0)return`<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${Q(s)}</code> to see live preview.</p></div>`;const{byKey:f}=ke(n),k=new Map(e.map(x=>[x.path,x]));let c="",w="",g=new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});const v=new Map;let I=0,C=0,T=0,N=0,X=0,Z=0,A="1",K=!1;for(const x of r){const M=W(x.text).trim();if(M.includes("\\begin{document}")){K=!0;continue}if(M.includes("\\end{document}"))break;if(!K){const h=J(M,"\\title");h!==null&&(c=h);const j=J(M,"\\author");j!==null&&(w=j);const H=J(M,"\\date");H!==null&&(g=H.replace(/\\today/g,g));continue}M.includes("\\section{")||M.includes("\\chapter{")?(I++,C=0,T=0,A=`${I}`):M.includes("\\subsection{")?(C++,T=0,A=`${I}.${C}`):M.includes("\\subsubsection{")?(T++,A=`${I}.${C}.${T}`):M.includes("\\begin{equation}")||M.includes("\\begin{align}")?(N++,A=`${N}`):M.includes("\\begin{table}")?(X++,A=`${X}`):M.includes("\\begin{figure}")&&(Z++,A=`${Z}`);for(const h of M.matchAll(/\\label\{([^}]+)\}/g))v.set(h[1].trim(),A)}const q=[],U=new Set;function S(x){const M=[];let h=x.replace(/\$([^$]+)\$/g,(j,H)=>{const ne=M.length;return M.push(je(H,!1)),`@@MATH${ne}@@`});h=Q(h),h=h.replace(/\\today\b/g,Q(g)).replace(/\\\\/g,"<br/>").replace(/\\quad\b/g,"&emsp;").replace(/\\qquad\b/g,"&emsp;&emsp;").replace(/~/g,"&nbsp;").replace(/\\%/g,"%").replace(/\\&amp;/g,"&amp;").replace(/\\\$/g,"$").replace(/\\_/g,"_").replace(/\\#/g,"#").replace(/---/g,"&mdash;").replace(/--/g,"&ndash;"),h=h.replace(/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g,(j,H)=>`<span style="color:#0f766e;font-weight:600">[${H.split(",").map(G=>G.trim()).filter(Boolean).map(G=>(U.has(G)||(U.add(G),q.push(G)),q.indexOf(G)+1)).join(", ")}]</span>`),h=h.replace(/\\eqref\{([^}]+)\}/g,(j,H)=>`<span style="color:#1d4ed8">(${v.get(H.trim())??"??"})</span>`),h=h.replace(/\\ref\{([^}]+)\}/g,(j,H)=>`<span style="color:#1d4ed8">${v.get(H.trim())??"??"}</span>`);for(let j=0;j<3;j++)h=h.replace(/\\textbf\{([^{}]*)\}/g,"<strong>$1</strong>").replace(/\\textit\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\emph\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\texttt\{([^{}]*)\}/g,'<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>').replace(/\\underline\{([^{}]*)\}/g,"<u>$1</u>").replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$2</a>').replace(/\\url\{([^}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\\label\{[^}]*\}/g,"");return h=h.replace(/@@MATH(\d+)@@/g,(j,H)=>M[Number(H)]||""),h}const _=[];let ee=!1,V=[],Y=null,re=0,de=0,te=0,O=0,fe=0,ae=0;const F=()=>{V.length>0&&Y&&(_.push(`<p data-src-file="${Q(Y.file)}" data-src-line="${Y.line}">${S(V.join(" "))}</p>`),V=[],Y=null)};for(let x=0;x<r.length;x++){const M=r[x],h=W(M.text).trim(),j=`data-src-file="${Q(M.file)}" data-src-line="${M.line}"`;if(h.includes("\\begin{document}")){ee=!0;continue}if(h.includes("\\end{document}")){F();break}if(!ee)continue;if(!h){F();continue}if(h.includes("\\maketitle")){F(),c&&_.push(`<div class="paper-title-block" ${j}>
            <h1>${S(c)}</h1>
            ${w?`<div class="paper-author">${S(w)}</div>`:""}
            ${g?`<div class="paper-date">${S(g)}</div>`:""}
          </div>`);continue}if(h.includes("\\begin{abstract}")){F();const D=[];for(x++;x<r.length&&!W(r[x].text).includes("\\end{abstract}");){const z=W(r[x].text).trim();z&&D.push(z),x++}_.push(`<div class="paper-abstract" ${j}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${S(D.join(" "))}</div>
        </div>`);continue}if(h.includes("\\begin{verbatim}")||h.includes("\\begin{lstlisting}")){F();const D=h.includes("lstlisting")?"\\end{lstlisting}":"\\end{verbatim}",z=[];for(x++;x<r.length&&!r[x].text.includes(D);)z.push(r[x].text),x++;_.push(`<pre class="paper-verbatim" ${j}><code>${Q(z.join(`
`))}</code></pre>`);continue}if(h.includes("\\begin{equation}")||h.includes("\\begin{equation*}")||h.includes("\\begin{align}")||h.includes("\\begin{align*}")||h.startsWith("\\[")||h.startsWith("$$")){F();const D=h.includes("\\begin{equation}")||h.includes("\\begin{align}"),z=h.includes("\\begin{align"),o=h.includes("\\begin{equation*}")?"\\end{equation*}":h.includes("\\begin{equation}")?"\\end{equation}":h.includes("\\begin{align*}")?"\\end{align*}":h.includes("\\begin{align}")?"\\end{align}":h.startsWith("\\[")?"\\]":"$$";let p="";if(o==="$$"&&h.length>2&&h.slice(2).includes("$$")||o==="\\]"&&h.includes("\\]"))p=h.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g,"");else{const a=[];for(x++;x<r.length&&!W(r[x].text).includes(o);){const t=W(r[x].text).trim();t&&!t.startsWith("\\label{")&&a.push(t),x++}p=z?`\\begin{aligned}${a.join(`
`)}\\end{aligned}`:a.join(`
`)}const m=D?`<span class="paper-eq-num">(${++O})</span>`:"";_.push(`<div class="paper-eq-row" ${j}><div class="paper-eq-body">${je(p,!0)}</div>${m}</div>`);continue}if(h.includes("\\begin{itemize}")||h.includes("\\begin{enumerate}")){F();const D=h.includes("enumerate")?"ol":"ul",z=D==="ol"?"\\end{enumerate}":"\\end{itemize}",o=[];let p=null;for(x++;x<r.length&&!W(r[x].text).includes(z);){const a=r[x],t=W(a.text).trim();t.startsWith("\\item")?(p&&o.push(p),p={file:a.file,line:a.line,text:t.replace(/^\\item(?:\[[^\]]*\])?\s*/,"")}):t&&p&&(p.text+=" "+t),x++}p&&o.push(p);const m=o.map(a=>`<li data-src-file="${Q(a.file)}" data-src-line="${a.line}">${S(a.text)}</li>`).join("");_.push(`<${D}>${m}</${D}>`);continue}if(h.includes("\\begin{quote}")){F();const D=[];for(x++;x<r.length&&!W(r[x].text).includes("\\end{quote}");){const z=W(r[x].text).trim();z&&D.push(z),x++}_.push(`<blockquote class="paper-quote" ${j}>${S(D.join(" "))}</blockquote>`);continue}if(h.includes("\\begin{table}")||h.includes("\\begin{tabular}")){F();const D=h.includes("\\begin{table}"),z=D?"\\end{table}":"\\end{tabular}";D&&fe++;let o="";const p=[];let m=h.includes("\\begin{tabular}");for(x++;x<r.length&&!W(r[x].text).includes(z);){const t=W(r[x].text).trim(),d=J(t,"\\caption");if(d!==null&&(o=d),t.includes("\\begin{tabular}")){m=!0,x++;continue}if(t.includes("\\end{tabular}")){m=!1,x++;continue}if(m&&t&&!/^\\(?:toprule|midrule|bottomrule|hline)/.test(t)){const b=t.replace(/\\\\\s*$/,"").trim();b&&p.push(b.split("&").map(y=>y.trim()))}x++}const a=p.map((t,d)=>`<tr>${t.map(b=>d===0?`<th>${S(b)}</th>`:`<td>${S(b)}</td>`).join("")}</tr>`).join("");_.push(`<div class="paper-table-wrap" ${j}>
          ${o?`<div class="paper-caption"><strong>Table ${Math.max(fe,1)}:</strong> ${S(o)}</div>`:""}
          <table class="paper-table">${a}</table>
        </div>`);continue}if(h.includes("\\begin{figure}")){F(),ae++;let D="",z="";for(x++;x<r.length&&!W(r[x].text).includes("\\end{figure}");){const m=W(r[x].text).trim(),a=J(m,"\\caption");a!==null&&(D=a);const t=m.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);t&&(z=t[1].trim()),x++}const o=It(z,k),p=o?`<img src="/api/projects/${encodeURIComponent(l)}/files/${encodeURIComponent(o.id)}/raw" alt="${Q(D||z)}" />`:`<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${Q(z)}</code></div>`;_.push(`<figure class="paper-figure" ${j}>
          ${p}
          ${D?`<figcaption class="paper-caption"><strong>Figure ${ae}:</strong> ${S(D)}</figcaption>`:""}
        </figure>`);continue}const H=J(h,"\\section*")??J(h,"\\chapter*");if(H!==null){F(),_.push(`<h2 ${j}>${S(H)}</h2>`);continue}const ne=J(h,"\\section")??J(h,"\\chapter");if(ne!==null){F(),re++,de=0,te=0,_.push(`<h2 ${j}>${re}. ${S(ne)}</h2>`);continue}const ce=J(h,"\\subsection*");if(ce!==null){F(),_.push(`<h3 ${j}>${S(ce)}</h3>`);continue}const G=J(h,"\\subsection");if(G!==null){F(),de++,te=0,_.push(`<h3 ${j}>${re}.${de} ${S(G)}</h3>`);continue}const be=J(h,"\\subsubsection*")??J(h,"\\subsubsection");if(be!==null){F();const D=h.includes("\\subsubsection*")?"":`${re}.${de}.${++te} `;_.push(`<h4 ${j}>${D}${S(be)}</h4>`);continue}/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(h)||(Y||(Y={file:M.file,line:M.line}),V.push(h))}if(F(),q.length>0){const x=q.map((M,h)=>{const j=f.get(M);if(!j)return`<li>[${h+1}] <em>Undefined citation: ${Q(M)}</em></li>`;const H=[j.author,j.title?`&ldquo;${Q(j.title)}&rdquo;`:"",j.venue,j.year?`(${Q(j.year)})`:""].filter(Boolean);return`<li style="margin-bottom:5px"><strong>[${h+1}]</strong> ${H.join(", ")}</li>`}).join("");_.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${x}</ul>`)}return`<div class="paper-sheet">${_.join(`
`)}</div>`}function It(s,n){if(!s)return null;const e=s.replace(/\\/g,"/");if(n.has(e))return n.get(e);for(const l of["png","jpg","jpeg","webp","svg","gif"])if(n.has(`${e}.${l}`))return n.get(`${e}.${l}`);return null}const Tt=[{name:"Greek",items:[["α","\\alpha"],["β","\\beta"],["γ","\\gamma"],["δ","\\delta"],["ε","\\epsilon"],["θ","\\theta"],["λ","\\lambda"],["μ","\\mu"],["π","\\pi"],["σ","\\sigma"],["τ","\\tau"],["φ","\\phi"],["ω","\\omega"],["Δ","\\Delta"],["Ω","\\Omega"]]},{name:"Calculus & Logic",items:[["∑","\\sum_{i=1}^{n} "],["∏","\\prod_{i=1}^{n} "],["∫","\\int_{a}^{b} "],["∂","\\partial "],["∇","\\nabla "],["∞","\\infty"],["√","\\sqrt{}"],["∀","\\forall "],["∃","\\exists "],["∈","\\in "],["≤","\\leq "],["≥","\\geq "],["≠","\\neq "],["≈","\\approx "],["→","\\rightarrow "]]},{name:"Quick Math Templates",items:[["a/b","\\frac{a}{b}"],["x²","x^{2}"],["xᵢ","x_{i}"],["‖x‖","\\|x\\|_2"],["( )","\\left(  \\right)"]]}];function Bt(s=3,n=3){let e="";for(let l=0;l<s;l++){e+="<tr>";for(let r=0;r<n;r++){const f=l===0?`Header ${r+1}`:`R${l}C${r+1}`;e+=`<td><input type="text" class="tb-cell" data-r="${l}" data-c="${r}" value="${f}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`}e+="</tr>"}return`
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${u("tableBuilder")}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${s}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${n}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">Resize</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${e}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center">${u("insertTable")}</button>
    </div>
  `}function St(s,n,e){const r=["\\begin{table}[h]","\\centering","\\caption{Table caption}","\\label{tab:custom}",`\\begin{tabular}{${"l"+"c".repeat(Math.max(n-1,0))}}`,"\\toprule"];for(let f=0;f<s;f++){const k=[];for(let c=0;c<n;c++)k.push(e[`${f}:${c}`]||"");r.push(`${k.join(" & ")} \\\\`),f===0&&r.push("\\midrule")}return r.push("\\bottomrule","\\end{tabular}","\\end{table}",""),r.join(`
`)}function jt({type:s,key:n,author:e,title:l,venue:r,year:f}){const k=(n||"ref2026").replace(/[^a-zA-Z0-9_:-]/g,"");return`
@${s}{${k},
  author = {${e}},
  title  = {${l}},
  ${s==="inproceedings"?"booktitle":s==="book"?"publisher":"journal"} = {${r}},
  year   = {${f}}
}
`}const ie=document.getElementById("app"),ve=["dark","light","sepia"];let oe=localStorage.getItem("rustlatex.theme")||"dark";ve.includes(oe)||(oe="dark");document.documentElement.setAttribute("data-theme",oe);function Ce(){oe=ve[(ve.indexOf(oe)+1)%ve.length],localStorage.setItem("rustlatex.theme",oe),document.documentElement.setAttribute("data-theme",oe),Me()}function Le(){ut(Ee()==="en"?"vi":"en"),Me()}function i(s){return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function E(s,n=2800){document.querySelectorAll(".toast").forEach(l=>l.remove());const e=document.createElement("div");e.className="toast",e.textContent=s,document.body.appendChild(e),setTimeout(()=>e.remove(),n)}async function L(s,n={}){const e={credentials:"same-origin",...n};e.body&&!(e.body instanceof FormData)&&typeof e.body=="object"&&(e.headers={"Content-Type":"application/json",...e.headers||{}},e.body=JSON.stringify(e.body));const l=await fetch(s,e),f=(l.headers.get("content-type")||"").includes("application/json")?await l.json():await l.text();if(!l.ok){const k=new Error(f&&f.message||`Request failed (${l.status})`);throw k.status=l.status,k.code=f&&f.error,k}return f}function le(s){window.location.pathname!==s&&window.history.pushState({},"",s),xe()}window.addEventListener("popstate",()=>xe());let $e=null;function _t(){$e&&($e(),$e=null)}function Me(){xe()}async function xe(){_t();const s=window.location.pathname,n=s.match(/^\/project\/([^/]+)$/);if(n){await Mt(decodeURIComponent(n[1]));return}const e=s.match(/^\/invite\/([^/]+)$/);if(e){await Lt(decodeURIComponent(e[1]));return}await Pe()}async function Pe(){var s;ie.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>';try{const[n,e]=await Promise.all([L("/api/capabilities"),L("/api/session")]),l=n.templates||[],r=n.engines||[],f=e.projects||[];let k=((s=l[0])==null?void 0:s.id)||"article";const c=r.filter(g=>g.available&&g.id!=="auto").map(g=>g.name);ie.innerHTML=`
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${i(u("mitBadge"))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${i(c.join(", "))}">⚙ ${i(c[0]||"Rust Fast-PDF")}</span>
            <button id="btn-theme" class="sm">Theme: ${i(oe)}</button>
            <button id="btn-lang" class="sm">${Ee().toUpperCase()}</button>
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
          ${l.map((g,v)=>`
            <div class="template-card ${v===0?"selected":""}" data-template="${i(g.id)}">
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
    `,document.getElementById("btn-theme").onclick=Ce,document.getElementById("btn-lang").onclick=Le,document.querySelectorAll(".template-card").forEach(g=>{g.onclick=()=>{k=g.dataset.template,document.querySelectorAll(".template-card").forEach(I=>I.classList.remove("selected")),g.classList.add("selected");const v=document.getElementById("new-title");v.value.trim()||(v.placeholder=g.querySelector("h3").textContent)}}),document.getElementById("create-project-form").onsubmit=async g=>{g.preventDefault();const v=document.getElementById("new-title").value.trim()||"Untitled LaTeX Project",I=document.getElementById("new-owner").value.trim()||"Owner";try{const C=await L("/api/projects",{method:"POST",body:{title:v,owner_name:I,template:k}});le(`/project/${C.project.id}`)}catch(C){E(C.message)}};const w=document.getElementById("zip-input");document.getElementById("btn-import-zip").onclick=()=>w.click(),w.onchange=async()=>{var C;const g=(C=w.files)==null?void 0:C[0];if(!g)return;const v=new FormData;v.append("file",g);const I=document.getElementById("new-owner").value.trim()||"Owner";v.append("owner_name",I);try{E("Importing ZIP archive…");const T=await L("/api/projects/import-zip",{method:"POST",body:v});le(`/project/${T.project.id}`)}catch(T){E(T.message)}finally{w.value=""}},document.querySelectorAll(".btn-open-proj").forEach(g=>{g.onclick=()=>le(`/project/${g.dataset.id}`)}),document.querySelectorAll(".btn-del-proj").forEach(g=>{g.onclick=async()=>{if(confirm("Delete this project permanently?"))try{await L(`/api/projects/${g.dataset.id}`,{method:"DELETE"}),Pe()}catch(v){E(v.message)}}})}catch(n){ie.innerHTML=`<div class="dashboard"><p style="color:var(--red)">Failed to load: ${i(n.message)}</p></div>`}}async function Lt(s){ie.innerHTML='<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>';try{const n=await L(`/api/invites/${encodeURIComponent(s)}`);if(!n.valid){const e=n.revoked?u("inviteRevoked"):n.expired?u("inviteExpired"):"This invitation link is no longer valid.";ie.innerHTML=`
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${i(n.project_title)}</h2>
            <div class="badge red">${i(e)}</div>
            <button id="btn-go-home">${i(u("backDashboard"))}</button>
          </div>
        </div>
      `,document.getElementById("btn-go-home").onclick=()=>le("/");return}ie.innerHTML=`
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
    `,document.getElementById("join-form").onsubmit=async e=>{e.preventDefault();const l=document.getElementById("join-name").value.trim();try{const r=await L(`/api/invites/${encodeURIComponent(s)}/redeem`,{method:"POST",body:{display_name:l}});le(`/project/${r.project.id}`)}catch(r){E(r.message)}}}catch(n){ie.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${i(u("inviteInvalid"))}</h2>
          <p style="color:var(--text-muted)">${i(n.message)}</p>
          <button id="btn-go-home">${i(u("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-go-home").onclick=()=>le("/")}}async function Mt(s){ie.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>';let n;try{n=await L(`/api/projects/${encodeURIComponent(s)}`)}catch(o){ie.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${i(o.message)}</p>
          <button id="btn-back" class="primary">${i(u("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-back").onclick=()=>le("/");return}const e={project:n.project,me:n.me,files:n.files||[],members:n.members||[],invites:n.invites||[],latestBuild:n.latest_build||null,comments:n.comments||[],snapshots:n.snapshots||[],availableEngines:n.available_engines||[],filesContentMap:{},activeFileId:null,sidebarTab:"files",previewMode:"instant",syncStatus:"connecting",accessRevoked:!1,isCompiling:!1,onlinePeers:[],cursor:{line:1,col:1},wordCount:0,diagCollapsed:!0,diagShowRaw:!1,zenMode:!1,tbRows:3,tbCols:3,pdfCacheBust:Date.now()};await Promise.all(e.files.filter(o=>!o.is_binary).map(async o=>{try{const p=await L(`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(o.id)}`);typeof p.content=="string"&&(e.filesContentMap[o.path]=p.content)}catch{}}));const l=e.files.find(o=>o.path===e.project.main_file)||e.files.find(o=>!o.is_binary)||e.files[0];e.activeFileId=l?l.id:null,ie.innerHTML=`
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
            ${e.availableEngines.map(o=>`<option value="${i(o.id)}" ${o.id===e.project.compiler?"selected":""} ${o.available?"":"disabled"}>${i(o.name)}${o.available?"":" (N/A)"}</option>`).join("")}
          </select>
          <button id="btn-compile" class="primary sm">▶ ${i(u("compile"))}</button>
          <button id="btn-theme" class="ghost sm" title="Theme">◐</button>
          <button id="btn-lang" class="ghost sm">${Ee().toUpperCase()}</button>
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
                <button class="ghost sm" id="fmt-cite" title="Insert Citation">cite</button>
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
              <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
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
  `;let r=null,f=null,k=0,c=null,w=!1;function g(o){return e.accessRevoked||!r||r.readyState!==WebSocket.OPEN?!1:(r.send(JSON.stringify(o)),!0)}function v(){const o=document.getElementById("sync-badge");if(!o)return;e.syncStatus==="revoked"?(o.className="badge red",o.innerHTML=`<span class="dot"></span> ${i(u("revoked"))}`):e.syncStatus==="offline"?(o.className="badge amber",o.innerHTML=`<span class="dot"></span> ${i(u("offline"))}`):e.syncStatus==="syncing"?(o.className="badge amber",o.innerHTML=`<span class="dot"></span> ${i(u("syncing"))}`):e.syncStatus==="synced"?(o.className="badge accent",o.innerHTML=`<span class="dot"></span> ${i(u("synced"))} · #${e.project.revision}`):(o.className="badge",o.innerHTML=`<span class="dot"></span> ${i(u("connecting"))}`);const p=document.getElementById("sb-rev");p&&(p.textContent=`${u("rev")} #${e.project.revision}`)}function I(){if(w||e.accessRevoked||r&&(r.readyState===WebSocket.OPEN||r.readyState===WebSocket.CONNECTING))return;const p=`${window.location.protocol==="https:"?"wss:":"ws:"}//${window.location.host}/ws/projects/${encodeURIComponent(s)}`;r=new WebSocket(p),r.onopen=()=>{k=0,e.syncStatus=c!=null&&c.hasPendingEdits()?"syncing":"synced",v(),c&&c.requestServerSync()},r.onmessage=async m=>{let a;try{a=JSON.parse(m.data)}catch{return}switch(a.type){case"welcome":typeof a.revision=="number"&&(e.project.revision=a.revision),a.last_good_revision!==void 0&&(e.project.last_good_revision=a.last_good_revision),v(),S();break;case"presence":e.onlinePeers=a.peers||[],fe();break;case"sync_state":typeof a.revision=="number"&&(e.project.revision=a.revision),c&&c.fileId===a.file_id&&c.handleServerSyncState(a.update_b64,a.server_sv_b64),v();break;case"ack":typeof a.revision=="number"&&(e.project.revision=a.revision),c&&c.fileId===a.file_id&&c.handleAck(a.client_msg_id),v(),S();break;case"doc_update":if(typeof a.revision=="number"&&(e.project.revision=a.revision),c&&c.fileId===a.file_id)c.handleRemoteUpdate(a.update_b64);else{const t=e.files.find(d=>d.id===a.file_id);t&&!t.is_binary&&L(`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(t.id)}`).then(d=>{typeof d.content=="string"&&(e.filesContentMap[t.path]=d.content,U())}).catch(()=>{})}v(),S();break;case"awareness_update":c&&c.fileId===a.file_id&&c.handleRemoteAwareness(a.update_b64);break;case"awareness_remove":c&&c.fileId===a.file_id&&c.handleRemoveAwareness(a.client_ids);break;case"file_changed":case"files_uploaded":case"project_restored":await K(a.type==="project_restored"),a.type==="project_restored"&&E(`Restored snapshot by ${a.restored_by||"teammate"}`);break;case"project_updated":if(a.project){e.project=a.project;const t=document.getElementById("proj-title");t&&document.activeElement!==t&&(t.value=e.project.title);const d=document.getElementById("sb-main");d&&(d.textContent=`Main: ${e.project.main_file}`),O(),U()}break;case"build_started":e.isCompiling=!0,e.latestBuild=a.build,ee();break;case"build_finished":e.isCompiling=!1,e.latestBuild=a.build,a.project&&(e.project=a.project),e.pdfCacheBust=Date.now(),ee(),Y(a.build.status==="failed"),S(),e.previewMode==="pdf"&&_();break;case"comment_added":a.comment&&!e.comments.some(t=>t.id===a.comment.id)&&(e.comments.unshift(a.comment),te(),e.sidebarTab==="comments"&&O());break;case"comment_updated":a.comment&&(e.comments=e.comments.map(t=>t.id===a.comment.id?a.comment:t),te(),e.sidebarTab==="comments"&&O());break;case"comment_deleted":e.comments=e.comments.filter(t=>t.id!==a.comment_id),te(),e.sidebarTab==="comments"&&O();break;case"snapshot_created":a.snapshot&&!e.snapshots.some(t=>t.id===a.snapshot.id)&&e.snapshots.unshift(a.snapshot);break;case"member_joined":a.member&&!e.members.some(t=>t.id===a.member.id)&&(e.members.push(a.member),E(`${a.member.display_name} joined the project`));break;case"member_revoked":e.members=e.members.map(t=>t.id===a.member_id?{...t,revoked_at:new Date().toISOString()}:t);break;case"revoked":C();break}},r.onclose=m=>{if(w)return;if(c==null||c.handleDisconnected(),m.code===4003||e.accessRevoked){C();return}e.syncStatus="offline",v();const a=Math.min(1e3*Math.pow(1.6,k++),8e3);f=setTimeout(I,a)}}function C(){e.accessRevoked=!0,e.syncStatus="revoked",f&&clearTimeout(f),v();const o=document.getElementById("revoked-banner");o&&(o.style.display="flex")}const T=()=>{e.accessRevoked||I()},N=()=>{e.accessRevoked||(e.syncStatus="offline",v())};window.addEventListener("online",T),window.addEventListener("offline",N),$e=()=>{w=!0,f&&clearTimeout(f),window.removeEventListener("online",T),window.removeEventListener("offline",N),c&&(c.destroy(),c=null),r&&(r.onclose=null,r.close(),r=null)};function X(){const{outline:o,labels:p}=Ct(e.filesContentMap),{entries:m}=ke(e.filesContentMap),a=e.files.filter(d=>d.path.toLowerCase().endsWith(".tex")).map(d=>d.path),t=e.files.filter(d=>/\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(d.path)).map(d=>d.path);return{outline:o,labels:p,citations:m,texFiles:a,imageFiles:t}}function Z(o,p=null){const m=e.files.find(b=>b.id===o);if(!m)return;if(e.activeFileId===o&&c&&!m.is_binary){p&&c.jumpToLine(p);return}c&&(c.destroy(),c=null),e.activeFileId=o;const t=document.getElementById("editor-mount"),d=document.getElementById("active-file-label");if(d&&(d.textContent=m.path),O(),m.is_binary){const b=`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(m.id)}/raw`,y=m.mime_type.startsWith("image/");t.innerHTML=`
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
\\end{figure}`;(B=navigator.clipboard)==null||B.writeText(P),E("Copied \\includegraphics figure snippet!")};return}c=new xt({mountEl:t,projectId:s,member:e.me,fileId:m.id,filePath:m.path,sendWs:g,getProjectMeta:X,onTextChange:b=>{e.filesContentMap[m.path]=b,e.wordCount=$t(b);const y=document.getElementById("sb-words");y&&(y.textContent=`${e.wordCount} ${u("words")}`),U(),(e.sidebarTab==="outline"||e.sidebarTab==="bibtex")&&de()},onCursorChange:b=>{e.cursor=b;const y=document.getElementById("sb-pos");y&&(y.textContent=`Ln ${b.line}, Col ${b.col}`)},onSyncStateChange:b=>{e.accessRevoked||(e.syncStatus=b,v())},onCompileShortcut:()=>V(),onCommandPaletteShortcut:()=>j()}),p&&setTimeout(()=>c==null?void 0:c.jumpToLine(p),80)}function A(o,p=null){const m=e.files.find(a=>a.path===o);m&&Z(m.id,p)}async function K(o=!1){try{const p=await L(`/api/projects/${encodeURIComponent(s)}`);e.project=p.project,e.files=p.files||[];const m={};if(await Promise.all(e.files.filter(a=>!a.is_binary).map(async a=>{if(!o&&c&&c.fileId===a.id){m[a.path]=c.getText();return}const t=await L(`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(a.id)}`);typeof t.content=="string"&&(m[a.path]=t.content)})),e.filesContentMap=m,o||!e.files.some(a=>a.id===e.activeFileId)){c&&(c.destroy(),c=null);const a=e.files.find(t=>t.path===e.project.main_file)||e.files[0];a&&Z(a.id)}else O();U(),v()}catch{}}let q=null;function U(){e.previewMode==="instant"&&(clearTimeout(q),q=setTimeout(()=>{_()},65))}function S(){const o=document.getElementById("preview-meta"),p=document.getElementById("preview-banner-slot");if(!o||!p)return;const m=e.latestBuild,a=e.project.last_good_revision,t=e.project.revision;let d=[];a!=null&&d.push(`<span class="badge accent">PDF rev #${a}</span>`),m&&m.duration_ms!=null&&d.push(`<span class="badge">${i(m.engine)} · ${m.duration_ms}ms</span>`),o.innerHTML=d.join("");let b="";if(m&&m.status==="failed"){const B=(m.diagnostics||[]).filter(R=>R.severity==="error").length;b=`
        <div class="preview-banner red">
          <span>✕ ${i(u("failedPdfBanner"))} (build rev #${m.source_revision}, ${B} error${B===1?"":"s"}${a!=null?` · showing rev #${a}`:""})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `}else a!=null&&t>a&&(b=`
        <div class="preview-banner amber">
          <span>⚠ ${i(u("stalePdfBanner"))} (PDF #${a} → Doc #${t})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `);p.innerHTML=b;const y=document.getElementById("btn-show-errors");y&&(y.onclick=()=>{e.diagCollapsed=!1,Y(!0)});const P=document.getElementById("btn-banner-recompile");P&&(P.onclick=()=>V())}function _(){const o=document.getElementById("preview-body");if(!o)return;if(e.previewMode==="instant"){const m=o.querySelector(".preview-scroll"),a=m?m.scrollTop:0,t=Et({mainFile:e.project.main_file,filesContentMap:e.filesContentMap,fileEntries:e.files,projectId:s});o.innerHTML=`<div class="preview-scroll">${t}</div>`;const d=o.querySelector(".preview-scroll");d&&(d.scrollTop=a,d.onclick=b=>{const y=b.target.closest("[data-src-line]");if(!y)return;const P=y.getAttribute("data-src-file"),B=Number(y.getAttribute("data-src-line"));P&&B&&A(P,B)});return}if(!e.project.last_good_build_id){o.innerHTML=`
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${i(u("noPdfYet"))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${i(u("compile"))}</button>
        </div>
      `,document.getElementById("btn-empty-compile").onclick=()=>V();return}const p=`/api/projects/${encodeURIComponent(s)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}&t=${e.pdfCacheBust}`;o.innerHTML=`<iframe class="pdf-frame" src="${p}" title="Compiled PDF"></iframe>`}function ee(){const o=document.getElementById("btn-compile");o&&(o.disabled=e.isCompiling||e.accessRevoked,o.textContent=e.isCompiling?`⏳ ${u("compiling")}`:`▶ ${u("compile")}`)}async function V(){var o,p,m;if(!(e.isCompiling||e.accessRevoked)){e.isCompiling=!0,ee();try{c&&c.hasPendingEdits()&&await c.waitForPersisted(5e3);const a=((o=document.getElementById("engine-select"))==null?void 0:o.value)||e.project.compiler,t=await L(`/api/projects/${encodeURIComponent(s)}/builds`,{method:"POST",body:{engine:a}});e.latestBuild=t.build,t.project&&(e.project=t.project),e.pdfCacheBust=Date.now(),t.build.status==="succeeded"?(e.previewMode="pdf",(p=document.getElementById("mode-instant"))==null||p.classList.remove("active"),(m=document.getElementById("mode-pdf"))==null||m.classList.add("active"),E(`PDF compiled in ${t.build.duration_ms}ms (${t.build.engine})`)):E("Build failed — check diagnostics below"),Y(t.build.status==="failed"),S(),_()}catch(a){E(a.message)}finally{e.isCompiling=!1,ee()}}}function Y(o=!1){var P,B;o&&(e.diagCollapsed=!1);const p=document.getElementById("diag-drawer"),m=document.getElementById("diag-header"),a=document.getElementById("diag-body");if(!p||!m||!a)return;const t=((P=e.latestBuild)==null?void 0:P.diagnostics)||[],d=t.filter(R=>R.severity==="error").length,b=t.filter(R=>R.severity==="warning").length;p.classList.toggle("collapsed",e.diagCollapsed),m.innerHTML=`
      <div style="display:flex;align-items:center;gap:8px">
        <span>${e.diagCollapsed?"▸":"▾"} ${i(u("diagnostics"))}</span>
        ${d?`<span class="badge red">${d} errors</span>`:""}
        ${b?`<span class="badge amber">${b} warnings</span>`:""}
        ${!d&&!b&&e.latestBuild?'<span class="badge accent">✓ Clean</span>':""}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${e.diagShowRaw?u("diagnostics"):u("rawLog")}</button>
      </div>
    `,m.onclick=R=>{R.target.closest("#btn-toggle-raw-log")||(e.diagCollapsed=!e.diagCollapsed,Y())};const y=document.getElementById("btn-toggle-raw-log");if(y&&(y.onclick=R=>{R.stopPropagation(),e.diagShowRaw=!e.diagShowRaw,e.diagCollapsed=!1,Y()}),e.diagCollapsed){a.style.display="none";return}if(a.style.display="block",e.diagShowRaw){a.innerHTML=`<pre class="raw-log-pre">${i(((B=e.latestBuild)==null?void 0:B.log_text)||"No build log yet.")}</pre>`;return}if(t.length===0){a.innerHTML=`<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${i(u("noErrors"))}</div>`;return}a.innerHTML=`
      <div class="diag-list">
        ${t.map((R,se)=>`
          <div class="diag-row ${i(R.severity)}" data-diag-idx="${se}">
            <span class="badge ${R.severity==="error"?"red":"amber"}" style="flex-shrink:0">${i(R.file)}${R.line?`:${R.line}`:""}</span>
            <div style="min-width:0">
              <div>${i(R.message)}</div>
              ${R.context?`<code style="font-size:11px;color:var(--text-muted)">${i(R.context)}</code>`:""}
            </div>
          </div>
        `).join("")}
      </div>
    `,a.querySelectorAll(".diag-row").forEach(R=>{R.onclick=()=>{const se=t[Number(R.dataset.diagIdx)];se&&A(se.file,se.line||1)}})}let re=null;function de(){clearTimeout(re),re=setTimeout(O,250)}function te(){const o=e.comments.filter(m=>!m.resolved).length,p=document.getElementById("comments-badge");p&&(p.style.display=o>0?"grid":"none",p.textContent=String(o))}function O(){var m;const o=document.getElementById("sidebar-header"),p=document.getElementById("sidebar-content");if(!(!o||!p)){if(document.querySelectorAll(".rail-btn").forEach(a=>{a.classList.toggle("active",a.dataset.tab===e.sidebarTab)}),e.sidebarTab==="files"){o.innerHTML=`
        <span>${i(u("tabFiles"))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${i(u("newFile"))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${i(u("uploadFile"))}">↑</button>
        </div>
      `,document.getElementById("btn-new-file").onclick=async()=>{const d=prompt("New file path (e.g. sections/results.tex or refs.bib):");if(!(!d||!d.trim()))try{const b=await L(`/api/projects/${encodeURIComponent(s)}/files`,{method:"POST",body:{path:d.trim(),content:""}});await K(),Z(b.file.id)}catch(b){E(b.message)}},document.getElementById("btn-upload-file").onclick=()=>{document.getElementById("hidden-file-upload").click()};const a=new Map;for(const d of e.files){const b=d.path.lastIndexOf("/"),y=b>=0?d.path.slice(0,b):"";a.has(y)||a.set(y,[]),a.get(y).push(d)}let t="";for(const[d,b]of a.entries()){d&&(t+=`<div class="folder-label">📂 ${i(d)}/</div>`);for(const y of b){const P=y.path===e.project.main_file,B=y.id===e.activeFileId,R=d?y.path.slice(d.length+1):y.path,se=y.is_binary?"🖼":y.path.endsWith(".bib")?"📚":"📄";t+=`
            <div class="file-item ${B?"active":""}" data-file-id="${i(y.id)}" style="${d?"padding-left:18px":""}">
              <div class="file-item-left">
                <span>${se}</span>
                <span class="file-name" title="${i(y.path)}">${i(R)}</span>
                ${P?`<span class="badge accent" style="font-size:9.5px;padding:0 5px">${i(u("mainBadge"))}</span>`:""}
              </div>
              <div class="file-item-actions">
                ${e.me.role==="owner"&&!y.is_binary&&y.path.endsWith(".tex")&&!P?`<button class="icon-mini btn-set-main" data-path="${i(y.path)}" title="${i(u("setMainFile"))}">★</button>`:""}
                <button class="icon-mini btn-rename-file" data-id="${i(y.id)}" data-path="${i(y.path)}" title="${i(u("rename"))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${i(y.id)}" data-path="${i(y.path)}" title="${i(u("deleteBtn"))}">×</button>
              </div>
            </div>
          `}}p.innerHTML=t,p.querySelectorAll(".file-item").forEach(d=>{d.onclick=b=>{b.target.closest("button")||Z(d.dataset.fileId)}}),p.querySelectorAll(".btn-set-main").forEach(d=>{d.onclick=async b=>{b.stopPropagation();try{const y=await L(`/api/projects/${encodeURIComponent(s)}`,{method:"PATCH",body:{main_file:d.dataset.path}});e.project=y.project,document.getElementById("sb-main").textContent=`Main: ${e.project.main_file}`,O(),U(),E(`Main file set to ${d.dataset.path}`)}catch(y){E(y.message)}}}),p.querySelectorAll(".btn-rename-file").forEach(d=>{d.onclick=async b=>{b.stopPropagation();const y=prompt("Rename file to:",d.dataset.path);if(!(!y||y.trim()===d.dataset.path))try{await L(`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(d.dataset.id)}`,{method:"PATCH",body:{new_path:y.trim()}}),await K()}catch(P){E(P.message)}}}),p.querySelectorAll(".btn-del-file").forEach(d=>{d.onclick=async b=>{if(b.stopPropagation(),!!confirm(`Delete ${d.dataset.path}?`))try{await L(`/api/projects/${encodeURIComponent(s)}/files/${encodeURIComponent(d.dataset.id)}`,{method:"DELETE"}),await K()}catch(y){E(y.message)}}});return}if(e.sidebarTab==="outline"){const{outline:a}=X();o.innerHTML=`<span>${i(u("tabOutline"))}</span><span class="badge">${a.length}</span>`,p.innerHTML=a.length===0?'<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>':a.map((t,d)=>`
              <div class="outline-item outline-l${t.level}" data-idx="${d}" title="${i(t.file)}:${t.line}">
                ${i(t.title)}
              </div>
            `).join(""),p.querySelectorAll(".outline-item").forEach(t=>{t.onclick=()=>{const d=a[Number(t.dataset.idx)];d&&A(d.file,d.line)}});return}if(e.sidebarTab==="bibtex"){const{entries:a}=ke(e.filesContentMap);o.innerHTML=`
        <span>${i(u("tabBibtex"))}</span>
        <button id="btn-add-bib" class="sm">+ Add</button>
      `,document.getElementById("btn-add-bib").onclick=()=>h(),p.innerHTML=`
        <input type="text" id="bib-filter" placeholder="Filter citations…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;const t=(d="")=>{const b=d.toLowerCase(),y=a.filter(B=>!b||B.key.toLowerCase().includes(b)||B.title.toLowerCase().includes(b)||B.author.toLowerCase().includes(b)),P=document.getElementById("bib-list");P&&(P.innerHTML=y.length===0?'<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>':y.map(B=>`
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${i(B.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${i(B.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${i(B.title||"(Untitled)")}</div>
                <div style="font-size:11px;color:var(--text-muted)">${i(B.author)} ${B.year?`(${i(B.year)})`:""}</div>
              </div>
            `).join(""),P.querySelectorAll(".btn-cite-insert").forEach(B=>{B.onclick=()=>c==null?void 0:c.insertText(`\\cite{${B.dataset.key}}`)}))};t(),document.getElementById("bib-filter").oninput=d=>t(d.target.value);return}if(e.sidebarTab==="symbols"){o.innerHTML=`<span>${i(u("tabSymbols"))}</span>`;const a=Tt.map(t=>`
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${i(t.name)}</div>
          <div class="symbol-grid">
            ${t.items.map(([d,b])=>`<button class="symbol-btn" data-tex="${i(b)}" title="${i(b)}">${i(d)}</button>`).join("")}
          </div>
        `).join("");p.innerHTML=a+Bt(e.tbRows,e.tbCols),p.querySelectorAll(".symbol-btn").forEach(t=>{t.onclick=()=>c==null?void 0:c.insertText(t.dataset.tex)}),document.getElementById("tb-resize").onclick=()=>{e.tbRows=Math.max(2,Math.min(8,Number(document.getElementById("tb-rows").value)||3)),e.tbCols=Math.max(2,Math.min(6,Number(document.getElementById("tb-cols").value)||3)),O()},document.getElementById("tb-insert").onclick=()=>{const t={};p.querySelectorAll(".tb-cell").forEach(b=>{t[`${b.dataset.r}:${b.dataset.c}`]=b.value});const d=St(e.tbRows,e.tbCols,t);c==null||c.insertText(d),E("Inserted booktabs table!")};return}if(e.sidebarTab==="comments"){o.innerHTML=`<span>${i(u("tabComments"))}</span><span class="badge">${e.comments.length}</span>`;const a=((m=e.files.find(t=>t.id===e.activeFileId))==null?void 0:m.path)||e.project.main_file;p.innerHTML=`
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${i(a)}:${e.cursor.line}</code></div>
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
      `,document.getElementById("comment-form").onsubmit=async t=>{t.preventDefault();const d=document.getElementById("comment-input").value.trim();if(d)try{const b=await L(`/api/projects/${encodeURIComponent(s)}/comments`,{method:"POST",body:{file_path:a,line_number:c?c.getCurrentLine():e.cursor.line,body:d}});e.comments.some(y=>y.id===b.comment.id)||e.comments.unshift(b.comment),te(),O()}catch(b){E(b.message)}},p.querySelectorAll(".btn-jump-comment").forEach(t=>{t.onclick=()=>A(t.dataset.file,Number(t.dataset.line))}),p.querySelectorAll(".btn-resolve-comment").forEach(t=>{t.onclick=async()=>{try{const d=await L(`/api/projects/${encodeURIComponent(s)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:"PATCH",body:{resolved:t.dataset.next==="true"}});e.comments=e.comments.map(b=>b.id===d.comment.id?d.comment:b),te(),O()}catch(d){E(d.message)}}}),p.querySelectorAll(".btn-del-comment").forEach(t=>{t.onclick=async()=>{try{await L(`/api/projects/${encodeURIComponent(s)}/comments/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),e.comments=e.comments.filter(d=>d.id!==t.dataset.id),te(),O()}catch(d){E(d.message)}}})}}}function fe(){const o=document.getElementById("avatar-stack");if(!o)return;const p=new Map;for(const m of e.onlinePeers)p.set(m.member_id,m);o.innerHTML=Array.from(p.values()).map(m=>{var d;const a=(m.display_name||"?").split(/\s+/).map(b=>b[0]).join("").slice(0,2).toUpperCase(),t=((d=e.files.find(b=>b.id===m.active_file_id))==null?void 0:d.path)||"";return`<div class="avatar-pill" data-file-id="${i(m.active_file_id||"")}" style="background:${i(m.color)}" title="${i(m.display_name)}${t?` — editing ${i(t)}`:""}">${i(a)}</div>`}).join(""),o.querySelectorAll(".avatar-pill").forEach(m=>{m.onclick=()=>{m.dataset.fileId&&Z(m.dataset.fileId)}})}function ae(){const o=document.getElementById("modal-root");o&&(o.innerHTML="")}function F(o,p,m=!1){const a=document.getElementById("modal-root");a.innerHTML=`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${m?"wide":""}">
          <div class="modal-header">
            <span>${i(o)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${p}</div>
        </div>
      </div>
    `,document.getElementById("modal-close").onclick=ae,document.getElementById("modal-backdrop").onclick=t=>{t.target.id==="modal-backdrop"&&ae()}}async function x(){try{const t=await L(`/api/projects/${encodeURIComponent(s)}/members`);if(e.members=t.members||[],e.me.role==="owner"){const d=await L(`/api/projects/${encodeURIComponent(s)}/invites`);e.invites=d.invites||[]}}catch(t){E(t.message);return}const o=e.me.role==="owner",p=e.members.map(t=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${i(t.color)}">${i((t.display_name||"?")[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${i(t.display_name)} ${t.id===e.me.id?"(You)":""}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${i(t.role)} ${t.revoked_at?"· Revoked":""}</div>
          </div>
        </div>
        ${o&&t.role!=="owner"&&!t.revoked_at?`<button class="danger sm btn-revoke-member" data-id="${i(t.id)}">${i(u("revoke"))}</button>`:t.revoked_at?'<span class="badge red">Revoked</span>':`<span class="badge accent">${i(t.role)}</span>`}
      </div>
    `).join(""),m=o?`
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
    `:"";F(u("share"),`
      ${m}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${i(u("members"))} (${e.members.filter(t=>!t.revoked_at).length})</strong>
        ${p}
      </div>
    `);const a=document.getElementById("invite-create-form");a&&(a.onsubmit=async t=>{t.preventDefault();const d=document.getElementById("inv-label").value.trim(),b=Number(document.getElementById("inv-exp").value),y=document.getElementById("inv-max").value.trim(),P=y?Number(y):null;try{const B=await L(`/api/projects/${encodeURIComponent(s)}/invites`,{method:"POST",body:{label:d,expires_in_seconds:b,max_uses:P}}),R=`${window.location.origin}${B.invite_path}`,se=document.getElementById("new-invite-link-box");se.innerHTML=`
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${i(R)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${i(u("copyLink"))}</button>
            </div>
          `,document.getElementById("btn-copy-inv").onclick=()=>{var Ie;(Ie=navigator.clipboard)==null||Ie.writeText(R),E(u("copied"))}}catch(B){E(B.message)}}),document.querySelectorAll(".btn-revoke-invite").forEach(t=>{t.onclick=async()=>{try{await L(`/api/projects/${encodeURIComponent(s)}/invites/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),E("Invite link deactivated"),x()}catch(d){E(d.message)}}}),document.querySelectorAll(".btn-revoke-member").forEach(t=>{t.onclick=async()=>{if(confirm("Revoke this member immediately? Their live connection will close."))try{await L(`/api/projects/${encodeURIComponent(s)}/members/${encodeURIComponent(t.dataset.id)}`,{method:"DELETE"}),E("Member revoked & disconnected"),x()}catch(d){E(d.message)}}})}async function M(){try{const o=await L(`/api/projects/${encodeURIComponent(s)}/snapshots`);e.snapshots=o.snapshots||[]}catch(o){E(o.message);return}F(`${u("history")} & Diff`,`
      <form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${i(u("snapshotLabelPlaceholder"))}" style="flex:1" />
        <button type="submit" class="primary sm">${i(u("createSnapshot"))}</button>
      </form>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:14px;min-height:320px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${e.snapshots.map(o=>`
            <div class="bib-card snap-item" data-id="${i(o.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${i(o.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${o.revision} · ${i(o.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(o.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button class="sm btn-snap-diff" data-id="${i(o.id)}">Diff</button>
                <button class="sm danger btn-snap-restore" data-id="${i(o.id)}">${i(u("restore"))}</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div id="snap-diff-pane" style="overflow-y:auto;max-height:56vh;display:flex;flex-direction:column;gap:10px">
          <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace.</p>
        </div>
      </div>
    `,!0),document.getElementById("snap-create-form").onsubmit=async o=>{o.preventDefault();const p=document.getElementById("snap-label").value.trim();try{await L(`/api/projects/${encodeURIComponent(s)}/snapshots`,{method:"POST",body:{label:p}}),E("Snapshot saved!"),M()}catch(m){E(m.message)}},document.querySelectorAll(".btn-snap-diff").forEach(o=>{o.onclick=async()=>{const p=document.getElementById("snap-diff-pane");p.innerHTML='<p style="color:var(--text-muted)">Computing diff…</p>';try{const m=await L(`/api/projects/${encodeURIComponent(s)}/snapshots/${encodeURIComponent(o.dataset.id)}/diff`);if(!m.files||m.files.length===0){p.innerHTML=`<div class="badge accent">${i(u("noChanges"))}</div>`;return}p.innerHTML=m.files.map(a=>`
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${i(a.path)} (${i(a.status)})</span>
                <span><span style="color:var(--accent)">+${a.additions}</span> <span style="color:var(--red)">-${a.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${a.lines.map(t=>`
                  <div class="diff-line ${i(t.tag)}">
                    <span style="color:var(--text-dim)">${t.old_line??""}</span>
                    <span style="color:var(--text-dim)">${t.new_line??""}</span>
                    <span>${t.tag==="insert"?"+":t.tag==="delete"?"-":" "}</span>
                    <span>${i(t.text)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}catch(m){p.innerHTML=`<p style="color:var(--red)">${i(m.message)}</p>`}}}),document.querySelectorAll(".btn-snap-restore").forEach(o=>{o.onclick=async()=>{if(confirm("Restore all project files to this snapshot?"))try{await L(`/api/projects/${encodeURIComponent(s)}/snapshots/${encodeURIComponent(o.dataset.id)}/restore`,{method:"POST"}),ae(),await K(!0),E("Project restored to snapshot!")}catch(p){E(p.message)}}})}function h(){F(u("addBibEntry"),`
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
    `),document.getElementById("bib-add-form").onsubmit=async o=>{o.preventDefault();const p=jt({type:document.getElementById("bib-type").value,key:document.getElementById("bib-key").value.trim(),author:document.getElementById("bib-author").value.trim(),title:document.getElementById("bib-title").value.trim(),venue:document.getElementById("bib-venue").value.trim(),year:document.getElementById("bib-year").value.trim()}),m=e.files.find(d=>d.path.toLowerCase().endsWith(".bib")),a=m?m.path:"references.bib",t=e.filesContentMap[a]||"";try{await L(`/api/projects/${encodeURIComponent(s)}/files`,{method:"POST",body:{path:a,content:t+p}}),ae(),await K(),O(),E(`Added citation to ${a}`)}catch(d){E(d.message)}}}function j(){const{outline:o}=X(),p=[{label:"▶ Compile PDF",hint:"Ctrl+Enter",run:()=>V()},{label:"👥 Share & Team Invites",hint:"Modal",run:()=>x()},{label:"🕘 Version History & Diff",hint:"Modal",run:()=>M()},{label:"⛶ Toggle Zen Mode",hint:"View",run:()=>H()},{label:"◐ Switch Theme",hint:oe,run:()=>Ce()},...e.files.map(t=>({label:`📄 Open ${t.path}`,hint:"File",run:()=>Z(t.id)})),...o.map(t=>({label:`§ ${t.title}`,hint:`${t.file}:${t.line}`,run:()=>A(t.file,t.line)}))];F(u("commandPalette"),`
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" autofocus style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `);const m=(t="")=>{const d=t.toLowerCase(),b=p.filter(P=>!d||P.label.toLowerCase().includes(d)||P.hint.toLowerCase().includes(d)),y=document.getElementById("cmd-list");y.innerHTML=b.slice(0,24).map((P,B)=>`<div class="cmd-item" data-idx="${B}"><span>${i(P.label)}</span><span class="badge">${i(P.hint)}</span></div>`).join(""),y.querySelectorAll(".cmd-item").forEach(P=>{P.onclick=()=>{var B;ae(),(B=b[Number(P.dataset.idx)])==null||B.run()}})};m();const a=document.getElementById("cmd-input");a.oninput=t=>m(t.target.value),a.onkeydown=t=>{var d;t.key==="Escape"&&ae(),t.key==="Enter"&&((d=document.querySelector("#cmd-list .cmd-item"))==null||d.click())}}function H(){var o;e.zenMode=!e.zenMode,(o=document.getElementById("ide-body"))==null||o.classList.toggle("zen",e.zenMode)}document.getElementById("btn-back-dash").onclick=()=>le("/"),document.getElementById("btn-revoked-home").onclick=()=>le("/"),document.getElementById("btn-theme").onclick=Ce,document.getElementById("btn-lang").onclick=Le,document.getElementById("btn-share").onclick=x,document.getElementById("btn-history").onclick=M,document.getElementById("btn-compile").onclick=V,document.getElementById("btn-cmd-palette").onclick=j,document.getElementById("btn-zen").onclick=H,document.getElementById("btn-export-zip").onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(s)}/export.zip`},document.getElementById("btn-download-pdf").onclick=()=>{if(!e.project.last_good_build_id){E("Compile PDF first!");return}window.open(`/api/projects/${encodeURIComponent(s)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}`,"_blank")};const ne=document.getElementById("proj-title");e.me.role==="owner"&&(ne.onchange=async()=>{const o=ne.value.trim();if(o)try{const p=await L(`/api/projects/${encodeURIComponent(s)}`,{method:"PATCH",body:{title:o}});e.project=p.project}catch(p){E(p.message)}}),document.getElementById("engine-select").onchange=async o=>{if(e.me.role==="owner")try{const p=await L(`/api/projects/${encodeURIComponent(s)}`,{method:"PATCH",body:{compiler:o.target.value}});e.project=p.project}catch(p){E(p.message)}},document.querySelectorAll(".rail-btn").forEach(o=>{o.onclick=()=>{e.sidebarTab=o.dataset.tab,O()}}),document.getElementById("mode-instant").onclick=()=>{e.previewMode="instant",document.getElementById("mode-instant").classList.add("active"),document.getElementById("mode-pdf").classList.remove("active"),_()},document.getElementById("mode-pdf").onclick=()=>{e.previewMode="pdf",document.getElementById("mode-pdf").classList.add("active"),document.getElementById("mode-instant").classList.remove("active"),_()},document.getElementById("fmt-bold").onclick=()=>c==null?void 0:c.wrapSelection("\\textbf{","}"),document.getElementById("fmt-italic").onclick=()=>c==null?void 0:c.wrapSelection("\\textit{","}"),document.getElementById("fmt-math").onclick=()=>c==null?void 0:c.wrapSelection("$","$"),document.getElementById("fmt-eq").onclick=()=>c==null?void 0:c.insertText(`
\\begin{equation}
  E = mc^2
\\end{equation}
`),document.getElementById("fmt-cite").onclick=()=>{e.sidebarTab="bibtex",O()},document.getElementById("fmt-comment").onclick=()=>{e.sidebarTab="comments",O(),setTimeout(()=>{var o;return(o=document.getElementById("comment-input"))==null?void 0:o.focus()},40)};const ce=document.getElementById("hidden-file-upload");ce.onchange=async()=>{const o=Array.from(ce.files||[]);if(o.length===0)return;const p=prompt("Optional subfolder (leave blank for root, e.g. figures):","")||"",m=new FormData;p.trim()&&m.append("folder",p.trim());for(const a of o)m.append("file",a);try{await L(`/api/projects/${encodeURIComponent(s)}/files/upload`,{method:"POST",body:m}),await K(),E(`Uploaded ${o.length} file(s)`)}catch(a){E(a.message)}finally{ce.value=""}};const G=document.getElementById("splitter"),be=document.getElementById("workspace-split"),D=document.getElementById("editor-pane"),z=document.getElementById("preview-pane");G.onpointerdown=o=>{o.preventDefault(),G.classList.add("dragging");const p=a=>{const t=be.getBoundingClientRect(),d=Math.max(.22,Math.min(.78,(a.clientX-t.left)/t.width));D.style.flex=`0 0 ${d*100}%`,z.style.flex=`1 1 ${(1-d)*100}%`},m=()=>{G.classList.remove("dragging"),window.removeEventListener("pointermove",p),window.removeEventListener("pointerup",m)};window.addEventListener("pointermove",p),window.addEventListener("pointerup",m)},v(),te(),O(),Y(!1),S(),_(),I(),e.activeFileId&&Z(e.activeFileId)}xe();
