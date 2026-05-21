# Inheritance Rules and Flows Reference

This document outlines the specific inheritance flows and rules for each inheritance type supported by the Heir platform. Use this as a reference when building smart contracts and implementing inheritance logic.

## Table of Contents

1. [Secular Inheritance](#secular-inheritance)
2. [Islamic Law (Sharia)](#islamic-law-sharia)
3. [Jewish Law (Halacha)](#jewish-law-halacha)
4. [Civil Law](#civil-law)
5. [Common Law](#common-law)
6. [Hindu Succession](#hindu-succession)
7. [Chinese Succession](#chinese-succession)
8. [Japanese Succession](#japanese-succession)
9. [African Customary Law](#african-customary-law)
10. [Indigenous Stewardship](#indigenous-stewardship)
11. [Christian Stewardship](#christian-stewardship)

---

## Secular Inheritance

**Core Principle:** Technology-first approach with minimal legal constraints.

### Rules and Requirements:
1. **Asset Tokenization**
   - All assets must be properly tokenized on blockchain
   - Real-world assets require proof of ownership and legal tokenization
   - Digital assets can be directly transferred

2. **Smart Will Creation**
   - Clear beneficiary designation required
   - Distribution percentages must sum to 100%
   - Conditions must be objectively verifiable

3. **Automated Execution**
   - Death verification through oracle system
   - Instant transfer without probate court involvement
   - Immutable execution once conditions are met

### Implementation Notes:
- No religious or cultural constraints
- Focus on technical reliability and security
- Compatible with any jurisdiction that recognizes digital assets
- Requires robust oracle system for death verification

---

## Islamic Law (Sharia)

**Core Principle:** Compliance with Quranic inheritance laws (Fara'id).

### Rules and Requirements:

#### Fara'id Distribution:
1. **Debt Settlement Priority**
   - Funeral expenses (first priority)
   - Outstanding debts (second priority)
   - Inheritance distribution (third priority)

2. **Fixed Shares (Ashab al-Fara'id)**
   - Spouse: 1/8 (with children) or 1/4 (without children)
   - Children: 2/3 of residue (sons get double daughters' share)
   - Parents: 1/6 each (with children) or 1/3 mother, residue father (without children)
   - Siblings: Various shares based on presence of other heirs

3. **Residuary Inheritance ('Asabah)**
   - Male agnatic relatives inherit residue after fixed shares
   - Order: Sons, grandsons, father, grandfather, brothers, uncles

#### Wasiyyah (Bequest):
- Maximum 1/3 of estate to non-heirs
- Cannot exceed Quranic shares of legitimate heirs
- Charitable giving encouraged within limits

#### Waqf (Endowment):
- Assets dedicated to Allah for charitable purposes
- Permanent endowment with specific beneficiaries
- Cannot be sold, gifted, or inherited

### Implementation Notes:
- Requires family relationship verification
- Must handle complex calculations for multiple heir scenarios
- Integration with Islamic financial principles (no riba/interest)
- Option for Shariah compliance certification

---

## Jewish Law (Halacha)

**Core Principle:** Balance between Halachic requirements and civil law compliance.

### Rules and Requirements:

1. **Shtar Chatzi Zachar (Half Male Share)**
   - Validates bequests by ensuring male heirs receive at least half of what they would inherit under Halachic law
   - Allows for more equitable distribution while maintaining Halachic validity

2. **Firstborn Double Portion (Pi Shnayim)**
   - Eldest son traditionally receives double portion
   - Can be waived through proper Halachic procedures
   - Applies only to father's estate, not mother's

3. **Halachic Compliance Requirements**
   - Will must be valid under both civil and Jewish law
   - May require kosher witnesses for certain provisions
   - Consideration of get (divorce) implications for spousal inheritance

4. **Tzedakah (Charity) Provisions**
   - Strong tradition of charitable giving
   - Up to 20% for charity generally acceptable
   - Consideration for supporting Jewish education and institutions

### Implementation Notes:
- Dual compliance system (civil and Halachic)
- Optional rabbinical court integration
- Gender-sensitive handling of inheritance rules
- Integration with Jewish calendar for timing considerations

---

## Civil Law

**Core Principle:** Forced heirship with protected portions for family members.

### Rules and Requirements:

1. **Forced Heirship (Légitime)**
   - Reserved portion for protected heirs (children, sometimes spouse)
   - Typically 50-75% of estate reserved
   - Varies by jurisdiction (French, German, Spanish systems)

2. **Disposable Quota (Quotité Disponible)**
   - Freely disposable portion (25-50% typically)
   - Can be bequeathed to anyone
   - Subject to formal will requirements

3. **Calculation Rules**
   - Include lifetime gifts in calculation (rapport des libéralités)
   - Notarized will often required
   - Specific formalities for valid bequests

4. **Jurisdiction-Specific Variations**
   - **France:** 50% reserved for children
   - **Germany:** Pflichtteil system (monetary claim)
   - **Spain:** Regional variations (fueros)

### Implementation Notes:
- Requires jurisdiction detection and compliance
- Complex calculation including lifetime transfers
- May need notarization verification
- Integration with civil law requirements

---

## Common Law

**Core Principle:** Full testamentary freedom with minimal restrictions.

### Rules and Requirements:

1. **Testamentary Freedom**
   - Complete control over asset distribution
   - No forced heirship requirements
   - Can disinherit family members (with exceptions)

2. **Distribution Methods**
   - **Per Capita:** Equal division among beneficiaries
   - **Per Stirpes:** Division by family branch
   - **Per Capita at Each Generation:** Hybrid approach

3. **Trust Formation**
   - Testamentary trusts for minor children
   - Conditional distributions based on age, milestones
   - Spendthrift provisions for protection

4. **Executor Powers**
   - Broad discretion in asset management
   - Digital executor capabilities
   - Professional fiduciary options

### Implementation Notes:
- Simplest implementation from legal perspective
- Maximum flexibility for testator
- Strong smart contract capabilities
- Focus on clear condition definition

---

## Hindu Succession

**Core Principle:** Compliance with Hindu Succession Act with equal rights emphasis.

### Rules and Requirements:

1. **Class I Heirs (Priority Order)**
   - Son, daughter, widow
   - Son's/daughter's children
   - Widow of predeceased son
   - Son's widow

2. **Hindu Undivided Family (HUF) Considerations**
   - Ancestral vs. self-acquired property distinction
   - Coparcenary rights by birth
   - Karta (head of family) responsibilities

3. **Equal Rights Provisions**
   - Daughters have equal coparcenary rights (2005 Amendment)
   - Equal inheritance rights regardless of gender
   - Protection against discrimination

4. **Mitakshara vs. Dayabhaga Schools**
   - Regional law variations within India
   - Different inheritance principles
   - Property classification differences

### Implementation Notes:
- Complex property classification system
- Gender equality compliance essential
- Regional variation handling required
- Integration with Indian legal system

---

## Chinese Succession

**Core Principle:** Family harmony and lineage preservation within legal frameworks.

### Rules and Requirements:

1. **Family Trust Structure**
   - Generational wealth preservation
   - Maintain family business integrity
   - Consideration for extended family

2. **Filial Piety (Xiao) Obligations**
   - Support for elderly parents
   - Ancestor worship provisions
   - Maintenance of family graves/memorials

3. **Harmonious Division Principles**
   - Avoid family conflicts in distribution
   - Consultation with family elders
   - Face-saving distributions

4. **Business Succession Considerations**
   - Family business continuity
   - Management succession planning
   - Shareholder agreement integration

### Implementation Notes:
- Cultural sensitivity in implementation
- Integration with Chinese legal system
- Family consultation mechanisms
- Business succession complexity

---

## Japanese Succession

**Core Principle:** Ie (household) system adaptation with modern legal compliance.

### Rules and Requirements:

1. **Ie System Considerations**
   - Household/family name continuity
   - Family business preservation
   - Generational responsibility transfer

2. **Ancestral Assets Management**
   - Family altars (butsudan) and graves
   - Genealogical records preservation
   - Cultural artifact stewardship

3. **Primogeniture Options**
   - Optional eldest child preference
   - Negotiated family agreements
   - Business succession priority

4. **Modern Legal Compliance**
   - Equal inheritance rights under Japanese law
   - Gender equality requirements
   - Spouse protection provisions

### Implementation Notes:
- Balance tradition with modern law
- Cultural asset handling protocols
- Family consultation processes
- Business succession integration

---

## African Customary Law

**Core Principle:** Ubuntu philosophy and community-centered decision making.

### Rules and Requirements:

1. **Ubuntu Principles**
   - Community welfare prioritization
   - Collective family decision making
   - Interdependence recognition

2. **Family Council Authority**
   - Designated council for oversight
   - Traditional leadership involvement
   - Consensus-building processes

3. **Customary Law Integration**
   - Tribal/regional law recognition
   - Traditional authority validation
   - Cultural practice preservation

4. **Community Benefit Focus**
   - Broader community considerations
   - Social responsibility emphasis
   - Collective ownership concepts

### Implementation Notes:
- Complex customary law variations
- Community consultation requirements
- Traditional authority integration
- Cultural sensitivity essential

---

## Indigenous Stewardship

**Core Principle:** Custodianship and community benefit rather than individual ownership.

### Rules and Requirements:

1. **Custodianship vs. Ownership**
   - Responsibility transfer, not ownership transfer
   - Seven-generation thinking
   - Land and resource stewardship

2. **Communal Benefit Priority**
   - Community welfare over individual gain
   - Future generation considerations
   - Cultural preservation obligations

3. **Oral Tradition Integration**
   - Video testimonies acceptance
   - Elder consultation requirements
   - Traditional knowledge transfer

4. **Environmental Stewardship**
   - Land use responsibility
   - Resource conservation obligations
   - Sacred site protection

### Implementation Notes:
- Non-ownership transfer mechanisms
- Community consultation protocols
- Environmental compliance tracking
- Cultural practice integration

---

## Christian Stewardship

**Core Principle:** Biblical stewardship principles with family provision emphasis.

### Rules and Requirements:

1. **Biblical Stewardship Foundation**
   - Wealth as God-given trust
   - Responsible resource management
   - Accountability to God and community

2. **Tithing and Charitable Giving**
   - Church support prioritization
   - Charitable organization bequests
   - Kingdom work advancement

3. **Family Provision (1 Timothy 5:8)**
   - Family member care priority
   - Widow and orphan protection
   - Extended family consideration

4. **Christian Values Integration**
   - Justice and mercy balance
   - Generosity encouragement
   - Wise resource allocation

### Implementation Notes:
- Scripture-based validation systems
- Church/ministry integration capabilities
- Charitable giving optimization
- Family provision verification

---

## Implementation Guidelines

### General Principles Across All Types:

1. **Legal Compliance**
   - Jurisdiction-specific law adherence
   - Regular legal framework updates
   - Professional legal integration

2. **Cultural Sensitivity**
   - Respectful implementation of traditions
   - Community consultation where appropriate
   - Educational resources for users

3. **Technical Excellence**
   - Robust smart contract implementation
   - Comprehensive testing protocols
   - Security audit requirements

4. **User Experience**
   - Clear guidance for each inheritance type
   - Educational content and examples
   - Professional consultation recommendations

### Smart Contract Considerations:

- **Modularity:** Each inheritance type should be implementable as separate modules
- **Upgradability:** Contracts should allow for legal framework updates
- **Oracle Integration:** Reliable external data sources for legal compliance
- **Multi-jurisdiction Support:** Handle cross-border inheritance scenarios
- **Emergency Procedures:** Override mechanisms for critical situations

---

## Conclusion

This reference guide provides the foundation for implementing culturally and legally appropriate inheritance solutions. Each inheritance type requires careful attention to its specific requirements while maintaining the technical excellence and security standards essential for blockchain-based inheritance systems.

Regular updates to this document are necessary as legal frameworks evolve and cultural understanding deepens. Professional legal consultation is recommended for complex scenarios in each jurisdiction.