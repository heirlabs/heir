# HEIR Platform - Complete Actions Reference

> **API Base URL**: `https://api.heir.es/api/v1`  
> **MCP Server**: `heir-mcp`  
> **Version**: 2.0.0  
> **Last Updated**: January 2024

## Table of Contents

1. [MCP Tool Actions](#mcp-tool-actions)
   - [Jurisdiction & Legal Framework Tools](#jurisdiction--legal-framework-tools)
   - [Calculator Tools](#calculator-tools)
   - [Contract Generation Tools](#contract-generation-tools)
   - [Document Generation Tools](#document-generation-tools)
   - [Risk Assessment Tools](#risk-assessment-tools)
   - [Billing & Payment Tools](#billing--payment-tools)
   - [Document Vault Tools](#document-vault-tools)
   - [AI Actuarial Analysis Tools](#ai-actuarial-analysis-tools)
   - [Professional Services Tools](#professional-services-tools)
   - [User & Vault Management Tools](#user--vault-management-tools)
2. [REST API Actions](#rest-api-actions)
3. [AI Agent Actions](#ai-agent-actions)
4. [Smart Contract Actions](#smart-contract-actions)
5. [Webhook Events](#webhook-events)

---

## MCP Tool Actions

These actions are available through the HEIR MCP server for AI agents and Cursor IDE.

### Jurisdiction & Legal Framework Tools

#### `heir_get_jurisdiction`
Get comprehensive jurisdiction data including legal system, inheritance rules, and tax information.

```json
{
  "tool": "heir_get_jurisdiction",
  "input": {
    "code": "france"  // ISO country code or us-state format
  }
}
```

**Response:**
```json
{
  "name": "France",
  "code": "france",
  "legalSystem": "civil",
  "forcedHeirship": {
    "applies": true,
    "reservedPortion": 0.75,
    "protectedHeirs": ["children", "spouse"]
  },
  "estateTax": {
    "applies": true,
    "maxRate": 0.45,
    "exemptions": {
      "spouse": "unlimited",
      "children": 100000
    }
  }
}
```

#### `heir_search_jurisdictions`
Search jurisdictions by legal system, forced heirship, or tax criteria.

```json
{
  "tool": "heir_search_jurisdictions",
  "input": {
    "legalSystem": "common",
    "hasForcedHeirship": false,
    "maxTaxRate": 0.20
  }
}
```

#### `heir_compare_frameworks`
Compare multiple legal frameworks side by side.

```json
{
  "tool": "heir_compare_frameworks",
  "input": {
    "frameworks": ["common-law", "civil-law", "islamic"]
  }
}
```

### Calculator Tools

#### `heir_calculate_islamic`
Calculate Islamic (Faraid) inheritance shares with support for all madhabs.

```json
{
  "tool": "heir_calculate_islamic",
  "input": {
    "madhab": "hanafi",
    "husband": 0,
    "wives": 1,
    "sons": 2,
    "daughters": 1,
    "father": 1,
    "mother": 1,
    "wasiyyah": 10.0
  }
}
```

#### `heir_calculate_common_law`
Calculate inheritance under common law systems (per capita/per stirpes).

```json
{
  "tool": "heir_calculate_common_law",
  "input": {
    "method": "per_stirpes",
    "beneficiaries": [
      {"name": "Child 1", "generation": 1, "alive": true},
      {"name": "Child 2", "generation": 1, "alive": false},
      {"name": "Grandchild 1", "generation": 2, "parent": "Child 2", "alive": true}
    ],
    "totalEstate": 1000000
  }
}
```

#### `heir_calculate_civil_law`
Calculate inheritance under civil law systems with forced heirship.

```json
{
  "tool": "heir_calculate_civil_law",
  "input": {
    "jurisdiction": "france",
    "spouse": true,
    "children": 2,
    "totalEstate": 1000000,
    "wishesToOverride": false
  }
}
```

#### `heir_calculate_custom`
Calculate custom inheritance distribution.

```json
{
  "tool": "heir_calculate_custom",
  "input": {
    "beneficiaries": [
      {"name": "Alice", "percentage": 60},
      {"name": "Bob", "percentage": 40}
    ],
    "totalEstate": 1000000,
    "allowRemainder": true
  }
}
```

### Contract Generation Tools

#### `heir_generate_contract`
Generate smart contract code for inheritance with comprehensive configuration.

```json
{
  "tool": "heir_generate_contract",
  "input": {
    "blockchain": "evm",
    "network": "ethereum",
    "contractType": "standard",
    "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "assets": [
      {
        "type": "native",
        "amount": "1.5"
      },
      {
        "type": "token",
        "address": "0xA0b86a33E6665c68f4f0fd65C6d90Ca0c3Dd4E72",
        "amount": "1000",
        "symbol": "USDC",
        "decimals": 6
      }
    ],
    "beneficiaries": [
      {
        "name": "Alice Smith",
        "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
        "percentage": 60,
        "relationship": "spouse"
      },
      {
        "name": "Bob Smith", 
        "address": "0x4B0897b0513fdC7C541B6d9D7E929C4e5364D2dB",
        "percentage": 40,
        "relationship": "child"
      }
    ],
    "deadMansSwitch": {
      "type": "timeout",
      "lockupPeriod": 365,
      "gracePeriod": 30
    },
    "inheritanceTemplate": {
      "type": "common_law",
      "method": "per_capita"
    }
  }
}
```

#### `heir_estimate_gas`
Estimate gas costs for contract deployment.

```json
{
  "tool": "heir_estimate_gas",
  "input": {
    "blockchain": "evm",
    "network": "ethereum",
    "contractType": "standard",
    "beneficiaryCount": 3,
    "assetCount": 5
  }
}
```

#### `heir_validate_config`
Validate contract configuration before generation.

```json
{
  "tool": "heir_validate_config",
  "input": {
    "blockchain": "evm",
    "beneficiaries": [
      {"address": "0x742d35Cc...", "percentage": 50},
      {"address": "0x8ba1f109...", "percentage": 50}
    ],
    "assets": [
      {"type": "native", "amount": "1.0"}
    ]
  }
}
```

### Document Generation Tools

#### `heir_generate_will`
Generate legal will document based on jurisdiction.

```json
{
  "tool": "heir_generate_will",
  "input": {
    "jurisdiction": "california",
    "testator": {
      "firstName": "John",
      "lastName": "Doe",
      "address": "123 Main St, San Francisco, CA"
    },
    "beneficiaries": [
      {
        "name": "Jane Doe",
        "relationship": "spouse",
        "percentage": 100
      }
    ],
    "executor": {
      "name": "Jane Doe",
      "address": "123 Main St, San Francisco, CA"
    },
    "includeDigitalAssets": true
  }
}
```

#### `heir_generate_trust`
Generate trust document template.

```json
{
  "tool": "heir_generate_trust",
  "input": {
    "trustType": "revocable",
    "jurisdiction": "delaware",
    "trustor": {
      "name": "John Doe",
      "address": "123 Main St"
    },
    "trustee": {
      "name": "Jane Doe",
      "address": "123 Main St"
    },
    "beneficiaries": [
      {
        "name": "Children of John Doe",
        "type": "class",
        "distribution": "equal"
      }
    ]
  }
}
```

#### `heir_generate_power_of_attorney`
Generate power of attorney document.

```json
{
  "tool": "heir_generate_power_of_attorney",
  "input": {
    "jurisdiction": "new-york",
    "principal": {
      "name": "John Doe",
      "address": "123 Main St"
    },
    "agent": {
      "name": "Jane Doe", 
      "address": "123 Main St"
    },
    "powers": ["financial", "healthcare", "legal"],
    "durability": "durable",
    "effective": "immediately"
  }
}
```

### Risk Assessment Tools

#### `heir_assess_risks`
Perform comprehensive estate planning risk assessment.

```json
{
  "tool": "heir_assess_risks",
  "input": {
    "jurisdiction": "california",
    "estateValue": 2500000,
    "beneficiaryCount": 3,
    "hasWill": false,
    "hasTrust": false,
    "hasBusinessInterests": true,
    "hasInternationalAssets": false
  }
}
```

#### `heir_analyze_tax_implications`
Analyze tax implications of inheritance plan.

```json
{
  "tool": "heir_analyze_tax_implications",
  "input": {
    "jurisdiction": "united-states",
    "state": "california",
    "estateValue": 15000000,
    "giftsMade": 2000000,
    "charitableGiving": 500000,
    "spouseInvolved": true
  }
}
```

### Billing & Payment Tools

#### `billing_create_subscription`
Create a new subscription plan for a user.

```json
{
  "tool": "billing_create_subscription",
  "input": {
    "userId": "user_123",
    "plan": "professional",
    "billingCycle": "monthly",
    "paymentMethod": "card_ending_4242"
  }
}
```

#### `billing_process_payment`
Process a one-time payment.

```json
{
  "tool": "billing_process_payment",
  "input": {
    "userId": "user_123",
    "amount": 99.99,
    "currency": "USD",
    "description": "Estate planning consultation",
    "paymentMethod": "card_ending_4242"
  }
}
```

#### `billing_manage_credits`
Manage user credit balance and transactions.

```json
{
  "tool": "billing_manage_credits",
  "input": {
    "userId": "user_123",
    "action": "add",
    "amount": 100,
    "reason": "Manual credit adjustment"
  }
}
```

#### `billing_get_invoices`
Retrieve user invoices and billing history.

```json
{
  "tool": "billing_get_invoices",
  "input": {
    "userId": "user_123",
    "status": "paid",
    "limit": 10
  }
}
```

### Document Vault Tools

#### `vault_create`
Create a new encrypted document vault.

```json
{
  "tool": "vault_create",
  "input": {
    "userId": "user_123",
    "vaultName": "Family Estate Documents",
    "pin": "1234",
    "documents": [
      {
        "type": "will",
        "title": "Last Will and Testament",
        "content": "I, John Doe..."
      }
    ]
  }
}
```

#### `vault_add_document`
Add a document to an existing vault.

```json
{
  "tool": "vault_add_document",
  "input": {
    "userId": "user_123",
    "vaultId": "vault_456",
    "pin": "1234",
    "document": {
      "type": "trust",
      "title": "Family Trust Agreement",
      "content": "This Trust Agreement..."
    }
  }
}
```

#### `vault_generate_template`
Generate estate planning document templates.

```json
{
  "tool": "vault_generate_template",
  "input": {
    "documentType": "will",
    "jurisdiction": "california",
    "templateData": {
      "testator": {
        "firstName": "John",
        "lastName": "Doe"
      },
      "beneficiaries": [
        {
          "name": "Jane Doe",
          "percentage": 100,
          "relationship": "spouse"
        }
      ]
    }
  }
}
```

#### `vault_share_access`
Share vault access with beneficiaries.

```json
{
  "tool": "vault_share_access",
  "input": {
    "userId": "user_123",
    "vaultId": "vault_456",
    "beneficiaryEmails": ["beneficiary@example.com"],
    "accessLevel": "read",
    "expiresAt": "2025-12-31T23:59:59Z"
  }
}
```

### AI Actuarial Analysis Tools

#### `actuarial_create_profile`
Create actuarial profile with life expectancy analysis.

```json
{
  "tool": "actuarial_create_profile",
  "input": {
    "subjectType": "user",
    "subjectId": "user_123",
    "ownerId": "user_123",
    "demographics": {
      "birthDate": "1980-01-01",
      "gender": "male",
      "country": "US",
      "state": "CA",
      "smokingStatus": "never",
      "healthRating": "excellent"
    },
    "subjectName": {
      "firstName": "John",
      "lastName": "Doe"
    }
  }
}
```

#### `actuarial_compare_life_expectancy`
Compare life expectancies between subjects.

```json
{
  "tool": "actuarial_compare_life_expectancy",
  "input": {
    "primaryProfileId": "profile_123",
    "beneficiaryProfileIds": ["profile_456", "profile_789"]
  }
}
```

#### `actuarial_insurance_recommendations`
Get personalized insurance recommendations.

```json
{
  "tool": "actuarial_insurance_recommendations",
  "input": {
    "profileId": "profile_123",
    "dependents": [
      {
        "age": 25,
        "relationship": "child"
      }
    ],
    "financialGoals": {
      "currentIncome": 150000,
      "estateValue": 500000,
      "estatePlanning": true
    }
  }
}
```

#### `actuarial_mortality_risk`
Generate comprehensive mortality risk analysis.

```json
{
  "tool": "actuarial_mortality_risk",
  "input": {
    "profileId": "profile_123",
    "scenarioAnalysis": true
  }
}
```

### Professional Services Tools

#### `professional_search`
Search for qualified estate planning professionals.

```json
{
  "tool": "professional_search",
  "input": {
    "location": "San Francisco, CA",
    "professionalType": "estate_attorney",
    "serviceNeeded": "will_review",
    "priceRange": [100, 500],
    "language": "en"
  }
}
```

#### `professional_book_consultation`
Book a consultation with a professional.

```json
{
  "tool": "professional_book_consultation",
  "input": {
    "userId": "user_123",
    "professionalId": "prof_456",
    "serviceType": "will_review",
    "preferredDate": "2024-02-15",
    "preferredTime": "10:00",
    "consultationType": "video",
    "notes": "Need urgent will review"
  }
}
```

#### `professional_submit_document_review`
Submit document for professional review.

```json
{
  "tool": "professional_submit_document_review",
  "input": {
    "userId": "user_123",
    "document": {
      "title": "Family Trust",
      "type": "trust",
      "size": 50000
    },
    "reviewType": "comprehensive_review",
    "professionalType": "estate_attorney",
    "urgency": "normal"
  }
}
```

#### `professional_get_availability`
Check professional availability.

```json
{
  "tool": "professional_get_availability",
  "input": {
    "professionalId": "prof_456",
    "dateRange": {
      "start": "2024-02-01",
      "end": "2024-02-28"
    },
    "serviceType": "will_review"
  }
}
```

### User & Vault Management Tools

#### `user_create`
Create a new user account.

```json
{
  "tool": "user_create",
  "input": {
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "initialPIN": "1234",
    "profile": {
      "dateOfBirth": "1980-01-01",
      "jurisdiction": "california"
    }
  }
}
```

#### `user_update_profile`
Update user profile information.

```json
{
  "tool": "user_update_profile",
  "input": {
    "userId": "user_123",
    "updates": {
      "profile": {
        "nationality": "US",
        "jurisdiction": "new-york"
      },
      "notifications": {
        "email": "newemail@example.com"
      }
    }
  }
}
```

#### `user_add_wallet`
Add crypto wallet to user account.

```json
{
  "tool": "user_add_wallet",
  "input": {
    "userId": "user_123",
    "address": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "chain": "ethereum",
    "label": "Main ETH Wallet"
  }
}
```

#### `user_get_activity`
Get user activity and usage statistics.

```json
{
  "tool": "user_get_activity",
  "input": {
    "userId": "user_123",
    "timeRange": "30_days"
  }
}
```

#### `user_generate_backup_codes`
Generate secure backup codes for account recovery.

```json
{
  "tool": "user_generate_backup_codes",
  "input": {
    "userId": "user_123",
    "existingPIN": "1234"
  }
}
```

#### `user_export_data`
Export user data for compliance (GDPR).

```json
{
  "tool": "user_export_data",
  "input": {
    "userId": "user_123",
    "format": "json",
    "includeVaults": false
  }
}
```

---

## REST API Actions

### Contract Generation

#### `POST /api/generate`
Generate smart contract with complete configuration.

**Request:**
```json
{
  "blockchain": "evm",
  "network": "ethereum",
  "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
  "beneficiaries": [
    {
      "name": "Alice",
      "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
      "percentage": 100
    }
  ],
  "assets": [
    {
      "type": "native",
      "amount": "1.0"
    }
  ],
  "deadMansSwitch": {
    "lockupPeriod": 365,
    "gracePeriod": 30
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "contractCode": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.19;\n\ncontract InheritanceVault {\n  // ... generated code\n}",
    "analysis": {
      "gasEstimate": 2500000,
      "estimatedCost": "$125.00",
      "securityScore": 95,
      "warnings": []
    },
    "summary": "Contract allows Alice to inherit 100% of 1.0 ETH after 365-day timeout with 30-day grace period."
  }
}
```

#### `POST /api/estimate-gas`
Estimate gas costs for contract deployment.

**Request:**
```json
{
  "blockchain": "evm",
  "network": "ethereum",
  "beneficiaryCount": 3,
  "assetCount": 2
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "gasEstimate": 2750000,
    "gasPrices": {
      "slow": 20,
      "standard": 25,
      "fast": 30
    },
    "costs": {
      "slow": "$110.00",
      "standard": "$137.50",
      "fast": "$165.00"
    },
    "network": "ethereum"
  }
}
```

#### `GET /api/jurisdictions`
Get list of supported jurisdictions.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "name": "United States",
      "code": "united-states",
      "type": "country",
      "legalSystem": "common",
      "states": [
        {
          "name": "California",
          "code": "california",
          "legalSystem": "common"
        }
      ]
    }
  ]
}
```

### Vault Management

#### `POST /api/vault`
Create new inheritance vault.

#### `GET /api/vault/:address`
Get vault details and status.

#### `POST /api/vault/:address/checkin`
Owner check-in to reset dead man's switch.

#### `POST /api/vault/:address/claim`
Beneficiary claim inheritance.

---

## AI Agent Actions

### Legal Swarm Actions

The Legal Swarm orchestrates multiple AI agents for comprehensive estate planning workflows.

#### Estate Planning Workflow
```
/swarm estate-planning --client="John Doe" --jurisdiction="california" --assets="$2M"
```

**Flow:**
1. **Legal Framework Agent** analyzes jurisdiction requirements
2. **Tax Optimization Agent** calculates tax implications  
3. **Document Generation Agent** creates legal documents
4. **Contract Generation Agent** builds smart contracts
5. **Review Agent** performs final compliance check

#### Tax Optimization Workflow
```
/swarm tax-optimization --estate-value="$15M" --jurisdiction="new-york"
```

**Flow:**
1. **Tax Analysis Agent** calculates current tax burden
2. **Strategy Agent** recommends optimization techniques
3. **Entity Structure Agent** designs optimal structure
4. **Implementation Agent** creates action plan

#### Document Review Workflow  
```
/swarm document-review --document-type="will" --jurisdiction="texas"
```

**Flow:**
1. **Document Analysis Agent** reviews content
2. **Compliance Agent** checks jurisdiction requirements
3. **Risk Assessment Agent** identifies potential issues
4. **Recommendation Agent** suggests improvements

### Founder Tax Advisory Actions

#### `founder_analyze_entity_structure`
Analyze optimal entity structure for tax efficiency.

#### `founder_calculate_83b_election`
Calculate 83(b) election tax implications.

#### `founder_qsbs_planning`
Analyze QSBS qualification and tax benefits.

#### `founder_rd_credit_analysis`
Analyze R&D tax credit opportunities.

#### `founder_exit_planning`
Plan tax-efficient exit strategies.

### Legal Document Actions

#### `legal_create_will`
Generate jurisdiction-compliant will.

#### `legal_create_trust`
Generate trust documents with proper legal structure.

#### `legal_create_poa`
Generate power of attorney documents.

#### `legal_create_healthcare_directive`
Generate healthcare directive/living will.

---

## Smart Contract Actions

### Owner Actions

#### `addBeneficiary()`
Add new beneficiary to vault.

```solidity
function addBeneficiary(
    address _beneficiary,
    uint256 _percentage,
    string memory _name
) external onlyOwner
```

#### `removeBeneficiary()`
Remove beneficiary from vault.

```solidity
function removeBeneficiary(
    address _beneficiary
) external onlyOwner
```

#### `updateBeneficiary()`
Update beneficiary percentage.

```solidity
function updateBeneficiary(
    address _beneficiary,
    uint256 _newPercentage
) external onlyOwner
```

#### `checkIn()`
Reset dead man's switch timer.

```solidity
function checkIn() external onlyOwner
```

#### `emergencyLock()`
Emergency lock vault (owner only).

```solidity
function emergencyLock() external onlyOwner
```

#### `addAsset()`
Add new asset to vault.

```solidity
function addAsset(
    address _token,
    uint256 _amount
) external onlyOwner
```

#### `removeAsset()`
Remove asset from vault.

```solidity
function removeAsset(
    address _token
) external onlyOwner
```

#### `pauseVault()`
Temporarily pause vault operations.

```solidity
function pauseVault() external onlyOwner
```

#### `transferOwnership()`
Transfer vault ownership.

```solidity
function transferOwnership(
    address _newOwner
) external onlyOwner
```

### Beneficiary Actions

#### `claim()`
Claim inheritance after activation.

```solidity
function claim() external onlyBeneficiary
```

#### `checkStatus()`
Check vault and claim status.

```solidity
function checkStatus() external view returns (VaultStatus)
```

#### `acceptInheritance()`
Accept inheritance and trigger distribution.

```solidity
function acceptInheritance() external onlyBeneficiary
```

### Oracle/Verifier Actions

#### `reportDeath()`
Report owner death (oracle only).

```solidity
function reportDeath(
    bytes memory _proof
) external onlyOracle
```

#### `confirmDeath()`
Confirm death report (multisig).

```solidity
function confirmDeath() external onlyVerifier
```

#### `disputeDeath()`
Dispute death report.

```solidity
function disputeDeath(
    bytes memory _evidence
) external
```

### Public Actions

#### `getVaultInfo()`
Get public vault information.

```solidity
function getVaultInfo() external view returns (VaultInfo)
```

#### `getTimeUntilActivation()`
Get time remaining until vault activation.

```solidity
function getTimeUntilActivation() external view returns (uint256)
```

---

## Webhook Events

### Vault Events

#### `vault.created`
Triggered when new vault is created.

```json
{
  "event": "vault.created",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "ownerAddress": "0x8ba1f109551bD432803012645Hac136c52F010c1",
    "network": "ethereum",
    "beneficiaryCount": 2,
    "totalAssets": "1.5 ETH"
  }
}
```

#### `vault.activated`
Triggered when vault becomes active (dead man's switch triggered).

```json
{
  "event": "vault.activated",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "reason": "timeout",
    "lastCheckIn": "2023-12-21T10:00:00Z",
    "gracePeriodEnds": "2024-02-20T10:00:00Z"
  }
}
```

#### `vault.claimed`
Triggered when beneficiary claims inheritance.

```json
{
  "event": "vault.claimed",
  "timestamp": "2024-01-21T10:00:00Z", 
  "data": {
    "vaultAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "beneficiaryAddress": "0x4B0897b0513fdC7C541B6d9D7E929C4e5364D2dB",
    "claimedAmount": "0.6 ETH",
    "percentage": 40
  }
}
```

#### `vault.checkin`
Triggered when owner checks in (resets timer).

```json
{
  "event": "vault.checkin",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "ownerAddress": "0x8ba1f109551bD432803012645Hac136c52F010c1",
    "nextTimeout": "2025-01-21T10:00:00Z"
  }
}
```

### Contract Events

#### `contract.generated`
Triggered when new contract is generated.

```json
{
  "event": "contract.generated",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "contractId": "contract_123",
    "blockchain": "evm",
    "network": "ethereum",
    "owner": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "gasEstimate": 2500000,
    "estimatedCost": "$125.00"
  }
}
```

#### `contract.deployed`
Triggered when contract is deployed to blockchain.

```json
{
  "event": "contract.deployed",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "contractId": "contract_123",
    "contractAddress": "0x1234567890123456789012345678901234567890",
    "network": "ethereum",
    "transactionHash": "0xabcdef...",
    "gasUsed": 2450000,
    "actualCost": "$122.50"
  }
}
```

### User Events

#### `user.registered`
Triggered when new user registers.

```json
{
  "event": "user.registered",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "userId": "user_123",
    "email": "user@example.com",
    "registrationMethod": "wallet",
    "referralCode": "ABC123"
  }
}
```

#### `user.upgraded`
Triggered when user upgrades plan.

```json
{
  "event": "user.upgraded",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "userId": "user_123",
    "oldPlan": "free",
    "newPlan": "professional"
  }
}
```

### API Events

#### `api.limit_exceeded`
Triggered when API rate limit exceeded.

```json
{
  "event": "api.limit_exceeded",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "apiKey": "key_...",
    "endpoint": "/api/generate",
    "limit": 100,
    "resetAt": "2024-01-21T11:00:00Z"
  }
}
```

---

## Error Codes

Common error codes returned by the platform.

| Code | Description | Resolution |
|------|-------------|------------|
| `E001` | Invalid jurisdiction code | Use ISO country codes or us-state format |
| `E002` | Beneficiary percentages don't sum to 100% | Adjust percentages to equal 100% |
| `E003` | Invalid wallet address | Provide valid EVM or Solana address |
| `E004` | Insufficient gas for deployment | Increase gas limit or switch to cheaper chain |
| `E005` | Framework not supported for jurisdiction | Choose compatible framework |
| `E006` | Asset amount exceeds limits | Reduce asset amount or upgrade plan |
| `E007` | Too many beneficiaries for plan | Reduce beneficiaries or upgrade plan |
| `E008` | Dead man's switch period too short | Minimum 30 days required |
| `E009` | Contract generation failed | Check configuration and try again |
| `E010` | Jurisdiction data not found | Contact support for jurisdiction addition |

---

## Rate Limits

API rate limits by plan:

| Plan | Requests/Hour | Requests/Day | Contract Generations |
|------|---------------|--------------|---------------------|
| Free | 100 | 1,000 | 1/month |
| Starter | 1,000 | 10,000 | 3/month |
| Professional | 5,000 | 50,000 | 10/month |
| Enterprise | Unlimited | Unlimited | Unlimited |

---

## Support

- **Documentation**: [https://docs.heir.es](https://docs.heir.es)
- **API Status**: [https://status.heir.es](https://status.heir.es)  
- **Support Email**: [support@heir.es](mailto:support@heir.es)
- **Discord**: [https://discord.gg/heir](https://discord.gg/heir)

---

**© 2024 HEIR Labs. All rights reserved.**