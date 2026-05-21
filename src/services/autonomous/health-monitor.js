import { analytics } from '../analytics.js';

const ALERT_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
  EMERGENCY: 'emergency',
};

const DEFAULT_ALERT_THRESHOLDS = {
  drawdownWarning: 0.10,
  drawdownCritical: 0.20,
  gasMultiplierWarning: 3,
  gasMultiplierCritical: 5,
  slippageWarning: 0.01,
  slippageCritical: 0.03,
  oracleStaleSeconds: 300,
  contractFailureThreshold: 3,
  anomalySensitivity: 2.5,
};

const CIRCUIT_BREAKER_CONDITIONS = {
  MAX_DRAWDOWN: 0.20,
  ORACLE_FAILURE: true,
  GAS_SPIKE_MULTIPLIER: 5,
  CONTRACT_ANOMALY: true,
  CONSECUTIVE_FAILURES: 5,
};

export class HealthMonitor {
  constructor() {
    this.alerts = new Map();
    this.circuitBreakers = new Map();
    this.metricsHistory = new Map();
    this.alertThresholds = new Map();
    this.alertIdCounter = 0;
  }

  checkHealth(estate) {
    const estateId = estate.id;
    const checks = {
      portfolio: this._checkPortfolioHealth(estate),
      contracts: this._checkContractHealth(estate),
      strategies: this._checkStrategyHealth(estate),
      oracles: this._checkOracleHealth(estate),
      gas: this._checkGasHealth(estate),
    };

    const circuitBreakerStatus = this.circuitBreakers.get(estateId);
    const activeAlerts = this._getEstateAlerts(estateId).filter(a => !a.acknowledged);

    const overallStatus = this._computeOverallStatus(checks, circuitBreakerStatus);

    const report = {
      estateId,
      status: overallStatus,
      checks,
      circuitBreaker: circuitBreakerStatus || { active: false },
      activeAlertCount: activeAlerts.length,
      timestamp: Date.now(),
    };

    this._storeMetrics(estateId, report);

    return report;
  }

  detectAnomalies(metrics) {
    const anomalies = [];

    for (const [metricName, values] of Object.entries(metrics)) {
      if (!Array.isArray(values) || values.length < 10) continue;

      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
      const stdDev = Math.sqrt(variance);

      if (stdDev === 0) continue;

      const latest = values[values.length - 1];
      const zScore = (latest - mean) / stdDev;
      const sensitivity = this._getAnomalySensitivity(metricName);

      if (Math.abs(zScore) > sensitivity) {
        anomalies.push({
          metric: metricName,
          value: latest,
          mean,
          stdDev,
          zScore,
          direction: zScore > 0 ? 'above' : 'below',
          severity: Math.abs(zScore) > sensitivity * 1.5 ? 'critical' : 'warning',
          timestamp: Date.now(),
        });
      }
    }

    return {
      anomalies,
      hasAnomalies: anomalies.length > 0,
      criticalCount: anomalies.filter(a => a.severity === 'critical').length,
      timestamp: Date.now(),
    };
  }

  triggerCircuitBreaker(estate, reason) {
    const estateId = typeof estate === 'string' ? estate : estate.id;

    const breaker = {
      active: true,
      reason,
      triggeredAt: Date.now(),
      estateId,
      automationPaused: true,
    };

    this.circuitBreakers.set(estateId, breaker);

    this._createAlert(estateId, {
      level: ALERT_LEVELS.EMERGENCY,
      title: 'Circuit Breaker Triggered',
      message: `All automation paused: ${reason}`,
      source: 'circuit_breaker',
      data: { reason },
    });

    analytics.track('circuit_breaker_triggered', {
      estateId,
      reason,
    });

    return breaker;
  }

  resetCircuitBreaker(estate) {
    const estateId = typeof estate === 'string' ? estate : estate.id;
    const current = this.circuitBreakers.get(estateId);

    if (!current || !current.active) {
      return { success: false, reason: 'No active circuit breaker' };
    }

    const resolved = {
      ...current,
      active: false,
      automationPaused: false,
      resolvedAt: Date.now(),
      durationMs: Date.now() - current.triggeredAt,
    };

    this.circuitBreakers.set(estateId, resolved);

    this._createAlert(estateId, {
      level: ALERT_LEVELS.INFO,
      title: 'Circuit Breaker Reset',
      message: `Automation resumed after ${Math.round(resolved.durationMs / 60000)} minutes`,
      source: 'circuit_breaker',
      data: { durationMs: resolved.durationMs },
    });

    analytics.track('circuit_breaker_reset', {
      estateId,
      durationMs: resolved.durationMs,
    });

    return { success: true, breaker: resolved };
  }

  getHealthReport(estate) {
    const estateId = typeof estate === 'string' ? estate : estate.id;
    const history = this.metricsHistory.get(estateId) || [];
    const alerts = this._getEstateAlerts(estateId);
    const circuitBreaker = this.circuitBreakers.get(estateId);

    const recentMetrics = history.slice(-24);
    const statusHistory = recentMetrics.map(m => ({
      status: m.status,
      timestamp: m.timestamp,
    }));

    const uptime = recentMetrics.length > 0
      ? recentMetrics.filter(m => m.status === 'healthy').length / recentMetrics.length
      : 1;

    return {
      estateId,
      currentHealth: recentMetrics.length > 0 ? recentMetrics[recentMetrics.length - 1] : null,
      uptime,
      statusHistory,
      alerts: {
        active: alerts.filter(a => !a.acknowledged),
        recent: alerts.slice(-20),
        total: alerts.length,
      },
      circuitBreaker: circuitBreaker || { active: false },
      metricsCount: history.length,
      timestamp: Date.now(),
    };
  }

  setAlertThresholds(estate, thresholds) {
    const estateId = typeof estate === 'string' ? estate : estate.id;
    const config = { ...DEFAULT_ALERT_THRESHOLDS, ...thresholds };
    this.alertThresholds.set(estateId, config);

    analytics.track('alert_thresholds_updated', { estateId });

    return config;
  }

  getAlertThresholds(estate) {
    const estateId = typeof estate === 'string' ? estate : estate.id;
    return this.alertThresholds.get(estateId) || { ...DEFAULT_ALERT_THRESHOLDS };
  }

  getAlerts(estate) {
    const estateId = typeof estate === 'string' ? estate : estate.id;
    return this._getEstateAlerts(estateId);
  }

  acknowledgeAlert(alertId) {
    for (const [estateId, alerts] of this.alerts.entries()) {
      const alert = alerts.find(a => a.id === alertId);
      if (alert) {
        alert.acknowledged = true;
        alert.acknowledgedAt = Date.now();
        return { success: true, alert };
      }
    }
    return { success: false, reason: 'Alert not found' };
  }

  isCircuitBreakerActive(estateId) {
    const breaker = this.circuitBreakers.get(estateId);
    return breaker ? breaker.active : false;
  }

  _checkPortfolioHealth(estate) {
    const thresholds = this.getAlertThresholds(estate.id);
    const issues = [];
    let status = 'healthy';

    if (estate.portfolio) {
      const { drawdown, totalValue, initialValue } = estate.portfolio;
      const currentDrawdown = drawdown || (
        initialValue > 0 ? Math.max(0, (initialValue - totalValue) / initialValue) : 0
      );

      if (currentDrawdown > thresholds.drawdownCritical) {
        status = 'critical';
        issues.push({
          type: 'drawdown',
          level: ALERT_LEVELS.CRITICAL,
          value: currentDrawdown,
          threshold: thresholds.drawdownCritical,
          message: `Portfolio drawdown ${(currentDrawdown * 100).toFixed(1)}% exceeds critical threshold`,
        });

        if (currentDrawdown > CIRCUIT_BREAKER_CONDITIONS.MAX_DRAWDOWN) {
          this.triggerCircuitBreaker(estate, `Drawdown exceeded ${(CIRCUIT_BREAKER_CONDITIONS.MAX_DRAWDOWN * 100)}%`);
        }
      } else if (currentDrawdown > thresholds.drawdownWarning) {
        status = 'warning';
        issues.push({
          type: 'drawdown',
          level: ALERT_LEVELS.WARNING,
          value: currentDrawdown,
          threshold: thresholds.drawdownWarning,
          message: `Portfolio drawdown ${(currentDrawdown * 100).toFixed(1)}% approaching critical level`,
        });
      }
    }

    return { status, issues };
  }

  _checkContractHealth(estate) {
    const issues = [];
    let status = 'healthy';

    if (estate.contracts) {
      const failureCount = estate.contracts.recentFailures || 0;
      const threshold = this.getAlertThresholds(estate.id).contractFailureThreshold;

      if (failureCount >= CIRCUIT_BREAKER_CONDITIONS.CONSECUTIVE_FAILURES) {
        status = 'critical';
        issues.push({
          type: 'contract_failures',
          level: ALERT_LEVELS.EMERGENCY,
          value: failureCount,
          message: `${failureCount} consecutive contract failures detected`,
        });
        this.triggerCircuitBreaker(estate, `${failureCount} consecutive contract failures`);
      } else if (failureCount >= threshold) {
        status = 'warning';
        issues.push({
          type: 'contract_failures',
          level: ALERT_LEVELS.WARNING,
          value: failureCount,
          message: `${failureCount} contract failures in recent window`,
        });
      }
    }

    return { status, issues };
  }

  _checkStrategyHealth(estate) {
    const issues = [];
    let status = 'healthy';

    if (estate.strategy) {
      const { performance, lastExecutionTime } = estate.strategy;

      if (performance && performance.sharpeRatio < -0.5) {
        status = 'warning';
        issues.push({
          type: 'poor_performance',
          level: ALERT_LEVELS.WARNING,
          value: performance.sharpeRatio,
          message: `Strategy underperforming with Sharpe ratio ${performance.sharpeRatio.toFixed(2)}`,
        });
      }

      if (lastExecutionTime) {
        const staleness = Date.now() - lastExecutionTime;
        if (staleness > 24 * 60 * 60 * 1000) {
          status = status === 'critical' ? 'critical' : 'warning';
          issues.push({
            type: 'stale_execution',
            level: ALERT_LEVELS.WARNING,
            value: staleness,
            message: `Strategy execution stale for ${Math.round(staleness / 3600000)} hours`,
          });
        }
      }
    }

    return { status, issues };
  }

  _checkOracleHealth(estate) {
    const issues = [];
    let status = 'healthy';
    const thresholds = this.getAlertThresholds(estate.id);

    if (estate.oracles) {
      for (const oracle of estate.oracles) {
        const staleness = (Date.now() / 1000) - (oracle.lastUpdate || 0);

        if (staleness > thresholds.oracleStaleSeconds * 3) {
          status = 'critical';
          issues.push({
            type: 'oracle_stale',
            level: ALERT_LEVELS.CRITICAL,
            oracleId: oracle.id,
            staleness,
            message: `Oracle ${oracle.id} data stale for ${Math.round(staleness / 60)} minutes`,
          });

          if (CIRCUIT_BREAKER_CONDITIONS.ORACLE_FAILURE) {
            this.triggerCircuitBreaker(estate, `Oracle ${oracle.id} failure - stale for ${Math.round(staleness / 60)} minutes`);
          }
        } else if (staleness > thresholds.oracleStaleSeconds) {
          status = status === 'critical' ? 'critical' : 'warning';
          issues.push({
            type: 'oracle_stale',
            level: ALERT_LEVELS.WARNING,
            oracleId: oracle.id,
            staleness,
            message: `Oracle ${oracle.id} data delayed ${Math.round(staleness)} seconds`,
          });
        }
      }
    }

    return { status, issues };
  }

  _checkGasHealth(estate) {
    const issues = [];
    let status = 'healthy';
    const thresholds = this.getAlertThresholds(estate.id);

    if (estate.gasMetrics) {
      const { currentGwei, baselineGwei } = estate.gasMetrics;
      const multiplier = baselineGwei > 0 ? currentGwei / baselineGwei : 1;

      if (multiplier >= CIRCUIT_BREAKER_CONDITIONS.GAS_SPIKE_MULTIPLIER) {
        status = 'critical';
        issues.push({
          type: 'gas_spike',
          level: ALERT_LEVELS.CRITICAL,
          value: multiplier,
          currentGwei,
          baselineGwei,
          message: `Gas price ${multiplier.toFixed(1)}x above baseline (${currentGwei} gwei)`,
        });
        this.triggerCircuitBreaker(estate, `Gas spike ${multiplier.toFixed(1)}x above baseline`);
      } else if (multiplier >= thresholds.gasMultiplierWarning) {
        status = 'warning';
        issues.push({
          type: 'gas_elevated',
          level: ALERT_LEVELS.WARNING,
          value: multiplier,
          message: `Gas price elevated ${multiplier.toFixed(1)}x above baseline`,
        });
      }
    }

    return { status, issues };
  }

  _computeOverallStatus(checks, circuitBreaker) {
    if (circuitBreaker && circuitBreaker.active) return 'emergency';

    const statuses = Object.values(checks).map(c => c.status);

    if (statuses.includes('critical')) return 'critical';
    if (statuses.includes('warning')) return 'warning';
    return 'healthy';
  }

  _createAlert(estateId, alertData) {
    const alert = {
      id: `alert_${++this.alertIdCounter}_${Date.now()}`,
      estateId,
      level: alertData.level,
      title: alertData.title,
      message: alertData.message,
      source: alertData.source,
      data: alertData.data || {},
      acknowledged: false,
      createdAt: Date.now(),
    };

    const estateAlerts = this.alerts.get(estateId) || [];
    estateAlerts.push(alert);
    if (estateAlerts.length > 500) estateAlerts.shift();
    this.alerts.set(estateId, estateAlerts);

    return alert;
  }

  _getEstateAlerts(estateId) {
    return this.alerts.get(estateId) || [];
  }

  _storeMetrics(estateId, report) {
    const history = this.metricsHistory.get(estateId) || [];
    history.push({
      status: report.status,
      checks: Object.fromEntries(
        Object.entries(report.checks).map(([k, v]) => [k, v.status]),
      ),
      activeAlertCount: report.activeAlertCount,
      timestamp: report.timestamp,
    });
    if (history.length > 720) history.shift();
    this.metricsHistory.set(estateId, history);
  }

  _getAnomalySensitivity(metricName) {
    const sensitivities = {
      drawdown: 2.0,
      gasPrice: 2.5,
      slippage: 2.5,
      portfolioValue: 3.0,
      tradeVolume: 2.0,
    };
    return sensitivities[metricName] || DEFAULT_ALERT_THRESHOLDS.anomalySensitivity;
  }
}

export const healthMonitor = new HealthMonitor();
export { ALERT_LEVELS, CIRCUIT_BREAKER_CONDITIONS };
