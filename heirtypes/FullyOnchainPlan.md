# Fully On-Chain Inheritance Logic - Implementation Plan

## Overview
This document outlines the roadmap and architecture for moving the complex religious inheritance logic (Sharia, Halacha, Hindu Law, etc.) from the centralized backend generator directly onto the blockchain.

**Goal:** Create a suite of "Jurisprudence Oracle Contracts" or "Logic Libraries" that allow an inheritance contract to dynamically calculate shares based on on-chain family data, ensuring immutability and trustlessness for the *logic* itself, not just the execution.

---

## 1. Architecture: The "Logic Library" Pattern

Instead of hardcoding percentages (e.g., "Son: 40%") into every user's contract, the user's contract will store the **Family Tree** and reference a **Rules Contract**.

### Components:
1.  **User Contract (The Vault)**: Holds assets and a list of family members (Heirs).
2.  **Jurisprudence Registry (The Library)**: A set of deployed, immutable contracts containing the math for each legal system.
    *   `IslamicSuccession.sol`
    *   `JewishSuccession.sol`
    *   `HinduSuccession.sol`
3.  **The Solver**: A view function that takes `(FamilyData, Assets)` and returns `(DistributionShares)`.

---

## 2. Contract Interfaces

### The Standard Jurisprudence Interface
All religious logic contracts must adhere to a standard interface to be pluggable.

```solidity
interface IInheritanceLogic {
    struct FamilyMember {
        address id;
        string relationship; // "SON", "WIFE", "FATHER"
        bool isAlive;
        uint256 age;
        bytes metadata; // Extra data (e.g., "Firstborn", "School:Hanafi")
    }

    struct Share {
        address heir;
        uint256 basisPoints; // 10000 = 100%
    }

    /**
     * @notice Calculates distribution shares based on family structure
     * @param family List of all potential heirs and their status
     * @param totalAssets Total value to distribute (for rounding checks)
     * @return shares Array of calculated shares
     */
    function calculateDistribution(
        FamilyMember[] calldata family, 
        uint256 totalAssets
    ) external pure returns (Share[] memory);
}
```

---

## 3. Implementation Details by Type

### A. Islamic Law (Sharia / Fara'id)
**Complexity:** High (Fractions, 'Awl, Radd, Hajb)
**On-Chain Logic:**
*   **Fraction Library**: Solidity doesn't do decimals well. We need a `Fraction { numerator, denominator }` struct library to handle `1/8 + 2/3` type math precisely.
*   **Hajb (Blocking) Engine**: A series of `if/else` checks. "If Son exists, Brother share = 0".
*   **'Awl (Reduction)**: Sum all fractions. If Sum > 1, reduce all proportionally.

### B. Jewish Law (Halacha)
**Complexity:** Medium (Gender preference, Firstborn double portion)
**On-Chain Logic:**
*   **Filter**: Filter family list for Males.
*   **Sort**: Identify "Firstborn Male".
*   **Shtar Chatzi Zachar**: If enabled in `metadata`, run the alternative algorithm to give daughters a share (e.g., "Treat as creditor").

### C. Hindu Law (HSA 1956 / 2005)
**Complexity:** High (Class I, Class II, Agnates, Cognates)
**On-Chain Logic:**
*   **Class Check**: Iterate Class I list. If any exist, distribute equal shares (simple).
*   **Fallback**: If Class I count == 0, load Class II rules (Father -> Siblings -> etc.).
*   **Recursion**: Searching deep for Agnates/Cognates might hit Gas Limits. *Mitigation: Limit recursion depth.*

---

## 4. Data Storage & Gas Optimization

Storing a full family tree on-chain is expensive.

**Optimization Strategy:**
1.  **Ids Only**: Store `mapping(address => MemberData)` where `MemberData` is packed into a single `uint256` slot if possible (using bitmasking for relationships).
2.  **Calldata Calculation**: The logic contracts should be `pure` or `view`. We pass the family data in `calldata` during the Claim transaction. The User contract doesn't need to *store* the logic, just *call* it.

---

## 5. Roadmap to Full Decentralization

### Phase 1: The "Hybrid" (Current)
*   **Logic**: Off-chain (JavaScript).
*   **Execution**: On-chain.
*   **Trust**: Trust the Generator to calculate correctly once.

### Phase 2: On-Chain Verifier
*   **Logic**: Off-chain (JavaScript) produces the breakdown.
*   **Verification**: A simplified On-Chain contract *verifies* the input against basic rules (e.g., "Check: Did Wife get < 12.5%?").
*   **Trust**: Trust but verify.

### Phase 3: Fully On-Chain Logic
*   **Logic**: All math moved to `ShariaMath.sol`, etc.
*   **Execution**: Dynamic. If a new son is registered in the contract, the *next* claim automatically adjusts shares without redeploying.
*   **Trust**: Code is Law.

---

## 6. Challenges & Risks

1.  **Gas Costs**: Complex loops (like finding the closest Agnate in Hindu law) can exceed the block gas limit.
    *   *Solution*: L2s (Arbitrum/Optimism) or Solana are essential.
2.  **Nuance**: Religious law often has "Difference of Opinion" (Madhabs).
    *   *Solution*: The Logic Contract must accept a `config` param (e.g., `Madhab.HANAFI`).
3.  **Privacy**: Storing "Relationship: Second Wife" or "Adopted" on a public ledger is sensitive.
    *   *Solution*: Zero-Knowledge Proofs (ZK-SNARKs). The user generates a proof off-chain that "Given this hidden family tree, these shares are correct," and the contract verifies the proof.

## 7. Next Steps for Development

1.  Develop `FractionMath.sol` for precise inheritance division.
2.  Draft `IslamicSuccession.sol` as the first prototype (most mathematically rigid).
3.  Deploy to testnet and benchmark Gas usage.

