# HEIR Claude Skill Changelog

All notable changes to the HEIR Claude Skill are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2024-01-21

### Codename: Comprehensive Estate

Major expansion bringing the skill to production-ready status with complete jurisdiction coverage, enhanced calculators, and professional features.

### Added

#### Documentation & Content
- **Actuary AI Integration** (`resources/actuarial/`)
  - AI-driven mortality and risk modeling documentation
  - Micro-life pricing and dynamic premium concepts
  - ZK-proof health data integration architecture
  - On-chain actuarial certificate specifications

- **X402 Funeral Planning Protocol** (`resources/funeral-planning/`)
  - Complete X402 protocol specification
  - AI underwriting integration guide
  - Smart contract death verification flow
  - DeFi yield integration for pre-paid funeral plans

- **On-Chain Jurisprudence** (`resources/smart-contracts/`)
  - Jurisprudence Oracle Contract architecture
  - `IInheritanceLogic` Solidity interface specification
  - `FractionMath` library for precise calculations
  - Gas optimization strategies and storage patterns

#### Jurisdiction Coverage
- **195+ Country Pages** (`resources/jurisdictions/countries/`)
  - Comprehensive inheritance law details per country
  - Tax rates, exemptions, and forced heirship rules
  - Will formalities and probate requirements
  - International treaty applicability

- **51 US State Pages** (`resources/jurisdictions/usa-states/`)
  - State-specific inheritance rules
  - Community property vs common law classification
  - Elective share provisions
  - Estate and inheritance tax details

#### Structured Data
- **Legal Framework Rules** (`data/rules/`)
  - 11 JSON files covering all major legal systems
  - Islamic, Civil Law, Common Law, Hindu, Jewish, etc.
  - Machine-readable inheritance calculation rules

- **Jurisdiction Data** (`data/jurisdictions/`)
  - 255 JSON files with structured country data
  - Programmatic access to tax rates, exemptions
  - API-compatible data format

- **Enhanced Data Files** (`data/`)
  - `tax-rates-detailed.json` - Comprehensive tax brackets
  - `forced-heirship-rules.json` - Legitime/reserve systems
  - `formalities.json` - Will execution requirements
  - `treaties.json` - International succession treaties

#### Examples & Case Studies
- **Basic Worked Examples** (`resources/examples/`)
  - Crypto-only single person (Texas)
  - Married with children (Illinois)
  - Islamic international estate (UAE/UK/Jordan)
  - Business succession planning (Florida)
  - Dynasty trust setup (Delaware)
  - Charitable Waqf endowment (Malaysia)

- **Complex Case Studies** (`resources/examples/`)
  - Blended family conflict resolution
  - Cross-border EU estate (Germany/Switzerland/France)
  - High-net-worth optimization ($88M estate)
  - Digital nomad/pseudonymous crypto estate

#### API & Integration
- **HEIR API Documentation** (`resources/integration/`)
  - `heir-api-overview.md` - Complete API reference
  - `api-generate-contract.md` - Contract generation endpoint
  - `api-jurisdictions.md` - Jurisdiction data endpoints
  - `api-estimate-gas.md` - Gas estimation endpoint

- **MCP Integration** (`resources/integration/`)
  - `mcp-tools-reference.md` - All available MCP tools
  - `mcp-workflow-examples.md` - Multi-tool workflow patterns
  - `mcp-cursor-setup.md` - Cursor IDE configuration guide

#### Calculators
- **Enhanced Islamic Calculator** (`scripts/islamic-faraid.py`)
  - Shia/Ja'fari school support
  - Proper Awl (proportional reduction) handling
  - Radd (return of excess) with spouse options
  - Wasiyyah validation and deduction
  - Grandchildren and grandparent support
  - Comprehensive blocking (Hajb) rules

- **New: Common Law Calculator** (`scripts/common-law-distribution.py`)
  - Per stirpes distribution
  - Per capita distribution
  - Per capita at each generation (UPC)
  - Elective share by state
  - Family tree structure support

- **New: Community Property Calculator** (`scripts/community-property.py`)
  - 9 community property state support
  - Separate vs community classification
  - Quasi-community property handling
  - Commingling analysis

- **New: Federal Estate Tax Calculator** (`scripts/estate-tax-federal.py`)
  - 2024 exemption amounts
  - Portability election support
  - Marital and charitable deductions
  - 2026 sunset scenario comparison
  - GST tax calculations

- **New: Forced Heirship Calculator** (`scripts/forced-heirship.py`)
  - French réserve héréditaire
  - German Pflichtteil
  - Spanish legítima
  - Italian legittima
  - Portuguese legítima
  - Japanese iryubun
  - 8 civil law systems supported

#### Professional Features
- **Certification Program** (`resources/professional/`)
  - `certification-study-guide.md` - HCA/HCP/HCE levels
  - Comprehensive exam preparation content
  - Module-based curriculum

- **White-Label Program** (`resources/professional/`)
  - `white-label-guide.md` - Partnership tiers
  - Branding guidelines
  - Revenue model details
  - API integration guide

- **Compliance Updates** (`resources/professional/`)
  - `2024-tax-changes.md` - Current year updates
  - US federal and state changes
  - EU and international updates
  - Cryptocurrency tax treatment

### Improved

- Islamic calculator now uses Python `Fraction` for precise calculations
- Better handling of edge cases in residuary distribution
- Comprehensive blocking rules for all madhabs
- More detailed error messages and validation

### Technical Details

- **Directory Structure**: Organized into `resources/`, `data/`, and `scripts/`
- **File Count**: 500+ files total
- **Data Format**: JSON for structured data, Markdown for documentation
- **Python**: 3.8+ compatible calculators

---

## [1.0.0] - 2023-12-01

### Initial Release

- Basic skill definition
- Core legal framework descriptions
- Simple Islamic calculator
- Limited jurisdiction coverage

---

## Roadmap

### [2.1.0] - Planned

- Real-time tax rate updates via API
- Additional madhab-specific rules
- State inheritance tax calculator
- Trust comparison tool

### [3.0.0] - Future

- Multi-language support
- Live blockchain integration
- Automated compliance checking
- AI-powered will drafting assistance

---

## Contributing

See `CONTRIBUTING.md` for guidelines on contributing to the HEIR Claude Skill.

## License

Proprietary. See `LICENSE` for details.

---

*Maintained by HEIR Development Team*
*Contact: skill@heir.es*
