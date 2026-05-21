import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Users, TrendingUp, TrendingDown, Minus, Settings, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#9945FF', '#14F195', '#00D2FF', '#FFB800', '#FF6B35', '#FF4444', '#E040FB', '#448AFF'];

function formatPct(v) { return `${(v * 100).toFixed(1)}%`; }
function formatUSD(v) {
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

function TrendArrow({ change }) {
  if (change === null || change === undefined) return <Minus size={14} style={{ color: 'var(--color-text-muted)' }} />;
  if (change > 0.001) return <TrendingUp size={14} style={{ color: '#14F195' }} />;
  if (change < -0.001) return <TrendingDown size={14} style={{ color: '#FF4444' }} />;
  return <Minus size={14} style={{ color: 'var(--color-text-muted)' }} />;
}

export default function AllocationView({
  estateId,
  dynamicAllocator,
  beneficiaries,
  estate,
  marketData,
}) {
  const [allocation, setAllocation] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [constraints, setConstraints] = useState({});
  const [showConstraints, setShowConstraints] = useState(false);
  const [forecastMonths, setForecastMonths] = useState(12);

  const loadData = useCallback(() => {
    if (!beneficiaries || beneficiaries.length === 0) return;

    const market = marketData || { volatility: 0.03, trend: 'stable' };
    const result = dynamicAllocator.calculateOptimalAllocation(beneficiaries, estate, market);
    setAllocation(result);

    const currentConstraints = dynamicAllocator.getAllocationConstraints(estateId);
    setConstraints(currentConstraints);

    const estateForForecast = {
      ...estate,
      allocations: result.allocations.map(a => ({
        beneficiaryId: a.beneficiaryId,
        name: a.name,
        value: a.value,
        percentage: a.percentage,
        category: 'blueChip',
      })),
    };
    const fc = dynamicAllocator.forecastAllocation(estateForForecast, forecastMonths);
    setForecast(fc);
  }, [estateId, dynamicAllocator, beneficiaries, estate, marketData, forecastMonths]);

  useEffect(() => { loadData(); }, [loadData]);

  const pieData = useMemo(() => {
    if (!allocation) return [];
    return allocation.allocations.map((a, i) => ({
      name: a.name,
      value: parseFloat((a.percentage * 100).toFixed(1)),
      fill: COLORS[i % COLORS.length],
    }));
  }, [allocation]);

  const forecastChartData = useMemo(() => {
    if (!forecast) return [];
    return forecast.forecasts.filter((_, i) => i % Math.max(1, Math.floor(forecast.forecasts.length / 12)) === 0)
      .map(f => ({
        month: `M${f.month}`,
        totalValue: parseFloat(f.totalValue.toFixed(0)),
      }));
  }, [forecast]);

  const handleUpdateConstraints = (beneficiaryId, field, value) => {
    const updated = { ...constraints };
    if (!updated[beneficiaryId]) updated[beneficiaryId] = { min: 0, max: 1 };
    updated[beneficiaryId][field] = parseFloat(value) / 100;
    setConstraints(updated);
  };

  const handleSaveConstraints = () => {
    dynamicAllocator.setAllocationConstraints(estateId, constraints);
    loadData();
    setShowConstraints(false);
  };

  if (!allocation) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <Users size={48} style={{ color: 'var(--color-text-muted)' }} />
          <p style={styles.emptyText}>Add beneficiaries to view allocation analysis</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: '#FFB80020' }}>
            <Users size={22} style={{ color: '#FFB800' }} />
          </div>
          <div>
            <h2 style={styles.title}>Dynamic Allocation</h2>
            <p style={styles.subtitle}>Beneficiary allocation analysis and optimization</p>
          </div>
        </div>
        <button onClick={() => setShowConstraints(!showConstraints)} style={styles.constraintBtn}>
          <Settings size={16} /> Constraints
        </button>
      </div>

      <div style={styles.chartRow}>
        <div style={styles.pieContainer}>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                  formatter={(v) => [`${v}%`]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.pieLegend}>
            {pieData.map((entry, i) => (
              <div key={i} style={styles.pieLegendItem}>
                <div style={{ ...styles.pieLegendDot, background: entry.fill }} />
                <span style={styles.pieLegendLabel}>{entry.name}</span>
                <span style={styles.pieLegendValue}>{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div style={styles.totalCard}>
          <div style={styles.totalLabel}>Estate Value</div>
          <div style={styles.totalValue}>{formatUSD(allocation.totalValue)}</div>
          <div style={styles.totalBeneficiaries}>{allocation.allocations.length} beneficiaries</div>
        </div>
      </div>

      <div style={styles.beneficiarySection}>
        <h3 style={styles.sectionTitle}>Beneficiary Breakdown</h3>
        <div style={styles.beneficiaryList}>
          {allocation.allocations.map((alloc, i) => (
            <div key={alloc.beneficiaryId} style={styles.beneficiaryCard}>
              <div style={styles.beneficiaryHeader}>
                <div style={styles.beneficiaryInfo}>
                  <div style={{ ...styles.beneficiaryDot, background: COLORS[i % COLORS.length] }} />
                  <div>
                    <div style={styles.beneficiaryName}>{alloc.name}</div>
                    <div style={styles.beneficiaryMeta}>
                      {alloc.assessment.riskBand} | Age {alloc.assessment.age}
                    </div>
                  </div>
                </div>
                <div style={styles.beneficiaryRight}>
                  <div style={styles.beneficiaryPct}>{formatPct(alloc.percentage)}</div>
                  <TrendArrow change={alloc.change} />
                </div>
              </div>

              <div style={styles.beneficiaryStats}>
                <div style={styles.beneficiaryStat}>
                  <span style={styles.statLabel}>Value</span>
                  <span style={styles.statValue}>{formatUSD(alloc.value)}</span>
                </div>
                <div style={styles.beneficiaryStat}>
                  <span style={styles.statLabel}>Needs Score</span>
                  <span style={styles.statValue}>{alloc.assessment.needsScore.toFixed(2)}</span>
                </div>
                <div style={styles.beneficiaryStat}>
                  <span style={styles.statLabel}>Horizon</span>
                  <span style={styles.statValue}>{alloc.assessment.timeHorizonYears}y</span>
                </div>
                <div style={styles.beneficiaryStat}>
                  <span style={styles.statLabel}>Change</span>
                  <span style={{
                    ...styles.statValue,
                    color: alloc.change > 0 ? '#14F195' : alloc.change < 0 ? '#FF4444' : 'var(--color-text)',
                  }}>
                    {alloc.change !== null ? `${alloc.change > 0 ? '+' : ''}${formatPct(alloc.change)}` : '—'}
                  </span>
                </div>
              </div>

              <div style={styles.allocBarFull}>
                <div style={{
                  ...styles.allocBarFillFull,
                  width: `${alloc.percentage * 100}%`,
                  background: COLORS[i % COLORS.length],
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {showConstraints && (
        <div style={styles.constraintsSection}>
          <h3 style={styles.sectionTitle}>Allocation Constraints</h3>
          <div style={styles.constraintsList}>
            {allocation.allocations.map(alloc => {
              const c = constraints[alloc.beneficiaryId] || { min: 0, max: 1 };
              return (
                <div key={alloc.beneficiaryId} style={styles.constraintRow}>
                  <span style={styles.constraintName}>{alloc.name}</span>
                  <div style={styles.constraintInputs}>
                    <label style={styles.constraintLabel}>
                      Min
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={Math.round(c.min * 100)}
                        onChange={e => handleUpdateConstraints(alloc.beneficiaryId, 'min', e.target.value)}
                        style={styles.constraintInput}
                      />%
                    </label>
                    <label style={styles.constraintLabel}>
                      Max
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={Math.round(c.max * 100)}
                        onChange={e => handleUpdateConstraints(alloc.beneficiaryId, 'max', e.target.value)}
                        style={styles.constraintInput}
                      />%
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          <button onClick={handleSaveConstraints} style={styles.saveBtn}>Save Constraints</button>
        </div>
      )}

      {forecast && forecastChartData.length > 0 && (
        <div style={styles.forecastSection}>
          <div style={styles.forecastHeader}>
            <h3 style={styles.sectionTitle}>
              <BarChart3 size={16} style={{ color: 'var(--color-text-muted)' }} />
              Allocation Forecast
            </h3>
            <select
              value={forecastMonths}
              onChange={e => setForecastMonths(parseInt(e.target.value, 10))}
              style={styles.forecastSelect}
            >
              <option value={6}>6 months</option>
              <option value={12}>12 months</option>
              <option value={24}>24 months</option>
              <option value={36}>36 months</option>
            </select>
          </div>
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="month"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--color-border)' }} />
                <YAxis
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                  formatter={v => [formatUSD(v)]}
                />
                <Line type="monotone" dataKey="totalValue" stroke="#9945FF" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.forecastSummary}>
            <span style={styles.forecastLabel}>Projected Value ({forecastMonths}mo)</span>
            <span style={styles.forecastValue}>{formatUSD(forecast.projectedFinalValue)}</span>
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
  emptyState: {
    padding: '3rem', textAlign: 'center',
  },
  emptyText: { color: 'var(--color-text-muted)', fontSize: '0.9rem' },
  header: {
    padding: '1.5rem', borderBottom: '1px solid var(--color-border)',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  iconBox: {
    width: '44px', height: '44px', borderRadius: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  constraintBtn: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.5rem 1rem', border: '1px solid var(--color-border)',
    borderRadius: '8px', background: 'transparent', color: 'var(--color-text-muted)',
    fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer',
  },
  chartRow: {
    display: 'flex', padding: '1.5rem', gap: '1.5rem', alignItems: 'center',
  },
  pieContainer: { flex: 1 },
  pieLegend: {
    display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem',
  },
  pieLegendItem: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  pieLegendDot: { width: '8px', height: '8px', borderRadius: '50%' },
  pieLegendLabel: { flex: 1, fontSize: '0.8rem', color: 'var(--color-text-muted)' },
  pieLegendValue: { fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text)' },
  totalCard: {
    padding: '1.5rem', border: '1px solid var(--color-border)',
    borderRadius: '12px', textAlign: 'center', minWidth: '160px',
  },
  totalLabel: { fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  totalValue: { fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text)', margin: '0.5rem 0 0.25rem' },
  totalBeneficiaries: { fontSize: '0.8rem', color: 'var(--color-text-subtle)' },
  beneficiarySection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  sectionTitle: {
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '1rem', fontWeight: 600,
  },
  beneficiaryList: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  beneficiaryCard: {
    padding: '1rem', border: '1px solid var(--color-border)',
    borderRadius: '10px',
  },
  beneficiaryHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '0.75rem',
  },
  beneficiaryInfo: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  beneficiaryDot: { width: '10px', height: '10px', borderRadius: '50%' },
  beneficiaryName: { fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' },
  beneficiaryMeta: { fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.1rem', textTransform: 'capitalize' },
  beneficiaryRight: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  beneficiaryPct: { fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text)' },
  beneficiaryStats: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '0.75rem' },
  beneficiaryStat: { display: 'flex', flexDirection: 'column', gap: '0.15rem' },
  statLabel: { fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' },
  statValue: { fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' },
  allocBarFull: { height: '6px', background: 'var(--color-bg)', borderRadius: '3px', overflow: 'hidden' },
  allocBarFillFull: { height: '100%', borderRadius: '3px', transition: 'width 0.5s ease' },
  constraintsSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  constraintsList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  constraintRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '0.75rem', background: 'var(--color-bg)', borderRadius: '8px',
  },
  constraintName: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-text)' },
  constraintInputs: { display: 'flex', gap: '1rem' },
  constraintLabel: {
    display: 'flex', alignItems: 'center', gap: '0.3rem',
    fontSize: '0.8rem', color: 'var(--color-text-muted)',
  },
  constraintInput: {
    width: '50px', padding: '0.3rem 0.5rem', border: '1px solid var(--color-border)',
    borderRadius: '6px', background: 'var(--color-surface)', color: 'var(--color-text)',
    fontSize: '0.85rem', textAlign: 'center',
  },
  saveBtn: {
    marginTop: '1rem', padding: '0.625rem 1.5rem', border: 'none',
    borderRadius: '8px', background: '#FFB800', color: '#000',
    fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
  },
  forecastSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  forecastHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  forecastSelect: {
    padding: '0.4rem 0.75rem', border: '1px solid var(--color-border)',
    borderRadius: '6px', background: 'var(--color-surface)', color: 'var(--color-text)',
    fontSize: '0.8rem', cursor: 'pointer',
  },
  forecastSummary: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginTop: '0.75rem', padding: '0.75rem', background: 'var(--color-bg)',
    borderRadius: '8px',
  },
  forecastLabel: { fontSize: '0.85rem', color: 'var(--color-text-muted)' },
  forecastValue: { fontSize: '1.1rem', fontWeight: 700, color: '#9945FF' },
};
