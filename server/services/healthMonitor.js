import cron from 'node-cron';
import axios from 'axios';
import { createLogger } from '../utils/logger.js';
import { sendSMS } from '../utils/sms.js';
import { sendCustomEmail } from './brevo.js';

const logger = createLogger('HealthMonitor');

class HealthMonitor {
  constructor() {
    this.isRunning = false;
    this.checkInterval = process.env.HEALTH_CHECK_INTERVAL || '*/5 * * * *'; // Every 5 minutes
    this.lastHealthState = {};
    this.alertsSent = new Map(); // Track when alerts were last sent
    this.alertCooldown = 15 * 60 * 1000; // 15 minutes cooldown between same alerts
    this.services = [];
    this.cronJob = null;
    this.siteOrigin = '';
    this.apiOrigin = '';
    this.statusPageUrl = '';
  }

  /**
   * Initialize the health monitor
   */
  async init() {
    if (this.isRunning) {
      logger.warn('Health monitor already running');
      return;
    }

    // Configure monitored services
    this.configureServices();

    // Start periodic monitoring with proper async handling
    this.cronJob = cron.schedule(this.checkInterval, async () => {
      try {
        await this.runHealthChecks();
      } catch (error) {
        logger.error('Health check cron error', { error: error.message });
      }
    });

    // Run initial check and wait for completion
    try {
      await this.runHealthChecks();
    } catch (error) {
      logger.error('Initial health check failed', { error: error.message });
    }

    this.isRunning = true;
    logger.info('Health monitor initialized', {
      interval: this.checkInterval,
      servicesCount: this.services.length
    });
  }

  /**
   * Configure services to monitor
   */
  configureServices() {
    const normalizeUrl = (value) => value?.replace(/\/$/, '');
    const localApiOrigin = `http://127.0.0.1:${process.env.PORT || 3001}`;

    this.siteOrigin = normalizeUrl(
      process.env.PUBLIC_SITE_ORIGIN ||
      process.env.APP_URL ||
      process.env.CLIENT_URL ||
      'https://heir.es'
    );
    this.apiOrigin = normalizeUrl(
      process.env.PUBLIC_API_ORIGIN ||
      process.env.SERVER_URL ||
      process.env.API_URL ||
      localApiOrigin
    );
    this.statusPageUrl = normalizeUrl(
      process.env.STATUS_PAGE_URL ||
      `${this.siteOrigin}/status`
    );

    this.services = [
      {
        name: 'Main API',
        url: `${this.apiOrigin}/api/health/live`,
        critical: true,
        expectedStatus: 200,
        payloadStatus: true
      },
      {
        name: 'Database',
        url: `${this.apiOrigin}/api/health/ready`,
        critical: true,
        expectedStatus: 200,
        payloadStatus: true
      },
      {
        name: 'Authentication',
        url: `${this.apiOrigin}/api/auth/status`,
        critical: false,
        expectedStatus: [200, 401] // 401 is ok - means auth is working
      },
      {
        name: 'Memoir Book',
        url: `${this.apiOrigin}/api/health/memoir-book`,
        critical: true,
        expectedStatus: 200,
        payloadStatus: true
      }
    ];

    // Add external service monitoring if in production
    if (process.env.NODE_ENV === 'production') {
      this.services.push(
        {
          name: 'Frontend',
          url: this.siteOrigin,
          critical: true,
          expectedStatus: 200
        },
        {
          name: 'Status Page',
          url: this.statusPageUrl,
          critical: false,
          expectedStatus: 200
        }
      );
    }
  }

  /**
   * Run health checks for all configured services
   */
  async runHealthChecks() {
    logger.debug('Running health checks');
    const results = [];
    
    for (const service of this.services) {
      const result = await this.checkService(service);
      results.push(result);
      
      // Check if status changed
      const previousStatus = this.lastHealthState[service.name];
      if (previousStatus !== result.status) {
        await this.handleStatusChange(service, result, previousStatus);
      }
      
      this.lastHealthState[service.name] = result.status;
    }

    // Log overall health
    const unhealthyServices = results.filter(r => r.status !== 'healthy');
    if (unhealthyServices.length > 0) {
      logger.warn('Some services are unhealthy', {
        unhealthy: unhealthyServices.map(s => s.name),
        total: results.length
      });
    } else {
      logger.debug('All services healthy', { count: results.length });
    }

    return results;
  }

  /**
   * Check individual service health
   */
  async checkService(service) {
    const startTime = Date.now();
    
    try {
      const response = await axios.get(service.url, {
        timeout: 10000, // 10 second timeout
        validateStatus: () => true // Don't throw on any status
      });
      
      const responseTime = Date.now() - startTime;
      const expectedStatuses = Array.isArray(service.expectedStatus) 
        ? service.expectedStatus 
        : [service.expectedStatus];
      const httpHealthy = expectedStatuses.includes(response.status);
      const payloadStatus = service.payloadStatus && response.data && typeof response.data === 'object'
        ? this.classifyPayloadStatus(response.data.status)
        : null;

      let status = httpHealthy ? 'healthy' : 'degraded';
      let message = httpHealthy ? 'Service operational' : `Unexpected status: ${response.status}`;

      if (payloadStatus === 'degraded') {
        status = 'degraded';
        message = `Service reported degraded state: ${response.data.status}`;
      } else if (payloadStatus === 'down') {
        status = 'down';
        message = `Service reported unhealthy state: ${response.data.status}`;
      }

      return {
        name: service.name,
        status,
        statusCode: response.status,
        responseTime,
        message,
        timestamp: new Date()
      };
    } catch (error) {
      return {
        name: service.name,
        status: 'down',
        statusCode: null,
        responseTime: Date.now() - startTime,
        message: error.message,
        timestamp: new Date()
      };
    }
  }

  classifyPayloadStatus(status) {
    if (!status || typeof status !== 'string') return null;
    const normalized = status.trim().toLowerCase();
    if (['healthy', 'ready', 'alive', 'ok', 'operational'].includes(normalized)) {
      return 'healthy';
    }
    if (['degraded', 'warning', 'slow'].includes(normalized)) {
      return 'degraded';
    }
    if (['unhealthy', 'error', 'down', 'not ready'].includes(normalized)) {
      return 'down';
    }
    return null;
  }

  /**
   * Handle service status changes
   */
  async handleStatusChange(service, currentResult, previousStatus) {
    const { name, status } = currentResult;
    
    // Log status change
    logger.info('Service status changed', {
      service: name,
      from: previousStatus || 'unknown',
      to: status
    });

    try {
      // Send alerts for critical services going down or degraded
      if (service.critical && (status === 'down' || status === 'degraded')) {
        await this.sendAlert(service, currentResult);
      }
      
      // Send recovery alerts when critical services come back
      if (service.critical && previousStatus === 'down' && status === 'healthy') {
        await this.sendRecoveryAlert(service, currentResult);
      }
    } catch (error) {
      logger.error('Failed to handle status change', {
        error: error.message,
        service: name,
        status
      });
    }
  }

  /**
   * Send alert for service issues
   */
  async sendAlert(service, result) {
    const alertKey = `${service.name}-${result.status}`;
    const lastAlertTime = this.alertsSent.get(alertKey);
    const now = Date.now();

    // Check cooldown
    if (lastAlertTime && (now - lastAlertTime) < this.alertCooldown) {
      logger.debug('Alert cooldown active', {
        service: service.name,
        timeRemaining: Math.round((this.alertCooldown - (now - lastAlertTime)) / 1000)
      });
      return;
    }

    const alertPhone = process.env.ALERT_PHONE;
    const alertEmail = process.env.ALERT_EMAIL;
    
    if (!alertPhone && !alertEmail) {
      logger.warn('No alert destinations configured. Set ALERT_PHONE or ALERT_EMAIL');
      return;
    }
    
    const message = `🚨 HEIR Alert: ${service.name} is ${result.status.toUpperCase()}
Details: ${result.message}
Time: ${result.timestamp.toISOString()}
Action: Please check immediately`;

    try {
      // Send SMS alert
      if (process.env.ENABLE_SMS_ALERTS === 'true' && alertPhone) {
        await sendSMS(alertPhone, message);
        logger.info('SMS alert sent', { service: service.name, phone: alertPhone });
      }

      // Send email alert
      if (process.env.ENABLE_EMAIL_ALERTS !== 'false' && alertEmail) {
        await sendCustomEmail({
          toEmail: alertEmail,
          subject: `🚨 HEIR Service Alert: ${service.name} is ${result.status}`,
          htmlContent: this.generateAlertEmailHtml(service, result),
          textContent: message
        });
        logger.info('Email alert sent', { service: service.name, email: alertEmail });
      }

      this.alertsSent.set(alertKey, now);
    } catch (error) {
      logger.error('Failed to send alert', {
        error: error.message,
        service: service.name
      });
    }
  }

  /**
   * Send recovery alert
   */
  async sendRecoveryAlert(service, result) {
    const alertPhone = process.env.ALERT_PHONE;
    const alertEmail = process.env.ALERT_EMAIL;
    
    if (!alertPhone && !alertEmail) {
      logger.debug('No alert destinations for recovery notification');
      return;
    }
    
    const message = `✅ HEIR Recovery: ${service.name} is back online
Response time: ${result.responseTime}ms
Time: ${result.timestamp.toISOString()}`;

    try {
      // Send SMS recovery notification
      if (process.env.ENABLE_SMS_ALERTS === 'true' && alertPhone) {
        await sendSMS(alertPhone, message);
      }

      // Send email recovery notification
      if (process.env.ENABLE_EMAIL_ALERTS !== 'false' && alertEmail) {
        await sendCustomEmail({
          toEmail: alertEmail,
          subject: `✅ HEIR Service Recovery: ${service.name} is operational`,
          htmlContent: this.generateRecoveryEmailHtml(service, result),
          textContent: message
        });
      }

      // Clear alert cooldown for this service
      const alertKey = `${service.name}-down`;
      this.alertsSent.delete(alertKey);
    } catch (error) {
      logger.error('Failed to send recovery alert', {
        error: error.message,
        service: service.name
      });
    }
  }

  /**
   * Generate alert email HTML
   */
  generateAlertEmailHtml(service, result) {
    const statusColor = result.status === 'down' ? '#ef4444' : '#f59e0b';
    
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; }
    .header { background: ${statusColor}; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .alert-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
    .action-button { display: inline-block; padding: 10px 20px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Service Alert</h1>
      <p>${service.name} requires immediate attention</p>
    </div>
    <div class="content">
      <div class="alert-box">
        <strong>Alert Summary:</strong> ${service.name} is currently ${result.status.toUpperCase()}
      </div>
      
      <table>
        <tr>
          <td><strong>Service</strong></td>
          <td>${service.name}</td>
        </tr>
        <tr>
          <td><strong>Status</strong></td>
          <td style="color: ${statusColor}; font-weight: bold;">${result.status.toUpperCase()}</td>
        </tr>
        <tr>
          <td><strong>Details</strong></td>
          <td>${result.message}</td>
        </tr>
        <tr>
          <td><strong>Response Time</strong></td>
          <td>${result.responseTime}ms</td>
        </tr>
        <tr>
          <td><strong>Timestamp</strong></td>
          <td>${result.timestamp.toISOString()}</td>
        </tr>
      </table>
      
      <a href="${this.statusPageUrl}" class="action-button">View Status Page</a>
      
      <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
        This is an automated alert from the HEIR monitoring system. 
        Please investigate and resolve the issue as soon as possible.
      </p>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Generate recovery email HTML
   */
  generateRecoveryEmailHtml(service, result) {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; }
    .header { background: #10b981; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .success-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 15px; margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Service Recovered</h1>
      <p>${service.name} is back online</p>
    </div>
    <div class="content">
      <div class="success-box">
        <strong>Good news!</strong> ${service.name} has recovered and is now operational.
      </div>
      
      <table>
        <tr>
          <td><strong>Service</strong></td>
          <td>${service.name}</td>
        </tr>
        <tr>
          <td><strong>Status</strong></td>
          <td style="color: #10b981; font-weight: bold;">HEALTHY</td>
        </tr>
        <tr>
          <td><strong>Response Time</strong></td>
          <td>${result.responseTime}ms</td>
        </tr>
        <tr>
          <td><strong>Recovery Time</strong></td>
          <td>${result.timestamp.toISOString()}</td>
        </tr>
      </table>
      
      <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
        The service has been restored to normal operation. 
        No further action is required at this time.
      </p>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Stop the health monitor
   */
  stop() {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }
    this.isRunning = false;
    logger.info('Health monitor stopped');
  }

  /**
   * Get current health status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      services: this.services.map(s => ({
        name: s.name,
        critical: s.critical,
        lastStatus: this.lastHealthState[s.name] || 'unknown'
      })),
      checkInterval: this.checkInterval
    };
  }
}

// Export singleton instance
const healthMonitor = new HealthMonitor();
export default healthMonitor;