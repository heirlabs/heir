import mongoose from 'mongoose';

const { Schema, Types } = mongoose;

const PowerupSchema = new Schema({
  type: {
    type: String,
    enum: ['squad_accelerator', 'squad_arsenal', 'elite_status'],
    required: true
  },
  activatedAt: {
    type: Date,
    default: Date.now
  },
  features: {
    pointsMultiplier: {
      type: Number,
      default: 1
    },
    streakInsurance: {
      type: Boolean,
      default: false
    },
    priorityEventAccess: {
      type: Boolean,
      default: false
    },
    dailyItemDrops: {
      type: Number,
      default: 0
    },
    itemCrafting: {
      type: Boolean,
      default: false
    },
    extraInventorySlots: {
      type: Number,
      default: 0
    },
    extraMemberSlots: {
      type: Number,
      default: 0
    },
    customBadge: {
      type: String,
      default: null
    },
    exclusiveChallenges: {
      type: Boolean,
      default: false
    }
  }
}, { _id: false });

const DailyBonusSchema = new Schema({
  day: {
    type: Number,
    required: true
  },
  claimedAt: {
    type: Date,
    required: true
  },
  rewards: {
    points: {
      type: Number,
      default: 0
    },
    items: [{
      type: {
        type: String,
        required: true,
        trim: true
      },
      quantity: {
        type: Number,
        default: 1,
        min: 1
      }
    }]
  }
}, { _id: false });

const SquadSubscriptionSchema = new Schema({
  squad: {
    type: Types.ObjectId,
    ref: 'Squad',
    required: true,
    unique: true,
    index: true
  },
  
  // Stripe integration
  stripeCustomerId: {
    type: String,
    sparse: true,
    index: true
  },
  stripeSubscriptionId: {
    type: String,
    sparse: true
  },
  stripePriceId: {
    type: String
  },
  
  // Subscription details
  status: {
    type: String,
    enum: ['active', 'past_due', 'canceled', 'trialing', 'paused'],
    default: 'active',
    index: true
  },
  subscriptionType: {
    type: String,
    enum: ['free', 'premium'],
    default: 'free',
    index: true
  },
  
  // Billing
  currency: {
    type: String,
    enum: ['USD', 'EUR'],
    default: 'USD'
  },
  monthlyPrice: {
    type: Number,
    default: 100 // in cents (100 = $1.00)
  },
  billingCountry: {
    type: String
  },
  
  // Billing cycle
  currentPeriodStart: {
    type: Date
  },
  currentPeriodEnd: {
    type: Date
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  },
  trialEnd: {
    type: Date
  },
  
  // Active powerups (max 3 can be selected at once)
  activePowerups: [PowerupSchema],
  
  // Daily login bonus tracking
  dailyLoginStreak: {
    type: Number,
    default: 0,
    min: 0,
    max: 30 // Reset after 30 days
  },
  lastDailyBonus: {
    type: Date
  },
  dailyBonusHistory: [DailyBonusSchema],
  
  // Power-up specific state
  powerupState: {
    // Squad Accelerator
    totalPointsMultiplied: {
      type: Number,
      default: 0
    },
    streaksProtected: {
      type: Number,
      default: 0
    },
    
    // Squad Arsenal
    itemsReceived: {
      type: Number,
      default: 0
    },
    itemsCrafted: {
      type: Number,
      default: 0
    },
    lastItemDrop: {
      type: Date
    },
    
    // Elite Status
    challengesCompleted: {
      type: Number,
      default: 0
    },
    badgeCustomizations: {
      color: String,
      animation: String,
      frame: String
    }
  },
  
  // Usage statistics
  stats: {
    totalMonthsSubscribed: {
      type: Number,
      default: 0
    },
    totalPointsBoosted: {
      type: Number,
      default: 0
    },
    totalItemsEarned: {
      type: Number,
      default: 0
    },
    totalChallengesUnlocked: {
      type: Number,
      default: 0
    }
  },
  
  // Payment method info (cached from Stripe)
  paymentMethod: {
    brand: String,
    last4: String,
    expMonth: Number,
    expYear: Number
  }
}, {
  timestamps: true
});

// Indexes
SquadSubscriptionSchema.index({ status: 1, subscriptionType: 1 });
SquadSubscriptionSchema.index({ currentPeriodEnd: 1 });
SquadSubscriptionSchema.index({ 'activePowerups.type': 1 });

// Methods

// Check if subscription is currently active
SquadSubscriptionSchema.methods.isActive = function() {
  return this.status === 'active' && 
         this.subscriptionType === 'premium' &&
         (!this.currentPeriodEnd || this.currentPeriodEnd > new Date());
};

// Get active powerup by type
SquadSubscriptionSchema.methods.hasPowerup = function(powerupType) {
  return this.activePowerups.some(p => p.type === powerupType);
};

// Get total points multiplier from all active powerups
SquadSubscriptionSchema.methods.getPointsMultiplier = function() {
  if (!this.isActive()) return 1;
  
  let multiplier = 1;
  for (const powerup of this.activePowerups) {
    if (powerup.features.pointsMultiplier > multiplier) {
      multiplier = powerup.features.pointsMultiplier;
    }
  }
  return multiplier;
};

// Check if squad has streak insurance
SquadSubscriptionSchema.methods.hasStreakInsurance = function() {
  if (!this.isActive()) return false;
  return this.activePowerups.some(p => p.features.streakInsurance);
};

// Get total extra member slots
SquadSubscriptionSchema.methods.getExtraMemberSlots = function() {
  if (!this.isActive()) return 0;
  
  let totalSlots = 0;
  for (const powerup of this.activePowerups) {
    totalSlots += powerup.features.extraMemberSlots || 0;
  }
  return totalSlots;
};

// Get total extra inventory slots
SquadSubscriptionSchema.methods.getExtraInventorySlots = function() {
  if (!this.isActive()) return 0;
  
  let totalSlots = 0;
  for (const powerup of this.activePowerups) {
    totalSlots += powerup.features.extraInventorySlots || 0;
  }
  return totalSlots;
};

// Get daily item drops count
SquadSubscriptionSchema.methods.getDailyItemDrops = function() {
  if (!this.isActive()) return 0;
  
  let totalDrops = 0;
  for (const powerup of this.activePowerups) {
    totalDrops += powerup.features.dailyItemDrops || 0;
  }
  return totalDrops;
};

// Check if can claim daily bonus
SquadSubscriptionSchema.methods.canClaimDailyBonus = function() {
  if (!this.lastDailyBonus) return true;
  
  const now = new Date();
  const last = new Date(this.lastDailyBonus);
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const lastUTC = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate()));
  
  return todayUTC > lastUTC;
};

// Calculate daily bonus rewards
SquadSubscriptionSchema.methods.calculateDailyBonus = function() {
  const streak = this.dailyLoginStreak + 1;
  const rewards = {
    points: 5,
    items: []
  };
  
  if (streak === 1) {
    rewards.points = 5;
  } else if (streak >= 2 && streak <= 6) {
    rewards.points = 10;
    rewards.items.push({ type: 'point_boost', quantity: 1 });
  } else if (streak === 7) {
    rewards.points = 50;
    rewards.items.push({ type: 'freeze_pack', quantity: 1 });
    rewards.items.push({ type: 'xp_surge', quantity: 1 });
  } else if (streak === 14) {
    rewards.points = 100;
    rewards.items.push({ type: 'tier_boost', quantity: 1 });
    rewards.items.push({ type: 'shield', quantity: 1 });
  } else if (streak === 30) {
    rewards.points = 250;
    rewards.items.push({ type: 'golden_ticket', quantity: 1 });
    rewards.items.push({ type: 'point_boost', quantity: 1 });
  } else if (streak > 7) {
    rewards.points = 25;
    rewards.items.push({ type: 'rally_cry', quantity: 1 });
  }
  
  // Premium subscribers get 2x points and extra items
  if (this.isActive()) {
    rewards.points *= 2;
    if (rewards.items.length > 0) {
      rewards.items.push({ type: 'fortify', quantity: 1 });
    }
  }
  
  return rewards;
};

// Activate a powerup
SquadSubscriptionSchema.methods.activatePowerup = function(powerupType) {
  if (!this.isActive()) {
    throw new Error('Premium subscription required');
  }
  
  // Max 3 powerups active at once
  if (this.activePowerups.length >= 3) {
    throw new Error('Maximum 3 powerups can be active at once');
  }
  
  // Check if already active
  if (this.hasPowerup(powerupType)) {
    throw new Error('Powerup already active');
  }
  
  const powerupFeatures = {
    squad_accelerator: {
      pointsMultiplier: 2,
      streakInsurance: true,
      priorityEventAccess: true
    },
    squad_arsenal: {
      dailyItemDrops: 3,
      itemCrafting: true,
      extraInventorySlots: 50
    },
    elite_status: {
      extraMemberSlots: 10,
      customBadge: 'elite',
      exclusiveChallenges: true
    }
  };
  
  const features = powerupFeatures[powerupType];
  if (!features) {
    throw new Error('Invalid powerup type');
  }
  
  this.activePowerups.push({
    type: powerupType,
    features
  });
  
  return this;
};

// Deactivate a powerup
SquadSubscriptionSchema.methods.deactivatePowerup = function(powerupType) {
  const index = this.activePowerups.findIndex(p => p.type === powerupType);
  if (index === -1) {
    throw new Error('Powerup not active');
  }
  
  this.activePowerups.splice(index, 1);
  return this;
};

// Static methods

// Get or create subscription for a squad
SquadSubscriptionSchema.statics.getOrCreate = async function(squadId) {
  let subscription = await this.findOne({ squad: squadId });
  
  if (!subscription) {
    subscription = await this.create({
      squad: squadId,
      subscriptionType: 'free',
      status: 'active'
    });
  }
  
  return subscription;
};

export default mongoose.model('SquadSubscription', SquadSubscriptionSchema);