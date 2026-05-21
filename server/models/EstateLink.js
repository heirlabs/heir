import mongoose from 'mongoose';

const estateLinkSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LegalDocument',
    required: true
  },
  contractAddress: {
    type: String,
    required: true,
    index: true
  },
  linkType: {
    type: String,
    enum: ['primary', 'supplementary'],
    default: 'primary'
  },
  metadata: {
    documentType: String,
    documentName: String,
    contractNetwork: String,
    linkReason: String
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate links
estateLinkSchema.index({ documentId: 1, contractAddress: 1 }, { unique: true });

const EstateLink = mongoose.model('EstateLink', estateLinkSchema);

export default EstateLink;

