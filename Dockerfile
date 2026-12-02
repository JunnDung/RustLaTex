# Stage 1: Build lightweight CodeMirror 6 + Yjs + KaTeX frontend bundle
FROM node:24-slim AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 2: Compile single-binary RustLaTex server with embedded frontend assets
FROM rust:1-slim-bookworm AS rust-builder
WORKDIR /build
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config && rm -rf /var/lib/apt/lists/*
COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY examples ./examples
COPY web/index.html ./web/index.html
COPY --from=frontend-builder /build/web/dist ./web/dist
RUN cargo build --release --locked \
    && strip /build/target/release/rustlatex

# Stage 3: Lean runtime image with static Tectonic TeX compiler
FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install prebuilt static musl Tectonic engine (isolated Rust XeTeX engine, amd64/arm64)
ARG TECTONIC_VERSION=0.17.0
ARG TARGETARCH=amd64
RUN case "${TARGETARCH}" in \
        amd64) TECTONIC_TARGET="x86_64-unknown-linux-musl" ;; \
        arm64) TECTONIC_TARGET="aarch64-unknown-linux-musl" ;; \
        *) echo "Unsupported TARGETARCH: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
    && curl -fsSL "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-${TECTONIC_TARGET}.tar.gz" \
    | tar -xz -C /usr/local/bin \
    && chmod +x /usr/local/bin/tectonic \
    && tectonic --version

# Run as unprivileged user
RUN useradd -m -u 10001 rustlatex \
    && mkdir -p /data /var/cache/tectonic \
    && chown -R rustlatex:rustlatex /data /var/cache/tectonic

COPY --from=rust-builder /build/target/release/rustlatex /usr/local/bin/rustlatex

USER rustlatex
WORKDIR /data
ENV RUSTLATEX_ADDR=0.0.0.0:3000 \
    RUSTLATEX_DB_PATH=/data/rustlatex.db \
    RUSTLATEX_BUILD_TIMEOUT_SECS=300 \
    RUSTLATEX_AI_TIMEOUT_SECS=180 \
    XDG_CACHE_HOME=/var/cache/tectonic

EXPOSE 3000
VOLUME ["/data", "/var/cache/tectonic"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["/usr/local/bin/rustlatex"]
