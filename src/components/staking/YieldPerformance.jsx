import React, { useState, useEffect, useMemo } from 'react';
import { TrendingUp, BarChart3, RefreshCw, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

const RISK_COLORS = {
  low: '#14F195',
  medium: '#FFD700',
  high: '#FF6B6B',
};

function formatPercent(value) {
  return `${value.toFixed(2)}%`;
}

function formatCurrency(value) {
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function generateProjectionData(principal, apy, months) {
  const data = [];
  const monthlyRate = apy / 100 / 12;
  let balance = principal;

  for (let i = 0; i <= months; i++) {
    data.push({
      month: i,
      label: i === 0 ? 'Now' : `M${i}`,
      balance: Math.round(balance * 100) / 100,
      yield: Math.round((balance - principal) * 100) / 100,
    });
    balance = balance * (1 + monthlyRate);
  }
  return data;
}

export default function YieldPerformance({ yieldOptimizer, estate, onExecuteStrategy }) {
  const [analysis, setAnalysis] = useState(null);
  const [performanceReport, setPerformanceReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [projectionMonths, setProjectionMonths] = useState(12);

  useEffect(() => {
    async function loadData() {
      if (!yieldOptimizer || !estate) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const [strategyAnalysis, report] = await Promise.all([
        yieldOptimizer.analyzeStrategies(estate),
        yieldOptimizer.getPerformanceReport(estate),
      ]);

      setAnalysis(strategyAnalysis);
      setPerformanceReport(report);

      if (strategyAnalysis.strategies.length > 0) {
        setSelectedStrategy(strategyAnalysis.strategies[0]);
      }
      setLoading(false);
    }
    loadData();
  }, [yieldOptimizer, estate]);

  const projectionData = useMemo(() => {
    if (!selectedStrategy || !estate) return [];
    const principal = typeof estate.totalValue === 'string' ? parseFloat(estate.totalValue) : estate.totalValue;
    return generateProjectionData(principal, selectedStrategy.apy, projectionMonths);
  }, [selectedStrategy, estate, projectionMonths]);

  const comparisonData = useMemo(() => {
    if (!analysis) return [];
    return analysis.strategies.map(s => ({
      protocol: s.protocol,
      chain: s.chain,
      apy: s.apy,
      riskAdjusted: Math.round(s.riskAdjustedReturn * 100) / 100,
      risk: s.riskScore,
      projection12m: s.projections.twelveMonth,
    }));
  }, [analysis]);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <RefreshCw size={24} style={{ color: 'var(--color-text-subtle)', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!analysis || analysis.strategies.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <TrendingUp size={20} style={{ color: '#14F195' }} />
          <h3 style={styles.title}>Yield Performance</h3>
        </div>
        <div style={styles.emptyState}>
          <BarChart3 size={40} style={{ color: 'var(--color-text-subtle)' }} />
          <p style={{ color: 'var(--color-text-muted)', margin: '1rem 0 0' }}>
            No yield strategies available
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <TrendingUp size={20} style={{ color: '#14F195' }} />
        <h3 style={styles.title}>Yield Performance</h3>
        {performanceReport?.summary && (
          <div style={styles.summaryBadge}>
            Active Strategies: {performanceReport.summary.activeCount}
          </div>
        )}
      </div>

      {performanceReport?.summary?.totalAccruedYield > 0 && (
        <div style={styles.performanceCards}>
          <div style={styles.perfCard}>
            <div style={styles.perfLabel}>Total Yield Accrued</div>
            <div style={{ ...styles.perfValue, color: '#14F195' }}>
              {formatCurrency(performanceReport.summary.totalAccruedYield)}
            </div>
          </div>
          <div style={styles.perfCard}>
            <div style={styles.perfLabel}>Weighted Avg APY</div>
            <div style={styles.perfValue}>
              {formatPercent(performanceReport.summary.weightedAverageApy)}
            </div>
          </div>
        </div>
      )}

      <div style={styles.chartSection}>
        <div style={styles.chartHeader}>
          <h4 style={styles.chartTitle}>Projected Growth</h4>
          <div style={styles.projectionToggle}>
            {[6, 12, 24, 36].map(m => (
              <button
                key={m}
                onClick={() => setProjectionMonths(m)}
                style={{
                  ...styles.toggleButton,
                  ...(projectionMonths === m ? styles.toggleActive : {}),
                }}
              >
                {m}mo
              </button>
            ))}
          </div>
        </div>

        {projectionData.length > 0 && (
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="yieldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14F195" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14F195" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <YAxis
                  tickFormatter={v => formatCurrency(v)}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  width={70}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                  formatter={(value, name) => [formatCurrency(value), name === 'balance' ? 'Balance' : 'Yield']}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#14F195"
                  strokeWidth={2}
                  fill="url(#yieldGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div style={styles.strategiesSection}>
        <h4 style={styles.chartTitle}>Strategy Comparison</h4>

        {comparisonData.length > 0 && (
          <div style={{ width: '100%', height: 220, marginBottom: '1.5rem' }}>
            <ResponsiveContainer>
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="protocol"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <YAxis
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                />
                <Legend wrapperStyle={{ color: 'var(--color-text-muted)', fontSize: 12 }} />
                <Bar dataKey="apy" name="APY %" fill="#9945FF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="riskAdjusted" name="Risk-Adjusted %" fill="#14F195" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div style={styles.strategyList}>
          {analysis.strategies.map((strategy, idx) => (
            <div
              key={strategy.id}
              style={{
                ...styles.strategyCard,
                borderColor: selectedStrategy?.id === strategy.id ? RISK_COLORS[strategy.riskLevel] + '60' : 'var(--color-border)',
                background: selectedStrategy?.id === strategy.id ? `${RISK_COLORS[strategy.riskLevel]}08` : 'transparent',
              }}
              onClick={() => setSelectedStrategy(strategy)}
            >
              <div style={styles.strategyHeader}>
                <div style={styles.strategyInfo}>
                  <span style={styles.strategyProtocol}>{strategy.protocol}</span>
                  <span style={styles.strategyChain}>on {strategy.chain}</span>
                </div>
                <div style={styles.strategyMetrics}>
                  <span style={{ ...styles.apyBadge, color: '#14F195' }}>{formatPercent(strategy.apy)}</span>
                  <span style={{ ...styles.riskBadge, color: RISK_COLORS[strategy.riskLevel] }}>
                    {strategy.riskLevel.toUpperCase()}
                  </span>
                </div>
              </div>

              <div style={styles.projectionRow}>
                <span style={styles.projLabel}>3mo: {formatCurrency(strategy.projections.threeMonth)}</span>
                <span style={styles.projLabel}>6mo: {formatCurrency(strategy.projections.sixMonth)}</span>
                <span style={styles.projLabel}>12mo: {formatCurrency(strategy.projections.twelveMonth)}</span>
              </div>

              {strategy.suitability === 'recommended' && (
                <div style={styles.recommendedBadge}>
                  <Info size={12} />
                  {strategy.recommendation}
                </div>
              )}

              {selectedStrategy?.id === strategy.id && (
                <button
                  onClick={(e) => { e.stopPropagation(); onExecuteStrategy?.(strategy); }}
                  style={styles.executeButton}
                >
                  Execute Strategy
                </button>
              )}
            </div>
          ))}
        </div>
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
  loadingContainer: {
    padding: '3rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
  },
  header: {
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600, flex: 1 },
  summaryBadge: {
    padding: '0.25rem 0.75rem',
    background: '#9945FF20',
    color: '#9945FF',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
  emptyState: { textAlign: 'center', padding: '3rem 1rem' },
  performanceCards: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1px',
    background: 'var(--color-border)',
    borderBottom: '1px solid var(--color-border)',
  },
  perfCard: { padding: '1.25rem', background: 'var(--color-surface)', textAlign: 'center' },
  perfLabel: { color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
  perfValue: { color: 'var(--color-text)', fontSize: '1.5rem', fontWeight: 700 },
  chartSection: { padding: '1.5rem', borderBottom: '1px solid var(--color-border)' },
  chartHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  chartTitle: { margin: 0, color: 'var(--color-text)', fontSize: '1rem', fontWeight: 600 },
  projectionToggle: { display: 'flex', gap: '4px', background: 'var(--color-border)', borderRadius: '8px', padding: '3px' },
  toggleButton: {
    padding: '0.35rem 0.75rem',
    background: 'transparent',
    border: 'none',
    borderRadius: '6px',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    cursor: 'pointer',
    fontWeight: 500,
  },
  toggleActive: { background: 'var(--color-surface)', color: 'var(--color-text)' },
  strategiesSection: { padding: '1.5rem' },
  strategyList: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  strategyCard: {
    border: '1px solid',
    borderRadius: '12px',
    padding: '1rem 1.25rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  strategyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  strategyInfo: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  strategyProtocol: { color: 'var(--color-text)', fontWeight: 600, fontSize: '0.95rem' },
  strategyChain: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  strategyMetrics: { display: 'flex', gap: '0.75rem', alignItems: 'center' },
  apyBadge: { fontWeight: 700, fontSize: '1.1rem' },
  riskBadge: { fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.05em' },
  projectionRow: {
    display: 'flex',
    gap: '1.5rem',
    marginBottom: '0.5rem',
  },
  projLabel: { color: 'var(--color-text-muted)', fontSize: '0.8rem' },
  recommendedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    background: '#14F19510',
    color: '#14F195',
    borderRadius: '6px',
    fontSize: '0.8rem',
    marginTop: '0.5rem',
  },
  executeButton: {
    width: '100%',
    marginTop: '0.75rem',
    padding: '0.75rem',
    background: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
};
