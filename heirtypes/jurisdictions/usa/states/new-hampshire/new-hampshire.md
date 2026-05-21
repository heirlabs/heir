# New Hampshire Inheritance Laws - Comprehensive Guide

## Overview

New Hampshire operates under a modern probate code system that embodies the state's "Live Free or Die" philosophy through minimal taxation, maximum individual liberty, and efficient estate administration. The New Hampshire framework emphasizes tax advantages, personal freedom, and streamlined processes while maintaining strong family protection and accommodation of the state's unique blend of rural traditions, technology industries, and libertarian values.

## Legal Framework Structure

### Primary Legislation
**New Hampshire Revised Statutes Annotated (N.H. Rev. Stat. Ann.):**
- Chapter 551: Wills
- Chapter 552: Administration of Estates
- Chapter 564-B: New Hampshire Trust Code
- Chapter 563: Intestate Succession

**New Hampshire Trust Code:**
- Modern trust provisions
- Tax-advantaged trust structures
- Dynasty trust allowances
- Privacy protection features

### Constitutional Foundation
**New Hampshire Constitution Integration:**
- Part I: Bill of Rights
- Due process and equal protection
- Property rights preservation
- Limited government principles

## Tax Advantages and "Live Free or Die" Benefits

### No State Income Tax
**Individual Tax Freedom:**
- No tax on wages, salaries, or business income
- No capital gains tax
- Investment income advantages
- Retirement income protection

### No State Sales Tax
**Commercial Benefits:**
- No general sales tax
- Business-friendly environment
- Consumer advantages
- Economic development incentives

### No State Estate or Inheritance Tax
**Estate Planning Advantages:**
- No New Hampshire estate tax
- No inheritance tax on beneficiaries
- Federal estate tax coordination only
- Maximum wealth preservation

## Spousal Protection System

### Elective Share
**Comprehensive Protection:**
- 1/3 elective share of augmented estate
- Includes lifetime transfers and non-probate assets
- Protection against disinheritance
- Enhanced in tax-free environment

#### Elective Share Calculation
```solidity
contract NewHampshireSpousalProtection {
    struct NewHampshireEstate {
        address deceased;
        address spouse;
        uint256 probateEstate;
        uint256 nonprobateTransfers;
        uint256 lifetimeGifts;
        uint256 jointProperty;
        uint256 marriageLength;
        bool hasValidWaiver;
        bool includesTaxAdvantageAssets;
        uint256 retirementAssets;
    }
    
    function calculateElectiveShare(
        NewHampshireEstate memory estate
    ) public pure returns (
        uint256 augmentedEstate,
        uint256 electiveShareAmount,
        uint256 homesteadRights,
        bool qualifiesForElection
    ) {
        qualifiesForElection = estate.spouse != address(0) && 
                              estate.marriageLength >= 1;
        
        if (!qualifiesForElection || estate.hasValidWaiver) {
            return (0, 0, 0, false);
        }
        
        // Calculate augmented estate including tax-advantaged assets
        augmentedEstate = estate.probateEstate + 
                         estate.nonprobateTransfers + 
                         estate.lifetimeGifts + 
                         estate.jointProperty +
                         estate.retirementAssets;
        
        // Calculate 1/3 elective share
        electiveShareAmount = (augmentedEstate * 33) / 100; // 33.33%
        
        // Enhanced homestead rights due to tax advantages
        homesteadRights = calculateHomesteadRights(
            estate.includesTaxAdvantageAssets
        );
        
        return (
            augmentedEstate, 
            electiveShareAmount, 
            homesteadRights, 
            true
        );
    }
    
    function calculateHomesteadRights(
        bool includesTaxAdvantageAssets
    ) internal pure returns (uint256 homestead) {
        homestead = 100000; // Base homestead protection
        
        if (includesTaxAdvantageAssets) {
            homestead += 50000; // Enhanced for tax-advantage preservation
        }
        
        return homestead;
    }
}
```

### Homestead Protection
**Property Security:**
- Homestead exemption up to $100,000
- Enhanced protection for primary residence
- Tax-free status preservation
- Life estate for surviving spouse

### Family Allowance
**Support During Administration:**
- Reasonable family allowance
- Enhanced by tax-free status
- Priority over creditors
- Court determined based on lifestyle

## Intestate Succession Rules

### Surviving Spouse Distribution

#### With Issue
- Spouse: 50% if all children are joint
- Spouse: 50% if deceased has children from prior relationship
- Issue: Remaining 50% divided per stirpes

#### Without Issue, With Parents
- Spouse: $250,000 plus 50% of remainder
- Parents: 50% of remainder equally

#### Spouse Alone
- Spouse: 100% of estate

```solidity
contract NewHampshireIntestateSuccession {
    function calculateIntestateShares(
        uint256 estateValue,
        bool hasSpouse,
        uint256 numberOfChildren,
        bool hasParents,
        bool hasSiblings
    ) public pure returns (uint256[] memory shares) {
        if (hasSpouse) {
            if (numberOfChildren > 0) {
                // Spouse gets 50% regardless of step-children
                shares = new uint256[](numberOfChildren + 1);
                shares[0] = (estateValue * 50) / 100; // Spouse
                
                uint256 childrenShare = estateValue - shares[0];
                uint256 perChild = childrenShare / numberOfChildren;
                
                for (uint256 i = 1; i <= numberOfChildren; i++) {
                    shares[i] = perChild;
                }
            } else if (hasParents) {
                // Spouse gets $250,000 plus 50% of remainder
                uint256 spouseBase = estateValue >= 250000 ? 250000 : estateValue;
                uint256 remainder = estateValue > 250000 ? estateValue - 250000 : 0;
                uint256 spouseAdditional = (remainder * 50) / 100;
                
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
                hasParents,
                hasSiblings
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
6. State of New Hampshire (escheat)

## Will Requirements and Execution

### Formal Will Requirements
**N.H. Rev. Stat. Ann. § 551:2:**
- Written instrument
- Signed by testator or at testator's direction
- Attested by two competent witnesses
- Witnesses sign in testator's presence
- Testator age 18+

### Holographic Wills
**Limited Recognition:**
- Recognized if material portions in testator's handwriting
- Must be signed by testator
- Intent clearly expressed
- No witness requirement for handwritten portions

### Self-Proving Wills
**Efficient Probate:**
- Notarized acknowledgment by testator and witnesses
- Prima facie evidence of due execution
- Eliminates witness testimony requirement
- Standard practice for tax planning

```solidity
contract NewHampshireWillValidation {
    struct NewHampshireWill {
        address testator;
        uint256 creationDate;
        bool isWritten;
        bool testatorSigned;
        uint256 witnessCount;
        bool witnessesCompetent;
        bool witnessesPresent;
        bool isSelfProving;
        bool hasHolographicElements;
        bool materialPortionsHandwritten;
        uint256 testatorAge;
        bool mentalCapacity;
        bool includesTaxPlanning;
    }
    
    function validateNewHampshireWill(
        NewHampshireWill memory will
    ) public pure returns (bool isValid, string[] memory issues) {
        string[] memory problems = new string[](6);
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
        
        if (will.hasHolographicElements) {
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

## Technology Industry and Modern Economy

### Technology Sector Assets
**High-Tech Industry Accommodation:**
- Stock option and equity succession
- Intellectual property transfer
- Startup equity valuation
- Technology business succession

### Financial Services
**Investment Management:**
- Investment advisory succession
- Financial planning practice transfer
- Client relationship continuation
- Regulatory compliance coordination

### Manufacturing and Traditional Industries
**Economic Diversification:**
- Manufacturing business succession
- Tourism industry assets
- Retail and service business transfer
- Real estate development coordination

```solidity
contract NewHampshireModernEconomySuccession {
    struct ModernEconomyEstate {
        address owner;
        uint256 techEquity;
        uint256 stockOptions;
        uint256 intellectualProperty;
        uint256 investmentAssets;
        uint256 businessInterests;
        bool hasTechStartup;
        bool hasFinancialPractice;
        address[] businessSuccessors;
        address[] familySuccessors;
        bool hasSuccessionPlan;
    }
    
    function calculateModernEconomyDistribution(
        ModernEconomyEstate memory estate,
        uint256 totalEstate
    ) public pure returns (
        uint256 techValue,
        uint256 financialValue,
        uint256 businessValue,
        uint256[] memory businessSuccessorShares,
        uint256[] memory familySuccessorShares
    ) {
        techValue = estate.techEquity + estate.stockOptions + estate.intellectualProperty;
        financialValue = estate.investmentAssets;
        businessValue = estate.businessInterests;
        
        // Distribute based on succession plan and expertise
        if (estate.hasSuccessionPlan) {
            businessSuccessorShares = distributeToBusinessSuccessors(
                techValue + businessValue,
                estate.businessSuccessors.length
            );
            
            familySuccessorShares = distributeToFamilySuccessors(
                financialValue,
                estate.familySuccessors.length
            );
        } else {
            // Equal distribution among family
            familySuccessorShares = new uint256[](estate.familySuccessors.length);
            uint256 perFamily = totalEstate / estate.familySuccessors.length;
            
            for (uint256 i = 0; i < estate.familySuccessors.length; i++) {
                familySuccessorShares[i] = perFamily;
            }
        }
        
        return (
            techValue,
            financialValue,
            businessValue,
            businessSuccessorShares,
            familySuccessorShares
        );
    }
}
```

## Probate Administration

### New Hampshire Probate Court System
**Circuit Court Probate Division:**
- Circuit court probate divisions
- Appointed probate judges
- Streamlined administration
- Technology-enhanced processes

### Types of Administration

#### Supervised Administration
**Court Oversight:**
- Court supervision when required
- Personal representative with bond
- Inventory within 90 days
- Regular accountings

#### Voluntary Administration
**Independent Process:**
- Minimal court supervision
- Personal representative acts independently
- Annual informational returns
- Preferred method

#### Small Estate Procedures
**Simplified Process:**
- Estates under $10,000
- Collection by affidavit
- No formal probate required
- 30-day waiting period

#### Voluntary Executor or Administrator
**Streamlined Appointment:**
- Simplified appointment process
- Reduced documentation
- Enhanced efficiency
- Family-friendly procedures

## Cultural and Economic Considerations

### "Live Free or Die" Philosophy
**Personal Freedom:**
- Maximum individual liberty
- Minimal government interference
- Personal responsibility emphasis
- Tax freedom preservation

### Rural and Urban Balance
**Geographic Diversity:**
- Rural farming communities
- Urban technology centers
- Seasonal tourism economies
- Traditional manufacturing

### New England Traditions
**Cultural Heritage:**
- Town meeting democracy
- Community involvement
- Environmental stewardship
- Educational excellence

### Economic Development
**Modern New Hampshire:**
- Technology and biotech industries
- Financial services sector
- Tourism and recreation
- Manufacturing and aerospace

## Professional Framework

### New Hampshire Bar Association
**Attorney Standards:**
- New Hampshire Supreme Court regulation
- Estate planning and probate sections
- Technology law specialization
- Tax planning expertise

### Professional Standards
**Efficient Practice:**
- Streamlined procedures
- Technology utilization
- Client service excellence
- Cost-effective administration

## Tax Planning Advantages

### Federal Tax Coordination
**Strategic Planning:**
- Federal estate tax coordination only
- No state tax complications
- Maximum federal benefit utilization
- Simplified planning structure

### Retirement Planning
**Tax-Free Advantages:**
- No tax on retirement distributions
- Investment income advantages
- Business succession benefits
- Wealth preservation strategies

### Trust Planning
**Enhanced Benefits:**
- Tax-free trust distributions
- Income tax savings for beneficiaries
- Business succession advantages
- Multi-generational planning

## Trust Law and Privacy

### New Hampshire Trust Code
**Modern Framework:**
- Comprehensive trust provisions
- Privacy protection features
- Dynasty trust allowances
- Tax-advantaged structures

### Privacy Protection
**Confidentiality Benefits:**
- Enhanced privacy for wealthy families
- Confidential trust administration
- Protection from public scrutiny
- Discrete wealth management

## Implementation for Smart Contracts

### New Hampshire-Specific Framework
```solidity
contract NewHampshireInheritanceSystem {
    struct NewHampshireDecedent {
        address deceased;
        bool isNewHampshireResident;
        address spouse;
        uint256 netEstate;
        uint256 numberOfChildren;
        bool hasParents;
        bool hasValidWill;
        uint256 marriageLength;
        uint256 techAssets;
        uint256 investmentAssets;
        uint256 retirementAssets;
        bool includesTaxAdvantageAssets;
        bool hasModernEconomyAssets;
    }
    
    function processNewHampshireInheritance(
        NewHampshireDecedent memory decedent
    ) public pure returns (
        uint256 electiveShareAmount,
        uint256 homesteadRights,
        uint256[] memory intestateShares,
        uint256 taxAdvantage,
        bool qualifiesForSmallEstate
    ) {
        // Calculate elective share if applicable
        if (decedent.spouse != address(0)) {
            NewHampshireEstate memory estate = NewHampshireEstate({
                deceased: decedent.deceased,
                spouse: decedent.spouse,
                probateEstate: decedent.netEstate,
                nonprobateTransfers: 0,
                lifetimeGifts: 0,
                jointProperty: 0,
                marriageLength: decedent.marriageLength,
                hasValidWaiver: false,
                includesTaxAdvantageAssets: decedent.includesTaxAdvantageAssets,
                retirementAssets: decedent.retirementAssets
            });
            
            (,electiveShareAmount, homesteadRights,) = calculateElectiveShare(estate);
        }
        
        // Calculate intestate shares
        intestateShares = calculateIntestateShares(
            decedent.netEstate,
            decedent.spouse != address(0),
            decedent.numberOfChildren,
            decedent.hasParents,
            true // Assume siblings
        );
        
        // Calculate tax advantage (no state taxes)
        taxAdvantage = calculateTaxAdvantage(
            decedent.netEstate,
            decedent.includesTaxAdvantageAssets
        );
        
        // Small estate determination
        qualifiesForSmallEstate = decedent.netEstate <= 10000;
        
        return (
            electiveShareAmount,
            homesteadRights,
            intestateShares,
            taxAdvantage,
            qualifiesForSmallEstate
        );
    }
    
    function calculateTaxAdvantage(
        uint256 estateValue,
        bool includesTaxAdvantageAssets
    ) internal pure returns (uint256 advantage) {
        // Calculate savings from no state income, sales, or estate taxes
        if (includesTaxAdvantageAssets) {
            advantage = (estateValue * 15) / 100; // Estimated 15% savings
        } else {
            advantage = (estateValue * 8) / 100; // Estimated 8% savings
        }
        
        return advantage;
    }
}
```

## Quality Assurance Standards

### Professional Excellence
**High Standards:**
- Comprehensive bar examination
- Tax planning specialization
- Technology law certification
- Privacy protection expertise

### Efficient Administration
**Streamlined Processes:**
- Technology-enhanced procedures
- Cost-effective administration
- Client service excellence
- Rapid processing capabilities

## Implementation Roadmap

### Phase 1: Core Framework (Months 1-3)
- Intestate succession implementation
- Elective share calculation system
- Basic will validation
- Probate administration tools

### Phase 2: Tax Integration (Months 4-6)
- Tax advantage calculation systems
- Trust planning coordination
- Retirement asset management
- Privacy protection features

### Phase 3: Modern Economy Integration (Months 7-9)
- Technology industry accommodation
- Financial services coordination
- Business succession planning
- Economic development support

## Conclusion

New Hampshire inheritance law embodies the state's "Live Free or Die" philosophy through tax advantages, streamlined administration, and maximum personal freedom while maintaining comprehensive family protection. The system emphasizes efficiency, privacy, and wealth preservation in a tax-friendly environment.

The New Hampshire model demonstrates how inheritance systems can provide maximum tax advantages and personal freedom while maintaining strong family protection and efficient administration. Smart contract implementation must carefully account for New Hampshire's unique tax-free status, the state's emphasis on privacy and efficiency, and accommodation of modern technology and financial industries.

New Hampshire provides valuable insights for inheritance systems seeking to maximize individual liberty and tax advantages while maintaining comprehensive family protection and supporting diverse modern economies from technology to traditional industries.