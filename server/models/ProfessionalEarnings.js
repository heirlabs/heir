import mongoose from 'mongoose';

// Early Adopter Program Schema
const EarlyAdopterSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  adopter_number: { 
    type: Number, 
    required: true, 
    unique: true,
    min: 1,
    max: 100
  },
  registration_date: { 
    type: Date, 
    required: true, 
    default: Date.now 
  },
  bonus_start_date: { 
    type: Date, 
    required: true, 
    default: Date.now 
  },
  bonus_end_date: { 
    type: Date, 
    required: true 
  },
  is_active: { 
    type: Boolean, 
    default: true 
  },
  total_bonus_earned: { 
    type: Number, 
    default: 0,
    min: 0 
  }
}, {
  timestamps: true
});

// Revenue Transaction Schema
const RevenueTransactionSchema = new mongoose.Schema({
  professional_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  client_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  client_name: { 
    type: String, 
    required: true 
  },
  transaction_type: {
    type: String,
    enum: [
      'estate_plan_fee',
      'monitoring_retainer',
      'amendment_fee',
      'beneficiary_support_fee',
      'certification_fee',
      'white_label_fee',
      'execution_fee',
      'workshop_fee'
    ],
    required: true
  },
  total_amount: { 
    type: Number, 
    required: true,
    min: 0 
  },
  professional_share_amount: { 
    type: Number, 
    required: true,
    min: 0 
  },
  heir_share_amount: { 
    type: Number, 
    required: true,
    min: 0 
  },
  share_percentage: { 
    type: Number, 
    required: true,
    min: 0,
    max: 100 
  },
  early_adopter_bonus: { 
    type: Number, 
    default: 0,
    min: 0 
  },
  tier_at_transaction: {
    type: String,
    enum: ['Bronze', 'Silver', 'Gold', 'Platinum'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  processed_date: { 
    type: Date 
  },
  estate_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Vault' 
  },
  metadata: {
    invoice_id: String,
    payment_method: String,
    currency: { type: String, default: 'USD' },
    exchange_rate: { type: Number, default: 1 },
    notes: String
  }
}, {
  timestamps: true
});

// Professional Tier Progress Schema
const ProfessionalTierSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  current_tier: {
    type: String,
    enum: ['Bronze', 'Silver', 'Gold', 'Platinum'],
    default: 'Bronze'
  },
  total_lifetime_earnings: { 
    type: Number, 
    default: 0,
    min: 0 
  },
  tier_progress: {
    bronze: { earned: { type: Number, default: 0 }, threshold: { type: Number, default: 10000 } },
    silver: { earned: { type: Number, default: 0 }, threshold: { type: Number, default: 25000 } },
    gold: { earned: { type: Number, default: 0 }, threshold: { type: Number, default: 50000 } },
    platinum: { earned: { type: Number, default: 0 }, threshold: { type: Number, default: 100000 } }
  },
  tier_history: [{
    tier: String,
    achieved_date: { type: Date, default: Date.now },
    earnings_at_achievement: Number
  }],
  next_tier_progress: { 
    type: Number, 
    min: 0, 
    max: 100,
    default: 0 
  }
}, {
  timestamps: true
});

// Payout Schema
const PayoutSchema = new mongoose.Schema({
  professional_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true,
    min: 0 
  },
  currency: { 
    type: String, 
    default: 'USD' 
  },
  status: {
    type: String,
    enum: ['requested', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'requested'
  },
  payment_method: {
    type: String,
    enum: ['bank_transfer', 'paypal', 'stripe_connect', 'crypto'],
    default: 'bank_transfer'
  },
  payout_details: {
    account_number: String,
    routing_number: String,
    account_holder: String,
    bank_name: String,
    paypal_email: String,
    crypto_address: String,
    crypto_currency: String
  },
  transaction_ids: [String], // Reference to included revenue transactions
  processing_fee: { 
    type: Number, 
    default: 0 
  },
  net_amount: { 
    type: Number, 
    required: true 
  },
  requested_date: { 
    type: Date, 
    default: Date.now 
  },
  processed_date: { 
    type: Date 
  },
  failure_reason: { 
    type: String 
  },
  provider_transaction_id: { 
    type: String 
  }
}, {
  timestamps: true
});

// Performance Metrics Schema
const PerformanceMetricsSchema = new mongoose.Schema({
  professional_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
    required: true
  },
  period_date: { 
    type: Date, 
    required: true 
  },
  metrics: {
    total_earnings: { type: Number, default: 0 },
    transaction_count: { type: Number, default: 0 },
    client_count: { type: Number, default: 0 },
    new_clients: { type: Number, default: 0 },
    average_transaction_value: { type: Number, default: 0 },
    conversion_rate: { type: Number, default: 0 },
    client_satisfaction: { type: Number, default: 0 },
    response_time_hours: { type: Number, default: 0 },
    estates_created: { type: Number, default: 0 },
    documents_generated: { type: Number, default: 0 },
    contracts_deployed: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes for performance
EarlyAdopterSchema.index({ userId: 1 }, { unique: true });
EarlyAdopterSchema.index({ adopter_number: 1 }, { unique: true });
EarlyAdopterSchema.index({ registration_date: 1 });

RevenueTransactionSchema.index({ professional_id: 1, createdAt: -1 });
RevenueTransactionSchema.index({ status: 1 });
RevenueTransactionSchema.index({ transaction_type: 1 });
RevenueTransactionSchema.index({ processed_date: -1 });

ProfessionalTierSchema.index({ userId: 1 }, { unique: true });
ProfessionalTierSchema.index({ current_tier: 1 });
ProfessionalTierSchema.index({ total_lifetime_earnings: -1 });

PayoutSchema.index({ professional_id: 1, createdAt: -1 });
PayoutSchema.index({ status: 1 });
PayoutSchema.index({ requested_date: -1 });

PerformanceMetricsSchema.index({ professional_id: 1, period: 1, period_date: -1 });

// Static methods
EarlyAdopterSchema.statics.getNextAdopterNumber = async function() {
  const lastAdopter = await this.findOne().sort({ adopter_number: -1 });
  const nextNumber = lastAdopter ? lastAdopter.adopter_number + 1 : 1;
  if (nextNumber > 100) {
    throw new Error('Early adopter program is full (100 spots)');
  }
  return nextNumber;
};

EarlyAdopterSchema.statics.isEligibleForBonus = async function(userId) {
  const adopter = await this.findOne({ userId, is_active: true });
  if (!adopter) return false;
  return new Date() < adopter.bonus_end_date;
};

RevenueTransactionSchema.statics.calculateEarnings = async function(professionalId, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        professional_id: mongoose.Types.ObjectId(professionalId),
        status: 'completed',
        processed_date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        total_amount: { $sum: '$total_amount' },
        professional_share: { $sum: '$professional_share_amount' },
        heir_share: { $sum: '$heir_share_amount' },
        early_adopter_bonus: { $sum: '$early_adopter_bonus' },
        transaction_count: { $sum: 1 }
      }
    }
  ];
  
  const result = await this.aggregate(pipeline);
  return result[0] || {
    total_amount: 0,
    professional_share: 0,
    heir_share: 0,
    early_adopter_bonus: 0,
    transaction_count: 0
  };
};

ProfessionalTierSchema.statics.updateTierProgress = async function(userId, newEarnings) {
  const tier = await this.findOne({ userId });
  if (!tier) {
    throw new Error('Professional tier record not found');
  }
  
  tier.total_lifetime_earnings += newEarnings;
  
  // Determine current tier based on earnings
  if (tier.total_lifetime_earnings >= 100000) {
    tier.current_tier = 'Platinum';
  } else if (tier.total_lifetime_earnings >= 50000) {
    tier.current_tier = 'Gold';
  } else if (tier.total_lifetime_earnings >= 25000) {
    tier.current_tier = 'Silver';
  } else {
    tier.current_tier = 'Bronze';
  }
  
  // Calculate progress to next tier
  const tiers = ['Bronze', 'Silver', 'Gold', 'Platinum'];
  const currentIndex = tiers.indexOf(tier.current_tier);
  
  if (currentIndex < tiers.length - 1) {
    const nextTier = tier.tier_progress[tiers[currentIndex + 1].toLowerCase()];
    const currentThreshold = currentIndex === 0 ? 0 : tier.tier_progress[tiers[currentIndex].toLowerCase()].threshold;
    const progress = ((tier.total_lifetime_earnings - currentThreshold) / (nextTier.threshold - currentThreshold)) * 100;
    tier.next_tier_progress = Math.min(progress, 100);
  } else {
    tier.next_tier_progress = 100; // Max tier reached
  }
  
  await tier.save();
  return tier;
};

// Instance methods
RevenueTransactionSchema.methods.calculateShares = function() {
  // This should be called before save to ensure consistency
  const totalShares = this.professional_share_amount + this.heir_share_amount;
  if (Math.abs(totalShares - this.total_amount) > 0.01) {
    throw new Error('Share amounts do not match total amount');
  }
  
  this.share_percentage = (this.professional_share_amount / this.total_amount) * 100;
};

// Pre-save hooks
RevenueTransactionSchema.pre('save', function(next) {
  if (this.isModified('total_amount') || this.isModified('professional_share_amount') || this.isModified('heir_share_amount')) {
    try {
      this.calculateShares();
    } catch (error) {
      return next(error);
    }
  }
  next();
});

EarlyAdopterSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('bonus_start_date')) {
    // Set bonus end date to 6 months from start date
    const endDate = new Date(this.bonus_start_date);
    endDate.setMonth(endDate.getMonth() + 6);
    this.bonus_end_date = endDate;
  }
  next();
});

const EarlyAdopter = mongoose.model('EarlyAdopter', EarlyAdopterSchema);
const RevenueTransaction = mongoose.model('RevenueTransaction', RevenueTransactionSchema);
const ProfessionalTier = mongoose.model('ProfessionalTier', ProfessionalTierSchema);
const Payout = mongoose.model('Payout', PayoutSchema);
const PerformanceMetrics = mongoose.model('PerformanceMetrics', PerformanceMetricsSchema);

export {
  EarlyAdopter,
  RevenueTransaction,
  ProfessionalTier,
  Payout,
  PerformanceMetrics
};