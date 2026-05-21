import express from 'express';
import crypto from 'crypto';
import Lead from '../models/Lead.js';
import SwarmConversation from '../models/SwarmConversation.js';
import { createLogger } from '../utils/logger.js';
import { verifyAuth } from '../middleware/auth.js';

const router = express.Router();
const logger = createLogger('SwarmInbound');

/**
 * Verify Brevo webhook signature
 */
function verifyBrevoSignature(req, res, next) {
  const secret = process.env.BREVO_INBOUND_WEBHOOK_SECRET;
  
  // Skip verification in development or if no secret configured
  if (!secret || process.env.NODE_ENV === 'development') {
    return next();
  }
  
  const signature = req.headers['x-brevo-signature'] || req.headers['x-sib-signature'];
  if (!signature) {
    logger.warn('Missing Brevo signature header');
    return res.status(401).json({ error: 'Missing signature' });
  }
  
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');
  
  if (signature !== expectedSignature) {
    logger.warn('Invalid Brevo signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  next();
}

/**
 * Extract email address from various formats
 * Handles: "Name <email@example.com>", "email@example.com", etc.
 */
function extractEmail(emailStr) {
  if (!emailStr) return null;
  const match = emailStr.match(/<([^>]+)>/) || emailStr.match(/([^\s<>]+@[^\s<>]+)/);
  return match ? match[1].toLowerCase().trim() : emailStr.toLowerCase().trim();
}

/**
 * Extract name from email string
 */
function extractName(emailStr) {
  if (!emailStr) return null;
  const match = emailStr.match(/^([^<]+)</);
  return match ? match[1].trim().replace(/["']/g, '') : null;
}

/**
 * POST /api/swarm/inbound/email
 * Brevo inbound parse webhook - receives emails sent to leads@heir.es
 */
router.post('/email', verifyBrevoSignature, async (req, res) => {
  try {
    const {
      From: from,
      To: to,
      Subject: subject,
      'Text-body': textBody,
      'Html-body': htmlBody,
      'Message-Id': messageId,
      'In-Reply-To': inReplyTo,
      References: references,
      Attachments: attachments
    } = req.body;
    
    logger.info('Received inbound email', { from, to, subject, messageId });
    
    const senderEmail = extractEmail(from);
    const senderName = extractName(from);
    
    if (!senderEmail) {
      logger.warn('Could not extract sender email', { from });
      return res.status(400).json({ error: 'Invalid sender email' });
    }
    
    // Find or create lead
    let lead = await Lead.findOne({ email: senderEmail });
    let isNewLead = false;
    
    if (!lead) {
      isNewLead = true;
      lead = new Lead({
        email: senderEmail,
        name: senderName,
        source: 'email',
        stage: 'new',
        lastContact: new Date()
      });
      await lead.save();
      logger.info('Created new lead from email', { leadId: lead._id, email: senderEmail });
    } else {
      lead.lastContact = new Date();
      lead.totalMessages += 1;
      await lead.save();
    }
    
    // Find existing conversation or create new one
    let conversation = await SwarmConversation.findActiveForLead(lead._id);
    
    if (!conversation) {
      conversation = new SwarmConversation({
        leadId: lead._id,
        channel: 'email',
        primaryAgentId: lead.assignedAgent || 'lead_wealth_advisor',
        emailThread: {
          subject: subject,
          inReplyTo: inReplyTo,
          references: references ? references.split(/\s+/) : []
        }
      });
    } else {
      // Update thread info
      if (inReplyTo) {
        conversation.emailThread.inReplyTo = inReplyTo;
      }
      if (references) {
        const newRefs = references.split(/\s+/);
        conversation.emailThread.references = [
          ...new Set([...conversation.emailThread.references, ...newRefs])
        ];
      }
    }
    
    // Add the user message
    const emailContent = textBody || htmlBody?.replace(/<[^>]*>/g, ' ').trim() || '';
    await conversation.addUserMessage(emailContent, {
      channel: 'email',
      emailMessageId: messageId
    });
    
    // Link conversation to lead
    if (!lead.conversations.includes(conversation._id)) {
      lead.conversations.push(conversation._id);
      await lead.save();
    }
    
    // Import and trigger sales automation (lazy import to avoid circular deps)
    const { processInboundEmail } = await import('../services/salesAutomation.js');
    
    // Process asynchronously - don't block webhook response
    setImmediate(async () => {
      try {
        await processInboundEmail(lead, conversation, {
          subject,
          body: emailContent,
          isNewLead,
          attachments: attachments?.length || 0
        });
      } catch (err) {
        logger.error('Error processing inbound email', { 
          error: err.message, 
          leadId: lead._id 
        });
      }
    });
    
    res.json({ 
      success: true, 
      leadId: lead._id,
      conversationId: conversation._id,
      isNewLead
    });
    
  } catch (error) {
    logger.error('Error handling inbound email', { error: error.message });
    res.status(500).json({ error: 'Failed to process email' });
  }
});

/**
 * POST /api/swarm/inbound/lead
 * Create a new lead manually (web form, API integration)
 */
router.post('/lead', async (req, res) => {
  try {
    const {
      email,
      name,
      phone,
      source = 'web',
      sourceDetails,
      jurisdiction,
      framework,
      needs,
      message,
      tags
    } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const normalizedEmail = email.toLowerCase().trim();
    
    // Check for existing lead
    let lead = await Lead.findOne({ email: normalizedEmail });
    
    if (lead) {
      // Update existing lead with new info
      if (name && !lead.name) lead.name = name;
      if (phone && !lead.phone) lead.phone = phone;
      if (jurisdiction && lead.jurisdiction === 'unknown') lead.jurisdiction = jurisdiction;
      if (framework && lead.framework === 'unknown') lead.framework = framework;
      if (needs?.length) {
        lead.needs = [...new Set([...lead.needs, ...needs])];
      }
      if (tags?.length) {
        lead.tags = [...new Set([...lead.tags, ...tags])];
      }
      lead.lastContact = new Date();
      await lead.save();
      
      logger.info('Updated existing lead', { leadId: lead._id });
    } else {
      // Create new lead
      lead = new Lead({
        email: normalizedEmail,
        name,
        phone,
        source,
        sourceDetails,
        jurisdiction,
        framework: framework || 'unknown',
        needs: needs || [],
        tags: tags || [],
        stage: 'new',
        lastContact: new Date()
      });
      await lead.save();
      
      logger.info('Created new lead', { leadId: lead._id, source });
    }
    
    // If message provided, create a conversation
    if (message) {
      const conversation = new SwarmConversation({
        leadId: lead._id,
        channel: source === 'telegram' ? 'telegram' : 'web',
        primaryAgentId: lead.assignedAgent || 'lead_wealth_advisor'
      });
      
      await conversation.addUserMessage(message, { channel: source });
      
      lead.conversations.push(conversation._id);
      await lead.save();
      
      // Trigger automation
      const { processInboundEmail } = await import('../services/salesAutomation.js');
      setImmediate(async () => {
        try {
          await processInboundEmail(lead, conversation, {
            subject: 'Web Inquiry',
            body: message,
            isNewLead: !lead.conversations.length
          });
        } catch (err) {
          logger.error('Error processing web lead', { error: err.message });
        }
      });
    }
    
    res.json({
      success: true,
      lead: {
        id: lead._id,
        email: lead.email,
        name: lead.name,
        stage: lead.stage,
        score: lead.score
      }
    });
    
  } catch (error) {
    logger.error('Error creating lead', { error: error.message });
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

/**
 * POST /api/swarm/inbound/consult/:leadId
 * Manually trigger a swarm consultation for a lead
 */
router.post('/consult/:leadId', verifyAuth, async (req, res) => {
  try {
    const { leadId } = req.params;
    const { message, agentId } = req.body;
    
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    // Find or create conversation
    let conversation = await SwarmConversation.findActiveForLead(lead._id);
    
    if (!conversation) {
      conversation = new SwarmConversation({
        leadId: lead._id,
        channel: 'api',
        primaryAgentId: agentId || lead.assignedAgent || 'lead_wealth_advisor'
      });
      await conversation.save();
      
      lead.conversations.push(conversation._id);
      await lead.save();
    }
    
    // Add message if provided
    if (message) {
      await conversation.addUserMessage(message, { channel: 'api' });
    }
    
    // Trigger consultation
    const { triggerConsultation } = await import('../services/salesAutomation.js');
    const result = await triggerConsultation(lead, conversation, agentId);
    
    res.json({
      success: true,
      conversationId: conversation._id,
      result
    });
    
  } catch (error) {
    logger.error('Error triggering consultation', { error: error.message });
    res.status(500).json({ error: 'Failed to trigger consultation' });
  }
});

/**
 * GET /api/swarm/inbound/pipeline
 * Get sales pipeline overview
 */
router.get('/pipeline', verifyAuth, async (req, res) => {
  try {
    const pipeline = await Lead.getPipelineSummary();
    
    // Get additional metrics
    const [dueFollowUps, dueSequences] = await Promise.all([
      Lead.countDocuments({ 
        nextFollowUp: { $lte: new Date() },
        stage: { $nin: ['closed_won', 'closed_lost'] }
      }),
      Lead.countDocuments({
        'sequence.nextAction': { $lte: new Date() },
        'sequence.completedAt': null,
        stage: { $nin: ['closed_won', 'closed_lost'] }
      })
    ]);
    
    res.json({
      success: true,
      pipeline,
      metrics: {
        dueFollowUps,
        dueSequences
      }
    });
    
  } catch (error) {
    logger.error('Error fetching pipeline', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch pipeline' });
  }
});

/**
 * GET /api/swarm/inbound/leads
 * List leads with filtering
 */
router.get('/leads', verifyAuth, async (req, res) => {
  try {
    const {
      stage,
      source,
      framework,
      minScore,
      maxScore,
      assignedAgent,
      limit = 50,
      offset = 0,
      sort = '-createdAt'
    } = req.query;
    
    const filter = {};
    if (stage) filter.stage = stage;
    if (source) filter.source = source;
    if (framework) filter.framework = framework;
    if (assignedAgent) filter.assignedAgent = assignedAgent;
    if (minScore || maxScore) {
      filter.score = {};
      if (minScore) filter.score.$gte = parseInt(minScore);
      if (maxScore) filter.score.$lte = parseInt(maxScore);
    }
    
    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .sort(sort)
        .skip(parseInt(offset))
        .limit(parseInt(limit))
        .select('-notes -stageHistory'),
      Lead.countDocuments(filter)
    ]);
    
    res.json({
      success: true,
      leads,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + leads.length < total
      }
    });
    
  } catch (error) {
    logger.error('Error listing leads', { error: error.message });
    res.status(500).json({ error: 'Failed to list leads' });
  }
});

/**
 * GET /api/swarm/inbound/leads/:leadId
 * Get single lead with conversations
 */
router.get('/leads/:leadId', verifyAuth, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.leadId)
      .populate('conversations');
    
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    res.json({ success: true, lead });
    
  } catch (error) {
    logger.error('Error fetching lead', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch lead' });
  }
});

/**
 * PATCH /api/swarm/inbound/leads/:leadId
 * Update lead details
 */
router.patch('/leads/:leadId', verifyAuth, async (req, res) => {
  try {
    const {
      name,
      phone,
      stage,
      assignedAgent,
      score,
      urgency,
      needs,
      tags,
      nextFollowUp,
      note
    } = req.body;
    
    const lead = await Lead.findById(req.params.leadId);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    if (name !== undefined) lead.name = name;
    if (phone !== undefined) lead.phone = phone;
    if (assignedAgent !== undefined) lead.assignedAgent = assignedAgent;
    if (score !== undefined) lead.score = score;
    if (urgency !== undefined) lead.urgency = urgency;
    if (needs !== undefined) lead.needs = needs;
    if (tags !== undefined) lead.tags = tags;
    if (nextFollowUp !== undefined) lead.nextFollowUp = nextFollowUp ? new Date(nextFollowUp) : null;
    
    // Handle stage change
    if (stage && stage !== lead.stage) {
      await lead.advanceStage(stage, `Manual update by ${req.user?.email || 'API'}`);
    }
    
    // Add note if provided
    if (note) {
      await lead.addNote(note, req.user?.email || 'API');
    }
    
    await lead.save();
    
    res.json({ success: true, lead });
    
  } catch (error) {
    logger.error('Error updating lead', { error: error.message });
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

/**
 * POST /api/swarm/inbound/leads/:leadId/checkout
 * Create Stripe checkout session for a lead
 */
router.post('/leads/:leadId/checkout', verifyAuth, async (req, res) => {
  try {
    const { planId } = req.body;
    
    if (!planId) {
      return res.status(400).json({ error: 'planId is required' });
    }
    
    const lead = await Lead.findById(req.params.leadId);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    const { createCheckoutForLead } = await import('../services/salesAutomation.js');
    const session = await createCheckoutForLead(lead, planId);
    
    res.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id
    });
    
  } catch (error) {
    logger.error('Error creating checkout', { error: error.message });
    res.status(500).json({ error: 'Failed to create checkout' });
  }
});

export default router;
