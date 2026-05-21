# EVM Inheritance Architecture

## Overview

Guidance for EVM-based inheritance contracts (Solidity/Vyper).

## Core Components

- **Registry:** Assets, beneficiaries, and plan metadata.
- **Distribution Engine:** Percentage validation and execution.
- **Dead Man's Switch:** Time-based liveness checks.
- **Executor/Guardian Roles:** Multi-sig or delegated authority.
- **Audit Log:** Immutable event trail for legal review.

## Suggested Contract Layout

- `InheritanceRegistry`
- `BeneficiaryManager`
- `DistributionEngine`
- `LivenessOracleAdapter`
- `AccessControl` (role-based)

## Data Model (Example)

```solidity
struct Beneficiary {
    address wallet;
    uint256 shareBps; // 10000 = 100%
    bool isActive;
}

struct EstatePlan {
    address testator;
    Beneficiary[] beneficiaries;
    uint256 lastCheckIn;
    bool isFinalized;
}
```

## Execution Rules

- Shares must sum to 100%.
- Block execution if liveness check is current.
- Require debt and tax settlement off-chain confirmation before distribution.
- Emit events for each distribution step.

## Security Considerations

- Use `ReentrancyGuard`.
- Enforce share sum constraints.
- Avoid iterating over unbounded arrays in a single transaction.
- Require explicit beneficiary activation.

## Integration Points

- **Oracles:** Death verification, identity checks.
- **Front-end:** Contract state for dashboards.
- **Off-chain:** Document storage and legal attestations.
