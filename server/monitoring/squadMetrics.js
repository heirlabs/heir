import { createLogger } from '../utils/logger.js';

const logger = createLogger('SquadMetrics');

class SquadMetrics {
  constructor() {
    this.metrics = {
      subscriptions: {
        created: 0,
        canceled: 0,
        failed: 0,
        active: 0
      },
      payments: {
        successful: 0,
        failed: 0,
        totalRevenue: 0
      },
      powerups: {
        activations: {},
        usage: {}
      },
      dailyBonus: {
        claims: 0,
        streaks: {
          7: 0,
          14: 0,
          30: 0
        }
      },
      errors: {
        stripe: 0,
        database: 0,
        validation: 0
      },
      performance: {
        checkoutDuration: [],
        subscriptionFetchDuration: [],
        powerupActivationDuration: []
      }
    };
    
    // Start periodic reporting
    this.startReporting();
  }
  
  // Track subscription events
  trackSubscriptionCreated(squadId, currency, amount) {
    this.metrics.subscriptions.created++;
    this.metrics.subscriptions.active++;
    
    logger.info('Subscription created', {
      squadId,
      currency,
      amount,
      totalActive: this.metrics.subscriptions.active
    });
    
    this.sendAlert('subscription_created', {
      squadId,
      currency,
      amount
    });
  }
  
  trackSubscriptionCanceled(squadId) {
    this.metrics.subscriptions.canceled++;
    this.metrics.subscriptions.active = Math.max(0, this.metrics.subscriptions.active - 1);
    
    logger.warn('Subscription canceled', {
      squadId,
      totalCanceled: this.metrics.subscriptions.canceled
    });
    
    // Alert if cancellation rate is high
    const cancellationRate = this.metrics.subscriptions.canceled / 
      (this.metrics.subscriptions.created || 1);
    
    if (cancellationRate > 0.2) { // > 20% cancellation rate
      this.sendAlert('high_cancellation_rate', {
        rate: cancellationRate,
        total: this.metrics.subscriptions.canceled
      });
    }
  }
  
  trackPaymentSuccess(squadId, amount, currency) {
    this.metrics.payments.successful++;
    this.metrics.payments.totalRevenue += this.convertToUSD(amount, currency);
    
    logger.info('Payment successful', {
      squadId,
      amount,
      currency,
      totalRevenue: this.metrics.payments.totalRevenue
    });
  }
  
  trackPaymentFailure(squadId, reason) {
    this.metrics.payments.failed++;
    
    logger.error('Payment failed', {
      squadId,
      reason,
      totalFailed: this.metrics.payments.failed
    });
    
    // Alert if failure rate is high
    const failureRate = this.metrics.payments.failed / 
      (this.metrics.payments.successful + this.metrics.payments.failed || 1);
    
    if (failureRate > 0.1) { // > 10% failure rate
      this.sendAlert('high_payment_failure_rate', {
        rate: failureRate,
        total: this.metrics.payments.failed
      });
    }
  }
  
  trackPowerupActivation(powerupType) {
    this.metrics.powerups.activations[powerupType] = 
      (this.metrics.powerups.activations[powerupType] || 0) + 1;
    
    logger.info('Powerup activated', {
      type: powerupType,
      totalActivations: this.metrics.powerups.activations[powerupType]
    });
  }
  
  trackDailyBonusClaim(streak) {
    this.metrics.dailyBonus.claims++;
    
    if (streak === 7) this.metrics.dailyBonus.streaks[7]++;
    if (streak === 14) this.metrics.dailyBonus.streaks[14]++;
    if (streak === 30) this.metrics.dailyBonus.streaks[30]++;
    
    logger.info('Daily bonus claimed', {
      streak,
      totalClaims: this.metrics.dailyBonus.claims
    });
  }
  
  trackError(type, error) {
    this.metrics.errors[type] = (this.metrics.errors[type] || 0) + 1;
    
    logger.error('Error tracked', {
      type,
      error: error.message,
      totalErrors: this.metrics.errors[type]
    });
    
    // Alert if error rate is high
    const totalErrors = Object.values(this.metrics.errors).reduce((a, b) => a + b, 0);
    if (totalErrors > 100) {
      this.sendAlert('high_error_rate', {
        total: totalErrors,
        breakdown: this.metrics.errors
      });
    }
  }
  
  trackPerformance(operation, duration) {
    if (!this.metrics.performance[operation]) {
      this.metrics.performance[operation] = [];
    }
    
    this.metrics.performance[operation].push(duration);
    
    // Keep only last 100 measurements
    if (this.metrics.performance[operation].length > 100) {
      this.metrics.performance[operation].shift();
    }
    
    // Alert if performance degrades
    const avg = this.metrics.performance[operation].reduce((a, b) => a + b, 0) / 
      this.metrics.performance[operation].length;
    
    if (avg > 5000) { // > 5 seconds average
      this.sendAlert('slow_performance', {
        operation,
        averageDuration: avg
      });
    }
  }
  
  // Send alerts (integrate with your alerting system)
  sendAlert(type, data) {
    logger.warn('ALERT', { type, data });
    
    // Integration points:
    // - Send to Slack
    // - Send to PagerDuty
    // - Send to monitoring service
    // - Email admins
    
    if (process.env.SLACK_WEBHOOK_URL) {
      // Send to Slack
      fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `🚨 Squad System Alert: ${type}`,
          attachments: [{
            color: 'danger',
            fields: Object.entries(data).map(([key, value]) => ({
              title: key,
              value: String(value),
              short: true
            }))
          }]
        })
      }).catch(err => logger.error('Failed to send Slack alert', { error: err.message }));
    }
  }
  
  // Generate metrics report
  generateReport() {
    const report = {
      timestamp: new Date(),
      subscriptions: {
        ...this.metrics.subscriptions,
        conversionRate: this.metrics.subscriptions.created / 
          (this.metrics.dailyBonus.claims || 1)
      },
      payments: {
        ...this.metrics.payments,
        averageRevenue: this.metrics.payments.totalRevenue / 
          (this.metrics.payments.successful || 1)
      },
      powerups: {
        mostPopular: Object.entries(this.metrics.powerups.activations)
          .sort(([,a], [,b]) => b - a)[0]?.[0],
        ...this.metrics.powerups
      },
      engagement: {
        dailyActiveSubs: this.metrics.subscriptions.active,
        dailyBonusClaims: this.metrics.dailyBonus.claims,
        streakMilestones: this.metrics.dailyBonus.streaks
      },
      health: {
        errorRate: Object.values(this.metrics.errors).reduce((a, b) => a + b, 0) / 
          (this.metrics.subscriptions.created || 1),
        paymentSuccessRate: this.metrics.payments.successful / 
          (this.metrics.payments.successful + this.metrics.payments.failed || 1),
        averagePerformance: Object.entries(this.metrics.performance).reduce((acc, [key, values]) => {
          acc[key] = values.length ? 
            values.reduce((a, b) => a + b, 0) / values.length : 0;
          return acc;
        }, {})
      }
    };
    
    logger.info('Metrics Report', report);
    return report;
  }
  
  // Start periodic reporting
  startReporting() {
    // Report every hour
    setInterval(() => {
      this.generateReport();
    }, 60 * 60 * 1000);
    
    // Reset daily metrics at midnight
    setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() === 0) {
        this.resetDailyMetrics();
      }
    }, 60 * 1000);
  }
  
  resetDailyMetrics() {
    this.metrics.dailyBonus.claims = 0;
    this.metrics.errors = {
      stripe: 0,
      database: 0,
      validation: 0
    };
    
    logger.info('Daily metrics reset');
  }
  
  // Helper to convert to USD for unified reporting
  convertToUSD(amount, currency) {
    const rates = {
      USD: 1,
      EUR: 1.1 // Approximate, should use real-time rates
    };
    
    return (amount / 100) * (rates[currency] || 1);
  }
  
  // Get current metrics
  getMetrics() {
    return this.generateReport();
  }
  
  // Health check endpoint data
  getHealthStatus() {
    const errorRate = Object.values(this.metrics.errors).reduce((a, b) => a + b, 0);
    const paymentSuccessRate = this.metrics.payments.successful / 
      (this.metrics.payments.successful + this.metrics.payments.failed || 1);
    
    const status = {
      healthy: errorRate < 10 && paymentSuccessRate > 0.9,
      metrics: {
        activeSubscriptions: this.metrics.subscriptions.active,
        errorRate,
        paymentSuccessRate,
        recentErrors: this.metrics.errors
      }
    };
    
    return status;
  }
}

// Export singleton instance
export default new SquadMetrics();