# Professional Credential Verification APIs

This document outlines the APIs and services available for verifying professional credentials on the HEIR platform.

## Overview

When professionals apply to join our advisor network, we need to verify their credentials are legitimate. This document covers:
1. Available verification APIs by profession type
2. Integration recommendations
3. Manual verification fallbacks

---

## 1. Attorney / Lawyer Verification

### United States

#### State Bar Associations
Most US states provide free online attorney lookup tools. These can be scraped or accessed via unofficial APIs:

| State | Lookup URL | Notes |
|-------|-----------|-------|
| California | https://apps.calbar.ca.gov/attorney/LicenseeSearch/QuickSearch | Largest US bar |
| New York | https://iapps.courts.state.ny.us/attorneyservices/search | |
| Texas | https://www.texasbar.com/AM/Template.cfm?Section=Find_A_Lawyer | |
| Florida | https://www.floridabar.org/directories/find-mbr/ | |

#### ABA (American Bar Association)
- No public API available
- Membership database not publicly accessible
- Consider partnering for verification access

#### Third-Party Services

**Martindale-Hubbell / Avvo**
- Aggregated lawyer profiles
- No public verification API
- Contact for enterprise partnerships

**Certemy** (https://certemy.com)
- Primary source verification
- Automated license tracking
- API available for enterprise clients
- Covers attorneys, CPAs, healthcare professionals

### United Kingdom

**Solicitors Regulation Authority (SRA)**
- https://www.sra.org.uk/consumers/register/
- Public lookup available
- No official API, but can verify manually

**Bar Standards Board**
- https://www.barstandardsboard.org.uk/for-the-public/search-a-barristers-record.html
- Barrister verification

### UAE

**Dubai Legal Affairs Department**
- Licensing for advocates in Dubai
- Contact for verification process

**DIFC Courts**
- Registered practitioners list
- https://www.difccourts.ae/

**ADGM Courts**
- Registered legal practitioners
- https://www.adgm.com/

---

## 2. CPA / Accountant Verification

### United States

**AICPA (American Institute of CPAs)**
- No public verification API
- Members can be verified via membership lookup

**State Boards of Accountancy**
Each state has its own board:
- https://nasba.org/stateboards/

**NASBA (National Association of State Boards of Accountancy)**
- CPAverify: https://cpaverify.org/
- Free public CPA lookup tool
- Covers all US jurisdictions
- **Recommended primary source**

### United Kingdom

**ICAEW** (Institute of Chartered Accountants in England and Wales)
- https://find.icaew.com/
- Member verification available

**ACCA**
- https://www.accaglobal.com/gb/en/member/find-an-accountant.html

### UAE / GCC

**UAE Ministry of Economy**
- Licensed accountant registry

---

## 3. Certified Financial Planner (CFP®) Verification

**CFP Board** (https://www.cfp.net)
- Official verification tool: https://www.letsmakeaplan.org/
- Searches all CFP® certificants
- **Primary source for CFP verification**

**International CFP Boards**
- Each country has its own CFP board
- FPSB (Financial Planning Standards Board) maintains global standards

---

## 4. Universal Verification Services

### Certemy
- Website: https://certemy.com
- Features:
  - Primary source verification
  - Real-time license tracking
  - Supports multiple professions
  - API available
- Best for: Large-scale automated verification

### Medallion
- Website: https://medallion.co
- Features:
  - Provider credential verification
  - Healthcare-focused but expanding
  - REST API available
- Documentation: https://docs.medallion.co/

### Success.ai Licensed Professionals API
- Website: https://success.ai
- Features:
  - AI-validated credentials
  - Multiple profession types
  - Real-time data

### Truework
- Website: https://truework.com
- Features:
  - Employment and income verification
  - Can verify current employer/firm

---

## 5. Manual Verification Process

For jurisdictions or professions without API access:

### Step 1: Document Collection
- Request scanned copy of license/certificate
- Photo ID matching license name
- Proof of good standing (dated within 30 days)

### Step 2: Primary Source Check
- Call/email issuing authority directly
- Verify license number, status, and name
- Document verification date and method

### Step 3: Secondary Verification
- LinkedIn profile review
- Firm website bio
- Professional association memberships
- Published articles/case work

### Step 4: Flag for Review
- Mark verification method in database
- Set review reminder based on license expiry

---

## 6. Implementation Recommendations

### Phase 1: Manual + Self-Service (Current)
1. Applicant provides license numbers
2. Admin team verifies via public lookups
3. Store verification status and date
4. Re-verify annually

### Phase 2: Semi-Automated
1. Integrate CPAverify for accountants
2. Integrate CFP Board lookup for planners
3. Build scrapers for major state bars
4. Automate status checks

### Phase 3: Full Automation
1. Partner with Certemy or Medallion
2. API-based verification on application
3. Automated license monitoring
4. Instant verification badges

---

## 7. Database Schema Additions

```javascript
// AdvisorProfile model additions
credentials: {
  // Per jurisdiction
  jurisdictions: [{
    country: String,
    state: String,
    licenseNumber: String,
    licenseType: String, // 'bar', 'cpa', 'cfp', etc.
    issueDate: Date,
    expiryDate: Date,
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'failed', 'expired'],
      default: 'pending'
    },
    verificationMethod: {
      type: String,
      enum: ['api', 'manual', 'document', 'self_reported']
    },
    verifiedAt: Date,
    verifiedBy: String, // admin user or 'system'
    primarySourceUrl: String,
    notes: String
  }]
}
```

---

## 8. API Integration Examples

### CPAverify Lookup (Web Scraping)
```javascript
// Note: This would need to be implemented with proper rate limiting
async function verifyCPA(licenseNumber, state) {
  const response = await fetch(`https://cpaverify.org/search?license=${licenseNumber}&state=${state}`);
  // Parse response to extract verification status
  return {
    verified: true/false,
    name: '...',
    status: 'active/inactive',
    expiryDate: '...'
  };
}
```

### Certemy API (Enterprise)
```javascript
// Requires enterprise agreement
const certemy = new CertemyClient({ apiKey: process.env.CERTEMY_API_KEY });

async function verifyLicense(type, licenseNumber, state) {
  const result = await certemy.verify({
    licenseType: type,
    licenseNumber: licenseNumber,
    jurisdiction: state
  });
  return result;
}
```

---

## 9. Cost Considerations

| Service | Pricing Model | Est. Cost |
|---------|--------------|-----------|
| Manual verification | Staff time | ~30 min/applicant |
| CPAverify | Free | $0 |
| CFP Board lookup | Free | $0 |
| State Bar lookups | Free | $0 |
| Certemy | Per verification | $5-15/check |
| Medallion | Per verification | Contact for quote |

---

## 10. Security & Privacy

- Store license numbers encrypted
- Log all verification attempts
- Implement rate limiting on verification endpoints
- GDPR/CCPA compliance for storing professional data
- Provide data deletion on request

---

## Next Steps

1. **Immediate**: Implement manual verification workflow
2. **Short-term**: Build scrapers for top 10 US state bars
3. **Medium-term**: Integrate CPAverify and CFP Board
4. **Long-term**: Evaluate Certemy/Medallion partnership

---

*Last updated: January 2026*

