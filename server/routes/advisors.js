import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { kycRequired, advisorRequired } from '../middleware/kycRequired.js';
import AdvisorProfile from '../models/AdvisorProfile.js';
import SocialProfile from '../models/SocialProfile.js';
import Connection from '../models/Connection.js';
import AdvisorMatchingService, { PROFESSIONAL_TYPES, LEGAL_SYSTEMS } from '../services/advisorMatchingService.js';
import NotificationDispatcher from '../services/notificationDispatcher.js';
import { 
  COUNTRIES, 
  US_STATES, 
  getJurisdictionRequirements 
} from '../data/jurisdictions.js';

const router = express.Router();

// ============================================
// MATCHING & RECOMMENDATION ROUTES
// ============================================

/**
 * GET /api/advisors/match
 * Get personalized advisor recommendations based on user's needs
 */
router.get('/match', verifyAuth, kycRequired, async (req, res) => {
  try {
    // Pass the full user object (works for both real users and dev bypass mock)
    const recommendations = await AdvisorMatchingService.getRecommendations(
      req.user,
      { limit: parseInt(req.query.limit) || 5 }
    );
    
    res.json(recommendations);
  } catch (err) {
    console.error('Error getting recommendations:', err);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

/**
 * POST /api/advisors/search
 * Advanced advisor search with filters
 */
router.post('/search', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      professionalType,
      country,
      state,
      specializations,
      languages,
      acceptingClients,
      consultationType,
      maxRate,
      sortBy,
      page = 1,
      limit = 20
    } = req.body;
    
    const filters = {
      professionalType,
      country,
      state,
      specializations,
      languages,
      acceptingClients,
      consultationType,
      maxRate,
      sortBy,
      skip: (parseInt(page) - 1) * parseInt(limit),
      limit: parseInt(limit)
    };
    
    const { advisors, total } = await AdvisorMatchingService.searchAdvisors(filters);
    
    res.json({
      advisors,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error searching advisors:', err);
    res.status(500).json({ error: 'Failed to search advisors' });
  }
});

/**
 * GET /api/advisors/professional-types
 * Get list of professional types with descriptions
 */
router.get('/professional-types', (req, res) => {
  const types = Object.entries(PROFESSIONAL_TYPES).map(([id, data]) => ({
    id,
    ...data
  }));
  res.json({ professionalTypes: types });
});

/**
 * GET /api/advisors/legal-systems
 * Get information about legal systems for jurisdictions
 */
router.get('/legal-systems', (req, res) => {
  res.json({ legalSystems: LEGAL_SYSTEMS });
});

/**
 * GET /api/advisors/jurisdictions
 * Get all supported jurisdictions
 */
router.get('/jurisdictions', (req, res) => {
  const countries = Object.entries(COUNTRIES).map(([code, data]) => ({
    code,
    name: data.name,
    legalSystem: data.legalSystem,
    hasStates: code === 'US'
  }));
  
  const usStates = Object.entries(US_STATES).map(([code, data]) => ({
    code,
    name: data.name,
    communityProperty: data.communityProperty,
    electronicWill: data.electronicWill
  }));
  
  res.json({ countries, usStates });
});

/**
 * GET /api/advisors/jurisdictions/:country/:state?
 * Get detailed jurisdiction requirements
 */
router.get('/jurisdictions/:country/:state?', (req, res) => {
  const { country, state } = req.params;
  const requirements = getJurisdictionRequirements(country, state);
  
  if (!requirements) {
    return res.status(404).json({ error: 'Jurisdiction not found' });
  }
  
  res.json(requirements);
});

/**
 * GET /api/advisors/by-jurisdiction/:country/:state?
 * Get advisors licensed in a specific jurisdiction
 */
router.get('/by-jurisdiction/:country/:state?', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { country, state } = req.params;
    const { professionalType, page = 1, limit = 20 } = req.query;
    
    const query = {
      verificationStatus: 'verified',
      isActive: true,
      acceptingClients: true,
      jurisdictions: {
        $elemMatch: {
          country,
          isLicensed: true,
          ...(state && { state })
        }
      }
    };
    
    if (professionalType) {
      query.professionalType = professionalType;
    }
    
    const advisors = await AdvisorProfile.find(query)
      .populate('socialProfileId', 'displayName handle avatar bio badges')
      .sort({ isFeatured: -1, 'stats.rating': -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    
    const total = await AdvisorProfile.countDocuments(query);
    
    // Get legal system for this jurisdiction
    const legalSystem = AdvisorMatchingService.getLegalSystem(country);
    
    res.json({
      advisors,
      jurisdiction: { country, state, legalSystem },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching advisors by jurisdiction:', err);
    res.status(500).json({ error: 'Failed to fetch advisors' });
  }
});

/**
 * GET /api/advisors/team-builder
 * Build a complete advisory team for the user
 */
router.get('/team-builder', verifyAuth, kycRequired, async (req, res) => {
  try {
    const recommendations = await AdvisorMatchingService.getRecommendations(
      req.user,
      { limit: 3 } // Top 3 for each type
    );
    
    // Structure as a team
    const team = {
      critical: recommendations.recommendations.filter(r => r.priority === 'critical'),
      recommended: recommendations.recommendations.filter(r => r.priority === 'high' || r.priority === 'recommended'),
      optional: recommendations.recommendations.filter(r => r.priority === 'optional'),
      jurisdiction: recommendations.jurisdiction,
      userNeeds: recommendations.userNeeds
    };
    
    res.json(team);
  } catch (err) {
    console.error('Error building team:', err);
    res.status(500).json({ error: 'Failed to build advisory team' });
  }
});

/**
 * GET /api/advisors
 * Get verified advisors directory
 */
router.get('/', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      specializations,
      country,
      state,
      languages,
      acceptingClients,
      sortBy = 'rating',
      page = 1,
      limit = 20
    } = req.query;
    
    const filters = {
      skip: (parseInt(page) - 1) * parseInt(limit),
      limit: parseInt(limit),
      sortBy
    };
    
    if (specializations) {
      filters.specializations = specializations.split(',');
    }
    if (country) {
      filters.jurisdiction = { country };
      if (state) {
        filters.jurisdiction.state = state;
      }
    }
    if (languages) {
      filters.languages = languages.split(',');
    }
    if (acceptingClients !== undefined) {
      filters.acceptingClients = acceptingClients === 'true';
    }
    
    const advisors = await AdvisorProfile.findVerified(filters);
    
    const total = await AdvisorProfile.countDocuments({
      verificationStatus: 'verified',
      isActive: true
    });
    
    res.json({
      advisors,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching advisors:', err);
    res.status(500).json({ error: 'Failed to fetch advisors' });
  }
});

/**
 * GET /api/advisors/featured
 * Get featured advisors
 */
router.get('/featured', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisors = await AdvisorProfile.find({
      verificationStatus: 'verified',
      isActive: true,
      isFeatured: true,
      featuredUntil: { $gt: new Date() }
    })
      .limit(6)
      .populate('socialProfileId', 'displayName handle avatar bio')
      .sort({ 'stats.rating': -1 });
    
    res.json({ advisors });
  } catch (err) {
    console.error('Error fetching featured advisors:', err);
    res.status(500).json({ error: 'Failed to fetch featured advisors' });
  }
});

/**
 * GET /api/advisors/:id
 * Get single advisor profile
 */
router.get('/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findById(req.params.id)
      .populate('socialProfileId', 'displayName handle avatar bio badges stats')
      .populate('userId', 'email profile');
    
    if (!advisor || advisor.verificationStatus !== 'verified' || !advisor.isActive) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Filter out hidden reviews
    const visibleReviews = advisor.reviews.filter(r => !r.isHidden);
    
    res.json({
      advisor: {
        ...advisor.toObject(),
        reviews: visibleReviews
      }
    });
  } catch (err) {
    console.error('Error fetching advisor:', err);
    res.status(500).json({ error: 'Failed to fetch advisor' });
  }
});

/**
 * GET /api/advisors/me
 * Alias for /my-profile, returns current user's advisor profile
 */
router.get('/me', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id })
      .populate('socialProfileId', 'displayName handle avatar bio badges stats');
    
    if (!advisor) {
      return res.status(404).json({ 
        error: 'No advisor profile found',
        hasApplied: false
      });
    }
    
    res.json({ advisor });
  } catch (err) {
    console.error('Error fetching advisor profile:', err);
    res.status(500).json({ error: 'Failed to fetch advisor profile' });
  }
});

/**
 * GET /api/advisors/me/analytics
 * Get analytics for the advisor dashboard
 */
router.get('/me/analytics', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id });
    
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor profile not found' });
    }

    // Implement real analytics tracking
    const contactRequests = await Connection.countDocuments({ recipient: req.user._id, connectionType: 'advisor' });
    const views = advisor.stats?.views || 0;
    
    // We increment views on profile fetch, so we can use that.
    // Trends would require timeseries data, which we might not have yet.
    // For now, we return current snapshot.
    const analytics = {
      profileViews: views,
      searchAppearances: advisor.stats?.searchAppearances || 0,
      contactRequests,
      profileViewsTrend: 0, // Requires history
      searchTrend: 0,
      contactTrend: 0
    };
    
    res.json({ analytics });
  } catch (err) {
    console.error('Error fetching analytics:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

/**
 * GET /api/advisors/me/leads
 * Get leads (pending connection requests) for the advisor dashboard
 */
router.get('/me/leads', verifyAuth, kycRequired, async (req, res) => {
  try {
    const leads = await Connection.find({
      recipient: req.user._id,
      status: 'pending',
      // Include advisor requests specifically, or all pending requests
      connectionType: { $in: ['advisor', 'professional'] }
    })
    .populate('requester', 'email profile')
    .sort({ createdAt: -1 })
    .limit(20);
    
    const formattedLeads = leads.map(lead => ({
      _id: lead._id,
      name: lead.requester?.profile?.firstName 
        ? `${lead.requester.profile.firstName} ${lead.requester.profile.lastName || ''}`.trim()
        : 'Anonymous User',
      specialization: 'Estate Planning', // Placeholder, maybe derived from user needs
      createdAt: lead.createdAt,
      message: lead.message
    }));
    
    res.json({ leads: formattedLeads });
  } catch (err) {
    console.error('Error fetching leads:', err);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

/**
 * POST /api/advisors/apply
 * Apply to become a verified advisor
 */
router.post('/apply', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      professionalType,
      title,
      firm,
      firmWebsite,
      firmAddress,
      credentials,
      // Legacy fields
      licenseNumber,
      licenseState,
      licenseCountry,
      barAssociations,
      yearsExperience,
      education,
      specializations,
      practiceAreas,
      jurisdictions,
      languages,
      consultationType,
      consultationRate,
      consultationCurrency,
      bookingUrl,
      contactEmail,
      contactPhone
    } = req.body;
    
    // Check if already applied
    const existing = await AdvisorProfile.findOne({ userId: req.user._id });
    
    if (existing) {
      return res.status(400).json({ 
        error: 'You have already applied',
        status: existing.verificationStatus
      });
    }
    
    // Get social profile
    const socialProfile = await SocialProfile.findOne({ userId: req.user._id });
    
    if (!socialProfile) {
      return res.status(400).json({ 
        error: 'Please set up your social profile first',
        code: 'PROFILE_REQUIRED'
      });
    }
    
    // Validate required fields
    if (!professionalType) {
      return res.status(400).json({ error: 'Professional type is required' });
    }
    if (!title) {
      return res.status(400).json({ error: 'Professional title is required' });
    }
    if (!jurisdictions?.length) {
      return res.status(400).json({ error: 'At least one jurisdiction is required' });
    }
    
    // Validate professional type
    const validTypes = Object.keys(PROFESSIONAL_TYPES);
    if (!validTypes.includes(professionalType)) {
      return res.status(400).json({ 
        error: 'Invalid professional type',
        validTypes 
      });
    }
    
    // Validate years of experience (max 75 years - realistic upper bound)
    const yearsExp = parseInt(yearsExperience, 10);
    if (yearsExperience && (isNaN(yearsExp) || yearsExp < 0 || yearsExp > 75)) {
      return res.status(400).json({ 
        error: 'Years of experience must be between 0 and 75',
        code: 'INVALID_EXPERIENCE'
      });
    }
    
    // Flag high experience values for manual review
    const requiresManualReview = yearsExp > 50;
    
    const advisorProfile = await AdvisorProfile.create({
      userId: req.user._id,
      socialProfileId: socialProfile._id,
      professionalType,
      title,
      firm,
      firmWebsite,
      firmAddress,
      credentials: credentials || {},
      // Legacy fields
      licenseNumber,
      licenseState,
      licenseCountry,
      barAssociations: barAssociations || [],
      yearsExperience,
      education: education || [],
      specializations: specializations || [],
      practiceAreas: practiceAreas || [],
      jurisdictions: jurisdictions || [],
      languages: languages || [],
      consultationType: consultationType || ['video', 'phone'],
      consultationRate,
      consultationCurrency: consultationCurrency || 'USD',
      bookingUrl,
      contactEmail: contactEmail || req.user.email,
      contactPhone,
      verificationStatus: 'pending'
    });
    
    // Calculate initial completeness
    advisorProfile.calculateCompleteness();
    await advisorProfile.save();
    
    res.status(201).json({
      advisorProfile,
      message: 'Application submitted. We will verify your credentials shortly.',
      requiredCredentials: PROFESSIONAL_TYPES[professionalType]?.requiredCredentials || []
    });
  } catch (err) {
    console.error('Error applying:', err);
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

/**
 * GET /api/advisors/my-profile
 * Get current user's advisor profile
 */
router.get('/my-profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id })
      .populate('socialProfileId', 'displayName handle avatar');
    
    if (!advisor) {
      return res.status(404).json({ 
        error: 'No advisor profile found',
        hasApplied: false
      });
    }
    
    res.json({ advisor });
  } catch (err) {
    console.error('Error fetching advisor profile:', err);
    res.status(500).json({ error: 'Failed to fetch advisor profile' });
  }
});

/**
 * PUT /api/advisors/my-profile
 * Update advisor profile
 */
router.put('/my-profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id });
    
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor profile not found' });
    }
    
    const allowedUpdates = [
      'title', 'firm', 'firmWebsite', 'yearsExperience', 'education',
      'specializations', 'practiceAreas', 'jurisdictions', 'languages',
      'consultationType', 'consultationRate', 'consultationCurrency',
      'bookingUrl', 'contactEmail', 'contactPhone', 'acceptingClients'
    ];
    
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        advisor[field] = req.body[field];
      }
    });
    
    // Recalculate completeness
    advisor.calculateCompleteness();
    
    await advisor.save();
    
    res.json({ advisor });
  } catch (err) {
    console.error('Error updating advisor profile:', err);
    res.status(500).json({ error: 'Failed to update advisor profile' });
  }
});

/**
 * POST /api/advisors/:id/review
 * Leave a review for an advisor
 */
router.post('/:id/review', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { rating, title, content } = req.body;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    const advisor = await AdvisorProfile.findById(req.params.id);
    
    if (!advisor || advisor.verificationStatus !== 'verified') {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Check if user already reviewed
    const existingReview = advisor.reviews.find(
      r => r.reviewerId.toString() === req.user._id.toString()
    );
    
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this advisor' });
    }
    
    // Can't review yourself
    if (advisor.userId.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot review yourself' });
    }
    
    // Check if user has actually worked with advisor
    const hasConnection = await Connection.findOne({
      requester: req.user._id,
      recipient: advisor.userId,
      status: 'accepted'
    });
    
    advisor.reviews.push({
      reviewerId: req.user._id,
      rating,
      title: title?.substring(0, 100),
      content: content?.substring(0, 2000),
      isVerifiedClient: !!hasConnection
    });
    
    await advisor.updateRatingStats();
    
    res.json({ 
      message: 'Review submitted',
      stats: advisor.stats
    });
  } catch (err) {
    console.error('Error submitting review:', err);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

/**
 * POST /api/advisors/:id/review/:reviewId/respond
 * Respond to a review (advisors only)
 */
router.post('/:id/review/:reviewId/respond', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { content } = req.body;
    
    const advisor = await AdvisorProfile.findById(req.params.id);
    
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Only the advisor can respond
    if (advisor.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    const review = advisor.reviews.id(req.params.reviewId);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    review.response = {
      content: content?.substring(0, 1000),
      respondedAt: new Date()
    };
    
    await advisor.save();
    
    res.json({ message: 'Response added', review });
  } catch (err) {
    console.error('Error responding to review:', err);
    res.status(500).json({ error: 'Failed to respond to review' });
  }
});

// ============================================
// ADMIN ROUTES
// ============================================

/**
 * GET /api/advisors/admin/pending
 * Get pending advisor applications (admin only)
 */
router.get('/admin/pending', verifyAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'god') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const pending = await AdvisorProfile.find({
      verificationStatus: { $in: ['pending', 'under_review'] }
    })
      .populate('socialProfileId', 'displayName handle')
      .populate('userId', 'email profile')
      .sort({ createdAt: 1 });
    
    res.json({ applications: pending });
  } catch (err) {
    console.error('Error fetching pending applications:', err);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

/**
 * POST /api/advisors/admin/:id/verify
 * Verify or reject an advisor application (admin only)
 */
router.post('/admin/:id/verify', verifyAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'god') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { action, reason } = req.body; // 'approve' or 'reject'
    
    const advisor = await AdvisorProfile.findById(req.params.id);
    
    if (!advisor) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    if (action === 'approve') {
      advisor.verificationStatus = 'verified';
      advisor.verifiedAt = new Date();
      advisor.verifiedBy = req.user._id;
      
      // Update social profile badge
      await SocialProfile.findByIdAndUpdate(advisor.socialProfileId, {
        'badges.advisorVerified': true,
        'privacy.showInAdvisorDirectory': true
      });
    } else if (action === 'reject') {
      advisor.verificationStatus = 'rejected';
      advisor.rejectionReason = reason;
    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }
    
    await advisor.save();
    
    // Send notification to advisor
    try {
        const advisorUser = await (await import('../models/User.js')).default.findById(advisor.userId);
        if (advisorUser && advisorUser.email) {
            await NotificationDispatcher.sendCustomEmail({
                toEmail: advisorUser.email,
                toName: advisorUser.profile?.firstName || 'Advisor',
                subject: `Advisor Application Update: ${action === 'approve' ? 'Approved' : 'Rejected'}`,
                htmlContent: `
                    <h1>Application ${action === 'approve' ? 'Approved' : 'Rejected'}</h1>
                    <p>Your advisor application has been ${action}d.</p>
                    ${reason ? `<p>Reason: ${reason}</p>` : ''}
                `,
                textContent: `Your advisor application has been ${action}d.`
            });
        }
    } catch (e) {
        console.error('Failed to notify advisor', e);
    }
    
    res.json({  
      message: `Application ${action}ed`,
      advisor
    });
  } catch (err) {
    console.error('Error verifying advisor:', err);
    res.status(500).json({ error: 'Failed to process application' });
  }
});

/**
 * GET /api/advisors/specializations
 * Get list of available specializations
 */
router.get('/specializations', async (req, res) => {
  const specializations = [
    { id: 'estate_planning', name: 'Estate Planning', icon: '📜', description: 'Wills, trusts, and estate plans' },
    { id: 'crypto_assets', name: 'Cryptocurrency & Digital Assets', icon: '₿', description: 'Bitcoin, NFTs, and digital inheritance' },
    { id: 'real_estate', name: 'Real Estate', icon: '🏠', description: 'Property transfer and ownership' },
    { id: 'business_succession', name: 'Business Succession', icon: '🏢', description: 'Transferring business ownership' },
    { id: 'family_trusts', name: 'Family Trusts', icon: '👨‍👩‍👧‍👦', description: 'Protecting minor children and family' },
    { id: 'charitable_giving', name: 'Charitable Giving', icon: '🎁', description: 'Foundations and donor-advised funds' },
    { id: 'tax_planning', name: 'Tax Planning', icon: '📊', description: 'Minimizing estate and gift taxes' },
    { id: 'international_planning', name: 'International Planning', icon: '🌍', description: 'Cross-border estates and assets' },
    { id: 'islamic_inheritance', name: 'Islamic Inheritance Law', icon: '☪️', description: 'Sharia-compliant faraid planning' },
    { id: 'civil_law', name: 'Civil Law', icon: '⚖️', description: 'Forced heirship jurisdictions' },
    { id: 'common_law', name: 'Common Law', icon: '📚', description: 'Testamentary freedom jurisdictions' },
    { id: 'wealth_management', name: 'Wealth Management', icon: '💰', description: 'Investment and asset preservation' },
    { id: 'elder_law', name: 'Elder Law', icon: '👴', description: 'Aging, incapacity, and Medicare' },
    { id: 'probate', name: 'Probate', icon: '📋', description: 'Estate administration after death' },
    { id: 'asset_protection', name: 'Asset Protection', icon: '🛡️', description: 'Protecting assets from creditors' }
  ];
  
  // Include professional types
  const professionalTypes = Object.entries(PROFESSIONAL_TYPES).map(([id, data]) => ({
    id,
    name: data.name,
    icon: data.icon,
    description: data.description,
    requiredCredentials: data.requiredCredentials
  }));
  
  res.json({ specializations, professionalTypes });
});

// ============================================
// CREDENTIAL VERIFICATION ROUTES
// ============================================

/**
 * Credential Verifier Service URL
 */
const VERIFIER_SERVICE_URL = process.env.CREDENTIAL_VERIFIER_URL || 'http://localhost:3002';

/**
 * POST /api/advisors/verify-credentials
 * Trigger credential verification for an advisor
 */
router.post('/verify-credentials', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      credentialType,
      licenseNumber,
      jurisdiction, // { country, state }
      applicantName // { firstName, lastName }
    } = req.body;
    
    // Get advisor profile for the current user
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id });
    
    if (!advisor) {
      return res.status(404).json({ 
        error: 'Advisor profile not found',
        message: 'Please apply as an advisor first'
      });
    }
    
    // Validate required fields
    if (!credentialType || !licenseNumber || !jurisdiction?.country) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['credentialType', 'licenseNumber', 'jurisdiction.country']
      });
    }
    
    // Send verification request to microservice
    try {
      const response = await fetch(`${VERIFIER_SERVICE_URL}/api/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Secret': process.env.INTERNAL_SERVICE_SECRET || ''
        },
        body: JSON.stringify({
          advisorId: advisor._id.toString(),
          credentialType,
          licenseNumber,
          jurisdiction,
          applicantName: applicantName || {
            firstName: req.user.profile?.firstName,
            lastName: req.user.profile?.lastName
          }
        })
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Verification service error');
      }
      
      // Add pending verification to advisor profile
      await advisor.updateCredentialVerification({
        credentialType,
        licenseNumber,
        jurisdiction,
        status: 'pending',
        verificationJobId: result.jobId,
        verificationMethod: 'api'
      });
      
      res.json({
        message: 'Verification job queued',
        jobId: result.jobId,
        status: result.status
      });
      
    } catch (fetchError) {
      console.error('Verifier service error:', fetchError);
      
      // Fallback: Add as self-reported pending manual review
      await advisor.updateCredentialVerification({
        credentialType,
        licenseNumber,
        jurisdiction,
        status: 'manual_review',
        verificationMethod: 'self_reported',
        failureReason: 'Verification service unavailable'
      });
      
      res.status(202).json({
        message: 'Credential submitted for manual review',
        status: 'manual_review',
        reason: 'Automated verification temporarily unavailable'
      });
    }
    
  } catch (error) {
    console.error('Error triggering verification:', error);
    res.status(500).json({ error: 'Failed to initiate verification' });
  }
});

/**
 * GET /api/advisors/:id/verification-status
 * Get credential verification status for an advisor
 */
router.get('/:id/verification-status', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findById(req.params.id);
    
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Only allow advisor or admin to see verification details
    const isOwner = advisor.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin' || req.user.role === 'god';
    
    if (!isOwner && !isAdmin) {
      // Return limited info for other users
      return res.json({
        advisorId: advisor._id,
        overallStatus: advisor.verificationStatus,
        verifiedCredentialsCount: advisor.getVerifiedCredentialsCount(),
        isFullyVerified: advisor.verificationStatus === 'verified'
      });
    }
    
    // Return full verification details for owner/admin
    res.json({
      advisorId: advisor._id,
      overallStatus: advisor.verificationStatus,
      verifiedAt: advisor.verifiedAt,
      credentialVerifications: advisor.credentialVerifications || [],
      verifiedCredentialsCount: advisor.getVerifiedCredentialsCount(),
      needsReverification: advisor.getCredentialsNeedingReverification()
    });
    
  } catch (error) {
    console.error('Error fetching verification status:', error);
    res.status(500).json({ error: 'Failed to fetch verification status' });
  }
});

/**
 * POST /api/advisors/verification-callback
 * Webhook endpoint for verification service to report results
 */
router.post('/verification-callback', async (req, res) => {
  try {
    // Verify webhook signature
    const signature = req.headers['x-webhook-signature'];
    const webhookSecret = process.env.VERIFIER_WEBHOOK_SECRET || process.env.MAIN_APP_WEBHOOK_SECRET;
    
    if (webhookSecret && webhookSecret !== 'dev-secret') {
      const crypto = await import('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      
      if (signature !== expectedSignature) {
        console.warn('Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }
    }
    
    const { event, data } = req.body;
    
    if (event !== 'credential.verification.completed') {
      return res.status(400).json({ error: 'Unknown event type' });
    }
    
    const {
      advisorId,
      credentialType,
      licenseNumber,
      jurisdiction,
      status,
      verificationMethod,
      providerUsed,
      verifiedData,
      failureReason,
      completedAt
    } = data;
    
    // Find and update advisor profile
    const advisor = await AdvisorProfile.findById(advisorId);
    
    if (!advisor) {
      console.error('Advisor not found for callback:', advisorId);
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Update credential verification
    await advisor.updateCredentialVerification({
      credentialType,
      licenseNumber,
      jurisdiction,
      status,
      verificationMethod,
      providerUsed,
      verifiedAt: status === 'verified' ? new Date(completedAt) : undefined,
      verifiedBy: 'system',
      verifiedData,
      failureReason,
      lastChecked: new Date()
    });
    
    // Check if all required credentials are now verified
    // and update overall verification status if appropriate
    if (status === 'verified') {
      const allVerified = advisor.credentialVerifications?.every(
        c => c.status === 'verified'
      );
      
      if (allVerified && advisor.verificationStatus === 'pending') {
        // Auto-promote to under_review for admin final approval
        advisor.verificationStatus = 'under_review';
        await advisor.save();
      }
    }
    
    console.log(`Verification callback processed for advisor ${advisorId}: ${status}`);
    
    res.json({ success: true });
    
  } catch (error) {
    console.error('Error processing verification callback:', error);
    res.status(500).json({ error: 'Failed to process callback' });
  }
});

/**
 * GET /api/advisors/my-verifications
 * Get current user's credential verifications
 */
router.get('/my-verifications', verifyAuth, kycRequired, async (req, res) => {
  try {
    const advisor = await AdvisorProfile.findOne({ userId: req.user._id });
    
    if (!advisor) {
      return res.status(404).json({ 
        error: 'Advisor profile not found',
        hasProfile: false
      });
    }
    
    res.json({
      verifications: advisor.credentialVerifications || [],
      verifiedCount: advisor.getVerifiedCredentialsCount(),
      pendingCount: (advisor.credentialVerifications || []).filter(
        c => ['pending', 'in_progress', 'manual_review'].includes(c.status)
      ).length,
      needsReverification: advisor.getCredentialsNeedingReverification()
    });
    
  } catch (error) {
    console.error('Error fetching verifications:', error);
    res.status(500).json({ error: 'Failed to fetch verifications' });
  }
});

/**
 * POST /api/advisors/admin/trigger-verification/:id
 * Admin: Trigger verification for specific advisor credential (admin only)
 */
router.post('/admin/trigger-verification/:id', verifyAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'god') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { credentialType, licenseNumber, jurisdiction } = req.body;
    
    const advisor = await AdvisorProfile.findById(req.params.id)
      .populate('userId', 'profile');
    
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    
    // Send to verification service
    try {
      const response = await fetch(`${VERIFIER_SERVICE_URL}/api/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Secret': process.env.INTERNAL_SERVICE_SECRET || ''
        },
        body: JSON.stringify({
          advisorId: advisor._id.toString(),
          credentialType,
          licenseNumber,
          jurisdiction,
          applicantName: {
            firstName: advisor.userId?.profile?.firstName,
            lastName: advisor.userId?.profile?.lastName
          }
        })
      });
      
      const result = await response.json();
      
      res.json({
        message: 'Verification triggered',
        jobId: result.jobId,
        status: result.status
      });
      
    } catch (fetchError) {
      res.status(503).json({
        error: 'Verification service unavailable',
        message: fetchError.message
      });
    }
    
  } catch (error) {
    console.error('Error triggering admin verification:', error);
    res.status(500).json({ error: 'Failed to trigger verification' });
  }
});

export default router;

