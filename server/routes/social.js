import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { kycRequired, requireSocialProfile, socialAccess } from '../middleware/kycRequired.js';
import SocialProfile from '../models/SocialProfile.js';
import Connection from '../models/Connection.js';
import User from '../models/User.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import NotificationDispatcher from '../services/notificationDispatcher.js';

const router = express.Router();

// ============================================
// PROFILE ROUTES
// ============================================

/**
 * GET /api/social/profile
 * Get current user's social profile
 */
router.get('/profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const profile = await SocialProfile.findOne({ userId: req.user._id });
    
    if (!profile) {
      return res.status(404).json({ 
        error: 'Social profile not found',
        code: 'PROFILE_NOT_FOUND',
        needsSetup: true
      });
    }
    
    res.json({ profile });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * POST /api/social/profile/quick-setup
 * Quick setup for existing users to join chat
 */
router.post('/profile/quick-setup', verifyAuth, async (req, res) => {
  try {
    // Check if already has profile
    let profile = await SocialProfile.findOne({ userId: req.user._id });
    if (profile) {
      return res.json(profile);
    }

    const { displayName, handle, bio } = req.body;
    
    // Auto-generate handle if taken
    let finalHandle = handle?.toLowerCase() || `user${Date.now()}`;
    let attempts = 0;
    while (attempts < 5) {
      const existing = await SocialProfile.findOne({ handle: finalHandle });
      if (!existing) break;
      finalHandle = `${handle}${Math.floor(Math.random() * 10000)}`;
      attempts++;
    }

    // Create minimal profile for chat
    profile = await SocialProfile.create({
      userId: req.user._id,
      displayName: displayName || req.user.profile?.firstName || 'Anonymous',
      handle: finalHandle,
      bio: bio || 'HEIR member',
      badges: {
        kycVerified: req.user.profile?.kycVerified || false,
        emailVerified: !!req.user.email,
        walletVerified: req.user.wallets?.length > 0
      },
      privacy: {
        profileVisibility: 'public',
        allowMessages: 'everyone',
        allowConnectionRequests: true
      }
    });

    // Link to user
    await User.findByIdAndUpdate(req.user._id, { 
      socialProfileId: profile._id 
    });

    res.json(profile);
  } catch (err) {
    console.error('Error in quick setup:', err);
    res.status(500).json({ error: 'Failed to setup profile' });
  }
});

/**
 * GET /api/social/users/active
 * Get currently active users (simplified for now, can add real-time tracking later)
 */
router.get('/users/active', verifyAuth, async (req, res) => {
  try {
    // For now, return recently active users with social profiles
    // In production, you'd track actual online status with websockets
    const recentTime = new Date(Date.now() - 30 * 60 * 1000); // Last 30 minutes
    
    const activeProfiles = await SocialProfile.find({
      isActive: true,
      userId: { $ne: req.user._id }, // Exclude current user
      lastActive: { $gte: recentTime }
    })
    .limit(20)
    .populate('userId', 'email lastActive')
    .sort('-lastActive');

    const users = activeProfiles.map(profile => ({
      _id: profile.userId._id,
      socialProfile: {
        displayName: profile.displayName,
        handle: profile.handle,
        avatar: profile.avatar,
        badges: profile.badges
      },
      lastActive: profile.lastActive
    }));

    res.json({ users });
  } catch (err) {
    console.error('Error fetching active users:', err);
    res.status(500).json({ error: 'Failed to fetch active users' });
  }
});

/**
 * POST /api/social/profile
 * Create or update social profile
 */
router.post('/profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      displayName,
      handle,
      bio,
      location,
      website,
      profession,
      company,
      credentials,
      interests,
      jurisdictions,
      socialLinks,
      privacy
    } = req.body;

    // Check if handle is taken (if creating new or changing)
    if (handle) {
      const existingHandle = await SocialProfile.findOne({ 
        handle: handle.toLowerCase(),
        userId: { $ne: req.user._id }
      });
      
      if (existingHandle) {
        return res.status(400).json({ error: 'Handle already taken' });
      }
    }

    let profile = await SocialProfile.findOne({ userId: req.user._id });
    
    if (profile) {
      // Update existing profile
      Object.assign(profile, {
        displayName: displayName || profile.displayName,
        handle: handle?.toLowerCase() || profile.handle,
        bio: bio !== undefined ? bio : profile.bio,
        location: location !== undefined ? location : profile.location,
        website: website !== undefined ? website : profile.website,
        profession: profession !== undefined ? profession : profile.profession,
        company: company !== undefined ? company : profile.company,
        credentials: credentials || profile.credentials,
        interests: interests || profile.interests,
        jurisdictions: jurisdictions || profile.jurisdictions,
        socialLinks: socialLinks || profile.socialLinks
      });
      
      // Update privacy settings if provided
      if (privacy) {
        profile.privacy = { ...profile.privacy, ...privacy };
      }
      
      // Sync badges from user
      profile.badges.kycVerified = req.user.profile?.kycVerified || false;
      profile.badges.emailVerified = !!req.user.email;
      profile.badges.walletVerified = req.user.wallets?.length > 0;
      
      await profile.save();
    } else {
      // Create new profile
      if (!displayName || !handle) {
        return res.status(400).json({ 
          error: 'Display name and handle are required for new profiles' 
        });
      }
      
      profile = await SocialProfile.create({
        userId: req.user._id,
        displayName,
        handle: handle.toLowerCase(),
        bio: bio || '',
        location: location || '',
        website: website || '',
        profession: profession || '',
        company: company || '',
        credentials: credentials || [],
        interests: interests || [],
        jurisdictions: jurisdictions || [],
        socialLinks: socialLinks || {},
        badges: {
          kycVerified: req.user.profile?.kycVerified || false,
          emailVerified: !!req.user.email,
          walletVerified: req.user.wallets?.length > 0
        }
      });
      
      // Link profile to user
      await User.findByIdAndUpdate(req.user._id, { 
        socialProfileId: profile._id 
      });
    }
    
    res.json({ 
      profile,
      message: 'Profile saved successfully'
    });
  } catch (err) {
    console.error('Error saving profile:', err);
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Handle already taken' });
    }
    res.status(500).json({ error: 'Failed to save profile' });
  }
});

/**
 * GET /api/social/profile/:handle
 * Get public profile by handle
 */
router.get('/profile/:handle', verifyAuth, kycRequired, async (req, res) => {
  try {
    const profile = await SocialProfile.findByHandle(req.params.handle);
    
    if (!profile || !profile.isActive) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    
    // Check if current user is connected
    const isConnection = await Connection.areConnected(req.user._id, profile.userId);
    const isOwner = profile.userId.toString() === req.user._id.toString();
    
    // Return full profile for owner, public profile for others
    if (isOwner) {
      return res.json({ profile, isOwner: true });
    }
    
    res.json({ 
      profile: profile.toPublicProfile(isConnection),
      isConnection,
      canMessage: profile.privacy.allowMessages === 'everyone' || 
                  (profile.privacy.allowMessages === 'connections' && isConnection),
      canConnect: profile.privacy.allowConnectionRequests
    });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * POST /api/social/profile/avatar
 * Upload avatar image
 */
router.post('/profile/avatar', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { avatar } = req.body; // Base64 or URL
    
    const profile = await SocialProfile.findOneAndUpdate(
      { userId: req.user._id },
      { avatar },
      { new: true }
    );
    
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    
    res.json({ avatar: profile.avatar });
  } catch (err) {
    console.error('Error updating avatar:', err);
    res.status(500).json({ error: 'Failed to update avatar' });
  }
});

/**
 * PUT /api/social/profile/privacy
 * Update privacy settings
 */
router.put('/profile/privacy', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { privacy } = req.body;
    
    const profile = await SocialProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { privacy } },
      { new: true }
    );
    
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    
    res.json({ 
      privacy: profile.privacy,
      message: 'Privacy settings updated'
    });
  } catch (err) {
    console.error('Error updating privacy:', err);
    res.status(500).json({ error: 'Failed to update privacy settings' });
  }
});

// ============================================
// DISCOVERY ROUTES
// ============================================

/**
 * GET /api/social/discover
 * Discover other members - includes both social profiles and early access users
 */
router.get('/discover', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { 
      interests, 
      jurisdictions, 
      search,
      page = 1, 
      limit = 20,
      source = 'all' // 'all', 'social', 'early'
    } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const results = [];
    let total = 0;
    
    // Search in social profiles if source is 'all' or 'social'
    if (source === 'all' || source === 'social') {
      const socialQuery = {
        'privacy.isDiscoverable': true,
        'badges.kycVerified': true,
        isActive: true,
        userId: { $ne: req.user._id } // Exclude self
      };
      
      if (interests) {
        socialQuery.interests = { $in: interests.split(',') };
      }
      if (jurisdictions) {
        socialQuery.jurisdictions = { $in: jurisdictions.split(',') };
      }
      
      let socialProfiles;
      
      if (search) {
        // Text search in social profiles
        socialProfiles = await SocialProfile.find({
          ...socialQuery,
          $or: [
            { displayName: new RegExp(search, 'i') },
            { handle: new RegExp(search, 'i') },
            { bio: new RegExp(search, 'i') }
          ]
        })
          .skip(source === 'social' ? skip : 0)
          .limit(parseInt(limit));
      } else {
        socialProfiles = await SocialProfile.find(socialQuery)
          .sort({ 'stats.connectionCount': -1, createdAt: -1 })
          .skip(source === 'social' ? skip : 0)
          .limit(parseInt(limit));
      }
      
      // Add social profiles to results
      socialProfiles.forEach(profile => {
        results.push({
          type: 'social',
          _id: profile._id,
          displayName: profile.displayName,
          handle: profile.handle,
          avatar: profile.avatar,
          bio: profile.bio,
          badges: profile.badges,
          interests: profile.interests,
          canConnect: true,
          profileUrl: `/community/profile/${profile.handle}`
        });
      });
      
      total += await SocialProfile.countDocuments(socialQuery);
    }
    
    // Search in early access waitlist if source is 'all' or 'early'
    if (source === 'all' || source === 'early') {
      const earlyQuery = {
        username: { $exists: true, $ne: null }
      };
      
      // Exclude current user by email if they're in waitlist
      const currentUser = await User.findById(req.user._id);
      if (currentUser?.email) {
        earlyQuery.email = { $ne: currentUser.email };
      }
      
      if (search) {
        // Search by username or email in waitlist
        earlyQuery.$or = [
          { username: new RegExp(search, 'i') },
          { email: new RegExp(search, 'i') }
        ];
      }
      
      const earlyUsers = await WaitlistEntry.find(earlyQuery)
        .select('username email isPremium points referralCount lastLoginAt')
        .sort({ points: -1, isPremium: -1, lastLoginAt: -1 })
        .skip(source === 'early' ? skip : results.length >= limit ? 0 : 0)
        .limit(source === 'early' ? parseInt(limit) : Math.max(0, parseInt(limit) - results.length));
      
      // Convert early users to profile format
      earlyUsers.forEach(user => {
        // Generate avatar initial from username
        const initial = user.username?.charAt(0).toUpperCase() || '?';
        
        results.push({
          type: 'early',
          _id: user._id,
          displayName: user.username,
          handle: user.username,
          avatar: null, // No avatar for early users
          avatarInitial: initial,
          bio: `Early Access Member${user.isPremium ? ' • Premium' : ''} • ${user.points || 0} points`,
          badges: {
            kycVerified: false,
            emailVerified: !!user.email,
            walletVerified: false,
            earlyAccess: true,
            premium: user.isPremium || false
          },
          interests: [],
          canConnect: false, // Can't connect until they have social profile
          needsProfile: true,
          profileUrl: null,
          referralCount: user.referralCount || 0,
          points: user.points || 0,
          lastActive: user.lastLoginAt
        });
      });
      
      total += await WaitlistEntry.countDocuments(earlyQuery);
    }
    
    // Sort combined results if searching across both
    if (source === 'all' && search) {
      results.sort((a, b) => {
        // Prioritize exact matches
        const aExact = a.handle?.toLowerCase() === search.toLowerCase() || 
                       a.displayName?.toLowerCase() === search.toLowerCase();
        const bExact = b.handle?.toLowerCase() === search.toLowerCase() || 
                       b.displayName?.toLowerCase() === search.toLowerCase();
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        
        // Then by type (social profiles first)
        if (a.type === 'social' && b.type !== 'social') return -1;
        if (a.type !== 'social' && b.type === 'social') return 1;
        
        // Then by activity/points
        return (b.points || 0) - (a.points || 0);
      });
    }
    
    // Paginate combined results for 'all' source
    const paginatedResults = source === 'all' 
      ? results.slice(skip, skip + parseInt(limit))
      : results;
    
    res.json({
      profiles: paginatedResults,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error discovering profiles:', err);
    res.status(500).json({ error: 'Failed to discover profiles' });
  }
});

/**
 * GET /api/social/check-handle/:handle
 * Check if handle is available
 */
router.get('/check-handle/:handle', verifyAuth, async (req, res) => {
  try {
    const { handle } = req.params;
    
    // Validate format
    if (!/^[a-z0-9_]{3,30}$/.test(handle.toLowerCase())) {
      return res.json({ 
        available: false, 
        reason: 'Handle must be 3-30 characters, alphanumeric and underscores only' 
      });
    }
    
    const existing = await SocialProfile.findOne({ 
      handle: handle.toLowerCase(),
      userId: { $ne: req.user._id }
    });
    
    res.json({ 
      available: !existing,
      handle: handle.toLowerCase()
    });
  } catch (err) {
    console.error('Error checking handle:', err);
    res.status(500).json({ error: 'Failed to check handle' });
  }
});

// ============================================
// CONNECTION ROUTES
// ============================================

/**
 * GET /api/social/connections
 * Get user's connections
 */
router.get('/connections', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { status = 'accepted', page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const query = {
      $or: [
        { requester: req.user._id },
        { recipient: req.user._id }
      ],
      status
    };
    
    const connections = await Connection.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('requester recipient', 'email profile socialProfileId')
      .sort({ acceptedAt: -1, createdAt: -1 });
    
    // Get social profiles for connections
    const connectionProfiles = await Promise.all(
      connections.map(async (conn) => {
        const otherUser = conn.requester._id.toString() === req.user._id.toString() 
          ? conn.recipient 
          : conn.requester;
        
        const socialProfile = await SocialProfile.findOne({ userId: otherUser._id });
        
        return {
          connectionId: conn._id,
          status: conn.status,
          connectionType: conn.connectionType,
          connectedAt: conn.acceptedAt || conn.createdAt,
          user: {
            _id: otherUser._id,
            profile: otherUser.profile
          },
          socialProfile: socialProfile?.toPublicProfile(true)
        };
      })
    );
    
    const total = await Connection.countDocuments(query);
    
    res.json({
      connections: connectionProfiles,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching connections:', err);
    res.status(500).json({ error: 'Failed to fetch connections' });
  }
});

/**
 * GET /api/social/connections/pending
 * Get pending connection requests
 */
router.get('/connections/pending', verifyAuth, kycRequired, async (req, res) => {
  try {
    const pending = await Connection.find({
      recipient: req.user._id,
      status: 'pending'
    })
      .populate('requester', 'email profile')
      .sort({ createdAt: -1 });
    
    const requests = await Promise.all(
      pending.map(async (conn) => {
        const socialProfile = await SocialProfile.findOne({ 
          userId: conn.requester._id 
        });
        
        return {
          connectionId: conn._id,
          message: conn.message,
          connectionType: conn.connectionType,
          requestedAt: conn.createdAt,
          requester: {
            _id: conn.requester._id,
            profile: conn.requester.profile
          },
          socialProfile: socialProfile?.toPublicProfile(false)
        };
      })
    );
    
    res.json({ requests });
  } catch (err) {
    console.error('Error fetching pending requests:', err);
    res.status(500).json({ error: 'Failed to fetch pending requests' });
  }
});

/**
 * POST /api/social/connections/request
 * Send connection request
 */
router.post('/connections/request', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { recipientId, message, connectionType = 'peer' } = req.body;
    
    if (!recipientId) {
      return res.status(400).json({ error: 'Recipient ID required' });
    }
    
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot connect with yourself' });
    }
    
    // Check if recipient exists and allows requests
    const recipientProfile = await SocialProfile.findOne({ userId: recipientId }).populate('userId');
    
    if (!recipientProfile) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    if (!recipientProfile.privacy.allowConnectionRequests) {
      return res.status(403).json({ error: 'User is not accepting connection requests' });
    }
    
    // Check for existing connection
    const existing = await Connection.getConnection(req.user._id, recipientId);
    
    if (existing) {
      if (existing.status === 'blocked') {
        return res.status(403).json({ error: 'Cannot send request' });
      }
      if (existing.status === 'accepted') {
        return res.status(400).json({ error: 'Already connected' });
      }
      if (existing.status === 'pending') {
        return res.status(400).json({ error: 'Request already pending' });
      }
    }
    
    const connection = await Connection.create({
      requester: req.user._id,
      recipient: recipientId,
      message: message?.substring(0, 500) || '',
      connectionType,
      status: 'pending'
    });
    
    // Send notification to recipient
    if (recipientProfile.userId && recipientProfile.userId.email) {
      // Get sender profile for name
      const senderProfile = await SocialProfile.findOne({ userId: req.user._id });
      const senderName = senderProfile ? senderProfile.displayName : (req.user.profile?.firstName || 'Someone');
      const senderHandle = senderProfile ? senderProfile.handle : 'user';

      // Fire and forget notification
      NotificationDispatcher.sendConnectionRequest({
        userId: recipientProfile.userId._id,
        userAddress: recipientProfile.userId.wallets?.[0]?.address, // Best effort
        toEmail: recipientProfile.userId.email,
        toName: recipientProfile.displayName,
        requesterName: senderName,
        requesterHandle: senderHandle,
        connectionType,
        message
      }).catch(err => console.error('Failed to send connection notification:', err));
    }
    
    res.json({ 
      connection,
      message: 'Connection request sent'
    });
  } catch (err) {
    console.error('Error sending request:', err);
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Connection already exists' });
    }
    res.status(500).json({ error: 'Failed to send request' });
  }
});

/**
 * POST /api/social/connections/:id/accept
 * Accept connection request
 */
router.post('/connections/:id/accept', verifyAuth, kycRequired, async (req, res) => {
  try {
    const connection = await Connection.findOne({
      _id: req.params.id,
      recipient: req.user._id,
      status: 'pending'
    });
    
    if (!connection) {
      return res.status(404).json({ error: 'Request not found' });
    }
    
    connection.status = 'accepted';
    connection.acceptedAt = new Date();
    await connection.save();
    
    // Update connection counts
    await SocialProfile.updateOne(
      { userId: req.user._id },
      { $inc: { 'stats.connectionCount': 1 } }
    );
    await SocialProfile.updateOne(
      { userId: connection.requester },
      { $inc: { 'stats.connectionCount': 1 } }
    );
    
    // Send notification to requester
    try {
      const requesterUser = await User.findById(connection.requester);
      if (requesterUser && requesterUser.email) {
        // Get accepter profile
        const accepterProfile = await SocialProfile.findOne({ userId: req.user._id });
        const accepterName = accepterProfile ? accepterProfile.displayName : 'A user';
        const accepterHandle = accepterProfile ? accepterProfile.handle : 'user';

        NotificationDispatcher.sendConnectionAccepted({
          userId: requesterUser._id,
          userAddress: requesterUser.wallets?.[0]?.address,
          toEmail: requesterUser.email,
          toName: requesterUser.profile?.firstName,
          accepterName,
          accepterHandle
        }).catch(err => console.error('Failed to send acceptance notification:', err));
      }
    } catch (e) {
      console.error('Error sending acceptance notification:', e);
    }
    
    res.json({ 
      connection,
      message: 'Connection accepted'
    });
  } catch (err) {
    console.error('Error accepting request:', err);
    res.status(500).json({ error: 'Failed to accept request' });
  }
});

/**
 * POST /api/social/connections/:id/reject
 * Reject connection request
 */
router.post('/connections/:id/reject', verifyAuth, kycRequired, async (req, res) => {
  try {
    const connection = await Connection.findOne({
      _id: req.params.id,
      recipient: req.user._id,
      status: 'pending'
    });
    
    if (!connection) {
      return res.status(404).json({ error: 'Request not found' });
    }
    
    connection.status = 'rejected';
    connection.rejectedAt = new Date();
    await connection.save();
    
    res.json({ message: 'Connection rejected' });
  } catch (err) {
    console.error('Error rejecting request:', err);
    res.status(500).json({ error: 'Failed to reject request' });
  }
});

/**
 * DELETE /api/social/connections/:id
 * Remove connection
 */
router.delete('/connections/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const connection = await Connection.findOne({
      _id: req.params.id,
      $or: [
        { requester: req.user._id },
        { recipient: req.user._id }
      ],
      status: 'accepted'
    });
    
    if (!connection) {
      return res.status(404).json({ error: 'Connection not found' });
    }
    
    await Connection.deleteOne({ _id: connection._id });
    
    // Update connection counts
    await SocialProfile.updateOne(
      { userId: connection.requester },
      { $inc: { 'stats.connectionCount': -1 } }
    );
    await SocialProfile.updateOne(
      { userId: connection.recipient },
      { $inc: { 'stats.connectionCount': -1 } }
    );
    
    res.json({ message: 'Connection removed' });
  } catch (err) {
    console.error('Error removing connection:', err);
    res.status(500).json({ error: 'Failed to remove connection' });
  }
});

/**
 * POST /api/social/connections/:id/block
 * Block a user
 */
router.post('/connections/:id/block', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }
    
    // Find or create connection record
    let connection = await Connection.getConnection(req.user._id, userId);
    
    if (connection) {
      // If was connected, decrement counts
      if (connection.status === 'accepted') {
        await SocialProfile.updateOne(
          { userId: connection.requester },
          { $inc: { 'stats.connectionCount': -1 } }
        );
        await SocialProfile.updateOne(
          { userId: connection.recipient },
          { $inc: { 'stats.connectionCount': -1 } }
        );
      }
      
      connection.status = 'blocked';
      connection.blockedAt = new Date();
      connection.blockedBy = req.user._id;
      await connection.save();
    } else {
      connection = await Connection.create({
        requester: req.user._id,
        recipient: userId,
        status: 'blocked',
        blockedAt: new Date(),
        blockedBy: req.user._id
      });
    }
    
    res.json({ message: 'User blocked' });
  } catch (err) {
    console.error('Error blocking user:', err);
    res.status(500).json({ error: 'Failed to block user' });
  }
});

export default router;

