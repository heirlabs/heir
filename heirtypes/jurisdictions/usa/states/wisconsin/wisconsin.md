# Wisconsin Inheritance Laws - Comprehensive Guide

## Overview

Wisconsin operates under a modified community property inheritance system known as "marital property," making it unique among community property states for its comprehensive statutory framework that blends community property principles with common law traditions. Wisconsin's inheritance system emphasizes spousal partnership, family farming protection, and progressive estate planning while maintaining strong protections for surviving spouses and providing extensive probate alternatives.

## Legal Framework Structure

### Primary Legislation
**Wisconsin Statutes Chapter 766 - Marital Property Act:**
- Marital Property Classification System
- Spousal Rights and Obligations
- Property Management During Marriage
- Death and Dissolution Provisions

**Wisconsin Statutes Chapters 851-879 - Probate Code:**
- Chapter 852: Intestacy and Wills
- Chapter 856: Family Protection
- Chapter 857: Probate Administration
- Chapter 701: Trusts

### Constitutional Foundation
**Wisconsin Constitution Integration:**
- Due process protections
- Equal protection guarantees
- Property rights preservation
- Agricultural protection provisions

## Property Classification System

### Marital Property State (Community Property Variant)

#### Marital Property
**Property Subject to Equal Ownership:**
- Property acquired by either spouse during marriage
- Income and appreciation from marital property
- Appreciation of individual property due to marital effort
- Professional licenses and business goodwill acquired during marriage
- Pension and retirement benefits earned during marriage

#### Individual Property
**Separate Ownership Categories:**
- Property owned before marriage
- Property acquired by gift or inheritance during marriage
- Property acquired with individual property funds
- Property designated as individual by marital property agreement
- Personal injury recovery (except loss of earning capacity)

```solidity
contract WisconsinMaritalProperty {
    enum PropertyType { Marital, Individual, Mixed, Agricultural, Business }
    
    struct WisconsinEstate {
        address deceased;
        address spouse;
        uint256 maritalProperty;
        uint256 individualProperty;
        uint256 agriculturalAssets; // Wisconsin farming prominence
        uint256 manufacturingAssets; // Industrial assets
        uint256 dairyOperations; // Dairy farming assets
        uint256 numberOfChildren;
        bool hasValidWill;
        bool hasMaritalPropertyAgreement;
        bool hasFamilyFarm;
        bool isElectionYear; // Political consideration for timing
    }
    
    function calculateWisconsinInheritance(
        WisconsinEstate memory estate
    ) public pure returns (
        uint256 spouseMaritalShare,
        uint256 spouseIndividualShare,
        uint256 childrenShares,
        uint256 farmProtectionBenefits,
        uint256 manufacturingSuccession
    ) {
        // Marital property - surviving spouse automatically owns 50%
        spouseMaritalShare = estate.maritalProperty / 2;
        
        // Individual property distribution
        if (estate.hasValidWill) {
            spouseIndividualShare = calculateWillBasedDistribution(estate);
        } else {
            // Wisconsin intestate succession for individual property
            if (estate.numberOfChildren == 0) {
                spouseIndividualShare = estate.individualProperty; // All to spouse
            } else {
                spouseIndividualShare = estate.individualProperty / 2; // 50% to spouse
                childrenShares = estate.individualProperty / 2; // 50% to children
            }
        }
        
        // Family farm protection calculations
        farmProtectionBenefits = calculateFarmProtection(estate);
        
        // Manufacturing and business succession
        manufacturingSuccession = calculateBusinessSuccession(estate);
        
        return (spouseMaritalShare, spouseIndividualShare, childrenShares, farmProtectionBenefits, manufacturingSuccession);
    }
    
    function calculateFarmProtection(
        WisconsinEstate memory estate
    ) internal pure returns (uint256 farmBenefits) {
        if (estate.hasFamilyFarm) {
            // Wisconsin provides extensive family farm protections
            farmBenefits = (estate.agriculturalAssets + estate.dairyOperations) / 10; // 10% protection value
        } else {
            farmBenefits = 0;
        }
        
        return farmBenefits;
    }
}
```

## Intestate Succession Framework

### Marital Property Distribution
**Automatic Transfer Rules:**
- Surviving spouse automatically owns deceased spouse's half
- No probate required for marital property
- Simple transfer procedures available
- Immediate ownership vesting

### Individual Property Distribution

#### With Surviving Spouse
**Wisconsin Distribution Pattern:**
1. **Spouse Only:** 100% to surviving spouse
2. **Spouse + Issue:** 50% to spouse, 50% to issue
3. **Spouse + Parents (no issue):** 75% to spouse, 25% to parents

#### Without Surviving Spouse
**Succession Order:**
1. **Issue:** Children and descendants per stirpes
2. **Parents:** If both alive, equally; if one, all to survivor
3. **Siblings:** Brothers and sisters and their descendants
4. **Grandparents:** Maternal and paternal equally
5. **State:** Escheat to Wisconsin

```solidity
function calculateIntestateDistribution(
    WisconsinEstate memory estate
) public pure returns (
    uint256 spouseShare,
    uint256 issueShare,
    uint256 parentShare,
    uint256 siblingShare
) {
    // Marital property automatically to spouse
    uint256 maritalToSpouse = estate.maritalProperty / 2;
    
    // Individual property distribution
    if (estate.spouse != address(0)) {
        if (estate.numberOfChildren == 0) {
            spouseShare = estate.individualProperty + maritalToSpouse; // All individual + marital
        } else {
            spouseShare = (estate.individualProperty / 2) + maritalToSpouse; // 50% individual + marital
            issueShare = estate.individualProperty / 2; // 50% to children
        }
    } else {
        // No spouse - all individual property to issue or other heirs
        if (estate.numberOfChildren > 0) {
            issueShare = estate.individualProperty;
        } else {
            parentShare = estate.individualProperty; // Simplified
        }
    }
    
    return (spouseShare, issueShare, parentShare, siblingShare);
}
```

## Testamentary Provisions

### Will Requirements
**Wisconsin Will Validity Standards:**
- **Age:** 18 years or older
- **Capacity:** Sound mind and disposing memory
- **Writing:** Must be in writing
- **Signature:** Signed by testator or at testator's direction
- **Witnesses:** Two competent witnesses

### Holographic Wills
**Limited Recognition:**
- Not recognized in Wisconsin
- Must comply with standard execution requirements
- Handwritten wills still require witnesses
- No military exception

### Self-Proved Wills
**Notarized Will Enhancement:**
- Self-proving affidavit with notarization
- Eliminates need for witness testimony in probate
- Streamlined probate admission process
- Recommended best practice

```solidity
contract WisconsinWillValidation {
    struct WisconsinWill {
        address testator;
        uint256 testatorAge;
        bool isSoundMind;
        bool isWritten;
        bool isSignedByTestator;
        uint256 numberOfWitnesses;
        bool isSelfProved;
        bool respectsMaritalPropertyLaw;
        bool includesFarmSuccession;
        bool hasBusinessContinuity;
    }
    
    function validateWisconsinWill(
        WisconsinWill memory will
    ) public pure returns (bool isValid, string memory reason) {
        // Age requirement
        if (will.testatorAge < 18) {
            return (false, "Testator must be 18 or older");
        }
        
        // Capacity requirement
        if (!will.isSoundMind) {
            return (false, "Testator must have sound mind and disposing memory");
        }
        
        // Writing requirement
        if (!will.isWritten) {
            return (false, "Will must be in writing");
        }
        
        // Signature requirement
        if (!will.isSignedByTestator) {
            return (false, "Will must be signed by testator");
        }
        
        // Witness requirements (no holographic exception)
        if (will.numberOfWitnesses < 2) {
            return (false, "Wisconsin requires two witnesses for all wills");
        }
        
        // Marital property law compliance
        if (!will.respectsMaritalPropertyLaw) {
            return (false, "Will must comply with marital property law");
        }
        
        return (true, "Valid Wisconsin will");
    }
}
```

## Spousal Protection Mechanisms

### Marital Property Rights
**Comprehensive Spousal Protection:**
- Equal ownership of marital property
- Equal management rights during marriage
- Protection against unauthorized transfers
- Automatic inheritance rights

### Spousal Election Against Will
**Enhanced Spousal Protection:**
- Election to take against will
- Right to 50% of marital property
- Additional protection for individual property
- Time limits for election

### Family Allowance and Homestead
**Support Provisions:**
- **Family Allowance:** Up to $18,000 annually (2023)
- **Homestead Exemption:** $75,000 protection
- **Personal Property Exemption:** $12,000 in household goods
- **Vehicle Exemption:** Up to $4,000 per vehicle

```solidity
contract WisconsinSpousalProtection {
    struct SpousalRights {
        uint256 maritalPropertyShare;
        uint256 electiveShare;
        uint256 familyAllowance;
        uint256 homesteadExemption;
        bool canElectAgainstWill;
        uint256 supportDuration;
    }
    
    function calculateSpousalProtection(
        WisconsinEstate memory estate
    ) public pure returns (SpousalRights memory rights) {
        // Marital property automatic ownership
        rights.maritalPropertyShare = estate.maritalProperty / 2;
        
        // Elective share calculation if needed
        rights.electiveShare = calculateElectiveShare(estate);
        
        // Family allowance (2023 amount)
        rights.familyAllowance = 18000; // $18,000 annually
        
        // Homestead exemption
        rights.homesteadExemption = 75000; // $75,000
        
        // Election against will option
        rights.canElectAgainstWill = (estate.spouse != address(0));
        
        // Support duration
        rights.supportDuration = 12; // 12 months typical
        
        return rights;
    }
}
```

## Probate Administration

### Wisconsin Probate Options
**Multiple Administration Tracks:**
- **Informal Administration:** Uncontested estates
- **Formal Probate:** Contested or complex estates
- **Summary Assignment:** Small estates under $50,000
- **Transfer by Affidavit:** Simplified procedures

### Small Estate Procedures
**Simplified Administration:**
- **Summary Assignment:** Estates under $50,000
- **Transfer by Affidavit:** Personal property under $20,000
- **Marital Property Affidavit:** No probate for marital property
- **Transfer on Death:** Real estate transfer options

### Regular Probate Process
**Formal Administration Steps:**
1. **Petition Filing:** Probate court petition
2. **Notice Requirements:** Interested parties notification
3. **Inventory:** Asset identification within 6 months
4. **Claims Period:** Creditor notification and resolution
5. **Final Distribution:** Asset distribution and closure

```solidity
contract WisconsinProbateProcess {
    enum ProbateType { SummaryAssignment, Informal, Formal, TransferByAffidavit }
    
    struct WisconsinProbate {
        uint256 estateValue;
        ProbateType probateType;
        bool hasAgricultural;
        bool hasManufacturing;
        bool hasComplexAssets;
        uint256 administrationDuration;
    }
    
    function determineProbateProcess(
        WisconsinEstate memory estate
    ) public pure returns (ProbateType processType, uint256 expectedDuration) {
        uint256 totalEstate = estate.individualProperty + (estate.maritalProperty / 2);
        
        if (totalEstate <= 50000) {
            return (ProbateType.SummaryAssignment, 60); // 2 months
        } else if (!hasComplicatingFactors(estate)) {
            return (ProbateType.Informal, 120); // 4 months
        } else {
            return (ProbateType.Formal, 240); // 8+ months
        }
    }
    
    function calculateProbateComplexity(
        WisconsinProbate memory probate
    ) public pure returns (
        uint256 complexityScore,
        bool requiresSpecializedHelp,
        uint256 estimatedCosts
    ) {
        complexityScore = 0;
        
        if (probate.hasAgricultural) {
            complexityScore += 20; // Agricultural complexity
        }
        
        if (probate.hasManufacturing) {
            complexityScore += 25; // Business valuation complexity
        }
        
        if (probate.hasComplexAssets) {
            complexityScore += 30;
        }
        
        requiresSpecializedHelp = (complexityScore > 40);
        estimatedCosts = calculateProbateCosts(probate);
        
        return (complexityScore, requiresSpecializedHelp, estimatedCosts);
    }
}
```

## Tax Considerations

### Wisconsin Inheritance and Income Tax
**State Tax Environment:**
- No state inheritance tax
- No state estate tax
- State income tax applies to inherited income
- Capital gains tax on appreciated inherited assets

### Federal Tax Compliance
**Federal Requirements:**
- Federal estate tax (over $12.92 million in 2023)
- Federal gift tax compliance
- Generation-skipping transfer tax
- Income tax basis step-up rules

### Agricultural Tax Benefits
**Farm-Friendly Tax Policies:**
- Agricultural use value assessment
- Farm succession planning benefits
- Conservation easement advantages
- Family farm transfer benefits

```solidity
contract WisconsinTaxPlanning {
    struct WisconsinTaxStructure {
        uint256 federalEstateThreshold;
        bool stateInheritanceTax;
        uint256 stateIncomeTaxRate;
        bool agriculturalBenefits;
        uint256 conservationIncentives;
    }
    
    function calculateWisconsinTaxLiability(
        WisconsinEstate memory estate
    ) public pure returns (
        uint256 federalEstateTax,
        uint256 stateInheritanceTax,
        uint256 incomeTaxBenefits,
        uint256 agriculturalTaxSavings
    ) {
        // Wisconsin - no state inheritance tax
        stateInheritanceTax = 0;
        
        // Federal estate tax calculation
        uint256 federalThreshold = 12920000; // 2023 threshold
        if ((estate.individualProperty + estate.maritalProperty) > federalThreshold) {
            federalEstateTax = calculateFederalEstateTax(estate);
        } else {
            federalEstateTax = 0;
        }
        
        // Income tax benefits from stepped-up basis
        incomeTaxBenefits = calculateSteppedUpBasisBenefit(estate);
        
        // Agricultural tax savings
        agriculturalTaxSavings = calculateAgriculturalBenefits(estate);
        
        return (federalEstateTax, stateInheritanceTax, incomeTaxBenefits, agriculturalTaxSavings);
    }
}
```

## Agricultural and Manufacturing Considerations

### Family Farming Protection
**Agricultural Succession Planning:**
- **Family Farm Retention:** Programs to keep farms in families
- **Agricultural Exemptions:** Property tax benefits continuation
- **Dairy Operation Succession:** Specialized dairy farming considerations
- **Conservation Easements:** Environmental protection with tax benefits

### Manufacturing and Industrial Assets
**Business Succession Support:**
- **Manufacturing Business Continuity:** Industrial operation succession
- **Employee Ownership Transitions:** Worker cooperative options
- **Equipment and Technology Transfer:** Specialized asset succession
- **Supply Chain Continuity:** Business relationship preservation

```solidity
contract WisconsinIndustryPlanning {
    enum IndustryType { Dairy, Agriculture, Manufacturing, Technology }
    
    struct WisconsinBusiness {
        IndustryType industry;
        uint256 businessValue;
        uint256 employeeCount;
        bool hasSuccessionPlan;
        bool qualifiesForFarmBenefits;
        uint256 equipmentValue;
    }
    
    function calculateIndustrySuccession(
        WisconsinBusiness memory business
    ) public pure returns (
        uint256 successionValue,
        uint256 taxBenefits,
        bool employeeProtection
    ) {
        successionValue = business.businessValue + business.equipmentValue;
        
        // Industry-specific tax benefits
        if (business.industry == IndustryType.Dairy || business.industry == IndustryType.Agriculture) {
            if (business.qualifiesForFarmBenefits) {
                taxBenefits = successionValue / 10; // 10% agricultural benefit
            }
        }
        
        // Employee protection considerations
        employeeProtection = (business.employeeCount > 10);
        
        return (successionValue, taxBenefits, employeeProtection);
    }
}
```

### Cooperative and Employee Ownership
**Alternative Business Models:**
- **Cooperative Succession:** Agricultural and business cooperatives
- **Employee Stock Ownership Plans:** Worker ownership transitions
- **Community Ownership Models:** Local ownership preservation
- **Family Business Continuity:** Multi-generational planning

```solidity
contract WisconsinCooperativePlanning {
    struct CooperativeEstate {
        uint256 cooperativeInterest;
        uint256 employeeOwnership;
        uint256 familyOwnership;
        bool hasSuccessionPlan;
        uint256 numberOfEmployeeOwners;
        uint256 communityBenefit;
    }
    
    function planCooperativeSuccession(
        CooperativeEstate memory coop
    ) public pure returns (
        uint256 distributionValue,
        uint256 communityImpact,
        bool continuityProtection
    ) {
        distributionValue = coop.cooperativeInterest + coop.employeeOwnership + coop.familyOwnership;
        communityImpact = coop.communityBenefit;
        continuityProtection = coop.hasSuccessionPlan && (coop.numberOfEmployeeOwners > 3);
        
        return (distributionValue, communityImpact, continuityProtection);
    }
}
```

## Modern Estate Planning Integration

### Trust Utilization in Wisconsin
**Wisconsin Trust Law:**
- Modern trust provisions
- Asset protection trust recognition
- Charitable trust benefits
- Special needs trust protection

### Digital Asset Planning
**Technology Integration:**
- Digital asset succession planning
- Social media account management
- Online business succession
- Technology platform inheritance

### Environmental and Conservation Planning
**Sustainable Estate Planning:**
- Conservation easement planning
- Environmental liability management
- Sustainable agriculture succession
- Green technology inheritance

```solidity
contract WisconsinModernPlanning {
    struct ModernWisconsinEstate {
        uint256 trustAssets;
        uint256 digitalAssets;
        uint256 conservationAssets;
        bool hasEnvironmentalLiabilities;
        bool hasDigitalPlan;
        uint256 sustainabilityFactor;
    }
    
    function optimizeModernEstatePlan(
        ModernWisconsinEstate memory estate
    ) public pure returns (
        uint256 totalOptimization,
        uint256 environmentalBenefit,
        uint256 technologyIntegration
    ) {
        // Calculate total modern planning benefits
        totalOptimization = estate.trustAssets + estate.digitalAssets + estate.conservationAssets;
        
        // Environmental planning benefits
        environmentalBenefit = estate.conservationAssets + (estate.sustainabilityFactor * 1000);
        
        // Technology integration score
        technologyIntegration = estate.hasDigitalPlan ? 80 : 20;
        
        return (totalOptimization, environmentalBenefit, technologyIntegration);
    }
}
```

## Implementation Recommendations

### Estate Planning Optimization
**Wisconsin-Specific Strategies:**
1. **Marital Property Maximization:** Leverage marital property advantages
2. **Agricultural Protection:** Utilize farm family protection programs
3. **Business Succession:** Address manufacturing and cooperative needs
4. **Environmental Planning:** Incorporate conservation considerations
5. **Community Integration:** Support local economic continuity

### Professional Requirements
**Wisconsin Legal Practice:**
- Wisconsin State Bar admission
- Marital property law expertise
- Agricultural law knowledge
- Business succession planning
- Environmental law familiarity

### Regulatory Coordination
**Multi-Agency Coordination:**
- Department of Agriculture coordination
- Department of Natural Resources compliance
- Department of Revenue coordination
- Local government coordination

This comprehensive guide provides the framework for implementing inheritance laws in Wisconsin, emphasizing the state's unique marital property system, strong agricultural heritage, manufacturing economy, and progressive approach to family and community protection in estate planning.