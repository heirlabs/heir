# Midnight Compact Contracts

This directory contains Midnight Compact smart contracts for the HEIR privacy layer.

## Overview

These contracts provide:
- **Shielded vault storage** - User inheritance data stored in Midnight's private state
- **ZK proof generation** - Prove beneficiary eligibility without revealing details
- **Private proof-of-life** - Attestations that don't reveal timing patterns
- **Selective disclosure** - KYC compliance without full data exposure

## Contracts

### InheritanceVault.compact
Main contract for storing encrypted vault data in shielded state.
- Store/retrieve vault data by user stableId
- Generate ZK proofs for beneficiary verification
- Range proofs for share amounts

### ProofOfLife.compact
Handles proof-of-life attestations with privacy.
- Record POL timestamps in shielded state
- ZK proofs for expiration without revealing exact timing
- Support for multiple vaults per user

### BeneficiaryRegistry.compact
Shielded beneficiary data management.
- Store beneficiary details privately
- Generate membership proofs
- Selective attribute disclosure

## Development

### Prerequisites
- Midnight Compact compiler (`compactc`)
- Midnight SDK (`@midnight.network/dapp`)
- Node.js 18+

### Compilation
```bash
# Compile contracts (when compactc is available)
compactc InheritanceVault.compact -o ../server/contracts/InheritanceVault.js
compactc ProofOfLife.compact -o ../server/contracts/ProofOfLife.js
compactc BeneficiaryRegistry.compact -o ../server/contracts/BeneficiaryRegistry.js
```

### Deployment
Contracts are deployed via the bouncer service using the admin mnemonic.
See `server/services/midnightBouncer.js` for deployment logic.

## Compact Language Notes

Compact is Midnight's TypeScript-like language for privacy-preserving smart contracts.

### Key Concepts

1. **Shielded State** (`private`): Data that's never visible on-chain
2. **Public State** (`public`): Minimal metadata visible on-chain
3. **Circuits**: ZK proof generation functions
4. **Transitions**: State modification functions

### Example Pattern
```typescript
export contract Example {
  // Private state - never visible
  private secretData: Map<Hash, Data>;
  
  // Public state - visible on-chain
  public dataCount: Number;
  
  // Transition - modifies state
  transition addData(key: Hash, value: Data): void {
    this.secretData.set(key, value);
    this.dataCount += 1;
  }
  
  // Circuit - generates ZK proof
  circuit proveDataExists(key: Hash): ExistenceProof {
    assert(this.secretData.has(key));
    return generateProof();
  }
}
```

## Security Considerations

1. **Bouncer Authorization**: Only the bouncer address can call transitions
2. **User Isolation**: Data is keyed by stableId to prevent cross-user access
3. **Proof Verification**: ZK proofs must be verified on target chains (EVM/Solana/TON)

## Resources

- [Midnight Documentation](https://docs.midnight.network/)
- [Compact Language Reference](https://docs.midnight.network/docs/build/compact)
- [Example Apps](https://docs.midnight.network/docs/build/example-apps)

