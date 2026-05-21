/**
 * Swarm Builder API Routes
 * Handles creation, management, and deployment of custom swarm configurations
 */
import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import SwarmConfiguration from '../models/SwarmConfiguration.js';
import { createLogger } from '../utils/logger.js';
import { builderRateLimit } from '../middleware/embedRateLimit.js';

const router = express.Router();
const logger = createLogger('SwarmBuilder');

/**
 * @openapi
 * /api/swarm/builder/create:
 *   post:
 *     summary: Create a new swarm configuration
 *     description: Create a custom swarm configuration for embedding
 *     tags: [Swarm Builder]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - selectedAgents
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 100
 *                 description: Name of the swarm configuration
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 description: Description of the swarm's purpose
 *               selectedAgents:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id: { type: string }
 *                     name: { type: string }
 *                     role: { type: string }
 *               leadAgent:
 *                 type: object
 *                 properties:
 *                   id: { type: string }
 *                   name: { type: string }
 *               layout:
 *                 type: object
 *               branding:
 *                 type: object
 *               settings:
 *                 type: object
 *     responses:
 *       201:
 *         description: Swarm configuration created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Authentication required
 */
router.post('/create', builderRateLimit, verifyAuth, async (req, res) => {
  try {
    const {
      name,
      description,
      selectedAgents,
      leadAgent,
      layout,
      branding,
      settings,
      category,
      tags
    } = req.body;

    // Comprehensive input validation
    if (!selectedAgents || !Array.isArray(selectedAgents) || selectedAgents.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one agent must be selected'
      });
    }

    if (selectedAgents.length > 20) {
      return res.status(400).json({
        success: false,
        error: 'Maximum 20 agents allowed per swarm'
      });
    }

    // Validate agent structure
    for (const agent of selectedAgents) {
      if (!agent.id || !agent.name || typeof agent.id !== 'string' || typeof agent.name !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Invalid agent data structure'
        });
      }
    }

    // Validate branding colors if provided
    if (branding?.primaryColor && !/^#[0-9a-fA-F]{6}$/.test(branding.primaryColor)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid primary color format'
      });
    }

    if (branding?.accentColor && !/^#[0-9a-fA-F]{6}$/.test(branding.accentColor)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid accent color format'
      });
    }

    // Sanitize text inputs
    const sanitizeName = name ? name.trim().substring(0, 100) : undefined;
    const sanitizeDescription = description ? description.trim().substring(0, 500) : undefined;

    // Validate lead agent is in selected agents
    if (leadAgent?.id) {
      const hasLeadAgent = selectedAgents.some(agent => agent.id === leadAgent.id);
      if (!hasLeadAgent) {
        return res.status(400).json({
          success: false,
          error: 'Lead agent must be selected in the agents list'
        });
      }
    }

    // Create new configuration
    const config = new SwarmConfiguration({
      userId: req.user._id,
      name: name || `Custom Swarm - ${new Date().toLocaleDateString()}`,
      description: description || '',
      selectedAgents,
      leadAgent,
      layout: {
        type: layout?.type || 'grid',
        columns: layout?.columns || 4,
        theme: layout?.theme || 'professional',
        showAnimation: layout?.showAnimation !== false,
        showAgentBios: layout?.showAgentBios !== false,
        compactMode: layout?.compactMode === true
      },
      branding: {
        firmName: branding?.firmName || '',
        logo: branding?.logo || null,
        primaryColor: branding?.primaryColor || '#6366f1',
        accentColor: branding?.accentColor || '#8b5cf6',
        welcomeMessage: branding?.welcomeMessage || 'Welcome to our AI advisory team. How can we assist you today?',
        disclaimer: branding?.disclaimer || 'Our AI advisors provide educational guidance only. Always consult licensed professionals.',
        hideHeader: branding?.hideHeader === true,
        hideFooter: branding?.hideFooter === true,
        showContactInfo: branding?.showContactInfo === true,
        contactInfo: branding?.contactInfo || {}
      },
      settings: {
        allowDelegation: settings?.allowDelegation !== false,
        sessionPersistence: settings?.sessionPersistence !== false,
        analyticsEnabled: settings?.analyticsEnabled !== false,
        requireConsent: settings?.requireConsent !== false,
        autoEndSession: settings?.autoEndSession || 30,
        allowFileUpload: settings?.allowFileUpload === true,
        maxSessionDuration: settings?.maxSessionDuration || 60
      },
      category: category || 'custom',
      tags: tags || [],
      status: 'draft'
    });

    await config.save();

    logger.info('Swarm configuration created', {
      configId: config.id,
      userId: req.user._id,
      agentCount: selectedAgents.length,
      category: config.category
    });

    res.status(201).json({
      success: true,
      data: {
        id: config.id,
        name: config.name,
        agentCount: config.agentCount,
        embedUrl: config.embedUrl,
        createdAt: config.createdAt
      }
    });

  } catch (error) {
    logger.error('Error creating swarm configuration', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to create swarm configuration'
    });
  }
});

/**
 * GET /api/swarm/builder
 * List user's swarm configurations
 * NOTE: Literal routes must be registered BEFORE /:id param routes
 */
router.get('/', verifyAuth, async (req, res) => {
  try {
    const { status, category, limit = 20, skip = 0 } = req.query;
    const userId = req.user._id;

    const query = { userId };
    if (status) {
      query.status = status;
    }
    if (category) {
      query.category = category;
    }

    const configs = await SwarmConfiguration.find(query)
      .sort({ updatedAt: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .select('id name description status category agentCount embedUrl stats createdAt updatedAt');

    const total = await SwarmConfiguration.countDocuments(query);

    res.json({
      success: true,
      data: {
        configs,
        pagination: {
          total,
          limit: parseInt(limit),
          skip: parseInt(skip),
          hasMore: total > (parseInt(skip) + configs.length)
        }
      }
    });

  } catch (error) {
    logger.error('Error listing swarm configurations', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to list swarm configurations'
    });
  }
});

/**
 * GET /api/swarm/builder/templates/public
 * Get public swarm templates
 */
router.get('/templates/public', async (req, res) => {
  try {
    const { category, limit = 10 } = req.query;

    const templates = await SwarmConfiguration.findPublicTemplates(category)
      .limit(parseInt(limit))
      .select('id name description category selectedAgents layout branding stats');

    res.json({
      success: true,
      data: { templates }
    });

  } catch (error) {
    logger.error('Error fetching public templates', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch public templates'
    });
  }
});

/**
 * GET /api/swarm/builder/stats
 * Get user's swarm builder statistics
 */
router.get('/stats', verifyAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    const stats = await SwarmConfiguration.getUsageStats(userId);

    res.json({
      success: true,
      data: stats[0] || {
        totalConfigs: 0,
        activeConfigs: 0,
        totalSessions: 0,
        totalMessages: 0,
        avgSessionDuration: 0
      }
    });

  } catch (error) {
    logger.error('Error fetching swarm builder stats', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

// --- Parameterized /:id routes below (must come after literal routes) ---

/**
 * GET /api/swarm/builder/:id
 * Get a specific swarm configuration
 */
router.get('/:id', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const config = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Swarm configuration not found'
      });
    }

    res.json({
      success: true,
      data: config
    });

  } catch (error) {
    logger.error('Error fetching swarm configuration', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch swarm configuration'
    });
  }
});

/**
 * PUT /api/swarm/builder/:id
 * Update a swarm configuration
 */

const SERVER_MANAGED_FIELDS = new Set([
  '_id', '__v', 'id', 'userId',
  'version', 'previousVersions',
  'stats', 'createdAt', 'updatedAt',
  'archivedAt', 'lastDeployed',
  'embedUrl', 'agentCount',
  'templateId', 'templateVersion',
  'embedConfig'
]);

router.put('/:id', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const rawUpdates = req.body;

    const config = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Swarm configuration not found'
      });
    }

    if (rawUpdates.selectedAgents) {
      if (!Array.isArray(rawUpdates.selectedAgents) || rawUpdates.selectedAgents.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'At least one agent must be selected'
        });
      }

      if (rawUpdates.leadAgent?.id) {
        const hasLeadAgent = rawUpdates.selectedAgents.some(agent => agent.id === rawUpdates.leadAgent.id);
        if (!hasLeadAgent) {
          return res.status(400).json({
            success: false,
            error: 'Lead agent must be selected in the agents list'
          });
        }
      }
    }

    if (rawUpdates.selectedAgents || rawUpdates.layout || rawUpdates.branding) {
      config.createVersionSnapshot('Update via builder');
    }

    for (const key of Object.keys(rawUpdates)) {
      if (rawUpdates[key] !== undefined && !SERVER_MANAGED_FIELDS.has(key)) {
        config[key] = rawUpdates[key];
      }
    }

    await config.save();

    logger.info('Swarm configuration updated', {
      configId: config.id,
      userId: req.user._id,
      version: config.version
    });

    res.json({
      success: true,
      data: {
        id: config.id,
        version: config.version,
        updatedAt: config.updatedAt
      }
    });

  } catch (error) {
    const isValidationError = error.name === 'ValidationError';
    const statusCode = isValidationError ? 400 : 500;
    const clientMessage = isValidationError
      ? Object.values(error.errors).map(e => e.message).join('; ')
      : error.message;

    logger.error('Error updating swarm configuration', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(statusCode).json({
      success: false,
      error: clientMessage
    });
  }
});

/**
 * DELETE /api/swarm/builder/:id
 * Delete a swarm configuration
 */
router.delete('/:id', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const config = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Swarm configuration not found'
      });
    }

    await config.archive();

    logger.info('Swarm configuration archived', {
      configId: config.id,
      userId: req.user._id
    });

    res.json({
      success: true,
      message: 'Swarm configuration archived successfully'
    });

  } catch (error) {
    logger.error('Error archiving swarm configuration', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to archive swarm configuration'
    });
  }
});

/**
 * POST /api/swarm/builder/:id/deploy
 * Deploy a swarm configuration (make it active)
 */
router.post('/:id/deploy', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const config = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Swarm configuration not found'
      });
    }

    if (!config.selectedAgents || config.selectedAgents.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot deploy swarm without selected agents'
      });
    }

    await config.deploy();

    logger.info('Swarm configuration deployed', {
      configId: config.id,
      userId: req.user._id,
      agentCount: config.agentCount
    });

    res.json({
      success: true,
      data: {
        id: config.id,
        status: config.status,
        embedUrl: config.embedUrl,
        deployedAt: config.lastDeployed
      }
    });

  } catch (error) {
    logger.error('Error deploying swarm configuration', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to deploy swarm configuration'
    });
  }
});

/**
 * POST /api/swarm/builder/:id/duplicate
 * Duplicate a swarm configuration
 */
router.post('/:id/duplicate', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    const originalConfig = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!originalConfig) {
      return res.status(404).json({
        success: false,
        error: 'Original swarm configuration not found'
      });
    }

    const duplicateData = originalConfig.toObject();
    delete duplicateData._id;
    delete duplicateData.id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    delete duplicateData.stats;
    delete duplicateData.previousVersions;

    const duplicate = new SwarmConfiguration({
      ...duplicateData,
      name: name || `${originalConfig.name} (Copy)`,
      status: 'draft',
      version: 1
    });

    await duplicate.save();

    logger.info('Swarm configuration duplicated', {
      originalId: originalConfig.id,
      duplicateId: duplicate.id,
      userId: req.user._id
    });

    res.status(201).json({
      success: true,
      data: {
        id: duplicate.id,
        name: duplicate.name,
        agentCount: duplicate.agentCount,
        embedUrl: duplicate.embedUrl,
        createdAt: duplicate.createdAt
      }
    });

  } catch (error) {
    logger.error('Error duplicating swarm configuration', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to duplicate swarm configuration'
    });
  }
});

/**
 * POST /api/swarm/builder/:id/export
 * Generate export code for embedding
 */
router.post('/:id/export', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'iframe', options = {} } = req.body;
    
    const config = await SwarmConfiguration.findOne({
      id,
      userId: req.user._id
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Swarm configuration not found'
      });
    }

    if (config.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Swarm must be deployed before exporting'
      });
    }

    const baseUrl = process.env.API_URL || 'https://api.heir.es';
    const params = new URLSearchParams({
      theme: options.theme || 'auto',
      branding: (options.showBranding !== false) ? 'true' : 'false'
    });

    const embedUrl = `${baseUrl}/api/embed/swarm/${config.id}?${params.toString()}`;

    let exportCode = '';
    
    if (format === 'iframe') {
      exportCode = `<iframe 
  src="${embedUrl}"
  width="${options.width || '100%'}" 
  height="${options.height || '600px'}"
  frameborder="0"
  allow="clipboard-write"
  style="border: 1px solid #e5e7eb; border-radius: 8px;"
  title="${config.branding?.firmName || 'AI Advisory'} Swarm"
></iframe>`;
    } else if (format === 'sdk') {
      exportCode = `<script src="${baseUrl}/api/embed/sdk.js"></script>
<script>
  const swarm = new HeirSwarm({
    container: '#swarm-container',
    swarmId: '${config.id}',
    theme: '${options.theme || 'auto'}',
    onReady: () => console.log('Swarm ready'),
    onConsultationComplete: (result) => console.log('Consultation completed:', result)
  });
</script>
<div id="swarm-container"></div>`;
    }

    res.json({
      success: true,
      data: {
        embedUrl,
        exportCode,
        format,
        options,
        previewUrl: embedUrl
      }
    });

  } catch (error) {
    logger.error('Error generating export code', {
      error: error.message,
      configId: req.params.id,
      userId: req.user._id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to generate export code'
    });
  }
});

export default router;