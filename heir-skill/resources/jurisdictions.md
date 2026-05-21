# Jurisdictions Reference

Use this file for country-specific inheritance guidance. For the full jurisdiction dataset, consult the HEIR data source in `heirtypes/jurisdictions/` or use the HEIR API endpoint `GET /jurisdictions`.

## How to Use

1. Identify the user's primary residence and asset locations.
2. Determine legal system type (common law, civil law, Islamic, mixed).
3. Highlight forced heirship rules and testamentary freedom.
4. Note cross-border recognition risks.

## Regional Summaries (Representative)

### North America

- **United States (US)**: Common law. High testamentary freedom; elective share rules in some states.
- **Canada (CA)**: Common law/civil law (Quebec). Varies by province; family property rules apply.
- **Mexico (MX)**: Civil law. Forced heirship is common.

### Europe

- **United Kingdom (GB)**: Common law. High testamentary freedom; family provision claims possible.
- **France (FR)**: Civil law. Reserved portion for children/spouse.
- **Germany (DE)**: Civil law. Pflichtteil (mandatory share) for close heirs.
- **Spain (ES)**: Civil law. Regional variations; forced heirship common.
- **Switzerland (CH)**: Civil law. Mandatory shares with recent reforms.

### Middle East

- **Saudi Arabia (SA)**: Islamic law. Fixed shares; limited will freedom.
- **UAE (AE)**: Mixed; Sharia default with opt-in civil will regimes.
- **Turkey (TR)**: Civil law. Reserved shares for heirs.

### Asia Pacific

- **Japan (JP)**: Civil law. Statutory shares and reserved portions.
- **China (CN)**: Civil law. Family-centered inheritance principles.
- **India (IN)**: Personal law systems (Hindu, Muslim, Christian).
- **Singapore (SG)**: Common law with statutory inheritance rules.

### Latin America

- **Brazil (BR)**: Civil law. Reserved portion for forced heirs.
- **Argentina (AR)**: Civil law. Forced heirship applies.
- **Chile (CL)**: Civil law. Statutory reserved portions.

### Africa

- **South Africa (ZA)**: Mixed system; customary law impacts inheritance.
- **Nigeria (NG)**: Mixed; customary and religious law prevalent.
- **Kenya (KE)**: Mixed; statutory and customary rules.

## Country Summary Template

Use this template for a specific country:

- **Country**: Name (ISO code)
- **Legal system**: Common law / Civil law / Islamic / Mixed
- **Forced heirship**: Yes/No
- **Testamentary freedom**: High/Medium/Low
- **Key notes**: Residency, tax, cross-border recognition

## Cross-Border Considerations

- Domicile vs. nationality can change applicable law.
- Some countries do not recognize foreign wills without formalities.
- Multiple assets across jurisdictions may require parallel instruments.

## HEIR API Reference

```bash
GET https://api.heir.es/api/v1/jurisdictions
GET https://api.heir.es/api/v1/jurisdictions/{code}
```
