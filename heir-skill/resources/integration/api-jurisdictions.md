# API Reference: Jurisdictions

## Endpoints

### List All Jurisdictions

```http
GET /api/jurisdictions
```

Returns paginated list of all supported jurisdictions.

### Get Jurisdiction Details

```http
GET /api/jurisdictions/:code
```

Returns detailed information about a specific jurisdiction.

### Get Jurisdiction Rules

```http
GET /api/jurisdictions/:code/rules
```

Returns inheritance rules for a jurisdiction.

### Search Jurisdictions

```http
GET /api/jurisdictions/search?q={query}
```

Search jurisdictions by name or characteristics.

---

## List Jurisdictions

### Request

```http
GET /api/jurisdictions?page=1&limit=20&region=europe
Authorization: Bearer YOUR_API_KEY
```

### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | 1 | Page number |
| `limit` | integer | 20 | Items per page (max 100) |
| `region` | string | - | Filter by region |
| `legalSystem` | string | - | Filter by legal system |
| `forcedHeirship` | boolean | - | Filter by forced heirship |
| `sort` | string | `name` | Sort field |
| `order` | string | `asc` | Sort order |

### Valid Regions

```
north_america, latin_america, europe, middle_east, 
asia_pacific, africa, caribbean, oceania
```

### Valid Legal Systems

```
common_law, civil_law, mixed, islamic, customary
```

### Response

```json
{
  "success": true,
  "data": [
    {
      "code": "france",
      "name": "France",
      "region": "europe",
      "legalSystem": "civil_law",
      "forcedHeirship": true,
      "inheritanceTax": true,
      "treatyMember": ["eu_succession_regulation"],
      "slug": "france",
      "path": "/jurisdictions/france"
    },
    {
      "code": "germany",
      "name": "Germany",
      "region": "europe",
      "legalSystem": "civil_law",
      "forcedHeirship": true,
      "inheritanceTax": true,
      "treatyMember": ["eu_succession_regulation"],
      "slug": "germany",
      "path": "/jurisdictions/germany"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 195,
    "pages": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## Get Jurisdiction Details

### Request

```http
GET /api/jurisdictions/france
Authorization: Bearer YOUR_API_KEY
```

### Response

```json
{
  "success": true,
  "data": {
    "jurisdiction": "france",
    "displayName": "France",
    "region": "europe",
    
    "legalSystem": {
      "type": "civil_law",
      "basis": "Napoleonic Code (Code civil français)",
      "source": "Code_civil_francais_1804",
      "lastUpdated": "2024-01-01"
    },
    
    "federalStructure": {
      "type": "unitary_republic",
      "jurisdictionLevel": "national",
      "subRegions": []
    },
    
    "inheritanceLaw": {
      "testamentaryFreedom": "limited",
      "familyProvision": "forced_heirship",
      "forcedHeirship": true,
      
      "willRequirements": {
        "written": true,
        "signed": true,
        "witnessed": false,
        "notarized": "recommended",
        "minAge": 18
      }
    },
    
    "forcedHeirshipSystem": {
      "reserveHeirs": ["children", "spouse", "parents"],
      
      "reservePortion": {
        "oneChild": 0.50,
        "twoChildren": 0.6667,
        "threeOrMoreChildren": 0.75,
        "spouseOnly": 0.25,
        "parentsOnly": 0.25
      },
      
      "availablePortion": {
        "oneChild": 0.50,
        "twoChildren": 0.3333,
        "threeOrMoreChildren": 0.25,
        "noForcedHeirs": 1.00
      }
    },
    
    "intestacyRules": {
      "spouseAndChildren": {
        "spouse": "usufruct_or_quarter_ownership",
        "children": "equal_shares_remainder"
      },
      "spouseOnly": 1.00,
      "childrenOnly": "equal_shares",
      "noSpouseNoChildren": {
        "parents": 0.50,
        "siblings": 0.50
      }
    },
    
    "willTypes": [
      {
        "type": "holographic",
        "requirements": {
          "handwritten": true,
          "signed": true,
          "dated": true,
          "witnessed": false
        },
        "commonUse": true
      },
      {
        "type": "authentic",
        "requirements": {
          "notarized": true,
          "witnesses": 2,
          "oralDeclaration": true
        },
        "commonUse": false,
        "mostSecure": true
      },
      {
        "type": "mystic",
        "requirements": {
          "sealed": true,
          "notarized": true
        },
        "commonUse": false,
        "rare": true
      }
    ],
    
    "taxation": {
      "inheritanceTax": true,
      "estateTax": false,
      "rates": {
        "directLine": {"min": 0.05, "max": 0.45},
        "siblings": {"min": 0.35, "max": 0.45},
        "others": {"flat": 0.60}
      },
      "exemptions": {
        "spouse": 1.00,
        "pacsPartner": 1.00,
        "childAllowance": 100000,
        "grandchildAllowance": 31865
      },
      "currency": "EUR"
    },
    
    "probateSystem": {
      "type": "notarial",
      "court": "tribunal_de_grande_instance",
      "jurisdiction": "place_of_last_residence",
      "administration": "notaire_required",
      "typicalDuration": "6_to_12_months",
      "costs": "1_to_3_percent"
    },
    
    "internationalAspects": {
      "euSuccessionRegulation": true,
      "professioJuris": true,
      "certificateOfSuccession": true,
      "treaties": ["eu_650_2012"]
    },
    
    "modernChallenges": {
      "digitalAssets": "emerging_legislation",
      "cryptocurrency": "taxable_as_property",
      "smartContracts": "not_specifically_regulated"
    },
    
    "professionalFramework": {
      "notaires": "mandatory_estate_administration",
      "lawyers": "optional_but_common",
      "courts": "civil_jurisdiction"
    },
    
    "metadata": {
      "lastUpdated": "2024-01-15",
      "version": "2.1.0",
      "sources": [
        "Code civil français",
        "Loi du 23 juin 2006",
        "Règlement UE 650/2012"
      ]
    }
  }
}
```

---

## Get Jurisdiction Rules

### Request

```http
GET /api/jurisdictions/france/rules
Authorization: Bearer YOUR_API_KEY
```

### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `scenario` | string | Specific scenario to calculate |
| `spouse` | boolean | Include spouse in calculation |
| `children` | integer | Number of children |
| `parents` | integer | Number of living parents |

### Response

```json
{
  "success": true,
  "data": {
    "jurisdiction": "france",
    "legalSystem": "civil_law",
    "framework": "forced_heirship",
    
    "rules": {
      "forcedHeirship": {
        "applies": true,
        "reserveHeirs": ["descendants", "spouse"],
        "clawbackPeriod": "15_years",
        "actionEnReduction": true
      },
      
      "intestateSuccession": {
        "orderOfPriority": [
          {"order": 1, "class": "descendants", "share": "equal"},
          {"order": 2, "class": "spouse", "share": "usufruct_or_quarter"},
          {"order": 3, "class": "parents_siblings", "share": "split"},
          {"order": 4, "class": "grandparents", "share": "equal"},
          {"order": 5, "class": "other_relatives", "share": "nearest"},
          {"order": 6, "class": "state", "share": "escheat"}
        ]
      },
      
      "spousalRights": {
        "electionRequired": true,
        "options": [
          {"type": "usufruct", "share": 1.00, "description": "Full usufruct of estate"},
          {"type": "ownership", "share": 0.25, "description": "Quarter ownership outright"}
        ],
        "homesteadProtection": true,
        "pensionRights": true
      },
      
      "childrenRights": {
        "equalTreatment": true,
        "adoptedChildren": "equal_to_biological",
        "stepchildren": "no_automatic_rights",
        "illegitimateChildren": "equal_since_2001"
      }
    },
    
    "calculations": {
      "withSpouseAndTwoChildren": {
        "reservePortion": 0.6667,
        "availablePortion": 0.3333,
        "distribution": {
          "spouse": {"type": "usufruct", "share": 1.00, "or": {"type": "ownership", "share": 0.25}},
          "child1": {"share": 0.3333, "type": "bare_ownership_or_full"},
          "child2": {"share": 0.3333, "type": "bare_ownership_or_full"}
        }
      }
    },
    
    "specialRules": {
      "pretermittedHeir": "can_claim_reserve",
      "disinheritance": "only_for_disposable_portion",
      "advancementOnInheritance": "hotchpot_required",
      "renunciationOfSuccession": "permitted_but_irrevocable"
    }
  }
}
```

---

## Search Jurisdictions

### Request

```http
GET /api/jurisdictions/search?q=forced+heirship&region=europe
Authorization: Bearer YOUR_API_KEY
```

### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Search query |
| `region` | string | Filter by region |
| `legalSystem` | string | Filter by legal system |
| `forcedHeirship` | boolean | Filter by forced heirship |
| `inheritanceTax` | boolean | Filter by inheritance tax |
| `limit` | integer | Max results (default 20) |

### Response

```json
{
  "success": true,
  "data": {
    "query": "forced heirship",
    "filters": {
      "region": "europe"
    },
    "results": [
      {
        "code": "france",
        "name": "France",
        "relevance": 0.95,
        "highlights": {
          "forcedHeirship": "Strong forced heirship (réserve héréditaire)"
        }
      },
      {
        "code": "germany",
        "name": "Germany",
        "relevance": 0.92,
        "highlights": {
          "forcedHeirship": "Compulsory portion (Pflichtteil)"
        }
      },
      {
        "code": "spain",
        "name": "Spain",
        "relevance": 0.90,
        "highlights": {
          "forcedHeirship": "Legitima system with regional variations"
        }
      }
    ],
    "totalResults": 28
  }
}
```

---

## US States Endpoint

### List US States

```http
GET /api/jurisdictions/usa/states
```

### Get State Details

```http
GET /api/jurisdictions/usa/states/california
```

### Response

```json
{
  "success": true,
  "data": {
    "code": "california",
    "name": "California",
    "country": "usa",
    "type": "state",
    
    "inheritanceLaw": {
      "system": "common_law",
      "upcAdopted": false,
      "communityProperty": true
    },
    
    "communityProperty": {
      "applies": true,
      "characterization": "earnings_during_marriage",
      "transmutation": "permitted_in_writing",
      "survivorRights": "automatic_half"
    },
    
    "spousalRights": {
      "electiveShare": false,
      "communityPropertyRights": true,
      "homesteadExemption": 300000,
      "familyAllowance": true
    },
    
    "probate": {
      "threshold": 184500,
      "simplifiedProcedure": true,
      "independentAdministration": true,
      "typicalDuration": "9_to_18_months"
    },
    
    "taxation": {
      "inheritanceTax": false,
      "estateTax": false,
      "notes": "No state-level death taxes"
    }
  }
}
```

---

## Code Examples

### JavaScript - List European Jurisdictions

```javascript
const getEuropeanJurisdictions = async () => {
  const response = await fetch(
    'https://api.heir.es/v1/jurisdictions?region=europe&forcedHeirship=true',
    {
      headers: { 'Authorization': `Bearer ${API_KEY}` }
    }
  );
  
  const result = await response.json();
  return result.data;
};
```

### Python - Get Jurisdiction Rules

```python
import requests

def get_jurisdiction_rules(code, children=2, spouse=True):
    response = requests.get(
        f'https://api.heir.es/v1/jurisdictions/{code}/rules',
        params={'children': children, 'spouse': spouse},
        headers={'Authorization': f'Bearer {API_KEY}'}
    )
    return response.json()['data']

# Example: Get French rules for family with 2 children
rules = get_jurisdiction_rules('france', children=2, spouse=True)
print(f"Reserve portion: {rules['calculations']['withSpouseAndTwoChildren']['reservePortion']}")
```

### cURL - Search for Community Property States

```bash
curl -X GET "https://api.heir.es/v1/jurisdictions/usa/states?communityProperty=true" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

## Error Responses

### Jurisdiction Not Found (404)

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Jurisdiction 'atlantis' not found",
    "suggestions": ["australia", "austria", "albania"]
  }
}
```

### Invalid Parameter (400)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid region parameter",
    "received": "europpe",
    "valid": ["north_america", "latin_america", "europe", "middle_east", "asia_pacific", "africa"]
  }
}
```

---

## Caching Recommendations

Jurisdiction data is relatively static. Recommended cache TTLs:

| Endpoint | TTL |
|----------|-----|
| List jurisdictions | 24 hours |
| Jurisdiction details | 24 hours |
| Jurisdiction rules | 12 hours |
| Search results | 1 hour |

## Rate Limits

| Endpoint | Free | Pro | Enterprise |
|----------|------|-----|------------|
| List/Search | 100/hr | 1000/hr | 10000/hr |
| Details | 200/hr | 2000/hr | 20000/hr |
| Rules | 100/hr | 1000/hr | 10000/hr |
