import mongoose from 'mongoose';

/**
 * RecoveryCase Model
 *
 * Main container for an asset recovery case. Tracks the complete lifecycle of
 * recovering assets for a deceased individual including:
 * - Deceased person information
 * - Case status and timeline
 * - Associated claims and documents
 * - Collaborator access
 * - Credit usage tracking
 */

const CollaboratorSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['viewer', 'editor', 'admin'],
    default: 'viewer'
  },
  permissions: {
    canSearch: { type: Boolean, default: true },
    canNotify: { type: Boolean, default: false },
    canGenerateDocuments: { type: Boolean, default: false },
    canManageClaims: { type: Boolean, default: false }
  },
  invitedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: Date,
  lastAccessedAt: Date
}, { _id: false });

const DocumentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'death_certificate',
      'letters_testamentary',
      'letters_of_administration',
      'will',
      'trust_document',
      'id_proof',
      'relationship_proof',
      'claim_form',
      'notification_letter',
      'affidavit',
      'other'
    ],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  hash: String,
  mimeType: String,
  size: Number,
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  extractedData: mongoose.Schema.Types.Mixed,
  aiAnalysis: mongoose.Schema.Types.Mixed
}, { _id: true });

const CaseEventSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'created',
      'updated',
      'document_uploaded',
      'search_performed',
      'claim_created',
      'claim_updated',
      'notification_sent',
      'collaborator_added',
      'collaborator_removed',
      'status_changed',
      'archived',
      'reactivated'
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
      enum: ['system', 'user', 'collaborator', 'ai'],
      default: 'system'
    },
    id: String,
    email: String
  }
}, { _id: false });

const RecoveryCaseSchema = new mongoose.Schema({
  // Owner of the case
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Case identifier for display
  caseNumber: {
    type: String,
    unique: true,
    sparse: true
  },

  // Deceased person information
  deceased: {
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    middleName: {
      type: String,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    maidenName: String,
    aliases: [String],
    dateOfBirth: Date,
    dateOfDeath: {
      type: Date,
      required: true
    },
    ssn: {
      type: String,
      select: false
    },
    lastKnownAddress: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: {
        type: String,
        default: 'USA'
      }
    },
    previousAddresses: [{
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
      fromYear: Number,
      toYear: Number
    }],
    email: String,
    phone: String
  },

  // Relationship to deceased
  relationship: {
    type: String,
    enum: [
      'executor',
      'administrator',
      'beneficiary',
      'spouse',
      'child',
      'parent',
      'sibling',
      'attorney',
      'financial_advisor',
      'other'
    ],
    required: true
  },
  relationshipDetails: String,

  // Jurisdiction for legal purposes
  jurisdiction: {
    state: {
      type: String,
      required: true
    },
    county: String,
    probateCourtName: String,
    caseNumber: String
  },

  // Estate information
  estate: {
    hasWill: Boolean,
    hasTrust: Boolean,
    probateStatus: {
      type: String,
      enum: ['not_started', 'opened', 'in_progress', 'closed', 'not_required'],
      default: 'not_started'
    },
    estimatedValue: Number,
    appointmentDate: Date
  },

  // Case status
  status: {
    type: String,
    enum: [
      'active',
      'on_hold',
      'pending_documents',
      'in_progress',
      'completed',
      'archived'
    ],
    default: 'active',
    index: true
  },

  // Claims associated with this case
  claims: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryClaim'
  }],

  // Documents uploaded for this case
  documents: [DocumentSchema],

  // Collaborators with access to this case
  collaborators: [CollaboratorSchema],

  // Credit tracking
  credits: {
    used: {
      type: Number,
      default: 0
    },
    breakdown: [{
      action: String,
      amount: Number,
      timestamp: Date,
      description: String
    }]
  },

  // Search history
  searchHistory: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoverySearch'
  }],

  // Event log for audit trail
  events: [CaseEventSchema],

  // AI assistant context
  assistantContext: {
    lastInteraction: Date,
    suggestedNextSteps: [String],
    completedSteps: [String],
    notes: String
  },

  // Soft delete
  deletedAt: Date
}, {
  timestamps: true
});

// Indexes
RecoveryCaseSchema.index({ userId: 1, status: 1 });
RecoveryCaseSchema.index({ 'deceased.lastName': 1, 'deceased.firstName': 1 });
RecoveryCaseSchema.index({ 'jurisdiction.state': 1 });
RecoveryCaseSchema.index({ 'collaborators.email': 1 });
RecoveryCaseSchema.index({ createdAt: -1 });

// Virtual for deceased full name
RecoveryCaseSchema.virtual('deceased.fullName').get(function() {
  const parts = [this.deceased.firstName];
  if (this.deceased.middleName) parts.push(this.deceased.middleName);
  parts.push(this.deceased.lastName);
  return parts.join(' ');
});

// Virtual for total claims
RecoveryCaseSchema.virtual('claimCount').get(function() {
  return this.claims?.length || 0;
});

// Generate case number
RecoveryCaseSchema.pre('save', async function() {
  if (this.isNew && !this.caseNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('RecoveryCase').countDocuments({
      createdAt: {
        $gte: new Date(year, 0, 1),
        $lt: new Date(year + 1, 0, 1)
      }
    });
    this.caseNumber = `RC-${year}-${String(count + 1).padStart(5, '0')}`;
  }

  // Add creation event if new
  if (this.isNew && this.events.length === 0) {
    this.events.push({
      type: 'created',
      message: 'Recovery case created',
      timestamp: new Date()
    });
  }

});

// Instance methods
RecoveryCaseSchema.methods.addEvent = function(type, message, metadata = {}, actor = { type: 'system' }) {
  this.events.push({
    type,
    message,
    metadata,
    actor,
    timestamp: new Date()
  });
  return this;
};

RecoveryCaseSchema.methods.addDocument = function(document) {
  this.documents.push(document);
  this.addEvent('document_uploaded', `Document uploaded: ${document.name}`, {
    documentType: document.type
  });
  return this;
};

RecoveryCaseSchema.methods.addCollaborator = function(email, role = 'viewer', permissions = {}) {
  const existing = this.collaborators.find(c => c.email === email.toLowerCase());
  if (existing) {
    throw new Error('Collaborator already exists');
  }

  this.collaborators.push({
    email: email.toLowerCase(),
    role,
    permissions: {
      canSearch: true,
      canNotify: role !== 'viewer',
      canGenerateDocuments: role !== 'viewer',
      canManageClaims: role === 'admin',
      ...permissions
    }
  });

  this.addEvent('collaborator_added', `Collaborator added: ${email}`, { email, role });
  return this;
};

RecoveryCaseSchema.methods.removeCollaborator = function(email) {
  const index = this.collaborators.findIndex(c => c.email === email.toLowerCase());
  if (index === -1) {
    throw new Error('Collaborator not found');
  }

  this.collaborators.splice(index, 1);
  this.addEvent('collaborator_removed', `Collaborator removed: ${email}`, { email });
  return this;
};

RecoveryCaseSchema.methods.useCredits = function(amount, action, description) {
  this.credits.used += amount;
  this.credits.breakdown.push({
    action,
    amount,
    timestamp: new Date(),
    description
  });
  return this;
};

RecoveryCaseSchema.methods.canAccess = function(userId, email) {
  // Owner has full access
  if (this.userId.toString() === userId.toString()) {
    return { hasAccess: true, role: 'owner', permissions: { all: true } };
  }

  // Check collaborators
  const collaborator = this.collaborators.find(c => c.email === email?.toLowerCase());
  if (collaborator) {
    return {
      hasAccess: true,
      role: collaborator.role,
      permissions: collaborator.permissions
    };
  }

  return { hasAccess: false };
};

// Static methods
RecoveryCaseSchema.statics.findByUser = function(userId, includeArchived = false) {
  const query = { userId };
  if (!includeArchived) {
    query.status = { $ne: 'archived' };
    query.deletedAt = null;
  }
  return this.find(query).sort({ updatedAt: -1 });
};

RecoveryCaseSchema.statics.findAccessibleCases = function(userId, email) {
  return this.find({
    $or: [
      { userId },
      { 'collaborators.email': email?.toLowerCase() }
    ],
    status: { $ne: 'archived' },
    deletedAt: null
  }).sort({ updatedAt: -1 });
};

RecoveryCaseSchema.statics.getStatsByUser = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), deletedAt: null } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalClaims: { $sum: { $size: '$claims' } },
        totalCreditsUsed: { $sum: '$credits.used' }
      }
    }
  ]);
};

const RecoveryCase = mongoose.model('RecoveryCase', RecoveryCaseSchema);

export default RecoveryCase;
