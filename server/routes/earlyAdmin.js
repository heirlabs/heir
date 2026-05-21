import express from 'express';
import jwt from 'jsonwebtoken';
import WaitlistEntry from '../models/WaitlistEntry.js';
import VIPWaitlistEntry from '../models/VIPWaitlistEntry.js';
import UsernameRequest from '../models/UsernameRequest.js';
import User from '../models/User.js';
import { createLogger } from '../utils/logger.js';
import AuditService from '../services/auditService.js';

const logger = createLogger('EarlyAdmin');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);
const ADMIN_EMAIL_DOMAIN = process.env.ADMIN_EMAIL_DOMAIN || '@heir.es';
const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

/**
 * Middleware: Require admin email domain (ADMIN_EMAIL_DOMAIN) for access
 */
const requireH3irAdmin = async (req, res, next) => {
  // Get token from cookie or authorization header
  const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).lean();
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (!user.email?.toLowerCase().endsWith(ADMIN_EMAIL_DOMAIN)) {
      logger.warn('Unauthorized admin access attempt', { email: user.email });
      return res.status(403).json({ error: `Admin access restricted to ${ADMIN_EMAIL_DOMAIN} emails only` });
    }

    req.adminUser = user;
    next();
  } catch (error) {
    logger.error('Admin auth failed', { error: error.message });
    return res.status(401).json({ error: 'Invalid authentication' });
  }
};

/**
 * GET /api/early-admin/users
 * List all waitlist users with pagination, search, and filters
 */
router.get('/users', requireH3irAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      hasUsername,
      isPremium,
      hasEmail,
      premiumClaim,
      status // 'pending_name', 'active', 'banned'
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    // Build query
    const query = {};

    // Search by username, email, or ID
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { username: searchRegex },
        { email: searchRegex },
        { referralCode: searchRegex }
      ];
    }

    // Filters
    if (hasUsername === 'true') {
      query.username = { $exists: true, $ne: null };
    } else if (hasUsername === 'false') {
      query.$or = [{ username: { $exists: false } }, { username: null }];
    }

    if (isPremium === 'true') {
      query.isPremium = true;
    } else if (isPremium === 'false') {
      query.isPremium = { $ne: true };
    }

    if (hasEmail === 'true') {
      query.email = { $exists: true, $ne: null };
    } else if (hasEmail === 'false') {
      query.$or = [{ email: { $exists: false } }, { email: null }];
    }

    if (premiumClaim === 'claimed') {
      query['claimedRewards.rewardType'] = 'premium_month';
    } else if (premiumClaim === 'eligible') {
      query.points = { $gte: 500 };
      query['claimedRewards.rewardType'] = { $ne: 'premium_month' };
    }

    // Filter for pending name requests
    if (req.query.hasPendingName === 'true') {
      query.requestedUsername = { $exists: true, $ne: null };
    }

    if (status === 'pending_name') {
      query.$or = [{ username: { $exists: false } }, { username: null }];
    } else if (status === 'banned') {
      query.isBanned = true;
    }

    const [users, total] = await Promise.all([
      WaitlistEntry.find(query)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate('referredBy', 'username email')
        .lean(),
      WaitlistEntry.countDocuments(query)
    ]);

    // Get stats
    const [
      totalUsers,
      usersWithUsername,
      usersWithEmail,
      premiumUsers,
      totalPoints
    ] = await Promise.all([
      WaitlistEntry.countDocuments({}),
      WaitlistEntry.countDocuments({ username: { $exists: true, $ne: null } }),
      WaitlistEntry.countDocuments({ email: { $exists: true, $ne: null } }),
      WaitlistEntry.countDocuments({ isPremium: true }),
      WaitlistEntry.aggregate([{ $group: { _id: null, total: { $sum: '$points' } } }])
    ]);

    res.json({
      success: true,
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      },
      stats: {
        totalUsers,
        usersWithUsername,
        usersWithEmail,
        premiumUsers,
        totalPoints: totalPoints[0]?.total || 0,
        pendingNames: totalUsers - usersWithUsername
      }
    });
  } catch (error) {
    logger.error('Failed to fetch users', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * Build premium diagnostics for a waitlist entry
 */
async function buildPremiumDiagnostics(entry) {
  const diag = {
    hasUserId: !!entry.userId,
    userExists: false,
    userEmail: null,
    entryEmail: entry.email || null,
    emailMismatch: false,
    subscriptionTier: null,
    subscriptionStatus: null,
    subscriptionSource: null,
    subscriptionExpiresAt: null,
    subscriptionDaysRemaining: null,
    claimedRewardsCount: entry.claimedRewards?.length || 0,
    hasPremiumClaim: false,
    premiumClaimStatus: null,
    premiumClaimDate: null,
    premiumClaimExpiry: null,
    canClaimPremium: false,
    issues: []
  };

  const premiumClaim = entry.claimedRewards?.find(r => r.rewardType === 'premium_month');
  if (premiumClaim) {
    diag.hasPremiumClaim = true;
    diag.premiumClaimStatus = premiumClaim.status;
    diag.premiumClaimDate = premiumClaim.claimedAt;
    diag.premiumClaimExpiry = premiumClaim.expiresAt;
  }

  if (entry.userId) {
    const linkedUser = await User.findById(entry.userId).lean();
    if (linkedUser) {
      diag.userExists = true;
      diag.userEmail = linkedUser.email || null;
      if (entry.email && linkedUser.email && entry.email.toLowerCase() !== linkedUser.email.toLowerCase()) {
        diag.emailMismatch = true;
        diag.issues.push('Email mismatch between waitlist entry and User record');
      }
      if (linkedUser.subscription) {
        diag.subscriptionTier = linkedUser.subscription.tier;
        diag.subscriptionStatus = linkedUser.subscription.status;
        diag.subscriptionSource = linkedUser.subscription.source;
        diag.subscriptionExpiresAt = linkedUser.subscription.expiresAt;
        if (linkedUser.subscription.expiresAt) {
          const now = new Date();
          const remaining = Math.max(0, Math.ceil((new Date(linkedUser.subscription.expiresAt) - now) / (24 * 60 * 60 * 1000)));
          diag.subscriptionDaysRemaining = remaining;
        }
      }
    } else {
      diag.issues.push('userId is set but User record does not exist');
    }
  } else {
    diag.issues.push('userId not linked — premium claim will create a new User record');
  }

  const hasEnoughPoints = (entry.points || 0) >= 500;
  const hasAlreadyClaimed = !!premiumClaim;
  diag.canClaimPremium = hasEnoughPoints && !hasAlreadyClaimed;

  if (!hasEnoughPoints && !hasAlreadyClaimed) {
    diag.issues.push(`Insufficient points: ${entry.points || 0}/500`);
  }
  if (hasEnoughPoints && !hasAlreadyClaimed) {
    diag.issues.push('Eligible but has not claimed premium yet');
  }

  return diag;
}

/**
 * GET /api/early-admin/users/:id
 * Get detailed user information with premium diagnostics
 */
router.get('/users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const user = await WaitlistEntry.findById(req.params.id)
      .populate('referredBy', 'username email points')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [referrals, premiumDiagnostics] = await Promise.all([
      WaitlistEntry.find({ referredBy: user._id })
        .select('username email createdAt points')
        .sort({ createdAt: -1 })
        .lean(),
      buildPremiumDiagnostics(user)
    ]);

    res.json({
      success: true,
      user: {
        ...user,
        referrals,
        premiumDiagnostics
      }
    });
  } catch (error) {
    logger.error('Failed to fetch user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * PATCH /api/early-admin/users/:id
 * Update user fields (username, points, status, notes)
 */
router.patch('/users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username, points, isPremium, isBanned, adminNotes, email } = req.body;

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates = {};
    const oldValues = {};

    // Handle username change
    if (username !== undefined) {
      if (username === null || username === '') {
        // Clear username
        oldValues.username = user.username;
        updates.username = null;
        updates.referralCode = null;
      } else {
        const normalizedUsername = username.toLowerCase().trim();
        
        if (!USERNAME_REGEX.test(normalizedUsername)) {
          return res.status(400).json({ error: 'Invalid username format' });
        }

        // Check if username is taken by another user
        const existing = await WaitlistEntry.findOne({ 
          username: normalizedUsername,
          _id: { $ne: id }
        });
        
        if (existing) {
          return res.status(409).json({ error: 'Username already taken' });
        }

        oldValues.username = user.username;
        updates.username = normalizedUsername;
        updates.referralCode = normalizedUsername;
      }
    }

    // Handle points change
    if (points !== undefined) {
      const newPoints = Number(points);
      if (isNaN(newPoints) || newPoints < 0) {
        return res.status(400).json({ error: 'Invalid points value' });
      }
      oldValues.points = user.points;
      updates.points = newPoints;
    }

    // Handle premium status
    if (isPremium !== undefined) {
      oldValues.isPremium = user.isPremium;
      updates.isPremium = Boolean(isPremium);
    }

    // Handle ban status
    if (isBanned !== undefined) {
      oldValues.isBanned = user.isBanned;
      updates.isBanned = Boolean(isBanned);
    }

    // Handle admin notes
    if (adminNotes !== undefined) {
      oldValues.adminNotes = user.adminNotes;
      updates.adminNotes = adminNotes;
    }

    // Handle email change
    if (email !== undefined) {
      oldValues.email = user.email;
      updates.email = email ? email.toLowerCase().trim() : null;
    }

    // Apply updates
    Object.assign(user, updates);
    await user.save();

    await AuditService.log({
      action: 'user.update',
      actor: {
        email: req.adminUser.email,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      resource: 'WaitlistEntry',
      resourceId: id,
      details: { updates, oldValues },
      status: 'success'
    });

    logger.info('Admin updated user', {
      adminEmail: req.adminUser.email,
      userId: id,
      updates,
      oldValues
    });

    res.json({
      success: true,
      user: user.toObject(),
      changes: { updates, oldValues }
    });
  } catch (error) {
    logger.error('Failed to update user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to update user' });
  }
});

/**
 * POST /api/early-admin/users/:id/add-points
 * Add points to a user (separate from setting absolute value)
 */
router.post('/users/:id/add-points', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, reason } = req.body;

    const points = Number(amount);
    if (isNaN(points)) {
      return res.status(400).json({ error: 'Invalid points amount' });
    }

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldPoints = user.points;
    user.points = Math.max(0, user.points + points);
    await user.save();

    logger.info('Admin adjusted points', {
      adminEmail: req.adminUser.email,
      userId: id,
      amount: points,
      reason,
      oldPoints,
      newPoints: user.points
    });

    res.json({
      success: true,
      user: user.toObject(),
      adjustment: {
        amount: points,
        reason,
        oldPoints,
        newPoints: user.points
      }
    });
  } catch (error) {
    logger.error('Failed to add points', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to add points' });
  }
});

/**
 * POST /api/early-admin/users/:id/assign-username
 * Assign a username to a user (admin gives them a name)
 */
router.post('/users/:id/assign-username', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    const normalizedUsername = username.toLowerCase().trim();
    
    if (!USERNAME_REGEX.test(normalizedUsername)) {
      return res.status(400).json({ error: 'Invalid username format (3-20 chars, lowercase letters, numbers, underscores)' });
    }

    // Check if username is taken
    const existing = await WaitlistEntry.findOne({ 
      username: normalizedUsername,
      _id: { $ne: id }
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Username already taken' });
    }

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldUsername = user.username;
    user.username = normalizedUsername;
    user.referralCode = normalizedUsername;
    await user.save();

    logger.info('Admin assigned username', {
      adminEmail: req.adminUser.email,
      userId: id,
      oldUsername,
      newUsername: normalizedUsername
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to assign username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to assign username' });
  }
});

/**
 * DELETE /api/early-admin/users/:id
 * Delete a user from the waitlist
 */
router.delete('/users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Store user data for logging before deletion
    const userData = user.toObject();

    await WaitlistEntry.findByIdAndDelete(id);

    // Update referral counts for users who referred this user
    if (user.referredBy) {
      await WaitlistEntry.findByIdAndUpdate(user.referredBy, {
        $inc: { referralCount: -1 }
      });
    }

    logger.info('Admin deleted user', {
      adminEmail: req.adminUser.email,
      deletedUser: userData
    });

    res.json({
      success: true,
      deletedUser: {
        id: userData._id,
        username: userData.username,
        email: userData.email
      }
    });
  } catch (error) {
    logger.error('Failed to delete user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

/**
 * POST /api/early-admin/users/:id/ban
 * Ban or unban a user
 */
router.post('/users/:id/ban', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { banned, reason } = req.body;

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.isBanned = Boolean(banned);
    user.banReason = reason || null;
    user.bannedAt = banned ? new Date() : null;
    user.bannedBy = banned ? req.adminUser.email : null;
    await user.save();

    logger.info('Admin updated ban status', {
      adminEmail: req.adminUser.email,
      userId: id,
      banned: user.isBanned,
      reason
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to update ban status', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to update ban status' });
  }
});

/**
 * POST /api/early-admin/users/:id/approve-name
 * Approve a requested username
 */
router.post('/users/:id/approve-name', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.requestedUsername) {
      return res.status(400).json({ error: 'No pending username request' });
    }

    // Check if username is still available
    const existing = await WaitlistEntry.findOne({ 
      username: user.requestedUsername,
      _id: { $ne: id }
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Username has been taken since request' });
    }

    // Approve the username
    user.username = user.requestedUsername;
    user.referralCode = user.requestedUsername;
    user.usernameStatus = 'approved';
    user.usernameDecidedAt = new Date();
    user.usernameDecidedBy = req.adminUser.email;
    user.requestedUsername = null;
    await user.save();

    logger.info('Admin approved username', {
      adminEmail: req.adminUser.email,
      userId: id,
      approvedUsername: user.username
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to approve username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to approve username' });
  }
});

/**
 * POST /api/early-admin/users/:id/reject-name
 * Reject a requested username
 */
router.post('/users/:id/reject-name', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.requestedUsername) {
      return res.status(400).json({ error: 'No pending username request' });
    }

    const rejectedName = user.requestedUsername;

    // Reject the username
    user.usernameStatus = 'rejected';
    user.usernameRejectionReason = reason || null;
    user.usernameDecidedAt = new Date();
    user.usernameDecidedBy = req.adminUser.email;
    user.requestedUsername = null;
    await user.save();

    logger.info('Admin rejected username', {
      adminEmail: req.adminUser.email,
      userId: id,
      rejectedUsername: rejectedName,
      reason
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to reject username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to reject username' });
  }
});

/**
 * GET /api/early-admin/pending-names
 * Get all users with pending name requests
 */
router.get('/pending-names', requireH3irAdmin, async (req, res) => {
  try {
    const pendingUsers = await WaitlistEntry.find({
      requestedUsername: { $exists: true, $ne: null },
      usernameStatus: 'pending'
    })
      .sort({ usernameRequestedAt: 1 })
      .select('email requestedUsername usernameRequestedAt createdAt points')
      .lean();

    res.json({
      success: true,
      count: pendingUsers.length,
      users: pendingUsers
    });
  } catch (error) {
    logger.error('Failed to fetch pending names', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch pending names' });
  }
});

/**
 * POST /api/early-admin/users/:id/reward
 * Grant a reward to a user
 */
router.post('/users/:id/reward', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { rewardType, description } = req.body;

    if (!rewardType) {
      return res.status(400).json({ error: 'Reward type required' });
    }

    const user = await WaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.rewards = user.rewards || [];
    user.rewards.push({
      type: rewardType,
      description,
      claimedAt: new Date(),
      grantedBy: req.adminUser.email
    });
    await user.save();

    logger.info('Admin granted reward', {
      adminEmail: req.adminUser.email,
      userId: id,
      rewardType,
      description
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to grant reward', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to grant reward' });
  }
});

/**
 * GET /api/early-admin/export/csv
 * Export all users as CSV
 */
router.get('/export/csv', requireH3irAdmin, async (req, res) => {
  try {
    const { format = 'full' } = req.query;

    const entries = await WaitlistEntry.find({})
      .sort({ createdAt: -1 })
      .populate('referredBy', 'username')
      .lean();

    let csv;

    if (format === 'testflight') {
      // TestFlight format: First Name, Last Name, Email, Group(s)
      const csvHeader = 'First Name,Last Name,Email,Groups';
      const csvRows = entries
        .filter(e => e.email)
        .map(e => {
          const firstName = e.username || 'Waitlist';
          const lastName = 'User';
          const email = e.email;
          const groups = 'Beta Testers';
          return `${firstName},${lastName},${email},${groups}`;
        });
      csv = [csvHeader, ...csvRows].join('\n');
    } else {
      // Full export
      const csvHeader = 'ID,Username,Email,Points,Referral Count,Premium,Referred By,Created At,Has Apple ID,Has Google ID,Is Banned';
      const csvRows = entries.map(e => {
        const escapeCsv = (val) => {
          if (val === null || val === undefined) return '';
          const str = String(val);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };

        return [
          e._id,
          escapeCsv(e.username),
          escapeCsv(e.email),
          e.points || 0,
          e.referralCount || 0,
          e.isPremium ? 'Yes' : 'No',
          escapeCsv(e.referredBy?.username),
          e.createdAt ? new Date(e.createdAt).toISOString() : '',
          e.appleUserId ? 'Yes' : 'No',
          e.googleUserId ? 'Yes' : 'No',
          e.isBanned ? 'Yes' : 'No'
        ].join(',');
      });
      csv = [csvHeader, ...csvRows].join('\n');
    }

    const filename = format === 'testflight' 
      ? `heir-testflight-${Date.now()}.csv`
      : `heir-waitlist-export-${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);

    logger.info('Admin exported CSV', {
      adminEmail: req.adminUser.email,
      format,
      count: entries.length
    });
  } catch (error) {
    logger.error('CSV export failed', { error: error.message });
    res.status(500).json({ error: 'Export failed' });
  }
});

/**
 * GET /api/early-admin/stats
 * Get dashboard statistics
 */
router.get('/stats', requireH3irAdmin, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalUsers,
      usersWithUsername,
      usersWithEmail,
      premiumUsers,
      bannedUsers,
      todaySignups,
      weekSignups,
      monthSignups,
      pointsAgg,
      topReferrers,
      recentActivity
    ] = await Promise.all([
      WaitlistEntry.countDocuments({}),
      WaitlistEntry.countDocuments({ username: { $exists: true, $ne: null } }),
      WaitlistEntry.countDocuments({ email: { $exists: true, $ne: null } }),
      WaitlistEntry.countDocuments({ isPremium: true }),
      WaitlistEntry.countDocuments({ isBanned: true }),
      WaitlistEntry.countDocuments({ createdAt: { $gte: today } }),
      WaitlistEntry.countDocuments({ createdAt: { $gte: thisWeek } }),
      WaitlistEntry.countDocuments({ createdAt: { $gte: thisMonth } }),
      WaitlistEntry.aggregate([{ $group: { _id: null, total: { $sum: '$points' }, avg: { $avg: '$points' } } }]),
      WaitlistEntry.find({ referralCount: { $gt: 0 } })
        .sort({ referralCount: -1 })
        .limit(10)
        .select('username email referralCount points')
        .lean(),
      WaitlistEntry.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .select('username email createdAt')
        .lean()
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        usersWithUsername,
        usersWithEmail,
        pendingNames: totalUsers - usersWithUsername,
        premiumUsers,
        bannedUsers,
        signups: {
          today: todaySignups,
          thisWeek: weekSignups,
          thisMonth: monthSignups
        },
        points: {
          total: pointsAgg[0]?.total || 0,
          average: Math.round(pointsAgg[0]?.avg || 0)
        },
        topReferrers,
        recentActivity
      }
    });
  } catch (error) {
    logger.error('Failed to fetch stats', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * VIP WAITLIST ADMIN ROUTES
 */
router.get('/vip-users', requireH3irAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      hasUsername,
      isPremium,
      hasEmail,
      premiumClaim,
      status // 'pending_name', 'active', 'banned'
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const query = {};

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { username: searchRegex },
        { email: searchRegex },
        { referralCode: searchRegex }
      ];
    }

    if (hasUsername === 'true') {
      query.username = { $exists: true, $ne: null };
    } else if (hasUsername === 'false') {
      query.$or = [{ username: { $exists: false } }, { username: null }];
    }

    if (isPremium === 'true') {
      query.isPremium = true;
    } else if (isPremium === 'false') {
      query.isPremium = { $ne: true };
    }

    if (hasEmail === 'true') {
      query.email = { $exists: true, $ne: null };
    } else if (hasEmail === 'false') {
      query.$or = [{ email: { $exists: false } }, { email: null }];
    }

    if (premiumClaim === 'claimed') {
      query['claimedRewards.rewardType'] = 'premium_month';
    } else if (premiumClaim === 'eligible') {
      query.points = { $gte: 500 };
      query['claimedRewards.rewardType'] = { $ne: 'premium_month' };
    }

    if (req.query.hasPendingName === 'true') {
      query.requestedUsername = { $exists: true, $ne: null };
    }

    if (status === 'pending_name') {
      query.$or = [{ username: { $exists: false } }, { username: null }];
    } else if (status === 'banned') {
      query.isBanned = true;
    }

    const [users, total] = await Promise.all([
      VIPWaitlistEntry.find(query)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate('referredBy', 'username email')
        .lean(),
      VIPWaitlistEntry.countDocuments(query)
    ]);

    const [
      totalUsers,
      usersWithUsername,
      usersWithEmail,
      premiumUsers,
      totalPoints
    ] = await Promise.all([
      VIPWaitlistEntry.countDocuments({}),
      VIPWaitlistEntry.countDocuments({ username: { $exists: true, $ne: null } }),
      VIPWaitlistEntry.countDocuments({ email: { $exists: true, $ne: null } }),
      VIPWaitlistEntry.countDocuments({ isPremium: true }),
      VIPWaitlistEntry.aggregate([{ $group: { _id: null, total: { $sum: '$points' } } }])
    ]);

    res.json({
      success: true,
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      },
      stats: {
        totalUsers,
        usersWithUsername,
        usersWithEmail,
        premiumUsers,
        totalPoints: totalPoints[0]?.total || 0,
        pendingNames: totalUsers - usersWithUsername
      }
    });
  } catch (error) {
    logger.error('Failed to fetch VIP users', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch VIP users' });
  }
});

router.post('/vip-users/bulk-action', requireH3irAdmin, async (req, res) => {
  try {
    const { action, userIds, data } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'No users selected' });
    }

    if (userIds.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 users per bulk action' });
    }

    let result;

    switch (action) {
      case 'add_points':
        const pointsToAdd = Number(data?.points);
        if (isNaN(pointsToAdd)) {
          return res.status(400).json({ error: 'Invalid points value' });
        }
        result = await VIPWaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { $inc: { points: pointsToAdd } }
        );
        break;

      case 'ban':
        result = await VIPWaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { 
            $set: { 
              isBanned: true,
              bannedAt: new Date(),
              bannedBy: req.adminUser.email,
              banReason: data?.reason
            }
          }
        );
        break;

      case 'unban':
        result = await VIPWaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { 
            $set: { isBanned: false },
            $unset: { bannedAt: 1, bannedBy: 1, banReason: 1 }
          }
        );
        break;

      case 'delete':
        result = await VIPWaitlistEntry.deleteMany({ _id: { $in: userIds } });
        break;

      case 'set_premium':
        result = await VIPWaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { $set: { isPremium: Boolean(data?.isPremium) } }
        );
        break;

      default:
        return res.status(400).json({ error: 'Unknown action' });
    }

    logger.info('Admin VIP bulk action', {
      adminEmail: req.adminUser.email,
      action,
      userCount: userIds.length,
      result: result.modifiedCount || result.deletedCount
    });

    res.json({
      success: true,
      action,
      affected: result.modifiedCount || result.deletedCount || 0
    });
  } catch (error) {
    logger.error('VIP bulk action failed', { error: error.message });
    res.status(500).json({ error: 'Bulk action failed' });
  }
});

router.get('/vip-users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const user = await VIPWaitlistEntry.findById(req.params.id)
      .populate('referredBy', 'username email points')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [referrals, premiumDiagnostics] = await Promise.all([
      VIPWaitlistEntry.find({ referredBy: user._id })
        .select('username email createdAt points')
        .sort({ createdAt: -1 })
        .lean(),
      buildPremiumDiagnostics(user)
    ]);

    res.json({
      success: true,
      user: {
        ...user,
        referrals,
        premiumDiagnostics
      }
    });
  } catch (error) {
    logger.error('Failed to fetch VIP user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to fetch VIP user' });
  }
});

router.patch('/vip-users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username, points, isPremium, isBanned, adminNotes, email } = req.body;

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates = {};
    const oldValues = {};

    if (username !== undefined) {
      if (username === null || username === '') {
        oldValues.username = user.username;
        updates.username = null;
        updates.referralCode = null;
      } else {
        const normalizedUsername = username.toLowerCase().trim();
        
        if (!USERNAME_REGEX.test(normalizedUsername)) {
          return res.status(400).json({ error: 'Invalid username format' });
        }

        const existing = await VIPWaitlistEntry.findOne({ 
          username: normalizedUsername,
          _id: { $ne: id }
        });
        
        if (existing) {
          return res.status(409).json({ error: 'Username already taken' });
        }

        oldValues.username = user.username;
        updates.username = normalizedUsername;
        updates.referralCode = normalizedUsername;
      }
    }

    if (points !== undefined) {
      const newPoints = Number(points);
      if (isNaN(newPoints) || newPoints < 0) {
        return res.status(400).json({ error: 'Invalid points value' });
      }
      oldValues.points = user.points;
      updates.points = newPoints;
    }

    if (isPremium !== undefined) {
      oldValues.isPremium = user.isPremium;
      updates.isPremium = Boolean(isPremium);
    }

    if (isBanned !== undefined) {
      oldValues.isBanned = user.isBanned;
      updates.isBanned = Boolean(isBanned);
    }

    if (adminNotes !== undefined) {
      oldValues.adminNotes = user.adminNotes;
      updates.adminNotes = adminNotes;
    }

    if (email !== undefined) {
      oldValues.email = user.email;
      updates.email = email ? email.toLowerCase().trim() : null;
    }

    Object.assign(user, updates);
    await user.save();

    logger.info('Admin updated VIP user', {
      adminEmail: req.adminUser.email,
      userId: id,
      updates,
      oldValues
    });

    res.json({
      success: true,
      user: user.toObject(),
      changes: { updates, oldValues }
    });
  } catch (error) {
    logger.error('Failed to update VIP user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to update VIP user' });
  }
});

router.post('/vip-users/:id/add-points', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, reason } = req.body;

    const points = Number(amount);
    if (isNaN(points)) {
      return res.status(400).json({ error: 'Invalid points amount' });
    }

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldPoints = user.points;
    user.points = Math.max(0, user.points + points);
    await user.save();

    logger.info('Admin adjusted VIP points', {
      adminEmail: req.adminUser.email,
      userId: id,
      amount: points,
      reason,
      oldPoints,
      newPoints: user.points
    });

    res.json({
      success: true,
      user: user.toObject(),
      adjustment: {
        amount: points,
        reason,
        oldPoints,
        newPoints: user.points
      }
    });
  } catch (error) {
    logger.error('Failed to add VIP points', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to add VIP points' });
  }
});

router.post('/vip-users/:id/assign-username', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    const normalizedUsername = username.toLowerCase().trim();
    
    if (!USERNAME_REGEX.test(normalizedUsername)) {
      return res.status(400).json({ error: 'Invalid username format (3-20 chars, lowercase letters, numbers, underscores)' });
    }

    const existing = await VIPWaitlistEntry.findOne({ 
      username: normalizedUsername,
      _id: { $ne: id }
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Username already taken' });
    }

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldUsername = user.username;
    user.username = normalizedUsername;
    user.referralCode = normalizedUsername;
    await user.save();

    logger.info('Admin assigned VIP username', {
      adminEmail: req.adminUser.email,
      userId: id,
      oldUsername,
      newUsername: normalizedUsername
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to assign VIP username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to assign VIP username' });
  }
});

router.delete('/vip-users/:id', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = user.toObject();

    await VIPWaitlistEntry.findByIdAndDelete(id);

    if (user.referredBy) {
      await VIPWaitlistEntry.findByIdAndUpdate(user.referredBy, {
        $inc: { referralCount: -1 }
      });
    }

    logger.info('Admin deleted VIP user', {
      adminEmail: req.adminUser.email,
      deletedUser: userData
    });

    res.json({
      success: true,
      deletedUser: {
        id: userData._id,
        username: userData.username,
        email: userData.email
      }
    });
  } catch (error) {
    logger.error('Failed to delete VIP user', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to delete VIP user' });
  }
});

router.post('/vip-users/:id/ban', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { banned, reason } = req.body;

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.isBanned = Boolean(banned);
    user.banReason = reason || null;
    user.bannedAt = banned ? new Date() : null;
    user.bannedBy = banned ? req.adminUser.email : null;
    await user.save();

    logger.info('Admin updated VIP ban status', {
      adminEmail: req.adminUser.email,
      userId: id,
      banned: user.isBanned,
      reason
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to update VIP ban status', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to update VIP ban status' });
  }
});

router.post('/vip-users/:id/approve-name', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.requestedUsername) {
      return res.status(400).json({ error: 'No pending username request' });
    }

    const existing = await VIPWaitlistEntry.findOne({ 
      username: user.requestedUsername,
      _id: { $ne: id }
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Username has been taken since request' });
    }

    user.username = user.requestedUsername;
    user.referralCode = user.requestedUsername;
    user.usernameStatus = 'approved';
    user.usernameDecidedAt = new Date();
    user.usernameDecidedBy = req.adminUser.email;
    user.requestedUsername = null;
    await user.save();

    logger.info('Admin approved VIP username', {
      adminEmail: req.adminUser.email,
      userId: id,
      approvedUsername: user.username
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to approve VIP username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to approve VIP username' });
  }
});

router.post('/vip-users/:id/reject-name', requireH3irAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const user = await VIPWaitlistEntry.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.requestedUsername) {
      return res.status(400).json({ error: 'No pending username request' });
    }

    const rejectedName = user.requestedUsername;

    user.usernameStatus = 'rejected';
    user.usernameRejectionReason = reason || null;
    user.usernameDecidedAt = new Date();
    user.usernameDecidedBy = req.adminUser.email;
    user.requestedUsername = null;
    await user.save();

    logger.info('Admin rejected VIP username', {
      adminEmail: req.adminUser.email,
      userId: id,
      rejectedUsername: rejectedName,
      reason
    });

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    logger.error('Failed to reject VIP username', { error: error.message, userId: req.params.id });
    res.status(500).json({ error: 'Failed to reject VIP username' });
  }
});


router.get('/export/vip-csv', requireH3irAdmin, async (req, res) => {
  try {
    const { format = 'full' } = req.query;

    const entries = await VIPWaitlistEntry.find({})
      .sort({ createdAt: -1 })
      .populate('referredBy', 'username')
      .lean();

    let csv;

    if (format === 'testflight') {
      const csvHeader = 'First Name,Last Name,Email,Groups';
      const csvRows = entries
        .filter(e => e.email)
        .map(e => {
          const firstName = e.username || 'VIP';
          const lastName = 'User';
          const email = e.email;
          const groups = 'VIP Testers';
          return `${firstName},${lastName},${email},${groups}`;
        });
      csv = [csvHeader, ...csvRows].join('\n');
    } else {
      const csvHeader = 'ID,Username,Email,Points,Referral Count,Premium,Referred By,Created At,Has Apple ID,Has Google ID,Is Banned';
      const csvRows = entries.map(e => {
        const escapeCsv = (val) => {
          if (val === null || val === undefined) return '';
          const str = String(val);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };

        return [
          e._id,
          escapeCsv(e.username),
          escapeCsv(e.email),
          e.points || 0,
          e.referralCount || 0,
          e.isPremium ? 'Yes' : 'No',
          escapeCsv(e.referredBy?.username),
          e.createdAt ? new Date(e.createdAt).toISOString() : '',
          e.appleUserId ? 'Yes' : 'No',
          e.googleUserId ? 'Yes' : 'No',
          e.isBanned ? 'Yes' : 'No'
        ].join(',');
      });
      csv = [csvHeader, ...csvRows].join('\n');
    }

    const filename = format === 'testflight' 
      ? `heir-vip-testflight-${Date.now()}.csv`
      : `heir-vip-waitlist-export-${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);

    logger.info('Admin exported VIP CSV', {
      adminEmail: req.adminUser.email,
      format,
      count: entries.length
    });
  } catch (error) {
    logger.error('VIP CSV export failed', { error: error.message });
    res.status(500).json({ error: 'Export failed' });
  }
});

router.get('/vip-stats', requireH3irAdmin, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalUsers,
      usersWithUsername,
      usersWithEmail,
      premiumUsers,
      bannedUsers,
      todaySignups,
      weekSignups,
      monthSignups,
      pointsAgg,
      topReferrers,
      recentActivity
    ] = await Promise.all([
      VIPWaitlistEntry.countDocuments({}),
      VIPWaitlistEntry.countDocuments({ username: { $exists: true, $ne: null } }),
      VIPWaitlistEntry.countDocuments({ email: { $exists: true, $ne: null } }),
      VIPWaitlistEntry.countDocuments({ isPremium: true }),
      VIPWaitlistEntry.countDocuments({ isBanned: true }),
      VIPWaitlistEntry.countDocuments({ createdAt: { $gte: today } }),
      VIPWaitlistEntry.countDocuments({ createdAt: { $gte: thisWeek } }),
      VIPWaitlistEntry.countDocuments({ createdAt: { $gte: thisMonth } }),
      VIPWaitlistEntry.aggregate([{ $group: { _id: null, total: { $sum: '$points' }, avg: { $avg: '$points' } } }]),
      VIPWaitlistEntry.find({ referralCount: { $gt: 0 } })
        .sort({ referralCount: -1 })
        .limit(10)
        .select('username email referralCount points')
        .lean(),
      VIPWaitlistEntry.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .select('username email createdAt')
        .lean()
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        usersWithUsername,
        usersWithEmail,
        pendingNames: totalUsers - usersWithUsername,
        premiumUsers,
        bannedUsers,
        signups: {
          today: todaySignups,
          thisWeek: weekSignups,
          thisMonth: monthSignups
        },
        points: {
          total: pointsAgg[0]?.total || 0,
          average: Math.round(pointsAgg[0]?.avg || 0)
        },
        topReferrers,
        recentActivity
      }
    });
  } catch (error) {
    logger.error('Failed to fetch VIP stats', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch VIP stats' });
  }
});

/**
 * POST /api/early-admin/bulk-action
 * Perform bulk actions on multiple users
 */
router.post('/bulk-action', requireH3irAdmin, async (req, res) => {
  try {
    const { action, userIds, data } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'No users selected' });
    }

    if (userIds.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 users per bulk action' });
    }

    let result;

    switch (action) {
      case 'add_points':
        const pointsToAdd = Number(data?.points);
        if (isNaN(pointsToAdd)) {
          return res.status(400).json({ error: 'Invalid points value' });
        }
        result = await WaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { $inc: { points: pointsToAdd } }
        );
        break;

      case 'ban':
        result = await WaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { 
            $set: { 
              isBanned: true,
              bannedAt: new Date(),
              bannedBy: req.adminUser.email,
              banReason: data?.reason
            }
          }
        );
        break;

      case 'unban':
        result = await WaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { 
            $set: { isBanned: false },
            $unset: { bannedAt: 1, bannedBy: 1, banReason: 1 }
          }
        );
        break;

      case 'delete':
        result = await WaitlistEntry.deleteMany({ _id: { $in: userIds } });
        break;

      case 'set_premium':
        result = await WaitlistEntry.updateMany(
          { _id: { $in: userIds } },
          { $set: { isPremium: Boolean(data?.isPremium) } }
        );
        break;

      default:
        return res.status(400).json({ error: 'Unknown action' });
    }

    logger.info('Admin bulk action', {
      adminEmail: req.adminUser.email,
      action,
      userCount: userIds.length,
      result: result.modifiedCount || result.deletedCount
    });

    res.json({
      success: true,
      action,
      affected: result.modifiedCount || result.deletedCount || 0
    });
  } catch (error) {
    logger.error('Bulk action failed', { error: error.message });
    res.status(500).json({ error: 'Bulk action failed' });
  }
});

/**
 * GET /api/early-admin/check-username/:username
 * Check if a username is available (for admin assignment)
 */
router.get('/check-username/:username', requireH3irAdmin, async (req, res) => {
  try {
    const username = req.params.username.toLowerCase().trim();
    
    if (!USERNAME_REGEX.test(username)) {
      return res.json({ available: false, reason: 'invalid_format' });
    }

    const existing = await WaitlistEntry.findOne({ username }).select('_id').lean();
    
    res.json({
      available: !existing,
      reason: existing ? 'taken' : null
    });
  } catch (error) {
    logger.error('Username check failed', { error: error.message });
    res.status(500).json({ error: 'Check failed' });
  }
});

/**
 * GET /api/early-admin/activity-log
 * Get admin activity log (for audit trail)
 */
router.get('/activity-log', requireH3irAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, action, actorId, resourceId, startDate, endDate } = req.query;
    
    const result = await AuditService.search({
      page,
      limit,
      action,
      actorId,
      resourceId,
      startDate,
      endDate
    });

    res.json({
      success: true,
      activities: result.logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: result.total,
        pages: Math.ceil(result.total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Failed to fetch activity log', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch activity log' });
  }
});

/**
 * GET /api/early-admin/username-requests
 * Get all pending username requests
 */
router.get('/username-requests', requireH3irAdmin, async (req, res) => {
  try {
    const { status = 'pending' } = req.query;
    const query = status === 'all' ? {} : { status };
    
    const requests = await UsernameRequest.find(query)
      .sort({ createdAt: -1 })
      .populate('waitlistEntryId', 'email username referralCode')
      .lean();

    res.json({ success: true, requests });
  } catch (error) {
    logger.error('Failed to fetch username requests', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch username requests' });
  }
});

/**
 * POST /api/early-admin/username-requests/:id/approve
 * Approve a username request
 */
router.post('/username-requests/:id/approve', requireH3irAdmin, async (req, res) => {
  try {
    const request = await UsernameRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request already processed' });
    }

    // Check if username is still available
    const existing = await WaitlistEntry.findOne({ username: request.requestedUsername });
    if (existing) {
      return res.status(400).json({ error: 'Username is no longer available' });
    }

    // Assign the username to the user
    const entry = await WaitlistEntry.findById(request.waitlistEntryId);
    if (!entry) {
      return res.status(404).json({ error: 'User not found' });
    }

    entry.username = request.requestedUsername;
    entry.referralCode = request.requestedUsername;
    entry.usernameStatus = 'approved';
    entry.requestedUsername = null;
    await entry.save();

    request.status = 'approved';
    request.reviewedAt = new Date();
    request.reviewedBy = req.adminUser._id;
    request.adminNotes = req.body.notes || '';
    await request.save();

    logger.info('Username request approved', { 
      requestId: request._id, 
      username: request.requestedUsername,
      approvedBy: req.adminUser.email
    });

    res.json({ 
      success: true, 
      message: `Username "${request.requestedUsername}" assigned to user`,
      request
    });
  } catch (error) {
    logger.error('Failed to approve username request', { error: error.message });
    res.status(500).json({ error: 'Failed to approve username request' });
  }
});

/**
 * POST /api/early-admin/username-requests/:id/deny
 * Deny a username request
 */
router.post('/username-requests/:id/deny', requireH3irAdmin, async (req, res) => {
  try {
    const request = await UsernameRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request already processed' });
    }

    // Update the WaitlistEntry to reflect denial
    const entry = await WaitlistEntry.findById(request.waitlistEntryId);
    if (entry) {
      entry.usernameStatus = 'denied';
      entry.requestedUsername = null;
      await entry.save();
    }

    request.status = 'denied';
    request.reviewedAt = new Date();
    request.reviewedBy = req.adminUser._id;
    request.adminNotes = req.body.notes || req.body.reason || '';
    await request.save();

    logger.info('Username request denied', { 
      requestId: request._id, 
      username: request.requestedUsername,
      deniedBy: req.adminUser.email,
      reason: request.adminNotes
    });

    res.json({ 
      success: true, 
      message: 'Username request denied',
      request
    });
  } catch (error) {
    logger.error('Failed to deny username request', { error: error.message });
    res.status(500).json({ error: 'Failed to deny username request' });
  }
});

/**
 * POST /api/early-admin/trigger-engagement-reminders
 * Manually trigger engagement reminders (for testing)
 */
router.post('/trigger-engagement-reminders', requireH3irAdmin, async (req, res) => {
  try {
    // Dynamically import to avoid circular dependencies
    const engagementReminderJob = (await import('../jobs/engagementReminders.js')).default;
    
    logger.info('Admin triggered engagement reminders', { 
      adminEmail: req.adminUser.email 
    });

    // Don't await - run in background
    engagementReminderJob.triggerManually().catch(err => {
      logger.error('Engagement reminder job failed', { error: err.message });
    });

    res.json({ 
      success: true, 
      message: 'Engagement reminder job triggered. Check logs for results.',
      status: engagementReminderJob.getStatus()
    });
  } catch (error) {
    logger.error('Failed to trigger engagement reminders', { error: error.message });
    res.status(500).json({ error: 'Failed to trigger engagement reminders' });
  }
});

/**
 * GET /api/early-admin/engagement-reminders-status
 * Get status of engagement reminders job
 */
router.get('/engagement-reminders-status', requireH3irAdmin, async (req, res) => {
  try {
    const engagementReminderJob = (await import('../jobs/engagementReminders.js')).default;
    res.json(engagementReminderJob.getStatus());
  } catch (error) {
    logger.error('Failed to get engagement reminders status', { error: error.message });
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// ===================
// PREMIUM ADMIN TOOLS
// ===================

/**
 * Shared logic for granting premium to a waitlist entry
 */
async function grantPremiumForEntry(entry, adminEmail) {
  let user = entry.userId ? await User.findById(entry.userId) : null;

  if (!user && entry.email) {
    user = await User.findOne({ email: entry.email.toLowerCase() });
    if (user) {
      entry.userId = user._id;
    }
  }

  if (!user) {
    user = new User({
      ...(entry.email && { email: entry.email }),
      subscription: { tier: 'basic', status: 'inactive', originalTier: 'basic' }
    });
    await user.save();
    entry.userId = user._id;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  user.subscription = {
    ...user.subscription?.toObject?.() || user.subscription || {},
    tier: 'premium',
    status: 'active',
    source: 'admin_grant',
    originalTier: user.subscription?.tier || 'basic',
    startedAt: now,
    expiresAt,
    autoRenew: false,
    isActive: true,
    maxBeneficiaries: 5,
    maxAssetValue: 1000000,
    contractsRemaining: 10,
    supportedChains: ['ethereum', 'polygon', 'base', 'avalanche', 'solana']
  };
  await user.save();

  entry.isPremium = true;
  entry.claimedRewards = entry.claimedRewards || [];
  const existingClaim = entry.claimedRewards.find(r => r.rewardType === 'premium_month');
  if (existingClaim) {
    existingClaim.status = 'active';
    existingClaim.expiresAt = expiresAt;
    existingClaim.claimedAt = now;
  } else {
    entry.claimedRewards.push({
      rewardType: 'premium_month',
      pointsRequired: 0,
      pointsAtClaim: entry.points || 0,
      claimedAt: now,
      subscriptionId: user._id,
      expiresAt,
      status: 'active'
    });
  }

  await entry.save();

  logger.info('Admin granted premium', {
    entryId: entry._id,
    userId: user._id,
    adminEmail,
    expiresAt
  });

  return { user, expiresAt };
}

/**
 * Shared logic for resetting a premium claim on a waitlist entry
 */
async function resetPremiumClaimForEntry(entry, adminEmail) {
  const claimIndex = entry.claimedRewards?.findIndex(r => r.rewardType === 'premium_month');
  let userReset = false;

  if (claimIndex !== undefined && claimIndex >= 0) {
    entry.claimedRewards.splice(claimIndex, 1);
  }

  entry.isPremium = false;

  if (entry.userId) {
    const user = await User.findById(entry.userId);
    if (user && user.subscription &&
        (user.subscription.source === 'points_redemption' || user.subscription.source === 'admin_grant')) {
      user.subscription.tier = user.subscription.originalTier || 'basic';
      user.subscription.status = 'inactive';
      user.subscription.isActive = false;
      user.subscription.expiresAt = undefined;
      user.subscription.startedAt = undefined;
      await user.save();
      userReset = true;
    }
  }

  await entry.save();

  logger.info('Admin reset premium claim', {
    entryId: entry._id,
    adminEmail,
    userReset
  });

  return { userReset };
}

/**
 * POST /api/early-admin/users/:id/grant-premium
 */
router.post('/users/:id/grant-premium', requireH3irAdmin, async (req, res) => {
  try {
    const entry = await WaitlistEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ error: 'User not found' });

    const { expiresAt } = await grantPremiumForEntry(entry, req.adminUser?.email);

    res.json({
      success: true,
      message: 'Premium granted successfully',
      expiresAt
    });
  } catch (error) {
    logger.error('Failed to grant premium', { error: error.message, stack: error.stack, userId: req.params.id });
    const isDuplicateKey = error.code === 11000;
    res.status(500).json({ error: isDuplicateKey ? 'Account conflict — contact engineering' : 'Failed to grant premium' });
  }
});

/**
 * POST /api/early-admin/users/:id/reset-premium-claim
 */
router.post('/users/:id/reset-premium-claim', requireH3irAdmin, async (req, res) => {
  try {
    const entry = await WaitlistEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ error: 'User not found' });

    const { userReset } = await resetPremiumClaimForEntry(entry, req.adminUser?.email);

    res.json({
      success: true,
      message: 'Premium claim reset successfully',
      userReset
    });
  } catch (error) {
    logger.error('Failed to reset premium claim', { error: error.message, stack: error.stack, userId: req.params.id });
    res.status(500).json({ error: 'Failed to reset premium claim' });
  }
});

/**
 * POST /api/early-admin/vip-users/:id/grant-premium
 */
router.post('/vip-users/:id/grant-premium', requireH3irAdmin, async (req, res) => {
  try {
    const entry = await VIPWaitlistEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ error: 'VIP user not found' });

    const { expiresAt } = await grantPremiumForEntry(entry, req.adminUser?.email);

    res.json({
      success: true,
      message: 'Premium granted successfully',
      expiresAt
    });
  } catch (error) {
    logger.error('Failed to grant VIP premium', { error: error.message, stack: error.stack, userId: req.params.id });
    const isDuplicateKey = error.code === 11000;
    res.status(500).json({ error: isDuplicateKey ? 'Account conflict — contact engineering' : 'Failed to grant premium' });
  }
});

/**
 * POST /api/early-admin/vip-users/:id/reset-premium-claim
 */
router.post('/vip-users/:id/reset-premium-claim', requireH3irAdmin, async (req, res) => {
  try {
    const entry = await VIPWaitlistEntry.findById(req.params.id);
    if (!entry) return res.status(404).json({ error: 'VIP user not found' });

    const { userReset } = await resetPremiumClaimForEntry(entry, req.adminUser?.email);

    res.json({
      success: true,
      message: 'Premium claim reset successfully',
      userReset
    });
  } catch (error) {
    logger.error('Failed to reset VIP premium claim', { error: error.message, stack: error.stack, userId: req.params.id });
    res.status(500).json({ error: 'Failed to reset premium claim' });
  }
});

export default router;
