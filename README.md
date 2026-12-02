# RustLaTex

RustLaTex is an open-source, self-hosted LaTeX web editor in early development. The first milestone opens a sample article, saves a private draft in the current browser and exports it as `main.tex`. Shared editing, invite links and PDF compilation are planned.

## Run locally

Install stable Rust, then run:

```sh
cargo run --locked
```

Open <http://127.0.0.1:3000>. To change the listen address, set `RUSTLATEX_ADDR`. Each browser currently has its own draft, even if several people open the same URL.

## Project notes

- [Team editor design (Vietnamese)](docs/design.vi.md)
- [Implementation milestones](docs/superpowers/plans/2026-12-02-team-editor.md)
- [MIT license](LICENSE)
