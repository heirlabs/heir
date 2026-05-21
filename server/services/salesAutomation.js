import Lead from '../models/Lead.js';
import SwarmConversation from '../models/SwarmConversation.js';
import { createLogger } from '../utils/logger.js';
import { sendSwarmResponse, sendProposal } from './brevo.js';
import { executeToolsInResponse } from './swarmToolExecutor.js';
import Stripe from 'stripe';

const logger = createLogger('SalesAutomation');

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Swarm agent roster for routing
const AGENT_ROSTER = {
  // Faith/Cultural specialists
  islamic: 'islamic_scholar',
  muslim: 'islamic_scholar',
  sharia: 'islamic_scholar',
  faraid: 'islamic_scholar',
  jewish: 'jewish_scholar',
  halacha: 'jewish_scholar',
  kosher: 'jewish_scholar',
  hindu: 'hindu_advisor',
  christian: 'christian_advisor',
  chinese: 'chinese_advisor',
  japanese: 'japanese_advisor',
  african: 'african_customary_advisor',
  indigenous: 'indigenous_advisor',
  
  // Specialized needs
  crypto: 'digital_assets_specialist',
  bitcoin: 'digital_assets_specialist',
  nft: 'digital_assets_specialist',
  blockchain: 'digital_assets_specialist',
  tax: 'tax_specialist',
  '83b': 'tax_compliance_specialist',
  qsbs: 'tax_compliance_specialist',
  insurance: 'insurance_specialist',
  'real estate': 'real_estate_specialist',
  property: 'real_estate_specialist',
  business: 'business_succession_planner',
  succession: 'business_succession_planner',
  international: 'cross_border_specialist',
  'cross border': 'cross_border_specialist',
  trust: 'trust_officer',
  will: 'estate_attorney',
  probate: 'estate_attorney',
  
  // Accounting
  audit: 'audit_specialist',
  gaap: 'financial_reporting_specialist',
  ifrs: 'financial_reporting_specialist',
  portfolio: 'portfolio_management_specialist',
  derivatives: 'derivatives_specialist',
  bonds: 'fixed_income_specialist',
  equity: 'equity_specialist',
  
  // Legal bar subjects
  contract: 'contracts_specialist',
  evidence: 'evidence_specialist',
  constitutional: 'constitutional_law_specialist',
  tort: 'torts_specialist',
  negligence: 'torts_specialist',
  criminal: 'criminal_law_specialist',
};

// Estate value indicators for scoring
const ESTATE_VALUE_INDICATORS = {
  'million': 30,
  'millions': 40,
  'substantial': 20,
  'significant': 20,
  'high net worth': 40,
  'hnw': 40,
  'wealthy': 25,
  'large estate': 30,
  'multiple properties': 25,
  'business owner': 25,
  'founder': 30,
  'executive': 20,
  'ceo': 25,
  'cfo': 25,
};

// Urgency indicators for scoring
const URGENCY_INDICATORS = {
  'urgent': { score: 30, urgency: 'high' },
  'asap': { score: 30, urgency: 'immediate' },
  'immediately': { score: 35, urgency: 'immediate' },
  'dying': { score: 40, urgency: 'immediate' },
  'terminal': { score: 40, urgency: 'immediate' },
  'diagnosis': { score: 35, urgency: 'immediate' },
  'recently passed': { score: 30, urgency: 'high' },
  'death': { score: 25, urgency: 'high' },
  'inherited': { score: 20, urgency: 'medium' },
  'planning ahead': { score: 5, urgency: 'low' },
  'someday': { score: 0, urgency: 'low' },
};

/**
 * Score a lead based on email content
 */
export function scoreLead(content, existingScore = 0) {
  let score = existingScore;
  let urgency = 'low';
  let estateValue = 'unknown';
  const contentLower = content.toLowerCase();
  
  // Check estate value indicators
  for (const [indicator, points] of Object.entries(ESTATE_VALUE_INDICATORS)) {
    if (contentLower.includes(indicator)) {
      score += points;
      if (points >= 30) estateValue = '1m_plus';
      else if (points >= 20) estateValue = '500k_1m';
    }
  }
  
  // Check urgency indicators
  for (const [indicator, data] of Object.entries(URGENCY_INDICATORS)) {
    if (contentLower.includes(indicator)) {
      score += data.score;
      if (['immediate', 'high'].includes(data.urgency)) {
        urgency = data.urgency;
      } else if (urgency === 'low' && data.urgency === 'medium') {
        urgency = 'medium';
      }
    }
  }
  
  // Professional email domain bonus
  const professionalDomains = ['.com', '.co', '.io', '.ai', '.vc', '.capital', '.family'];
  if (professionalDomains.some(d => contentLower.includes(d))) {
    score += 5;
  }
  
  // Multiple needs = higher value lead
  const needsKeywords = ['will', 'trust', 'estate', 'tax', 'inheritance', 'beneficiary'];
  const matchedNeeds = needsKeywords.filter(k => contentLower.includes(k));
  score += matchedNeeds.length * 5;
  
  // Cap at 100
  score = Math.min(score, 100);
  
  return { score, urgency, estateValue };
}

/**
 * Determine the best agent for a lead based on content
 */
export function routeToAgent(content, lead) {
  const contentLower = content.toLowerCase();
  
  // Check for specific keywords that map to agents
  for (const [keyword, agentId] of Object.entries(AGENT_ROSTER)) {
    if (contentLower.includes(keyword)) {
      return agentId;
    }
  }
  
  // Check lead's framework preference
  if (lead.framework && lead.framework !== 'unknown') {
    const frameworkAgents = {
      islamic: 'islamic_scholar',
      jewish: 'jewish_scholar',
      hindu: 'hindu_advisor',
      christian: 'christian_advisor',
      chinese: 'chinese_advisor',
      japanese: 'japanese_advisor',
      african_customary: 'african_customary_advisor',
      indigenous: 'indigenous_advisor',
    };
    if (frameworkAgents[lead.framework]) {
      return frameworkAgents[lead.framework];
    }
  }
  
  // Default to lead wealth advisor for orchestration
  return 'lead_wealth_advisor';
}

/**
 * Detect needs from content
 */
export function detectNeeds(content) {
  const contentLower = content.toLowerCase();
  const needs = [];
  
  const needsMap = {
    will: ['will', 'testament', 'last wishes'],
    trust: ['trust', 'trustee', 'beneficiary trust'],
    smart_contract: ['smart contract', 'blockchain', 'crypto inheritance', 'nft'],
    tax_planning: ['tax', 'estate tax', 'gift tax', 'minimize taxes'],
    business_succession: ['business succession', 'sell my business', 'family business', 'transfer business'],
    cross_border: ['international', 'multiple countries', 'expat', 'overseas assets'],
    digital_assets: ['crypto', 'bitcoin', 'ethereum', 'nft', 'digital wallet'],
    insurance: ['life insurance', 'insurance policy', 'ilit'],
    consultation: ['advice', 'consult', 'help me understand', 'questions about'],
  };
  
  for (const [need, keywords] of Object.entries(needsMap)) {
    if (keywords.some(k => contentLower.includes(k))) {
      needs.push(need);
    }
  }
  
  return needs;
}

/**
 * Generate swarm response for a lead
 */
export async function generateSwarmResponse(lead, conversation, agentId) {
  try {
    // Build context from lead and conversation
    const context = {
      leadName: lead.name || lead.email.split('@')[0],
      leadEmail: lead.email,
      jurisdiction: lead.jurisdiction,
      framework: lead.framework,
      needs: lead.needs,
      estateValue: lead.estateValue,
      urgency: lead.urgency,
      previousMessages: conversation.messages.slice(-5).map(m => ({
        role: m.role,
        content: m.content.substring(0, 500)
      }))
    };
    
    // Get the latest user message
    const latestMessage = conversation.messages
      .filter(m => m.role === 'user')
      .pop();
    
    if (!latestMessage) {
      logger.warn('No user message found in conversation');
      return null;
    }
    
    // Call the swarm chat endpoint
    const swarmUrl = process.env.HEIR_API_BASE_URL || 'http://localhost:3001';
    const response = await fetch(`${swarmUrl}/api/swarm/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: buildSystemContext(context) },
          ...context.previousMessages,
          { role: 'user', content: latestMessage.content }
        ],
        agentId,
        userContext: {
          jurisdiction: lead.jurisdiction,
          legalFramework: lead.framework
        }
      })
    });
    
    if (!response.ok) {
      throw new Error(`Swarm chat failed: ${response.status}`);
    }
    
    const data = await response.json();
    const agentResponse = data?.data?.message;
    
    if (!agentResponse) {
      throw new Error('No response from swarm agent');
    }
    
    // Execute any tools invoked in the response
    const toolResults = await executeToolsInResponse(agentResponse, lead);
    
    // Add agent response to conversation
    await conversation.addAgentResponse(agentResponse, agentId, toolResults);
    
    return {
      response: agentResponse,
      toolResults,
      agentId
    };
    
  } catch (error) {
    logger.error('Error generating swarm response', { error: error.message });
    throw error;
  }
}

/**
 * Build system context for the agent
 */
function buildSystemContext(context) {
  return `You are responding to a potential client via email. Be professional, helpful, and concise.

CLIENT CONTEXT:
- Name: ${context.leadName}
- Email: ${context.leadEmail}
- Jurisdiction: ${context.jurisdiction || 'Not specified'}
- Framework: ${context.framework || 'Not specified'}
- Identified Needs: ${context.needs?.join(', ') || 'To be determined'}
- Estate Value Estimate: ${context.estateValue || 'Unknown'}
- Urgency Level: ${context.urgency || 'Normal'}

INSTRUCTIONS:
1. Address the client's questions directly
2. If you need more information, ask specific questions
3. When ready to help, use ||TOOL:tool_name|params|| to invoke platform actions
4. If the client seems ready to proceed, offer to schedule a consultation or provide pricing
5. Sign off professionally as their HEIR Advisor

AVAILABLE TOOLS:
- ||TOOL:heir_calculate_islamic|madhab:hanafi|...|| - Calculate Islamic inheritance
- ||TOOL:heir_calculate_common_law|...|| - Calculate common law distribution
- ||TOOL:legal_create_will|...|| - Generate will parameters
- ||TOOL:legal_create_living_trust|...|| - Generate trust structure
- ||TOOL:stripe_create_checkout|planId:PLAN_ID|| - Create payment link
- ||TOOL:heir_get_jurisdiction|code:COUNTRY_CODE|| - Get jurisdiction details`;
}

/**
 * Process an inbound email
 */
export async function processInboundEmail(lead, conversation, emailData) {
  try {
    const { subject, body, isNewLead } = emailData;
    const fullContent = `${subject}\n\n${body}`;
    
    // Score the lead
    const { score, urgency, estateValue } = scoreLead(fullContent, lead.score);
    lead.score = score;
    lead.urgency = urgency;
    if (estateValue !== 'unknown') lead.estateValue = estateValue;
    
    // Detect needs
    const detectedNeeds = detectNeeds(fullContent);
    lead.needs = [...new Set([...lead.needs, ...detectedNeeds])];
    
    // Route to appropriate agent
    const agentId = routeToAgent(fullContent, lead);
    lead.assignedAgent = agentId;
    
    // Move to qualified if score is high enough
    if (score >= 30 && lead.stage === 'new') {
      await lead.advanceStage('qualified', 'Auto-qualified based on score');
    }
    
    await lead.save();
    
    // Generate and send response
    const result = await generateSwarmResponse(lead, conversation, agentId);
    
    if (result?.response) {
      // Send response via email
      await sendSwarmResponse({
        toEmail: lead.email,
        toName: lead.name,
        agentName: getAgentDisplayName(agentId),
        responseContent: result.response,
        calculatorResults: result.toolResults?.filter(t => t.tool.includes('calculate')),
        subject: `Re: ${subject || 'Your HEIR Inquiry'}`
      });
      
      lead.totalResponses += 1;
      
      // Schedule follow-up if no response in 2 days
      lead.nextFollowUp = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      
      // Start automation sequence for new leads
      if (isNewLead) {
        lead.sequence = {
          name: 'new_lead',
          currentStep: 0,
          startedAt: new Date(),
          nextAction: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) // 2 days
        };
      }
      
      await lead.save();
    }
    
    logger.info('Processed inbound email', {
      leadId: lead._id,
      score,
      agentId,
      toolsUsed: result?.toolResults?.length || 0
    });
    
    return result;
    
  } catch (error) {
    logger.error('Error processing inbound email', { error: error.message });
    throw error;
  }
}

/**
 * Trigger a manual consultation
 */
export async function triggerConsultation(lead, conversation, agentId) {
  try {
    const targetAgent = agentId || lead.assignedAgent || 'lead_wealth_advisor';
    
    // Advance to consultation stage
    if (lead.stage === 'new' || lead.stage === 'qualified') {
      await lead.advanceStage('consultation', 'Manual consultation triggered');
    }
    
    // Generate response
    const result = await generateSwarmResponse(lead, conversation, targetAgent);
    
    return result;
    
  } catch (error) {
    logger.error('Error triggering consultation', { error: error.message });
    throw error;
  }
}

/**
 * Create Stripe checkout session for a lead
 */
export async function createCheckoutForLead(lead, planId) {
  if (!stripe) {
    throw new Error('Stripe not configured');
  }
  
  try {
    const APP_URL = process.env.APP_URL || 'https://heir.es';
    
    // Create or retrieve Stripe customer
    let customerId = lead.stripeCustomerId;
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: lead.email,
        name: lead.name,
        metadata: {
          leadId: lead._id.toString(),
          source: lead.source
        }
      });
      customerId = customer.id;
      lead.stripeCustomerId = customerId;
      await lead.save();
    }
    
    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [{ price: planId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${APP_URL}/welcome?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/pricing?lead=${lead._id}`,
      metadata: {
        leadId: lead._id.toString()
      },
      subscription_data: {
        metadata: {
          leadId: lead._id.toString()
        }
      }
    });
    
    // Track checkout session
    lead.checkoutSessions.push({
      sessionId: session.id,
      planId,
      status: 'pending'
    });
    
    // Advance to proposal stage
    if (lead.stage === 'consultation' || lead.stage === 'qualified') {
      await lead.advanceStage('proposal', 'Checkout session created');
    }
    
    await lead.save();
    
    // Send proposal email with checkout link
    await sendProposal({
      toEmail: lead.email,
      lead,
      plan: planId,
      checkoutUrl: session.url
    });
    
    logger.info('Created checkout session for lead', {
      leadId: lead._id,
      sessionId: session.id,
      planId
    });
    
    return session;
    
  } catch (error) {
    logger.error('Error creating checkout', { error: error.message });
    throw error;
  }
}

/**
 * Handle Stripe checkout completion (called from webhook)
 */
export async function handleCheckoutComplete(session) {
  try {
    const leadId = session.metadata?.leadId;
    if (!leadId) return;
    
    const lead = await Lead.findById(leadId);
    if (!lead) return;
    
    // Update checkout session status
    const checkoutIdx = lead.checkoutSessions.findIndex(
      c => c.sessionId === session.id
    );
    if (checkoutIdx >= 0) {
      lead.checkoutSessions[checkoutIdx].status = 'completed';
      lead.checkoutSessions[checkoutIdx].completedAt = new Date();
    }
    
    // Update lead
    lead.subscriptionId = session.subscription;
    lead.convertedAt = new Date();
    lead.totalRevenue += (session.amount_total || 0) / 100;
    
    // Advance to closed won
    await lead.advanceStage('closed_won', 'Subscription purchased');
    
    // Complete any active sequence
    if (lead.sequence?.name) {
      lead.sequence.completedAt = new Date();
    }
    
    await lead.save();
    
    logger.info('Lead converted', { leadId: lead._id, revenue: lead.totalRevenue });
    
  } catch (error) {
    logger.error('Error handling checkout complete', { error: error.message });
  }
}

/**
 * Get display name for an agent
 */
function getAgentDisplayName(agentId) {
  const displayNames = {
    lead_wealth_advisor: 'Lead Wealth Advisor',
    estate_attorney: 'Estate Planning Attorney',
    tax_specialist: 'Tax Specialist',
    islamic_scholar: 'Islamic Finance Scholar',
    jewish_scholar: 'Jewish Law Scholar',
    hindu_advisor: 'Hindu Law Advisor',
    christian_advisor: 'Christian Stewardship Advisor',
    digital_assets_specialist: 'Digital Assets Specialist',
    trust_officer: 'Trust Officer',
    // Add more as needed
  };
  
  return displayNames[agentId] || agentId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default {
  scoreLead,
  routeToAgent,
  detectNeeds,
  generateSwarmResponse,
  processInboundEmail,
  triggerConsultation,
  createCheckoutForLead,
  handleCheckoutComplete
};
