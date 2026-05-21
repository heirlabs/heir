import mongoose from 'mongoose';

const attestationSchema = new mongoose.Schema({
  attester: { type: String, required: true, lowercase: true },
  attestationType: { type: String, required: true },
  attestationData: { type: mongoose.Schema.Types.Mixed },
  expiresAt: { type: Date, default: null },
}, { timestamps: true });

const credentialSchema = new mongoose.Schema({
  tokenId: { type: String, required: true },
  chainId: { type: Number, required: true },
  credentialType: { type: String, enum: ['beneficiary', 'trustee', 'executor'], required: true },
  verificationLevel: { type: String, enum: ['basic', 'enhanced', 'full'], default: 'basic' },
  txHash: { type: String },
  metadataURI: { type: String },
  isRevoked: { type: Boolean, default: false },
  revokedAt: { type: Date, default: null },
  attestations: [attestationSchema],
}, { timestamps: true });

const linkedIdentitySchema = new mongoose.Schema({
  address: { type: String, required: true, lowercase: true },
  chainId: { type: Number, required: true },
  linkedAt: { type: Date, default: Date.now },
  verified: { type: Boolean, default: false },
});

const syncStatusSchema = new mongoose.Schema({
  chainId: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'syncing', 'synced', 'failed', 'stale'], default: 'pending' },
  lastSynced: { type: Date, default: null },
  txHash: { type: String, default: null },
  messageHash: { type: String, default: null },
  error: { type: String, default: null },
});

const identitySchema = new mongoose.Schema({
  address: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  displayName: { type: String, default: '' },
  avatar: { type: String, default: null },
  bio: { type: String, default: null },
  primaryChain: { type: Number, default: 8453 },
  chains: [{ type: Number }],
  verificationLevel: { type: String, enum: ['basic', 'enhanced', 'full'], default: 'basic' },
  status: { type: String, enum: ['active', 'suspended', 'revoked'], default: 'active' },
  publicProfile: { type: mongoose.Schema.Types.Mixed, default: {} },
  encryptedData: {
    ciphertext: { type: String, default: null },
    iv: { type: String, default: null },
  },
  credentials: [credentialSchema],
  linkedIdentities: [linkedIdentitySchema],
  syncStatus: [syncStatusSchema],
  attestations: [attestationSchema],
  revokedAt: { type: Date, default: null },
}, { timestamps: true });

identitySchema.index({ 'credentials.tokenId': 1, 'credentials.chainId': 1 });
identitySchema.index({ 'linkedIdentities.address': 1 });
identitySchema.index({ status: 1 });

export default mongoose.model('Identity', identitySchema);
