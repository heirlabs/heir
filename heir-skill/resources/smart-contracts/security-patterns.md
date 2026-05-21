# Security Patterns for Inheritance Contracts

## Core Principles

- Minimize trust in off-chain inputs.
- Validate distribution totals and beneficiaries.
- Require multi-party authorization for overrides.

## Recommended Patterns

- **Reentrancy Protection:** `ReentrancyGuard` or checks-effects-interactions.
- **Access Control:** Role-based permissions for testator/executor.
- **Timelocks:** Delay critical actions to allow dispute windows.
- **Event Logging:** Emit detailed distribution logs.
- **Fail-Safe States:** Pause or freeze on suspicious conditions.

## Common Pitfalls

- Unbounded loops over beneficiary lists.
- Missing share sum validation.
- Mutable beneficiary arrays without audit trails.
- Oracle data without quorum validation.

## Off-Chain Coordination

- Require signed attestations for legal documents.
- Store hashes on-chain; keep originals off-chain.
- Use multi-sig for executor actions.
