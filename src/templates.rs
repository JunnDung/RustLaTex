use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct TemplateMeta {
    pub id: &'static str,
    pub name: &'static str,
    pub description: &'static str,
    pub main_file: &'static str,
}

#[derive(Debug, Clone)]
pub struct TemplateFile {
    pub path: &'static str,
    pub content: &'static [u8],
    pub is_binary: bool,
    pub mime_type: &'static str,
}

#[derive(Debug, Clone)]
pub struct ProjectTemplate {
    pub meta: TemplateMeta,
    pub files: Vec<TemplateFile>,
}

pub fn list_templates() -> Vec<TemplateMeta> {
    vec![
        TemplateMeta {
            id: "article",
            name: "Multi-File Research Article",
            description: "Structured multi-file paper with sections, BibTeX citations, equations, and tables.",
            main_file: "main.tex",
        },
        TemplateMeta {
            id: "ieee",
            name: "IEEE Conference Paper",
            description: "Conference paper layout with abstract, theorems, math formulas, and references.",
            main_file: "main.tex",
        },
        TemplateMeta {
            id: "vn-report",
            name: "Báo cáo Khoa học (Tiếng Việt)",
            description: "Mẫu báo cáo nghiên cứu tiếng Việt UTF-8 đầy đủ chương mục, bảng biểu và tài liệu tham khảo.",
            main_file: "main.tex",
        },
        TemplateMeta {
            id: "resume",
            name: "Modern Academic & Tech CV",
            description: "Clean, ATS-friendly curriculum vitae for researchers and software engineers.",
            main_file: "main.tex",
        },
        TemplateMeta {
            id: "slides",
            name: "Presentation Slides",
            description: "Structured technical talk slides with bullet lists, equations, and summary.",
            main_file: "main.tex",
        },
        TemplateMeta {
            id: "blank",
            name: "Minimal Article",
            description: "Clean single-file LaTeX starter matching the classic minimal example.",
            main_file: "main.tex",
        },
    ]
}

pub fn get_template(id: &str) -> ProjectTemplate {
    match id {
        "ieee" => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "ieee").unwrap(),
            files: vec![
                TemplateFile {
                    path: "main.tex",
                    content: IEEE_MAIN_TEX.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "references.bib",
                    content: SAMPLE_BIB.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-bibtex",
                },
            ],
        },
        "vn-report" => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "vn-report").unwrap(),
            files: vec![
                TemplateFile {
                    path: "main.tex",
                    content: VN_REPORT_MAIN.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "sections/tongquan.tex",
                    content: VN_SECTION_OVERVIEW.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "references.bib",
                    content: SAMPLE_BIB.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-bibtex",
                },
            ],
        },
        "resume" => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "resume").unwrap(),
            files: vec![TemplateFile {
                path: "main.tex",
                content: RESUME_TEX.as_bytes(),
                is_binary: false,
                mime_type: "application/x-tex",
            }],
        },
        "slides" => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "slides").unwrap(),
            files: vec![TemplateFile {
                path: "main.tex",
                content: SLIDES_TEX.as_bytes(),
                is_binary: false,
                mime_type: "application/x-tex",
            }],
        },
        "blank" => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "blank").unwrap(),
            files: vec![TemplateFile {
                path: "main.tex",
                content: include_bytes!("../examples/article/main.tex"),
                is_binary: false,
                mime_type: "application/x-tex",
            }],
        },
        _ => ProjectTemplate {
            meta: list_templates().into_iter().find(|t| t.id == "article").unwrap(),
            files: vec![
                TemplateFile {
                    path: "main.tex",
                    content: ARTICLE_MAIN_TEX.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "sections/introduction.tex",
                    content: ARTICLE_INTRO_TEX.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "sections/methodology.tex",
                    content: ARTICLE_METHODS_TEX.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-tex",
                },
                TemplateFile {
                    path: "references.bib",
                    content: SAMPLE_BIB.as_bytes(),
                    is_binary: false,
                    mime_type: "application/x-bibtex",
                },
            ],
        },
    }
}

const ARTICLE_MAIN_TEX: &str = r#"\documentclass[11pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage{booktabs}
\usepackage{hyperref}

\title{Fast, Local-First Collaborative Typesetting with RustLaTex}
\author{Research Team \\ Open Source Lab}
\date{\today}

\begin{document}
\maketitle

\begin{abstract}
We present \textbf{RustLaTex}, a lightweight, 100\% open-source collaborative LaTeX workspace built in Rust. Combining Conflict-Free Replicated Data Types (Yrs/Yjs), offline IndexedDB persistence, instant live mathematical preview, and reproducible PDF compilation, RustLaTex eliminates cloud paywalls and compilation timeouts for academic teams.
\end{abstract}

\input{sections/introduction}
\input{sections/methodology}

\section{Experimental Results}
\label{sec:results}

Table~\ref{tab:benchmarks} compares typical resource footprints across collaborative LaTeX platforms. As shown in Section~\ref{sec:method}, using a single Rust binary backed by SQLite dramatically lowers memory consumption while keeping real-time convergence guarantees \cite{shapiro2011crdt,lamport1994latex}.

\begin{table}[h]
\centering
\caption{Comparison of self-hosted LaTeX editors}
\label{tab:benchmarks}
\begin{tabular}{lrrr}
\toprule
Editor & Idle RAM & Services & License \\
\midrule
Overleaf CE & 1,800 MB & 6+ containers & AGPL + Paid Pro \\
RustLaTex & 24 MB & 1 Rust binary & MIT (100\% Free) \\
\bottomrule
\end{tabular}
\end{table}

\section{Conclusion}
RustLaTex demonstrates that a small, self-hosted Rust service can deliver instant preview, offline-resilient multiplayer editing, version snapshots, and reproducible PDF builds without commercial lock-in.

\bibliographystyle{plain}
\bibliography{references}
\end{document}
"#;

const ARTICLE_INTRO_TEX: &str = r#"\section{Introduction}
\label{sec:intro}

Academic writing frequently requires multiple co-authors to revise manuscripts simultaneously while maintaining strict typographic fidelity \cite{lamport1994latex}. Traditional cloud-hosted LaTeX services restrict free collaborators, enforce aggressive compilation timeouts, and require multi-gigabyte container stacks for self-hosting.

Key design goals of \textbf{RustLaTex}:
\begin{itemize}
  \item \textbf{Zero paywalls}: Unlimited collaborators, full version history, and review comments under the MIT license.
  \item \textbf{Offline-first CRDT sync}: Edits persist in IndexedDB and converge seamlessly after disconnects \cite{shapiro2011crdt}.
  \item \textbf{Instant + Real PDF preview}: Sub-16ms live KaTeX preview while typing, paired with reproducible PDF builds.
\end{itemize}
"#;

const ARTICLE_METHODS_TEX: &str = r#"\section{Methodology}
\label{sec:method}

Every document edit is encoded as a state-based CRDT update. Given two concurrent operations $o_1$ and $o_2$ on document state $S$, convergence guarantees:
\begin{equation}
\label{eq:commute}
\text{merge}(S \circ o_1, S \circ o_2) = \text{merge}(S \circ o_2, S \circ o_1)
\end{equation}

For statistical evaluation of synchronization latency $\tau_i$ across $N$ team members, we minimize the objective:
\begin{equation}
\label{eq:latency}
\mathcal{L}(\theta) = \frac{1}{N} \sum_{i=1}^{N} \left( \tau_i - \hat{\tau}_\theta(x_i) \right)^2 + \lambda \|\theta\|_2^2
\end{equation}

Refer to Equation~\ref{eq:commute} and Equation~\ref{eq:latency} for the formal guarantees verified by our integration suite.
"#;

const SAMPLE_BIB: &str = r#"@book{lamport1994latex,
  author    = {Leslie Lamport},
  title     = {LaTeX: A Document Preparation System},
  publisher = {Addison-Wesley},
  year      = {1994}
}

@article{shapiro2011crdt,
  author    = {Marc Shapiro and Nuno Pregui\c{c}a and Carlos Baquero and Marek Zawirski},
  title     = {Conflict-Free Replicated Data Types},
  journal   = {Symposium on Self-Stabilizing Systems (SSS)},
  year      = {2011},
  pages     = {386--400}
}

@inproceedings{knuth1984tex,
  author    = {Donald E. Knuth},
  title     = {The TeXbook},
  booktitle = {Computers and Typesetting, Volume A},
  publisher = {Addison-Wesley},
  year      = {1984}
}
"#;

const IEEE_MAIN_TEX: &str = r#"\documentclass[conference]{IEEEtran}
\usepackage{amsmath,amssymb}
\usepackage{booktabs}

\title{Deterministic Collaborative Compilation for Modern TeX Workflows}
\author{First Author, Second Author \\ Department of Computer Science}
\date{2026}

\begin{document}
\maketitle

\begin{abstract}
Real-time collaborative editing of structured LaTeX sources requires deterministic build snapshots and low-latency state convergence. We evaluate an embedded Rust server architecture using SQLite WAL transactions and Yrs CRDT state vectors.
\end{abstract}

\section{Introduction}
\label{sec:ieee-intro}
Writing technical manuscripts in LaTeX remains the standard across engineering venues \cite{knuth1984tex,lamport1994latex}. However, collaborative platforms often suffer from slow feedback loops and opaque server failures.

\section{System Model}
We model each build $B_r$ as a pure function of an immutable project snapshot at saved revision $r$:
\begin{equation}
\label{eq:snapshot}
B_r = \text{Compile}\left(\mathcal{F}_r, m_r\right) \rightarrow (\text{PDF}_r, \mathcal{D}_r)
\end{equation}
where $\mathcal{F}_r$ is the set of committed project files, $m_r$ is the main entry file, and $\mathcal{D}_r$ is the structured diagnostic list.

\section{Evaluation}
\begin{enumerate}
  \item Every CRDT update is durably written to SQLite prior to client acknowledgment.
  \item Failed builds preserve the last-known-good PDF while pinpointing exact file and line errors.
  \item Revoking a member immediately closes active WebSockets and blocks asset downloads.
\end{enumerate}

\bibliographystyle{IEEEtran}
\bibliography{references}
\end{document}
"#;

const VN_REPORT_MAIN: &str = r#"\documentclass[12pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath,amssymb}
\usepackage{booktabs}

\title{Báo cáo Nghiên cứu: Hệ thống Soạn thảo LaTeX Cộng tác Mã nguồn Mở}
\author{Nhóm Nghiên cứu RustLaTex}
\date{\today}

\begin{document}
\maketitle

\begin{abstract}
Báo cáo này trình bày kiến trúc và đánh giá hiệu năng của \textbf{RustLaTex} — nền tảng soạn thảo LaTeX cộng tác thời gian thực viết bằng ngôn ngữ Rust, hoàn toàn miễn phí và mã nguồn mở theo giấy phép MIT.
\end{abstract}

\input{sections/tongquan}

\section{Mô hình Toán học}
\label{sec:toanhoc}
Xét hàm mục tiêu tối ưu hóa độ trễ đồng bộ giữa $n$ thành viên trong cùng dự án:
\begin{equation}
\label{eq:vn-opt}
J(w) = \frac{1}{n} \sum_{k=1}^{n} \ell(f_w(x_k), y_k) + \frac{\lambda}{2} \|w\|^2
\end{equation}

Theo Phương trình~\ref{eq:vn-opt}, hệ thống đảm bảo đồng bộ không xung đột ngay cả khi thành viên mất kết nối mạng và kết nối lại sau đó \cite{shapiro2011crdt}.

\section{Kết luận}
RustLaTex cung cấp trải nghiệm mượt mà, xem trước trực tiếp tức thì và biên dịch PDF tin cậy cho sinh viên, giảng viên và các nhóm nghiên cứu tại Việt Nam.

\bibliographystyle{plain}
\bibliography{references}
\end{document}
"#;

const VN_SECTION_OVERVIEW: &str = r#"\section{Tổng quan Hệ thống}
\label{sec:tongquan}

Trong quá trình viết khóa luận, báo cáo thực tập và bài báo khoa học, các nhóm thường gặp khó khăn khi dùng các công cụ trực tuyến bị giới hạn số thành viên hoặc thời gian biên dịch.

Các điểm mạnh nổi bật của \textbf{RustLaTex}:
\begin{itemize}
  \item \textbf{Siêu nhẹ và nhanh}: Một file thực thi Rust duy nhất, tiêu thụ bộ nhớ rất thấp.
  \item \textbf{Cộng tác mượt mà}: Hiển thị con trỏ trực tiếp của từng thành viên, hỗ trợ soạn ngoại tuyến với IndexedDB.
  \item \textbf{Hoàn toàn miễn phí}: Không giới hạn thành viên, tích hợp sẵn lịch sử phiên bản (Diff) và bình luận góp ý.
\end{itemize}
"#;

const RESUME_TEX: &str = r#"\documentclass[11pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage{hyperref}

\title{Alex Nguyen — Systems \& Research Engineer}
\author{alex@example.org \quad|\quad github.com/alexnguyen \quad|\quad Ho Chi Minh City}
\date{}

\begin{document}
\maketitle

\section{Summary}
Systems engineer specializing in Rust, distributed real-time collaboration (CRDTs), and high-performance developer tooling. Passionate about open-source software and reproducible academic infrastructure.

\section{Experience}
\subsection{Senior Rust Engineer — Open Systems Lab (2024 -- Present)}
\begin{itemize}
  \item Architected a single-binary collaborative LaTeX platform serving 50+ concurrent research teams on $<50$ MB RAM.
  \item Built an offline-first Yrs/Yjs WebSocket sync engine with SQLite WAL persistence and sub-10ms P99 acknowledgment latency.
\end{itemize}

\subsection{Software Engineer — Cloud Tooling Group (2021 -- 2024)}
\begin{itemize}
  \item Designed isolated build sandboxes with strict memory, CPU, and network limits.
  \item Reduced CI build latency by 62\% through incremental artifact caching.
\end{itemize}

\section{Education}
\subsection{B.Sc. in Computer Science — University of Science (2017 -- 2021)}
GPA: 3.9/4.0. Thesis on Conflict-Free Replicated Data Types for structured technical documents.

\section{Technical Skills}
\textbf{Languages:} Rust, TypeScript, C++, Python, SQL, LaTeX. \\
\textbf{Systems:} Tokio, Axum, SQLite, Docker, WebAssembly, Linux Sandboxing.
\end{document}
"#;

const SLIDES_TEX: &str = r#"\documentclass{article}
\usepackage{amsmath}

\title{RustLaTex: Lightning-Fast Open-Source LaTeX}
\author{Presented by the RustLaTex Team}
\date{\today}

\begin{document}
\maketitle

\section{Slide 1: Why Another LaTeX Editor?}
\begin{itemize}
  \item Cloud editors impose 10-second compile timeouts and collaborator paywalls.
  \item Self-hosted alternatives require heavy MongoDB + Redis + microservice clusters.
  \item Teams need a \textbf{fast, private, zero-cost} workspace that runs anywhere.
\end{itemize}

\section{Slide 2: Core Architecture}
\begin{enumerate}
  \item \textbf{Rust + Axum + SQLite}: Single portable binary, minimal RAM.
  \item \textbf{Yrs + Yjs + IndexedDB}: True offline-first CRDT multiplayer editing.
  \item \textbf{Dual Preview}: 0ms live KaTeX preview + isolated PDF compilation.
\end{enumerate}

\section{Slide 3: Convergence Guarantee}
For any two concurrent edits $A$ and $B$:
\begin{equation}
\text{State}(A \cup B) \equiv \text{State}(B \cup A)
\end{equation}

\section{Slide 4: Get Started}
Run \texttt{cargo run --locked} or \texttt{docker compose up}, open your browser, and share an invite link!
\end{document}
"#;
