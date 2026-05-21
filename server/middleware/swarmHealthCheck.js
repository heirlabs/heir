/**
 * Swarm Builder Health Check Middleware
 * Monitors system health and performance for swarm builder functionality
 */
import SwarmConfiguration from '../models/SwarmConfiguration.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SwarmHealthCheck');

/**
 * Health check endpoint for swarm builder system
 */
export const swarmHealthCheck = async (req, res) => {
  const startTime = Date.now();
  const healthStatus = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    services: {},
    metrics: {},
    errors: []
  };

  try {
    // Check MongoDB connection and swarm collection
    const dbCheck = await checkDatabaseHealth();
    healthStatus.services.database = dbCheck;

    // Check swarm configuration queries
    const queryCheck = await checkQueryPerformance();
    healthStatus.services.queries = queryCheck;

    // Check system metrics
    const metricsCheck = await checkSystemMetrics();
    healthStatus.metrics = metricsCheck;

    // Determine overall health status
    const allServicesHealthy = Object.values(healthStatus.services).every(
      service => service.status === 'healthy'
    );

    if (!allServicesHealthy) {
      healthStatus.status = 'degraded';
    }

    healthStatus.responseTime = Date.now() - startTime;

    // Log health check results
    logger.info('Swarm health check completed', {
      status: healthStatus.status,
      responseTime: healthStatus.responseTime,
      services: Object.keys(healthStatus.services).reduce((acc, key) => {
        acc[key] = healthStatus.services[key].status;
        return acc;
      }, {})
    });

    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(healthStatus);

  } catch (error) {
    healthStatus.status = 'unhealthy';
    healthStatus.errors.push(error.message);
    healthStatus.responseTime = Date.now() - startTime;

    logger.error('Swarm health check failed', {
      error: error.message,
      responseTime: healthStatus.responseTime
    });

    res.status(503).json(healthStatus);
  }
};

/**
 * Check database connectivity and basic operations
 */
async function checkDatabaseHealth() {
  const startTime = Date.now();
  
  try {
    // Test basic connectivity
    const testQuery = await SwarmConfiguration.findOne().limit(1).lean();
    
    // Test index usage
    const indexStats = await SwarmConfiguration.collection.stats();
    
    return {
      status: 'healthy',
      responseTime: Date.now() - startTime,
      details: {
        connected: true,
        documentsCount: indexStats.count,
        averageObjectSize: indexStats.avgObjSize,
        indexCount: Object.keys(indexStats.indexSizes || {}).length
      }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      error: error.message
    };
  }
}

/**
 * Check query performance for common operations
 */
async function checkQueryPerformance() {
  const startTime = Date.now();
  
  try {
    // Test user query performance (most common operation)
    const userQueryStart = Date.now();
    await SwarmConfiguration.find({ status: 'active' }).limit(5).lean();
    const userQueryTime = Date.now() - userQueryStart;

    // Test embed query performance
    const embedQueryStart = Date.now();
    await SwarmConfiguration.findOne({ 
      status: 'active', 
      id: { $exists: true } 
    }).lean();
    const embedQueryTime = Date.now() - embedQueryStart;

    const avgQueryTime = (userQueryTime + embedQueryTime) / 2;
    const status = avgQueryTime > 1000 ? 'degraded' : 'healthy'; // >1s is concerning

    return {
      status,
      responseTime: Date.now() - startTime,
      details: {
        averageQueryTime: avgQueryTime,
        userQueryTime,
        embedQueryTime,
        threshold: 1000
      }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      error: error.message
    };
  }
}

/**
 * Check system metrics and usage
 */
async function checkSystemMetrics() {
  try {
    // Get basic usage statistics
    const totalConfigs = await SwarmConfiguration.countDocuments();
    const activeConfigs = await SwarmConfiguration.countDocuments({ status: 'active' });
    const recentConfigs = await SwarmConfiguration.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    });

    // Memory usage (Node.js)
    const memUsage = process.memoryUsage();
    
    return {
      swarmConfigurations: {
        total: totalConfigs,
        active: activeConfigs,
        recent24h: recentConfigs,
        activePercentage: totalConfigs > 0 ? (activeConfigs / totalConfigs * 100).toFixed(1) : 0
      },
      memory: {
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        external: Math.round(memUsage.external / 1024 / 1024), // MB
        rss: Math.round(memUsage.rss / 1024 / 1024) // MB
      },
      uptime: Math.round(process.uptime()) // seconds
    };
  } catch (error) {
    throw new Error(`Metrics collection failed: ${error.message}`);
  }
}

/**
 * Detailed health check for administrative monitoring
 */
export const swarmDetailedHealthCheck = async (req, res) => {
  try {
    const health = await swarmHealthCheck(req, res);
    
    // Add additional detailed checks
    const additionalChecks = {
      indexAnalysis: await analyzeIndexUsage(),
      recentErrors: await getRecentErrors(),
      performanceMetrics: await getPerformanceMetrics()
    };

    // Combine results
    const detailedHealth = {
      ...health,
      detailed: additionalChecks
    };

    res.json(detailedHealth);
  } catch (error) {
    logger.error('Detailed health check failed', { error: error.message });
    res.status(500).json({
      status: 'error',
      message: 'Detailed health check failed',
      error: error.message
    });
  }
};

async function analyzeIndexUsage() {
  try {
    const explain = await SwarmConfiguration.find({ status: 'active' }).explain('executionStats');
    
    return {
      totalExamined: explain.executionStats.totalDocsExamined,
      totalReturned: explain.executionStats.totalDocsReturned,
      executionTimeMs: explain.executionStats.executionTimeMillis,
      indexUsed: explain.executionStats.executionStages.stage !== 'COLLSCAN'
    };
  } catch (error) {
    return { error: error.message };
  }
}

async function getRecentErrors() {
  return {
    last24Hours: null,
    commonErrors: [],
    note: 'Error aggregation not implemented - connect a logging system (e.g. Datadog, Sentry) to populate this data'
  };
}

async function getPerformanceMetrics() {
  try {
    const stats = await SwarmConfiguration.collection.stats();
    
    return {
      averageObjectSize: stats.avgObjSize,
      storageSize: stats.storageSize,
      indexSize: stats.totalIndexSize,
      compressionRatio: stats.storageSize > 0 ? (stats.size / stats.storageSize).toFixed(2) : 0
    };
  } catch (error) {
    return { error: error.message };
  }
}

export default { swarmHealthCheck, swarmDetailedHealthCheck };