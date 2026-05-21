/**
 * Comprehensive Jurisdiction Data
 * Used for advisor matching and legal requirements
 */

// US States with estate planning specifics
export const US_STATES = {
  AL: { name: 'Alabama', communityProperty: false, electronicWill: false, notarizedWill: false },
  AK: { name: 'Alaska', communityProperty: true, electronicWill: false, notarizedWill: true }, // Opt-in community property
  AZ: { name: 'Arizona', communityProperty: true, electronicWill: true, notarizedWill: true },
  AR: { name: 'Arkansas', communityProperty: false, electronicWill: false, notarizedWill: false },
  CA: { name: 'California', communityProperty: true, electronicWill: false, notarizedWill: true },
  CO: { name: 'Colorado', communityProperty: false, electronicWill: true, notarizedWill: true },
  CT: { name: 'Connecticut', communityProperty: false, electronicWill: false, notarizedWill: false },
  DE: { name: 'Delaware', communityProperty: false, electronicWill: false, notarizedWill: false },
  DC: { name: 'District of Columbia', communityProperty: false, electronicWill: false, notarizedWill: false },
  FL: { name: 'Florida', communityProperty: false, electronicWill: true, notarizedWill: true, homesteadProtection: true },
  GA: { name: 'Georgia', communityProperty: false, electronicWill: false, notarizedWill: false },
  HI: { name: 'Hawaii', communityProperty: false, electronicWill: false, notarizedWill: false },
  ID: { name: 'Idaho', communityProperty: true, electronicWill: false, notarizedWill: false },
  IL: { name: 'Illinois', communityProperty: false, electronicWill: true, notarizedWill: false },
  IN: { name: 'Indiana', communityProperty: false, electronicWill: true, notarizedWill: false },
  IA: { name: 'Iowa', communityProperty: false, electronicWill: false, notarizedWill: false },
  KS: { name: 'Kansas', communityProperty: false, electronicWill: false, notarizedWill: false },
  KY: { name: 'Kentucky', communityProperty: false, electronicWill: false, notarizedWill: false },
  LA: { name: 'Louisiana', communityProperty: true, electronicWill: false, notarizedWill: true, civilLaw: true, forcedHeirship: true },
  ME: { name: 'Maine', communityProperty: false, electronicWill: false, notarizedWill: false },
  MD: { name: 'Maryland', communityProperty: false, electronicWill: true, notarizedWill: false },
  MA: { name: 'Massachusetts', communityProperty: false, electronicWill: false, notarizedWill: false },
  MI: { name: 'Michigan', communityProperty: false, electronicWill: false, notarizedWill: false },
  MN: { name: 'Minnesota', communityProperty: false, electronicWill: false, notarizedWill: false },
  MS: { name: 'Mississippi', communityProperty: false, electronicWill: false, notarizedWill: false },
  MO: { name: 'Missouri', communityProperty: false, electronicWill: false, notarizedWill: false },
  MT: { name: 'Montana', communityProperty: false, electronicWill: false, notarizedWill: false },
  NE: { name: 'Nebraska', communityProperty: false, electronicWill: false, notarizedWill: false },
  NV: { name: 'Nevada', communityProperty: true, electronicWill: true, notarizedWill: true },
  NH: { name: 'New Hampshire', communityProperty: false, electronicWill: false, notarizedWill: false },
  NJ: { name: 'New Jersey', communityProperty: false, electronicWill: false, notarizedWill: false },
  NM: { name: 'New Mexico', communityProperty: true, electronicWill: false, notarizedWill: false },
  NY: { name: 'New York', communityProperty: false, electronicWill: false, notarizedWill: false, electiveShare: true },
  NC: { name: 'North Carolina', communityProperty: false, electronicWill: false, notarizedWill: true },
  ND: { name: 'North Dakota', communityProperty: false, electronicWill: true, notarizedWill: false },
  OH: { name: 'Ohio', communityProperty: false, electronicWill: false, notarizedWill: false },
  OK: { name: 'Oklahoma', communityProperty: false, electronicWill: false, notarizedWill: false },
  OR: { name: 'Oregon', communityProperty: false, electronicWill: false, notarizedWill: false },
  PA: { name: 'Pennsylvania', communityProperty: false, electronicWill: false, notarizedWill: false },
  PR: { name: 'Puerto Rico', communityProperty: true, electronicWill: false, civilLaw: true, forcedHeirship: true },
  RI: { name: 'Rhode Island', communityProperty: false, electronicWill: false, notarizedWill: false },
  SC: { name: 'South Carolina', communityProperty: false, electronicWill: false, notarizedWill: false },
  SD: { name: 'South Dakota', communityProperty: false, electronicWill: false, notarizedWill: false },
  TN: { name: 'Tennessee', communityProperty: true, electronicWill: false, notarizedWill: false }, // Opt-in
  TX: { name: 'Texas', communityProperty: true, electronicWill: true, notarizedWill: true, independentAdmin: true },
  UT: { name: 'Utah', communityProperty: false, electronicWill: true, notarizedWill: false },
  VT: { name: 'Vermont', communityProperty: false, electronicWill: false, notarizedWill: false },
  VA: { name: 'Virginia', communityProperty: false, electronicWill: true, notarizedWill: false },
  WA: { name: 'Washington', communityProperty: true, electronicWill: true, notarizedWill: false },
  WV: { name: 'West Virginia', communityProperty: false, electronicWill: false, notarizedWill: false },
  WI: { name: 'Wisconsin', communityProperty: true, electronicWill: false, notarizedWill: false }, // Marital property
  WY: { name: 'Wyoming', communityProperty: false, electronicWill: false, notarizedWill: false }
};

// Countries with their legal systems and estate planning characteristics
export const COUNTRIES = {
  // Common Law Countries
  US: { name: 'United States', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  UK: { name: 'United Kingdom', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  CA: { name: 'Canada', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  AU: { name: 'Australia', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  NZ: { name: 'New Zealand', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  IE: { name: 'Ireland', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  SG: { name: 'Singapore', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  HK: { name: 'Hong Kong', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  IN: { name: 'India', legalSystem: 'common_law', testamentaryFreedom: true, trustRecognition: true },
  MY: { name: 'Malaysia', legalSystem: 'mixed_system', testamentaryFreedom: false, islamicLaw: true },
  PH: { name: 'Philippines', legalSystem: 'mixed_system', forcedHeirship: true },
  NG: { name: 'Nigeria', legalSystem: 'common_law', testamentaryFreedom: true },
  KE: { name: 'Kenya', legalSystem: 'common_law', testamentaryFreedom: true },
  ZA: { name: 'South Africa', legalSystem: 'mixed_system', testamentaryFreedom: true },

  // Civil Law Countries
  FR: { name: 'France', legalSystem: 'civil_law', forcedHeirship: true, reserveHereditaire: true },
  DE: { name: 'Germany', legalSystem: 'civil_law', forcedHeirship: true, pflichteil: true },
  IT: { name: 'Italy', legalSystem: 'civil_law', forcedHeirship: true },
  ES: { name: 'Spain', legalSystem: 'civil_law', forcedHeirship: true, legitima: true },
  PT: { name: 'Portugal', legalSystem: 'civil_law', forcedHeirship: true },
  NL: { name: 'Netherlands', legalSystem: 'civil_law', forcedHeirship: true },
  BE: { name: 'Belgium', legalSystem: 'civil_law', forcedHeirship: true },
  AT: { name: 'Austria', legalSystem: 'civil_law', forcedHeirship: true },
  CH: { name: 'Switzerland', legalSystem: 'civil_law', forcedHeirship: true, cantonalVariation: true },
  BR: { name: 'Brazil', legalSystem: 'civil_law', forcedHeirship: true },
  MX: { name: 'Mexico', legalSystem: 'civil_law', forcedHeirship: true },
  AR: { name: 'Argentina', legalSystem: 'civil_law', forcedHeirship: true },
  JP: { name: 'Japan', legalSystem: 'civil_law', forcedHeirship: true },
  KR: { name: 'South Korea', legalSystem: 'civil_law', forcedHeirship: true },
  TW: { name: 'Taiwan', legalSystem: 'civil_law', forcedHeirship: true },
  PL: { name: 'Poland', legalSystem: 'civil_law', forcedHeirship: true },
  RU: { name: 'Russia', legalSystem: 'civil_law', forcedHeirship: true },

  // Islamic Law Countries
  SA: { name: 'Saudi Arabia', legalSystem: 'islamic_law', shariaInheritance: true, faraidRules: true },
  AE: { name: 'United Arab Emirates', legalSystem: 'mixed_system', shariaDefault: true, optOutAvailable: true },
  QA: { name: 'Qatar', legalSystem: 'mixed_system', shariaDefault: true },
  KW: { name: 'Kuwait', legalSystem: 'mixed_system', shariaDefault: true },
  BH: { name: 'Bahrain', legalSystem: 'mixed_system', shariaDefault: true },
  OM: { name: 'Oman', legalSystem: 'islamic_law', shariaInheritance: true },
  EG: { name: 'Egypt', legalSystem: 'mixed_system', shariaDefault: true },
  JO: { name: 'Jordan', legalSystem: 'mixed_system', shariaDefault: true },
  ID: { name: 'Indonesia', legalSystem: 'mixed_system', religousOption: true },
  PK: { name: 'Pakistan', legalSystem: 'islamic_law', shariaDefault: true },
  BD: { name: 'Bangladesh', legalSystem: 'mixed_system', shariaDefault: true },
  TR: { name: 'Turkey', legalSystem: 'civil_law', forcedHeirship: true }
};

// Professional licensing requirements by jurisdiction
export const LICENSING_REQUIREMENTS = {
  US: {
    attorney: { requiredBy: 'state', verificationUrl: 'state_bar_lookup' },
    cpa: { requiredBy: 'state', verificationUrl: 'state_board_lookup' },
    cfp: { requiredBy: 'national', verificationUrl: 'https://www.cfp.net/verify-a-cfp-professional' },
    insurance: { requiredBy: 'state', verificationUrl: 'state_insurance_dept' }
  },
  UK: {
    solicitor: { requiredBy: 'national', verificationUrl: 'https://www.sra.org.uk/consumers/solicitor-check/' },
    barrister: { requiredBy: 'national', verificationUrl: 'https://www.barcouncil.org.uk/' },
    accountant: { requiredBy: 'professional_body', bodies: ['ICAEW', 'ACCA', 'ICAS'] }
  },
  CA: {
    lawyer: { requiredBy: 'province', verificationUrl: 'provincial_law_society' },
    cpa: { requiredBy: 'province', verificationUrl: 'cpa_provincial' }
  },
  AU: {
    lawyer: { requiredBy: 'state_territory', verificationUrl: 'state_law_society' },
    accountant: { requiredBy: 'professional_body', bodies: ['CA ANZ', 'CPA Australia'] }
  },
  AE: {
    lawyer: { requiredBy: 'federal', localPartnerRequired: true },
    accountant: { requiredBy: 'mof', verificationUrl: 'ministry_of_finance' }
  }
};

// Languages commonly needed for estate planning by region
export const REGIONAL_LANGUAGES = {
  US: ['en', 'es', 'zh', 'vi', 'ko', 'tl'],
  UK: ['en', 'cy', 'gd'],
  CA: ['en', 'fr'],
  AE: ['ar', 'en', 'hi', 'ur'],
  SA: ['ar', 'en'],
  FR: ['fr', 'en'],
  DE: ['de', 'en'],
  JP: ['ja', 'en'],
  BR: ['pt', 'en'],
  MX: ['es', 'en']
};

// Estate tax thresholds (in USD equivalent, 2024)
export const ESTATE_TAX_THRESHOLDS = {
  US: { federal: 12920000, stateVaries: true },
  UK: { threshold: 500000, residence_nil_rate: 175000 }, // Converted from GBP
  FR: { childExemption: 100000 },
  DE: { childExemption: 400000, spouseExemption: 500000 },
  JP: { basicExemption: 300000, perHeirExemption: 60000 },
  AU: { noEstateTax: true },
  CA: { noEstateTax: true, deemedDisposition: true },
  SG: { noEstateTax: true },
  AE: { noEstateTax: true },
  CH: { cantonalRates: true }
};

// Get jurisdiction requirements
export function getJurisdictionRequirements(country, state = null) {
  const countryData = COUNTRIES[country];
  if (!countryData) return null;

  const result = {
    country,
    countryName: countryData.name,
    legalSystem: countryData.legalSystem,
    ...countryData
  };

  // Add US state-specific data
  if (country === 'US' && state && US_STATES[state]) {
    result.state = state;
    result.stateName = US_STATES[state].name;
    result.stateRequirements = US_STATES[state];
  }

  // Add licensing requirements
  if (LICENSING_REQUIREMENTS[country]) {
    result.licensingRequirements = LICENSING_REQUIREMENTS[country];
  }

  // Add tax thresholds
  if (ESTATE_TAX_THRESHOLDS[country]) {
    result.estateTax = ESTATE_TAX_THRESHOLDS[country];
  }

  // Add regional languages
  if (REGIONAL_LANGUAGES[country]) {
    result.commonLanguages = REGIONAL_LANGUAGES[country];
  }

  return result;
}

// Check if advisor is qualified for jurisdiction
export function isQualifiedForJurisdiction(advisor, country, state = null) {
  if (!advisor.jurisdictions?.length) return false;

  return advisor.jurisdictions.some(j => {
    if (j.country !== country) return false;
    if (!j.isLicensed) return false;
    if (state && j.state && j.state !== state) return false;
    return true;
  });
}

export default {
  US_STATES,
  COUNTRIES,
  LICENSING_REQUIREMENTS,
  REGIONAL_LANGUAGES,
  ESTATE_TAX_THRESHOLDS,
  getJurisdictionRequirements,
  isQualifiedForJurisdiction
};

