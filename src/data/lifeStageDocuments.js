/**
 * Life Stage Document Categories
 * Comprehensive mapping of legal documents organized by life stages
 */

export const LIFE_STAGES = {
  'young-adult': {
    label: 'Young Adult (18-25)',
    description: 'Starting your independent life',
    subtitle: 'Essential documents for gaining independence',
    color: '#4caf50',
    icon: '🌱',
    priority: ['identity', 'basic-healthcare', 'basic-financial']
  },
  'establishing-career': {
    label: 'Establishing Career (26-35)', 
    description: 'Building your professional foundation',
    subtitle: 'Documents for career growth and financial planning',
    color: '#2196f3',
    icon: '💼',
    priority: ['financial-planning', 'basic-estate', 'insurance']
  },
  'family-building': {
    label: 'Family Building (25-45)',
    description: 'Marriage, children, and property ownership',
    subtitle: 'Protecting your growing family and assets',
    color: '#e91e63',
    icon: '👨‍👩‍👧‍👦',
    priority: ['marriage-family', 'comprehensive-estate', 'property-insurance']
  },
  'peak-earning': {
    label: 'Peak Earning (40-60)',
    description: 'Wealth accumulation and advanced planning',
    subtitle: 'Sophisticated estate and business planning',
    color: '#ff9800',
    icon: '📈',
    priority: ['advanced-estate', 'business-planning', 'wealth-management']
  },
  'pre-retirement': {
    label: 'Pre-Retirement (55-70)',
    description: 'Transition and legacy planning',
    subtitle: 'Preparing for retirement and legacy transfer',
    color: '#9c27b0',
    icon: '🏖️',
    priority: ['retirement-planning', 'legacy-preparation', 'long-term-care']
  },
  'retirement': {
    label: 'Retirement & Beyond (65+)',
    description: 'Legacy management and end-of-life planning',
    subtitle: 'Ensuring your wishes are carried out',
    color: '#795548',
    icon: '🌅',
    priority: ['end-of-life', 'legacy-distribution', 'digital-estate']
  }
};

export const DOCUMENT_CATEGORIES = {
  'identity': {
    label: 'Identity Documents',
    description: 'Essential identification and citizenship documents',
    color: '#2196f3'
  },
  'basic-healthcare': {
    label: 'Basic Healthcare',
    description: 'Fundamental healthcare decision documents',
    color: '#e91e63'
  },
  'basic-financial': {
    label: 'Basic Financial',
    description: 'Essential financial and estate documents',
    color: '#4caf50'
  },
  'financial-planning': {
    label: 'Financial Planning',
    description: 'Advanced financial protection and planning',
    color: '#ff9800'
  },
  'basic-estate': {
    label: 'Basic Estate Planning',
    description: 'Fundamental estate planning documents',
    color: '#cfb53b'
  },
  'insurance': {
    label: 'Insurance Documents',
    description: 'Protection and coverage documentation',
    color: '#607d8b'
  },
  'marriage-family': {
    label: 'Marriage & Family',
    description: 'Family relationship and protection documents',
    color: '#e91e63'
  },
  'comprehensive-estate': {
    label: 'Comprehensive Estate',
    description: 'Complete estate planning suite',
    color: '#cfb53b'
  },
  'property-insurance': {
    label: 'Property & Insurance',
    description: 'Asset protection and insurance',
    color: '#795548'
  },
  'advanced-estate': {
    label: 'Advanced Estate Planning',
    description: 'Sophisticated estate and tax planning',
    color: '#9c27b0'
  },
  'business-planning': {
    label: 'Business Planning',
    description: 'Business succession and planning',
    color: '#3f51b5'
  },
  'wealth-management': {
    label: 'Wealth Management',
    description: 'High-net-worth planning documents',
    color: '#ff5722'
  },
  'retirement-planning': {
    label: 'Retirement Planning',
    description: 'Retirement transition documents',
    color: '#009688'
  },
  'legacy-preparation': {
    label: 'Legacy Preparation',
    description: 'Legacy and inheritance planning',
    color: '#8bc34a'
  },
  'long-term-care': {
    label: 'Long-term Care',
    description: 'Healthcare and care planning',
    color: '#cddc39'
  },
  'end-of-life': {
    label: 'End-of-Life Planning',
    description: 'Final wishes and arrangements',
    color: '#ffc107'
  },
  'legacy-distribution': {
    label: 'Legacy Distribution',
    description: 'Asset and value distribution',
    color: '#ff9800'
  },
  'digital-estate': {
    label: 'Digital Estate',
    description: 'Digital asset management',
    color: '#00bcd4'
  }
};

export const LIFE_STAGE_DOCUMENTS = {
  // Young Adult Documents
  'birth-certificate': {
    name: 'Birth Certificate',
    type: 'identity-verification',
    category: 'identity',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Official record of birth required for identity verification, citizenship proof, and access to government services.',
    whenNeeded: 'Getting first job, passport application, marriage license, social security benefits',
    renewalPeriod: 'permanent',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '📄',
    color: '#2196f3'
  },
  'social-security-card': {
    name: 'Social Security Card',
    type: 'identity-verification',
    category: 'identity',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Essential for employment, tax reporting, and accessing Social Security benefits.',
    whenNeeded: 'First job, opening bank accounts, filing taxes, retirement benefits',
    renewalPeriod: 'permanent',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '🆔',
    color: '#2196f3'
  },
  'passport': {
    name: 'Passport',
    type: 'identity-verification',
    category: 'identity',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Required for international travel and serves as premium identification.',
    whenNeeded: 'International travel, high-security employment, premium ID verification',
    renewalPeriod: '10 years',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '🛂',
    color: '#2196f3'
  },
  'drivers-license': {
    name: 'Driver\'s License',
    type: 'identity-verification',
    category: 'identity',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Official identification for driving and general legal purposes.',
    whenNeeded: 'Daily identification, driving, voting, banking, travel',
    renewalPeriod: '4-8 years',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '🚗',
    color: '#2196f3'
  },

  // Healthcare Documents
  'basic-healthcare-directive': {
    name: 'Advance Healthcare Directive',
    type: 'healthcare_directive',
    category: 'basic-healthcare',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Combines Living Will and Healthcare Power of Attorney, specifying medical preferences and appointing a healthcare decision-maker.',
    whenNeeded: 'Medical procedures, incapacitation, end-of-life care decisions',
    renewalPeriod: 'review every 5 years or major life events',
    implementedInHEIR: true,
    icon: '🏥',
    color: '#e91e63'
  },
  'hipaa-release': {
    name: 'HIPAA Release Form',
    type: 'hipaa',
    category: 'basic-healthcare',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Authorizes specific individuals to access medical records when you cannot provide consent.',
    whenNeeded: 'Emergency situations, family medical decisions, healthcare proxy needs',
    renewalPeriod: 'review annually',
    implementedInHEIR: true,
    icon: '📋',
    color: '#e91e63'
  },

  // Basic Financial Documents
  'simple-will': {
    name: 'Last Will and Testament',
    type: 'will',
    category: 'basic-financial',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Outlines asset distribution, appoints executor, and names guardians for minors or pets.',
    whenNeeded: 'Any age with assets, after marriage, having children, major asset acquisition',
    renewalPeriod: 'review after major life events',
    implementedInHEIR: true,
    icon: '📜',
    color: '#cfb53b'
  },
  'digital-asset-list': {
    name: 'Digital Asset List',
    type: 'digital-asset-list',
    category: 'basic-financial',
    lifeStages: ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Inventory of digital accounts, passwords, and online assets including social media, cloud storage, and cryptocurrency.',
    whenNeeded: 'Managing digital legacy, emergency access to accounts',
    renewalPeriod: 'update quarterly',
    implementedInHEIR: true,
    icon: '💻',
    color: '#00bcd4'
  },

  // Marriage and Family Documents
  'marriage-certificate': {
    name: 'Marriage Certificate',
    type: 'family-status',
    category: 'marriage-family',
    lifeStages: ['family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Legal proof of marriage required for spousal benefits, name changes, and legal recognition.',
    whenNeeded: 'Insurance benefits, name changes, estate planning, tax filing',
    renewalPeriod: 'permanent',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '💍',
    color: '#e91e63'
  },
  'divorce-decree': {
    name: 'Divorce Decree',
    type: 'family-status',
    category: 'marriage-family',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Finalizes legal separation and outlines custody, support, and property division.',
    whenNeeded: 'Name changes, remarriage, custody matters, estate planning updates',
    renewalPeriod: 'permanent',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '⚖️',
    color: '#ff5722'
  },
  'adoption-papers': {
    name: 'Adoption Papers',
    type: 'family-status',
    category: 'marriage-family',
    lifeStages: ['family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Legally establishes parent-child relationships and inheritance rights.',
    whenNeeded: 'School enrollment, medical decisions, inheritance planning',
    renewalPeriod: 'permanent',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '👶',
    color: '#4caf50'
  },

  // Financial Planning Documents
  'durable-poa-financial': {
    name: 'Durable Power of Attorney (Financial)',
    type: 'poa',
    category: 'financial-planning',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Grants someone authority to manage finances if you become incapacitated.',
    whenNeeded: 'Incapacitation, travel, serious illness, aging',
    renewalPeriod: 'review every 5 years',
    implementedInHEIR: true,
    icon: '💰',
    color: '#ff9800'
  },
  'beneficiary-designations': {
    name: 'Beneficiary Designations',
    type: 'beneficiary-designations',
    category: 'financial-planning',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Designates beneficiaries for retirement accounts, life insurance, and payable-on-death accounts.',
    whenNeeded: 'Opening accounts, after marriage, having children, divorce',
    renewalPeriod: 'review annually',
    implementedInHEIR: true,
    icon: '👥',
    color: '#4caf50'
  },
  'pod-tod-designations': {
    name: 'Payable/Transfer-on-Death Designations',
    type: 'pod-tod',
    category: 'financial-planning',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Facilitates direct transfer of assets without probate.',
    whenNeeded: 'Bank accounts, investment accounts, avoiding probate',
    renewalPeriod: 'review after major life events',
    implementedInHEIR: true,
    icon: '🏦',
    color: '#2196f3'
  },

  // Estate and Asset Management
  'revocable-living-trust': {
    name: 'Revocable Living Trust',
    type: 'trust',
    category: 'comprehensive-estate',
    lifeStages: ['family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Avoids probate, manages assets during incapacity, and provides privacy.',
    whenNeeded: 'Significant assets, privacy concerns, avoiding probate, incapacity planning',
    renewalPeriod: 'review every 3-5 years',
    implementedInHEIR: true,
    icon: '🏛️',
    color: '#4caf50'
  },
  'property-deeds-titles': {
    name: 'Property Deeds and Titles',
    type: 'property-documents',
    category: 'property-insurance',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Legal ownership documents for real estate, vehicles, and personal property.',
    whenNeeded: 'Buying/selling property, insurance claims, estate planning',
    renewalPeriod: 'permanent (update on sale/transfer)',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '🏠',
    color: '#795548'
  },
  'insurance-policies': {
    name: 'Insurance Policies',
    type: 'insurance-documents',
    category: 'property-insurance',
    lifeStages: ['establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'],
    priority: 'high',
    description: 'Life, health, long-term care, auto, homeowners, and disability insurance policies.',
    whenNeeded: 'Claims, coverage verification, estate planning, financial planning',
    renewalPeriod: 'annual review',
    implementedInHEIR: true,
    uploadOnly: true,
    icon: '🛡️',
    color: '#607d8b'
  },

  // Legacy Documents
  'letter-of-intent': {
    name: 'Letter of Intent/Instructions',
    type: 'letter-of-intent',
    category: 'legacy-preparation',
    lifeStages: ['peak-earning', 'pre-retirement', 'retirement'],
    priority: 'medium',
    description: 'Non-binding guide for personal wishes including funeral, burial, and bequests.',
    whenNeeded: 'Estate planning, end-of-life planning, legacy guidance',
    renewalPeriod: 'review annually',
    implementedInHEIR: true,
    icon: '💌',
    color: '#9c27b0'
  },
  'ethical-will': {
    name: 'Ethical Will',
    type: 'ethical-will',
    category: 'legacy-distribution',
    lifeStages: ['peak-earning', 'pre-retirement', 'retirement'],
    priority: 'low',
    description: 'Personal letter expressing values, life lessons, and family legacy.',
    whenNeeded: 'Legacy planning, family heritage, personal values transmission',
    renewalPeriod: 'review and update as desired',
    implementedInHEIR: true,
    icon: '📝',
    color: '#8bc34a'
  },
  'gifts-memories-list': {
    name: 'Gifts and Memories List',
    type: 'gifts-memories',
    category: 'legacy-distribution',
    lifeStages: ['peak-earning', 'pre-retirement', 'retirement'],
    priority: 'low',
    description: 'Specifies distribution of personal items like heirlooms, art, or collectibles.',
    whenNeeded: 'Estate planning, avoiding family disputes, sentimental item distribution',
    renewalPeriod: 'review annually',
    implementedInHEIR: true,
    icon: '🎁',
    color: '#ff9800'
  }
};

// Helper functions
export const getDocumentsByLifeStage = (lifeStage) => {
  return Object.entries(LIFE_STAGE_DOCUMENTS).filter(([, doc]) => 
    doc.lifeStages.includes(lifeStage)
  );
};

export const getDocumentsByCategory = (category) => {
  return Object.entries(LIFE_STAGE_DOCUMENTS).filter(([, doc]) => 
    doc.category === category
  );
};

export const getHighPriorityDocuments = (lifeStage) => {
  return getDocumentsByLifeStage(lifeStage).filter(([, doc]) => 
    doc.priority === 'high'
  );
};

export const getImplementedDocuments = () => {
  return Object.entries(LIFE_STAGE_DOCUMENTS).filter(([, doc]) => 
    doc.implementedInHEIR === true
  );
};

export const getRecommendedCategories = (lifeStage) => {
  const stage = LIFE_STAGES[lifeStage];
  return stage ? stage.priority : [];
};