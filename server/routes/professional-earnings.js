import express from 'express';
import { body, param, query, validationResult } from 'express-validator';
import ProfessionalEarningsService from '../services/professionalEarningsService.js';
import { verifyAuth } from '../middleware/auth.js';
import { requireTier } from '../middleware/apiKeyAuth.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for earnings endpoints
const earningsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many earnings requests, please try again later.'
});

const payoutLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 payout requests per hour
  message: 'Too many payout requests, please try again later.'
});

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

/**
 * GET /dashboard
 * Get comprehensive earnings dashboard data
 */
router.get('/dashboard', 
  verifyAuth,
  earningsLimiter,
  [
    query('timeframe')
      .optional()
      .isIn(['week', 'month', 'quarter', 'year', 'all'])
      .withMessage('Invalid timeframe')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { timeframe = 'month' } = req.query;
      const userId = req.user.id;

      const result = await ProfessionalEarningsService.getEarningsDashboard(userId, timeframe);
      
      if (!result.success) {
        return res.status(500).json(result);
      }

      res.json(result);
    } catch (error) {
      console.error('Dashboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load dashboard data'
      });
    }
  }
);

/**
 * GET /early-adopter/status
 * Check early adopter status for current user
 */
router.get('/early-adopter/status',
  verifyAuth,
  earningsLimiter,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const status = await ProfessionalEarningsService.checkEarlyAdopterStatus(userId);
      
      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      console.error('Early adopter status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to check early adopter status'
      });
    }
  }
);

/**
 * POST /early-adopter/register
 * Register for early adopter program
 */
router.post('/early-adopter/register',
  verifyAuth,
  requireTier('certified'), // Only certified professionals can register
  rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: 1, // 1 registration attempt per day
    message: 'Registration attempt limit reached for today.'
  }),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const result = await ProfessionalEarningsService.registerEarlyAdopter(userId);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      console.error('Early adopter registration error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to register for early adopter program'
      });
    }
  }
);

/**
 * GET /transactions
 * Get transaction history with pagination
 */
router.get('/transactions',
  verifyAuth,
  earningsLimiter,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .toInt()
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt()
      .withMessage('Limit must be between 1 and 100'),
    query('status')
      .optional()
      .isIn(['pending', 'completed', 'cancelled', 'refunded'])
      .withMessage('Invalid status'),
    query('type')
      .optional()
      .isIn([
        'estate_plan_fee',
        'monitoring_retainer', 
        'amendment_fee',
        'beneficiary_support_fee',
        'certification_fee',
        'white_label_fee',
        'execution_fee',
        'workshop_fee'
      ])
      .withMessage('Invalid transaction type'),
    query('start_date')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('Invalid start date'),
    query('end_date')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('Invalid end date')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { 
        page = 1, 
        limit = 20, 
        status, 
        type,
        start_date,
        end_date 
      } = req.query;

      // Build query filters
      const filters = { professional_id: userId };
      if (status) filters.status = status;
      if (type) filters.transaction_type = type;
      if (start_date || end_date) {
        filters.processed_date = {};
        if (start_date) filters.processed_date.$gte = start_date;
        if (end_date) filters.processed_date.$lte = end_date;
      }

      const { RevenueTransaction } = await import('../models/ProfessionalEarnings.js');
      
      const skip = (page - 1) * limit;
      const transactions = await RevenueTransaction
        .find(filters)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('client_id', 'profile.firstName profile.lastName email')
        .lean();

      const total = await RevenueTransaction.countDocuments(filters);

      res.json({
        success: true,
        data: {
          transactions,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Transactions error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load transactions'
      });
    }
  }
);

/**
 * POST /transactions
 * Record a new revenue transaction
 */
router.post('/transactions',
  verifyAuth,
  requireTier('certified'),
  rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 transactions per minute
    message: 'Transaction creation rate limit exceeded.'
  }),
  [
    body('client_id')
      .optional()
      .isMongoId()
      .withMessage('Invalid client ID'),
    body('client_name')
      .notEmpty()
      .isLength({ min: 1, max: 100 })
      .withMessage('Client name is required and must be under 100 characters'),
    body('transaction_type')
      .isIn([
        'estate_plan_fee',
        'monitoring_retainer',
        'amendment_fee', 
        'beneficiary_support_fee',
        'certification_fee',
        'white_label_fee',
        'execution_fee',
        'workshop_fee'
      ])
      .withMessage('Invalid transaction type'),
    body('total_amount')
      .isFloat({ min: 0.01 })
      .withMessage('Total amount must be a positive number'),
    body('metadata')
      .optional()
      .isObject()
      .withMessage('Metadata must be an object')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const transactionData = {
        userId,
        ...req.body
      };

      const result = await ProfessionalEarningsService.recordTransaction(transactionData);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      console.error('Record transaction error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to record transaction'
      });
    }
  }
);

/**
 * PUT /transactions/:id/complete
 * Complete a pending transaction
 */
router.put('/transactions/:id/complete',
  verifyAuth,
  requireTier('certified'),
  [
    param('id')
      .isMongoId()
      .withMessage('Invalid transaction ID')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;
      const result = await ProfessionalEarningsService.completeTransaction(id);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (error) {
      console.error('Complete transaction error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete transaction'
      });
    }
  }
);

/**
 * GET /tier
 * Get current tier information and progress
 */
router.get('/tier',
  verifyAuth,
  earningsLimiter,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { ProfessionalTier } = await import('../models/ProfessionalEarnings.js');
      
      let tier = await ProfessionalTier.findOne({ userId });
      
      if (!tier) {
        tier = await ProfessionalEarningsService.initializeProfessionalTier(userId);
      }

      res.json({
        success: true,
        data: {
          current_tier: tier.current_tier,
          total_lifetime_earnings: tier.total_lifetime_earnings,
          next_tier_progress: tier.next_tier_progress,
          tier_history: tier.tier_history,
          tier_thresholds: {
            Bronze: 0,
            Silver: 25000,
            Gold: 50000,
            Platinum: 100000
          }
        }
      });
    } catch (error) {
      console.error('Tier info error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load tier information'
      });
    }
  }
);

/**
 * GET /payouts
 * Get payout history
 */
router.get('/payouts',
  verifyAuth,
  earningsLimiter,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .toInt(),
    query('status')
      .optional()
      .isIn(['requested', 'processing', 'completed', 'failed', 'cancelled'])
  ],
  validateRequest,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, status } = req.query;

      const { Payout } = await import('../models/ProfessionalEarnings.js');
      
      const filters = { professional_id: userId };
      if (status) filters.status = status;

      const skip = (page - 1) * limit;
      const payouts = await Payout
        .find(filters)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await Payout.countDocuments(filters);

      res.json({
        success: true,
        data: {
          payouts,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Payouts error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load payouts'
      });
    }
  }
);

/**
 * POST /payouts/request
 * Request a payout
 */
router.post('/payouts/request',
  verifyAuth,
  requireTier('certified'),
  payoutLimiter,
  [
    body('amount')
      .isFloat({ min: 50 }) // Minimum $50 payout
      .withMessage('Minimum payout amount is $50'),
    body('payment_method')
      .isIn(['bank_transfer', 'paypal', 'stripe_connect', 'crypto'])
      .withMessage('Invalid payment method'),
    body('payout_details')
      .isObject()
      .withMessage('Payout details are required'),
    body('processing_fee')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Processing fee must be positive')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { amount, payment_method, payout_details, processing_fee = 0 } = req.body;

      // Validate payment details based on method
      const isValidDetails = validatePaymentDetails(payment_method, payout_details);
      if (!isValidDetails.valid) {
        return res.status(400).json({
          success: false,
          error: isValidDetails.error
        });
      }

      const paymentDetails = {
        method: payment_method,
        ...payout_details,
        processing_fee
      };

      const result = await ProfessionalEarningsService.requestPayout(
        userId, 
        amount, 
        paymentDetails
      );
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      console.error('Payout request error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to request payout'
      });
    }
  }
);

/**
 * GET /balance
 * Get available balance for payouts
 */
router.get('/balance',
  verifyAuth,
  earningsLimiter,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const balance = await ProfessionalEarningsService.getAvailableBalance(userId);
      
      res.json({
        success: true,
        data: {
          available_balance: balance,
          currency: 'USD'
        }
      });
    } catch (error) {
      console.error('Balance error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get balance'
      });
    }
  }
);

/**
 * GET /projections
 * Get earnings projections
 */
router.get('/projections',
  verifyAuth,
  earningsLimiter,
  async (req, res) => {
    try {
      const userId = req.user.id;
      
      // Get current earnings data
      const { RevenueTransaction } = await import('../models/ProfessionalEarnings.js');
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const currentEarnings = await RevenueTransaction.calculateEarnings(
        userId, startOfMonth, now
      );
      
      // Get early adopter status
      const earlyAdopterStatus = await ProfessionalEarningsService.checkEarlyAdopterStatus(userId);
      
      // Calculate projections
      const projections = await ProfessionalEarningsService.calculateProjections(
        userId, currentEarnings, earlyAdopterStatus
      );

      res.json({
        success: true,
        data: projections
      });
    } catch (error) {
      console.error('Projections error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to calculate projections'
      });
    }
  }
);

/**
 * GET /reports/export
 * Export earnings report
 */
router.get('/reports/export',
  verifyAuth,
  rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 exports per hour
    message: 'Export limit exceeded.'
  }),
  [
    query('format')
      .optional()
      .isIn(['csv', 'pdf', 'json'])
      .withMessage('Invalid format'),
    query('start_date')
      .optional()
      .isISO8601()
      .toDate(),
    query('end_date')
      .optional()
      .isISO8601()
      .toDate()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { format = 'csv', start_date, end_date } = req.query;

      // For now, return a simple JSON export
      // TODO: Implement actual CSV/PDF generation
      const filters = { professional_id: userId };
      if (start_date || end_date) {
        filters.processed_date = {};
        if (start_date) filters.processed_date.$gte = start_date;
        if (end_date) filters.processed_date.$lte = end_date;
      }

      const { RevenueTransaction } = await import('../models/ProfessionalEarnings.js');
      const transactions = await RevenueTransaction
        .find(filters)
        .sort({ processed_date: -1 })
        .populate('client_id', 'profile.firstName profile.lastName email')
        .lean();

      if (format === 'json') {
        res.json({
          success: true,
          data: {
            report_generated: new Date(),
            period: { start_date, end_date },
            transactions,
            summary: {
              total_transactions: transactions.length,
              total_revenue: transactions.reduce((sum, t) => sum + t.total_amount, 0),
              total_professional_share: transactions.reduce((sum, t) => sum + t.professional_share_amount, 0),
              total_early_adopter_bonus: transactions.reduce((sum, t) => sum + t.early_adopter_bonus, 0)
            }
          }
        });
      } else {
        // TODO: Implement CSV/PDF export
        res.status(501).json({
          success: false,
          error: 'CSV and PDF export not yet implemented'
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export report'
      });
    }
  }
);

// Helper function to validate payment details
function validatePaymentDetails(method, details) {
  switch (method) {
    case 'bank_transfer':
      if (!details.account_number || !details.routing_number || !details.account_holder) {
        return { valid: false, error: 'Bank transfer requires account number, routing number, and account holder name' };
      }
      break;
    case 'paypal':
      if (!details.paypal_email || !/\S+@\S+\.\S+/.test(details.paypal_email)) {
        return { valid: false, error: 'PayPal requires a valid email address' };
      }
      break;
    case 'crypto':
      if (!details.crypto_address || !details.crypto_currency) {
        return { valid: false, error: 'Crypto payout requires address and currency' };
      }
      break;
    default:
      return { valid: false, error: 'Unsupported payment method' };
  }
  return { valid: true };
}

export default router;