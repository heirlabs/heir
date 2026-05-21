# Midnight Privacy Layer - Architecture & Logic Plan

## Executive Summary

This document outlines the complete architecture for integrating Midnight Network as a privacy layer for HEIR's inheritance platform. The integration enables zero-knowledge proof-based verification of beneficiaries, private proof-of-life attestations, and shielded vault storage.

---

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                 CLIENT LAYER                                     │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                         HEIR Frontend (React)                              │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │  │
│  │  │   Wizard    │  │  Dashboard  │  │   Claims    │  │  Proof-of-Life  │  │  │
│  │  │   Flow      │  │   View      │  │   Portal    │  │    Check-in     │  │  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘  │  │
│  │         │                │                │                   │           │  │
│  │         └────────────────┴────────────────┴───────────────────┘           │  │
│  │                                   │                                        │  │
│  │                          HEIR API Client                                   │  │
│  └───────────────────────────────────┼───────────────────────────────────────┘  │
└──────────────────────────────────────┼──────────────────────────────────────────┘
                                       │ HTTPS
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                 SERVICE LAYER                                    │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                      HEIR Main Backend (Express.js)                        │  │
│  │                                                                            │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐   │  │
│  │  │  Auth Service   │  │  Vault Service  │  │   Contract Generator    │   │  │
│  │  │  (JWT/Session)  │  │  (CRUD + Enc)   │  │   (Solidity/Rust/FunC)  │   │  │
│  │  └─────────────────┘  └────────┬────────┘  └─────────────────────────┘   │  │
│  │                                │                                          │  │
│  │  ┌─────────────────────────────┴─────────────────────────────────────┐   │  │
│  │  │                    MIDNIGHT BOUNCER SERVICE                        │   │  │
│  │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │   │  │
│  │  │  │   Vault     │  │   Proof     │  │    POL      │  │   KYC    │  │   │  │
│  │  │  │   Manager   │  │  Generator  │  │  Attester   │  │ Discloser│  │   │  │
│  │  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └────┬─────┘  │   │  │
│  │  │         └────────────────┴────────────────┴───────────────┘        │   │  │
│  │  │                              │                                      │   │  │
│  │  │                    Admin Mnemonic Signer                            │   │  │
│  │  └──────────────────────────────┼────────────────────────────────────┘   │  │
│  └─────────────────────────────────┼────────────────────────────────────────┘  │
└────────────────────────────────────┼────────────────────────────────────────────┘
                                     │ WebSocket / HTTPS
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              MIDNIGHT NETWORK LAYER                              │
│                                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────────────┐    │
│  │   RPC Node       │  │    Indexer       │  │    Proof Server (Local)    │    │
│  │   (Preview)      │  │   (GraphQL)      │  │    Docker :6300            │    │
│  │                  │  │                  │  │                            │    │
│  │  wss://rpc.      │  │  wss://indexer.  │  │  ZK Circuit Execution      │    │
│  │  preview.        │  │  preview.        │  │  SNARK Generation          │    │
│  │  midnight.       │  │  midnight.       │  │  Proof Serialization       │    │
│  │  network         │  │  network         │  │                            │    │
│  └──────────────────┘  └──────────────────┘  └────────────────────────────┘    │
│                                                                                  │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                         SHIELDED STATE (On-Chain)                          │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐   │  │
│  │  │ InheritanceVault│  │  ProofOfLife    │  │  BeneficiaryRegistry    │   │  │
│  │  │    Contract     │  │    Contract     │  │      Contract           │   │  │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     │ ZK Proofs
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                             EXECUTION LAYER (Multi-Chain)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │  Ethereum   │  │   Polygon   │  │   Solana    │  │    TON      │            │
│  │  Verifier   │  │   Verifier  │  │   Verifier  │  │   Verifier  │            │
│  │  Contract   │  │   Contract  │  │   Program   │  │   Contract  │            │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘            │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### 1. Midnight Bouncer Service

**Purpose:** Relay service that interacts with Midnight on behalf of users

**Location:** `server/services/midnightBouncer.js`

```
┌─────────────────────────────────────────────────────────────────┐
│                    MidnightBouncerService                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Configuration                                                   │
│  ├─ mnemonic: string (from MIDNIGHT_ADMIN_MNEMONIC)             │
│  ├─ networkId: 'preview' | 'testnet-02' | 'mainnet'             │
│  ├─ rpcUrl: wss://rpc.preview.midnight.network                  │
│  ├─ indexerUrl: wss://indexer.preview.midnight.network          │
│  ├─ proofServerUrl: http://localhost:6300                       │
│  └─ storagePassword: string (for encrypted state)               │
│                                                                  │
│  Providers (SDK v3.0.0)                                         │
│  ├─ levelPrivateStateProvider  → Local encrypted storage        │
│  ├─ httpClientProofProvider    → Proof server connection        │
│  ├─ indexerPublicDataProvider  → Chain state queries            │
│  └─ nodeZkConfigProvider       → ZK circuit configuration       │
│                                                                  │
│  Core Methods                                                    │
│  ├─ storeVault(stableId, vaultId, data)                         │
│  ├─ retrieveVault(stableId, vaultId)                            │
│  ├─ generateBeneficiaryProof(vaultId, address)                  │
│  ├─ generateShareRangeProof(vaultId, address, min, max)         │
│  ├─ recordProofOfLife(vaultId, stableId)                        │
│  ├─ checkProofOfLifeExpired(vaultId, lockupPeriod)              │
│  └─ generateSelectiveDisclosureProof(stableId, claim)           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2. API Routes

**Location:** `server/routes/midnight.js`

```
┌─────────────────────────────────────────────────────────────────┐
│                      Midnight API Routes                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Public Endpoints                                                │
│  └─ GET  /api/midnight/health                                   │
│                                                                  │
│  Authenticated Endpoints (require JWT)                          │
│  ├─ GET  /api/midnight/status                                   │
│  │                                                               │
│  ├─ Vault Operations                                            │
│  │  ├─ POST /api/midnight/vault/store                           │
│  │  ├─ POST /api/midnight/vault/retrieve                        │
│  │  └─ POST /api/midnight/vault/exists                          │
│  │                                                               │
│  ├─ Proof Generation                                            │
│  │  ├─ POST /api/midnight/proof/beneficiary                     │
│  │  └─ POST /api/midnight/proof/share-range                     │
│  │                                                               │
│  ├─ Proof-of-Life                                               │
│  │  ├─ POST /api/midnight/pol/record                            │
│  │  └─ POST /api/midnight/pol/check                             │
│  │                                                               │
│  ├─ KYC/Selective Disclosure                                    │
│  │  └─ POST /api/midnight/kyc/prove                             │
│  │                                                               │
│  └─ Migration                                                   │
│     ├─ GET  /api/midnight/migration/status                      │
│     └─ GET  /api/midnight/migration/report                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3. Compact Smart Contracts

**Location:** `midnight-contracts/`

```
┌─────────────────────────────────────────────────────────────────┐
│                    InheritanceVault.compact                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  State (Shielded)                                               │
│  ├─ vaults: Map<VaultId, EncryptedVaultData>                    │
│  ├─ beneficiaryHashes: Map<VaultId, Set<Hash>>                  │
│  ├─ shareCommitments: Map<VaultId, Map<Hash, Commitment>>       │
│  └─ nullifiers: Set<Nullifier>                                  │
│                                                                  │
│  Circuits (ZK Proof Generation)                                 │
│  ├─ storeVault(owner, vaultId, encryptedData)                   │
│  ├─ proveBeneficiaryEligibility(vaultId, addressHash)           │
│  ├─ proveShareInRange(vaultId, addressHash, min, max)           │
│  └─ retrieveVault(owner, vaultId)                               │
│                                                                  │
│  Transitions (State Changes)                                    │
│  ├─ createVault(vaultId, data) → commitment                     │
│  ├─ updateVault(vaultId, data) → commitment                     │
│  └─ addBeneficiary(vaultId, hash, shareCommitment)              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      ProofOfLife.compact                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  State (Shielded)                                               │
│  ├─ lastCheckIn: Map<VaultId, EncryptedTimestamp>               │
│  ├─ gracePeriods: Map<VaultId, Duration>                        │
│  └─ expirationNullifiers: Set<Nullifier>                        │
│                                                                  │
│  Circuits                                                       │
│  ├─ recordCheckIn(vaultId, owner) → commitment                  │
│  ├─ proveNotExpired(vaultId, currentTime) → bool                │
│  └─ proveExpired(vaultId, currentTime, lockup) → proof          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   BeneficiaryRegistry.compact                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  State (Shielded)                                               │
│  ├─ beneficiaries: Map<VaultId, List<EncryptedBeneficiary>>     │
│  ├─ kycLevels: Map<AddressHash, EncryptedKYCLevel>              │
│  └─ relationships: Map<AddressHash, EncryptedRelationType>      │
│                                                                  │
│  Circuits                                                       │
│  ├─ proveKYCLevel(addressHash, minLevel) → bool                 │
│  ├─ proveRelationship(addressHash, relationType) → bool         │
│  └─ proveJurisdiction(addressHash, jurisdiction) → bool         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagrams

### Flow 1: Creating an Inheritance Plan

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  User    │     │ Frontend │     │ Backend  │     │ Bouncer  │     │ Midnight │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │                │
     │ 1. Fill wizard │                │                │                │
     │ ──────────────>│                │                │                │
     │                │                │                │                │
     │                │ 2. Encrypt     │                │                │
     │                │ with PIN       │                │                │
     │                │ (AES-GCM)      │                │                │
     │                │                │                │                │
     │                │ 3. POST /api/vaults            │                │
     │                │ ──────────────>│                │                │
     │                │                │                │                │
     │                │                │ 4. Save to     │                │
     │                │                │ MongoDB        │                │
     │                │                │                │                │
     │                │                │ 5. If Midnight enabled         │
     │                │                │ ──────────────>│                │
     │                │                │                │                │
     │                │                │                │ 6. Store in    │
     │                │                │                │ shielded state │
     │                │                │                │ ──────────────>│
     │                │                │                │                │
     │                │                │                │ 7. Return      │
     │                │                │                │ commitment     │
     │                │                │                │ <──────────────│
     │                │                │                │                │
     │                │                │ 8. Store       │                │
     │                │                │ commitment ref │                │
     │                │                │ <──────────────│                │
     │                │                │                │                │
     │                │ 9. Success     │                │                │
     │                │ <──────────────│                │                │
     │                │                │                │                │
     │ 10. Confirmation               │                │                │
     │ <──────────────│                │                │                │
     │                │                │                │                │
```

### Flow 2: Beneficiary Claiming Inheritance

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│Beneficiary│    │ Frontend │     │ Backend  │     │ Bouncer  │     │ Midnight │     │EVM Chain │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │                │                │
     │ 1. Initiate    │                │                │                │                │
     │ claim          │                │                │                │                │
     │ ──────────────>│                │                │                │                │
     │                │                │                │                │                │
     │                │ 2. Request beneficiary proof   │                │                │
     │                │ POST /api/midnight/proof/beneficiary            │                │
     │                │ ──────────────>│                │                │                │
     │                │                │                │                │                │
     │                │                │ 3. Forward to bouncer          │                │
     │                │                │ ──────────────>│                │                │
     │                │                │                │                │                │
     │                │                │                │ 4. Execute ZK  │                │
     │                │                │                │ circuit        │                │
     │                │                │                │ ──────────────>│                │
     │                │                │                │                │                │
     │                │                │                │ 5. Generate    │                │
     │                │                │                │ SNARK proof    │                │
     │                │                │                │                │                │
     │                │                │                │ 6. Return proof│                │
     │                │                │                │ <──────────────│                │
     │                │                │                │                │                │
     │                │                │ 7. Return proof│                │                │
     │                │                │ <──────────────│                │                │
     │                │                │                │                │                │
     │                │ 8. Return proof│                │                │                │
     │                │ <──────────────│                │                │                │
     │                │                │                │                │                │
     │                │ 9. Submit proof to verifier contract            │                │
     │                │ ─────────────────────────────────────────────────────────────────>│
     │                │                │                │                │                │
     │                │                │                │                │     10. Verify │
     │                │                │                │                │         proof  │
     │                │                │                │                │                │
     │                │                │                │                │     11. If     │
     │                │                │                │                │     valid,     │
     │                │                │                │                │     release    │
     │                │                │                │                │     funds      │
     │                │                │                │                │                │
     │                │ 12. Confirmation               │                │                │
     │                │ <─────────────────────────────────────────────────────────────────│
     │                │                │                │                │                │
     │ 13. Claim      │                │                │                │                │
     │ successful     │                │                │                │                │
     │ <──────────────│                │                │                │                │
```

### Flow 3: Proof-of-Life Check-in

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Owner   │     │ Frontend │     │ Backend  │     │ Bouncer  │     │ Midnight │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │                │
     │ 1. Login or    │                │                │                │
     │ click "I'm     │                │                │                │
     │ still here"    │                │                │                │
     │ ──────────────>│                │                │                │
     │                │                │                │                │
     │                │ 2. POST /api/midnight/pol/record                │
     │                │ ──────────────>│                │                │
     │                │                │                │                │
     │                │                │ 3. recordProofOfLife            │
     │                │                │ ──────────────>│                │
     │                │                │                │                │
     │                │                │                │ 4. Encrypt     │
     │                │                │                │ timestamp      │
     │                │                │                │                │
     │                │                │                │ 5. Store in    │
     │                │                │                │ shielded state │
     │                │                │                │ ──────────────>│
     │                │                │                │                │
     │                │                │                │ 6. Return      │
     │                │                │                │ commitment     │
     │                │                │                │ <──────────────│
     │                │                │                │                │
     │                │                │ 7. Return      │                │
     │                │                │ success        │                │
     │                │                │ <──────────────│                │
     │                │                │                │                │
     │                │ 8. Success     │                │                │
     │                │ <──────────────│                │                │
     │                │                │                │                │
     │ 9. "Check-in   │                │                │                │
     │ recorded"      │                │                │                │
     │ <──────────────│                │                │                │
     │                │                │                │                │

Note: The actual timestamp is NEVER revealed. Only proofs about
whether POL has expired can be generated.
```

---

## Data Models

### MongoDB Schema (Existing + Midnight References)

```javascript
// User Model - Add Midnight references
const UserSchema = {
  // ... existing fields ...
  stableId: String,  // Used as Midnight data isolation key
  
  vaults: [{
    vaultId: String,
    encryptedData: Buffer,
    iv: Buffer,
    salt: Buffer,
    
    // NEW: Midnight integration
    midnight: {
      enabled: Boolean,
      commitment: String,      // Midnight state commitment
      lastSync: Date,
      migrated: Boolean
    }
  }],
  
  // NEW: Midnight-specific
  midnightProfile: {
    polCommitment: String,     // Latest POL commitment
    kycCommitment: String,     // KYC data commitment
    lastMigration: Date
  }
};
```

### Midnight State Schema (Shielded)

```typescript
// InheritanceVault State
interface VaultState {
  vaultId: Hash;
  ownerHash: Hash;           // Hash of stableId
  encryptedData: Bytes;      // AES-encrypted vault JSON
  beneficiaryHashes: Hash[]; // Hashes of beneficiary addresses
  shareCommitments: Map<Hash, Commitment>; // Share amount commitments
  createdAt: EncryptedTimestamp;
  updatedAt: EncryptedTimestamp;
}

// ProofOfLife State
interface POLState {
  vaultId: Hash;
  ownerHash: Hash;
  lastCheckIn: EncryptedTimestamp;  // Hidden from everyone
  lockupPeriod: Duration;
  gracePeriod: Duration;
}

// BeneficiaryRegistry State
interface BeneficiaryState {
  addressHash: Hash;
  kycLevel: EncryptedLevel;     // 0-3
  jurisdiction: EncryptedCode;  // ISO country code
  relationship: EncryptedType;  // spouse, child, etc.
  verifiedAt: EncryptedTimestamp;
}
```

---

## Security Model

### Data Isolation

```
┌─────────────────────────────────────────────────────────────────┐
│                    Data Isolation Model                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  User A (stableId: "abc123")                                    │
│  ┌─────────────────────────────────────┐                        │
│  │  Vault Key: hash("abc123" + vaultId) │                       │
│  │  Can only access: own vaults         │                       │
│  │  Cannot access: User B's data        │                       │
│  └─────────────────────────────────────┘                        │
│                                                                  │
│  User B (stableId: "def456")                                    │
│  ┌─────────────────────────────────────┐                        │
│  │  Vault Key: hash("def456" + vaultId) │                       │
│  │  Can only access: own vaults         │                       │
│  │  Cannot access: User A's data        │                       │
│  └─────────────────────────────────────┘                        │
│                                                                  │
│  Admin Mnemonic (Bouncer)                                       │
│  ┌─────────────────────────────────────┐                        │
│  │  Signs transactions for all users    │                       │
│  │  CANNOT decrypt user data            │                       │
│  │  CANNOT forge proofs                 │                       │
│  │  Only relays authenticated requests  │                       │
│  └─────────────────────────────────────┘                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Threat Model

| Threat | Mitigation |
|--------|------------|
| Admin mnemonic leaked | User data still encrypted with user's PIN; attacker can't decrypt |
| User A tries to access User B's data | stableId-based isolation; ZK circuits enforce ownership |
| Observer tracks POL patterns | Timestamps encrypted; only "expired/not expired" provable |
| Beneficiary forges claim | ZK proof requires knowledge of commitment; unforgeable |
| HEIR employees access data | Shielded state; HEIR literally cannot see data |

### Nullifier System (Replay Prevention)

```
┌─────────────────────────────────────────────────────────────────┐
│                    Nullifier System                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Problem: Prevent reusing proofs for multiple claims            │
│                                                                  │
│  Solution:                                                       │
│  1. Each proof includes a nullifier: hash(vaultId + address + n)│
│  2. Nullifier stored on-chain when proof is used                │
│  3. Same proof cannot be verified twice (nullifier exists)      │
│                                                                  │
│  Example:                                                        │
│  ┌────────────────────────────────────────────┐                 │
│  │ Proof #1: nullifier = 0xabc...             │                 │
│  │ → Verified ✓                               │                 │
│  │ → Nullifier stored                         │                 │
│  │                                            │                 │
│  │ Proof #1 (replay): nullifier = 0xabc...   │                 │
│  │ → Rejected ✗ (nullifier already exists)   │                 │
│  └────────────────────────────────────────────┘                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Deployment Architecture

### Railway Services

```
┌─────────────────────────────────────────────────────────────────┐
│                    Railway Deployment                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Service: heir-main-backend                                     │
│  ├─ Includes: Midnight Bouncer Service                          │
│  ├─ Env vars:                                                   │
│  │  ├─ MIDNIGHT_ENABLED=true                                    │
│  │  ├─ MIDNIGHT_ADMIN_MNEMONIC=<24 words>                       │
│  │  ├─ MIDNIGHT_NETWORK_ID=preview                              │
│  │  ├─ MIDNIGHT_RPC_URL=wss://rpc.preview.midnight.network     │
│  │  ├─ MIDNIGHT_INDEXER_URL=wss://indexer.preview...           │
│  │  ├─ MIDNIGHT_PROOF_SERVER_URL=http://proof-server:6300      │
│  │  └─ MIDNIGHT_STORAGE_PASSWORD=<secure password>             │
│  └─ Connects to: MongoDB, Proof Server                          │
│                                                                  │
│  Service: heir-proof-server (NEW)                               │
│  ├─ Image: midnightnetwork/proof-server:6.1.0-alpha.6          │
│  ├─ Command: midnight-proof-server --network preview            │
│  ├─ Port: 6300 (internal)                                       │
│  └─ Resources: 2 CPU, 4GB RAM (proof generation is intensive)  │
│                                                                  │
│  Service: heir-chain-compiler                                   │
│  ├─ Includes: Midnight Compact compiler                         │
│  ├─ Env vars:                                                   │
│  │  ├─ MIDNIGHT_DEPLOYER_MNEMONIC=<24 words>                   │
│  │  ├─ MIDNIGHT_NETWORK_ID=preview                              │
│  │  └─ MIDNIGHT_PROOF_SERVER_URL=http://proof-server:6300      │
│  └─ Connects to: Proof Server                                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Local Development

```bash
# 1. Start proof server
docker run -p 6300:6300 midnightnetwork/proof-server:6.1.0-alpha.6 \
  -- midnight-proof-server --network preview

# 2. Set environment variables
export MIDNIGHT_ENABLED=true
export MIDNIGHT_ADMIN_MNEMONIC="your 24 word mnemonic"
export MIDNIGHT_STORAGE_PASSWORD="dev-password"
export MIDNIGHT_NETWORK_ID=preview

# 3. Start backend
cd server && npm run dev
```

---

## Migration Plan

### Phase 1: Parallel Operation
- Both MongoDB and Midnight store vault data
- MongoDB is source of truth
- Midnight is write-through cache

### Phase 2: Gradual Migration
- New vaults created in both systems
- Background job migrates existing vaults
- Feature flag controls read source

### Phase 3: Midnight Primary
- Midnight becomes source of truth
- MongoDB keeps encrypted backup
- Full privacy features enabled

```
┌─────────────────────────────────────────────────────────────────┐
│                    Migration State Machine                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  PHASE_1_PARALLEL                                               │
│  ├─ Write: MongoDB ✓ + Midnight ✓                               │
│  ├─ Read: MongoDB                                                │
│  └─ Proofs: Mock mode                                           │
│                                                                  │
│         │ All vaults synced                                     │
│         ▼                                                        │
│                                                                  │
│  PHASE_2_MIGRATION                                              │
│  ├─ Write: MongoDB ✓ + Midnight ✓                               │
│  ├─ Read: Midnight (fallback MongoDB)                           │
│  └─ Proofs: Real ZK proofs                                      │
│                                                                  │
│         │ Validation complete                                   │
│         ▼                                                        │
│                                                                  │
│  PHASE_3_MIDNIGHT_PRIMARY                                       │
│  ├─ Write: Midnight ✓ (MongoDB backup)                          │
│  ├─ Read: Midnight                                               │
│  └─ Proofs: Full production                                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Testing Strategy

### Unit Tests
- Bouncer service methods
- API route handlers
- Proof serialization/deserialization

### Integration Tests
- SDK connection to proof server
- Full proof generation cycle
- Cross-chain verification

### E2E Tests
- Complete claim flow with real proofs
- POL expiration detection
- Multi-beneficiary scenarios

---

## Monitoring & Observability

### Metrics to Track

| Metric | Description |
|--------|-------------|
| `midnight.proof.generation.duration` | Time to generate ZK proof |
| `midnight.proof.verification.success` | Proof verification success rate |
| `midnight.vault.store.duration` | Time to store in shielded state |
| `midnight.sdk.connection.status` | SDK connection health |
| `midnight.proof_server.availability` | Proof server uptime |

### Alerts

| Condition | Alert |
|-----------|-------|
| Proof server down > 5 min | Critical |
| Proof generation > 30s | Warning |
| SDK connection failed | Critical |
| Migration job stuck | Warning |

---

## Future Enhancements

1. **Threshold Signatures** - Multiple approvers for high-value claims
2. **Time-Locked Proofs** - Proofs that only become valid after a date
3. **Cross-Chain Atomic Claims** - Claim from multiple chains simultaneously
4. **Privacy-Preserving Analytics** - Aggregate stats without individual exposure
5. **Hardware Security Module** - HSM-backed mnemonic storage

---

## References

- [Midnight Documentation](https://docs.midnight.network/)
- [SDK Migration Guide](https://docs.midnight.network/how-to/migrate-from-testnet-02-to-preview)
- [Midnight SDK GitHub](https://github.com/midnightntwrk/midnight-sdk)
- [Compact Language Guide](https://docs.midnight.network/docs/build/compact)
- [Zero-Knowledge Proofs Explained](https://docs.midnight.network/docs/learn/zk-proofs)
