# HEIR x Midnight Network Integration

## Overview

HEIR integrates with the Midnight Network to provide a privacy-preserving layer for inheritance smart contracts. Midnight enables Zero-Knowledge Proofs (ZKPs) that allow verification of beneficiary eligibility, share amounts, and proof-of-life status without revealing sensitive inheritance details.

**Updated for Preview Network and SDK v3.0.0-alpha.11**

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              HEIR Platform                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────────────┐  │
│  │   Frontend   │───▶│ Main Backend │───▶│    Midnight Bouncer Service  │  │
│  │   (React)    │    │  (Express)   │    │  (Admin Mnemonic Relay)      │  │
│  └──────────────┘    └──────────────┘    └──────────────────────────────┘  │
│         │                   │                          │                    │
│         │                   │                          ▼                    │
│         │                   │            ┌──────────────────────────────┐  │
│         │                   │            │  Midnight Preview Network    │  │
│         │                   │            │  ┌────────────────────────┐  │  │
│         │                   │            │  │   Compact Contracts    │  │  │
│         │                   │            │  │  - InheritanceVault    │  │  │
│         │                   │            │  │  - ProofOfLife         │  │  │
│         │                   │            │  │  - BeneficiaryRegistry │  │  │
│         │                   │            │  └────────────────────────┘  │  │
│         │                   │            │            │                 │  │
│         │                   │            │   Local Proof Server :6300   │  │
│         │                   │            └──────────────────────────────┘  │
│         │                   │                          │                    │
│         ▼                   ▼                          ▼                    │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     Execution Layer                                  │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │   │
│  │  │ Ethereum    │  │   Polygon   │  │   Solana    │  │    TON    │  │   │
│  │  │ Verifier    │  │   Verifier  │  │   Verifier  │  │  Verifier │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Why Midnight?

### Problem with Traditional Inheritance Contracts

1. **Beneficiary Exposure**: On-chain contracts reveal who inherits what
2. **Activity Patterns**: Proof-of-life check-ins reveal user activity
3. **KYC Data Risk**: Storing identity data on-chain is a privacy violation
4. **Share Visibility**: Anyone can see exact inheritance percentages

### Midnight's Solution

1. **Shielded State**: Vault data stored in Midnight's private state layer
2. **Zero-Knowledge Proofs**: Verify claims without revealing underlying data
3. **Selective Disclosure**: Share only what's necessary for compliance
4. **Cross-Chain Verification**: Proofs verifiable on any execution chain

## Preview Network (v3.0.0)

### Network Configuration

| Service | Endpoint |
|---------|----------|
| Network ID | `preview` |
| RPC (wss/https) | `rpc.preview.midnight.network` |
| Indexer (wss/https) | `indexer.preview.midnight.network/api/v3/graphql` |
| Faucet | https://faucet.preview.midnight.network |
| Proof Server | `http://localhost:6300` (local) |

### Token Model

| Token | Purpose |
|-------|---------|
| **NIGHT** | Primary unshielded (public) token |
| **DUST** | Transaction fee resource |

- Transactions are paid with DUST
- Holding NIGHT generates DUST
- Wallets must designate DUST production to an address
- Wallets have three addresses: Shielded, Unshielded, and DUST

### SDK Packages (v3.0.0-alpha.11)

```json
{
  "@midnight-ntwrk/compact-runtime": "0.11.0-rc.1",
  "@midnight-ntwrk/onchain-runtime-v1": "1.0.0-alpha.5",
  "@midnight-ntwrk/midnight-js-contracts": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-http-client-proof-provider": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-indexer-public-data-provider": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-level-private-state-provider": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-network-id": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-node-zk-config-provider": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-types": "3.0.0-alpha.11",
  "@midnight-ntwrk/midnight-js-utils": "3.0.0-alpha.11",
  "@midnight-ntwrk/ledger-v6": "6.1.0-alpha.6"
}
```

### Breaking Changes from testnet-02

- `networkId` changed from enum to string literal (`'preview'`)
- `submitTx` now returns `Promise<TransactionId>` (async)
- All contract calls now return `Promise<R>`
- `LevelPrivateStateProvider` requires `privateStoragePasswordProvider`
- Compact compiler 0.27.0 generates `.js` files (not `.cjs`)

## Components

### 1. Midnight Bouncer Service

**Location**: `server/services/midnightBouncer.js`

The bouncer acts as a relay between HEIR users and the Midnight Network. Users don't need the Lace wallet - the backend handles all Midnight interactions using an admin mnemonic.

```javascript
// Example: Generate beneficiary proof
const proof = await bouncer.generateBeneficiaryProof(vaultId, claimantAddress);
// Returns: { proof, commitment, verified, timestamp, expiresAt, mock }
```

**Key Functions**:
- `storeVault()` - Store encrypted vault in shielded state
- `retrieveVault()` - Retrieve vault data
- `generateBeneficiaryProof()` - ZK proof of beneficiary eligibility
- `generateShareRangeProof()` - ZK proof that share is within range
- `recordProofOfLife()` - Private POL attestation
- `checkProofOfLifeExpired()` - ZK proof of POL expiration
- `generateSelectiveDisclosureProof()` - KYC claims without full data

### 2. Compact Smart Contracts

**Location**: `midnight-contracts/`

Written in Midnight's Compact language (TypeScript-like), these contracts define:

#### InheritanceVault.compact
- Shielded vault storage keyed by user stableId
- ZK circuits for beneficiary verification
- Nullifier tracking to prevent proof replay

```typescript
circuit proveBeneficiaryEligibility(
  vaultId: VaultId,
  claimantAddressHash: AddressHash
): BeneficiaryProof {
  // Proves address is a beneficiary without revealing:
  // - Other beneficiaries
  // - Share amounts
  // - Vault details
}
```

#### ProofOfLife.compact
- Private timestamp storage for POL check-ins
- Expiration proofs without revealing timing
- Grace period management

#### BeneficiaryRegistry.compact
- Shielded beneficiary data
- KYC level verification proofs
- Relationship type proofs

### 3. ZK Verifier Contracts

**Location**: `server/contracts/verifiers/MidnightVerifier.sol`

Deployed on execution chains (Ethereum, Polygon, Solana, TON) to verify Midnight proofs on-chain.

```solidity
function verifyBeneficiaryProof(
    BeneficiaryProof calldata proof
) external returns (bool valid);

function verifyProofOfLifeExpired(
    ProofOfLifeProof calldata proof
) external returns (bool expired);
```

### 4. API Endpoints

**Location**: `server/routes/midnight.js`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/midnight/health` | GET | Service health check |
| `/api/midnight/status` | GET | Detailed status (auth required) |
| `/api/midnight/vault/store` | POST | Store vault in Midnight |
| `/api/midnight/vault/retrieve` | POST | Retrieve vault data |
| `/api/midnight/vault/exists` | POST | Check vault existence |
| `/api/midnight/proof/beneficiary` | POST | Generate beneficiary proof |
| `/api/midnight/proof/share-range` | POST | Generate share range proof |
| `/api/midnight/pol/record` | POST | Record proof-of-life |
| `/api/midnight/pol/check` | POST | Check POL expiration |
| `/api/midnight/kyc/prove` | POST | Generate KYC disclosure proof |
| `/api/midnight/migration/status` | GET | Vault migration status |
| `/api/midnight/migration/report` | GET | Migration statistics |

## Data Flow

### Storing a Vault

```
1. User creates inheritance plan in wizard
2. Frontend encrypts vault data (AES-GCM with user PIN)
3. Frontend calls POST /api/midnight/vault/store
4. Backend bouncer stores encrypted blob in Midnight shielded state
5. Midnight returns commitment (hash)
6. Commitment stored in MongoDB for reference
```

### Claiming Inheritance

```
1. Beneficiary initiates claim
2. Frontend requests proof: POST /api/midnight/proof/beneficiary
3. Bouncer calls Midnight circuit with claimant address hash
4. Midnight generates ZK proof via local proof server (:6300)
5. Proof returned to frontend
6. Frontend submits proof to MidnightVerifier.sol on target chain
7. Verifier validates proof on-chain
8. If valid, inheritance contract releases funds
```

### Proof-of-Life Check

```
1. Owner performs POL action (login, button click, etc.)
2. Frontend calls POST /api/midnight/pol/record
3. Bouncer records timestamp in Midnight shielded state
4. Timestamp hidden - only expiration proofs available
5. When beneficiary claims, POL expiration is verified via ZK proof
```

## Privacy Guarantees

| Data | Visibility | ZK Proof |
|------|------------|----------|
| Beneficiary addresses | Hidden | Prove membership without revealing list |
| Share percentages | Hidden | Prove share is in range (e.g., 10-50%) |
| POL timestamps | Hidden | Prove expired without revealing when |
| KYC details | Hidden | Prove claims (age > 18, jurisdiction) |
| Vault contents | Hidden | Only owner can decrypt with PIN |

## Environment Variables

### Main Backend

```bash
# Core settings
MIDNIGHT_ENABLED=true
MIDNIGHT_ADMIN_MNEMONIC=<24-word-mnemonic>

# Preview Network endpoints
MIDNIGHT_NETWORK_ID=preview
MIDNIGHT_RPC_URL=wss://rpc.preview.midnight.network
MIDNIGHT_INDEXER_URL=wss://indexer.preview.midnight.network/api/v3/graphql

# Proof server (required for ZK proof generation)
MIDNIGHT_PROOF_SERVER_URL=http://localhost:6300

# Encrypted storage (v3.0.0 requirement)
MIDNIGHT_STORAGE_PASSWORD=<secure-password>
```

### Chain Compiler

```bash
MIDNIGHT_DEPLOYER_MNEMONIC=<24-word-mnemonic>
MIDNIGHT_NETWORK_ID=preview
MIDNIGHT_RPC_URL=wss://rpc.preview.midnight.network
MIDNIGHT_INDEXER_URL=wss://indexer.preview.midnight.network/api/v3/graphql
MIDNIGHT_PROOF_SERVER_URL=http://localhost:6300
MIDNIGHT_STORAGE_PASSWORD=<secure-password>
```

## Running the Proof Server

The proof server is required for ZK proof generation. Run locally using Docker:

```bash
docker run -p 6300:6300 midnightnetwork/proof-server:6.1.0-alpha.6 \
  -- midnight-proof-server --network preview
```

Or use the provided docker-compose:

```bash
cd chain-compiler
docker-compose -f docker-compose.midnight.yml up -d
```

## Current Status

**Phase**: Preview Network Ready (SDK Integration Pending)

The integration infrastructure is complete and configured for the Preview network:

| Component | Status |
|-----------|--------|
| Bouncer Service | Ready (mock mode until SDK installed) |
| API Endpoints | Functional |
| Environment Config | Preview network configured |
| Compact Contracts | Templates ready |
| Proof Server Config | Docker compose available |
| SDK Packages | Listed in package.json |

**Mock Mode**: The system operates in mock mode until:
1. `@midnight-ntwrk/*` packages are installed (requires developer portal access)
2. Compact compiler 0.27.0 (`compactc`) is installed in Docker image
3. Proof server is running locally

**What Works Now**:
- All API endpoints functional (return mock data structure)
- Health check shows SDK availability status
- Architecture ready for real SDK integration
- Tests passing
- Vault migration service ready

**Next Steps**:
1. Register at [docs.midnight.network](https://docs.midnight.network) for SDK access
2. Install `@midnight-ntwrk/*` packages from Midnight npm registry
3. Download Compact compiler 0.27.0 binary
4. Start proof server: `docker run -p 6300:6300 midnightnetwork/proof-server:6.1.0-alpha.6`
5. Fund wallet with NIGHT tokens from [faucet](https://faucet.preview.midnight.network)
6. Delegate DUST production (via Lace wallet or SDK)
7. Deploy Compact contracts to Preview network
8. Run migration for existing vaults

## Security Considerations

1. **Bouncer Isolation**: Admin mnemonic is server-side only, never exposed to clients
2. **User Data Segregation**: Vaults keyed by stableId, cross-user access impossible
3. **Nullifier Tracking**: Each proof can only be used once
4. **Commitment Binding**: Proofs tied to specific vault commitments
5. **PIN Encryption**: User PIN never leaves client, only encrypted data stored
6. **Encrypted Storage**: v3.0.0 SDK uses AES-256-GCM for private state

## File Structure

```
server/
├── services/
│   ├── midnightBouncer.js      # Bouncer service (v3.0.0 SDK ready)
│   └── vaultMigration.js       # MongoDB → Midnight migration
├── routes/
│   └── midnight.js             # API endpoints
├── contracts/
│   └── verifiers/
│       └── MidnightVerifier.sol # On-chain verifier
└── tests/
    ├── midnight-bouncer.test.js
    ├── midnight-routes.test.js
    └── vault-migration.test.js

midnight-contracts/
├── InheritanceVault.compact    # Main vault contract
├── ProofOfLife.compact         # POL attestations
├── BeneficiaryRegistry.compact # Beneficiary management
└── README.md                   # Compact development guide

chain-compiler/
├── compilers/
│   └── midnight.js             # Compact compilation service (0.27.0)
├── Dockerfile                  # Includes Compact compiler setup
└── docker-compose.midnight.yml # Proof server configuration

docs/
├── ENV_VARS_MAIN_BACKEND.md    # Main backend env vars
├── ENV_VARS_COMPILER_SERVICE.md # Compiler service env vars
└── HEIRMIDNIGHT.md             # This document
```

## References

- [Midnight Network Documentation](https://docs.midnight.network/)
- [Migration Guide (testnet-02 to Preview)](https://docs.midnight.network/how-to/migrate-from-testnet-02-to-preview)
- [Compact Language Guide](https://docs.midnight.network/docs/build/compact)
- [Midnight Example Apps](https://docs.midnight.network/docs/build/example-apps)
- [Preview Faucet](https://faucet.preview.midnight.network)
- [Lace Midnight Preview Wallet](https://chrome.google.com/webstore/detail/lace)
