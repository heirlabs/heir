# Worked Example: Family Business Succession

## Scenario Overview

**Client Profile:**
- Name: Robert Martinez
- Age: 63
- Residence: Miami, Florida, USA
- Framework: Common Law
- Business: Martinez Manufacturing LLC

**Family Structure:**
- Wife: Elena (60)
- Son: Carlos (38) - Works in business, COO
- Daughter: Maria (35) - Doctor, not involved in business
- Son: Diego (32) - Works in business, Sales Director

**Estate Composition:**
| Asset | Value (USD) | Notes |
|-------|-------------|-------|
| Martinez Manufacturing LLC (100%) | $4,500,000 | Robert's sole ownership |
| Primary Residence | $850,000 | Joint with Elena |
| Investment Accounts | $1,200,000 | Individual |
| Cryptocurrency | $150,000 | Individual |
| Life Insurance | $2,000,000 | Term policy |
| 401(k) | $800,000 | Individual |
| **Total** | **$9,500,000** |

---

## Step 1: Business Analysis

### Martinez Manufacturing LLC

**Business Profile:**
- Industry: Custom metal fabrication
- Employees: 45
- Annual Revenue: $6.2M
- EBITDA: $850,000
- Founded: 1995 (28 years)

**Key Personnel:**
| Role | Person | Involvement |
|------|--------|-------------|
| CEO/Founder | Robert | Full-time, all decisions |
| COO | Carlos | Full-time, operations |
| Sales Director | Diego | Full-time, client relationships |
| CFO | External | Part-time consultant |

**Valuation Methods:**
| Method | Multiple | Value |
|--------|----------|-------|
| Revenue Multiple | 0.7x | $4,340,000 |
| EBITDA Multiple | 5.3x | $4,505,000 |
| Asset-Based | N/A | $3,200,000 |
| **Consensus** | | **$4,500,000** |

---

## Step 2: Succession Goals

### Client's Wishes

1. **Business continuity** - Keep company running, preserve jobs
2. **Active children rewarded** - Carlos and Diego get business
3. **Fair to Maria** - Equal total inheritance value
4. **Elena protected** - Financial security for wife
5. **Tax efficiency** - Minimize estate taxes

### Challenges

| Challenge | Impact | Solution Needed |
|-----------|--------|-----------------|
| Illiquid business | Can't easily split | Structure alternatives |
| Unequal involvement | Fairness perception | Equalization mechanism |
| Key person risk | Business depends on Robert | Succession planning |
| Estate tax | Over federal exemption | Tax planning |

---

## Step 3: Succession Structure

### Recommended Approach: Buy-Sell Agreement + Life Insurance Equalization

**Business Distribution:**
- Carlos: 60% of LLC (operational leadership)
- Diego: 40% of LLC (sales & growth)
- Maria: No LLC interest (equalized with other assets)

**Equalization Mechanism:**
```
Business Value:           $4,500,000
Carlos's Share (60%):     $2,700,000
Diego's Share (40%):      $1,800,000
Maria's Equalization:     $2,250,000 (avg of brothers)

Source of Equalization:
- Life Insurance:         $2,000,000
- Investment Accounts:    $250,000 (additional to Maria)
```

### Buy-Sell Agreement Terms

```
CROSS-PURCHASE AGREEMENT

Parties: Carlos Martinez, Diego Martinez

Triggering Events:
1. Death of a member
2. Permanent disability
3. Voluntary withdrawal (with restrictions)
4. Involuntary transfer (divorce, bankruptcy)

Valuation:
- Annual appraisal by independent CPA firm
- Formula: Average of last 3 years EBITDA × 5.0

Funding:
- Life insurance on each member
- Carlos carries $1,800,000 on Diego
- Diego carries $2,700,000 on Carlos

First Right of Refusal:
- 90-day notice for any voluntary transfer
- Remaining member has 60 days to match offer
```

---

## Step 4: Distribution Plan

### If Robert Dies First

**Immediate Transfers:**

| Asset | Value | Beneficiary | Method |
|-------|-------|-------------|--------|
| Primary Residence | $850,000 | Elena | Joint tenancy |
| 401(k) | $800,000 | Elena | Beneficiary designation |
| Life Insurance | $2,000,000 | Maria | Beneficiary designation |

**Probate/Trust Assets:**

| Asset | Value | Beneficiary | Method |
|-------|-------|-------------|--------|
| LLC (60%) | $2,700,000 | Carlos | Will/Trust |
| LLC (40%) | $1,800,000 | Diego | Will/Trust |
| Investments | $1,200,000 | Split | Will/Trust |
| Cryptocurrency | $150,000 | Carlos & Diego | HEIR Contract |

**Investment Account Split:**
- Elena: $700,000 (income during lifetime)
- Maria: $250,000 (equalization top-up)
- Carlos: $125,000
- Diego: $125,000

### Final Distribution Summary

| Beneficiary | Total Value | Composition |
|-------------|-------------|-------------|
| Elena | $2,350,000 | Home, 401(k), investments |
| Carlos | $2,825,000 | 60% LLC, investments, crypto |
| Diego | $1,925,000 | 40% LLC, investments, crypto |
| Maria | $2,250,000 | Life insurance, investments |

---

## Step 5: Tax Analysis

### Federal Estate Tax

**2024 Calculation:**
```
Gross Estate:              $9,500,000
Less: Marital Deduction:  -$2,350,000 (to Elena)
Less: Exemption:          -$7,150,000 (estimated adjusted)
Taxable Estate:            $0

Result: No federal estate tax due
```

### Florida State Tax

Florida has no state estate tax or inheritance tax.

### Gift Tax Strategy (Lifetime Transfers)

**Annual Exclusion Gifts:**
```
Robert can gift $18,000/year (2024) to each:
- Elena: $18,000
- Carlos: $18,000
- Diego: $18,000
- Maria: $18,000
- 3 Grandchildren: $54,000

Total Annual: $126,000 tax-free
```

**LLC Interest Transfers:**

Strategy: Gift minority LLC interests at discounted values
```
Minority Interest Discount: 25-35%
Control Premium Avoided: 15-20%
Combined Discount: ~35-40%

Example: Gift 10% LLC interest
- Pro-rata value: $450,000
- Discounted value: $270,000-$292,000
- Gift tax savings: Significant
```

---

## Step 6: HEIR Contract for Digital Assets

### Configuration

```json
{
  "contractType": "business_succession",
  "chain": "ethereum",
  "framework": "common_law",
  "jurisdiction": "usa-florida",
  
  "testator": {
    "name": "Robert Martinez",
    "role": "CEO, Martinez Manufacturing LLC"
  },
  
  "digitalAssets": {
    "ethereum": {
      "amount": "25 ETH",
      "value": "$75,000"
    },
    "bitcoin": {
      "amount": "1.5 BTC",
      "value": "$75,000"
    }
  },
  
  "distribution": {
    "beneficiaries": [
      {
        "name": "Carlos Martinez",
        "relationship": "son",
        "wallet": "0xCARLOS_ADDRESS",
        "share": 5000,
        "notes": "Business successor - operational"
      },
      {
        "name": "Diego Martinez",
        "relationship": "son",
        "wallet": "0xDIEGO_ADDRESS",
        "share": 5000,
        "notes": "Business successor - sales"
      }
    ]
  },
  
  "businessIntegration": {
    "llcOperatingAgreement": "hash://QmXXX...",
    "buySellAgreement": "hash://QmYYY...",
    "keyPersonInsurance": true
  },
  
  "deadManSwitch": {
    "checkInInterval": 45,
    "gracePeriod": 14,
    "notifyOnTrigger": ["0xCARLOS", "0xDIEGO", "0xATTORNEY"]
  }
}
```

---

## Step 7: Implementation Timeline

### Phase 1: Legal Structure (Month 1-2)

| Task | Responsible | Deadline |
|------|-------------|----------|
| Update LLC Operating Agreement | Business Attorney | Week 2 |
| Draft Buy-Sell Agreement | Business Attorney | Week 4 |
| Obtain business valuation | CPA Firm | Week 6 |
| Review with all parties | All | Week 8 |

### Phase 2: Insurance & Estate Documents (Month 2-3)

| Task | Responsible | Deadline |
|------|-------------|----------|
| Life insurance applications | Insurance Agent | Week 9 |
| Medical underwriting | Carlos, Diego | Week 10 |
| Policy issuance | Insurance Co. | Week 12 |
| Will/Trust updates | Estate Attorney | Week 10 |
| Beneficiary designations | Robert | Week 11 |

### Phase 3: HEIR Contract & Digital (Month 3-4)

| Task | Responsible | Deadline |
|------|-------------|----------|
| Deploy HEIR contract | Robert + Carlos | Week 13 |
| Transfer crypto to vault | Robert | Week 13 |
| Test dead man's switch | Robert | Week 14 |
| Document seed phrase security | Robert + Attorney | Week 14 |
| Family briefing | All | Week 16 |

### Phase 4: Ongoing Management

| Task | Frequency | Responsible |
|------|-----------|-------------|
| Business valuation update | Annual | CPA |
| Insurance review | Annual | Agent |
| HEIR check-in | Every 45 days | Robert |
| Estate plan review | Annual | Attorney |

---

## Step 8: Governance Transition

### Leadership Succession Plan

**Year 1-2 (Robert age 63-65):**
- Robert: CEO (full control)
- Carlos: COO, learning CEO duties
- Diego: Sales Director

**Year 3-4 (Robert age 65-67):**
- Robert: Chairman (strategic only)
- Carlos: CEO
- Diego: President/Sales

**Year 5+ (Robert age 67+):**
- Robert: Advisory Board
- Carlos: CEO
- Diego: President
- Consider: Outside board member

### Family Governance

**Martinez Family Council:**
- Meet quarterly
- All family members invited (including Maria)
- Review business performance
- Discuss family employment policies
- Address conflicts early

**Employment Policy:**
```
FAMILY EMPLOYMENT POLICY

Eligibility:
- Minimum age 25
- Education: Bachelor's degree or equivalent experience
- Prior work: 2+ years outside family business
- Position: Must have real job, not created role

Compensation:
- Market-rate salary (benchmarked annually)
- Same benefits as non-family employees
- Bonus tied to performance metrics

Advancement:
- Based on merit, not family status
- Performance reviews by non-family supervisor
- Leadership positions require board approval
```

---

## Step 9: Risk Mitigation

### Key Person Insurance

| Insured | Coverage | Beneficiary | Purpose |
|---------|----------|-------------|---------|
| Robert | $2,000,000 | Maria | Equalization |
| Robert | $1,000,000 | LLC | Key person |
| Carlos | $2,700,000 | Diego | Buy-sell |
| Diego | $1,800,000 | Carlos | Buy-sell |

### Business Continuity

**If Robert becomes incapacitated:**
1. Carlos assumes CEO duties (per Operating Agreement)
2. Power of Attorney activates for personal assets
3. HEIR contract continues to monitor check-ins
4. Elena manages household finances

**If Carlos and Diego both decline business:**
1. Third-party sale triggered
2. Proceeds split per estate plan
3. Employees given first right of purchase (ESOP option)

---

## Summary

### Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Business distribution | 60/40 Carlos/Diego | Reflects roles |
| Maria equalization | Life insurance | Liquid, immediate |
| Elena protection | Marital assets | Tax-efficient |
| Tax strategy | Lifetime gifts | Reduce estate |
| Digital assets | HEIR to sons | Business-related |

### Document Checklist

| Document | Status | Attorney |
|----------|--------|----------|
| LLC Operating Agreement | ☐ Update | Business |
| Buy-Sell Agreement | ☐ Draft | Business |
| Robert's Will | ☐ Update | Estate |
| Robert's Trust | ☐ Draft | Estate |
| Life Insurance | ☐ Apply | Agent |
| HEIR Contract | ☐ Deploy | Self |
| Family Employment Policy | ☐ Draft | Business |

---

## Disclaimers

This example is for educational purposes. Business valuations fluctuate. Tax laws change frequently. Life insurance underwriting results vary. Buy-sell agreement terms require legal customization. Consult qualified business attorney, estate attorney, CPA, and insurance professional for personalized advice.
