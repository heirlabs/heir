/**
 * VerificationJob Model
 * 
 * Tracks credential verification jobs and their status.
 */

import mongoose from 'mongoose';

const verificationJobSchema = new mongoose.Schema({
  // Job identification
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Link to advisor
  advisorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdvisorProfile',
    required: true,
    index: true
  },
  
  // Credential details
  credentialType: {
    type: String,
    required: true,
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
  
  // License/certification details
  licenseNumber: {
    type: String,
    required: true
  },
  
  jurisdiction: {
    country: { type: String, required: true },
    state: String
  },
  
  // Additional data for verification
  applicantName: {
    firstName: String,
    lastName: String
  },
  
  // Job status
  status: {
    type: String,
    enum: [
      'queued',
      'in_progress',
      'verified',
      'failed',
      'manual_review',
      'expired',
      'cancelled'
    ],
    default: 'queued',
    index: true
  },
  
  // Processing details
  providerUsed: String,
  verificationMethod: {
    type: String,
    enum: ['api', 'scraper', 'manual', 'self_reported']
  },
  
  // Results
  rawResponse: mongoose.Schema.Types.Mixed,
  verifiedData: {
    name: String,
    licenseStatus: String,
    issueDate: Date,
    expiryDate: Date,
    firm: String,
    additionalInfo: mongoose.Schema.Types.Mixed
  },
  
  // Failure details
  failureReason: String,
  errorDetails: mongoose.Schema.Types.Mixed,
  
  // Admin review
  adminReview: {
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date,
    decision: {
      type: String,
      enum: ['approved', 'rejected', 'needs_info']
    },
    notes: String,
    documentsUploaded: [{
      name: String,
      url: String,
      uploadedAt: Date
    }]
  },
  
  // Timing
  queuedAt: {
    type: Date,
    default: Date.now
  },
  startedAt: Date,
  completedAt: Date,
  
  // Retry tracking
  attempts: {
    type: Number,
    default: 0
  },
  maxAttempts: {
    type: Number,
    default: 3
  },
  lastAttemptAt: Date,
  
  // Webhook notification
  webhookSent: {
    type: Boolean,
    default: false
  },
  webhookSentAt: Date,
  webhookError: String
  
}, {
  timestamps: true
});

// Indexes for common queries
verificationJobSchema.index({ status: 1, createdAt: -1 });
verificationJobSchema.index({ advisorId: 1, credentialType: 1 });
verificationJobSchema.index({ 'jurisdiction.country': 1, 'jurisdiction.state': 1 });

// Find pending manual reviews
verificationJobSchema.statics.findPendingReviews = function(options = {}) {
  const query = { status: 'manual_review' };
  
  if (options.country) {
    query['jurisdiction.country'] = options.country;
  }
  
  return this.find(query)
    .sort({ createdAt: 1 })
    .skip(options.skip || 0)
    .limit(options.limit || 50);
};

// Get stats
verificationJobSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
  
  const result = {
    total: 0,
    queued: 0,
    in_progress: 0,
    verified: 0,
    failed: 0,
    manual_review: 0
  };
  
  stats.forEach(s => {
    result[s._id] = s.count;
    result.total += s.count;
  });
  
  return result;
};

// Mark as started
verificationJobSchema.methods.markStarted = function(provider) {
  this.status = 'in_progress';
  this.startedAt = new Date();
  this.providerUsed = provider;
  this.attempts += 1;
  this.lastAttemptAt = new Date();
  return this.save();
};

// Mark as completed
verificationJobSchema.methods.markCompleted = function(verifiedData, rawResponse) {
  this.status = 'verified';
  this.completedAt = new Date();
  this.verifiedData = verifiedData;
  this.rawResponse = rawResponse;
  return this.save();
};

// Mark as failed
verificationJobSchema.methods.markFailed = function(reason, errorDetails) {
  this.status = 'failed';
  this.completedAt = new Date();
  this.failureReason = reason;
  this.errorDetails = errorDetails;
  return this.save();
};

// Escalate to manual review
verificationJobSchema.methods.escalateToManual = function(reason) {
  this.status = 'manual_review';
  this.failureReason = reason || 'Automated verification failed, requires manual review';
  return this.save();
};

export default mongoose.model('VerificationJob', verificationJobSchema);

