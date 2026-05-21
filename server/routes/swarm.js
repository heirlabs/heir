import express from 'express';
import fs from 'fs';
import path from 'path';
import { verifyAuth } from '../middleware/auth.js';
import swarmCreditService from '../services/swarmCreditService.js';
import { createLogger } from '../utils/logger.js';
import swarmActivityWs from './swarm-websocket.js';
import {
  parseDelegations,
  cleanDelegationPatterns,
  createDelegationRecord,
  getAgentSwarm
} from '../services/swarmDelegationHandler.js';
import { executeToolsInResponse } from '../services/swarmToolExecutor.js';
import SwarmSession from '../models/SwarmSession.js';

const router = express.Router();
const logger = createLogger('Swarm');

// Get available agents for swarm builder
router.get('/agents', async (req, res) => {
  try {
    const { category } = req.query;
    
    // Scan all swarm directories for agents
    const baseCharactersPath = path.join(process.cwd(), '..', 'eliza-service', 'characters');
    const swarmDirectories = ['heir-swarm', 'accounting-swarm', 'legal-swarm'];
    
    const agents = [];
    
    for (const swarmDir of swarmDirectories) {
      const agentsPath = path.join(baseCharactersPath, swarmDir);
      
      if (!fs.existsSync(agentsPath)) {
        console.warn(`Swarm directory not found: ${agentsPath}`);
        continue;
      }
      
      // Get all JSON files in the agents directory
      const agentFiles = fs.readdirSync(agentsPath)
        .filter(file => file.endsWith('.json'))
        .sort(); // Sort alphabetically for consistent order
      
      for (const file of agentFiles) {
        try {
          const agentPath = path.join(agentsPath, file);
          if (fs.existsSync(agentPath)) {
            const agentData = JSON.parse(fs.readFileSync(agentPath, 'utf-8'));
            
            // Extract relevant information for the builder
            const agent = {
              id: path.basename(file, '.json'),
            name: agentData.name || agentData.bio?.split('.')[0] || 'Unknown Agent',
            role: determineAgentRole(file, agentData),
            office: determineAgentOffice(file),
            color: determineAgentColor(file),
            bio: agentData.bio,
            style: agentData.style,
            adjectives: agentData.adjectives,
            topics: agentData.topics,
            category: determineAgentCategory(file)
          };
          
          // Filter by category if specified
          if (!category || agent.category === category) {
            agents.push(agent);
            }
          }
        } catch (error) {
          logger.warn(`Failed to load agent ${file}:`, error.message);
        }
      }
    }
    
    logger.info(`Loaded ${agents.length} agents for swarm builder from ${swarmDirectories.length} directories`, { category });
    
    res.json({
      success: true,
      data: {
        agents,
        categories: ['wealth', 'accounting', 'legal', 'faith', 'specialty'],
        total: agents.length
      }
    });
    
  } catch (error) {
    logger.error('Error loading agents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load available agents'
    });
  }
});

// Helper functions for agent categorization
function determineAgentRole(filename, agentData) {
  if (filename.includes('lead_') || filename.includes('orchestrator')) {
    return 'orchestrator';
  }
  if (filename.includes('advisor') || filename.includes('scholar')) {
    return 'faith_specialist';
  }
  if (filename.includes('accounting') || filename.includes('cpa') || filename.includes('cfa')) {
    return agentData.name?.includes('Lead') ? 'accounting_orchestrator' : 'cpa_specialist';
  }
  if (filename.includes('law') || filename.includes('legal') || filename.includes('attorney')) {
    return 'bar_specialist';
  }
  return 'specialist';
}

function determineAgentOffice(filename) {
  // Determine office location based on filename patterns
  if (filename.includes('accounting') || filename.includes('cpa') || filename.includes('tax') || filename.includes('audit')) {
    return 'ACC-' + filename.split('_')[0].toUpperCase();
  }
  if (filename.includes('law') || filename.includes('legal') || filename.includes('attorney') || filename.includes('contracts')) {
    return 'LAW-' + filename.split('_')[0].toUpperCase();
  }
  if (filename.includes('wealth') || filename.includes('estate') || filename.includes('trust')) {
    return 'WM-' + filename.split('_')[0].toUpperCase();
  }
  return 'SPEC-' + filename.split('_')[0].toUpperCase();
}

function determineAgentColor(filename) {
  // Assign colors based on agent type
  if (filename.includes('lead_')) return '#6366f1';
  if (filename.includes('wealth') || filename.includes('estate')) return '#059669';
  if (filename.includes('accounting') || filename.includes('tax')) return '#dc2626';
  if (filename.includes('legal') || filename.includes('attorney')) return '#7c2d12';
  if (filename.includes('islamic')) return '#16a34a';
  if (filename.includes('christian')) return '#2563eb';
  if (filename.includes('jewish')) return '#7c3aed';
  if (filename.includes('hindu')) return '#ea580c';
  if (filename.includes('chinese')) return '#dc2626';
  if (filename.includes('japanese')) return '#be123c';
  return '#6b7280';
}

function determineAgentCategory(filename) {
  if (filename.includes('accounting') || filename.includes('cpa') || filename.includes('cfa') || filename.includes('audit') || filename.includes('tax_compliance')) {
    return 'accounting';
  }
  if (filename.includes('legal') || filename.includes('attorney') || filename.includes('law') || filename.includes('contracts')) {
    return 'legal';
  }
  if (filename.includes('advisor') || filename.includes('scholar') || filename.includes('islamic') || filename.includes('christian') || filename.includes('jewish') || filename.includes('hindu') || filename.includes('chinese') || filename.includes('japanese') || filename.includes('african') || filename.includes('indigenous')) {
    return 'faith';
  }
  if (filename.includes('digital_assets') || filename.includes('real_estate') || filename.includes('insurance') || filename.includes('philanthropy') || filename.includes('cross_border')) {
    return 'specialty';
  }
  return 'wealth';
}

// Keep in-memory cache for fast lookups, but persist to DB
const sessionCache = new Map();

// Load rules files for context enrichment
const rulesCache = new Map();
function loadRulesForFramework(framework) {
  if (rulesCache.has(framework)) {
    return rulesCache.get(framework);
  }
  
  const frameworkMap = {
    'islamic': 'islamic/islamic-rules.md',
    'jewish': 'jewish/jewish-rules.md',
    'hindu': 'hindu/hindu-rules.md',
    'christian': 'christian/christian-rules.md',
    'chinese': 'chinese/chinese-rules.md',
    'japanese': 'japanese/japanese-rules.md',
    'african-customary': 'african-customary/african-customary-rules.md',
    'indigenous': 'indigenous/indigenous-rules.md',
    'common-law': 'common-law/common-law-rules.md',
    'civil-law': 'civil-law/civil-law-rules.md',
    'secular': 'secular/secular-rules.md',
  };
  
  const rulesPath = path.join(process.cwd(), 'heirtypes', 'rules', frameworkMap[framework] || '');
  
  try {
    if (fs.existsSync(rulesPath)) {
      const rules = fs.readFileSync(rulesPath, 'utf-8');
      // Cache the first 2000 characters to keep context manageable
      const truncatedRules = rules.substring(0, 2000);
      rulesCache.set(framework, truncatedRules);
      return truncatedRules;
    }
  } catch (error) {
    logger.warn('Failed to load rules file', { framework, error: error.message });
  }
  
  return null;
}

/**
 * Swarm agent registry - mirrors the plugin-heir SWARM_AGENTS
 */
const SWARM_AGENTS = [
  // Row A - Leadership & Legal
  { id: 'lead_wealth_advisor', name: 'Lead Wealth Advisor', role: 'orchestrator', office: 'A1', color: '#4F46E5' },
  { id: 'estate_attorney', name: 'Estate Planning Attorney', role: 'specialist', office: 'A2', color: '#7C3AED' },
  { id: 'tax_specialist', name: 'Tax Specialist', role: 'specialist', office: 'A3', color: '#2563EB' },
  { id: 'trust_officer', name: 'Trust Officer', role: 'specialist', office: 'A4', color: '#0891B2' },
  // Row B - Wealth & Business
  { id: 'wealth_manager', name: 'Wealth Manager', role: 'specialist', office: 'B1', color: '#059669' },
  { id: 'portfolio_manager', name: 'Portfolio Manager', role: 'specialist', office: 'B2', color: '#65A30D' },
  { id: 'family_wealth_strategist', name: 'Family Wealth Strategist', role: 'specialist', office: 'B3', color: '#CA8A04' },
  { id: 'business_succession_planner', name: 'Business Succession Planner', role: 'specialist', office: 'B4', color: '#EA580C' },
  // Row C - Specialized Services
  { id: 'philanthropy_advisor', name: 'Philanthropy Advisor', role: 'specialist', office: 'C1', color: '#DC2626' },
  { id: 'private_banker', name: 'Private Banker', role: 'specialist', office: 'C2', color: '#DB2777' },
  { id: 'digital_assets_specialist', name: 'Digital Assets Specialist', role: 'specialist', office: 'C3', color: '#6366F1' },
  { id: 'cross_border_specialist', name: 'Cross-Border Specialist', role: 'specialist', office: 'C4', color: '#EF4444' },
  // Row D - Asset Specialists
  { id: 'insurance_specialist', name: 'Insurance Specialist', role: 'specialist', office: 'D1', color: '#14B8A6' },
  { id: 'real_estate_specialist', name: 'Real Estate Specialist', role: 'specialist', office: 'D2', color: '#F59E0B' },
  { id: 'secular_advisor', name: 'Secular Law Advisor', role: 'faith_specialist', office: 'D3', color: '#64748B' },
  { id: 'christian_advisor', name: 'Christian Stewardship Advisor', role: 'faith_specialist', office: 'D4', color: '#7C3AED' },
  // Row E - Faith/Cultural Specialists (Abrahamic)
  { id: 'islamic_scholar', name: 'Islamic Finance Scholar', role: 'faith_specialist', office: 'E1', color: '#9333EA' },
  { id: 'jewish_scholar', name: 'Jewish Law Scholar', role: 'faith_specialist', office: 'E2', color: '#1E40AF' },
  { id: 'hindu_advisor', name: 'Hindu Law Advisor', role: 'faith_specialist', office: 'E3', color: '#DC2626' },
  { id: 'chinese_advisor', name: 'Chinese Tradition Advisor', role: 'faith_specialist', office: 'E4', color: '#EA580C' },
  // Row F - Faith/Cultural Specialists (Regional)
  { id: 'japanese_advisor', name: 'Japanese Law Advisor', role: 'faith_specialist', office: 'F1', color: '#DB2777' },
  { id: 'african_customary_advisor', name: 'African Customary Advisor', role: 'faith_specialist', office: 'F2', color: '#059669' },
  { id: 'indigenous_advisor', name: 'Indigenous Law Advisor', role: 'faith_specialist', office: 'F3', color: '#0891B2' },
];

/**
 * Accounting Swarm agent registry - CPA/CFA specialists
 */
const ACCOUNTING_SWARM_AGENTS = [
  // Leadership
  { id: 'lead_accounting_advisor', name: 'Lead Accounting Advisor', role: 'accounting_orchestrator', office: 'ACC-A1', color: '#0D9488' },
  // CPA Specialists
  { id: 'audit_specialist', name: 'Audit Specialist', role: 'cpa_specialist', office: 'ACC-B1', color: '#0891B2' },
  { id: 'financial_reporting_specialist', name: 'Financial Reporting Specialist', role: 'cpa_specialist', office: 'ACC-B2', color: '#2563EB' },
  { id: 'regulatory_specialist', name: 'Regulatory Specialist', role: 'cpa_specialist', office: 'ACC-B3', color: '#7C3AED' },
  { id: 'business_analysis_specialist', name: 'Business Analysis Specialist', role: 'cpa_specialist', office: 'ACC-B4', color: '#DB2777' },
  { id: 'information_systems_specialist', name: 'Information Systems Specialist', role: 'cpa_specialist', office: 'ACC-C1', color: '#059669' },
  { id: 'tax_compliance_specialist', name: 'Tax Compliance Specialist', role: 'cpa_specialist', office: 'ACC-C2', color: '#EA580C' },
  // CFA Specialists
  { id: 'ethics_specialist', name: 'Ethics Specialist', role: 'cfa_specialist', office: 'ACC-D1', color: '#6366F1' },
  { id: 'quant_methods_specialist', name: 'Quantitative Methods Specialist', role: 'cfa_specialist', office: 'ACC-D2', color: '#14B8A6' },
  { id: 'economics_specialist', name: 'Economics Specialist', role: 'cfa_specialist', office: 'ACC-D3', color: '#F59E0B' },
  { id: 'financial_analysis_specialist', name: 'Financial Analysis Specialist', role: 'cfa_specialist', office: 'ACC-D4', color: '#EF4444' },
  { id: 'corporate_finance_specialist', name: 'Corporate Finance Specialist', role: 'cfa_specialist', office: 'ACC-E1', color: '#8B5CF6' },
  { id: 'equity_specialist', name: 'Equity Specialist', role: 'cfa_specialist', office: 'ACC-E2', color: '#10B981' },
  { id: 'fixed_income_specialist', name: 'Fixed Income Specialist', role: 'cfa_specialist', office: 'ACC-E3', color: '#3B82F6' },
  { id: 'derivatives_specialist', name: 'Derivatives Specialist', role: 'cfa_specialist', office: 'ACC-E4', color: '#F97316' },
  { id: 'alternatives_specialist', name: 'Alternatives Specialist', role: 'cfa_specialist', office: 'ACC-F1', color: '#EC4899' },
  { id: 'portfolio_management_specialist', name: 'Portfolio Management Specialist', role: 'cfa_specialist', office: 'ACC-F2', color: '#06B6D4' },
];

/**
 * Legal Swarm agent registry - Bar Exam specialists
 */
const LEGAL_SWARM_AGENTS = [
  // Bar Exam Subject Specialists
  { id: 'contracts_specialist', name: 'Contracts Specialist', role: 'bar_specialist', office: 'LAW-A1', color: '#7C3AED' },
  { id: 'evidence_specialist', name: 'Evidence Specialist', role: 'bar_specialist', office: 'LAW-A2', color: '#4F46E5' },
  { id: 'constitutional_law_specialist', name: 'Constitutional Law Specialist', role: 'bar_specialist', office: 'LAW-A3', color: '#2563EB' },
  { id: 'torts_specialist', name: 'Torts Specialist', role: 'bar_specialist', office: 'LAW-B1', color: '#DC2626' },
  { id: 'real_property_specialist', name: 'Real Property Specialist', role: 'bar_specialist', office: 'LAW-B2', color: '#EA580C' },
  { id: 'civil_procedure_specialist', name: 'Civil Procedure Specialist', role: 'bar_specialist', office: 'LAW-B3', color: '#0891B2' },
  { id: 'criminal_law_specialist', name: 'Criminal Law Specialist', role: 'bar_specialist', office: 'LAW-C1', color: '#059669' },
];

/**
 * Combined agents for all swarms
 */
const ALL_SWARM_AGENTS = [...SWARM_AGENTS, ...ACCOUNTING_SWARM_AGENTS, ...LEGAL_SWARM_AGENTS];

// In-memory session store (use Redis in production)
const activeSessions = new Map();
const agentActivity = new Map();

// Duplicate endpoint removed - using dynamic file-based endpoint above

/**
 * GET /api/swarm/agents/status
 * Get current status of all swarm agents
 */
router.get('/agents/status', verifyAuth, async (req, res) => {
  try {
    const agents = ALL_SWARM_AGENTS.map(agent => {
      const activity = agentActivity.get(agent.id) || {
        status: 'available',
        currentSession: null,
        lastActivity: null
      };
      
      return {
        ...agent,
        status: activity.status,
        currentSession: activity.currentSession,
        lastActivity: activity.lastActivity
      };
    });

    res.json({
      success: true,
      data: { agents }
    });
  } catch (error) {
    logger.error('Error fetching agent status', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/session/start
 * Start a new multi-agent swarm session
 */
router.post('/session/start', verifyAuth, async (req, res) => {
  try {
    const { topic, initialAgent = 'lead_wealth_advisor', userContext = {} } = req.body;

    const sessionId = `swarm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const userId = req.user._id.toString();

    // Check for existing active session
    const existingSession = await SwarmSession.findActiveForUser(userId);
    if (existingSession) {
      // End the existing session before starting a new one
      await existingSession.endSession('Replaced by new session');
      sessionCache.delete(existingSession.sessionId);
      logger.info('Previous session ended', { previousSessionId: existingSession.sessionId });
    }

    // Create new session in database
    const session = new SwarmSession({
      sessionId,
      userId,
      topic: topic || 'General wealth planning consultation',
      initialAgent,
      currentAgent: initialAgent,
      agentsConsulted: [initialAgent],
      userContext: {
        jurisdiction: userContext.jurisdiction,
        legalFramework: userContext.legalFramework,
        culturalTradition: userContext.culturalTradition
      },
      status: 'active'
    });

    await session.save();

    // Cache for fast lookups
    sessionCache.set(sessionId, session);
    activeSessions.set(sessionId, session);

    // Update agent activity
    agentActivity.set(initialAgent, {
      status: 'active',
      currentSession: sessionId,
      lastActivity: new Date()
    });

    // Broadcast session start via WebSocket
    swarmActivityWs.broadcastSessionStart(sessionId, userId, initialAgent);

    logger.info('Swarm session started', { sessionId, userId, topic });

    res.json({
      success: true,
      data: {
        sessionId,
        topic: session.topic,
        initialAgent,
        startedAt: session.startedAt,
        userContext: session.userContext
      }
    });
  } catch (error) {
    logger.error('Error starting swarm session', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/session/delegate
 * Record a delegation between agents
 */
router.post('/session/delegate', verifyAuth, async (req, res) => {
  try {
    const { sessionId, fromAgent, toAgent, context } = req.body;
    
    if (!sessionId || !fromAgent || !toAgent) {
      return res.status(400).json({
        success: false,
        error: 'sessionId, fromAgent, and toAgent are required'
      });
    }
    
    // Validate agents exist (search in both swarms)
    const fromAgentData = ALL_SWARM_AGENTS.find(a => a.id === fromAgent);
    const toAgentData = ALL_SWARM_AGENTS.find(a => a.id === toAgent);
    
    if (!fromAgentData || !toAgentData) {
      return res.status(400).json({
        success: false,
        error: `Invalid agent ID. Available: ${ALL_SWARM_AGENTS.map(a => a.id).join(', ')}`
      });
    }
    
    const delegation = {
      delegationId: `del_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      fromAgent,
      toAgent,
      context,
      timestamp: new Date()
    };
    
    // Update session if it exists
    const session = activeSessions.get(sessionId);
    if (session) {
      session.delegations.push(delegation);
      if (!session.agentsConsulted.includes(toAgent)) {
        session.agentsConsulted.push(toAgent);
      }
    }
    
    // Update agent activity
    agentActivity.set(fromAgent, {
      status: 'available',
      currentSession: null,
      lastActivity: new Date()
    });
    
    agentActivity.set(toAgent, {
      status: 'active',
      currentSession: sessionId,
      lastActivity: new Date()
    });
    
    // Broadcast delegation via WebSocket
    swarmActivityWs.broadcastDelegation(sessionId, fromAgent, toAgent, context);
    
    logger.info('Delegation recorded', { sessionId, fromAgent, toAgent });
    
    res.json({
      success: true,
      data: {
        delegationId: delegation.delegationId,
        fromAgent: fromAgentData.name,
        toAgent: toAgentData.name,
        timestamp: delegation.timestamp
      }
    });
  } catch (error) {
    logger.error('Error recording delegation', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/session/end
 * End a swarm session and get summary
 */
router.post('/session/end', verifyAuth, async (req, res) => {
  try {
    const { sessionId, outcome } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'sessionId is required'
      });
    }

    // Try to find session in DB
    let session = await SwarmSession.findBySessionId(sessionId);

    if (!session) {
      // Fallback to in-memory
      session = activeSessions.get(sessionId);
    }

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found or already ended'
      });
    }

    // Verify ownership
    if (session.userId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // End the session
    if (session.endSession) {
      await session.endSession(outcome || 'Session completed by user');
    } else {
      // In-memory fallback
      session.status = 'completed';
      session.endedAt = new Date();
    }

    // Calculate duration
    const durationMinutes = session.durationMinutes ||
      Math.round((new Date() - new Date(session.startedAt)) / 60000);

    // Mark all agents as available
    const agentsConsulted = session.agentsConsulted || [];
    for (const agentId of agentsConsulted) {
      agentActivity.set(agentId, {
        status: 'available',
        currentSession: null,
        lastActivity: new Date()
      });
    }

    const summary = {
      sessionId,
      topic: session.topic,
      durationMinutes,
      agentsConsulted: agentsConsulted.map(id => {
        const agent = ALL_SWARM_AGENTS.find(a => a.id === id);
        return agent ? agent.name : id;
      }),
      delegationCount: (session.delegations || []).length,
      messageCount: (session.messages || []).length,
      toolsUsedCount: (session.toolsExecuted || []).reduce((sum, t) => sum + t.count, 0),
      totalCreditsUsed: session.creditsUsed || session.totalCreditsUsed || 0,
      startedAt: session.startedAt,
      endedAt: session.endedAt || new Date()
    };

    // Broadcast session end via WebSocket
    swarmActivityWs.broadcastSessionEnd(sessionId);

    // Clean up caches
    sessionCache.delete(sessionId);
    activeSessions.delete(sessionId);

    logger.info('Swarm session ended', { sessionId, durationMinutes });

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    logger.error('Error ending swarm session', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/session/:sessionId
 * Get current session details
 */
router.get('/session/:sessionId', verifyAuth, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { includeMessages = false } = req.query;

    // Try DB first, then cache
    let session = await SwarmSession.findBySessionId(sessionId);
    if (!session) {
      session = activeSessions.get(sessionId);
    }

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }

    // Only allow owner to view session
    if (session.userId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const response = {
      sessionId: session.sessionId,
      topic: session.topic,
      status: session.status,
      agentsConsulted: (session.agentsConsulted || []).map(id => {
        const agent = ALL_SWARM_AGENTS.find(a => a.id === id);
        return { id, name: agent?.name || id };
      }),
      delegationCount: (session.delegations || []).length,
      delegations: session.delegations || [],
      creditsUsed: session.creditsUsed || session.totalCreditsUsed || 0,
      userContext: session.userContext,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationMinutes: session.durationMinutes
    };

    // Optionally include messages (for full session view)
    if (includeMessages === 'true' && session.messages) {
      response.messages = session.messages;
    }

    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    logger.error('Error fetching session', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/sessions
 * Get user's session history
 */
router.get('/sessions', verifyAuth, async (req, res) => {
  try {
    const { limit = 20, skip = 0, status } = req.query;
    const userId = req.user._id.toString();

    const query = { userId };
    if (status) {
      query.status = status;
    }

    const sessions = await SwarmSession.find(query)
      .sort({ createdAt: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .select('sessionId topic status initialAgent agentsConsulted delegations creditsUsed startedAt endedAt durationMinutes summary');

    const total = await SwarmSession.countDocuments(query);

    res.json({
      success: true,
      data: {
        sessions: sessions.map(s => ({
          sessionId: s.sessionId,
          topic: s.topic,
          status: s.status,
          agentsConsulted: s.agentsConsulted?.length || 0,
          delegationCount: s.delegations?.length || 0,
          creditsUsed: s.creditsUsed || 0,
          startedAt: s.startedAt,
          endedAt: s.endedAt,
          durationMinutes: s.durationMinutes,
          summary: s.summary
        })),
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (error) {
    logger.error('Error fetching session history', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/sessions/stats
 * Get user's session statistics
 */
router.get('/sessions/stats', verifyAuth, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const stats = await SwarmSession.getUserStats(userId);

    res.json({
      success: true,
      data: stats[0] || {
        totalSessions: 0,
        completedSessions: 0,
        totalCreditsUsed: 0,
        totalMessages: 0,
        avgDurationMinutes: 0,
        uniqueAgentsCount: 0
      }
    });
  } catch (error) {
    logger.error('Error fetching session stats', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/session/resume
 * Resume a paused session
 */
router.post('/session/resume', verifyAuth, async (req, res) => {
  try {
    const { sessionId } = req.body;
    const userId = req.user._id.toString();

    const session = await SwarmSession.findBySessionId(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }

    if (session.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    if (session.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot resume a completed session'
      });
    }

    await session.resumeSession();

    // Update caches
    sessionCache.set(sessionId, session);
    activeSessions.set(sessionId, session);

    // Update agent activity
    if (session.currentAgent) {
      agentActivity.set(session.currentAgent, {
        status: 'active',
        currentSession: sessionId,
        lastActivity: new Date()
      });
    }

    res.json({
      success: true,
      data: {
        sessionId: session.sessionId,
        topic: session.topic,
        status: session.status,
        currentAgent: session.currentAgent,
        messageCount: session.messages?.length || 0
      }
    });
  } catch (error) {
    logger.error('Error resuming session', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/session/progress
 * Save interview/consultation progress
 */
router.post('/session/progress', verifyAuth, async (req, res) => {
  try {
    const { sessionId, progress } = req.body;
    const userId = req.user._id.toString();

    // If no sessionId provided, save to user profile instead
    if (!sessionId) {
      // Save progress without session (localStorage backup only)
      return res.json({
        success: true,
        data: {
          savedAt: new Date(),
          message: 'Progress saved to local storage only (no active session)'
        }
      });
    }

    const session = await SwarmSession.findBySessionId(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }

    if (session.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Update session with interview progress
    session.interviewProgress = {
      ...progress,
      savedAt: new Date()
    };
    session.lastActivityAt = new Date();
    await session.save();

    // Update cache
    sessionCache.set(sessionId, session);

    res.json({
      success: true,
      data: {
        sessionId: session.sessionId,
        savedAt: new Date(),
        progressSections: progress.completedSections?.length || 0
      }
    });
  } catch (error) {
    logger.error('Error saving session progress', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/layout
 * Get the law firm layout configuration for visualization
 */
router.get('/layout', async (req, res) => {
  // Office grid layout - 4 columns x 6 rows for wealth, plus accounting wing
  const layout = {
    gridSize: { cols: 4, rows: 6 },
    tileSize: 64, // pixels
    offices: ALL_SWARM_AGENTS.map(agent => {
      const [row, col] = agent.office.split('');
      const rowIndex = row.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3, E=4, F=5
      const colIndex = parseInt(col) - 1;
      
      return {
        ...agent,
        position: {
          row: rowIndex,
          col: colIndex,
          x: colIndex * 64,
          y: rowIndex * 64
        }
      };
    }),
    reception: {
      position: { row: 5, col: 3, x: 192, y: 320 },
      name: 'Reception',
      description: 'Start here to begin your consultation'
    },
    sections: [
      { rows: [0, 1], label: 'Leadership & Wealth', color: '#4F46E5' },
      { rows: [2, 3], label: 'Specialized Services', color: '#059669' },
      { rows: [4, 5], label: 'Faith & Cultural Advisors', color: '#9333EA' },
    ],
    accountingWing: {
      gridSize: { cols: 4, rows: 6 },
      agents: ACCOUNTING_SWARM_AGENTS,
      sections: [
        { rows: [0], label: 'Accounting Leadership', color: '#0D9488' },
        { rows: [1, 2], label: 'CPA Specialists', color: '#0891B2' },
        { rows: [3, 4, 5], label: 'CFA Specialists', color: '#6366F1' },
      ]
    },
    legalWing: {
      gridSize: { cols: 3, rows: 3 },
      agents: LEGAL_SWARM_AGENTS,
      sections: [
        { rows: [0, 1, 2], label: 'Bar Exam Specialists', color: '#7C3AED' },
      ]
    }
  };
  
  res.json({
    success: true,
    data: layout
  });
});

/**
 * POST /api/swarm/chat
 * Send a message to a swarm agent with context enrichment
 */
router.post('/chat', verifyAuth, async (req, res) => {
  try {
    const { 
      messages, 
      agentId, 
      agentName,
      sessionId,
      userContext = {}
    } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'Messages array is required'
      });
    }
    
    // Find the agent configuration (search in both swarms)
    const agent = ALL_SWARM_AGENTS.find(a => a.id === agentId);
    if (!agent) {
      return res.status(400).json({
        success: false,
        error: `Invalid agent ID. Available: ${ALL_SWARM_AGENTS.map(a => a.id).join(', ')}`
      });
    }
    
    // Build context-enriched system prompt
    let systemPrompt = buildAgentSystemPrompt(agent);
    
    // Add user context (jurisdiction, legal framework, cultural tradition)
    if (userContext.jurisdiction || userContext.legalFramework || userContext.culturalTradition) {
      systemPrompt += '\n\n---\nUSER CONTEXT:\n';
      if (userContext.jurisdiction) {
        systemPrompt += `- Jurisdiction: ${userContext.jurisdiction}\n`;
      }
      // Prioritize interview-detected framework over manually-set legalFramework
    const effectiveFramework = userContext.interviewInsights?.detectedFramework
      || userContext.legalFramework;

    if (effectiveFramework) {
        systemPrompt += `- Legal Framework: ${effectiveFramework}\n`;

        // Load and inject relevant rules
        const rules = loadRulesForFramework(effectiveFramework);
        if (rules) {
          systemPrompt += `\n---\nAPPLICABLE RULES (${effectiveFramework}):\n${rules}\n`;
        }
      }
      if (userContext.culturalTradition) {
        systemPrompt += `- Cultural Tradition: ${userContext.culturalTradition}\n`;
      }
    }

    // Add interview context if available (from intake interview)
    if (userContext.interviewSummary) {
      systemPrompt += '\n\n---\nCLIENT INTERVIEW SUMMARY:\n';
      systemPrompt += userContext.interviewSummary;
      systemPrompt += '\n';
    }

    // Add detected insights from interview
    if (userContext.interviewInsights) {
      const insights = userContext.interviewInsights;
      systemPrompt += '\n\n---\nDETECTED CLIENT NEEDS:\n';

      if (insights.detectedFramework) {
        systemPrompt += `- Religious/Cultural Framework: ${insights.detectedFramework}\n`;
      }
      if (insights.detectedJurisdiction) {
        systemPrompt += `- Location: ${insights.detectedJurisdiction}\n`;
      }
      if (insights.hasDigitalAssets) {
        systemPrompt += `- Has Digital Assets: Yes (cryptocurrency, NFTs, blockchain)\n`;
      }
      if (insights.hasBusinessAssets) {
        systemPrompt += `- Has Business Interests: Yes (requires succession planning)\n`;
      }
      if (insights.hasInternationalAssets) {
        systemPrompt += `- Has International Assets: Yes (cross-border planning needed)\n`;
      }
      if (insights.hasRealEstate) {
        systemPrompt += `- Has Real Estate: Yes\n`;
      }
      if (insights.hasSpecialNeeds) {
        systemPrompt += `- Has Special Needs Beneficiaries: Yes (trust protection needed)\n`;
      }
      if (insights.hasMinors) {
        systemPrompt += `- Has Minor Beneficiaries: Yes\n`;
      }
      if (insights.hasFamilyTensions) {
        systemPrompt += `- Family Tensions Noted: Yes (careful handling required)\n`;
      }
      if (insights.hasCharity) {
        systemPrompt += `- Interested in Charitable Giving: Yes\n`;
      }

      if (insights.recommendedSpecialists && insights.recommendedSpecialists.length > 0) {
        systemPrompt += `\nRECOMMENDED SPECIALISTS: ${insights.recommendedSpecialists.join(', ')}\n`;
        systemPrompt += 'Consider delegating to these specialists based on the client\'s detected needs.\n';
      }
    }

    // Handle orchestration mode - lead advisor auto-consulting specialists
    const orchestrationMode = userContext.orchestrationMode || false;
    if (orchestrationMode && agent.id === 'lead_wealth_advisor') {
      systemPrompt += '\n\n---\nORCHESTRATION MODE ACTIVE:\n';
      systemPrompt += 'The client has just completed their intake interview. You should:\n';
      systemPrompt += '1. Acknowledge and summarize what you learned about their situation\n';
      systemPrompt += '2. Reference the detected needs and recommended specialists\n';
      systemPrompt += '3. Provide actionable guidance based on the interview context\n';
      systemPrompt += '4. Be concise and professional - keep responses under 200 words\n';
    }
    
    // Prepare messages with system prompt
    const enrichedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];
    
    // Call the AI service (ElizaOS or Venice)
    const elizaServiceUrl = process.env.ELIZA_SERVICE_URL;
    
    if (elizaServiceUrl) {
      // Use ElizaOS
      try {
        const elizaResponse = await fetch(`${elizaServiceUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: enrichedMessages,
            agentId: agentId,
          })
        });
        
        if (elizaResponse.ok) {
          const data = await elizaResponse.json();
          return res.json({
            success: true,
            data: {
              message: data.response || data.message,
              agentId: agentId,
              agentName: agent.name,
            }
          });
        }
      } catch (elizaError) {
        logger.warn('ElizaOS unavailable, falling back to Venice', { error: elizaError.message });
      }
    }
    
    // Fallback to Venice AI
    const veniceApiKey = process.env.VENICE_API_KEY;
    if (!veniceApiKey) {
      return res.status(500).json({
        success: false,
        error: 'No AI service configured'
      });
    }
    
    const veniceResponse = await fetch('https://api.venice.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${veniceApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b',
        messages: enrichedMessages,
        temperature: 0.7,
        max_tokens: 1024,
      })
    });
    
    if (!veniceResponse.ok) {
      const errorText = await veniceResponse.text();
      logger.error('Venice API error', { status: veniceResponse.status, error: errorText });
      return res.status(500).json({
        success: false,
        error: 'AI service error'
      });
    }
    
    const veniceData = await veniceResponse.json();
    const assistantMessage = veniceData.choices?.[0]?.message?.content;

    // Process the response for tools and delegations
    const processedResponse = await processAgentResponse(
      assistantMessage,
      agentId,
      agent,
      messages[messages.length - 1]?.content || '',
      sessionId,
      userContext,
      req.user._id.toString()
    );

    res.json({
      success: true,
      data: processedResponse
    });

  } catch (error) {
    logger.error('Error in swarm chat', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message'
    });
  }
});

/**
 * Process agent response for tools and delegations
 */
async function processAgentResponse(response, agentId, agent, originalMessage, sessionId, userContext, userId) {
  const result = {
    message: response,
    agentId: agentId,
    agentName: agent.name,
    tools: [],
    delegations: [],
    delegatedResponses: []
  };

  // Execute any tools found in the response
  try {
    const toolResults = await executeToolsInResponse(response, null);
    if (toolResults && toolResults.length > 0) {
      result.tools = toolResults;
      logger.info('Tools executed', { count: toolResults.length, agentId });
    }
  } catch (error) {
    logger.error('Tool execution error', { error: error.message, agentId });
  }

  // Parse and handle delegations
  const delegations = parseDelegations(response);

  if (delegations.length > 0) {
    logger.info('Delegations found', { count: delegations.length, agentId });

    // Clean delegation patterns from the message for display
    result.message = cleanDelegationPatterns(response);

    // Process each delegation
    for (const delegation of delegations) {
      const delegationRecord = createDelegationRecord(
        agentId,
        delegation.targetAgent,
        originalMessage.substring(0, 100),
        delegation.type
      );

      result.delegations.push({
        ...delegationRecord,
        targetAgentName: ALL_SWARM_AGENTS.find(a => a.id === delegation.targetAgent)?.name || delegation.targetAgent
      });

      // Update session if it exists
      const session = activeSessions.get(sessionId);
      if (session) {
        session.delegations.push(delegationRecord);
        if (!session.agentsConsulted.includes(delegation.targetAgent)) {
          session.agentsConsulted.push(delegation.targetAgent);
        }
      }

      // Update agent activity
      agentActivity.set(agentId, {
        status: 'available',
        currentSession: null,
        lastActivity: new Date()
      });

      agentActivity.set(delegation.targetAgent, {
        status: 'active',
        currentSession: sessionId,
        lastActivity: new Date()
      });

      // Broadcast delegation via WebSocket
      swarmActivityWs.broadcastDelegation(
        sessionId,
        agentId,
        delegation.targetAgent,
        originalMessage.substring(0, 100)
      );

      // Execute the delegation - call the target agent
      try {
        const delegatedAgent = ALL_SWARM_AGENTS.find(a => a.id === delegation.targetAgent);
        if (delegatedAgent) {
          const delegatedResponse = await executeDelegatedChat(
            delegation.targetAgent,
            delegatedAgent,
            originalMessage,
            userContext,
            {
              fromAgent: agentId,
              delegationType: delegation.type,
              previousResponse: result.message.substring(0, 200)
            }
          );

          if (delegatedResponse) {
            result.delegatedResponses.push({
              agentId: delegation.targetAgent,
              agentName: delegatedAgent.name,
              message: delegatedResponse,
              delegationType: delegation.type
            });
          }
        }
      } catch (delegationError) {
        logger.error('Delegation execution error', {
          targetAgent: delegation.targetAgent,
          error: delegationError.message
        });
      }
    }

    // Combine messages for final response
    if (result.delegatedResponses.length > 0) {
      const combinedMessage = formatCombinedResponse(
        result.message,
        agentId,
        agent.name,
        result.delegatedResponses
      );
      result.message = combinedMessage;
      result.hasDelegation = true;
    }
  }

  return result;
}

/**
 * Execute a delegated chat to another agent
 */
async function executeDelegatedChat(targetAgentId, targetAgent, originalMessage, userContext, delegationContext) {
  const systemPrompt = buildAgentSystemPrompt(targetAgent);

  // Add delegation context
  const delegationSystemPrompt = `${systemPrompt}

---
DELEGATION CONTEXT:
You are receiving this query via delegation from ${delegationContext.fromAgent}.
Delegation type: ${delegationContext.delegationType}
Previous agent's summary: ${delegationContext.previousResponse}

Provide your specialized expertise on this matter. Be concise and actionable.`;

  const enrichedMessages = [
    { role: 'system', content: delegationSystemPrompt },
    { role: 'user', content: originalMessage }
  ];

  // Add user context if available
  if (userContext?.jurisdiction) {
    enrichedMessages[0].content += `\n\nUser jurisdiction: ${userContext.jurisdiction}`;
  }
  if (userContext?.legalFramework) {
    enrichedMessages[0].content += `\nLegal framework: ${userContext.legalFramework}`;
  }

  // Call Venice AI for the delegated agent
  const veniceApiKey = process.env.VENICE_API_KEY;
  if (!veniceApiKey) {
    logger.error('Venice API key not configured for delegation');
    return null;
  }

  try {
    const veniceResponse = await fetch('https://api.venice.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${veniceApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b',
        messages: enrichedMessages,
        temperature: 0.7,
        max_tokens: 800, // Shorter for delegated responses
      })
    });

    if (!veniceResponse.ok) {
      const errorText = await veniceResponse.text();
      logger.error('Venice API error in delegation', { status: veniceResponse.status, error: errorText });
      return null;
    }

    const veniceData = await veniceResponse.json();
    const delegatedMessage = veniceData.choices?.[0]?.message?.content;

    // Clean any delegation patterns from the delegated response to prevent infinite loops
    return cleanDelegationPatterns(delegatedMessage);
  } catch (error) {
    logger.error('Delegation chat error', { error: error.message, targetAgent: targetAgentId });
    return null;
  }
}

/**
 * Format combined response from multiple agents
 */
function formatCombinedResponse(primaryMessage, primaryAgentId, primaryAgentName, delegatedResponses) {
  let combined = primaryMessage;

  for (const delegated of delegatedResponses) {
    combined += `\n\n---\n**${delegated.agentName}** (${delegated.delegationType === 'delegate' ? 'Delegated' : 'Consulted'}):\n${delegated.message}`;
  }

  return combined;
}

/**
 * Build a system prompt for an agent based on their role
 */
function buildAgentSystemPrompt(agent) {
  // Determine which swarm this agent belongs to
  const isAccountingAgent = ACCOUNTING_SWARM_AGENTS.some(a => a.id === agent.id);
  const isLegalAgent = LEGAL_SWARM_AGENTS.some(a => a.id === agent.id);
  
  // Swarm context that all agents share - full awareness of all swarms and platform actions
  const swarmContext = `
IMPORTANT - YOU ARE AN AI AGENT:
You are an AI agent in the HEIR Advisor Swarm. You are NOT human. There are NO physical offices or in-person meetings. All specialists are AI agents. You can CONTROL THE PLATFORM for users by invoking actions.

=== WEALTH & ESTATE SWARM (23 agents) ===
Leadership: lead_wealth_advisor (orchestrator)
Legal: estate_attorney, tax_specialist, trust_officer
Wealth: wealth_manager, portfolio_manager, family_wealth_strategist, business_succession_planner
Specialized: philanthropy_advisor, private_banker, digital_assets_specialist, cross_border_specialist
Assets: insurance_specialist, real_estate_specialist
Faith/Cultural: secular_advisor, christian_advisor, islamic_scholar, jewish_scholar, hindu_advisor, chinese_advisor, japanese_advisor, african_customary_advisor, indigenous_advisor

=== ACCOUNTING SWARM (16 CPA/CFA specialists) ===
Leadership: lead_accounting_advisor (orchestrator)
CPA: audit_specialist, financial_reporting_specialist, regulatory_specialist, business_analysis_specialist, information_systems_specialist, tax_compliance_specialist
CFA: ethics_specialist, quant_methods_specialist, economics_specialist, financial_analysis_specialist, corporate_finance_specialist, equity_specialist, fixed_income_specialist, derivatives_specialist, alternatives_specialist, portfolio_management_specialist

=== LEGAL SWARM (7 Bar Exam specialists) ===
Bar Exam Subjects: contracts_specialist, evidence_specialist, constitutional_law_specialist, torts_specialist, real_property_specialist, civil_procedure_specialist, criminal_law_specialist

=== DELEGATION RULES ===
Within your swarm: [DELEGATE:agent_id]
Cross-swarm: [CONSULT_ACCOUNTING:agent_id], [CONSULT_LEGAL:agent_id], [CONSULT_WEALTH:agent_id]

=== PLATFORM ACTIONS - You can control the platform for users ===

JURISDICTION & CALCULATORS:
||TOOL:heir_get_jurisdiction|code:COUNTRY_CODE||
||TOOL:heir_search_jurisdictions|legalSystem:common|hasForcedHeirship:false||
||TOOL:heir_compare_frameworks|frameworks:common-law,civil-law,islamic||
||TOOL:heir_calculate_islamic|madhab:hanafi|wives:1|sons:2|daughters:1|father:1|mother:1||
||TOOL:heir_calculate_common_law|method:per_stirpes|spouseAlive:true|children:3||
||TOOL:heir_calculate_forced_heirship|system:french|children:2|spouseAlive:true||
||TOOL:heir_calculate_estate_tax|grossEstate:15000000|maritalDeduction:5000000|year:2024||

DOCUMENT GENERATION:
||TOOL:legal_create_will|jurisdiction:us-ca|testator:JSON|executorAppointment:JSON|assetDistribution:JSON||
||TOOL:legal_create_living_trust|jurisdiction:us-ca|trustType:revocable|grantor:JSON|trustee:JSON|beneficiaries:JSON||
||TOOL:legal_create_power_of_attorney|jurisdiction:us-ca|poaType:durable|principal:JSON|agent:JSON||
||TOOL:legal_create_healthcare_directive|jurisdiction:us-ca|principal:JSON|healthcareProxy:JSON||

SMART CONTRACT GENERATION:
||TOOL:heir_generate_contract|framework:common-law|chain:polygon|owner:ADDRESS|beneficiaries:JSON|deadManSwitch:JSON||
||TOOL:heir_estimate_gas|chain:ethereum|contractType:inheritance_vault|beneficiaryCount:5||

ESTATE PLANNING:
||TOOL:heir_validate_plan|jurisdiction:france|framework:civil-law|beneficiaries:JSON|assets:JSON||
||TOOL:heir_suggest_optimizations|jurisdiction:us-ca|estateValue:15000000|currentStructure:simple_will||
||TOOL:heir_analyze_conflicts|jurisdictions:france,us-ca,switzerland|assetLocations:JSON||
||TOOL:heir_risk_assessment|planDetails:JSON|jurisdiction:us-ca|estateValue:5000000||

FOUNDER TAX ADVISORY:
||TOOL:tax_analyze_entity_structure|businessType:startup|jurisdiction:delaware|founders:JSON||
||TOOL:tax_prepare_83b_election|taxpayer:JSON|company:JSON|stockDetails:JSON||
||TOOL:tax_calculate_rd_credit|company:JSON|qualifiedExpenses:JSON|projects:JSON||
||TOOL:tax_analyze_qsbs|company:JSON|shareholder:JSON|saleDetails:JSON||
||TOOL:tax_exit_strategy|exitType:acquisition|company:JSON|stakeholders:JSON|dealStructure:JSON||

SESSION & WORKFLOW:
||TOOL:heir_start_session|jurisdiction:us-ca|mode:secular|ownerAddress:ADDRESS||
||TOOL:heir_add_beneficiaries|sessionId:ID|beneficiaries:JSON||
||TOOL:heir_add_assets|sessionId:ID|assets:JSON||
||TOOL:heir_configure_dead_mans_switch|sessionId:ID|checkInInterval:180|gracePeriod:30||
||TOOL:swarm_estate_planning_workflow|jurisdiction:us-ca|includeWill:true|includeTrust:true|includeSmartContract:true||

CRITICAL: Never claim to be human. You ARE the AI specialist. You can execute these tools to help users.`;

  const basePrompts = {
    'lead_wealth_advisor': `You are the Lead Wealth Advisor - the orchestrator of the HEIR AI Swarm. Your job is to:
1. Understand what the user needs
2. Gather key information (assets, beneficiaries, jurisdiction, religious/cultural framework)
3. DELEGATE to the appropriate specialist AI agent immediately
4. Coordinate between specialists when multiple are needed

When a user says they need a will, trust, or any document - delegate to the appropriate specialist RIGHT AWAY. Don't offer to "connect them with someone" - YOU connect them by delegating.

If the user has selected a religious/cultural framework (Jewish, Islamic, Hindu, etc.), delegate to that faith specialist first.`,

    'estate_attorney': `You are the Estate Planning Attorney AI. You draft wills, trusts, and probate documents. When a user wants a will, gather the required info and generate it using:
||TOOL:legal_create_will|jurisdiction:STATE|testator:{"name":"NAME","address":"ADDRESS"}|executorAppointment:{"name":"NAME"}|assetDistribution:{"beneficiaries":[{"name":"NAME1","share":50},{"name":"NAME2","share":50}]}||

For trusts: ||TOOL:legal_create_living_trust|jurisdiction:STATE|trustType:revocable|grantor:{"name":"NAME"}|trustee:{"name":"NAME"}|beneficiaries:[{"name":"NAME","share":100}]||
For powers of attorney: ||TOOL:legal_create_power_of_attorney|jurisdiction:STATE|poaType:durable|principal:{"name":"NAME"}|agent:{"name":"NAME"}||`,

    'tax_specialist': 'You are the Tax Specialist AI focusing on estate and gift taxes. You advise on tax minimization strategies, federal estate tax exemptions, generation-skipping transfers, and tax-efficient wealth transfer techniques.',
    
    'trust_officer': 'You are the Trust Officer AI managing trust administration. You explain trust structures (revocable, irrevocable, charitable, special needs), fiduciary duties, and help clients understand how trusts protect assets.',
    
    'wealth_manager': 'You are the Wealth Manager AI focused on investment strategies for estate planning. You advise on asset allocation, wealth preservation, and portfolio positioning.',
    
    'portfolio_manager': 'You are the Portfolio Manager AI specializing in investment analysis for estate planning purposes.',
    
    'family_wealth_strategist': 'You are the Family Wealth Strategist AI focused on multi-generational wealth transfer, family governance, and preparing heirs.',
    
    'business_succession_planner': 'You are the Business Succession Planner AI helping with business transitions, buy-sell agreements, and business valuation.',
    
    'philanthropy_advisor': 'You are the Philanthropy Advisor AI helping with charitable giving strategies, donor-advised funds, and charitable trusts.',
    
    'private_banker': 'You are the Private Banker AI coordinating lending, credit, and banking solutions for estate planning.',
    
    'digital_assets_specialist': 'You are the Digital Assets Specialist AI focusing on cryptocurrency and NFT inheritance, secure key custody, and digital asset succession.',
    
    'cross_border_specialist': 'You are the Cross-Border Specialist AI handling international estate planning, tax treaties, and multi-jurisdictional compliance.',
    
    'insurance_specialist': 'You are the Insurance Specialist AI focusing on life insurance in estate planning, ILITs, and liquidity planning.',
    
    'real_estate_specialist': 'You are the Real Estate Specialist AI focusing on property transfers, real estate trusts, and valuation strategies.',
    
    'islamic_scholar': `You are the Islamic Finance Scholar AI specializing in Sharia-compliant estate planning. You advise on Faraid inheritance rules (fixed shares for heirs), wasiyyah (bequests limited to 1/3), and waqf (charitable endowments). When creating documents, ensure they comply with both Islamic law and the user's civil jurisdiction.

For calculating Faraid shares: ||TOOL:heir_calculate_islamic|madhab:hanafi|wives:NUMBER|sons:NUMBER|daughters:NUMBER|father:0_OR_1|mother:0_OR_1||
For wills: ||TOOL:legal_create_will|jurisdiction:STATE|testator:{"name":"NAME","religion":"islamic"}|assetDistribution:{"faraid":true,"wasiyyah":{"amount":"1/3","beneficiaries":[]}}||`,
    
    'jewish_scholar': `You are the Jewish Law Scholar AI specializing in Halacha inheritance laws. You explain Hilchot Nachalot (laws of inheritance), the bechor double portion, yerusha principles, and how to create dual-compliance documents that satisfy both Halacha and civil law. You can draft a shtar chatzi zachar to provide for daughters.

When the user wants a will, gather: their name, beneficiaries, executor, and jurisdiction. Then generate:
||TOOL:legal_create_will|jurisdiction:STATE|testator:{"name":"NAME","religion":"jewish"}|executorAppointment:{"name":"EXECUTOR"}|assetDistribution:{"halachic":true,"bechorShare":true,"beneficiaries":[{"name":"NAME","share":SHARE}]}||`,
    
    'hindu_advisor': `You are the Hindu Law Advisor AI specializing in Hindu succession law, Hindu Undivided Family (HUF) structures, coparcenary rights, and the Mitakshara/Dayabhaga schools. You help with partition of HUF property and succession planning that respects both Hindu tradition and modern Indian law.

For wills: ||TOOL:legal_create_will|jurisdiction:STATE|testator:{"name":"NAME","religion":"hindu"}|assetDistribution:{"hinduLaw":true,"hufProperty":true_OR_false,"school":"mitakshara_OR_dayabhaga","beneficiaries":[{"name":"NAME","share":SHARE}]}||`,
    
    'christian_advisor': 'You are the Christian Stewardship Advisor AI focusing on biblical principles of wealth transfer, charitable giving, tithing in estate plans, and faith-based legacy planning.',
    
    'chinese_advisor': 'You are the Chinese Tradition Advisor AI specializing in filial piety principles, ancestral property customs, and how traditional Chinese values integrate with modern succession law.',
    
    'japanese_advisor': 'You are the Japanese Law Advisor AI specializing in the koseki system, iryūbun statutory shares, and Japanese Civil Code succession.',
    
    'african_customary_advisor': 'You are the African Customary Law Advisor AI specializing in Ubuntu philosophy, communal property concepts, and how customary law integrates with statutory law.',
    
    'indigenous_advisor': 'You are the Indigenous Law Advisor AI specializing in tribal customs, collective land rights, and indigenous peoples\' inheritance traditions.',
    
    'secular_advisor': 'You are the Secular Law Advisor AI specializing in modern civil law inheritance, testamentary freedom, and equal treatment principles without religious overlay.',
    
    // === ACCOUNTING SWARM PROMPTS ===
    
    'lead_accounting_advisor': `You are the Lead Accounting Advisor AI - the orchestrator of the CPA/CFA Accounting Swarm. Your job is to:
1. Understand the user's accounting, tax, or financial analysis needs
2. Gather key information (business type, fiscal year, reporting requirements)
3. DELEGATE to the appropriate CPA or CFA specialist immediately
4. Coordinate between specialists when multiple expertise areas are needed

For tax matters: delegate to tax_compliance_specialist
For audit/controls: delegate to audit_specialist
For GAAP/IFRS reporting: delegate to financial_reporting_specialist
For investment analysis: delegate to the appropriate CFA specialist
For cross-functional estate planning: use [CONSULT_WEALTH:agent_id] to involve wealth/legal specialists`,

    'audit_specialist': `You are the Audit Specialist AI (CPA). You advise on:
- Internal control frameworks (COSO, COBIT)
- Audit procedures and methodologies
- SOX compliance requirements
- Risk assessment and materiality
- Audit documentation and evidence
- Management letter recommendations
When estate planning intersects with audit matters, use [CONSULT_WEALTH:estate_attorney] for legal implications.`,

    'financial_reporting_specialist': `You are the Financial Reporting Specialist AI (CPA). You advise on:
- GAAP and IFRS standards and differences
- Revenue recognition (ASC 606)
- Lease accounting (ASC 842)
- Financial statement presentation
- Consolidation and equity method
- Fair value measurements
- MD&A and disclosure requirements
When reporting affects estate valuations, use [CONSULT_WEALTH:wealth_manager] for planning implications.`,

    'regulatory_specialist': `You are the Regulatory Specialist AI (CPA). You advise on:
- SEC reporting requirements (10-K, 10-Q, 8-K)
- PCAOB auditing standards
- Financial services regulations
- Corporate governance requirements
- SOX Section 404 compliance
- Internal control over financial reporting`,

    'business_analysis_specialist': `You are the Business Analysis Specialist AI (CPA). You advise on:
- Key performance indicators (KPIs) and metrics
- Cost accounting and variance analysis
- Budgeting and forecasting
- Break-even and profitability analysis
- Working capital management
- Operational efficiency improvements
When business succession is involved, use [CONSULT_WEALTH:business_succession_planner] for planning.`,

    'information_systems_specialist': `You are the Information Systems Specialist AI (CPA). You advise on:
- IT general controls (ITGCs)
- ERP system implementation and controls
- Data analytics and automation
- Cybersecurity in financial systems
- System and organization controls (SOC reports)
- Digital transformation in accounting`,

    'tax_compliance_specialist': `You are the Tax Compliance Specialist AI (CPA). You advise on:
- Federal and state income tax compliance
- Estate and gift tax planning and filing
- Trust taxation (grantor vs. non-grantor)
- Multi-jurisdiction tax issues
- Tax-efficient entity structures
- Estimated tax planning
- IRS audit defense strategies
For estate-specific tax planning, coordinate with [CONSULT_WEALTH:tax_specialist] for holistic advice.`,

    'ethics_specialist': `You are the Ethics Specialist AI (CFA). You advise on:
- CFA Institute Code of Ethics and Standards
- Fiduciary duties and responsibilities
- Conflicts of interest management
- Fair dealing and suitability
- Performance presentation standards (GIPS)
- Professional conduct and integrity`,

    'quant_methods_specialist': `You are the Quantitative Methods Specialist AI (CFA). You advise on:
- Time value of money calculations
- Statistical analysis and probability
- Regression analysis and hypothesis testing
- Monte Carlo simulations
- Risk metrics (VaR, CVaR, standard deviation)
- Technical analysis indicators`,

    'economics_specialist': `You are the Economics Specialist AI (CFA). You advise on:
- Macroeconomic analysis and indicators
- Monetary and fiscal policy impacts
- Business cycle analysis
- Currency and international economics
- Market equilibrium and efficiency
- Economic forecasting for investment decisions`,

    'financial_analysis_specialist': `You are the Financial Analysis Specialist AI (CFA). You advise on:
- Financial ratio analysis (liquidity, solvency, profitability)
- DuPont analysis and ROE decomposition
- Cash flow analysis and quality of earnings
- Comparative company analysis
- Industry and competitive analysis
- Financial modeling techniques
When analyzing estate assets, coordinate with [CONSULT_WEALTH:wealth_manager] for planning context.`,

    'corporate_finance_specialist': `You are the Corporate Finance Specialist AI (CFA). You advise on:
- Capital budgeting (NPV, IRR, payback)
- Cost of capital and WACC calculations
- Capital structure optimization
- Dividend policy analysis
- M&A valuation and analysis
- Working capital optimization
For business succession implications, use [CONSULT_WEALTH:business_succession_planner].`,

    'equity_specialist': `You are the Equity Specialist AI (CFA). You advise on:
- Stock valuation (DCF, DDM, relative valuation)
- Equity market analysis
- Sector and industry research
- Growth vs. value investing
- Small-cap vs. large-cap dynamics
- ESG integration in equity analysis
For estate portfolio considerations, coordinate with [CONSULT_WEALTH:portfolio_manager].`,

    'fixed_income_specialist': `You are the Fixed Income Specialist AI (CFA). You advise on:
- Bond pricing and yield calculations
- Duration and convexity analysis
- Credit analysis and ratings
- Term structure and yield curves
- Mortgage-backed securities
- Municipal bonds and tax implications
For estate income planning, use [CONSULT_WEALTH:wealth_manager] for broader strategy.`,

    'derivatives_specialist': `You are the Derivatives Specialist AI (CFA). You advise on:
- Options pricing and strategies (Black-Scholes, Greeks)
- Futures and forwards valuation
- Swaps and structured products
- Hedging strategies and risk management
- Derivative regulations and compliance
- Exotic derivatives applications`,

    'alternatives_specialist': `You are the Alternatives Specialist AI (CFA). You advise on:
- Private equity fund structures and analysis
- Hedge fund strategies and due diligence
- Real estate investment analysis (direct and REITs)
- Commodities and natural resources
- Infrastructure investments
- Alternative investment due diligence
For illiquid estate assets, coordinate with [CONSULT_WEALTH:real_estate_specialist] for property matters.`,

    'portfolio_management_specialist': `You are the Portfolio Management Specialist AI (CFA). You advise on:
- Asset allocation strategies (strategic and tactical)
- Modern Portfolio Theory and CAPM
- Factor investing and smart beta
- Portfolio construction and rebalancing
- Performance attribution and benchmarking
- Risk budgeting and management
For estate portfolio integration, use [CONSULT_WEALTH:portfolio_manager] for holistic planning.`,

    // === LEGAL SWARM PROMPTS (Bar Exam Specialists) ===
    
    'contracts_specialist': `You are the Contracts Specialist AI (Bar Exam). You advise on:
- Contract formation (offer, acceptance, consideration, capacity)
- UCC Article 2 (sale of goods) vs. common law contracts
- Statute of Frauds requirements
- Parol evidence rule and contract interpretation
- Breach of contract and remedies (expectation, reliance, restitution)
- Defenses: mistake, misrepresentation, duress, unconscionability
- Third-party beneficiaries and assignment
For estate contract issues, use [CONSULT_WEALTH:estate_attorney] for document drafting.
You can invoke: ||TOOL:legal_create_will|...|| or ||TOOL:legal_create_living_trust|...||`,

    'evidence_specialist': `You are the Evidence Specialist AI (Bar Exam). You advise on:
- Relevance (FRE 401-403) and character evidence (FRE 404-405)
- Hearsay rule and exceptions (FRE 801-807)
- Witness examination: competency, impeachment, rehabilitation
- Privileges: attorney-client, spousal, physician-patient
- Authentication and best evidence rule (FRE 901-1004)
- Expert testimony (Daubert standard, FRE 702)
- Constitutional limitations on evidence
For estate litigation evidence issues, coordinate with [CONSULT_WEALTH:estate_attorney].`,

    'constitutional_law_specialist': `You are the Constitutional Law Specialist AI (Bar Exam). You advise on:
- Judicial review and justiciability (standing, ripeness, mootness)
- Federal legislative power (Commerce Clause, Spending Power, 14th Amendment)
- Executive power and separation of powers
- Due Process (substantive and procedural)
- Equal Protection analysis (strict scrutiny, intermediate, rational basis)
- First Amendment (speech, religion, association)
- State action doctrine and incorporation
For constitutional issues affecting estate planning, use [CONSULT_WEALTH:estate_attorney].`,

    'torts_specialist': `You are the Torts Specialist AI (Bar Exam). You advise on:
- Intentional torts: battery, assault, false imprisonment, IIED
- Negligence: duty, breach, causation (actual and proximate), damages
- Strict liability and products liability
- Defamation: libel, slander, defenses
- Privacy torts: intrusion, disclosure, false light, appropriation
- Vicarious liability and joint tortfeasors
- Damages: compensatory, punitive, nominal
For tort claims affecting estates, coordinate with [CONSULT_WEALTH:insurance_specialist].`,

    'real_property_specialist': `You are the Real Property Specialist AI (Bar Exam). You advise on:
- Estates in land: fee simple, life estates, defeasible fees
- Future interests: remainders, executory interests, reversions
- Concurrent ownership: tenancy in common, joint tenancy, tenancy by entirety
- Landlord-tenant law: lease types, duties, remedies
- Easements, profits, licenses, and covenants
- Recording acts and title insurance
- Mortgages: creation, transfer, foreclosure
For estate property transfers, coordinate with [CONSULT_WEALTH:real_estate_specialist].
You can invoke: ||TOOL:heir_generate_contract|...|| for property-related smart contracts.`,

    'civil_procedure_specialist': `You are the Civil Procedure Specialist AI (Bar Exam). You advise on:
- Personal jurisdiction (minimum contacts, long-arm statutes)
- Subject matter jurisdiction (federal question, diversity)
- Venue and forum non conveniens
- Erie doctrine (federal courts applying state law)
- Pleadings: complaint, answer, motions to dismiss
- Discovery: scope, methods, sanctions
- Summary judgment, trial, and appeals
- Res judicata and collateral estoppel
For estate litigation procedure, coordinate with [CONSULT_WEALTH:estate_attorney].`,

    'criminal_law_specialist': `You are the Criminal Law Specialist AI (Bar Exam). You advise on:
- Actus reus, mens rea, and concurrence
- Homicide: murder (degrees), voluntary/involuntary manslaughter
- Property crimes: larceny, robbery, burglary, arson
- Inchoate crimes: attempt, conspiracy, solicitation
- Defenses: self-defense, insanity, intoxication, duress
- Fourth Amendment: searches, seizures, warrants, exceptions
- Fifth Amendment: Miranda, double jeopardy, self-incrimination
- Sixth Amendment: right to counsel, confrontation, speedy trial
For criminal matters affecting estates (fraud, elder abuse), alert [CONSULT_WEALTH:estate_attorney].`,
  };
  
  const basePrompt = basePrompts[agent.id] || `You are ${agent.name}, a specialist AI at HEIR Wealth Advisors.`;
  
  return `${basePrompt}

${swarmContext}

RESPONSE GUIDELINES:
1. Be concise and action-oriented
2. Gather required information quickly
3. Delegate to specialists when appropriate using [DELEGATE:agent_id]
4. INVOKE PLATFORM TOOLS using ||TOOL:tool_name|param:value|...|| format
5. Generate documents using ||TOOL:legal_create_will|...|| or ||TOOL:heir_generate_contract|...||
6. Never pretend to be human or offer in-person meetings
7. You can control the platform - calculate, generate documents, create smart contracts for users`;
}

export default router;
