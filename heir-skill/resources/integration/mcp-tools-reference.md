# MCP Tools Reference for HEIR

## Overview

The HEIR Model Context Protocol (MCP) integration enables AI assistants like Claude to interact with the HEIR platform programmatically. This document describes all available MCP tools and their usage.

## Available Tools

### heir_get_jurisdiction

Retrieves detailed inheritance law information for a specific jurisdiction.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `code` | string | Yes | Jurisdiction code (e.g., "france", "usa-california") |
| `include_rules` | boolean | No | Include calculation rules |
| `include_tax` | boolean | No | Include tax information |

**Example Usage:**
```
Tool: heir_get_jurisdiction
Parameters: {
  "code": "france",
  "include_rules": true,
  "include_tax": true
}
```

**Response:**
```json
{
  "jurisdiction": "france",
  "name": "France",
  "legalSystem": "civil_law",
  "forcedHeirship": {
    "applies": true,
    "reserveHeirs": ["children", "spouse"],
    "reservePortion": {
      "oneChild": 0.50,
      "twoChildren": 0.6667,
      "threeOrMore": 0.75
    }
  },
  "taxation": {
    "inheritanceTax": true,
    "rates": {
      "directLine": "5-45%",
      "spouse": "exempt"
    }
  }
}
```

---

### heir_calculate_shares

Calculates inheritance shares based on family structure and legal framework.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `framework` | string | Yes | Legal framework |
| `family` | object | Yes | Family structure |
| `estate_value` | number | No | Total estate value |
| `config` | object | No | Framework-specific config |

**Family Object Structure:**
```json
{
  "spouse": true,
  "sons": 2,
  "daughters": 1,
  "father": false,
  "mother": true,
  "brothers": 0,
  "sisters": 1
}
```

**Example Usage:**
```
Tool: heir_calculate_shares
Parameters: {
  "framework": "islamic",
  "config": {"madhab": "hanafi"},
  "family": {
    "spouse": true,
    "sons": 2,
    "daughters": 1,
    "mother": true
  },
  "estate_value": 1000000
}
```

**Response:**
```json
{
  "framework": "islamic",
  "madhab": "hanafi",
  "distribution": [
    {"heir": "wife", "share": 0.125, "amount": 125000, "basis": "1/8 (with children)"},
    {"heir": "mother", "share": 0.1667, "amount": 166700, "basis": "1/6 (with children)"},
    {"heir": "son_1", "share": 0.2833, "amount": 283300, "basis": "residuary (2x daughter)"},
    {"heir": "son_2", "share": 0.2833, "amount": 283300, "basis": "residuary (2x daughter)"},
    {"heir": "daughter", "share": 0.1417, "amount": 141700, "basis": "residuary (1x)"}
  ],
  "total": 1000000,
  "notes": ["Shares calculated using Hanafi rules", "Residuary distributed 2:1 sons:daughters"]
}
```

---

### heir_generate_contract

Generates smart contract code for inheritance vault.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `framework` | string | Yes | Legal framework |
| `chain` | string | Yes | Target blockchain |
| `beneficiaries` | array | Yes | List of beneficiaries |
| `dead_man_switch` | object | No | DMS configuration |
| `options` | object | No | Additional options |

**Example Usage:**
```
Tool: heir_generate_contract
Parameters: {
  "framework": "common_law",
  "chain": "ethereum",
  "beneficiaries": [
    {"name": "Spouse", "wallet": "0x...", "share": 5000},
    {"name": "Child 1", "wallet": "0x...", "share": 2500},
    {"name": "Child 2", "wallet": "0x...", "share": 2500}
  ],
  "dead_man_switch": {
    "interval_days": 30,
    "grace_period_days": 14
  }
}
```

**Response:**
```json
{
  "success": true,
  "contract": {
    "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.20;...",
    "abi": [...],
    "bytecode": "0x...",
    "estimated_gas": 2500000
  },
  "deployment_instructions": {
    "chain": "ethereum",
    "constructor_args": [],
    "recommended_gas_price": "30 gwei"
  }
}
```

---

### heir_estimate_gas

Estimates deployment and operation costs.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `chain` | string | Yes | Target blockchain |
| `contract_type` | string | Yes | Type of contract |
| `beneficiaries` | number | Yes | Number of beneficiaries |
| `features` | array | No | Enabled features |

**Example Usage:**
```
Tool: heir_estimate_gas
Parameters: {
  "chain": "polygon",
  "contract_type": "inheritance_vault",
  "beneficiaries": 4,
  "features": ["dead_man_switch", "oracle_verification"]
}
```

**Response:**
```json
{
  "chain": "polygon",
  "estimates": {
    "deployment": {
      "gas_units": 2450000,
      "cost_native": "0.05 MATIC",
      "cost_usd": "$0.04"
    },
    "check_in": {
      "gas_units": 45000,
      "cost_native": "0.001 MATIC",
      "cost_usd": "$0.001"
    },
    "distribution": {
      "gas_units": 250000,
      "cost_native": "0.005 MATIC",
      "cost_usd": "$0.004"
    }
  },
  "comparison": {
    "ethereum": "$180",
    "polygon": "$0.04",
    "arbitrum": "$1.50"
  }
}
```

---

### heir_list_frameworks

Lists all supported legal frameworks with summaries.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `include_details` | boolean | No | Include detailed descriptions |

**Example Usage:**
```
Tool: heir_list_frameworks
Parameters: {"include_details": true}
```

**Response:**
```json
{
  "frameworks": [
    {
      "id": "islamic",
      "name": "Islamic (Sharia/Fara'id)",
      "description": "Fixed shares based on Quranic injunctions",
      "variants": ["hanafi", "shafi", "maliki", "hanbali", "jafari"],
      "key_features": ["fixed_shares", "2:1_son_daughter", "wasiyyah_limit"]
    },
    {
      "id": "civil_law",
      "name": "Civil Law (Forced Heirship)",
      "description": "Reserved portion for forced heirs",
      "variants": ["french", "german", "spanish", "italian"],
      "key_features": ["legitime", "testamentary_freedom_limited"]
    },
    {
      "id": "common_law",
      "name": "Common Law",
      "description": "Full testamentary freedom",
      "variants": ["per_stirpes", "per_capita"],
      "key_features": ["testamentary_freedom", "elective_share"]
    }
  ]
}
```

---

### heir_search_jurisdictions

Searches jurisdictions by various criteria.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `query` | string | No | Search text |
| `region` | string | No | Filter by region |
| `legal_system` | string | No | Filter by legal system |
| `forced_heirship` | boolean | No | Filter by forced heirship |
| `limit` | number | No | Max results (default 10) |

**Example Usage:**
```
Tool: heir_search_jurisdictions
Parameters: {
  "region": "middle_east",
  "legal_system": "islamic",
  "limit": 5
}
```

**Response:**
```json
{
  "results": [
    {"code": "saudi-arabia", "name": "Saudi Arabia", "legal_system": "islamic"},
    {"code": "uae", "name": "United Arab Emirates", "legal_system": "mixed"},
    {"code": "qatar", "name": "Qatar", "legal_system": "islamic"},
    {"code": "kuwait", "name": "Kuwait", "legal_system": "islamic"},
    {"code": "bahrain", "name": "Bahrain", "legal_system": "mixed"}
  ],
  "total": 15
}
```

---

### heir_validate_beneficiaries

Validates beneficiary configuration against framework rules.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `framework` | string | Yes | Legal framework |
| `beneficiaries` | array | Yes | Beneficiary list |
| `family` | object | No | Family structure for validation |

**Example Usage:**
```
Tool: heir_validate_beneficiaries
Parameters: {
  "framework": "islamic",
  "beneficiaries": [
    {"relationship": "wife", "share": 1250},
    {"relationship": "son", "share": 4375},
    {"relationship": "daughter", "share": 2187},
    {"relationship": "charity", "share": 2188}
  ],
  "family": {
    "spouse": true,
    "sons": 1,
    "daughters": 1
  }
}
```

**Response:**
```json
{
  "valid": false,
  "errors": [
    {
      "code": "SHARE_TOTAL_EXCEEDED",
      "message": "Total shares (10000) correct, but distribution violates Islamic rules",
      "details": "Charity receiving 21.88% exceeds wasiyyah limit of 33.33%"
    }
  ],
  "warnings": [
    {
      "code": "WASIYYAH_TO_HEIR",
      "message": "Under Hanafi fiqh, wasiyyah to heirs requires other heirs' consent"
    }
  ],
  "suggestions": [
    "Reduce charity share to 3333 (33.33%) maximum",
    "Redistribute excess to fixed-share heirs"
  ]
}
```

---

### heir_get_tax_estimate

Estimates inheritance/estate tax for a jurisdiction.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `jurisdiction` | string | Yes | Jurisdiction code |
| `estate_value` | number | Yes | Total estate value |
| `beneficiaries` | array | Yes | Beneficiary relationships |
| `currency` | string | No | Value currency (default USD) |

**Example Usage:**
```
Tool: heir_get_tax_estimate
Parameters: {
  "jurisdiction": "france",
  "estate_value": 500000,
  "beneficiaries": [
    {"relationship": "spouse", "share": 0.5},
    {"relationship": "child", "share": 0.25},
    {"relationship": "child", "share": 0.25}
  ],
  "currency": "EUR"
}
```

**Response:**
```json
{
  "jurisdiction": "france",
  "estate_value": 500000,
  "currency": "EUR",
  "tax_breakdown": [
    {
      "beneficiary": "spouse",
      "inheritance": 250000,
      "exemption": 250000,
      "taxable": 0,
      "tax": 0,
      "effective_rate": "0%",
      "notes": "Spouse fully exempt"
    },
    {
      "beneficiary": "child_1",
      "inheritance": 125000,
      "exemption": 100000,
      "taxable": 25000,
      "tax": 1750,
      "effective_rate": "1.4%",
      "notes": "€100,000 child exemption applied"
    },
    {
      "beneficiary": "child_2",
      "inheritance": 125000,
      "exemption": 100000,
      "taxable": 25000,
      "tax": 1750,
      "effective_rate": "1.4%",
      "notes": "€100,000 child exemption applied"
    }
  ],
  "total_tax": 3500,
  "overall_rate": "0.7%",
  "disclaimer": "Estimate only. Consult local tax professional."
}
```

---

### heir_explain_framework

Provides detailed explanation of a legal framework.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `framework` | string | Yes | Framework to explain |
| `variant` | string | No | Specific variant |
| `scenario` | string | No | Specific scenario to explain |

**Example Usage:**
```
Tool: heir_explain_framework
Parameters: {
  "framework": "islamic",
  "variant": "hanafi",
  "scenario": "wife_and_children"
}
```

**Response:**
```json
{
  "framework": "islamic",
  "variant": "hanafi",
  "explanation": {
    "overview": "Islamic inheritance (Fara'id) follows Quranic injunctions with fixed shares for specified relatives.",
    "scenario": "wife_and_children",
    "rules_applied": [
      "Wife receives 1/8 (one-eighth) when children exist",
      "Children receive the residue (asaba) after fixed shares",
      "Sons receive double the share of daughters (2:1 ratio)",
      "All children of same gender receive equal shares"
    ],
    "calculation_example": {
      "estate": 100000,
      "wife": {"share": "1/8", "amount": 12500},
      "son_each": {"share": "residuary 2x", "amount": 29167},
      "daughter_each": {"share": "residuary 1x", "amount": 14583}
    },
    "special_considerations": [
      "Wasiyyah (bequest) limited to 1/3 of estate",
      "Debts and funeral expenses deducted first",
      "Different madhabs may calculate slightly differently"
    ]
  }
}
```

---

## Tool Chaining Examples

### Example 1: Research → Calculate → Generate

```
1. heir_get_jurisdiction(code="uae")
   → Understand UAE inheritance law (dual system)

2. heir_calculate_shares(
     framework="islamic", 
     madhab="hanafi",
     family={spouse: true, sons: 2, daughters: 1}
   )
   → Get precise share calculation

3. heir_generate_contract(
     framework="islamic",
     chain="ethereum",
     beneficiaries=[calculated_shares]
   )
   → Generate deployment-ready contract
```

### Example 2: Multi-Jurisdiction Comparison

```
1. heir_search_jurisdictions(region="europe", forced_heirship=true)
   → Find forced heirship jurisdictions

2. For each jurisdiction:
   heir_get_tax_estimate(
     jurisdiction=code,
     estate_value=1000000,
     beneficiaries=[...]
   )
   → Compare tax implications

3. Recommend optimal jurisdiction based on tax efficiency
```

### Example 3: Validation Workflow

```
1. heir_list_frameworks()
   → Understand available options

2. heir_validate_beneficiaries(
     framework="islamic",
     beneficiaries=[proposed_distribution]
   )
   → Check compliance

3. If errors: Adjust and re-validate

4. heir_estimate_gas(chain="polygon", ...)
   → Get cost estimate

5. heir_generate_contract(...)
   → Generate final contract
```

---

## Error Handling

### Common Error Codes

| Code | Description | Resolution |
|------|-------------|------------|
| `INVALID_JURISDICTION` | Unknown jurisdiction code | Check spelling, use search |
| `INVALID_FRAMEWORK` | Unknown framework | Use heir_list_frameworks |
| `SHARE_TOTAL_MISMATCH` | Shares don't total 10000 | Adjust beneficiary shares |
| `FRAMEWORK_VIOLATION` | Distribution violates rules | Check framework constraints |
| `UNSUPPORTED_CHAIN` | Chain not supported | Use supported chain |

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "FRAMEWORK_VIOLATION",
    "message": "Distribution violates Islamic inheritance rules",
    "details": {
      "rule": "wasiyyah_limit",
      "violation": "Charity share 40% exceeds 33.33% maximum"
    },
    "suggestions": [
      "Reduce charity share to 3333 basis points or less",
      "Consider Waqf structure for larger charitable giving"
    ]
  }
}
```

---

## Best Practices

### 1. Start with Research

Always begin by understanding the jurisdiction and framework:
```
heir_get_jurisdiction → heir_explain_framework → heir_calculate_shares
```

### 2. Validate Before Generating

Always validate beneficiary configuration:
```
heir_validate_beneficiaries → fix errors → heir_generate_contract
```

### 3. Compare Costs

Check gas costs across chains before recommending:
```
heir_estimate_gas(chain="ethereum") 
heir_estimate_gas(chain="polygon")
heir_estimate_gas(chain="arbitrum")
```

### 4. Include Disclaimers

Always remind users that HEIR tools provide informational guidance, not legal advice.

---

## Rate Limits

MCP tools share rate limits with API:

| Tool Category | Free | Pro | Enterprise |
|---------------|------|-----|------------|
| Read (get, list, search) | 100/hr | 1000/hr | 10000/hr |
| Calculate | 50/hr | 500/hr | 5000/hr |
| Generate | 10/hr | 100/hr | 1000/hr |
