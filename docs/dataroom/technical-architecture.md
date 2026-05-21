# Technical Architecture

## Frontend

- React 19 + Vite
- Wagmi / Viem for EVM wallet connectivity
- Wizard state in `ContractBuilder.jsx`; TanStack Query for API state

## Backend

- Express API in `server/`
- Generators: `server/generators/solidity.js`, `server/generators/solana.js`
- Legal calculators in `server/templates/`

## MCP

- `heir-mcp/` exposes jurisdiction and estate tools for AI assistants

## Security

- CSRF protection on mutating API routes
- Environment-based secrets (see `.env.example`)
- No private keys in client bundles
