import React, { useState, useEffect, useCallback } from 'react';
import { Activity, Shield, TrendingUp, Clock, RefreshCw, AlertTriangle, CheckCircle, XCircle, Pause, Play } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { API } from '../../config.js';

const STATUS_CONFIG = {
  active: { color: '#14F195', bg: '#14F19520', icon: Play, label: 'Active' },
  paused: { color: '#FFB800', bg: '#FFB80020', icon: Pause, label: 'Paused' },
  emergency: { color: '#FF4444', bg: '#FF444420', icon: XCircle, label: 'Emergency Stop' },
  healthy: { color: '#14F195', bg: '#14F19520', icon: CheckCircle, label: 'Healthy' },
  warning: { color: '#FFB800', bg: '#FFB80020', icon: AlertTriangle, label: 'Warning' },
  critical: { color: '#FF4444', bg: '#FF444420', icon: XCircle, label: 'Critical' },
};

function formatTimestamp(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function AutonomousDashboard({
  estateId,
  strategyEngine,
  healthMonitor,
  autoRebalancer,
  onNavigate,
}) {
  const [status, setStatus] = useState(null);
  const [healthReport, setHealthReport] = useState(null);
  const [performanceData, setPerformanceData] = useState([]);
  const [recentActions, setRecentActions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);

    const activeStrategy = strategyEngine.getActiveStrategy(estateId);
    const perfHistory = strategyEngine.getPerformanceHistory(estateId);

    const estate = {
      id: estateId,
      portfolio: activeStrategy?.portfolio,
      strategy: activeStrategy,
      contracts: { recentFailures: 0 },
    };
    const health = healthMonitor.checkHealth(estate);
    const rebalanceHistory = autoRebalancer.getRebalanceHistory(estateId);
    const strategyHistory = strategyEngine.getStrategyHistory(estateId);

    setStatus({
      strategy: activeStrategy,
      isActive: activeStrategy?.status === 'active',
      isPaused: activeStrategy?.status === 'paused',
      isEmergency: healthMonitor.isCircuitBreakerActive(estateId),
    });

    setHealthReport(health);

    const chartData = perfHistory.slice(-30).map((p, i) => ({
      name: `Day ${i + 1}`,
      return: parseFloat((p.portfolioReturn * 100).toFixed(2)),
      alpha: parseFloat((p.alpha * 100).toFixed(2)),
      timestamp: p.timestamp,
    }));
    setPerformanceData(chartData);

    const actions = [
      ...strategyHistory.slice(-5).map(h => ({
        type: 'strategy',
        action: h.action,
        detail: h.strategyId,
        timestamp: h.timestamp,
      })),
      ...rebalanceHistory.slice(-5).map(r => ({
        type: 'rebalance',
        action: 'executed',
        detail: `${r.trades?.length || 0} trades`,
        timestamp: r.executedAt,
      })),
    ].sort((a, b) => b.timestamp - a.timestamp).slice(0, 10);

    setRecentActions(actions);
    setLoading(false);
  }, [estateId, strategyEngine, healthMonitor, autoRebalancer]);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, [loadDashboardData]);

  const systemStatus = status?.isEmergency
    ? 'emergency'
    : status?.isPaused
      ? 'paused'
      : status?.isActive
        ? 'active'
        : 'paused';

  const statusCfg = STATUS_CONFIG[systemStatus];
  const healthStatus = healthReport?.status || 'healthy';
  const healthCfg = STATUS_CONFIG[healthStatus] || STATUS_CONFIG.healthy;
  const HealthIcon = healthCfg.icon;
  const StatusIcon = statusCfg.icon;

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <RefreshCw size={24} style={{ color: 'var(--color-text-subtle)', animation: 'spin 1s linear infinite' }} />
        <span style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Loading autonomous systems...</span>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: statusCfg.bg }}>
            <Activity size={22} style={{ color: statusCfg.color }} />
          </div>
          <div>
            <h2 style={styles.title}>Autonomous Estate Management</h2>
            <p style={styles.subtitle}>Real-time monitoring and automation control</p>
          </div>
        </div>
        <div style={styles.headerRight}>
          <div style={{ ...styles.statusBadge, background: statusCfg.bg, color: statusCfg.color }}>
            <StatusIcon size={14} />
            {statusCfg.label}
          </div>
          <button onClick={loadDashboardData} style={styles.refreshBtn}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div style={styles.metricsGrid}>
        <div style={styles.metricCard} onClick={() => onNavigate?.('strategy')}>
          <div style={styles.metricHeader}>
            <TrendingUp size={18} style={{ color: '#9945FF' }} />
            <span style={styles.metricLabel}>Strategy</span>
          </div>
          <div style={styles.metricValue}>
            {status?.strategy?.strategy?.name || 'None'}
          </div>
          <div style={styles.metricDetail}>
            {status?.strategy?.confidence
              ? `${(status.strategy.confidence * 100).toFixed(0)}% confidence`
              : 'No active strategy'}
          </div>
        </div>

        <div style={styles.metricCard} onClick={() => onNavigate?.('health')}>
          <div style={styles.metricHeader}>
            <HealthIcon size={18} style={{ color: healthCfg.color }} />
            <span style={styles.metricLabel}>Health</span>
          </div>
          <div style={{ ...styles.metricValue, color: healthCfg.color }}>
            {healthCfg.label}
          </div>
          <div style={styles.metricDetail}>
            {healthReport?.activeAlertCount || 0} active alerts
          </div>
        </div>

        <div style={styles.metricCard} onClick={() => onNavigate?.('rebalance')}>
          <div style={styles.metricHeader}>
            <RefreshCw size={18} style={{ color: '#00D2FF' }} />
            <span style={styles.metricLabel}>Rebalancing</span>
          </div>
          <div style={styles.metricValue}>
            {autoRebalancer.getRebalanceHistory(estateId).length}
          </div>
          <div style={styles.metricDetail}>total rebalances</div>
        </div>

        <div style={styles.metricCard} onClick={() => onNavigate?.('allocation')}>
          <div style={styles.metricHeader}>
            <Shield size={18} style={{ color: '#FFB800' }} />
            <span style={styles.metricLabel}>Allocations</span>
          </div>
          <div style={styles.metricValue}>
            {status?.strategy?.strategy?.allocations
              ? Object.keys(status.strategy.strategy.allocations).length
              : 0}
          </div>
          <div style={styles.metricDetail}>asset categories</div>
        </div>
      </div>

      {performanceData.length > 0 && (
        <div style={styles.chartSection}>
          <h3 style={styles.sectionTitle}>Strategy Performance</h3>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                />
                <YAxis
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tickFormatter={v => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                  formatter={(value) => [`${value}%`]}
                />
                <Line
                  type="monotone"
                  dataKey="return"
                  stroke="#9945FF"
                  strokeWidth={2}
                  dot={false}
                  name="Return"
                />
                <Line
                  type="monotone"
                  dataKey="alpha"
                  stroke="#14F195"
                  strokeWidth={2}
                  dot={false}
                  name="Alpha"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div style={styles.actionsSection}>
        <h3 style={styles.sectionTitle}>
          <Clock size={16} style={{ color: 'var(--color-text-muted)' }} />
          Recent Actions
        </h3>
        {recentActions.length === 0 ? (
          <p style={styles.emptyText}>No recent actions</p>
        ) : (
          <div style={styles.actionsList}>
            {recentActions.map((action, i) => (
              <div key={i} style={styles.actionItem}>
                <div style={styles.actionDot(action.type)} />
                <div style={styles.actionContent}>
                  <span style={styles.actionType}>{action.type}</span>
                  <span style={styles.actionDetail}>{action.action}: {action.detail}</span>
                </div>
                <span style={styles.actionTime}>{formatTimeAgo(action.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {healthReport && healthReport.status !== 'healthy' && (
        <div style={styles.alertBanner(healthReport.status)}>
          <AlertTriangle size={18} />
          <span>
            {healthReport.status === 'critical'
              ? 'Critical issues detected - review health dashboard'
              : 'Warnings detected - monitor system closely'}
          </span>
          <button style={styles.alertAction} onClick={() => onNavigate?.('health')}>
            View Details
          </button>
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
  loadingContainer: {
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
  },
  header: {
    padding: '1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  iconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  statusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.35rem 0.75rem',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: 600,
  },
  refreshBtn: {
    background: 'none',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem',
    cursor: 'pointer',
    color: 'var(--color-text-muted)',
    display: 'flex',
    alignItems: 'center',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1px',
    background: 'var(--color-border)',
  },
  metricCard: {
    padding: '1.25rem',
    background: 'var(--color-surface)',
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  metricHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  metricLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  metricValue: {
    color: 'var(--color-text)',
    fontSize: '1.4rem',
    fontWeight: 700,
    marginBottom: '0.25rem',
  },
  metricDetail: {
    color: 'var(--color-text-subtle)',
    fontSize: '0.75rem',
  },
  chartSection: {
    padding: '1.5rem',
    borderTop: '1px solid var(--color-border)',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    margin: '0 0 1rem',
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600,
  },
  actionsSection: {
    padding: '1.5rem',
    borderTop: '1px solid var(--color-border)',
  },
  emptyText: {
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    textAlign: 'center',
    padding: '1rem',
  },
  actionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  actionItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.625rem 0.75rem',
    background: 'var(--color-bg)',
    borderRadius: '8px',
  },
  actionDot: (type) => ({
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flexShrink: 0,
    background: type === 'strategy' ? '#9945FF' : type === 'rebalance' ? '#00D2FF' : '#FFB800',
  }),
  actionContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  actionType: {
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    color: 'var(--color-text-muted)',
    letterSpacing: '0.05em',
  },
  actionDetail: {
    fontSize: '0.85rem',
    color: 'var(--color-text)',
  },
  actionTime: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)',
    whiteSpace: 'nowrap',
  },
  alertBanner: (status) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 1.5rem',
    borderTop: '1px solid var(--color-border)',
    background: status === 'critical' ? '#FF444410' : '#FFB80010',
    color: status === 'critical' ? '#FF4444' : '#FFB800',
    fontSize: '0.9rem',
  }),
  alertAction: {
    marginLeft: 'auto',
    background: 'none',
    border: '1px solid currentColor',
    borderRadius: '6px',
    padding: '0.35rem 0.75rem',
    color: 'inherit',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
};
