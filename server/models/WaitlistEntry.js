import mongoose from 'mongoose';

const waitlistEntrySchema = new mongoose.Schema({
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
  xUserId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  logtoId: {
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
    ref: 'WaitlistEntry',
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
  // Premium subscription rewards tracking
  claimedRewards: [{
    rewardType: {
      type: String,
      enum: ['premium_month', 'testflight_access', 'early_adopter_badge'],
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
  adminNotes: String,
  // Daily check-in tracking
  lastCheckIn: {
    type: Date,
    index: true
  },
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  totalCheckIns: {
    type: Number,
    default: 0
  },
  streakFreezes: {
    type: Number,
    default: 0
  },
  // Squad membership
  squadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Squad',
    default: null,
    index: true
  },
  squadJoinedAt: Date,
  squadLeftAt: Date, // Track when user left a squad (2-day cooldown to join another)
  // Daily login bonus tracking (for premium squads)
  dailyLoginStreak: {
    type: Number,
    default: 0,
    min: 0,
    max: 30 // Resets after 30 days
  },
  lastDailyLogin: {
    type: Date,
    index: true
  },
  dailyLoginBonusClaimed: {
    type: Boolean,
    default: false
  },
  nextLoginBonus: {
    points: { type: Number, default: 5 },
    items: [{ type: String }]
  },
  totalLoginBonusPoints: {
    type: Number,
    default: 0
  },
  // Social tasks tracking
  socialTasks: {
    xFollowed: { type: Boolean, default: false },
    xFollowedAt: Date,
    lastShare: Date,
    shareCount: { type: Number, default: 0 },
    totalSocialPoints: { type: Number, default: 0 }
  },
  // DEFAI Points Migration
  defaiMigration: {
    linkedWallets: [{
      address: { type: String, required: true },
      linkedAt: { type: Date, default: Date.now },
      signatureHash: String,
      march31Data: {
        quantity: Number,
        tokenAccount: String
      },
      may20Data: {
        quantity: Number,
        tokenAccount: String
      },
      pointsAwarded: { type: Number, default: 0 }
    }],
    totalMigrationPoints: { type: Number, default: 0 },
    claimedAmount: { type: Number, default: 0 },
    claims: [{
      amount: Number,
      claimedAt: { type: Date, default: Date.now },
      txHash: String,
      status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' }
    }]
  }
}, { timestamps: true });

waitlistEntrySchema.index({ points: -1, createdAt: 1 });
// Prevent same wallet from being linked to multiple accounts
waitlistEntrySchema.index({ 'defaiMigration.linkedWallets.address': 1 }, { unique: true, sparse: true });
// Index for DEFAI migration leaderboard
waitlistEntrySchema.index({ 'defaiMigration.totalMigrationPoints': -1 });

export default mongoose.model('WaitlistEntry', waitlistEntrySchema);
