# Gas Optimization for Inheritance Contracts

## EVM Focus

- Avoid storage writes in loops.
- Use `uint256` and packed structs carefully.
- Cache array lengths.
- Use events instead of storage for historical logs.

## Distribution Strategies

- Batch payouts with a maximum per transaction.
- Allow beneficiaries to claim (pull model) vs push.
- Precompute share basis points to avoid division rounding.

## Data Storage

- Store immutable references (hashes) rather than full documents.
- Prefer mappings over arrays for large sets.
- Use short strings or enums where possible.
