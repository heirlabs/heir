import Squad from '../models/Squad.js';
import SquadSubscription from '../models/SquadSubscription.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SquadPowerup');

class SquadPowerupService {
  constructor() {
    // Item drop rates for Squad Arsenal powerup
    this.itemDropRates = {
      common: 0.60,    // 60% chance
      uncommon: 0.25,  // 25% chance
      rare: 0.12,      // 12% chance
      legendary: 0.03  // 3% chance
    };
    
    this.itemsByRarity = {
      common: [
        'rally_cry', 'point_boost', 'freeze_pack', 'shield'
      ],
      uncommon: [
        'xp_surge', 'tier_boost', 'fortify', 'decoy',
        'point_drain', 'cooldown_curse', 'fog_of_war'
      ],
      rare: [
        'event_pass', 'member_slot', 'counter_attack',
        'streak_breaker', 'invite_block', 'sabotage'
      ],
      legendary: [
        'golden_ticket', 'recruitment_drive', 'alliance', 'time_warp'
      ]
    };
    
    // Exclusive challenges for Elite Status
    this.exclusiveChallenges = [
      {
        id: 'elite_streak_30',
        name: '30-Day Elite Streak',
        description: 'Entire squad maintains 30-day check-in streak',
        reward: 500,
        type: 'squad_streak'
      },
      {
        id: 'elite_recruit_5',
        name: 'Elite Recruiter',
        description: 'Squad recruits 5 new members this week',
        reward: 300,
        type: 'recruitment'
      },
      {
        id: 'elite_points_10k',
        name: 'Point Powerhouse',
        description: 'Squad earns 10,000 points this week',
        reward: 400,
        type: 'points'
      },
      {
        id: 'elite_event_win',
        name: 'Event Champion',
        description: 'Squad places top 3 in weekly event',
        reward: 600,
        type: 'event'
      }
    ];
  }

  /**
   * Apply points multiplier from Squad Accelerator
   */
  async applyPointsMultiplier(userId, basePoints, activityType) {
    try {
      const entry = await WaitlistEntry.findById(userId);
      if (!entry || !entry.squadId) {
        return basePoints;
      }
      
      const subscription = await SquadSubscription.findOne({ squad: entry.squadId });
      if (!subscription || !subscription.isActive()) {
        return basePoints;
      }
      
      const multiplier = subscription.getPointsMultiplier();
      if (multiplier === 1) {
        return basePoints;
      }
      
      const boostedPoints = Math.floor(basePoints * multiplier);
      const bonusPoints = boostedPoints - basePoints;
      
      // Track boosted points
      subscription.powerupState.totalPointsMultiplied += bonusPoints;
      subscription.stats.totalPointsBoosted += bonusPoints;
      await subscription.save();
      
      // Update squad stats
      const squad = await Squad.findById(entry.squadId);
      if (squad) {
        squad.premiumStats.totalBoostedPoints = 
          (squad.premiumStats.totalBoostedPoints || 0) + bonusPoints;
        await squad.save();
      }
      
      logger.info('Points multiplier applied', {
        userId,
        squadId: entry.squadId,
        basePoints,
        boostedPoints,
        multiplier,
        activityType
      });
      
      return boostedPoints;
    } catch (error) {
      logger.error('Error applying points multiplier', { error: error.message });
      return basePoints;
    }
  }

  /**
   * Check and apply streak insurance from Squad Accelerator
   */
  async protectStreak(userId) {
    try {
      const entry = await WaitlistEntry.findById(userId);
      if (!entry || !entry.squadId) {
        return false;
      }
      
      const subscription = await SquadSubscription.findOne({ squad: entry.squadId });
      if (!subscription || !subscription.hasStreakInsurance()) {
        return false;
      }
      
      // Streak is protected - don't reset
      subscription.powerupState.streaksProtected++;
      await subscription.save();
      
      logger.info('Streak protected by insurance', {
        userId,
        squadId: entry.squadId,
        currentStreak: entry.currentStreak
      });
      
      return true;
    } catch (error) {
      logger.error('Error checking streak insurance', { error: error.message });
      return false;
    }
  }

  /**
   * Generate daily item drops for Squad Arsenal
   */
  async generateDailyItemDrops(squadId) {
    try {
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      if (!subscription || !subscription.isActive()) {
        return [];
      }
      
      const dropCount = subscription.getDailyItemDrops();
      if (dropCount === 0) {
        return [];
      }
      
      // Check if already dropped today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (subscription.powerupState.lastItemDrop) {
        const lastDrop = new Date(subscription.powerupState.lastItemDrop);
        lastDrop.setHours(0, 0, 0, 0);
        
        if (lastDrop.getTime() === today.getTime()) {
          logger.debug('Items already dropped today', { squadId });
          return [];
        }
      }
      
      // Generate random items
      const items = [];
      for (let i = 0; i < dropCount; i++) {
        const item = this.generateRandomItem();
        items.push(item);
      }
      
      // Give items to squad
      const squad = await Squad.findById(squadId);
      if (squad) {
        for (const item of items) {
          squad.addItem(item.type, item.quantity);
        }
        squad.premiumStats.totalPremiumItems = 
          (squad.premiumStats.totalPremiumItems || 0) + items.length;
        await squad.save();
      }
      
      // Update subscription state
      subscription.powerupState.lastItemDrop = new Date();
      subscription.powerupState.itemsReceived += items.length;
      subscription.stats.totalItemsEarned += items.length;
      await subscription.save();
      
      logger.info('Daily items dropped', {
        squadId,
        items: items.map(i => `${i.type} x${i.quantity}`)
      });
      
      return items;
    } catch (error) {
      logger.error('Error generating daily item drops', { error: error.message });
      return [];
    }
  }

  /**
   * Generate a random item based on rarity rates
   */
  generateRandomItem() {
    const rand = Math.random();
    let rarity = 'common';
    
    if (rand < this.itemDropRates.legendary) {
      rarity = 'legendary';
    } else if (rand < this.itemDropRates.legendary + this.itemDropRates.rare) {
      rarity = 'rare';
    } else if (rand < this.itemDropRates.legendary + this.itemDropRates.rare + this.itemDropRates.uncommon) {
      rarity = 'uncommon';
    }
    
    const itemPool = this.itemsByRarity[rarity];
    const itemType = itemPool[Math.floor(Math.random() * itemPool.length)];
    
    // Legendary and rare items come in singles, others can be 1-3
    const quantity = rarity === 'legendary' || rarity === 'rare' ? 1 : 
                    Math.floor(Math.random() * 3) + 1;
    
    return {
      type: itemType,
      quantity,
      rarity
    };
  }

  /**
   * Craft items using Squad Arsenal powerup
   */
  async craftItem(squadId, ingredients) {
    try {
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      if (!subscription || !subscription.isActive()) {
        throw new Error('Premium subscription required');
      }
      
      if (!subscription.hasPowerup('squad_arsenal')) {
        throw new Error('Squad Arsenal powerup required for crafting');
      }
      
      // Crafting recipes
      const recipes = {
        // 3 common = 1 uncommon
        uncommon: {
          requires: { rarity: 'common', count: 3 },
          produces: { rarity: 'uncommon', count: 1 }
        },
        // 3 uncommon = 1 rare
        rare: {
          requires: { rarity: 'uncommon', count: 3 },
          produces: { rarity: 'rare', count: 1 }
        },
        // 3 rare = 1 legendary
        legendary: {
          requires: { rarity: 'rare', count: 3 },
          produces: { rarity: 'legendary', count: 1 }
        },
        // Special: 5 of any same item = upgraded version
        upgrade: {
          requires: { same: true, count: 5 },
          produces: { upgraded: true, count: 1 }
        }
      };
      
      // Validate ingredients and find matching recipe
      // (Implementation would check squad inventory, remove ingredients, add result)
      
      const squad = await Squad.findById(squadId);
      // ... crafting logic ...
      
      subscription.powerupState.itemsCrafted++;
      await subscription.save();
      
      logger.info('Item crafted', { squadId, ingredients });
      
      return {
        success: true,
        craftedItem: { type: 'crafted_item', quantity: 1 }
      };
    } catch (error) {
      logger.error('Error crafting item', { error: error.message });
      throw error;
    }
  }

  /**
   * Get available exclusive challenges for Elite Status
   */
  async getExclusiveChallenges(squadId) {
    try {
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      if (!subscription || !subscription.isActive() || !subscription.hasPowerup('elite_status')) {
        return [];
      }
      
      // Return weekly challenges
      // In production, you'd track which challenges are active/completed
      return this.exclusiveChallenges.map(challenge => ({
        ...challenge,
        active: true,
        progress: 0,
        completed: false
      }));
    } catch (error) {
      logger.error('Error getting exclusive challenges', { error: error.message });
      return [];
    }
  }

  /**
   * Apply custom badge for Elite Status
   */
  async getCustomBadge(squadId) {
    try {
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      if (!subscription || !subscription.isActive() || !subscription.hasPowerup('elite_status')) {
        return null;
      }
      
      // Return custom badge configuration
      return {
        frame: 'elite_gold',
        animation: 'sparkle',
        color: '#FFD700',
        icon: '👑'
      };
    } catch (error) {
      logger.error('Error getting custom badge', { error: error.message });
      return null;
    }
  }

  /**
   * Check if squad has priority event access
   */
  async hasPriorityEventAccess(squadId) {
    try {
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      if (!subscription || !subscription.isActive()) {
        return false;
      }
      
      // Squad Accelerator gives priority event access
      return subscription.hasPowerup('squad_accelerator');
    } catch (error) {
      logger.error('Error checking priority event access', { error: error.message });
      return false;
    }
  }

  /**
   * Process all daily tasks for premium squads
   */
  async processDailyPowerupTasks() {
    try {
      // Find all active premium subscriptions
      const activeSubscriptions = await SquadSubscription.find({
        status: 'active',
        subscriptionType: 'premium',
        currentPeriodEnd: { $gt: new Date() }
      });
      
      let processedCount = 0;
      
      for (const subscription of activeSubscriptions) {
        // Generate daily item drops for Squad Arsenal
        if (subscription.hasPowerup('squad_arsenal')) {
          await this.generateDailyItemDrops(subscription.squad);
          processedCount++;
        }
        
        // Could add other daily tasks here
      }
      
      logger.info('Daily powerup tasks processed', { 
        subscriptionCount: activeSubscriptions.length,
        processedCount 
      });
    } catch (error) {
      logger.error('Error processing daily powerup tasks', { error: error.message });
    }
  }
}

// Export singleton instance
export default new SquadPowerupService();