# Worked Example: Digital Nomad Crypto Estate

## Scenario Overview

**Client Profile:**
- Name: "Satoshi" (pseudonymous)
- Age: 29
- Citizenship: Originally Brazilian, renounced
- Tax Residence: Portugal (NHR regime)
- Physical Location: Nomadic (currently Lisbon)
- Framework: Secular (technology-first)

**Unique Circumstances:**
- No fixed residence
- 100% digital assets
- DAO governance token holder
- DeFi protocol treasury contributor
- Multiple pseudonymous identities
- Privacy maximalist

**Estate Composition:**
| Asset | Protocol/Chain | Value (USD) |
|-------|----------------|-------------|
| Bitcoin (self-custody) | Bitcoin | $850,000 |
| Ethereum (staked) | Ethereum | $420,000 |
| DAO Governance Tokens | Various L2s | $180,000 |
| DeFi LP Positions | Uniswap, Curve | $95,000 |
| NFT Collection | Ethereum, Solana | $75,000 |
| ENS Domains | Ethereum | $30,000 |
| Stablecoins | Multi-chain | $50,000 |
| **Total** | | **$1,700,000** |

**Beneficiaries:**
1. Mother (Brazil) - 50%
2. Best Friend & Business Partner - 30%
3. Public Goods Funding (Gitcoin) - 20%

---

## Step 1: Framework Selection

### Decision Flow

```
Q: Religious tradition?
A: None → Secular framework

Q: Citizenship/domicile?
A: Stateless (renounced) / Portugal tax resident
   → Portuguese law governs (forced heirship!)

Q: Asset situs?
A: 100% digital, no physical location
   → Blockchain is "everywhere and nowhere"

Q: Privacy requirements?
A: Maximum → ZK-based solutions preferred
```

### Framework Determination: **Secular with Portuguese Overlay**

**Complication:** Portugal has forced heirship
- Legitime: 2/3 to "legitimários" (spouse, descendants, ascendants)
- Only 1/3 freely disposable
- Mother is a forced heir!

**Strategy:**
- Structure as smart contract execution
- Avoid probate by design
- Assets transfer peer-to-peer
- No Portuguese court involvement

---

## Step 2: Identity & Access Architecture

### Multi-Signature Setup

```
SATOSHI'S KEY HIERARCHY

Master Key (3-of-5 multisig for high-value actions)
├── Key 1: Hardware wallet (Ledger) - Carried
├── Key 2: Hardware wallet (Trezor) - Safe deposit Lisbon
├── Key 3: Shamir share (2-of-3) - Distributed
├── Key 4: Timelock recovery - 365 days inactivity
└── Key 5: Social recovery guardian - Friend #1

Daily Operations (2-of-3)
├── Hot wallet (MetaMask) - Browser
├── Mobile wallet (Rainbow) - Phone
└── Hardware wallet (Ledger) - Carried
```

### Dead Man's Switch Configuration

```json
{
  "switch": {
    "name": "satoshi_dms",
    "checkInMethod": "signature_challenge",
    "interval": 30,
    "gracePeriod": 15,
    "escalation": [
      {
        "day": 0,
        "action": "email_reminder",
        "target": "satoshi@proton.me"
      },
      {
        "day": 30,
        "action": "telegram_alert",
        "target": "@satoshi_backup"
      },
      {
        "day": 45,
        "action": "notify_guardians",
        "target": ["friend1", "friend2"]
      },
      {
        "day": 60,
        "action": "initiate_distribution",
        "target": "heir_contract"
      }
    ]
  }
}
```

---

## Step 3: Asset-Specific Planning

### Bitcoin ($850,000)

**Storage:** Self-custody, hardware wallet
**Challenge:** Native multisig is complex

**Solution:** Bitcoin Inheritance Protocol

```
BITCOIN INHERITANCE SETUP

1. Create 2-of-3 multisig:
   - Key A: Satoshi's primary (hardware wallet)
   - Key B: Timelock key (1-year inactivity releases)
   - Key C: Beneficiary's pre-signed PSBT

2. Annual Refresh:
   - Satoshi signs new timelock transaction
   - Resets 1-year countdown
   - Beneficiaries never access unless triggered

3. Trigger Conditions:
   - Satoshi fails to refresh for 365 days
   - OR dead man's switch triggers
   - Timelock expires, beneficiaries can sign

Distribution:
- Mother: 50% ($425,000)
- Friend: 30% ($255,000)
- Gitcoin: 20% ($170,000)
```

### Ethereum & ERC-20s ($545,000)

**HEIR Contract:**

```solidity
contract SatoshiInheritance {
    address public owner;
    uint256 public lastCheckIn;
    uint256 public checkInInterval = 30 days;
    uint256 public gracePeriod = 15 days;
    
    struct Beneficiary {
        address wallet;
        uint256 basisPoints;
        string name;
    }
    
    Beneficiary[] public beneficiaries;
    
    constructor() {
        owner = msg.sender;
        lastCheckIn = block.timestamp;
        
        // Mother - 50%
        beneficiaries.push(Beneficiary({
            wallet: 0xMOTHER_BRAZIL,
            basisPoints: 5000,
            name: "Mother"
        }));
        
        // Friend - 30%
        beneficiaries.push(Beneficiary({
            wallet: 0xFRIEND_PARTNER,
            basisPoints: 3000,
            name: "Friend"
        }));
        
        // Gitcoin Grants - 20%
        beneficiaries.push(Beneficiary({
            wallet: 0xGITCOIN_MATCHING,
            basisPoints: 2000,
            name: "Gitcoin Public Goods"
        }));
    }
    
    function checkIn() external {
        require(msg.sender == owner, "Only owner");
        lastCheckIn = block.timestamp;
    }
    
    function isTriggered() public view returns (bool) {
        return block.timestamp > lastCheckIn + checkInInterval + gracePeriod;
    }
    
    function distribute() external {
        require(isTriggered(), "Not triggered yet");
        
        uint256 balance = address(this).balance;
        for (uint i = 0; i < beneficiaries.length; i++) {
            uint256 share = balance * beneficiaries[i].basisPoints / 10000;
            payable(beneficiaries[i].wallet).transfer(share);
        }
    }
}
```

### DAO Governance Tokens ($180,000)

**Challenge:** Some DAOs have non-transferable tokens

| DAO | Token | Transferable | Strategy |
|-----|-------|--------------|----------|
| Optimism | OP | Yes | Standard HEIR |
| Arbitrum | ARB | Yes | Standard HEIR |
| ENS | ENS | Yes | Standard HEIR |
| Gitcoin | GTC | Yes | Direct to Gitcoin |
| Nouns | NOUN | Yes | Auction proceeds to heirs |

**Non-Transferable Tokens:**
- Delegate voting power to beneficiary before death
- Document delegation in HEIR metadata
- Friend becomes delegate for active governance

### DeFi Positions ($95,000)

**Current Positions:**
| Protocol | Position | Value | Risk |
|----------|----------|-------|------|
| Uniswap V3 | ETH/USDC LP | $45,000 | IL exposure |
| Curve | 3pool | $30,000 | Stable |
| Aave | USDC supply | $20,000 | Low risk |

**Inheritance Strategy:**
```
DEFI POSITION HANDLING

1. Uniswap LP:
   - HEIR contract holds LP NFT
   - On trigger: Remove liquidity
   - Distribute underlying tokens

2. Curve LP:
   - HEIR holds gauge deposit
   - On trigger: Withdraw + claim rewards
   - Distribute to beneficiaries

3. Aave:
   - HEIR holds aTokens
   - On trigger: Withdraw USDC
   - Distribute stablecoins

Automation:
- Use Gelato Network for automated execution
- Gas paid from estate stablecoins
```

### NFT Collection ($75,000)

**Notable Pieces:**
| Collection | Token ID | Value | Destination |
|------------|----------|-------|-------------|
| CryptoPunks | #7890 | $35,000 | Friend (collector) |
| Art Blocks | Fidenza #423 | $25,000 | Mother (sell for cash) |
| ENS | satoshi.eth | $15,000 | Friend (preserve) |

**NFT-Specific Instructions:**
```json
{
  "nftInstructions": {
    "cryptoPunk7890": {
      "beneficiary": "friend",
      "instruction": "HODL - part of crypto history",
      "minPrice": null
    },
    "fidenza423": {
      "beneficiary": "mother",
      "instruction": "Sell on OpenSea, convert to BRL",
      "minPrice": 20000
    },
    "satoshi.eth": {
      "beneficiary": "friend",
      "instruction": "Keep registered, use for projects",
      "minPrice": null
    }
  }
}
```

### ENS Domains ($30,000)

| Domain | Value | Instruction |
|--------|-------|-------------|
| satoshi.eth | $15,000 | To friend, maintain |
| publicgoods.eth | $8,000 | To Gitcoin, for ecosystem |
| defi.eth | $7,000 | Sell, proceeds to mother |

---

## Step 4: Privacy Considerations

### Zero-Knowledge Beneficiary Setup

```
ZK INHERITANCE PROTOCOL

Problem:
- Satoshi doesn't want beneficiary addresses on-chain
- Until death, addresses should be private

Solution:
1. Create ZK circuit that verifies:
   - Beneficiary knows their share
   - Beneficiary address is in committed set
   - Commitment was made by Satoshi

2. On-chain:
   - Store commitment hash only
   - No plaintext addresses until trigger

3. On trigger:
   - Beneficiaries submit ZK proofs
   - Contract verifies and distributes
   - Addresses only revealed at claim time
```

### Pseudonymous Communication

| Channel | Use | Security |
|---------|-----|----------|
| ProtonMail | Legal documents | E2E encrypted |
| Signal | Real-time with mother | Disappearing messages |
| Session | With friend | No phone number required |
| On-chain | Emergency broadcast | Public, verified |

---

## Step 5: Legal Considerations

### Portuguese Forced Heirship Challenge

**The Problem:**
- Mother is a "legitimário" under Portuguese law
- She's entitled to 2/3 of estate
- Current plan gives her only 50%

**Possible Approaches:**

1. **Ignore Portuguese Law** (Risky)
   - Crypto transfers automatically
   - Portugal can't stop blockchain execution
   - But mother could sue Friend for difference

2. **Comply with Portuguese Law** (Safest)
   - Increase mother's share to 66.67%
   - Reduce Friend to 16.67%
   - Keep Gitcoin at 16.67%

3. **Professio Juris** (Creative)
   - Claim Brazilian law applies (nationality of origin)
   - Brazil also has forced heirship (50% to descendants/ascendants)
   - Slightly more flexibility

4. **Chosen Approach:** Partial Compliance
   - Mother gets 50% of "traceable" estate
   - Friend gets assets mother can't easily claim
   - Document mother's informed consent

### Cross-Border Enforcement

```
ENFORCEMENT ANALYSIS

Portugal → Brazil Enforcement:
- Hague Convention applies
- Portuguese judgment enforceable in Brazil
- Mother could sue in either jurisdiction

Practical Reality:
- Smart contract executes automatically
- By time anyone reacts, assets distributed
- Friend receives directly, no intermediary
- Gitcoin receives charitable gift

Risk Mitigation:
- Mother signs waiver (notarized in Brazil)
- Document her awareness and consent
- Create email/video record of wishes
```

---

## Step 6: Operational Security

### Location Independence

**The Problem:** No fixed address for legal documents

**Solution:**
```
VIRTUAL PRESENCE SETUP

Registered Agent (Portugal):
- Receive official mail
- Sign on behalf with POA
- Forward important documents

Virtual Office (Singapore):
- Business correspondence
- Non-EU backup jurisdiction
- No substance, no tax liability

Digital Mailbox (Earth Class Mail):
- Scan all physical mail
- Access anywhere
- Destroy after scan
```

### Device Security

| Device | Purpose | Security |
|--------|---------|----------|
| iPhone | Daily comms | Face ID, remote wipe |
| Laptop | Development | Full disk encryption |
| Ledger | Cold storage | PIN + passphrase |
| Backup Trezor | Redundancy | Different location |
| Air-gapped laptop | Signing ceremonies | Never online |

### Travel Protocol

```
TRAVEL SECURITY CHECKLIST

Before Trip:
☐ Backup all seeds to multiple locations
☐ Update dead man's switch (extra time if long trip)
☐ Email encrypted seed to self
☐ Inform friend of travel plans

During Trip:
☐ Never reveal crypto holdings
☐ Use VPN always
☐ Check in to dead man's switch on schedule
☐ Hardware wallet in carry-on only

Emergency Kit:
☐ Metal seed backup (checked luggage)
☐ Paper wallet with small amount
☐ Backup phone with wallet apps
☐ Local fiat for emergencies
```

---

## Step 7: Distribution Timeline

### Normal Death Scenario

```
Day 0:  Satoshi dies (accident/illness)
Day 1:  Missed first check-in → email reminder (ignored)
Day 30: Missed second check-in → Telegram alert
Day 31: Friend notices, investigates
Day 32: Friend confirms death
Day 45: Grace period ends, contract triggerable
Day 46: Friend calls distribute() function
Day 46: Ethereum assets distributed automatically
Day 47: Friend initiates Bitcoin timelock claim
Day 412: Bitcoin timelock expires (365 days)
Day 413: Bitcoin distributed to beneficiaries
```

### Sudden Disappearance Scenario

```
Day 0:   Satoshi disappears (no confirmation of death)
Day 30:  Missed check-in, alerts sent
Day 45:  Grace period ends
Day 46:  Friend investigates, no confirmation
Day 50:  Friend decides to wait (in case Satoshi returns)
Day 180: Still no contact, presumed dead
Day 181: Friend triggers distribution
Day 181: ETH assets distributed
Day 546: Bitcoin timelock expires
Day 547: Bitcoin distributed

Note: If Satoshi returns, legal recourse exists
but blockchain transfers are irreversible
```

---

## Step 8: Beneficiary Preparation

### Mother's Setup

**Challenge:** Non-technical, lives in Brazil

**Solution:**
```
MOTHER ONBOARDING PLAN

1. Create Simple Wallet:
   - Coinbase account (KYC'd, insured)
   - Can receive and sell crypto easily
   - Fiat withdrawal to Brazilian bank

2. Education:
   - Video call explaining inheritance
   - Written instructions in Portuguese
   - Emergency contact (Satoshi's friend)

3. Documentation:
   - Notarized letter explaining relationship
   - Brazilian ID on file with friend
   - Email record of Satoshi's wishes

4. Inheritance Flow:
   - HEIR sends to mother's Coinbase address
   - Mother sells for BRL
   - Withdraws to bank account
   - No blockchain interaction required
```

### Friend's Responsibilities

```
FRIEND'S ROLE

As Beneficiary (30%):
- Receive directly to personal wallet
- Free to HODL or sell

As Executor (informal):
- Monitor dead man's switch
- Trigger distribution when appropriate
- Help mother with technical aspects
- Maintain ENS domains as directed

As Guardian:
- Hold one recovery key
- Participate in social recovery if needed
- Preserve Satoshi's digital legacy
```

### Gitcoin Setup

```
GITCOIN DONATION

Method: Direct to Gitcoin Matching Pool
Address: 0xGitcoin... (official matching contract)
Amount: 20% of ETH assets

Impact:
- Funds public goods in perpetuity
- Matches donations during rounds
- Satoshi's legacy in open source

Recognition:
- Create memorial attestation
- "Satoshi Memorial Matching Pool"
- Transparent on-chain
```

---

## Summary

### Asset Distribution Plan

| Asset Category | Destination | Value | Method |
|----------------|-------------|-------|--------|
| Bitcoin | 50/30/20 split | $850K | Timelock multisig |
| Ethereum + ERC20 | 50/30/20 split | $545K | HEIR contract |
| NFTs | Per-item instructions | $75K | Direct transfer |
| DeFi Positions | 50/30/20 split | $95K | Automated unwind |
| DAO Tokens | 50/30/20 split | $180K | HEIR contract |

### Final Distribution

| Beneficiary | Percentage | Estimated Value |
|-------------|------------|-----------------|
| Mother (Brazil) | 50% | $850,000 |
| Friend/Partner | 30% | $510,000 |
| Gitcoin Public Goods | 20% | $340,000 |

### Security Summary

| Layer | Implementation |
|-------|----------------|
| Key management | 3-of-5 multisig + social recovery |
| Dead man's switch | 30-day interval + 15-day grace |
| Privacy | ZK beneficiary commitments |
| Redundancy | Geographic key distribution |
| Legal | Portuguese partial compliance |

---

## Disclaimers

This example involves complex legal, tax, and technical considerations. Renouncing citizenship has serious implications. Portuguese forced heirship may still apply. Cryptocurrency regulations change frequently. Smart contracts can have bugs. Self-custody means no recourse if keys are lost. This is not legal, tax, or financial advice. Consult qualified professionals in all relevant jurisdictions before implementing any estate plan.
