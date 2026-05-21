import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const userSchema = new mongoose.Schema({
  // Identity
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        // RFC 5322 compliant email regex
        return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(v);
      },
      message: 'Invalid email format'
    }
  },
  
  // Logto Identity (for Logto SSO users)
  // Links this user to their Logto subject ID for auth migration
  logtoId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },

  // Telegram Identity (for Telegram Mini App users)
  telegramId: {
    type: Number,
    unique: true,
    sparse: true
  },
  username: String,
  firstName: String,
  lastName: String,
  isBot: { type: Boolean, default: false },
  languageCode: String,
  isPremium: { type: Boolean, default: false },
  // Stable ID for Vault Encryption (PIN + stableId)
  // This never changes, even if email changes
  stableId: {
    type: String,
    default: uuidv4,
    unique: true
  },
  
  // Linked Wallets (Sub-keys)
  wallets: [{
    address: { 
      type: String, 
      lowercase: true,
      validate: {
        validator: function(v) {
          if (!v) return false; // Address is required in wallet
          // Basic validation for common blockchain addresses
          // EVM: 0x followed by 40 hex chars
          // Solana: base58 string 32-44 chars
          return /^0x[a-fA-F0-9]{40}$/.test(v) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
        },
        message: 'Invalid wallet address format'
      }
    },
    chain: {
      type: String,
      required: true,
      lowercase: true,
      enum: ['evm', 'ethereum', 'base', 'polygon', 'arbitrum', 'optimism', 'avalanche', 'bsc', 'solana', 'ton', 'bitcoin'],
      message: 'Invalid blockchain type'
    },
    label: { 
      type: String,
      maxlength: [50, 'Wallet label too long']
    },
    addedAt: { type: Date, default: Date.now }
  }],

  // Profile / KYC Data
  profile: {
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    nationality: String,
    jurisdiction: String,
    kycVerified: { type: Boolean, default: false },
    // Enhanced KYC fields
    kycStatus: {
      type: String,
      enum: ['not_started', 'pending', 'approved', 'rejected', 'on_hold'],
      default: 'not_started'
    },
    kycApplicantId: String, // Sumsub applicant ID
    kycCompletedAt: Date,
    kycRejectionReason: String,
    kycReviewResult: {
      reviewAnswer: String,
      rejectLabels: [String],
      moderationComment: String,
      reviewedAt: Date
    }
  },

  // Auth (Magic Link)
  auth: {
    magicLinkToken: String,
    magicLinkExpires: Date,
    magicLinkSource: String,
    magicLinkRequestedAt: Date,
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    approvalTokenHash: String,
    approvalExpires: Date,
    approvalRequestedAt: Date,
    approvalDecidedAt: Date
  },

  // Security
  pinHash: {
    type: String, // bcrypt hash of PIN
    required: false,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        // Ensure it's a bcrypt hash (starts with $2a$, $2b$, or $2y$)
        return /^\$2[ayb]\$[0-9]{2}\$.{53}$/.test(v);
      },
      message: 'Invalid PIN hash format'
    }
  },
  
  // Enhanced Security (2FA, KYC, etc.)
  security: {
    twoFactor: {
      enabled: { type: Boolean, default: false },
      method: {
        type: String,
        enum: ['totp', 'sms', 'email'],
        default: 'totp'
      },
      secret: String, // TOTP secret (encrypted)
      tempSecret: String, // Temporary secret during setup
      activatedAt: Date,
      disabledAt: Date,
      setupStartedAt: Date,
      lastUsed: Date,
      lastBackupCodeUsed: Date,
      backupCodesRegeneratedAt: Date,
      failedAttempts: { type: Number, default: 0 },
      lastFailedAttempt: Date,
      backupCodes: [{
        code: String, // Hashed backup code
        used: { type: Boolean, default: false },
        usedAt: Date,
        createdAt: { type: Date, default: Date.now }
      }]
    },
    loginAttempts: {
      count: { type: Number, default: 0 },
      lastAttempt: Date,
      lockedUntil: Date
    },
    sessions: [{
      sessionId: String,
      deviceInfo: {
        userAgent: String,
        ip: String,
        location: String
      },
      createdAt: { type: Date, default: Date.now },
      lastActivity: { type: Date, default: Date.now },
      active: { type: Boolean, default: true }
    }]
  },
  
  // Legal Compliance
  consent: {
    acceptedTerms: { type: Boolean, default: false },
    acceptedPrivacy: { type: Boolean, default: false },
    acceptedAt: Date,
    ipAddress: String,
    userAgent: String
  },

  // Encrypted Vaults (AES-256-GCM)
  vaults: [{
    id: String,   // Unique ID for the plan
    name: String, // Name of the plan
    data: String, // Encrypted JSON string
    iv: String,   // Initialization Vector
    salt: String, // Salt used for key derivation
    lastUpdated: { type: Date, default: Date.now },
    // Unencrypted metadata for estate selector (stored when saving vault)
    metadata: {
      beneficiaryCount: { type: Number, default: 0 },
      assetCount: { type: Number, default: 0 },
      beneficiaryNames: [String],  // Just names for display, no sensitive data
      network: String
    }
  }],

  // Notification Settings
  notifications: {
    email: String,
    phoneNumber: String,
    lastProofOfLife: Date
  },

  // Subscription & Permissions (for testing purposes)
  subscription: {
    tier: {
      type: String,
      enum: ['basic', 'standard', 'premium', 'family_office', 'god'],
      default: 'basic'
    },
    isActive: { type: Boolean, default: true },
    contractsRemaining: { type: Number, default: 1 },
    maxBeneficiaries: { type: Number, default: 5 },
    maxAssetValue: { type: Number, default: 100000 },
    supportedChains: { type: [String], default: ['ethereum'] },
    status: {
      type: String,
      enum: ['inactive', 'active', 'paused', 'past_due'],
      default: 'inactive'
    },
    // Enhanced subscription tracking
    source: {
      type: String,
      enum: ['payment', 'points_redemption', 'gift', 'trial', 'admin_grant'],
      default: 'payment'
    },
    originalTier: {
      type: String,
      enum: ['basic', 'standard', 'premium', 'family_office', 'god'],
      default: 'basic'
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      sparse: true
    },
    autoRenew: {
      type: Boolean,
      default: false
    },
    // Legacy billing fields
    nextBillingDate: Date,
    lastCheckIn: Date,
    streakWeeks: { type: Number, default: 0 }
  },

  // Weekly Protection Billing
  billing: {
    credits: { type: Number, default: 0 },
    autoReload: { type: Boolean, default: false },
    weeklyCost: { type: Number, default: 12 },
    autoReloadAmount: { type: Number, default: 100 },
    lowBalanceThreshold: { type: Number, default: 20 }
  },

  // Admin/Testing Role
  role: {
    type: String,
    enum: ['user', 'admin', 'god'],
    default: 'user'
  },

  // Social Profile Reference
  socialProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SocialProfile'
  },

  // AI Agents (Eliza)
  agentId: { type: String, sparse: true }, // The user's main Eliza Companion ID
  vipAgentId: { type: String, sparse: true }, // VIP Professional's dedicated copilot agent ID
  legacyAvatars: [{ type: String }], // IDs of memorial agents

  // Facehash deterministic avatar seed
  // Generated on account creation, used by facehash library on frontend
  facehashSeed: {
    type: String,
    default: function() {
      return this.email || this.stableId || this._id?.toString() || '';
    }
  },

  // MyHeir Digital Legacy
  myHeir: {
    agentId: { type: String, sparse: true }, // MyHeir agent ID
    agentName: { type: String, trim: true }, // Custom name for the agent
    setupCompletedAt: Date, // When the user completed initial setup
    voiceProfile: {
      voiceId: String,
      voiceName: String,
      samplesCount: Number,
      totalDuration: Number,
      isReady: Boolean,
      updatedAt: Date
    }
  }
}, {
  timestamps: true
});

// Pre-validate: normalize wallet chain values before enum validation
userSchema.pre('validate', function() {
  if (this.wallets && this.wallets.length > 0) {
    for (const wallet of this.wallets) {
      if (wallet.chain && typeof wallet.chain === 'string') {
        wallet.chain = wallet.chain.toLowerCase();
      }
    }
  }
});

// Pre-save validations and transformations
userSchema.pre('save', async function() {
  // Generate facehashSeed if not set
  if (!this.facehashSeed) {
    this.facehashSeed = this.email || this.stableId || this._id?.toString() || '';
  }
  
  // Validate PIN if being set (not the hash, but during PIN creation this should be validated)
  // Note: Actual PIN validation should happen in the service layer before hashing
  
  // Sanitize string fields to prevent XSS
  if (this.profile?.firstName) {
    this.profile.firstName = this.profile.firstName.replace(/<[^>]*>/g, '');
  }
  if (this.profile?.lastName) {
    this.profile.lastName = this.profile.lastName.replace(/<[^>]*>/g, '');
  }
  if (this.username) {
    this.username = this.username.replace(/<[^>]*>/g, '');
  }
  
  // Validate subscription tier consistency
  if (this.subscription?.tier) {
    const tierLimits = {
      basic: { contracts: 1, beneficiaries: 5, maxValue: 100000 },
      standard: { contracts: 5, beneficiaries: 10, maxValue: 500000 },
      premium: { contracts: 20, beneficiaries: 25, maxValue: 5000000 },
      family_office: { contracts: 100, beneficiaries: 100, maxValue: 50000000 },
      god: { contracts: 9999, beneficiaries: 9999, maxValue: 999999999 }
    };
    
    const limits = tierLimits[this.subscription.tier];
    if (limits) {
      this.subscription.contractsRemaining = this.subscription.contractsRemaining || limits.contracts;
      this.subscription.maxBeneficiaries = this.subscription.maxBeneficiaries || limits.beneficiaries;
      this.subscription.maxAssetValue = this.subscription.maxAssetValue || limits.maxValue;
    }
  }
});

// Helper to find by wallet with validation
userSchema.statics.findByWallet = function(address) {
  if (!address || typeof address !== 'string') {
    throw new Error('Invalid wallet address provided');
  }
  return this.findOne({ 'wallets.address': address.toLowerCase() });
};

// Helper to validate PIN format (use in services before hashing)
userSchema.statics.validatePIN = function(pin) {
  if (!pin || typeof pin !== 'string') {
    return { valid: false, message: 'PIN is required' };
  }
  if (!/^\d{4,6}$/.test(pin)) {
    return { valid: false, message: 'PIN must be 4-6 digits' };
  }
  // Don't allow weak PINs
  const weakPINs = ['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '1234', '4321', '0123', '3210'];
  if (weakPINs.includes(pin)) {
    return { valid: false, message: 'PIN is too weak. Please choose a stronger PIN.' };
  }
  return { valid: true };
};

export default mongoose.model('User', userSchema);