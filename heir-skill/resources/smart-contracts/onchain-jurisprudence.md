# Fully On-Chain Jurisprudence: Religious & Legal Logic Contracts

## Overview

This document outlines the architecture for moving complex religious inheritance logic (Sharia, Halacha, Hindu Law, Civil Law, etc.) directly onto the blockchain. Instead of relying on centralized backend calculations, "Jurisprudence Oracle Contracts" or "Logic Libraries" enable dynamic share calculation based on on-chain family data.

**Goal:** Ensure immutability and trustlessness for the *logic* itself, not just the execution. When family structure changes, shares automatically recalculate without contract redeployment.

## Architecture: The Logic Library Pattern

Instead of hardcoding percentages (e.g., "Son: 40%") into every user's contract, the system uses a modular architecture:

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                     User Contract (Vault)                    │
│  - Holds assets                                              │
│  - Stores family tree                                        │
│  - References logic library                                  │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ calls calculateDistribution()
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Jurisprudence Registry (Library)                │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │ IslamicSuccession│  │ JewishSuccession │                 │
│  │      .sol        │  │      .sol        │                 │
│  └──────────────────┘  └──────────────────┘                 │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │ HinduSuccession  │  │ CivilLawSuccession│                │
│  │      .sol        │  │      .sol        │                 │
│  └──────────────────┘  └──────────────────┘                 │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │CommonLawSuccession│ │ ChineseSuccession │                │
│  │      .sol        │  │      .sol        │                 │
│  └──────────────────┘  └──────────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### The Solver Pattern

A `view` function takes `(FamilyData, Assets)` and returns `(DistributionShares)`:

```solidity
function solve(
    FamilyMember[] calldata family,
    uint256 totalAssets,
    bytes calldata config
) external pure returns (Share[] memory shares);
```

## Contract Interfaces

### The Standard Jurisprudence Interface

All religious/legal logic contracts must adhere to this interface for pluggability:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IInheritanceLogic {
    
    /// @notice Represents a family member in the inheritance calculation
    struct FamilyMember {
        address id;              // Wallet address or identifier
        string relationship;     // "SON", "DAUGHTER", "WIFE", "HUSBAND", "FATHER", "MOTHER", etc.
        bool isAlive;           // Current status
        uint256 age;            // Age in years (for some systems)
        bytes metadata;         // Extra data: "Firstborn", "School:Hanafi", "Adopted", etc.
    }

    /// @notice Represents a calculated share for distribution
    struct Share {
        address heir;           // Recipient address
        uint256 basisPoints;    // Share in basis points (10000 = 100%)
        string relationship;    // For audit trail
    }

    /// @notice Configuration options for the calculation
    struct Config {
        string school;          // "HANAFI", "SHAFI", "MALIKI", "HANBALI" for Islamic
        string variant;         // "MITAKSHARA", "DAYABHAGA" for Hindu
        bool enableWasiyyah;    // Allow bequest in Islamic law
        uint256 wasiyyahLimit;  // Max bequest percentage (default 3333 = 33.33%)
        bytes extraConfig;      // Additional configuration data
    }

    /// @notice Calculate inheritance distribution
    /// @param family List of all potential heirs and their status
    /// @param totalAssets Total value to distribute (for rounding checks)
    /// @param config Configuration options (school, variant, etc.)
    /// @return shares Array of calculated shares
    function calculateDistribution(
        FamilyMember[] calldata family,
        uint256 totalAssets,
        Config calldata config
    ) external pure returns (Share[] memory shares);

    /// @notice Get the name of this inheritance system
    function systemName() external pure returns (string memory);

    /// @notice Get the version of this implementation
    function version() external pure returns (uint256);

    /// @notice Validate a family structure for this system
    function validateFamily(FamilyMember[] calldata family) external pure returns (bool valid, string memory error);
}
```

## Implementation Details by Legal System

### A. Islamic Law (Sharia / Fara'id)

**Complexity:** High (Fractions, 'Awl, Radd, Hajb blocking rules)

#### Fraction Library

Solidity doesn't handle decimals well. A `Fraction` library is essential:

```solidity
library FractionMath {
    struct Fraction {
        uint256 numerator;
        uint256 denominator;
    }
    
    function add(Fraction memory a, Fraction memory b) internal pure returns (Fraction memory) {
        uint256 lcm = (a.denominator * b.denominator) / gcd(a.denominator, b.denominator);
        return Fraction({
            numerator: (a.numerator * (lcm / a.denominator)) + (b.numerator * (lcm / b.denominator)),
            denominator: lcm
        });
    }
    
    function multiply(Fraction memory a, Fraction memory b) internal pure returns (Fraction memory) {
        return Fraction({
            numerator: a.numerator * b.numerator,
            denominator: a.denominator * b.denominator
        });
    }
    
    function reduce(Fraction memory f) internal pure returns (Fraction memory) {
        uint256 g = gcd(f.numerator, f.denominator);
        return Fraction({
            numerator: f.numerator / g,
            denominator: f.denominator / g
        });
    }
    
    function gcd(uint256 a, uint256 b) internal pure returns (uint256) {
        while (b != 0) {
            uint256 t = b;
            b = a % b;
            a = t;
        }
        return a;
    }
    
    function toBasisPoints(Fraction memory f, uint256 total) internal pure returns (uint256) {
        return (f.numerator * 10000) / f.denominator;
    }
}
```

#### Core Islamic Implementation

```solidity
contract IslamicSuccession is IInheritanceLogic {
    using FractionMath for FractionMath.Fraction;
    
    // Fixed shares (Fara'id)
    uint256 constant HALF = 5000;           // 1/2
    uint256 constant QUARTER = 2500;         // 1/4
    uint256 constant EIGHTH = 1250;          // 1/8
    uint256 constant TWO_THIRDS = 6666;      // 2/3
    uint256 constant ONE_THIRD = 3333;       // 1/3
    uint256 constant ONE_SIXTH = 1666;       // 1/6
    
    function calculateDistribution(
        FamilyMember[] calldata family,
        uint256 totalAssets,
        Config calldata config
    ) external pure override returns (Share[] memory) {
        // Step 1: Identify heirs by category
        Heirs memory heirs = categorizeHeirs(family);
        
        // Step 2: Apply Hajb (blocking) rules
        heirs = applyHajb(heirs);
        
        // Step 3: Calculate fixed shares
        Share[] memory fixedShares = calculateFixedShares(heirs, config);
        
        // Step 4: Calculate residuary shares (Asaba)
        Share[] memory residuaryShares = calculateAsaba(heirs, fixedShares);
        
        // Step 5: Apply 'Awl if total > 100%
        Share[] memory adjusted = applyAwl(fixedShares, residuaryShares);
        
        // Step 6: Apply Radd if total < 100% (return to fixed heirs)
        adjusted = applyRadd(adjusted, heirs);
        
        return adjusted;
    }
    
    function applyHajb(Heirs memory heirs) internal pure returns (Heirs memory) {
        // Full brothers blocked by son or father
        if (heirs.sonCount > 0 || heirs.hasFather) {
            heirs.fullBrotherCount = 0;
        }
        
        // Paternal brothers blocked by son, father, or full brother
        if (heirs.sonCount > 0 || heirs.hasFather || heirs.fullBrotherCount > 0) {
            heirs.paternalBrotherCount = 0;
        }
        
        // Grandmother blocked by mother
        if (heirs.hasMother) {
            heirs.hasGrandmother = false;
        }
        
        return heirs;
    }
    
    function applyAwl(
        Share[] memory fixed,
        Share[] memory residuary
    ) internal pure returns (Share[] memory) {
        uint256 totalBasisPoints = sumShares(fixed) + sumShares(residuary);
        
        if (totalBasisPoints <= 10000) {
            return mergeShares(fixed, residuary);
        }
        
        // 'Awl: Proportionally reduce all shares
        Share[] memory merged = mergeShares(fixed, residuary);
        for (uint i = 0; i < merged.length; i++) {
            merged[i].basisPoints = (merged[i].basisPoints * 10000) / totalBasisPoints;
        }
        
        return merged;
    }
    
    function systemName() external pure override returns (string memory) {
        return "Islamic Succession (Fara'id)";
    }
    
    function version() external pure override returns (uint256) {
        return 1;
    }
}
```

#### Madhab Variations

Different schools have different rules:

| School | Key Differences |
|--------|-----------------|
| Hanafi | Grandfather shares with brothers; distant kindred inherit |
| Shafi'i | Grandfather excludes brothers; no distant kindred |
| Maliki | Similar to Shafi'i with minor variations |
| Hanbali | Grandfather competes with brothers for residue |
| Ja'fari (Shia) | Different blocking rules; uterine relatives included |

### B. Jewish Law (Halacha)

**Complexity:** Medium (Gender preference, Firstborn double portion)

```solidity
contract JewishSuccession is IInheritanceLogic {
    
    function calculateDistribution(
        FamilyMember[] calldata family,
        uint256 totalAssets,
        Config calldata config
    ) external pure override returns (Share[] memory) {
        // Filter for males (traditional Halacha)
        FamilyMember[] memory maleHeirs = filterMales(family);
        
        // Identify firstborn son
        address firstborn = findFirstborn(maleHeirs);
        
        // Calculate shares
        uint256 totalParts = maleHeirs.length;
        if (firstborn != address(0)) {
            totalParts += 1; // Firstborn gets double
        }
        
        Share[] memory shares = new Share[](maleHeirs.length);
        for (uint i = 0; i < maleHeirs.length; i++) {
            uint256 parts = 1;
            if (maleHeirs[i].id == firstborn) {
                parts = 2; // Bechor double portion
            }
            shares[i] = Share({
                heir: maleHeirs[i].id,
                basisPoints: (parts * 10000) / totalParts,
                relationship: maleHeirs[i].relationship
            });
        }
        
        // Check for Shtar Chatzi Zachar (daughter share mechanism)
        if (config.extraConfig.length > 0 && hasShtatChatziZachar(config.extraConfig)) {
            shares = applyDaughterShare(shares, family);
        }
        
        return shares;
    }
    
    function applyDaughterShare(
        Share[] memory maleShares,
        FamilyMember[] calldata family
    ) internal pure returns (Share[] memory) {
        // Shtar Chatzi Zachar: Treat daughters as creditors
        // They receive half of what a son would receive
        FamilyMember[] memory daughters = filterDaughters(family);
        
        if (daughters.length == 0) return maleShares;
        
        uint256 sonShare = maleShares[0].basisPoints;
        uint256 daughterShare = sonShare / 2;
        uint256 totalDaughterClaim = daughterShare * daughters.length;
        
        // Reduce male shares proportionally
        uint256 remainingForMales = 10000 - totalDaughterClaim;
        
        Share[] memory allShares = new Share[](maleShares.length + daughters.length);
        
        for (uint i = 0; i < maleShares.length; i++) {
            allShares[i] = Share({
                heir: maleShares[i].heir,
                basisPoints: (maleShares[i].basisPoints * remainingForMales) / 10000,
                relationship: maleShares[i].relationship
            });
        }
        
        for (uint i = 0; i < daughters.length; i++) {
            allShares[maleShares.length + i] = Share({
                heir: daughters[i].id,
                basisPoints: daughterShare,
                relationship: "DAUGHTER"
            });
        }
        
        return allShares;
    }
    
    function systemName() external pure override returns (string memory) {
        return "Jewish Succession (Halacha)";
    }
}
```

### C. Hindu Law (HSA 1956 / 2005 Amendment)

**Complexity:** High (Class I, Class II, Agnates, Cognates)

```solidity
contract HinduSuccession is IInheritanceLogic {
    
    // Class I heirs (equal shares)
    string[] CLASS_I = ["SON", "DAUGHTER", "WIDOW", "MOTHER", 
                        "SON_OF_PREDECEASED_SON", "DAUGHTER_OF_PREDECEASED_SON",
                        "SON_OF_PREDECEASED_DAUGHTER", "DAUGHTER_OF_PREDECEASED_DAUGHTER",
                        "WIDOW_OF_PREDECEASED_SON"];
    
    function calculateDistribution(
        FamilyMember[] calldata family,
        uint256 totalAssets,
        Config calldata config
    ) external pure override returns (Share[] memory) {
        // Step 1: Find Class I heirs
        FamilyMember[] memory classI = filterByClass(family, CLASS_I);
        
        if (classI.length > 0) {
            // Equal distribution among Class I heirs
            return distributeEqually(classI);
        }
        
        // Step 2: Fallback to Class II
        FamilyMember[] memory classII = findClassII(family);
        if (classII.length > 0) {
            return distributeClassII(classII);
        }
        
        // Step 3: Agnates (male line)
        FamilyMember[] memory agnates = findAgnates(family, 3); // Max depth 3
        if (agnates.length > 0) {
            return distributeEqually(agnates);
        }
        
        // Step 4: Cognates (female line)
        FamilyMember[] memory cognates = findCognates(family, 3);
        return distributeEqually(cognates);
    }
    
    function distributeEqually(FamilyMember[] memory heirs) internal pure returns (Share[] memory) {
        Share[] memory shares = new Share[](heirs.length);
        uint256 shareEach = 10000 / heirs.length;
        
        for (uint i = 0; i < heirs.length; i++) {
            shares[i] = Share({
                heir: heirs[i].id,
                basisPoints: shareEach,
                relationship: heirs[i].relationship
            });
        }
        
        return shares;
    }
    
    function systemName() external pure override returns (string memory) {
        return "Hindu Succession (HSA 1956/2005)";
    }
}
```

### D. Civil Law (Forced Heirship)

**Complexity:** Medium (Reserved portion, disposable quota)

```solidity
contract CivilLawSuccession is IInheritanceLogic {
    
    // French-style legitime percentages
    uint256 constant ONE_CHILD_RESERVE = 5000;    // 50%
    uint256 constant TWO_CHILDREN_RESERVE = 6666;  // 66.67%
    uint256 constant THREE_PLUS_RESERVE = 7500;    // 75%
    
    function calculateDistribution(
        FamilyMember[] calldata family,
        uint256 totalAssets,
        Config calldata config
    ) external pure override returns (Share[] memory) {
        // Count forced heirs
        uint256 childCount = countRelationship(family, "CHILD");
        uint256 spouseCount = countRelationship(family, "SPOUSE");
        
        // Calculate reserved portion
        uint256 reservedPortion = calculateReserve(childCount, config);
        uint256 disposableQuota = 10000 - reservedPortion;
        
        // Distribute reserved portion equally among forced heirs
        FamilyMember[] memory children = filterByRelationship(family, "CHILD");
        FamilyMember[] memory spouse = filterByRelationship(family, "SPOUSE");
        
        uint256 forcedHeirCount = childCount + spouseCount;
        Share[] memory shares = new Share[](forcedHeirCount);
        
        uint256 idx = 0;
        uint256 childShare = reservedPortion / childCount;
        
        for (uint i = 0; i < children.length; i++) {
            shares[idx++] = Share({
                heir: children[i].id,
                basisPoints: childShare,
                relationship: "CHILD"
            });
        }
        
        // Spouse gets usufruct or portion based on jurisdiction
        if (spouse.length > 0) {
            shares[idx++] = Share({
                heir: spouse[0].id,
                basisPoints: getSpouseShare(config, childCount),
                relationship: "SPOUSE"
            });
        }
        
        return shares;
    }
    
    function calculateReserve(uint256 childCount, Config calldata config) internal pure returns (uint256) {
        // French system
        if (keccak256(bytes(config.variant)) == keccak256("FRENCH")) {
            if (childCount == 1) return ONE_CHILD_RESERVE;
            if (childCount == 2) return TWO_CHILDREN_RESERVE;
            if (childCount >= 3) return THREE_PLUS_RESERVE;
        }
        
        // German system (Pflichtteil = half of intestate share)
        if (keccak256(bytes(config.variant)) == keccak256("GERMAN")) {
            uint256 intestateShare = 10000 / (childCount + 1); // +1 for spouse
            return intestateShare / 2 * childCount;
        }
        
        // Default to French
        if (childCount >= 3) return THREE_PLUS_RESERVE;
        if (childCount == 2) return TWO_CHILDREN_RESERVE;
        if (childCount == 1) return ONE_CHILD_RESERVE;
        return 0;
    }
    
    function systemName() external pure override returns (string memory) {
        return "Civil Law Succession (Forced Heirship)";
    }
}
```

## Data Storage & Gas Optimization

### The Problem

Storing a full family tree on-chain is expensive:
- Each storage slot: 20,000 gas (first write)
- A family of 10: ~200,000+ gas just for storage

### Optimization Strategies

#### 1. Store IDs Only

```solidity
// Pack member data into single uint256 using bitmasks
struct PackedMember {
    // Bits 0-159: address (160 bits)
    // Bits 160-167: relationship code (8 bits)
    // Bits 168-175: age (8 bits)
    // Bits 176-183: flags (8 bits - isAlive, isFirstborn, etc.)
    // Bits 184-255: reserved
    uint256 data;
}

function packMember(address id, uint8 relationship, uint8 age, uint8 flags) internal pure returns (uint256) {
    return uint256(uint160(id)) | 
           (uint256(relationship) << 160) |
           (uint256(age) << 168) |
           (uint256(flags) << 176);
}
```

#### 2. Calldata Calculation

Logic contracts should be `pure` or `view`. Pass family data in `calldata` during the claim transaction:

```solidity
contract InheritanceVault {
    IInheritanceLogic public logic;
    bytes32 public familyTreeHash; // Only store hash, not full tree
    
    function claim(
        FamilyMember[] calldata family,
        bytes32[] calldata merkleProof
    ) external {
        // Verify family tree matches stored hash
        require(verifyFamilyTree(family, merkleProof), "Invalid family tree");
        
        // Calculate shares dynamically
        Share[] memory shares = logic.calculateDistribution(
            family,
            address(this).balance,
            getConfig()
        );
        
        // Execute distribution
        for (uint i = 0; i < shares.length; i++) {
            payable(shares[i].heir).transfer(
                address(this).balance * shares[i].basisPoints / 10000
            );
        }
    }
}
```

#### 3. Merkle Tree Storage

Store only the Merkle root of the family tree:

```solidity
bytes32 public familyMerkleRoot;

function updateFamily(bytes32 newRoot, bytes calldata proof) external onlyOwner {
    // Verify transition is valid (only additions, no removals except death)
    require(verifyTransition(familyMerkleRoot, newRoot, proof), "Invalid update");
    familyMerkleRoot = newRoot;
}

function verifyMember(
    FamilyMember calldata member,
    bytes32[] calldata proof
) public view returns (bool) {
    bytes32 leaf = keccak256(abi.encode(member));
    return MerkleProof.verify(proof, familyMerkleRoot, leaf);
}
```

## Roadmap to Full Decentralization

### Phase 1: The Hybrid (Current State)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│  JavaScript  │────▶│ Smart Contract│
│              │     │  Calculator  │     │  (Execution)  │
└──────────────┘     └──────────────┘     └──────────────┘

Trust: Backend calculates correctly once
Risk: Backend can be compromised or have bugs
```

### Phase 2: On-Chain Verifier

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  JavaScript  │────▶│   On-Chain   │────▶│ Smart Contract│
│  Calculator  │     │   Verifier   │     │  (Execution)  │
└──────────────┘     └──────────────┘     └──────────────┘

Trust: "Trust but verify"
The on-chain verifier checks: "Did wife get >= 12.5%?"
```

```solidity
contract InheritanceVerifier {
    function verifyIslamicDistribution(
        FamilyMember[] calldata family,
        Share[] calldata proposedShares
    ) external pure returns (bool) {
        // Check minimum wife share
        uint256 wifeShare = getShareFor(proposedShares, "WIFE");
        bool hasChildren = hasRelationship(family, "SON") || hasRelationship(family, "DAUGHTER");
        
        if (hasChildren) {
            require(wifeShare >= 1250, "Wife must get at least 1/8"); // 12.5%
        } else {
            require(wifeShare >= 2500, "Wife must get at least 1/4"); // 25%
        }
        
        // Check total = 100%
        require(sumShares(proposedShares) == 10000, "Shares must total 100%");
        
        return true;
    }
}
```

### Phase 3: Fully On-Chain Logic

```
┌──────────────┐     ┌──────────────┐
│  User Vault  │────▶│ Logic Library│
│              │◀────│ (On-Chain)   │
└──────────────┘     └──────────────┘

Trust: "Code is Law"
Dynamic: New family members automatically affect shares
No redeployment needed
```

## Challenges & Mitigations

### 1. Gas Costs

**Problem:** Complex loops (finding closest Agnate) can exceed block gas limit.

**Solutions:**
- Deploy on L2s (Arbitrum, Optimism, Base) where gas is 10-100x cheaper
- Use Solana for complex calculations (parallel execution)
- Implement depth limits for recursive searches

```solidity
function findAgnates(
    FamilyMember[] calldata family,
    uint256 maxDepth // Limit recursion
) internal pure returns (FamilyMember[] memory) {
    require(maxDepth <= 5, "Max depth exceeded"); // Gas protection
    // ... implementation
}
```

### 2. Religious Nuance (Madhab Differences)

**Problem:** Different schools have different opinions.

**Solution:** Accept `config` parameter for school selection:

```solidity
function calculateDistribution(
    FamilyMember[] calldata family,
    uint256 totalAssets,
    Config calldata config // config.school = "HANAFI" | "SHAFI" | etc.
) external pure returns (Share[] memory);
```

### 3. Privacy Concerns

**Problem:** Storing "Relationship: Second Wife" or "Adopted" on public blockchain is sensitive.

**Solution:** Zero-Knowledge Proofs (ZK-SNARKs):

```
Off-chain:
1. User generates proof that "Given this hidden family tree, these shares are correct"
2. Proof is generated using ZK circuit

On-chain:
1. Contract verifies the ZK proof
2. Executes distribution without seeing raw family data
```

```solidity
interface IZKInheritance {
    function verifyAndDistribute(
        bytes calldata proof,
        bytes32 familyTreeCommitment,
        Share[] calldata shares
    ) external returns (bool);
}
```

## Registry Architecture

### Jurisprudence Registry Contract

```solidity
contract JurisprudenceRegistry {
    mapping(bytes32 => address) public logicContracts;
    
    bytes32 constant ISLAMIC_HANAFI = keccak256("ISLAMIC_HANAFI");
    bytes32 constant ISLAMIC_SHAFI = keccak256("ISLAMIC_SHAFI");
    bytes32 constant JEWISH_ORTHODOX = keccak256("JEWISH_ORTHODOX");
    bytes32 constant HINDU_HSA = keccak256("HINDU_HSA");
    bytes32 constant CIVIL_FRENCH = keccak256("CIVIL_FRENCH");
    bytes32 constant CIVIL_GERMAN = keccak256("CIVIL_GERMAN");
    bytes32 constant COMMON_LAW = keccak256("COMMON_LAW");
    
    function registerLogic(bytes32 systemId, address implementation) external onlyGovernance {
        require(IInheritanceLogic(implementation).version() > 0, "Invalid implementation");
        logicContracts[systemId] = implementation;
        emit LogicRegistered(systemId, implementation);
    }
    
    function getLogic(bytes32 systemId) external view returns (IInheritanceLogic) {
        address impl = logicContracts[systemId];
        require(impl != address(0), "System not registered");
        return IInheritanceLogic(impl);
    }
}
```

## Development Roadmap

### Immediate Next Steps

1. **Develop `FractionMath.sol`** - Precise inheritance division library
2. **Draft `IslamicSuccession.sol`** - First prototype (most mathematically rigid)
3. **Deploy to testnet** - Benchmark gas usage
4. **Audit fraction math** - Critical for correctness

### Medium Term

5. **Implement remaining systems** - Jewish, Hindu, Civil Law, Common Law
6. **Build ZK circuits** - Privacy-preserving family tree proofs
7. **L2 deployment** - Arbitrum, Optimism for cost efficiency

### Long Term

8. **DAO governance** - Community-governed rule updates
9. **Cross-chain** - Same logic across EVM, Solana, TON
10. **Formal verification** - Mathematical proof of correctness
