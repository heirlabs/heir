# Digital-Only Estates

## Overview

Estates composed primarily of crypto, NFTs, or digital accounts need strong key custody and clear execution triggers.

## Key Inputs

- Asset inventory (wallets, exchanges, NFTs, domains)
- Custody model (self-custody vs exchange)
- Beneficiary wallet addresses
- Dead man's switch interval

## Risks and Flags

- Lost keys and lack of recovery.
- Exchange terms limiting transfer.
- Price volatility between trigger and distribution.

## Recommended Approach

- Require multi-sig with executor.
- Use pull-based claims for beneficiaries.
- Keep legal attestations off-chain, hash on-chain.
