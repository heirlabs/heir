import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import VipCertification from '../models/VipCertification.js';
import AdvisorProfile from '../models/AdvisorProfile.js';
import SocialProfile from '../models/SocialProfile.js';
import User from '../models/User.js';
import { logAudit } from '../middleware/auditLogger.js';
import agentService from '../services/agentService.js';
import { createLogger } from '../utils/logger.js';
import { vipCopilotLimiter, vipExamLimiter, generalLimiter } from '../middleware/rateLimiter.js';
import {
  trainingModules,
  examQuestions,
  vipTerms,
  VIP_EXAM_VERSION,
  VIP_TERMS_VERSION,
  VIP_MAX_EXAM_ATTEMPTS,
  getModuleById,
  gradeExam
} from '../data/vipTraining.js';

const router = express.Router();
const logger = createLogger('VIP');

// Rate limiting for exam submissions
const examAttemptTracker = new Map();
const EXAM_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour between attempts

/**
 * Middleware: Verify user is an active VIP
 */
async function requireVip(req, res, next) {
  try {
    const isVip = await VipCertification.isActiveVip(req.user._id);
    if (!isVip) {
      return res.status(403).json({ error: 'VIP certification required' });
    }
    
    // Attach certification to request
    req.vipCertification = await VipCertification.findByUserId(req.user._id);
    next();
  } catch (error) {
    logger.error('VIP verification failed', { error: error.message });
    res.status(500).json({ error: 'Failed to verify VIP status' });
  }
}

/**
 * Middleware: Verify user is admin
 */
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin' && req.user.role !== 'god') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// ============================================
// VIP Status & Eligibility
// ============================================

/**
 * GET /api/vip/me
 * Get current user's VIP status and certification progress
 */
router.get('/me', verifyAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get advisor profile
    const advisorProfile = await AdvisorProfile.findOne({ userId });
    
    // Check eligibility
    const eligibility = {
      isVerifiedAdvisor: advisorProfile?.verificationStatus === 'verified',
      hasAdvisorProfile: !!advisorProfile
    };
    
    // Get existing certification
    let certification = await VipCertification.findByUserId(userId);
    
    // If eligible but no certification, create placeholder
    if (eligibility.isVerifiedAdvisor && !certification) {
      certification = new VipCertification({
        userId,
        advisorProfileId: advisorProfile._id,
        status: 'not_started',
        training: {
          modules: trainingModules.map(m => ({
            moduleId: m.id,
            completedAt: null,
            score: null
          }))
        }
      });
      await certification.save();
    }
    
    // Build response
    const response = {
      eligible: eligibility.isVerifiedAdvisor,
      eligibilityDetails: eligibility,
      certification: certification ? {
        status: certification.status,
        isActive: certification.isActive,
        trainingProgress: certification.trainingProgress,
        trainingModules: certification.training.modules,
        examPassed: !!certification.exam.passedAt,
        examAttempts: certification.exam.attempts?.length || 0,
        remainingExamAttempts: certification.remainingExamAttempts,
        termsAccepted: !!certification.termsAcceptedAt,
        issuedAt: certification.issuedAt,
        expiresAt: certification.expiresAt,
        certificateId: certification.certificateId,
        stats: certification.stats
      } : null
    };
    
    res.json(response);
  } catch (error) {
    logger.error('Failed to get VIP status', { userId: req.user._id, error: error.message });
    res.status(500).json({ error: 'Failed to retrieve VIP status' });
  }
});

// ============================================
// Training
// ============================================

/**
 * GET /api/vip/training/modules
 * Get all training modules
 */
router.get('/training/modules', verifyAuth, async (req, res) => {
  try {
    const certification = await VipCertification.findByUserId(req.user._id);
    
    // Return modules with completion status
    const modulesWithStatus = trainingModules.map(module => {
      const userModule = certification?.training.modules.find(m => m.moduleId === module.id);
      return {
        ...module,
        completed: !!userModule?.completedAt,
        completedAt: userModule?.completedAt,
        score: userModule?.score
      };
    });
    
    res.json({
      modules: modulesWithStatus,
      totalModules: trainingModules.length,
      completedCount: modulesWithStatus.filter(m => m.completed).length
    });
  } catch (error) {
    logger.error('Failed to get training modules', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve training modules' });
  }
});

/**
 * GET /api/vip/training/modules/:moduleId
 * Get a specific training module content
 */
router.get('/training/modules/:moduleId', verifyAuth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const module = getModuleById(moduleId);
    
    if (!module) {
      return res.status(404).json({ error: 'Module not found' });
    }
    
    const certification = await VipCertification.findByUserId(req.user._id);
    const userModule = certification?.training.modules.find(m => m.moduleId === moduleId);
    
    res.json({
      ...module,
      completed: !!userModule?.completedAt,
      completedAt: userModule?.completedAt
    });
  } catch (error) {
    logger.error('Failed to get training module', { moduleId: req.params.moduleId, error: error.message });
    res.status(500).json({ error: 'Failed to retrieve training module' });
  }
});

/**
 * POST /api/vip/training/complete
 * Mark a training module as complete
 */
router.post('/training/complete', verifyAuth, async (req, res) => {
  try {
    const { moduleId, score } = req.body;
    
    if (!moduleId) {
      return res.status(400).json({ error: 'Module ID required' });
    }
    
    const module = getModuleById(moduleId);
    if (!module) {
      return res.status(404).json({ error: 'Module not found' });
    }
    
    let certification = await VipCertification.findByUserId(req.user._id);
    
    if (!certification) {
      return res.status(403).json({ error: 'Not eligible for VIP certification' });
    }
    
    // Complete the module
    await certification.completeModule(moduleId, score);
    
    // Log the completion
    await logAudit({
      entityType: 'vip',
      entityId: req.user._id.toString(),
      action: 'vip_training_complete',
      metadata: {
        moduleId,
        score,
        trainingProgress: certification.trainingProgress
      },
      severity: 'info'
    }, req);
    
    res.json({
      success: true,
      moduleId,
      trainingProgress: certification.trainingProgress,
      trainingComplete: certification.training.completedAt != null
    });
  } catch (error) {
    logger.error('Failed to complete training module', { error: error.message });
    res.status(500).json({ error: 'Failed to record module completion' });
  }
});

// ============================================
// Exam
// ============================================

/**
 * GET /api/vip/exam
 * Get exam info and questions (without answers)
 */
router.get('/exam', verifyAuth, async (req, res) => {
  try {
    const certification = await VipCertification.findByUserId(req.user._id);
    
    if (!certification) {
      return res.status(403).json({ error: 'Not eligible for VIP certification' });
    }
    
    // Check if training is complete
    if (!certification.training.completedAt) {
      return res.status(400).json({ 
        error: 'Training must be completed before taking the exam',
        trainingProgress: certification.trainingProgress
      });
    }
    
    // Check exam cooldown
    const lastAttemptKey = `${req.user._id}-exam`;
    const lastAttempt = examAttemptTracker.get(lastAttemptKey);
    const cooldownRemaining = lastAttempt ? Math.max(0, EXAM_COOLDOWN_MS - (Date.now() - lastAttempt)) : 0;
    
    // Return questions without correct answers
    const questions = examQuestions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options
    }));
    
    res.json({
      version: VIP_EXAM_VERSION,
      totalQuestions: questions.length,
      passingScore: 80,
      questions,
      attempts: certification.exam.attempts?.length || 0,
      maxAttempts: VIP_MAX_EXAM_ATTEMPTS,
      remainingAttempts: certification.remainingExamAttempts,
      passed: !!certification.exam.passedAt,
      cooldownRemaining: Math.ceil(cooldownRemaining / 1000) // in seconds
    });
  } catch (error) {
    logger.error('Failed to get exam', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve exam' });
  }
});

/**
 * POST /api/vip/exam/submit
 * Submit exam answers
 */
router.post('/exam/submit', verifyAuth, vipExamLimiter, async (req, res) => {
  try {
    const { answers } = req.body;
    
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Answers required' });
    }
    
    const certification = await VipCertification.findByUserId(req.user._id);
    
    if (!certification) {
      return res.status(403).json({ error: 'Not eligible for VIP certification' });
    }
    
    // Check if training is complete
    if (!certification.training.completedAt) {
      return res.status(400).json({ error: 'Training must be completed before taking the exam' });
    }
    
    // Check if already passed
    if (certification.exam.passedAt) {
      return res.status(400).json({ error: 'Exam already passed', passedAt: certification.exam.passedAt });
    }
    
    // Check remaining attempts
    if (certification.remainingExamAttempts <= 0) {
      return res.status(400).json({ error: 'No remaining exam attempts' });
    }
    
    // Check cooldown
    const lastAttemptKey = `${req.user._id}-exam`;
    const lastAttempt = examAttemptTracker.get(lastAttemptKey);
    if (lastAttempt && (Date.now() - lastAttempt) < EXAM_COOLDOWN_MS) {
      const waitTime = Math.ceil((EXAM_COOLDOWN_MS - (Date.now() - lastAttempt)) / 1000);
      return res.status(429).json({ 
        error: 'Please wait before attempting again',
        retryAfter: waitTime 
      });
    }
    
    // Grade the exam
    const result = gradeExam(answers);
    
    // Record the attempt
    certification.submitExamAttempt(result.score, VIP_EXAM_VERSION, answers);
    await certification.save();
    
    // Set cooldown
    examAttemptTracker.set(lastAttemptKey, Date.now());
    
    // Log the attempt
    await logAudit({
      entityType: 'vip',
      entityId: req.user._id.toString(),
      action: 'vip_exam_attempt',
      metadata: {
        score: result.score,
        passed: result.passed,
        attemptNumber: certification.exam.attempts.length
      },
      severity: result.passed ? 'info' : 'low'
    }, req);
    
    // If passed and terms accepted, auto-issue certification
    if (result.passed && certification.termsAcceptedAt) {
      await issueCertification(certification, req.user._id, req);
    }
    
    res.json({
      success: true,
      ...result,
      remainingAttempts: certification.remainingExamAttempts,
      canRetake: !result.passed && certification.remainingExamAttempts > 0
    });
  } catch (error) {
    logger.error('Failed to submit exam', { error: error.message });
    res.status(500).json({ error: 'Failed to process exam submission' });
  }
});

// ============================================
// Terms Acceptance
// ============================================

/**
 * GET /api/vip/terms
 * Get VIP terms and conditions
 */
router.get('/terms', verifyAuth, async (req, res) => {
  try {
    res.json(vipTerms);
  } catch (error) {
    logger.error('Failed to get terms', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve terms' });
  }
});

/**
 * POST /api/vip/terms/accept
 * Accept VIP terms and conditions
 */
router.post('/terms/accept', verifyAuth, async (req, res) => {
  try {
    const certification = await VipCertification.findByUserId(req.user._id);
    
    if (!certification) {
      return res.status(403).json({ error: 'Not eligible for VIP certification' });
    }
    
    certification.termsAcceptedAt = new Date();
    certification.termsVersion = VIP_TERMS_VERSION;
    await certification.save();
    
    // Log acceptance
    await logAudit({
      entityType: 'vip',
      entityId: req.user._id.toString(),
      action: 'vip_terms_accept',
      metadata: {
        termsVersion: VIP_TERMS_VERSION
      },
      severity: 'info'
    }, req);
    
    // If exam passed, auto-issue certification
    if (certification.exam.passedAt) {
      await issueCertification(certification, req.user._id, req);
    }
    
    res.json({
      success: true,
      termsAcceptedAt: certification.termsAcceptedAt,
      termsVersion: certification.termsVersion
    });
  } catch (error) {
    logger.error('Failed to accept terms', { error: error.message });
    res.status(500).json({ error: 'Failed to record terms acceptance' });
  }
});

// ============================================
// Certification Issuance/Revocation (Admin)
// ============================================

/**
 * Helper: Issue VIP certification
 */
async function issueCertification(certification, issuedBy, req) {
  await certification.issue(issuedBy);
  
  // Update social profile badge
  await SocialProfile.findOneAndUpdate(
    { userId: certification.userId },
    { 
      'badges.vipProvider': true,
      'badges.vipIssuedAt': certification.issuedAt
    }
  );
  
  // Log issuance
  await logAudit({
    entityType: 'vip',
    entityId: certification.userId.toString(),
    action: 'vip_issue',
    metadata: {
      certificateId: certification.certificateId,
      expiresAt: certification.expiresAt
    },
    severity: 'medium'
  }, req);
  
  logger.info('VIP certification issued', { 
    userId: certification.userId, 
    certificateId: certification.certificateId 
  });
}

/**
 * POST /api/vip/issue
 * Admin: Manually issue VIP certification
 */
router.post('/issue', verifyAuth, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }
    
    const certification = await VipCertification.findByUserId(userId);
    
    if (!certification) {
      return res.status(404).json({ error: 'VIP certification record not found' });
    }
    
    if (certification.status === 'certified') {
      return res.status(400).json({ error: 'Already certified', certificateId: certification.certificateId });
    }
    
    await issueCertification(certification, req.user._id, req);
    
    res.json({
      success: true,
      certificateId: certification.certificateId,
      issuedAt: certification.issuedAt,
      expiresAt: certification.expiresAt
    });
  } catch (error) {
    logger.error('Failed to issue certification', { error: error.message });
    res.status(500).json({ error: 'Failed to issue certification' });
  }
});

/**
 * POST /api/vip/revoke
 * Admin: Revoke VIP certification
 */
router.post('/revoke', verifyAuth, requireAdmin, async (req, res) => {
  try {
    const { userId, reason } = req.body;
    
    if (!userId || !reason) {
      return res.status(400).json({ error: 'User ID and reason required' });
    }
    
    const certification = await VipCertification.findByUserId(userId);
    
    if (!certification) {
      return res.status(404).json({ error: 'VIP certification record not found' });
    }
    
    if (certification.status === 'revoked') {
      return res.status(400).json({ error: 'Already revoked' });
    }
    
    await certification.revoke(req.user._id, reason);
    
    // Update social profile badge
    await SocialProfile.findOneAndUpdate(
      { userId },
      { 'badges.vipProvider': false }
    );
    
    // Log revocation
    await logAudit({
      entityType: 'vip',
      entityId: userId.toString(),
      action: 'vip_revoke',
      metadata: {
        reason,
        revokedBy: req.user._id.toString()
      },
      severity: 'high'
    }, req);
    
    logger.info('VIP certification revoked', { userId, reason });
    
    res.json({
      success: true,
      revokedAt: certification.revokedAt,
      reason
    });
  } catch (error) {
    logger.error('Failed to revoke certification', { error: error.message });
    res.status(500).json({ error: 'Failed to revoke certification' });
  }
});

// ============================================
// VIP Copilot Chat
// ============================================

// VIP Copilot system prompt
const VIP_COPILOT_SYSTEM_PROMPT = `You are the VIP Copilot, an AI assistant for Verified Inheritance Professionals (VIPs) on the HEIR.ES platform.

IMPORTANT DISCLAIMERS:
- You are a decision-support tool ONLY
- All outputs require professional review before client delivery
- You do NOT provide licensed legal, tax, or financial advice
- The VIP Professional is responsible for all advice given to clients

Your capabilities:
- Draft estate planning documents (wills, trusts, POAs)
- Generate checklists and action items
- Summarize client information
- Research jurisdiction-specific requirements
- Identify potential issues and considerations
- Answer questions about inheritance law concepts

When responding:
1. Always include relevant disclaimers for legal/financial content
2. Ask clarifying questions when jurisdiction or context is unclear
3. Format outputs clearly with sections and bullet points
4. Flag any areas requiring special professional attention
5. Never make definitive legal pronouncements - use "may", "could", "consider"

For document drafts, always note:
"[DRAFT - Requires professional review and customization before use]"

Current context will be provided by the VIP Professional. Maintain professionalism and focus on being a helpful research and drafting assistant.`;

/**
 * POST /api/vip/copilot/chat
 * VIP-only: Send message to copilot
 */
router.post('/copilot/chat', verifyAuth, requireVip, vipCopilotLimiter, async (req, res) => {
  try {
    const { message, sessionId, context } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message required' });
    }
    
    const userId = req.user._id.toString();
    const certification = req.vipCertification;
    
    // Get or create VIP agent
    let vipAgentId = req.user.vipAgentId;
    
    if (!vipAgentId) {
      // Create VIP agent for this provider
      try {
        const agent = await agentService.createAgent({
          name: `VIP-Copilot-${userId.slice(-8)}`,
          systemPrompt: VIP_COPILOT_SYSTEM_PROMPT,
          metadata: {
            type: 'vip_copilot',
            userId
          }
        });
        vipAgentId = agent.id || agent._id;
        
        // Save to user
        await User.findByIdAndUpdate(userId, { vipAgentId });
      } catch (agentError) {
        logger.error('Failed to create VIP agent', { error: agentError.message });
        // Fall back to using message with system prompt injected
        vipAgentId = null;
      }
    }
    
    let response;
    let activeSessionId = sessionId;
    
    if (vipAgentId) {
      // Use agent service
      if (!activeSessionId) {
        // Create new session
        const session = await agentService.createSession(vipAgentId, userId, {
          type: 'vip_copilot',
          context
        });
        activeSessionId = session.id || session._id;
      }
      
      // Build message with context
      let fullMessage = message;
      if (context) {
        fullMessage = `[Context: ${JSON.stringify(context)}]\n\n${message}`;
      }
      
      response = await agentService.sendMessage(activeSessionId, fullMessage);
    } else {
      // Fallback: Return helpful error
      response = {
        content: 'The VIP Copilot service is temporarily unavailable. Please try again later or contact support.',
        error: true
      };
    }
    
    // Record copilot session usage
    await certification.recordCopilotSession();
    
    // Log the interaction (without full message content for privacy)
    await logAudit({
      entityType: 'vip',
      entityId: userId,
      action: 'vip_copilot_chat',
      metadata: {
        sessionId: activeSessionId,
        messageLength: message.length,
        hasContext: !!context
      },
      severity: 'info'
    }, req);
    
    res.json({
      success: true,
      sessionId: activeSessionId,
      response: response.content || response.message || response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Copilot chat failed', { error: error.message });
    res.status(500).json({ error: 'Failed to process copilot request' });
  }
});

/**
 * POST /api/vip/copilot/draft
 * VIP-only: Generate a structured draft document
 */
router.post('/copilot/draft', verifyAuth, requireVip, vipCopilotLimiter, async (req, res) => {
  try {
    const { documentType, jurisdiction, clientInfo, requirements } = req.body;
    
    if (!documentType || !jurisdiction) {
      return res.status(400).json({ error: 'Document type and jurisdiction required' });
    }
    
    const userId = req.user._id.toString();
    const certification = req.vipCertification;
    
    // Build structured prompt for document generation
    const draftPrompt = `Generate a draft ${documentType} document.

Jurisdiction: ${jurisdiction}

Client Information:
${JSON.stringify(clientInfo || {}, null, 2)}

Requirements:
${requirements || 'Standard document with typical provisions'}

Please provide:
1. A complete draft with all necessary sections
2. Placeholders for information that needs to be filled in [IN BRACKETS]
3. Notes on jurisdiction-specific requirements
4. Any warnings or considerations for the VIP Professional

Remember: This is a DRAFT requiring professional review.`;

    let response;
    let vipAgentId = req.user.vipAgentId;
    
    if (vipAgentId) {
      const session = await agentService.createSession(vipAgentId, userId, {
        type: 'vip_draft',
        documentType,
        jurisdiction
      });
      response = await agentService.sendMessage(session.id || session._id, draftPrompt);
    } else {
      response = {
        content: 'The VIP Copilot service is temporarily unavailable.',
        error: true
      };
    }
    
    // Record usage
    await certification.recordCopilotSession();
    
    // Log draft generation
    await logAudit({
      entityType: 'vip',
      entityId: userId,
      action: 'vip_copilot_draft',
      metadata: {
        documentType,
        jurisdiction
      },
      severity: 'info'
    }, req);
    
    res.json({
      success: true,
      documentType,
      jurisdiction,
      draft: response.content || response.message || response,
      disclaimer: '[DRAFT - Requires professional review and customization before use]',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Draft generation failed', { error: error.message });
    res.status(500).json({ error: 'Failed to generate draft' });
  }
});

// ============================================
// Stats & Admin
// ============================================

/**
 * GET /api/vip/stats
 * Admin: Get VIP program statistics
 */
router.get('/stats', verifyAuth, requireAdmin, async (req, res) => {
  try {
    const [
      totalCertifications,
      certified,
      inProgress,
      revoked
    ] = await Promise.all([
      VipCertification.countDocuments(),
      VipCertification.countDocuments({ status: 'certified' }),
      VipCertification.countDocuments({ status: 'in_progress' }),
      VipCertification.countDocuments({ status: 'revoked' })
    ]);
    
    // Get aggregated usage stats
    const usageStats = await VipCertification.aggregate([
      { $match: { status: 'certified' } },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: '$stats.copilotSessionCount' },
          totalClients: { $sum: '$stats.clientsServed' },
          avgSessions: { $avg: '$stats.copilotSessionCount' }
        }
      }
    ]);
    
    res.json({
      totalCertifications,
      byStatus: {
        certified,
        inProgress,
        revoked,
        notStarted: totalCertifications - certified - inProgress - revoked
      },
      usage: usageStats[0] || { totalSessions: 0, totalClients: 0, avgSessions: 0 }
    });
  } catch (error) {
    logger.error('Failed to get VIP stats', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve statistics' });
  }
});

/**
 * GET /api/vip/certifications
 * Admin: List all VIP certifications
 */
router.get('/certifications', verifyAuth, requireAdmin, async (req, res) => {
  try {
    const { status, limit = 50, skip = 0 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    
    const certifications = await VipCertification.find(query)
      .populate('userId', 'email profile')
      .populate('advisorProfileId', 'title firm professionalType')
      .sort({ updatedAt: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit));
    
    const total = await VipCertification.countDocuments(query);
    
    res.json({
      certifications,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip)
    });
  } catch (error) {
    logger.error('Failed to list certifications', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve certifications' });
  }
});

export default router;
