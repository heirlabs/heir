import mongoose from 'mongoose';

const TrustDocumentSchema = new mongoose.Schema({
  // Related trust/contract
  contractAddress: {
    type: String,
    index: true
  },
  
  // User who owns/uploaded the document
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // File metadata
  filename: {
    type: String,
    required: true
  },
  
  originalFilename: {
    type: String,
    required: true
  },
  
  mimeType: {
    type: String,
    required: true
  },
  
  size: {
    type: Number,
    required: true
  },
  
  // Storage reference (S3, local, etc.)
  storageKey: {
    type: String,
    required: true,
    unique: true
  },
  
  storageProvider: {
    type: String,
    enum: ['local', 's3', 'gcs', 'azure'],
    default: 'local'
  },
  
  // Document classification
  documentType: {
    type: String,
    enum: [
      'trust_deed',         // Primary trust document
      'amendment',          // Trust amendments
      'kyc_doc',            // KYC/identity documents
      'correspondence',     // Letters, communications
      'court_order',        // Legal orders
      'tax_document',       // Tax-related
      'valuation',          // Asset valuations
      'beneficiary_doc',    // Beneficiary-related docs
      'regulatory_filing',  // Regulatory submissions
      'other'
    ],
    default: 'other',
    index: true
  },
  
  // Document status
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'archived'],
    default: 'pending',
    index: true
  },
  
  // Upload info
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Verification info
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  verifiedAt: Date,
  
  // Request tracking (for documents requested by regulators)
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  requestedAt: Date,
  
  requestNotes: String,
  
  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
    // Can include: pageCount, hash, expirationDate, issuer, etc.
  },
  
  // Document hash for integrity verification
  fileHash: String,
  
  // Access control
  accessLevel: {
    type: String,
    enum: ['private', 'owner', 'beneficiaries', 'regulators', 'public'],
    default: 'private'
  },
  
  // Soft delete
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  
  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Timestamps
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: false
});

// Compound indexes
TrustDocumentSchema.index({ contractAddress: 1, documentType: 1, isDeleted: 1 });
TrustDocumentSchema.index({ userId: 1, uploadedAt: -1 });
TrustDocumentSchema.index({ status: 1, documentType: 1 });

// Pre-save hook
TrustDocumentSchema.pre('save', function() {
  this.updatedAt = new Date();
});

// Static method to get documents for a contract
TrustDocumentSchema.statics.getForContract = function(contractAddress, options = {}) {
  const { includeDeleted = false, types, status } = options;
  
  const query = { contractAddress };
  
  if (!includeDeleted) {
    query.isDeleted = { $ne: true };
  }
  
  if (types && types.length > 0) {
    query.documentType = { $in: types };
  }
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .sort({ uploadedAt: -1 })
    .populate('uploadedBy', 'email')
    .populate('verifiedBy', 'email');
};

// Static method to get documents for a user
TrustDocumentSchema.statics.getForUser = function(userId, options = {}) {
  const { includeDeleted = false, limit = 50, skip = 0 } = options;
  
  const query = { userId };
  
  if (!includeDeleted) {
    query.isDeleted = { $ne: true };
  }
  
  return this.find(query)
    .sort({ uploadedAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to create document request
TrustDocumentSchema.statics.createRequest = async function(data) {
  const { contractAddress, userId, documentType, requestedBy, requestNotes } = data;
  
  const doc = new this({
    contractAddress,
    userId,
    documentType,
    status: 'pending',
    requestedBy,
    requestedAt: new Date(),
    requestNotes,
    // Placeholder values until user uploads
    filename: 'pending_upload',
    originalFilename: 'Pending Upload',
    mimeType: 'application/octet-stream',
    size: 0,
    storageKey: `pending/${Date.now()}_${Math.random().toString(36).slice(2)}`,
    uploadedBy: requestedBy // Will be updated when user uploads
  });
  
  await doc.save();
  return doc;
};

// Instance method to soft delete
TrustDocumentSchema.methods.softDelete = async function(deletedByUserId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedByUserId;
  return this.save();
};

// Instance method to verify
TrustDocumentSchema.methods.verify = async function(verifiedByUserId) {
  this.status = 'verified';
  this.verifiedBy = verifiedByUserId;
  this.verifiedAt = new Date();
  return this.save();
};

// Instance method to reject
TrustDocumentSchema.methods.reject = async function(rejectedByUserId, notes = '') {
  this.status = 'rejected';
  this.verifiedBy = rejectedByUserId;
  this.verifiedAt = new Date();
  if (notes) {
    this.metadata = { ...this.metadata, rejectionNotes: notes };
  }
  return this.save();
};

export const TrustDocument = mongoose.model('TrustDocument', TrustDocumentSchema);
export default TrustDocument;

