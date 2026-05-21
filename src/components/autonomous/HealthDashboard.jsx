import React, { useState, useEffect, useCallback } from 'react';
import { Heart, AlertTriangle, CheckCircle, XCircle, Shield, Bell, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';

const LEVEL_CONFIG = {
  info: { color: '#00D2FF', bg: '#00D2FF20', icon: CheckCircle },
  warning: { color: '#FFB800', bg: '#FFB80020', icon: AlertTriangle },
  critical: { color: '#FF6B35', bg: '#FF6B3520', icon: XCircle },
  emergency: { color: '#FF4444', bg: '#FF444420', icon: XCircle },
};

const STATUS_CONFIG = {
  healthy: { color: '#14F195', bg: '#14F19520', label: 'Healthy' },
  warning: { color: '#FFB800', bg: '#FFB80020', label: 'Warning' },
  critical: { color: '#FF4444', bg: '#FF444420', label: 'Critical' },
  emergency: { color: '#FF4444', bg: '#FF444420', label: 'Emergency' },
};

function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function Sparkline({ data, color }) {
  if (!data || data.length < 2) return null;
  const chartData = data.map((v, i) => ({ value: v, index: i }));

  return (
    <div style={{ width: '80px', height: '30px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={1.5} dot={false} />
          <Tooltip
            contentStyle={{
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              borderRadius: '6px', padding: '4px 8px', fontSize: '0.75rem',
            }}
            formatter={v => [v.toFixed(2)]}
            labelFormatter={() => ''}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function HealthDashboard({
  estateId,
  healthMonitor,
  onTriggerCircuitBreaker,
  onResetCircuitBreaker,
}) {
  const [healthReport, setHealthReport] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [anomalyResult, setAnomalyResult] = useState(null);
  const [expandedCheck, setExpandedCheck] = useState(null);
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  const loadData = useCallback(() => {
    const estate = {
      id: estateId,
      portfolio: { totalValue: 100000, initialValue: 95000, drawdown: 0.05 },
      contracts: { recentFailures: 0 },
      strategy: { lastExecutionTime: Date.now() - 3600000 },
      oracles: [],
      gasMetrics: { currentGwei: 35, baselineGwei: 30 },
    };

    const health = healthMonitor.checkHealth(estate);
    setHealthReport(health);

    const estateAlerts = healthMonitor.getAlerts(estateId);
    setAlerts(estateAlerts);

    const sampleMetrics = {
      portfolioValue: Array.from({ length: 20 }, (_, i) => 100000 + (Math.random() - 0.3) * 5000 * (i + 1)),
      gasPrice: Array.from({ length: 20 }, () => 25 + Math.random() * 30),
      slippage: Array.from({ length: 20 }, () => 0.001 + Math.random() * 0.005),
    };
    const anomalies = healthMonitor.detectAnomalies(sampleMetrics);
    setAnomalyResult(anomalies);
  }, [estateId, healthMonitor]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleAcknowledge = (alertId) => {
    healthMonitor.acknowledgeAlert(alertId);
    setAlerts(healthMonitor.getAlerts(estateId));
  };

  const handleCircuitBreaker = () => {
    healthMonitor.triggerCircuitBreaker(estateId, 'Manual emergency stop');
    loadData();
    onTriggerCircuitBreaker?.();
  };

  const handleResetBreaker = () => {
    healthMonitor.resetCircuitBreaker(estateId);
    loadData();
    onResetCircuitBreaker?.();
  };

  const overallStatus = healthReport?.status || 'healthy';
  const statusCfg = STATUS_CONFIG[overallStatus];
  const circuitBreakerActive = healthReport?.circuitBreaker?.active;
  const activeAlerts = alerts.filter(a => !a.acknowledged);
  const visibleAlerts = showAllAlerts ? alerts.slice(-20) : activeAlerts.slice(-5);

  const checkEntries = healthReport?.checks
    ? Object.entries(healthReport.checks)
    : [];

  const metricCards = [
    {
      label: 'Portfolio Health',
      status: healthReport?.checks?.portfolio?.status || 'healthy',
      sparkData: Array.from({ length: 12 }, () => 90 + Math.random() * 10),
      color: '#14F195',
    },
    {
      label: 'Gas Efficiency',
      status: healthReport?.checks?.gas?.status || 'healthy',
      sparkData: Array.from({ length: 12 }, () => 25 + Math.random() * 30),
      color: '#00D2FF',
    },
    {
      label: 'Contract Ops',
      status: healthReport?.checks?.contracts?.status || 'healthy',
      sparkData: Array.from({ length: 12 }, () => 95 + Math.random() * 5),
      color: '#9945FF',
    },
    {
      label: 'Strategy Perf',
      status: healthReport?.checks?.strategies?.status || 'healthy',
      sparkData: Array.from({ length: 12 }, () => 50 + Math.random() * 50),
      color: '#FFB800',
    },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: statusCfg.bg }}>
            <Heart size={22} style={{ color: statusCfg.color }} />
          </div>
          <div>
            <h2 style={styles.title}>Health Monitor</h2>
            <p style={styles.subtitle}>System health and safety monitoring</p>
          </div>
        </div>
        <div style={styles.headerRight}>
          <div style={{
            ...styles.statusBadge,
            background: statusCfg.bg, color: statusCfg.color,
          }}>
            {statusCfg.label}
          </div>
          <button onClick={loadData} style={styles.refreshBtn}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div style={styles.metricsGrid}>
        {metricCards.map((card, i) => {
          const cardStatus = STATUS_CONFIG[card.status] || STATUS_CONFIG.healthy;
          return (
            <div key={i} style={styles.metricCard}>
              <div style={styles.metricTop}>
                <span style={styles.metricLabel}>{card.label}</span>
                <span style={{
                  ...styles.metricStatus,
                  background: cardStatus.bg,
                  color: cardStatus.color,
                }}>{cardStatus.label}</span>
              </div>
              <Sparkline data={card.sparkData} color={card.color} />
            </div>
          );
        })}
      </div>

      <div style={styles.circuitSection}>
        <div style={styles.circuitHeader}>
          <Shield size={18} style={{ color: circuitBreakerActive ? '#FF4444' : '#14F195' }} />
          <span style={styles.circuitLabel}>Circuit Breaker</span>
          <span style={{
            ...styles.circuitStatus,
            background: circuitBreakerActive ? '#FF444420' : '#14F19520',
            color: circuitBreakerActive ? '#FF4444' : '#14F195',
          }}>
            {circuitBreakerActive ? 'ACTIVE - Automation Paused' : 'Normal Operation'}
          </span>
        </div>
        <div style={styles.circuitActions}>
          {circuitBreakerActive ? (
            <button onClick={handleResetBreaker} style={styles.resetBtn}>
              <CheckCircle size={16} /> Reset Circuit Breaker
            </button>
          ) : (
            <button onClick={handleCircuitBreaker} style={styles.emergencyBtn}>
              <XCircle size={16} /> Emergency Stop
            </button>
          )}
        </div>
        {circuitBreakerActive && healthReport?.circuitBreaker?.reason && (
          <div style={styles.circuitReason}>
            Reason: {healthReport.circuitBreaker.reason}
          </div>
        )}
      </div>

      <div style={styles.checksSection}>
        <h3 style={styles.sectionTitle}>Health Checks</h3>
        <div style={styles.checksList}>
          {checkEntries.map(([checkName, check]) => {
            const checkStatus = STATUS_CONFIG[check.status] || STATUS_CONFIG.healthy;
            const isExpanded = expandedCheck === checkName;

            return (
              <div key={checkName} style={styles.checkItem}>
                <button
                  onClick={() => setExpandedCheck(isExpanded ? null : checkName)}
                  style={styles.checkButton}
                >
                  <div style={{ ...styles.checkDot, background: checkStatus.color }} />
                  <span style={styles.checkName}>{checkName.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <span style={{
                    ...styles.checkBadge,
                    background: checkStatus.bg,
                    color: checkStatus.color,
                  }}>{checkStatus.label}</span>
                  {check.issues?.length > 0 && (
                    <span style={styles.issueCount}>{check.issues.length} issues</span>
                  )}
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {isExpanded && check.issues?.length > 0 && (
                  <div style={styles.issuesList}>
                    {check.issues.map((issue, i) => {
                      const IssueLevelConfig = LEVEL_CONFIG[issue.level] || LEVEL_CONFIG.info;
                      const IssueIcon = IssueLevelConfig.icon;
                      return (
                        <div key={i} style={{
                          ...styles.issueItem,
                          borderLeftColor: IssueLevelConfig.color,
                        }}>
                          <IssueIcon size={14} style={{ color: IssueLevelConfig.color, flexShrink: 0 }} />
                          <span style={styles.issueMessage}>{issue.message}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={styles.alertsSection}>
        <div style={styles.alertsHeader}>
          <h3 style={styles.sectionTitle}>
            <Bell size={16} style={{ color: 'var(--color-text-muted)' }} />
            Alerts
            {activeAlerts.length > 0 && (
              <span style={styles.alertCount}>{activeAlerts.length}</span>
            )}
          </h3>
          <button
            onClick={() => setShowAllAlerts(!showAllAlerts)}
            style={styles.toggleAlerts}
          >
            {showAllAlerts ? 'Active Only' : 'Show All'}
          </button>
        </div>

        {visibleAlerts.length === 0 ? (
          <div style={styles.noAlerts}>
            <CheckCircle size={20} style={{ color: '#14F195' }} />
            <span>No active alerts</span>
          </div>
        ) : (
          <div style={styles.alertsList}>
            {visibleAlerts.map((alert) => {
              const levelCfg = LEVEL_CONFIG[alert.level] || LEVEL_CONFIG.info;
              const AlertIcon = levelCfg.icon;

              return (
                <div key={alert.id} style={{
                  ...styles.alertItem,
                  borderLeftColor: levelCfg.color,
                  opacity: alert.acknowledged ? 0.5 : 1,
                }}>
                  <AlertIcon size={16} style={{ color: levelCfg.color, flexShrink: 0 }} />
                  <div style={styles.alertContent}>
                    <div style={styles.alertTitle}>{alert.title}</div>
                    <div style={styles.alertMessage}>{alert.message}</div>
                    <div style={styles.alertMeta}>
                      <span style={{
                        ...styles.levelTag,
                        background: levelCfg.bg,
                        color: levelCfg.color,
                      }}>{alert.level}</span>
                      <span style={styles.alertTime}>{formatTimeAgo(alert.createdAt)}</span>
                    </div>
                  </div>
                  {!alert.acknowledged && (
                    <button
                      onClick={() => handleAcknowledge(alert.id)}
                      style={styles.ackBtn}
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {anomalyResult && anomalyResult.hasAnomalies && (
        <div style={styles.anomalySection}>
          <h3 style={styles.sectionTitle}>
            <AlertTriangle size={16} style={{ color: '#FFB800' }} />
            Anomaly Detection
          </h3>
          <div style={styles.anomalyList}>
            {anomalyResult.anomalies.map((anomaly, i) => (
              <div key={i} style={{
                ...styles.anomalyItem,
                background: anomaly.severity === 'critical' ? '#FF444410' : '#FFB80010',
              }}>
                <div style={styles.anomalyMetric}>{anomaly.metric}</div>
                <div style={styles.anomalyDetails}>
                  <span>Value: {anomaly.value.toFixed(4)}</span>
                  <span>Mean: {anomaly.mean.toFixed(4)}</span>
                  <span>Z-Score: {anomaly.zScore.toFixed(2)}</span>
                  <span style={{
                    color: anomaly.direction === 'above' ? '#FF4444' : '#14F195',
                  }}>{anomaly.direction} normal range</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
    overflow: 'hidden',
  },
  header: {
    padding: '1.5rem', borderBottom: '1px solid var(--color-border)',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  iconBox: {
    width: '44px', height: '44px', borderRadius: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  statusBadge: {
    padding: '0.35rem 0.75rem', borderRadius: '8px',
    fontSize: '0.8rem', fontWeight: 600,
  },
  refreshBtn: {
    background: 'none', border: '1px solid var(--color-border)',
    borderRadius: '8px', padding: '0.5rem', cursor: 'pointer',
    color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center',
  },
  metricsGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1px', background: 'var(--color-border)',
  },
  metricCard: {
    padding: '1.25rem', background: 'var(--color-surface)',
  },
  metricTop: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '0.75rem',
  },
  metricLabel: { fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' },
  metricStatus: {
    padding: '0.15rem 0.5rem', borderRadius: '4px',
    fontSize: '0.65rem', fontWeight: 600,
  },
  circuitSection: {
    padding: '1.25rem 1.5rem', borderTop: '1px solid var(--color-border)',
    borderBottom: '1px solid var(--color-border)',
  },
  circuitHeader: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  circuitLabel: { fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' },
  circuitStatus: {
    marginLeft: 'auto', padding: '0.3rem 0.75rem', borderRadius: '6px',
    fontSize: '0.8rem', fontWeight: 600,
  },
  circuitActions: { marginTop: '0.75rem', display: 'flex', gap: '0.5rem' },
  emergencyBtn: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.625rem 1.25rem', border: '1px solid #FF444440',
    borderRadius: '8px', background: '#FF444415', color: '#FF4444',
    fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
  },
  resetBtn: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.625rem 1.25rem', border: '1px solid #14F19540',
    borderRadius: '8px', background: '#14F19515', color: '#14F195',
    fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
  },
  circuitReason: {
    marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: '#FF444410',
    borderRadius: '6px', fontSize: '0.8rem', color: '#FF4444',
  },
  checksSection: { padding: '1.5rem' },
  sectionTitle: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '1rem', fontWeight: 600,
  },
  checksList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  checkItem: {
    border: '1px solid var(--color-border)', borderRadius: '8px', overflow: 'hidden',
  },
  checkButton: {
    width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
    padding: '0.875rem 1rem', background: 'transparent', border: 'none',
    cursor: 'pointer', color: 'var(--color-text-muted)', textAlign: 'left',
  },
  checkDot: { width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0 },
  checkName: {
    flex: 1, fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-text)',
    textTransform: 'capitalize',
  },
  checkBadge: {
    padding: '0.15rem 0.5rem', borderRadius: '4px',
    fontSize: '0.7rem', fontWeight: 600,
  },
  issueCount: { fontSize: '0.75rem', color: 'var(--color-text-muted)' },
  issuesList: { padding: '0 1rem 0.875rem' },
  issueItem: {
    display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
    padding: '0.5rem 0.75rem', borderLeft: '2px solid',
    marginBottom: '0.35rem', fontSize: '0.8rem',
  },
  issueMessage: { color: 'var(--color-text)', lineHeight: 1.4 },
  alertsSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  alertsHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  alertCount: {
    padding: '0.1rem 0.5rem', borderRadius: '10px',
    background: '#FF444420', color: '#FF4444', fontSize: '0.75rem', fontWeight: 600,
  },
  toggleAlerts: {
    background: 'none', border: '1px solid var(--color-border)',
    borderRadius: '6px', padding: '0.35rem 0.75rem', cursor: 'pointer',
    color: 'var(--color-text-muted)', fontSize: '0.8rem',
  },
  noAlerts: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    justifyContent: 'center', padding: '1.5rem',
    color: '#14F195', fontSize: '0.9rem',
  },
  alertsList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  alertItem: {
    display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
    padding: '0.875rem', borderLeft: '3px solid',
    background: 'var(--color-bg)', borderRadius: '0 8px 8px 0',
  },
  alertContent: { flex: 1 },
  alertTitle: { fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' },
  alertMessage: { fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' },
  alertMeta: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem' },
  levelTag: {
    padding: '0.1rem 0.4rem', borderRadius: '3px',
    fontSize: '0.65rem', fontWeight: 600, textTransform: 'uppercase',
  },
  alertTime: { fontSize: '0.7rem', color: 'var(--color-text-subtle)' },
  ackBtn: {
    padding: '0.3rem 0.6rem', border: '1px solid var(--color-border)',
    borderRadius: '6px', background: 'transparent', color: 'var(--color-text-muted)',
    fontSize: '0.75rem', cursor: 'pointer', whiteSpace: 'nowrap',
  },
  anomalySection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  anomalyList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  anomalyItem: {
    padding: '0.875rem', borderRadius: '8px',
  },
  anomalyMetric: {
    fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-text)',
    marginBottom: '0.35rem', textTransform: 'capitalize',
  },
  anomalyDetails: {
    display: 'flex', gap: '1rem', fontSize: '0.8rem',
    color: 'var(--color-text-muted)', flexWrap: 'wrap',
  },
};
