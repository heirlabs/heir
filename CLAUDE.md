# CLAUDE.md — HEIR open source

Lead-architect context for AI assistants working on this MIT-licensed tree.

## Product

HEIR.ES generates inheritance smart contracts (EVM + Solana) via a wizard UI and Express API.

## Layout

- `src/` — React frontend (wizard, dashboard, Web3)
- `server/` — API, generators, legal templates
- `heir-mcp/` — MCP tools and jurisdiction data
- `contracts/` — reference / artifact builds

## Before coding

1. Read existing patterns in the target directory.
2. State which files you will change and why.
3. Make minimal diffs; do not refactor unrelated code.

## Quality bar

- No stubs, TODOs, or fake data in production paths
- Handle errors; validate inputs
- Run `npm run lint`, `npm test`, `npm run build`

## Git

- **No AI signatures** on commits
- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`

## Security

Never log keys or commit `.env`. See [SECURITY.md](SECURITY.md).
