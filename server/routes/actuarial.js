/**
 * Actuarial Routes
 * 
 * API endpoints for actuarial profile management and calculations,
 * powered by the MORBID Actuarial AI model.
 */

import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { kycRequired } from '../middleware/kycRequired.js';
import actuarialService from '../services/actuarialService.js';
import ActuarialProfile from '../models/ActuarialProfile.js';
import mongoose from 'mongoose';

const router = express.Router();

// ============================================
// PROFILE MANAGEMENT ROUTES
// ============================================

/**
 * POST /api/actuarial/profile
 * Create a new actuarial profile
 */
router.post('/profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const {
      subjectType = 'user',
      subjectId,
      firstName,
      lastName,
      demographics,
      consentGiven = false
    } = req.body;

    // Validate consent for new profiles
    if (!consentGiven) {
      return res.status(400).json({
        error: 'Consent required for actuarial analysis',
        code: 'CONSENT_REQUIRED',
        message: 'Please acknowledge the data usage terms to proceed'
      });
    }

    // Validate demographics
    if (!demographics?.birthDate) {
      return res.status(400).json({
        error: 'Birth date is required',
        code: 'MISSING_BIRTH_DATE'
      });
    }

    if (!demographics?.gender) {
      return res.status(400).json({
        error: 'Gender is required',
        code: 'MISSING_GENDER'
      });
    }

    const profile = await actuarialService.buildProfile({
      subjectType,
      subjectId: subjectId ? new mongoose.Types.ObjectId(subjectId) : req.user._id,
      firstName,
      lastName,
      demographics,
      consentGiven
    }, req.user._id);

    res.status(201).json({
      success: true,
      profile: profile.toObject(),
      summary: profile.getSummary()
    });
  } catch (err) {
    console.error('Error creating actuarial profile:', err);
    res.status(500).json({ 
      error: 'Failed to create actuarial profile',
      message: err.message 
    });
  }
});

/**
 * GET /api/actuarial/profile
 * Get all profiles owned by the current user
 */
router.get('/profile', verifyAuth, kycRequired, async (req, res) => {
  try {
    const profiles = await actuarialService.getUserProfiles(req.user._id);
    res.json({ profiles });
  } catch (err) {
    console.error('Error fetching profiles:', err);
    res.status(500).json({ error: 'Failed to fetch profiles' });
  }
});

/**
 * GET /api/actuarial/profile/:id
 * Get a specific actuarial profile
 */
router.get('/profile/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const profile = await actuarialService.getProfile(
      new mongoose.Types.ObjectId(req.params.id),
      req.user._id
    );

    res.json({
      profile: profile.toObject(),
      summary: profile.getSummary(),
      needsRefresh: profile.needsRefresh()
    });
  } catch (err) {
    console.error('Error fetching profile:', err);
    if (err.message === 'Profile not found') {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * PUT /api/actuarial/profile/:id
 * Update demographics and recalculate profile
 */
router.put('/profile/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const { demographics, firstName, lastName } = req.body;

    const profile = await actuarialService.updateDemographics(
      new mongoose.Types.ObjectId(req.params.id),
      { ...demographics, firstName, lastName },
      req.user._id
    );

    res.json({
      success: true,
      profile: profile.toObject(),
      summary: profile.getSummary()
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    if (err.message === 'Profile not found') {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

/**
 * DELETE /api/actuarial/profile/:id
 * Delete an actuarial profile
 */
router.delete('/profile/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const result = await actuarialService.deleteProfile(
      new mongoose.Types.ObjectId(req.params.id),
      req.user._id
    );

    res.json(result);
  } catch (err) {
    console.error('Error deleting profile:', err);
    if (err.message.includes('not found')) {
      return res.status(404).json({ error: 'Profile not found or not authorized' });
    }
    res.status(500).json({ error: 'Failed to delete profile' });
  }
});

/**
 * POST /api/actuarial/profile/:id/refresh
 * Refresh calculations for an existing profile
 */
router.post('/profile/:id/refresh', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    // Verify ownership first
    const existing = await ActuarialProfile.findOne({
      _id: req.params.id,
      ownerId: req.user._id
    });

    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = await actuarialService.refreshProfile(
      new mongoose.Types.ObjectId(req.params.id)
    );

    res.json({
      success: true,
      profile: profile.toObject(),
      summary: profile.getSummary()
    });
  } catch (err) {
    console.error('Error refreshing profile:', err);
    res.status(500).json({ error: 'Failed to refresh profile' });
  }
});

// ============================================
// CALCULATION ROUTES
// ============================================

/**
 * POST /api/actuarial/quick-estimate
 * Get a quick life expectancy estimate without creating a profile
 */
router.post('/quick-estimate', verifyAuth, async (req, res) => {
  try {
    const { demographics } = req.body;

    if (!demographics?.birthDate || !demographics?.gender) {
      return res.status(400).json({
        error: 'Birth date and gender are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const estimate = await actuarialService.quickEstimate(demographics);

    res.json({
      success: true,
      estimate,
      note: 'This estimate is based on population averages. Create a full profile for personalized analysis.'
    });
  } catch (err) {
    console.error('Error calculating estimate:', err);
    res.status(500).json({ error: 'Failed to calculate estimate' });
  }
});

/**
 * POST /api/actuarial/compare
 * Compare multiple actuarial profiles
 */
router.post('/compare', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { profileIds } = req.body;

    if (!Array.isArray(profileIds) || profileIds.length < 2) {
      return res.status(400).json({
        error: 'At least 2 profile IDs are required',
        code: 'INSUFFICIENT_PROFILES'
      });
    }

    // Validate all IDs
    const validIds = profileIds.filter(id => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== profileIds.length) {
      return res.status(400).json({
        error: 'One or more invalid profile IDs',
        code: 'INVALID_PROFILE_IDS'
      });
    }

    // Verify ownership of all profiles
    const ownedProfiles = await ActuarialProfile.find({
      _id: { $in: validIds.map(id => new mongoose.Types.ObjectId(id)) },
      ownerId: req.user._id
    });

    if (ownedProfiles.length !== validIds.length) {
      return res.status(403).json({
        error: 'You do not have access to all requested profiles',
        code: 'ACCESS_DENIED'
      });
    }

    const comparison = await actuarialService.compareProfiles(
      validIds.map(id => new mongoose.Types.ObjectId(id))
    );

    res.json({
      success: true,
      comparison
    });
  } catch (err) {
    console.error('Error comparing profiles:', err);
    res.status(500).json({ error: 'Failed to compare profiles' });
  }
});

/**
 * POST /api/actuarial/recommendations
 * Get estate planning recommendations based on actuarial data
 */
router.post('/recommendations', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { profileId, estateData } = req.body;

    if (!profileId || !mongoose.Types.ObjectId.isValid(profileId)) {
      return res.status(400).json({
        error: 'Valid profile ID is required',
        code: 'INVALID_PROFILE_ID'
      });
    }

    // Verify ownership
    const profile = await ActuarialProfile.findOne({
      _id: profileId,
      ownerId: req.user._id
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const recommendations = await actuarialService.getEstateRecommendations(
      new mongoose.Types.ObjectId(profileId),
      estateData || {}
    );

    res.json({
      success: true,
      recommendations
    });
  } catch (err) {
    console.error('Error getting recommendations:', err);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

/**
 * POST /api/actuarial/filings
 * Create a draft life insurance policy filing from actuarial context
 */
router.post('/filings', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { profileId, jurisdiction, filingData, options } = req.body;

    if (!jurisdiction?.state) {
      return res.status(400).json({
        error: 'Jurisdiction state is required',
        code: 'MISSING_JURISDICTION'
      });
    }

    if (!filingData) {
      return res.status(400).json({
        error: 'Filing data is required',
        code: 'MISSING_FILING_DATA'
      });
    }

    const filing = await actuarialService.createInsurancePolicyFilingDraft({
      userId: req.user._id,
      profileId,
      jurisdiction,
      filingData,
      options
    });

    res.status(201).json({
      success: true,
      filing: {
        id: filing._id,
        category: filing.category,
        filingType: filing.filingType,
        status: filing.status,
        jurisdiction: filing.jurisdiction,
        fees: filing.fees,
        createdAt: filing.createdAt,
        updatedAt: filing.updatedAt
      }
    });
  } catch (err) {
    console.error('Error creating insurance policy filing:', err);
    res.status(500).json({ error: 'Failed to create insurance policy filing' });
  }
});

// ============================================
// CHAT ROUTES
// ============================================

/**
 * POST /api/actuarial/chat
 * Conversational interface with MORBID Actuarial AI
 */
router.post('/chat', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { profileId, messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: 'Messages array is required',
        code: 'MISSING_MESSAGES'
      });
    }

    // Validate message format
    for (const msg of messages) {
      if (!msg.role || !msg.content) {
        return res.status(400).json({
          error: 'Each message must have role and content',
          code: 'INVALID_MESSAGE_FORMAT'
        });
      }
      if (!['user', 'assistant', 'system'].includes(msg.role)) {
        return res.status(400).json({
          error: 'Invalid message role',
          code: 'INVALID_ROLE'
        });
      }
    }

    // Verify profile ownership if provided
    if (profileId) {
      if (!mongoose.Types.ObjectId.isValid(profileId)) {
        return res.status(400).json({ error: 'Invalid profile ID' });
      }

      const profile = await ActuarialProfile.findOne({
        _id: profileId,
        ownerId: req.user._id
      });

      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }
    }

    const result = await actuarialService.chat(
      profileId ? new mongoose.Types.ObjectId(profileId) : null,
      messages,
      req.user._id
    );

    res.json({
      success: true,
      response: result.response,
      source: result.source,
      profileId: result.profileId
    });
  } catch (err) {
    console.error('Error in actuarial chat:', err);
    res.status(500).json({ error: 'Failed to process chat request' });
  }
});

/**
 * GET /api/actuarial/chat/history/:profileId
 * Get chat history for a profile
 */
router.get('/chat/history/:profileId', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.profileId)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const profile = await ActuarialProfile.findOne({
      _id: req.params.profileId,
      ownerId: req.user._id
    }).select('conversationHistory subjectName subjectType');

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({
      profileId: profile._id,
      subjectName: profile.subjectName,
      subjectType: profile.subjectType,
      messages: profile.conversationHistory || []
    });
  } catch (err) {
    console.error('Error fetching chat history:', err);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

/**
 * DELETE /api/actuarial/chat/history/:profileId
 * Clear chat history for a profile
 */
router.delete('/chat/history/:profileId', verifyAuth, kycRequired, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.profileId)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const result = await ActuarialProfile.findOneAndUpdate(
      { _id: req.params.profileId, ownerId: req.user._id },
      { $set: { conversationHistory: [] } },
      { new: true }
    );

    if (!result) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({
      success: true,
      message: 'Chat history cleared'
    });
  } catch (err) {
    console.error('Error clearing chat history:', err);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

// ============================================
// UTILITY ROUTES
// ============================================

/**
 * GET /api/actuarial/mortality-tables
 * Get available mortality tables
 */
router.get('/mortality-tables', verifyAuth, (req, res) => {
  res.json({
    tables: [
      {
        id: 'SSA_2024',
        name: 'Social Security Administration 2024',
        description: 'US population life tables from SSA',
        region: 'US',
        year: 2024
      },
      {
        id: 'SOA_CSO_2017',
        name: 'Society of Actuaries CSO 2017',
        description: 'Commissioners Standard Ordinary mortality table',
        region: 'US',
        year: 2017
      }
    ]
  });
});

/**
 * GET /api/actuarial/factors
 * Get information about life expectancy adjustment factors
 */
router.get('/factors', verifyAuth, (req, res) => {
  res.json({
    categories: [
      {
        id: 'demographic',
        name: 'Demographic Factors',
        factors: ['age', 'gender', 'country', 'region']
      },
      {
        id: 'health',
        name: 'Health Factors',
        factors: ['smokingStatus', 'healthRating', 'bmi']
      },
      {
        id: 'lifestyle',
        name: 'Lifestyle Factors',
        factors: ['occupation', 'exercise', 'diet']
      },
      {
        id: 'socioeconomic',
        name: 'Socioeconomic Factors',
        factors: ['education', 'income', 'maritalStatus']
      }
    ],
    note: 'More factors improve estimate accuracy. Minimum required: birthDate, gender, country.'
  });
});

/**
 * GET /api/actuarial/consent-text
 * Get the consent text for actuarial analysis
 */
router.get('/consent-text', (req, res) => {
  res.json({
    version: '1.0',
    title: 'Actuarial Analysis Consent',
    text: `By proceeding with actuarial analysis, you acknowledge and consent to the following:

1. **Data Usage**: Your demographic and health-related information will be used to calculate life expectancy estimates and risk assessments. This data is processed using the MORBID Actuarial AI model.

2. **Estimation Only**: Life expectancy estimates are statistical projections based on population data and are not predictions of actual lifespan. Individual outcomes vary significantly.

3. **Data Storage**: Actuarial profiles are stored securely and are accessible only to you. You can delete your profiles at any time.

4. **No Medical Advice**: This analysis does not constitute medical or financial advice. Consult qualified professionals for personalized guidance.

5. **Third-Party Processing**: Anonymized demographic data may be processed by third-party AI services (MORBID AI or HuggingFace) for calculations. No personally identifiable information is shared.

6. **Updates**: Your profile may be refreshed periodically as mortality tables and calculation methods are updated.`,
    acceptButton: 'I Understand and Consent',
    declineButton: 'Cancel'
  });
});

/**
 * GET /api/actuarial/stats
 * Get aggregate statistics (admin only in production)
 */
router.get('/stats', verifyAuth, async (req, res) => {
  try {
    // In production, restrict to admins
    if (process.env.NODE_ENV === 'production' && 
        req.user.role !== 'admin' && req.user.role !== 'god') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const stats = await ActuarialProfile.aggregate([
      {
        $group: {
          _id: null,
          totalProfiles: { $sum: 1 },
          userProfiles: {
            $sum: { $cond: [{ $eq: ['$subjectType', 'user'] }, 1, 0] }
          },
          beneficiaryProfiles: {
            $sum: { $cond: [{ $eq: ['$subjectType', 'beneficiary'] }, 1, 0] }
          },
          avgLifeExpectancy: { $avg: '$lifeExpectancy.estimatedYears' },
          staleProfiles: {
            $sum: { $cond: ['$isStale', 1, 0] }
          }
        }
      }
    ]);

    const qualityDistribution = await ActuarialProfile.aggregate([
      {
        $group: {
          _id: '$dataQuality',
          count: { $sum: 1 }
        }
      }
    ]);

    const riskDistribution = await ActuarialProfile.aggregate([
      {
        $group: {
          _id: '$riskAssessment.overallRisk',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      summary: stats[0] || {
        totalProfiles: 0,
        userProfiles: 0,
        beneficiaryProfiles: 0,
        avgLifeExpectancy: null,
        staleProfiles: 0
      },
      dataQualityDistribution: qualityDistribution,
      riskDistribution: riskDistribution
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;

