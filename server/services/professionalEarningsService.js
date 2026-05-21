import mongoose from 'mongoose';
import { createLogger } from '../utils/logger.js';
import { 
  EarlyAdopter, 
  RevenueTransaction, 
  ProfessionalTier, 
  Payout, 
  PerformanceMetrics 
} from '../models/ProfessionalEarnings.js';

const logger = createLogger('ProfessionalEarningsService');

class ProfessionalEarningsService {
  
  /**
   * Register a new early adopter (first 100 only)
   */
  static async registerEarlyAdopter(userId) {
    try {
      // Check if already registered
      const existing = await EarlyAdopter.findOne({ userId });
      if (existing) {
        return { success: false, error: 'Already registered as early adopter' };
      }

      // Check if program is full
      const adopterCount = await EarlyAdopter.countDocuments({ is_active: true });
      if (adopterCount >= 100) {
        return { success: false, error: 'Early adopter program is full' };
      }

      // Get next adopter number
      const adopter_number = await EarlyAdopter.getNextAdopterNumber();
      
      // Create early adopter record
      const earlyAdopter = new EarlyAdopter({
        userId,
        adopter_number,
        bonus_start_date: new Date(),
        is_active: true
      });

      await earlyAdopter.save();

      // Create initial professional tier record
      await this.initializeProfessionalTier(userId);

      return { 
        success: true, 
        adopter: earlyAdopter,
        message: `Registered as early adopter #${adopter_number}` 
      };
    } catch (error) {
      logger.error('Failed to register early adopter', { 
        userId, 
        error: error.message, 
        stack: error.stack 
      });
      
      // Handle specific error types
      if (error.code === 11000) {
        return { success: false, error: 'Registration conflict - please try again' };
      }
      if (error.name === 'ValidationError') {
        return { success: false, error: 'Invalid registration data' };
      }
      if (error.name === 'MongooseError' || error.name === 'MongoError') {
        return { success: false, error: 'Database service temporarily unavailable' };
      }
      
      return { success: false, error: 'Registration failed - please contact support' };
    }
  }

  /**
   * Check if user is eligible for early adopter bonus
   */
  static async checkEarlyAdopterStatus(userId) {
    try {
      const adopter = await EarlyAdopter.findOne({ userId, is_active: true });
      if (!adopter) {
        return { isEarlyAdopter: false };
      }

      const now = new Date();
      const isActive = now < adopter.bonus_end_date;
      const remainingMonths = isActive ? 
        (adopter.bonus_end_date - now) / (1000 * 60 * 60 * 24 * 30.44) : 0;

      return {
        isEarlyAdopter: true,
        isActive,
        adopter_number: adopter.adopter_number,
        bonus_start_date: adopter.bonus_start_date,
        bonus_end_date: adopter.bonus_end_date,
        remaining_months: Math.max(remainingMonths, 0),
        total_bonus_earned: adopter.total_bonus_earned
      };
    } catch (error) {
      console.error('Error checking early adopter status:', error);
      return { isEarlyAdopter: false, error: error.message };
    }
  }

  /**
   * Initialize professional tier record
   */
  static async initializeProfessionalTier(userId) {
    try {
      const existing = await ProfessionalTier.findOne({ userId });
      if (existing) return existing;

      const tier = new ProfessionalTier({
        userId,
        current_tier: 'Bronze',
        total_lifetime_earnings: 0,
        tier_history: [{
          tier: 'Bronze',
          achieved_date: new Date(),
          earnings_at_achievement: 0
        }]
      });

      await tier.save();
      return tier;
    } catch (error) {
      console.error('Error initializing professional tier:', error);
      throw error;
    }
  }

  /**
   * Calculate revenue shares based on tier and early adopter status
   */
  static async calculateRevenueSplit(userId, totalAmount, transactionType) {
    try {
      // Get professional tier
      const tier = await ProfessionalTier.findOne({ userId });
      if (!tier) {
        throw new Error('Professional tier not found');
      }

      // Check early adopter status
      const earlyAdopterStatus = await this.checkEarlyAdopterStatus(userId);

      let professionalSharePercentage;
      let heirSharePercentage;
      let earlyAdopterBonus = 0;

      // If early adopter and bonus is active, give 100%
      if (earlyAdopterStatus.isEarlyAdopter && earlyAdopterStatus.isActive) {
        professionalSharePercentage = 100;
        heirSharePercentage = 0;
        
        // Calculate what they would have earned at standard rate
        const standardRate = this.getStandardShareRate(tier.current_tier, transactionType);
        const standardAmount = totalAmount * (standardRate / 100);
        earlyAdopterBonus = totalAmount - standardAmount;
      } else {
        // Standard revenue split based on tier and transaction type
        professionalSharePercentage = this.getStandardShareRate(tier.current_tier, transactionType);
        heirSharePercentage = 100 - professionalSharePercentage;
      }

      const professionalShare = totalAmount * (professionalSharePercentage / 100);
      const heirShare = totalAmount * (heirSharePercentage / 100);

      return {
        total_amount: totalAmount,
        professional_share_amount: professionalShare,
        heir_share_amount: heirShare,
        professional_share_percentage: professionalSharePercentage,
        heir_share_percentage: heirSharePercentage,
        early_adopter_bonus: earlyAdopterBonus,
        tier_at_transaction: tier.current_tier
      };
    } catch (error) {
      console.error('Error calculating revenue split:', error);
      throw error;
    }
  }

  /**
   * Get standard share rates based on tier and transaction type
   */
  static getStandardShareRate(tier, transactionType) {
    const tierRates = {
      'Bronze': {
        estate_plan_fee: 60,
        monitoring_retainer: 40,
        amendment_fee: 65,
        beneficiary_support_fee: 70,
        certification_fee: 0, // HEIR keeps certification fees
        white_label_fee: 50,
        execution_fee: 20, // Lower share for execution fees
        workshop_fee: 75
      },
      'Silver': {
        estate_plan_fee: 65,
        monitoring_retainer: 45,
        amendment_fee: 70,
        beneficiary_support_fee: 75,
        certification_fee: 0,
        white_label_fee: 55,
        execution_fee: 25,
        workshop_fee: 80
      },
      'Gold': {
        estate_plan_fee: 70,
        monitoring_retainer: 50,
        amendment_fee: 75,
        beneficiary_support_fee: 80,
        certification_fee: 0,
        white_label_fee: 60,
        execution_fee: 30,
        workshop_fee: 85
      },
      'Platinum': {
        estate_plan_fee: 75,
        monitoring_retainer: 60,
        amendment_fee: 80,
        beneficiary_support_fee: 85,
        certification_fee: 0,
        white_label_fee: 70,
        execution_fee: 35,
        workshop_fee: 90
      }
    };

    return tierRates[tier]?.[transactionType] || 60; // Default to 60%
  }

  /**
   * Record a new revenue transaction
   */
  static async recordTransaction(data) {
    try {
      const { userId, clientId, clientName, transactionType, totalAmount, metadata = {} } = data;

      // Calculate revenue split
      const splitData = await this.calculateRevenueSplit(userId, totalAmount, transactionType);

      // Create transaction record
      const transaction = new RevenueTransaction({
        professional_id: userId,
        client_id: clientId,
        client_name: clientName,
        transaction_type: transactionType,
        ...splitData,
        metadata,
        status: 'pending'
      });

      await transaction.save();

      // Update early adopter bonus tracking if applicable
      if (splitData.early_adopter_bonus > 0) {
        await EarlyAdopter.findOneAndUpdate(
          { userId },
          { $inc: { total_bonus_earned: splitData.early_adopter_bonus } }
        );
      }

      return { success: true, transaction };
    } catch (error) {
      console.error('Error recording transaction:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Complete a transaction and update tier progress
   */
  static async completeTransaction(transactionId) {
    try {
      const transaction = await RevenueTransaction.findById(transactionId);
      if (!transaction) {
        throw new Error('Transaction not found');
      }

      if (transaction.status === 'completed') {
        return { success: false, error: 'Transaction already completed' };
      }

      // Mark as completed
      transaction.status = 'completed';
      transaction.processed_date = new Date();
      await transaction.save();

      // Update tier progress
      await ProfessionalTier.updateTierProgress(
        transaction.professional_id, 
        transaction.professional_share_amount
      );

      // Update performance metrics
      await this.updatePerformanceMetrics(transaction.professional_id, transaction);

      return { success: true, transaction };
    } catch (error) {
      console.error('Error completing transaction:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get earnings dashboard data
   */
  static async getEarningsDashboard(userId, timeframe = 'month') {
    try {
      // Date range for timeframe
      const now = new Date();
      let startDate;
      
      switch (timeframe) {
        case 'week':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'quarter':
          startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(0); // All time
      }

      // Get early adopter status
      const earlyAdopterStatus = await this.checkEarlyAdopterStatus(userId);

      // Get current period earnings
      const currentEarnings = await RevenueTransaction.calculateEarnings(userId, startDate, now);

      // Get previous period for comparison
      const periodDuration = now - startDate;
      const previousStartDate = new Date(startDate.getTime() - periodDuration);
      const previousEarnings = await RevenueTransaction.calculateEarnings(
        userId, previousStartDate, startDate
      );

      // Calculate change percentage
      const change = previousEarnings.professional_share > 0 
        ? ((currentEarnings.professional_share - previousEarnings.professional_share) / previousEarnings.professional_share) * 100
        : 0;

      // Get pending payouts
      const pendingPayouts = await Payout.aggregate([
        { $match: { professional_id: mongoose.Types.ObjectId(userId), status: { $in: ['requested', 'processing'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      // Get tier information
      const tier = await ProfessionalTier.findOne({ userId });

      // Get recent transactions
      const recentTransactions = await RevenueTransaction.find({
        professional_id: userId
      })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('client_id', 'profile.firstName profile.lastName');

      // Get client metrics
      const clientMetrics = await this.getClientMetrics(userId, startDate, now);

      // Calculate projections
      const projections = await this.calculateProjections(userId, currentEarnings, earlyAdopterStatus);

      return {
        success: true,
        data: {
          early_adopter: earlyAdopterStatus,
          earnings: {
            current: currentEarnings.professional_share,
            previous: previousEarnings.professional_share,
            change: Math.round(change * 100) / 100,
            pending: pendingPayouts[0]?.total || 0,
            total_lifetime: tier?.total_lifetime_earnings || 0
          },
          tier: {
            current: tier?.current_tier || 'Bronze',
            progress: tier?.next_tier_progress || 0,
            total_earnings: tier?.total_lifetime_earnings || 0
          },
          clients: clientMetrics,
          recent_transactions: recentTransactions,
          projections
        }
      };
    } catch (error) {
      console.error('Error getting earnings dashboard:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get client metrics for a professional
   */
  static async getClientMetrics(userId, startDate, endDate) {
    try {
      const pipeline = [
        {
          $match: {
            professional_id: mongoose.Types.ObjectId(userId),
            processed_date: { $gte: startDate, $lte: endDate },
            status: 'completed'
          }
        },
        {
          $group: {
            _id: '$client_id',
            client_name: { $first: '$client_name' },
            transaction_count: { $sum: 1 },
            total_revenue: { $sum: '$total_amount' }
          }
        }
      ];

      const clientData = await RevenueTransaction.aggregate(pipeline);
      
      // Get total client count (all time)
      const totalClients = await RevenueTransaction.distinct('client_id', {
        professional_id: userId,
        status: 'completed'
      });

      return {
        active: clientData.length,
        total: totalClients.length,
        new: clientData.length, // Simplified - should track actual new clients
        average_value: clientData.length > 0 
          ? clientData.reduce((sum, client) => sum + client.total_revenue, 0) / clientData.length
          : 0
      };
    } catch (error) {
      console.error('Error getting client metrics:', error);
      return { active: 0, total: 0, new: 0, average_value: 0 };
    }
  }

  /**
   * Calculate earnings projections
   */
  static async calculateProjections(userId, currentEarnings, earlyAdopterStatus) {
    try {
      // Get last 3 months average
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      
      const historicalEarnings = await RevenueTransaction.calculateEarnings(
        userId, threeMonthsAgo, new Date()
      );
      
      const monthlyAverage = historicalEarnings.professional_share / 3;

      let projections = {
        monthly_average: monthlyAverage,
        yearly_projection: monthlyAverage * 12,
        bonus_earnings_remaining: 0,
        post_bonus_monthly: monthlyAverage,
        bonus_value: 0
      };

      // If early adopter, calculate bonus projections
      if (earlyAdopterStatus.isEarlyAdopter && earlyAdopterStatus.isActive) {
        const remainingMonths = earlyAdopterStatus.remaining_months;
        const bonusEarnings = monthlyAverage * remainingMonths;
        
        // Estimate post-bonus earnings (assuming 70% average)
        const postBonusMonthly = monthlyAverage * 0.7;
        const postBonusEarnings = postBonusMonthly * (12 - remainingMonths);
        
        projections.bonus_earnings_remaining = bonusEarnings;
        projections.post_bonus_monthly = postBonusMonthly;
        projections.yearly_projection = bonusEarnings + postBonusEarnings;
        projections.bonus_value = bonusEarnings - (postBonusMonthly * remainingMonths);
      }

      return projections;
    } catch (error) {
      console.error('Error calculating projections:', error);
      return {
        monthly_average: 0,
        yearly_projection: 0,
        bonus_earnings_remaining: 0,
        post_bonus_monthly: 0,
        bonus_value: 0
      };
    }
  }

  /**
   * Request a payout
   */
  static async requestPayout(userId, amount, paymentDetails) {
    try {
      // Validate available balance
      const availableBalance = await this.getAvailableBalance(userId);
      if (amount > availableBalance) {
        return { success: false, error: 'Insufficient balance' };
      }

      // Create payout request
      const payout = new Payout({
        professional_id: userId,
        amount,
        payment_method: paymentDetails.method,
        payout_details: paymentDetails,
        net_amount: amount - (paymentDetails.processing_fee || 0),
        status: 'requested'
      });

      await payout.save();

      // TODO: Integrate with actual payment processor
      // For now, mark as processing
      payout.status = 'processing';
      await payout.save();

      return { success: true, payout };
    } catch (error) {
      console.error('Error requesting payout:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get available balance for payouts
   */
  static async getAvailableBalance(userId) {
    try {
      const completedEarnings = await RevenueTransaction.aggregate([
        {
          $match: {
            professional_id: mongoose.Types.ObjectId(userId),
            status: 'completed'
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$professional_share_amount' }
          }
        }
      ]);

      const processedPayouts = await Payout.aggregate([
        {
          $match: {
            professional_id: mongoose.Types.ObjectId(userId),
            status: { $in: ['completed', 'processing', 'requested'] }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' }
          }
        }
      ]);

      const totalEarnings = completedEarnings[0]?.total || 0;
      const totalPayouts = processedPayouts[0]?.total || 0;

      return Math.max(totalEarnings - totalPayouts, 0);
    } catch (error) {
      console.error('Error getting available balance:', error);
      return 0;
    }
  }

  /**
   * Update performance metrics
   */
  static async updatePerformanceMetrics(userId, transaction) {
    try {
      const now = new Date();
      const periodDate = new Date(now.getFullYear(), now.getMonth(), 1);

      await PerformanceMetrics.findOneAndUpdate(
        { 
          professional_id: userId, 
          period: 'monthly', 
          period_date: periodDate 
        },
        {
          $inc: {
            'metrics.total_earnings': transaction.professional_share_amount,
            'metrics.transaction_count': 1
          },
          $setOnInsert: {
            professional_id: userId,
            period: 'monthly',
            period_date: periodDate
          }
        },
        { upsert: true }
      );
    } catch (error) {
      console.error('Error updating performance metrics:', error);
    }
  }
}

export default ProfessionalEarningsService;