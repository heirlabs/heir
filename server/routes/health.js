import express from 'express';
import mongoose from 'mongoose';
import { createLogger } from '../utils/logger.js';
import { isServiceConfigured } from '../config/env.js';
import postgresService from '../services/postgresService.js';
import postgresMirrorService from '../services/postgresMirrorService.js';
import memoirBookService from '../services/memoirBookService.js';
import memoirBookReminderService from '../services/memoirBookReminderService.js';
import luluService from '../services/luluService.js';
import pdfService from '../services/pdfService.js';
import { isImageProviderConfigured } from '../services/aiImageService.js';
import MemoirBookOrder from '../models/MemoirBookOrder.js';
import MemoirBookSession from '../models/MemoirBookSession.js';
import os from 'os';

const router = express.Router();
const logger = createLogger('HealthCheck');

function buildMemoirReminderEligibleQuery(cutoff) {
  return {
    completedAt: null,
    $or: [
      { lastActiveAt: { $lt: cutoff } },
      { lastActiveAt: null, startedAt: { $lt: cutoff } },
      { lastActiveAt: { $exists: false }, startedAt: { $lt: cutoff } },
      { lastActiveAt: null, startedAt: null, createdAt: { $lt: cutoff } },
      { lastActiveAt: { $exists: false }, startedAt: { $exists: false }, createdAt: { $lt: cutoff } }
    ]
  };
}

// Health check used by deployment probes. Keep /health/live for process-only checks.
router.get('/health', (req, res) => {
  const memUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  const heapPct = Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100);
  const databaseReady = mongoose.connection.readyState === 1;
  const postgresMirror = postgresService.getMetrics();

  if (heapPct > 95) {
    return res.status(503).json({
      status: 'unhealthy',
      reason: 'heap memory usage above 95%',
      heapUsedMB,
      heapTotalMB,
      timestamp: new Date().toISOString()
    });
  }

  if (!databaseReady) {
    return res.status(503).json({
      status: 'unhealthy',
      reason: 'database unavailable',
      database: false,
      databaseState: mongoose.connection.readyState,
      postgresMirror: {
        configured: postgresMirror.configured,
        connected: postgresMirror.isConnected
      },
      heapUsedMB,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  }

  res.status(200).json({
    status: 'healthy',
    database: true,
    postgresMirror: {
      configured: postgresMirror.configured,
      connected: postgresMirror.isConnected,
      replicating: postgresMirrorService.isReplicating
    },
    heapUsedMB,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Liveness probe (is the service running and the event loop responsive?)
router.get('/health/live', (req, res) => {
  res.status(200).json({
    status: 'alive',
    pid: process.pid,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Readiness probe (is the service ready to handle requests?)
router.get('/health/ready', async (req, res) => {
  const checks = {
    database: false,
    postgresMirror: false,
    timestamp: new Date().toISOString()
  };

  try {
    // Check MongoDB connection
    if (mongoose.connection.readyState === 1) {
      // Ping the database
      await mongoose.connection.db.admin().ping();
      checks.database = true;
    }

    const postgresHealth = await postgresService.healthCheck();
    checks.postgresMirror = postgresHealth.healthy;
    checks.postgresMirrorConfigured = postgresHealth.configured;

    // All checks passed
    if (checks.database) {
      res.status(200).json({ 
        status: 'ready',
        ...checks
      });
    } else {
      res.status(503).json({ 
        status: 'not ready',
        ...checks
      });
    }
  } catch (error) {
    logger.error('Readiness check failed', error);
    res.status(503).json({ 
      status: 'not ready',
      error: 'Database check failed',
      ...checks
    });
  }
});

// Detailed health check (protected endpoint for monitoring)
router.get('/health/detailed', async (req, res) => {
  // Simple auth check - require a secret header
  const monitoringSecret = process.env.MONITORING_SECRET;
  if (monitoringSecret && req.headers['x-monitoring-secret'] !== monitoringSecret) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const health = {
    status: 'checking',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || 'unknown',
    checks: {}
  };

  try {
    // Database check
    health.checks.database = {
      status: 'checking',
      type: 'mongodb'
    };

    health.checks.postgresMirror = {
      status: 'checking',
      type: 'postgres',
      replication: postgresMirrorService.isReplicating ? 'running' : 'stopped'
    };

    if (mongoose.connection.readyState === 1) {
      const start = Date.now();
      await mongoose.connection.db.admin().ping();
      health.checks.database.status = 'healthy';
      health.checks.database.responseTime = Date.now() - start;
      health.checks.database.connections = mongoose.connections.length;
    } else {
      health.checks.database.status = 'unhealthy';
      health.checks.database.state = mongoose.connection.readyState;
    }

    const postgresHealth = await postgresService.healthCheck();
    health.checks.postgresMirror.status = postgresHealth.healthy
      ? 'healthy'
      : postgresHealth.configured
        ? 'unhealthy'
        : 'not_configured';
    health.checks.postgresMirror.responseTime = postgresHealth.responseTime;
    health.checks.postgresMirror.error = postgresHealth.error;

    // Memory check
    const memUsage = process.memoryUsage();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    
    health.checks.memory = {
      status: memUsage.heapUsed / memUsage.heapTotal < 0.9 ? 'healthy' : 'warning',
      heap: {
        used: Math.round(memUsage.heapUsed / 1024 / 1024),
        total: Math.round(memUsage.heapTotal / 1024 / 1024),
        usage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
      },
      system: {
        free: Math.round(freeMem / 1024 / 1024),
        total: Math.round(totalMem / 1024 / 1024),
        usage: Math.round(((totalMem - freeMem) / totalMem) * 100)
      },
      rss: Math.round(memUsage.rss / 1024 / 1024)
    };

    // CPU check
    const cpus = os.cpus();
    const avgLoad = os.loadavg()[0]; // 1 minute average
    
    health.checks.cpu = {
      status: avgLoad < cpus.length * 0.8 ? 'healthy' : 'warning',
      cores: cpus.length,
      loadAverage: {
        '1m': os.loadavg()[0],
        '5m': os.loadavg()[1],
        '15m': os.loadavg()[2]
      },
      usage: Math.round((avgLoad / cpus.length) * 100)
    };

    // External services check
    health.checks.services = {
      pinata: isServiceConfigured('pinata') ? 'configured' : 'not configured',
      twilio: isServiceConfigured('twilio') ? 'configured' : 'not configured',
      email: isServiceConfigured('email') ? 'configured' : 'not configured',
      memoirFulfillment: luluService.getStatus().configured ? 'configured' : 'not configured',
      memoirPdf: pdfService.getStatus().configured ? 'configured' : 'not configured',
      memoirImages: isServiceConfigured('memoirImages') ? 'configured' : 'not configured'
    };

    // Overall status
    const dbHealthy = health.checks.database.status === 'healthy';
    const memHealthy = health.checks.memory.status === 'healthy';
    const cpuHealthy = health.checks.cpu.status === 'healthy';

    if (dbHealthy && memHealthy && cpuHealthy) {
      health.status = 'healthy';
    } else if (dbHealthy) {
      health.status = 'degraded';
    } else {
      health.status = 'unhealthy';
    }

    const statusCode = health.status === 'healthy' ? 200 : 
                       health.status === 'degraded' ? 200 : 503;

    res.status(statusCode).json(health);

  } catch (error) {
    logger.error('Detailed health check failed', error);
    health.status = 'error';
    health.error = error.message;
    res.status(503).json(health);
  }
});

// Metrics endpoint (Prometheus format)
router.get('/metrics', (req, res) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const memoirWorker = memoirBookService.getWorkerStatus();
  const memoirReminders = memoirBookReminderService.getStatus();
  const memoirLulu = luluService.getStatus();
  const memoirPdf = pdfService.getStatus();
  
  const metrics = [
    `# HELP nodejs_heap_size_total_bytes Total heap size in bytes`,
    `# TYPE nodejs_heap_size_total_bytes gauge`,
    `nodejs_heap_size_total_bytes ${memUsage.heapTotal}`,
    ``,
    `# HELP nodejs_heap_size_used_bytes Used heap size in bytes`,
    `# TYPE nodejs_heap_size_used_bytes gauge`,
    `nodejs_heap_size_used_bytes ${memUsage.heapUsed}`,
    ``,
    `# HELP nodejs_process_cpu_user_seconds_total User CPU time`,
    `# TYPE nodejs_process_cpu_user_seconds_total counter`,
    `nodejs_process_cpu_user_seconds_total ${cpuUsage.user / 1000000}`,
    ``,
    `# HELP nodejs_process_cpu_system_seconds_total System CPU time`,
    `# TYPE nodejs_process_cpu_system_seconds_total counter`,
    `nodejs_process_cpu_system_seconds_total ${cpuUsage.system / 1000000}`,
    ``,
    `# HELP nodejs_process_uptime_seconds Process uptime`,
    `# TYPE nodejs_process_uptime_seconds gauge`,
    `nodejs_process_uptime_seconds ${process.uptime()}`,
    ``,
    `# HELP nodejs_mongodb_connections Number of MongoDB connections`,
    `# TYPE nodejs_mongodb_connections gauge`,
    `nodejs_mongodb_connections ${mongoose.connections.length}`,
    ``,
    `# HELP nodejs_postgres_mirror_connected Postgres mirror connection status`,
    `# TYPE nodejs_postgres_mirror_connected gauge`,
    `nodejs_postgres_mirror_connected ${postgresService.getMetrics().isConnected ? 1 : 0}`,
    ``,
    `# HELP nodejs_postgres_mirror_replicating Postgres mirror change stream replication status`,
    `# TYPE nodejs_postgres_mirror_replicating gauge`,
    `nodejs_postgres_mirror_replicating ${postgresMirrorService.isReplicating ? 1 : 0}`,
    ``,
    `# HELP memoir_book_worker_running Memoir processing worker running state`,
    `# TYPE memoir_book_worker_running gauge`,
    `memoir_book_worker_running ${memoirWorker.running ? 1 : 0}`,
    ``,
    `# HELP memoir_book_reminder_scheduler_running Memoir reminder scheduler running state`,
    `# TYPE memoir_book_reminder_scheduler_running gauge`,
    `memoir_book_reminder_scheduler_running ${memoirReminders.running ? 1 : 0}`,
    ``,
    `# HELP memoir_book_lulu_configured Memoir fulfillment configuration state`,
    `# TYPE memoir_book_lulu_configured gauge`,
    `memoir_book_lulu_configured ${memoirLulu.configured ? 1 : 0}`,
    ``,
    `# HELP memoir_book_pdf_runtime_configured Memoir PDF runtime configuration state`,
    `# TYPE memoir_book_pdf_runtime_configured gauge`,
    `memoir_book_pdf_runtime_configured ${memoirPdf.configured ? 1 : 0}`,
    ``,
    `# HELP memoir_book_pinata_configured Memoir storage configuration state`,
    `# TYPE memoir_book_pinata_configured gauge`,
    `memoir_book_pinata_configured ${isServiceConfigured('pinata') ? 1 : 0}`,
    ``,
    `# HELP memoir_book_ai_images_configured Memoir AI image provider configuration state`,
    `# TYPE memoir_book_ai_images_configured gauge`,
    `memoir_book_ai_images_configured ${isImageProviderConfigured() ? 1 : 0}`,
    ``
  ].join('\n');

  res.set('Content-Type', 'text/plain');
  res.send(metrics);
});

// Memoir Book subsystem health check
router.get('/health/memoir-book', async (req, res) => {
  const memoirHealth = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {}
  };

  try {
    const workerStatus = memoirBookService.getWorkerStatus();
    const reminderStatus = memoirBookReminderService.getStatus();
    const luluStatus = luluService.getStatus();
    const pdfStatus = pdfService.getStatus();
    const staleBefore = new Date(Date.now() - (5 * 60 * 1000));
    const reminderCutoff = new Date(Date.now() - (3 * 24 * 60 * 60 * 1000));

    const dbStart = Date.now();
    const [
      pendingOrders,
      staleGeneratingOrders,
      awaitingLuluSubmission,
      incompleteDrafts,
      reminderEligibleDrafts
    ] = await Promise.all([
      MemoirBookOrder.countDocuments({ pdfStatus: 'pending' }),
      MemoirBookOrder.countDocuments({ pdfStatus: 'generating', updatedAt: { $lt: staleBefore } }),
      MemoirBookOrder.countDocuments({ pdfStatus: 'generated', luluStatus: { $in: ['not_submitted', 'awaiting_configuration'] } }),
      MemoirBookSession.countDocuments({ completedAt: null }),
      MemoirBookSession.countDocuments(buildMemoirReminderEligibleQuery(reminderCutoff))
    ]);
    const dbResponseTime = Date.now() - dbStart;

    memoirHealth.checks.database = {
      status: dbResponseTime < 1000 ? 'healthy' : 'slow',
      responseTime: dbResponseTime
    };

    memoirHealth.checks.queue = {
      status: staleGeneratingOrders === 0 ? 'healthy' : 'degraded',
      pendingOrders,
      staleGeneratingOrders,
      awaitingLuluSubmission,
      incompleteDrafts,
      reminderEligibleDrafts
    };

    memoirHealth.checks.worker = {
      status: workerStatus.running ? 'healthy' : 'error',
      ...workerStatus
    };

    memoirHealth.checks.reminders = {
      status: !reminderStatus.enabled || reminderStatus.running ? 'healthy' : 'error',
      ...reminderStatus
    };

    memoirHealth.checks.fulfillment = {
      status: luluStatus.configured ? 'healthy' : 'warning',
      ...luluStatus
    };

    memoirHealth.checks.rendering = {
      status: pdfStatus.configured ? 'healthy' : 'warning',
      ...pdfStatus
    };

    memoirHealth.checks.storage = {
      status: isServiceConfigured('pinata') ? 'healthy' : 'not_configured',
      configured: isServiceConfigured('pinata')
    };

    memoirHealth.checks.aiImages = {
      status: isImageProviderConfigured() ? 'healthy' : 'not_configured',
      configured: isImageProviderConfigured(),
      optional: true
    };

    const checkStatuses = Object.values(memoirHealth.checks).map(check => check.status);
    if (checkStatuses.includes('error')) {
      memoirHealth.status = 'unhealthy';
    } else if (checkStatuses.includes('warning') || checkStatuses.includes('degraded') || checkStatuses.includes('slow')) {
      memoirHealth.status = 'degraded';
    }

    const statusCode = memoirHealth.status === 'unhealthy' ? 503 : 200;
    res.status(statusCode).json(memoirHealth);
  } catch (error) {
    logger.error('Memoir book health check failed', { error: error.message });
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// Squad Subscription System Health Check
router.get('/health/squad', async (req, res) => {
  const squadHealth = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {}
  };

  try {
    // Import models dynamically to avoid circular dependencies
    const SquadSubscription = mongoose.model('SquadSubscription');
    
    // Database connectivity for squad subscriptions
    const start = Date.now();
    const activeSubscriptions = await SquadSubscription.countDocuments({ status: 'active' });
    const dbResponseTime = Date.now() - start;
    
    squadHealth.checks.database = {
      status: dbResponseTime < 1000 ? 'healthy' : 'slow',
      responseTime: dbResponseTime,
      activeSubscriptions
    };

    // Stripe configuration check
    const stripeConfigured = !!(
      process.env.STRIPE_SECRET_KEY && 
      process.env.STRIPE_SQUAD_WEBHOOK_SECRET &&
      (process.env.STRIPE_SQUAD_PRICE_USD || process.env.STRIPE_SQUAD_PRICE_EUR)
    );

    squadHealth.checks.stripe = {
      status: stripeConfigured ? 'healthy' : 'warning',
      configured: stripeConfigured,
      hasSecretKey: !!process.env.STRIPE_SECRET_KEY,
      hasWebhookSecret: !!process.env.STRIPE_SQUAD_WEBHOOK_SECRET,
      hasPrices: !!(process.env.STRIPE_SQUAD_PRICE_USD || process.env.STRIPE_SQUAD_PRICE_EUR)
    };

    // IP Geolocation service check
    squadHealth.checks.geolocation = {
      status: process.env.IPGEO_API_KEY ? 'healthy' : 'degraded',
      configured: !!process.env.IPGEO_API_KEY,
      fallback: 'USD currency default'
    };

    // Redis check (for rate limiting)
    squadHealth.checks.redis = {
      status: process.env.REDIS_URL ? 'healthy' : 'warning',
      configured: !!process.env.REDIS_URL,
      impact: process.env.REDIS_URL ? 'full rate limiting' : 'in-memory rate limiting'
    };

    // Daily item drop service check
    try {
      const squadDailyItemDropService = (await import('../jobs/squadDailyItemDrop.js')).default;
      const serviceStatus = squadDailyItemDropService.getStatus();
      
      squadHealth.checks.dailyItemDrop = {
        status: 'healthy',
        isRunning: serviceStatus.isRunning,
        lastRun: serviceStatus.lastRun,
        nextRun: serviceStatus.nextRun
      };
    } catch (error) {
      squadHealth.checks.dailyItemDrop = {
        status: 'error',
        error: error.message
      };
    }

    // Overall health assessment
    const checkStatuses = Object.values(squadHealth.checks).map(check => check.status);
    if (checkStatuses.includes('error')) {
      squadHealth.status = 'unhealthy';
    } else if (checkStatuses.includes('warning') || checkStatuses.includes('degraded')) {
      squadHealth.status = 'degraded';
    }

    const statusCode = squadHealth.status === 'unhealthy' ? 503 : 200;
    res.status(statusCode).json(squadHealth);

  } catch (error) {
    logger.error('Squad health check failed', { error: error.message });
    
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// Morbi H200 Chat Service Health Check
router.get('/health/morbi', async (req, res) => {
  const morbiHealth = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {}
  };

  try {
    const MorbiWallet = mongoose.model('MorbiWallet');

    const start = Date.now();
    const activeWallets = await MorbiWallet.countDocuments();
    const paidWallets = await MorbiWallet.countDocuments({ plan: { $ne: 'free' } });
    const dbResponseTime = Date.now() - start;

    morbiHealth.checks.database = {
      status: dbResponseTime < 1000 ? 'healthy' : 'slow',
      responseTime: dbResponseTime,
      totalWallets: activeWallets,
      paidWallets
    };

    const morbiUrl = process.env.MORBI_URL || process.env.VITE_MORBI_URL || 'https://morbi.heir.es';
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      const apiStart = Date.now();
      const resp = await fetch(`${morbiUrl}/v1/models`, {
        signal: controller.signal,
        cache: 'no-store'
      });
      clearTimeout(timeout);
      const apiResponseTime = Date.now() - apiStart;

      morbiHealth.checks.api = {
        status: resp.ok ? (apiResponseTime < 5000 ? 'healthy' : 'slow') : 'unhealthy',
        responseTime: apiResponseTime,
        statusCode: resp.status,
        url: morbiUrl.replace(/\/\/.*@/, '//***@')
      };
    } catch (apiErr) {
      morbiHealth.checks.api = {
        status: 'unhealthy',
        error: apiErr.name === 'AbortError' ? 'timeout (10s)' : apiErr.message,
        url: morbiUrl.replace(/\/\/.*@/, '//***@')
      };
    }

    const stripeConfigured = !!(
      process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_MORBI_PRO_PRICE_ID &&
      process.env.STRIPE_MORBI_MAX_PRICE_ID
    );
    morbiHealth.checks.stripe = {
      status: stripeConfigured ? 'healthy' : 'warning',
      configured: stripeConfigured,
      hasProPrice: !!process.env.STRIPE_MORBI_PRO_PRICE_ID,
      hasMaxPrice: !!process.env.STRIPE_MORBI_MAX_PRICE_ID
    };

    const checkStatuses = Object.values(morbiHealth.checks).map(c => c.status);
    if (checkStatuses.includes('unhealthy')) {
      morbiHealth.status = 'unhealthy';
    } else if (checkStatuses.includes('warning') || checkStatuses.includes('slow')) {
      morbiHealth.status = 'degraded';
    }

    res.status(morbiHealth.status === 'unhealthy' ? 503 : 200).json(morbiHealth);
  } catch (error) {
    logger.error('Morbi health check failed', { error: error.message });
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

export default router;