import { createLogger } from '../utils/logger.js';

const logger = createLogger('SwarmDelegationHandler');

/**
 * Delegation patterns recognized in agent responses
 */
const DELEGATION_PATTERNS = {
  // Within-swarm delegation: [DELEGATE:agent_id]
  DELEGATE: /\[DELEGATE:(\w+)\]/g,
  // Cross-swarm consultation patterns
  CONSULT_ACCOUNTING: /\[CONSULT_ACCOUNTING:(\w+)\]/g,
  CONSULT_LEGAL: /\[CONSULT_LEGAL:(\w+)\]/g,
  CONSULT_WEALTH: /\[CONSULT_WEALTH:(\w+)\]/g,
};

/**
 * Agent swarm mappings
 */
const SWARM_MAPPINGS = {
  wealth: [
    'lead_wealth_advisor', 'estate_attorney', 'tax_specialist', 'trust_officer',
    'wealth_manager', 'portfolio_manager', 'family_wealth_strategist', 'business_succession_planner',
    'philanthropy_advisor', 'private_banker', 'digital_assets_specialist', 'cross_border_specialist',
    'insurance_specialist', 'real_estate_specialist', 'secular_advisor', 'christian_advisor',
    'islamic_scholar', 'jewish_scholar', 'hindu_advisor', 'chinese_advisor',
    'japanese_advisor', 'african_customary_advisor', 'indigenous_advisor'
  ],
  accounting: [
    'lead_accounting_advisor', 'audit_specialist', 'financial_reporting_specialist',
    'regulatory_specialist', 'business_analysis_specialist', 'information_systems_specialist',
    'tax_compliance_specialist', 'ethics_specialist', 'quant_methods_specialist',
    'economics_specialist', 'financial_analysis_specialist', 'corporate_finance_specialist',
    'equity_specialist', 'fixed_income_specialist', 'derivatives_specialist',
    'alternatives_specialist', 'portfolio_management_specialist'
  ],
  legal: [
    'contracts_specialist', 'evidence_specialist', 'constitutional_law_specialist',
    'torts_specialist', 'real_property_specialist', 'civil_procedure_specialist',
    'criminal_law_specialist'
  ]
};

/**
 * Get the swarm type for an agent
 */
function getAgentSwarm(agentId) {
  for (const [swarm, agents] of Object.entries(SWARM_MAPPINGS)) {
    if (agents.includes(agentId)) {
      return swarm;
    }
  }
  return null;
}

/**
 * Check if an agent exists
 */
function agentExists(agentId) {
  return Object.values(SWARM_MAPPINGS).flat().includes(agentId);
}

/**
 * Parse delegation patterns from agent response
 * @param {string} response - The agent's response text
 * @returns {Array<{type: string, targetAgent: string, pattern: string}>} - Array of delegations found
 */
export { SWARM_MAPPINGS, getAgentSwarm, agentExists };

export function parseDelegations(response) {
  const delegations = [];

  if (!response || typeof response !== 'string') {
    return delegations;
  }

  // Check for direct delegation
  let match;
  while ((match = DELEGATION_PATTERNS.DELEGATE.exec(response)) !== null) {
    const targetAgent = match[1];
    if (agentExists(targetAgent)) {
      delegations.push({
        type: 'delegate',
        targetAgent,
        pattern: match[0],
        swarm: getAgentSwarm(targetAgent)
      });
    } else {
      logger.warn('Delegation to unknown agent', { targetAgent, pattern: match[0] });
    }
  }

  // Reset regex lastIndex
  DELEGATION_PATTERNS.DELEGATE.lastIndex = 0;

  // Check for accounting consultation
  while ((match = DELEGATION_PATTERNS.CONSULT_ACCOUNTING.exec(response)) !== null) {
    const targetAgent = match[1];
    if (SWARM_MAPPINGS.accounting.includes(targetAgent)) {
      delegations.push({
        type: 'consult_accounting',
        targetAgent,
        pattern: match[0],
        swarm: 'accounting'
      });
    } else {
      logger.warn('Consultation to unknown accounting agent', { targetAgent });
    }
  }
  DELEGATION_PATTERNS.CONSULT_ACCOUNTING.lastIndex = 0;

  // Check for legal consultation
  while ((match = DELEGATION_PATTERNS.CONSULT_LEGAL.exec(response)) !== null) {
    const targetAgent = match[1];
    if (SWARM_MAPPINGS.legal.includes(targetAgent)) {
      delegations.push({
        type: 'consult_legal',
        targetAgent,
        pattern: match[0],
        swarm: 'legal'
      });
    } else {
      logger.warn('Consultation to unknown legal agent', { targetAgent });
    }
  }
  DELEGATION_PATTERNS.CONSULT_LEGAL.lastIndex = 0;

  // Check for wealth consultation
  while ((match = DELEGATION_PATTERNS.CONSULT_WEALTH.exec(response)) !== null) {
    const targetAgent = match[1];
    if (SWARM_MAPPINGS.wealth.includes(targetAgent)) {
      delegations.push({
        type: 'consult_wealth',
        targetAgent,
        pattern: match[0],
        swarm: 'wealth'
      });
    } else {
      logger.warn('Consultation to unknown wealth agent', { targetAgent });
    }
  }
  DELEGATION_PATTERNS.CONSULT_WEALTH.lastIndex = 0;

  return delegations;
}

/**
 * Clean delegation patterns from response text for display
 * @param {string} response - The agent's response text
 * @returns {string} - Response with delegation patterns removed
 */
export function cleanDelegationPatterns(response) {
  if (!response) return response;

  let cleaned = response;

  // Remove all delegation patterns
  cleaned = cleaned.replace(DELEGATION_PATTERNS.DELEGATE, '');
  cleaned = cleaned.replace(DELEGATION_PATTERNS.CONSULT_ACCOUNTING, '');
  cleaned = cleaned.replace(DELEGATION_PATTERNS.CONSULT_LEGAL, '');
  cleaned = cleaned.replace(DELEGATION_PATTERNS.CONSULT_WEALTH, '');

  // Clean up extra whitespace
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();

  return cleaned;
}

/**
 * Execute a delegation by calling the target agent
 * @param {Object} delegation - The delegation object
 * @param {string} originalMessage - The user's original message
 * @param {Object} context - Additional context (session, user context, etc.)
 * @param {Function} chatHandler - Function to call the chat endpoint
 * @returns {Object} - The response from the delegated agent
 */
export async function executeDelegation(delegation, originalMessage, context, chatHandler) {
  const { targetAgent, type } = delegation;

  logger.info('Executing delegation', {
    type,
    targetAgent,
    sessionId: context.sessionId
  });

  try {
    // Build delegation context message
    const delegationContext = buildDelegationContext(delegation, context);

    // Call the target agent
    const response = await chatHandler({
      agentId: targetAgent,
      messages: [
        {
          role: 'system',
          content: `You are receiving a delegation from ${context.fromAgent || 'another agent'}. ${delegationContext}`
        },
        {
          role: 'user',
          content: originalMessage
        }
      ],
      sessionId: context.sessionId,
      userContext: context.userContext
    });

    return {
      success: true,
      delegation,
      response: response.data?.message || response.message,
      agentId: targetAgent,
      delegatedAt: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Delegation execution failed', {
      targetAgent,
      error: error.message
    });

    return {
      success: false,
      delegation,
      error: error.message,
      agentId: targetAgent
    };
  }
}

/**
 * Build context message for delegation
 */
function buildDelegationContext(delegation, context) {
  const contexts = [];

  if (context.previousAgentSummary) {
    contexts.push(`Previous agent summary: ${context.previousAgentSummary}`);
  }

  if (context.userContext?.jurisdiction) {
    contexts.push(`User jurisdiction: ${context.userContext.jurisdiction}`);
  }

  if (context.userContext?.legalFramework) {
    contexts.push(`Legal framework: ${context.userContext.legalFramework}`);
  }

  if (delegation.type.startsWith('consult_')) {
    contexts.push('This is a cross-swarm consultation. Provide your specialized expertise and return focus to the referring agent.');
  }

  return contexts.join(' ');
}

/**
 * Process all delegations in an agent response
 * @param {string} response - The agent's response
 * @param {string} originalMessage - The user's original message
 * @param {Object} context - Session and user context
 * @param {Function} chatHandler - Function to call chat endpoint
 * @returns {Object} - Processed result with all delegation responses
 */
export async function processDelegations(response, originalMessage, context, chatHandler) {
  const delegations = parseDelegations(response);

  if (delegations.length === 0) {
    return {
      hasDelegations: false,
      cleanedResponse: response,
      delegations: [],
      delegationResponses: []
    };
  }

  logger.info('Processing delegations', {
    count: delegations.length,
    agents: delegations.map(d => d.targetAgent)
  });

  const cleanedResponse = cleanDelegationPatterns(response);
  const delegationResponses = [];

  // Execute delegations sequentially to maintain conversation flow
  for (const delegation of delegations) {
    const result = await executeDelegation(
      delegation,
      originalMessage,
      {
        ...context,
        fromAgent: context.currentAgent,
        previousAgentSummary: cleanedResponse.substring(0, 200)
      },
      chatHandler
    );
    delegationResponses.push(result);
  }

  return {
    hasDelegations: true,
    cleanedResponse,
    delegations,
    delegationResponses,
    primaryAgent: context.currentAgent,
    delegatedAgents: delegations.map(d => d.targetAgent)
  };
}

/**
 * Create a delegation record for session tracking
 */
export function createDelegationRecord(fromAgent, toAgent, context, reason) {
  return {
    delegationId: `del_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    fromAgent,
    toAgent,
    fromSwarm: getAgentSwarm(fromAgent),
    toSwarm: getAgentSwarm(toAgent),
    context: context || '',
    reason: reason || '',
    timestamp: new Date().toISOString(),
    status: 'completed'
  };
}

/**
 * Format delegation chain for display
 */
export function formatDelegationChain(delegations) {
  if (!delegations || delegations.length === 0) {
    return '';
  }

  const chain = delegations.map((d, i) => {
    const arrow = i === 0 ? '' : ' \u2192 ';
    return `${arrow}${d.targetAgent}`;
  }).join('');

  return `Delegation chain: ${chain}`;
}

export default {
  parseDelegations,
  cleanDelegationPatterns,
  executeDelegation,
  processDelegations,
  createDelegationRecord,
  formatDelegationChain,
  getAgentSwarm,
  agentExists,
  SWARM_MAPPINGS
};
