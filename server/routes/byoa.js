/**
 * BYOA (Bring Your Own Agent) API Routes
 * Handles registration, management, and interaction with custom MCP agents
 */
import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { byoaSecurity } from '../middleware/byoaSecurity.js';
import { getCustomAgentService } from '../services/customAgentService.js';
import { createLogger } from '../utils/logger.js';
import { body, param, query, validationResult } from 'express-validator';

const router = express.Router();
const logger = createLogger('BYOARoutes');
const agentService = getCustomAgentService();

/**
 * @openapi
 * /api/byoa/register:
 *   post:
 *     summary: Register a new custom agent
 *     description: Register a custom AI agent using MCP protocol
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - mcpConfig
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 100
 *               description:
 *                 type: string
 *                 maxLength: 500
 *               category:
 *                 type: string
 *                 enum: [legal, tax, financial, technical, general, custom]
 *               mcpConfig:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [stdio, http, websocket]
 *                   endpoint:
 *                     type: string
 *                   authentication:
 *                     type: object
 *               rateLimits:
 *                 type: object
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Agent registered successfully
 *       400:
 *         description: Invalid configuration
 *       401:
 *         description: Authentication required
 */
router.post('/register',
  verifyAuth,
  byoaSecurity.validateRegistration,
  [
    body('name').notEmpty().trim().isLength({ max: 100 }),
    body('description').optional().trim().isLength({ max: 500 }),
    body('category').optional().isIn(['legal', 'tax', 'financial', 'technical', 'general', 'custom']),
    body('mcpConfig.type').isIn(['stdio', 'http', 'websocket']),
    body('mcpConfig.endpoint').notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const result = await agentService.registerAgent(
        req.user._id,
        req.body
      );

      logger.info(`Agent registered: ${result.agentId} by user ${req.user._id}`);

      res.status(201).json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Agent registration failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents:
 *   get:
 *     summary: List user's custom agents
 *     description: Get list of all custom agents registered by the user
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: boolean
 *         description: Include inactive agents
 *     responses:
 *       200:
 *         description: List of agents
 */
router.get('/agents',
  verifyAuth,
  [
    query('includeInactive').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      const includeInactive = req.query.includeInactive === 'true';
      const agents = await agentService.listUserAgents(
        req.user._id,
        includeInactive
      );

      res.json({
        success: true,
        data: {
          agents,
          count: agents.length
        }
      });
    } catch (error) {
      logger.error('Failed to list agents:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve agents'
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}:
 *   get:
 *     summary: Get agent details
 *     description: Get detailed information about a specific agent
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Agent details
 *       404:
 *         description: Agent not found
 */
router.get('/agents/:agentId',
  verifyAuth,
  [
    param('agentId').notEmpty()
  ],
  async (req, res) => {
    try {
      const agent = await agentService.getAgentDetails(req.params.agentId);

      // Check if user has access
      if (!agent.canUserAccess || !agent.canUserAccess(req.user._id)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      res.json({
        success: true,
        data: agent
      });
    } catch (error) {
      logger.error('Failed to get agent details:', error);
      res.status(404).json({
        success: false,
        error: 'Agent not found'
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}:
 *   put:
 *     summary: Update agent configuration
 *     description: Update a custom agent's configuration
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Agent updated
 */
router.put('/agents/:agentId',
  verifyAuth,
  byoaSecurity.validateUpdate,
  [
    param('agentId').notEmpty(),
    body('name').optional().trim().isLength({ max: 100 }),
    body('description').optional().trim().isLength({ max: 500 })
  ],
  async (req, res) => {
    try {
      const agent = await agentService.updateAgent(
        req.params.agentId,
        req.user._id,
        req.body
      );

      res.json({
        success: true,
        data: agent
      });
    } catch (error) {
      logger.error('Failed to update agent:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}:
 *   delete:
 *     summary: Delete a custom agent
 *     description: Remove a custom agent from the system
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Agent deleted
 */
router.delete('/agents/:agentId',
  verifyAuth,
  [
    param('agentId').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.deleteAgent(
        req.params.agentId,
        req.user._id
      );

      logger.info(`Agent deleted: ${req.params.agentId} by user ${req.user._id}`);

      res.json(result);
    } catch (error) {
      logger.error('Failed to delete agent:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/test:
 *     summary: Test agent connection
 *     description: Test if an agent can be connected to successfully
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mcpConfig
 *     responses:
 *       200:
 *         description: Connection test results
 */
router.post('/test',
  verifyAuth,
  byoaSecurity.validateTest,
  [
    body('mcpConfig.type').isIn(['stdio', 'http', 'websocket']),
    body('mcpConfig.endpoint').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.validateAgentConnection(req.body.mcpConfig);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Connection test failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}/test:
 *   post:
 *     summary: Test existing agent connection
 *     description: Test if an existing agent is reachable
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Connection test results
 */
router.post('/agents/:agentId/test',
  verifyAuth,
  [
    param('agentId').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.testAgentConnection(req.params.agentId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Agent test failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}/verify:
 *   post:
 *     summary: Verify agent ownership
 *     description: Verify ownership of a custom agent
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - verificationToken
 *             properties:
 *               verificationToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Agent verified
 */
router.post('/agents/:agentId/verify',
  verifyAuth,
  [
    param('agentId').notEmpty(),
    body('verificationToken').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.verifyAgent(
        req.params.agentId,
        req.body.verificationToken
      );

      logger.info(`Agent verified: ${req.params.agentId}`);

      res.json(result);
    } catch (error) {
      logger.error('Agent verification failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}/tools/{toolName}:
 *   post:
 *     summary: Execute tool on custom agent
 *     description: Execute a specific tool on a custom agent
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: toolName
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Tool execution result
 */
router.post('/agents/:agentId/tools/:toolName',
  verifyAuth,
  byoaSecurity.validateToolExecution,
  [
    param('agentId').notEmpty(),
    param('toolName').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.executeAgentTool(
        req.params.agentId,
        req.params.toolName,
        req.body,
        req.user._id
      );

      res.json(result);
    } catch (error) {
      logger.error('Tool execution failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}/resources/{resourceUri}:
 *   get:
 *     summary: Get resource from custom agent
 *     description: Retrieve a resource from a custom agent
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: resourceUri
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Resource data
 */
router.get('/agents/:agentId/resources/:resourceUri',
  verifyAuth,
  byoaSecurity.validateResourceAccess,
  [
    param('agentId').notEmpty(),
    param('resourceUri').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.getAgentResource(
        req.params.agentId,
        req.params.resourceUri,
        req.user._id
      );

      res.json(result);
    } catch (error) {
      logger.error('Resource retrieval failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/agents/{agentId}/sample:
 *   post:
 *     summary: Sample from custom agent
 *     description: Get a response from the agent's model (if supported)
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - prompt
 *             properties:
 *               prompt:
 *                 type: string
 *               options:
 *                 type: object
 *     responses:
 *       200:
 *         description: Agent response
 */
router.post('/agents/:agentId/sample',
  verifyAuth,
  byoaSecurity.validateSampling,
  [
    param('agentId').notEmpty(),
    body('prompt').notEmpty()
  ],
  async (req, res) => {
    try {
      const result = await agentService.sampleFromAgent(
        req.params.agentId,
        req.body.prompt,
        req.body.options || {},
        req.user._id
      );

      res.json(result);
    } catch (error) {
      logger.error('Sampling failed:', error);
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/public-agents:
 *   get:
 *     summary: List public agents
 *     description: Get list of publicly available custom agents
 *     tags: [BYOA]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *     responses:
 *       200:
 *         description: List of public agents
 */
router.get('/public-agents',
  [
    query('category').optional().isIn(['legal', 'tax', 'financial', 'technical', 'general', 'custom'])
  ],
  async (req, res) => {
    try {
      const CustomAgent = (await import('../models/CustomAgent.js')).default;
      const agents = await CustomAgent.findPublicAgents(req.query.category);

      res.json({
        success: true,
        data: {
          agents: agents.map(a => a.toSafeObject()),
          count: agents.length
        }
      });
    } catch (error) {
      logger.error('Failed to list public agents:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve public agents'
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/statistics:
 *   get:
 *     summary: Get usage statistics
 *     description: Get usage statistics for user's custom agents
 *     tags: [BYOA]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Usage statistics
 */
router.get('/statistics',
  verifyAuth,
  async (req, res) => {
    try {
      const stats = await agentService.getUsageStatistics(req.user._id);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      logger.error('Failed to get statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve statistics'
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/platform/tools:
 *   get:
 *     summary: List platform tools
 *     description: Get list of platform tools available for custom agents
 *     tags: [BYOA]
 *     responses:
 *       200:
 *         description: List of platform tools
 */
router.get('/platform/tools',
  async (req, res) => {
    try {
      const { getMCPServerWrapper } = await import('../services/mcpServerWrapper.js');
      const mcpServer = getMCPServerWrapper();

      res.json({
        success: true,
        data: {
          tools: mcpServer.tools,
          count: mcpServer.tools.length
        }
      });
    } catch (error) {
      logger.error('Failed to get platform tools:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve platform tools'
      });
    }
  }
);

/**
 * @openapi
 * /api/byoa/platform/resources:
 *   get:
 *     summary: List platform resources
 *     description: Get list of platform resources available for custom agents
 *     tags: [BYOA]
 *     responses:
 *       200:
 *         description: List of platform resources
 */
router.get('/platform/resources',
  async (req, res) => {
    try {
      const { getMCPServerWrapper } = await import('../services/mcpServerWrapper.js');
      const mcpServer = getMCPServerWrapper();

      res.json({
        success: true,
        data: {
          resources: mcpServer.resources,
          count: mcpServer.resources.length
        }
      });
    } catch (error) {
      logger.error('Failed to get platform resources:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve platform resources'
      });
    }
  }
);

export default router;