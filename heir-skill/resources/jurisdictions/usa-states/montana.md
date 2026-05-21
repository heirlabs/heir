# Montana Inheritance Laws - Comprehensive Guide

## Overview

Montana operates under the Montana Uniform Probate Code, creating a modern inheritance system that balances the state's mining heritage, ranching traditions, and vast landscapes with contemporary estate planning needs. The Montana framework emphasizes protection of large estates, resource industry asset management, and accommodation of the state's unique geographic and economic challenges while maintaining family-centered values and frontier independence.

## Legal Framework Structure

### Primary Legislation
**Montana Code Annotated (M.C.A.):**
- Title 72: Estates, Trusts, and Fiduciary Relationships
- Chapter 1: General Provisions
- Chapter 2: Intestate Succession and Wills
- Chapter 3: Probate of Wills and Administration

**Montana Uniform Trust Code:**
- Title 72, Chapter 38: Trusts
- Mining and energy asset trusts
- Ranch and agricultural preservation trusts
- Conservation easement coordination

### Constitutional Foundation
**Montana Constitution Integration:**
- Article II: Declaration of Rights
- Due process and equal protection
- Property rights preservation
- Environmental protection mandates

## Spousal Protection System

### Elective Share
**Comprehensive Protection:**
- Augmented estate elective share system
- Sliding scale based on marriage length
- Maximum 50% after 15 years of marriage
- Protection against lifetime transfers

#### Elective Share Calculation
```solidity
contract MontanaSpousalProtection {
    struct MontanaEstate {
        address deceased;
        address spouse;
        uint256 probateEstate;
        uint256 nonprobateTransfers;
        uint256 lifetimeGifts;
        uint256 jointProperty;
        uint256 marriageLength;
        bool hasValidWaiver;
        uint256 miningAssets;
        uint256 ranchAssets;
        uint256 energyAssets;
    }
    
    function calculateElectiveShare(
        MontanaEstate memory estate
    ) public pure returns (
        uint256 augmentedEstate,
        uint256 electiveShareAmount,
        uint256 homesteadAllowance,
        bool qualifiesForElection
    ) {
        qualifiesForElection = estate.spouse != address(0) && 
                              estate.marriageLength >= 1;
        
        if (!qualifiesForElection || estate.hasValidWaiver) {
            return (0, 0, 0, false);
        }
        
        // Calculate augmented estate including resource assets
        augmentedEstate = estate.probateEstate + 
                         estate.nonprobateTransfers + 
                         estate.lifetimeGifts + 
                         estate.jointProperty +
                         estate.miningAssets +
                         estate.ranchAssets +
                         estate.energyAssets;
        
        // Calculate elective share based on marriage length
        uint256 electivePercentage = calculateElectivePercentage(estate.marriageLength);
        electiveShareAmount = (augmentedEstate * electivePercentage) / 100;
        
        // Homestead allowance (higher in Montana due to property values)
        homesteadAllowance = calculateHomesteadAllowance(
            estate.ranchAssets > 0,
            estate.miningAssets > 0
        );
        
        return (
            augmentedEstate, 
            electiveShareAmount, 
            homesteadAllowance, 
            true
        );
    }
    
    function calculateElectivePercentage(
        uint256 marriageLength
    ) internal pure returns (uint256 percentage) {
        if (marriageLength < 1) {
            percentage = 0;
        } else if (marriageLength < 2) {
            percentage = 3; // 3% for 1 year
        } else if (marriageLength < 5) {
            percentage = 6 + ((marriageLength - 2) * 3); // 6% + 3% per year
        } else if (marriageLength < 10) {
            percentage = 15 + ((marriageLength - 5) * 4); // 15% + 4% per year
        } else if (marriageLength < 15) {
            percentage = 35 + ((marriageLength - 10) * 3); // 35% + 3% per year
        } else {
            percentage = 50; // Maximum 50% after 15 years
        }
        
        return percentage;
    }
    
    function calculateHomesteadAllowance(
        bool hasRanchAssets,
        bool hasMiningAssets
    ) internal pure returns (uint256 allowance) {
        allowance = 25000; // Base homestead allowance
        
        if (hasRanchAssets) {
            allowance += 15000; // Ranch homestead additional
        }
        
        if (hasMiningAssets) {
            allowance += 10000; // Mining property additional
        }
        
        return allowance;
    }
}
```

### Family Allowance
**Immediate Support:**
- Family allowance for reasonable support during administration
- Enhanced allowance for ranch and mining families
- Priority over creditors and beneficiaries
- Court determines amount based on family lifestyle

### Exempt Property
**Property Protection:**
- Personal property exemption up to $20,000
- Additional exemptions for ranch equipment and vehicles
- Mining equipment and tools protection
- Household goods and furnishings

## Intestate Succession Rules

### Surviving Spouse Distribution

#### With Issue
- Spouse: 50% if all children are joint
- Spouse: 25% if deceased has children from prior relationship
- Issue: Remaining divided per stirpes

#### Without Issue, With Parents
- Spouse: $200,000 plus 75% of remainder
- Parents: 25% of remainder equally

#### Spouse Alone
- Spouse: 100% of estate

```solidity
contract MontanaIntestateSuccession {
    function calculateIntestateShares(
        uint256 estateValue,
        bool hasSpouse,
        uint256 numberOfChildren,
        bool hasStepChildren,
        bool hasParents
    ) public pure returns (uint256[] memory shares) {
        if (hasSpouse) {
            if (numberOfChildren > 0) {
                if (hasStepChildren) {
                    // Spouse gets 25% if step-children exist
                    shares = new uint256[](numberOfChildren + 1);
                    shares[0] = (estateValue * 25) / 100; // Spouse
                    
                    uint256 childrenShare = estateValue - shares[0];
                    uint256 perChild = childrenShare / numberOfChildren;
                    
                    for (uint256 i = 1; i <= numberOfChildren; i++) {
                        shares[i] = perChild;
                    }
                } else {
                    // Spouse gets 50% if all children are joint
                    shares = new uint256[](numberOfChildren + 1);
                    shares[0] = (estateValue * 50) / 100; // Spouse
                    
                    uint256 childrenShare = estateValue - shares[0];
                    uint256 perChild = childrenShare / numberOfChildren;
                    
                    for (uint256 i = 1; i <= numberOfChildren; i++) {
                        shares[i] = perChild;
                    }
                }
            } else if (hasParents) {
                // Spouse gets $200,000 plus 75% of remainder
                uint256 spouseBase = estateValue >= 200000 ? 200000 : estateValue;
                uint256 remainder = estateValue > 200000 ? estateValue - 200000 : 0;
                uint256 spouseAdditional = (remainder * 75) / 100;
                
                shares = new uint256[](3);
                shares[0] = spouseBase + spouseAdditional; // Spouse total
                shares[1] = (remainder - spouseAdditional) / 2; // Parent 1
                shares[2] = (remainder - spouseAdditional) / 2; // Parent 2
            } else {
                // Spouse gets everything
                shares = new uint256[](1);
                shares[0] = estateValue;
            }
        } else {
            // No spouse - standard per stirpes distribution
            shares = calculateNoSpouseDistribution(
                estateValue,
                numberOfChildren,
                hasParents
            );
        }
        
        return shares;
    }
}
```

### Per Stirpes Representation
**Issue Distribution:**
- Descendants inherit per stirpes (by representation)
- Adopted children have full inheritance rights
- Posthumous children inherit if born within 280 days
- Half-blood relatives inherit equally

### Extended Family Succession
**Without Spouse and Issue:**
1. Parents equally, or surviving parent
2. Siblings and their descendants per stirpes
3. Grandparents equally, or survivor
4. Aunts, uncles, and their descendants per stirpes
5. Next of kin by degree of relationship
6. State of Montana (escheat)

## Mining, Ranching, and Energy Considerations

### Mining Asset Succession
**Resource Industry Heritage:**
- Mining claims and mineral rights transfer
- Equipment and machinery succession
- Environmental liability considerations
- Reclamation bond coordination

### Ranch and Agricultural Planning
**Large Estate Management:**
- Ranch land preservation and succession
- Livestock and equipment transfer
- Water rights coordination
- Conservation easement planning

### Energy Industry Assets
**Modern Resource Development:**
- Oil and gas lease inheritance
- Wind and solar energy projects
- Utility easements and rights-of-way
- Royalty and lease payment distribution

```solidity
contract MontanaResourceSuccession {
    struct ResourceEstate {
        address owner;
        uint256 miningClaims;
        uint256 mineralRights;
        uint256 ranchLand;
        uint256 livestockValue;
        uint256 energyAssets;
        uint256 waterRights;
        bool hasEnvironmentalLiability;
        bool qualifiesForAgExemption;
        address[] familySuccessors;
        address[] businessPartners;
        bool hasSuccessionPlan;
    }
    
    function calculateResourceDistribution(
        ResourceEstate memory estate,
        uint256 totalEstate
    ) public pure returns (
        uint256 miningValue,
        uint256 ranchValue,
        uint256 energyValue,
        uint256[] memory familyShares,
        uint256[] memory businessShares,
        uint256 environmentalReserve
    ) {
        miningValue = estate.miningClaims + estate.mineralRights;
        ranchValue = estate.ranchLand + estate.livestockValue + estate.waterRights;
        energyValue = estate.energyAssets;
        
        // Calculate environmental reserve if liability exists
        if (estate.hasEnvironmentalLiability) {
            environmentalReserve = calculateEnvironmentalReserve(
                miningValue,
                estate.hasEnvironmentalLiability
            );
        }
        
        // Distribute based on succession plan and expertise
        if (estate.hasSuccessionPlan) {
            familyShares = distributeToFamily(
                totalEstate - environmentalReserve,
                estate.familySuccessors.length
            );
            
            if (estate.businessPartners.length > 0) {
                businessShares = distributeToPartners(
                    (totalEstate * 30) / 100, // 30% to business partners
                    estate.businessPartners.length
                );
            }
        } else {
            // Equal family distribution
            familyShares = new uint256[](estate.familySuccessors.length);
            uint256 perFamily = (totalEstate - environmentalReserve) / estate.familySuccessors.length;
            
            for (uint256 i = 0; i < estate.familySuccessors.length; i++) {
                familyShares[i] = perFamily;
            }
        }
        
        return (
            miningValue,
            ranchValue,
            energyValue,
            familyShares,
            businessShares,
            environmentalReserve
        );
    }
    
    function calculateEnvironmentalReserve(
        uint256 miningValue,
        bool hasLiability
    ) internal pure returns (uint256 reserve) {
        if (hasLiability) {
            // Reserve 15-25% of mining value for environmental costs
            reserve = (miningValue * 20) / 100;
        } else {
            reserve = 0;
        }
        
        return reserve;
    }
}
```

## Will Requirements and Execution

### Formal Will Requirements
**M.C.A. § 72-2-522:**
- Written instrument
- Signed by testator or at testator's direction
- Attested by two competent witnesses
- Witnesses sign in testator's presence
- Testator age 18+

### Holographic Wills
**Full Recognition:**
- Material portions in testator's handwriting
- Signed by testator
- Intent clearly expressed
- No witness requirement for handwritten portions

### Self-Proving Wills
**Probate Streamlining:**
- Notarized acknowledgment by testator and witnesses
- Prima facie evidence of due execution
- Eliminates witness testimony requirement
- Standard practice in Montana

```solidity
contract MontanaWillValidation {
    struct MontanaWill {
        address testator;
        uint256 creationDate;
        bool isWritten;
        bool testatorSigned;
        uint256 witnessCount;
        bool witnessesCompetent;
        bool witnessesPresent;
        bool isSelfProving;
        bool isHolographic;
        bool materialPortionsHandwritten;
        uint256 testatorAge;
        bool mentalCapacity;
        bool addressesResourceAssets;
    }
    
    function validateMontanaWill(
        MontanaWill memory will
    ) public pure returns (bool isValid, string[] memory issues) {
        string[] memory problems = new string[](7);
        uint256 issueCount = 0;
        
        if (!will.isWritten) {
            problems[issueCount] = "Will must be written";
            issueCount++;
        }
        
        if (will.testatorAge < 18) {
            problems[issueCount] = "Testator must be 18+ years old";
            issueCount++;
        }
        
        if (!will.mentalCapacity) {
            problems[issueCount] = "Testator must have mental capacity";
            issueCount++;
        }
        
        if (!will.testatorSigned) {
            problems[issueCount] = "Testator must sign the will";
            issueCount++;
        }
        
        if (will.isHolographic) {
            if (!will.materialPortionsHandwritten) {
                problems[issueCount] = "Material portions must be handwritten";
                issueCount++;
            }
        } else {
            // Formal will requirements
            if (will.witnessCount < 2) {
                problems[issueCount] = "Two competent witnesses required";
                issueCount++;
            }
            
            if (!will.witnessesPresent || !will.witnessesCompetent) {
                problems[issueCount] = "Witnesses must be competent and present";
                issueCount++;
            }
        }
        
        return (issueCount == 0, problems);
    }
}
```

## Probate Administration

### Montana District Court System
**District Court Jurisdiction:**
- District courts handle probate matters
- Elected district judges
- Specialized probate clerks
- Statewide practice standards

### Types of Administration

#### Supervised Administration
**Court Oversight:**
- Full court supervision
- Personal representative with bond
- Inventory within 90 days
- Regular court accountings

#### Unsupervised Administration
**Independent Process:**
- Minimal court supervision
- Personal representative acts independently
- Annual informational returns
- Streamlined for most estates

#### Small Estate Procedures
**Simplified Process:**
- Estates under $50,000
- Collection by affidavit
- No formal probate required
- 30-day waiting period

#### Universal Succession
**Direct Transfer:**
- Immediate transfer to universal successors
- No administration required
- Limited circumstances
- Court determination if contested

## Conservation and Environmental Considerations

### Conservation Easements
**Land Preservation:**
- Conservation easement coordination
- Tax benefit preservation
- Multi-generational conservation planning
- Environmental stewardship

### Environmental Liability
**Resource Industry Responsibility:**
- Mining reclamation obligations
- Environmental cleanup coordination
- Liability assessment and planning
- Insurance and bonding considerations

### Water Rights
**Resource Management:**
- Water rights transfer and succession
- Irrigation system coordination
- Municipal and agricultural priorities
- Interstate compact compliance

## Professional Framework

### State Bar of Montana
**Attorney Standards:**
- Montana Supreme Court regulation
- Natural resources and estate planning sections
- Mining and agricultural law specialties
- Continuing legal education requirements

### Professional Standards
**Specialized Expertise:**
- Resource industry knowledge
- Large estate administration
- Environmental law compliance
- Conservation planning expertise

## Tax Implications

### No State Estate Tax
**Tax Advantages:**
- No Montana estate or inheritance tax
- Federal estate tax coordination
- Property tax agricultural and forest exemptions
- Conservation easement benefits

### Resource Industry Benefits
**Industry-Specific Advantages:**
- Depletion allowances for mining
- Agricultural special use valuation
- Energy development incentives
- Conservation tax credits

## Trust Law and Conservation

### Montana Uniform Trust Code
**Comprehensive Framework:**
- Modern trust provisions
- Conservation and environmental trusts
- Dynasty trust allowances (up to 360 years)
- Resource management trusts

### Conservation Trusts
**Environmental Stewardship:**
- Land conservation trusts
- Wildlife habitat preservation
- Water conservation coordination
- Multi-generational environmental planning

## Implementation for Smart Contracts

### Montana-Specific Framework
```solidity
contract MontanaInheritanceSystem {
    struct MontanaDecedent {
        address deceased;
        bool isMontanaResident;
        address spouse;
        uint256 netEstate;
        uint256 numberOfChildren;
        bool hasStepChildren;
        bool hasParents;
        bool hasValidWill;
        uint256 marriageLength;
        uint256 miningAssets;
        uint256 ranchAssets;
        uint256 energyAssets;
        bool hasEnvironmentalLiability;
        bool hasConservationEasements;
    }
    
    function processMontanaInheritance(
        MontanaDecedent memory decedent
    ) public pure returns (
        uint256 electiveShareAmount,
        uint256 homesteadAllowance,
        uint256[] memory intestateShares,
        uint256 environmentalReserve,
        bool qualifiesForSmallEstate
    ) {
        // Calculate elective share if applicable
        if (decedent.spouse != address(0)) {
            MontanaEstate memory estate = MontanaEstate({
                deceased: decedent.deceased,
                spouse: decedent.spouse,
                probateEstate: decedent.netEstate,
                nonprobateTransfers: 0,
                lifetimeGifts: 0,
                jointProperty: 0,
                marriageLength: decedent.marriageLength,
                hasValidWaiver: false,
                miningAssets: decedent.miningAssets,
                ranchAssets: decedent.ranchAssets,
                energyAssets: decedent.energyAssets
            });
            
            (,electiveShareAmount, homesteadAllowance,) = calculateElectiveShare(estate);
        }
        
        // Calculate intestate shares
        intestateShares = calculateIntestateShares(
            decedent.netEstate,
            decedent.spouse != address(0),
            decedent.numberOfChildren,
            decedent.hasStepChildren,
            decedent.hasParents
        );
        
        // Calculate environmental reserve
        if (decedent.hasEnvironmentalLiability) {
            environmentalReserve = (decedent.miningAssets * 20) / 100;
        }
        
        // Small estate determination
        qualifiesForSmallEstate = decedent.netEstate <= 50000;
        
        return (
            electiveShareAmount,
            homesteadAllowance,
            intestateShares,
            environmentalReserve,
            qualifiesForSmallEstate
        );
    }
}
```

## Quality Assurance Standards

### Professional Excellence
**High Standards:**
- Comprehensive bar examination
- Natural resources law specialization
- Environmental law certification
- Large estate administration expertise

### Specialized Knowledge
**Industry Expertise:**
- Mining and mineral law
- Agricultural and ranch management
- Environmental compliance
- Conservation planning

## Implementation Roadmap

### Phase 1: Core Framework (Months 1-3)
- Intestate succession implementation
- Elective share calculation system
- Basic will validation
- Probate administration tools

### Phase 2: Resource Integration (Months 4-6)
- Mining asset management
- Ranch succession planning
- Energy asset coordination
- Environmental liability assessment

### Phase 3: Conservation Integration (Months 7-9)
- Conservation easement coordination
- Environmental stewardship tools
- Water rights management
- Long-term preservation planning

## Conclusion

Montana inheritance law reflects the state's unique blend of resource industries, vast landscapes, and conservation values while providing modern estate planning capabilities suited to large estates and complex asset types. The system emphasizes family protection, environmental responsibility, and accommodation of the state's distinctive economic and geographic challenges.

The Montana model demonstrates how inheritance systems can accommodate resource industries while maintaining family protection and environmental stewardship. Smart contract implementation must carefully account for Montana's distinctive asset types including mining claims, large ranch properties, and energy resources, while addressing environmental liabilities and conservation priorities.

Montana provides valuable insights for inheritance systems serving resource-rich regions with large estates and environmental considerations, showing how legal frameworks can balance economic development with conservation values while maintaining comprehensive family protection and efficient administration.