import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * SwarmWallet - Credit wallet for AI Agent Swarm operations
 * 
 * Tracks credits used for interacting with the wealth management agent swarm:
 * - Lead Wealth Advisor
 * - Estate Attorney, Tax Specialist, Trust Officer, etc.
 * - Contract generation, legal documents, jurisdiction lookups
 */

const CreditExpirationSchema = new Schema({
  creditType: {
    type: String,
    enum: ['swarm'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  purchaseId: {
    type: Schema.Types.ObjectId,
    ref: 'SwarmTransaction'
  }
}, { _id: false });

const SwarmWalletSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },

  // Credit balance (-1 = unlimited for subscription users)
  balance: {
    type: Number,
    default: 0
  },

  // Track usage for analytics
  usage: {
    totalMessages: { type: Number, default: 0 },
    totalSessions: { type: Number, default: 0 },
    totalContractsGenerated: { type: Number, default: 0 },
    totalDocumentsGenerated: { type: Number, default: 0 },
    totalDistributions: { type: Number, default: 0 },
    lastActivityAt: Date
  },

  // Subscription for unlimited users
  subscription: {
    active: { type: Boolean, default: false },
    plan: { type: String, enum: ['monthly', 'annual'] },
    stripeSubscriptionId: String,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: { type: Boolean, default: false }
  },

  // Auto-reload settings
  autoReload: {
    enabled: { type: Boolean, default: false },
    packType: { type: String, enum: ['STARTER', 'STANDARD', 'PRO'] },
    threshold: { type: Number, default: 10 },
    maxMonthlySpend: { type: Number, default: 100 },
    spentThisMonth: { type: Number, default: 0 },
    monthlyResetAt: Date
  },

  // Credit expiration tracking
  expirations: [CreditExpirationSchema],

  // Free tier tracking
  freeTierUsed: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Index for finding wallets that need auto-reload
SwarmWalletSchema.index({ 'autoReload.enabled': 1, balance: 1 });

export default mongoose.model('SwarmWallet', SwarmWalletSchema);
