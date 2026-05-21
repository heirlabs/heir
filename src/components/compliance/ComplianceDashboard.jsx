import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, AlertTriangle, CheckCircle, Clock, FileText,
  TrendingUp, MapPin, ChevronRight, RefreshCw, Bell
} from 'lucide-react';
import ComplianceEngine from '../../services/compliance/compliance-engine';
import RegulatoryMonitor from '../../services/compliance/regulatory-monitor';
import RegulatoryFeed from './RegulatoryFeed';

const engine = new ComplianceEngine();
const monitor = new RegulatoryMonitor();

function ScoreGauge({ score, size = 180 }) {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';
  const label = score >= 80 ? 'Compliant' : score >= 60 ? 'Needs Attention' : score >= 40 ? 'At Risk' : 'Non-Compliant';

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12"
        />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}>
        <motion.span
          style={{ fontSize: '2.5rem', fontWeight: '700', color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {score}
        </motion.span>
        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{label}</span>
      </div>
    </div>
  );
}

function CategoryBar({ label, score, weight }) {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>{label}</span>
        <span style={{ fontSize: '0.85rem', color, fontWeight: '600' }}>{score}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)' }}>
        <motion.div
          style={{ height: '100%', borderRadius: 3, background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <span style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>Weight: {Math.round(weight * 100)}%</span>
    </div>
  );
}

function ActionItem({ item, onResolve }) {
  const severityColors = { critical: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e' };
  const severityIcons = { critical: AlertTriangle, high: AlertTriangle, medium: Clock, low: CheckCircle };
  const Icon = severityIcons[item.priority <= 1 ? 'critical' : item.priority <= 2 ? 'high' : item.priority <= 3 ? 'medium' : 'low'] || Clock;
  const color = severityColors[item.priority <= 1 ? 'critical' : item.priority <= 2 ? 'high' : item.priority <= 3 ? 'medium' : 'low'] || '#eab308';

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
        padding: '0.75rem', borderRadius: '8px',
        background: 'rgba(255,255,255,0.02)', border: '1px solid var(--color-border)',
        marginBottom: '0.5rem'
      }}
    >
      <Icon size={18} color={color} style={{ flexShrink: 0, marginTop: '0.125rem' }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text)' }}>{item.title}</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{item.description}</div>
        {item.deadline && (
          <div style={{ fontSize: '0.75rem', color, marginTop: '0.25rem' }}>
            Due: {new Date(item.deadline).toLocaleDateString()}
          </div>
        )}
      </div>
      {onResolve && (
        <button
          onClick={() => onResolve(item.id)}
          style={{
            background: 'none', border: `1px solid ${color}`, borderRadius: '6px',
            color, padding: '0.25rem 0.75rem', cursor: 'pointer', fontSize: '0.75rem'
          }}
        >
          Resolve
        </button>
      )}
    </motion.div>
  );
}

export default function ComplianceDashboard({ estate, onNavigate }) {
  const [complianceResult, setComplianceResult] = useState(null);
  const [recentChanges, setRecentChanges] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const runComplianceCheck = () => {
    if (!estate) return;
    setRefreshing(true);
    const result = engine.verifyCompliance(estate);
    setComplianceResult(result);

    const jurisdictions = [estate.state, 'FEDERAL'].filter(Boolean);
    const changes = monitor.scanForChanges(jurisdictions, new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));
    setRecentChanges(monitor.prioritizeUpdates(changes));
    setRefreshing(false);
  };

  useEffect(() => {
    runComplianceCheck();
  }, [estate?.id]);

  const report = useMemo(() => {
    if (!estate) return null;
    return engine.getComplianceReport(estate);
  }, [estate, complianceResult]);

  const actionItems = useMemo(() => {
    if (!report) return [];
    return report.actionItems || [];
  }, [report]);

  const categoryBreakdown = useMemo(() => {
    if (!report) return [];
    return report.categoryBreakdown || [];
  }, [report]);

  const styles = {
    container: { maxWidth: '1200px', margin: '0 auto', padding: '1.5rem' },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      marginBottom: '1.5rem'
    },
    title: {
      fontSize: '1.5rem', fontWeight: '700', color: 'var(--color-text)',
      display: 'flex', alignItems: 'center', gap: '0.75rem'
    },
    refreshBtn: {
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      background: 'rgba(207, 181, 59, 0.1)', border: '1px solid rgba(207, 181, 59, 0.3)',
      borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer',
      color: '#cfb53b', fontSize: '0.85rem'
    },
    grid: { display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem' },
    card: {
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '16px', padding: '1.5rem'
    },
    tabs: { display: 'flex', gap: '0.25rem', marginBottom: '1.5rem' },
    tab: (active) => ({
      padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer',
      background: active ? 'rgba(207, 181, 59, 0.15)' : 'transparent',
      color: active ? '#cfb53b' : 'var(--color-text-muted)',
      border: 'none', fontSize: '0.85rem', fontWeight: active ? '600' : '400'
    }),
    statRow: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '0.75rem 0', borderBottom: '1px solid var(--color-border)'
    },
    statLabel: { fontSize: '0.85rem', color: 'var(--color-text-muted)' },
    statValue: { fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-text)' },
    sectionTitle: {
      fontSize: '1.1rem', fontWeight: '600', color: 'var(--color-text)',
      marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
    },
    emptyState: {
      textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)',
      fontSize: '0.9rem'
    }
  };

  if (!estate) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.card, ...styles.emptyState }}>
          <Shield size={48} color="var(--color-text-subtle)" style={{ margin: '0 auto 1rem' }} />
          <p>Select an estate to view compliance status.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <Shield size={28} color="#cfb53b" />
          Compliance Dashboard
        </h1>
        <button style={styles.refreshBtn} onClick={runComplianceCheck} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Checking...' : 'Run Check'}
        </button>
      </div>

      <div style={styles.tabs}>
        {['overview', 'regulatory', 'actions'].map(tab => (
          <button key={tab} style={styles.tab(activeTab === tab)} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div style={styles.grid}>
              <div>
                <div style={styles.card}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                    <ScoreGauge score={complianceResult?.score || 0} />
                  </div>

                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Status</span>
                    <span style={styles.statValue}>{complianceResult?.overallStatus?.replace(/_/g, ' ') || 'N/A'}</span>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Issues</span>
                    <span style={{ ...styles.statValue, color: (complianceResult?.issues?.length || 0) > 0 ? '#ef4444' : '#22c55e' }}>
                      {complianceResult?.issues?.length || 0}
                    </span>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Warnings</span>
                    <span style={{ ...styles.statValue, color: (complianceResult?.warnings?.length || 0) > 0 ? '#eab308' : '#22c55e' }}>
                      {complianceResult?.warnings?.length || 0}
                    </span>
                  </div>
                  <div style={{ ...styles.statRow, borderBottom: 'none' }}>
                    <span style={styles.statLabel}>Passed</span>
                    <span style={{ ...styles.statValue, color: '#22c55e' }}>
                      {complianceResult?.passed?.length || 0}
                    </span>
                  </div>
                </div>

                <div style={{ ...styles.card, marginTop: '1rem' }}>
                  <h3 style={styles.sectionTitle}>
                    <MapPin size={18} color="#cfb53b" />
                    Jurisdiction
                  </h3>
                  <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
                    {estate.state || estate.jurisdiction || 'Not specified'}
                  </div>
                  {report?.nextReviewDate && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                      Next review: {new Date(report.nextReviewDate).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div style={styles.card}>
                  <h3 style={styles.sectionTitle}>
                    <TrendingUp size={18} color="#cfb53b" />
                    Category Breakdown
                  </h3>
                  {categoryBreakdown.map(cat => (
                    <CategoryBar
                      key={cat.category}
                      label={cat.label}
                      score={cat.score}
                      weight={cat.weight}
                    />
                  ))}
                </div>

                {actionItems.length > 0 && (
                  <div style={{ ...styles.card, marginTop: '1rem' }}>
                    <h3 style={styles.sectionTitle}>
                      <AlertTriangle size={18} color="#f97316" />
                      Priority Actions ({actionItems.length})
                    </h3>
                    {actionItems.slice(0, 5).map(item => (
                      <ActionItem key={item.id} item={item} />
                    ))}
                    {actionItems.length > 5 && (
                      <button
                        style={{ ...styles.refreshBtn, marginTop: '0.75rem', width: '100%', justifyContent: 'center' }}
                        onClick={() => setActiveTab('actions')}
                      >
                        View All {actionItems.length} Actions <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'regulatory' && (
          <motion.div
            key="regulatory"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <RegulatoryFeed changes={recentChanges} estate={estate} />
          </motion.div>
        )}

        {activeTab === 'actions' && (
          <motion.div
            key="actions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div style={styles.card}>
              <h3 style={styles.sectionTitle}>
                <FileText size={18} color="#cfb53b" />
                All Action Items ({actionItems.length})
              </h3>
              {actionItems.length > 0 ? (
                actionItems.map(item => (
                  <ActionItem key={item.id} item={item} />
                ))
              ) : (
                <div style={styles.emptyState}>
                  <CheckCircle size={32} color="#22c55e" style={{ margin: '0 auto 0.5rem' }} />
                  <p>No action items. Your estate is fully compliant.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
