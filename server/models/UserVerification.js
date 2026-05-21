import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const verificationMethodSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['sms', 'email', 'whatsapp', 'telegram', 'authenticator', 'passkey'],
    required: true
  },
  identifier: {
    type: String,
    required: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  verifiedAt: Date,
  priority: {
    type: Number,
    default: 1
  },
  metadata: {
    phoneNumber: String,
    email: String,
    whatsappNumber: String,
    telegramUserId: String,
    telegramUsername: String,
    totpSecret: String, // encrypted
    credentialId: String,
    publicKey: String
  },
  settings: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
});

// Multi-chain address validation helpers
const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const isEVMAddress = (address) => EVM_ADDRESS_REGEX.test(address);

const userVerificationSchema = new mongoose.Schema({
  ownerAddress: {
    type: String,
    required: true,
    unique: true
    // Note: lowercase removed - Solana/TON addresses are case-sensitive
    // Case normalization is handled at the application layer
  },
  contractAddress: String,
  verificationMethods: [verificationMethodSchema],
  pinHash: String, // bcrypt hashed PIN
  lastProofOfLife: {
    type: Date,
    default: Date.now
  },
  preferredMethod: {
    type: String,
    enum: ['sms', 'email', 'whatsapp', 'telegram', 'authenticator', 'passkey']
  },
  status: {
    type: String,
    enum: ['active', 'verified', 'inactive'],
    default: 'active'
  },
  recoveryCodesHash: [String], // Array of hashed recovery codes
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for efficient queries
// ownerAddress already has unique index from schema
userVerificationSchema.index({ 'verificationMethods.identifier': 1 });
userVerificationSchema.index({ 'verificationMethods.type': 1 });

// Instance methods
userVerificationSchema.methods.verifyPin = async function(pin) {
  if (!this.pinHash) return false;
  return await bcrypt.compare(pin, this.pinHash);
};

userVerificationSchema.methods.setPin = async function(pin) {
  this.pinHash = await bcrypt.hash(pin, 10);
  return this.save();
};

userVerificationSchema.methods.addMethod = function(method) {
  // Check if method already exists
  const existing = this.verificationMethods.find(
    m => m.type === method.type && m.identifier === method.identifier
  );
  
  if (existing) {
    throw new Error('Verification method already exists');
  }
  
  this.verificationMethods.push(method);
  return this.save();
};

userVerificationSchema.methods.removeMethod = function(type, identifier) {
  this.verificationMethods = this.verificationMethods.filter(
    m => !(m.type === type && m.identifier === identifier)
  );
  return this.save();
};

userVerificationSchema.methods.verifyMethod = function(type, identifier) {
  const method = this.verificationMethods.find(
    m => m.type === type && m.identifier === identifier
  );
  
  if (!method) {
    throw new Error('Verification method not found');
  }
  
  method.verified = true;
  method.verifiedAt = new Date();
  return this.save();
};

userVerificationSchema.methods.getMethodsByPriority = function() {
  return this.verificationMethods
    .filter(m => m.verified)
    .sort((a, b) => a.priority - b.priority);
};

userVerificationSchema.methods.updateProofOfLife = function() {
  this.lastProofOfLife = new Date();
  this.status = 'verified';
  return this.save();
};

// Static methods
userVerificationSchema.statics.findByOwner = function(ownerAddress) {
  // For EVM addresses, search case-insensitively (stored lowercase)
  // For Solana/TON, search exact match (case-sensitive)
  if (isEVMAddress(ownerAddress)) {
    return this.findOne({ ownerAddress: ownerAddress.toLowerCase() });
  }
  return this.findOne({ ownerAddress: ownerAddress });
};

userVerificationSchema.statics.findByIdentifier = function(type, identifier) {
  return this.findOne({
    'verificationMethods.type': type,
    'verificationMethods.identifier': identifier
  });
};

// Update timestamps on save
userVerificationSchema.pre('save', function() {
  this.updatedAt = new Date();
});

const UserVerification = mongoose.model('UserVerification', userVerificationSchema);

export default UserVerification;