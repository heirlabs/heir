import cron from 'node-cron';
import mongoose from 'mongoose';
import SquadSubscription from '../models/SquadSubscription.js';
import Squad from '../models/Squad.js';
import { createLogger } from '../utils/logger.js';
import squadMetrics from '../monitoring/squadMetrics.js';

const logger = createLogger('SquadDailyItemDrop');

/**
 * Daily Item Drop Service for Squad Arsenal Powerup
 * Runs daily at 12:00 UTC to give items to squads with Squad Arsenal active
 */
class SquadDailyItemDropService {
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
  }

  /**
   * Start the daily item drop cron job
   */
  start() {
    // Run daily at 12:00 UTC (adjustable via env variable)
    const cronTime = process.env.SQUAD_ITEM_DROP_CRON || '0 12 * * *';
    
    logger.info('Starting squad daily item drop service', { cronTime });
    
    // Schedule the job
    cron.schedule(cronTime, async () => {
      await this.runDailyItemDrop();
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    // Also run on startup if last run was more than 24 hours ago
    this.checkAndRunIfNeeded();
  }

  /**
   * Check if we need to run based on last execution time
   */
  async checkAndRunIfNeeded() {
    try {
      // In production, you might store this in Redis or database
      // For now, we'll check if any squads haven't received items today
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      const squadsNeedingItems = await SquadSubscription.find({
        status: 'active',
        'activePowerups.type': 'squad_arsenal',
        'activePowerups.lastItemDrop': { $lt: today }
      }).lean();

      if (squadsNeedingItems.length > 0) {
        logger.info('Found squads needing item drops, running service', {
          count: squadsNeedingItems.length
        });
        await this.runDailyItemDrop();
      }
    } catch (error) {
      logger.error('Error checking if item drop needed', { error: error.message });
    }
  }

  /**
   * Main item drop execution
   */
  async runDailyItemDrop() {
    if (this.isRunning) {
      logger.warn('Daily item drop already running, skipping');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();
    
    logger.info('Starting daily item drop process');

    try {
      // Find all active squad subscriptions with Squad Arsenal powerup
      const subscriptions = await SquadSubscription.find({
        status: 'active',
        'activePowerups.type': 'squad_arsenal'
      }).populate('squad');

      let processedCount = 0;
      let errorCount = 0;

      for (const subscription of subscriptions) {
        try {
          await this.processSquadItemDrop(subscription);
          processedCount++;
          
          // Small delay to prevent overwhelming the database
          if (processedCount % 10 === 0) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        } catch (error) {
          errorCount++;
          logger.error('Error processing squad item drop', {
            squadId: subscription.squad._id,
            error: error.message
          });
        }
      }

      this.lastRun = new Date();
      const duration = Date.now() - startTime;

      logger.info('Daily item drop completed', {
        totalSquads: subscriptions.length,
        processed: processedCount,
        errors: errorCount,
        durationMs: duration
      });

      // Track metrics
      squadMetrics.trackBulkOperation('daily_item_drop', {
        totalSquads: subscriptions.length,
        processed: processedCount,
        errors: errorCount,
        duration
      });

    } catch (error) {
      logger.error('Fatal error in daily item drop', { error: error.message });
      
      squadMetrics.trackError('daily_item_drop_failed', {
        error: error.message,
        duration: Date.now() - startTime
      });
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Process item drop for a single squad
   */
  async processSquadItemDrop(subscription) {
    const squadId = subscription.squad._id;
    const squad = subscription.squad;

    // Check if Squad Arsenal is active
    const arsenalPowerup = subscription.activePowerups.find(p => p.type === 'squad_arsenal');
    if (!arsenalPowerup || !arsenalPowerup.features.dailyItemDrop) {
      return; // Skip if not active
    }

    // Check if already dropped today
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (arsenalPowerup.lastItemDrop && arsenalPowerup.lastItemDrop >= today) {
      logger.debug('Squad already received items today', { squadId });
      return;
    }

    // Calculate items to drop based on squad tier and member count
    const itemsToGive = this.calculateDailyItems(squad);
    
    if (itemsToGive.length === 0) {
      return;
    }

    // Update squad inventory
    for (const item of itemsToGive) {
      squad.addItem(item.type, item.quantity);
    }

    await squad.save();

    // Update powerup last drop time
    arsenalPowerup.lastItemDrop = new Date();
    await subscription.save();

    logger.debug('Items dropped for squad', {
      squadId,
      items: itemsToGive,
      tier: squad.tier,
      memberCount: squad.memberCount
    });

    // Track event
    squadMetrics.trackPowerupEvent(squadId, 'daily_item_drop', {
      items: itemsToGive,
      tier: squad.tier
    });
  }

  /**
   * Calculate what items to give based on squad characteristics
   */
  calculateDailyItems(squad) {
    const items = [];
    const tier = squad.tier.toLowerCase();
    const memberCount = squad.memberCount || 1;
    
    // Base item chances by tier
    const tierMultipliers = {
      bronze: 0.8,
      silver: 1.0,
      gold: 1.2,
      platinum: 1.4,
      diamond: 1.6
    };

    const multiplier = tierMultipliers[tier] || 1.0;

    // Common items (high chance)
    if (Math.random() < 0.7 * multiplier) {
      items.push({
        type: Math.random() < 0.5 ? 'point_boost' : 'streak_shield',
        quantity: 1
      });
    }

    // Member count bonus
    if (memberCount >= 10 && Math.random() < 0.3) {
      items.push({
        type: 'rally_cry',
        quantity: 1
      });
    }

    // Tier-based rare items
    if (tier === 'gold' || tier === 'platinum' || tier === 'diamond') {
      if (Math.random() < 0.2 * multiplier) {
        const rareItems = ['tier_boost', 'event_pass', 'golden_ticket'];
        items.push({
          type: rareItems[Math.floor(Math.random() * rareItems.length)],
          quantity: 1
        });
      }
    }

    // Very rare items for top tiers
    if (tier === 'diamond' && Math.random() < 0.05) {
      items.push({
        type: 'time_warp',
        quantity: 1
      });
    }

    // Weekend bonus (Saturday/Sunday)
    const dayOfWeek = new Date().getUTCDay();
    if ((dayOfWeek === 0 || dayOfWeek === 6) && Math.random() < 0.4) {
      items.push({
        type: 'freeze_pack',
        quantity: 1
      });
    }

    return items;
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      nextRun: this.getNextRunTime()
    };
  }

  /**
   * Calculate next run time based on cron schedule
   */
  getNextRunTime() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(12, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Manual trigger for testing/admin purposes
   */
  async triggerManualRun() {
    logger.info('Manual item drop triggered');
    await this.runDailyItemDrop();
  }
}

// Export singleton instance
const squadDailyItemDropService = new SquadDailyItemDropService();

export default squadDailyItemDropService;

// Export the class for testing
export { SquadDailyItemDropService };