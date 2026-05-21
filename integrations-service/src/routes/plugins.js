/**
 * Plugin Marketplace Routes
 * 
 * Handles plugin registry, listing, and install/uninstall operations
 */
import express from 'express';
import Plugin from '../models/Plugin.js';
import PluginVersion from '../models/PluginVersion.js';
import IntegrationConnection from '../models/IntegrationConnection.js';
import { validateToken, optionalAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';
import { PLUGIN_STATUS, CONNECTION_STATUS, PLUGIN_CATEGORIES } from '../types/pluginManifest.js';

const router = express.Router();
const logger = createLogger('Plugins');

/**
 * GET /api/plugins
 * List available plugins in the marketplace
 */
router.get('/', async (req, res) => {
  try {
    const {
      category,
      search,
      featured,
      page = 1,
      limit = 20
    } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const options = {
      category,
      search,
      featured: featured === 'true' ? true : featured === 'false' ? false : null,
      limit: Math.min(parseInt(limit), 50),
      skip
    };
    
    const plugins = await Plugin.getMarketplace(options);
    
    // Get total count for pagination
    const totalQuery = {
      status: PLUGIN_STATUS.PUBLISHED,
      visibility: { $in: ['public', 'beta'] }
    };
    if (category) totalQuery.category = category;
    const total = await Plugin.countDocuments(totalQuery);
    
    res.json({
      success: true,
      data: plugins,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Failed to list plugins', { error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'LIST_ERROR', message: 'Failed to list plugins' }
    });
  }
});

/**
 * GET /api/plugins/categories
 * Get available plugin categories
 */
router.get('/categories', async (req, res) => {
  try {
    // Get categories with counts
    const categoryCounts = await Plugin.aggregate([
      { $match: { status: PLUGIN_STATUS.PUBLISHED, visibility: { $in: ['public', 'beta'] } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const categories = Object.entries(PLUGIN_CATEGORIES).map(([key, value]) => {
      const found = categoryCounts.find(c => c._id === value);
      return {
        id: value,
        name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        count: found?.count || 0
      };
    });
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    logger.error('Failed to get categories', { error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'CATEGORIES_ERROR', message: 'Failed to get categories' }
    });
  }
});

/**
 * GET /api/plugins/featured
 * Get featured plugins
 */
router.get('/featured', async (req, res) => {
  try {
    const plugins = await Plugin.find({
      status: PLUGIN_STATUS.PUBLISHED,
      visibility: { $in: ['public', 'beta'] },
      isFeatured: true
    })
    .select('-adminNotes')
    .limit(6)
    .sort({ 'stats.installCount': -1 });
    
    res.json({
      success: true,
      data: plugins
    });
  } catch (error) {
    logger.error('Failed to get featured plugins', { error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'FEATURED_ERROR', message: 'Failed to get featured plugins' }
    });
  }
});

/**
 * GET /api/plugins/user/installed
 * Get user's installed plugins
 */
router.get('/user/installed', validateToken, async (req, res) => {
  try {
    const connections = await IntegrationConnection.getUserConnections(req.user._id);
    
    res.json({
      success: true,
      data: connections.map(conn => ({
        connectionId: conn._id,
        plugin: conn.plugin ? {
          slug: conn.plugin.slug,
          name: conn.plugin.name,
          shortDescription: conn.plugin.shortDescription,
          icons: conn.plugin.icons,
          category: conn.plugin.category
        } : null,
        pluginSlug: conn.pluginSlug,
        version: conn.versionString,
        status: conn.status,
        error: conn.error,
        connectedAt: conn.connectedAt,
        installedAt: conn.installedAt,
        syncState: {
          status: conn.syncState?.status,
          lastSyncAt: conn.syncState?.lastSyncAt,
          lastSuccessfulSyncAt: conn.syncState?.lastSuccessfulSyncAt
        }
      }))
    });
  } catch (error) {
    logger.error('Failed to get installed plugins', { userId: req.user._id, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'LIST_ERROR', message: 'Failed to get installed plugins' }
    });
  }
});

/**
 * GET /api/plugins/:slug
 * Get plugin details by slug
 */
router.get('/:slug', async (req, res) => {
  try {
    const plugin = await Plugin.getBySlug(req.params.slug);
    
    if (!plugin) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Plugin not found' }
      });
    }
    
    // Get version history
    const versions = await PluginVersion.getVersionHistory(plugin._id, { limit: 10 });
    
    res.json({
      success: true,
      data: {
        ...plugin.toObject(),
        versions: versions.map(v => ({
          version: v.version,
          changelog: v.changelog,
          publishedAt: v.publishedAt,
          capabilities: v.capabilities
        }))
      }
    });
  } catch (error) {
    logger.error('Failed to get plugin', { slug: req.params.slug, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'GET_ERROR', message: 'Failed to get plugin details' }
    });
  }
});

/**
 * POST /api/plugins/:slug/install
 * Install a plugin for the authenticated user
 */
router.post('/:slug/install', validateToken, async (req, res) => {
  const { slug } = req.params;
  const userId = req.user._id;
  
  try {
    // Check if plugin exists and is published
    const plugin = await Plugin.getBySlug(slug);
    
    if (!plugin) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Plugin not found' }
      });
    }
    
    if (plugin.status !== PLUGIN_STATUS.PUBLISHED) {
      return res.status(400).json({
        success: false,
        error: { code: 'NOT_PUBLISHED', message: 'Plugin is not available for installation' }
      });
    }
    
    // Check if already installed
    const existing = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: slug
    });
    
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'ALREADY_INSTALLED', message: 'Plugin is already installed' },
        data: { connectionId: existing._id }
      });
    }
    
    // Get latest version
    const version = await PluginVersion.getLatest(plugin._id);
    
    if (!version) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_VERSION', message: 'Plugin has no published versions' }
      });
    }
    
    // Create connection
    const connection = new IntegrationConnection({
      user: userId,
      plugin: plugin._id,
      pluginSlug: slug,
      installedVersion: version._id,
      versionString: version.version,
      status: CONNECTION_STATUS.DISCONNECTED,
      approvedHeirScopes: version.heirScopes || [],
      syncConfig: {
        autoSync: false,
        enabledEntities: [],
        direction: 'import'
      },
      metadata: {
        source: 'marketplace'
      }
    });
    
    await connection.save();
    
    // Increment install count
    await plugin.recordInstall();
    
    logger.info('Plugin installed', { userId, pluginSlug: slug, connectionId: connection._id });
    
    res.status(201).json({
      success: true,
      data: {
        connectionId: connection._id,
        plugin: {
          slug: plugin.slug,
          name: plugin.name,
          category: plugin.category
        },
        version: version.version,
        status: connection.status,
        requiresConnection: !!version.connector
      }
    });
  } catch (error) {
    logger.error('Failed to install plugin', { slug, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'INSTALL_ERROR', message: 'Failed to install plugin' }
    });
  }
});

/**
 * POST /api/plugins/:slug/uninstall
 * Uninstall a plugin for the authenticated user
 */
router.post('/:slug/uninstall', validateToken, async (req, res) => {
  const { slug } = req.params;
  const userId = req.user._id;
  
  try {
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: slug
    }).populate('plugin');
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_INSTALLED', message: 'Plugin is not installed' }
      });
    }
    
    // If connected, disconnect first
    if (connection.status === CONNECTION_STATUS.CONNECTED) {
      await connection.markDisconnected();
    }
    
    const pluginId = connection.plugin?._id;
    
    // Delete the connection
    await IntegrationConnection.deleteOne({ _id: connection._id });
    
    // Update active connections count on plugin
    if (pluginId) {
      const activeCount = await IntegrationConnection.countDocuments({
        plugin: pluginId,
        status: CONNECTION_STATUS.CONNECTED
      });
      await Plugin.findByIdAndUpdate(pluginId, {
        'stats.activeConnections': activeCount
      });
    }
    
    logger.info('Plugin uninstalled', { userId, pluginSlug: slug });
    
    res.json({
      success: true,
      message: 'Plugin uninstalled successfully'
    });
  } catch (error) {
    logger.error('Failed to uninstall plugin', { slug, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'UNINSTALL_ERROR', message: 'Failed to uninstall plugin' }
    });
  }
});

/**
 * GET /api/plugins/user/connections/:connectionId
 * Get details of a specific connection
 */
router.get('/user/connections/:connectionId', validateToken, async (req, res) => {
  try {
    const connection = await IntegrationConnection.findOne({
      _id: req.params.connectionId,
      user: req.user._id
    })
    .populate('plugin')
    .populate('installedVersion');
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Connection not found' }
      });
    }
    
    res.json({
      success: true,
      data: {
        connectionId: connection._id,
        plugin: connection.plugin ? {
          slug: connection.plugin.slug,
          name: connection.plugin.name,
          shortDescription: connection.plugin.shortDescription,
          description: connection.plugin.description,
          icons: connection.plugin.icons,
          category: connection.plugin.category,
          documentation: connection.plugin.documentation
        } : null,
        version: connection.versionString,
        status: connection.status,
        error: connection.error,
        config: connection.config,
        approvedHeirScopes: connection.approvedHeirScopes,
        approvedProviderScopes: connection.approvedProviderScopes,
        syncConfig: connection.syncConfig,
        syncState: connection.syncState,
        connectedAt: connection.connectedAt,
        installedAt: connection.installedAt,
        capabilities: connection.installedVersion?.capabilities || []
      }
    });
  } catch (error) {
    logger.error('Failed to get connection', { 
      connectionId: req.params.connectionId, 
      userId: req.user._id, 
      error: error.message 
    });
    res.status(500).json({
      success: false,
      error: { code: 'GET_ERROR', message: 'Failed to get connection details' }
    });
  }
});

export default router;
