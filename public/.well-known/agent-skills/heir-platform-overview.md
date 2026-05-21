# HEIR platform — agent overview

**HEIR** (`https://heir.es`) provides no-code inheritance smart-contract generation, vault lifecycle management, and integrations with professional estate workflows.

## API

- Base URL: `https://api.heir.es`
- Versioned API: `/api/v1/*` (API key authentication for programmatic access)
- OpenAPI document: `GET /api/docs/openapi.json`
- Interactive docs: `GET /api/docs`

## MCP

- HTTP MCP base: `https://api.heir.es/mcp`
- Server card: `https://heir.es/.well-known/mcp/server-card.json`

## Authentication

User sign-in may use legacy HEIR flows or OpenID Connect via Logto when enabled. Protected API access typically uses API keys or bearer tokens as described in the OpenAPI document.
