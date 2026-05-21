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
import { verifyAuth } from '../middleware/auth.js';
import { hybridAuth } from '../middleware/apiKeyAuth.js';
import { createLogger } from '../utils/logger.js';
import { CONNECTION_STATUS, SYNC_STATUS } from '../types/pluginManifest.js';
import AuditLog from '../models/AuditLog.js';
import ConnectorRegistry from '../services/integrations/ConnectorRegistry.js';
import { 
  logIntegrationAction, 
  logSyncAction, 
  IntegrationActions, 
  integrationMetrics,
  integrationRequestLogger 
} from '../middleware/integrationAudit.js';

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
router.get('/:provider/oauth/start', verifyAuth, async (req, res) => {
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
    const redirectUri = `${process.env.API_URL || 'http://localhost:3001'}/api/integrations/${provider}/oauth/callback`;
    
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
  
  const clientUrl = process.env.CLIENT_URL || 'https://www.heir.es';
  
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
    const redirectUri = `${process.env.API_URL || 'http://localhost:3001'}/api/integrations/${provider}/oauth/callback`;
    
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
    
    // Audit log
    await AuditLog.log({
      entityType: 'integration',
      entityId: connection._id.toString(),
      action: 'create',
      actor: {
        userId: stateData.userId,
        isSystem: false
      },
      metadata: {
        provider,
        action: 'oauth_connected',
        scopes: connection.approvedProviderScopes
      }
    });
    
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
router.post('/:provider/disconnect', verifyAuth, async (req, res) => {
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
          // Continue with local disconnect even if revoke fails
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
    
    // Audit log
    await AuditLog.log({
      entityType: 'integration',
      entityId: connection._id.toString(),
      action: 'delete',
      actor: {
        userId,
        email: req.user.email,
        ip: req.ip
      },
      metadata: {
        provider,
        action: 'disconnected'
      }
    });
    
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
router.get('/:provider/status', verifyAuth, async (req, res) => {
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
router.post('/:provider/sync', verifyAuth, async (req, res) => {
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
      // Non-blocking sync execution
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
router.get('/:provider/sync/history', verifyAuth, async (req, res) => {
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

/**
 * GET /api/integrations/:provider/sync/:runId
 * Get details of a specific sync run
 */
router.get('/:provider/sync/:runId', verifyAuth, async (req, res) => {
  const { provider, runId } = req.params;
  const userId = req.user._id;
  
  try {
    const run = await SyncRun.findOne({
      _id: runId,
      user: userId,
      pluginSlug: provider
    });
    
    if (!run) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Sync run not found' }
      });
    }
    
    res.json({
      success: true,
      data: {
        id: run._id,
        trigger: run.trigger,
        direction: run.direction,
        status: run.status,
        entities: run.entities,
        syncType: run.syncType,
        progress: run.progress,
        startedAt: run.startedAt,
        completedAt: run.completedAt,
        durationMs: run.durationMs,
        summary: run.summary,
        results: run.results ? Object.fromEntries(run.results) : {},
        errors: run.errors.slice(0, 20), // Limit errors returned
        error: run.error,
        metrics: run.metrics
      }
    });
  } catch (error) {
    logger.error('Failed to get sync run', { provider, runId, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'GET_ERROR', message: 'Failed to get sync run details' }
    });
  }
});

/**
 * POST /api/integrations/:provider/webhook
 * Handle incoming webhooks from providers
 */
router.post('/:provider/webhook', async (req, res) => {
  const { provider } = req.params;
  
  try {
    const connector = ConnectorRegistry.getConnector(provider);
    
    if (!connector || !connector.handleWebhook) {
      logger.warn('Webhook received for unsupported provider', { provider });
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_SUPPORTED', message: 'Webhooks not supported for this provider' }
      });
    }
    
    // Verify webhook signature
    const signature = req.headers['x-webhook-signature'] || 
                     req.headers['x-hub-signature-256'] ||
                     req.headers['x-signature'];
    
    const isValid = await connector.verifyWebhookSignature({
      signature,
      payload: req.body,
      headers: req.headers
    });
    
    if (!isValid) {
      logger.warn('Invalid webhook signature', { provider });
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature' }
      });
    }
    
    // Process webhook
    await connector.handleWebhook({
      payload: req.body,
      headers: req.headers
    });
    
    logger.debug('Webhook processed', { provider });
    
    res.json({ success: true });
  } catch (error) {
    logger.error('Webhook processing error', { provider, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'WEBHOOK_ERROR', message: 'Failed to process webhook' }
    });
  }
});

/**
 * GET /api/integrations/:provider/data/:entity
 * Fetch data from provider (contacts, accounts, etc.)
 */
router.get('/:provider/data/:entity', verifyAuth, async (req, res) => {
  const { provider, entity } = req.params;
  const { page = 1, limit = 50, query } = req.query;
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
    
    // Check if entity is enabled
    const capabilities = connection.installedVersion?.capabilities || [];
    const entityCapability = `${entity}:read`;
    if (!capabilities.some(c => c === entityCapability || c === `${entity}:sync`)) {
      return res.status(403).json({
        success: false,
        error: { code: 'CAPABILITY_NOT_AVAILABLE', message: `Reading ${entity} is not available for this integration` }
      });
    }
    
    const connector = ConnectorRegistry.getConnector(provider);
    if (!connector) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_CONNECTOR', message: 'Connector not available' }
      });
    }
    
    // Ensure token is fresh
    await ensureFreshToken(connection);
    
    // Fetch data
    const data = await connector.fetchEntity({
      entity,
      connection,
      credential: connection.credential,
      page: parseInt(page),
      limit: Math.min(parseInt(limit), 100),
      query
    });
    
    // Update credential last used
    if (connection.credential) {
      await connection.credential.markUsed();
    }
    
    res.json({
      success: true,
      data: data.records,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: data.total,
        hasMore: data.hasMore
      }
    });
  } catch (error) {
    logger.error('Failed to fetch entity data', { provider, entity, userId, error: error.message });
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_ERROR', message: 'Failed to fetch data from provider' }
    });
  }
});

/**
 * Helper: Ensure token is fresh, refresh if needed
 */
async function ensureFreshToken(connection) {
  const credential = connection.credential;
  if (!credential) {
    throw new Error('No credential found');
  }
  
  if (credential.needsRefresh()) {
    const connector = ConnectorRegistry.getConnector(connection.pluginSlug);
    if (!connector) {
      throw new Error('Connector not available for token refresh');
    }
    
    const version = await PluginVersion.findById(connection.installedVersion);
    if (!version?.connector?.oauth?.tokenUrl) {
      throw new Error('OAuth configuration not available for token refresh');
    }
    
    const refreshToken = credential.getRefreshToken();
    if (!refreshToken) {
      connection.status = CONNECTION_STATUS.REQUIRES_REAUTH;
      await connection.save();
      throw new Error('Refresh token not available. Re-authentication required.');
    }
    
    try {
      const tokens = await connector.refreshAccessToken({
        refreshToken,
        oauthConfig: version.connector.oauth
      });
      
      await credential.updateTokens({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresIn: tokens.expires_in,
        scopes: tokens.scope?.split(' ')
      });
      
      logger.debug('Token refreshed', { provider: connection.pluginSlug, userId: connection.user });
    } catch (refreshError) {
      logger.error('Token refresh failed', { 
        provider: connection.pluginSlug, 
        error: refreshError.message 
      });
      
      credential.markError('TOKEN_REFRESH_FAILED', refreshError.message);
      connection.status = CONNECTION_STATUS.REQUIRES_REAUTH;
      await connection.save();
      
      throw new Error('Token refresh failed. Re-authentication required.');
    }
  }
}

export default router;
