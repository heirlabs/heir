import mongoose from 'mongoose';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SquadTransactions');

/**
 * Execute critical operations with database transactions
 * Ensures atomicity for multi-document updates
 */
export class SquadTransactionManager {
  /**
   * Create subscription with transaction
   */
  static async createSubscriptionWithTransaction(squadId, subscriptionData) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      // Update squad
      const squad = await Squad.findByIdAndUpdate(
        squadId,
        {
          isPremium: true,
          premiumExpiresAt: subscriptionData.currentPeriodEnd,
          $set: { 'premiumStats.firstSubscribed': new Date() }
        },
        { session, new: true }
      );
      
      if (!squad) {
        throw new Error('Squad not found');
      }
      
      // Create or update subscription
      let subscription = await SquadSubscription.findOne({ squad: squadId }).session(session);
      
      if (subscription) {
        // Update existing
        Object.assign(subscription, subscriptionData);
        await subscription.save({ session });
      } else {
        // Create new
        subscription = await SquadSubscription.create(
          [{ squad: squadId, ...subscriptionData }],
          { session }
        );
      }
      
      await session.commitTransaction();
      
      logger.info('Subscription created with transaction', { squadId });
      
      return { squad, subscription };
    } catch (error) {
      await session.abortTransaction();
      logger.error('Transaction failed', { error: error.message, squadId });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Cancel subscription with transaction
   */
  static async cancelSubscriptionWithTransaction(squadId) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      // Update squad
      const squad = await Squad.findByIdAndUpdate(
        squadId,
        {
          isPremium: false,
          premiumExpiresAt: null,
          activePowerups: []
        },
        { session, new: true }
      );
      
      if (!squad) {
        throw new Error('Squad not found');
      }
      
      // Update subscription
      const subscription = await SquadSubscription.findOneAndUpdate(
        { squad: squadId },
        {
          status: 'canceled',
          subscriptionType: 'free',
          activePowerups: [],
          cancelAtPeriodEnd: true
        },
        { session, new: true }
      );
      
      if (!subscription) {
        throw new Error('Subscription not found');
      }
      
      await session.commitTransaction();
      
      logger.info('Subscription canceled with transaction', { squadId });
      
      return { squad, subscription };
    } catch (error) {
      await session.abortTransaction();
      logger.error('Cancel transaction failed', { error: error.message, squadId });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Claim daily bonus with transaction
   */
  static async claimDailyBonusWithTransaction(squadId, userId, rewards) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      const WaitlistEntry = mongoose.model('WaitlistEntry');
      
      // Update subscription
      const subscription = await SquadSubscription.findOne({ squad: squadId }).session(session);
      
      if (!subscription || !subscription.isActive()) {
        throw new Error('No active subscription');
      }
      
      if (!subscription.canClaimDailyBonus()) {
        throw new Error('Daily bonus already claimed');
      }
      
      subscription.dailyLoginStreak = Math.min(subscription.dailyLoginStreak + 1, 30);
      subscription.lastDailyBonus = new Date();
      subscription.dailyBonusHistory.push({
        day: subscription.dailyLoginStreak,
        claimedAt: new Date(),
        rewards
      });
      
      await subscription.save({ session });
      
      // Update user points
      const user = await WaitlistEntry.findByIdAndUpdate(
        userId,
        {
          $inc: { 
            points: rewards.points,
            totalLoginBonusPoints: rewards.points
          },
          dailyLoginStreak: subscription.dailyLoginStreak,
          lastDailyLogin: new Date()
        },
        { session, new: true }
      );
      
      if (!user) {
        throw new Error('User not found');
      }
      
      // Add items to squad
      if (rewards.items?.length > 0) {
        const squad = await Squad.findById(squadId).session(session);
        
        for (const item of rewards.items) {
          squad.addItem(item.type, item.quantity);
        }
        
        await squad.save({ session });
      }
      
      await session.commitTransaction();
      
      logger.info('Daily bonus claimed with transaction', {
        squadId,
        userId,
        streak: subscription.dailyLoginStreak,
        rewards
      });
      
      return {
        subscription,
        user,
        rewards,
        streak: subscription.dailyLoginStreak
      };
    } catch (error) {
      await session.abortTransaction();
      logger.error('Daily bonus transaction failed', { 
        error: error.message, 
        squadId, 
        userId 
      });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Activate powerups with transaction
   */
  static async activatePowerupsWithTransaction(squadId, powerupTypes) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      // Get subscription
      const subscription = await SquadSubscription.findOne({ squad: squadId }).session(session);
      
      if (!subscription || !subscription.isActive()) {
        throw new Error('No active premium subscription');
      }
      
      // Clear and set new powerups
      subscription.activePowerups = [];
      
      for (const type of powerupTypes) {
        subscription.activatePowerup(type);
      }
      
      await subscription.save({ session });
      
      // Update squad
      const squad = await Squad.findByIdAndUpdate(
        squadId,
        {
          activePowerups: powerupTypes,
          // Recalculate max members if Elite Status is active
          ...(powerupTypes.includes('elite_status') ? {} : {})
        },
        { session, new: true }
      );
      
      // Update max members based on powerups
      squad.calculateTier(); // This recalculates with powerup bonuses
      await squad.save({ session });
      
      await session.commitTransaction();
      
      logger.info('Powerups activated with transaction', {
        squadId,
        powerups: powerupTypes
      });
      
      return { subscription, squad };
    } catch (error) {
      await session.abortTransaction();
      logger.error('Powerup activation transaction failed', { 
        error: error.message, 
        squadId 
      });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Process payment with transaction
   */
  static async processPaymentWithTransaction(squadId, paymentData) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      // Update subscription
      const subscription = await SquadSubscription.findOneAndUpdate(
        { squad: squadId },
        {
          $inc: { 'stats.totalMonthsSubscribed': 1 },
          currentPeriodStart: paymentData.periodStart,
          currentPeriodEnd: paymentData.periodEnd,
          status: 'active'
        },
        { session, new: true }
      );
      
      if (!subscription) {
        throw new Error('Subscription not found');
      }
      
      // Update squad
      const squad = await Squad.findByIdAndUpdate(
        squadId,
        {
          $inc: { 'premiumStats.totalMonthsSubscribed': 1 },
          isPremium: true,
          premiumExpiresAt: paymentData.periodEnd
        },
        { session, new: true }
      );
      
      if (!squad) {
        throw new Error('Squad not found');
      }
      
      await session.commitTransaction();
      
      logger.info('Payment processed with transaction', {
        squadId,
        amount: paymentData.amount
      });
      
      return { subscription, squad };
    } catch (error) {
      await session.abortTransaction();
      logger.error('Payment transaction failed', { 
        error: error.message, 
        squadId 
      });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Rollback helper for failed operations
   */
  static async rollbackSquadChanges(squadId, previousState) {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      // Restore squad state
      if (previousState.squad) {
        await Squad.findByIdAndUpdate(
          squadId,
          previousState.squad,
          { session }
        );
      }
      
      // Restore subscription state
      if (previousState.subscription) {
        await SquadSubscription.findOneAndUpdate(
          { squad: squadId },
          previousState.subscription,
          { session }
        );
      }
      
      await session.commitTransaction();
      
      logger.info('Rollback completed', { squadId });
    } catch (error) {
      await session.abortTransaction();
      logger.error('Rollback failed', { error: error.message, squadId });
      throw error;
    } finally {
      session.endSession();
    }
  }
  
  /**
   * Verify transaction consistency
   */
  static async verifyTransactionConsistency(squadId) {
    try {
      const Squad = mongoose.model('Squad');
      const SquadSubscription = mongoose.model('SquadSubscription');
      
      const squad = await Squad.findById(squadId);
      const subscription = await SquadSubscription.findOne({ squad: squadId });
      
      const issues = [];
      
      // Check premium status consistency
      if (squad.isPremium !== subscription?.isActive()) {
        issues.push('Premium status mismatch');
      }
      
      // Check powerups consistency
      const squadPowerups = squad.activePowerups || [];
      const subPowerups = subscription?.activePowerups?.map(p => p.type) || [];
      
      if (JSON.stringify(squadPowerups.sort()) !== JSON.stringify(subPowerups.sort())) {
        issues.push('Powerups mismatch');
      }
      
      // Check expiry consistency
      if (squad.premiumExpiresAt?.getTime() !== subscription?.currentPeriodEnd?.getTime()) {
        issues.push('Expiry date mismatch');
      }
      
      if (issues.length > 0) {
        logger.warn('Transaction consistency issues found', {
          squadId,
          issues
        });
        
        return { consistent: false, issues };
      }
      
      return { consistent: true };
    } catch (error) {
      logger.error('Consistency check failed', { 
        error: error.message, 
        squadId 
      });
      return { consistent: false, error: error.message };
    }
  }
}

export default SquadTransactionManager;