import mongoose from 'mongoose';

/**
 * RecoverySearch Model
 *
 * Tracks search queries and results for asset discovery. Stores:
 * - Search parameters and criteria
 * - Results from various data sources
 * - Entity matching details
 * - Cache for expensive queries
 */

const SearchResultSchema = new mongoose.Schema({
  source: {
    type: String,
    enum: [
      'unclaimed_property',
      'state_database',
      'institution_lookup',
      'blockchain_scan',
      'exchange_check',
      'document_extraction',
      'ai_inference'
    ],
    required: true
  },
  sourceState: String,
  sourceInstitution: String,

  // The found asset/match
  result: {
    type: {
      type: String,
      enum: ['unclaimed_property', 'account', 'wallet', 'policy', 'other']
    },
    holderName: String,
    ownerName: String,
    propertyType: String,
    reportedValue: Number,
    reportedDate: Date,
    address: String,
    city: String,
    state: String,
    zipCode: String,
    // For crypto
    walletAddress: String,
    chain: String,
    balance: Number,
    tokenSymbol: String,
    // For accounts
    accountType: String,
    institutionName: String,
    lastActivity: Date,
    // Raw data from source
    rawData: mongoose.Schema.Types.Mixed
  },

  // Match confidence
  confidence: {
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    nameMatch: Number,
    addressMatch: Number,
    dateMatch: Number,
    otherFactors: mongoose.Schema.Types.Mixed
  },

  // Status
  status: {
    type: String,
    enum: ['new', 'reviewed', 'converted_to_claim', 'dismissed', 'flagged'],
    default: 'new'
  },

  // If converted to a claim
  claimId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryClaim'
  },

  // User notes
  notes: String,
  reviewedAt: Date,
  reviewedBy: mongoose.Schema.Types.ObjectId
}, { _id: true });

const RecoverySearchSchema = new mongoose.Schema({
  // Owner
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Associated case
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryCase',
    index: true
  },

  // Search type
  searchType: {
    type: String,
    enum: [
      'unclaimed_property_single',
      'unclaimed_property_all',
      'institution_search',
      'crypto_scan',
      'document_analysis',
      'entity_resolution',
      'comprehensive'
    ],
    required: true,
    index: true
  },

  // Search parameters
  parameters: {
    // Person being searched for
    firstName: String,
    middleName: String,
    lastName: String,
    maidenName: String,
    aliases: [String],
    dateOfBirth: Date,
    dateOfDeath: Date,
    ssn: {
      type: String,
      select: false
    },
    // Address info
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    },
    previousAddresses: [{
      street: String,
      city: String,
      state: String,
      zipCode: String
    }],
    // Contact info
    email: String,
    phone: String,
    // For specific searches
    targetStates: [String],
    targetInstitutions: [String],
    targetChains: [String],
    walletAddresses: [String],
    // Search options
    includeAliases: Boolean,
    fuzzyMatch: Boolean,
    confidenceThreshold: Number
  },

  // Search status
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'failed', 'partial'],
    default: 'pending',
    index: true
  },

  // Search progress for multi-source searches
  progress: {
    totalSources: Number,
    completedSources: Number,
    currentSource: String,
    errors: [{
      source: String,
      error: String,
      timestamp: Date
    }]
  },

  // Results
  results: [SearchResultSchema],

  // Summary statistics
  summary: {
    totalResults: {
      type: Number,
      default: 0
    },
    highConfidenceResults: {
      type: Number,
      default: 0
    },
    estimatedTotalValue: Number,
    resultsBySource: mongoose.Schema.Types.Mixed,
    resultsByState: mongoose.Schema.Types.Mixed,
    resultsByType: mongoose.Schema.Types.Mixed
  },

  // Credits used
  creditsUsed: {
    type: Number,
    default: 0
  },

  // Timing
  startedAt: Date,
  completedAt: Date,
  duration: Number, // milliseconds

  // Cache control
  cache: {
    key: String,
    expiresAt: Date,
    hitCount: {
      type: Number,
      default: 0
    }
  },

  // Error details if failed
  error: {
    message: String,
    code: String,
    details: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes
RecoverySearchSchema.index({ userId: 1, searchType: 1 });
RecoverySearchSchema.index({ caseId: 1, createdAt: -1 });
RecoverySearchSchema.index({ 'cache.key': 1 }, { sparse: true });
RecoverySearchSchema.index({ status: 1, createdAt: -1 });

// Virtual for result count
RecoverySearchSchema.virtual('resultCount').get(function() {
  return this.results?.length || 0;
});

// Pre-save middleware
RecoverySearchSchema.pre('save', function() {
  // Update summary when results change
  if (this.isModified('results')) {
    this.summary.totalResults = this.results.length;
    this.summary.highConfidenceResults = this.results.filter(r => r.confidence?.score >= 80).length;

    // Calculate estimated total value
    this.summary.estimatedTotalValue = this.results.reduce((sum, r) => {
      return sum + (r.result?.reportedValue || 0);
    }, 0);

    // Group by source
    this.summary.resultsBySource = this.results.reduce((acc, r) => {
      acc[r.source] = (acc[r.source] || 0) + 1;
      return acc;
    }, {});

    // Group by state
    this.summary.resultsByState = this.results.reduce((acc, r) => {
      const state = r.result?.state || r.sourceState || 'unknown';
      acc[state] = (acc[state] || 0) + 1;
      return acc;
    }, {});

    // Group by type
    this.summary.resultsByType = this.results.reduce((acc, r) => {
      const type = r.result?.type || 'other';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
  }

  // Calculate duration when completed
  if (this.isModified('status') && this.status === 'completed' && this.startedAt) {
    this.completedAt = new Date();
    this.duration = this.completedAt - this.startedAt;
  }

});

// Instance methods
RecoverySearchSchema.methods.start = function() {
  this.status = 'in_progress';
  this.startedAt = new Date();
  return this;
};

RecoverySearchSchema.methods.complete = function(results = []) {
  this.status = 'completed';
  this.results = results;
  this.completedAt = new Date();
  if (this.startedAt) {
    this.duration = this.completedAt - this.startedAt;
  }
  return this;
};

RecoverySearchSchema.methods.fail = function(error) {
  this.status = 'failed';
  this.error = {
    message: error.message || String(error),
    code: error.code,
    details: error.details
  };
  this.completedAt = new Date();
  return this;
};

RecoverySearchSchema.methods.addResult = function(result) {
  this.results.push(result);
  return this;
};

RecoverySearchSchema.methods.addResults = function(results) {
  this.results.push(...results);
  return this;
};

RecoverySearchSchema.methods.updateProgress = function(completedSources, currentSource, error = null) {
  this.progress.completedSources = completedSources;
  this.progress.currentSource = currentSource;
  if (error) {
    this.progress.errors.push({
      source: currentSource,
      error: error.message || String(error),
      timestamp: new Date()
    });
  }
  return this;
};

RecoverySearchSchema.methods.markResultReviewed = function(resultId, status, notes, reviewerId) {
  const result = this.results.id(resultId);
  if (result) {
    result.status = status;
    result.notes = notes;
    result.reviewedAt = new Date();
    result.reviewedBy = reviewerId;
  }
  return this;
};

RecoverySearchSchema.methods.convertResultToClaim = function(resultId, claimId) {
  const result = this.results.id(resultId);
  if (result) {
    result.status = 'converted_to_claim';
    result.claimId = claimId;
    result.reviewedAt = new Date();
  }
  return this;
};

RecoverySearchSchema.methods.getHighConfidenceResults = function(threshold = 80) {
  return this.results.filter(r => r.confidence?.score >= threshold);
};

RecoverySearchSchema.methods.getNewResults = function() {
  return this.results.filter(r => r.status === 'new');
};

// Static methods
RecoverySearchSchema.statics.findByCase = function(caseId) {
  return this.find({ caseId }).sort({ createdAt: -1 });
};

RecoverySearchSchema.statics.findByUser = function(userId, limit = 20) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit);
};

RecoverySearchSchema.statics.findRecent = function(userId, searchType, hours = 24) {
  const cutoff = new Date();
  cutoff.setHours(cutoff.getHours() - hours);

  return this.findOne({
    userId,
    searchType,
    status: 'completed',
    createdAt: { $gte: cutoff }
  }).sort({ createdAt: -1 });
};

RecoverySearchSchema.statics.findByCacheKey = async function(cacheKey) {
  const search = await this.findOne({
    'cache.key': cacheKey,
    'cache.expiresAt': { $gt: new Date() }
  });

  if (search) {
    search.cache.hitCount++;
    await search.save();
  }

  return search;
};

RecoverySearchSchema.statics.generateCacheKey = function(params) {
  const keyParts = [
    params.firstName?.toLowerCase(),
    params.lastName?.toLowerCase(),
    params.address?.state?.toLowerCase(),
    params.targetStates?.sort().join(',')
  ].filter(Boolean);

  return keyParts.join('|');
};

RecoverySearchSchema.statics.getStatsByUser = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$searchType',
        count: { $sum: 1 },
        totalResults: { $sum: '$summary.totalResults' },
        totalCreditsUsed: { $sum: '$creditsUsed' },
        avgDuration: { $avg: '$duration' }
      }
    }
  ]);
};

RecoverySearchSchema.statics.cleanupOldSearches = function(daysOld = 90) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysOld);

  return this.deleteMany({
    createdAt: { $lt: cutoff },
    caseId: null // Only delete orphaned searches
  });
};

const RecoverySearch = mongoose.model('RecoverySearch', RecoverySearchSchema);

export default RecoverySearch;
