# Solana Inheritance Architecture

## Overview

Guidance for Solana programs (Rust/Anchor) supporting inheritance workflows.

## Core Components

- **Program Derived Addresses (PDAs):** Plan, beneficiary, and asset state.
- **Instruction Set:** Initialize, update, check-in, trigger, distribute.
- **Account Validation:** Enforce signer and ownership constraints.

## Suggested Account Model

- `EstatePlan` PDA
- `Beneficiary` PDA
- `DistributionLog` PDA
- `OracleAttestation` PDA

## Execution Notes

- Prefer deterministic account sizes to avoid reallocations.
- Use CPI to token programs for transfers.
- Enforce clock-based liveness checks via `Clock`.

## Security Considerations

- Strict account constraints in Anchor.
- Avoid mutable account leaks between instructions.
- Use checked math and explicit bounds for share sums.

## Integration Points

- **Oracle:** Death verification attestation account.
- **UI:** Read-only queries and event logs.
