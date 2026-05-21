import mongoose from 'mongoose';

const legalDocumentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'will', 'trust', 'poa', 'healthcare_directive',
      'hipaa', 'digital-asset-list', 'beneficiary-designations', 'pod-tod',
      'letter-of-intent', 'ethical-will', 'gifts-memories',
      'identity-verification', 'family-status', 'property-documents', 'insurance-documents'
    ],
    required: true
  },
  source: {
    type: String,
    enum: ['generated', 'uploaded'],
    default: 'generated'
  },
  name: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['draft', 'pending_signature', 'signed', 'filed'],
    default: 'draft'
  },
  // Plaintext form data (legacy, for unencrypted documents)
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: false
  },
  // Client-side encrypted document data (AES-256-GCM)
  encryptedData: {
    type: String,
    default: null
  },
  encryptionIV: {
    type: String,
    default: null
  },
  encryptionSalt: {
    type: String,
    default: null
  },
  isEncrypted: {
    type: Boolean,
    default: false
  },
  // Midnight shielded storage commitment (when Midnight is enabled)
  midnightCommitment: {
    type: String,
    default: null
  },
  jurisdiction: {
    type: String,
    default: 'us'
  },
  pdfUrl: {
    type: String,
    default: null
  },
  // Encrypted PDF data (AES-256-GCM, stored when Midnight is enabled)
  encryptedPdfData: {
    type: String,
    default: null
  },
  encryptedPdfIV: {
    type: String,
    default: null
  },
  encryptedPdfSalt: {
    type: String,
    default: null
  },
  uploadedFileName: {
    type: String,
    default: null
  },
  uploadedFileSize: {
    type: Number,
    default: null
  },
  uploadedAt: {
    type: Date,
    default: null
  },
  estateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Estate',
    default: null,
    index: true
  },
  signedPdfUrl: {
    type: String,
    default: null
  },
  opensignDocumentId: {
    type: String,
    default: null
  },
  linkedContracts: [{
    type: String // Contract addresses
  }],
  signers: [{
    email: String,
    name: String,
    role: String, // 'testator', 'witness', 'notary'
    signedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'signed', 'rejected'],
      default: 'pending'
    }
  }],
  version: {
    type: Number,
    default: 1
  },
  previousVersions: [{
    data: mongoose.Schema.Types.Mixed,
    pdfUrl: String,
    updatedAt: Date
  }],
  signedAt: {
    type: Date,
    default: null
  },
  filedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for common queries
legalDocumentSchema.index({ userId: 1, type: 1 });
legalDocumentSchema.index({ userId: 1, status: 1 });
legalDocumentSchema.index({ userId: 1, estateId: 1 });
legalDocumentSchema.index({ opensignDocumentId: 1 });

const LegalDocument = mongoose.model('LegalDocument', legalDocumentSchema);

export default LegalDocument;

