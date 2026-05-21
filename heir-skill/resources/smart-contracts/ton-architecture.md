# TON Inheritance Architecture

## Overview

Guidance for TON (FunC or Tact) inheritance contracts.

## Core Components

- **Master Contract:** Owns estate state and beneficiaries.
- **Child Contracts:** Optional per-beneficiary payout contracts.
- **Time Locks:** Delay execution until liveness checks fail.

## Suggested Structure

- `EstateMaster`
- `BeneficiaryPayout`
- `OracleBridge`

## Execution Rules

- Validate share totals.
- Use time-based triggers via block timestamps.
- Keep payload sizes small for cost efficiency.

## Security Considerations

- Validate sender and message bodies.
- Avoid unbounded loops for beneficiary payouts.
- Use deterministic order for payouts to avoid disputes.

## Integration Points

- **Oracles:** External verification of death events.
- **Off-chain:** Legal document storage and attestations.
