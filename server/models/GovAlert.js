import mongoose from 'mongoose';

const GovAlertSchema = new mongoose.Schema({
  // Alert classification
  type: {
    type: String,
    enum: [
      'large_transfer',           // Transfer above threshold (default $50K)
      'rapid_distribution',       // Multiple distributions in short time
      'unusual_pattern',          // Statistical anomaly detected
      'watchlist_match',          // Address matches a watchlist
      'beneficiary_change',       // Unexpected beneficiary modification
      'early_claim',              // Claim attempt before lockup
      'high_frequency_activity',  // Unusually high transaction count
      'dormant_activation',       // Long-dormant account suddenly active
      'cross_chain_movement',     // Assets moving across chains
      'kyc_mismatch',             // KYC data inconsistency
    ],
    required: true,
    index: true
  },
  
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true,
    index: true
  },
  
  // Related entities
  contractAddress: {
    type: String,
    index: true
  },
  
  userAddress: {
    type: String,
    index: true
  },
  
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  
  network: {
    type: String,
    index: true
  },
  
  // Alert content
  title: {
    type: String,
    required: true
  },
  
  description: {
    type: String,
    required: true
  },
  
  // Transaction/event that triggered the alert
  triggerTxHash: String,
  triggerBlockNumber: Number,
  triggerTimestamp: Date,
  
  // Additional context
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
    // Can include: amount, currency, from, to, threshold, pattern details, etc.
  },
  
  // Review workflow
  status: {
    type: String,
    enum: ['new', 'reviewing', 'reviewed', 'dismissed', 'escalated', 'resolved'],
    default: 'new',
    index: true
  },
  
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  reviewedAt: Date,
  
  reviewNotes: String,
  
  escalatedTo: String, // External reference (e.g., regulatory body case number)
  
  escalatedAt: Date,
  
  resolvedAt: Date,
  
  resolutionNotes: String,
  
  // For duplicate detection
  fingerprint: {
    type: String,
    index: true
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: false // We use custom timestamp fields
});

// Compound indexes for common queries
GovAlertSchema.index({ status: 1, severity: -1, createdAt: -1 });
GovAlertSchema.index({ contractAddress: 1, createdAt: -1 });
GovAlertSchema.index({ type: 1, status: 1, createdAt: -1 });

// Pre-save hook to update updatedAt
GovAlertSchema.pre('save', function() {
  this.updatedAt = new Date();
});

// Static method to create an alert (with deduplication)
GovAlertSchema.statics.createAlert = async function(data) {
  try {
    // Generate fingerprint for deduplication
    const fingerprintBase = `${data.type}:${data.contractAddress || ''}:${data.userAddress || ''}:${data.triggerTxHash || ''}`;
    const fingerprint = require('crypto')
      .createHash('sha256')
      .update(fingerprintBase)
      .digest('hex')
      .slice(0, 32);
    
    // Check for recent duplicate (within 1 hour)
    const recentDupe = await this.findOne({
      fingerprint,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    });
    
    if (recentDupe) {
      // Update existing alert's metadata if needed
      if (data.metadata) {
        recentDupe.metadata = { ...recentDupe.metadata, ...data.metadata };
        await recentDupe.save();
      }
      return recentDupe;
    }
    
    const alert = new this({
      ...data,
      fingerprint,
      createdAt: new Date()
    });
    
    await alert.save();
    return alert;
  } catch (err) {
    console.error('GovAlert.createAlert failed:', err.message);
    return null;
  }
};

// Static method to get alerts summary
GovAlertSchema.statics.getSummary = async function() {
  const [bySeverity, byStatus, byType] = await Promise.all([
    this.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } }
    ]),
    this.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    this.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ])
  ]);
  
  return {
    bySeverity: Object.fromEntries(bySeverity.map(r => [r._id, r.count])),
    byStatus: Object.fromEntries(byStatus.map(r => [r._id, r.count])),
    byType: byType.map(r => ({ type: r._id, count: r.count }))
  };
};

// Instance method to mark as reviewed
GovAlertSchema.methods.markReviewed = async function(reviewerId, notes = '') {
  this.status = 'reviewed';
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  this.reviewNotes = notes;
  return this.save();
};

// Instance method to escalate
GovAlertSchema.methods.escalate = async function(reviewerId, externalRef, notes = '') {
  this.status = 'escalated';
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  this.escalatedTo = externalRef;
  this.escalatedAt = new Date();
  this.reviewNotes = notes;
  return this.save();
};

// Instance method to dismiss
GovAlertSchema.methods.dismiss = async function(reviewerId, notes = '') {
  this.status = 'dismissed';
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  this.reviewNotes = notes;
  return this.save();
};

// Instance method to resolve
GovAlertSchema.methods.resolve = async function(reviewerId, notes = '') {
  this.status = 'resolved';
  this.resolvedAt = new Date();
  this.resolutionNotes = notes;
  if (!this.reviewedBy) {
    this.reviewedBy = reviewerId;
    this.reviewedAt = new Date();
  }
  return this.save();
};

export const GovAlert = mongoose.model('GovAlert', GovAlertSchema);
export default GovAlert;

