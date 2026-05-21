# Worked Example: Married Couple with Children (Common Law)

## Scenario Overview

**Client Profile:**
- Names: Michael & Sarah Johnson
- Ages: 52 and 49
- Marital Status: Married 25 years
- Children: 3 (Emma 24, James 21, Sophie 17)
- Residence: Chicago, Illinois, USA
- Framework: Common Law

**Estate Composition:**
| Asset | Ownership | Value (USD) |
|-------|-----------|-------------|
| Family Home | Joint Tenancy | $650,000 |
| Michael's 401(k) | Individual | $450,000 |
| Sarah's IRA | Individual | $180,000 |
| Joint Brokerage | Joint | $220,000 |
| Crypto Holdings | Michael | $85,000 |
| Life Insurance (Michael) | Individual | $500,000 |
| Life Insurance (Sarah) | Individual | $250,000 |
| Checking/Savings | Joint | $45,000 |
| **Total** | | **$2,380,000** |

**Beneficiaries:**
1. Surviving spouse (primary for most assets)
2. Three children (secondary/contingent)
3. Parents (tertiary for specific items)

---

## Step 1: Framework Selection

### Decision Flow

```
Q: Religious tradition for inheritance?
A: No specific religious requirements → Civil framework

Q: Jurisdiction type?
A: Illinois, USA → Common law, full testamentary freedom

Q: Special considerations?
A: Minor child (Sophie, 17), blended needs → Trust recommended
```

### Framework Determination: **Common Law**

Illinois is a common law state with:
- Full testamentary freedom
- Spousal elective share (1/3 of estate)
- No forced heirship for children
- UTMA available for minor beneficiaries

---

## Step 2: Asset Analysis by Title

### Jointly Titled Assets (Pass Outside Probate)

| Asset | Title Type | At First Death |
|-------|------------|----------------|
| Family Home | Joint Tenancy w/ Survivorship | → Surviving spouse |
| Joint Brokerage | Joint Tenancy | → Surviving spouse |
| Checking/Savings | Joint | → Surviving spouse |

### Beneficiary-Designated Assets

| Asset | Owner | Primary Beneficiary | Contingent |
|-------|-------|--------------------:|------------|
| Michael's 401(k) | Michael | Sarah (100%) | Children equal |
| Sarah's IRA | Sarah | Michael (100%) | Children equal |
| Life Insurance (M) | Michael | Sarah (100%) | Children equal |
| Life Insurance (S) | Sarah | Michael (100%) | Children equal |

### Individually Titled Assets (Subject to Will)

| Asset | Owner | Value |
|-------|-------|-------|
| Crypto Holdings | Michael | $85,000 |

---

## Step 3: Distribution Plan

### If Michael Dies First

**Immediate Transfers (Non-Probate):**
| Asset | Value | To Sarah |
|-------|-------|----------|
| Home (joint tenancy) | $650,000 | Automatic |
| Joint Brokerage | $220,000 | Automatic |
| Joint Bank | $45,000 | Automatic |
| 401(k) | $450,000 | Beneficiary |
| Life Insurance | $500,000 | Beneficiary |
| **Subtotal** | **$1,865,000** | |

**Probate Estate:**
| Asset | Value | Distribution |
|-------|-------|--------------|
| Crypto | $85,000 | Per will → Sarah |

### If Both Die Simultaneously

**Children's Distribution (Per Stirpes):**
| Child | Age | Share | Trust? |
|-------|-----|-------|--------|
| Emma | 24 | 33.33% | No (over 21) |
| James | 21 | 33.33% | No (over 21) |
| Sophie | 17 | 33.33% | Yes (minor) |

**Sophie's Trust Terms:**
- Trustee: Sarah's sister (Jennifer)
- Distribution: For health, education, maintenance, support
- Full distribution: Age 25
- Interim distributions: 1/3 at 21, 1/3 at 23, 1/3 at 25

---

## Step 4: HEIR Contract Configuration

### Vault Structure

```solidity
contract JohnsonFamilyEstate {
    // Phase 1: First spouse death
    struct Phase1 {
        address survivingSpouse;
        uint256 sharePercentage; // 10000 = 100%
    }
    
    // Phase 2: Second spouse death (or simultaneous)
    struct Phase2 {
        address[] children;
        uint256[] shares;
        address trusteeForMinors;
        uint256 trustDistributionAge;
    }
}
```

### Configuration

```json
{
  "contractType": "spousal_estate",
  "chain": "ethereum",
  "framework": "common_law",
  "jurisdiction": "usa-illinois",
  
  "phase1": {
    "description": "First spouse death",
    "survivingSpouse": {
      "receives": "all_probate_assets",
      "cryptoVault": true
    }
  },
  
  "phase2": {
    "description": "Second death or simultaneous",
    "children": [
      {
        "name": "Emma Johnson",
        "dob": "2001-03-15",
        "wallet": "0xEMMA...ADDRESS",
        "share": 3333,
        "trustRequired": false
      },
      {
        "name": "James Johnson", 
        "dob": "2004-07-22",
        "wallet": "0xJAMES...ADDRESS",
        "share": 3333,
        "trustRequired": false
      },
      {
        "name": "Sophie Johnson",
        "dob": "2008-11-30",
        "wallet": "0xSOPHIE...ADDRESS",
        "share": 3334,
        "trustRequired": true,
        "trustee": "0xJENNIFER...ADDRESS",
        "distributionSchedule": [
          {"age": 21, "percentage": 33},
          {"age": 23, "percentage": 33},
          {"age": 25, "percentage": 34}
        ]
      }
    ]
  },
  
  "digitalAssets": {
    "crypto": {
      "BTC": "1.2",
      "ETH": "15.0",
      "SOL": "500"
    },
    "accessMethod": "seedPhraseInSafe",
    "backupMethod": "attorneyEscrow"
  }
}
```

---

## Step 5: Dead Man's Switch

### Dual-Owner Configuration

| Parameter | Michael | Sarah |
|-----------|---------|-------|
| Check-in Interval | 60 days | 60 days |
| Grace Period | 21 days | 21 days |
| Notification | Sarah, then children | Michael, then children |
| Co-signer Required | No | No |

### Simultaneous Death Protocol

If both switches trigger within 30 days:
1. 14-day verification period
2. Children notified immediately
3. Attorney (trustee backup) notified
4. Distribution to children after verification

---

## Step 6: Tax Planning

### Federal Estate Tax Projection

| Scenario | Gross Estate | Exemption | Tax |
|----------|--------------|-----------|-----|
| Michael first | $2,380,000 | $13.61M | $0 |
| Sarah first | $2,380,000 | $13.61M | $0 |
| Both (combined) | $2,380,000 | $27.22M | $0 |

### Illinois Estate Tax

Illinois has a state estate tax with $4M exemption:
- Estate under $4M: No tax
- This estate: No Illinois tax

### Income Tax on Retirement Accounts

**Inherited 401(k)/IRA Rules (SECURE Act):**
- Spouse: Can roll over, no RMDs until own retirement
- Children: 10-year distribution rule applies
- Tax paid at beneficiary's rate

---

## Step 7: Document Checklist

### Required Documents

| Document | Status | Notes |
|----------|--------|-------|
| Michael's Will | ☐ Draft | Pour-over to trust |
| Sarah's Will | ☐ Draft | Pour-over to trust |
| Revocable Living Trust | ☐ Draft | For minor's inheritance |
| Financial POA (Michael) | ☐ Draft | Sarah as agent |
| Financial POA (Sarah) | ☐ Draft | Michael as agent |
| Healthcare POA (both) | ☐ Draft | Cross-designation |
| HIPAA Authorizations | ☐ Draft | Both spouses + adult children |
| HEIR Contract | ☐ Deploy | Ethereum mainnet |
| Beneficiary Updates | ☐ Review | All accounts aligned |

### Annual Review Items

- [ ] Beneficiary designations current
- [ ] Trust provisions still appropriate
- [ ] Children's contact info updated
- [ ] Trustee still willing/able
- [ ] Asset values updated
- [ ] Tax laws reviewed

---

## Step 8: Professional Coordination

### Recommended Professionals

| Role | Purpose | When |
|------|---------|------|
| Estate Attorney | Will/Trust drafting | Initial setup |
| CPA | Tax planning | Annual + at death |
| Financial Advisor | Asset management | Ongoing |
| Insurance Agent | Coverage review | Annual |

### HEIR Integration

The HEIR contract handles:
- Crypto asset distribution
- Dead man's switch monitoring
- Beneficiary notification
- Automated execution (on-chain assets)

Traditional documents handle:
- Real estate transfer
- Retirement account beneficiaries
- Life insurance proceeds
- Minor's trust administration

---

## Summary

| Component | Decision | Rationale |
|-----------|----------|-----------|
| Primary Plan | Spouse inherits all | Standard for married couples |
| Contingent | Children per stirpes | Equal treatment |
| Minor Protection | Trust until 25 | Staged distributions |
| Crypto | HEIR vault | Automated, secure |
| Non-crypto | Traditional docs | Required for titled assets |

### Key Takeaways

1. **Joint titling** eliminates most probate
2. **Beneficiary designations** must align with overall plan
3. **Minor child** requires trust planning
4. **HEIR contract** complements but doesn't replace traditional estate plan
5. **Regular reviews** essential as children age

---

## Disclaimers

This example is for educational purposes only. Illinois law may change. Retirement account rules are subject to federal law updates. Consult qualified estate planning attorney and CPA for personalized advice.
