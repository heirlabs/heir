# MCP Workflow Examples

## Overview

This document provides complete workflow examples showing how to chain HEIR MCP tools together for common estate planning scenarios.

## Workflow 1: Islamic Estate Planning (Complete Flow)

### Scenario

A UAE resident wants to set up Islamic inheritance for their crypto holdings following Hanafi madhab.

### Step-by-Step Workflow

```
WORKFLOW: Islamic Crypto Estate

Step 1: Understand UAE jurisdiction
─────────────────────────────────
Tool: heir_get_jurisdiction
Input: { "code": "uae", "include_rules": true }

Result: UAE uses dual system - Sharia for Muslims, civil for non-Muslims
Key insight: Full Sharia applies, Hanafi is majority madhab

Step 2: Get client's family structure
────────────────────────────────────
Client provides:
- Married (1 wife)
- 2 sons (ages 15, 12)
- 1 daughter (age 10)
- Mother living (father deceased)
- Estate: $500,000 crypto

Step 3: Calculate shares
───────────────────────
Tool: heir_calculate_shares
Input: {
  "framework": "islamic",
  "config": { "madhab": "hanafi" },
  "family": {
    "spouse": true,
    "sons": 2,
    "daughters": 1,
    "mother": true,
    "father": false
  },
  "estate_value": 500000
}

Result:
┌──────────────┬─────────┬──────────┐
│ Heir         │ Share   │ Amount   │
├──────────────┼─────────┼──────────┤
│ Wife         │ 12.50%  │ $62,500  │
│ Mother       │ 16.67%  │ $83,350  │
│ Son 1        │ 28.33%  │ $141,650 │
│ Son 2        │ 28.33%  │ $141,650 │
│ Daughter     │ 14.17%  │ $70,850  │
└──────────────┴─────────┴──────────┘

Step 4: Client wants 10% to charity (wasiyyah)
─────────────────────────────────────────────
Tool: heir_validate_beneficiaries
Input: {
  "framework": "islamic",
  "beneficiaries": [
    { "relationship": "wife", "share": 1125 },
    { "relationship": "mother", "share": 1500 },
    { "relationship": "son", "share": 2550 },
    { "relationship": "son", "share": 2550 },
    { "relationship": "daughter", "share": 1275 },
    { "relationship": "charity", "share": 1000 }
  ]
}

Result: VALID ✓
- Wasiyyah (10%) within 33.33% limit
- Fixed shares adjusted proportionally (90% of calculated)
- All heirs receive their entitled minimum

Step 5: Estimate deployment costs
────────────────────────────────
Tool: heir_estimate_gas
Input: {
  "chain": "polygon",
  "contract_type": "inheritance_vault",
  "beneficiaries": 6,
  "features": ["dead_man_switch", "oracle_verification"]
}

Result:
- Deployment: $0.05
- Monthly check-in: $0.001
- Distribution: $0.004
- Recommendation: Polygon ideal for this estate size

Step 6: Generate contract
───────────────────────
Tool: heir_generate_contract
Input: {
  "framework": "islamic",
  "chain": "polygon",
  "beneficiaries": [
    { "name": "Wife", "wallet": "0x...", "share": 1125 },
    { "name": "Mother", "wallet": "0x...", "share": 1500 },
    { "name": "Son 1", "wallet": "0x...", "share": 2550 },
    { "name": "Son 2", "wallet": "0x...", "share": 2550 },
    { "name": "Daughter", "wallet": "0x...", "share": 1275 },
    { "name": "Islamic Relief", "wallet": "0x...", "share": 1000 }
  ],
  "dead_man_switch": {
    "interval_days": 45,
    "grace_period_days": 14
  }
}

Result: Contract code, ABI, deployment instructions

WORKFLOW COMPLETE ✓
```

---

## Workflow 2: Cross-Border Estate Analysis

### Scenario

Client has assets in France, UK, and UAE. Need to understand how each jurisdiction treats the estate.

### Workflow

```
WORKFLOW: Cross-Border Analysis

Step 1: Gather jurisdictions
──────────────────────────
Tool: heir_get_jurisdiction (x3)
Inputs: "france", "united-kingdom", "uae"

Results:
┌─────────────┬─────────────┬─────────────────┬─────────────┐
│ Jurisdiction│ System      │ Forced Heirship │ Tax         │
├─────────────┼─────────────┼─────────────────┼─────────────┤
│ France      │ Civil Law   │ Yes (2/3)       │ 5-60%       │
│ UK          │ Common Law  │ No*             │ 40% >£325K  │
│ UAE         │ Mixed       │ Yes (Muslims)   │ 0%          │
└─────────────┴─────────────┴─────────────────┴─────────────┘
*UK has family provision claims

Step 2: Analyze tax implications
───────────────────────────────
Tool: heir_get_tax_estimate (x3)
Estate: €2,000,000 total
- France property: €800,000
- UK property: €700,000
- UAE assets: €500,000

Beneficiaries: Spouse (50%), 2 children (25% each)

Results:
┌─────────────┬─────────────┬─────────────┬─────────────┐
│ Jurisdiction│ Taxable     │ Tax Due     │ Effective   │
├─────────────┼─────────────┼─────────────┼─────────────┤
│ France      │ €100,000    │ €14,000     │ 1.75%       │
│ UK          │ €375,000    │ €150,000    │ 21.4%       │
│ UAE         │ €0          │ €0          │ 0%          │
├─────────────┼─────────────┼─────────────┼─────────────┤
│ TOTAL       │ €475,000    │ €164,000    │ 8.2%        │
└─────────────┴─────────────┴─────────────┴─────────────┘

Step 3: Check for conflicts
─────────────────────────
Tool: heir_explain_framework
Input: { "framework": "civil_law", "scenario": "cross_border" }

Key finding: 
- Brussels IV allows professio juris (choice of nationality law)
- If client is French national, can elect French law for entire estate
- But: UK immovable property may still follow UK rules

Step 4: Optimization recommendations
──────────────────────────────────
Based on analysis:

1. MAXIMIZE UAE ASSETS
   - No inheritance tax
   - Move liquid assets to UAE entities
   - HEIR contract deployed in UAE

2. UK PROPERTY STRATEGY
   - Consider lifetime transfers (7-year rule)
   - Or: Purchase through company structure
   - Reduces UK IHT exposure

3. FRENCH COMPLIANCE
   - Must respect réserve héréditaire
   - Children entitled to 2/3 combined
   - Spouse can choose usufruct or 1/4

Step 5: Generate multi-chain contracts
────────────────────────────────────
For crypto assets (€300,000):
- Deploy on Polygon (UAE-based, low fees)
- Distribution matches overall estate plan
- Dead man's switch: 30 days

WORKFLOW COMPLETE ✓
```

---

## Workflow 3: Business Succession Planning

### Scenario

Family business owner wants to pass business to active children while being fair to non-active child.

### Workflow

```
WORKFLOW: Business Succession

Step 1: Understand client situation
─────────────────────────────────
Client: Robert, 65, California
Business: Martinez Manufacturing LLC (100% owned)
Value: $4,500,000

Children:
- Carlos (38): COO, active in business
- Diego (32): Sales Director, active
- Maria (35): Doctor, not involved

Goal: Business continuity + fairness

Step 2: Check jurisdiction rules
───────────────────────────────
Tool: heir_get_jurisdiction
Input: { "code": "usa-california" }

Result:
- Common law: Full testamentary freedom
- Community property state: Spouse entitled to half
- No forced heirship for children

Step 3: Calculate "fair" distribution
───────────────────────────────────
Total estate: $9,500,000
- Business: $4,500,000
- Other assets: $5,000,000

Option A: Equal split (1/3 each)
- Each child: ~$3,166,667
- Problem: Maria gets 1/3 of illiquid business

Option B: Business to active children, equalize Maria
- Carlos: 60% business ($2,700,000)
- Diego: 40% business ($1,800,000)
- Maria: Life insurance + investments ($2,500,000)

Tool: heir_validate_beneficiaries
Input: {
  "framework": "common_law",
  "beneficiaries": [
    { "name": "Carlos", "share": 2900 },
    { "name": "Diego", "share": 1900 },
    { "name": "Maria", "share": 2700 },
    { "name": "Spouse", "share": 2500 }
  ]
}

Result: VALID ✓ (Common law has no forced shares)

Step 4: Tax analysis
──────────────────
Tool: heir_get_tax_estimate
Input: {
  "jurisdiction": "usa-california",
  "estate_value": 9500000,
  "beneficiaries": [
    { "relationship": "spouse", "share": 0.25 },
    { "relationship": "child", "share": 0.29 },
    { "relationship": "child", "share": 0.19 },
    { "relationship": "child", "share": 0.27 }
  ]
}

Result:
- Federal exemption: $13.61M (estate under threshold)
- Federal tax: $0
- California: No state estate tax
- Total tax: $0

Step 5: HEIR contract for crypto portion
──────────────────────────────────────
Robert has $150,000 crypto

Tool: heir_generate_contract
Input: {
  "framework": "common_law",
  "chain": "ethereum",
  "beneficiaries": [
    { "name": "Carlos", "wallet": "0x...", "share": 5000 },
    { "name": "Diego", "wallet": "0x...", "share": 5000 }
  ],
  "options": {
    "notes": "Business-related crypto only. Maria receives equalization from other assets."
  }
}

Result: Contract for business successors

Step 6: Buy-sell agreement integration
────────────────────────────────────
Recommendation: HEIR contract + traditional buy-sell agreement
- Buy-sell covers business interest
- Life insurance funds buyout
- HEIR handles digital assets

WORKFLOW COMPLETE ✓
```

---

## Workflow 4: Quick Framework Comparison

### Scenario

Client wants to understand how different frameworks would distribute their estate.

### Workflow

```
WORKFLOW: Framework Comparison

Client situation:
- Married with 2 children
- Estate: $1,000,000
- Wants to understand options

Step 1: Run calculations across frameworks
─────────────────────────────────────────
Family: { spouse: true, children: 2 }

Tool: heir_calculate_shares (x5)

Results:
┌──────────────┬──────────┬──────────┬──────────┐
│ Framework    │ Spouse   │ Child 1  │ Child 2  │
├──────────────┼──────────┼──────────┼──────────┤
│ Common Law   │ 50%      │ 25%      │ 25%      │
│ (per stirpes)│ $500,000 │ $250,000 │ $250,000 │
├──────────────┼──────────┼──────────┼──────────┤
│ Civil Law    │ 25%*     │ 37.5%    │ 37.5%    │
│ (French)     │ $250,000 │ $375,000 │ $375,000 │
├──────────────┼──────────┼──────────┼──────────┤
│ Islamic      │ 12.5%    │ 29.17%   │ 29.17%   │
│ (Hanafi)     │ $125,000 │ $291,700 │ $291,700 │
│ + Mother gets│          │ 16.67%   │          │
│              │          │ $166,700 │          │
├──────────────┼──────────┼──────────┼──────────┤
│ Hindu        │ 33.33%   │ 33.33%   │ 33.33%   │
│ (Class I)    │ $333,333 │ $333,333 │ $333,333 │
├──────────────┼──────────┼──────────┼──────────┤
│ Jewish       │ 0%**     │ 66.67%   │ 33.33%   │
│ (Halacha)    │ $0       │ $666,670 │ $333,330 │
└──────────────┴──────────┴──────────┴──────────┘

*Civil law: Spouse can choose usufruct or 1/4 ownership
**Jewish: Spouse has maintenance rights, not inheritance

Step 2: Explain key differences
─────────────────────────────
Tool: heir_explain_framework (for each)

Key insights:
1. Common Law: Maximum flexibility
2. Civil Law: Protects children (2/3 reserved)
3. Islamic: Fixed shares from Quran
4. Hindu: Equal shares to Class I heirs
5. Jewish: Sons inherit, daughters maintained

Step 3: Client's jurisdiction
───────────────────────────
Tool: heir_get_jurisdiction
Input: { "code": "usa-texas" }

Result: Common law, full testamentary freedom
Client can choose any distribution they want!

WORKFLOW COMPLETE ✓
```

---

## Workflow 5: Validation and Error Correction

### Scenario

Client proposes a distribution that violates framework rules.

### Workflow

```
WORKFLOW: Validation Cycle

Step 1: Initial proposal
───────────────────────
Client wants Islamic framework with:
- Wife: 10% (too low)
- Charity: 50% (too high)
- Son: 40%

Tool: heir_validate_beneficiaries
Input: {
  "framework": "islamic",
  "beneficiaries": [
    { "relationship": "wife", "share": 1000 },
    { "relationship": "charity", "share": 5000 },
    { "relationship": "son", "share": 4000 }
  ]
}

Result: INVALID ❌
Errors:
1. Wife must receive at least 12.5% (1/8) with children
2. Wasiyyah (charity) cannot exceed 33.33%

Step 2: Explain rules
───────────────────
Tool: heir_explain_framework
Input: { 
  "framework": "islamic", 
  "scenario": "wife_son_charity" 
}

Result:
- Wife's fixed share: 1/8 = 12.5% (mandatory)
- Son receives residue after fixed shares
- Wasiyyah maximum: 1/3 = 33.33%

Step 3: Adjusted proposal
───────────────────────
New distribution:
- Wasiyyah (charity): 30%
- Wife: 12.5% of remaining (8.75% of total)
- Son: 87.5% of remaining (61.25% of total)

Tool: heir_validate_beneficiaries
Input: {
  "framework": "islamic",
  "beneficiaries": [
    { "relationship": "charity", "share": 3000 },
    { "relationship": "wife", "share": 875 },
    { "relationship": "son", "share": 6125 }
  ]
}

Result: VALID ✓
Notes:
- Wasiyyah within limit (30% < 33.33%)
- Wife receives correct 1/8 of post-wasiyyah estate
- Son receives residue

Step 4: Generate compliant contract
─────────────────────────────────
Tool: heir_generate_contract
Input: [validated beneficiaries]

Result: Contract code ready for deployment

WORKFLOW COMPLETE ✓
```

---

## Best Practices for Workflow Design

### 1. Always Start with Jurisdiction

```
heir_get_jurisdiction → understand applicable law
Then: Choose appropriate framework
```

### 2. Validate Before Generating

```
heir_calculate_shares → heir_validate_beneficiaries → heir_generate_contract
```

### 3. Compare Costs Across Chains

```
heir_estimate_gas(ethereum) → heir_estimate_gas(polygon) → heir_estimate_gas(arbitrum)
Recommend: Lowest cost that meets security needs
```

### 4. Explain, Don't Just Calculate

```
heir_calculate_shares + heir_explain_framework
User should understand WHY the distribution is what it is
```

### 5. Include Disclaimers

Every workflow should end with:
- "This is informational guidance, not legal advice"
- "Consult qualified estate planning attorney"
- "Tax treatment may vary"
