import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, ArrowRight, Clock, AlertTriangle, CheckCircle, BarChart } from 'lucide-react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const SEVERITY_COLORS = {
  low: '#00D2FF',
  medium: '#FFB800',
  high: '#FF6B35',
  critical: '#FF4444',
};

function formatPct(v) {
  return `${(v * 100).toFixed(1)}%`;
}

function formatUSD(v) {
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

export default function RebalanceMonitor({
  estateId,
  autoRebalancer,
  portfolio,
  strategy,
  onExecuteRebalance,
}) {
  const [triggerCheck, setTriggerCheck] = useState(null);
  const [costEstimate, setCostEstimate] = useState(null);
  const [history, setHistory] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [thresholds, setThresholds] = useState(null);

  const loadData = useCallback(() => {
    const hist = autoRebalancer.getRebalanceHistory(estateId);
    setHistory(hist);

    const config = autoRebalancer.getThresholds(estateId);
    setThresholds(config);

    if (portfolio && config) {
      const check = autoRebalancer.checkRebalanceTriggers(portfolio, config);
      setTriggerCheck(check);
    }
  }, [estateId, autoRebalancer, portfolio]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCheckTriggers = () => {
    if (!portfolio) return;
    const config = autoRebalancer.getThresholds(estateId);
    const check = autoRebalancer.checkRebalanceTriggers(portfolio, config);
    setTriggerCheck(check);

    if (check.needsRebalance && strategy) {
      const { weights } = autoRebalancer.calculateOptimalWeights(portfolio, strategy);
      const estimate = autoRebalancer.estimateRebalanceCost(portfolio, weights);
      setCostEstimate(estimate);
    }
  };

  const handleExecute = () => {
    if (!portfolio || !strategy) return;
    const { weights } = autoRebalancer.calculateOptimalWeights(portfolio, strategy);
    const result = autoRebalancer.executeRebalance(portfolio, weights);
    setHistory(prev => [...prev, result]);
    setTriggerCheck(null);
    setCostEstimate(null);
    setShowPreview(false);
    onExecuteRebalance?.(result);
  };

  const currentAllocations = portfolio?.targetAllocations || {};
  const actualAllocations = portfolio?.assets?.reduce((acc, a) => {
    const cat = a.category || 'blueChip';
    acc[cat] = (acc[cat] || 0) + (a.value / (portfolio.totalValue || 1));
    return acc;
  }, {}) || {};

  const allocationChartData = Object.keys({ ...currentAllocations, ...actualAllocations }).map(key => ({
    name: key.replace(/([A-Z])/g, ' $1').trim(),
    target: (currentAllocations[key] || 0) * 100,
    actual: (actualAllocations[key] || 0) * 100,
  }));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: '#00D2FF20' }}>
            <RefreshCw size={22} style={{ color: '#00D2FF' }} />
          </div>
          <div>
            <h2 style={styles.title}>Rebalance Monitor</h2>
            <p style={styles.subtitle}>Portfolio allocation tracking and rebalancing</p>
          </div>
        </div>
        <button onClick={handleCheckTriggers} style={styles.checkBtn}>
          <RefreshCw size={16} /> Check Triggers
        </button>
      </div>

      {allocationChartData.length > 0 && (
        <div style={styles.chartSection}>
          <h3 style={styles.sectionTitle}>Current vs Target Allocation</h3>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={allocationChartData} layout="vertical" barGap={2}>
                <XAxis type="number" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  tickFormatter={v => `${v}%`} domain={[0, 100]}
                  axisLine={{ stroke: 'var(--color-border)' }} />
                <YAxis type="category" dataKey="name" width={80}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--color-border)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)', border: '1px solid var(--color-border)',
                    borderRadius: '8px', color: 'var(--color-text)',
                  }}
                  formatter={(v) => [`${v.toFixed(1)}%`]}
                />
                <Bar dataKey="target" fill="#00D2FF40" radius={[0, 4, 4, 0]} name="Target" barSize={14} />
                <Bar dataKey="actual" fill="#00D2FF" radius={[0, 4, 4, 0]} name="Actual" barSize={14} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendDot, background: '#00D2FF40' }} /> Target
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendDot, background: '#00D2FF' }} /> Actual
            </div>
          </div>
        </div>
      )}

      {triggerCheck && (
        <div style={styles.triggersSection}>
          <h3 style={styles.sectionTitle}>
            {triggerCheck.needsRebalance ? (
              <><AlertTriangle size={16} style={{ color: SEVERITY_COLORS[triggerCheck.severity] }} /> Rebalance Needed</>
            ) : (
              <><CheckCircle size={16} style={{ color: '#14F195' }} /> Allocation Within Bounds</>
            )}
          </h3>

          {triggerCheck.triggers.length > 0 && (
            <div style={styles.triggersList}>
              {triggerCheck.triggers.map((trigger, i) => (
                <div key={i} style={{
                  ...styles.triggerItem,
                  borderLeftColor: SEVERITY_COLORS[trigger.severity],
                }}>
                  <div style={styles.triggerHeader}>
                    <span style={{
                      ...styles.triggerType,
                      color: SEVERITY_COLORS[trigger.severity],
                    }}>{trigger.type.replace('_', ' ')}</span>
                    <span style={{
                      ...styles.severityBadge,
                      background: `${SEVERITY_COLORS[trigger.severity]}20`,
                      color: SEVERITY_COLORS[trigger.severity],
                    }}>{trigger.severity}</span>
                  </div>
                  {trigger.type === 'threshold' && (
                    <div style={styles.triggerDetail}>
                      <span>{trigger.asset}: {formatPct(trigger.currentWeight)} <ArrowRight size={12} style={{ verticalAlign: 'middle' }} /> {formatPct(trigger.targetWeight)}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>Drift: {formatPct(trigger.drift)}</span>
                    </div>
                  )}
                  {trigger.type === 'time_based' && (
                    <div style={styles.triggerDetail}>
                      Last rebalance: {Math.floor(trigger.timeSinceLastMs / 3600000)}h ago
                    </div>
                  )}
                  {trigger.type === 'event_based' && (
                    <div style={styles.triggerDetail}>
                      {trigger.event}: {typeof trigger.value === 'number' ? formatPct(trigger.value) : trigger.value}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {triggerCheck.needsRebalance && costEstimate && (
            <div style={styles.costPreview}>
              <h4 style={styles.costTitle}>Rebalance Cost Estimate</h4>
              <div style={styles.costGrid}>
                <div style={styles.costItem}>
                  <span style={styles.costLabel}>Trade Volume</span>
                  <span style={styles.costValue}>{formatUSD(costEstimate.totalTradeVolume)}</span>
                </div>
                <div style={styles.costItem}>
                  <span style={styles.costLabel}>Est. Slippage</span>
                  <span style={styles.costValue}>{formatUSD(costEstimate.estimatedSlippage)}</span>
                </div>
                <div style={styles.costItem}>
                  <span style={styles.costLabel}>Gas Cost</span>
                  <span style={styles.costValue}>{formatUSD(costEstimate.estimatedGasCost)}</span>
                </div>
                <div style={styles.costItem}>
                  <span style={styles.costLabel}>Total Cost</span>
                  <span style={{ ...styles.costValue, fontWeight: 700 }}>{formatUSD(costEstimate.totalEstimatedCost)}</span>
                </div>
              </div>
              <div style={styles.costActions}>
                {costEstimate.worthRebalancing ? (
                  <button onClick={handleExecute} style={styles.executeBtn}>
                    <RefreshCw size={16} /> Execute Rebalance
                  </button>
                ) : (
                  <div style={styles.notWorthNotice}>
                    Cost exceeds benefit - rebalancing not recommended at this time
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div style={styles.historySection}>
        <h3 style={styles.sectionTitle}>
          <Clock size={16} style={{ color: 'var(--color-text-muted)' }} />
          Rebalance History
        </h3>
        {history.length === 0 ? (
          <p style={styles.emptyText}>No rebalancing events yet</p>
        ) : (
          <div style={styles.historyList}>
            {history.slice(-10).reverse().map((entry, i) => (
              <div key={i} style={styles.historyItem}>
                <div style={styles.historyDot} />
                <div style={styles.historyContent}>
                  <div style={styles.historyTitle}>
                    Rebalance #{history.length - i}
                  </div>
                  <div style={styles.historyMeta}>
                    {entry.trades?.length || 0} trades | Volume: {formatUSD(entry.totalTradeVolume || 0)}
                  </div>
                </div>
                <span style={styles.historyTime}>
                  {new Date(entry.executedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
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
    padding: '1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  iconBox: {
    width: '44px', height: '44px', borderRadius: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  checkBtn: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.625rem 1.25rem', border: '1px solid #00D2FF40',
    borderRadius: '10px', background: '#00D2FF15', color: '#00D2FF',
    fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer',
  },
  chartSection: { padding: '1.5rem' },
  sectionTitle: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '1rem', fontWeight: 600,
  },
  legend: { display: 'flex', gap: '1.5rem', justifyContent: 'center', marginTop: '0.75rem' },
  legendItem: {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    fontSize: '0.8rem', color: 'var(--color-text-muted)',
  },
  legendDot: { width: '10px', height: '10px', borderRadius: '2px' },
  triggersSection: {
    padding: '1.5rem', borderTop: '1px solid var(--color-border)',
  },
  triggersList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  triggerItem: {
    padding: '0.875rem 1rem', background: 'var(--color-bg)',
    borderRadius: '8px', borderLeft: '3px solid',
  },
  triggerHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '0.4rem',
  },
  triggerType: {
    fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize',
  },
  severityBadge: {
    padding: '0.15rem 0.5rem', borderRadius: '4px',
    fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase',
  },
  triggerDetail: {
    fontSize: '0.85rem', color: 'var(--color-text)',
    display: 'flex', justifyContent: 'space-between',
  },
  costPreview: {
    marginTop: '1rem', padding: '1.25rem', border: '1px solid var(--color-border)',
    borderRadius: '10px',
  },
  costTitle: {
    margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: 600,
    color: 'var(--color-text)',
  },
  costGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' },
  costItem: { display: 'flex', flexDirection: 'column', gap: '0.2rem', textAlign: 'center' },
  costLabel: { fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' },
  costValue: { fontSize: '0.95rem', color: 'var(--color-text)' },
  costActions: { marginTop: '1rem', textAlign: 'center' },
  executeBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.75rem 2rem', border: 'none', borderRadius: '10px',
    background: '#00D2FF', color: '#000', fontWeight: 600,
    fontSize: '0.9rem', cursor: 'pointer',
  },
  notWorthNotice: {
    padding: '0.75rem', background: '#FFB80010', borderRadius: '8px',
    color: '#FFB800', fontSize: '0.85rem', textAlign: 'center',
  },
  historySection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  emptyText: { color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem', fontSize: '0.9rem' },
  historyList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  historyItem: {
    display: 'flex', alignItems: 'center', gap: '0.75rem',
    padding: '0.625rem 0.75rem', background: 'var(--color-bg)', borderRadius: '8px',
  },
  historyDot: {
    width: '8px', height: '8px', borderRadius: '50%',
    background: '#00D2FF', flexShrink: 0,
  },
  historyContent: { flex: 1 },
  historyTitle: { fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-text)' },
  historyMeta: { fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.1rem' },
  historyTime: { fontSize: '0.75rem', color: 'var(--color-text-subtle)', whiteSpace: 'nowrap' },
};
