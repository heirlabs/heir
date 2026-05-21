import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * MorbiTransaction - Tracks token usage for Morbi chat
 */
const MorbiTransactionSchema = new Schema({
  walletId: {
    type: Schema.Types.ObjectId,
    ref: 'MorbiWallet',
    required: true,
    index: true
  },

  type: {
    type: String,
    enum: ['usage', 'subscription', 'reset_daily', 'reset_monthly'],
    required: true
  },

  tokens: {
    type: Number,
    required: true
  },

  // Balance/remaining after this transaction (for context)
  tokensRemaining: {
    type: Number
  },

  plan: {
    type: String,
    enum: ['free', 'pro', 'max']
  },

  description: String
}, {
  timestamps: true
});

MorbiTransactionSchema.index({ walletId: 1, createdAt: -1 });
MorbiTransactionSchema.index({ type: 1, createdAt: -1 });

export default mongoose.model('MorbiTransaction', MorbiTransactionSchema);
