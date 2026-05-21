/**
 * Background Workers
 * 
 * Initializes BullMQ workers for background job processing
 */
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config/index.js';
import { createLogger } from '../utils/logger.js';
import IntegrationConnection from '../models/IntegrationConnection.js';
import OAuthCredential from '../models/OAuthCredential.js';
import SyncRun from '../models/SyncRun.js';
import ConnectorRegistry from '../services/ConnectorRegistry.js';
import { CONNECTION_STATUS, SYNC_STATUS } from '../types/pluginManifest.js';

const logger = createLogger('Workers');

let syncQueue;
let tokenRefreshQueue;
let syncWorker;
let tokenRefreshWorker;
let schedulerInterval;

/**
 * Initialize all background workers
 */
export async function initializeWorkers() {
  if (!config.redisUrl) {
    logger.warn('REDIS_URL not configured, workers will not start');
    return;
  }

  const connection = new Redis(config.redisUrl, {
    maxRetriesPerRequest: null
  });

  // Create queues
  syncQueue = new Queue('sync', { connection });
  tokenRefreshQueue = new Queue('token-refresh', { connection });

  // Initialize workers
  syncWorker = createSyncWorker(connection);
  tokenRefreshWorker = createTokenRefreshWorker(connection);

  // Start scheduler for periodic jobs
  startScheduler();

  logger.info('Background workers initialized');
}

/**
 * Create sync worker
 */
function createSyncWorker(connection) {
  const worker = new Worker('sync', async (job) => {
    const { connectionId, userId, provider, entities, syncType } = job.data;
    
    logger.info('Sync job started', { jobId: job.id, connectionId, provider });

    try {
      const conn = await IntegrationConnection.findById(connectionId)
        .populate('installedVersion credential');

      if (!conn) {
        throw new Error('Connection not found');
      }

      if (conn.status !== CONNECTION_STATUS.CONNECTED) {
        throw new Error('Connection is not in connected state');
      }

      const connector = ConnectorRegistry.getConnector(provider);
      if (!connector) {
        throw new Error(`No connector found for ${provider}`);
      }

      // Create sync run
      const syncRun = await SyncRun.startRun({
        connection: connectionId,
        user: userId,
        pluginSlug: provider,
        trigger: 'scheduled',
        direction: conn.syncConfig.direction,
        entities,
        syncType,
        cursors: conn.syncState?.cursors
      });

      // Update connection status
      conn.syncState.status = SYNC_STATUS.SYNCING;
      await conn.save();

      // Perform sync
      await connector.performSync({
        connection: conn,
        credential: conn.credential,
        syncRun,
        entities,
        syncType
      });

      // Update progress
      await job.updateProgress(100);

      logger.info('Sync job completed', { jobId: job.id, connectionId, provider });
    } catch (error) {
      logger.error('Sync job failed', { jobId: job.id, connectionId, error: error.message });
      throw error;
    }
  }, { 
    connection,
    concurrency: 5 // Process up to 5 sync jobs concurrently
  });

  worker.on('completed', (job) => {
    logger.debug('Sync job completed', { jobId: job.id });
  });

  worker.on('failed', (job, error) => {
    logger.error('Sync job failed', { jobId: job.id, error: error.message });
  });

  return worker;
}

/**
 * Create token refresh worker
 */
function createTokenRefreshWorker(connection) {
  const worker = new Worker('token-refresh', async (job) => {
    const { credentialId, provider } = job.data;
    
    logger.debug('Token refresh job started', { jobId: job.id, credentialId, provider });

    try {
      const credential = await OAuthCredential.findById(credentialId)
        .populate('connection');

      if (!credential) {
        throw new Error('Credential not found');
      }

      if (!credential.needsRefresh()) {
        logger.debug('Token does not need refresh', { credentialId });
        return;
      }

      const conn = await IntegrationConnection.findById(credential.connection)
        .populate('installedVersion');

      if (!conn?.installedVersion?.connector?.oauth?.tokenUrl) {
        throw new Error('No OAuth config available for refresh');
      }

      const connector = ConnectorRegistry.getConnector(provider);
      if (!connector) {
        throw new Error(`No connector found for ${provider}`);
      }

      const refreshToken = credential.getRefreshToken();
      if (!refreshToken) {
        // Mark connection as requiring reauth
        conn.status = CONNECTION_STATUS.REQUIRES_REAUTH;
        await conn.save();
        throw new Error('No refresh token available');
      }

      // Refresh tokens
      const tokens = await connector.refreshAccessToken({
        refreshToken,
        oauthConfig: conn.installedVersion.connector.oauth
      });

      // Update credential
      await credential.updateTokens({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresIn: tokens.expires_in,
        scopes: tokens.scope?.split(' ')
      });

      logger.info('Token refreshed successfully', { credentialId, provider });
    } catch (error) {
      logger.error('Token refresh failed', { jobId: job.id, credentialId, error: error.message });
      
      // Mark credential as error
      await OAuthCredential.findByIdAndUpdate(credentialId, {
        status: 'error',
        error: {
          code: 'REFRESH_FAILED',
          message: error.message,
          occurredAt: new Date()
        }
      });
      
      throw error;
    }
  }, { 
    connection,
    concurrency: 10 // Token refresh is lightweight, can do more concurrently
  });

  return worker;
}

/**
 * Start scheduler for periodic jobs
 */
function startScheduler() {
  // Check every minute for:
  // 1. Connections due for auto-sync
  // 2. Tokens that need refreshing
  schedulerInterval = setInterval(async () => {
    try {
      await scheduleAutoSyncs();
      await scheduleTokenRefreshes();
    } catch (error) {
      logger.error('Scheduler error', { error: error.message });
    }
  }, 60 * 1000); // Every minute
}

/**
 * Schedule auto-sync jobs for connections that are due
 */
async function scheduleAutoSyncs() {
  try {
    const connections = await IntegrationConnection.getDueForSync();
    
    for (const conn of connections) {
      await syncQueue.add('auto-sync', {
        connectionId: conn._id.toString(),
        userId: conn.user.toString(),
        provider: conn.pluginSlug,
        entities: conn.syncConfig.enabledEntities,
        syncType: 'incremental'
      }, {
        jobId: `sync-${conn._id}-${Date.now()}`,
        removeOnComplete: 100,
        removeOnFail: 50
      });
      
      logger.debug('Scheduled auto-sync', { connectionId: conn._id, provider: conn.pluginSlug });
    }
  } catch (error) {
    logger.error('Failed to schedule auto-syncs', { error: error.message });
  }
}

/**
 * Schedule token refresh jobs for credentials that need refreshing
 */
async function scheduleTokenRefreshes() {
  try {
    // Find credentials that expire within 15 minutes
    const expirationThreshold = new Date(Date.now() + 15 * 60 * 1000);
    
    const credentials = await OAuthCredential.find({
      status: 'active',
      accessTokenExpiresAt: { $lt: expirationThreshold },
      refreshTokenEncrypted: { $exists: true, $ne: null }
    });
    
    for (const cred of credentials) {
      await tokenRefreshQueue.add('refresh', {
        credentialId: cred._id.toString(),
        provider: cred.provider
      }, {
        jobId: `refresh-${cred._id}`,
        removeOnComplete: 50,
        removeOnFail: 20
      });
      
      logger.debug('Scheduled token refresh', { credentialId: cred._id, provider: cred.provider });
    }
  } catch (error) {
    logger.error('Failed to schedule token refreshes', { error: error.message });
  }
}

/**
 * Add a sync job to the queue
 */
export async function queueSyncJob(data) {
  if (!syncQueue) {
    throw new Error('Sync queue not initialized');
  }
  
  return syncQueue.add('manual-sync', data, {
    jobId: `sync-${data.connectionId}-${Date.now()}`,
    removeOnComplete: 100,
    removeOnFail: 50
  });
}

/**
 * Shutdown workers gracefully
 */
export async function shutdownWorkers() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
  }
  
  if (syncWorker) {
    await syncWorker.close();
  }
  
  if (tokenRefreshWorker) {
    await tokenRefreshWorker.close();
  }
  
  if (syncQueue) {
    await syncQueue.close();
  }
  
  if (tokenRefreshQueue) {
    await tokenRefreshQueue.close();
  }
  
  logger.info('Workers shut down');
}

export default {
  initializeWorkers,
  queueSyncJob,
  shutdownWorkers
};
