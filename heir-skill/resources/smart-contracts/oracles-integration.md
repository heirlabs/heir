# Oracle Integration for Death Verification

## Overview

Inheritance workflows depend on external confirmation (death certificates, medical attestations, registries).

## Oracle Design

- **Quorum:** Require multiple independent sources.
- **Attestation:** Signed payloads with metadata hashes.
- **Dispute Window:** Time delay before final execution.

## Recommended Fields

- Deceased identifier hash
- Issuer identity (registry/hospital)
- Timestamp and jurisdiction
- Document hash (off-chain stored)

## Risk Controls

- Reject stale attestations.
- Require multi-sig for override actions.
- Log all oracle updates with events.
