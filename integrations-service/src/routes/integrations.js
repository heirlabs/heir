/**
 * Integration Connector Routes
 * 
 * Handles OAuth flows, token management, sync operations, and provider-specific webhooks
 */
import express from 'express';
import crypto from 'crypto';
import IntegrationConnection from '../models/IntegrationConnection.js';
import OAuthCredential from '../models/OAuthCredential.js';
import PluginVersion from '../models/PluginVersion.js';
import SyncRun from '../models/SyncRun.js';
import { validateToken } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';
import { CONNECTION_STATUS, SYNC_STATUS } from '../types/pluginManifest.js';
import ConnectorRegistry from '../services/ConnectorRegistry.js';
import { config } from '../config/index.js';
import { 
  logIntegrationAction, 
  logSyncAction, 
  IntegrationActions, 
  integrationMetrics,
  integrationRequestLogger 
} from '../middleware/audit.js';

const router = express.Router();
const logger = createLogger('Integrations');

// Add request logging middleware
router.use(integrationRequestLogger);

// In-memory store for OAuth state (in production, use Redis)
const oauthStateStore = new Map();

// Cleanup old states every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of oauthStateStore) {
    if (now - value.createdAt > 10 * 60 * 1000) {
      oauthStateStore.delete(key);
    }
  }
}, 10 * 60 * 1000);

/**
 * GET /api/integrations/:provider/oauth/start
 * Start OAuth flow for a provider
 */
router.get('/:provider/oauth/start', validateToken, async (req, res) => {
  const { provider } = req.params;
  const userId = req.user._id;
  
  try {
    // Find the user's connection for this provider
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: provider
    }).populate('installedVersion');
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_INSTALLED', message: 'Plugin is not installed. Install it first.' }
      });
    }
    
    const version = connection.installedVersion;
    if (!version?.connector?.oauth) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_OAUTH', message: 'This plugin does not use OAuth authentication' }
      });
    }
    
    // Get the connector adapter
    const connector = ConnectorRegistry.getConnector(provider);
    if (!connector) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_CONNECTOR', message: `Connector not available for ${provider}` }
      });
    }
    
    // Generate state for CSRF protection
    const state = crypto.randomBytes(32).toString('hex');
    
    // Store state with user/connection info
    oauthStateStore.set(state, {
      userId: userId.toString(),
      connectionId: connection._id.toString(),
      provider,
      createdAt: Date.now()
    });
    
    // Build authorization URL
    const redirectUri = `${config.serviceUrl}/api/integrations/${provider}/oauth/callback`;
    
    const authUrl = connector.buildAuthorizationUrl({
      oauthConfig: version.connector.oauth,
      redirectUri,
      state,
      scopes: version.connector.oauth.scopes || []
    });
    
    // Update connection status
    connection.status = CONNECTION_STATUS.PENDING;
    await connection.save();
    
    logger.info('OAuth flow started', { provider, userId, connectionId: connection._id });
    
    res.json({
      success: true,
      data: {
        authorizationUrl: authUrl,
        state
      }
    });
  } catch (error) {
    logger.error('Failed to start OAuth flow', { provider, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'OAUTH_START_ERROR', message: 'Failed to start authentication' }
    });
  }
});

/**
 * GET /api/integrations/:provider/oauth/callback
 * OAuth callback handler
 */
router.get('/:provider/oauth/callback', async (req, res) => {
  const { provider } = req.params;
  const { code, state, error: oauthError, error_description } = req.query;
  
  const clientUrl = config.mainServiceUrl;
  
  try {
    // Check for OAuth error from provider
    if (oauthError) {
      logger.warn('OAuth error from provider', { provider, error: oauthError, description: error_description });
      return res.redirect(`${clientUrl}/integrations/callback?error=${oauthError}&provider=${provider}`);
    }
    
    // Validate state
    if (!state || !oauthStateStore.has(state)) {
      logger.warn('Invalid OAuth state', { provider, state });
      return res.redirect(`${clientUrl}/integrations/callback?error=invalid_state&provider=${provider}`);
    }
    
    const stateData = oauthStateStore.get(state);
    oauthStateStore.delete(state);
    
    if (stateData.provider !== provider) {
      logger.warn('OAuth state provider mismatch', { expected: stateData.provider, got: provider });
      return res.redirect(`${clientUrl}/integrations/callback?error=provider_mismatch&provider=${provider}`);
    }
    
    // Get connection and version
    const connection = await IntegrationConnection.findById(stateData.connectionId)
      .populate('installedVersion');
    
    if (!connection) {
      logger.warn('Connection not found for OAuth callback', { connectionId: stateData.connectionId });
      return res.redirect(`${clientUrl}/integrations/callback?error=connection_not_found&provider=${provider}`);
    }
    
    const version = connection.installedVersion;
    const connector = ConnectorRegistry.getConnector(provider);
    
    if (!connector) {
      return res.redirect(`${clientUrl}/integrations/callback?error=connector_not_found&provider=${provider}`);
    }
    
    // Exchange code for tokens
    const redirectUri = `${config.serviceUrl}/api/integrations/${provider}/oauth/callback`;
    
    const tokens = await connector.exchangeCodeForTokens({
      code,
      redirectUri,
      oauthConfig: version.connector.oauth
    });
    
    // Store encrypted credentials
    const credential = await OAuthCredential.createCredential({
      user: stateData.userId,
      provider,
      connection: connection._id,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
      scopes: tokens.scope?.split(' ') || version.connector.oauth.scopes,
      tokenType: tokens.token_type,
      providerData: {
        instanceUrl: tokens.instance_url,
        externalUserId: tokens.id,
        metadata: tokens.metadata || {}
      }
    });
    
    // Update connection
    connection.credential = credential._id;
    connection.status = CONNECTION_STATUS.CONNECTED;
    connection.connectedAt = new Date();
    connection.approvedProviderScopes = tokens.scope?.split(' ') || version.connector.oauth.scopes;
    
    if (tokens.instance_url) {
      connection.config.instanceUrl = tokens.instance_url;
    }
    
    connection.error = undefined;
    await connection.save();
    
    logger.info('OAuth flow completed', { provider, userId: stateData.userId, connectionId: connection._id });
    
    // Redirect back to app
    res.redirect(`${clientUrl}/integrations/callback?success=true&provider=${provider}`);
  } catch (error) {
    logger.error('OAuth callback error', { provider, error: error.message });
    res.redirect(`${clientUrl}/integrations/callback?error=token_exchange_failed&provider=${provider}`);
  }
});

/**
 * POST /api/integrations/:provider/disconnect
 * Disconnect an integration
 */
router.post('/:provider/disconnect', validateToken, async (req, res) => {
  const { provider } = req.params;
  const userId = req.user._id;
  
  try {
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: provider
    }).populate('installedVersion credential');
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Connection not found' }
      });
    }
    
    // Revoke token at provider if possible
    if (connection.credential && connection.installedVersion?.connector?.oauth?.revokeUrl) {
      const connector = ConnectorRegistry.getConnector(provider);
      if (connector) {
        try {
          await connector.revokeToken({
            credential: connection.credential,
            oauthConfig: connection.installedVersion.connector.oauth
          });
        } catch (revokeError) {
          logger.warn('Failed to revoke token at provider', { provider, error: revokeError.message });
        }
      }
    }
    
    // Mark credential as revoked
    if (connection.credential) {
      await OAuthCredential.findByIdAndUpdate(connection.credential._id, {
        status: 'revoked'
      });
    }
    
    // Update connection
    await connection.markDisconnected();
    
    logger.info('Integration disconnected', { provider, userId, connectionId: connection._id });
    
    res.json({
      success: true,
      message: 'Integration disconnected successfully'
    });
  } catch (error) {
    logger.error('Failed to disconnect integration', { provider, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'DISCONNECT_ERROR', message: 'Failed to disconnect integration' }
    });
  }
});

/**
 * GET /api/integrations/:provider/status
 * Get connection status for a provider
 */
router.get('/:provider/status', validateToken, async (req, res) => {
  const { provider } = req.params;
  const userId = req.user._id;
  
  try {
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: provider
    }).populate('credential');
    
    if (!connection) {
      return res.json({
        success: true,
        data: {
          installed: false,
          connected: false
        }
      });
    }
    
    // Check if credential needs refresh
    let needsReauth = false;
    if (connection.credential) {
      if (connection.credential.status !== 'active') {
        needsReauth = true;
      } else if (connection.credential.isRefreshExpired) {
        needsReauth = true;
      }
    }
    
    res.json({
      success: true,
      data: {
        installed: true,
        connected: connection.status === CONNECTION_STATUS.CONNECTED,
        status: connection.status,
        needsReauth,
        error: connection.error,
        connectedAt: connection.connectedAt,
        syncState: {
          status: connection.syncState?.status,
          lastSyncAt: connection.syncState?.lastSyncAt,
          lastSuccessfulSyncAt: connection.syncState?.lastSuccessfulSyncAt
        }
      }
    });
  } catch (error) {
    logger.error('Failed to get integration status', { provider, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'STATUS_ERROR', message: 'Failed to get integration status' }
    });
  }
});

/**
 * POST /api/integrations/:provider/sync
 * Trigger a manual sync
 */
router.post('/:provider/sync', validateToken, async (req, res) => {
  const { provider } = req.params;
  const { entities, syncType = 'incremental' } = req.body;
  const userId = req.user._id;
  
  try {
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: provider
    }).populate('installedVersion credential');
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Connection not found' }
      });
    }
    
    if (connection.status !== CONNECTION_STATUS.CONNECTED) {
      return res.status(400).json({
        success: false,
        error: { code: 'NOT_CONNECTED', message: 'Integration is not connected' }
      });
    }
    
    // Check if sync is already running
    if (connection.syncState?.status === SYNC_STATUS.SYNCING) {
      return res.status(409).json({
        success: false,
        error: { code: 'SYNC_IN_PROGRESS', message: 'A sync is already in progress' }
      });
    }
    
    // Determine entities to sync
    const entitiesToSync = entities || connection.syncConfig.enabledEntities || ['contacts'];
    
    // Create sync run
    const syncRun = await SyncRun.startRun({
      connection: connection._id,
      user: userId,
      pluginSlug: provider,
      trigger: 'manual',
      direction: connection.syncConfig.direction,
      entities: entitiesToSync,
      syncType,
      cursors: connection.syncState?.cursors,
      metadata: {
        initiatedBy: userId
      }
    });
    
    // Update connection sync state
    connection.syncState.status = SYNC_STATUS.SYNCING;
    await connection.save();
    
    // Start sync in background
    const connector = ConnectorRegistry.getConnector(provider);
    if (connector) {
      setImmediate(async () => {
        try {
          await connector.performSync({
            connection,
            credential: connection.credential,
            syncRun,
            entities: entitiesToSync,
            syncType
          });
        } catch (syncError) {
          logger.error('Sync failed', { provider, syncRunId: syncRun._id, error: syncError.message });
          await syncRun.complete('failed', { error: syncError });
          await connection.recordSyncResult(false, {}, syncError.message);
        }
      });
    }
    
    logger.info('Sync started', { provider, userId, syncRunId: syncRun._id, entities: entitiesToSync });
    
    res.json({
      success: true,
      data: {
        syncRunId: syncRun._id,
        status: 'running',
        entities: entitiesToSync
      }
    });
  } catch (error) {
    logger.error('Failed to start sync', { provider, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'SYNC_ERROR', message: 'Failed to start sync' }
    });
  }
});

/**
 * GET /api/integrations/:provider/sync/history
 * Get sync history for a provider
 */
router.get('/:provider/sync/history', validateToken, async (req, res) => {
  const { provider } = req.params;
  const { limit = 20 } = req.query;
  const userId = req.user._id;
  
  try {
    const connection = await IntegrationConnection.findOne({
      user: userId,
      pluginSlug: provider
    });
    
    if (!connection) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Connection not found' }
      });
    }
    
    const runs = await SyncRun.getRecentRuns(connection._id, {
      limit: Math.min(parseInt(limit), 50)
    });
    
    res.json({
      success: true,
      data: runs.map(run => ({
        id: run._id,
        trigger: run.trigger,
        status: run.status,
        entities: run.entities,
        syncType: run.syncType,
        startedAt: run.startedAt,
        completedAt: run.completedAt,
        durationMs: run.durationMs,
        summary: run.summary,
        error: run.error
      }))
    });
  } catch (error) {
    logger.error('Failed to get sync history', { provider, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'HISTORY_ERROR', message: 'Failed to get sync history' }
    });
  }
});

export default router;
