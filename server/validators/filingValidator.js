/**
 * Filing Validation Schemas
 * 
 * Strict validation for government filings following LegalZoom patterns:
 * - Pre-submission validation to prevent rejections
 * - State-specific rule enforcement
 * - Address standardization
 * - Data normalization
 */

import { z } from 'zod';

// =============================================================================
// Common Schemas
// =============================================================================

/**
 * US State codes
 */
const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC', 'PR', 'GU', 'VI', 'AS', 'MP'
];

const stateCodeSchema = z.enum(US_STATES);

/**
 * Phone number with various formats accepted
 */
const phoneSchema = z.string()
  .regex(/^[\d\s\-\(\)\+\.]+$/, 'Invalid phone number format')
  .transform(val => val.replace(/[^\d]/g, '')) // Normalize to digits only
  .refine(val => val.length >= 10 && val.length <= 15, 'Phone number must be 10-15 digits');

/**
 * Email validation with common edge cases
 */
const emailSchema = z.string()
  .email('Invalid email format')
  .max(254, 'Email too long')
  .transform(val => val.toLowerCase().trim());

/**
 * ZIP code (US format: 5 or 9 digits)
 */
const zipCodeSchema = z.string()
  .regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format (use 12345 or 12345-6789)');

/**
 * Standard US mailing address
 */
const addressSchema = z.object({
  street1: z.string().min(1, 'Street address is required').max(100),
  street2: z.string().max(100).optional(),
  city: z.string().min(1, 'City is required').max(50),
  state: stateCodeSchema,
  zip: zipCodeSchema,
  country: z.string().default('USA')
}).transform(data => ({
  ...data,
  // Standardize city capitalization
  city: data.city.split(' ').map(w => 
    w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  ).join(' ')
}));

/**
 * Person/Individual name
 */
const personNameSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  middleName: z.string().max(50).optional(),
  lastName: z.string().min(1, 'Last name is required').max(50),
  suffix: z.enum(['Jr.', 'Sr.', 'II', 'III', 'IV', 'V', 'Esq.', 'MD', 'PhD']).optional()
}).transform(data => ({
  ...data,
  fullName: [data.firstName, data.middleName, data.lastName, data.suffix]
    .filter(Boolean)
    .join(' ')
}));

/**
 * Registered Agent information
 */
const registeredAgentSchema = z.object({
  type: z.enum(['individual', 'commercial']),
  name: z.string().min(1, 'Registered agent name is required'),
  address: addressSchema,
  phone: phoneSchema.optional(),
  email: emailSchema.optional(),
  // For commercial agents
  serviceCompany: z.string().optional(),
  agentNumber: z.string().optional()
});

// =============================================================================
// Business Formation Schemas
// =============================================================================

/**
 * Entity name suffixes by type
 */
const ENTITY_SUFFIXES = {
  llc: ['LLC', 'L.L.C.', 'Limited Liability Company', 'Ltd. Liability Co.', 'Limited Company', 'LC', 'L.C.'],
  corporation: ['Inc.', 'Inc', 'Incorporated', 'Corp.', 'Corp', 'Corporation', 'Co.', 'Company'],
  nonprofit: ['Inc.', 'Incorporated', 'Corp.', 'Corporation', 'Foundation', 'Association']
};

/**
 * Entity name validation with suffix check
 */
const entityNameSchema = (entityType) => z.string()
  .min(1, 'Entity name is required')
  .max(200, 'Entity name too long')
  .refine(name => {
    const suffixes = ENTITY_SUFFIXES[entityType] || [];
    if (suffixes.length === 0) return true;
    
    const upperName = name.toUpperCase();
    return suffixes.some(suffix => 
      upperName.endsWith(suffix.toUpperCase()) ||
      upperName.includes(` ${suffix.toUpperCase()}`)
    );
  }, `Entity name must include proper designation: ${ENTITY_SUFFIXES[entityType]?.join(', ')}`);

/**
 * LLC Formation Data Schema
 */
export const llcFormationSchema = z.object({
  // Entity Information
  entityName: entityNameSchema('llc'),
  alternateNames: z.array(z.string()).max(3).optional(),
  
  // Purpose
  purpose: z.string()
    .min(10, 'Purpose must be at least 10 characters')
    .max(500)
    .default('To engage in any lawful act or activity for which limited liability companies may be formed.'),
  
  // Duration
  duration: z.enum(['perpetual', 'specific']).default('perpetual'),
  dissolutionDate: z.string().datetime().optional(), // Required if duration is 'specific'
  
  // Management Structure
  managementType: z.enum(['member-managed', 'manager-managed']),
  managers: z.array(z.object({
    name: z.string().min(1),
    title: z.string().optional(),
    address: addressSchema.optional()
  })).optional(),
  
  // Members/Organizers
  organizer: z.object({
    type: z.enum(['individual', 'entity']),
    name: z.union([personNameSchema, z.string()]),
    address: addressSchema,
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    signatureRequired: z.boolean().default(true)
  }),
  
  // Initial Members (optional at formation in many states)
  members: z.array(z.object({
    type: z.enum(['individual', 'entity']),
    name: z.string().min(1),
    address: addressSchema.optional(),
    ownershipPercentage: z.number().min(0).max(100).optional(),
    capitalContribution: z.number().min(0).optional()
  })).optional(),
  
  // Registered Agent
  registeredAgent: registeredAgentSchema,
  
  // Principal Office
  principalOffice: addressSchema.optional(),
  
  // Series LLC (Delaware, Texas, etc.)
  isSeriesLLC: z.boolean().default(false),
  
  // Operating Agreement
  hasOperatingAgreement: z.boolean().default(false),
  operatingAgreementDate: z.string().datetime().optional(),
  
  // Additional State-Specific Fields
  effectiveDate: z.string().datetime().optional(), // Delayed effective date
  fiscalYearEnd: z.enum(['12/31', '03/31', '06/30', '09/30']).optional()
}).refine(data => {
  // If manager-managed, must have at least one manager
  if (data.managementType === 'manager-managed') {
    return data.managers && data.managers.length > 0;
  }
  return true;
}, 'Manager-managed LLCs require at least one manager');

/**
 * Corporation Formation Data Schema
 */
export const corporationFormationSchema = z.object({
  // Entity Information
  entityName: entityNameSchema('corporation'),
  alternateNames: z.array(z.string()).max(3).optional(),
  
  // Corporation Type
  corporationType: z.enum(['c-corp', 's-corp', 'benefit-corp', 'professional']).default('c-corp'),
  
  // Purpose
  purpose: z.string()
    .min(10)
    .max(500)
    .default('To engage in any lawful act or activity for which corporations may be organized.'),
  
  // Stock Structure
  sharesAuthorized: z.number().int().min(1, 'Must authorize at least 1 share').max(100000000000),
  parValue: z.number().min(0).optional(), // Some states allow no-par
  stockClasses: z.array(z.object({
    className: z.string().min(1),
    sharesAuthorized: z.number().int().min(1),
    parValue: z.number().min(0).optional(),
    votingRights: z.boolean().default(true),
    preferences: z.string().optional()
  })).optional(),
  
  // Incorporator
  incorporator: z.object({
    type: z.enum(['individual', 'entity']),
    name: z.union([personNameSchema, z.string()]),
    address: addressSchema,
    email: emailSchema.optional(),
    signatureRequired: z.boolean().default(true)
  }),
  
  // Initial Directors (required in some states)
  initialDirectors: z.array(z.object({
    name: z.string().min(1),
    address: addressSchema.optional()
  })).optional(),
  
  // Officers (optional at incorporation)
  officers: z.array(z.object({
    title: z.enum(['President', 'CEO', 'Secretary', 'Treasurer', 'CFO', 'COO', 'Vice President']),
    name: z.string().min(1),
    address: addressSchema.optional()
  })).optional(),
  
  // Registered Agent
  registeredAgent: registeredAgentSchema,
  
  // Principal Office
  principalOffice: addressSchema.optional(),
  
  // Close Corporation election (some states)
  isCloseCorporation: z.boolean().default(false),
  
  // Effective Date
  effectiveDate: z.string().datetime().optional(),
  
  // Fiscal Year
  fiscalYearEnd: z.string().regex(/^\d{2}\/\d{2}$/).optional()
});

/**
 * Trust Registration Schema (for states that require it)
 */
export const trustRegistrationSchema = z.object({
  trustName: z.string().min(1, 'Trust name is required').max(200),
  trustType: z.enum(['revocable', 'irrevocable', 'testamentary', 'charitable', 'special_needs', 'spendthrift']),
  
  // Grantor/Settlor
  grantor: z.object({
    name: personNameSchema,
    address: addressSchema,
    ssn: z.string().regex(/^\d{3}-\d{2}-\d{4}$/, 'SSN format: XXX-XX-XXXX').optional(),
    dateOfBirth: z.string().datetime().optional()
  }),
  
  // Trustees
  trustees: z.array(z.object({
    type: z.enum(['individual', 'corporate']),
    name: z.string().min(1),
    address: addressSchema.optional(),
    isPrimary: z.boolean().default(false),
    successorOrder: z.number().int().min(0).optional()
  })).min(1, 'At least one trustee is required'),
  
  // Trust Details
  creationDate: z.string().datetime(),
  situs: stateCodeSchema, // Governing state
  
  // For revocable trusts
  isAmendable: z.boolean().default(true),
  
  // Registration specifics
  registeredAgent: registeredAgentSchema.optional() // Some states require for certain trust types
});

// =============================================================================
// Deed Recording Schemas
// =============================================================================

/**
 * Legal property description
 */
const propertyDescriptionSchema = z.object({
  type: z.enum(['metes_bounds', 'lot_block', 'government_survey', 'informal']),
  description: z.string().min(10, 'Property description required'),
  parcelNumber: z.string().optional(),
  assessorParcelNumber: z.string().optional()
});

/**
 * Deed Recording Schema
 */
export const deedRecordingSchema = z.object({
  // Deed Type
  deedType: z.enum([
    'warranty_deed',          // Full warranty
    'special_warranty_deed',  // Limited warranty
    'quit_claim_deed',        // No warranty
    'grant_deed',             // CA specific
    'bargain_sale_deed',      // Limited covenants
    'fiduciary_deed',         // Executor/trustee
    'life_estate_deed',       // Life estate
    'tod_deed',               // Transfer on death
    'lady_bird_deed'          // Enhanced life estate
  ]),
  
  // Grantor (seller/transferor)
  grantor: z.object({
    type: z.enum(['individual', 'married_couple', 'entity', 'trust', 'estate']),
    name: z.string().min(1, 'Grantor name is required'),
    // For married couples
    spouseName: z.string().optional(),
    // For entities
    entityType: z.string().optional(),
    authorizedSigner: z.string().optional(),
    signerTitle: z.string().optional(),
    // Address for service
    address: addressSchema
  }),
  
  // Grantee (buyer/recipient)
  grantee: z.object({
    type: z.enum(['individual', 'married_couple', 'entity', 'trust', 'estate']),
    name: z.string().min(1, 'Grantee name is required'),
    spouseName: z.string().optional(),
    entityType: z.string().optional(),
    // Vesting (how title is held)
    vesting: z.enum([
      'sole_separate',            // Individual
      'joint_tenants',            // Joint tenancy with right of survivorship
      'tenants_in_common',        // Tenants in common
      'community_property',       // Community property (CA, etc.)
      'community_property_ros',   // Community property with right of survivorship
      'tenants_entirety'          // Tenants by the entirety (married couples)
    ]).optional(),
    address: addressSchema
  }),
  
  // Property Details
  property: z.object({
    legalDescription: propertyDescriptionSchema,
    streetAddress: addressSchema.optional(),
    county: z.string().min(1, 'County is required'),
    state: stateCodeSchema
  }),
  
  // Consideration
  consideration: z.object({
    type: z.enum(['monetary', 'gift', 'love_affection', 'other']),
    amount: z.number().min(0).optional(),
    description: z.string().optional()
  }),
  
  // Deed specifics
  reservations: z.string().optional(), // Reserved rights (mineral, easements)
  exceptions: z.string().optional(),    // Exceptions to title
  
  // For TOD deeds
  beneficiaryDesignation: z.array(z.object({
    name: z.string().min(1),
    relationship: z.string().optional(),
    percentage: z.number().min(0).max(100).optional()
  })).optional(),
  
  // Documentary stamps / transfer tax
  documentaryStampTax: z.object({
    exempt: z.boolean().default(false),
    exemptionReason: z.string().optional(),
    amount: z.number().min(0).optional()
  }).optional(),
  
  // Recording info
  preparedBy: z.object({
    name: z.string().min(1, 'Preparer name required'),
    address: addressSchema,
    barNumber: z.string().optional()
  }),
  
  returnTo: z.object({
    name: z.string().min(1),
    address: addressSchema
  }).optional(),
  
  // Notarization (required for deeds)
  notarization: z.object({
    notaryName: z.string().optional(),
    notaryState: stateCodeSchema.optional(),
    commissionExpiration: z.string().datetime().optional(),
    notarizationDate: z.string().datetime().optional()
  }).optional(),
  
  // Witness requirements (FL requires 2)
  witnesses: z.array(z.object({
    name: z.string().min(1),
    address: addressSchema.optional()
  })).optional()
}).refine(data => {
  // TOD deeds require beneficiary designation
  if (data.deedType === 'tod_deed') {
    return data.beneficiaryDesignation && data.beneficiaryDesignation.length > 0;
  }
  return true;
}, 'Transfer on Death deeds require at least one beneficiary');

// =============================================================================
// Annual Report / Compliance Schema
// =============================================================================

export const annualReportSchema = z.object({
  entityName: z.string().min(1),
  entityType: z.enum(['llc', 'corporation', 'nonprofit', 'lp', 'llp']),
  stateFileNumber: z.string().min(1, 'State filing number required'),
  
  // Registered Agent (confirm or update)
  registeredAgent: registeredAgentSchema,
  
  // Principal Office
  principalOffice: addressSchema,
  
  // Officers/Managers (may need to update)
  officers: z.array(z.object({
    title: z.string().min(1),
    name: z.string().min(1),
    address: addressSchema.optional()
  })).optional(),
  
  // For corporations - stock info
  stockInfo: z.object({
    sharesIssued: z.number().int().min(0).optional(),
    parValue: z.number().min(0).optional()
  }).optional(),
  
  // Nature of business
  businessActivity: z.string().optional(),
  
  // Signature
  authorizedSigner: z.object({
    name: z.string().min(1),
    title: z.string().min(1)
  })
});

// =============================================================================
// Insurance Policy Filing Schema
// =============================================================================

export const lifeInsurancePolicySchema = z.object({
  policyholder: personNameSchema,
  insurer: z.object({
    name: z.string().min(1, 'Insurer name is required'),
    naicNumber: z.string().max(20).optional()
  }),
  policyType: z.enum(['term', 'whole', 'universal', 'variable', 'group']),
  coverageAmount: z.number().min(1, 'Coverage amount is required'),
  premium: z.object({
    amount: z.number().min(0),
    frequency: z.enum(['monthly', 'quarterly', 'semi_annual', 'annual'])
  }).optional(),
  issueDate: z.string().datetime().optional(),
  beneficiaries: z.array(z.object({
    name: z.string().min(1),
    relationship: z.string().optional(),
    percentage: z.number().min(0).max(100).optional()
  })).min(1, 'At least one beneficiary is required'),
  consentGiven: z.literal(true),
  consentTimestamp: z.string().datetime().optional()
});

// =============================================================================
// International Validation Schemas
// =============================================================================

/**
 * UK Address Schema
 */
const ukAddressSchema = z.object({
  addressLine1: z.string().min(1, 'Address line 1 is required').max(100),
  addressLine2: z.string().max(100).optional(),
  city: z.string().min(1, 'City/Town is required').max(50),
  county: z.string().max(50).optional(),
  postcode: z.string().regex(/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i, 'Invalid UK postcode'),
  country: z.string().default('United Kingdom')
});

/**
 * UK Director Schema
 */
const ukDirectorSchema = z.object({
  title: z.enum(['Mr', 'Mrs', 'Miss', 'Ms', 'Dr', 'Prof']).optional(),
  firstName: z.string().min(1, 'First name is required').max(50),
  middleNames: z.string().max(100).optional(),
  lastName: z.string().min(1, 'Last name is required').max(50),
  dateOfBirth: z.string().datetime().optional(),
  nationality: z.string().min(1).max(50),
  occupation: z.string().min(1, 'Occupation is required').max(100),
  serviceAddress: ukAddressSchema,
  residentialAddress: ukAddressSchema.optional(),
  consentToAct: z.boolean().refine(v => v === true, 'Director must consent to act')
});

/**
 * UK Shareholder Schema  
 */
const ukShareholderSchema = z.object({
  type: z.enum(['individual', 'corporate']),
  name: z.string().min(1, 'Shareholder name is required'),
  address: ukAddressSchema,
  // For corporate shareholders
  companyNumber: z.string().optional(),
  // Share details
  sharesHeld: z.number().int().min(1),
  shareClass: z.string().default('Ordinary'),
  amountPaid: z.number().min(0),
  amountUnpaid: z.number().min(0).default(0)
});

/**
 * UK Ltd Company Formation Schema (Companies House)
 */
export const ukLtdFormationSchema = z.object({
  // Company Details
  companyName: z.string()
    .min(1, 'Company name is required')
    .max(160)
    .regex(/Limited$|Ltd$/i, 'Company name must end with "Limited" or "Ltd"'),
  
  companyType: z.enum(['private-limited-by-shares', 'private-limited-by-guarantee', 'plc']).default('private-limited-by-shares'),
  
  // Registered Office (must be in UK)
  registeredOffice: ukAddressSchema,
  
  // SIC Codes (Standard Industrial Classification)
  sicCodes: z.array(z.string().regex(/^\d{5}$/, 'SIC code must be 5 digits'))
    .min(1, 'At least one SIC code is required')
    .max(4),
  
  // Directors (minimum 1)
  directors: z.array(ukDirectorSchema)
    .min(1, 'At least one director is required'),
  
  // Company Secretary (optional for Ltd)
  secretary: z.object({
    type: z.enum(['individual', 'corporate']),
    name: z.string().min(1),
    address: ukAddressSchema
  }).optional(),
  
  // Shareholders
  shareholders: z.array(ukShareholderSchema)
    .min(1, 'At least one shareholder is required'),
  
  // Statement of Capital
  statementOfCapital: z.object({
    currency: z.string().default('GBP'),
    totalShares: z.number().int().min(1),
    totalAggregate: z.number().min(0), // Total nominal value
    shareClasses: z.array(z.object({
      className: z.string().default('Ordinary'),
      totalShares: z.number().int().min(1),
      nominalValue: z.number().min(0.01),
      currency: z.string().default('GBP'),
      prescribedParticulars: z.string().optional(),
      votingRights: z.boolean().default(true),
      dividendRights: z.boolean().default(true),
      redemptionRights: z.boolean().default(false)
    })).min(1)
  }),
  
  // Articles of Association
  articlesType: z.enum(['model', 'bespoke']).default('model'),
  
  // Persons with Significant Control (PSC)
  pscs: z.array(z.object({
    name: z.string().min(1),
    dateOfBirth: z.string().datetime().optional(),
    nationality: z.string(),
    address: ukAddressSchema,
    natureOfControl: z.array(z.enum([
      'ownership-of-shares-more-than-25-percent',
      'ownership-of-shares-more-than-50-percent',
      'ownership-of-shares-more-than-75-percent',
      'voting-rights-more-than-25-percent',
      'voting-rights-more-than-50-percent',
      'voting-rights-more-than-75-percent',
      'right-to-appoint-and-remove-directors',
      'significant-influence-or-control'
    ])).min(1)
  })).optional()
});

/**
 * UK Annual Confirmation Statement Schema
 */
export const ukConfirmationStatementSchema = z.object({
  companyNumber: z.string().regex(/^[A-Z]{2}\d{6}$|^\d{8}$/, 'Invalid company number'),
  companyName: z.string().min(1),
  confirmationDate: z.string().datetime(),
  
  // Confirm or update
  registeredOfficeChanged: z.boolean().default(false),
  newRegisteredOffice: ukAddressSchema.optional(),
  
  directorsChanged: z.boolean().default(false),
  sicCodesChanged: z.boolean().default(false),
  shareholdersChanged: z.boolean().default(false),
  pscChanged: z.boolean().default(false),
  
  // Trading status
  tradingStatus: z.object({
    hasShares: z.boolean().default(true),
    tradedOnMarket: z.boolean().default(false),
    dtr5Applies: z.boolean().default(false)
  }),
  
  // Declaration
  declarerName: z.string().min(1),
  declarerRole: z.enum(['director', 'secretary', 'authorised-agent'])
});

/**
 * German Address Schema
 */
const germanAddressSchema = z.object({
  strasse: z.string().min(1, 'Street is required').max(100),
  hausnummer: z.string().max(20).optional(),
  plz: z.string().regex(/^\d{5}$/, 'PLZ must be 5 digits'),
  ort: z.string().min(1, 'City is required').max(50),
  bundesland: z.string().optional(),
  land: z.string().default('Deutschland')
});

/**
 * German Managing Director (Geschäftsführer) Schema
 */
const geschaeftsfuehrerSchema = z.object({
  anrede: z.enum(['Herr', 'Frau']).optional(),
  vorname: z.string().min(1, 'First name is required').max(50),
  nachname: z.string().min(1, 'Last name is required').max(50),
  geburtsdatum: z.string().datetime(),
  geburtsort: z.string().min(1).max(100),
  staatsangehoerigkeit: z.string().min(1).max(50),
  wohnadresse: germanAddressSchema,
  // Must be legally capable and not banned from management
  geschaeftsfaehig: z.boolean().refine(v => v === true, 'Must confirm legal capacity'),
  keinBerufsverbot: z.boolean().refine(v => v === true, 'Must confirm no professional ban')
});

/**
 * German GmbH Formation Schema (Handelsregister)
 */
export const gmbhFormationSchema = z.object({
  // Company name (Firma)
  firma: z.string()
    .min(1, 'Company name is required')
    .max(200)
    .refine(
      name => /GmbH|Gesellschaft mit beschränkter Haftung/i.test(name),
      'Company name must include "GmbH" or full designation'
    ),
  
  // Registered office (Sitz)
  sitz: germanAddressSchema,
  
  // Business purpose (Gegenstand des Unternehmens)
  unternehmensgegenstand: z.string()
    .min(10, 'Business purpose must be at least 10 characters')
    .max(2000),
  
  // Share capital (Stammkapital) - minimum €25,000 for GmbH
  stammkapital: z.object({
    betrag: z.number().min(25000, 'Minimum share capital is €25,000'),
    waehrung: z.string().default('EUR')
  }),
  
  // Shareholders (Gesellschafter)
  gesellschafter: z.array(z.object({
    typ: z.enum(['natuerliche_person', 'juristische_person']),
    // For individuals
    vorname: z.string().optional(),
    nachname: z.string().optional(),
    geburtsdatum: z.string().datetime().optional(),
    // For legal entities
    firmenname: z.string().optional(),
    handelsregisternummer: z.string().optional(),
    // Common fields
    adresse: germanAddressSchema,
    stammeinlage: z.number().min(1, 'Share amount is required'),
    einzahlungsstatus: z.enum(['voll_eingezahlt', 'teilweise_eingezahlt']).default('voll_eingezahlt')
  })).min(1, 'At least one shareholder is required'),
  
  // Managing Directors (Geschäftsführer)
  geschaeftsfuehrer: z.array(geschaeftsfuehrerSchema)
    .min(1, 'At least one managing director is required'),
  
  // Fiscal year (Geschäftsjahr)
  geschaeftsjahr: z.object({
    beginn: z.string().default('01.01'),
    ende: z.string().default('31.12')
  }).optional(),
  
  // Notarization requirement
  notarTermin: z.string().datetime().optional(),
  notarName: z.string().optional(),
  
  // Bank account for capital deposit
  bankverbindung: z.object({
    bankname: z.string().optional(),
    iban: z.string().regex(/^DE\d{2}\d{18}$/, 'Invalid German IBAN').optional()
  }).optional()
});

/**
 * German UG (haftungsbeschränkt) Formation Schema - Mini-GmbH
 */
export const ugFormationSchema = gmbhFormationSchema.extend({
  firma: z.string()
    .min(1)
    .max(200)
    .refine(
      name => /UG.*\(haftungsbeschränkt\)|Unternehmergesellschaft.*\(haftungsbeschränkt\)/i.test(name),
      'Company name must include "UG (haftungsbeschränkt)"'
    ),
  stammkapital: z.object({
    betrag: z.number().min(1, 'Minimum share capital is €1').max(24999, 'For €25,000+, use GmbH'),
    waehrung: z.string().default('EUR')
  }),
  // UG must retain 25% of profits until reaching €25,000
  gewinnruecklage: z.boolean().default(true)
});

/**
 * French SARL Formation Schema
 */
export const sarlFormationSchema = z.object({
  denominationSociale: z.string()
    .min(1, 'Company name is required')
    .max(200),
  
  formeJuridique: z.literal('SARL'),
  
  siegeSocial: z.object({
    adresse: z.string().min(1),
    codePostal: z.string().regex(/^\d{5}$/, 'Invalid French postal code'),
    ville: z.string().min(1),
    pays: z.string().default('France')
  }),
  
  objetSocial: z.string()
    .min(10, 'Business purpose must be detailed')
    .max(2000),
  
  capitalSocial: z.object({
    montant: z.number().min(1, 'Minimum capital is €1'),
    devise: z.string().default('EUR')
  }),
  
  associes: z.array(z.object({
    type: z.enum(['personne_physique', 'personne_morale']),
    nom: z.string().min(1),
    prenom: z.string().optional(),
    dateNaissance: z.string().datetime().optional(),
    adresse: z.object({
      adresse: z.string(),
      codePostal: z.string(),
      ville: z.string()
    }),
    apport: z.number().min(1),
    nombreParts: z.number().int().min(1)
  })).min(1).max(100), // SARL max 100 shareholders
  
  gerant: z.array(z.object({
    nom: z.string().min(1),
    prenom: z.string().min(1),
    dateNaissance: z.string().datetime(),
    lieuNaissance: z.string(),
    nationalite: z.string(),
    adresse: z.object({
      adresse: z.string(),
      codePostal: z.string(),
      ville: z.string()
    })
  })).min(1),
  
  duree: z.number().int().min(1).max(99).default(99), // Years
  
  dateClotureExercice: z.string().default('31/12')
});

/**
 * Singapore Pte Ltd Formation Schema (ACRA)
 */
export const sgPteLtdFormationSchema = z.object({
  companyName: z.string()
    .min(1)
    .max(100)
    .refine(
      name => /Pte\.?\s*Ltd\.?|Private\s+Limited$/i.test(name),
      'Company name must end with "Pte Ltd" or "Private Limited"'
    ),
  
  registeredAddress: z.object({
    blockNumber: z.string().optional(),
    streetName: z.string().min(1),
    buildingName: z.string().optional(),
    unitNumber: z.string().optional(),
    postalCode: z.string().regex(/^\d{6}$/, 'Singapore postal code must be 6 digits'),
    country: z.string().default('Singapore')
  }),
  
  // Must have a Singapore resident director
  directors: z.array(z.object({
    name: z.string().min(1),
    idNumber: z.string(), // NRIC or FIN
    nationality: z.string(),
    residentialAddress: z.object({
      address: z.string(),
      postalCode: z.string(),
      country: z.string()
    }),
    isSingaporeResident: z.boolean(),
    consentToAct: z.boolean().refine(v => v === true)
  })).min(1)
    .refine(
      dirs => dirs.some(d => d.isSingaporeResident),
      'At least one director must be a Singapore resident'
    ),
  
  shareholders: z.array(z.object({
    type: z.enum(['individual', 'corporate']),
    name: z.string().min(1),
    idNumber: z.string().optional(),
    address: z.object({
      address: z.string(),
      postalCode: z.string(),
      country: z.string()
    }),
    sharesHeld: z.number().int().min(1),
    shareClass: z.string().default('Ordinary')
  })).min(1),
  
  shareCapital: z.object({
    paidUpCapital: z.number().min(1).default(1),
    currency: z.string().default('SGD'),
    totalShares: z.number().int().min(1)
  }),
  
  companySecretary: z.object({
    name: z.string().min(1),
    idNumber: z.string(),
    // Must be appointed within 6 months
    appointmentDate: z.string().datetime().optional()
  }).optional(),
  
  financialYearEnd: z.string().default('31 December'),
  
  primaryActivities: z.array(z.object({
    ssicCode: z.string().regex(/^\d{5}$/, 'SSIC code must be 5 digits'),
    description: z.string()
  })).min(1)
});

/**
 * UAE Free Zone Company Formation Schema
 */
export const uaeFreeZoneCompanySchema = z.object({
  companyName: z.string().min(1).max(100),
  
  legalForm: z.enum(['FZE', 'FZ-LLC', 'Branch']),
  
  freeZone: z.enum([
    'DMCC', 'JAFZA', 'DAFZA', 'DIFC', 'ADGM', 'RAK-FTZ', 
    'Sharjah-Media-City', 'Fujairah-FZ', 'Ajman-FZ'
  ]),
  
  businessActivities: z.array(z.string()).min(1),
  
  shareholders: z.array(z.object({
    type: z.enum(['individual', 'corporate']),
    name: z.string().min(1),
    nationality: z.string(),
    passportNumber: z.string().optional(),
    shareholdingPercentage: z.number().min(0).max(100)
  })).min(1),
  
  directors: z.array(z.object({
    name: z.string().min(1),
    nationality: z.string(),
    passportNumber: z.string(),
    residenceVisa: z.boolean().default(false)
  })).min(1),
  
  shareCapital: z.object({
    amount: z.number().min(0),
    currency: z.enum(['AED', 'USD'])
  }),
  
  // Office requirements vary by free zone
  officeRequirement: z.enum(['flexi-desk', 'hot-desk', 'office', 'warehouse']),
  
  visaRequirements: z.number().int().min(0).default(0)
});

// =============================================================================
// International Validation Rules
// =============================================================================

/**
 * Country-specific validation rules
 */
export const INTERNATIONAL_VALIDATION_RULES = {
  // United Kingdom
  GBR: {
    ltd: {
      minimumDirectors: 1,
      minimumShareholders: 1,
      requiresSecretary: false, // Optional for private companies
      registeredOfficeInUK: true,
      pscRequired: true, // Persons with Significant Control
      confirmationStatementDue: 'annual', // Within 14 days of review date
      accountsFilingDeadline: 9, // months after year end
      filingFees: {
        incorporation: 12, // GBP - standard online
        sameDay: 100,
        confirmationStatement: 13
      }
    }
  },
  
  // Germany
  DEU: {
    gmbh: {
      minimumCapital: 25000, // EUR
      minimumDeposit: 12500, // 50% at formation
      notarizationRequired: true,
      registeredOfficeInGermany: true,
      minimumDirectors: 1,
      geschaeftsfuehrerResidency: false, // No residency requirement
      jahresabschluss: true, // Annual accounts required
      filingFees: {
        notaryFees: 'variable', // Based on capital
        handelsregister: 150,
        gewerbeanmeldung: 20
      }
    },
    ug: {
      minimumCapital: 1,
      maximumCapital: 24999,
      profitRetention: 0.25, // 25% until reaching €25,000
      notarizationRequired: true
    }
  },
  
  // France
  FRA: {
    sarl: {
      minimumCapital: 1, // EUR - no minimum since 2003
      maximumShareholders: 100,
      minimumDirectors: 1,
      registeredOfficeInFrance: true,
      annualAccountsFiling: true,
      filingFees: {
        greffe: 200, // approximate
        annonce_legale: 150
      }
    }
  },
  
  // Singapore
  SGP: {
    pte_ltd: {
      minimumCapital: 1, // SGD
      singaporeResidentDirector: true,
      companySecretaryRequired: true, // Within 6 months
      registeredOfficeInSingapore: true,
      annualReturn: true,
      agmRequired: true,
      filingFees: {
        incorporation: 315, // SGD
        annualReturn: 60
      }
    }
  },
  
  // UAE
  ARE: {
    freeZone: {
      officeSpaceRequired: true,
      visaPackagesAvailable: true,
      fullForeignOwnership: true,
      minimumCapitalVaries: true
    }
  }
};

// =============================================================================
// State-Specific Validation Rules
// =============================================================================

/**
 * State-specific validation rules that augment base schemas
 */
export const STATE_VALIDATION_RULES = {
  // California
  CA: {
    llc: {
      // CA requires Statement of Information within 90 days
      postFormationRequirements: ['statement_of_information'],
      statementOfInfoDueDate: 90, // days
      // CA LLCs pay $800 minimum franchise tax
      minimumFranchiseTax: 800,
      // Manager addresses not required at formation
      managerAddressRequired: false
    },
    corporation: {
      // Initial directors required
      initialDirectorsRequired: true,
      minDirectors: 1
    },
    deed: {
      // CA uses grant deeds primarily
      preferredDeedType: 'grant_deed',
      transferTaxRate: 0.0011, // $1.10 per $1000
      witnessesRequired: 0,
      notarizationRequired: true
    }
  },
  
  // Delaware
  DE: {
    llc: {
      // DE doesn't require member/manager info in Certificate
      memberInfoRequired: false,
      managerInfoRequired: false,
      // Registered agent must be in DE
      registeredAgentInState: true,
      // Annual franchise tax
      annualFranchiseTax: 300
    },
    corporation: {
      // DE is incorporator-friendly
      initialDirectorsRequired: false,
      // Franchise tax based on shares or assumed par value
      franchiseTaxMethod: 'authorized_shares_or_assumed_par'
    }
  },
  
  // Texas
  TX: {
    llc: {
      // TX requires management type declaration
      managementTypeRequired: true,
      // Franchise tax (margin tax)
      franchiseTaxRequired: true,
      // Public Information Report due with franchise tax
      publicInfoReportRequired: true
    },
    deed: {
      preferredDeedType: 'warranty_deed',
      // No state transfer tax, but local may apply
      stateTransferTax: false,
      witnessesRequired: 0,
      notarizationRequired: true
    }
  },
  
  // Florida
  FL: {
    llc: {
      // FL requires manager or member names
      memberOrManagerRequired: true,
      // Annual report due May 1
      annualReportDueDate: '05-01'
    },
    deed: {
      preferredDeedType: 'warranty_deed',
      // Documentary stamp tax
      documentaryStampTaxRate: 0.007, // $0.70 per $100
      // Surtax in some counties
      intangibleTaxRate: 0.002,
      // FL requires 2 witnesses
      witnessesRequired: 2,
      notarizationRequired: true
    }
  },
  
  // New York
  NY: {
    llc: {
      // NY requires publication in newspapers
      publicationRequired: true,
      publicationCounties: 2, // Two newspapers
      publicationWeeks: 6,
      // Certificate of Publication due within 120 days
      publicationDeadline: 120
    },
    deed: {
      preferredDeedType: 'bargain_sale_deed', // Common in NY
      // NY transfer tax
      transferTaxRate: 0.004, // $4 per $1000 (basic)
      mansionTax: true, // Additional 1% on sales over $1M
      witnessesRequired: 0,
      notarizationRequired: true
    }
  },
  
  // Nevada
  NV: {
    llc: {
      // NV is privacy-friendly
      memberInfoRequired: false,
      managerInfoRequired: false,
      // Initial list of managers/members due within 30 days
      initialListDue: 30,
      annualListDue: true
    },
    corporation: {
      initialDirectorsRequired: false,
      // State business license required
      businessLicenseRequired: true
    }
  },
  
  // Wyoming
  WY: {
    llc: {
      // WY is very LLC-friendly
      memberInfoRequired: false,
      managerInfoRequired: false,
      // No state income tax
      stateIncomeTax: false,
      // Annual report fee is low
      annualReportFee: 60 // Minimum
    }
  }
};

// =============================================================================
// Validation Functions
// =============================================================================

/**
 * Validate filing data based on category, type, and state/country
 */
export function validateFilingData(category, filingType, state, data, country = 'usa') {
  const errors = [];
  const warnings = [];
  
  try {
    let schema;
    
    // Check for international filing types first
    if (country && country !== 'usa') {
      schema = getInternationalSchema(country, filingType);
      if (schema) {
        return validateInternationalFiling(schema, data, country, filingType);
      }
    }
    
    // Select appropriate US schema
    if (category === 'business_formation') {
      if (filingType.includes('llc')) {
        schema = llcFormationSchema;
      } else if (filingType.includes('corp')) {
        schema = corporationFormationSchema;
      } else if (filingType.includes('trust')) {
        schema = trustRegistrationSchema;
      }
    } else if (category === 'deed_recording') {
      schema = deedRecordingSchema;
    } else if (category === 'annual_report') {
      schema = annualReportSchema;
    } else if (category === 'insurance_policy_filing') {
      schema = lifeInsurancePolicySchema;
    }
    
    if (!schema) {
      return {
        valid: false,
        errors: [`No validation schema for ${category}/${filingType}`],
        warnings: []
      };
    }
    
    // Run base schema validation
    const result = schema.safeParse(data);
    
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push({
          field: issue.path.join('.'),
          code: issue.code,
          message: issue.message
        });
      }
      return { valid: false, errors, warnings };
    }
    
    // Apply state-specific rules
    const stateRules = STATE_VALIDATION_RULES[state];
    if (stateRules) {
      const categoryRules = stateRules[category === 'business_formation' ? filingType.split('_')[0] : 'deed'];
      
      if (categoryRules) {
        // Check state-specific requirements
        if (categoryRules.registeredAgentInState && data.registeredAgent?.address?.state !== state) {
          errors.push({
            field: 'registeredAgent.address.state',
            code: 'STATE_REQUIREMENT',
            message: `Registered agent must be located in ${state}`
          });
        }
        
        if (categoryRules.witnessesRequired > 0) {
          const witnessCount = data.witnesses?.length || 0;
          if (witnessCount < categoryRules.witnessesRequired) {
            errors.push({
              field: 'witnesses',
              code: 'STATE_REQUIREMENT',
              message: `${state} requires ${categoryRules.witnessesRequired} witnesses for deed recording`
            });
          }
        }
        
        if (categoryRules.initialDirectorsRequired && (!data.initialDirectors || data.initialDirectors.length === 0)) {
          errors.push({
            field: 'initialDirectors',
            code: 'STATE_REQUIREMENT',
            message: `${state} requires initial directors at incorporation`
          });
        }
        
        // Add warnings for post-formation requirements
        if (categoryRules.publicationRequired) {
          warnings.push({
            field: 'publication',
            message: `${state} requires publication in ${categoryRules.publicationCounties} newspapers within ${categoryRules.publicationDeadline} days`
          });
        }
        
        if (categoryRules.postFormationRequirements) {
          warnings.push({
            field: 'postFormation',
            message: `Post-formation requirements in ${state}: ${categoryRules.postFormationRequirements.join(', ')}`
          });
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      normalizedData: result.data
    };
  } catch (error) {
    return {
      valid: false,
      errors: [{ field: 'unknown', code: 'VALIDATION_ERROR', message: error.message }],
      warnings
    };
  }
}

/**
 * Get required fields for a filing type in a state
 */
export function getRequiredFields(category, filingType, state) {
  const baseFields = {
    business_formation: {
      llc: ['entityName', 'organizer', 'registeredAgent', 'managementType'],
      corporation: ['entityName', 'incorporator', 'registeredAgent', 'sharesAuthorized']
    },
    deed_recording: {
      warranty_deed: ['grantor', 'grantee', 'property', 'consideration', 'preparedBy'],
      quit_claim_deed: ['grantor', 'grantee', 'property', 'preparedBy']
    },
    annual_report: ['entityName', 'stateFileNumber', 'registeredAgent', 'principalOffice', 'authorizedSigner'],
    insurance_policy_filing: ['policyholder', 'insurer', 'policyType', 'coverageAmount', 'beneficiaries', 'consentGiven']
  };
  
  const categoryFields = baseFields[category];
  const fields = Array.isArray(categoryFields)
    ? categoryFields
    : categoryFields?.[filingType] || categoryFields?.default || [];
  
  // Add state-specific required fields
  const stateRules = STATE_VALIDATION_RULES[state];
  if (stateRules) {
    const typeKey = filingType.split('_')[0];
    const rules = stateRules[typeKey] || stateRules.deed;
    
    if (rules?.witnessesRequired > 0) {
      fields.push('witnesses');
    }
    if (rules?.initialDirectorsRequired) {
      fields.push('initialDirectors');
    }
  }
  
  return fields;
}

/**
 * Get schema for international filing types
 */
function getInternationalSchema(country, filingType) {
  const schemas = {
    gbr: {
      ltd_formation: ukLtdFormationSchema,
      plc_formation: ukLtdFormationSchema, // Similar with different validations
      confirmation_statement: ukConfirmationStatementSchema
    },
    deu: {
      gmbh_formation: gmbhFormationSchema,
      ug_formation: ugFormationSchema
    },
    fra: {
      sarl_formation: sarlFormationSchema
    },
    sgp: {
      pte_ltd_formation: sgPteLtdFormationSchema
    },
    are: {
      freezone_llc: uaeFreeZoneCompanySchema,
      difc_company: uaeFreeZoneCompanySchema
    }
  };
  
  return schemas[country]?.[filingType];
}

/**
 * Validate international filing with country-specific rules
 */
function validateInternationalFiling(schema, data, country, filingType) {
  const errors = [];
  const warnings = [];
  
  // Run base schema validation
  const result = schema.safeParse(data);
  
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push({
        field: issue.path.join('.'),
        code: issue.code,
        message: issue.message
      });
    }
    return { valid: false, errors, warnings };
  }
  
  // Apply country-specific rules
  const countryCode = country.toUpperCase();
  const countryRules = INTERNATIONAL_VALIDATION_RULES[countryCode];
  
  if (countryRules) {
    const typeKey = filingType.replace('_formation', '').replace('_', '');
    const rules = countryRules[typeKey];
    
    if (rules) {
      // Check minimum capital requirements
      if (rules.minimumCapital) {
        const capital = data.stammkapital?.betrag || data.shareCapital?.paidUpCapital || 
                       data.capitalSocial?.montant || data.statementOfCapital?.totalAggregate || 0;
        if (capital < rules.minimumCapital) {
          errors.push({
            field: 'capital',
            code: 'MINIMUM_CAPITAL',
            message: `Minimum capital requirement is ${rules.minimumCapital}`
          });
        }
      }
      
      // Check director requirements
      if (rules.minimumDirectors) {
        const directors = data.directors || data.geschaeftsfuehrer || data.gerant || [];
        if (directors.length < rules.minimumDirectors) {
          errors.push({
            field: 'directors',
            code: 'MINIMUM_DIRECTORS',
            message: `At least ${rules.minimumDirectors} director(s) required`
          });
        }
      }
      
      // Singapore resident director requirement
      if (rules.singaporeResidentDirector) {
        const hasResident = data.directors?.some(d => d.isSingaporeResident);
        if (!hasResident) {
          errors.push({
            field: 'directors',
            code: 'RESIDENT_DIRECTOR',
            message: 'At least one director must be a Singapore resident'
          });
        }
      }
      
      // Add warnings for post-formation requirements
      if (rules.notarizationRequired) {
        warnings.push({
          field: 'notarization',
          message: 'This formation requires notarization. Schedule a notary appointment.'
        });
      }
      
      if (rules.companySecretaryRequired) {
        warnings.push({
          field: 'secretary',
          message: 'A company secretary must be appointed within 6 months of incorporation.'
        });
      }
      
      if (rules.pscRequired) {
        warnings.push({
          field: 'psc',
          message: 'Persons with Significant Control (PSC) must be registered at Companies House.'
        });
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    normalizedData: result.data
  };
}

/**
 * Get required fields for international filing types
 */
export function getInternationalRequiredFields(country, filingType) {
  const fieldMap = {
    gbr: {
      ltd_formation: ['companyName', 'registeredOffice', 'directors', 'shareholders', 'statementOfCapital', 'sicCodes'],
      confirmation_statement: ['companyNumber', 'companyName', 'declarerName', 'declarerRole']
    },
    deu: {
      gmbh_formation: ['firma', 'sitz', 'unternehmensgegenstand', 'stammkapital', 'gesellschafter', 'geschaeftsfuehrer'],
      ug_formation: ['firma', 'sitz', 'unternehmensgegenstand', 'stammkapital', 'gesellschafter', 'geschaeftsfuehrer']
    },
    fra: {
      sarl_formation: ['denominationSociale', 'siegeSocial', 'objetSocial', 'capitalSocial', 'associes', 'gerant']
    },
    sgp: {
      pte_ltd_formation: ['companyName', 'registeredAddress', 'directors', 'shareholders', 'shareCapital', 'primaryActivities']
    },
    are: {
      freezone_llc: ['companyName', 'freeZone', 'businessActivities', 'shareholders', 'directors']
    }
  };
  
  return fieldMap[country]?.[filingType] || [];
}

export default {
  llcFormationSchema,
  corporationFormationSchema,
  trustRegistrationSchema,
  deedRecordingSchema,
  annualReportSchema,
  lifeInsurancePolicySchema,
  // International schemas
  ukLtdFormationSchema,
  ukConfirmationStatementSchema,
  gmbhFormationSchema,
  ugFormationSchema,
  sarlFormationSchema,
  sgPteLtdFormationSchema,
  uaeFreeZoneCompanySchema,
  // Validation functions
  validateFilingData,
  getRequiredFields,
  getInternationalRequiredFields,
  // Rules
  STATE_VALIDATION_RULES,
  INTERNATIONAL_VALIDATION_RULES
};
