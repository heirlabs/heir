import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';
import { logAudit } from '../middleware/auditLogger.js';
import ProfessionalProfile from '../models/ProfessionalProfile.js';
import Commission from '../models/Commission.js';
import VipCertification from '../models/VipCertification.js';
import AdvisorProfile from '../models/AdvisorProfile.js';
import User from '../models/User.js';
import ClientRelationship from '../models/ClientRelationship.js';
import Lead from '../models/Lead.js';
import { generalLimiter } from '../middleware/rateLimiter.js';
import Stripe from 'stripe';
import * as StripeConnect from '../services/stripeConnect.js';

const router = express.Router();
const logger = createLogger('Professional');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Middleware: Verify user has professional access
 */
async function requireProfessional(req, res, next) {
  try {
    const profile = await ProfessionalProfile.findOne({ userId: req.user._id });
    if (!profile || !profile.status.isActive) {
      return res.status(403).json({ error: 'Professional access required' });
    }
    req.professionalProfile = profile;
    next();
  } catch (error) {
    logger.error('Professional verification failed', { error: error.message });
    res.status(500).json({ error: 'Failed to verify professional status' });
  }
}

// ============================================
// Dashboard & Profile
// ============================================

/**
 * GET /api/professional/dashboard
 * Get professional dashboard data
 */
router.get('/dashboard', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const { timeframe = 'month' } = req.query;
    const profile = req.professionalProfile;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (timeframe) {
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }
    
    // Get earnings data
    const earnings = await Commission.getEarningsSummary(
      profile._id,
      startDate,
      new Date()
    );
    
    // Get previous period earnings for comparison
    const previousStartDate = new Date(startDate);
    previousStartDate.setMonth(previousStartDate.getMonth() - 1);
    const previousEarnings = await Commission.getEarningsSummary(
      profile._id,
      previousStartDate,
      startDate
    );
    
    // Calculate change percentage
    const earningsChange = previousEarnings.totalNet > 0
      ? ((earnings.totalNet - previousEarnings.totalNet) / previousEarnings.totalNet) * 100
      : 0;
    
    // Get pending commissions
    const pendingCommissions = await Commission.find({
      professionalId: profile._id,
      status: { $in: ['pending', 'approved'] }
    }).select('financial.netAmount scheduledPayoutDate');
    
    const pendingAmount = pendingCommissions.reduce(
      (sum, c) => sum + c.financial.netAmount,
      0
    );
    
    // Get next payout date
    const nextPayout = pendingCommissions
      .filter(c => c.scheduledPayoutDate)
      .sort((a, b) => a.scheduledPayoutDate - b.scheduledPayoutDate)[0];
    
    // Get VIP certification status
    const vipCert = await VipCertification.findOne({ userId: req.user._id });
    
    // Update metrics if they're outdated (older than 1 hour)
    const metricsAge = Date.now() - new Date(profile.status.lastActive || 0).getTime();
    const oneHour = 60 * 60 * 1000;
    if (metricsAge > oneHour) {
      await profile.updateMetrics();
      // Refresh profile after metrics update
      await profile.populate('advisorProfileId');
    }
    
    // Get recent activity
    const recentActivity = await getRecentActivity(profile._id, 10);
    
    // Get achievements progress
    const achievementProgress = calculateAchievementProgress(profile);
    
    // Build response
    const dashboardData = {
      professional: {
        name: `${profile.professionalInfo.firstName} ${profile.professionalInfo.lastName}`,
        title: profile.professionalInfo.title,
        level: profile.metrics.level,
        certification: vipCert ? {
          status: vipCert.status,
          expiresAt: vipCert.expiresAt,
          completedModules: vipCert.training.modules.filter(m => m.completedAt).length,
          totalModules: vipCert.training.modules.length,
          examScore: vipCert.exam.score
        } : null,
        profileCompleteness: calculateProfileCompleteness(profile),
        rating: profile.metrics.rating,
        totalReviews: profile.metrics.reviewCount
      },
      earnings: {
        current: earnings.totalNet,
        previous: previousEarnings.totalNet,
        change: earningsChange,
        pending: pendingAmount,
        nextPayout: nextPayout?.scheduledPayoutDate,
        commissionRate: profile.financial.customCommissionRate || profile.financial.commissionRate,
        bonusEarned: earnings.totalBonus
      },
      clients: {
        active: profile.metrics.activeClients,
        new: await countNewClients(profile._id, startDate),
        completed: profile.metrics.completedClients,
        satisfaction: profile.metrics.clientSatisfaction,
        pendingLeads: await countPendingLeads(profile._id),
        conversion: calculateConversionRate(profile)
      },
      performance: {
        documentsGenerated: profile.metrics.documentsGenerated,
        contractsDeployed: profile.metrics.contractsDeployed,
        copilotSessions: profile.metrics.copilotSessions,
        averageResponseTime: profile.metrics.averageResponseTime 
          ? `${profile.metrics.averageResponseTime} hours` : 'N/A',
        tasksCompleted: await countCompletedTasks(profile._id, startDate),
        upcomingAppointments: await countUpcomingAppointments(profile._id)
      },
      achievements: {
        recent: profile.achievements.slice(-2).map(a => ({
          id: a._id,
          name: a.name,
          icon: a.icon,
          date: a.earnedAt
        })),
        progress: achievementProgress
      },
      activity: {
        recent: recentActivity
      }
    };
    
    res.json(dashboardData);
  } catch (error) {
    logger.error('Failed to load dashboard', { error: error.message });
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

/**
 * GET /api/professional/profile
 * Get professional profile
 */
router.get('/profile', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = await ProfessionalProfile.findOne({ userId: req.user._id })
      .populate('userId', 'email')
      .populate('advisorProfileId');
    
    res.json({ profile });
  } catch (error) {
    logger.error('Failed to get profile', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
});

/**
 * POST /api/professional/metrics/update
 * Manually update professional metrics
 */
router.post('/metrics/update', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = req.professionalProfile;
    const updatedMetrics = await profile.updateMetrics();
    
    // Log the update
    await logAudit({
      entityType: 'professional',
      entityId: profile._id.toString(),
      action: 'metrics_update',
      metadata: { metrics: updatedMetrics },
      severity: 'low'
    }, req);
    
    res.json({ 
      success: true, 
      metrics: updatedMetrics,
      message: 'Metrics updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update metrics', { error: error.message });
    res.status(500).json({ error: 'Failed to update metrics' });
  }
});

/**
 * PUT /api/professional/profile
 * Update professional profile
 */
router.put('/profile', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const updates = req.body;
    const profile = req.professionalProfile;
    
    // Validate and sanitize updates
    const allowedUpdates = [
      'professionalInfo',
      'services',
      'businessSettings',
      'contact',
      'publicProfile',
      'marketing'
    ];
    
    const filteredUpdates = {};
    for (const key of allowedUpdates) {
      if (updates[key]) {
        filteredUpdates[key] = updates[key];
      }
    }
    
    // Update profile
    Object.assign(profile, filteredUpdates);
    
    // Generate slug if needed
    if (!profile.publicProfile.slug && profile.publicProfile.isPublic) {
      profile.generateSlug();
    }
    
    await profile.save();
    
    // Log the update
    await logAudit({
      entityType: 'professional',
      entityId: profile._id.toString(),
      action: 'profile_update',
      metadata: { updatedFields: Object.keys(filteredUpdates) },
      severity: 'low'
    }, req);
    
    res.json({ success: true, profile });
  } catch (error) {
    logger.error('Failed to update profile', { error: error.message });
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ============================================
// Onboarding
// ============================================

/**
 * POST /api/professional/onboarding/start
 * Start professional onboarding
 */
router.post('/onboarding/start', verifyAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Check if already has professional profile
    const existingProfile = await ProfessionalProfile.findOne({ userId });
    if (existingProfile) {
      return res.json({ 
        alreadyOnboarded: true,
        profileId: existingProfile._id 
      });
    }
    
    // Check if has advisor profile (required)
    const advisorProfile = await AdvisorProfile.findOne({ userId });
    if (!advisorProfile) {
      // Create basic advisor profile
      const newAdvisor = new AdvisorProfile({
        userId,
        verificationStatus: 'pending'
      });
      await newAdvisor.save();
    }
    
    res.json({ 
      success: true,
      message: 'Ready to start onboarding'
    });
  } catch (error) {
    logger.error('Failed to start onboarding', { error: error.message });
    res.status(500).json({ error: 'Failed to start onboarding' });
  }
});

/**
 * POST /api/professional/onboarding/complete
 * Complete professional onboarding
 */
router.post('/onboarding/complete', verifyAuth, async (req, res) => {
  try {
    const data = req.body;
    const userId = req.user._id;
    
    // Get or create advisor profile
    let advisorProfile = await AdvisorProfile.findOne({ userId });
    if (!advisorProfile) {
      advisorProfile = new AdvisorProfile({
        userId,
        title: data.title,
        firm: data.firm,
        bio: data.bio,
        specialties: data.specializations,
        yearsExperience: data.yearsExperience,
        languages: data.languages,
        verificationStatus: 'pending'
      });
      await advisorProfile.save();
    }
    
    // Create professional profile
    const professionalProfile = new ProfessionalProfile({
      userId,
      advisorProfileId: advisorProfile._id,
      professionalInfo: {
        firstName: data.firstName,
        lastName: data.lastName,
        title: data.title,
        firm: data.firm,
        bio: data.bio,
        yearsExperience: data.yearsExperience,
        profilePhoto: data.profilePhoto
      },
      credentials: {
        professionalType: data.professionalType,
        licenses: [{
          type: data.professionalType,
          number: data.licenseNumber,
          state: data.licenseState,
          documentUrl: data.licenseFile,
          verificationStatus: 'pending'
        }],
        barNumber: data.barNumber,
        cpaNumber: data.cpaNumber,
        cfpNumber: data.cfpNumber
      },
      services: {
        specializations: data.specializations,
        languages: data.languages || ['English'],
        consultationFee: data.consultationFee
      },
      businessSettings: {
        acceptsLeads: data.acceptsLeads !== false,
        leadRadius: data.leadRadius || 50,
        availability: data.availability || 'full_time'
      },
      contact: {
        email: data.email,
        phone: data.phone,
        website: data.website,
        linkedIn: data.linkedIn,
        address: {
          street: data.address,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode
        }
      },
      financial: {
        taxId: data.taxId,
        preferredPayoutSchedule: data.preferredPayoutSchedule || 'weekly'
      },
      training: {
        onboardingCompleted: true,
        onboardingCompletedAt: new Date()
      }
    });
    
    // Generate referral code and slug
    professionalProfile.generateReferralCode();
    professionalProfile.generateSlug();
    
    await professionalProfile.save();
    
    // Create Stripe Connect account if not exists
    if (!professionalProfile.financial.stripeConnectAccountId && data.taxId) {
      try {
        const account = await stripe.accounts.create({
          type: 'express',
          country: 'US',
          email: data.email,
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true }
          },
          business_type: 'individual',
          individual: {
            first_name: data.firstName,
            last_name: data.lastName,
            email: data.email
          }
        });
        
        professionalProfile.financial.stripeConnectAccountId = account.id;
        await professionalProfile.save();
      } catch (stripeError) {
        logger.error('Stripe Connect creation failed', { error: stripeError.message });
      }
    }
    
    // Log onboarding completion
    await logAudit({
      entityType: 'professional',
      entityId: professionalProfile._id.toString(),
      action: 'onboarding_complete',
      metadata: {
        professionalType: data.professionalType,
        specializations: data.specializations
      },
      severity: 'medium'
    }, req);
    
    res.json({
      success: true,
      profileId: professionalProfile._id,
      referralCode: professionalProfile.referral.referralCode,
      publicSlug: professionalProfile.publicProfile.slug
    });
  } catch (error) {
    logger.error('Failed to complete onboarding', { error: error.message });
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

// ============================================
// Earnings & Commissions
// ============================================

/**
 * GET /api/professional/earnings
 * Get earnings summary and history
 */
router.get('/earnings', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const { startDate, endDate, status, page = 1, limit = 20 } = req.query;
    const profile = req.professionalProfile;
    
    const query = { professionalId: profile._id };
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.earnedAt = {};
      if (startDate) query.earnedAt.$gte = new Date(startDate);
      if (endDate) query.earnedAt.$lte = new Date(endDate);
    }
    
    const commissions = await Commission.find(query)
      .sort({ earnedAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('transaction.clientId', 'email profile');
    
    const total = await Commission.countDocuments(query);
    
    // Get summary
    const summary = await Commission.getEarningsSummary(
      profile._id,
      query.earnedAt?.$gte || new Date(0),
      query.earnedAt?.$lte || new Date()
    );
    
    res.json({
      commissions,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      summary
    });
  } catch (error) {
    logger.error('Failed to get earnings', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve earnings' });
  }
});

/**
 * GET /api/professional/earnings/:id
 * Get specific commission details
 */
router.get('/earnings/:id', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const commission = await Commission.findOne({
      _id: req.params.id,
      professionalId: req.professionalProfile._id
    }).populate('transaction.clientId');
    
    if (!commission) {
      return res.status(404).json({ error: 'Commission not found' });
    }
    
    res.json({ commission });
  } catch (error) {
    logger.error('Failed to get commission', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve commission details' });
  }
});

/**
 * POST /api/professional/earnings/dispute
 * Dispute a commission
 */
router.post('/earnings/dispute', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const { commissionId, reason } = req.body;
    
    if (!commissionId || !reason) {
      return res.status(400).json({ error: 'Commission ID and reason required' });
    }
    
    const commission = await Commission.findOne({
      _id: commissionId,
      professionalId: req.professionalProfile._id
    });
    
    if (!commission) {
      return res.status(404).json({ error: 'Commission not found' });
    }
    
    if (commission.dispute.isDisputed) {
      return res.status(400).json({ error: 'Already disputed' });
    }
    
    commission.dispute = {
      isDisputed: true,
      disputedAt: new Date(),
      disputeReason: reason
    };
    commission.status = 'disputed';
    
    await commission.save();
    
    // Log dispute
    await logAudit({
      entityType: 'commission',
      entityId: commission._id.toString(),
      action: 'commission_dispute',
      metadata: { reason },
      severity: 'medium'
    }, req);
    
    res.json({ success: true, commission });
  } catch (error) {
    logger.error('Failed to dispute commission', { error: error.message });
    res.status(500).json({ error: 'Failed to dispute commission' });
  }
});

// ============================================
// Stripe Connect Management
// ============================================

/**
 * GET /api/professional/stripe/account-status
 * Get Stripe Connect account status
 */
router.get('/stripe/account-status', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = req.professionalProfile;
    
    if (!profile.financial.stripeConnectAccountId) {
      return res.json({ 
        hasAccount: false,
        message: 'No Stripe Connect account found'
      });
    }

    const accountStatus = await StripeConnect.getAccountStatus(profile.financial.stripeConnectAccountId);
    
    res.json({
      hasAccount: true,
      accountId: accountStatus.id,
      charges_enabled: accountStatus.charges_enabled,
      payouts_enabled: accountStatus.payouts_enabled,
      details_submitted: accountStatus.details_submitted,
      requirements: accountStatus.requirements,
      capabilities: accountStatus.capabilities,
      isFullySetup: accountStatus.charges_enabled && accountStatus.payouts_enabled && accountStatus.details_submitted
    });
  } catch (error) {
    logger.error('Failed to get Stripe account status', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve account status' });
  }
});

/**
 * POST /api/professional/stripe/create-account-link
 * Create Stripe Connect onboarding link
 */
router.post('/stripe/create-account-link', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = req.professionalProfile;
    const { refreshUrl, returnUrl } = req.body;
    
    if (!refreshUrl || !returnUrl) {
      return res.status(400).json({ error: 'Refresh URL and return URL are required' });
    }

    // Create Stripe Connect account if it doesn't exist
    if (!profile.financial.stripeConnectAccountId) {
      const user = await User.findById(profile.userId);
      const accountData = {
        firstName: profile.professionalInfo.firstName,
        lastName: profile.professionalInfo.lastName,
        email: user.email,
        phone: profile.contact.phone,
        website: profile.contact.website,
        address: profile.contact.address,
        professionalType: profile.credentials.professionalType
      };

      const account = await StripeConnect.createConnectAccount(accountData, profile.userId);
      profile.financial.stripeConnectAccountId = account.id;
      await profile.save();
    }

    // Create account link for onboarding
    const accountLink = await StripeConnect.createAccountLink(
      profile.financial.stripeConnectAccountId,
      refreshUrl,
      returnUrl
    );

    // Log the link creation
    await logAudit({
      entityType: 'stripe_connect',
      entityId: profile.financial.stripeConnectAccountId,
      action: 'account_link_created',
      metadata: { refreshUrl, returnUrl },
      severity: 'low'
    }, req);

    res.json({
      success: true,
      url: accountLink.url,
      expires_at: accountLink.expires_at
    });
  } catch (error) {
    logger.error('Failed to create account link', { error: error.message });
    res.status(500).json({ error: 'Failed to create account link' });
  }
});

/**
 * GET /api/professional/stripe/balance
 * Get Stripe Connect account balance
 */
router.get('/stripe/balance', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = req.professionalProfile;
    
    if (!profile.financial.stripeConnectAccountId) {
      return res.status(400).json({ error: 'No Stripe Connect account found' });
    }

    const balance = await StripeConnect.getAccountBalance(profile.financial.stripeConnectAccountId);
    
    res.json({
      success: true,
      balance: {
        available: balance.available,
        pending: balance.pending,
        connect_reserved: balance.connect_reserved
      }
    });
  } catch (error) {
    logger.error('Failed to get Stripe balance', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve balance' });
  }
});

/**
 * POST /api/professional/stripe/webhook
 * Handle Stripe Connect webhooks
 */
router.post('/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET;

    if (!endpointSecret) {
      logger.error('Missing Stripe webhook secret');
      return res.status(400).send('Missing webhook secret');
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
      logger.error('Webhook signature verification failed', { error: err.message });
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    await StripeConnect.handleWebhookEvent(event);

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook processing failed', { error: error.message });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ============================================
// Notifications
// ============================================

/**
 * GET /api/professional/notifications
 * Get professional notifications
 */
router.get('/notifications', verifyAuth, requireProfessional, async (req, res) => {
  try {
    const profile = req.professionalProfile;
    const { limit = 20, unreadOnly = false } = req.query;
    
    const weekAgo = new Date(Date.now() - WEEK_MS);
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    // Parallel fetch for better performance
    const [newProspects, recentPayments, upcomingFollowUps] = await Promise.all([
      ClientRelationship.find({
        professionalId: profile._id,
        status: 'prospect',
        createdAt: { $gte: weekAgo }
      }).populate('clientId', 'profile.firstName profile.lastName email'),
      
      Commission.find({
        professionalId: profile._id,
        status: 'paid',
        'payment.paidAt': { $gte: monthAgo }
      }),
      
      ClientRelationship.find({
        professionalId: profile._id,
        'communication.nextScheduledContact': { $gte: new Date(), $lte: tomorrow }
      }).populate('clientId', 'profile.firstName profile.lastName email')
    ]);
    
    const notifications = [
      ...newProspects.map(prospect => ({
        id: `lead_${prospect._id}`,
        type: 'lead',
        title: 'New Lead Assigned',
        message: `You have a new lead: ${getClientDisplayName(prospect.clientId)}`,
        timestamp: prospect.createdAt,
        read: false
      })),
      
      ...recentPayments.map(payment => ({
        id: `payment_${payment._id}`,
        type: 'payment',
        title: 'Payment Processed',
        message: `Your ${payment.transaction.description} payout of $${payment.financial.netAmount.toFixed(2)} has been processed`,
        timestamp: payment.payment.paidAt,
        read: true
      })),
      
      ...upcomingFollowUps.map(followUp => ({
        id: `followup_${followUp._id}`,
        type: 'reminder',
        title: 'Follow-up Reminder',
        message: `Scheduled contact with ${getClientDisplayName(followUp.clientId)} is due`,
        timestamp: followUp.communication.nextScheduledContact,
        read: false
      }))
    ];
    
    const sortedNotifications = notifications
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .filter(n => unreadOnly !== 'true' || !n.read);
    
    res.json({ 
      notifications: sortedNotifications.slice(0, parseInt(limit)),
      total: sortedNotifications.length
    });
  } catch (error) {
    logger.error('Failed to get notifications', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
});

// ============================================
// Helper Functions
// ============================================

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getClientDisplayName(clientId) {
  if (!clientId) return 'Unknown Client';
  const { profile, email } = clientId;
  return profile?.firstName && profile?.lastName 
    ? `${profile.firstName} ${profile.lastName}`
    : email?.split('@')[0] || 'Unknown Client';
}

async function getRecentActivity(professionalId, limit = 10) {
  const weekAgo = new Date(Date.now() - WEEK_MS);
  const activities = [];
  
  try {
    // Parallel fetch for better performance
    const [recentClients, recentCommissions] = await Promise.all([
      ClientRelationship.find({
        professionalId,
        'dates.lastActivity': { $gte: weekAgo }
      })
      .populate('clientId', 'profile.firstName profile.lastName email')
      .sort({ 'dates.lastActivity': -1 })
      .limit(5),
      
      Commission.find({
        professionalId,
        earnedAt: { $gte: weekAgo }
      })
      .sort({ earnedAt: -1 })
      .limit(5)
    ]);
    
    // Process client activities
    activities.push(...recentClients.map(client => ({
      type: 'client',
      action: client.status === 'prospect' ? 'New lead assigned' : 'Client activity updated',
      time: formatTimeAgo(client.dates.lastActivity),
      client: getClientDisplayName(client.clientId),
      timestamp: client.dates.lastActivity
    })));
    
    // Process commission activities
    activities.push(...recentCommissions.map(commission => ({
      type: 'payment',
      action: commission.transaction.type === 'service' ? 'Service commission earned' : 'Bonus earned',
      time: formatTimeAgo(commission.earnedAt),
      amount: commission.financial.netAmount,
      timestamp: commission.earnedAt
    })));
    
    return activities
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit)
      .map(({ timestamp, ...activity }) => activity);
      
  } catch (error) {
    logger.error('Failed to get recent activity', { error: error.message });
    return [];
  }
}

function calculateProfileCompleteness(profile) {
  const fields = [
    profile.professionalInfo.firstName,
    profile.professionalInfo.lastName,
    profile.professionalInfo.title,
    profile.professionalInfo.bio,
    profile.credentials.licenses.length > 0,
    profile.services.specializations.length > 0,
    profile.contact.email,
    profile.contact.phone,
    profile.financial.taxId
  ];
  
  const completed = fields.filter(Boolean).length;
  return Math.round((completed / fields.length) * 100);
}

function calculateAchievementProgress(profile) {
  return [
    {
      name: 'Elite Professional',
      current: Math.min(85, profile.metrics.totalClients),
      target: 100
    },
    {
      name: 'Revenue Master',
      current: Math.min(62, Math.round((profile.metrics.totalRevenue / 100000) * 100)),
      target: 100
    }
  ];
}

// Consolidated helper functions with better error handling
const safeExecute = async (fn, fallback = 0) => {
  try {
    return await fn();
  } catch (error) {
    logger.error(`Helper function failed: ${fn.name}`, { error: error.message });
    return fallback;
  }
};

const countNewClients = (professionalId, since) =>
  safeExecute(() => ClientRelationship.getNewClients(professionalId, since));

const countPendingLeads = (professionalId) =>
  safeExecute(() => ClientRelationship.countDocuments({ professionalId, status: 'prospect' }));

const calculateConversionRate = (profile) => {
  const { totalClients = 0, activeClients = 0, completedClients = 0 } = profile.metrics || {};
  const totalProspects = totalClients + activeClients + completedClients;
  if (totalProspects === 0) return 0;
  
  const converted = activeClients + completedClients;
  return Math.round((converted / totalProspects) * 100);
};

const countCompletedTasks = (professionalId, since) =>
  safeExecute(async () => {
    const [result] = await ClientRelationship.aggregate([
      { $match: { professionalId, 'services.completedAt': { $gte: since } } },
      { $unwind: '$services' },
      { $match: { 'services.status': 'completed', 'services.completedAt': { $gte: since } } },
      { $count: 'totalCompleted' }
    ]);
    return result?.totalCompleted || 0;
  });

const countUpcomingAppointments = (professionalId) =>
  safeExecute(async () => {
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const [result] = await ClientRelationship.aggregate([
      {
        $match: {
          professionalId,
          'communication.nextScheduledContact': { $gte: new Date(), $lte: thirtyDaysFromNow }
        }
      },
      { $count: 'totalAppointments' }
    ]);
    return result?.totalAppointments || 0;
  });

// Utility function to format time ago
function formatTimeAgo(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 60) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  } else if (hours < 24) {
    return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  } else {
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  }
}

export default router;