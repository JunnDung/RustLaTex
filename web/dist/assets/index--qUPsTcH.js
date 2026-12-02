import{S as Xe,H as Ze,t as ve,s as S,C as Ae,k as ze,b as Ue,l as Ke,h as Ge,c as Ve,d as Qe,e as Ye,r as Je,f as et,i as tt,g as nt,j as it,m as at,a as fe,n as ot,o as st,p as lt,q as rt,u as ct,v as dt,w as pt}from"./codemirror-D-JpkRvo.js";import{D as mt,A as ut,U as ft,I as ht,e as De,y as bt,a as gt,b as yt,c as qe,d as vt,f as $t,r as xt,m as wt}from"./collab-CccqoYn1.js";import{k as kt}from"./katex-Dc8nsIP1.js";(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const d of document.querySelectorAll('link[rel="modulepreload"]'))c(d);new MutationObserver(d=>{for(const f of d)if(f.type==="childList")for(const v of f.addedNodes)v.tagName==="LINK"&&v.rel==="modulepreload"&&c(v)}).observe(document,{childList:!0,subtree:!0});function e(d){const f={};return d.integrity&&(f.integrity=d.integrity),d.referrerPolicy&&(f.referrerPolicy=d.referrerPolicy),d.crossOrigin==="use-credentials"?f.credentials="include":d.crossOrigin==="anonymous"?f.credentials="omit":f.credentials="same-origin",f}function c(d){if(d.ep)return;d.ep=!0;const f=e(d);fetch(d.href,f)}})();const ke={en:{tagline:"Blazing-fast, lightweight, 100% open-source collaborative LaTeX IDE built in Rust.",mitBadge:"MIT Open Source · 100% Free",newProject:"New Project",importZip:"Import LaTeX ZIP",yourProjects:"Your Projects",noProjects:"No projects yet. Create one from a template or import a LaTeX ZIP archive.",templatesTitle:"Start from a Template",projectTitlePlaceholder:"Project title (e.g., NeurIPS 2026 Paper)",authorNamePlaceholder:"Your display name (e.g., Alex)",createBtn:"Create Project",uploadZipBtn:"Choose .zip Archive",openBtn:"Open",deleteBtn:"Delete",rev:"rev",filesCount:"files",owner:"Owner",editor:"Editor",viewer:"Viewer",readOnlyBadge:"Read-Only",backDashboard:"Projects",compile:"Compile PDF",compiling:"Compiling…",instantPreview:"Instant Preview",compiledPdf:"Compiled PDF",share:"Share & Team",history:"History",gitMcp:"Git & AI",exportZip:"Export ZIP",downloadPdf:"PDF",synced:"Synced",syncing:"Syncing…",offline:"Offline — saved locally",revoked:"Access revoked — local draft kept",connecting:"Connecting…",tabFiles:"Files",tabSearch:"Search",tabOutline:"Outline",tabBibtex:"BibTeX",tabSymbols:"Symbols",tabComments:"Comments",tabChat:"Team Chat",doiPlaceholder:"Paste DOI (10.xxxx/...) or arXiv ID (1706.03762)",fetchCite:"Fetch",formatBib:"Format .bib",chatPlaceholder:"Message your team (Enter to send)…",searchPlaceholder:"Search across all files…",replacePlaceholder:"Replace with…",replaceAllBtn:"Replace in File",newFile:"New File",uploadFile:"Upload",setMainFile:"Set as Main .tex",mainBadge:"MAIN",rename:"Rename",words:"words",diagnostics:"Build Diagnostics",rawLog:"Raw Log",noErrors:"No errors or warnings.",stalePdfBanner:"Document edited since last PDF build — recompile to update PDF.",failedPdfBanner:"Latest build failed — displaying last successful PDF.",noPdfYet:"Click Compile PDF (Ctrl+Enter) to generate a publication-ready PDF.",joinProject:"Join Project",inviteHeading:"You have been invited to collaborate",inviteExpired:"This invitation link has expired.",inviteRevoked:"This invitation link was deactivated by the project owner.",inviteInvalid:"Invalid invitation link.",createInvite:"Create Invite Link",copyLink:"Copy Link",copied:"Copied!",revoke:"Revoke",members:"Team Members",activeInvites:"Invite Links",createSnapshot:"Save Snapshot",snapshotLabelPlaceholder:"Snapshot label (e.g., Before reviewer edits)",restore:"Restore",diffAgainstCurrent:"Diff vs Current",noChanges:"No differences from current workspace.",addComment:"Add Review Comment",commentPlaceholder:"Write a review comment for the current line…",resolve:"Resolve",reopen:"Reopen",insertTable:"Insert Table",tableBuilder:"Visual Table Builder",addBibEntry:"Add BibTeX Entry",engine:"Engine",zenMode:"Zen Mode",commandPalette:"Quick Command (Ctrl+K)",autoCompile:"Auto",printPdf:"Print KaTeX PDF",revokedBanner:"Your access to this project was revoked by the owner. Your unsynced local edits remain safely stored in this browser."},vi:{tagline:"Trình soạn thảo LaTeX cộng tác siêu nhanh, siêu nhẹ, 100% mã nguồn mở và miễn phí bằng Rust.",mitBadge:"Mã nguồn mở MIT · Miễn phí 100%",newProject:"Tạo dự án mới",importZip:"Nhập tệp ZIP LaTeX",yourProjects:"Dự án của bạn",noProjects:"Chưa có dự án nào. Hãy tạo từ mẫu có sẵn hoặc nhập tệp ZIP LaTeX.",templatesTitle:"Bắt đầu từ Mẫu có sẵn",projectTitlePlaceholder:"Tên dự án (VD: Khóa luận tốt nghiệp 2026)",authorNamePlaceholder:"Tên hiển thị của bạn (VD: Minh)",createBtn:"Tạo dự án",uploadZipBtn:"Chọn tệp .zip",openBtn:"Mở",deleteBtn:"Xóa",rev:"phiên bản",filesCount:"tệp",owner:"Chủ sở hữu",editor:"Thành viên",viewer:"Chỉ xem",readOnlyBadge:"Chỉ xem",backDashboard:"Dự án",compile:"Biên dịch PDF",compiling:"Đang biên dịch…",instantPreview:"Xem trực tiếp",compiledPdf:"PDF đã biên dịch",share:"Chia sẻ & Nhóm",history:"Lịch sử",gitMcp:"Git & AI",exportZip:"Tải ZIP",downloadPdf:"PDF",synced:"Đã đồng bộ",syncing:"Đang lưu…",offline:"Ngoại tuyến — đã lưu cục bộ",revoked:"Đã bị thu hồi quyền — giữ bản cục bộ",connecting:"Đang kết nối…",tabFiles:"Tệp tin",tabSearch:"Tìm kiếm",tabOutline:"Mục lục",tabBibtex:"BibTeX",tabSymbols:"Ký hiệu",tabComments:"Góp ý",tabChat:"Trò chuyện",doiPlaceholder:"Dán DOI (10.xxxx/...) hoặc arXiv ID (1706.03762)",fetchCite:"Tra cứu",formatBib:"Chuẩn hóa .bib",chatPlaceholder:"Nhắn cho nhóm (Enter để gửi)…",searchPlaceholder:"Tìm trên toàn bộ dự án…",replacePlaceholder:"Thay thế bằng…",replaceAllBtn:"Thay trong tệp",newFile:"Tệp mới",uploadFile:"Tải lên",setMainFile:"Đặt làm tệp chính",mainBadge:"CHÍNH",rename:"Đổi tên",words:"từ",diagnostics:"Lỗi & Cảnh báo",rawLog:"Nhật ký gốc",noErrors:"Không có lỗi hay cảnh báo nào.",stalePdfBanner:"Tài liệu đã được sửa sau lần biên dịch PDF gần nhất — bấm Biên dịch lại.",failedPdfBanner:"Lần biên dịch mới nhất bị lỗi — đang giữ bản PDF thành công gần nhất.",noPdfYet:"Bấm Biên dịch PDF (Ctrl+Enter) để tạo tệp PDF hoàn chỉnh.",joinProject:"Tham gia dự án",inviteHeading:"Bạn được mời cộng tác trên dự án LaTeX",inviteExpired:"Liên kết mời này đã hết hạn.",inviteRevoked:"Liên kết mời này đã bị chủ dự án vô hiệu hóa.",inviteInvalid:"Liên kết mời không hợp lệ.",createInvite:"Tạo link mời",copyLink:"Chép link",copied:"Đã chép!",revoke:"Thu hồi",members:"Thành viên nhóm",activeInvites:"Liên kết mời",createSnapshot:"Lưu mốc phiên bản",snapshotLabelPlaceholder:"Tên mốc (VD: Trước khi sửa góp ý)",restore:"Khôi phục",diffAgainstCurrent:"So sánh với hiện tại",noChanges:"Không có thay đổi so với bản hiện tại.",addComment:"Thêm góp ý",commentPlaceholder:"Nhập góp ý cho dòng hiện tại…",resolve:"Xong",reopen:"Mở lại",insertTable:"Chèn bảng",tableBuilder:"Tạo bảng trực quan",addBibEntry:"Thêm trích dẫn BibTeX",engine:"Trình biên dịch",zenMode:"Chế độ tập trung",commandPalette:"Lệnh nhanh (Ctrl+K)",autoCompile:"Tự động",printPdf:"In PDF KaTeX",revokedBanner:"Quyền truy cập dự án của bạn đã bị chủ sở hữu thu hồi. Các thay đổi chưa đồng bộ vẫn được giữ an toàn trên trình duyệt này."}};let $e=localStorage.getItem("rustlatex.lang")||"en";ke[$e]||($e="en");function Pe(){return $e}function Ct(o){ke[o]&&($e=o,localStorage.setItem("rustlatex.lang",o))}function m(o){return ke[$e]&&ke[$e][o]||ke.en[o]||o}function Ce(o){let t="";for(let c=0;c<o.length;c+=32768)t+=String.fromCharCode.apply(null,o.subarray(c,c+32768));return btoa(t)}function Se(o){const t=atob(o),e=new Uint8Array(t.length);for(let c=0;c<t.length;c++)e[c]=t.charCodeAt(c);return e}const St=Xe.define({startState(){return{inMath:!1}},token(o,t){return o.peek()==="%"?(o.skipToEnd(),"comment"):o.match("$$")?(t.inMath=!t.inMath,"string"):o.peek()==="$"?(o.next(),t.inMath=!t.inMath,"string"):o.match(/\\(?:begin|end)\{[^}]*\}/)?"keyword":o.match(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?/)?"heading":o.match(/\\[a-zA-Z@]+\*?/)||o.match(/\\[^a-zA-Z\s]/)?t.inMath?"string":"tagName":o.peek()==="{"||o.peek()==="}"||o.peek()==="["||o.peek()==="]"?(o.next(),"bracket"):(o.next(),t.inMath?"string":null)}}),Tt=Ze.define([{tag:ve.comment,class:"tok-tex-comment"},{tag:ve.keyword,class:"tok-tex-env"},{tag:ve.heading,class:"tok-tex-section"},{tag:ve.tagName,class:"tok-tex-cmd"},{tag:ve.string,class:"tok-tex-math"},{tag:ve.bracket,class:"tok-tex-brace"}]),Et=[S("\\section{${Title}}\n\\label{sec:${label}}\n${}",{label:"\\section",detail:"Numbered section",type:"keyword"}),S("\\subsection{${Title}}\n${}",{label:"\\subsection",detail:"Numbered subsection",type:"keyword"}),S("\\subsubsection{${Title}}\n${}",{label:"\\subsubsection",detail:"Sub-subsection",type:"keyword"}),S(`\\begin{equation}
\\label{eq:\${label}}
  \${E = mc^2}
\\end{equation}`,{label:"\\begin{equation}",detail:"Numbered equation",type:"keyword"}),S("\\begin{align}\n  ${a} &= ${b} \\\\\n  ${c} &= ${d}\n\\end{align}",{label:"\\begin{align}",detail:"Aligned equations",type:"keyword"}),S(`\\begin{itemize}
  \\item \${First item}
  \\item \${Second item}
\\end{itemize}`,{label:"\\begin{itemize}",detail:"Bulleted list",type:"keyword"}),S(`\\begin{enumerate}
  \\item \${First item}
  \\item \${Second item}
\\end{enumerate}`,{label:"\\begin{enumerate}",detail:"Numbered list",type:"keyword"}),S(`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{\${image}}
\\caption{\${Caption}}
\\label{fig:\${label}}
\\end{figure}`,{label:"\\begin{figure}",detail:"Figure with caption",type:"keyword"}),S(`\\begin{table}[h]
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
\\end{table}`,{label:"\\begin{table}",detail:"Booktabs table",type:"keyword"}),S(`\\begin{abstract}
\${Summary text}
\\end{abstract}`,{label:"\\begin{abstract}",detail:"Abstract block",type:"keyword"}),S(`\\begin{verbatim}
\${code}
\\end{verbatim}`,{label:"\\begin{verbatim}",detail:"Code / verbatim",type:"keyword"}),S(`\\begin{quote}
\${Quoted text}
\\end{quote}`,{label:"\\begin{quote}",detail:"Block quote",type:"keyword"}),S("\\textbf{${text}}",{label:"\\textbf",detail:"Bold text",type:"function"}),S("\\textit{${text}}",{label:"\\textit",detail:"Italic text",type:"function"}),S("\\texttt{${code}}",{label:"\\texttt",detail:"Monospace text",type:"function"}),S("\\emph{${text}}",{label:"\\emph",detail:"Emphasized text",type:"function"}),S("\\underline{${text}}",{label:"\\underline",detail:"Underlined text",type:"function"}),S("\\href{${https://}}{${label}}",{label:"\\href",detail:"Hyperlink",type:"function"}),S("\\frac{${num}}{${den}}",{label:"\\frac",detail:"Fraction",type:"function"}),S("\\sqrt{${x}}",{label:"\\sqrt",detail:"Square root",type:"function"}),S("\\sum_{${i=1}}^{${n}} ${}",{label:"\\sum",detail:"Summation",type:"function"}),S("\\int_{${a}}^{${b}} ${} \\, dx",{label:"\\int",detail:"Integral",type:"function"}),S("\\lim_{${x \\to \\infty}} ${}",{label:"\\lim",detail:"Limit",type:"function"}),S("\\cite{${key}}",{label:"\\cite",detail:"Citation from .bib",type:"function"}),S("\\ref{${label}}",{label:"\\ref",detail:"Cross-reference",type:"function"}),S("\\eqref{${eq:label}}",{label:"\\eqref",detail:"Equation reference",type:"function"}),S("\\label{${key}}",{label:"\\label",detail:"Define anchor label",type:"function"}),S("\\input{${sections/file}}",{label:"\\input",detail:"Include .tex file",type:"function"}),S("\\includegraphics[width=0.8\\linewidth]{${file}}",{label:"\\includegraphics",detail:"Insert image",type:"function"}),S("\\usepackage{${package}}",{label:"\\usepackage",detail:"Import LaTeX package",type:"keyword"}),S("\\newcommand{\\${cmd}}[1]{${definition}}",{label:"\\newcommand",detail:"Custom macro",type:"keyword"}),S("\\alpha",{label:"\\alpha",detail:"α",type:"constant"}),S("\\beta",{label:"\\beta",detail:"β",type:"constant"}),S("\\gamma",{label:"\\gamma",detail:"γ",type:"constant"}),S("\\delta",{label:"\\delta",detail:"δ",type:"constant"}),S("\\epsilon",{label:"\\epsilon",detail:"ε",type:"constant"}),S("\\theta",{label:"\\theta",detail:"θ",type:"constant"}),S("\\lambda",{label:"\\lambda",detail:"λ",type:"constant"}),S("\\mu",{label:"\\mu",detail:"μ",type:"constant"}),S("\\pi",{label:"\\pi",detail:"π",type:"constant"}),S("\\sigma",{label:"\\sigma",detail:"σ",type:"constant"}),S("\\omega",{label:"\\omega",detail:"ω",type:"constant"}),S("\\infty",{label:"\\infty",detail:"∞",type:"constant"}),S("\\partial",{label:"\\partial",detail:"∂",type:"constant"}),S("\\nabla",{label:"\\nabla",detail:"∇",type:"constant"}),S("\\forall",{label:"\\forall",detail:"∀",type:"constant"}),S("\\exists",{label:"\\exists",detail:"∃",type:"constant"}),S("\\in",{label:"\\in",detail:"∈",type:"constant"}),S("\\subset",{label:"\\subset",detail:"⊂",type:"constant"}),S("\\leq",{label:"\\leq",detail:"≤",type:"constant"}),S("\\geq",{label:"\\geq",detail:"≥",type:"constant"}),S("\\neq",{label:"\\neq",detail:"≠",type:"constant"}),S("\\approx",{label:"\\approx",detail:"≈",type:"constant"}),S("\\rightarrow",{label:"\\rightarrow",detail:"→",type:"constant"}),S("\\Rightarrow",{label:"\\Rightarrow",detail:"⇒",type:"constant"})];function It(o){return t=>{const e=o(),c=t.matchBefore(/\\cite(?:\[[^\]]*\])?\{[^}]*$/);if(c){const r=c.text.lastIndexOf(","),y=c.text.lastIndexOf("{"),w=Math.max(r,y)+1,T=c.from+w,I=e.citations.map(B=>({label:B.key,detail:`${B.author||""} (${B.year||""})`.trim(),info:B.title,type:"variable"}));if(I.length>0)return{from:T,options:I,validFor:/^[^,}]*$/}}const d=t.matchBefore(/\\(?:eq)?ref\{[^}]*$/);if(d){const r=d.from+d.text.lastIndexOf("{")+1,y=e.labels.map(w=>({label:w.key,detail:`${w.file}:${w.line}`,type:"variable"}));if(y.length>0)return{from:r,options:y,validFor:/^[^}]*$/}}const f=t.matchBefore(/\\(?:input|include)\{[^}]*$/);if(f){const r=f.from+f.text.lastIndexOf("{")+1,y=e.texFiles.map(w=>({label:w.replace(/\.tex$/i,""),detail:w,type:"text"}));if(y.length>0)return{from:r,options:y,validFor:/^[^}]*$/}}const v=t.matchBefore(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*$/);if(v){const r=v.from+v.text.lastIndexOf("{")+1,y=e.imageFiles.map(w=>({label:w,detail:"image asset",type:"text"}));if(y.length>0)return{from:r,options:y,validFor:/^[^}]*$/}}const $=t.matchBefore(/\\[a-zA-Z{}]*$/);return!$&&!t.explicit||$&&$.from===$.to&&!t.explicit?null:{from:$?$.from:t.pos,options:Et,validFor:/^\\[a-zA-Z{}]*$/}}}function Bt(o){return pt(t=>{const e=[],c=t.state.doc.toString(),d=c.split(`
`),f=o(),v=new Set(f.labels.map(B=>B.key)),$=new Set(f.citations.map(B=>B.key)),r=[];let y=0,w=0,T=!1,I=0;for(let B=0;B<d.length;B++){const N=d[B],ae=N.length,oe=Mt(N),W=oe>=0?N.slice(0,oe):N;if(T){(W.includes("\\end{verbatim}")||W.includes("\\end{lstlisting}"))&&(T=!1,r.length&&(r[r.length-1].env==="verbatim"||r[r.length-1].env==="lstlisting")&&r.pop()),I+=ae+1;continue}for(let F=0;F<W.length;F++){if(W[F]==="\\"){F++;continue}W[F]==="{"?(y++,w=I+F):W[F]==="}"&&(y===0?e.push({from:I+F,to:I+F+1,severity:"error",message:"Unexpected closing '}' without matching '{'"}):y--)}const V=/\\(begin|end)\{([^}]+)\}/g;let R;for(;(R=V.exec(W))!==null;){const F=R[1],H=R[2].trim(),A=I+R.index,z=A+R[0].length;if(F==="begin")(H==="verbatim"||H==="lstlisting")&&(T=!0),r.push({env:H,from:A,to:z});else if(r.length===0)e.push({from:A,to:z,severity:"error",message:`Unexpected \\end{${H}} without matching \\begin`});else{const J=r.pop();J.env!==H&&e.push({from:A,to:z,severity:"error",message:`\\end{${H}} does not match open \\begin{${J.env}}`})}}if(v.size>0){const F=/\\(?:eq)?ref\{([^}]+)\}/g;for(;(R=F.exec(W))!==null;){const H=R[1].trim();v.has(H)||e.push({from:I+R.index,to:I+R.index+R[0].length,severity:"warning",message:`Label '${H}' is not defined in this project`})}}if($.size>0){const F=/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g;for(;(R=F.exec(W))!==null;){const H=R[1].split(",").map(A=>A.trim()).filter(Boolean);for(const A of H)$.has(A)||e.push({from:I+R.index,to:I+R.index+R[0].length,severity:"warning",message:`Citation '${A}' not found in .bib files`})}}I+=ae+1}for(const B of r)e.push({from:B.from,to:B.to,severity:"error",message:`Unclosed environment \\begin{${B.env}}`});return y>0&&w<c.length&&e.push({from:w,to:Math.min(w+1,c.length),severity:"error",message:`Unclosed '{' (${y} remaining)`}),e},{delay:350})}function Mt(o){for(let t=0;t<o.length;t++)if(o[t]==="%"){let e=0,c=t-1;for(;c>=0&&o[c]==="\\";)e++,c--;if(e%2===0)return t}return-1}function _t(o){let t=o;const e=t.indexOf("\\begin{document}");e>=0&&(t=t.slice(e+16));const c=t.indexOf("\\end{document}");c>=0&&(t=t.slice(0,c)),t=t.replace(/(^|[^\\])%.*$/gm,"$1").replace(/\$\$[\s\S]*?\$\$/g," ").replace(/\$[^$]*\$/g," ").replace(/\\(?:label|ref|eqref|cite|bibliography|bibliographystyle|input|include|includegraphics|begin|end)(?:\[[^\]]*\])?\{[^}]*\}/g," ").replace(/\\[a-zA-Z@]+\*?/g," ").replace(/[{}[\]~\\]/g," ");const d=t.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);return d?d.length:0}class jt{constructor({mountEl:t,projectId:e,member:c,fileId:d,filePath:f,docEpoch:v=1,readOnly:$=!1,fontSize:r=13.5,wordWrap:y=!0,sendWs:w,getProjectMeta:T,onTextChange:I,onCursorChange:B,onMathAtCursor:N,onSyncStateChange:ae,onCompileShortcut:oe,onCommandPaletteShortcut:W,onProjectSearchShortcut:V}){this.mountEl=t,this.projectId=e,this.member=c,this.fileId=d,this.filePath=f,this.docEpoch=v,this.readOnly=$,this.fontSize=r,this.wordWrap=y,this.sendWs=w,this.getProjectMeta=T,this.onTextChange=I,this.onCursorChange=B,this.onMathAtCursor=N,this.onSyncStateChange=ae,this.onCompileShortcut=oe,this.onCommandPaletteShortcut=W,this.onProjectSearchShortcut=V,this.wrapCompartment=new Ae,this.themeCompartment=new Ae,this.doc=new mt,this.ytext=this.doc.getText("content"),this.awareness=new ut(this.doc),this.undoManager=new ft(this.ytext),this.pendingAcks=new Map,this.queuedUpdates=[],this.batchTimer=null,this.syncResolvers=[],this.destroyed=!1,this.idbReady=!1,this.wsSynced=!1,this.msgCounter=0,this.awareness.setLocalStateField("user",{name:c.display_name,color:c.color,colorLight:c.color+"33"});const R=`rustlatex:${e}:${c.id}:${d}:e${v}`;this.idb=new ht(R,this.doc),this.idb.whenSynced.then(()=>{this.destroyed||(this.idbReady=!0,this.onTextChange(this.ytext.toString()),this.requestServerSync())}),this._onDocUpdate=(F,H)=>{if(!this.destroyed){if(H==="remote"||H===this.idb){this.onTextChange(this.ytext.toString());return}this.onTextChange(this.ytext.toString()),this.enqueueLocalUpdate(F)}},this.doc.on("update",this._onDocUpdate),this._onAwarenessUpdate=({added:F,updated:H,removed:A},z)=>{if(this.destroyed||z==="remote"||!F.concat(H).concat(A).includes(this.doc.clientID))return;const se=De(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:Ce(se),client_id:this.doc.clientID})},this.awareness.on("update",this._onAwarenessUpdate),this.view=this._mountCodeMirror()}_mountCodeMirror(){this.mountEl.innerHTML="";const t=ze.of([{key:"Mod-Enter",run:()=>{var c;return(c=this.onCompileShortcut)==null||c.call(this),!0}},{key:"Mod-s",run:()=>{var c;return(c=this.onCompileShortcut)==null||c.call(this),!0}},{key:"Mod-k",run:()=>{var c;return(c=this.onCommandPaletteShortcut)==null||c.call(this),!0}},{key:"Mod-Shift-f",run:()=>{var c;return(c=this.onProjectSearchShortcut)==null||c.call(this),!0}},{key:"Mod-b",run:c=>(Me(c,"\\textbf{","}"),!0)},{key:"Mod-i",run:c=>(Me(c,"\\textit{","}"),!0)},{key:"Mod-/",run:c=>(Lt(c),!0)},{key:"Enter",run:c=>Pt(c)}]),e=Ue.create({doc:this.ytext.toString(),extensions:[Ke(),Ge(),Ve(),Qe(),Ye(),Je(),et(),tt(),nt(),it(),at(),this.wrapCompartment.of(this.wordWrap?fe.lineWrapping:[]),this.themeCompartment.of(fe.theme({"&":{fontSize:`${this.fontSize}px`}})),Ue.readOnly.of(this.readOnly),fe.editable.of(!this.readOnly),St,ot(Tt),st({override:[It(this.getProjectMeta)],activateOnTyping:!0}),Bt(this.getProjectMeta),lt(),bt(this.ytext,this.awareness,{undoManager:this.undoManager}),t,ze.of([...gt,...rt,...ct,dt]),fe.updateListener.of(c=>{if(c.selectionSet||c.docChanged){const d=c.state.selection.main.head,f=c.state.doc.lineAt(d);this.onCursorChange({line:f.number,col:d-f.from+1}),this.onMathAtCursor&&this.onMathAtCursor(Rt(c.state.doc,d))}})]});return new fe({state:e,parent:this.mountEl})}requestServerSync(){if(this.destroyed||!this.idbReady)return;const t=yt(this.doc);this.sendWs({type:"subscribe_file",file_id:this.fileId,state_vector_b64:Ce(t)})}handleServerSyncState(t,e){if(this.destroyed)return;if(t){const d=Se(t);d.length>0&&qe(this.doc,d,"remote")}if(this.wsSynced=!0,e){const d=Se(e),f=vt(this.doc,d);f.length>2?this.pushUpdateToServer(f):this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}else this.pendingAcks.size===0&&(this.onSyncStateChange("synced"),this._resolveWaiters());const c=De(this.awareness,[this.doc.clientID]);this.sendWs({type:"awareness_update",file_id:this.fileId,update_b64:Ce(c),client_id:this.doc.clientID})}handleRemoteUpdate(t){if(this.destroyed)return;const e=Se(t);e.length>0&&qe(this.doc,e,"remote")}handleRemoteAwareness(t){if(!this.destroyed)try{const e=Se(t);$t(this.awareness,e,"remote")}catch{}}handleRemoveAwareness(t){if(!(this.destroyed||!(t!=null&&t.length)))try{xt(this.awareness,t,"remote")}catch{}}enqueueLocalUpdate(t){this.queuedUpdates.push(t),this.onSyncStateChange("syncing"),this.batchTimer||(this.batchTimer=setTimeout(()=>this.flushQueuedUpdates(),18))}flushQueuedUpdates(){if(this.batchTimer&&(clearTimeout(this.batchTimer),this.batchTimer=null),this.queuedUpdates.length===0)return;const t=this.queuedUpdates.splice(0,this.queuedUpdates.length),e=t.length===1?t[0]:wt(t);this.pushUpdateToServer(e)}pushUpdateToServer(t){const e=`${this.doc.clientID}-${++this.msgCounter}-${Date.now()}`;this.pendingAcks.set(e,t),this.sendWs({type:"doc_update",file_id:this.fileId,update_b64:Ce(t),client_msg_id:e})?this.onSyncStateChange("syncing"):this.onSyncStateChange("offline")}handleAck(t){t&&this.pendingAcks.delete(t),this.pendingAcks.size===0&&this.queuedUpdates.length===0&&(this.onSyncStateChange("synced"),this._resolveWaiters())}handleDisconnected(){this.wsSynced=!1}hasPendingEdits(){return this.pendingAcks.size>0||this.queuedUpdates.length>0}waitForPersisted(t=6e3){return this.flushQueuedUpdates(),this.pendingAcks.size===0&&this.wsSynced?Promise.resolve(!0):new Promise(e=>{const c=setTimeout(()=>e(!1),t);this.syncResolvers.push(()=>{clearTimeout(c),e(!0)})})}_resolveWaiters(){const t=this.syncResolvers.splice(0,this.syncResolvers.length);for(const e of t)e()}getText(){return this.ytext.toString()}getCurrentLine(){const t=this.view.state.selection.main.head;return this.view.state.doc.lineAt(t).number}jumpToLine(t){const e=this.view.state.doc,c=Math.max(1,Math.min(t||1,e.lines)),d=e.line(c);this.view.dispatch({selection:{anchor:d.from},effects:fe.scrollIntoView(d.from,{y:"center"})}),this.view.focus()}insertText(t){const e=this.view.state.selection.main;this.view.dispatch({changes:{from:e.from,to:e.to,insert:t},selection:{anchor:e.from+t.length}}),this.view.focus()}wrapSelection(t,e){this.readOnly||Me(this.view,t,e)}setFontSize(t){this.fontSize=t,this.view.dispatch({effects:this.themeCompartment.reconfigure(fe.theme({"&":{fontSize:`${t}px`}}))})}setWordWrap(t){this.wordWrap=t,this.view.dispatch({effects:this.wrapCompartment.reconfigure(t?fe.lineWrapping:[])})}replaceLine(t,e){if(this.readOnly)return;const c=this.view.state.doc,d=Math.max(1,Math.min(t,c.lines)),f=c.line(d);this.view.dispatch({changes:{from:f.from,to:f.to,insert:e},selection:{anchor:f.from}}),this.view.focus()}insertLineBefore(t,e){if(this.readOnly)return;const c=this.view.state.doc;if(t>c.lines)this.view.dispatch({changes:{from:c.length,to:c.length,insert:`
${e}
`}});else{const d=Math.max(1,t),f=c.line(d);this.view.dispatch({changes:{from:f.from,to:f.from,insert:`${e}
`},selection:{anchor:f.from}})}this.view.focus()}replaceAllText(t,e,c=!1){if(this.readOnly||!t)return 0;const d=this.view.state.doc.toString(),f=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),v=new RegExp(f,c?"g":"gi"),$=[];let r;for(;(r=v.exec(d))!==null;)$.push({from:r.index,to:r.index+r[0].length,insert:e});return $.length>0&&this.view.dispatch({changes:$}),$.length}destroy(){this.flushQueuedUpdates(),this.destroyed=!0,this.doc.off("update",this._onDocUpdate),this.awareness.off("update",this._onAwarenessUpdate),this._resolveWaiters(),this.awareness.destroy(),this.view.destroy(),this.idb.destroy(),this.doc.destroy()}}function Me(o,t,e){const c=o.state.selection.main,d=o.state.sliceDoc(c.from,c.to),f=`${t}${d}${e}`;o.dispatch({changes:{from:c.from,to:c.to,insert:f},selection:{anchor:c.from+t.length,head:c.from+t.length+d.length}}),o.focus()}function Lt(o){const{from:t,to:e}=o.state.selection.main,c=o.state.doc.lineAt(t).number,d=o.state.doc.lineAt(e).number,f=[];for(let v=c;v<=d;v++){const $=o.state.doc.line(v);if($.text.trimStart().startsWith("%")){const r=$.text.indexOf("%"),y=$.text[r+1]===" "?2:1;f.push({from:$.from+r,to:$.from+r+y,insert:""})}else f.push({from:$.from,to:$.from,insert:"% "})}o.dispatch({changes:f})}function Pt(o){const t=o.state.selection.main;if(!t.empty)return!1;const e=o.state.doc.lineAt(t.from),d=e.text.slice(0,t.from-e.from).match(/^(\s*)\\begin\{([^}]+)\}\s*$/);if(!d)return!1;const f=d[1],v=d[2].trim();if(o.state.doc.sliceString(t.from,Math.min(o.state.doc.length,t.from+400)).includes(`\\end{${v}}`))return!1;const r=`
${f}  
${f}\\end{${v}}`;return o.dispatch({changes:{from:t.from,to:t.to,insert:r},selection:{anchor:t.from+f.length+3}}),!0}function Rt(o,t){const e=o.lineAt(t),c=t-e.from,d=/\$([^$]+)\$/g;let f;for(;(f=d.exec(e.text))!==null;)if(c>=f.index&&c<=f.index+f[0].length)return{tex:f[1].trim(),displayMode:!1};const v=Math.max(1,e.number-25),$=Math.min(o.lines,e.number+25);let r=null,y=-1;for(let w=e.number;w>=v;w--){const T=o.line(w).text;if(T.match(/\\end\{(equation\*?|align\*?|gather\*?)\}/)&&w<e.number)break;const B=T.match(/\\begin\{(equation\*?|align\*?|gather\*?)\}/);if(B){r=B[1],y=w;break}}if(r&&y>0){const w=[];for(let T=y+1;T<=$;T++){const I=o.line(T).text;if(I.includes(`\\end{${r}}`)){const N=w.join(`
`).trim();return N?{tex:r.startsWith("align")?`\\begin{aligned}${N}\\end{aligned}`:N,displayMode:!0}:null}const B=I.trim();B&&!B.startsWith("\\label{")&&w.push(B)}}return null}function ne(o){return String(o).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Q(o){for(let t=0;t<o.length;t++)if(o[t]==="%"){let e=0,c=t-1;for(;c>=0&&o[c]==="\\";)e++,c--;if(e%2===0)return o.slice(0,t)}return o}function _e(o,t,e={}){try{return kt.renderToString(o.trim(),{displayMode:t,throwOnError:!1,strict:!1,trust:!1,macros:{...e}})}catch{return`<span style="color:#dc2626;font-family:monospace">${ne(o)}</span>`}}function Fe(o){const t={},e=/\\(?:re)?newcommand\*?\{\\([a-zA-Z]+)\}(?:\[\d+\])?\{((?:[^{}]|\{[^{}]*\})*)\}/g,c=/\\DeclareMathOperator\*?\{\\([a-zA-Z]+)\}\{([^{}]+)\}/g;for(const[d,f]of Object.entries(o||{})){if(!d.toLowerCase().endsWith(".tex")&&!d.toLowerCase().endsWith(".sty"))continue;let v;for(;(v=e.exec(f))!==null;)t[`\\${v[1]}`]=v[2];for(;(v=c.exec(f))!==null;)t[`\\${v[1]}`]=`\\operatorname{${v[2]}}`}return t}function At(o,t,e={}){return _e(o,t,e)}function je(o){const t=[],e=new Map,c=/@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\s*\}/g,d=/(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")/gi;for(const[f,v]of Object.entries(o)){if(!f.toLowerCase().endsWith(".bib"))continue;let $;for(;($=c.exec(v))!==null;){const r=$[1].toLowerCase(),y=$[2].trim(),w=$[3],T={type:r,key:y,file:f,author:"",title:"",venue:"",year:""};let I;for(;(I=d.exec(w))!==null;){const B=I[1].toLowerCase(),N=(I[2]??I[3]??"").replace(/\s+/g," ").replace(/[{}]/g,"").trim();B==="author"?T.author=N:B==="title"?T.title=N:(B==="journal"||B==="booktitle"||B==="publisher")&&!T.venue?T.venue=N:B==="year"&&(T.year=N)}t.push(T),e.set(y,T)}}return{entries:t,byKey:e}}function zt(o){const t=[],e=[],c=/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/,d=/\\label\{([^}]+)\}/g;for(const[f,v]of Object.entries(o)){if(!f.toLowerCase().endsWith(".tex"))continue;const $=v.split(`
`);for(let r=0;r<$.length;r++){const y=Q($[r]),w=y.match(c);if(w){const I={part:1,chapter:1,section:1,subsection:2,subsubsection:3};t.push({file:f,line:r+1,level:I[w[1]]||1,title:w[2].replace(/\\[a-zA-Z]+\{([^}]*)\}/g,"$1").trim()})}let T;for(;(T=d.exec(y))!==null;)e.push({key:T[1].trim(),file:f,line:r+1})}}return{outline:t,labels:e}}function te(o,t){const e=o.indexOf(t);if(e<0)return null;let c=o.slice(e+t.length).trimStart();if(c.startsWith("[")){const v=c.indexOf("]");v>=0&&(c=c.slice(v+1).trimStart())}if(!c.startsWith("{"))return null;let d=0,f="";for(let v=0;v<c.length;v++){const $=c[v];if($==="{")d++,d>1&&(f+=$);else if($==="}"){if(d--,d===0)return f;f+=$}else f+=$}return null}function Oe(o,t,e=new Set){const c=t[o];if(typeof c!="string")return[];const d=[],f=c.split(`
`),v=/\\(?:input|include)\{([^}]+)\}/;for(let $=0;$<f.length;$++){const r=f[$],w=Q(r).match(v);if(w){const T=w[1].trim().replace(/\\/g,"/"),I=t[T]!==void 0?T:t[`${T}.tex`]!==void 0?`${T}.tex`:null;if(I&&!e.has(I)){e.add(I),d.push(...Oe(I,t,e)),e.delete(I);continue}}d.push({file:o,line:$+1,text:r})}return d}function Ut({mainFile:o,filesContentMap:t,fileEntries:e,projectId:c}){const d=Oe(o,t);if(d.length===0)return`<div class="paper-sheet"><p style="color:#64748b">Open or edit <code>${ne(o)}</code> to see live preview.</p></div>`;const{byKey:f}=je(t),v=Fe(t),$=new Map(e.map(k=>[k.path,k]));let r="",y="",w=new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});const T=new Map;let I=0,B=0,N=0,ae=0,oe=0,W=0,V="1",R=!1;for(const k of d){const L=Q(k.text).trim();if(L.includes("\\begin{document}")){R=!0;continue}if(L.includes("\\end{document}"))break;if(!R){const b=te(L,"\\title");b!==null&&(r=b);const j=te(L,"\\author");j!==null&&(y=j);const X=te(L,"\\date");X!==null&&(w=X.replace(/\\today/g,w));continue}L.includes("\\section{")||L.includes("\\chapter{")?(I++,B=0,N=0,V=`${I}`):L.includes("\\subsection{")?(B++,N=0,V=`${I}.${B}`):L.includes("\\subsubsection{")?(N++,V=`${I}.${B}.${N}`):L.includes("\\begin{equation}")||L.includes("\\begin{align}")?(ae++,V=`${ae}`):L.includes("\\begin{table}")?(oe++,V=`${oe}`):L.includes("\\begin{figure}")&&(W++,V=`${W}`);for(const b of L.matchAll(/\\label\{([^}]+)\}/g))T.set(b[1].trim(),V)}const F=[],H=new Set;function A(k){const L=[];let b=k.replace(/\$([^$]+)\$/g,(j,X)=>{const de=L.length;return L.push(_e(X,!1,v)),`@@MATH${de}@@`});b=ne(b),b=b.replace(/\\today\b/g,ne(w)).replace(/\\\\/g,"<br/>").replace(/\\quad\b/g,"&emsp;").replace(/\\qquad\b/g,"&emsp;&emsp;").replace(/~/g,"&nbsp;").replace(/\\%/g,"%").replace(/\\&amp;/g,"&amp;").replace(/\\\$/g,"$").replace(/\\_/g,"_").replace(/\\#/g,"#").replace(/---/g,"&mdash;").replace(/--/g,"&ndash;"),b=b.replace(/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g,(j,X)=>`<span style="color:#0f766e;font-weight:600">[${X.split(",").map(ie=>ie.trim()).filter(Boolean).map(ie=>(H.has(ie)||(H.add(ie),F.push(ie)),F.indexOf(ie)+1)).join(", ")}]</span>`),b=b.replace(/\\eqref\{([^}]+)\}/g,(j,X)=>`<span style="color:#1d4ed8">(${T.get(X.trim())??"??"})</span>`),b=b.replace(/\\ref\{([^}]+)\}/g,(j,X)=>`<span style="color:#1d4ed8">${T.get(X.trim())??"??"}</span>`);for(let j=0;j<3;j++)b=b.replace(/\\textbf\{([^{}]*)\}/g,"<strong>$1</strong>").replace(/\\textit\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\emph\{([^{}]*)\}/g,"<em>$1</em>").replace(/\\texttt\{([^{}]*)\}/g,'<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>').replace(/\\underline\{([^{}]*)\}/g,"<u>$1</u>").replace(/\\href\{([^}]*)\}\{([^{}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$2</a>').replace(/\\url\{([^}]*)\}/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\\label\{[^}]*\}/g,"");return b=b.replace(/@@MATH(\d+)@@/g,(j,X)=>L[Number(X)]||""),b}const z=[];let J=!1,se=[],ee=null,le=0,be=0,ge=0,Be=0,re=0,xe=0;const M=()=>{se.length>0&&ee&&(z.push(`<p data-src-file="${ne(ee.file)}" data-src-line="${ee.line}">${A(se.join(" "))}</p>`),se=[],ee=null)};for(let k=0;k<d.length;k++){const L=d[k],b=Q(L.text).trim(),j=`data-src-file="${ne(L.file)}" data-src-line="${L.line}"`;if(b.includes("\\begin{document}")){J=!0;continue}if(b.includes("\\end{document}")){M();break}if(!J)continue;if(!b){M();continue}if(b.includes("\\maketitle")){M(),r&&z.push(`<div class="paper-title-block" ${j}>
            <h1>${A(r)}</h1>
            ${y?`<div class="paper-author">${A(y)}</div>`:""}
            ${w?`<div class="paper-date">${A(w)}</div>`:""}
          </div>`);continue}if(b.includes("\\begin{abstract}")){M();const U=[];for(k++;k<d.length&&!Q(d[k].text).includes("\\end{abstract}");){const O=Q(d[k].text).trim();O&&U.push(O),k++}z.push(`<div class="paper-abstract" ${j}>
          <div class="paper-abstract-title">Abstract</div>
          <div>${A(U.join(" "))}</div>
        </div>`);continue}if(b.includes("\\begin{verbatim}")||b.includes("\\begin{lstlisting}")){M();const U=b.includes("lstlisting")?"\\end{lstlisting}":"\\end{verbatim}",O=[];for(k++;k<d.length&&!d[k].text.includes(U);)O.push(d[k].text),k++;z.push(`<pre class="paper-verbatim" ${j}><code>${ne(O.join(`
`))}</code></pre>`);continue}if(b.includes("\\begin{equation}")||b.includes("\\begin{equation*}")||b.includes("\\begin{align}")||b.includes("\\begin{align*}")||b.startsWith("\\[")||b.startsWith("$$")){M();const U=b.includes("\\begin{equation}")||b.includes("\\begin{align}"),O=b.includes("\\begin{align"),G=b.includes("\\begin{equation*}")?"\\end{equation*}":b.includes("\\begin{equation}")?"\\end{equation}":b.includes("\\begin{align*}")?"\\end{align*}":b.includes("\\begin{align}")?"\\end{align}":b.startsWith("\\[")?"\\]":"$$";let Z="";if(G==="$$"&&b.length>2&&b.slice(2).includes("$$")||G==="\\]"&&b.includes("\\]"))Z=b.replace(/^\$\$|\$\$$|^\\\[|\\\]$/g,"");else{const K=[];for(k++;k<d.length&&!Q(d[k].text).includes(G);){const n=Q(d[k].text).trim();n&&!n.startsWith("\\label{")&&K.push(n),k++}Z=O?`\\begin{aligned}${K.join(`
`)}\\end{aligned}`:K.join(`
`)}const Y=U?`<span class="paper-eq-num">(${++Be})</span>`:"";z.push(`<div class="paper-eq-row" ${j}><div class="paper-eq-body">${_e(Z,!0,v)}</div>${Y}</div>`);continue}if(b.includes("\\begin{itemize}")||b.includes("\\begin{enumerate}")){M();const U=b.includes("enumerate")?"ol":"ul",O=U==="ol"?"\\end{enumerate}":"\\end{itemize}",G=[];let Z=null;for(k++;k<d.length&&!Q(d[k].text).includes(O);){const K=d[k],n=Q(K.text).trim();n.startsWith("\\item")?(Z&&G.push(Z),Z={file:K.file,line:K.line,text:n.replace(/^\\item(?:\[[^\]]*\])?\s*/,"")}):n&&Z&&(Z.text+=" "+n),k++}Z&&G.push(Z);const Y=G.map(K=>`<li data-src-file="${ne(K.file)}" data-src-line="${K.line}">${A(K.text)}</li>`).join("");z.push(`<${U}>${Y}</${U}>`);continue}if(b.includes("\\begin{quote}")){M();const U=[];for(k++;k<d.length&&!Q(d[k].text).includes("\\end{quote}");){const O=Q(d[k].text).trim();O&&U.push(O),k++}z.push(`<blockquote class="paper-quote" ${j}>${A(U.join(" "))}</blockquote>`);continue}const X=b.match(/\\begin\{(theorem|lemma|proposition|corollary|definition|remark|example|proof)\}(?:\[([^\]]+)\])?/);if(X){M();const U=X[1],O=X[2]?` (${A(X[2])})`:"",G=`\\end{${U}}`,Z=[];for(k++;k<d.length&&!Q(d[k].text).includes(G);){const K=Q(d[k].text).trim();K&&!K.startsWith("\\label{")&&Z.push(K),k++}const Y=U[0].toUpperCase()+U.slice(1);U==="proof"?z.push(`<div class="paper-proof" ${j}><em>${Y}${O}.</em> ${A(Z.join(" "))}<span class="paper-qed">&#9633;</span><div style="clear:both"></div></div>`):z.push(`<div class="paper-theorem" ${j}><span class="paper-theorem-head">${Y}${O}.</span>${A(Z.join(" "))}</div>`);continue}if(b.includes("\\begin{table}")||b.includes("\\begin{tabular}")){M();const U=b.includes("\\begin{table}"),O=U?"\\end{table}":"\\end{tabular}";U&&re++;let G="";const Z=[];let Y=b.includes("\\begin{tabular}");for(k++;k<d.length&&!Q(d[k].text).includes(O);){const n=Q(d[k].text).trim(),p=te(n,"\\caption");if(p!==null&&(G=p),n.includes("\\begin{tabular}")){Y=!0,k++;continue}if(n.includes("\\end{tabular}")){Y=!1,k++;continue}if(Y&&n&&!/^\\(?:toprule|midrule|bottomrule|hline)/.test(n)){const u=n.replace(/\\\\\s*$/,"").trim();u&&Z.push(u.split("&").map(s=>s.trim()))}k++}const K=Z.map((n,p)=>`<tr>${n.map(u=>p===0?`<th>${A(u)}</th>`:`<td>${A(u)}</td>`).join("")}</tr>`).join("");z.push(`<div class="paper-table-wrap" ${j}>
          ${G?`<div class="paper-caption"><strong>Table ${Math.max(re,1)}:</strong> ${A(G)}</div>`:""}
          <table class="paper-table">${K}</table>
        </div>`);continue}if(b.includes("\\begin{figure}")){M(),xe++;let U="",O="";for(k++;k<d.length&&!Q(d[k].text).includes("\\end{figure}");){const Y=Q(d[k].text).trim(),K=te(Y,"\\caption");K!==null&&(U=K);const n=Y.match(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/);n&&(O=n[1].trim()),k++}const G=Dt(O,$),Z=G?`<img src="/api/projects/${encodeURIComponent(c)}/files/${encodeURIComponent(G.id)}/raw" alt="${ne(U||O)}" />`:`<div style="padding:20px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:6px;color:#475569">Image asset not found: <code>${ne(O)}</code></div>`;z.push(`<figure class="paper-figure" ${j}>
          ${Z}
          ${U?`<figcaption class="paper-caption"><strong>Figure ${xe}:</strong> ${A(U)}</figcaption>`:""}
        </figure>`);continue}const de=te(b,"\\section*")??te(b,"\\chapter*");if(de!==null){M(),z.push(`<h2 ${j}>${A(de)}</h2>`);continue}const ye=te(b,"\\section")??te(b,"\\chapter");if(ye!==null){M(),le++,be=0,ge=0,z.push(`<h2 ${j}>${le}. ${A(ye)}</h2>`);continue}const ie=te(b,"\\subsection*");if(ie!==null){M(),z.push(`<h3 ${j}>${A(ie)}</h3>`);continue}const we=te(b,"\\subsection");if(we!==null){M(),be++,ge=0,z.push(`<h3 ${j}>${le}.${be} ${A(we)}</h3>`);continue}const pe=te(b,"\\subsubsection*")??te(b,"\\subsubsection");if(pe!==null){M();const U=b.includes("\\subsubsection*")?"":`${le}.${be}.${++ge} `;z.push(`<h4 ${j}>${U}${A(pe)}</h4>`);continue}/^\\(?:label|bibliographystyle|bibliography|tableofcontents|newpage|clearpage|centering)\b/.test(b)||(ee||(ee={file:L.file,line:L.line}),se.push(b))}if(M(),F.length>0){const k=F.map((L,b)=>{const j=f.get(L);if(!j)return`<li>[${b+1}] <em>Undefined citation: ${ne(L)}</em></li>`;const X=[j.author,j.title?`&ldquo;${ne(j.title)}&rdquo;`:"",j.venue,j.year?`(${ne(j.year)})`:""].filter(Boolean);return`<li style="margin-bottom:5px"><strong>[${b+1}]</strong> ${X.join(", ")}</li>`}).join("");z.push(`<h2>References</h2><ul style="list-style:none;padding-left:0;font-size:13.8px">${k}</ul>`)}return`<div class="paper-sheet">${z.join(`
`)}</div>`}function Dt(o,t){if(!o)return null;const e=o.replace(/\\/g,"/");if(t.has(e))return t.get(e);for(const c of["png","jpg","jpeg","webp","svg","gif"])if(t.has(`${e}.${c}`))return t.get(`${e}.${c}`);return null}const qt=[{name:"Greek",items:[["α","\\alpha"],["β","\\beta"],["γ","\\gamma"],["δ","\\delta"],["ε","\\epsilon"],["θ","\\theta"],["λ","\\lambda"],["μ","\\mu"],["π","\\pi"],["σ","\\sigma"],["τ","\\tau"],["φ","\\phi"],["ω","\\omega"],["Δ","\\Delta"],["Ω","\\Omega"]]},{name:"Calculus & Logic",items:[["∑","\\sum_{i=1}^{n} "],["∏","\\prod_{i=1}^{n} "],["∫","\\int_{a}^{b} "],["∂","\\partial "],["∇","\\nabla "],["∞","\\infty"],["√","\\sqrt{}"],["∀","\\forall "],["∃","\\exists "],["∈","\\in "],["≤","\\leq "],["≥","\\geq "],["≠","\\neq "],["≈","\\approx "],["→","\\rightarrow "]]},{name:"Quick Math Templates",items:[["a/b","\\frac{a}{b}"],["x²","x^{2}"],["xᵢ","x_{i}"],["‖x‖","\\|x\\|_2"],["( )","\\left(  \\right)"]]}];function Ft(o=3,t=3){let e="";for(let c=0;c<o;c++){e+="<tr>";for(let d=0;d<t;d++){const f=c===0?`Header ${d+1}`:`R${c}C${d+1}`;e+=`<td><input type="text" class="tb-cell" data-r="${c}" data-c="${d}" value="${f}" style="width:100%;padding:4px 6px;font-size:12px" /></td>`}e+="</tr>"}return`
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid var(--border)">
      <div style="font-weight:700;font-size:12px;color:var(--text-muted)">${m("tableBuilder")}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <label style="font-size:11.5px">R:<input id="tb-rows" type="number" min="2" max="8" value="${o}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <label style="font-size:11.5px">C:<input id="tb-cols" type="number" min="2" max="6" value="${t}" style="width:46px;padding:3px 5px;margin-left:3px" /></label>
        <button id="tb-resize" class="sm">Resize</button>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:separate;border-spacing:3px">${e}</table>
      </div>
      <button id="tb-insert" class="primary sm" style="justify-content:center">${m("insertTable")}</button>
    </div>
  `}function Ot(o,t,e){const d=["\\begin{table}[h]","\\centering","\\caption{Table caption}","\\label{tab:custom}",`\\begin{tabular}{${"l"+"c".repeat(Math.max(t-1,0))}}`,"\\toprule"];for(let f=0;f<o;f++){const v=[];for(let $=0;$<t;$++)v.push(e[`${f}:${$}`]||"");d.push(`${v.join(" & ")} \\\\`),f===0&&d.push("\\midrule")}return d.push("\\bottomrule","\\end{tabular}","\\end{table}",""),d.join(`
`)}function Ht({type:o,key:t,author:e,title:c,venue:d,year:f}){const v=(t||"ref2026").replace(/[^a-zA-Z0-9_:-]/g,"");return`
@${o}{${v},
  author = {${e}},
  title  = {${c}},
  ${o==="inproceedings"?"booktitle":o==="book"?"publisher":"journal"} = {${d}},
  year   = {${f}}
}
`}const ce=document.getElementById("app"),Te=["dark","light","sepia"];let me=localStorage.getItem("rustlatex.theme")||"dark";Te.includes(me)||(me="dark");document.documentElement.setAttribute("data-theme",me);function Le(){me=Te[(Te.indexOf(me)+1)%Te.length],localStorage.setItem("rustlatex.theme",me),document.documentElement.setAttribute("data-theme",me),Ne()}function He(){Ct(Pe()==="en"?"vi":"en"),Ne()}function i(o){return String(o??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function x(o,t=2800){document.querySelectorAll(".toast").forEach(c=>c.remove());const e=document.createElement("div");e.className="toast",e.textContent=o,document.body.appendChild(e),setTimeout(()=>e.remove(),t)}async function _(o,t={}){const e={credentials:"same-origin",...t};e.body&&!(e.body instanceof FormData)&&typeof e.body=="object"&&(e.headers={"Content-Type":"application/json",...e.headers||{}},e.body=JSON.stringify(e.body));const c=await fetch(o,e),f=(c.headers.get("content-type")||"").includes("application/json")?await c.json():await c.text();if(!c.ok){const v=new Error(f&&f.message||`Request failed (${c.status})`);throw v.status=c.status,v.code=f&&f.error,v}return f}function ue(o){window.location.pathname!==o&&window.history.pushState({},"",o),Ie()}window.addEventListener("popstate",()=>Ie());let Ee=null;function Nt(){Ee&&(Ee(),Ee=null)}function Ne(){Ie()}async function Ie(){Nt();const o=window.location.pathname,t=o.match(/^\/project\/([^/]+)$/);if(t){await Xt(decodeURIComponent(t[1]));return}const e=o.match(/^\/invite\/([^/]+)$/);if(e){await Wt(decodeURIComponent(e[1]));return}await We()}async function We(){var o;ce.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Loading RustLaTex…</p></div>';try{const[t,e]=await Promise.all([_("/api/capabilities"),_("/api/session")]),c=t.templates||[],d=t.engines||[],f=e.projects||[];let v=((o=c[0])==null?void 0:o.id)||"article";const $=d.filter(y=>y.available&&y.id!=="auto").map(y=>y.name);ce.innerHTML=`
      <div class="dashboard">
        <div class="dash-nav">
          <div class="brand">
            <div class="brand-mark">R</div>
            <span>RustLaTex</span>
            <span class="badge accent">${i(m("mitBadge"))}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge" title="${i($.join(", "))}">⚙ ${i($[0]||"Rust Fast-PDF")}</span>
            <button id="btn-theme" class="sm">Theme: ${i(me)}</button>
            <button id="btn-lang" class="sm">${Pe().toUpperCase()}</button>
          </div>
        </div>

        <div class="dash-hero">
          <div>
            <span class="badge accent">v${i(t.version)} · Yrs CRDT + SQLite + KaTeX</span>
            <h1>Collaborative LaTeX.<br/>Fast, Lightweight, Forever Free.</h1>
            <p>${i(m("tagline"))}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <form id="create-project-form" class="create-card">
              <strong style="font-size:13.5px">${i(m("newProject"))}</strong>
              <input type="text" id="new-title" placeholder="${i(m("projectTitlePlaceholder"))}" value="" required />
              <input type="text" id="new-owner" placeholder="${i(m("authorNamePlaceholder"))}" value="${i(e.display_name||"")}" />
              <button type="submit" class="primary" style="justify-content:center">${i(m("createBtn"))}</button>
            </form>

            <div class="zip-card">
              <strong style="font-size:13.5px">${i(m("importZip"))}</strong>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="file" id="zip-input" accept=".zip" style="display:none" />
                <button type="button" id="btn-import-zip" style="flex:1;justify-content:center">📦 ${i(m("uploadZipBtn"))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="dash-section-title">
          <span>${i(m("templatesTitle"))}</span>
        </div>
        <div class="template-grid" id="template-grid">
          ${c.map((y,w)=>`
            <div class="template-card ${w===0?"selected":""}" data-template="${i(y.id)}">
              <h3>${i(y.name)}</h3>
              <p>${i(y.description)}</p>
            </div>
          `).join("")}
        </div>

        <div class="dash-section-title">
          <span>${i(m("yourProjects"))} (${f.length})</span>
        </div>
        ${f.length===0?`<div style="padding:28px;text-align:center;color:var(--text-muted);background:var(--bg-elevated);border:1px dashed var(--border);border-radius:12px">${i(m("noProjects"))}</div>`:`<div class="project-grid">
                ${f.map(y=>`
                  <div class="project-card">
                    <div class="project-card-head">
                      <h3>${i(y.title)}</h3>
                      <span class="badge ${y.role==="owner"?"accent":""}">${i(y.role==="owner"?m("owner"):m("editor"))}</span>
                    </div>
                    <div class="project-card-meta">
                      <span>📄 ${i(y.main_file)}</span>
                      <span>· ${y.file_count} ${i(m("filesCount"))}</span>
                      <span>· ${i(m("rev"))} #${y.revision}</span>
                    </div>
                    <div class="project-card-actions">
                      <button class="primary sm btn-open-proj" data-id="${i(y.id)}" style="flex:1;justify-content:center">${i(m("openBtn"))}</button>
                      ${y.role==="owner"?`<button class="danger sm btn-del-proj" data-id="${i(y.id)}">${i(m("deleteBtn"))}</button>`:""}
                    </div>
                  </div>
                `).join("")}
              </div>`}
      </div>
    `,document.getElementById("btn-theme").onclick=Le,document.getElementById("btn-lang").onclick=He,document.querySelectorAll(".template-card").forEach(y=>{y.onclick=()=>{v=y.dataset.template,document.querySelectorAll(".template-card").forEach(T=>T.classList.remove("selected")),y.classList.add("selected");const w=document.getElementById("new-title");w.value.trim()||(w.placeholder=y.querySelector("h3").textContent)}}),document.getElementById("create-project-form").onsubmit=async y=>{y.preventDefault();const w=document.getElementById("new-title").value.trim()||"Untitled LaTeX Project",T=document.getElementById("new-owner").value.trim()||"Owner";try{const I=await _("/api/projects",{method:"POST",body:{title:w,owner_name:T,template:v}});ue(`/project/${I.project.id}`)}catch(I){x(I.message)}};const r=document.getElementById("zip-input");document.getElementById("btn-import-zip").onclick=()=>r.click(),r.onchange=async()=>{var I;const y=(I=r.files)==null?void 0:I[0];if(!y)return;const w=new FormData;w.append("file",y);const T=document.getElementById("new-owner").value.trim()||"Owner";w.append("owner_name",T);try{x("Importing ZIP archive…");const B=await _("/api/projects/import-zip",{method:"POST",body:w});ue(`/project/${B.project.id}`)}catch(B){x(B.message)}finally{r.value=""}},document.querySelectorAll(".btn-open-proj").forEach(y=>{y.onclick=()=>ue(`/project/${y.dataset.id}`)}),document.querySelectorAll(".btn-del-proj").forEach(y=>{y.onclick=async()=>{if(confirm("Delete this project permanently?"))try{await _(`/api/projects/${y.dataset.id}`,{method:"DELETE"}),We()}catch(w){x(w.message)}}})}catch(t){ce.innerHTML=`<div class="dashboard"><p style="color:var(--red)">Failed to load: ${i(t.message)}</p></div>`}}async function Wt(o){ce.innerHTML='<div class="invite-page"><div class="invite-card"><p>Checking invitation…</p></div></div>';try{const t=await _(`/api/invites/${encodeURIComponent(o)}`);if(!t.valid){const e=t.revoked?m("inviteRevoked"):t.expired?m("inviteExpired"):"This invitation link is no longer valid.";ce.innerHTML=`
        <div class="invite-page">
          <div class="invite-card">
            <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
            <h2>${i(t.project_title)}</h2>
            <div class="badge red">${i(e)}</div>
            <button id="btn-go-home">${i(m("backDashboard"))}</button>
          </div>
        </div>
      `,document.getElementById("btn-go-home").onclick=()=>ue("/");return}ce.innerHTML=`
      <div class="invite-page">
        <form id="join-form" class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <div>
            <div style="font-size:12px;color:var(--text-muted)">${i(m("inviteHeading"))}</div>
            <h2 style="margin-top:4px">${i(t.project_title)}</h2>
            ${t.label?`<span class="badge accent" style="margin-top:6px">${i(t.label)}</span>`:""}
          </div>
          <label style="display:flex;flex-direction:column;gap:5px">
            <span style="font-size:12px;color:var(--text-muted)">${i(m("authorNamePlaceholder"))}</span>
            <input type="text" id="join-name" placeholder="e.g. Linh, David…" required autofocus />
          </label>
          <button type="submit" class="primary" style="justify-content:center">${i(m("joinProject"))}</button>
        </form>
      </div>
    `,document.getElementById("join-form").onsubmit=async e=>{e.preventDefault();const c=document.getElementById("join-name").value.trim();try{const d=await _(`/api/invites/${encodeURIComponent(o)}/redeem`,{method:"POST",body:{display_name:c}});ue(`/project/${d.project.id}`)}catch(d){x(d.message)}}}catch(t){ce.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>${i(m("inviteInvalid"))}</h2>
          <p style="color:var(--text-muted)">${i(t.message)}</p>
          <button id="btn-go-home">${i(m("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-go-home").onclick=()=>ue("/")}}async function Xt(o){ce.innerHTML='<div class="dashboard"><p style="color:var(--text-muted)">Opening workspace…</p></div>';let t;try{t=await _(`/api/projects/${encodeURIComponent(o)}`)}catch(n){ce.innerHTML=`
      <div class="invite-page">
        <div class="invite-card">
          <div class="brand"><div class="brand-mark">R</div><span>RustLaTex</span></div>
          <h2>Access Denied</h2>
          <p style="color:var(--text-muted)">${i(n.message)}</p>
          <button id="btn-back" class="primary">${i(m("backDashboard"))}</button>
        </div>
      </div>
    `,document.getElementById("btn-back").onclick=()=>ue("/");return}const e={project:t.project,me:t.me,files:t.files||[],members:t.members||[],invites:t.invites||[],latestBuild:t.latest_build||null,comments:t.comments||[],snapshots:t.snapshots||[],chatMessages:t.chat_messages||[],unreadChat:0,availableEngines:t.available_engines||[],isReadOnly:t.me.role==="viewer",fontSize:Number(localStorage.getItem("rustlatex.fontSize"))||13.5,wordWrap:localStorage.getItem("rustlatex.wordWrap")!=="false",searchQuery:"",searchResults:[],filesContentMap:{},activeFileId:null,sidebarTab:"files",previewMode:"instant",syncStatus:"connecting",accessRevoked:!1,isCompiling:!1,onlinePeers:[],cursor:{line:1,col:1},wordCount:0,diagCollapsed:!0,diagShowRaw:!1,zenMode:!1,autoCompile:!1,tbRows:3,tbCols:3,pdfCacheBust:Date.now()};await Promise.all(e.files.filter(n=>!n.is_binary).map(async n=>{try{const p=await _(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(n.id)}`);typeof p.content=="string"&&(e.filesContentMap[n.path]=p.content)}catch{}}));const c=e.files.find(n=>n.path===e.project.main_file)||e.files.find(n=>!n.is_binary)||e.files[0];e.activeFileId=c?c.id:null,ce.innerHTML=`
    <div class="ide-shell">
      <header class="topbar">
        <div class="topbar-left">
          <button id="btn-back-dash" class="ghost sm" title="${i(m("backDashboard"))}">← ${i(m("backDashboard"))}</button>
          <input id="proj-title" type="text" class="project-title-input" value="${i(e.project.title)}" ${e.me.role!=="owner"?"readonly":""} />
          <span id="sync-badge" class="badge">…</span>
          ${e.isReadOnly?`<span class="badge amber">${i(m("readOnlyBadge"))}</span>`:""}
        </div>
        <div class="topbar-center">
          <div id="avatar-stack" class="avatar-stack"></div>
          <button id="btn-share" class="sm">👥 ${i(m("share"))}</button>
          <button id="btn-history" class="sm">🕘 ${i(m("history"))}</button>
          <button id="btn-git-mcp" class="sm">⚡ ${i(m("gitMcp"))}</button>
          <button id="btn-export-zip" class="sm">📦 ${i(m("exportZip"))}</button>
          <button id="btn-download-pdf" class="sm">⬇ ${i(m("downloadPdf"))}</button>
        </div>
        <div class="topbar-right">
          <select id="engine-select" title="${i(m("engine"))}" style="padding:4px 7px;font-size:12px">
            ${e.availableEngines.map(n=>`<option value="${i(n.id)}" ${n.id===e.project.compiler?"selected":""} ${n.available?"":"disabled"}>${i(n.name)}${n.available?"":" (N/A)"}</option>`).join("")}
          </select>
          <label class="auto-toggle" title="Auto-compile PDF after edits settle">
            <input type="checkbox" id="toggle-autocompile" />
            <span>${i(m("autoCompile"))}</span>
          </label>
          <button id="btn-compile" class="primary sm">▶ ${i(m("compile"))}</button>
          <button id="btn-theme" class="ghost sm" title="Theme">◐</button>
          <button id="btn-lang" class="ghost sm">${Pe().toUpperCase()}</button>
        </div>
      </header>

      <div id="revoked-banner" class="revoked-alert" style="display:none">
        <span>⚠ ${i(m("revokedBanner"))}</span>
        <button id="btn-revoked-home" class="sm">${i(m("backDashboard"))}</button>
      </div>

      <div id="ide-body" class="ide-body">
        <aside class="activity-rail">
          <button class="rail-btn active" data-tab="files" title="${i(m("tabFiles"))}">📁</button>
          <button class="rail-btn" data-tab="search" title="${i(m("tabSearch"))} (Ctrl+Shift+F)">🔍</button>
          <button class="rail-btn" data-tab="outline" title="${i(m("tabOutline"))}">☰</button>
          <button class="rail-btn" data-tab="bibtex" title="${i(m("tabBibtex"))}">📚</button>
          <button class="rail-btn" data-tab="symbols" title="${i(m("tabSymbols"))}">∑</button>
          <button class="rail-btn" data-tab="comments" title="${i(m("tabComments"))}">💬<span id="comments-badge" class="rail-badge" style="display:none">0</span></button>
          <button class="rail-btn" data-tab="chat" title="${i(m("tabChat"))}">🗨<span id="chat-badge" class="rail-badge" style="display:none">0</span></button>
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
                <button class="ghost sm" id="fmt-comment" title="${i(m("addComment"))}">💬+</button>
              </div>
              <div class="editor-toolbar-group">
                <span id="active-file-label" class="badge" style="font-family:var(--font-mono)"></span>
                <button class="ghost sm" id="btn-font-dec" title="Smaller font">A-</button>
                <button class="ghost sm" id="btn-font-inc" title="Larger font">A+</button>
                <button class="ghost sm" id="btn-wrap" title="Toggle word wrap">↩</button>
                <button class="ghost sm" id="btn-cmd-palette" title="${i(m("commandPalette"))}">⌘K</button>
                <button class="ghost sm" id="btn-zen" title="${i(m("zenMode"))}">⛶</button>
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
                <button id="mode-instant" class="active">⚡ ${i(m("instantPreview"))}</button>
                <button id="mode-pdf">📄 ${i(m("compiledPdf"))}</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div id="preview-meta" style="display:flex;align-items:center;gap:6px"></div>
                <button id="btn-print-katex" class="ghost sm" title="${i(m("printPdf"))}">🖨</button>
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
          <span id="sb-words">0 ${i(m("words"))}</span>
          <span id="sb-main">Main: ${i(e.project.main_file)}</span>
        </div>
        <div class="statusbar-group">
          <span id="sb-rev">${i(m("rev"))} #${e.project.revision}</span>
          <span>RustLaTex · MIT</span>
        </div>
      </footer>
    </div>
    <div id="modal-root"></div>
    <input type="file" id="hidden-file-upload" multiple style="display:none" />
  `;let d=null,f=null,v=null,$=0,r=null,y=!1;window.__rustlatexGetFullDoc=()=>r?r.getText():null;function w(n){return e.accessRevoked||!d||d.readyState!==WebSocket.OPEN?!1:(d.send(JSON.stringify(n)),!0)}function T(){const n=document.getElementById("sync-badge");if(!n)return;e.syncStatus==="revoked"?(n.className="badge red",n.innerHTML=`<span class="dot"></span> ${i(m("revoked"))}`):e.syncStatus==="offline"?(n.className="badge amber",n.innerHTML=`<span class="dot"></span> ${i(m("offline"))}`):e.syncStatus==="syncing"?(n.className="badge amber",n.innerHTML=`<span class="dot"></span> ${i(m("syncing"))}`):e.syncStatus==="synced"?(n.className="badge accent",n.innerHTML=`<span class="dot"></span> ${i(m("synced"))} · #${e.project.revision}`):(n.className="badge",n.innerHTML=`<span class="dot"></span> ${i(m("connecting"))}`);const p=document.getElementById("sb-rev");p&&(p.textContent=`${m("rev")} #${e.project.revision}`)}function I(){if(y||e.accessRevoked||d&&(d.readyState===WebSocket.OPEN||d.readyState===WebSocket.CONNECTING))return;const p=`${window.location.protocol==="https:"?"wss:":"ws:"}//${window.location.host}/ws/projects/${encodeURIComponent(o)}`;d=new WebSocket(p),d.onopen=()=>{$=0,e.syncStatus=r!=null&&r.hasPendingEdits()?"syncing":"synced",T(),r&&r.requestServerSync()},d.onmessage=async u=>{let s;try{s=JSON.parse(u.data)}catch{return}switch(s.type){case"welcome":typeof s.revision=="number"&&(e.project.revision=s.revision),s.last_good_revision!==void 0&&(e.project.last_good_revision=s.last_good_revision),T(),z();break;case"presence":e.onlinePeers=s.peers||[],k();break;case"sync_state":typeof s.revision=="number"&&(e.project.revision=s.revision),r&&r.fileId===s.file_id&&r.handleServerSyncState(s.update_b64,s.server_sv_b64),T();break;case"ack":typeof s.revision=="number"&&(e.project.revision=s.revision),r&&r.fileId===s.file_id&&r.handleAck(s.client_msg_id),T(),z();break;case"doc_update":if(typeof s.revision=="number"&&(e.project.revision=s.revision),r&&r.fileId===s.file_id)r.handleRemoteUpdate(s.update_b64);else{const a=e.files.find(l=>l.id===s.file_id);a&&!a.is_binary&&_(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(a.id)}`).then(l=>{typeof l.content=="string"&&(e.filesContentMap[a.path]=l.content,H())}).catch(()=>{})}T(),z();break;case"awareness_update":r&&r.fileId===s.file_id&&r.handleRemoteAwareness(s.update_b64);break;case"awareness_remove":r&&r.fileId===s.file_id&&r.handleRemoveAwareness(s.client_ids);break;case"file_changed":case"files_uploaded":case"project_restored":await R(s.type==="project_restored"),s.type==="project_restored"&&x(`Restored snapshot by ${s.restored_by||"teammate"}`);break;case"project_updated":if(s.project){e.project=s.project;const a=document.getElementById("proj-title");a&&document.activeElement!==a&&(a.value=e.project.title);const l=document.getElementById("sb-main");l&&(l.textContent=`Main: ${e.project.main_file}`),M(),H()}break;case"build_started":e.isCompiling=!0,e.latestBuild=s.build,se();break;case"build_finished":e.isCompiling=!1,e.latestBuild=s.build,s.project&&(e.project=s.project),e.pdfCacheBust=Date.now(),se(),le(s.build.status==="failed"),z(),e.previewMode==="pdf"&&J();break;case"comment_added":s.comment&&!e.comments.some(a=>a.id===s.comment.id)&&(e.comments.unshift(s.comment),re(),e.sidebarTab==="comments"&&M());break;case"comment_updated":s.comment&&(e.comments=e.comments.map(a=>a.id===s.comment.id?s.comment:a),re(),e.sidebarTab==="comments"&&M());break;case"comment_deleted":e.comments=e.comments.filter(a=>a.id!==s.comment_id),re(),e.sidebarTab==="comments"&&M();break;case"snapshot_created":s.snapshot&&!e.snapshots.some(a=>a.id===s.snapshot.id)&&e.snapshots.unshift(s.snapshot);break;case"chat_message":s.message&&!e.chatMessages.some(a=>a.id===s.message.id)&&(e.chatMessages.push(s.message),e.sidebarTab==="chat"?M():s.message.author_member_id!==e.me.id&&(e.unreadChat++,xe()));break;case"member_joined":s.member&&!e.members.some(a=>a.id===s.member.id)&&(e.members.push(s.member),x(`${s.member.display_name} joined the project`));break;case"member_revoked":e.members=e.members.map(a=>a.id===s.member_id?{...a,revoked_at:new Date().toISOString()}:a);break;case"revoked":B();break}},d.onclose=u=>{if(y)return;if(r==null||r.handleDisconnected(),u.code===4003||e.accessRevoked){B();return}e.syncStatus="offline",T();const s=Math.min(1e3*Math.pow(1.6,$++),8e3);f=setTimeout(I,s)}}function B(){e.accessRevoked=!0,e.syncStatus="revoked",f&&clearTimeout(f),T();const n=document.getElementById("revoked-banner");n&&(n.style.display="flex")}const N=()=>{e.accessRevoked||I()},ae=()=>{e.accessRevoked||(e.syncStatus="offline",T())};window.addEventListener("online",N),window.addEventListener("offline",ae),Ee=()=>{y=!0,delete window.__rustlatexGetFullDoc,f&&clearTimeout(f),v&&clearTimeout(v),window.removeEventListener("online",N),window.removeEventListener("offline",ae),r&&(r.destroy(),r=null),d&&(d.onclose=null,d.close(),d=null)};function oe(){const{outline:n,labels:p}=zt(e.filesContentMap),{entries:u}=je(e.filesContentMap),s=e.files.filter(l=>l.path.toLowerCase().endsWith(".tex")).map(l=>l.path),a=e.files.filter(l=>/\.(png|jpe?g|webp|svg|gif|pdf)$/i.test(l.path)).map(l=>l.path);return{outline:n,labels:p,citations:u,texFiles:s,imageFiles:a}}function W(n,p=null){const u=e.files.find(h=>h.id===n);if(!u)return;if(e.activeFileId===n&&r&&r.docEpoch===(u.doc_epoch||1)&&!u.is_binary){p&&r.jumpToLine(p);return}r&&(r.destroy(),r=null),e.activeFileId=n;const a=document.getElementById("editor-mount"),l=document.getElementById("active-file-label");if(l&&(l.textContent=u.path),M(),u.is_binary){const h=`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(u.id)}/raw`,g=u.mime_type.startsWith("image/");a.innerHTML=`
        <div class="binary-viewer">
          ${g?`<img src="${h}" alt="${i(u.path)}" />`:'<div style="font-size:48px">📎</div>'}
          <div style="font-family:var(--font-mono);font-size:13px">${i(u.path)} (${(u.size_bytes/1024).toFixed(1)} KB)</div>
          <div style="display:flex;gap:8px">
            <button id="btn-copy-img-tex" class="primary sm">Copy \\includegraphics</button>
            <a href="${h}" download="${i(u.path.split("/").pop())}" style="text-decoration:none"><button class="sm">Download</button></a>
          </div>
        </div>
      `,document.getElementById("btn-copy-img-tex").onclick=()=>{var P;const E=`\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{${u.path}}
\\caption{Caption}
\\end{figure}`;(P=navigator.clipboard)==null||P.writeText(E),x("Copied \\includegraphics figure snippet!")};return}r=new jt({mountEl:a,projectId:o,member:e.me,fileId:u.id,filePath:u.path,docEpoch:u.doc_epoch||1,readOnly:e.isReadOnly,fontSize:e.fontSize,wordWrap:e.wordWrap,sendWs:w,getProjectMeta:oe,onTextChange:h=>{e.filesContentMap[u.path]=h,e.wordCount=_t(h);const g=document.getElementById("sb-words");g&&(g.textContent=`${e.wordCount} ${m("words")}`),H(),(e.sidebarTab==="outline"||e.sidebarTab==="bibtex")&&Be(),e.autoCompile&&!e.accessRevoked&&(clearTimeout(v),v=setTimeout(()=>{!e.isCompiling&&!y&&ee(!0)},1200))},onCursorChange:h=>{e.cursor=h;const g=document.getElementById("sb-pos");g&&(g.textContent=`Ln ${h.line}, Col ${h.col}`),A(u.path,h.line)},onMathAtCursor:h=>{const g=document.getElementById("math-float");if(!g)return;if(!h||!h.tex){g.style.display="none";return}const E=Fe(e.filesContentMap);g.innerHTML=`<div class="math-float-label">Live KaTeX Preview</div>${At(h.tex,h.displayMode,E)}`,g.style.display="block"},onSyncStateChange:h=>{e.accessRevoked||(e.syncStatus=h,T())},onCompileShortcut:()=>ee(!1),onCommandPaletteShortcut:()=>ie(),onProjectSearchShortcut:()=>{e.sidebarTab="search",M(),setTimeout(()=>{var h;return(h=document.getElementById("proj-search-input"))==null?void 0:h.focus()},40)}}),p&&setTimeout(()=>r==null?void 0:r.jumpToLine(p),80)}function V(n,p=null){const u=e.files.find(s=>s.path===n);u&&W(u.id,p)}async function R(n=!1){try{const p=await _(`/api/projects/${encodeURIComponent(o)}`);e.project=p.project,e.files=p.files||[];const u={};await Promise.all(e.files.filter(l=>!l.is_binary).map(async l=>{if(!n&&r&&r.fileId===l.id){u[l.path]=r.getText();return}const h=await _(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(l.id)}`);typeof h.content=="string"&&(u[l.path]=h.content)})),e.filesContentMap=u;const s=e.files.find(l=>l.id===e.activeFileId),a=s&&r&&r.docEpoch!==(s.doc_epoch||1);if(n||a||!s){r&&(r.destroy(),r=null);const l=s||e.files.find(h=>h.path===e.project.main_file)||e.files[0];l&&W(l.id)}else M();H(),T()}catch{}}let F=null;function H(){e.previewMode==="instant"&&(clearTimeout(F),F=setTimeout(()=>{J()},20))}function A(n,p){if(e.previewMode!=="instant")return;const u=document.querySelector("#preview-body .paper-sheet");if(!u)return;const s=u.querySelectorAll("[data-src-file][data-src-line]");let a=null,l=-1;for(const h of s){if(h.getAttribute("data-src-file")!==n)continue;const g=Number(h.getAttribute("data-src-line"));g<=p&&g>=l&&(l=g,a=h)}u.querySelectorAll(".paper-src-active").forEach(h=>h.classList.remove("paper-src-active")),a&&a.classList.add("paper-src-active")}function z(){const n=document.getElementById("preview-meta"),p=document.getElementById("preview-banner-slot");if(!n||!p)return;const u=e.latestBuild,s=e.project.last_good_revision,a=e.project.revision;let l=[];s!=null&&l.push(`<span class="badge accent">PDF rev #${s}</span>`),u&&u.duration_ms!=null&&l.push(`<span class="badge">${i(u.engine)} · ${u.duration_ms}ms</span>`),n.innerHTML=l.join("");let h="";if(u&&u.status==="failed"){const P=(u.diagnostics||[]).filter(C=>C.severity==="error").length;h=`
        <div class="preview-banner red">
          <span>✕ ${i(m("failedPdfBanner"))} (build rev #${u.source_revision}, ${P} error${P===1?"":"s"}${s!=null?` · showing rev #${s}`:""})</span>
          <button id="btn-show-errors" class="sm danger">View Errors</button>
        </div>
      `}else s!=null&&a>s&&(h=`
        <div class="preview-banner amber">
          <span>⚠ ${i(m("stalePdfBanner"))} (PDF #${s} → Doc #${a})</span>
          <button id="btn-banner-recompile" class="sm primary">Recompile</button>
        </div>
      `);p.innerHTML=h;const g=document.getElementById("btn-show-errors");g&&(g.onclick=()=>{e.diagCollapsed=!1,le(!0)});const E=document.getElementById("btn-banner-recompile");E&&(E.onclick=()=>ee())}function J(){const n=document.getElementById("preview-body");if(!n)return;if(e.previewMode==="instant"){const u=n.querySelector(".preview-scroll"),s=u?u.scrollTop:0,a=Ut({mainFile:e.project.main_file,filesContentMap:e.filesContentMap,fileEntries:e.files,projectId:o});n.innerHTML=`<div class="preview-scroll">${a}</div>`;const l=n.querySelector(".preview-scroll");l&&(l.scrollTop=s,l.onclick=h=>{const g=h.target.closest("[data-src-line]");if(!g)return;const E=g.getAttribute("data-src-file"),P=Number(g.getAttribute("data-src-line"));E&&P&&V(E,P)});return}if(!e.project.last_good_build_id){n.innerHTML=`
        <div class="pdf-empty">
          <div style="font-size:40px">📄</div>
          <div>${i(m("noPdfYet"))}</div>
          <button id="btn-empty-compile" class="primary">▶ ${i(m("compile"))}</button>
        </div>
      `,document.getElementById("btn-empty-compile").onclick=()=>ee();return}const p=`/api/projects/${encodeURIComponent(o)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}&t=${e.pdfCacheBust}`;n.innerHTML=`<iframe class="pdf-frame" src="${p}" title="Compiled PDF"></iframe>`}function se(){const n=document.getElementById("btn-compile");n&&(n.disabled=e.isCompiling||e.accessRevoked,n.textContent=e.isCompiling?`⏳ ${m("compiling")}`:`▶ ${m("compile")}`)}async function ee(n=!1){var p,u,s;if(!(e.isCompiling||e.accessRevoked)){e.isCompiling=!0,se();try{r&&r.hasPendingEdits()&&await r.waitForPersisted(5e3);const a=((p=document.getElementById("engine-select"))==null?void 0:p.value)||e.project.compiler,l=await _(`/api/projects/${encodeURIComponent(o)}/builds`,{method:"POST",body:{engine:a}});if(l.status==="joined_in_flight"){n||x("Joining active team build…");return}e.latestBuild=l.build,l.project&&(e.project=l.project),e.pdfCacheBust=Date.now(),l.build.status==="succeeded"?n||(e.previewMode="pdf",(u=document.getElementById("mode-instant"))==null||u.classList.remove("active"),(s=document.getElementById("mode-pdf"))==null||s.classList.add("active"),x(`PDF compiled in ${l.build.duration_ms}ms (${l.build.engine})`)):x("Build failed — check diagnostics below"),le(l.build.status==="failed"),z(),J()}catch(a){x(a.message)}finally{e.isCompiling=!1,se()}}}function le(n=!1){var E,P;n&&(e.diagCollapsed=!1);const p=document.getElementById("diag-drawer"),u=document.getElementById("diag-header"),s=document.getElementById("diag-body");if(!p||!u||!s)return;const a=((E=e.latestBuild)==null?void 0:E.diagnostics)||[],l=a.filter(C=>C.severity==="error").length,h=a.filter(C=>C.severity==="warning").length;p.classList.toggle("collapsed",e.diagCollapsed),u.innerHTML=`
      <div style="display:flex;align-items:center;gap:8px">
        <span>${e.diagCollapsed?"▸":"▾"} ${i(m("diagnostics"))}</span>
        ${l?`<span class="badge red">${l} errors</span>`:""}
        ${h?`<span class="badge amber">${h} warnings</span>`:""}
        ${!l&&!h&&e.latestBuild?'<span class="badge accent">✓ Clean</span>':""}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-toggle-raw-log" class="ghost sm">${e.diagShowRaw?m("diagnostics"):m("rawLog")}</button>
      </div>
    `,u.onclick=C=>{C.target.closest("#btn-toggle-raw-log")||(e.diagCollapsed=!e.diagCollapsed,le())};const g=document.getElementById("btn-toggle-raw-log");if(g&&(g.onclick=C=>{C.stopPropagation(),e.diagShowRaw=!e.diagShowRaw,e.diagCollapsed=!1,le()}),e.diagCollapsed){s.style.display="none";return}if(s.style.display="block",e.diagShowRaw){s.innerHTML=`<pre class="raw-log-pre">${i(((P=e.latestBuild)==null?void 0:P.log_text)||"No build log yet.")}</pre>`;return}if(a.length===0){s.innerHTML=`<div style="padding:12px;color:var(--text-muted);font-size:12.5px">${i(m("noErrors"))}</div>`;return}s.innerHTML=`
      <div class="diag-list">
        ${a.map((C,q)=>`
          <div class="diag-row ${i(C.severity)}" data-diag-idx="${q}">
            <span class="badge ${C.severity==="error"?"red":"amber"}" style="flex-shrink:0">${i(C.file)}${C.line?`:${C.line}`:""}</span>
            <div style="min-width:0;flex:1">
              <div>${i(C.message)}</div>
              ${C.context?`<code style="font-size:11px;color:var(--text-muted)">${i(C.context)}</code>`:""}
              ${C.hint?`<div class="diag-hint">💡 ${i(C.hint)}</div>`:""}
            </div>
            ${C.quick_fix&&!e.isReadOnly?`<button class="sm primary btn-quick-fix" data-diag-idx="${q}" style="flex-shrink:0">✨ ${i(C.quick_fix.label)}</button>`:""}
          </div>
        `).join("")}
      </div>
    `,s.querySelectorAll(".diag-row").forEach(C=>{C.onclick=q=>{if(q.target.closest(".btn-quick-fix"))return;const D=a[Number(C.dataset.diagIdx)];D&&V(D.file,D.line||1)}}),s.querySelectorAll(".btn-quick-fix").forEach(C=>{C.onclick=async q=>{q.stopPropagation();const D=a[Number(C.dataset.diagIdx)];D&&D.quick_fix&&await be(D.quick_fix)}})}async function be(n){try{if(n.action==="switch_engine"){const p=document.getElementById("engine-select");p&&(p.value=n.text),e.me.role==="owner"&&await _(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{compiler:n.text}}),x(`Switched engine to ${n.text}`);return}if(n.action==="create_file"){const p=await _(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:n.file,content:n.text}});await R(),W(p.file.id),x(`Created ${n.file}`);return}if(n.action==="add_bib_stub"){const p=e.files.find(a=>a.path.toLowerCase().endsWith(".bib")),u=p?p.path:n.file,s=e.filesContentMap[u]||"";await _(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:u,content:s+n.text}}),await R(),x(`Added citation stub to ${u}`);return}V(n.file,n.line||1),setTimeout(()=>{r&&(n.action==="replace_line"&&n.line?r.replaceLine(n.line,n.text):n.action==="insert_line"&&n.line&&r.insertLineBefore(n.line,n.text),x(`Applied quick fix: ${n.label}`))},90)}catch(p){x(p.message)}}let ge=null;function Be(){clearTimeout(ge),ge=setTimeout(M,250)}function re(){const n=e.comments.filter(u=>!u.resolved).length,p=document.getElementById("comments-badge");p&&(p.style.display=n>0?"grid":"none",p.textContent=String(n))}function xe(){const n=document.getElementById("chat-badge");n&&(n.style.display=e.unreadChat>0?"grid":"none",n.textContent=String(e.unreadChat))}function M(){var u;const n=document.getElementById("sidebar-header"),p=document.getElementById("sidebar-content");if(!(!n||!p)){if(document.querySelectorAll(".rail-btn").forEach(s=>{s.classList.toggle("active",s.dataset.tab===e.sidebarTab)}),e.sidebarTab==="files"){n.innerHTML=`
        <span>${i(m("tabFiles"))}</span>
        <div style="display:flex;gap:4px">
          <button id="btn-new-file" class="sm" title="${i(m("newFile"))}">+ File</button>
          <button id="btn-upload-file" class="sm" title="${i(m("uploadFile"))}">↑</button>
        </div>
      `,document.getElementById("btn-new-file").onclick=async()=>{const l=prompt("New file path (e.g. sections/results.tex or refs.bib):");if(!(!l||!l.trim()))try{const h=await _(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:l.trim(),content:""}});await R(),W(h.file.id)}catch(h){x(h.message)}},document.getElementById("btn-upload-file").onclick=()=>{document.getElementById("hidden-file-upload").click()};const s=new Map;for(const l of e.files){const h=l.path.lastIndexOf("/"),g=h>=0?l.path.slice(0,h):"";s.has(g)||s.set(g,[]),s.get(g).push(l)}let a="";for(const[l,h]of s.entries()){l&&(a+=`<div class="folder-label">📂 ${i(l)}/</div>`);for(const g of h){const E=g.path===e.project.main_file,P=g.id===e.activeFileId,C=l?g.path.slice(l.length+1):g.path,q=g.is_binary?"🖼":g.path.endsWith(".bib")?"📚":"📄";a+=`
            <div class="file-item ${P?"active":""}" data-file-id="${i(g.id)}" style="${l?"padding-left:18px":""}">
              <div class="file-item-left">
                <span>${q}</span>
                <span class="file-name" title="${i(g.path)}">${i(C)}</span>
                ${E?`<span class="badge accent" style="font-size:9.5px;padding:0 5px">${i(m("mainBadge"))}</span>`:""}
              </div>
              <div class="file-item-actions">
                ${e.me.role==="owner"&&!g.is_binary&&g.path.endsWith(".tex")&&!E?`<button class="icon-mini btn-set-main" data-path="${i(g.path)}" title="${i(m("setMainFile"))}">★</button>`:""}
                <button class="icon-mini btn-rename-file" data-id="${i(g.id)}" data-path="${i(g.path)}" title="${i(m("rename"))}">✎</button>
                <button class="icon-mini btn-del-file" data-id="${i(g.id)}" data-path="${i(g.path)}" title="${i(m("deleteBtn"))}">×</button>
              </div>
            </div>
          `}}p.innerHTML=a,p.querySelectorAll(".file-item").forEach(l=>{l.onclick=h=>{h.target.closest("button")||W(l.dataset.fileId)}}),p.querySelectorAll(".btn-set-main").forEach(l=>{l.onclick=async h=>{h.stopPropagation();try{const g=await _(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{main_file:l.dataset.path}});e.project=g.project,document.getElementById("sb-main").textContent=`Main: ${e.project.main_file}`,M(),H(),x(`Main file set to ${l.dataset.path}`)}catch(g){x(g.message)}}}),p.querySelectorAll(".btn-rename-file").forEach(l=>{l.onclick=async h=>{h.stopPropagation();const g=prompt("Rename file to:",l.dataset.path);if(!(!g||g.trim()===l.dataset.path))try{await _(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(l.dataset.id)}`,{method:"PATCH",body:{new_path:g.trim()}}),await R()}catch(E){x(E.message)}}}),p.querySelectorAll(".btn-del-file").forEach(l=>{l.onclick=async h=>{if(h.stopPropagation(),!!confirm(`Delete ${l.dataset.path}?`))try{await _(`/api/projects/${encodeURIComponent(o)}/files/${encodeURIComponent(l.dataset.id)}`,{method:"DELETE"}),await R()}catch(g){x(g.message)}}});return}if(e.sidebarTab==="search"){n.innerHTML=`<span>${i(m("tabSearch"))}</span>`,p.innerHTML=`
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <input type="text" id="proj-search-input" value="${i(e.searchQuery)}" placeholder="${i(m("searchPlaceholder"))}" style="width:100%;font-size:12px" />
          ${e.isReadOnly?"":`<div style="display:flex;gap:5px">
                  <input type="text" id="proj-replace-input" placeholder="${i(m("replacePlaceholder"))}" style="flex:1;min-width:0;font-size:12px" />
                  <button id="btn-replace-file" class="sm">${i(m("replaceAllBtn"))}</button>
                </div>`}
        </div>
        <div id="proj-search-results"></div>
      `;const s=()=>{var P;const l=(((P=document.getElementById("proj-search-input"))==null?void 0:P.value)||"").trim();e.searchQuery=l;const h=document.getElementById("proj-search-results");if(!h)return;if(!l){h.innerHTML='<p style="color:var(--text-muted);font-size:12px">Type to search across all .tex and .bib files.</p>';return}const g=l.toLowerCase(),E=[];for(const[C,q]of Object.entries(e.filesContentMap)){const D=q.split(`
`);for(let he=0;he<D.length&&!(D[he].toLowerCase().includes(g)&&(E.push({file:C,line:he+1,text:D[he].trim().slice(0,110)}),E.length>=120));he++);if(E.length>=120)break}h.innerHTML=E.length===0?'<p style="color:var(--text-muted);font-size:12px">No matches found.</p>':`<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">${E.length} match${E.length===1?"":"es"}</div>`+E.map((C,q)=>`
              <div class="search-hit" data-hit="${q}">
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent)">${i(C.file)}:${C.line}</div>
                <div style="color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${i(C.text)}</div>
              </div>
            `).join(""),h.querySelectorAll(".search-hit").forEach(C=>{C.onclick=()=>{const q=E[Number(C.dataset.hit)];q&&V(q.file,q.line)}})};document.getElementById("proj-search-input").oninput=s;const a=document.getElementById("btn-replace-file");a&&(a.onclick=()=>{const l=document.getElementById("proj-search-input").value,h=document.getElementById("proj-replace-input").value;if(!l||!r)return;const g=r.replaceAllText(l,h,!1);x(`Replaced ${g} occurrence${g===1?"":"s"} in current file`),s()}),s();return}if(e.sidebarTab==="outline"){const{outline:s}=oe();n.innerHTML=`<span>${i(m("tabOutline"))}</span><span class="badge">${s.length}</span>`,p.innerHTML=s.length===0?'<p style="color:var(--text-muted);font-size:12px;padding:8px">No sections found yet.</p>':s.map((a,l)=>`
              <div class="outline-item outline-l${a.level}" data-idx="${l}" title="${i(a.file)}:${a.line}">
                ${i(a.title)}
              </div>
            `).join(""),p.querySelectorAll(".outline-item").forEach(a=>{a.onclick=()=>{const l=s[Number(a.dataset.idx)];l&&V(l.file,l.line)}});return}if(e.sidebarTab==="bibtex"){const{entries:s}=je(e.filesContentMap);n.innerHTML=`
        <span>${i(m("tabBibtex"))}</span>
        <div style="display:flex;gap:4px">
          ${e.isReadOnly?"":`<button id="btn-format-bib" class="sm" title="${i(m("formatBib"))}">✨</button>`}
          ${e.isReadOnly?"":'<button id="btn-add-bib" class="sm">+ Add</button>'}
        </div>
      `;const a=document.getElementById("btn-add-bib");a&&(a.onclick=()=>de());const l=document.getElementById("btn-format-bib");l&&(l.onclick=async()=>{var P;const E=e.files.find(C=>C.path.toLowerCase().endsWith(".bib"));if(!E){x("No .bib file in project");return}try{const C=e.filesContentMap[E.path]||"",q=await _(`/api/projects/${encodeURIComponent(o)}/bibtex/format`,{method:"POST",body:{content:C}});await _(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:E.path,content:q.formatted}}),await R(),M();const D=(P=q.duplicate_keys)!=null&&P.length?` (Duplicates: ${q.duplicate_keys.join(", ")})`:"";x(`Formatted ${q.entry_count} BibTeX entries${D}`)}catch(C){x(C.message)}}),p.innerHTML=`
        ${e.isReadOnly?"":`<form id="doi-lookup-form" style="display:flex;gap:4px;margin-bottom:8px">
                <input type="text" id="doi-input" placeholder="${i(m("doiPlaceholder"))}" style="flex:1;min-width:0;padding:5px 7px;font-size:11.5px" />
                <button type="submit" class="primary sm">${i(m("fetchCite"))}</button>
              </form>`}
        <input type="text" id="bib-filter" placeholder="Filter citations…" style="width:100%;margin-bottom:8px;padding:5px 8px;font-size:12px" />
        <div id="bib-list"></div>
      `;const h=document.getElementById("doi-lookup-form");h&&(h.onsubmit=async E=>{E.preventDefault();const P=document.getElementById("doi-input").value.trim();if(P)try{x("Fetching BibTeX from DOI / arXiv…");const C=await _(`/api/projects/${encodeURIComponent(o)}/bibtex/lookup`,{method:"POST",body:{query:P,append_to_bib:!0}});document.getElementById("doi-input").value="",await R(),M(),x(`Imported @${C.citation.key} into ${C.appended_to}`)}catch(C){x(C.message)}});const g=(E="")=>{const P=E.toLowerCase(),C=s.filter(D=>!P||D.key.toLowerCase().includes(P)||D.title.toLowerCase().includes(P)||D.author.toLowerCase().includes(P)),q=document.getElementById("bib-list");q&&(q.innerHTML=C.length===0?'<p style="color:var(--text-muted);font-size:12px">No BibTeX entries.</p>':C.map(D=>`
              <div class="bib-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <code style="font-size:11.5px;color:var(--accent)">${i(D.key)}</code>
                  <button class="sm btn-cite-insert" data-key="${i(D.key)}">\\cite</button>
                </div>
                <div style="font-size:12px;font-weight:600">${i(D.title||"(Untitled)")}</div>
                <div style="font-size:11px;color:var(--text-muted)">${i(D.author)} ${D.year?`(${i(D.year)})`:""}</div>
              </div>
            `).join(""),q.querySelectorAll(".btn-cite-insert").forEach(D=>{D.onclick=()=>r==null?void 0:r.insertText(`\\cite{${D.dataset.key}}`)}))};g(),document.getElementById("bib-filter").oninput=E=>g(E.target.value);return}if(e.sidebarTab==="symbols"){n.innerHTML=`<span>${i(m("tabSymbols"))}</span>`;const s=qt.map(a=>`
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin:6px 0 4px">${i(a.name)}</div>
          <div class="symbol-grid">
            ${a.items.map(([l,h])=>`<button class="symbol-btn" data-tex="${i(h)}" title="${i(h)}">${i(l)}</button>`).join("")}
          </div>
        `).join("");p.innerHTML=s+Ft(e.tbRows,e.tbCols),p.querySelectorAll(".symbol-btn").forEach(a=>{a.onclick=()=>r==null?void 0:r.insertText(a.dataset.tex)}),document.getElementById("tb-resize").onclick=()=>{e.tbRows=Math.max(2,Math.min(8,Number(document.getElementById("tb-rows").value)||3)),e.tbCols=Math.max(2,Math.min(6,Number(document.getElementById("tb-cols").value)||3)),M()},document.getElementById("tb-insert").onclick=()=>{const a={};p.querySelectorAll(".tb-cell").forEach(h=>{a[`${h.dataset.r}:${h.dataset.c}`]=h.value});const l=Ot(e.tbRows,e.tbCols,a);r==null||r.insertText(l),x("Inserted booktabs table!")};return}if(e.sidebarTab==="comments"){n.innerHTML=`<span>${i(m("tabComments"))}</span><span class="badge">${e.comments.length}</span>`;const s=((u=e.files.find(a=>a.id===e.activeFileId))==null?void 0:u.path)||e.project.main_file;p.innerHTML=`
        <form id="comment-form" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
          <div style="font-size:11px;color:var(--text-muted)">On <code>${i(s)}:${e.cursor.line}</code></div>
          <textarea id="comment-input" rows="2" placeholder="${i(m("commentPlaceholder"))}" required></textarea>
          <button type="submit" class="primary sm" style="justify-content:center">${i(m("addComment"))}</button>
        </form>
        <div>
          ${e.comments.length===0?'<p style="color:var(--text-muted);font-size:12px">No review comments yet.</p>':e.comments.map(a=>`
              <div class="comment-card ${a.resolved?"resolved":""}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:12px;color:${i(a.author_color)}">${i(a.author_name)}</span>
                  <button class="ghost sm btn-jump-comment" data-file="${i(a.file_path)}" data-line="${a.line_number}" style="font-size:11px;padding:1px 5px">${i(a.file_path)}:${a.line_number}</button>
                </div>
                <div style="font-size:12.5px;white-space:pre-wrap">${i(a.body)}</div>
                <div style="display:flex;gap:5px;justify-content:flex-end">
                  <button class="sm btn-resolve-comment" data-id="${i(a.id)}" data-next="${!a.resolved}">${i(a.resolved?m("reopen"):m("resolve"))}</button>
                  <button class="sm danger btn-del-comment" data-id="${i(a.id)}">×</button>
                </div>
              </div>
            `).join("")}
        </div>
      `,document.getElementById("comment-form").onsubmit=async a=>{a.preventDefault();const l=document.getElementById("comment-input").value.trim();if(l)try{const h=await _(`/api/projects/${encodeURIComponent(o)}/comments`,{method:"POST",body:{file_path:s,line_number:r?r.getCurrentLine():e.cursor.line,body:l}});e.comments.some(g=>g.id===h.comment.id)||e.comments.unshift(h.comment),re(),M()}catch(h){x(h.message)}},p.querySelectorAll(".btn-jump-comment").forEach(a=>{a.onclick=()=>V(a.dataset.file,Number(a.dataset.line))}),p.querySelectorAll(".btn-resolve-comment").forEach(a=>{a.onclick=async()=>{try{const l=await _(`/api/projects/${encodeURIComponent(o)}/comments/${encodeURIComponent(a.dataset.id)}`,{method:"PATCH",body:{resolved:a.dataset.next==="true"}});e.comments=e.comments.map(h=>h.id===l.comment.id?l.comment:h),re(),M()}catch(l){x(l.message)}}}),p.querySelectorAll(".btn-del-comment").forEach(a=>{a.onclick=async()=>{try{await _(`/api/projects/${encodeURIComponent(o)}/comments/${encodeURIComponent(a.dataset.id)}`,{method:"DELETE"}),e.comments=e.comments.filter(l=>l.id!==a.dataset.id),re(),M()}catch(l){x(l.message)}}});return}if(e.sidebarTab==="chat"){e.unreadChat=0,xe(),n.innerHTML=`<span>${i(m("tabChat"))}</span><span class="badge">${e.chatMessages.length}</span>`,p.innerHTML=`
        <div class="chat-wrap">
          <div class="chat-feed" id="chat-feed">
            ${e.chatMessages.length===0?'<p style="color:var(--text-muted);font-size:12px">No messages yet. Say hi to your co-authors!</p>':e.chatMessages.map(a=>`
                <div class="chat-bubble">
                  <div class="chat-meta">
                    <strong style="color:${i(a.author_color)}">${i(a.author_name)}</strong>
                    <span style="color:var(--text-dim)">${new Date(a.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
                  </div>
                  <div style="white-space:pre-wrap;word-break:break-word">${i(a.body)}</div>
                </div>
              `).join("")}
          </div>
          <form id="chat-form" style="display:flex;gap:5px">
            <input type="text" id="chat-input" placeholder="${i(m("chatPlaceholder"))}" style="flex:1;min-width:0;font-size:12px" required />
            <button type="submit" class="primary sm">Send</button>
          </form>
        </div>
      `;const s=document.getElementById("chat-feed");s&&(s.scrollTop=s.scrollHeight),document.getElementById("chat-form").onsubmit=async a=>{a.preventDefault();const l=document.getElementById("chat-input"),h=l.value.trim();if(h){l.value="";try{const g=await _(`/api/projects/${encodeURIComponent(o)}/chat`,{method:"POST",body:{body:h}});e.chatMessages.some(E=>E.id===g.message.id)||e.chatMessages.push(g.message),M()}catch(g){x(g.message)}}}}}}function k(){const n=document.getElementById("avatar-stack");if(!n)return;const p=new Map;for(const u of e.onlinePeers)p.set(u.member_id,u);n.innerHTML=Array.from(p.values()).map(u=>{var l;const s=(u.display_name||"?").split(/\s+/).map(h=>h[0]).join("").slice(0,2).toUpperCase(),a=((l=e.files.find(h=>h.id===u.active_file_id))==null?void 0:l.path)||"";return`<div class="avatar-pill" data-file-id="${i(u.active_file_id||"")}" style="background:${i(u.color)}" title="${i(u.display_name)}${a?` — editing ${i(a)}`:""}">${i(s)}</div>`}).join(""),n.querySelectorAll(".avatar-pill").forEach(u=>{u.onclick=()=>{u.dataset.fileId&&W(u.dataset.fileId)}})}function L(){const n=document.getElementById("modal-root");n&&(n.innerHTML="")}function b(n,p,u=!1){const s=document.getElementById("modal-root");s.innerHTML=`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal ${u?"wide":""}">
          <div class="modal-header">
            <span>${i(n)}</span>
            <button id="modal-close" class="ghost sm">✕</button>
          </div>
          <div class="modal-body" id="modal-body">${p}</div>
        </div>
      </div>
    `,document.getElementById("modal-close").onclick=L,document.getElementById("modal-backdrop").onclick=a=>{a.target.id==="modal-backdrop"&&L()}}async function j(){try{const a=await _(`/api/projects/${encodeURIComponent(o)}/members`);if(e.members=a.members||[],e.me.role==="owner"){const l=await _(`/api/projects/${encodeURIComponent(o)}/invites`);e.invites=l.invites||[]}}catch(a){x(a.message);return}const n=e.me.role==="owner",p=e.members.map(a=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px">
        <div style="display:flex;align-items:center;gap:9px">
          <div class="avatar-pill" style="background:${i(a.color)}">${i((a.display_name||"?")[0].toUpperCase())}</div>
          <div>
            <div style="font-weight:600">${i(a.display_name)} ${a.id===e.me.id?"(You)":""}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${i(a.role)} ${a.revoked_at?"· Revoked":""}</div>
          </div>
        </div>
        ${n&&a.role!=="owner"&&!a.revoked_at?`<button class="danger sm btn-revoke-member" data-id="${i(a.id)}">${i(m("revoke"))}</button>`:a.revoked_at?'<span class="badge red">Revoked</span>':`<span class="badge accent">${i(a.role)}</span>`}
      </div>
    `).join(""),u=n?`
      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>${i(m("createInvite"))}</strong>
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
          <button type="submit" class="primary sm">${i(m("createInvite"))}</button>
        </form>
        <div id="new-invite-link-box"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${i(m("activeInvites"))}</strong>
        ${e.invites.length===0?'<span style="color:var(--text-muted);font-size:12px">No invite links created yet.</span>':e.invites.map(a=>`
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;font-size:12.2px">
                <div>
                  <strong>${i(a.label||"Invite")}</strong>
                  <div style="color:var(--text-muted);font-size:11.5px">Used ${a.use_count}${a.max_uses?`/${a.max_uses}`:""} · Expires ${new Date(a.expires_at).toLocaleString()}</div>
                </div>
                ${a.revoked_at?'<span class="badge red">Deactivated</span>':`<button class="danger sm btn-revoke-invite" data-id="${i(a.id)}">${i(m("revoke"))}</button>`}
              </div>
            `).join("")}
      </div>
    `:"";b(m("share"),`
      ${u}
      <div style="display:flex;flex-direction:column;gap:6px">
        <strong>${i(m("members"))} (${e.members.filter(a=>!a.revoked_at).length})</strong>
        ${p}
      </div>
    `);const s=document.getElementById("invite-create-form");s&&(s.onsubmit=async a=>{var C;a.preventDefault();const l=document.getElementById("inv-label").value.trim(),h=((C=document.getElementById("inv-role"))==null?void 0:C.value)||"editor",g=Number(document.getElementById("inv-exp").value),E=document.getElementById("inv-max").value.trim(),P=E?Number(E):null;try{const q=await _(`/api/projects/${encodeURIComponent(o)}/invites`,{method:"POST",body:{label:l,role:h,expires_in_seconds:g,max_uses:P}}),D=`${window.location.origin}${q.invite_path}`,he=document.getElementById("new-invite-link-box");he.innerHTML=`
            <div style="display:flex;gap:6px;padding:8px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;align-items:center">
              <input type="text" id="created-invite-url" value="${i(D)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
              <button type="button" id="btn-copy-inv" class="primary sm">${i(m("copyLink"))}</button>
            </div>
          `,document.getElementById("btn-copy-inv").onclick=()=>{var Re;(Re=navigator.clipboard)==null||Re.writeText(D),x(m("copied"))}}catch(q){x(q.message)}}),document.querySelectorAll(".btn-revoke-invite").forEach(a=>{a.onclick=async()=>{try{await _(`/api/projects/${encodeURIComponent(o)}/invites/${encodeURIComponent(a.dataset.id)}`,{method:"DELETE"}),x("Invite link deactivated"),j()}catch(l){x(l.message)}}}),document.querySelectorAll(".btn-revoke-member").forEach(a=>{a.onclick=async()=>{if(confirm("Revoke this member immediately? Their live connection will close."))try{await _(`/api/projects/${encodeURIComponent(o)}/members/${encodeURIComponent(a.dataset.id)}`,{method:"DELETE"}),x("Member revoked & disconnected"),j()}catch(l){x(l.message)}}})}async function X(){try{const n=await _(`/api/projects/${encodeURIComponent(o)}/snapshots`);e.snapshots=n.snapshots||[]}catch(n){x(n.message);return}b(`${m("history")} & Diff`,`
      <form id="snap-create-form" style="display:flex;gap:8px">
        <input type="text" id="snap-label" placeholder="${i(m("snapshotLabelPlaceholder"))}" style="flex:1" />
        <button type="submit" class="primary sm">${i(m("createSnapshot"))}</button>
      </form>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:14px;min-height:320px">
        <div id="snap-list" style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:56vh">
          ${e.snapshots.map(n=>`
            <div class="bib-card snap-item" data-id="${i(n.id)}" style="cursor:pointer">
              <div style="font-weight:700;font-size:12.5px">${i(n.label)}</div>
              <div style="font-size:11px;color:var(--text-muted)">rev #${n.revision} · ${i(n.author_name)}</div>
              <div style="font-size:10.5px;color:var(--text-dim)">${new Date(n.created_at).toLocaleString()}</div>
              <div style="display:flex;gap:6px;margin-top:4px">
                <button class="sm btn-snap-diff" data-id="${i(n.id)}">Diff</button>
                <button class="sm danger btn-snap-restore" data-id="${i(n.id)}">${i(m("restore"))}</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div id="snap-diff-pane" style="overflow-y:auto;max-height:56vh;display:flex;flex-direction:column;gap:10px">
          <p style="color:var(--text-muted);font-size:12.5px">Select a snapshot to inspect line-by-line differences against your current workspace.</p>
        </div>
      </div>
    `,!0),document.getElementById("snap-create-form").onsubmit=async n=>{n.preventDefault();const p=document.getElementById("snap-label").value.trim();try{await _(`/api/projects/${encodeURIComponent(o)}/snapshots`,{method:"POST",body:{label:p}}),x("Snapshot saved!"),X()}catch(u){x(u.message)}},document.querySelectorAll(".btn-snap-diff").forEach(n=>{n.onclick=async()=>{const p=document.getElementById("snap-diff-pane");p.innerHTML='<p style="color:var(--text-muted)">Computing diff…</p>';try{const u=await _(`/api/projects/${encodeURIComponent(o)}/snapshots/${encodeURIComponent(n.dataset.id)}/diff`);if(!u.files||u.files.length===0){p.innerHTML=`<div class="badge accent">${i(m("noChanges"))}</div>`;return}p.innerHTML=u.files.map(s=>`
            <div class="diff-file">
              <div class="diff-file-head">
                <span>${i(s.path)} (${i(s.status)})</span>
                <span><span style="color:var(--accent)">+${s.additions}</span> <span style="color:var(--red)">-${s.deletions}</span></span>
              </div>
              <div class="diff-lines">
                ${s.lines.map(a=>`
                  <div class="diff-line ${i(a.tag)}">
                    <span style="color:var(--text-dim)">${a.old_line??""}</span>
                    <span style="color:var(--text-dim)">${a.new_line??""}</span>
                    <span>${a.tag==="insert"?"+":a.tag==="delete"?"-":" "}</span>
                    <span>${i(a.text)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}catch(u){p.innerHTML=`<p style="color:var(--red)">${i(u.message)}</p>`}}}),document.querySelectorAll(".btn-snap-restore").forEach(n=>{n.onclick=async()=>{if(confirm("Restore all project files to this snapshot?"))try{await _(`/api/projects/${encodeURIComponent(o)}/snapshots/${encodeURIComponent(n.dataset.id)}/restore`,{method:"POST"}),L(),await R(!0),x("Project restored to snapshot!")}catch(p){x(p.message)}}})}function de(){b(m("addBibEntry"),`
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
    `),document.getElementById("bib-add-form").onsubmit=async n=>{n.preventDefault();const p=Ht({type:document.getElementById("bib-type").value,key:document.getElementById("bib-key").value.trim(),author:document.getElementById("bib-author").value.trim(),title:document.getElementById("bib-title").value.trim(),venue:document.getElementById("bib-venue").value.trim(),year:document.getElementById("bib-year").value.trim()}),u=e.files.find(l=>l.path.toLowerCase().endsWith(".bib")),s=u?u.path:"references.bib",a=e.filesContentMap[s]||"";try{await _(`/api/projects/${encodeURIComponent(o)}/files`,{method:"POST",body:{path:s,content:a+p}}),L(),await R(),M(),x(`Added citation to ${s}`)}catch(l){x(l.message)}}}async function ye(){let n={git_available:!1,commit_count:1,clone_hint:""};try{n=await _(`/api/projects/${encodeURIComponent(o)}/git/status`)}catch{}const p=`${window.location.origin}/api/projects/${o}/mcp`,u=JSON.stringify({mcpServers:{rustlatex:{url:p,headers:{Authorization:"Bearer <YOUR_MEMBER_TOKEN>"}}}},null,2);b("Git Export & AI / MCP Integration",`
      <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)">
        <strong>🔀 Native Git Repository Bundle (Full Snapshot History)</strong>
        <p style="margin:0;font-size:12.2px;color:var(--text-muted)">
          Exports all ${n.commit_count} project snapshots as authentic Git commits into a portable <code>.bundle</code> file you can clone locally or push to GitHub/GitLab.
        </p>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button id="btn-dl-git-bundle" class="primary sm" ${n.git_available?"":"disabled"}>⬇ Download .bundle Repo</button>
          <span class="badge">${n.git_available?i(n.git_version):"git CLI not found on host"}</span>
        </div>
        ${n.clone_hint?`<pre class="code-block-copy">${i(n.clone_hint)}</pre>`:""}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <strong>🤖 Native MCP (Model Context Protocol) Endpoint for AI Assistants</strong>
        <p style="margin:0;font-size:12.2px;color:var(--text-muted)">
          Connect Claude Code, Cursor, or Antigravity directly to this project via JSON-RPC 2.0 MCP (<code>list_files</code>, <code>read_file</code>, <code>write_file</code>, <code>compile_pdf</code>, <code>get_diagnostics</code>, <code>search_project</code>). Every AI edit automatically captures a revertible snapshot and syncs live to all browsers.
        </p>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="text" value="${i(p)}" readonly style="flex:1;font-family:var(--font-mono);font-size:12px" />
          <button id="btn-copy-mcp-url" class="sm">Copy URL</button>
        </div>
        <pre class="code-block-copy">${i(u)}</pre>
      </div>
    `);const s=document.getElementById("btn-dl-git-bundle");s&&(s.onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(o)}/git/bundle`});const a=document.getElementById("btn-copy-mcp-url");a&&(a.onclick=()=>{var l;(l=navigator.clipboard)==null||l.writeText(p),x("Copied MCP endpoint URL!")})}function ie(){const{outline:n}=oe(),p=[{label:"▶ Compile PDF",hint:"Ctrl+Enter",run:()=>ee(!1)},{label:"🔍 Search Across All Files",hint:"Ctrl+Shift+F",run:()=>{e.sidebarTab="search",M(),setTimeout(()=>{var a;return(a=document.getElementById("proj-search-input"))==null?void 0:a.focus()},40)}},{label:"⚡ Git Repo Bundle & MCP AI Config",hint:"Modal",run:()=>ye()},{label:"🗨 Open Team Chat",hint:"Sidebar",run:()=>{e.sidebarTab="chat",M()}},{label:"👥 Share & Team Invites",hint:"Modal",run:()=>j()},{label:"🕘 Version History & Diff",hint:"Modal",run:()=>X()},{label:"⛶ Toggle Zen Mode",hint:"View",run:()=>we()},{label:"◐ Switch Theme",hint:me,run:()=>Le()},...e.files.map(a=>({label:`📄 Open ${a.path}`,hint:"File",run:()=>W(a.id)})),...n.map(a=>({label:`§ ${a.title}`,hint:`${a.file}:${a.line}`,run:()=>V(a.file,a.line)}))];b(m("commandPalette"),`
      <input type="text" id="cmd-input" placeholder="Type to search files, sections, or commands…" autofocus style="width:100%" />
      <div class="cmd-list" id="cmd-list"></div>
    `);const u=(a="")=>{const l=a.toLowerCase(),h=p.filter(E=>!l||E.label.toLowerCase().includes(l)||E.hint.toLowerCase().includes(l)),g=document.getElementById("cmd-list");g.innerHTML=h.slice(0,24).map((E,P)=>`<div class="cmd-item" data-idx="${P}"><span>${i(E.label)}</span><span class="badge">${i(E.hint)}</span></div>`).join(""),g.querySelectorAll(".cmd-item").forEach(E=>{E.onclick=()=>{var P;L(),(P=h[Number(E.dataset.idx)])==null||P.run()}})};u();const s=document.getElementById("cmd-input");s.oninput=a=>u(a.target.value),s.onkeydown=a=>{var l;a.key==="Escape"&&L(),a.key==="Enter"&&((l=document.querySelector("#cmd-list .cmd-item"))==null||l.click())}}function we(){var n;e.zenMode=!e.zenMode,(n=document.getElementById("ide-body"))==null||n.classList.toggle("zen",e.zenMode)}document.getElementById("btn-back-dash").onclick=()=>ue("/"),document.getElementById("btn-revoked-home").onclick=()=>ue("/"),document.getElementById("btn-theme").onclick=Le,document.getElementById("btn-lang").onclick=He,document.getElementById("btn-share").onclick=j,document.getElementById("btn-history").onclick=X,document.getElementById("btn-git-mcp").onclick=ye,document.getElementById("btn-font-dec").onclick=()=>{e.fontSize=Math.max(11,e.fontSize-1),localStorage.setItem("rustlatex.fontSize",String(e.fontSize)),r==null||r.setFontSize(e.fontSize)},document.getElementById("btn-font-inc").onclick=()=>{e.fontSize=Math.min(20,e.fontSize+1),localStorage.setItem("rustlatex.fontSize",String(e.fontSize)),r==null||r.setFontSize(e.fontSize)},document.getElementById("btn-wrap").onclick=()=>{e.wordWrap=!e.wordWrap,localStorage.setItem("rustlatex.wordWrap",String(e.wordWrap)),r==null||r.setWordWrap(e.wordWrap),x(e.wordWrap?"Word wrap ON":"Word wrap OFF")},document.getElementById("btn-compile").onclick=()=>ee(!1),document.getElementById("toggle-autocompile").onchange=n=>{e.autoCompile=n.target.checked,x(e.autoCompile?"Auto-compile enabled":"Auto-compile disabled")},document.getElementById("btn-print-katex").onclick=()=>{var n,p;e.previewMode!=="instant"&&(e.previewMode="instant",(n=document.getElementById("mode-instant"))==null||n.classList.add("active"),(p=document.getElementById("mode-pdf"))==null||p.classList.remove("active"),J()),setTimeout(()=>window.print(),60)},document.getElementById("btn-cmd-palette").onclick=ie,document.getElementById("btn-zen").onclick=we;const pe=document.getElementById("sidebar-content");pe.ondragover=n=>{n.preventDefault(),pe.classList.add("drop-active")},pe.ondragleave=()=>pe.classList.remove("drop-active"),pe.ondrop=async n=>{var s;n.preventDefault(),pe.classList.remove("drop-active");const p=Array.from(((s=n.dataTransfer)==null?void 0:s.files)||[]);if(p.length===0)return;const u=new FormData;for(const a of p)u.append("file",a);try{await _(`/api/projects/${encodeURIComponent(o)}/files/upload`,{method:"POST",body:u}),await R(),x(`Uploaded ${p.length} dropped file(s)`)}catch(a){x(a.message)}},document.getElementById("btn-export-zip").onclick=()=>{window.location.href=`/api/projects/${encodeURIComponent(o)}/export.zip`},document.getElementById("btn-download-pdf").onclick=()=>{if(!e.project.last_good_build_id){x("Compile PDF first!");return}window.open(`/api/projects/${encodeURIComponent(o)}/pdf?b=${encodeURIComponent(e.project.last_good_build_id)}`,"_blank")};const U=document.getElementById("proj-title");e.me.role==="owner"&&(U.onchange=async()=>{const n=U.value.trim();if(n)try{const p=await _(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{title:n}});e.project=p.project}catch(p){x(p.message)}}),document.getElementById("engine-select").onchange=async n=>{if(e.me.role==="owner")try{const p=await _(`/api/projects/${encodeURIComponent(o)}`,{method:"PATCH",body:{compiler:n.target.value}});e.project=p.project}catch(p){x(p.message)}},document.querySelectorAll(".rail-btn").forEach(n=>{n.onclick=()=>{e.sidebarTab=n.dataset.tab,M()}}),document.getElementById("mode-instant").onclick=()=>{e.previewMode="instant",document.getElementById("mode-instant").classList.add("active"),document.getElementById("mode-pdf").classList.remove("active"),J()},document.getElementById("mode-pdf").onclick=()=>{e.previewMode="pdf",document.getElementById("mode-pdf").classList.add("active"),document.getElementById("mode-instant").classList.remove("active"),J()},document.getElementById("fmt-bold").onclick=()=>r==null?void 0:r.wrapSelection("\\textbf{","}"),document.getElementById("fmt-italic").onclick=()=>r==null?void 0:r.wrapSelection("\\textit{","}"),document.getElementById("fmt-math").onclick=()=>r==null?void 0:r.wrapSelection("$","$"),document.getElementById("fmt-eq").onclick=()=>r==null?void 0:r.insertText(`
\\begin{equation}
  E = mc^2
\\end{equation}
`),document.getElementById("fmt-cite").onclick=()=>{e.sidebarTab="bibtex",M()},document.getElementById("fmt-comment").onclick=()=>{e.sidebarTab="comments",M(),setTimeout(()=>{var n;return(n=document.getElementById("comment-input"))==null?void 0:n.focus()},40)};const O=document.getElementById("hidden-file-upload");O.onchange=async()=>{const n=Array.from(O.files||[]);if(n.length===0)return;const p=prompt("Optional subfolder (leave blank for root, e.g. figures):","")||"",u=new FormData;p.trim()&&u.append("folder",p.trim());for(const s of n)u.append("file",s);try{await _(`/api/projects/${encodeURIComponent(o)}/files/upload`,{method:"POST",body:u}),await R(),x(`Uploaded ${n.length} file(s)`)}catch(s){x(s.message)}finally{O.value=""}};const G=document.getElementById("splitter"),Z=document.getElementById("workspace-split"),Y=document.getElementById("editor-pane"),K=document.getElementById("preview-pane");G.onpointerdown=n=>{n.preventDefault(),G.classList.add("dragging");const p=s=>{const a=Z.getBoundingClientRect(),l=Math.max(.22,Math.min(.78,(s.clientX-a.left)/a.width));Y.style.flex=`0 0 ${l*100}%`,K.style.flex=`1 1 ${(1-l)*100}%`},u=()=>{G.classList.remove("dragging"),window.removeEventListener("pointermove",p),window.removeEventListener("pointerup",u)};window.addEventListener("pointermove",p),window.addEventListener("pointerup",u)},T(),re(),M(),le(!1),z(),J(),I(),e.activeFileId&&W(e.activeFileId)}Ie();
