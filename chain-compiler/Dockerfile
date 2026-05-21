# HEIR.ES Chain Compiler Service
# - Solana: Rust + Solana CLI + Anchor
# - TON: FunC compilation via @ton-community/func-js (WASM)
# - Midnight: Compact compiler 0.27.0 for Preview network

FROM node:20-bookworm

ENV RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    PATH=/usr/local/cargo/bin:/usr/local/bin:/opt/midnight/bin:$PATH \
    SOLANA_VERSION=v1.18.22 \
    ANCHOR_VERSION=0.30.1 \
    COMPACT_VERSION=0.27.0

RUN apt-get update && apt-get install -y \
    build-essential \
    pkg-config \
    libssl-dev \
    libudev-dev \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install Rust
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain stable \
    && rustc --version \
    && cargo --version

# Install Solana CLI directly from GitHub releases (bypass installer script)
RUN set -e && \
    SOLANA_RELEASE="solana-release-x86_64-unknown-linux-gnu.tar.bz2" && \
    SOLANA_URL="https://github.com/solana-labs/solana/releases/download/${SOLANA_VERSION}/${SOLANA_RELEASE}" && \
    echo "Downloading Solana CLI from GitHub..." && \
    mkdir -p /tmp/solana-install && \
    cd /tmp/solana-install && \
    curl -L --retry 5 --retry-delay 3 --connect-timeout 60 \
        -o ${SOLANA_RELEASE} ${SOLANA_URL} && \
    tar jxf ${SOLANA_RELEASE} && \
    mv solana-release /usr/local/solana && \
    ln -sf /usr/local/solana/bin/solana /usr/local/bin/solana && \
    ln -sf /usr/local/solana/bin/cargo-build-sbf /usr/local/bin/cargo-build-sbf && \
    ln -sf /usr/local/solana/bin/cargo-test-sbf /usr/local/bin/cargo-test-sbf && \
    rm -rf /tmp/solana-install && \
    solana --version

# Install Anchor CLI (takes a while, ~5-10 min)
# Using --locked may fail with newer Rust; remove if needed
RUN cargo install --git https://github.com/coral-xyz/anchor --tag v${ANCHOR_VERSION} anchor-cli \
    && anchor --version

# ================================
# Midnight Compact Compiler 0.27.0
# ================================
# Note: Compact compiler binaries are available from Midnight's prerelease repository
# Manual download required - not publicly available on GitHub releases yet
# The compiler will be available at /opt/midnight/bin/compactc
# For now, create placeholder - actual binary needs to be downloaded from:
# https://docs.midnight.network/how-to/migrate-from-testnet-02-to-preview
RUN mkdir -p /opt/midnight/bin && \
    echo '#!/bin/bash' > /opt/midnight/bin/compactc && \
    echo 'echo "Compact compiler 0.27.0 placeholder - download from Midnight developer portal"' >> /opt/midnight/bin/compactc && \
    echo 'echo "See: https://docs.midnight.network"' >> /opt/midnight/bin/compactc && \
    echo 'exit 1' >> /opt/midnight/bin/compactc && \
    chmod +x /opt/midnight/bin/compactc
# To install real compiler:
# 1. Download compactc and zkir binaries from Midnight's prerelease repository
# 2. Copy to /opt/midnight/bin/
# 3. chmod +x /opt/midnight/bin/compactc /opt/midnight/bin/zkir
# Uncomment when binaries are available:
# COPY --from=midnight-compiler /compactc /opt/midnight/bin/compactc
# COPY --from=midnight-compiler /zkir /opt/midnight/bin/zkir

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY . .

EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3002/health || exit 1

CMD ["npm", "start"]


