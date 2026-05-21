# Chain Compiler Service (Solana + TON)

HEIR.ES uses a separate **compiler microservice** to handle heavyweight toolchains (Rust/Anchor for Solana, and FunC compilation for TON). This keeps the main backend fast and deploys quickly.

## Services

- **Main backend**: `/server` (Node.js only)
- **Compiler service**: `/chain-compiler` (Dockerfile installs Rust + Solana CLI + Anchor)

## Environment Variables

### Compiler Service (`chain-compiler`)

Required:

- `API_SECRET`: Shared secret used to authenticate requests from the main backend. Send as header `x-api-secret`.
- `SOLANA_DEPLOYER_PRIVATE_KEY`: Base58-encoded Solana secret key (fee payer for `anchor deploy`). Must be funded.

Recommended:

- `SOLANA_DEVNET_RPC`: Devnet RPC URL (Helius recommended).
- `SOLANA_TESTNET_RPC`: Testnet RPC URL (optional).
- `SOLANA_MAINNET_RPC`: Mainnet RPC URL (Helius recommended).

Optional:

- `CLEANUP_BUILDS`: Set to `false` to keep build directories in `/tmp` for debugging.
- `NODE_ENV`: `production` (Railway default recommended).

TON (only required if you choose to deploy TON from the compiler service; compile-only does not need these):

- `TON_DEPLOYER_MNEMONIC`: 24-word mnemonic used to deploy TON contracts.
- `TON_TESTNET_ENDPOINT`: TON testnet JSON-RPC endpoint.
- `TON_MAINNET_ENDPOINT`: TON mainnet JSON-RPC endpoint.
- `TON_CENTER_API_KEY_TESTNET`: Optional TonCenter API key for testnet.
- `TON_CENTER_API_KEY_MAINNET`: Optional TonCenter API key for mainnet.

### Main Backend (`server`)

Required:

- `COMPILER_SERVICE_URL`: Internal URL of the compiler service (Railway Private Networking).
- `COMPILER_SERVICE_SECRET`: Must match `API_SECRET` in the compiler service.

Example (Railway internal DNS name varies by service name):

- `COMPILER_SERVICE_URL=http://chain-compiler.railway.internal:3002`

## API

Compiler service:

- `GET /health`
- `POST /compile`
  - Body: `{ chain: "solana" | "ton", network: "devnet" | "testnet" | "mainnet", code: string, data?: any }`
  - Header: `x-api-secret: <API_SECRET>`

Main backend integrations:

- Solana: `server/services/solanaService.js` calls the compiler service for `buildAndDeploy()`.
- TON: `server/services/tonService.js` calls the compiler service in `compileFUNCCode()` when given FunC source code.

## Notes / Gotchas

- **Solana deploy cost**: fund `SOLANA_DEPLOYER_PRIVATE_KEY` with enough SOL for program deployment (devnet airdrop is fine).
- **Security**: compiler service executes untrusted compilation toolchains. Keep it isolated, rate-limited, and private-network-only.


