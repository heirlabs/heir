# HEIR Platform - Complete Actions Reference

> **API Base URL**: `https://api.heir.es/api/v1`
> **MCP Server**: `heir-mcp`
> **Version**: 2.1.0
> **Last Updated**: January 2026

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
6. [Legal Swarm Actions](#legal-swarm-actions)
7. [Asset Recovery Actions](#asset-recovery-actions)
   - [Recovery Case Management](#recovery-case-management)
   - [Asset Discovery Actions](#asset-discovery-actions)
   - [Claims Management](#claims-management)
   - [Institution Notification Actions](#institution-notification-actions)
   - [Document Generation Actions](#document-generation-actions)
   - [Institution Database Actions](#institution-database-actions)
   - [AI Assistant Actions](#ai-assistant-actions)
   - [Credit Management Actions](#credit-management-actions)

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

**Response:**
```json
{
  "shares": {
    "wife": 12.5,
    "son1": 29.17,
    "son2": 29.17,
    "daughter": 14.58,
    "father": 16.67,
    "mother": 16.67,
    "wasiyyah": 10.0
  },
  "total": 100.0,
  "method": "faraid_with_awl"
}
```

#### `heir_calculate_common_law`
Calculate Common Law distribution (per stirpes or per capita).

```json
{
  "tool": "heir_calculate_common_law",
  "input": {
    "method": "per_stirpes",
    "spouseAlive": true,
    "children": 3,
    "parents": 0,
    "siblings": 2
  }
}
```

#### `heir_calculate_forced_heirship`
Calculate forced heirship shares for Civil Law jurisdictions.

```json
{
  "tool": "heir_calculate_forced_heirship",
  "input": {
    "system": "french",
    "children": 2,
    "spouseAlive": true
  }
}
```

#### `heir_calculate_estate_tax`
Calculate federal estate tax (US) with 2026 sunset provisions.

```json
{
  "tool": "heir_calculate_estate_tax",
  "input": {
    "grossEstate": 15000000,
    "maritalDeduction": 5000000,
    "charitableDeduction": 1000000,
    "year": 2024
  }
}
```

#### `heir_calculate_multi_religion`
Calculate distribution for beneficiaries of different religions.

```json
{
  "tool": "heir_calculate_multi_religion",
  "input": {
    "beneficiaries": [
      {"name": "Son", "relationship": "child", "religion": "islamic"},
      {"name": "Daughter", "relationship": "child", "religion": "christian"}
    ],
    "ownerReligion": "secular",
    "jurisdiction": "us-ca"
  }
}
```

### Contract Generation Tools

#### `heir_generate_contract`
Generate smart contract code for inheritance vault.

```json
{
  "tool": "heir_generate_contract",
  "input": {
    "framework": "common-law",
    "chain": "polygon",
    "owner": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
    "beneficiaries": [
      {
        "name": "Spouse",
        "address": "0x...",
        "percentage": 50,
        "relationship": "spouse"
      },
      {
        "name": "Child",
        "address": "0x...",
        "percentage": 50,
        "relationship": "child"
      }
    ],
    "deadManSwitch": {
      "enabled": true,
      "checkInInterval": 365,
      "gracePeriod": 30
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
    "chain": "ethereum",
    "contractType": "inheritance_vault",
    "beneficiaryCount": 5,
    "assetCount": 10
  }
}
```

### Estate Planning Tools

#### `heir_validate_plan`
Validate an estate plan for completeness and compliance.

```json
{
  "tool": "heir_validate_plan",
  "input": {
    "jurisdiction": "france",
    "framework": "civil-law",
    "beneficiaries": [...],
    "assets": [...],
    "testatorAge": 65
  }
}
```

#### `heir_suggest_optimizations`
Suggest tax and legal optimizations for estate plan.

```json
{
  "tool": "heir_suggest_optimizations",
  "input": {
    "jurisdiction": "us-ca",
    "estateValue": 15000000,
    "beneficiaries": [...],
    "currentStructure": "simple_will"
  }
}
```

#### `heir_estate_interview`
Conduct AI-powered estate planning interview.

```json
{
  "tool": "heir_estate_interview",
  "input": {
    "stage": "family",
    "previousAnswers": {...},
    "question": "How many children do you have?"
  }
}
```

### Document Generation Tools

#### `heir_generate_will`
Generate will parameters for legal document creation.

```json
{
  "tool": "heir_generate_will",
  "input": {
    "jurisdiction": "us-ny",
    "testator": {
      "name": "John Doe",
      "address": "123 Main St",
      "dob": "1960-01-01"
    },
    "executor": {
      "primary": "Jane Doe",
      "alternate": "Jack Doe"
    },
    "beneficiaries": [...],
    "guardians": {
      "primary": "Mary Smith",
      "alternate": "Bob Smith"
    }
  }
}
```

#### `heir_generate_trust`
Generate trust structure and parameters.

```json
{
  "tool": "heir_generate_trust",
  "input": {
    "trustType": "dynasty",
    "jurisdiction": "us-nv",
    "grantor": {...},
    "trustee": {...},
    "beneficiaries": [...],
    "terms": {
      "standard": "HEMS",
      "discretionary": false,
      "spendthrift": true
    }
  }
}
```

### Analysis Tools

#### `heir_analyze_conflicts`
Analyze potential conflicts in cross-border estates.

```json
{
  "tool": "heir_analyze_conflicts",
  "input": {
    "jurisdictions": ["france", "us-ca", "switzerland"],
    "assetLocations": ["france", "us-ca"],
    "testatorNationality": "us",
    "testatorResidence": "france"
  }
}
```

#### `heir_risk_assessment`
Assess risks in estate plan.

```json
{
  "tool": "heir_risk_assessment",
  "input": {
    "planDetails": {...},
    "jurisdiction": "us-ca",
    "estateValue": 5000000,
    "complexity": "moderate"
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
Generate smart contract code.

```bash
curl -X POST https://api.heir.es/api/v1/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "formData": {
      "blockchain": "evm",
      "evmChain": "polygon",
      "beneficiaries": [...],
      "assets": [...],
      "deadMansSwitch": {...}
    }
  }'
```

#### `POST /api/estimate-gas`
Estimate gas costs for deployment.

```bash
curl -X POST https://api.heir.es/api/v1/estimate-gas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "contractConfig": {...}
  }'
```

### Jurisdiction & Legal

#### `GET /api/jurisdictions/:code`
Get jurisdiction details.

```bash
curl https://api.heir.es/api/v1/jurisdictions/france \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### `GET /api/jurisdictions/:code/rules`
Get inheritance rules for jurisdiction.

```bash
curl https://api.heir.es/api/v1/jurisdictions/france/rules \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### `GET /api/frameworks`
List all legal frameworks.

```bash
curl https://api.heir.es/api/v1/frameworks \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### Legal Documents

#### `POST /api/legal/will`
Generate will parameters.

```bash
curl -X POST https://api.heir.es/api/v1/legal/will \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "jurisdiction": "us-ca",
    "testator": {...},
    "beneficiaries": [...]
  }'
```

#### `POST /api/legal/trust`
Generate trust structure.

```bash
curl -X POST https://api.heir.es/api/v1/legal/trust \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "trustType": "revocable",
    "jurisdiction": "us-nv",
    "terms": {...}
  }'
```

#### `POST /api/legal/poa`
Generate Power of Attorney parameters.

```bash
curl -X POST https://api.heir.es/api/v1/legal/poa \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "type": "durable",
    "principal": {...},
    "agent": {...}
  }'
```

### User & Vault Management

#### `POST /api/login`
Authenticate user.

```bash
curl -X POST https://api.heir.es/api/v1/login \
  -H "Content-Type: application/json" \
  -d '{
    "walletAddress": "0x..."
  }'
```

#### `GET /api/vault/:address`
Get vault details.

```bash
curl https://api.heir.es/api/v1/vault/0x... \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### `POST /api/vault/save`
Save vault configuration.

```bash
curl -X POST https://api.heir.es/api/v1/vault/save \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "vaultData": {...}
  }'
```

#### `GET /api/user/vaults`
List user's vaults.

```bash
curl https://api.heir.es/api/v1/user/vaults \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### Billing & Subscriptions

#### `POST /api/billing/subscribe`
Create subscription.

```bash
curl -X POST https://api.heir.es/api/v1/billing/subscribe \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "plan": "professional",
    "interval": "monthly"
  }'
```

#### `GET /api/billing/usage`
Get API usage statistics.

```bash
curl https://api.heir.es/api/v1/billing/usage \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

## AI Agent Actions

High-level actions for AI agents using the HEIR platform.

### Session Management

#### `startSession`
Start a new estate planning session.

```javascript
const session = await agent.startSession(sessionId, {
  jurisdiction: 'us-ca',
  mode: 'secular',
  ownerAddress: '0x...'
});
```

#### `resumeSession`
Resume a saved session.

```javascript
const session = await agent.resumeSession(resumeToken);
```

#### `saveSession`
Save current session state.

```javascript
const saved = await agent.saveSession(sessionId);
```

### Wizard Steps

#### `selectBlockchain`
Process blockchain selection.

```javascript
await agent.selectBlockchain(sessionId, {
  blockchain: 'evm',
  chain: 'polygon',
  ownerAddress: '0x...'
});
```

#### `addAssets`
Add assets to the estate.

```javascript
await agent.addAssets(sessionId, [
  {
    type: 'token',
    address: '0x...',
    symbol: 'USDC',
    amount: '10000',
    decimals: 6
  },
  {
    type: 'nft',
    address: '0x...',
    tokenId: '1234',
    collection: 'Bored Apes'
  }
]);
```

#### `setInheritanceTemplate`
Set inheritance framework/template.

```javascript
await agent.setInheritanceTemplate(sessionId, {
  type: 'islamic',
  madhab: 'hanafi',
  includeWasiyyah: true,
  wasiyyahPercentage: 10
});
```

#### `conductInterview`
Process estate interview Q&A.

```javascript
const result = await agent.conductInterview(
  sessionId,
  'Do you have minor children?',
  'Yes, two children aged 8 and 12'
);
```

#### `addBeneficiaries`
Add beneficiaries to the estate.

```javascript
await agent.addBeneficiaries(sessionId, [
  {
    name: 'Jane Doe',
    address: '0x...',
    percentage: 50,
    relationship: 'spouse'
  },
  {
    name: 'John Jr',
    address: '0x...',
    percentage: 25,
    relationship: 'child'
  },
  {
    name: 'Jane Jr',
    address: '0x...',
    percentage: 25,
    relationship: 'child'
  }
]);
```

#### `configureDeadMansSwitch`
Configure dead man's switch.

```javascript
await agent.configureDeadMansSwitch(sessionId, {
  type: 'timeout',
  checkInInterval: 180, // days
  gracePeriod: 30, // days
  verificationMethod: 'oracle',
  fallbackVerifiers: ['0x...', '0x...']
});
```

#### `generateContract`
Generate final contract.

```javascript
const contract = await agent.generateContract(sessionId);
```

#### `getRecommendations`
Get AI recommendations for current state.

```javascript
const recommendations = await agent.getRecommendations(sessionId);
```

---

## Smart Contract Actions

On-chain actions for deployed HEIR vaults.

### Owner Actions

#### `checkIn()`
Reset dead man's switch timer.

```solidity
function checkIn() external onlyOwner
```

#### `updateBeneficiaries()`
Update beneficiary list and percentages.

```solidity
function updateBeneficiaries(
    address[] memory _beneficiaries,
    uint256[] memory _percentages
) external onlyOwner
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

#### `getBeneficiaries()`
Get list of beneficiaries.

```solidity
function getBeneficiaries() external view returns (address[], uint256[])
```

---

## Webhook Events

Events sent to registered webhook endpoints.

### Vault Events

#### `vault.created`
Triggered when new vault is created.

```json
{
  "event": "vault.created",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultId": "vault_123",
    "owner": "0x...",
    "chain": "polygon",
    "contractAddress": "0x..."
  }
}
```

#### `vault.updated`
Triggered when vault configuration changes.

```json
{
  "event": "vault.updated",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultId": "vault_123",
    "changes": ["beneficiaries", "assets"]
  }
}
```

#### `vault.activated`
Triggered when dead man's switch activates.

```json
{
  "event": "vault.activated",
  "timestamp": "2024-01-21T10:00:00Z",
  "data": {
    "vaultId": "vault_123",
    "reason": "timeout",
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
    "vaultId": "vault_123",
    "beneficiary": "0x...",
    "amount": "50000",
    "percentage": 50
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
    "walletAddress": "0x...",
    "plan": "free"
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
| `E006` | Asset not found | Verify asset contract address |
| `E007` | Unauthorized access | Check API key or authentication |
| `E008` | Rate limit exceeded | Wait for rate limit reset |
| `E009` | Invalid madhab for Islamic calculation | Use: hanafi, shafii, maliki, hanbali, jafari |
| `E010` | Dead man's switch interval out of range | Use 30-365 days |

---

## Rate Limits

API rate limits by plan tier.

| Plan | Requests/Hour | Requests/Day | Concurrent |
|------|---------------|--------------|------------|
| Free | 100 | 1,000 | 1 |
| Starter | 500 | 5,000 | 3 |
| Professional | 2,000 | 20,000 | 10 |
| Enterprise | Unlimited | Unlimited | Unlimited |

---

## Authentication

### API Key Authentication

Include API key in request headers:

```bash
Authorization: Bearer YOUR_API_KEY
```

### OAuth 2.0

For web applications:

```
Authorization endpoint: https://api.heir.es/oauth/authorize
Token endpoint: https://api.heir.es/oauth/token
Scopes: read, write, admin
```

### Wallet Signature

For Web3 authentication:

```javascript
const message = `Sign to authenticate with HEIR: ${nonce}`;
const signature = await signer.signMessage(message);
```

---

## SDKs & Libraries

### JavaScript/TypeScript

```bash
npm install @heirlabs/sdk
```

```javascript
import { HeirSDK } from '@heirlabs/sdk';

const heir = new HeirSDK({
  apiKey: 'YOUR_API_KEY',
  network: 'mainnet'
});

const jurisdiction = await heir.getJurisdiction('france');
const contract = await heir.generateContract({...});
```

### Python

```bash
pip install heir-sdk
```

```python
from heir_sdk import HeirClient

client = HeirClient(api_key='YOUR_API_KEY')
jurisdiction = client.get_jurisdiction('france')
contract = client.generate_contract(...)
```

### CLI

```bash
npm install -g @heirlabs/cli

heir init
heir generate --chain polygon --framework islamic
heir deploy --network mainnet
```

---

## Legal Swarm Actions

The HEIR Legal Swarm provides coordinated AI agent services for comprehensive legal and tax planning.

### Legal Documents Actions

#### `legal_create_will`
Create a Last Will & Testament with asset distribution, guardian designation, and executor appointment.

```json
{
  "tool": "legal_create_will",
  "input": {
    "jurisdiction": "us-ca",
    "testator": {
      "fullName": "John Doe",
      "dateOfBirth": "1980-01-01",
      "address": "123 Main St, Anytown, CA 90210"
    },
    "executorAppointment": {
      "primary": "Jane Doe",
      "alternate": "Bob Smith"
    },
    "assetDistribution": [
      {
        "asset": "Residence",
        "beneficiary": "Jane Doe",
        "percentage": 100
      }
    ]
  }
}
```

#### `legal_create_living_trust`
Create a Living Trust to manage assets during lifetime and distribute after death.

```json
{
  "tool": "legal_create_living_trust",
  "input": {
    "jurisdiction": "us-ca",
    "trustType": "revocable",
    "grantor": {
      "fullName": "John Doe",
      "address": "123 Main St"
    },
    "trustee": {
      "initial": "John Doe",
      "successor": "Jane Doe"
    },
    "beneficiaries": [
      {
        "name": "Jane Doe",
        "relationship": "spouse",
        "sharePercentage": 50
      }
    ]
  }
}
```

#### `legal_create_power_of_attorney`
Create a Power of Attorney to authorize someone to act on your behalf.

```json
{
  "tool": "legal_create_power_of_attorney",
  "input": {
    "jurisdiction": "us-ca",
    "poaType": "durable",
    "principal": {
      "fullName": "John Doe",
      "address": "123 Main St"
    },
    "agent": {
      "primary": {
        "fullName": "Jane Doe",
        "relationship": "spouse",
        "address": "123 Main St"
      }
    },
    "financialDecisions": {
      "bankingTransactions": true,
      "investmentManagement": true,
      "realEstateSales": false
    }
  }
}
```

#### `legal_create_healthcare_directive`
Create a Healthcare Directive (Living Will) specifying healthcare wishes.

```json
{
  "tool": "legal_create_healthcare_directive",
  "input": {
    "jurisdiction": "us-ca",
    "principal": {
      "fullName": "John Doe",
      "dateOfBirth": "1980-01-01"
    },
    "healthcareProxy": {
      "primary": {
        "fullName": "Jane Doe",
        "relationship": "spouse",
        "phone": "555-1234"
      }
    },
    "medicalDecisions": {
      "lifeSustainingTreatment": "quality_of_life",
      "dnr_dni": false,
      "painManagement": "aggressive"
    }
  }
}
```

### Founder Tax Advisory Actions

#### `tax_analyze_entity_structure`
Analyze and recommend optimal entity structure for tax efficiency.

```json
{
  "tool": "tax_analyze_entity_structure",
  "input": {
    "businessType": "startup",
    "jurisdiction": "delaware",
    "founders": [
      {
        "name": "John Doe",
        "citizenship": "us",
        "ownershipPercentage": 60
      }
    ],
    "revenue": 1000000,
    "investmentStage": "series_a"
  }
}
```

#### `tax_prepare_83b_election`
Prepare 83(b) election for early exercise of stock options.

```json
{
  "tool": "tax_prepare_83b_election",
  "input": {
    "taxpayer": {
      "name": "John Doe",
      "ssn": "123-45-6789",
      "address": "123 Main St"
    },
    "company": {
      "name": "ACME Corp",
      "ein": "12-3456789"
    },
    "stockDetails": {
      "numberOfShares": 10000,
      "purchasePrice": 0.10,
      "fairMarketValue": 1.00,
      "dateOfPurchase": "2024-01-15"
    }
  }
}
```

#### `tax_calculate_rd_credit`
Calculate R&D tax credits and prepare documentation.

```json
{
  "tool": "tax_calculate_rd_credit",
  "input": {
    "company": {
      "name": "TechCorp",
      "ein": "12-3456789",
      "taxYear": 2024
    },
    "qualifiedExpenses": {
      "wages": 500000,
      "supplies": 50000,
      "contractResearch": 100000,
      "cloudComputing": 25000
    },
    "projects": [
      {
        "name": "AI Algorithm Development",
        "description": "Developing machine learning algorithms",
        "hoursSpent": 2000,
        "cost": 200000
      }
    ]
  }
}
```

#### `tax_analyze_qsbs`
Analyze Qualified Small Business Stock eligibility and benefits.

```json
{
  "tool": "tax_analyze_qsbs",
  "input": {
    "company": {
      "name": "StartupCorp",
      "incorporationDate": "2020-01-01",
      "state": "delaware",
      "grossAssets": 25000000
    },
    "shareholder": {
      "name": "Founder",
      "acquisitionDate": "2020-01-01",
      "acquisitionMethod": "original_issue",
      "investment": 100000
    },
    "saleDetails": {
      "proposedSaleDate": "2025-06-01",
      "estimatedSalePrice": 10000000
    }
  }
}
```

#### `tax_exit_strategy`
Tax-optimized exit strategy planning for founders.

```json
{
  "tool": "tax_exit_strategy",
  "input": {
    "exitType": "acquisition",
    "company": {
      "valuation": 50000000,
      "revenue": 10000000,
      "entityType": "c_corp"
    },
    "stakeholders": [
      {
        "name": "Founder",
        "type": "founder",
        "ownership": 40,
        "basis": 100000
      }
    ],
    "dealStructure": {
      "cashComponent": 30000000,
      "stockComponent": 15000000,
      "earnout": 5000000
    }
  }
}
```

### Swarm Orchestration Actions

#### `swarm_estate_planning_workflow`
Execute comprehensive estate planning workflow using multiple agents.

```javascript
const swarm = new LegalSwarmOrchestrator();
const result = await swarm.executeEstatePlanningWorkflow({
  jurisdiction: 'us-ca',
  personalInfo: {
    fullName: 'John Doe',
    dateOfBirth: '1980-01-01',
    address: '123 Main St'
  },
  includeWill: true,
  includeTrust: true,
  includeSmartContract: true,
  blockchain: 'polygon',
  beneficiaries: [
    {
      name: 'Jane Doe',
      relationship: 'spouse',
      percentage: 50,
      address: '0x123...'
    }
  ]
});
```

#### `swarm_founder_tax_workflow`
Execute comprehensive founder tax optimization workflow.

```javascript
const result = await swarm.executeFounderTaxWorkflow({
  businessType: 'startup',
  jurisdiction: 'delaware',
  hasOptions: true,
  checkQSBS: true,
  hasRD: true,
  planningExit: true,
  taxGoals: ['reduce_current_tax', 'exit_planning'],
  timeHorizon: '5_years'
});
```

#### `swarm_succession_workflow`
Execute business succession planning workflow.

```javascript
const result = await swarm.executeSuccessionWorkflow({
  business: {
    name: 'Family Business Inc',
    revenue: 5000000,
    owners: 3
  },
  triggers: ['death', 'disability', 'retirement'],
  successors: [
    {
      name: 'Next Gen Owner',
      relationship: 'child',
      ownership: 60
    }
  ]
});
```

#### `swarm_cross_border_workflow`
Execute cross-border estate planning workflow.

```javascript
const result = await swarm.executeCrossBorderWorkflow({
  jurisdictions: ['us', 'uk', 'switzerland'],
  assetLocations: ['us', 'uk'],
  nationality: 'us',
  residence: 'uk',
  hasIntercompanyTransactions: true,
  objectives: ['minimize_tax', 'protect_assets']
});
```

#### `swarm_coordinate_action`
Coordinate actions across multiple agents.

```javascript
const result = await swarm.coordinateSwarmAction('estate_planning', {
  clientData: {
    jurisdiction: 'us-ca',
    assets: 5000000,
    beneficiaries: 3
  }
});
```

---

## Asset Recovery Actions

The HEIR Asset Recovery Center provides tools for discovering and recovering unclaimed assets after death. These are agentic actions that can search for assets, send notifications to institutions, and generate legal documents.

### Recovery Case Management

#### `recovery_create_case`
Create a new asset recovery case for a deceased individual.

```json
{
  "tool": "recovery_create_case",
  "input": {
    "deceased": {
      "firstName": "John",
      "lastName": "Doe",
      "dateOfDeath": "2024-01-15",
      "dateOfBirth": "1950-05-20",
      "lastKnownAddress": {
        "city": "Los Angeles",
        "state": "CA"
      },
      "ssn": "123-45-6789"
    },
    "relationship": "executor",
    "relationshipDetails": {
      "yourName": "Jane Doe",
      "email": "jane@example.com",
      "phone": "555-1234",
      "address": {
        "street": "123 Main St",
        "city": "Los Angeles",
        "state": "CA",
        "zip": "90001"
      }
    },
    "jurisdiction": {
      "state": "CA",
      "county": "Los Angeles"
    }
  }
}
```

#### `recovery_update_case`
Update an existing recovery case.

```json
{
  "tool": "recovery_update_case",
  "input": {
    "caseId": "case_123",
    "updates": {
      "status": "in_progress",
      "deceased": {
        "ssn": "123-45-6789"
      }
    }
  }
}
```

#### `recovery_add_collaborator`
Add a collaborator (attorney, family member) to a recovery case.

```json
{
  "tool": "recovery_add_collaborator",
  "input": {
    "caseId": "case_123",
    "email": "attorney@lawfirm.com",
    "role": "attorney",
    "permissions": {
      "canManageClaims": true,
      "canSendNotifications": true,
      "canGenerateDocuments": true
    }
  }
}
```

### Asset Discovery Actions

#### `recovery_search_unclaimed_property`
Search state unclaimed property databases for assets belonging to the deceased.

```json
{
  "tool": "recovery_search_unclaimed_property",
  "input": {
    "caseId": "case_123",
    "firstName": "John",
    "lastName": "Doe",
    "middleName": "William",
    "state": "CA",
    "searchAllStates": false
  }
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "source": "unclaimed_property",
      "sourceState": "CA",
      "result": {
        "type": "unclaimed_property",
        "holderName": "First National Bank",
        "ownerName": "John W Doe",
        "propertyType": "Checking Account",
        "reportedValue": 2450.00,
        "reportedDate": "2020-03-15"
      },
      "confidence": {
        "score": 92
      }
    }
  ],
  "creditsUsed": 1
}
```

#### `recovery_scan_crypto_wallets`
Scan blockchain networks for cryptocurrency wallets associated with the deceased.

```json
{
  "tool": "recovery_scan_crypto_wallets",
  "input": {
    "caseId": "case_123",
    "walletAddresses": [
      "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0"
    ],
    "chains": ["ethereum", "polygon", "base"],
    "email": "john.doe@email.com"
  }
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "source": "blockchain_scan",
      "result": {
        "type": "wallet",
        "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
        "chain": "ethereum",
        "balance": 2.5,
        "tokenSymbol": "ETH",
        "estimatedValue": 8750.00
      },
      "confidence": {
        "score": 100
      }
    }
  ],
  "creditsUsed": 2
}
```

### Claims Management

#### `recovery_create_claim`
Create a new claim for a discovered asset.

```json
{
  "tool": "recovery_create_claim",
  "input": {
    "caseId": "case_123",
    "assetType": "bank_account",
    "institution": {
      "name": "Chase Bank",
      "contact": "estate.services@chase.com",
      "accountNumber": "XXXX1234"
    },
    "value": {
      "estimated": 15000
    },
    "discoverySource": "unclaimed_property",
    "priority": "high"
  }
}
```

#### `recovery_update_claim_status`
Update the status of a claim as it progresses.

```json
{
  "tool": "recovery_update_claim_status",
  "input": {
    "claimId": "claim_456",
    "status": "pending",
    "notes": "Awaiting response from institution"
  }
}
```

**Valid Status Values:**
- `discovered` - Asset found, not yet claimed
- `notified` - Institution has been notified
- `pending` - Waiting for institution response
- `approved` - Claim approved by institution
- `denied` - Claim denied
- `received` - Funds/assets received

### Institution Notification Actions

#### `recovery_send_death_notification`
Send a death notification letter to a financial institution.

```json
{
  "tool": "recovery_send_death_notification",
  "input": {
    "claimId": "claim_456",
    "method": "email",
    "generateDocument": true
  }
}
```

**Methods:**
- `email` - Send via Brevo email templates
- `mail` - Generate PDF for postal mail (certified mail recommended)
- `fax` - Send via fax service

**Response:**
```json
{
  "success": true,
  "notification": {
    "date": "2024-01-20T10:00:00Z",
    "method": "email",
    "recipient": "estate.services@chase.com",
    "documentGenerated": {
      "type": "death_notification_bank",
      "size": 45000
    }
  },
  "instructions": "Keep confirmation email for your records",
  "creditsUsed": 2
}
```

#### `recovery_send_bulk_notifications`
Send death notifications to multiple institutions at once.

```json
{
  "tool": "recovery_send_bulk_notifications",
  "input": {
    "claimIds": ["claim_456", "claim_457", "claim_458"],
    "method": "email",
    "generateDocument": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "summary": {
    "total": 3,
    "successful": 3,
    "failed": 0
  },
  "results": [
    {
      "claimId": "claim_456",
      "success": true,
      "institution": "Chase Bank"
    },
    {
      "claimId": "claim_457",
      "success": true,
      "institution": "MetLife Insurance"
    },
    {
      "claimId": "claim_458",
      "success": true,
      "institution": "Fidelity Investments"
    }
  ],
  "creditsUsed": 6
}
```

#### `recovery_send_followup`
Send a follow-up notification when institution hasn't responded.

```json
{
  "tool": "recovery_send_followup",
  "input": {
    "claimId": "claim_456",
    "urgency": "high"
  }
}
```

**Urgency Levels:**
- `normal` - Standard follow-up (2+ weeks since initial)
- `high` - Urgent follow-up (4+ weeks, no response)
- `final` - Final notice before escalation

### Document Generation Actions

#### `recovery_get_document_templates`
Get list of available document templates for recovery.

```json
{
  "tool": "recovery_get_document_templates",
  "input": {
    "category": "notification"
  }
}
```

**Categories:**
- `notification` - Death notification letters
- `affidavit` - Affidavits and sworn statements
- `authorization` - Authorization and request letters
- `claim` - Claim forms

**Response:**
```json
{
  "success": true,
  "templates": [
    {
      "id": "death_notification_bank",
      "name": "Bank Death Notification Letter",
      "category": "notification",
      "description": "Formal notification to bank of account holder death"
    },
    {
      "id": "death_notification_insurance",
      "name": "Insurance Death Notification",
      "category": "notification",
      "description": "Life insurance claim initiation letter"
    },
    {
      "id": "death_notification_retirement",
      "name": "Retirement Account Death Notification",
      "category": "notification",
      "description": "401(k)/IRA beneficiary claim letter"
    },
    {
      "id": "death_notification_brokerage",
      "name": "Brokerage Account Death Notification",
      "category": "notification",
      "description": "Investment account claim letter"
    }
  ]
}
```

#### `recovery_generate_document`
Generate a legal document for asset recovery.

```json
{
  "tool": "recovery_generate_document",
  "input": {
    "caseId": "case_123",
    "claimId": "claim_456",
    "documentType": "death_notification_bank",
    "draft": false
  }
}
```

**Available Document Types:**
- `death_notification_bank` - Bank death notification letter
- `death_notification_insurance` - Insurance claim letter
- `death_notification_retirement` - 401(k)/IRA claim letter
- `death_notification_brokerage` - Brokerage claim letter
- `small_estate_affidavit` - Small estate affidavit (varies by state threshold)
- `affidavit_of_heirship` - Declaration of inheritance rights
- `authorization_letter` - General authorization to act for estate
- `information_request` - Request for account information
- `unclaimed_property_claim` - State unclaimed property claim form

**Response:**
```json
{
  "success": true,
  "document": {
    "name": "death_notification_bank_RC-2024-001.pdf",
    "type": "death_notification_bank",
    "mimeType": "application/pdf",
    "size": 48750,
    "base64": "JVBERi0xLjQK..."
  },
  "creditsUsed": 3
}
```

#### `recovery_generate_small_estate_affidavit`
Generate a small estate affidavit based on state-specific thresholds.

```json
{
  "tool": "recovery_generate_small_estate_affidavit",
  "input": {
    "caseId": "case_123",
    "estateValue": 45000,
    "state": "CA"
  }
}
```

### Institution Database Actions

#### `recovery_get_institutions`
Get list of known financial institutions with contact information.

```json
{
  "tool": "recovery_get_institutions",
  "input": {
    "category": "bank"
  }
}
```

**Categories:**
- `bank` - Banks (Chase, Bank of America, Wells Fargo, Citi)
- `insurance` - Insurance companies (MetLife, Prudential)
- `retirement` - Retirement plan administrators (Fidelity, Vanguard)
- `brokerage` - Brokerage firms (Schwab, Fidelity, Vanguard)

**Response:**
```json
{
  "success": true,
  "institutions": [
    {
      "id": "chase",
      "name": "JPMorgan Chase",
      "department": "Estate Services",
      "email": "estate.services@chase.com",
      "phone": "1-800-935-9935",
      "fax": "1-800-935-9935",
      "address": {
        "street": "PO Box 659754",
        "city": "San Antonio",
        "state": "TX",
        "zip": "78265"
      },
      "processingTime": "15-30 days"
    }
  ]
}
```

### AI Assistant Actions

#### `recovery_ai_chat`
Chat with the AI recovery assistant for guidance.

```json
{
  "tool": "recovery_ai_chat",
  "input": {
    "caseId": "case_123",
    "message": "What documents do I need to claim a bank account?",
    "conversationHistory": []
  }
}
```

**Response:**
```json
{
  "success": true,
  "response": {
    "message": "To claim a bank account, you'll typically need:\n\n1. **Certified Death Certificate** - Usually 2-3 copies\n2. **Letters Testamentary** or **Letters of Administration** - If the estate is going through probate\n3. **Small Estate Affidavit** - If the estate qualifies (under $184,500 in CA)\n4. **Valid ID** - Your government-issued photo ID\n5. **Proof of Relationship** - Documentation showing your role as executor/heir\n\nWould you like me to generate the notification letter to send to the bank?",
    "suggestedActions": [
      {
        "action": "generate_document",
        "label": "Generate Bank Notification Letter"
      },
      {
        "action": "generate_document",
        "label": "Generate Small Estate Affidavit"
      }
    ]
  },
  "creditsUsed": 1
}
```

#### `recovery_get_suggestions`
Get AI-powered next step suggestions based on case state.

```json
{
  "tool": "recovery_get_suggestions",
  "input": {
    "caseId": "case_123"
  }
}
```

**Response:**
```json
{
  "success": true,
  "suggestions": [
    {
      "priority": 1,
      "action": "upload_death_certificate",
      "label": "Upload Death Certificate",
      "description": "Required for most claims - get 3-5 certified copies"
    },
    {
      "priority": 2,
      "action": "search_unclaimed",
      "label": "Search California Unclaimed Property",
      "description": "Search for forgotten assets in the deceased's state"
    },
    {
      "priority": 3,
      "action": "notify_institutions",
      "label": "Send Notifications to Known Institutions",
      "description": "Notify banks and insurers of the death"
    }
  ]
}
```

### Credit Management Actions

#### `recovery_get_credits`
Get current credit balance and usage statistics.

```json
{
  "tool": "recovery_get_credits",
  "input": {}
}
```

**Response:**
```json
{
  "success": true,
  "balance": 45,
  "availableBalance": 45,
  "hasUnlimitedPlan": false,
  "subscription": null,
  "stats": {
    "totalUsed": 55,
    "totalPurchased": 100
  }
}
```

#### `recovery_purchase_credits`
Purchase additional credits for recovery actions.

```json
{
  "tool": "recovery_purchase_credits",
  "input": {
    "packageId": "standard_50"
  }
}
```

**Available Packages:**
- `starter_10` - 10 credits for $9.99
- `standard_50` - 50 credits for $39.99
- `professional_200` - 200 credits for $129.99
- `unlimited_monthly` - Unlimited for $99/month

### Credit Costs

| Action | Credits |
|--------|---------|
| Single state property search | 1 |
| All states property search | 10 |
| Crypto wallet scan | 2 |
| Institution notification | 2 |
| Document generation | 3 |
| Document analysis (OCR) | 2 |
| AI assistant session | 1 |

### Recovery Workflow Example

```javascript
// Complete recovery workflow
const recovery = new RecoveryAgent();

// 1. Create a case
const case = await recovery.createCase({
  deceased: { firstName: 'John', lastName: 'Doe', dateOfDeath: '2024-01-15' },
  relationship: 'executor',
  jurisdiction: { state: 'CA' }
});

// 2. Search for unclaimed property
const searchResults = await recovery.searchUnclaimedProperty({
  caseId: case.id,
  firstName: 'John',
  lastName: 'Doe',
  searchAllStates: true
});

// 3. Create claims for discovered assets
for (const result of searchResults.results) {
  await recovery.createClaim({
    caseId: case.id,
    assetType: result.result.propertyType,
    institution: { name: result.result.holderName },
    value: { estimated: result.result.reportedValue }
  });
}

// 4. Send bulk notifications
const claims = await recovery.getClaims({ caseId: case.id });
await recovery.sendBulkNotifications({
  claimIds: claims.map(c => c.id),
  method: 'email',
  generateDocument: true
});

// 5. Track progress and follow up
await recovery.sendFollowup({
  claimId: claims[0].id,
  urgency: 'normal'
});
```

---

## Support & Resources

- **Documentation**: https://docs.heir.es
- **API Reference**: https://api.heir.es/docs
- **GitHub**: https://github.com/heirlabs
- **Discord**: https://discord.gg/heir
- **Support Email**: support@heir.es
- **Status Page**: https://status.heir.es

---

## Changelog

### v2.1.0 (January 2026)
- Added Asset Recovery Center with full agentic actions
- Recovery case management for deceased estates
- Unclaimed property search across all 50 US states
- Cryptocurrency wallet scanning on EVM chains
- Institution notification system with Brevo email integration
- Legal document generation (death notifications, affidavits, claim forms)
- Institution contact database (major banks, insurers, brokerages)
- AI recovery assistant with guided workflows
- Credit-based pricing system for recovery services

### v2.0.0 (January 2024)
- Added MCP server support
- 255 jurisdictions with detailed rules
- Multi-religion distribution calculator
- AI agent interface
- Enhanced webhook events

### v1.5.0 (December 2023)
- Solana blockchain support
- Dynasty trust structures
- Cross-border conflict analysis

### v1.0.0 (November 2023)
- Initial release
- EVM blockchain support
- Basic inheritance frameworks
- Dead man's switch functionality

---

*This document is maintained by HEIR Labs. For updates or corrections, please submit a PR to the [documentation repository](https://github.com/heirlabs/docs).*