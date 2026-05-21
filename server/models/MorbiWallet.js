import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * MorbiWallet - Token-based credit wallet for Morbi H200 chat
 *
 * Tiers:
 * - free: 35,000 tokens/hour (resets hourly), max 840,000/day
 * - pro: 25,000,000 tokens/month, $19/mo
 * - max: 100,000,000 tokens/month, $199/mo
 *
 * bonusTokens: purchased tokens that persist across plan resets,
 * consumed only after plan allowance is exhausted.
 */
const MorbiWalletSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  plan: {
    type: String,
    enum: ['free', 'pro', 'max'],
    default: 'free',
    index: true
  },

  // Token usage (1 token = 1 credit)
  tokensUsedThisHour: {
    type: Number,
    default: 0
  },
  tokensUsedToday: {
    type: Number,
    default: 0
  },
  tokensUsedThisMonth: {
    type: Number,
    default: 0
  },
  lastHourReset: {
    type: Date,
    default: Date.now
  },
  lastDayReset: {
    type: Date,
    default: Date.now
  },
  lastMonthReset: {
    type: Date,
    default: Date.now
  },

  // Purchased bonus tokens (one-time credit packs, never expire, not reset by plan cycles)
  bonusTokens: {
    type: Number,
    default: 0
  },

  // Stripe customer ID (shared across subscriptions and one-time purchases)
  stripeCustomerId: {
    type: String,
    sparse: true,
    index: true
  },

  // Stripe subscription (Pro/Max)
  stripeSubscriptionId: {
    type: String,
    sparse: true,
    index: true
  },
  stripePriceId: {
    type: String
  },
  currentPeriodEnd: {
    type: Date
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

MorbiWalletSchema.index({ lastDayReset: 1 });
MorbiWalletSchema.index({ lastMonthReset: 1 });

export default mongoose.model('MorbiWallet', MorbiWalletSchema);
