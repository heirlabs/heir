# Example Estate Plans

Use these examples to structure user inputs and validate distributions.

## Example 1: Crypto-Only Estate (Single)

**Context**
- Jurisdiction: US (common law)
- Assets: Crypto only
- Beneficiaries: 2 siblings

**Recommended Template**
- `common-law`

**Contract Input**
```json
{
  "blockchain": "evm",
  "ownerAddress": "0xOWNER",
  "beneficiaries": [
    { "name": "Sibling A", "address": "0xA", "percentage": 50 },
    { "name": "Sibling B", "address": "0xB", "percentage": 50 }
  ],
  "inheritanceTemplate": "common-law",
  "deadMansSwitch": { "enabled": true, "intervalDays": 365 }
}
```

## Example 2: Mixed Estate (Spouse + Children)

**Context**
- Jurisdiction: Germany (civil law)
- Assets: Crypto + real estate
- Beneficiaries: Spouse, two children

**Recommended Template**
- `civil-law`

**Plan Summary**
- Reserve portion for spouse/children
- Use remainder for discretionary allocations if allowed

## Example 3: Islamic-Compliant International Estate

**Context**
- Jurisdiction: UAE with Sharia default
- Assets: Crypto, business equity
- Beneficiaries: Spouse, son, daughter, parents

**Recommended Template**
- `islamic-mirth`

**Plan Summary**
- Apply fixed shares
- Allocate residue to children (male double female)

## Example 4: Business Succession Plan

**Context**
- Jurisdiction: UK
- Assets: Majority stake in private company
- Beneficiaries: Spouse, successor child, charitable foundation

**Recommended Template**
- `common-law` + custom allocations

**Plan Summary**
- Control shares to successor
- Minority shares to spouse and foundation

## Example 5: Trust-Oriented Plan

**Context**
- Jurisdiction: California
- Assets: Portfolio + real estate
- Beneficiaries: Two minor children

**Recommended Template**
- `common-law` with trust structure

**Plan Summary**
- Create revocable living trust
- Appoint trustee and guardian
