import mongoose from 'mongoose';

/**
 * RecoveryClaim Model
 *
 * Tracks individual asset claims within a recovery case. Each claim represents
 * a potential or confirmed asset that needs to be recovered, including:
 * - Asset details (type, institution, estimated value)
 * - Claim status lifecycle
 * - Notification history
 * - Supporting documents
 * - Timeline and deadlines
 */

const NotificationHistorySchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now
  },
  method: {
    type: String,
    enum: ['email', 'mail', 'fax', 'phone', 'portal'],
    required: true
  },
  recipient: {
    name: String,
    email: String,
    address: String,
    phone: String
  },
  templateUsed: String,
  documentId: mongoose.Schema.Types.ObjectId,
  response: {
    received: Boolean,
    date: Date,
    status: {
      type: String,
      enum: ['pending', 'acknowledged', 'processing', 'approved', 'denied', 'more_info_needed']
    },
    notes: String,
    attachments: [{
      name: String,
      url: String
    }]
  },
  followUpDate: Date,
  followUpSent: Boolean
}, { _id: true });

const ClaimDocumentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'claim_form',
      'notification_letter',
      'response_letter',
      'account_statement',
      'policy_document',
      'proof_of_death',
      'proof_of_relationship',
      'identification',
      'other'
    ],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  mimeType: String,
  size: Number,
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  source: {
    type: String,
    enum: ['user_upload', 'generated', 'institution', 'ai_extracted'],
    default: 'user_upload'
  }
}, { _id: true });

const DeadlineSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'claim_filing',
      'response_deadline',
      'appeal_deadline',
      'document_submission',
      'follow_up',
      'statute_of_limitations',
      'custom'
    ],
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  description: String,
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: Date,
  reminderSent: Boolean,
  reminderDate: Date
}, { _id: true });

const ClaimEventSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'created',
      'updated',
      'status_changed',
      'notification_sent',
      'response_received',
      'document_added',
      'deadline_added',
      'deadline_completed',
      'value_updated',
      'note_added'
    ],
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  message: String,
  metadata: mongoose.Schema.Types.Mixed,
  actor: {
    type: {
      type: String,
      enum: ['system', 'user', 'institution', 'ai'],
      default: 'system'
    },
    id: String
  }
}, { _id: false });

const RecoveryClaimSchema = new mongoose.Schema({
  // Parent case
  caseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryCase',
    required: true,
    index: true
  },

  // Owner (denormalized for quick access)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Asset classification
  assetType: {
    type: String,
    enum: [
      'bank_account',
      'savings_account',
      'checking_account',
      'cd',
      'money_market',
      'brokerage',
      'retirement_401k',
      'retirement_ira',
      'pension',
      'life_insurance',
      'annuity',
      'health_insurance',
      'property_insurance',
      'safe_deposit_box',
      'unclaimed_property',
      'cryptocurrency',
      'nft',
      'defi_position',
      'real_estate',
      'vehicle',
      'business_interest',
      'intellectual_property',
      'personal_property',
      'other'
    ],
    required: true,
    index: true
  },

  // Asset category for grouping
  assetCategory: {
    type: String,
    enum: ['bank', 'investment', 'retirement', 'insurance', 'crypto', 'property', 'other'],
    required: true
  },

  // Institution/holder details
  institution: {
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['bank', 'broker', 'insurance', 'government', 'employer', 'exchange', 'protocol', 'other']
    },
    contact: {
      department: String,
      name: String,
      email: String,
      phone: String,
      fax: String,
      address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: String
      },
      website: String,
      portalUrl: String
    },
    accountNumber: {
      type: String,
      select: false
    },
    policyNumber: String,
    routingNumber: {
      type: String,
      select: false
    }
  },

  // For crypto assets
  crypto: {
    chain: {
      type: String,
      enum: ['ethereum', 'polygon', 'base', 'avalanche', 'solana', 'bitcoin', 'other']
    },
    walletAddress: String,
    contractAddress: String,
    tokenSymbol: String,
    tokenId: String,
    exchangeName: String,
    exchangeAccountEmail: String
  },

  // Value tracking
  value: {
    estimated: Number,
    confirmed: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    lastUpdated: Date,
    source: {
      type: String,
      enum: ['user_estimate', 'institution', 'ai_analysis', 'blockchain', 'document']
    }
  },

  // Claim status lifecycle
  status: {
    type: String,
    enum: [
      'discovered',
      'researching',
      'ready_to_claim',
      'notification_sent',
      'pending_response',
      'in_review',
      'additional_info_requested',
      'approved',
      'processing_payment',
      'received',
      'denied',
      'appealing',
      'closed',
      'abandoned'
    ],
    default: 'discovered',
    index: true
  },

  // Confidence score for discovered assets
  confidence: {
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    factors: [{
      factor: String,
      weight: Number,
      matched: Boolean
    }]
  },

  // Discovery source
  discoverySource: {
    type: String,
    enum: [
      'user_input',
      'unclaimed_property_search',
      'institution_search',
      'document_analysis',
      'blockchain_scan',
      'ai_suggestion',
      'heir_vault'
    ],
    default: 'user_input'
  },

  // Notification tracking
  notifications: [NotificationHistorySchema],

  // Documents specific to this claim
  documents: [ClaimDocumentSchema],

  // Important deadlines
  deadlines: [DeadlineSchema],

  // Notes and context
  notes: String,
  internalNotes: String,

  // Event history
  events: [ClaimEventSchema],

  // Recovery details (when successful)
  recovery: {
    method: {
      type: String,
      enum: ['check', 'wire', 'ach', 'crypto_transfer', 'in_kind', 'other']
    },
    amount: Number,
    currency: String,
    receivedDate: Date,
    confirmationNumber: String,
    notes: String
  },

  // Denial details (when denied)
  denial: {
    reason: String,
    date: Date,
    appealDeadline: Date,
    appealable: Boolean,
    appealNotes: String
  },

  // Priority for processing
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },

  // Soft delete
  deletedAt: Date
}, {
  timestamps: true
});

// Indexes
RecoveryClaimSchema.index({ caseId: 1, status: 1 });
RecoveryClaimSchema.index({ userId: 1, assetType: 1 });
RecoveryClaimSchema.index({ 'institution.name': 1 });
RecoveryClaimSchema.index({ status: 1, 'deadlines.date': 1 });
RecoveryClaimSchema.index({ assetCategory: 1 });

// Pre-save: set asset category based on asset type
RecoveryClaimSchema.pre('save', function() {
  const categoryMap = {
    bank_account: 'bank',
    savings_account: 'bank',
    checking_account: 'bank',
    cd: 'bank',
    money_market: 'bank',
    safe_deposit_box: 'bank',
    brokerage: 'investment',
    retirement_401k: 'retirement',
    retirement_ira: 'retirement',
    pension: 'retirement',
    life_insurance: 'insurance',
    annuity: 'insurance',
    health_insurance: 'insurance',
    property_insurance: 'insurance',
    cryptocurrency: 'crypto',
    nft: 'crypto',
    defi_position: 'crypto',
    real_estate: 'property',
    vehicle: 'property',
    business_interest: 'other',
    intellectual_property: 'other',
    personal_property: 'property',
    unclaimed_property: 'other',
    other: 'other'
  };

  this.assetCategory = categoryMap[this.assetType] || 'other';

  // Add creation event if new
  if (this.isNew && this.events.length === 0) {
    this.events.push({
      type: 'created',
      message: `Claim created for ${this.institution.name}`,
      timestamp: new Date()
    });
  }

});

// Instance methods
RecoveryClaimSchema.methods.addEvent = function(type, message, metadata = {}, actor = { type: 'system' }) {
  this.events.push({
    type,
    message,
    metadata,
    actor,
    timestamp: new Date()
  });
  return this;
};

RecoveryClaimSchema.methods.addNotification = function(notification) {
  this.notifications.push(notification);
  this.addEvent('notification_sent', `Notification sent via ${notification.method}`, {
    method: notification.method,
    recipient: notification.recipient?.name || notification.recipient?.email
  });

  // Update status if this is the first notification
  if (this.status === 'ready_to_claim' || this.status === 'discovered') {
    this.status = 'notification_sent';
    this.addEvent('status_changed', 'Status changed to notification_sent');
  }

  return this;
};

RecoveryClaimSchema.methods.addDocument = function(document) {
  this.documents.push(document);
  this.addEvent('document_added', `Document added: ${document.name}`, {
    documentType: document.type
  });
  return this;
};

RecoveryClaimSchema.methods.addDeadline = function(deadline) {
  this.deadlines.push(deadline);
  this.addEvent('deadline_added', `Deadline added: ${deadline.type}`, {
    date: deadline.date,
    type: deadline.type
  });
  return this;
};

RecoveryClaimSchema.methods.completeDeadline = function(deadlineId) {
  const deadline = this.deadlines.id(deadlineId);
  if (deadline) {
    deadline.completed = true;
    deadline.completedAt = new Date();
    this.addEvent('deadline_completed', `Deadline completed: ${deadline.type}`, {
      deadlineId
    });
  }
  return this;
};

RecoveryClaimSchema.methods.updateStatus = function(newStatus, notes) {
  const oldStatus = this.status;
  this.status = newStatus;
  this.addEvent('status_changed', `Status changed from ${oldStatus} to ${newStatus}`, {
    oldStatus,
    newStatus,
    notes
  });
  return this;
};

RecoveryClaimSchema.methods.recordRecovery = function(recoveryDetails) {
  this.recovery = {
    ...recoveryDetails,
    receivedDate: recoveryDetails.receivedDate || new Date()
  };
  this.status = 'received';
  this.value.confirmed = recoveryDetails.amount;
  this.value.lastUpdated = new Date();
  this.addEvent('status_changed', 'Asset successfully recovered', {
    amount: recoveryDetails.amount,
    method: recoveryDetails.method
  });
  return this;
};

RecoveryClaimSchema.methods.recordDenial = function(denialDetails) {
  this.denial = {
    ...denialDetails,
    date: denialDetails.date || new Date()
  };
  this.status = 'denied';
  this.addEvent('status_changed', 'Claim denied', {
    reason: denialDetails.reason,
    appealable: denialDetails.appealable
  });
  return this;
};

// Static methods
RecoveryClaimSchema.statics.findByCase = function(caseId, includeDeleted = false) {
  const query = { caseId };
  if (!includeDeleted) {
    query.deletedAt = null;
  }
  return this.find(query).sort({ priority: -1, createdAt: -1 });
};

RecoveryClaimSchema.statics.findByStatus = function(userId, status) {
  return this.find({
    userId,
    status,
    deletedAt: null
  }).sort({ updatedAt: -1 });
};

RecoveryClaimSchema.statics.findUpcomingDeadlines = function(userId, daysAhead = 14) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);

  return this.find({
    userId,
    deletedAt: null,
    'deadlines.completed': false,
    'deadlines.date': { $lte: futureDate }
  }).sort({ 'deadlines.date': 1 });
};

RecoveryClaimSchema.statics.getStatsByCase = function(caseId) {
  return this.aggregate([
    { $match: { caseId: new mongoose.Types.ObjectId(caseId), deletedAt: null } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalEstimatedValue: { $sum: '$value.estimated' },
        totalConfirmedValue: { $sum: '$value.confirmed' }
      }
    }
  ]);
};

RecoveryClaimSchema.statics.getTotalRecoveredByUser = function(userId) {
  return this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        status: 'received',
        deletedAt: null
      }
    },
    {
      $group: {
        _id: '$assetCategory',
        count: { $sum: 1 },
        totalAmount: { $sum: '$recovery.amount' }
      }
    }
  ]);
};

const RecoveryClaim = mongoose.model('RecoveryClaim', RecoveryClaimSchema);

export default RecoveryClaim;
