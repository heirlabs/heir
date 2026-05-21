import mongoose from 'mongoose';

const emailClaimSchema = new mongoose.Schema({
  contractAddress: {
    type: String,
    required: true,
    lowercase: true,
    validate: {
      validator: function(v) {
        // Validate EVM address format
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: props => `${props.value} is not a valid Ethereum address`
    }
  },
  beneficiaryEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(v) {
        // Standard email validation
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: props => `${props.value} is not a valid email address`
    }
  },
  emailHash: {
    type: String,
    required: true,
    index: true,
    unique: false // Multiple contracts can have same email beneficiary
  },
  verificationToken: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  verified: {
    type: Boolean,
    default: false,
    index: true
  },
  walletAddress: {
    type: String,
    lowercase: true,
    default: null,
    validate: {
      validator: function(v) {
        if (!v) return true; // Allow null/undefined
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: props => `${props.value} is not a valid Ethereum address`
    }
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  verifiedAt: {
    type: Date,
    default: null
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true // For cleanup queries
  },
  // Metadata for auditing and support
  verificationAttempts: {
    type: Number,
    default: 0
  },
  lastVerificationAttempt: {
    type: Date,
    default: null
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  collection: 'email_claims'
});

// Compound indexes for common queries
emailClaimSchema.index({ contractAddress: 1, emailHash: 1 }, { unique: true });
emailClaimSchema.index({ contractAddress: 1, verified: 1 });
emailClaimSchema.index({ expiresAt: 1, verified: 1 }); // For cleanup of expired unverified claims

// Virtual for contract-beneficiary relationship
emailClaimSchema.virtual('isExpired').get(function() {
  return this.expiresAt < new Date();
});

// Instance method to mark as verified
emailClaimSchema.methods.markVerified = async function(walletAddress, ipAddress) {
  this.verified = true;
  this.verifiedAt = new Date();
  this.walletAddress = walletAddress.toLowerCase();
  if (ipAddress) {
    this.ipAddress = ipAddress;
  }
  return await this.save();
};

// Instance method to increment verification attempts
emailClaimSchema.methods.recordVerificationAttempt = async function() {
  this.verificationAttempts += 1;
  this.lastVerificationAttempt = new Date();
  return await this.save();
};

// Static method to find active claims for a contract
emailClaimSchema.statics.findActiveClaimsForContract = async function(contractAddress) {
  return await this.find({
    contractAddress: contractAddress.toLowerCase(),
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 });
};

// Static method to find claim by token
emailClaimSchema.statics.findByToken = async function(token) {
  return await this.findOne({
    verificationToken: token,
    expiresAt: { $gt: new Date() }
  });
};

// Static method to cleanup expired unverified claims
emailClaimSchema.statics.cleanupExpiredClaims = async function() {
  const result = await this.deleteMany({
    verified: false,
    expiresAt: { $lt: new Date() }
  });
  console.log(`[EmailClaim] Cleaned up ${result.deletedCount} expired unverified claims`);
  return result.deletedCount;
};

// Pre-save middleware to ensure email hash is generated
emailClaimSchema.pre('save', async function() {
  if (this.isModified('beneficiaryEmail') && !this.emailHash) {
    // Generate email hash using crypto (HMAC-SHA256)
    const crypto = await import('crypto');
    const secret = process.env.EMAIL_HASH_SECRET || 'heir-email-secret-change-in-production';
    this.emailHash = crypto.createHmac('sha256', secret)
      .update(this.beneficiaryEmail.toLowerCase())
      .digest('hex');
  }
});

const EmailClaim = mongoose.model('EmailClaim', emailClaimSchema);

export default EmailClaim;
