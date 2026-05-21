/**
 * BYOA Security Middleware
 * Implements security measures for custom agent operations
 */
import rateLimit from 'express-rate-limit';
import { createLogger } from '../utils/logger.js';
import CustomAgent from '../models/CustomAgent.js';
import crypto from 'crypto';
import { URL } from 'url';

const logger = createLogger('BYOASecurity');

/**
 * Rate limiters for different BYOA operations
 */
const rateLimiters = {
  // Agent registration - strict limit
  registration: rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: 'Too many agent registration attempts. Please try again later.',
    standardHeaders: true,
    legacyHeaders: false
  }),

  // Tool execution - moderate limit
  toolExecution: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 60,
    message: 'Too many tool executions. Please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${req.user._id}:${req.params.agentId}`
  }),

  // Resource access - lenient limit
  resourceAccess: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 100,
    message: 'Too many resource requests. Please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${req.user._id}:${req.params.agentId}`
  }),

  // Connection testing - moderate limit
  connectionTest: rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 10,
    message: 'Too many connection tests. Please wait before trying again.',
    standardHeaders: true,
    legacyHeaders: false
  }),

  // Sampling - strict limit
  sampling: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10,
    message: 'Too many sampling requests. Please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${req.user._id}:${req.params.agentId}`
  })
};

/**
 * Security middleware functions
 */
export const byoaSecurity = {
  /**
   * Validate agent registration request
   */
  validateRegistration: [
    rateLimiters.registration,
    async (req, res, next) => {
      try {
        const { mcpConfig } = req.body;
        
        // Validate endpoint URL/command
        if (!validateEndpoint(mcpConfig.type, mcpConfig.endpoint)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid or unsafe endpoint configuration'
          });
        }

        // Check for duplicate endpoints
        const existingAgent = await CustomAgent.findOne({
          userId: req.user._id,
          'mcpConfig.endpoint': mcpConfig.endpoint
        });

        if (existingAgent) {
          return res.status(409).json({
            success: false,
            error: 'An agent with this endpoint already exists'
          });
        }

        // Validate authentication config
        if (!validateAuthentication(mcpConfig.authentication)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid authentication configuration'
          });
        }

        // Check user's agent limit
        const agentCount = await CustomAgent.countDocuments({
          userId: req.user._id,
          status: { $ne: 'deleted' }
        });

        const maxAgents = req.user.subscription?.maxAgents || 10;
        if (agentCount >= maxAgents) {
          return res.status(403).json({
            success: false,
            error: `Agent limit reached (${maxAgents}). Please upgrade your subscription.`
          });
        }

        next();
      } catch (error) {
        logger.error('Registration validation error:', error);
        res.status(500).json({
          success: false,
          error: 'Validation failed'
        });
      }
    }
  ],

  /**
   * Validate agent update request
   */
  validateUpdate: async (req, res, next) => {
    try {
      // Prevent updating critical fields
      const forbiddenFields = ['mcpConfig.endpoint', 'userId', 'agentId', 'verificationStatus'];
      
      for (const field of forbiddenFields) {
        if (hasNestedProperty(req.body, field)) {
          return res.status(400).json({
            success: false,
            error: `Cannot update field: ${field}`
          });
        }
      }

      // Validate metadata if provided
      if (req.body.metadata) {
        if (!validateMetadata(req.body.metadata)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid metadata'
          });
        }
      }

      next();
    } catch (error) {
      logger.error('Update validation error:', error);
      res.status(500).json({
        success: false,
        error: 'Validation failed'
      });
    }
  },

  /**
   * Validate connection test request
   */
  validateTest: [
    rateLimiters.connectionTest,
    async (req, res, next) => {
      try {
        const { mcpConfig } = req.body;
        
        // Validate endpoint
        if (!validateEndpoint(mcpConfig.type, mcpConfig.endpoint)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid or unsafe endpoint configuration'
          });
        }

        // Limit test duration
        req.testTimeout = 10000; // 10 seconds max

        next();
      } catch (error) {
        logger.error('Test validation error:', error);
        res.status(500).json({
          success: false,
          error: 'Validation failed'
        });
      }
    }
  ],

  /**
   * Validate tool execution request
   */
  validateToolExecution: [
    rateLimiters.toolExecution,
    async (req, res, next) => {
      try {
        const { agentId, toolName } = req.params;
        
        // Check if agent exists and is active
        const agent = await CustomAgent.findOne({ agentId });
        
        if (!agent) {
          return res.status(404).json({
            success: false,
            error: 'Agent not found'
          });
        }

        if (!agent.canUserAccess(req.user._id)) {
          return res.status(403).json({
            success: false,
            error: 'Access denied to this agent'
          });
        }

        if (agent.status !== 'active') {
          return res.status(403).json({
            success: false,
            error: `Agent is ${agent.status}`
          });
        }

        // Check if tool exists
        const tool = agent.mcpConfig.tools.find(t => t.name === toolName);
        if (!tool) {
          return res.status(404).json({
            success: false,
            error: 'Tool not found'
          });
        }

        // Validate tool parameters
        if (!validateToolParams(req.body, tool.inputSchema)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid tool parameters'
          });
        }

        // Check tool-specific rate limits
        if (tool.rateLimit) {
          // This would integrate with Redis for proper rate limiting
          // For now, pass through
        }

        // Sanitize parameters
        req.body = sanitizeParams(req.body);

        next();
      } catch (error) {
        logger.error('Tool execution validation error:', error);
        res.status(500).json({
          success: false,
          error: 'Validation failed'
        });
      }
    }
  ],

  /**
   * Validate resource access request
   */
  validateResourceAccess: [
    rateLimiters.resourceAccess,
    async (req, res, next) => {
      try {
        const { agentId, resourceUri } = req.params;
        
        // Check if agent exists and is active
        const agent = await CustomAgent.findOne({ agentId });
        
        if (!agent) {
          return res.status(404).json({
            success: false,
            error: 'Agent not found'
          });
        }

        if (!agent.canUserAccess(req.user._id)) {
          return res.status(403).json({
            success: false,
            error: 'Access denied to this agent'
          });
        }

        // Check if resource exists
        const resource = agent.mcpConfig.resources.find(r => r.uri === resourceUri);
        if (!resource) {
          return res.status(404).json({
            success: false,
            error: 'Resource not found'
          });
        }

        next();
      } catch (error) {
        logger.error('Resource access validation error:', error);
        res.status(500).json({
          success: false,
          error: 'Validation failed'
        });
      }
    }
  ],

  /**
   * Validate sampling request
   */
  validateSampling: [
    rateLimiters.sampling,
    async (req, res, next) => {
      try {
        const { agentId } = req.params;
        const { prompt } = req.body;
        
        // Check prompt length
        if (prompt.length > 10000) {
          return res.status(400).json({
            success: false,
            error: 'Prompt too long (max 10000 characters)'
          });
        }

        // Check for potential injection attacks
        if (containsInjectionPatterns(prompt)) {
          logger.warn(`Potential injection attempt from user ${req.user._id}`);
          return res.status(400).json({
            success: false,
            error: 'Invalid prompt content detected'
          });
        }

        // Sanitize prompt
        req.body.prompt = sanitizePrompt(prompt);

        next();
      } catch (error) {
        logger.error('Sampling validation error:', error);
        res.status(500).json({
          success: false,
          error: 'Validation failed'
        });
      }
    }
  ]
};

/**
 * Validate endpoint based on connection type
 */
function validateEndpoint(type, endpoint) {
  try {
    switch (type) {
      case 'http':
      case 'websocket':
        // Validate URL
        const url = new URL(endpoint);
        
        // Block localhost and private IPs for security
        const blockedHosts = [
          'localhost',
          '127.0.0.1',
          '0.0.0.0',
          '::1',
          '169.254.', // Link-local
          '10.', // Private
          '172.16.', '172.17.', '172.18.', '172.19.',
          '172.20.', '172.21.', '172.22.', '172.23.',
          '172.24.', '172.25.', '172.26.', '172.27.',
          '172.28.', '172.29.', '172.30.', '172.31.', // Private
          '192.168.' // Private
        ];
        
        const hostname = url.hostname.toLowerCase();
        if (blockedHosts.some(blocked => hostname.startsWith(blocked))) {
          logger.warn(`Blocked endpoint attempt: ${endpoint}`);
          return false;
        }
        
        // Ensure HTTPS for production
        if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:' && url.protocol !== 'wss:') {
          return false;
        }
        
        return true;
        
      case 'stdio':
        // Validate command
        const allowedCommands = [
          'node',
          'python',
          'python3',
          'deno',
          'bun'
        ];
        
        const [command] = endpoint.split(' ');
        const baseCommand = command.split('/').pop();
        
        if (!allowedCommands.includes(baseCommand)) {
          logger.warn(`Blocked command attempt: ${endpoint}`);
          return false;
        }
        
        // Check for dangerous patterns
        const dangerousPatterns = [
          'rm ',
          'del ',
          'format',
          'sudo',
          'chmod',
          'chown',
          '&&',
          '||',
          ';',
          '|',
          '>',
          '<',
          '`',
          '$(',
          '${',
          'eval'
        ];
        
        if (dangerousPatterns.some(pattern => endpoint.includes(pattern))) {
          logger.warn(`Dangerous pattern in command: ${endpoint}`);
          return false;
        }
        
        return true;
        
      default:
        return false;
    }
  } catch (error) {
    logger.error('Endpoint validation error:', error);
    return false;
  }
}

/**
 * Validate authentication configuration
 */
function validateAuthentication(auth) {
  if (!auth) {
    logger.warn('BYOA endpoint registered without authentication configuration');
    return true; // No auth config means endpoint handles its own auth
  }

  const validTypes = ['none', 'apiKey', 'oauth2', 'basic'];
  if (!validTypes.includes(auth.type)) {
    logger.warn(`Invalid auth type: ${auth.type}`);
    return false;
  }
  
  // Validate OAuth2 config if present
  if (auth.type === 'oauth2' && auth.oauth2Config) {
    if (!auth.oauth2Config.tokenUrl || !auth.oauth2Config.clientId) {
      return false;
    }
  }
  
  return true;
}

/**
 * Validate metadata
 */
function validateMetadata(metadata) {
  // Check for required fields
  if (metadata.icon && metadata.icon.length > 100000) {
    return false; // Icon too large
  }
  
  if (metadata.color && !/^#[0-9a-fA-F]{6}$/.test(metadata.color)) {
    return false; // Invalid color format
  }
  
  if (metadata.tags && metadata.tags.length > 20) {
    return false; // Too many tags
  }
  
  return true;
}

/**
 * Validate tool parameters against schema
 */
function validateToolParams(params, schema) {
  if (!schema) {
    logger.warn('Tool invoked without parameter schema - skipping param validation');
    return true;
  }

  // Basic validation - would be enhanced with JSON Schema validator
  if (schema.required) {
    for (const required of schema.required) {
      if (!(required in params)) {
        return false;
      }
    }
  }
  
  return true;
}

/**
 * Check for injection patterns in prompts
 */
function containsInjectionPatterns(text) {
  const patterns = [
    /\{\{.*\}\}/g, // Template injection
    /<script.*?>.*?<\/script>/gi, // Script tags
    /javascript:/gi, // JavaScript protocol
    /on\w+\s*=/gi, // Event handlers
    /\$\{.*\}/g, // Template literals
    /import\s+.*from/gi, // Import statements
    /require\s*\(/gi, // Require statements
    /eval\s*\(/gi, // Eval
    /Function\s*\(/gi, // Function constructor
  ];
  
  return patterns.some(pattern => pattern.test(text));
}

/**
 * Sanitize prompt text
 */
function sanitizePrompt(prompt) {
  // Remove control characters
  // eslint-disable-next-line no-control-regex -- intent: strip ASCII control chars
  let sanitized = prompt.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  // Limit consecutive whitespace
  sanitized = sanitized.replace(/\s+/g, ' ');
  
  // Trim
  sanitized = sanitized.trim();
  
  return sanitized;
}

/**
 * Sanitize parameters
 */
export function sanitizeParams(params) {
  if (typeof params !== 'object') return params;
  
  const sanitized = {};
  
  for (const [key, value] of Object.entries(params)) {
    // Skip keys with suspicious patterns
    if (/^__.*__$/.test(key) || key.includes('.') || key.includes('[')) {
      continue;
    }
    
    if (typeof value === 'string') {
      sanitized[key] = sanitizePrompt(value);
    } else if (typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeParams(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(item => 
        typeof item === 'string' ? sanitizePrompt(item) : item
      );
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

/**
 * Check if object has nested property
 */
function hasNestedProperty(obj, path) {
  const parts = path.split('.');
  let current = obj;
  
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return false;
    }
  }
  
  return true;
}

export default byoaSecurity;