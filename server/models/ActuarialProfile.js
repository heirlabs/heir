import mongoose from 'mongoose';

/**
 * ActuarialProfile Model
 * 
 * Stores actuarial analysis for users and beneficiaries, including
 * life expectancy estimates, risk assessments, and financial metrics
 * powered by the MORBID Actuarial AI model.
 */

// Factor that influences life expectancy
const lifeFactorSchema = new mongoose.Schema({
  factor: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['demographic', 'health', 'lifestyle', 'socioeconomic', 'genetic'],
    default: 'demographic'
  },
  impact: {
    type: Number,  // Years +/- from baseline
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.8
  },
  notes: String
}, { _id: false });

// Risk category assessment
const riskCategorySchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['longevity', 'health', 'financial', 'legal', 'family', 'tax'],
    required: true
  },
  score: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  },
  level: {
    type: String,
    enum: ['low', 'moderate', 'high', 'critical'],
    required: true
  },
  factors: [String],
  notes: String
}, { _id: false });

// Chat message for conversation history
const chatMessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    tokens: Number,
    processingTime: Number
  }
}, { _id: false });

// Insurance recommendation
const insuranceRecommendationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['term_life', 'permanent_life', 'long_term_care', 'disability', 'annuity'],
    required: true
  },
  recommendedCoverage: Number,
  reasoning: String,
  priority: {
    type: String,
    enum: ['essential', 'recommended', 'optional'],
    default: 'recommended'
  }
}, { _id: false });

const actuarialProfileSchema = new mongoose.Schema({
  // Subject identification
  subjectType: {
    type: String,
    enum: ['user', 'beneficiary'],
    required: true
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  // Owner of this profile (the user who created it)
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Subject name (for beneficiaries, or user's name)
  subjectName: {
    firstName: String,
    lastName: String
  },

  // Demographics (input data)
  demographics: {
    birthDate: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    country: {
      type: String,
      required: true,
      default: 'US'
    },
    state: String,
    
    // Health indicators (optional, improves accuracy)
    smokingStatus: {
      type: String,
      enum: ['never', 'former', 'current', 'unknown'],
      default: 'unknown'
    },
    healthRating: {
      type: String,
      enum: ['excellent', 'very_good', 'good', 'fair', 'poor', 'unknown'],
      default: 'unknown'
    },
    bmi: {
      type: Number,
      min: 10,
      max: 60
    },
    
    // Additional factors
    occupation: String,
    educationLevel: {
      type: String,
      enum: ['less_than_high_school', 'high_school', 'some_college', 'bachelors', 'graduate', 'unknown'],
      default: 'unknown'
    },
    maritalStatus: {
      type: String,
      enum: ['single', 'married', 'divorced', 'widowed', 'unknown'],
      default: 'unknown'
    },
    incomeLevel: {
      type: String,
      enum: ['low', 'lower_middle', 'middle', 'upper_middle', 'high', 'unknown'],
      default: 'unknown'
    }
  },

  // Life Expectancy Analysis
  lifeExpectancy: {
    // Current age at time of calculation
    currentAge: {
      type: Number,
      required: true
    },
    
    // Estimated remaining years
    estimatedYears: {
      type: Number,
      required: true
    },
    
    // Total expected lifespan
    estimatedLifespan: {
      type: Number,
      required: true
    },
    
    // Confidence interval
    confidenceInterval: {
      low: Number,
      high: Number,
      level: {
        type: Number,
        default: 0.95  // 95% confidence
      }
    },
    
    // Mortality table used
    mortalityTable: {
      type: String,
      default: 'SSA_2024'  // Social Security Administration 2024 tables
    },
    
    // Calculation timestamp
    calculatedAt: {
      type: Date,
      default: Date.now
    },
    
    // Factors that influenced the estimate
    factors: [lifeFactorSchema],
    
    // Percentile rank (e.g., "lives longer than 70% of peers")
    percentileRank: {
      type: Number,
      min: 0,
      max: 100
    }
  },

  // Financial Metrics
  financialMetrics: {
    // Discount rate used for calculations
    discountRate: {
      type: Number,
      default: 0.05  // 5%
    },
    
    // Present value factors
    presentValueFactor: Number,
    
    // Annuity factor (for calculating lifetime income needs)
    annuityFactor: Number,
    
    // Estimated Social Security benefits (if US)
    estimatedSSBenefits: {
      atAge62: Number,
      atAge67: Number,
      atAge70: Number,
      currency: { type: String, default: 'USD' }
    },
    
    // Insurance recommendations
    insuranceNeeds: [insuranceRecommendationSchema],
    
    // Estate planning timeline
    planningHorizon: {
      shortTerm: Number,  // Years
      mediumTerm: Number,
      longTerm: Number
    }
  },

  // Risk Assessment
  riskAssessment: {
    // Overall risk level
    overallRisk: {
      type: String,
      enum: ['low', 'moderate', 'high', 'critical'],
      required: true
    },
    
    // Overall risk score (0-100)
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    
    // Breakdown by category
    categories: [riskCategorySchema],
    
    // Key recommendations
    recommendations: [{
      priority: {
        type: String,
        enum: ['urgent', 'high', 'medium', 'low'],
        default: 'medium'
      },
      category: String,
      title: String,
      description: String,
      actionItems: [String]
    }],
    
    // Estate planning specific risks
    estatePlanningRisks: [{
      risk: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      },
      mitigation: String
    }]
  },

  // Conversation History (for MORBID chat interactions)
  conversationHistory: [chatMessageSchema],

  // Comparison with beneficiaries (for testators)
  beneficiaryComparisons: [{
    beneficiaryProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ActuarialProfile'
    },
    relationship: String,
    lifeExpectancyDiff: Number,  // Years difference
    outliveProbability: Number,   // Probability subject outlives beneficiary
    notes: String
  }],

  // Metadata
  version: {
    type: String,
    default: '1.0'
  },
  modelVersion: {
    type: String,
    default: 'MORBID-v010'
  },
  dataQuality: {
    type: String,
    enum: ['minimal', 'basic', 'detailed', 'comprehensive'],
    default: 'basic'
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  isStale: {
    type: Boolean,
    default: false
  },
  staleReason: String,
  
  // User consent tracking
  consentGiven: {
    type: Boolean,
    default: false
  },
  consentTimestamp: Date,
  consentVersion: String

}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
actuarialProfileSchema.index({ ownerId: 1, subjectType: 1 });
actuarialProfileSchema.index({ subjectType: 1, subjectId: 1 }, { unique: true });
actuarialProfileSchema.index({ 'demographics.country': 1 });
actuarialProfileSchema.index({ lastUpdated: -1 });
actuarialProfileSchema.index({ isStale: 1 });

// Virtual for age
actuarialProfileSchema.virtual('currentAge').get(function() {
  if (!this.demographics?.birthDate) return null;
  const today = new Date();
  const birthDate = new Date(this.demographics.birthDate);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for years until expected death
actuarialProfileSchema.virtual('yearsRemaining').get(function() {
  return this.lifeExpectancy?.estimatedYears || null;
});

// Check if profile needs refresh (> 1 year old or marked stale)
actuarialProfileSchema.methods.needsRefresh = function() {
  if (this.isStale) return true;
  
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  
  return this.lastUpdated < oneYearAgo;
};

// Mark profile as stale (e.g., when health changes)
actuarialProfileSchema.methods.markStale = function(reason) {
  this.isStale = true;
  this.staleReason = reason;
  return this.save();
};

// Get a summary for display
actuarialProfileSchema.methods.getSummary = function() {
  return {
    subjectType: this.subjectType,
    subjectName: this.subjectName ? 
      `${this.subjectName.firstName} ${this.subjectName.lastName}`.trim() : 
      'Unknown',
    currentAge: this.currentAge,
    lifeExpectancy: this.lifeExpectancy?.estimatedYears,
    estimatedLifespan: this.lifeExpectancy?.estimatedLifespan,
    overallRisk: this.riskAssessment?.overallRisk,
    overallScore: this.riskAssessment?.overallScore,
    dataQuality: this.dataQuality,
    lastUpdated: this.lastUpdated,
    needsRefresh: this.needsRefresh()
  };
};

// Find profiles by owner
actuarialProfileSchema.statics.findByOwner = function(ownerId) {
  return this.find({ ownerId }).sort({ subjectType: 1, createdAt: -1 });
};

// Find user's own profile
actuarialProfileSchema.statics.findUserProfile = function(userId) {
  return this.findOne({ ownerId: userId, subjectType: 'user', subjectId: userId });
};

// Find beneficiary profiles for a user
actuarialProfileSchema.statics.findBeneficiaryProfiles = function(ownerId) {
  return this.find({ ownerId, subjectType: 'beneficiary' }).sort({ createdAt: -1 });
};

// Calculate data quality based on filled fields
actuarialProfileSchema.pre('save', function() {
  const demo = this.demographics;
  let filledFields = 0;
  let totalFields = 0;
  
  // Count filled optional fields
  const optionalFields = [
    'smokingStatus', 'healthRating', 'bmi', 'occupation', 
    'educationLevel', 'maritalStatus', 'incomeLevel'
  ];
  
  optionalFields.forEach(field => {
    totalFields++;
    if (demo[field] && demo[field] !== 'unknown') {
      filledFields++;
    }
  });
  
  const ratio = filledFields / totalFields;
  
  if (ratio >= 0.8) {
    this.dataQuality = 'comprehensive';
  } else if (ratio >= 0.5) {
    this.dataQuality = 'detailed';
  } else if (ratio >= 0.2) {
    this.dataQuality = 'basic';
  } else {
    this.dataQuality = 'minimal';
  }
  
  this.lastUpdated = new Date();
});

export default mongoose.model('ActuarialProfile', actuarialProfileSchema);

