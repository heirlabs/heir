import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

class VaultStatusWebSocket {
  constructor() {
    this.clients = new Map(); // clientId -> { ws, userId, subscribedVaults }
    this.vaultSubscriptions = new Map(); // vaultId -> Set of clientIds
    this.userClients = new Map(); // userId -> Set of clientIds
  }

  setupWebSocketServer(server) {
    const wss = new WebSocketServer({ 
      server,
      path: '/api/ws/vault-status' // Keep legacy path or update if frontend changes. Let's keep it but maybe it should be generic.
    });

    wss.on('connection', (ws, request) => {
      console.log('[WebSocket] New connection established');
      this.handleConnection(ws, request);
    });

    // Simulate real-time updates for demo purposes
    this.startSimulation();
    
    return wss;
  }

  handleConnection(ws, request) {
    const clientId = this.generateClientId();
    
    // Store client connection
    this.clients.set(clientId, {
      ws,
      userId: null,
      subscribedVaults: new Set(),
      lastPing: Date.now()
    });

    console.log(`[WebSocket] Client ${clientId} connected`);

    // Setup message handlers
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleMessage(clientId, message);
      } catch (error) {
        console.error('[WebSocket] Error parsing message:', error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: 'Invalid JSON' 
        }));
      }
    });

    // Handle connection close
    ws.on('close', () => {
      this.handleDisconnection(clientId);
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error(`[WebSocket] Client ${clientId} error:`, error);
      this.handleDisconnection(clientId);
    });

    // Setup ping/pong for connection health
    this.setupHeartbeat(clientId);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      timestamp: Date.now()
    }));
  }

  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'authenticate':
        this.handleAuthentication(clientId, message.token);
        break;

      case 'subscribe':
        this.handleVaultSubscription(clientId, message.vaultId);
        break;

      case 'unsubscribe':
        this.handleVaultUnsubscription(clientId, message.vaultId);
        break;

      case 'ping':
        client.lastPing = Date.now();
        client.ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        break;

      default:
        client.ws.send(JSON.stringify({ 
          type: 'error', 
          message: `Unknown message type: ${message.type}` 
        }));
    }
  }

  handleAuthentication(clientId, token) {
    const client = this.clients.get(clientId);
    if (!client) return;

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      client.userId = decoded.userId || decoded.id; // Support both structures
      
      // Add to user map
      if (!this.userClients.has(client.userId)) {
        this.userClients.set(client.userId, new Set());
      }
      this.userClients.get(client.userId).add(clientId);

      client.ws.send(JSON.stringify({
        type: 'authenticated',
        userId: client.userId,
        timestamp: Date.now()
      }));

      console.log(`[WebSocket] Client ${clientId} authenticated as user ${client.userId}`);
    } catch (error) {
      client.ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Invalid token'
      }));
    }
  }

  handleVaultSubscription(clientId, vaultId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Add vault to client's subscriptions
    client.subscribedVaults.add(vaultId);

    // Add client to vault's subscribers
    if (!this.vaultSubscriptions.has(vaultId)) {
      this.vaultSubscriptions.set(vaultId, new Set());
    }
    this.vaultSubscriptions.get(vaultId).add(clientId);

    client.ws.send(JSON.stringify({
      type: 'subscribed',
      vaultId,
      timestamp: Date.now()
    }));

    console.log(`[WebSocket] Client ${clientId} subscribed to vault ${vaultId}`);

    // Send initial vault status - real data only, no mock values
    // For draft vaults without deployed contracts, show as incomplete
    this.sendVaultStatus(vaultId, {
      status: 'draft',
      lastActivity: Date.now(),
      beneficiaryCount: null, // Will show as "Not set" in UI
      assetValue: null // Will show as "Not configured" in UI
    });
  }

  handleVaultUnsubscription(clientId, vaultId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Remove vault from client's subscriptions
    client.subscribedVaults.delete(vaultId);

    // Remove client from vault's subscribers
    if (this.vaultSubscriptions.has(vaultId)) {
      this.vaultSubscriptions.get(vaultId).delete(clientId);
      
      // Clean up empty vault subscription
      if (this.vaultSubscriptions.get(vaultId).size === 0) {
        this.vaultSubscriptions.delete(vaultId);
      }
    }

    client.ws.send(JSON.stringify({
      type: 'unsubscribed',
      vaultId,
      timestamp: Date.now()
    }));

    console.log(`[WebSocket] Client ${clientId} unsubscribed from vault ${vaultId}`);
  }

  handleDisconnection(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Remove client from all vault subscriptions
    for (const vaultId of client.subscribedVaults) {
      if (this.vaultSubscriptions.has(vaultId)) {
        this.vaultSubscriptions.get(vaultId).delete(clientId);
        
        // Clean up empty vault subscription
        if (this.vaultSubscriptions.get(vaultId).size === 0) {
          this.vaultSubscriptions.delete(vaultId);
        }
      }
    }

    // Remove from user map
    if (client.userId && this.userClients.has(client.userId)) {
      this.userClients.get(client.userId).delete(clientId);
      if (this.userClients.get(client.userId).size === 0) {
        this.userClients.delete(client.userId);
      }
    }

    // Remove client
    this.clients.delete(clientId);
    console.log(`[WebSocket] Client ${clientId} disconnected`);
  }

  setupHeartbeat(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const heartbeat = setInterval(() => {
      if (!this.clients.has(clientId)) {
        clearInterval(heartbeat);
        return;
      }

      const timeSinceLastPing = Date.now() - client.lastPing;
      if (timeSinceLastPing > 60000) { // 60 seconds timeout
        console.log(`[WebSocket] Client ${clientId} timed out`);
        client.ws.close();
        clearInterval(heartbeat);
      }
    }, 30000); // Check every 30 seconds
  }

  // Public methods for sending updates
  sendVaultStatus(vaultId, statusData) {
    const subscribers = this.vaultSubscriptions.get(vaultId);
    if (!subscribers) return;

    const message = JSON.stringify({
      type: 'vault_status_update',
      vaultId,
      timestamp: Date.now(),
      ...statusData
    });

    for (const clientId of subscribers) {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === client.ws.OPEN) {
        client.ws.send(message);
      }
    }
  }

  sendBeneficiaryClaim(vaultId, claimData) {
    const subscribers = this.vaultSubscriptions.get(vaultId);
    if (!subscribers) return;

    const message = JSON.stringify({
      type: 'beneficiary_claim',
      vaultId,
      timestamp: Date.now(),
      ...claimData
    });

    for (const clientId of subscribers) {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === client.ws.OPEN) {
        client.ws.send(message);
      }
    }
  }

  sendActivityUpdate(vaultId, activityData) {
    const subscribers = this.vaultSubscriptions.get(vaultId);
    if (!subscribers) return;

    const message = JSON.stringify({
      type: 'activity_update',
      vaultId,
      timestamp: Date.now(),
      ...activityData
    });

    for (const clientId of subscribers) {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === client.ws.OPEN) {
        client.ws.send(message);
      }
    }
  }

  // Real-time updates - only send when actual events occur
  // The simulation is disabled in production; real updates come from:
  // - Contract events (on-chain activity)
  // - User actions (check-ins, beneficiary changes)
  // - Oracle callbacks (proof of life verification)
  startSimulation() {
    // NOTE: Mock simulation disabled - real-time updates should come from actual events
    // To enable demo mode for testing, set ENABLE_WS_DEMO=true in environment
    if (process.env.ENABLE_WS_DEMO !== 'true') {
      console.log('[WebSocket] Real-time simulation disabled (production mode)');
      return;
    }

    console.log('[WebSocket] Demo simulation enabled');
    
    // Demo mode: Simulate vault status updates every 30 seconds
    setInterval(() => {
      for (const vaultId of this.vaultSubscriptions.keys()) {
        // Random status updates
        if (Math.random() < 0.3) { // 30% chance
          this.sendVaultStatus(vaultId, {
            status: ['active', 'inactive', 'warning'][Math.floor(Math.random() * 3)],
            lastActivity: Date.now(),
            beneficiaryCount: Math.floor(Math.random() * 5) + 1,
            assetValue: (Math.random() * 100000).toFixed(2)
          });
        }

        // Random activity updates
        if (Math.random() < 0.2) { // 20% chance
          const activities = [
            { type: 'check_in', description: 'Owner checked in', severity: 'info' },
            { type: 'beneficiary_added', description: 'New beneficiary added', severity: 'info' },
            { type: 'asset_deposited', description: 'Assets deposited', severity: 'info' },
            { type: 'inactivity_warning', description: 'Approaching inactivity deadline', severity: 'warning' },
            { type: 'system_check', description: 'System health check completed', severity: 'info' }
          ];

          const activity = activities[Math.floor(Math.random() * activities.length)];
          this.sendActivityUpdate(vaultId, {
            activityType: activity.type,
            description: activity.description,
            severity: activity.severity
          });
        }

        // Rare beneficiary claims
        if (Math.random() < 0.05) { // 5% chance
          this.sendBeneficiaryClaim(vaultId, {
            beneficiary: `0x${Math.random().toString(16).substring(2, 8)}...`,
            amount: (Math.random() * 10000).toFixed(2)
          });
        }
      }
    }, 30000);
  }

  generateClientId() {
    return 'client_' + Math.random().toString(36).substring(2, 15);
  }

  // Get connection statistics
  getStats() {
    return {
      connectedClients: this.clients.size,
      subscribedVaults: this.vaultSubscriptions.size,
      connectedUsers: this.userClients.size,
      totalSubscriptions: Array.from(this.vaultSubscriptions.values())
        .reduce((sum, subscribers) => sum + subscribers.size, 0)
    };
  }

  /**
   * Send a real-time message to a specific user
   * @param {string} userId - Target user ID
   * @param {Object} payload - Message payload
   */
  sendUserMessage(userId, payload) {
    const clientIds = this.userClients.get(userId.toString());
    if (!clientIds || clientIds.size === 0) return false;

    const message = JSON.stringify({
      type: 'new_message',
      timestamp: Date.now(),
      ...payload
    });

    let sentCount = 0;
    for (const clientId of clientIds) {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === client.ws.OPEN) {
        client.ws.send(message);
        sentCount++;
      }
    }
    return sentCount > 0;
  }
}

// Singleton instance
const vaultStatusWS = new VaultStatusWebSocket();

export { vaultStatusWS };
export default vaultStatusWS;