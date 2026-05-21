import mongoose from 'mongoose';

// Squad items that can be used for buffs/nerfs
const squadItemSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      // Buff items (help your squad)
      'streak_shield',      // Protect all members' streaks for 24h
      'point_boost',        // 2x points for squad for 24h
      'member_slot',        // Increase max members by 1
      'freeze_pack',        // Give all members a streak freeze
      'xp_surge',           // +50% points for next 3 check-ins per member
      'rally_cry',          // All members get +25 bonus on next check-in
      'tier_boost',         // Temporary tier upgrade for 48h (more members)
      'event_pass',         // Squad gets +100% event points for next event

      // Nerf items (affect other squads)
      'point_drain',        // Steal 5% of target squad's points
      'streak_breaker',     // Reset one random member's streak in target squad
      'cooldown_curse',     // Target squad can't check in for 6h
      'invite_block',       // Block target squad from adding members for 48h
      'point_tax',          // Target loses 10% of points earned for 24h
      'fog_of_war',         // Hide target squad from leaderboard for 24h
      'sabotage',           // Reduce target's next event points by 50%
      'morale_break',       // Target squad's streak bonuses halved for 24h

      // Defensive items
      'shield',             // Block next nerf item used against squad
      'counter_attack',     // Reflect next nerf back to sender
      'fortify',            // Immune to nerfs for 12h
      'decoy',              // Next nerf hits a fake target (no effect)

      // Special/Rare items
      'golden_ticket',      // One member gets +500 bonus points
      'recruitment_drive',  // Double points for new members for 48h
      'alliance',           // Share 10% of points with allied squad for 24h
      'time_warp'           // Extend an active buff by 24h
    ],
    required: true
  },
  quantity: {
    type: Number,
    default: 1
  },
  acquiredAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: Date  // Some items expire if not used
}, { _id: false });

// Active effects on the squad
const activeEffectSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true
  },
  appliedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Squad'
  },
  metadata: mongoose.Schema.Types.Mixed  // Additional effect data
}, { _id: false });

const squadSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 30
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    trim: true,
    maxLength: 200
  },
  avatar: {
    type: String,  // URL or emoji
    default: '🏆'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry'
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  inviteCode: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  totalPoints: {
    type: Number,
    default: 0,
    index: true
  },
  tier: {
    type: String,
    enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
    default: 'bronze'
  },
  // Dynamic max members based on points/tier
  maxMembers: {
    type: Number,
    default: 5  // Base max, grows with tier
  },
  // Premium subscription status
  isPremium: {
    type: Boolean,
    default: false,
    index: true
  },
  premiumExpiresAt: {
    type: Date
  },
  // Active powerup types (for quick reference)
  activePowerups: [{
    type: String,
    enum: ['squad_accelerator', 'squad_arsenal', 'elite_status']
  }],
  // Premium stats
  premiumStats: {
    firstSubscribed: Date,
    totalMonthsSubscribed: { type: Number, default: 0 },
    totalBoostedPoints: { type: Number, default: 0 },
    totalPremiumItems: { type: Number, default: 0 }
  },
  // Squad items inventory
  items: [squadItemSchema],
  // Currently active effects (buffs/debuffs)
  activeEffects: [activeEffectSchema],
  // Stats tracking
  stats: {
    totalCheckIns: { type: Number, default: 0 },
    eventsAttended: { type: Number, default: 0 },
    itemsUsed: { type: Number, default: 0 },
    itemsReceived: { type: Number, default: 0 },  // Nerfs received
    challengesWon: { type: Number, default: 0 },
    weeklyPoints: { type: Number, default: 0 },
    monthlyPoints: { type: Number, default: 0 }
  },
  // Weekly/monthly tracking reset dates
  weeklyResetAt: Date,
  monthlyResetAt: Date
}, { timestamps: true });

// Calculate tier and max members based on points
squadSchema.methods.calculateTier = function() {
  const points = this.totalPoints;

  let baseMaxMembers = 5;
  if (points >= 100000) {
    this.tier = 'diamond';
    baseMaxMembers = 25;
  } else if (points >= 50000) {
    this.tier = 'platinum';
    baseMaxMembers = 20;
  } else if (points >= 20000) {
    this.tier = 'gold';
    baseMaxMembers = 15;
  } else if (points >= 5000) {
    this.tier = 'silver';
    baseMaxMembers = 10;
  } else {
    this.tier = 'bronze';
    baseMaxMembers = 5;
  }
  
  // Add extra slots from Elite Status powerup if active
  let extraSlots = 0;
  if (this.isPremium && this.activePowerups.includes('elite_status')) {
    extraSlots = 10;
  }
  
  this.maxMembers = baseMaxMembers + extraSlots;
  return this;
};

// Check if squad has premium subscription
squadSchema.methods.hasPremium = function() {
  return this.isPremium && (!this.premiumExpiresAt || this.premiumExpiresAt > new Date());
};

// Get active powerup features
squadSchema.methods.getPowerupFeatures = function() {
  if (!this.hasPremium()) {
    return {
      pointsMultiplier: 1,
      hasStreakInsurance: false,
      dailyItemDrops: 0,
      hasItemCrafting: false,
      hasExclusiveChallenges: false
    };
  }
  
  const features = {
    pointsMultiplier: 1,
    hasStreakInsurance: false,
    dailyItemDrops: 0,
    hasItemCrafting: false,
    hasExclusiveChallenges: false
  };
  
  if (this.activePowerups.includes('squad_accelerator')) {
    features.pointsMultiplier = 2;
    features.hasStreakInsurance = true;
  }
  
  if (this.activePowerups.includes('squad_arsenal')) {
    features.dailyItemDrops = 3;
    features.hasItemCrafting = true;
  }
  
  if (this.activePowerups.includes('elite_status')) {
    features.hasExclusiveChallenges = true;
  }
  
  return features;
};

// Check if an effect is currently active
squadSchema.methods.hasActiveEffect = function(effectType) {
  const now = new Date();
  return this.activeEffects.some(
    effect => effect.type === effectType && effect.expiresAt > now
  );
};

// Clean up expired effects
squadSchema.methods.cleanupExpiredEffects = function() {
  const now = new Date();
  this.activeEffects = this.activeEffects.filter(
    effect => effect.expiresAt > now
  );
  return this;
};

// Add an item to inventory
squadSchema.methods.addItem = function(itemType, quantity = 1, expiresAt = null) {
  if (!Array.isArray(this.items)) {
    this.items = [];
  }

  const existingItem = this.items.find(item => item.type === itemType);
  if (existingItem && !expiresAt) {
    existingItem.quantity += quantity;
  } else {
    this.items.push({
      type: itemType,
      quantity,
      acquiredAt: new Date(),
      expiresAt
    });
  }
  return this;
};

// Use an item from inventory
squadSchema.methods.useItem = function(itemType) {
  if (!Array.isArray(this.items)) {
    this.items = [];
  }

  const itemIndex = this.items.findIndex(
    item => item.type === itemType && item.quantity > 0
  );

  if (itemIndex === -1) {
    return false;
  }

  this.items[itemIndex].quantity -= 1;
  if (this.items[itemIndex].quantity <= 0) {
    this.items.splice(itemIndex, 1);
  }

  this.stats.itemsUsed += 1;
  return true;
};

// Generate unique invite code
squadSchema.statics.generateInviteCode = function() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Indexes for leaderboard queries
squadSchema.index({ totalPoints: -1 });
squadSchema.index({ 'stats.weeklyPoints': -1 });
squadSchema.index({ 'stats.monthlyPoints': -1 });
squadSchema.index({ tier: 1, totalPoints: -1 });

export default mongoose.model('Squad', squadSchema);
