const US_JURISDICTIONS = {
  AL: { code: 'AL', name: 'Alabama', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_100k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  AK: { code: 'AK', name: 'Alaska', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_200k_plus_three_quarters', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  AZ: { code: 'AZ', name: 'Arizona', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_half_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  AR: { code: 'AR', name: 'Arkansas', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_100k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  CA: { code: 'CA', name: 'California', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 184500, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_half_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  CO: { code: 'CO', name: 'Colorado', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 74000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_300k_plus_three_quarters', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: true, ancillaryProbateRequired: true },
  CT: { code: 'CT', name: 'Connecticut', type: 'state', hasEstateTax: true, exemption: 12920000, taxRate: 12, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_100k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  DE: { code: 'DE', name: 'Delaware', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 30000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_50k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  FL: { code: 'FL', name: 'Florida', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.3, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: true, ancillaryProbateRequired: true },
  GA: { code: 'GA', name: 'Georgia', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 0, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0, intestateSpouseShare: 'equal_with_children_min_third', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  HI: { code: 'HI', name: 'Hawaii', type: 'state', hasEstateTax: true, exemption: 5490000, taxRate: 20, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_200k_plus_three_quarters', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  ID: { code: 'ID', name: 'Idaho', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_half_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  IL: { code: 'IL', name: 'Illinois', type: 'state', hasEstateTax: true, exemption: 4000000, taxRate: 16, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  IN: { code: 'IN', name: 'Indiana', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  IA: { code: 'IA', name: 'Iowa', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  KS: { code: 'KS', name: 'Kansas', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  KY: { code: 'KY', name: 'Kentucky', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 18, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  LA: { code: 'LA', name: 'Louisiana', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0, intestateSpouseShare: 'usufruct', witnessCount: 2, notarizationRequired: true, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true, forcedHeirship: true },
  ME: { code: 'ME', name: 'Maine', type: 'state', hasEstateTax: true, exemption: 6410000, taxRate: 12, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_200k_plus_three_quarters', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  MD: { code: 'MD', name: 'Maryland', type: 'state', hasEstateTax: true, exemption: 5000000, taxRate: 16, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  MA: { code: 'MA', name: 'Massachusetts', type: 'state', hasEstateTax: true, exemption: 2000000, taxRate: 16, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_200k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  MI: { code: 'MI', name: 'Michigan', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_150k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  MN: { code: 'MN', name: 'Minnesota', type: 'state', hasEstateTax: true, exemption: 3000000, taxRate: 16, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_150k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  MS: { code: 'MS', name: 'Mississippi', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0, intestateSpouseShare: 'equal_with_children', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  MO: { code: 'MO', name: 'Missouri', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_20k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  MT: { code: 'MT', name: 'Montana', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_200k_plus_three_quarters', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  NE: { code: 'NE', name: 'Nebraska', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_100k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  NV: { code: 'NV', name: 'Nevada', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_half_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: true, ancillaryProbateRequired: true },
  NH: { code: 'NH', name: 'New Hampshire', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 10000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_250k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  NJ: { code: 'NJ', name: 'New Jersey', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_50k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  NM: { code: 'NM', name: 'New Mexico', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_quarter_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  NY: { code: 'NY', name: 'New York', type: 'state', hasEstateTax: true, exemption: 6940000, taxRate: 16, communityProperty: false, probateThreshold: 30000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_50k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  NC: { code: 'NC', name: 'North Carolina', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_60k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  ND: { code: 'ND', name: 'North Dakota', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'first_300k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  OH: { code: 'OH', name: 'Ohio', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 35000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  OK: { code: 'OK', name: 'Oklahoma', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'half_of_acquired_property', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  OR: { code: 'OR', name: 'Oregon', type: 'state', hasEstateTax: true, exemption: 1000000, taxRate: 16, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.25, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  PA: { code: 'PA', name: 'Pennsylvania', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_30k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  RI: { code: 'RI', name: 'Rhode Island', type: 'state', hasEstateTax: true, exemption: 1774583, taxRate: 16, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0, intestateSpouseShare: 'life_estate', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  SC: { code: 'SC', name: 'South Carolina', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'half', witnessCount: 3, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  SD: { code: 'SD', name: 'South Dakota', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0, intestateSpouseShare: 'first_100k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  TN: { code: 'TN', name: 'Tennessee', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.4, intestateSpouseShare: 'equal_with_children_or_all', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  TX: { code: 'TX', name: 'Texas', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_third_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  UT: { code: 'UT', name: 'Utah', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_75k_plus_half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: true, ancillaryProbateRequired: true },
  VT: { code: 'VT', name: 'Vermont', type: 'state', hasEstateTax: true, exemption: 5000000, taxRate: 16, communityProperty: false, probateThreshold: 10000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'first_25k_plus_half', witnessCount: 3, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  VA: { code: 'VA', name: 'Virginia', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.333, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  WA: { code: 'WA', name: 'Washington', type: 'state', hasEstateTax: true, exemption: 2193000, taxRate: 20, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_community_plus_half_separate', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  WV: { code: 'WV', name: 'West Virginia', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  WI: { code: 'WI', name: 'Wisconsin', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: true },
  WY: { code: 'WY', name: 'Wyoming', type: 'state', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 200000, filingDeadlineMonths: 9, supportsUPC: false, electiveShareSpouse: 0.5, intestateSpouseShare: 'half', witnessCount: 2, notarizationRequired: false, holographicWillValid: true, digitalWillValid: false, ancillaryProbateRequired: true },
  DC: { code: 'DC', name: 'District of Columbia', type: 'district', hasEstateTax: true, exemption: 4528800, taxRate: 16, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true, electiveShareSpouse: 0.5, intestateSpouseShare: 'all_if_no_descendants', witnessCount: 2, notarizationRequired: false, holographicWillValid: false, digitalWillValid: false, ancillaryProbateRequired: false }
};

const INTERNATIONAL_JURISDICTIONS = {
  UK: { code: 'UK', name: 'United Kingdom', type: 'country', hasEstateTax: true, exemption: 325000, taxRate: 40, currency: 'GBP', legalSystem: 'common_law', filingDeadlineMonths: 12, residenceNilRateBand: 175000, forcedHeirship: false, probateRequired: true, witnessCount: 2, notarizationRequired: false },
  CA_ON: { code: 'CA_ON', name: 'Canada - Ontario', type: 'province', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', legalSystem: 'common_law', filingDeadlineMonths: 12, probateFeeRate: 0.015, forcedHeirship: false, probateRequired: true, witnessCount: 2, notarizationRequired: false, capitalGainsDeemedDisposition: true },
  CA_BC: { code: 'CA_BC', name: 'Canada - British Columbia', type: 'province', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', legalSystem: 'common_law', filingDeadlineMonths: 12, probateFeeRate: 0.014, forcedHeirship: false, willsVariationAct: true, witnessCount: 2, notarizationRequired: false },
  FR: { code: 'FR', name: 'France', type: 'country', hasEstateTax: true, exemption: 100000, taxRate: 45, currency: 'EUR', legalSystem: 'civil_law', filingDeadlineMonths: 6, forcedHeirship: true, reservedPortionChildren: 0.5, reservedPortionSpouse: 0.25, notaireRequired: true, witnessCount: 2, notarizationRequired: true },
  DE: { code: 'DE', name: 'Germany', type: 'country', hasEstateTax: true, exemption: 500000, taxRate: 30, currency: 'EUR', legalSystem: 'civil_law', filingDeadlineMonths: 3, forcedHeirship: true, pflichtteelChildren: 0.5, pflichtteelSpouse: 0.25, notarizationRequired: true, witnessCount: 0 },
  AU: { code: 'AU', name: 'Australia', type: 'country', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AUD', legalSystem: 'common_law', filingDeadlineMonths: 12, forcedHeirship: false, familyProvisionClaims: true, witnessCount: 2, notarizationRequired: false },
  SG: { code: 'SG', name: 'Singapore', type: 'country', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'SGD', legalSystem: 'common_law', filingDeadlineMonths: 6, forcedHeirship: false, cpfNominationSeparate: true, muslimSuccessionActApplies: true, witnessCount: 2, notarizationRequired: false },
  AE: { code: 'AE', name: 'United Arab Emirates', type: 'country', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AED', legalSystem: 'islamic', filingDeadlineMonths: 12, forcedHeirship: true, shariaLawDefault: true, difcOption: true, witnessCount: 2, notarizationRequired: true },
  JP: { code: 'JP', name: 'Japan', type: 'country', hasEstateTax: true, exemption: 30000000, taxRate: 55, currency: 'JPY', legalSystem: 'civil_law', filingDeadlineMonths: 10, forcedHeirship: true, reservedPortionChildren: 0.5, notarizedWillPreferred: true, witnessCount: 2, notarizationRequired: false },
  BR: { code: 'BR', name: 'Brazil', type: 'country', hasEstateTax: true, exemption: 0, taxRate: 8, currency: 'BRL', legalSystem: 'civil_law', filingDeadlineMonths: 2, forcedHeirship: true, reservedPortionChildren: 0.5, inventarioRequired: true, witnessCount: 2, notarizationRequired: true }
};

const FEDERAL_RULES = {
  code: 'FEDERAL',
  name: 'Federal (United States)',
  type: 'federal',
  estateTaxExemption: 12920000,
  estateTaxTopRate: 0.40,
  gstExemption: 12920000,
  annualGiftExclusion: 18000,
  lifetimeGiftExemption: 12920000,
  portabilityAvailable: true,
  filingForm: 'IRS Form 706',
  filingDeadlineMonths: 9,
  extensionAvailableMonths: 6,
  stepUpBasis: true
};

export class JurisdictionManager {
  getJurisdictionRules(jurisdiction) {
    const code = (jurisdiction || '').toUpperCase();
    if (code === 'FEDERAL') return { ...FEDERAL_RULES, requirements: this.mapRequirements('FEDERAL') };
    if (US_JURISDICTIONS[code]) return { ...US_JURISDICTIONS[code], federalRules: FEDERAL_RULES, requirements: this.mapRequirements(code) };
    if (INTERNATIONAL_JURISDICTIONS[code]) return { ...INTERNATIONAL_JURISDICTIONS[code], requirements: this.mapRequirements(code) };
    return null;
  }

  identifyApplicableJurisdictions(estate) {
    const jurisdictions = new Set();

    if (estate.country === 'US' || estate.country === 'usa') {
      jurisdictions.add('FEDERAL');
    }

    if (estate.state) {
      jurisdictions.add(estate.state.toUpperCase());
    }

    for (const ben of (estate.beneficiaries || [])) {
      if (ben.state) jurisdictions.add(ben.state.toUpperCase());
      if (ben.country && ben.country !== 'US' && ben.country !== 'usa') {
        const intlCode = this._mapCountryCode(ben.country);
        if (intlCode) jurisdictions.add(intlCode);
      }
    }

    for (const asset of (estate.assets || [])) {
      if (asset.jurisdiction) jurisdictions.add(asset.jurisdiction.toUpperCase());
      if (asset.state) jurisdictions.add(asset.state.toUpperCase());
    }

    return Array.from(jurisdictions).map(code => ({
      code,
      ...(this.getJurisdictionRules(code) || { name: code, type: 'unknown' }),
      applicableReason: this._getApplicableReason(code, estate)
    }));
  }

  _mapCountryCode(country) {
    const map = {
      'united kingdom': 'UK', 'uk': 'UK', 'gbr': 'UK', 'gb': 'UK',
      'france': 'FR', 'fra': 'FR', 'fr': 'FR',
      'germany': 'DE', 'deu': 'DE', 'de': 'DE',
      'australia': 'AU', 'aus': 'AU', 'au': 'AU',
      'singapore': 'SG', 'sgp': 'SG', 'sg': 'SG',
      'uae': 'AE', 'are': 'AE', 'ae': 'AE',
      'japan': 'JP', 'jpn': 'JP', 'jp': 'JP',
      'brazil': 'BR', 'bra': 'BR', 'br': 'BR',
      'canada': 'CA_ON', 'can': 'CA_ON'
    };
    return map[(country || '').toLowerCase()] || null;
  }

  _getApplicableReason(code, estate) {
    if (code === 'FEDERAL') return 'Federal tax rules apply to all US estates';
    if (code === estate.state?.toUpperCase()) return 'Primary estate jurisdiction (domicile state)';
    const benStates = (estate.beneficiaries || []).map(b => b.state?.toUpperCase());
    if (benStates.includes(code)) return 'Beneficiary located in this jurisdiction';
    const assetJurisdictions = (estate.assets || []).map(a => (a.jurisdiction || a.state || '').toUpperCase());
    if (assetJurisdictions.includes(code)) return 'Assets located in this jurisdiction';
    return 'Related jurisdiction';
  }

  resolveConflicts(jurisdictions) {
    const hierarchy = ['FEDERAL', 'state', 'province', 'district', 'country', 'local'];
    const rules = jurisdictions.map(j => this.getJurisdictionRules(j)).filter(Boolean);

    rules.sort((a, b) => {
      const aIdx = hierarchy.indexOf(a.type === 'federal' ? 'FEDERAL' : a.type);
      const bIdx = hierarchy.indexOf(b.type === 'federal' ? 'FEDERAL' : b.type);
      return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    });

    const resolved = {
      primaryJurisdiction: rules[0] || null,
      additionalJurisdictions: rules.slice(1),
      conflicts: [],
      mergedRules: {}
    };

    if (rules.length > 1) {
      const estateTaxRules = rules.filter(r => r.hasEstateTax);
      if (estateTaxRules.length > 1) {
        resolved.conflicts.push({
          type: 'multiple_estate_taxes',
          description: `Estate may be subject to estate tax in ${estateTaxRules.length} jurisdictions: ${estateTaxRules.map(r => r.name).join(', ')}`,
          resolution: 'Tax credits and treaties may apply. Consult a multi-jurisdictional estate tax specialist.',
          jurisdictions: estateTaxRules.map(r => r.code)
        });
      }

      const forcedHeirshipRules = rules.filter(r => r.forcedHeirship);
      const freeTestamentaryRules = rules.filter(r => !r.forcedHeirship && r.type !== 'federal');
      if (forcedHeirshipRules.length > 0 && freeTestamentaryRules.length > 0) {
        resolved.conflicts.push({
          type: 'forced_heirship_conflict',
          description: `Conflict between forced heirship rules (${forcedHeirshipRules.map(r => r.name).join(', ')}) and free testamentary jurisdictions (${freeTestamentaryRules.map(r => r.name).join(', ')})`,
          resolution: 'Domicile at death generally determines which succession rules apply to movable property. Immovable property follows local law.',
          jurisdictions: [...forcedHeirshipRules, ...freeTestamentaryRules].map(r => r.code)
        });
      }
    }

    const mergedRules = {};
    for (const rule of [...rules].reverse()) {
      if (rule.hasEstateTax) {
        mergedRules.lowestExemption = mergedRules.lowestExemption
          ? Math.min(mergedRules.lowestExemption, rule.exemption)
          : rule.exemption;
        mergedRules.highestTaxRate = mergedRules.highestTaxRate
          ? Math.max(mergedRules.highestTaxRate, rule.taxRate)
          : rule.taxRate;
      }
      if (rule.forcedHeirship) mergedRules.forcedHeirship = true;
      mergedRules.witnessCount = Math.max(mergedRules.witnessCount || 0, rule.witnessCount || 2);
      if (rule.notarizationRequired) mergedRules.notarizationRequired = true;
      mergedRules.shortestDeadline = mergedRules.shortestDeadline
        ? Math.min(mergedRules.shortestDeadline, rule.filingDeadlineMonths || 12)
        : (rule.filingDeadlineMonths || 12);
    }
    resolved.mergedRules = mergedRules;

    return resolved;
  }

  mapRequirements(jurisdiction) {
    const code = (jurisdiction || '').toUpperCase();
    const rules = code === 'FEDERAL' ? FEDERAL_RULES : (US_JURISDICTIONS[code] || INTERNATIONAL_JURISDICTIONS[code]);
    if (!rules) return null;

    const requirements = {
      documents: [],
      filings: [],
      deadlines: [],
      notices: []
    };

    requirements.documents.push(
      { type: 'will', required: true, witnesses: rules.witnessCount || 2, notarization: rules.notarizationRequired || false },
      { type: 'power_of_attorney', required: true, notarization: true },
      { type: 'healthcare_directive', required: true, witnesses: 2 }
    );

    if (rules.hasEstateTax || rules.estateTaxExemption) {
      requirements.filings.push({
        type: 'estate_tax_return',
        form: rules.filingForm || (code === 'FEDERAL' ? 'IRS Form 706' : 'State Estate Tax Return'),
        threshold: rules.estateTaxExemption || rules.exemption || 0,
        deadlineMonths: rules.filingDeadlineMonths || 9,
        extensionMonths: rules.extensionAvailableMonths || 0
      });
    }

    requirements.deadlines.push(
      { type: 'probate_petition', description: 'File petition for probate', deadlineMonths: 3 },
      { type: 'inventory', description: 'File estate inventory', deadlineMonths: 4 },
      { type: 'creditor_notice', description: 'Publish notice to creditors', deadlineDays: 90 },
      { type: 'final_accounting', description: 'File final estate accounting', deadlineMonths: 12 }
    );

    if (rules.hasEstateTax || rules.estateTaxExemption) {
      requirements.deadlines.push({
        type: 'tax_return',
        description: `File ${rules.filingForm || 'estate tax return'}`,
        deadlineMonths: rules.filingDeadlineMonths || 9,
        extensionMonths: rules.extensionAvailableMonths || 0
      });
    }

    requirements.notices.push(
      { type: 'creditor_notice', description: 'Publish notice to creditors in local newspaper', deadlineDays: 90 },
      { type: 'beneficiary_notice', description: 'Notify all named beneficiaries of proceedings', deadlineDays: 30 }
    );

    return requirements;
  }

  getDeadlines(jurisdiction, estateType) {
    const rules = this.getJurisdictionRules(jurisdiction);
    if (!rules) return [];

    const deadlines = [
      { type: 'probate_petition', label: 'File Probate Petition', months: 3, priority: 'critical' },
      { type: 'creditor_notice', label: 'Publish Creditor Notice', days: 90, priority: 'high' },
      { type: 'inventory', label: 'File Estate Inventory', months: 4, priority: 'high' },
      { type: 'final_accounting', label: 'File Final Accounting', months: 12, priority: 'medium' },
      { type: 'distribution', label: 'Complete Distribution', months: 18, priority: 'medium' }
    ];

    if (rules.hasEstateTax || rules.estateTaxExemption) {
      deadlines.push({
        type: 'tax_return',
        label: `File ${rules.filingForm || 'Estate Tax Return'}`,
        months: rules.filingDeadlineMonths || 9,
        extensionMonths: rules.extensionAvailableMonths || 0,
        priority: 'critical'
      });
    }

    if (estateType === 'trust') {
      deadlines.push(
        { type: 'trust_notification', label: 'Send Trust Notifications to Beneficiaries', days: 60, priority: 'high' },
        { type: 'trust_tax_return', label: 'File Trust Tax Return (Form 1041)', months: 4, priority: 'high' }
      );
    }

    return deadlines.sort((a, b) => {
      const aDays = (a.months || 0) * 30 + (a.days || 0);
      const bDays = (b.months || 0) * 30 + (b.days || 0);
      return aDays - bDays;
    });
  }

  getSupportedJurisdictions() {
    const jurisdictions = [];

    jurisdictions.push({
      code: 'FEDERAL',
      name: 'Federal (United States)',
      type: 'federal',
      region: 'North America'
    });

    for (const [code, data] of Object.entries(US_JURISDICTIONS)) {
      jurisdictions.push({
        code,
        name: data.name,
        type: data.type,
        region: 'North America',
        hasEstateTax: data.hasEstateTax,
        communityProperty: data.communityProperty
      });
    }

    const regionMap = {
      UK: 'Europe', FR: 'Europe', DE: 'Europe',
      CA_ON: 'North America', CA_BC: 'North America',
      AU: 'Asia-Pacific', SG: 'Asia-Pacific', JP: 'Asia-Pacific',
      AE: 'Middle East', BR: 'South America'
    };

    for (const [code, data] of Object.entries(INTERNATIONAL_JURISDICTIONS)) {
      jurisdictions.push({
        code,
        name: data.name,
        type: data.type,
        region: regionMap[code] || 'International',
        hasEstateTax: data.hasEstateTax,
        legalSystem: data.legalSystem,
        forcedHeirship: data.forcedHeirship || false
      });
    }

    return jurisdictions;
  }

  compareJurisdictions(jurisdictionA, jurisdictionB) {
    const a = this.getJurisdictionRules(jurisdictionA);
    const b = this.getJurisdictionRules(jurisdictionB);

    if (!a || !b) {
      throw new Error(`One or both jurisdictions not found: ${jurisdictionA}, ${jurisdictionB}`);
    }

    const categories = [
      {
        category: 'Estate Tax',
        jurisdictionA: a.hasEstateTax ? `Yes (${a.taxRate}% top rate, $${(a.exemption || a.estateTaxExemption || 0).toLocaleString()} exemption)` : 'No estate tax',
        jurisdictionB: b.hasEstateTax ? `Yes (${b.taxRate}% top rate, $${(b.exemption || b.estateTaxExemption || 0).toLocaleString()} exemption)` : 'No estate tax',
        difference: a.hasEstateTax !== b.hasEstateTax ? 'major' : 'none'
      },
      {
        category: 'Probate Threshold',
        jurisdictionA: a.probateThreshold ? `$${a.probateThreshold.toLocaleString()}` : 'N/A',
        jurisdictionB: b.probateThreshold ? `$${b.probateThreshold.toLocaleString()}` : 'N/A',
        difference: (a.probateThreshold || 0) !== (b.probateThreshold || 0) ? 'minor' : 'none'
      },
      {
        category: 'Community Property',
        jurisdictionA: a.communityProperty ? 'Yes' : 'No',
        jurisdictionB: b.communityProperty ? 'Yes' : 'No',
        difference: a.communityProperty !== b.communityProperty ? 'major' : 'none'
      },
      {
        category: 'Forced Heirship',
        jurisdictionA: a.forcedHeirship ? 'Yes' : 'No',
        jurisdictionB: b.forcedHeirship ? 'Yes' : 'No',
        difference: a.forcedHeirship !== b.forcedHeirship ? 'major' : 'none'
      },
      {
        category: 'Filing Deadline',
        jurisdictionA: `${a.filingDeadlineMonths || 'N/A'} months`,
        jurisdictionB: `${b.filingDeadlineMonths || 'N/A'} months`,
        difference: (a.filingDeadlineMonths || 0) !== (b.filingDeadlineMonths || 0) ? 'minor' : 'none'
      },
      {
        category: 'Witnesses Required',
        jurisdictionA: `${a.witnessCount || 2}`,
        jurisdictionB: `${b.witnessCount || 2}`,
        difference: (a.witnessCount || 2) !== (b.witnessCount || 2) ? 'minor' : 'none'
      },
      {
        category: 'Notarization Required',
        jurisdictionA: a.notarizationRequired ? 'Yes' : 'No',
        jurisdictionB: b.notarizationRequired ? 'Yes' : 'No',
        difference: a.notarizationRequired !== b.notarizationRequired ? 'moderate' : 'none'
      },
      {
        category: 'UPC Support',
        jurisdictionA: a.supportsUPC ? 'Yes' : 'No',
        jurisdictionB: b.supportsUPC ? 'Yes' : 'No',
        difference: a.supportsUPC !== b.supportsUPC ? 'minor' : 'none'
      }
    ];

    const majorDiffs = categories.filter(c => c.difference === 'major').length;
    const recommendation = this._generateJurisdictionRecommendation(a, b, categories);

    return {
      jurisdictionA: { code: jurisdictionA, name: a.name, type: a.type },
      jurisdictionB: { code: jurisdictionB, name: b.name, type: b.type },
      categories,
      totalDifferences: categories.filter(c => c.difference !== 'none').length,
      majorDifferences: majorDiffs,
      recommendation
    };
  }

  _generateJurisdictionRecommendation(a, b, categories) {
    const reasons = [];

    if (a.hasEstateTax && !b.hasEstateTax) {
      reasons.push(`${b.name} has no estate tax, potentially saving significant taxes`);
    } else if (!a.hasEstateTax && b.hasEstateTax) {
      reasons.push(`${a.name} has no estate tax, potentially saving significant taxes`);
    } else if (a.hasEstateTax && b.hasEstateTax) {
      const aExempt = a.exemption || a.estateTaxExemption || 0;
      const bExempt = b.exemption || b.estateTaxExemption || 0;
      if (aExempt > bExempt) {
        reasons.push(`${a.name} has a higher exemption ($${aExempt.toLocaleString()} vs $${bExempt.toLocaleString()})`);
      } else if (bExempt > aExempt) {
        reasons.push(`${b.name} has a higher exemption ($${bExempt.toLocaleString()} vs $${aExempt.toLocaleString()})`);
      }
    }

    if ((a.probateThreshold || 0) > (b.probateThreshold || 0)) {
      reasons.push(`${a.name} has a higher probate threshold ($${(a.probateThreshold || 0).toLocaleString()}), potentially avoiding probate`);
    } else if ((b.probateThreshold || 0) > (a.probateThreshold || 0)) {
      reasons.push(`${b.name} has a higher probate threshold ($${(b.probateThreshold || 0).toLocaleString()}), potentially avoiding probate`);
    }

    return {
      summary: reasons.length > 0 ? reasons.join('. ') + '.' : 'Both jurisdictions have comparable estate planning rules.',
      factors: reasons,
      disclaimer: 'This comparison is for informational purposes only. Jurisdiction selection should be based on domicile and actual asset locations, not solely on tax or regulatory advantages. Consult a qualified attorney.'
    };
  }

  getJurisdictionByState(stateCode) {
    const code = (stateCode || '').toUpperCase();
    return US_JURISDICTIONS[code] || null;
  }
}

export { US_JURISDICTIONS, INTERNATIONAL_JURISDICTIONS, FEDERAL_RULES };
export default JurisdictionManager;
