import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    maxlength: 100
  },
  content: {
    type: String,
    maxlength: 2000
  },
  isVerifiedClient: {
    type: Boolean,
    default: false
  },
  response: {
    content: String,
    respondedAt: Date
  },
  isHidden: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const advisorProfileSchema = new mongoose.Schema({
  // Link to User
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Link to Social Profile
  socialProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SocialProfile',
    required: true
  },

  // Professional Type (core classification)
  professionalType: {
    type: String,
    enum: [
      'estate_attorney',
      'tax_attorney',
      'cpa',
      'cfp',
      'wealth_manager',
      'insurance_specialist',
      'notary',
      'trust_officer',
      'islamic_scholar'
    ],
    required: true
  },

  // Professional details
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  firm: {
    type: String,
    maxlength: 200
  },
  firmWebsite: String,
  firmAddress: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String
  },

  // Professional Credentials (type-specific)
  credentials: {
    // Attorneys
    barAdmissions: [{
      state: String,
      country: String,
      barNumber: String,
      admissionDate: Date,
      status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
      verificationUrl: String // State bar lookup URL
    }],
    
    // CPAs
    cpaLicense: {
      state: String,
      licenseNumber: String,
      expirationDate: Date,
      verificationUrl: String
    },
    
    // CFPs
    cfpCertification: {
      certificationNumber: String,
      issueDate: Date,
      verificationUrl: String
    },
    
    // Insurance
    insuranceLicenses: [{
      state: String,
      licenseNumber: String,
      lines: [String], // 'life', 'health', 'annuities', etc.
      expirationDate: Date
    }],
    
    // Wealth Managers
    finraRegistrations: [{
      type: String, // 'Series 65', 'Series 66', etc.
      crdNumber: String,
      firmCrdNumber: String
    }],
    
    // Islamic Finance
    islamicFinanceCert: {
      certifyingBody: String,
      certificationName: String,
      issueDate: Date
    },
    
    // Additional certifications
    additionalCerts: [{
      name: String,
      issuingBody: String,
      certNumber: String,
      issueDate: Date,
      expirationDate: Date
    }]
  },

  // Legacy fields for backwards compatibility
  licenseNumber: String,
  licenseState: String,
  licenseCountry: String,
  barAssociations: [{
    name: String,
    memberNumber: String,
    state: String
  }],

  // Experience
  yearsExperience: {
    type: Number,
    min: 0
  },
  education: [{
    institution: String,
    degree: String,
    year: Number
  }],

  // Specializations
  specializations: [{
    type: String,
    enum: [
      'estate_planning',
      'crypto_assets',
      'real_estate',
      'business_succession',
      'family_trusts',
      'charitable_giving',
      'tax_planning',
      'international_planning',
      'islamic_inheritance',
      'civil_law',
      'common_law',
      'wealth_management',
      'elder_law',
      'probate',
      'asset_protection'
    ]
  }],

  // Practice areas
  practiceAreas: [{
    type: String,
    maxlength: 100
  }],

  // Jurisdictions where they can practice
  jurisdictions: [{
    country: String,
    state: String,
    isLicensed: Boolean
  }],

  // Languages
  languages: [{
    type: String,
    maxlength: 50
  }],

  // Verification
  verificationStatus: {
    type: String,
    enum: ['pending', 'under_review', 'verified', 'rejected', 'suspended'],
    default: 'pending'
  },
  verificationDocs: [{
    type: String,
    url: String,
    uploadedAt: Date,
    verified: Boolean
  }],
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: String,

  // Credential Verifications (from verification microservice)
  credentialVerifications: [{
    // Type of credential being verified
    credentialType: {
      type: String,
      enum: [
        'bar_license',
        'cpa_license',
        'cfp_certification',
        'insurance_license',
        'finra_registration',
        'notary_commission',
        'islamic_finance_cert',
        'other'
      ]
    },
    // Jurisdiction where credential was issued
    jurisdiction: {
      country: String,
      state: String
    },
    // License/certification number
    licenseNumber: String,
    // Verification status
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'verified', 'failed', 'expired', 'manual_review'],
      default: 'pending'
    },
    // How the credential was verified
    verificationMethod: {
      type: String,
      enum: ['api', 'scraper', 'manual', 'self_reported']
    },
    // Which provider performed verification
    providerUsed: String,
    // Verification job ID from microservice
    verificationJobId: String,
    // When verification was completed
    verifiedAt: Date,
    // Who verified (user ID for manual, 'system' for automated)
    verifiedBy: String,
    // Credential expiry date
    expiryDate: Date,
    // When we last checked this credential
    lastChecked: Date,
    // Data returned from verification
    verifiedData: {
      name: String,
      licenseStatus: String,
      issueDate: Date,
      firm: String,
      additionalInfo: mongoose.Schema.Types.Mixed
    },
    // Raw response from provider (for debugging)
    rawResponse: mongoose.Schema.Types.Mixed,
    // Failure reason if verification failed
    failureReason: String,
    // Admin notes
    notes: String
  }],

  // Availability
  acceptingClients: {
    type: Boolean,
    default: true
  },
  consultationType: [{
    type: String,
    enum: ['in_person', 'video', 'phone', 'email']
  }],
  consultationRate: {
    type: Number,
    min: 0
  },
  consultationCurrency: {
    type: String,
    default: 'USD'
  },
  bookingUrl: String,
  contactEmail: String,
  contactPhone: String,

  // Featured/Premium listing
  isFeatured: {
    type: Boolean,
    default: false
  },
  featuredUntil: Date,

  // Reviews
  reviews: [reviewSchema],
  
  // Aggregated stats
  stats: {
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 0
    },
    clientsHelped: {
      type: Number,
      default: 0
    },
    responseTime: {
      type: String,
      enum: ['within_hour', 'same_day', 'within_48h', 'within_week'],
      default: 'within_48h'
    }
  },

  // Profile completeness
  profileCompleteness: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },

  // Status
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
advisorProfileSchema.index({ verificationStatus: 1, isActive: 1 });
advisorProfileSchema.index({ specializations: 1 });
advisorProfileSchema.index({ 'jurisdictions.country': 1, 'jurisdictions.state': 1 });
advisorProfileSchema.index({ 'stats.rating': -1 });
advisorProfileSchema.index({ isFeatured: -1, 'stats.rating': -1 });
advisorProfileSchema.index({ 'credentialVerifications.status': 1 });
advisorProfileSchema.index({ 'credentialVerifications.credentialType': 1 });

// Find verified advisors
advisorProfileSchema.statics.findVerified = async function(filters = {}) {
  const query = {
    verificationStatus: 'verified',
    isActive: true
  };
  
  if (filters.specializations?.length) {
    query.specializations = { $in: filters.specializations };
  }
  if (filters.jurisdiction) {
    query['jurisdictions.country'] = filters.jurisdiction.country;
    if (filters.jurisdiction.state) {
      query['jurisdictions.state'] = filters.jurisdiction.state;
    }
  }
  if (filters.acceptingClients !== undefined) {
    query.acceptingClients = filters.acceptingClients;
  }
  if (filters.languages?.length) {
    query.languages = { $in: filters.languages };
  }
  
  let sortOptions = { isFeatured: -1 };
  switch (filters.sortBy) {
    case 'rating':
      sortOptions['stats.rating'] = -1;
      break;
    case 'experience':
      sortOptions.yearsExperience = -1;
      break;
    case 'reviews':
      sortOptions['stats.reviewCount'] = -1;
      break;
    default:
      sortOptions['stats.rating'] = -1;
  }
  
  return this.find(query)
    .sort(sortOptions)
    .skip(filters.skip || 0)
    .limit(filters.limit || 20)
    .populate('socialProfileId', 'displayName handle avatar bio')
    .populate('userId', 'email profile');
};

// Calculate profile completeness
advisorProfileSchema.methods.calculateCompleteness = function() {
  let score = 0;
  const checks = [
    { field: this.title, weight: 10 },
    { field: this.firm, weight: 5 },
    { field: this.yearsExperience, weight: 5 },
    { field: this.specializations?.length, weight: 15 },
    { field: this.jurisdictions?.length, weight: 10 },
    { field: this.languages?.length, weight: 5 },
    { field: this.education?.length, weight: 10 },
    { field: this.licenseNumber, weight: 15 },
    { field: this.consultationType?.length, weight: 5 },
    { field: this.bookingUrl || this.contactEmail, weight: 10 },
    { field: this.verificationStatus === 'verified', weight: 10 }
  ];
  
  checks.forEach(check => {
    if (check.field) score += check.weight;
  });
  
  this.profileCompleteness = score;
  return score;
};

// Update rating stats
advisorProfileSchema.methods.updateRatingStats = async function() {
  const visibleReviews = this.reviews.filter(r => !r.isHidden);
  
  if (visibleReviews.length === 0) {
    this.stats.rating = 0;
    this.stats.reviewCount = 0;
  } else {
    const sum = visibleReviews.reduce((acc, r) => acc + r.rating, 0);
    this.stats.rating = Math.round((sum / visibleReviews.length) * 10) / 10;
    this.stats.reviewCount = visibleReviews.length;
  }
  
  return this.save();
};

// Get verified credentials count
advisorProfileSchema.methods.getVerifiedCredentialsCount = function() {
  if (!this.credentialVerifications) return 0;
  return this.credentialVerifications.filter(c => c.status === 'verified').length;
};

// Check if a specific credential is verified
advisorProfileSchema.methods.isCredentialVerified = function(credentialType, jurisdiction) {
  if (!this.credentialVerifications) return false;
  
  return this.credentialVerifications.some(c => 
    c.credentialType === credentialType &&
    c.status === 'verified' &&
    c.jurisdiction?.country === jurisdiction?.country &&
    (!jurisdiction?.state || c.jurisdiction?.state === jurisdiction?.state)
  );
};

// Add or update a credential verification
advisorProfileSchema.methods.updateCredentialVerification = function(verificationData) {
  if (!this.credentialVerifications) {
    this.credentialVerifications = [];
  }
  
  // Find existing verification for this credential
  const existingIndex = this.credentialVerifications.findIndex(c =>
    c.credentialType === verificationData.credentialType &&
    c.licenseNumber === verificationData.licenseNumber &&
    c.jurisdiction?.country === verificationData.jurisdiction?.country &&
    c.jurisdiction?.state === verificationData.jurisdiction?.state
  );
  
  if (existingIndex >= 0) {
    // Update existing
    Object.assign(this.credentialVerifications[existingIndex], verificationData);
  } else {
    // Add new
    this.credentialVerifications.push(verificationData);
  }
  
  return this.save();
};

// Get credentials that need re-verification (expired or expiring soon)
advisorProfileSchema.methods.getCredentialsNeedingReverification = function(daysBeforeExpiry = 30) {
  if (!this.credentialVerifications) return [];
  
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + daysBeforeExpiry);
  
  return this.credentialVerifications.filter(c =>
    c.status === 'verified' &&
    c.expiryDate &&
    new Date(c.expiryDate) <= threshold
  );
};

// Static: Find advisors with pending credential verifications
advisorProfileSchema.statics.findWithPendingVerifications = function() {
  return this.find({
    'credentialVerifications.status': { $in: ['pending', 'in_progress', 'manual_review'] }
  });
};

// Static: Find advisors with all credentials verified
advisorProfileSchema.statics.findFullyVerified = function() {
  return this.find({
    verificationStatus: 'verified',
    isActive: true,
    $or: [
      { credentialVerifications: { $size: 0 } }, // No credentials to verify
      { 
        credentialVerifications: { $exists: true, $ne: [] },
        'credentialVerifications.status': { $not: { $in: ['pending', 'in_progress', 'failed', 'manual_review'] } }
      }
    ]
  });
};

export default mongoose.model('AdvisorProfile', advisorProfileSchema);

