import Lead from '../models/Lead.js';
import SwarmConversation from '../models/SwarmConversation.js';
import { createLogger } from '../utils/logger.js';
import { sendSwarmResponse, sendProposal, sendFollowUp } from './brevo.js';
import { generateSwarmResponse, createCheckoutForLead } from './salesAutomation.js';

const logger = createLogger('AutomatedSequences');

/**
 * Sequence definitions with delay (in days) and actions
 */
export const SEQUENCES = {
  // New lead nurturing sequence
  new_lead: {
    name: 'New Lead Nurture',
    description: 'Initial engagement and qualification sequence',
    steps: [
      { delay: 0, action: 'qualify_and_respond', description: 'Initial response with qualification' },
      { delay: 2, action: 'follow_up_no_reply', description: 'Follow up if no response' },
      { delay: 5, action: 'value_content', description: 'Send valuable content (calculator, guide)' },
      { delay: 10, action: 'soft_proposal', description: 'Soft introduction of services' },
      { delay: 15, action: 'final_follow_up', description: 'Final follow-up before closing' },
      { delay: 20, action: 'close_inactive', description: 'Mark as cold if no engagement' },
    ]
  },
  
  // Post-consultation sequence
  consultation_completed: {
    name: 'Post-Consultation',
    description: 'Follow up after initial consultation',
    steps: [
      { delay: 0, action: 'send_proposal', description: 'Send pricing proposal' },
      { delay: 3, action: 'proposal_follow_up', description: 'Follow up on proposal' },
      { delay: 7, action: 'discount_offer', description: 'Limited time discount offer' },
      { delay: 14, action: 'last_chance', description: 'Last chance reminder' },
    ]
  },
  
  // Abandoned cart/checkout sequence
  cart_abandoned: {
    name: 'Abandoned Cart',
    description: 'Re-engage leads who started but didn\'t complete checkout',
    steps: [
      { delay: 0.25, action: 'cart_reminder', description: 'Quick reminder (6 hours)' }, // 6 hours
      { delay: 1, action: 'cart_support', description: 'Offer to help with questions' },
      { delay: 3, action: 'cart_incentive', description: 'Small incentive to complete' },
    ]
  },
  
  // High-value lead fast track
  high_value: {
    name: 'High-Value Fast Track',
    description: 'Accelerated sequence for high-score leads',
    steps: [
      { delay: 0, action: 'priority_response', description: 'Immediate priority response' },
      { delay: 0.5, action: 'schedule_call', description: 'Schedule direct consultation' },
      { delay: 1, action: 'personalized_proposal', description: 'Customized proposal' },
    ]
  },
  
  // Re-engagement sequence for cold leads
  reengagement: {
    name: 'Re-engagement',
    description: 'Win back inactive leads',
    steps: [
      { delay: 0, action: 'reengagement_intro', description: 'Re-introduction email' },
      { delay: 7, action: 'whats_new', description: 'New features/updates' },
      { delay: 14, action: 'special_offer', description: 'Special comeback offer' },
    ]
  }
};

/**
 * Action handlers for sequence steps
 */
const ACTION_HANDLERS = {
  /**
   * Initial qualification and response
   */
  qualify_and_respond: async (lead, conversation) => {
    // This is typically handled by processInboundEmail
    // but can be triggered manually
    if (!conversation) {
      conversation = new SwarmConversation({
        leadId: lead._id,
        channel: 'email',
        primaryAgentId: lead.assignedAgent || 'lead_wealth_advisor'
      });
      await conversation.save();
      lead.conversations.push(conversation._id);
      await lead.save();
    }
    
    const result = await generateSwarmResponse(lead, conversation, lead.assignedAgent);
    
    if (result?.response) {
      await sendSwarmResponse({
        toEmail: lead.email,
        toName: lead.name,
        agentName: lead.assignedAgent,
        responseContent: result.response,
        subject: 'Welcome to HEIR - Your Estate Planning Partner'
      });
    }
    
    return { success: true, action: 'qualify_and_respond' };
  },

  /**
   * Follow up when no response received
   */
  follow_up_no_reply: async (lead) => {
    // Check if lead has responded since last contact
    const recentConvo = await SwarmConversation.findOne({
      leadId: lead._id,
      'messages.role': 'user',
      updatedAt: { $gt: lead.lastContact }
    });
    
    if (recentConvo) {
      logger.info('Lead has responded, skipping follow-up', { leadId: lead._id });
      return { success: true, skipped: true, reason: 'Lead responded' };
    }
    
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'no_response',
      subject: 'Quick follow-up on your estate planning inquiry',
      content: `Hi ${lead.name || 'there'},

I wanted to follow up on my previous message about your estate planning needs.

I understand this is an important decision that takes time. I'm here to help whenever you're ready.

Is there any specific question I can answer for you?

Best regards,
Your HEIR Advisor`
    });
    
    return { success: true, action: 'follow_up_no_reply' };
  },

  /**
   * Send valuable content (calculator, guide)
   */
  value_content: async (lead) => {
    const content = getValueContentForLead(lead);
    
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'value_content',
      subject: content.subject,
      content: content.body,
      ctaUrl: content.ctaUrl,
      ctaText: content.ctaText
    });
    
    return { success: true, action: 'value_content', content: content.type };
  },

  /**
   * Soft proposal introduction
   */
  soft_proposal: async (lead) => {
    const pricing = getPricingForLead(lead);
    
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'soft_proposal',
      subject: 'How HEIR can help protect your legacy',
      content: `Hi ${lead.name || 'there'},

Based on your needs, I'd like to share how we can help:

${pricing.summary}

Our clients typically save ${pricing.savings} compared to traditional estate planning methods, while gaining the security of blockchain-based inheritance.

Would you like to learn more about how this works for your specific situation?

Best regards,
Your HEIR Advisor`,
      ctaUrl: `https://heir.es/pricing?lead=${lead._id}`,
      ctaText: 'View Plans'
    });
    
    return { success: true, action: 'soft_proposal' };
  },

  /**
   * Final follow-up before closing
   */
  final_follow_up: async (lead) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'final_follow_up',
      subject: 'One last thing...',
      content: `Hi ${lead.name || 'there'},

I hope my previous messages were helpful.

I wanted to reach out one more time in case you had any questions I could answer.

If this isn't the right time for estate planning, I completely understand. Feel free to reach out whenever you're ready - we'll be here.

Wishing you all the best,
Your HEIR Advisor`
    });
    
    return { success: true, action: 'final_follow_up' };
  },

  /**
   * Close inactive lead
   */
  close_inactive: async (lead) => {
    if (lead.totalResponses === 0) {
      lead.lostReason = 'no_response';
      await lead.advanceStage('closed_lost', 'No response to sequence');
      lead.sequence.completedAt = new Date();
      await lead.save();
      
      return { success: true, action: 'close_inactive', closed: true };
    }
    
    return { success: true, action: 'close_inactive', closed: false };
  },

  /**
   * Send pricing proposal
   */
  send_proposal: async (lead) => {
    const pricing = getPricingForLead(lead);
    
    await sendProposal({
      toEmail: lead.email,
      lead,
      plan: pricing.recommendedPlan,
      pricing: pricing.details
    });
    
    if (lead.stage === 'consultation') {
      await lead.advanceStage('proposal', 'Proposal sent');
    }
    
    return { success: true, action: 'send_proposal', plan: pricing.recommendedPlan };
  },

  /**
   * Follow up on proposal
   */
  proposal_follow_up: async (lead) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'proposal_follow_up',
      subject: 'Any questions about your proposal?',
      content: `Hi ${lead.name || 'there'},

I wanted to check in and see if you had any questions about the proposal I sent.

I'm happy to walk you through the details or adjust the plan to better fit your needs.

What would be most helpful for you right now?

Best regards,
Your HEIR Advisor`,
      ctaUrl: `https://heir.es/pricing?lead=${lead._id}`,
      ctaText: 'Review Proposal'
    });
    
    return { success: true, action: 'proposal_follow_up' };
  },

  /**
   * Limited time discount offer
   */
  discount_offer: async (lead) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'discount_offer',
      subject: 'Special offer for you - 20% off',
      content: `Hi ${lead.name || 'there'},

I'd like to offer you an exclusive 20% discount on any HEIR plan.

This offer is valid for the next 48 hours.

Use code: HEIR20 at checkout.

Let me know if you have any questions!

Best regards,
Your HEIR Advisor`,
      ctaUrl: `https://heir.es/pricing?lead=${lead._id}&discount=HEIR20`,
      ctaText: 'Claim Your Discount'
    });
    
    return { success: true, action: 'discount_offer' };
  },

  /**
   * Cart abandonment reminder
   */
  cart_reminder: async (lead) => {
    const lastCheckout = lead.checkoutSessions?.[lead.checkoutSessions.length - 1];
    
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'cart_reminder',
      subject: 'Complete your HEIR setup',
      content: `Hi ${lead.name || 'there'},

I noticed you started setting up your HEIR account but didn't complete the process.

Your session is still saved, and you can continue right where you left off.

Is there anything I can help with?

Best regards,
Your HEIR Advisor`,
      ctaUrl: lastCheckout?.sessionId ? 
        `https://heir.es/checkout/resume?session=${lastCheckout.sessionId}` :
        `https://heir.es/pricing?lead=${lead._id}`,
      ctaText: 'Continue Setup'
    });
    
    return { success: true, action: 'cart_reminder' };
  },

  /**
   * Cart support offer
   */
  cart_support: async (lead) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'cart_support',
      subject: 'Need help completing your setup?',
      content: `Hi ${lead.name || 'there'},

I wanted to reach out in case you ran into any issues during checkout.

Common questions I can help with:
- Which plan is right for your situation
- How the dead man's switch works
- Smart contract security details
- Payment options

Just reply to this email and I'll get back to you right away.

Best regards,
Your HEIR Advisor`
    });
    
    return { success: true, action: 'cart_support' };
  },

  /**
   * Priority response for high-value leads
   */
  priority_response: async (lead, conversation) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'priority',
      subject: 'Priority: Your HEIR consultation request',
      content: `Hi ${lead.name || 'there'},

Thank you for reaching out to HEIR. Given your specific needs, I've flagged your case for priority handling.

I'd like to schedule a personal consultation to discuss your estate planning requirements in detail.

Would any of these times work for you?
- [Morning slot]
- [Afternoon slot]
- [Evening slot]

Or let me know what time works best for you.

Best regards,
Your HEIR Senior Advisor`
    });
    
    return { success: true, action: 'priority_response' };
  },

  /**
   * Re-engagement intro
   */
  reengagement_intro: async (lead) => {
    await sendFollowUp({
      toEmail: lead.email,
      toName: lead.name,
      type: 'reengagement',
      subject: 'We\'ve missed you at HEIR',
      content: `Hi ${lead.name || 'there'},

It's been a while since we connected, and I wanted to check in.

Estate planning needs can change over time, and I'm here if you'd like to revisit your options.

A lot has improved at HEIR since we last spoke - would you like to see what's new?

Best regards,
Your HEIR Advisor`,
      ctaUrl: 'https://heir.es/whats-new',
      ctaText: 'See What\'s New'
    });
    
    return { success: true, action: 'reengagement_intro' };
  }
};

/**
 * Get appropriate value content based on lead's needs
 */
function getValueContentForLead(lead) {
  const frameworks = {
    islamic: {
      subject: 'Free Islamic Inheritance Calculator',
      body: `Hi ${lead.name || 'there'},

I thought you might find our Islamic Inheritance Calculator helpful.

It calculates Faraid shares according to all major madhabs (Hanafi, Shafi'i, Maliki, Hanbali, and Ja'fari).

Give it a try - it's completely free and requires no signup.`,
      ctaUrl: 'https://heir.es/calculators/islamic',
      ctaText: 'Try the Calculator',
      type: 'islamic_calculator'
    },
    jewish: {
      subject: 'Guide to Halacha-Compliant Estate Planning',
      body: `Hi ${lead.name || 'there'},

I've prepared a guide on creating estate plans that comply with both Halacha and civil law.

It covers important topics like the shtar chatzi zachar and how to navigate the bechor double portion.`,
      ctaUrl: 'https://heir.es/guides/jewish-estate-planning',
      ctaText: 'Read the Guide',
      type: 'jewish_guide'
    },
    default: {
      subject: 'Free Estate Planning Checklist',
      body: `Hi ${lead.name || 'there'},

I've put together a comprehensive estate planning checklist that covers the essentials.

It will help you understand what documents you need and what decisions to make.`,
      ctaUrl: 'https://heir.es/resources/estate-planning-checklist',
      ctaText: 'Download Checklist',
      type: 'general_checklist'
    }
  };
  
  return frameworks[lead.framework] || frameworks.default;
}

/**
 * Get pricing recommendation based on lead's needs
 */
function getPricingForLead(lead) {
  const hasComplexNeeds = lead.needs?.length > 3 || 
    lead.needs?.includes('business_succession') ||
    lead.needs?.includes('cross_border');
  
  const hasHighValue = ['1m_5m', '5m_10m', '10m_plus'].includes(lead.estateValue);
  
  let recommendedPlan = 'basic';
  if (hasHighValue || hasComplexNeeds) {
    recommendedPlan = 'estate';
  } else if (lead.needs?.includes('trust') || lead.needs?.length > 1) {
    recommendedPlan = 'family';
  }
  
  const plans = {
    basic: {
      name: 'Basic',
      price: '$29/month',
      summary: '2 trusts, 50 timer credits/month, $100 gas credits'
    },
    family: {
      name: 'Family',
      price: '$79/month',
      summary: '5 trusts, 200 timer credits/month, $500 gas credits'
    },
    estate: {
      name: 'Estate',
      price: '$199/month',
      summary: '20 trusts, unlimited timer credits, $5,000 gas credits'
    }
  };
  
  return {
    recommendedPlan,
    details: plans[recommendedPlan],
    summary: plans[recommendedPlan].summary,
    savings: '60-80%'
  };
}

/**
 * Process all due sequence actions
 */
export async function processSequences() {
  try {
    const dueLeads = await Lead.findDueSequenceActions();
    
    logger.info('Processing due sequence actions', { count: dueLeads.length });
    
    for (const lead of dueLeads) {
      try {
        await processLeadSequence(lead);
      } catch (error) {
        logger.error('Error processing lead sequence', { 
          leadId: lead._id, 
          error: error.message 
        });
      }
    }
    
    return { processed: dueLeads.length };
    
  } catch (error) {
    logger.error('Error processing sequences', { error: error.message });
    throw error;
  }
}

/**
 * Process a single lead's sequence
 */
async function processLeadSequence(lead) {
  const sequenceConfig = SEQUENCES[lead.sequence.name];
  if (!sequenceConfig) {
    logger.warn('Unknown sequence', { name: lead.sequence.name, leadId: lead._id });
    return;
  }
  
  const currentStep = sequenceConfig.steps[lead.sequence.currentStep];
  if (!currentStep) {
    // Sequence completed
    lead.sequence.completedAt = new Date();
    await lead.save();
    logger.info('Sequence completed', { leadId: lead._id, sequence: lead.sequence.name });
    return;
  }
  
  // Execute the action
  const handler = ACTION_HANDLERS[currentStep.action];
  if (!handler) {
    logger.warn('Unknown action handler', { action: currentStep.action });
    return;
  }
  
  // Get active conversation if needed
  let conversation = null;
  if (['qualify_and_respond', 'priority_response'].includes(currentStep.action)) {
    conversation = await SwarmConversation.findActiveForLead(lead._id);
  }
  
  const result = await handler(lead, conversation);
  
  logger.info('Sequence action executed', {
    leadId: lead._id,
    sequence: lead.sequence.name,
    step: lead.sequence.currentStep,
    action: currentStep.action,
    result
  });
  
  // Advance to next step
  lead.sequence.currentStep += 1;
  
  const nextStep = sequenceConfig.steps[lead.sequence.currentStep];
  if (nextStep) {
    // Schedule next action
    const nextActionDate = new Date();
    nextActionDate.setDate(nextActionDate.getDate() + nextStep.delay);
    lead.sequence.nextAction = nextActionDate;
  } else {
    // Sequence completed
    lead.sequence.completedAt = new Date();
  }
  
  await lead.save();
}

/**
 * Start a sequence for a lead
 */
export async function startSequence(lead, sequenceName) {
  const sequenceConfig = SEQUENCES[sequenceName];
  if (!sequenceConfig) {
    throw new Error(`Unknown sequence: ${sequenceName}`);
  }
  
  lead.sequence = {
    name: sequenceName,
    currentStep: 0,
    startedAt: new Date(),
    nextAction: new Date() // Start immediately
  };
  
  await lead.save();
  
  logger.info('Started sequence for lead', { leadId: lead._id, sequence: sequenceName });
  
  return lead.sequence;
}

/**
 * Pause a lead's sequence
 */
export async function pauseSequence(lead) {
  if (lead.sequence?.name && !lead.sequence.completedAt) {
    lead.sequence.pausedAt = new Date();
    await lead.save();
    logger.info('Paused sequence for lead', { leadId: lead._id });
  }
  return lead.sequence;
}

/**
 * Resume a paused sequence
 */
export async function resumeSequence(lead) {
  if (lead.sequence?.pausedAt) {
    lead.sequence.pausedAt = null;
    lead.sequence.nextAction = new Date(); // Resume immediately
    await lead.save();
    logger.info('Resumed sequence for lead', { leadId: lead._id });
  }
  return lead.sequence;
}

export default {
  SEQUENCES,
  processSequences,
  startSequence,
  pauseSequence,
  resumeSequence
};
