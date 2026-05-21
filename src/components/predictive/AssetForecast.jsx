import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import {
  TrendingUp, AlertTriangle, Activity, Sliders, BarChart3
} from 'lucide-react';
import { AssetPredictor } from '../../services/predictive/asset-predictor';

const predictor = new AssetPredictor({ numSimulations: 500 });

const ASSET_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e', '#84cc16'];

const AssetForecast = ({ formData }) => {
  const [horizonMonths, setHorizonMonths] = useState(12);
  const [riskTolerance, setRiskTolerance] = useState(0.5);
  const [activeView, setActiveView] = useState('forecast');

  const assets = formData?.assets || [];

  const forecast = useMemo(() => predictor.forecastReturns(assets, horizonMonths), [assets, horizonMonths]);
  const riskAssessment = useMemo(() => predictor.assessRisk({ assets }), [assets]);
  const portfolio = useMemo(() => predictor.optimizePortfolio(assets, { riskTolerance }), [assets, riskTolerance]);
  const scenarios = useMemo(() => predictor.generateScenarios({ assets, horizonMonths }), [assets, horizonMonths]);
  const volatility = useMemo(() => assets.map(a => predictor.predictVolatility(a)), [assets]);

  const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  const pct = (n) => `${(n * 100).toFixed(1)}%`;

  const portfolioChartData = forecast.portfolio?.pathData || [];

  const assetChartData = useMemo(() => {
    if (!forecast.forecasts.length) return [];
    const months = forecast.forecasts[0]?.pathData?.length || 0;
    const data = [];
    for (let m = 0; m < months; m++) {
      const point = { month: m };
      forecast.forecasts.forEach((f, idx) => {
        if (f.pathData && f.pathData[m]) {
          point[f.asset.symbol] = f.pathData[m].median;
        }
      });
      data.push(point);
    }
    return data;
  }, [forecast]);

  const scenarioHistogramData = useMemo(() => {
    return scenarios.scenarios?.map(s => ({
      name: s.name,
      median: s.finalValue.median,
      best: s.bestCase,
      worst: s.worstCase,
      pLoss: Math.round(s.probabilityOfLoss * 100),
    })) || [];
  }, [scenarios]);

  const views = [
    { id: 'forecast', label: 'Forecast', icon: <TrendingUp size={14} /> },
    { id: 'risk', label: 'Risk', icon: <AlertTriangle size={14} /> },
    { id: 'optimize', label: 'Optimize', icon: <Sliders size={14} /> },
    { id: 'scenarios', label: 'Scenarios', icon: <BarChart3 size={14} /> },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Activity size={24} color="#8b5cf6" />
        <div>
          <h2 style={styles.title}>Asset Forecast</h2>
          <p style={styles.subtitle}>Statistical modeling and scenario analysis</p>
        </div>
      </div>

      <div style={styles.viewSelector}>
        {views.map(view => (
          <button
            key={view.id}
            onClick={() => setActiveView(view.id)}
            style={{ ...styles.viewButton, ...(activeView === view.id ? styles.viewButtonActive : {}) }}
          >
            {view.icon}
            {view.label}
          </button>
        ))}
      </div>

      {activeView === 'forecast' && (
        <>
          <div style={styles.horizonControl}>
            <span style={styles.controlLabel}>Forecast Horizon</span>
            <div style={styles.horizonButtons}>
              {[6, 12, 24, 36, 60].map(m => (
                <button
                  key={m}
                  onClick={() => setHorizonMonths(m)}
                  style={{ ...styles.horizonBtn, ...(horizonMonths === m ? styles.horizonBtnActive : {}) }}
                >
                  {m < 12 ? `${m}mo` : `${m / 12}yr`}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.chartCard}>
            <h3 style={styles.sectionTitle}>Portfolio Value Projection</h3>
            {portfolioChartData.length > 0 && (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={portfolioChartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#6b7280" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }}
                    formatter={(value) => [fmt(value), '']}
                    labelFormatter={(l) => `Month ${l}`}
                  />
                  <Line type="monotone" dataKey="p95" stroke="#6366f1" strokeWidth={1} strokeDasharray="3 3" dot={false} name="95th %ile" />
                  <Line type="monotone" dataKey="p75" stroke="#818cf8" strokeWidth={1} dot={false} name="75th %ile" />
                  <Line type="monotone" dataKey="median" stroke="#8b5cf6" strokeWidth={2.5} dot={false} name="Median" />
                  <Line type="monotone" dataKey="p25" stroke="#a78bfa" strokeWidth={1} dot={false} name="25th %ile" />
                  <Line type="monotone" dataKey="p5" stroke="#ef4444" strokeWidth={1} strokeDasharray="3 3" dot={false} name="5th %ile" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {assetChartData.length > 0 && forecast.forecasts.length > 1 && (
            <div style={styles.chartCard}>
              <h3 style={styles.sectionTitle}>Individual Asset Forecasts</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={assetChartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#6b7280" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }} formatter={(value) => [fmt(value), '']} />
                  {forecast.forecasts.map((f, idx) => (
                    <Line key={f.asset.symbol} type="monotone" dataKey={f.asset.symbol} stroke={ASSET_COLORS[idx % ASSET_COLORS.length]} strokeWidth={2} dot={false} name={f.asset.symbol} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {forecast.portfolio && (
            <div style={styles.forecastSummary}>
              <div style={styles.summaryCard}>
                <span style={styles.summaryLabel}>Current Value</span>
                <span style={styles.summaryValue}>{fmt(forecast.portfolio.currentValue)}</span>
              </div>
              <div style={styles.summaryCard}>
                <span style={styles.summaryLabel}>Expected ({horizonMonths}mo)</span>
                <span style={{ ...styles.summaryValue, color: '#10b981' }}>{fmt(forecast.portfolio.expectedValue)}</span>
              </div>
              <div style={styles.summaryCard}>
                <span style={styles.summaryLabel}>Expected Return</span>
                <span style={{ ...styles.summaryValue, color: forecast.portfolio.expectedReturn > 0 ? '#10b981' : '#ef4444' }}>
                  {pct(forecast.portfolio.expectedReturn)}
                </span>
              </div>
            </div>
          )}
        </>
      )}

      {activeView === 'risk' && (
        <>
          <div style={styles.riskGrid}>
            <RiskMetric label="Value at Risk (95%)" value={fmt(riskAssessment.var95Dollar)} detail={pct(riskAssessment.var95)} color="#ef4444" />
            <RiskMetric label="Conditional VaR" value={fmt(riskAssessment.cvar95Dollar)} detail={pct(riskAssessment.cvar95)} color="#f87171" />
            <RiskMetric label="Sharpe Ratio" value={riskAssessment.sharpe.toFixed(2)} detail={riskAssessment.sharpe > 1 ? 'Good' : riskAssessment.sharpe > 0.5 ? 'Fair' : 'Low'} color="#6366f1" />
            <RiskMetric label="Sortino Ratio" value={riskAssessment.sortino.toFixed(2)} detail="Downside risk adjusted" color="#8b5cf6" />
            <RiskMetric label="Max Drawdown" value={pct(riskAssessment.maxDrawdown)} detail={fmt(riskAssessment.maxDrawdownDollar)} color="#f59e0b" />
            <RiskMetric label="Concentration" value={riskAssessment.concentration.toFixed(3)} detail={riskAssessment.concentration > 0.5 ? 'High' : 'Diversified'} color="#06b6d4" />
          </div>

          <div style={styles.riskLevelCard}>
            <span style={styles.riskLevelLabel}>Overall Risk Level</span>
            <div style={{
              ...styles.riskLevelBadge,
              background: riskAssessment.riskLevel === 'low' ? 'rgba(16,185,129,0.15)' : riskAssessment.riskLevel === 'moderate' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
              color: riskAssessment.riskLevel === 'low' ? '#10b981' : riskAssessment.riskLevel === 'moderate' ? '#f59e0b' : '#ef4444',
            }}>
              {riskAssessment.riskLevel?.replace(/_/g, ' ').toUpperCase()}
            </div>
          </div>

          <div style={styles.volSection}>
            <h3 style={styles.sectionTitle}>Volatility Heat Map</h3>
            <div style={styles.volGrid}>
              {volatility.map((vol, idx) => {
                const heatColor = vol.blendedVolatility < 0.15 ? '#10b981' : vol.blendedVolatility < 0.35 ? '#f59e0b' : vol.blendedVolatility < 0.60 ? '#f97316' : '#ef4444';
                return (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    style={{ ...styles.volSquare, borderColor: `${heatColor}40` }}
                  >
                    <div style={{ ...styles.volDot, background: heatColor }} />
                    <span style={styles.volSymbol}>{vol.asset?.symbol || `Asset ${idx + 1}`}</span>
                    <span style={styles.volValue}>{pct(vol.blendedVolatility)}</span>
                    <span style={{ ...styles.volRegime, color: heatColor }}>{vol.regime}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeView === 'optimize' && (
        <>
          <div style={styles.sliderSection}>
            <label style={styles.sliderLabel}>
              Risk Tolerance: <strong>{riskTolerance < 0.3 ? 'Conservative' : riskTolerance < 0.7 ? 'Moderate' : 'Aggressive'}</strong>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={riskTolerance}
              onChange={(e) => setRiskTolerance(parseFloat(e.target.value))}
              style={styles.slider}
            />
            <div style={styles.sliderLabels}>
              <span>Conservative</span>
              <span>Aggressive</span>
            </div>
          </div>

          <div style={styles.metricsRow}>
            <div style={styles.metricBox}>
              <span style={styles.metricBoxLabel}>Expected Return</span>
              <span style={styles.metricBoxValue}>{pct(portfolio.metrics?.expectedReturn || 0)}</span>
            </div>
            <div style={styles.metricBox}>
              <span style={styles.metricBoxLabel}>Volatility</span>
              <span style={styles.metricBoxValue}>{pct(portfolio.metrics?.volatility || 0)}</span>
            </div>
            <div style={styles.metricBox}>
              <span style={styles.metricBoxLabel}>Sharpe Ratio</span>
              <span style={styles.metricBoxValue}>{(portfolio.metrics?.sharpeRatio || 0).toFixed(2)}</span>
            </div>
          </div>

          <div style={styles.allocationTable}>
            <div style={styles.allocHeader}>
              <span>Asset</span>
              <span>Current</span>
              <span>Optimal</span>
              <span>Return</span>
              <span>Risk</span>
            </div>
            {portfolio.allocations?.map((alloc, idx) => (
              <div key={idx} style={styles.allocRow}>
                <span style={{ color: ASSET_COLORS[idx % ASSET_COLORS.length], fontWeight: '500' }}>
                  {alloc.asset?.symbol || `Asset ${idx + 1}`}
                </span>
                <span>{pct(alloc.currentWeight)}</span>
                <span style={{ fontWeight: '600', color: '#f9fafb' }}>{pct(alloc.optimizedWeight)}</span>
                <span style={{ color: alloc.expectedReturn > 0 ? '#10b981' : '#ef4444' }}>{pct(alloc.expectedReturn)}</span>
                <span>{pct(alloc.volatility)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {activeView === 'scenarios' && (
        <>
          <div style={styles.chartCard}>
            <h3 style={styles.sectionTitle}>Scenario Outcomes</h3>
            {scenarioHistogramData.length > 0 && (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={scenarioHistogramData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }} formatter={(value) => [fmt(value), '']} />
                  <Bar dataKey="median" name="Median Outcome" radius={[4, 4, 0, 0]}>
                    {scenarioHistogramData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.median >= (scenarios.portfolioValue || 0) ? '#10b981' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div style={styles.scenarioCards}>
            {scenarios.scenarios?.map((scenario, idx) => (
              <div key={idx} style={styles.scenarioCard}>
                <h4 style={styles.scenarioName}>{scenario.name}</h4>
                <div style={styles.scenarioMetrics}>
                  <div>
                    <span style={styles.scenarioLabel}>Median</span>
                    <span style={styles.scenarioVal}>{fmt(scenario.finalValue.median)}</span>
                  </div>
                  <div>
                    <span style={styles.scenarioLabel}>Best</span>
                    <span style={{ ...styles.scenarioVal, color: '#10b981' }}>{fmt(scenario.bestCase)}</span>
                  </div>
                  <div>
                    <span style={styles.scenarioLabel}>Worst</span>
                    <span style={{ ...styles.scenarioVal, color: '#ef4444' }}>{fmt(scenario.worstCase)}</span>
                  </div>
                  <div>
                    <span style={styles.scenarioLabel}>Loss Prob.</span>
                    <span style={{ ...styles.scenarioVal, color: scenario.probabilityOfLoss > 0.3 ? '#ef4444' : '#f59e0b' }}>
                      {(scenario.probabilityOfLoss * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const RiskMetric = ({ label, value, detail, color }) => (
  <div style={styles.riskMetric}>
    <span style={styles.riskMetricLabel}>{label}</span>
    <span style={{ ...styles.riskMetricValue, color }}>{value}</span>
    <span style={styles.riskMetricDetail}>{detail}</span>
  </div>
);

const styles = {
  container: { padding: '24px', maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' },
  title: { fontSize: '22px', fontWeight: '700', color: '#f9fafb', margin: '0 0 2px 0' },
  subtitle: { fontSize: '13px', color: '#9ca3af', margin: 0 },
  viewSelector: { display: 'flex', gap: '6px', marginBottom: '24px', flexWrap: 'wrap' },
  viewButton: { display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '8px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' },
  viewButtonActive: { background: 'rgba(139,92,246,0.15)', borderColor: '#8b5cf6', color: '#a78bfa' },
  horizonControl: { marginBottom: '20px' },
  controlLabel: { fontSize: '13px', color: '#9ca3af', display: 'block', marginBottom: '8px' },
  horizonButtons: { display: 'flex', gap: '6px' },
  horizonBtn: { padding: '6px 14px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '6px', color: '#9ca3af', fontSize: '12px', cursor: 'pointer' },
  horizonBtnActive: { background: 'rgba(139,92,246,0.15)', borderColor: '#8b5cf6', color: '#a78bfa' },
  chartCard: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  sectionTitle: { fontSize: '15px', fontWeight: '600', color: '#f9fafb', margin: '0 0 16px 0' },
  forecastSummary: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' },
  summaryCard: { padding: '14px', background: 'var(--color-surface)', borderRadius: '10px', border: '1px solid var(--color-border)', textAlign: 'center' },
  summaryLabel: { fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  summaryValue: { fontSize: '20px', fontWeight: '700', color: '#f9fafb' },
  riskGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '20px' },
  riskMetric: { padding: '14px', background: 'var(--color-surface)', borderRadius: '10px', border: '1px solid var(--color-border)', textAlign: 'center' },
  riskMetricLabel: { fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  riskMetricValue: { fontSize: '20px', fontWeight: '700', display: 'block' },
  riskMetricDetail: { fontSize: '11px', color: '#6b7280', display: 'block', marginTop: '2px' },
  riskLevelCard: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  riskLevelLabel: { fontSize: '14px', color: '#d1d5db' },
  riskLevelBadge: { padding: '6px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: '700', letterSpacing: '1px' },
  volSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)' },
  volGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' },
  volSquare: { padding: '14px', borderRadius: '10px', border: '1px solid', textAlign: 'center', background: 'rgba(255,255,255,0.02)' },
  volDot: { width: '8px', height: '8px', borderRadius: '50%', margin: '0 auto 6px' },
  volSymbol: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#f9fafb', marginBottom: '2px' },
  volValue: { display: 'block', fontSize: '16px', fontWeight: '700', color: '#d1d5db' },
  volRegime: { display: 'block', fontSize: '10px', fontWeight: '600', textTransform: 'uppercase', marginTop: '2px' },
  sliderSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  sliderLabel: { fontSize: '14px', color: '#d1d5db', display: 'block', marginBottom: '12px' },
  slider: { width: '100%', accentColor: '#8b5cf6' },
  sliderLabels: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6b7280', marginTop: '4px' },
  metricsRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' },
  metricBox: { padding: '14px', background: 'var(--color-surface)', borderRadius: '10px', border: '1px solid var(--color-border)', textAlign: 'center' },
  metricBoxLabel: { fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  metricBoxValue: { fontSize: '20px', fontWeight: '700', color: '#f9fafb' },
  allocationTable: { padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)' },
  allocHeader: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '8px 0', fontSize: '11px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)' },
  allocRow: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '10px 0', fontSize: '13px', color: '#d1d5db', borderBottom: '1px solid rgba(255,255,255,0.03)' },
  scenarioCards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' },
  scenarioCard: { padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)' },
  scenarioName: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: '0 0 12px 0' },
  scenarioMetrics: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' },
  scenarioLabel: { fontSize: '10px', color: '#6b7280', display: 'block', textTransform: 'uppercase' },
  scenarioVal: { fontSize: '14px', fontWeight: '600', color: '#d1d5db' },
};

export default AssetForecast;
