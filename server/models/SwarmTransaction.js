import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * SwarmTransaction - Tracks all swarm credit transactions
 * 
 * Records purchases, usage, refunds, and bonuses for audit and analytics
 */

const SwarmTransactionSchema = new Schema({
  walletId: {
    type: Schema.Types.ObjectId,
    ref: 'SwarmWallet',
    required: true,
    index: true
  },

  type: {
    type: String,
    enum: ['purchase', 'usage', 'refund', 'bonus', 'expired', 'subscription'],
    required: true
  },

  // Amount (positive for credits added, negative for credits used)
  amount: {
    type: Number,
    required: true
  },

  // Balance after this transaction
  balanceAfter: {
    type: Number,
    required: true
  },

  // For purchases
  purchase: {
    packType: String,
    priceUSD: Number,
    stripePaymentIntentId: String,
    stripePriceId: String
  },

  // For usage - details about what was consumed
  usage: {
    operation: {
      type: String,
      enum: [
        'swarm_message',       // Single agent message
        'swarm_delegation',    // Lead advisor delegates to specialist
        'contract_generate',   // Generate inheritance contract
        'legal_document',      // Generate legal document
        'distribution_calculate', // Calculate inheritance distribution
        'jurisdiction_lookup', // Look up jurisdiction rules
        'advisor_match',       // Match with human advisors
        'swarm_session'        // Bundled session (multiple messages)
      ]
    },
    agentId: String,           // Which agent was used
    agentName: String,         // Human-readable agent name
    sessionId: String,         // Session tracking
    details: Schema.Types.Mixed // Additional operation-specific data
  },

  description: String,

  // For refunds
  refund: {
    reason: String,
    originalTransactionId: Schema.Types.ObjectId
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
SwarmTransactionSchema.index({ walletId: 1, createdAt: -1 });
SwarmTransactionSchema.index({ walletId: 1, type: 1 });
SwarmTransactionSchema.index({ 'usage.operation': 1, createdAt: -1 });
SwarmTransactionSchema.index({ 'usage.sessionId': 1 });

export default mongoose.model('SwarmTransaction', SwarmTransactionSchema);
