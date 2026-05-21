import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, DollarSign, Shield, AlertTriangle, ChevronRight,
  Loader2, RefreshCw, BarChart3
} from 'lucide-react';
import { PredictionEngine } from '../../services/predictive/prediction-engine';
import { API } from '../../config';

const engine = new PredictionEngine();

const PredictionDashboard = ({ formData, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [prediction, setPrediction] = useState(null);
  const [selectedScenario, setSelectedScenario] = useState('base');

  useEffect(() => {
    runPrediction();
  }, [formData]);

  const runPrediction = () => {
    setLoading(true);
    const result = engine.predict({
      assets: formData?.assets || [],
      beneficiaries: formData?.beneficiaries || [],
      jurisdiction: formData?.jurisdiction || 'US-CA',
    });
    setPrediction(result);
    setLoading(false);
  };

  const chartData = useMemo(() => {
    if (!prediction?.assets?.forecast?.portfolio?.pathData) return [];
    return prediction.assets.forecast.portfolio.pathData.map(d => ({
      month: d.month,
      median: d.median,
      low: d.p5,
      high: d.p95,
      p25: d.p25,
      p75: d.p75,
    }));
  }, [prediction]);

  const topRecommendations = useMemo(() => {
    if (!prediction) return [];
    const recs = engine.recommend({
      assets: formData?.assets || [],
      beneficiaries: formData?.beneficiaries || [],
      jurisdiction: formData?.jurisdiction || 'US-CA',
    });
    return recs.recommendations.slice(0, 3);
  }, [prediction, formData]);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader2 size={32} color="#6366f1" className="spin" />
        <p style={styles.loadingText}>Running predictive analysis...</p>
      </div>
    );
  }

  if (!prediction) return null;

  const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Predictive Estate Analysis</h2>
          <p style={styles.subtitle}>AI-powered forecasting and optimization</p>
        </div>
        <button onClick={runPrediction} style={styles.refreshButton}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div style={styles.scoreCard}>
        <div style={styles.scoreCircle}>
          <span style={styles.scoreValue}>{prediction.health.score}</span>
          <span style={styles.scoreGrade}>{prediction.health.grade}</span>
        </div>
        <div style={styles.scoreDetails}>
          <h3 style={styles.scoreTitle}>Estate Health Score</h3>
          <div style={styles.scoreComponents}>
            {Object.entries(prediction.health.components).map(([key, value]) => (
              <div key={key} style={styles.scoreComponent}>
                <span style={styles.componentLabel}>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                <div style={styles.componentBar}>
                  <div style={{ ...styles.componentFill, width: `${value}%`, background: value > 70 ? '#10b981' : value > 40 ? '#f59e0b' : '#ef4444' }} />
                </div>
                <span style={styles.componentValue}>{value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.metricsGrid}>
        <MetricCard
          icon={<DollarSign size={20} />}
          label="Estate Value"
          value={fmt(prediction.estateValue)}
          color="#6366f1"
        />
        <MetricCard
          icon={<Shield size={20} />}
          label="Tax Savings"
          value={fmt(prediction.tax.savingsOpportunity)}
          subtitle="Optimization available"
          color="#10b981"
        />
        <MetricCard
          icon={<TrendingUp size={20} />}
          label="Projected Value (5yr)"
          value={fmt(prediction.assets.portfolioExpectedValue)}
          color="#8b5cf6"
        />
        <MetricCard
          icon={<BarChart3 size={20} />}
          label="Funding Ratio"
          value={`${(prediction.beneficiaries.fundingRatio * 100).toFixed(0)}%`}
          subtitle={prediction.beneficiaries.fundingStatus.replace(/_/g, ' ')}
          color={prediction.beneficiaries.fundingRatio >= 1 ? '#10b981' : '#f59e0b'}
        />
      </div>

      <div style={styles.chartSection}>
        <h3 style={styles.sectionTitle}>Estate Value Forecast</h3>
        <div style={styles.scenarioSelector}>
          {['base', 'optimistic', 'conservative'].map(scenario => (
            <button
              key={scenario}
              onClick={() => setSelectedScenario(scenario)}
              style={{
                ...styles.scenarioButton,
                ...(selectedScenario === scenario ? styles.scenarioButtonActive : {}),
              }}
            >
              {scenario.charAt(0).toUpperCase() + scenario.slice(1)}
            </button>
          ))}
        </div>
        {chartData.length > 0 && (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradientHigh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradientMedian" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="#6b7280" tick={{ fontSize: 12 }} label={{ value: 'Months', position: 'insideBottom', offset: -5, fill: '#6b7280' }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }}
                formatter={(value) => [fmt(value), '']}
                labelFormatter={(label) => `Month ${label}`}
              />
              <Area type="monotone" dataKey="high" stroke="none" fill="url(#gradientHigh)" fillOpacity={1} name="95th Percentile" />
              <Area type="monotone" dataKey="p75" stroke="none" fill="rgba(139,92,246,0.1)" name="75th Percentile" />
              <Area type="monotone" dataKey="median" stroke="#8b5cf6" strokeWidth={2} fill="url(#gradientMedian)" name="Median" />
              <Area type="monotone" dataKey="p25" stroke="none" fill="rgba(99,102,241,0.05)" name="25th Percentile" />
              <Area type="monotone" dataKey="low" stroke="#ef4444" strokeWidth={1} strokeDasharray="5 5" fill="none" name="5th Percentile" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={styles.taxSummary}>
        <h3 style={styles.sectionTitle}>Tax Savings Summary</h3>
        <div style={styles.taxComparison}>
          <div style={styles.taxBox}>
            <span style={styles.taxLabel}>Current Tax Burden</span>
            <span style={{ ...styles.taxValue, color: '#ef4444' }}>{fmt(prediction.tax.currentLiability.total)}</span>
            <span style={styles.taxRate}>{(prediction.tax.currentLiability.effectiveRate * 100).toFixed(1)}% effective</span>
          </div>
          <div style={styles.taxArrow}>→</div>
          <div style={styles.taxBox}>
            <span style={styles.taxLabel}>Optimized Tax Burden</span>
            <span style={{ ...styles.taxValue, color: '#10b981' }}>{fmt(prediction.tax.optimizedLiability.total)}</span>
            <span style={styles.taxRate}>{(prediction.tax.optimizedLiability.effectiveRate * 100).toFixed(1)}% effective</span>
          </div>
        </div>
      </div>

      <div style={styles.recommendationsSection}>
        <h3 style={styles.sectionTitle}>Top Recommendations</h3>
        {topRecommendations.map((rec, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            style={styles.recommendationCard}
          >
            <div style={{
              ...styles.priorityBadge,
              background: rec.priority === 'critical' ? 'rgba(239,68,68,0.15)' : rec.priority === 'high' ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.15)',
              color: rec.priority === 'critical' ? '#f87171' : rec.priority === 'high' ? '#fbbf24' : '#818cf8',
            }}>
              {rec.priority === 'critical' ? <AlertTriangle size={14} /> : <TrendingUp size={14} />}
              {rec.priority}
            </div>
            <h4 style={styles.recTitle}>{rec.title}</h4>
            <p style={styles.recDescription}>{rec.description}</p>
            {rec.impact > 0 && (
              <span style={styles.recImpact}>{fmt(rec.impact)} impact</span>
            )}
          </motion.div>
        ))}
      </div>

      {prediction.tax.sunsetWarning && (
        <div style={styles.sunsetWarning}>
          <AlertTriangle size={20} color="#f59e0b" />
          <div>
            <h4 style={styles.warningTitle}>TCJA Sunset Warning</h4>
            <p style={styles.warningText}>{prediction.tax.sunsetWarning.message}</p>
          </div>
        </div>
      )}

      {onNavigate && (
        <div style={styles.navLinks}>
          <NavLink label="Tax Optimization" onClick={() => onNavigate('tax')} />
          <NavLink label="Asset Forecast" onClick={() => onNavigate('assets')} />
          <NavLink label="Beneficiary Analysis" onClick={() => onNavigate('beneficiaries')} />
          <NavLink label="Compare Scenarios" onClick={() => onNavigate('scenarios')} />
        </div>
      )}
    </div>
  );
};

const MetricCard = ({ icon, label, value, subtitle, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    style={styles.metricCard}
  >
    <div style={{ ...styles.metricIcon, color, background: `${color}15` }}>
      {icon}
    </div>
    <span style={styles.metricLabel}>{label}</span>
    <span style={styles.metricValue}>{value}</span>
    {subtitle && <span style={styles.metricSubtitle}>{subtitle}</span>}
  </motion.div>
);

const NavLink = ({ label, onClick }) => (
  <button onClick={onClick} style={styles.navLink}>
    <span>{label}</span>
    <ChevronRight size={16} />
  </button>
);

const styles = {
  container: { padding: '24px', maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#f9fafb', margin: '0 0 4px 0' },
  subtitle: { fontSize: '14px', color: '#9ca3af', margin: 0 },
  refreshButton: { display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' },
  loadingContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px', gap: '16px' },
  loadingText: { color: '#9ca3af', fontSize: '14px' },
  scoreCard: { display: 'flex', gap: '24px', padding: '24px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '24px' },
  scoreCircle: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100px', height: '100px', borderRadius: '50%', background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))', border: '3px solid #6366f1', flexShrink: 0 },
  scoreValue: { fontSize: '28px', fontWeight: '700', color: '#f9fafb', lineHeight: 1 },
  scoreGrade: { fontSize: '14px', color: '#818cf8', fontWeight: '600' },
  scoreDetails: { flex: 1 },
  scoreTitle: { fontSize: '16px', fontWeight: '600', color: '#f9fafb', margin: '0 0 12px 0' },
  scoreComponents: { display: 'flex', flexDirection: 'column', gap: '8px' },
  scoreComponent: { display: 'flex', alignItems: 'center', gap: '8px' },
  componentLabel: { fontSize: '12px', color: '#9ca3af', width: '120px', textTransform: 'capitalize' },
  componentBar: { flex: 1, height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' },
  componentFill: { height: '100%', borderRadius: '3px', transition: 'width 0.6s ease' },
  componentValue: { fontSize: '12px', color: '#d1d5db', width: '36px', textAlign: 'right' },
  metricsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' },
  metricCard: { display: 'flex', flexDirection: 'column', gap: '4px', padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)' },
  metricIcon: { width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '4px' },
  metricLabel: { fontSize: '12px', color: '#9ca3af' },
  metricValue: { fontSize: '20px', fontWeight: '700', color: '#f9fafb' },
  metricSubtitle: { fontSize: '11px', color: '#6b7280', textTransform: 'capitalize' },
  chartSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '24px' },
  sectionTitle: { fontSize: '16px', fontWeight: '600', color: '#f9fafb', margin: '0 0 16px 0' },
  scenarioSelector: { display: 'flex', gap: '8px', marginBottom: '16px' },
  scenarioButton: { padding: '6px 14px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '6px', color: '#9ca3af', fontSize: '12px', cursor: 'pointer' },
  scenarioButtonActive: { background: 'rgba(99,102,241,0.15)', borderColor: '#6366f1', color: '#818cf8' },
  taxSummary: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '24px' },
  taxComparison: { display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center' },
  taxBox: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '16px 24px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', flex: 1 },
  taxLabel: { fontSize: '12px', color: '#9ca3af' },
  taxValue: { fontSize: '24px', fontWeight: '700' },
  taxRate: { fontSize: '11px', color: '#6b7280' },
  taxArrow: { fontSize: '24px', color: '#6b7280' },
  recommendationsSection: { marginBottom: '24px' },
  recommendationCard: { padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', marginBottom: '12px' },
  priorityBadge: { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', marginBottom: '8px' },
  recTitle: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: '0 0 4px 0' },
  recDescription: { fontSize: '13px', color: '#9ca3af', margin: '0 0 8px 0', lineHeight: '1.5' },
  recImpact: { fontSize: '12px', color: '#10b981', fontWeight: '500' },
  sunsetWarning: { display: 'flex', gap: '12px', padding: '16px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', marginBottom: '24px' },
  warningTitle: { fontSize: '14px', fontWeight: '600', color: '#fbbf24', margin: '0 0 4px 0' },
  warningText: { fontSize: '13px', color: '#d1d5db', margin: 0, lineHeight: '1.5' },
  navLinks: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' },
  navLink: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '10px', color: '#d1d5db', fontSize: '14px', fontWeight: '500', cursor: 'pointer', transition: 'border-color 0.2s' },
};

export default PredictionDashboard;
