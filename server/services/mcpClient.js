/**
 * MCP (Model Context Protocol) Client Implementation
 * Handles JSON-RPC 2.0 communication with external MCP servers
 */
import { EventEmitter } from 'events';
import { spawn } from 'child_process';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { createLogger } from '../utils/logger.js';

// Dynamic import for WebSocket to handle environments where it might not be available
let WebSocket;
try {
  const ws = await import('ws');
  WebSocket = ws.default || ws.WebSocket;
} catch (e) {
  console.warn('WebSocket library not available, WebSocket connections will be disabled');
}

const logger = createLogger('MCPClient');

/**
 * MCP Client for connecting to external agent servers
 */
export class MCPClient extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.connectionType = config.type; // 'stdio', 'http', 'websocket'
    this.endpoint = config.endpoint;
    this.authentication = config.authentication;
    this.connection = null;
    this.requestQueue = new Map();
    this.capabilities = {};
    this.tools = [];
    this.resources = [];
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  /**
   * Connect to the MCP server
   */
  async connect() {
    try {
      logger.info(`Connecting to MCP server: ${this.connectionType} - ${this.endpoint}`);
      
      switch (this.connectionType) {
        case 'stdio':
          await this.connectStdio();
          break;
        case 'http':
          await this.connectHttp();
          break;
        case 'websocket':
          await this.connectWebSocket();
          break;
        default:
          throw new Error(`Unsupported connection type: ${this.connectionType}`);
      }

      // Initialize the connection
      await this.initialize();
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      logger.info('MCP client connected successfully');
      this.emit('connected');
      
      return true;
    } catch (error) {
      logger.error('Failed to connect to MCP server:', error);
      this.emit('error', error);
      await this.handleReconnect();
      throw error;
    }
  }

  /**
   * Connect via stdio (subprocess)
   */
  async connectStdio() {
    const [command, ...args] = this.endpoint.split(' ');
    
    this.connection = spawn(command, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        ...this.config.environment
      }
    });

    this.connection.stdout.on('data', (data) => {
      this.handleMessage(data.toString());
    });

    this.connection.stderr.on('data', (data) => {
      logger.error('MCP server stderr:', data.toString());
    });

    this.connection.on('error', (error) => {
      logger.error('MCP server process error:', error);
      this.handleDisconnect();
    });

    this.connection.on('close', (code) => {
      logger.info(`MCP server process closed with code ${code}`);
      this.handleDisconnect();
    });
  }

  /**
   * Connect via HTTP
   */
  async connectHttp() {
    this.connection = {
      type: 'http',
      endpoint: this.endpoint,
      headers: this.authentication ? {
        'Authorization': `Bearer ${this.authentication.apiKey}`,
        'Content-Type': 'application/json'
      } : {
        'Content-Type': 'application/json'
      }
    };
  }

  /**
   * Connect via WebSocket
   */
  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      const wsUrl = this.endpoint;
      const headers = {};
      
      if (this.authentication?.apiKey) {
        headers['Authorization'] = `Bearer ${this.authentication.apiKey}`;
      }

      this.connection = new WebSocket(wsUrl, { headers });

      this.connection.on('open', () => {
        logger.info('WebSocket connection established');
        resolve();
      });

      this.connection.on('message', (data) => {
        this.handleMessage(data.toString());
      });

      this.connection.on('error', (error) => {
        logger.error('WebSocket error:', error);
        reject(error);
      });

      this.connection.on('close', () => {
        logger.info('WebSocket connection closed');
        this.handleDisconnect();
      });
    });
  }

  /**
   * Initialize the MCP connection
   */
  async initialize() {
    const initResponse = await this.sendRequest('initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {
        tools: true,
        resources: true,
        sampling: true,
        tasks: true
      },
      clientInfo: {
        name: 'HEIR.ES Platform',
        version: '1.0.0'
      }
    });

    this.capabilities = initResponse.capabilities || {};
    
    // Get available tools
    if (this.capabilities.tools) {
      const toolsResponse = await this.sendRequest('tools/list', {});
      this.tools = toolsResponse.tools || [];
    }

    // Get available resources
    if (this.capabilities.resources) {
      const resourcesResponse = await this.sendRequest('resources/list', {});
      this.resources = resourcesResponse.resources || [];
    }

    logger.info('MCP initialization complete:', {
      capabilities: this.capabilities,
      toolsCount: this.tools.length,
      resourcesCount: this.resources.length
    });
  }

  /**
   * Send a JSON-RPC request
   */
  async sendRequest(method, params = {}) {
    const requestId = uuidv4();
    const request = {
      jsonrpc: '2.0',
      id: requestId,
      method,
      params
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.requestQueue.delete(requestId);
        reject(new Error(`Request timeout: ${method}`));
      }, 30000);

      this.requestQueue.set(requestId, {
        resolve: (result) => {
          clearTimeout(timeout);
          resolve(result);
        },
        reject: (error) => {
          clearTimeout(timeout);
          reject(error);
        }
      });

      this.sendMessage(request);
    });
  }

  /**
   * Send a message based on connection type
   */
  async sendMessage(message) {
    const jsonMessage = JSON.stringify(message);
    
    switch (this.connectionType) {
      case 'stdio':
        if (this.connection && this.connection.stdin) {
          this.connection.stdin.write(jsonMessage + '\n');
        }
        break;
        
      case 'http':
        try {
          const response = await axios.post(
            this.connection.endpoint,
            message,
            { headers: this.connection.headers }
          );
          this.handleMessage(JSON.stringify(response.data));
        } catch (error) {
          logger.error('HTTP request failed:', error);
          const requestId = message.id;
          if (requestId && this.requestQueue.has(requestId)) {
            const request = this.requestQueue.get(requestId);
            this.requestQueue.delete(requestId);
            request.reject(error);
          }
        }
        break;
        
      case 'websocket':
        if (this.connection && this.connection.readyState === WebSocket.OPEN) {
          this.connection.send(jsonMessage);
        }
        break;
    }
  }

  /**
   * Handle incoming messages
   */
  handleMessage(data) {
    try {
      // Handle potentially multiple JSON messages in the data
      const lines = data.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        try {
          const message = JSON.parse(line);
          
          // Handle JSON-RPC response
          if (message.id && this.requestQueue.has(message.id)) {
            const request = this.requestQueue.get(message.id);
            this.requestQueue.delete(message.id);
            
            if (message.error) {
              request.reject(new Error(message.error.message || 'Unknown error'));
            } else {
              request.resolve(message.result);
            }
          }
          
          // Handle JSON-RPC notification
          if (!message.id && message.method) {
            this.emit('notification', message);
          }
        } catch (parseError) {
          // Skip invalid JSON lines
          continue;
        }
      }
    } catch (error) {
      logger.error('Failed to handle message:', error);
    }
  }

  /**
   * Execute a tool
   */
  async executeTool(toolName, toolParams = {}) {
    const tool = this.tools.find(t => t.name === toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    logger.info(`Executing MCP tool: ${toolName}`, toolParams);
    
    return await this.sendRequest('tools/call', {
      name: toolName,
      arguments: toolParams
    });
  }

  /**
   * Get a resource
   */
  async getResource(resourceUri) {
    const resource = this.resources.find(r => r.uri === resourceUri);
    if (!resource) {
      throw new Error(`Resource not found: ${resourceUri}`);
    }

    logger.info(`Getting MCP resource: ${resourceUri}`);
    
    return await this.sendRequest('resources/read', {
      uri: resourceUri
    });
  }

  /**
   * Sample from the model
   */
  async sample(prompt, options = {}) {
    if (!this.capabilities.sampling) {
      throw new Error('Sampling not supported by this MCP server');
    }

    logger.info('Sampling from MCP server');
    
    return await this.sendRequest('sampling/createMessage', {
      messages: [{
        role: 'user',
        content: prompt
      }],
      ...options
    });
  }

  /**
   * Handle disconnection
   */
  handleDisconnect() {
    this.isConnected = false;
    this.emit('disconnected');
    
    // Clear pending requests
    for (const [requestId, request] of this.requestQueue) {
      request.reject(new Error('Connection lost'));
    }
    this.requestQueue.clear();
    
    // Attempt reconnection
    this.handleReconnect().catch(err => {
      logger.error('Reconnection attempt failed:', err.message);
    });
  }

  /**
   * Handle reconnection with exponential backoff
   */
  async handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached');
      this.emit('reconnectFailed');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    logger.info(`Attempting reconnection in ${delay}ms (attempt ${this.reconnectAttempts})`);

    return new Promise((resolve) => {
      setTimeout(async () => {
        try {
          await this.connect();
          resolve();
        } catch (error) {
          logger.warn(`Reconnection attempt ${this.reconnectAttempts} failed: ${error.message}`);
          resolve();
        }
      }, delay);
    });
  }

  /**
   * Disconnect from the MCP server
   */
  async disconnect() {
    logger.info('Disconnecting MCP client');
    
    switch (this.connectionType) {
      case 'stdio':
        if (this.connection) {
          this.connection.kill();
        }
        break;
        
      case 'websocket':
        if (this.connection) {
          this.connection.close();
        }
        break;
    }
    
    this.isConnected = false;
    this.connection = null;
    this.requestQueue.clear();
  }

  /**
   * Get client status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      connectionType: this.connectionType,
      endpoint: this.endpoint,
      capabilities: this.capabilities,
      toolsCount: this.tools.length,
      resourcesCount: this.resources.length,
      reconnectAttempts: this.reconnectAttempts
    };
  }

  /**
   * Validate MCP server compatibility
   */
  async validateCompatibility() {
    try {
      await this.connect();
      
      // Check for required capabilities
      const requiredCapabilities = ['tools', 'resources'];
      const missingCapabilities = requiredCapabilities.filter(
        cap => !this.capabilities[cap]
      );
      
      if (missingCapabilities.length > 0) {
        throw new Error(`Missing required capabilities: ${missingCapabilities.join(', ')}`);
      }
      
      await this.disconnect();
      
      return {
        compatible: true,
        capabilities: this.capabilities,
        tools: this.tools,
        resources: this.resources
      };
    } catch (error) {
      return {
        compatible: false,
        error: error.message
      };
    }
  }
}

/**
 * Create MCP client factory
 */
export function createMCPClient(config) {
  return new MCPClient(config);
}

export default MCPClient;