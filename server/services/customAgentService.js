/**
 * Custom Agent Service
 * Manages registration, validation, and orchestration of custom MCP agents
 */
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { createMCPClient } from './mcpClient.js';
import { getMCPServerWrapper } from './mcpServerWrapper.js';
import CustomAgent from '../models/CustomAgent.js';
import { createLogger } from '../utils/logger.js';
import crypto from 'crypto';

const logger = createLogger('CustomAgentService');

/**
 * Service for managing custom agents via MCP
 */
export class CustomAgentService extends EventEmitter {
  constructor() {
    super();
    this.activeConnections = new Map(); // agentId -> MCPClient
    this.agentCache = new Map(); // agentId -> agent data
    this.healthCheckInterval = 60000; // 1 minute
    this.mcpServer = getMCPServerWrapper();
    this.startHealthChecks();
  }

  /**
   * Register a new custom agent
   */
  async registerAgent(userId, agentConfig) {
    logger.info(`Registering custom agent for user ${userId}`, {
      name: agentConfig.name,
      type: agentConfig.mcpConfig.type
    });

    try {
      // Validate the MCP connection
      const validationResult = await this.validateAgentConnection(agentConfig.mcpConfig);
      
      if (!validationResult.compatible) {
        throw new Error(`Agent validation failed: ${validationResult.error}`);
      }

      // Generate unique agent ID
      const agentId = `custom_${userId}_${Date.now()}_${uuidv4().slice(0, 8)}`;

      // Create verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');

      // Create agent record
      const customAgent = new CustomAgent({
        userId,
        agentId,
        name: agentConfig.name,
        description: agentConfig.description,
        category: agentConfig.category || 'custom',
        mcpConfig: {
          type: agentConfig.mcpConfig.type,
          endpoint: agentConfig.mcpConfig.endpoint,
          authentication: agentConfig.mcpConfig.authentication,
          environment: agentConfig.mcpConfig.environment,
          capabilities: validationResult.capabilities,
          tools: validationResult.tools.map(tool => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema
          })),
          resources: validationResult.resources.map(resource => ({
            uri: resource.uri,
            name: resource.name,
            description: resource.description,
            mimeType: resource.mimeType
          }))
        },
        status: 'pending',
        verificationStatus: {
          isVerified: false,
          verificationToken,
          verificationMethod: agentConfig.mcpConfig.type === 'http' ? 'webhook' : 'manual'
        },
        rateLimits: {
          requestsPerMinute: agentConfig.rateLimits?.requestsPerMinute || 60,
          requestsPerHour: agentConfig.rateLimits?.requestsPerHour || 1000,
          requestsPerDay: agentConfig.rateLimits?.requestsPerDay || 10000
        },
        metadata: {
          icon: agentConfig.icon,
          color: agentConfig.color,
          tags: agentConfig.tags || [],
          website: agentConfig.website,
          documentation: agentConfig.documentation
        }
      });

      await customAgent.save();

      // Cache the agent
      this.agentCache.set(agentId, customAgent);

      logger.info(`Custom agent registered successfully: ${agentId}`);

      return {
        success: true,
        agentId,
        verificationToken: verificationToken,
        verificationInstructions: this.getVerificationInstructions(
          agentConfig.mcpConfig.type,
          verificationToken
        ),
        agent: customAgent.toSafeObject()
      };

    } catch (error) {
      logger.error('Failed to register custom agent:', error);
      throw error;
    }
  }

  /**
   * Validate an agent MCP connection
   */
  async validateAgentConnection(mcpConfig) {
    logger.info('Validating agent MCP connection', { type: mcpConfig.type });

    try {
      const client = createMCPClient(mcpConfig);
      const result = await client.validateCompatibility();
      await client.disconnect();
      
      return result;
    } catch (error) {
      logger.error('Agent validation failed:', error);
      return {
        compatible: false,
        error: error.message
      };
    }
  }

  /**
   * Verify agent ownership
   */
  async verifyAgent(agentId, verificationToken) {
    logger.info(`Verifying agent: ${agentId}`);

    try {
      const agent = await CustomAgent.findOne({ agentId })
        .select('+verificationStatus.verificationToken');
      
      if (!agent) {
        throw new Error('Agent not found');
      }

      if (agent.verificationStatus.isVerified) {
        return {
          success: true,
          message: 'Agent already verified'
        };
      }

      if (agent.verificationStatus.verificationToken !== verificationToken) {
        throw new Error('Invalid verification token');
      }

      // Mark as verified
      agent.verificationStatus.isVerified = true;
      agent.verificationStatus.verifiedAt = new Date();
      agent.status = 'active';
      
      await agent.save();

      // Update cache
      this.agentCache.set(agentId, agent);

      logger.info(`Agent verified successfully: ${agentId}`);

      return {
        success: true,
        message: 'Agent verified successfully'
      };

    } catch (error) {
      logger.error('Agent verification failed:', error);
      throw error;
    }
  }

  /**
   * Connect to a custom agent
   */
  async connectToAgent(agentId) {
    logger.info(`Connecting to agent: ${agentId}`);

    // Check if already connected
    if (this.activeConnections.has(agentId)) {
      return this.activeConnections.get(agentId);
    }

    try {
      // Get agent from cache or database
      let agent = this.agentCache.get(agentId);
      if (!agent) {
        agent = await CustomAgent.findOne({ agentId });
        if (!agent) {
          throw new Error('Agent not found');
        }
        this.agentCache.set(agentId, agent);
      }

      // Check agent status
      if (agent.status !== 'active') {
        throw new Error(`Agent is not active: ${agent.status}`);
      }

      // Create MCP client
      const client = createMCPClient(agent.mcpConfig);
      
      // Set up event listeners
      client.on('connected', () => {
        logger.info(`Connected to agent: ${agentId}`);
        this.emit('agentConnected', agentId);
      });

      client.on('disconnected', () => {
        logger.warn(`Disconnected from agent: ${agentId}`);
        this.activeConnections.delete(agentId);
        this.emit('agentDisconnected', agentId);
      });

      client.on('error', (error) => {
        logger.error(`Agent error: ${agentId}`, error);
        this.emit('agentError', { agentId, error });
      });

      // Connect
      await client.connect();

      // Store connection
      this.activeConnections.set(agentId, client);

      // Update last connected time
      await CustomAgent.updateOne(
        { agentId },
        { 
          $set: { lastConnectedAt: new Date() },
          $inc: { 'usage.totalConnections': 1 }
        }
      );

      return client;

    } catch (error) {
      logger.error(`Failed to connect to agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * Execute a tool on a custom agent
   */
  async executeAgentTool(agentId, toolName, params, userId) {
    logger.info(`Executing tool on agent ${agentId}: ${toolName}`);

    try {
      // Check rate limits
      await this.checkRateLimits(agentId, userId);

      // Get or create connection
      const client = await this.connectToAgent(agentId);

      // Execute tool
      const startTime = Date.now();
      const result = await client.executeTool(toolName, params);
      const executionTime = Date.now() - startTime;

      // Update usage statistics
      await this.updateUsageStats(agentId, toolName, executionTime);

      logger.info(`Tool executed successfully on agent ${agentId}: ${toolName}`);

      return {
        success: true,
        result,
        executionTime,
        agentId
      };

    } catch (error) {
      logger.error(`Failed to execute tool on agent ${agentId}:`, error);
      
      // Record error
      await this.recordError(agentId, toolName, error);
      
      throw error;
    }
  }

  /**
   * Get resource from a custom agent
   */
  async getAgentResource(agentId, resourceUri, userId) {
    logger.info(`Getting resource from agent ${agentId}: ${resourceUri}`);

    try {
      // Check rate limits
      await this.checkRateLimits(agentId, userId);

      // Get or create connection
      const client = await this.connectToAgent(agentId);

      // Get resource
      const result = await client.getResource(resourceUri);

      logger.info(`Resource retrieved successfully from agent ${agentId}: ${resourceUri}`);

      return {
        success: true,
        resource: result,
        agentId
      };

    } catch (error) {
      logger.error(`Failed to get resource from agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * Sample from a custom agent (if supported)
   */
  async sampleFromAgent(agentId, prompt, options, userId) {
    logger.info(`Sampling from agent ${agentId}`);

    try {
      // Check rate limits
      await this.checkRateLimits(agentId, userId);

      // Get or create connection
      const client = await this.connectToAgent(agentId);

      // Check if sampling is supported
      if (!client.capabilities.sampling) {
        throw new Error('Agent does not support sampling');
      }

      // Sample
      const result = await client.sample(prompt, options);

      logger.info(`Sampling successful from agent ${agentId}`);

      return {
        success: true,
        response: result,
        agentId
      };

    } catch (error) {
      logger.error(`Failed to sample from agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * List user's custom agents
   */
  async listUserAgents(userId, includeInactive = false) {
    logger.info(`Listing agents for user ${userId}`);

    try {
      const query = { userId };
      if (!includeInactive) {
        query.status = 'active';
      }

      const agents = await CustomAgent.find(query)
        .sort({ createdAt: -1 })
        .lean();

      return agents.map(agent => ({
        agentId: agent.agentId,
        name: agent.name,
        description: agent.description,
        category: agent.category,
        status: agent.status,
        isVerified: agent.verificationStatus.isVerified,
        capabilities: agent.mcpConfig.capabilities,
        toolsCount: agent.mcpConfig.tools?.length || 0,
        resourcesCount: agent.mcpConfig.resources?.length || 0,
        usage: agent.usage,
        metadata: agent.metadata,
        createdAt: agent.createdAt,
        lastUsedAt: agent.lastUsedAt
      }));

    } catch (error) {
      logger.error('Failed to list user agents:', error);
      throw error;
    }
  }

  /**
   * Get agent details
   */
  async getAgentDetails(agentId) {
    logger.info(`Getting details for agent ${agentId}`);

    try {
      const agent = await CustomAgent.findOne({ agentId });
      
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Check if connected
      const isConnected = this.activeConnections.has(agentId);
      
      return {
        ...agent.toSafeObject(),
        isConnected,
        connectionStatus: isConnected ? 'connected' : 'disconnected'
      };

    } catch (error) {
      logger.error('Failed to get agent details:', error);
      throw error;
    }
  }

  /**
   * Update agent configuration
   */
  async updateAgent(agentId, userId, updates) {
    logger.info(`Updating agent ${agentId}`);

    try {
      const agent = await CustomAgent.findOne({ agentId, userId });
      
      if (!agent) {
        throw new Error('Agent not found or unauthorized');
      }

      // Update allowed fields
      const allowedUpdates = ['name', 'description', 'category', 'rateLimits', 'metadata'];
      
      for (const field of allowedUpdates) {
        if (updates[field] !== undefined) {
          agent[field] = updates[field];
        }
      }

      agent.updatedAt = new Date();
      await agent.save();

      // Update cache
      this.agentCache.set(agentId, agent);

      // Disconnect if connected (to apply new config)
      if (this.activeConnections.has(agentId)) {
        const client = this.activeConnections.get(agentId);
        await client.disconnect();
        this.activeConnections.delete(agentId);
      }

      logger.info(`Agent updated successfully: ${agentId}`);

      return agent.toSafeObject();

    } catch (error) {
      logger.error('Failed to update agent:', error);
      throw error;
    }
  }

  /**
   * Delete a custom agent
   */
  async deleteAgent(agentId, userId) {
    logger.info(`Deleting agent ${agentId}`);

    try {
      const agent = await CustomAgent.findOne({ agentId, userId });
      
      if (!agent) {
        throw new Error('Agent not found or unauthorized');
      }

      // Disconnect if connected
      if (this.activeConnections.has(agentId)) {
        const client = this.activeConnections.get(agentId);
        await client.disconnect();
        this.activeConnections.delete(agentId);
      }

      // Remove from cache
      this.agentCache.delete(agentId);

      // Delete from database
      await agent.deleteOne();

      logger.info(`Agent deleted successfully: ${agentId}`);

      return {
        success: true,
        message: 'Agent deleted successfully'
      };

    } catch (error) {
      logger.error('Failed to delete agent:', error);
      throw error;
    }
  }

  /**
   * Test agent connection
   */
  async testAgentConnection(agentId) {
    logger.info(`Testing connection for agent ${agentId}`);

    try {
      const client = await this.connectToAgent(agentId);
      const status = client.getStatus();
      
      return {
        success: true,
        connected: status.isConnected,
        capabilities: status.capabilities,
        toolsCount: status.toolsCount,
        resourcesCount: status.resourcesCount
      };

    } catch (error) {
      logger.error('Connection test failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check rate limits
   */
  async checkRateLimits(agentId, userId) {
    const agent = await CustomAgent.findOne({ agentId });
    
    if (!agent) {
      throw new Error('Agent not found');
    }

    // Check user-specific rate limits
    const now = Date.now();
    const userKey = `${agentId}:${userId}`;
    
    // This would integrate with Redis for proper rate limiting
    // For now, return true
    return true;
  }

  /**
   * Update usage statistics
   */
  async updateUsageStats(agentId, toolName, executionTime) {
    await CustomAgent.updateOne(
      { agentId },
      {
        $inc: {
          'usage.totalRequests': 1,
          [`usage.toolUsage.${toolName}`]: 1
        },
        $set: {
          lastUsedAt: new Date()
        },
        $push: {
          'usage.recentExecutions': {
            $each: [{
              toolName,
              executionTime,
              timestamp: new Date()
            }],
            $slice: -100 // Keep last 100 executions
          }
        }
      }
    );
  }

  /**
   * Record error
   */
  async recordError(agentId, toolName, error) {
    await CustomAgent.updateOne(
      { agentId },
      {
        $inc: {
          'usage.totalErrors': 1
        },
        $push: {
          'errors': {
            $each: [{
              toolName,
              error: error.message,
              timestamp: new Date()
            }],
            $slice: -50 // Keep last 50 errors
          }
        }
      }
    );
  }

  /**
   * Start health checks for connected agents
   */
  startHealthChecks() {
    setInterval(async () => {
      for (const [agentId, client] of this.activeConnections) {
        try {
          const status = client.getStatus();
          
          if (!status.isConnected) {
            logger.warn(`Agent ${agentId} is disconnected, attempting reconnection`);
            this.activeConnections.delete(agentId);
          }
        } catch (error) {
          logger.error(`Health check failed for agent ${agentId}:`, error);
        }
      }
    }, this.healthCheckInterval);
  }

  /**
   * Get verification instructions based on connection type
   */
  getVerificationInstructions(connectionType, verificationToken) {
    switch (connectionType) {
      case 'http':
        return {
          method: 'webhook',
          instructions: `Add a webhook endpoint at /mcp/verify that returns the token: ${verificationToken}`,
          testEndpoint: `/api/byoa/verify`
        };
        
      case 'websocket':
        return {
          method: 'handshake',
          instructions: `Your WebSocket server must respond to a verification handshake with token: ${verificationToken}`,
          testEndpoint: `/api/byoa/verify`
        };
        
      case 'stdio':
        return {
          method: 'manual',
          instructions: `Run your agent with the environment variable MCP_VERIFICATION_TOKEN=${verificationToken}`,
          testEndpoint: `/api/byoa/verify`
        };
        
      default:
        return {
          method: 'manual',
          instructions: 'Please contact support for verification instructions',
          testEndpoint: `/api/byoa/verify`
        };
    }
  }

  /**
   * Get usage statistics for all agents
   */
  async getUsageStatistics(userId) {
    const agents = await CustomAgent.find({ userId });
    
    const stats = {
      totalAgents: agents.length,
      activeAgents: agents.filter(a => a.status === 'active').length,
      totalRequests: agents.reduce((sum, a) => sum + (a.usage?.totalRequests || 0), 0),
      totalErrors: agents.reduce((sum, a) => sum + (a.usage?.totalErrors || 0), 0),
      agentStats: agents.map(a => ({
        agentId: a.agentId,
        name: a.name,
        requests: a.usage?.totalRequests || 0,
        errors: a.usage?.totalErrors || 0,
        lastUsed: a.lastUsedAt
      }))
    };
    
    return stats;
  }
}

// Singleton instance
let serviceInstance = null;

export function getCustomAgentService() {
  if (!serviceInstance) {
    serviceInstance = new CustomAgentService();
  }
  return serviceInstance;
}

export default CustomAgentService;