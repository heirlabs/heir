import { performance } from 'perf_hooks';

// Production monitoring middleware for founder estate planning
export class ProductionMonitoring {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      responseTime: [],
      activeUsers: new Set(),
      founderSessions: new Map(),
      iframeTokens: 0,
      pdfGenerations: 0
    };
    
    this.alerts = {
      highErrorRate: 0.05, // 5%
      slowResponse: 5000,   // 5 seconds
      maxActiveUsers: 1000
    };
    
    // Start metrics collection
    this.startMetricsCollection();
  }

  // Request monitoring middleware
  requestMonitor() {
    return (req, res, next) => {
      const start = performance.now();
      const sessionId = req.headers['session-id'] || req.ip;
      
      // Track active user
      this.metrics.activeUsers.add(sessionId);
      this.metrics.requests++;
      
      // Track founder-specific endpoints
      if (req.path.includes('/api/founder/')) {
        this.trackFounderActivity(req, sessionId);
      }
      
      // Override res.end to capture response metrics
      const originalEnd = res.end;
      res.end = (...args) => {
        const duration = performance.now() - start;
        this.metrics.responseTime.push(duration);
        
        // Keep only last 1000 response times
        if (this.metrics.responseTime.length > 1000) {
          this.metrics.responseTime.shift();
        }
        
        // Track errors
        if (res.statusCode >= 400) {
          this.metrics.errors++;
          this.checkErrorRate();
        }
        
        // Check for slow responses
        if (duration > this.alerts.slowResponse) {
          this.alertSlowResponse(req, duration);
        }
        
        originalEnd.apply(res, args);
      };
      
      next();
    };
  }

  // Track founder-specific activities
  trackFounderActivity(req, sessionId) {
    const endpoint = req.path;
    const timestamp = new Date();
    
    if (!this.metrics.founderSessions.has(sessionId)) {
      this.metrics.founderSessions.set(sessionId, {
        startTime: timestamp,
        activities: []
      });
    }
    
    const session = this.metrics.founderSessions.get(sessionId);
    session.activities.push({
      endpoint,
      method: req.method,
      timestamp,
      userAgent: req.headers['user-agent']
    });
    
    // Track specific metrics
    if (endpoint.includes('/iframe-token')) {
      this.metrics.iframeTokens++;
    }
    
    if (req.body?.action === 'generatePDF') {
      this.metrics.pdfGenerations++;
    }
  }

  // Check error rate and alert if too high
  checkErrorRate() {
    const errorRate = this.metrics.errors / this.metrics.requests;
    if (errorRate > this.alerts.highErrorRate) {
      this.sendAlert({
        type: 'HIGH_ERROR_RATE',
        message: `Error rate is ${(errorRate * 100).toFixed(2)}%`,
        threshold: `${(this.alerts.highErrorRate * 100)}%`,
        current: `${this.metrics.errors}/${this.metrics.requests}`
      });
    }
  }

  // Alert for slow responses
  alertSlowResponse(req, duration) {
    this.sendAlert({
      type: 'SLOW_RESPONSE',
      message: `Slow response detected: ${duration.toFixed(0)}ms`,
      endpoint: req.path,
      method: req.method,
      threshold: `${this.alerts.slowResponse}ms`,
      userAgent: req.headers['user-agent']
    });
  }

  // Start periodic metrics collection
  startMetricsCollection() {
    setInterval(() => {
      this.collectMetrics();
      this.cleanupOldSessions();
    }, 60000); // Every minute
    
    setInterval(() => {
      this.generateHealthReport();
    }, 300000); // Every 5 minutes
  }

  // Collect and log current metrics
  collectMetrics() {
    const avgResponseTime = this.metrics.responseTime.length > 0
      ? this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length
      : 0;
    
    const metrics = {
      timestamp: new Date().toISOString(),
      requests: this.metrics.requests,
      errors: this.metrics.errors,
      errorRate: this.metrics.requests > 0 ? this.metrics.errors / this.metrics.requests : 0,
      avgResponseTime: Math.round(avgResponseTime),
      activeUsers: this.metrics.activeUsers.size,
      founderSessions: this.metrics.founderSessions.size,
      iframeTokens: this.metrics.iframeTokens,
      pdfGenerations: this.metrics.pdfGenerations,
      memory: process.memoryUsage(),
      uptime: process.uptime()
    };
    
    console.log('[MONITORING]', JSON.stringify(metrics, null, 2));
    
    // Check for alerts
    if (metrics.activeUsers > this.alerts.maxActiveUsers) {
      this.sendAlert({
        type: 'HIGH_ACTIVE_USERS',
        message: `High number of active users: ${metrics.activeUsers}`,
        threshold: this.alerts.maxActiveUsers
      });
    }
    
    return metrics;
  }

  // Cleanup old session data
  cleanupOldSessions() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    for (const [sessionId, data] of this.metrics.founderSessions) {
      if (data.startTime < oneHourAgo) {
        this.metrics.founderSessions.delete(sessionId);
        this.metrics.activeUsers.delete(sessionId);
      }
    }
  }

  // Generate comprehensive health report
  generateHealthReport() {
    const metrics = this.collectMetrics();
    
    const report = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'founder-estate-planning',
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
      metrics,
      healthChecks: {
        database: true, // Would check actual DB connection
        memory: metrics.memory.heapUsed < 500 * 1024 * 1024, // < 500MB
        responseTime: metrics.avgResponseTime < 2000, // < 2s
        errorRate: metrics.errorRate < 0.05 // < 5%
      }
    };
    
    // Determine overall health
    const failedChecks = Object.values(report.healthChecks).filter(check => !check).length;
    if (failedChecks > 0) {
      report.status = failedChecks > 2 ? 'unhealthy' : 'degraded';
    }
    
    console.log('[HEALTH_REPORT]', JSON.stringify(report, null, 2));
    return report;
  }

  // Send alert (console logging for now, could integrate with Slack/email)
  sendAlert(alert) {
    const alertData = {
      ...alert,
      timestamp: new Date().toISOString(),
      service: 'founder-estate-planning',
      environment: process.env.NODE_ENV || 'development'
    };
    
    console.error('[ALERT]', JSON.stringify(alertData, null, 2));
    
    // In production, send to external service
    if (process.env.SLACK_WEBHOOK_URL) {
      this.sendSlackAlert(alertData);
    }
  }

  // Send alert to Slack (if configured)
  async sendSlackAlert(alert) {
    try {
      const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `🚨 Alert: ${alert.type}`,
          attachments: [{
            color: alert.type.includes('ERROR') ? 'danger' : 'warning',
            fields: [
              { title: 'Service', value: alert.service, short: true },
              { title: 'Environment', value: alert.environment, short: true },
              { title: 'Message', value: alert.message, short: false },
              { title: 'Timestamp', value: alert.timestamp, short: true }
            ]
          }]
        })
      });
      
      if (!response.ok) {
        console.error('[SLACK_ALERT_FAILED]', await response.text());
      }
    } catch (error) {
      console.error('[SLACK_ALERT_ERROR]', error.message);
    }
  }

  // Get current metrics (for API endpoint)
  getMetrics() {
    return this.collectMetrics();
  }

  // Reset metrics (for testing)
  resetMetrics() {
    this.metrics = {
      requests: 0,
      errors: 0,
      responseTime: [],
      activeUsers: new Set(),
      founderSessions: new Map(),
      iframeTokens: 0,
      pdfGenerations: 0
    };
  }
}

// Singleton instance
export const monitoring = new ProductionMonitoring();