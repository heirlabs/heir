# Complex Case Study: DAO Member Estate (Digital Nomad)

## Case Overview

### Decedent Profile

**Pseudonym:** "Vitalik_Fan_42" (Real: Marcus Webb)
**Age at Death:** 31
**Cause:** Motorcycle accident in Bali
**Last Known Residence:** None fixed (nomadic since 2020)
**Citizenships:** US (renounced 2022), Portugal (acquired 2023)
**Tax Residence:** Portugal (NHR regime)

**Digital Identity:**
- ENS: vitalikfan.eth
- Twitter/X: @vitalik_fan_42 (45K followers)
- GitHub: vitalikfan42 (Core contributor, 3 protocols)
- DAO Roles: Optimism Delegate, Gitcoin Steward, MakerDAO Voter

**Family:**
- Mother: Linda Webb (62, Ohio, USA)
- Father: Deceased (2018)
- Sister: Amber Webb (28, California, USA)
- No spouse or children

### Estate Composition

| Asset | Protocol/Location | Value (USD) | Access |
|-------|-------------------|-------------|--------|
| ETH (staked) | Lido | $850,000 | Hardware wallet |
| BTC | Self-custody | $620,000 | Multisig (2-of-3) |
| OP Tokens | Optimism | $180,000 | Hot wallet |
| ARB Tokens | Arbitrum | $95,000 | Hot wallet |
| MKR Tokens | MakerDAO | $120,000 | Hardware wallet |
| GTC Tokens | Gitcoin | $45,000 | Delegated |
| LP Positions | Uniswap/Curve | $210,000 | Various wallets |
| NFT Collection | Ethereum/Solana | $280,000 | Multiple wallets |
| ENS Domains | Ethereum | $75,000 | Primary wallet |
| Airdrop Claims | Unclaimed | $150,000 | Various |
| Stablecoin Reserve | Multi-chain | $125,000 | Hot wallets |
| Hardware (Laptops) | Bali | $8,000 | Physical |
| **Total** | | **$2,758,000** | |

---

## The Complexity

### No Traditional Estate Infrastructure

**Missing Elements:**
- ❌ No will (died intestate)
- ❌ No fixed domicile (nomadic)
- ❌ No bank accounts (unbanked since 2021)
- ❌ No property (rented furnished accommodations)
- ❌ No traditional employment records
- ❌ No beneficiary designations

**Existing Elements:**
- ✓ Portuguese citizenship (acquired 2023)
- ✓ HEIR smart contract (configured 2023)
- ✓ Seed phrase backup (Shamir shares)
- ✓ Close relationship with sister

### HEIR Contract Configuration

Marcus set up HEIR contract before his death:

```json
{
  "contractType": "digital_nomad",
  "chain": "ethereum",
  "deployed": "2023-06-15",
  "lastCheckIn": "2024-01-28",
  
  "testator": {
    "legalName": "Marcus Andrew Webb",
    "primaryIdentity": "vitalikfan.eth",
    "citizenship": "portugal",
    "taxResidence": "portugal"
  },
  
  "beneficiaries": [
    {
      "name": "Linda Webb",
      "relationship": "mother",
      "wallet": "0xMOTHER_COINBASE",
      "share": 6000,
      "kyc": "coinbase_verified"
    },
    {
      "name": "Amber Webb",
      "relationship": "sister",
      "wallet": "0xSISTER_WALLET",
      "share": 3000,
      "kyc": "none"
    },
    {
      "name": "Gitcoin Grants",
      "relationship": "charity",
      "wallet": "0xGITCOIN_MATCHING",
      "share": 1000,
      "purpose": "public_goods"
    }
  ],
  
  "deadManSwitch": {
    "interval": 21,
    "gracePeriod": 14,
    "alerts": ["email", "telegram", "push"]
  },
  
  "assets": {
    "primaryVault": "0xHEIR_VAULT_ADDRESS",
    "linkedWallets": ["0xHOT_WALLET", "0xOP_WALLET", "0xARB_WALLET"],
    "hardwareWalletInstructions": "ipfs://Qm...SHAMIR_INSTRUCTIONS"
  }
}
```

---

## Timeline of Events

### Death and Discovery

```
Day 0 (Feb 4):   Marcus dies in motorcycle accident, Bali
Day 1:           Body identified, US consulate notified
Day 3:           Sister Amber informed
Day 5:           Amber contacts Bali authorities for death certificate
Day 14:          Death certificate issued (Indonesian)
Day 21:          HEIR contract: Missed check-in, alerts sent
Day 22:          Telegram alert received by Amber
Day 25:          Amber contacts HEIR support
Day 28:          Death verification process begins
Day 35:          Grace period ends, contract triggerable
Day 36:          Amber triggers distribution
Day 37:          On-chain assets begin distributing
```

### HEIR Contract Execution

**Phase 1: Automated Distribution (Day 36-37)**

```
Assets in HEIR Vault: $125,000 (stablecoins only)

Distribution:
- Linda (60%): $75,000 USDC → 0xMOTHER_COINBASE
- Amber (30%): $37,500 USDC → 0xSISTER_WALLET  
- Gitcoin (10%): $12,500 USDC → 0xGITCOIN_MATCHING

Gas Cost: ~$50 (paid from vault)
Time: 2 blocks (~24 seconds)
```

**Phase 2: Linked Wallet Recovery (Day 37-45)**

```
Hot Wallet (OP + ARB tokens): $275,000
- Seed phrase location: 1Password (Amber had emergency access)
- Recovery: Successful
- Transfer to beneficiaries: Manual

Hardware Wallet (ETH, BTC, MKR): $1,590,000
- Shamir shares: 3-of-5 distributed
  - Share 1: Amber (sister)
  - Share 2: Best friend (verified)
  - Share 3: Attorney (escrow)
  - Share 4: Safety deposit (Portugal)
  - Share 5: Encrypted cloud backup
- Recovery: Shares 1, 2, 3 combined
- Seed reconstructed: Day 42
```

**Phase 3: Complex Asset Recovery (Day 45-90)**

| Asset | Challenge | Resolution |
|-------|-----------|------------|
| Lido stETH | Withdrawal queue | Waited 5 days, converted to ETH |
| LP Positions | IL calculation | Withdrew, accepted 3% loss |
| NFTs | Floor price volatility | Held for now, not sold |
| ENS Domains | Renewal needed | Renewed for 5 years |
| Unclaimed Airdrops | Various protocols | Sister claimed where possible |

---

## Jurisdictional Nightmare

### Competing Claims

**Portugal (Tax Residence):**
- Marcus was Portuguese citizen
- NHR tax regime (10 years, started 2023)
- Inheritance tax: 10% stamp duty on Portuguese assets
- But: No Portuguese assets

**Indonesia (Place of Death):**
- Death occurred in Bali
- Indonesian death certificate issued
- No Indonesian assets
- No inheritance jurisdiction

**United States (Former Citizenship):**
- Marcus renounced in 2022
- But: Exit tax may apply
- But: Mother/sister are US persons
- US tax on beneficiaries

**Nowhere (Crypto Assets):**
- Cryptocurrency has no situs
- "Everywhere and nowhere"
- Follows tax residence: Portugal

### Resolution

**Portuguese Approach:**
1. Filed for Portuguese "Habilitação de Herdeiros" (heir certificate)
2. Applied intestacy rules (no will)
3. Portuguese inheritance: 
   - Mother: 100% (sole ascendant with no spouse/children)
4. Stamp duty: 10% on Portuguese-sourced income only
5. Crypto: Not considered Portuguese-sourced

**US Tax Treatment:**
1. Marcus: No longer US person (renounced)
2. Exit tax: Previously paid (2022)
3. Mother Linda: US person, receiving gift/inheritance
4. Sister Amber: US person, receiving gift/inheritance
5. US tax: None on inheritance from non-US person
6. But: Future capital gains taxable to US beneficiaries

---

## DAO Governance Transition

### The Problem

Marcus held significant governance power:
- Optimism: 1.2M delegated OP (top 50 delegate)
- Gitcoin: Steward role, multi-sig signer
- MakerDAO: 500 MKR voting rights

### Delegation Transition

**Optimism:**
```
Before Death:
- Marcus: 1.2M OP delegated from community
- Voting power: Active participation

After Death:
- Delegation persists until re-delegated
- Community members who delegated to Marcus
  must re-delegate to another delegate
- No automatic transfer of delegation

Resolution:
1. Amber posted on Optimism forum explaining situation
2. Requested delegators to re-delegate
3. 80% re-delegated within 30 days
4. 20% remained "ghost delegation" (inactive)
```

**Gitcoin:**
```
Before Death:
- Marcus: Steward, 1-of-5 multi-sig signer
- Active grants reviewer

After Death:
1. Gitcoin governance notified
2. Multi-sig key rotation (removed Marcus)
3. Steward role: Not transferable
4. GTC tokens: Transferred to Gitcoin per HEIR

Resolution:
- Memorial post on Gitcoin forum
- $12,500 donation honored Marcus's wishes
- New steward nomination encouraged
```

**MakerDAO:**
```
Before Death:
- Marcus: 500 MKR, voted in governance
- Aligned with growth faction

After Death:
- MKR tokens: Property of estate
- Distributed per HEIR split
- Linda (60%): 300 MKR → $72,000 (sold)
- Amber (30%): 150 MKR → Kept for governance
- Gitcoin (10%): 50 MKR → $12,000 (sold)

Amber's Continuation:
- Amber continued Marcus's governance participation
- Honored his alignment preferences
- Posted memorial on MakerDAO forum
```

---

## NFT Collection Handling

### Inventory

| Collection | Pieces | Floor Value | Decision |
|------------|--------|-------------|----------|
| CryptoPunks | 1 (#8823) | $85,000 | Hold |
| Art Blocks (Fidenza) | 1 (#298) | $45,000 | Hold |
| BAYC | 0 | - | - |
| Nouns | 1 (#543) | $35,000 | Active governance |
| PFP Various | 15 | $25,000 | Sell slowly |
| 1/1 Art | 8 | $90,000 | Hold/Donate |

### Nouns DAO Membership

**The Situation:**
- Marcus owned Noun #543
- Nouns = 1 vote per Noun, perpetual DAO membership
- Noun holders vote on treasury ($50M+)

**Resolution:**
```
Noun #543 Distribution:
- Too valuable to split
- Amber received (as 30% beneficiary who wanted it)
- Mother/Gitcoin compensated with other assets

Governance Continuation:
- Amber now votes as Noun holder
- Continues Marcus's governance participation
- Noun is "memorial" for Marcus in DAO
```

---

## Airdrop Claims

### Unclaimed Value: $150,000

| Protocol | Eligibility | Amount | Status |
|----------|-------------|--------|--------|
| zkSync | Early user | $45,000 | Claimed by Amber |
| LayerZero | Bridge user | $30,000 | Claimed |
| Scroll | Testnet | $15,000 | Pending launch |
| Starknet | Early user | $25,000 | Claimed |
| Various L2s | User activity | $35,000 | Monitoring |

### Claim Process

**Legal Question:** Can estate claim airdrops post-death?

**Analysis:**
- Airdrops are gifts to wallet addresses
- Wallet controlled by estate (seed recovered)
- Estate can claim if wallet still controls
- No legal prohibition found

**Process:**
1. Amber connected Marcus's wallets to claim sites
2. Signed messages proving wallet control
3. Claimed tokens to same wallets
4. Distributed per HEIR beneficiary split

---

## Final Distribution

### Asset Summary

| Category | Value | To Linda (60%) | To Amber (30%) | To Gitcoin (10%) |
|----------|-------|----------------|----------------|------------------|
| ETH (Lido) | $850,000 | $510,000 | $255,000 | $85,000 |
| BTC | $620,000 | $372,000 | $186,000 | $62,000 |
| OP Tokens | $180,000 | $108,000 | $54,000 | $18,000 |
| ARB Tokens | $95,000 | $57,000 | $28,500 | $9,500 |
| MKR Tokens | $120,000 | $72,000 | $36,000 | $12,000 |
| GTC Tokens | $45,000 | - | - | $45,000 |
| LP Positions | $210,000 | $126,000 | $63,000 | $21,000 |
| NFTs | $280,000 | $83,000* | $180,000* | $17,000 |
| ENS Domains | $75,000 | - | $75,000 | - |
| Airdrops | $150,000 | $90,000 | $45,000 | $15,000 |
| Stablecoins | $125,000 | $75,000 | $37,500 | $12,500 |
| Hardware | $8,000 | - | $8,000 | - |
| **Total** | **$2,758,000** | **$1,493,000** | **$968,000** | **$297,000** |

*NFT allocation adjusted for indivisible assets

### Linda's Receipt (Mother)

**Challenge:** Linda is 62, not crypto-native

**Solution:**
```
Linda's Distribution:
1. Stablecoins ($75,000): Sent to Coinbase, converted to USD
2. ETH/BTC ($882,000): 
   - Kept in Coinbase custody
   - Gradually selling over 12 months
   - Tax-loss harvesting where applicable
3. OP/ARB/MKR ($237,000): 
   - Sold immediately
   - Converted to USD
4. NFTs ($83,000): 
   - Amber managing sale on her behalf
   - Proceeds sent as USD

Net to Linda (after sales): ~$1,400,000 USD
```

### Amber's Receipt (Sister)

**Approach:** Crypto-native, keeping position

```
Amber's Holdings:
- ETH: $255,000 (staking via Lido)
- BTC: $186,000 (cold storage)
- Governance Tokens: $118,500 (active participation)
- NFTs: $180,000 (including Noun #543)
- ENS: $75,000 (vitalikfan.eth + others)
- Other: $153,500

Strategy:
- Continue Marcus's governance participation
- Maintain ENS for memorial
- HODL majority, DCA sell for expenses
```

### Gitcoin Receipt (Charity)

```
Gitcoin Matching Pool:
- Direct ETH: $85,000
- Liquidated tokens: $147,000
- GTC (kept): $45,000
- NFT sales: $17,000
- Stablecoins: $3,000

Total: $297,000

Impact:
- Funds ~150 public goods grants
- Memorial notation: "Vitalik_Fan_42 Memorial Match"
- Perpetual impact in crypto ecosystem
```

---

## Lessons Learned

### What Worked

1. **HEIR Contract:** Immediate liquidity for family
2. **Shamir Shares:** Seed recovery without single point of failure
3. **1Password Emergency Access:** Hot wallet recovery
4. **Sister as Executor:** Crypto-native family member essential
5. **Clear Beneficiary Split:** Reduced family conflict

### What Could Improve

1. **DAO Delegation Instructions:**
```json
{
  "governanceTransition": {
    "delegateOnDeath": "amber.eth",
    "communicationTemplate": "ipfs://Qm...FORUM_POST",
    "multiSigKeyRotation": "notify_signers"
  }
}
```

2. **NFT-Specific Instructions:**
```json
{
  "nftInstructions": {
    "highValueNFTs": {
      "cryptopunk_8823": "hold_minimum_5_years",
      "noun_543": "to_amber_for_governance"
    },
    "generalNFTs": "sell_if_floor_drops_50pct"
  }
}
```

3. **Airdrop Monitoring:**
```json
{
  "airdropClaims": {
    "monitorProtocols": ["zksync", "layerzero", "starknet"],
    "claimAuthority": "amber.eth",
    "splitSameAsBeneficiaries": true
  }
}
```

### Recommendations for Digital Nomads

| Issue | Solution |
|-------|----------|
| No domicile | Establish tax residence somewhere |
| No will | Create HEIR contract + legal backup |
| Complex access | Shamir + password manager + instructions |
| DAO roles | Document transition preferences |
| Family unfamiliarity | Designate crypto-native executor |

---

## Timeline Summary

```
Day 0:    Death (Bali)
Day 14:   Death certificate issued
Day 35:   HEIR contract triggerable
Day 36:   Initial distribution ($125K)
Day 42:   Hardware wallet recovered
Day 60:   Major assets distributed
Day 90:   Complex assets resolved
Day 120:  Tax filings prepared
Day 180:  Estate substantially settled
```

---

## Disclaimers

This case study combines elements from multiple real scenarios for educational purposes. Tax treatment of cryptocurrency varies by jurisdiction. DAO governance transitions have no standardized process. Airdrop eligibility can change. Renouncing citizenship has serious implications. This is not legal, tax, or financial advice. Consult qualified professionals in all relevant jurisdictions.
