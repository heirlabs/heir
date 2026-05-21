# Contract Templates

Use this reference to structure HEIR contract generation inputs.

## Shared Inputs

All contract generation requests include:

- `blockchain`: `evm`, `solana`, or `ton`
- `ownerAddress`: Owner/testator wallet
- `beneficiaries`: List with name, address, percentage
- `inheritanceTemplate`: Legal framework key
- `deadMansSwitch`: Optional trigger configuration

Example:

```json
{
  "blockchain": "evm",
  "ownerAddress": "0xOWNER",
  "beneficiaries": [
    { "name": "Spouse", "address": "0x1", "percentage": 50 },
    { "name": "Child 1", "address": "0x2", "percentage": 25 },
    { "name": "Child 2", "address": "0x3", "percentage": 25 }
  ],
  "inheritanceTemplate": "common-law",
  "deadMansSwitch": {
    "enabled": true,
    "intervalDays": 365
  }
}
```

## EVM (Solidity)

- **Network**: Ethereum, Polygon, Base, etc.
- **Output**: ABI + bytecode
- **Features**: Dead man's switch, multi-beneficiary distribution

Tips:
- Validate addresses are EVM-format (0x...)
- Ensure beneficiary percentages sum to 100

## Solana (Rust)

- **Network**: Solana mainnet/devnet
- **Output**: Program source
- **Features**: Program derived accounts for state

Tips:
- Use base58 addresses
- Consider PDA authority if using automated triggers

## TON (FunC)

- **Network**: TON mainnet
- **Output**: FunC contract source
- **Features**: Deterministic distribution logic

Tips:
- Use TON address format
- Keep beneficiary list within network constraints

## Dead Man's Switch

Configuration:

```json
{
  "enabled": true,
  "intervalDays": 365
}
```

## Template Keys

- `common-law`
- `civil-law`
- `islamic-mirth`
- `islamic-wasiyyah`
- `islamic-waqf`
- `hindu`
- `jewish`
- `chinese`
- `japanese`
- `christian`
- `african`
- `indigenous`
- `custom`

## HEIR API

```bash
POST https://api.heir.es/api/v1/contracts/generate
```
