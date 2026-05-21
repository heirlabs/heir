# Worked Example: Islamic International Estate (Hanafi Madhab)

## Scenario Overview

**Client Profile:**
- Name: Ahmed Al-Rashid
- Age: 58
- Religion: Sunni Muslim (Hanafi school)
- Residence: Dubai, UAE
- Citizenship: Jordanian
- Framework: Islamic (Sharia/Fara'id)

**Family Structure:**
- Wife: Fatima (54)
- Sons: Khalid (32), Omar (28)
- Daughters: Layla (30), Noor (25)
- Father: Deceased
- Mother: Amina (80, living in Jordan)

**Estate Composition:**
| Asset | Location | Value (USD) |
|-------|----------|-------------|
| Dubai Villa | UAE | $1,200,000 |
| London Apartment | UK | $800,000 |
| Amman Investment Property | Jordan | $300,000 |
| UAE Business (LLC) | UAE | $500,000 |
| Dubai Bank Accounts | UAE | $250,000 |
| UK Investment Account | UK | $150,000 |
| Cryptocurrency | Distributed | $100,000 |
| **Total** | | **$3,300,000** |

---

## Step 1: Framework Selection

### Decision Flow

```
Q: Does client follow Islamic inheritance principles?
A: Yes → Islamic framework applies

Q: Which madhab (school)?
A: Hanafi → Use Hanafi calculation rules

Q: Which countries are involved?
A: UAE, UK, Jordan → Check each jurisdiction's recognition

Q: Does client want wasiyyah (bequest)?
A: Yes, 10% to Islamic charity → Must not exceed 1/3
```

### Framework Determination: **Islamic (Hanafi)**

Key considerations:
- UAE: Full Sharia application for Muslims (default)
- UK: Brussels IV allows choice of nationality law (Islamic)
- Jordan: Islamic law applies to Muslims

---

## Step 2: Islamic Share Calculation (Fara'id)

### Heir Classification

**Quota Heirs (Dhawu al-Furud):**
| Heir | Relationship | Fixed Share |
|------|--------------|-------------|
| Fatima | Wife | 1/8 (with children) |
| Amina | Mother | 1/6 (with children) |

**Residuary Heirs (Asaba):**
| Heir | Relationship | Share |
|------|--------------|-------|
| Khalid | Son | Residue (2x daughter) |
| Omar | Son | Residue (2x daughter) |
| Layla | Daughter | Residue (1x) |
| Noor | Daughter | Residue (1x) |

### Calculation

**Step 1: Fixed Shares**
```
Wife (Fatima):     1/8 = 12.5%
Mother (Amina):    1/6 = 16.67%
Total Fixed:       29.17%
```

**Step 2: Residue**
```
Residue = 100% - 29.17% = 70.83%
```

**Step 3: Son/Daughter Distribution (2:1 ratio)**
```
Total units = 2(sons) × 2 + 2(daughters) × 1 = 6 units
Each unit = 70.83% ÷ 6 = 11.805%

Sons (2 units each):
  Khalid: 23.61%
  Omar:   23.61%

Daughters (1 unit each):
  Layla:  11.805%
  Noor:   11.805%
```

### Final Distribution

| Heir | Share | Amount (USD) |
|------|-------|--------------|
| Fatima (Wife) | 12.50% | $412,500 |
| Amina (Mother) | 16.67% | $550,110 |
| Khalid (Son) | 23.61% | $779,130 |
| Omar (Son) | 23.61% | $779,130 |
| Layla (Daughter) | 11.805% | $389,565 |
| Noor (Daughter) | 11.805% | $389,565 |
| **Total** | **100%** | **$3,300,000** |

---

## Step 3: Wasiyyah (Bequest) Integration

### Client's Charitable Wish

Ahmed wants to donate 10% to an Islamic charity (Islamic Relief).

**Wasiyyah Rules:**
- Maximum: 1/3 of estate (33.33%)
- Cannot go to heirs (Hanafi view)
- 10% requested = Within limits ✓

### Adjusted Calculation

**Pre-Distribution Wasiyyah:**
```
Estate:              $3,300,000
Wasiyyah (10%):     -$330,000
Net for Fara'id:     $2,970,000
```

**Revised Shares:**

| Heir | Share | Amount (USD) |
|------|-------|--------------|
| Islamic Relief (Wasiyyah) | 10% of gross | $330,000 |
| Fatima (Wife) | 12.50% of net | $371,250 |
| Amina (Mother) | 16.67% of net | $494,799 |
| Khalid (Son) | 23.61% of net | $701,217 |
| Omar (Son) | 23.61% of net | $701,217 |
| Layla (Daughter) | 11.805% of net | $350,609 |
| Noor (Daughter) | 11.805% of net | $350,608 |
| **Total** | | **$3,300,000** |

---

## Step 4: Multi-Jurisdiction Analysis

### UAE Assets ($1,950,000)

**Applicable Law:** Federal Law No. 28 of 2005 (Personal Status Law)
- Sharia applies by default to Muslims
- DIFC Wills Service Center available but Ahmed prefers Sharia
- No inheritance tax

**Process:**
1. Sharia court issues succession certificate
2. Assets distributed per Fara'id
3. No probate fee on Muslim estates

### UK Assets ($950,000)

**Applicable Law:** EU Succession Regulation 650/2012 (Brussels IV)
- Ahmed can elect Jordanian law (nationality)
- UK recognizes foreign law choice
- 40% inheritance tax on UK assets over £325,000

**Tax Calculation:**
```
UK Assets:          $950,000 (~£760,000)
Nil-rate band:     -£325,000
Taxable:            £435,000
Tax (40%):          £174,000 (~$217,500)
```

**Strategy:** Consider lifetime gift or trust to reduce UK exposure.

### Jordan Assets ($300,000)

**Applicable Law:** Jordanian Personal Status Law No. 36 of 2010
- Islamic law for Muslims (mandatory)
- Sharia courts have jurisdiction
- No inheritance tax

---

## Step 5: HEIR Contract Configuration

### Multi-Chain Architecture

```
┌─────────────────────────────────────────────────────────────┐
│              Ahmed Al-Rashid Estate Vault                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────┐     ┌──────────────────┐              │
│  │ Ethereum Vault   │     │  Solana Vault    │              │
│  │ (ETH, USDC)     │     │  (SOL)           │              │
│  │ ~$60,000        │     │  ~$40,000        │              │
│  └──────────────────┘     └──────────────────┘              │
│                                                              │
│  Islamic Distribution Logic:                                 │
│  - Wasiyyah: 10% → Islamic Relief                           │
│  - Fixed shares calculated on-chain                         │
│  - Hanafi madhab rules encoded                              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Smart Contract Configuration

```json
{
  "contractType": "islamic_inheritance",
  "framework": "islamic",
  "madhab": "hanafi",
  "jurisdiction": "uae",
  
  "testator": {
    "name": "Ahmed Al-Rashid",
    "religion": "muslim_sunni",
    "nationality": "jordan"
  },
  
  "wasiyyah": {
    "enabled": true,
    "percentage": 1000,
    "beneficiary": {
      "name": "Islamic Relief Worldwide",
      "wallet": "0xISLAMIC_RELIEF_ADDRESS",
      "purpose": "general_charitable"
    }
  },
  
  "family": {
    "wife": {
      "name": "Fatima Al-Rashid",
      "wallet": "0xFATIMA_ADDRESS",
      "quotaShare": "one_eighth"
    },
    "mother": {
      "name": "Amina Al-Rashid",
      "wallet": "0xAMINA_ADDRESS",
      "quotaShare": "one_sixth"
    },
    "sons": [
      {"name": "Khalid", "wallet": "0xKHALID_ADDRESS"},
      {"name": "Omar", "wallet": "0xOMAR_ADDRESS"}
    ],
    "daughters": [
      {"name": "Layla", "wallet": "0xLAYLA_ADDRESS"},
      {"name": "Noor", "wallet": "0xNOOR_ADDRESS"}
    ]
  },
  
  "deathVerification": {
    "method": "sharia_court_certificate",
    "oracleEnabled": true,
    "fallbackMultisig": {
      "signers": ["0xKHALID_ADDRESS", "0xOMAR_ADDRESS", "0xLAWYER_ADDRESS"],
      "threshold": 2
    }
  }
}
```

---

## Step 6: Execution Plan

### UAE Assets

1. **Register Islamic Will** with Dubai Courts
2. **Business succession** documented in LLC agreement
3. **Bank accounts** with Sharia-compliant nomination
4. **HEIR contract** deploys on Ethereum for crypto

### UK Assets

1. **Brussels IV professio juris** (choice of Jordanian law)
2. **UK Solicitor** coordinates with UAE
3. **Tax planning** - consider lifetime planning
4. **Property registration** updated post-death

### Jordan Assets

1. **Sharia court** in Amman handles
2. **Mother's share** directly transferred locally
3. **Property deed** transferred per court order

### Cryptocurrency

1. **HEIR vault** holds ETH/USDC/SOL
2. **Wasiyyah** auto-transfers first
3. **Fara'id** calculates remaining distribution
4. **Multi-sig** backup if oracle unavailable

---

## Step 7: Religious Compliance Verification

### Hanafi Fiqh Checklist

| Requirement | Status | Notes |
|-------------|--------|-------|
| All heirs identified | ✓ | Wife, mother, 2 sons, 2 daughters |
| Fixed shares correct | ✓ | 1/8 wife, 1/6 mother |
| 2:1 son/daughter ratio | ✓ | Residue properly divided |
| Wasiyyah ≤ 1/3 | ✓ | 10% requested |
| Wasiyyah not to heirs | ✓ | To charity only |
| No disinherited heirs | ✓ | All receive shares |
| Debts deducted first | ✓ | Net estate used |

### Scholar Consultation

Recommended: Fatwa from recognized Islamic authority confirming:
- Distribution calculation is correct
- Smart contract execution is permissible
- Wasiyyah terms are valid

---

## Step 8: Summary

### Distribution Summary

| Beneficiary | Gross % | Net % | Amount |
|-------------|---------|-------|--------|
| Islamic Relief | 10.00% | - | $330,000 |
| Fatima (Wife) | - | 12.50% | $371,250 |
| Amina (Mother) | - | 16.67% | $494,799 |
| Khalid (Son) | - | 23.61% | $701,217 |
| Omar (Son) | - | 23.61% | $701,217 |
| Layla (Daughter) | - | 11.81% | $350,609 |
| Noor (Daughter) | - | 11.81% | $350,608 |

### Key Documents

| Document | Jurisdiction | Purpose |
|----------|--------------|---------|
| Islamic Will | UAE | Primary estate document |
| Brussels IV Election | UK | Choice of Jordanian law |
| HEIR Smart Contract | Ethereum | Crypto distribution |
| Power of Attorney | All | Management if incapacitated |

### Tax Summary

| Jurisdiction | Tax Rate | Tax Due |
|--------------|----------|---------|
| UAE | 0% | $0 |
| UK | 40% above £325K | ~$217,500 |
| Jordan | 0% | $0 |
| **Total Tax** | | **~$217,500** |

---

## Disclaimers

This example follows Hanafi fiqh interpretation. Other madhabs may calculate differently. UAE, UK, and Jordanian laws may change. UK tax figures are estimates. Consult qualified Islamic scholar, estate attorney in each jurisdiction, and international tax advisor for personalized guidance. Smart contract execution of religious law requires careful scholarly review.
