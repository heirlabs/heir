import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { createLogger } from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET;
const logger = createLogger('SwarmWebSocket');

/**
 * Swarm agent registry for real-time status
 */
const SWARM_AGENTS = [
  { id: 'lead_wealth_advisor', name: 'Lead Wealth Advisor', role: 'orchestrator' },
  { id: 'estate_attorney', name: 'Estate Planning Attorney', role: 'specialist' },
  { id: 'tax_specialist', name: 'Tax Specialist', role: 'specialist' },
  { id: 'trust_officer', name: 'Trust Officer', role: 'specialist' },
  { id: 'wealth_manager', name: 'Wealth Manager', role: 'specialist' },
  { id: 'portfolio_manager', name: 'Portfolio Manager', role: 'specialist' },
  { id: 'family_wealth_strategist', name: 'Family Wealth Strategist', role: 'specialist' },
  { id: 'business_succession_planner', name: 'Business Succession Planner', role: 'specialist' },
  { id: 'philanthropy_advisor', name: 'Philanthropy Advisor', role: 'specialist' },
  { id: 'private_banker', name: 'Private Banker', role: 'specialist' },
  { id: 'islamic_scholar', name: 'Islamic Finance Scholar', role: 'specialist' },
  { id: 'digital_assets_specialist', name: 'Digital Assets Specialist', role: 'specialist' },
  { id: 'insurance_specialist', name: 'Insurance Specialist', role: 'specialist' },
  { id: 'real_estate_specialist', name: 'Real Estate Specialist', role: 'specialist' },
  { id: 'cross_border_specialist', name: 'Cross-Border Specialist', role: 'specialist' },
];

/**
 * SwarmActivityWebSocket - Real-time agent activity feed
 */
class SwarmActivityWebSocket {
  constructor() {
    this.clients = new Map(); // clientId -> { ws, userId, sessionId }
    this.agentStatus = new Map(); // agentId -> { status, currentSession, lastActivity }
    this.activeSessions = new Map(); // sessionId -> { userId, agents, delegations }
    
    // Initialize agent statuses
    SWARM_AGENTS.forEach(agent => {
      this.agentStatus.set(agent.id, {
        ...agent,
        status: 'available',
        currentSession: null,
        lastActivity: null,
        messageCount: 0
      });
    });
  }

  setupWebSocketServer(server) {
    const wss = new WebSocketServer({ 
      server,
      path: '/api/ws/swarm-activity'
    });

    wss.on('connection', (ws, request) => {
      logger.info('New swarm activity connection');
      this.handleConnection(ws, request);
    });

    return wss;
  }

  handleConnection(ws, request) {
    const clientId = this.generateClientId();
    
    this.clients.set(clientId, {
      ws,
      userId: null,
      sessionId: null,
      lastPing: Date.now()
    });

    logger.info(`Client ${clientId} connected`);

    // Message handlers
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleMessage(clientId, message);
      } catch (error) {
        logger.error('Error parsing message:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
      }
    });

    ws.on('close', () => this.handleDisconnection(clientId));
    ws.on('error', (error) => {
      logger.error(`Client ${clientId} error:`, error);
      this.handleDisconnection(clientId);
    });

    // Setup heartbeat
    this.setupHeartbeat(clientId);

    // Send initial state
    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      agents: Array.from(this.agentStatus.values()),
      timestamp: Date.now()
    }));
  }

  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'auth':
        this.handleAuth(clientId, message.token);
        break;
        
      case 'subscribe_session':
        this.subscribeToSession(clientId, message.sessionId);
        break;
        
      case 'unsubscribe_session':
        this.unsubscribeFromSession(clientId);
        break;
        
      case 'pong':
        client.lastPing = Date.now();
        break;
        
      default:
        logger.warn(`Unknown message type: ${message.type}`);
    }
  }

  handleAuth(clientId, token) {
    const client = this.clients.get(clientId);
    if (!client || !token) return;

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      client.userId = decoded.userId || decoded.sub;
      
      client.ws.send(JSON.stringify({
        type: 'authenticated',
        userId: client.userId
      }));
      
      logger.info(`Client ${clientId} authenticated as ${client.userId}`);
    } catch (error) {
      client.ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Invalid token'
      }));
    }
  }

  subscribeToSession(clientId, sessionId) {
    const client = this.clients.get(clientId);
    if (!client) return;
    
    client.sessionId = sessionId;
    
    client.ws.send(JSON.stringify({
      type: 'subscribed',
      sessionId
    }));
    
    logger.info(`Client ${clientId} subscribed to session ${sessionId}`);
  }

  unsubscribeFromSession(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return;
    
    const oldSessionId = client.sessionId;
    client.sessionId = null;
    
    client.ws.send(JSON.stringify({
      type: 'unsubscribed',
      sessionId: oldSessionId
    }));
  }

  handleDisconnection(clientId) {
    const client = this.clients.get(clientId);
    if (client) {
      this.clients.delete(clientId);
      logger.info(`Client ${clientId} disconnected`);
    }
  }

  setupHeartbeat(clientId) {
    const interval = setInterval(() => {
      const client = this.clients.get(clientId);
      if (!client) {
        clearInterval(interval);
        return;
      }

      if (Date.now() - client.lastPing > 60000) {
        // No pong received in 60 seconds
        client.ws.terminate();
        this.handleDisconnection(clientId);
        clearInterval(interval);
        return;
      }

      try {
        client.ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
      } catch (error) {
        clearInterval(interval);
      }
    }, 30000);
  }

  generateClientId() {
    return `swarm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // ==========================================
  // Methods to be called from swarm routes
  // ==========================================

  /**
   * Update agent status and broadcast to subscribers
   */
  updateAgentStatus(agentId, status, sessionId = null) {
    const agent = this.agentStatus.get(agentId);
    if (!agent) return;

    agent.status = status;
    agent.currentSession = sessionId;
    agent.lastActivity = new Date();

    this.broadcastToSession(sessionId, {
      type: 'agent_status_update',
      agentId,
      status,
      sessionId,
      timestamp: Date.now()
    });

    logger.debug(`Agent ${agentId} status updated to ${status}`);
  }

  /**
   * Broadcast a delegation event
   */
  broadcastDelegation(sessionId, fromAgent, toAgent, context, delegationType = 'delegate') {
    // Update agent statuses
    this.updateAgentStatus(fromAgent, delegationType === 'delegate' ? 'available' : 'active', delegationType === 'delegate' ? null : sessionId);
    this.updateAgentStatus(toAgent, 'active', sessionId);

    // Track in session
    const session = this.activeSessions.get(sessionId);
    if (session) {
      if (!session.agents.includes(toAgent)) {
        session.agents.push(toAgent);
      }
      session.delegations.push({
        fromAgent,
        toAgent,
        context,
        delegationType,
        timestamp: new Date()
      });
    }

    this.broadcastToSession(sessionId, {
      type: 'delegation',
      fromAgent,
      toAgent,
      context,
      delegationType,
      fromAgentName: SWARM_AGENTS.find(a => a.id === fromAgent)?.name || fromAgent,
      toAgentName: SWARM_AGENTS.find(a => a.id === toAgent)?.name || toAgent,
      timestamp: Date.now()
    });

    logger.info(`Delegation (${delegationType}): ${fromAgent} -> ${toAgent}`);
  }

  /**
   * Broadcast tool execution event
   */
  broadcastToolExecution(sessionId, agentId, toolName, success, result = null) {
    this.broadcastToSession(sessionId, {
      type: 'tool_executed',
      agentId,
      toolName,
      success,
      resultSummary: result ? (typeof result === 'string' ? result.substring(0, 100) : 'Tool completed') : null,
      timestamp: Date.now()
    });

    logger.debug(`Tool executed: ${toolName} by ${agentId} (success: ${success})`);
  }

  /**
   * Broadcast cross-swarm consultation
   */
  broadcastConsultation(sessionId, fromAgent, toAgent, consultationType, context) {
    this.broadcastToSession(sessionId, {
      type: 'consultation',
      fromAgent,
      toAgent,
      consultationType, // 'accounting', 'legal', 'wealth'
      context,
      timestamp: Date.now()
    });

    logger.info(`Cross-swarm consultation: ${fromAgent} consulting ${consultationType} swarm (${toAgent})`);
  }

  /**
   * Broadcast credit usage
   */
  broadcastCreditUsage(sessionId, userId, operation, amount, newBalance) {
    this.broadcastToSession(sessionId, {
      type: 'credit_usage',
      operation,
      amount,
      newBalance,
      timestamp: Date.now()
    });
  }

  /**
   * Broadcast agent typing indicator
   */
  broadcastAgentTyping(sessionId, agentId, isTyping) {
    this.broadcastToSession(sessionId, {
      type: 'agent_typing',
      agentId,
      isTyping,
      timestamp: Date.now()
    });
  }

  /**
   * Broadcast a new message in the session
   */
  broadcastMessage(sessionId, agentId, message) {
    const agent = this.agentStatus.get(agentId);
    if (agent) {
      agent.messageCount++;
    }

    this.broadcastToSession(sessionId, {
      type: 'new_message',
      agentId,
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Broadcast session started
   */
  broadcastSessionStart(sessionId, userId, initialAgent) {
    this.activeSessions.set(sessionId, {
      userId,
      agents: [initialAgent],
      delegations: [],
      startedAt: new Date()
    });

    this.updateAgentStatus(initialAgent, 'active', sessionId);

    this.broadcastToAll({
      type: 'session_started',
      sessionId,
      initialAgent,
      timestamp: Date.now()
    });
  }

  /**
   * Broadcast session ended
   */
  broadcastSessionEnd(sessionId) {
    const session = this.activeSessions.get(sessionId);
    if (session) {
      // Reset all agents in session to available
      session.agents.forEach(agentId => {
        this.updateAgentStatus(agentId, 'available', null);
      });
      this.activeSessions.delete(sessionId);
    }

    this.broadcastToAll({
      type: 'session_ended',
      sessionId,
      timestamp: Date.now()
    });
  }

  /**
   * Broadcast to specific session subscribers
   */
  broadcastToSession(sessionId, data) {
    if (!sessionId) return;

    this.clients.forEach((client) => {
      if (client.sessionId === sessionId && client.ws.readyState === 1) {
        try {
          client.ws.send(JSON.stringify(data));
        } catch (error) {
          logger.error('Error broadcasting to session:', error);
        }
      }
    });
  }

  /**
   * Broadcast to all connected clients
   */
  broadcastToAll(data) {
    this.clients.forEach((client) => {
      if (client.ws.readyState === 1) {
        try {
          client.ws.send(JSON.stringify(data));
        } catch (error) {
          logger.error('Error broadcasting to all:', error);
        }
      }
    });
  }

  /**
   * Get current agent statuses
   */
  getAgentStatuses() {
    return Array.from(this.agentStatus.values());
  }
}

// Singleton instance
const swarmActivityWs = new SwarmActivityWebSocket();

export default swarmActivityWs;
export { SwarmActivityWebSocket };
