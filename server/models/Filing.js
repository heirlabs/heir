import mongoose from 'mongoose';

/**
 * Filing Model
 * 
 * Tracks the complete lifecycle of government filings:
 * - Business Entity Formations (LLC, Corp, Trust)
 * - Real Estate Deed Recordings
 * - Court/Probate Filings
 * 
 * Modeled after LegalZoom's filing infrastructure with enterprise-grade reliability.
 */

const FilingEventSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['created', 'validated', 'queued', 'submitted', 'accepted', 'rejected', 'recorded', 'cancelled', 'error'],
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  message: String,
  metadata: mongoose.Schema.Types.Mixed,
  // Who/what triggered this event
  actor: {
    type: {
      type: String,
      enum: ['system', 'user', 'provider', 'webhook'],
      default: 'system'
    },
    id: String
  }
}, { _id: false });

const RejectionDetailSchema = new mongoose.Schema({
  code: String,
  message: String,
  field: String, // Which field caused the rejection
  suggestedFix: String,
  receivedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const FilingSchema = new mongoose.Schema({
  // Core identifiers
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Idempotency key to prevent duplicate filings
  idempotencyKey: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Filing classification
  category: {
    type: String,
    enum: ['business_formation', 'deed_recording', 'court_filing', 'annual_report', 'amendment', 'insurance_policy_filing'],
    required: true,
    index: true
  },
  
  // Sub-type within category
  filingType: {
    type: String,
    required: true
    // Examples: 'llc_formation', 'corporation_formation', 'trust_registration',
    //           'quit_claim_deed', 'warranty_deed', 'probate_petition',
    //           'life_insurance_policy'
  },
  
  // Jurisdiction details (critical for routing to correct authority)
  jurisdiction: {
    country: {
      type: String,
      default: 'usa'
    },
    state: {
      type: String,
      required: true,
      index: true
    },
    county: String, // Required for deed recordings
    filingAuthority: String // e.g., 'Secretary of State', 'County Recorder'
  },
  
  // Status lifecycle
  status: {
    type: String,
    enum: [
      'draft',           // Initial creation, not yet validated
      'validated',       // Passed all validation checks
      'queued',          // In queue for submission
      'submitted',       // Sent to government/provider
      'processing',      // Government is processing
      'pending_review',  // Government review required
      'correction_needed', // Rejected but fixable
      'accepted',        // Government accepted
      'recorded',        // Officially recorded/filed
      'cancelled',       // User or system cancelled
      'failed'           // Permanent failure
    ],
    default: 'draft',
    index: true
  },
  
  // The actual filing data (structure varies by filingType)
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  
  // Standardized/normalized data after validation
  normalizedData: {
    type: mongoose.Schema.Types.Mixed
  },
  
  // Documents attached to this filing
  documents: [{
    type: {
      type: String, // 'articles_of_organization', 'operating_agreement', 'deed', etc.
      required: true
    },
    filename: String,
    url: String,
    hash: String, // SHA-256 for integrity verification
    mimeType: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Provider/API tracking
  provider: {
    name: {
      type: String,
      enum: ['corpnet', 'fileforms', 'simplifile', 'courtfileapi', 'mock', 'manual'],
      default: 'mock'
    },
    orderId: String,       // Provider's order/tracking ID
    confirmationNumber: String, // Government confirmation number
    trackingUrl: String,   // URL to check status
    submittedAt: Date,
    lastCheckedAt: Date,
    rawResponse: mongoose.Schema.Types.Mixed // Last API response
  },
  
  // For corrections/resubmissions
  rejections: [RejectionDetailSchema],
  
  // Full event history for audit trail
  events: [FilingEventSchema],
  
  // Fees and payment tracking
  fees: {
    stateFee: {
      type: Number,
      default: 0
    },
    serviceFee: {
      type: Number,
      default: 0
    },
    expediteFee: {
      type: Number,
      default: 0
    },
    totalFee: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending'
    },
    paymentId: String, // Stripe payment intent ID
    paidAt: Date
  },
  
  // Processing options
  options: {
    expedited: {
      type: Boolean,
      default: false
    },
    priority: {
      type: String,
      enum: ['standard', 'rush', '24hour', 'same_day'],
      default: 'standard'
    },
    notifyOnUpdate: {
      type: Boolean,
      default: true
    }
  },
  
  // Linked entities
  linkedEntities: {
    legalDocumentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LegalDocument'
    },
    contractAddress: String,
    trustId: String
  },
  
  // Output from successful filing
  result: {
    filingNumber: String,      // Official filing/document number
    recordedDate: Date,
    effectiveDate: Date,
    expirationDate: Date,      // For things like annual reports
    certificateUrl: String,    // URL to official certificate
    documentUrl: String,       // URL to recorded document
    metadata: mongoose.Schema.Types.Mixed
  },
  
  // Retry handling
  retryCount: {
    type: Number,
    default: 0
  },
  maxRetries: {
    type: Number,
    default: 3
  },
  nextRetryAt: Date,
  
  // Soft delete
  deletedAt: Date
}, {
  timestamps: true
});

// Compound indexes for common queries
FilingSchema.index({ userId: 1, status: 1 });
FilingSchema.index({ userId: 1, category: 1 });
FilingSchema.index({ 'jurisdiction.state': 1, category: 1 });
FilingSchema.index({ 'provider.orderId': 1 });
FilingSchema.index({ status: 1, nextRetryAt: 1 }); // For retry queue processing

// Virtual for display status
FilingSchema.virtual('displayStatus').get(function() {
  const statusMap = {
    draft: 'Draft',
    validated: 'Ready to Submit',
    queued: 'In Queue',
    submitted: 'Submitted',
    processing: 'Processing',
    pending_review: 'Under Review',
    correction_needed: 'Correction Needed',
    accepted: 'Accepted',
    recorded: 'Recorded',
    cancelled: 'Cancelled',
    failed: 'Failed'
  };
  return statusMap[this.status] || this.status;
});

// Instance methods
FilingSchema.methods.addEvent = function(type, message, metadata = {}, actor = { type: 'system' }) {
  this.events.push({
    type,
    message,
    metadata,
    actor,
    timestamp: new Date()
  });
  return this;
};

FilingSchema.methods.canTransitionTo = function(newStatus) {
  const validTransitions = {
    draft: ['validated', 'cancelled'],
    validated: ['queued', 'cancelled'],
    queued: ['submitted', 'cancelled', 'failed'],
    submitted: ['processing', 'pending_review', 'accepted', 'correction_needed', 'failed'],
    processing: ['accepted', 'correction_needed', 'failed'],
    pending_review: ['accepted', 'correction_needed', 'failed'],
    correction_needed: ['validated', 'cancelled'],
    accepted: ['recorded', 'failed'],
    recorded: [], // Terminal state
    cancelled: [], // Terminal state
    failed: ['draft'] // Can retry from draft
  };
  
  return validTransitions[this.status]?.includes(newStatus) || false;
};

FilingSchema.methods.transitionTo = function(newStatus, message, metadata = {}) {
  if (!this.canTransitionTo(newStatus)) {
    throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
  }
  
  this.status = newStatus;
  this.addEvent(newStatus, message, metadata);
  return this;
};

FilingSchema.methods.addRejection = function(code, message, field, suggestedFix) {
  this.rejections.push({
    code,
    message,
    field,
    suggestedFix,
    receivedAt: new Date()
  });
  return this;
};

// Static methods
FilingSchema.statics.findByIdempotencyKey = function(key) {
  return this.findOne({ idempotencyKey: key });
};

FilingSchema.statics.findPendingRetries = function() {
  return this.find({
    status: { $in: ['queued', 'submitted'] },
    nextRetryAt: { $lte: new Date() },
    retryCount: { $lt: '$maxRetries' }
  });
};

FilingSchema.statics.getStatsByUser = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

// Pre-save middleware
FilingSchema.pre('save', function() {
  // Recalculate total fees
  this.fees.totalFee = (this.fees.stateFee || 0) + 
                       (this.fees.serviceFee || 0) + 
                       (this.fees.expediteFee || 0);
  
  // Add creation event if new
  if (this.isNew && this.events.length === 0) {
    this.addEvent('created', 'Filing created');
  }
  
});

const Filing = mongoose.model('Filing', FilingSchema);

export default Filing;
