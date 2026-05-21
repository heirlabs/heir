import mongoose from 'mongoose';

const vipWaitlistEntrySchema = new mongoose.Schema({
  logtoId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  appleUserId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  googleUserId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  walletAddress: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    index: true
  },
  // Link to User model for platform features (vaults, wallets, billing)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    sparse: true,
    index: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  username: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    index: true
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  referralCode: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VIPWaitlistEntry',
    default: null
  },
  points: {
    type: Number,
    default: 0
  },
  referralCount: {
    type: Number,
    default: 0
  },
  rewards: [{
    type: {
      type: String,
      trim: true
    },
    description: String,
    claimedAt: Date,
    grantedBy: String
  }],
  // Premium subscription rewards tracking (mirrors WaitlistEntry)
  claimedRewards: [{
    rewardType: {
      type: String,
      enum: ['premium_month', 'concierge_session', 'founding_vip_badge', 'testflight_access', 'early_adopter_badge'],
      required: true
    },
    pointsRequired: {
      type: Number,
      required: true
    },
    pointsAtClaim: {
      type: Number,
      required: true
    },
    claimedAt: {
      type: Date,
      default: Date.now,
      required: true
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true
    },
    expiresAt: Date,
    status: {
      type: String,
      enum: ['active', 'expired', 'revoked'],
      default: 'active'
    }
  }],
  lastReferralAt: Date,
  // Engagement tracking
  lastLoginAt: {
    type: Date,
    index: true
  },
  lastReferralReminderAt: Date, // Prevent spam - track when we last sent reminder
  // Name request/approval workflow
  requestedUsername: {
    type: String,
    lowercase: true,
    trim: true
  },
  usernameStatus: {
    type: String,
    enum: ['none', 'pending', 'approved', 'rejected'],
    default: 'none',
    index: true
  },
  usernameRequestedAt: Date,
  usernameDecidedAt: Date,
  usernameDecidedBy: String,
  usernameRejectionReason: String,
  // Admin-managed fields
  isBanned: {
    type: Boolean,
    default: false,
    index: true
  },
  banReason: String,
  bannedAt: Date,
  bannedBy: String,
  adminNotes: String
}, { timestamps: true });

vipWaitlistEntrySchema.index({ points: -1, createdAt: 1 });

export default mongoose.model('VIPWaitlistEntry', vipWaitlistEntrySchema);
