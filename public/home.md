# HEIR — Digital inheritance

HEIR.ES is a production platform for **legal-grade digital inheritance**: smart-contract vaults, beneficiaries, dead-man's switch mechanisms, and multi-chain support (EVM and Solana).

## Primary entry points

- **Web app**: [https://heir.es/](https://heir.es/)
- **API base**: [https://api.heir.es/](https://api.heir.es/)
- **OpenAPI (machine)**: [https://api.heir.es/api/docs/openapi.json](https://api.heir.es/api/docs/openapi.json)
- **API docs (human)**: [https://api.heir.es/api/docs](https://api.heir.es/api/docs)
- **Health**: [https://api.heir.es/api/health](https://api.heir.es/api/health)
- **API catalog (RFC 9727)**: [https://heir.es/.well-known/api-catalog](https://heir.es/.well-known/api-catalog)

## Agent discovery

- `/.well-known/api-catalog` — `application/linkset+json`
- `/.well-known/agent-skills/index.json` — skills index
- `/.well-known/mcp/server-card.json` — MCP server card

This document is served when `Accept` includes `text/markdown` on the site homepage.
