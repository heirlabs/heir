import mongoose from 'mongoose';

/**
 * RecoveryCredit Model
 *
 * Tracks credit balances and transactions for the asset recovery system.
 * Credits are independent of heir.es subscriptions and used for:
 * - Asset searches
 * - Institution notifications
 * - Document generation
 * - AI assistant sessions
 * - Crypto wallet scanning
 */

const CreditTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'purchase',
      'use',
      'refund',
      'bonus',
      'transfer_in',
      'transfer_out',
      'expiration',
      'adjustment'
    ],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  balance: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  // What the credits were used for
  action: {
    type: String,
    enum: [
      'unclaimed_property_search_single',
      'unclaimed_property_search_all',
      'institution_search',
      'crypto_scan',
      'notification_send',
      'document_generate',
      'document_analyze',
      'ai_assistant_session',
      'entity_resolution',
      'credit_purchase',
      'refund',
      'bonus',
      'other'
    ]
  },
  // Related entities
  relatedCase: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryCase'
  },
  relatedClaim: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecoveryClaim'
  },
  // Payment details for purchases
  payment: {
    stripePaymentIntentId: String,
    stripeInvoiceId: String,
    amount: Number,
    currency: String,
    status: {
      type: String,
      enum: ['pending', 'succeeded', 'failed', 'refunded']
    }
  },
  // Metadata
  metadata: mongoose.Schema.Types.Mixed,
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const RecoveryCreditSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },

  // Current balance
  balance: {
    type: Number,
    default: 0,
    min: 0
  },

  // Lifetime stats
  stats: {
    totalPurchased: {
      type: Number,
      default: 0
    },
    totalUsed: {
      type: Number,
      default: 0
    },
    totalRefunded: {
      type: Number,
      default: 0
    },
    totalBonus: {
      type: Number,
      default: 0
    }
  },

  // Transaction history
  transactions: [CreditTransactionSchema],

  // Active subscription (if unlimited plan)
  subscription: {
    active: {
      type: Boolean,
      default: false
    },
    plan: {
      type: String,
      enum: ['unlimited_monthly', 'unlimited_annual', 'professional']
    },
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: Boolean
  },

  // Usage limits for subscription users
  subscriptionUsage: {
    searchesThisMonth: {
      type: Number,
      default: 0
    },
    notificationsThisMonth: {
      type: Number,
      default: 0
    },
    documentsThisMonth: {
      type: Number,
      default: 0
    },
    aiSessionsThisMonth: {
      type: Number,
      default: 0
    },
    lastResetDate: Date
  },

  // Promotional credits with expiration
  promotionalCredits: [{
    amount: Number,
    source: String,
    expiresAt: Date,
    usedAmount: {
      type: Number,
      default: 0
    }
  }],

  // Reserved credits (for in-progress operations)
  reserved: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
RecoveryCreditSchema.index({ 'subscription.stripeSubscriptionId': 1 }, { sparse: true });
RecoveryCreditSchema.index({ 'transactions.createdAt': -1 });

// Virtual for available balance (balance minus reserved)
RecoveryCreditSchema.virtual('availableBalance').get(function() {
  return Math.max(0, this.balance - this.reserved);
});

// Virtual for has active subscription
RecoveryCreditSchema.virtual('hasUnlimitedPlan').get(function() {
  return this.subscription.active && new Date() < this.subscription.currentPeriodEnd;
});

// Credit costs configuration
RecoveryCreditSchema.statics.CREDIT_COSTS = {
  unclaimed_property_search_single: 1,
  unclaimed_property_search_all: 10,
  institution_search: 2,
  crypto_scan: 2,
  notification_send: 2,
  document_generate: 3,
  document_analyze: 2,
  ai_assistant_session: 1,
  entity_resolution: 3
};

// Credit packages
RecoveryCreditSchema.statics.CREDIT_PACKAGES = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 10,
    price: 999, // cents
    currency: 'usd',
    description: 'Perfect for a single estate'
  },
  {
    id: 'standard',
    name: 'Standard Pack',
    credits: 50,
    price: 3999,
    currency: 'usd',
    description: 'Most popular choice',
    popular: true
  },
  {
    id: 'professional',
    name: 'Professional Pack',
    credits: 200,
    price: 12999,
    currency: 'usd',
    description: 'Best value for professionals'
  }
];

// Subscription plans
RecoveryCreditSchema.statics.SUBSCRIPTION_PLANS = [
  {
    id: 'unlimited_monthly',
    name: 'Unlimited Monthly',
    price: 9900, // cents
    currency: 'usd',
    interval: 'month',
    features: [
      'Unlimited searches',
      'Unlimited notifications',
      'Unlimited document generation',
      'Priority AI assistance',
      'Email support'
    ]
  },
  {
    id: 'unlimited_annual',
    name: 'Unlimited Annual',
    price: 99900, // cents (2 months free)
    currency: 'usd',
    interval: 'year',
    features: [
      'Everything in Monthly',
      '2 months free',
      'Priority support',
      'API access'
    ]
  }
];

// Instance methods
RecoveryCreditSchema.methods.hasEnoughCredits = function(action) {
  if (this.hasUnlimitedPlan) return true;

  const cost = RecoveryCreditSchema.statics.CREDIT_COSTS[action];
  if (!cost) return true;

  return this.availableBalance >= cost;
};

RecoveryCreditSchema.methods.getCost = function(action) {
  return RecoveryCreditSchema.statics.CREDIT_COSTS[action] || 0;
};

RecoveryCreditSchema.methods.reserveCredits = function(amount, reason) {
  if (this.availableBalance < amount) {
    throw new Error('Insufficient credits');
  }
  this.reserved += amount;
  return this;
};

RecoveryCreditSchema.methods.releaseReserved = function(amount) {
  this.reserved = Math.max(0, this.reserved - amount);
  return this;
};

RecoveryCreditSchema.methods.useCredits = function(action, description, relatedCase, relatedClaim) {
  const cost = this.getCost(action);

  if (!this.hasUnlimitedPlan && this.availableBalance < cost) {
    throw new Error('Insufficient credits');
  }

  // If unlimited plan, just track usage
  if (this.hasUnlimitedPlan) {
    this.subscriptionUsage[this.getUsageField(action)]++;
    this.transactions.push({
      type: 'use',
      amount: 0,
      balance: this.balance,
      description: `[Unlimited] ${description}`,
      action,
      relatedCase,
      relatedClaim
    });
    return this;
  }

  // Deduct from balance
  this.balance -= cost;
  this.stats.totalUsed += cost;

  // Release any reserved credits
  if (this.reserved >= cost) {
    this.reserved -= cost;
  }

  this.transactions.push({
    type: 'use',
    amount: -cost,
    balance: this.balance,
    description,
    action,
    relatedCase,
    relatedClaim
  });

  return this;
};

RecoveryCreditSchema.methods.getUsageField = function(action) {
  const fieldMap = {
    unclaimed_property_search_single: 'searchesThisMonth',
    unclaimed_property_search_all: 'searchesThisMonth',
    institution_search: 'searchesThisMonth',
    crypto_scan: 'searchesThisMonth',
    notification_send: 'notificationsThisMonth',
    document_generate: 'documentsThisMonth',
    document_analyze: 'documentsThisMonth',
    ai_assistant_session: 'aiSessionsThisMonth'
  };
  return fieldMap[action] || 'searchesThisMonth';
};

RecoveryCreditSchema.methods.addCredits = function(amount, type, description, paymentDetails) {
  this.balance += amount;

  if (type === 'purchase') {
    this.stats.totalPurchased += amount;
  } else if (type === 'bonus') {
    this.stats.totalBonus += amount;
  } else if (type === 'refund') {
    this.stats.totalRefunded += amount;
  }

  this.transactions.push({
    type,
    amount,
    balance: this.balance,
    description,
    action: type === 'purchase' ? 'credit_purchase' : type,
    payment: paymentDetails
  });

  return this;
};

RecoveryCreditSchema.methods.addPromotionalCredits = function(amount, source, expiresInDays = 90) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  this.promotionalCredits.push({
    amount,
    source,
    expiresAt,
    usedAmount: 0
  });

  this.balance += amount;
  this.stats.totalBonus += amount;

  this.transactions.push({
    type: 'bonus',
    amount,
    balance: this.balance,
    description: `Promotional credits: ${source}`,
    action: 'bonus',
    metadata: { expiresAt, source }
  });

  return this;
};

RecoveryCreditSchema.methods.activateSubscription = function(plan, stripeSubscriptionId, periodEnd) {
  this.subscription = {
    active: true,
    plan,
    stripeSubscriptionId,
    currentPeriodStart: new Date(),
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: false
  };

  // Reset monthly usage
  this.subscriptionUsage = {
    searchesThisMonth: 0,
    notificationsThisMonth: 0,
    documentsThisMonth: 0,
    aiSessionsThisMonth: 0,
    lastResetDate: new Date()
  };

  return this;
};

RecoveryCreditSchema.methods.cancelSubscription = function(atPeriodEnd = true) {
  this.subscription.cancelAtPeriodEnd = atPeriodEnd;
  if (!atPeriodEnd) {
    this.subscription.active = false;
  }
  return this;
};

RecoveryCreditSchema.methods.getRecentTransactions = function(limit = 20) {
  return this.transactions
    .slice(-limit)
    .reverse();
};

// Static methods
RecoveryCreditSchema.statics.findOrCreate = async function(userId) {
  let credits = await this.findOne({ userId });
  if (!credits) {
    credits = await this.create({
      userId,
      balance: 0,
      transactions: [{
        type: 'bonus',
        amount: 0,
        balance: 0,
        description: 'Account created',
        action: 'other'
      }]
    });
  }
  return credits;
};

RecoveryCreditSchema.statics.getByStripeSubscription = function(stripeSubscriptionId) {
  return this.findOne({ 'subscription.stripeSubscriptionId': stripeSubscriptionId });
};

RecoveryCreditSchema.statics.resetMonthlyUsage = async function() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  return this.updateMany(
    {
      'subscription.active': true,
      'subscriptionUsage.lastResetDate': { $lt: startOfMonth }
    },
    {
      $set: {
        'subscriptionUsage.searchesThisMonth': 0,
        'subscriptionUsage.notificationsThisMonth': 0,
        'subscriptionUsage.documentsThisMonth': 0,
        'subscriptionUsage.aiSessionsThisMonth': 0,
        'subscriptionUsage.lastResetDate': now
      }
    }
  );
};

RecoveryCreditSchema.statics.expirePromotionalCredits = async function() {
  const now = new Date();

  const expiredCredits = await this.find({
    'promotionalCredits.expiresAt': { $lt: now },
    'promotionalCredits.usedAmount': { $lt: '$promotionalCredits.amount' }
  });

  for (const credit of expiredCredits) {
    let expiredAmount = 0;

    credit.promotionalCredits = credit.promotionalCredits.filter(promo => {
      if (promo.expiresAt < now) {
        const remaining = promo.amount - promo.usedAmount;
        expiredAmount += remaining;
        return false;
      }
      return true;
    });

    if (expiredAmount > 0) {
      credit.balance = Math.max(0, credit.balance - expiredAmount);
      credit.transactions.push({
        type: 'expiration',
        amount: -expiredAmount,
        balance: credit.balance,
        description: 'Promotional credits expired',
        action: 'other'
      });
      await credit.save();
    }
  }
};

const RecoveryCredit = mongoose.model('RecoveryCredit', RecoveryCreditSchema);

export default RecoveryCredit;
