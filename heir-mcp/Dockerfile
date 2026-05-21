# syntax=docker/dockerfile:1.7
#
# HEIR.ES MCP (Model Context Protocol) Service
#
# This Dockerfile builds the MCP server providing AI-powered
# estate planning assistance and document management.
#
# Security: No secret environment variables are exposed in build layers.
# All secrets are injected at runtime by Railway.

# ---------- Stage 1: Install production dependencies ----------
FROM node:20-bookworm-slim AS deps
WORKDIR /app

ENV NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

# Install Python for calculators
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

COPY package.json ./
COPY .npmrc ./

# Install production dependencies only
RUN npm install --omit=dev --no-progress

# ---------- Stage 2: Runtime image ----------
FROM node:20-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    MCP_TRANSPORT=http \
    HEIR_LOG_LEVEL=info

# Install runtime Python dependencies
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN useradd -r -u 1001 -g root -s /bin/bash heir && \
    mkdir -p /app && \
    chown -R heir:root /app

# Copy production dependencies
COPY --from=deps --chown=heir:root /app/node_modules ./node_modules

# Copy application code
COPY --chown=heir:root . .

# Switch to non-root user
USER heir

# Health check - uses dynamic PORT
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 3000) + '/health', (r) => {if(r.statusCode !== 200) process.exit(1)}).on('error', () => process.exit(1))"

# Start the MCP server
CMD ["node", "index.js"]