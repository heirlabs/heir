# Worked Example: Crypto-Only Single Person Estate

## Scenario Overview

**Client Profile:**
- Name: Alex Chen
- Age: 34
- Marital Status: Single, never married
- Children: None
- Residence: Austin, Texas, USA
- Framework: Secular (technology-first)

**Estate Composition:**
| Asset | Value (USD) | Storage |
|-------|-------------|---------|
| Bitcoin (BTC) | $180,000 | Ledger Nano X |
| Ethereum (ETH) | $75,000 | MetaMask hot wallet |
| Solana (SOL) | $25,000 | Phantom wallet |
| NFT Collection | $15,000 | OpenSea (ETH) |
| Stablecoins (USDC) | $5,000 | Coinbase |
| **Total** | **$300,000** | |

**Beneficiaries:**
1. Parents (John & Mary Chen) - Primary
2. Sister (Lisa Chen) - Secondary
3. Ethereum Foundation - Charitable remainder

---

## Step 1: Framework Selection

### Decision Flow

```
Q: Does the client follow a specific religious tradition for inheritance?
A: No → Check for forced heirship jurisdiction

Q: Is the jurisdiction a forced heirship system?
A: Texas, USA → Common law, full testamentary freedom

Q: What is the primary asset type?
A: 100% digital assets → Secular/Technology-first framework optimal
```

### Framework Determination: **Secular**

Rationale:
- No religious requirements
- Full testamentary freedom in Texas
- Digital-native assets require technology-focused approach
- Smart contract execution preferred

---

## Step 2: Beneficiary Analysis

### Family Structure

```
                    [John Chen]──────[Mary Chen]
                         │                │
                         └───────┬────────┘
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
               [Alex Chen]  [Lisa Chen]      ...
               (Testator)   (Sister)
```

### Beneficiary Categories

| Beneficiary | Relationship | Allocation | Notes |
|-------------|--------------|------------|-------|
| John & Mary Chen | Parents | 70% | Primary, equal split |
| Lisa Chen | Sister | 20% | Secondary |
| Ethereum Foundation | Charity | 10% | Remainder |

### Texas Intestacy (If No Will)

Without a valid will, under Texas Probate Code:
- Parents would receive 100% (no spouse or children)
- Sister receives nothing under intestacy
- Charity receives nothing

**Conclusion:** A will/smart contract is essential to achieve client wishes.

---

## Step 3: Asset Classification

### Digital Asset Inventory

| Asset | Blockchain | Access Method | Recovery Mechanism |
|-------|------------|---------------|-------------------|
| BTC (180K) | Bitcoin | Ledger hardware wallet | 24-word seed phrase |
| ETH (75K) | Ethereum | MetaMask browser extension | 12-word seed phrase |
| SOL (25K) | Solana | Phantom mobile app | 12-word seed phrase |
| NFTs (15K) | Ethereum | Same as ETH | Same as ETH |
| USDC (5K) | Coinbase (custodial) | Email + 2FA | Account recovery |

### Access Security Assessment

**Current State:**
- Hardware wallet seed: Written on paper, stored in fireproof safe
- Hot wallet seeds: Stored in password manager (1Password)
- Coinbase: Standard account recovery

**Risk Flags:**
⚠️ Single point of failure for seed phrases
⚠️ Hot wallet exposure to browser vulnerabilities
⚠️ No designated successor for password manager access

---

## Step 4: Smart Contract Architecture

### Recommended HEIR Contract Structure

```solidity
// Simplified contract structure for Alex Chen's estate

contract AlexChenEstate {
    address public owner;
    bool public isTriggered;
    
    struct Beneficiary {
        address wallet;
        uint256 basisPoints; // 10000 = 100%
        string name;
    }
    
    Beneficiary[] public beneficiaries;
    
    // Distribution: Parents 70%, Sister 20%, Charity 10%
    constructor() {
        owner = msg.sender;
        
        // Parents (35% each = 70% total)
        beneficiaries.push(Beneficiary({
            wallet: 0x1111...JOHN,
            basisPoints: 3500,
            name: "John Chen"
        }));
        beneficiaries.push(Beneficiary({
            wallet: 0x2222...MARY,
            basisPoints: 3500,
            name: "Mary Chen"
        }));
        
        // Sister
        beneficiaries.push(Beneficiary({
            wallet: 0x3333...LISA,
            basisPoints: 2000,
            name: "Lisa Chen"
        }));
        
        // Charity
        beneficiaries.push(Beneficiary({
            wallet: 0x4444...ETH_FOUNDATION,
            basisPoints: 1000,
            name: "Ethereum Foundation"
        }));
    }
}
```

### Dead Man's Switch Configuration

| Parameter | Value | Rationale |
|-----------|-------|-----------|
| Check-in Interval | 90 days | Single, healthy, low risk |
| Grace Period | 30 days | Allow for travel, illness |
| Notification Recipients | Parents, Sister | Redundant notification |
| Trigger Method | Missed check-in OR death certificate oracle |

---

## Step 5: Execution Plan

### Pre-Death Setup

1. **Deploy HEIR Contract**
   - Chain: Ethereum mainnet
   - Estimated gas: ~0.02 ETH
   - Contract holds access to vault

2. **Transfer Assets to Vault**
   - Move ETH to contract-controlled vault
   - Keep BTC in separate inheritance-ready wallet
   - Consolidate stablecoins

3. **Seed Phrase Distribution**
   - Split 24-word seed using Shamir's Secret Sharing (3-of-5)
   - Distribute to: Parents (2 shares), Sister (1 share), Lawyer (1 share), Safety deposit (1 share)
   - Any 3 shares can reconstruct

4. **Password Manager Access**
   - Add emergency access for Lisa Chen
   - 14-day waiting period before access granted

### Post-Death Execution

```
Timeline:
Day 0     : Alex passes away
Day 1-7   : Family notifies (or dead man's switch activates after 90+30 days)
Day 7     : Death certificate submitted to oracle
Day 8     : Smart contract verifies death
Day 8     : Automatic distribution initiated

Distribution:
- ETH vault distributes to beneficiary wallets
- BTC: Family reconstructs seed, transfers manually
- Coinbase: Standard account recovery with death certificate
- NFTs: Transfer to designated wallets
```

---

## Step 6: Tax Considerations

### Federal Estate Tax (2024)

| Metric | Value |
|--------|-------|
| Gross Estate | $300,000 |
| Federal Exemption | $13,610,000 |
| Taxable Estate | $0 |
| Federal Tax Due | $0 |

**Conclusion:** Estate falls well below federal exemption threshold.

### Texas State Tax

Texas has no state inheritance tax or estate tax.

### Cost Basis for Beneficiaries

Under IRC §1014, beneficiaries receive "stepped-up" basis:

| Asset | Alex's Basis | FMV at Death | Beneficiary Basis |
|-------|--------------|--------------|-------------------|
| BTC | $20,000 | $180,000 | $180,000 |
| ETH | $15,000 | $75,000 | $75,000 |
| SOL | $5,000 | $25,000 | $25,000 |

**Benefit:** $240,000 of unrealized gains eliminated.

---

## Step 7: HEIR Contract Configuration

### Final Configuration JSON

```json
{
  "contractType": "inheritance_vault",
  "chain": "ethereum",
  "framework": "secular",
  "jurisdiction": "usa-texas",
  
  "owner": {
    "name": "Alex Chen",
    "wallet": "0xALEX...ADDRESS",
    "email": "alex@example.com"
  },
  
  "deadManSwitch": {
    "enabled": true,
    "checkInInterval": 7776000,
    "gracePeriod": 2592000,
    "notificationMethod": "email_and_push"
  },
  
  "deathVerification": {
    "oracleEnabled": true,
    "multiSigFallback": true,
    "requiredSignatures": 2,
    "signers": ["0xPARENT1", "0xSISTER", "0xLAWYER"]
  },
  
  "distribution": {
    "beneficiaries": [
      {
        "name": "John Chen",
        "relationship": "father",
        "wallet": "0x1111...JOHN",
        "share": 3500
      },
      {
        "name": "Mary Chen",
        "relationship": "mother",
        "wallet": "0x2222...MARY",
        "share": 3500
      },
      {
        "name": "Lisa Chen",
        "relationship": "sister",
        "wallet": "0x3333...LISA",
        "share": 2000
      },
      {
        "name": "Ethereum Foundation",
        "relationship": "charity",
        "wallet": "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe",
        "share": 1000
      }
    ]
  },
  
  "assets": {
    "onChain": [
      {"type": "ETH", "amount": "25.0"},
      {"type": "ERC20", "token": "USDC", "amount": "5000"}
    ],
    "offChainInstructions": [
      {
        "asset": "Bitcoin",
        "amount": "3.2 BTC",
        "instructions": "Seed phrase in Shamir shares distributed to family"
      },
      {
        "asset": "Solana",
        "amount": "250 SOL",
        "instructions": "Seed phrase in 1Password, Lisa has emergency access"
      }
    ]
  }
}
```

---

## Step 8: Summary and Checklist

### Estate Plan Summary

| Component | Status | Notes |
|-----------|--------|-------|
| Framework | ✅ Secular | Technology-first approach |
| Jurisdiction | ✅ Texas, USA | Full testamentary freedom |
| Will/Contract | ✅ HEIR Smart Contract | Ethereum mainnet |
| Beneficiaries | ✅ 4 designated | Parents, Sister, Charity |
| Asset Inventory | ✅ Complete | $300K digital assets |
| Dead Man's Switch | ✅ Configured | 90-day interval |
| Seed Phrase Security | ✅ Shamir shares | 3-of-5 threshold |
| Tax Optimization | ✅ Below threshold | No federal/state tax |

### Recommended Professional Review

- [ ] Attorney review for Texas will backup (recommended)
- [ ] CPA confirmation of cost basis documentation
- [ ] Annual review of beneficiary wallet addresses

### Maintenance Schedule

| Task | Frequency | Next Due |
|------|-----------|----------|
| Check-in to reset switch | Every 90 days | [Auto-calculated] |
| Review beneficiary addresses | Annual | January 1 |
| Update asset inventory | Quarterly | [Next quarter] |
| Verify Shamir share accessibility | Annual | January 1 |

---

## Disclaimers

This example is for educational purposes only. HEIR does not provide legal, tax, or financial advice. Consult qualified professionals before implementing any estate plan. Cryptocurrency values are volatile and may change significantly. Smart contract execution depends on blockchain network availability.
