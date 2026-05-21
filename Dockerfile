# syntax=docker/dockerfile:1.7
#
# HEIR.ES combined frontend + API image.
#
# Goal: keep all secret environment variables OUT of the image layers.
#
# Nixpacks' auto-generated Dockerfile declares every Railway service variable
# as an ARG/ENV in the build stage, which:
#   1. trips BuildKit's `SecretsUsedInArgOrEnv` lint, and
#   2. bakes secret values into image layers (visible via `docker history`).
#
# This Dockerfile only declares ARGs for *public* build-time configuration
# (the VITE_* values that Vite inlines into the public JS bundle anyway, plus
# similar public constants). Every backend secret — JWT_SECRET,
# STRIPE_SECRET_KEY, EMAIL_PASSWORD, *_API_KEY, *_WEBHOOK_SECRET, etc. — is
# never seen during `docker build`, and is supplied by Railway at container
# start via the runtime environment.
#
# If a new VITE_* (or other genuinely-public build-time) variable needs to be
# baked into the bundle, add it as an `ARG` in the `frontend-build` stage.
#
# History note: the first attempt at this (#364) deployed cleanly but failed
# `/api/health` for 5m with "service unavailable" — the container was up and
# listening on :3001, but Railway's proxy never delivered traffic. Root cause:
# server.js called `listen(PORT)` with no host arg, so Node defaulted to the
# IPv6 wildcard `::`. On `node:20-bookworm-slim` (the base used here),
# `net.ipv6.bindv6only=1`, so the socket only accepted IPv6, and Railway's
# IPv4 traffic was silently dropped. Nixpacks' Ubuntu base image flips that
# kernel setting, which is why the same code worked there. The fix lives in
# `server/server.js` (explicit `listen(PORT, '0.0.0.0')`), not in this
# Dockerfile — but this comment exists so the next person who tries to
# revert/refactor knows why that host arg is non-negotiable.

# ---------- Stage 1: install frontend dependencies ----------
FROM node:20-bookworm-slim AS frontend-deps
WORKDIR /app

ENV NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

COPY package.json package-lock.json .npmrc ./
COPY external ./external

RUN npm install --include=dev --no-progress

# ---------- Stage 2: build frontend bundle ----------
FROM frontend-deps AS frontend-build
WORKDIR /app

# Public, build-time client config. These values are inlined into the public
# JS bundle by Vite and end up visible to every browser that loads heir.es —
# they are NOT secrets. Anything not listed here is unavailable to `vite build`.
ARG VITE_API_URL
ARG VITE_APP_URL
ARG VITE_ENV
ARG VITE_DISABLE_ANALYTICS
ARG VITE_FEATURE_ELIZA
ARG VITE_GOV_DEV_BYPASS
ARG VITE_AUTH_PROVIDER
ARG VITE_LOGTO_ENABLED
ARG VITE_LOGTO_ENDPOINT
ARG VITE_LOGTO_APP_ID
ARG VITE_LOGTO_ROLLOUT_PERCENTAGE
ARG VITE_LOGTO_BETA_EMAILS
ARG VITE_MONITORING_ENDPOINT
ARG VITE_MONITORING_API_KEY
ARG VITE_MONITORING_SAMPLE_RATE
ARG VITE_INTEGRATIONS_URL
ARG VITE_PROJECT_ID
ARG VITE_WALLET_CONNECT_PROJECT_ID
ARG VITE_STRIPE_PUBLIC_KEY
ARG VITE_STRIPE_PUBLISHABLE_KEY
ARG VITE_HELIUS_API_KEY
ARG VITE_INFURA_API_KEY
ARG VITE_ALCHEMY_API_KEY
ARG VITE_OPENSIGN_API_KEY
ARG VITE_OPENSIGN_API_URL
ARG VITE_OPENCLAW_HOST
ARG VITE_HEYGEN_API_KEY
ARG VITE_HEYGEN_AVATAR_ID
ARG VITE_ELEVENLABS_API_KEY
ARG VITE_ELEVENLABS_VOICE_ID
ARG VITE_VIDEOS_PASSWORD
ARG VITE_MORBI_URL
ARG VITE_TELEGRAM_PAYMENT_PROVIDER_TOKEN
ARG VITE_ELIZA_URL
ARG VITE_ELIZA_AGENT_ID
ARG VITE_SPACEID_REFERRER
ARG VITE_GRAPHQL_BASE_URI
ARG VITE_GRAPH_API_KEY
# Blockchain RPC + program / contract addresses (all public chain data).
ARG VITE_SOLANA_RPC_URL
ARG VITE_SOLANA_DEVNET_RPC_URL
ARG VITE_ETHEREUM_RPC_URL
ARG VITE_ETH_RPC_URL
ARG VITE_POLYGON_RPC_URL
ARG VITE_BASE_RPC_URL
ARG VITE_BASE_SEPOLIA_RPC_URL
ARG VITE_ARBITRUM_RPC_URL
ARG VITE_OPTIMISM_RPC_URL
ARG VITE_AVALANCHE_RPC_URL
ARG VITE_BSC_RPC_URL
ARG VITE_TON_RPC_URL
ARG VITE_TON_TESTNET_RPC_URL
ARG VITE_TON_MANIFEST_URL
ARG VITE_STAKING_PROGRAM_ID
ARG VITE_STAKING_PROGRAM_ID_DEVNET
ARG VITE_SWAP_PROGRAM_ID
ARG VITE_SWAP_PROGRAM_ID_DEVNET
ARG VITE_ESTATE_PROGRAM_ID
ARG VITE_ESTATE_PROGRAM_ID_DEVNET
ARG VITE_HEIR_MINT
ARG VITE_HEIR_MINT_DEVNET
ARG VITE_HEIR_STAKING_ETH
ARG VITE_HEIR_STAKING_BASE
ARG VITE_HEIR_STAKING_BASE_SEPOLIA
ARG VITE_HEIR_STAKING_POLYGON
ARG VITE_HEIR_STAKING_AVAX
ARG VITE_HEIR_STAKING_TON
ARG VITE_HEIR_STAKING_TON_TESTNET
ARG VITE_HEIR_TOKEN_ETH
ARG VITE_HEIR_TOKEN_BASE
ARG VITE_HEIR_TOKEN_BASE_SEPOLIA
ARG VITE_HEIR_TOKEN_POLYGON
ARG VITE_HEIR_TOKEN_AVAX
ARG VITE_HEIR_ESTATE_BASE
ARG VITE_HEIR_ESTATE_BASE_SEPOLIA
ARG VITE_HEIR_JETTON_TON
ARG VITE_HEIR_JETTON_TON_TESTNET
ARG VITE_SBT_CONTRACT_MAINNET
ARG VITE_SBT_CONTRACT_POLYGON
ARG VITE_SBT_CONTRACT_BASE
ARG VITE_SBT_CONTRACT_ARBITRUM
ARG VITE_DEFAI_ETH_CONTRACT
ARG VITE_DEFAI_POLYGON_CONTRACT
ARG VITE_DEFAI_BASE_CONTRACT
ARG VITE_DEFAI_SOLANA_PROGRAM
# Session/cache tuning knobs (all numeric, all public).
ARG VITE_VAULT_TTL_MS
ARG VITE_TOKEN_REFRESH_DELAY_MS
ARG VITE_SESSION_CACHE_TTL_MS
ARG VITE_VAULT_CACHE_TTL_MS
ARG VITE_MAGIC_LINK_TIMEOUT_MS

ENV NODE_ENV=production \
    NODE_OPTIONS=--max-old-space-size=4096

COPY . .

RUN npm run build

# ---------- Stage 3: install server production dependencies ----------
FROM node:20-bookworm-slim AS server-deps
WORKDIR /app/server

ENV NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

COPY server/package.json server/package-lock.json ./
COPY .npmrc /app/.npmrc

RUN npm install --omit=dev --no-progress

# ---------- Stage 4: runtime image ----------
FROM node:20-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3001

# Server code + its production node_modules.
COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server ./server

# Built frontend assets (served as static by server.js at ../dist).
COPY --from=frontend-build /app/dist ./dist

# Anything else the server may resolve at runtime relative to the project root.
COPY package.json ./

# No EXPOSE directive: Railway routes to the Target Port pinned in the service's
# Networking settings (currently 3001), regardless of EXPOSE. Adding one would
# only invite drift between this file and the dashboard; PORT=3001 above is the
# single source of truth that server.js reads.
#
# All secret environment variables are injected by Railway at container start,
# not at build time, so nothing sensitive ever lands in an image layer.
CMD ["node", "server/server.js"]
