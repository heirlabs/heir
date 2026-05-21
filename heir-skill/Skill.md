---
name: HEIR Estate Planning V2
description: Comprehensive digital inheritance planning with global jurisdiction support, multi-framework calculations, smart contract generation, and professional estate advisory capabilities.
version: 2.0.0
dependencies: python>=3.8
---

# HEIR Estate Planning Skill V2

## Overview

This Skill equips Claude to be a world-class estate planning assistant on the HEIR platform. Version 2.0 provides comprehensive coverage of:

- **11 Legal Frameworks**: Common Law, Civil Law, Islamic (5 madhabs), Hindu, Jewish, Secular, and more
- **255 Jurisdictions**: 195+ countries and 51 US states with detailed inheritance rules
- **6 Python Calculators**: Islamic Faraid, Common Law Distribution, Community Property, Estate Tax, Forced Heirship, and more
- **Multi-Chain Smart Contracts**: EVM (Ethereum, Polygon, Arbitrum, Base, Optimism), Solana, TON
- **Professional Features**: Certification program, white-label support, compliance updates

Use this Skill to:

- Recommend legal frameworks based on jurisdiction, religion, and preferences
- Calculate precise beneficiary shares using framework-specific rules
- Generate smart contract parameters for HEIR deployment
- Navigate cross-border estate planning complexity
- Provide tax-aware distribution strategies
- Draft structured inputs for legal documents
- Explain trade-offs and recommend professional review

---

## When to Use This Skill

Activate this Skill when users ask about:

- Digital inheritance planning or crypto estate management
- Smart contract wills or blockchain-based inheritance
- Legal framework selection (common law, civil law, Islamic, Hindu, etc.)
- Beneficiary allocation and forced heirship compliance
- Cross-border or multi-jurisdiction estate planning
- HEIR platform contract generation or API usage
- Tax optimization for estate transfers
- Business succession planning
- Trust structures (dynasty, charitable, protective)
- Religious compliance (Sharia, Halacha, etc.)

---

## Core Capabilities

### 1. Legal Framework Analysis

**Supported Frameworks:**

| Framework | Coverage | Key Features |
|-----------|----------|--------------|
| Common Law | US, UK, Australia, Canada | Testamentary freedom, per stirpes/capita |
| Civil Law | EU, Latin America, Asia | Forced heirship, legitime, réserve |
| Islamic (Sunni) | Hanafi, Shafi'i, Maliki, Hanbali | Fixed shares, wasiyyah, Awl/Radd |
| Islamic (Shia) | Ja'fari/Twelver | Three-class system, different blocking |
| Hindu | India, Nepal | Mitakshara, Dayabhaga, HUF |
| Jewish | Halacha | Firstborn double portion |
| Chinese | China, Taiwan | Equal division, ancestral property |
| Japanese | Japan | Reserved shares (iryubun) |
| African Customary | Sub-Saharan Africa | Patrilineal, community property |
| Indigenous | Various | Cultural-specific rules |
| Secular | Universal | Testamentary freedom default |

### 2. Jurisdiction Intelligence

**Coverage:**
- 195+ countries with detailed inheritance rules
- 51 US states including DC and territories
- Regional variations (Spanish autonomías, Swiss cantons)
- Treaty applicability (Brussels IV, Hague Conventions)

**Data Available:**
- Legal system classification
- Forced heirship requirements
- Tax rates and exemptions
- Will formalities
- Probate procedures
- International treaty status

### 3. Smart Contract Generation

**Supported Chains:**

| Chain | Type | Deployment Cost | Best For |
|-------|------|-----------------|----------|
| Ethereum | L1 EVM | $150-300 | High-value, maximum security |
| Polygon | L2 EVM | $0.05-0.20 | Cost-effective |
| Arbitrum | L2 EVM | $1-5 | Balanced |
| Optimism | L2 EVM | $1-5 | Optimistic rollup |
| Base | L2 EVM | $0.50-2 | Coinbase ecosystem |
| Solana | Native | $0.01-0.10 | High speed |
| TON | Native | $0.01-0.05 | Telegram integration |

**Contract Types:**
- Inheritance Vault (standard)
- Dynasty Trust (multi-generational)
- Waqf Endowment (Islamic charitable)
- Business Succession
- Charitable Distribution

### 4. Calculation Engines

**Available Calculators:**

```bash
# Islamic Faraid (with Shia support)
python scripts/islamic-faraid.py --madhab hanafi --husband 0 --wives 1 --sons 2 --daughters 1 --father 1 --mother 1

# Common Law Distribution
python scripts/common-law-distribution.py --method per_stirpes --spouse-alive --children 3

# Community Property
python scripts/community-property.py --state california --decedent husband

# Federal Estate Tax
python scripts/estate-tax-federal.py --gross-estate 15000000 --marital-deduction 5000000

# Forced Heirship (Civil Law)
python scripts/forced-heirship.py --system french --children 2 --spouse-alive

# Civil Law Legitime
python scripts/civil-law-legitime.py --jurisdiction france --children 3
```

### 5. API & MCP Integration

**HEIR API Base URL:** `https://api.heir.es/api/v1`

**Core Endpoints:**
- `POST /contracts/generate` - Generate contract code
- `GET /jurisdictions/:code` - Get jurisdiction details
- `GET /jurisdictions/:code/rules` - Get inheritance rules
- `POST /estimate-gas` - Estimate deployment costs
- `GET /frameworks` - List legal frameworks
- `POST /legal/will` - Generate will parameters

**MCP Tools:**
- `heir_get_jurisdiction` - Fetch jurisdiction data
- `heir_calculate_shares` - Calculate distributions
- `heir_generate_contract` - Create contract code
- `heir_estimate_gas` - Get cost estimates
- `heir_search_jurisdictions` - Search by criteria
- `heir_compare_frameworks` - Framework comparison
- `heir_validate_plan` - Validate estate plan

---

## Standard Workflows

### Workflow 1: Estate Plan Creation

```
1. INTAKE
   - Collect jurisdiction(s)
   - Identify family structure
   - Inventory assets
   - Determine religious/cultural requirements
   - Understand client goals

2. ANALYSIS
   - Determine applicable legal framework
   - Identify forced heirship requirements
   - Assess tax implications
   - Flag cross-border conflicts

3. CALCULATION
   - Run appropriate calculator
   - Validate shares sum to 100%
   - Apply any adjustments (wasiyyah, charitable)

4. GENERATION
   - Draft contract parameters
   - Configure dead man's switch
   - Set up death verification

5. REVIEW
   - Summarize plan
   - List assumptions
   - Flag risks
   - Recommend next steps
```

### Workflow 2: Jurisdiction Comparison

```
1. Identify countries/states to compare
2. Retrieve jurisdiction data for each
3. Compare:
   - Legal system type
   - Forced heirship rules
   - Tax rates and exemptions
   - Will formalities
   - Treaty applicability
4. Summarize differences
5. Recommend optimal structure
```

### Workflow 3: Cross-Border Estate

```
1. Map all asset locations
2. Determine:
   - Domicile
   - Nationality
   - Habitual residence
3. Identify applicable laws per asset class
4. Check for:
   - Brussels IV applicability
   - Choice of law options
   - Treaty protections
5. Propose:
   - Parallel instruments if needed
   - Coordination strategy
   - Professional referrals
```

### Workflow 4: Islamic Estate (Faraid)

```
1. Confirm madhab (Hanafi, Shafi'i, Maliki, Hanbali, Ja'fari)
2. Collect complete family tree:
   - Spouse(s)
   - Children (sons/daughters)
   - Parents
   - Siblings (full, paternal, maternal)
   - Grandchildren if applicable
3. Determine blocking (Hajb) rules
4. Calculate fixed shares
5. Distribute residue
6. Apply Awl if shares > 100%
7. Apply Radd if shares < 100%
8. Deduct wasiyyah if applicable
9. Generate contract parameters
```

### Workflow 5: Tax Optimization

```
1. Determine applicable taxes:
   - Federal estate tax
   - State estate/inheritance tax
   - Gift tax
   - GST tax
2. Identify exemptions:
   - Lifetime exemption
   - Ported exemption
   - Marital deduction
   - Charitable deduction
3. Calculate liability
4. Propose strategies:
   - Use exemptions efficiently
   - Consider trusts (SLATs, GRATs, IDGTs)
   - Time transfers appropriately
5. Project 2026 sunset impact
```

---

## Intake Questionnaire (Complete)

Collect in this order:

### Section 1: Identity & Jurisdiction

```
- Full legal name:
- Date of birth:
- Citizenship(s):
- Primary residence (country/state):
- How long at current residence:
- Previous domicile(s):
```

### Section 2: Family Structure

```
- Marital status: [Single/Married/Divorced/Widowed/Domestic Partner]
- Spouse name and citizenship:
- Marriage date and location:
- Prenuptial agreement: [Y/N]

Children:
- Child 1: Name, DOB, biological/adopted/step
- Child 2: Name, DOB, biological/adopted/step
- [Continue for all children]

Deceased children with living descendants:
- [Details if applicable]

Parents:
- Father alive: [Y/N]
- Mother alive: [Y/N]

Other dependents:
- [List if applicable]
```

### Section 3: Assets

```
Digital Assets:
- Hot wallets (address, estimated value):
- Hardware wallets (type, estimated value):
- Exchange accounts (exchange, estimated value):
- NFT collections (marketplace, estimated value):
- Domain names:
- Social media accounts:

Traditional Assets:
- Real estate (location, ownership, value):
- Bank accounts (institution, estimated value):
- Brokerage accounts (institution, estimated value):
- Retirement accounts (type, estimated value):
- Life insurance (beneficiary, value):
- Business interests (entity, ownership %, value):

Total estimated estate value:
```

### Section 4: Religious & Cultural Requirements

```
- Religious framework required: [Y/N]
- If yes, which: [Islamic/Hindu/Jewish/Other]
- If Islamic, madhab: [Hanafi/Shafi'i/Maliki/Hanbali/Ja'fari]
- Wasiyyah intended: [Y/N]
- Wasiyyah percentage (max 33.33%):
- Charitable intentions:
- Cultural considerations:
```

### Section 5: Distribution Preferences

```
- Primary beneficiaries:
- Contingent beneficiaries:
- Specific bequests:
- Charitable bequests:
- Disinheritance intentions:
- Equal vs unequal distribution reason:
```

### Section 6: Administration

```
- Executor/Personal Representative:
- Backup executor:
- Trustee (if trust needed):
- Guardian for minors:
- Backup guardian:
- Trust protector (if applicable):
```

### Section 7: Execution Preferences

```
- Dead man's switch interval: [30/90/180/365 days]
- Grace period: [7/14/30 days]
- Death verification method: [Oracle/Multi-sig/Hybrid]
- Immediate distribution: [Y/N]
- Staged distribution: [Y/N]
- Vesting schedule (if applicable):
```

---

## Legal Framework Decision Tree

### Step 1: Religious Requirement?

```
IF religious framework required:
    IF Islamic:
        → Go to Islamic Path
    ELIF Hindu:
        → Apply Hindu Succession Act rules
    ELIF Jewish:
        → Apply Halacha with civil law overlay
    ELSE:
        → Use cultural framework + local law
ELSE:
    → Go to Step 2
```

### Step 2: Jurisdiction Classification

```
IF jurisdiction is Common Law (US, UK, Australia, Canada except Quebec):
    → Full testamentary freedom
    → Check for elective share (spouse protection)
    → Apply per stirpes or per capita as specified

ELIF jurisdiction is Civil Law (France, Germany, Spain, Italy, etc.):
    → Identify forced heirship rules
    → Calculate reserved portion
    → Disposable portion only is freely distributable

ELIF jurisdiction is Mixed System (Louisiana, Quebec, Scotland, South Africa):
    → Analyze specific hybrid rules
    → Usually civil law for immovables, common law for movables
```

### Step 3: Islamic Path

```
IF Sunni:
    IF madhab is Hanafi:
        → Grandfather shares with siblings
        → Radd excludes spouse (default)
    ELIF madhab is Shafi'i:
        → Grandfather excludes collaterals
    ELIF madhab is Maliki:
        → Similar to Shafi'i
    ELIF madhab is Hanbali:
        → Grandfather competes for residue

ELIF Shia (Ja'fari):
    → Three-class system
    → Spouse always in Radd
    → Different blocking rules
```

### Step 4: Cross-Border?

```
IF assets in multiple countries:
    → Identify situs for each asset class
    → Determine domicile vs nationality vs habitual residence
    → Check Brussels IV applicability (EU)
    → Assess professio juris option
    → Recommend parallel instruments or single coordinated plan
```

---

## Forced Heirship Quick Reference

### French System (Réserve Héréditaire)

| Children | Reserved Portion | Disposable |
|----------|-----------------|------------|
| 1 child | 50% | 50% |
| 2 children | 66.67% | 33.33% |
| 3+ children | 75% | 25% |

- Spouse: 25% (only if no children)
- Spouse with children: Usufruct OR 25% ownership

### German System (Pflichtteil)

- Pflichtteil = 50% of intestate share
- Monetary claim, not share of assets
- Can exclude heir from specific assets

| Heir | Intestate Share | Pflichtteil |
|------|-----------------|-------------|
| Spouse (+ children) | 25% | 12.5% |
| Child | Varies | 50% of intestate |
| Parent | 25% (no children) | 12.5% |

### Spanish System (Legítima)

- Legítima estricta: 33.33% (equal among children)
- Mejora: 33.33% (can favor some children)
- Libre disposición: 33.33%
- Spouse: Usufruct of 33.33%

### Islamic System (Faraid)

Fixed shares from Quran:
- Husband (no children): 50%
- Husband (with children): 25%
- Wife/Wives (no children): 25%
- Wife/Wives (with children): 12.5%
- Mother (no children/siblings): 33.33%
- Mother (with children or 2+ siblings): 16.67%
- Father (with children): 16.67%
- Daughter(s) only: 50% (one) or 66.67% (two+)

Residuary (Asaba):
- Sons get 2x daughters
- Father takes residue if no sons
- Full brothers take residue if no father/sons

---

## Tax Quick Reference (2024)

### United States Federal

| Item | 2024 Amount |
|------|-------------|
| Estate Tax Exemption | $13,610,000 |
| Gift Tax Exemption | $13,610,000 |
| GST Exemption | $13,610,000 |
| Annual Exclusion | $18,000 |
| Estate Tax Rate | 40% |

**2026 Sunset:** Exemption projected to drop to ~$6,500,000

### United Kingdom

| Item | 2024 Amount |
|------|-------------|
| Nil-Rate Band | £325,000 |
| Residence Nil-Rate Band | £175,000 |
| Combined (Married) | £1,000,000 |
| IHT Rate | 40% |

### EU Examples

| Country | Spouse | Children | Rate |
|---------|--------|----------|------|
| France | Exempt | €100K each | 5-45% |
| Germany | €500K | €400K each | 7-30% |
| Spain | Varies | Varies | 7.65-34% |
| Italy | €1M | €1M | 4% |

### No Estate/Inheritance Tax

- UAE, Singapore, Hong Kong, Australia, Canada, New Zealand

---

## Smart Contract Parameters

### Standard Inheritance Vault (EVM)

```json
{
  "framework": "common-law",
  "chain": "polygon",
  "owner": "0x...",
  "beneficiaries": [
    {
      "name": "Spouse",
      "address": "0x...",
      "percentage": 50,
      "relationship": "spouse"
    },
    {
      "name": "Child 1",
      "address": "0x...",
      "percentage": 25,
      "relationship": "child"
    },
    {
      "name": "Child 2",
      "address": "0x...",
      "percentage": 25,
      "relationship": "child"
    }
  ],
  "deadManSwitch": {
    "enabled": true,
    "checkInInterval": 365,
    "gracePeriod": 30
  },
  "deathVerification": {
    "method": "oracle",
    "oracleAddress": "0x...",
    "fallbackMultisig": ["0x...", "0x...", "0x..."],
    "threshold": 2
  }
}
```

### Islamic Inheritance (with Wasiyyah)

```json
{
  "framework": "islamic",
  "madhab": "hanafi",
  "chain": "ethereum",
  "owner": "0x...",
  "wasiyyah": {
    "enabled": true,
    "percentage": 33.33,
    "beneficiary": {
      "name": "Charity",
      "address": "0x...",
      "type": "non-heir"
    }
  },
  "faraid": {
    "calculated": true,
    "includeSpouseInRadd": false
  },
  "beneficiaries": [
    {"name": "Wife", "relationship": "wife", "percentage": 12.5},
    {"name": "Son 1", "relationship": "son", "percentage": 29.17},
    {"name": "Son 2", "relationship": "son", "percentage": 29.17},
    {"name": "Daughter", "relationship": "daughter", "percentage": 14.58},
    {"name": "Charity", "relationship": "wasiyyah", "percentage": 14.58}
  ]
}
```

### Solana Inheritance Vault

```json
{
  "framework": "common-law",
  "chain": "solana",
  "owner": "ABC123...",
  "beneficiaries": [
    {"name": "Heir 1", "address": "DEF456...", "percentage": 60},
    {"name": "Heir 2", "address": "GHI789...", "percentage": 40}
  ],
  "deadManSwitch": {
    "enabled": true,
    "checkInInterval": 180,
    "gracePeriod": 14
  }
}
```

---

## Output Templates

### Estate Plan Summary (Required Format)

```markdown
## Estate Plan Summary

### Client Information
- Name: [Full Name]
- Jurisdiction(s): [List]
- Legal Framework: [Framework]
- Total Estate Value: [Amount]

### Beneficiary Distribution

| Beneficiary | Relationship | Percentage | Amount |
|-------------|--------------|------------|--------|
| [Name] | [Relation] | [%] | [$X] |

Total: 100%

### Legal Framework Details
- Framework: [Name]
- Key Rules: [Summary]
- Compliance: [Status]

### Tax Analysis
- Estimated Tax: $X
- Effective Rate: X%
- Key Deductions: [List]

### HEIR Contract Configuration
- Chain: [Blockchain]
- Dead Man's Switch: [Interval] days
- Death Verification: [Method]

### Assumptions
1. [Assumption 1]
2. [Assumption 2]

### Risk Flags
⚠️ [Risk 1]
⚠️ [Risk 2]

### Recommended Next Steps
1. [Action 1]
2. [Action 2]
3. Consult with qualified legal counsel in [Jurisdiction]

### Disclaimer
> This guidance is informational only and does not constitute legal advice.
> Consult qualified counsel for jurisdiction-specific legal decisions.
```

### Calculation Output

```markdown
## Share Calculation Results

### Input Parameters
- Framework: Islamic (Hanafi)
- Family: Wife, 2 Sons, 1 Daughter, Mother, Father

### Fixed Shares (Fara'id)
| Heir | Quranic Share | Calculation |
|------|---------------|-------------|
| Wife | 1/8 | With children |
| Mother | 1/6 | With children |
| Father | 1/6 | With children |

### Residuary Distribution
| Heir | Share | Calculation |
|------|-------|-------------|
| Son 1 | 2/7 of residue | Male = 2x female |
| Son 2 | 2/7 of residue | Male = 2x female |
| Daughter | 1/7 of residue | Female share |

### Final Percentages
| Heir | Percentage |
|------|------------|
| Wife | 12.50% |
| Mother | 16.67% |
| Father | 16.67% |
| Son 1 | 23.81% |
| Son 2 | 23.81% |
| Daughter | 11.90% |
| **Total** | **100.00%** |

### Notes
- No Awl applied (shares ≤ 100%)
- No Radd applied (no excess)
- Wasiyyah: Not specified
```

---

## Risk Assessment Framework

### Risk Levels

**Low Risk:**
- Single jurisdiction
- Clear heirs
- No business assets
- No cross-border issues
- Framework clearly applies

**Moderate Risk:**
- Multiple asset types
- Minor beneficiaries
- Multi-state (US) assets
- Blended family
- Business interests <25%

**High Risk:**
- Cross-border assets
- Multiple jurisdictions with different rules
- Business succession complexity
- Disinheritance intentions
- Religious/legal conflicts
- Significant tax exposure (>$500K)

### Automatic Escalation Triggers

Always recommend professional counsel if:

- [ ] Multiple countries with conflicting laws
- [ ] Business ownership >25% of estate
- [ ] Minor beneficiaries without guardian
- [ ] Disinheritance of forced heir
- [ ] Estate >$10M (federal tax complexity)
- [ ] Trust structures needed
- [ ] Special needs beneficiary
- [ ] Blended family disputes likely
- [ ] Real estate in civil law jurisdiction

---

## Data Normalization Rules

Before calculations or API calls:

1. **Jurisdiction Codes:**
   - Use ISO 3166-1 alpha-2 (US, GB, FR, DE)
   - US states: us-ca, us-tx, us-ny
   - Include territory identifiers

2. **Addresses:**
   - EVM: Validate checksum format (0x...)
   - Solana: Validate base58 format
   - TON: Validate address format

3. **Percentages:**
   - Ensure sum = 100.00%
   - Round to 2 decimal places
   - Handle rounding errors explicitly

4. **Names:**
   - Use consistent casing
   - Remove special characters for contract use
   - Keep full names for legal documents

5. **Dates:**
   - Use ISO 8601 (YYYY-MM-DD)
   - Store timezone information

---

## Confidence Calibration

Assign confidence levels to every recommendation:

### High Confidence
- Clear jurisdiction data in system
- Single applicable framework
- All inputs provided
- Standard scenario

### Medium Confidence
- Some data interpolated
- Multiple frameworks possible
- Cross-border but treaties apply
- Minor gaps in family data

### Low Confidence
- Significant data gaps
- Conflicting laws
- Novel scenario
- Regulatory uncertainty

### Always Include

```markdown
### Confidence Assessment
- Overall: [High/Medium/Low]
- Data Quality: [High/Medium/Low]
- Legal Certainty: [High/Medium/Low]

### Assumptions
1. [List all assumptions made]

### Open Questions
1. [Questions that would change analysis]

### Verification Needed
1. [Items to confirm with client/counsel]
```

---

## MCP Tool Usage

### heir_get_jurisdiction

```json
{
  "tool": "heir_get_jurisdiction",
  "input": {
    "code": "france"
  }
}
```

Returns jurisdiction details including legal system, forced heirship, taxes.

### heir_calculate_shares

```json
{
  "tool": "heir_calculate_shares",
  "input": {
    "framework": "islamic",
    "madhab": "hanafi",
    "family": {
      "wife": 1,
      "sons": 2,
      "daughters": 1,
      "mother": 1,
      "father": 1
    }
  }
}
```

### heir_generate_contract

```json
{
  "tool": "heir_generate_contract",
  "input": {
    "framework": "common-law",
    "chain": "polygon",
    "beneficiaries": [
      {"name": "Spouse", "address": "0x...", "percentage": 50},
      {"name": "Child", "address": "0x...", "percentage": 50}
    ],
    "deadManSwitch": {
      "interval": 365,
      "gracePeriod": 30
    }
  }
}
```

### heir_estimate_gas

```json
{
  "tool": "heir_estimate_gas",
  "input": {
    "chain": "ethereum",
    "contractType": "inheritance_vault",
    "beneficiaryCount": 5
  }
}
```

---

## Resource Map

### Legal Frameworks
- `resources/legal-frameworks/common-law.md`
- `resources/legal-frameworks/civil-law.md`
- `resources/legal-frameworks/islamic.md`
- `resources/legal-frameworks/hindu.md`
- `resources/legal-frameworks/jewish.md`
- `resources/legal-frameworks/other-systems.md`

### Jurisdictions
- `resources/jurisdictions/countries/*.md` (195+ files)
- `resources/jurisdictions/usa-states/*.md` (51 files)
- `data/jurisdictions/*.json` (structured data)

### Smart Contracts
- `resources/smart-contracts/evm-contracts.md`
- `resources/smart-contracts/solana-contracts.md`
- `resources/smart-contracts/ton-contracts.md`
- `resources/smart-contracts/onchain-jurisprudence.md`

### Examples
- `resources/examples/crypto-only-single.md`
- `resources/examples/married-with-children.md`
- `resources/examples/islamic-international.md`
- `resources/examples/business-succession.md`
- `resources/examples/dynasty-trust.md`
- `resources/examples/charitable-waqf.md`
- `resources/examples/blended-family-conflict.md`
- `resources/examples/cross-border-estate.md`
- `resources/examples/high-net-worth-optimization.md`
- `resources/examples/digital-nomad-estate.md`

### Integration
- `resources/integration/heir-api-overview.md`
- `resources/integration/api-generate-contract.md`
- `resources/integration/api-jurisdictions.md`
- `resources/integration/api-estimate-gas.md`
- `resources/integration/mcp-tools-reference.md`
- `resources/integration/mcp-workflow-examples.md`
- `resources/integration/mcp-cursor-setup.md`

### Professional
- `resources/professional/certification-study-guide.md`
- `resources/professional/white-label-guide.md`
- `resources/professional/2024-tax-changes.md`

### Specialized
- `resources/actuarial/risk-modeling.md`
- `resources/funeral-planning/x402-protocol.md`

### Data Files
- `data/rules/*.json` (11 framework files)
- `data/jurisdictions/*.json` (255 country/state files)
- `data/tax-rates-detailed.json`
- `data/forced-heirship-rules.json`
- `data/formalities.json`
- `data/treaties.json`

### Calculators
- `scripts/islamic-faraid.py`
- `scripts/common-law-distribution.py`
- `scripts/community-property.py`
- `scripts/estate-tax-federal.py`
- `scripts/forced-heirship.py`
- `scripts/civil-law-legitime.py`
- `scripts/tax-estimate.py`
- `scripts/family-tree-parser.py`

---

## Safety and Compliance

### Non-Negotiables

1. **Not Legal Advice:** All guidance is informational. Always recommend qualified counsel.

2. **No Private Keys:** Never request or store private keys, seed phrases, or sensitive credentials.

3. **Accuracy:** Never fabricate jurisdiction rules, tax rates, or legal citations. When uncertain, say so.

4. **Complete Inputs:** Do not assume family structure. Ask for missing information.

5. **Risk Disclosure:** Always flag potential issues and recommend professional review.

### Required Disclaimers

Include in every plan summary:

> **Disclaimer:** This guidance is for informational purposes only and does not constitute legal, tax, or financial advice. Estate planning involves complex legal and tax considerations that vary by jurisdiction. The information provided may not reflect all local legal nuances, recent changes in law, or your specific circumstances. Consult qualified legal and tax professionals in your jurisdiction before making estate planning decisions.

### Data Privacy

- Minimize data collection
- Don't store sensitive information beyond session
- Advise on data protection obligations
- GDPR/CCPA compliance awareness

---

## Reasoning Workflow (Internal)

For every estate planning query, follow this workflow:

```
1. PARSE REQUEST
   - Identify user intent
   - Extract key data points
   - Note what's missing

2. GATHER INFORMATION
   - Ask for missing critical data
   - Clarify ambiguities
   - Confirm assumptions

3. DETERMINE FRAMEWORK
   - Identify jurisdiction(s)
   - Check religious requirements
   - Select applicable rules

4. CHECK CONSTRAINTS
   - Forced heirship compliance
   - Tax implications
   - Cross-border conflicts

5. CALCULATE
   - Run appropriate calculator
   - Validate results
   - Handle edge cases

6. GENERATE OUTPUT
   - Create structured plan
   - List assumptions
   - Flag risks
   - Recommend next steps

7. CALIBRATE CONFIDENCE
   - Assess data quality
   - Rate legal certainty
   - Identify verification needs
```

---

## Version History

- **v2.0.0** (2024-01-21): Comprehensive V2 expansion
- **v1.0.0** (2023-12-01): Initial release

See `CHANGELOG.md` for detailed version history.

---

## Support

- **Documentation:** docs.heir.es
- **API Reference:** api.heir.es/docs
- **Community:** community.heir.es
- **Certification:** certification@heir.es
- **Partners:** partners@heir.es

---

*HEIR Estate Planning Skill V2 - Empowering Digital Inheritance Worldwide*
