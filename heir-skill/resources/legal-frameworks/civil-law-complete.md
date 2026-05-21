# Civil Law Inheritance System (Complete Reference)

This file contains the full civil law inheritance framework as structured data.

## Civil Law Rules (JSON)

```json
{
  "ruleType": "civil-law",
  "displayName": "Civil Law Inheritance System",
  "description": "Continental European inheritance law emphasizing forced heirship, statutory shares, and family protection",
  "legalSystem": "Civil Law (Continental European)",
  "foundationalPrinciples": {
    "codification": "Comprehensive written legal codes",
    "forcedHeirship": "Mandatory inheritance shares for family members",
    "familyProtection": "Legal protection against disinheritance",
    "testamentaryFreedom": "Limited by forced heirship rules",
    "socialSolidarity": "Family and community welfare emphasis"
  },
  "legalSources": {
    "primaryCodes": {
      "civilCode": "Comprehensive inheritance provisions",
      "familyCode": "Marriage and family relations",
      "probateCode": "Succession procedures"
    },
    "historicalFoundations": {
      "romanLaw": "Justinian Code influence",
      "canonicalLaw": "Church law integration",
      "napoleonicCode": "French Civil Code model",
      "germanicTraditions": "Germanic customary law elements"
    }
  },
  "forcedHeirshipSystem": {
    "protectedHeirs": {
      "legitimarios": "Forced heirs who cannot be disinherited",
      "categories": [
        "descendants",
        "ascendants",
        "surviving_spouse"
      ]
    },
    "reservedPortion": {
      "description": "Percentage of estate reserved for forced heirs",
      "variations": {
        "french": "1/2 for one child, 2/3 for multiple children",
        "german": "1/2 of intestate share as pflichteil",
        "spanish": "2/3 for descendants, 1/2 for ascendants",
        "italian": "1/3 to 2/3 depending on family composition"
      }
    },
    "disponiblePortion": {
      "description": "Freely disposable portion of estate",
      "testamentaryFreedom": "Can be given to anyone",
      "charitableGiving": "Often used for charitable purposes"
    }
  },
  "intestacyRules": {
    "heirClasses": {
      "firstClass": {
        "heirs": ["children", "spouse"],
        "distribution": "Equal shares among children, spouse gets portion/usufruct",
        "priority": 1
      },
      "secondClass": {
        "heirs": ["parents", "spouse"],
        "distribution": "Parents and spouse share",
        "condition": "No descendants",
        "priority": 2
      },
      "thirdClass": {
        "heirs": ["siblings", "spouse"],
        "distribution": "Siblings and spouse share",
        "condition": "No descendants or parents",
        "priority": 3
      },
      "fourthClass": {
        "heirs": ["grandparents", "spouse"],
        "distribution": "Grandparents and spouse",
        "condition": "No closer relatives",
        "priority": 4
      }
    }
  },
  "spouseRights": {
    "matrimonialPropertyRegimes": {
      "communityProperty": {
        "description": "Assets acquired during marriage are jointly owned",
        "inheritance": "Spouse retains half, other half inherits",
        "variations": ["universal_community", "partial_community"]
      },
      "separateProperty": {
        "description": "Each spouse owns separate assets",
        "inheritance": "Spouse inherits according to succession law",
        "protection": "May have forced heirship rights"
      },
      "deferredCommunity": {
        "description": "Participation in gains during marriage",
        "inheritance": "Spouse entitled to share of gains plus inheritance"
      }
    },
    "widowRights": {
      "dwellingRights": "Right to remain in family home",
      "usufruct": "Right to use and enjoy property without ownership",
      "maintenance": "Right to financial support from estate"
    }
  },
  "testamentaryInstruments": {
    "will": {
      "holographicWill": "Handwritten will",
      "notarialWill": "Notarized formal will",
      "authenticWill": "Witnessed formal will",
      "internationalWill": "Cross-border recognition"
    },
    "trusts": {
      "limitedRecognition": "Trusts not fully developed in civil law",
      "fiducia": "Trust-like arrangements in some systems",
      "foundation": "Alternative to trusts for charitable purposes"
    },
    "donations": {
      "interVivos": "Lifetime gifts",
      "mortiscausa": "Gifts effective at death",
      "advancementRules": "Gifts count against inheritance"
    }
  },
  "probateProcess": {
    "notarialProcess": {
      "description": "Notary-administered succession",
      "efficiency": "Generally faster than court process",
      "cost": "Lower administrative costs"
    },
    "judicialProcess": {
      "description": "Court-supervised probate",
      "required": "When disputes or complex issues",
      "protection": "Greater oversight and protection"
    },
    "inventoryRequirements": {
      "assetValuation": "Professional appraisal often required",
      "debtSettlement": "Creditor notification and payment",
      "taxCalculation": "Inheritance tax assessment"
    }
  },
  "businessSuccession": {
    "familyBusiness": {
      "continuityProtection": "Legal mechanisms to preserve business",
      "forcedSale": "Risk if no succession planning",
      "buyoutRights": "Family member purchase options"
    },
    "corporateStructures": {
      "familyHolding": "Holding company for family assets",
      "partnership": "Family partnership arrangements",
      "foundation": "Charitable foundation for business ownership"
    }
  },
  "taxation": {
    "inheritanceTax": {
      "description": "Tax on inherited assets",
      "rates": "Progressive rates often based on relationship",
      "exemptions": "Spousal exemptions, family business reliefs"
    },
    "giftTax": {
      "description": "Tax on lifetime transfers",
      "coordination": "Often coordinated with inheritance tax",
      "planning": "Used for tax-efficient wealth transfer"
    }
  },
  "internationalAspects": {
    "conflictOfLaws": {
      "nationality": "Law of deceased's nationality often applies",
      "domicile": "Law of deceased's domicile",
      "situsRule": "Law where property located for real estate"
    },
    "euRegulation": {
      "successionRegulation": "EU Regulation 650/2012",
      "habitual": "Law of habitual residence",
      "choiceOfLaw": "Limited choice of nationality law"
    },
    "treaties": {
      "doubletaxation": "Avoiding double taxation of inheritance",
      "recognition": "Mutual recognition of inheritance documents"
    }
  },
  "culturalVariations": {
    "french": {
      "napoleonicInfluence": "Strong forced heirship tradition",
      "familyEmphasis": "Family unity and protection",
      "notarialTradition": "Strong notarial profession"
    },
    "german": {
      "pflichteil": "Monetary claim rather than property share",
      "testamentaryFreedom": "Greater freedom than French system",
      "businessFriendly": "Provisions for business succession"
    },
    "spanish": {
      "regionalVariations": "Autonomous community variations",
      "catholicInfluence": "Religious marriage and family concepts",
      "ruralTraditions": "Agricultural property considerations"
    },
    "italian": {
      "familismo": "Strong family orientation",
      "romanLawRoots": "Direct Roman law heritage",
      "regionalDifferences": "North-south cultural variations"
    }
  },
  "modernChallenges": {
    "familyStructureChanges": {
      "blendedFamilies": "Step-children and remarriage issues",
      "singleParents": "Inheritance for single-parent families",
      "sameRex": "Same-sex marriage recognition",
      "cohabitation": "Unmarried couple inheritance rights"
    },
    "economicFactors": {
      "businessSuccession": "Family business continuity",
      "realEstateValues": "High property values strain forced heirship",
      "internationalAssets": "Cross-border wealth management"
    },
    "legalHarmonization": {
      "euIntegration": "Harmonizing inheritance law across EU",
      "globalFamilies": "International family structures",
      "modernization": "Adapting traditional rules to modern needs"
    }
  }
}
```
