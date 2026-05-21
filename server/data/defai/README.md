# DEFAI Holder Snapshots

This directory contains the DEFAI token holder snapshot data used for migration points.

## Required Files

You need to populate these files with actual data from prod-one:

### `march31-holders.json`
March 31 snapshot. Format:
```json
[
  {
    "account": "SolanaWalletAddressHere...",
    "tokenAccount": "TokenAccountAddressHere...",
    "quantity": 1000000
  }
]
```

### `may20-holders.json`
May 20 snapshot. Same format as above.

## Data Source

Export from prod-one repository:
- `defai_holders_may20.json`
- March 31 snapshot (if available)

## Important Notes

1. Addresses should be stored exactly as they appear in the original snapshots (base58 format, case-sensitive)
2. The service preserves original case for snapshot lookups, but normalizes to lowercase for database storage
3. `quantity` is the raw token amount (not formatted)
