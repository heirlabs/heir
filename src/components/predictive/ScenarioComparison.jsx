import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip
} from 'recharts';
import {
  Layers, Plus, Trash2, Play, CheckCircle
} from 'lucide-react';
import { PredictionEngine } from '../../services/predictive/prediction-engine';

const engine = new PredictionEngine();

const PRESET_SCENARIOS = [
  { name: 'Current Plan', adjustments: {}, description: 'No changes to current estate plan' },
  { name: 'Aggressive Gifting', adjustments: { giftingRate: 2.0 }, description: 'Double the annual gifting program' },
  { name: 'Tax-Optimized', adjustments: { applyTopStrategies: true }, description: 'Apply top tax optimization strategies' },
  { name: 'Conservative Growth', adjustments: { returnMultiplier: 0.5 }, description: 'Shift to conservative portfolio allocation' },
  { name: 'High Growth', adjustments: { returnMultiplier: 1.5 }, description: 'Target higher-growth asset allocation' },
];

const SCENARIO_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

const ScenarioComparison = ({ formData }) => {
  const [selectedScenarios, setSelectedScenarios] = useState([0, 1, 2]);
  const [hasRun, setHasRun] = useState(false);

  const estate = useMemo(() => ({
    assets: formData?.assets || [],
    beneficiaries: formData?.beneficiaries || [],
    jurisdiction: formData?.jurisdiction || 'US-CA',
  }), [formData]);

  const comparison = useMemo(() => {
    if (!hasRun) return null;
    const strategies = selectedScenarios.map(idx => PRESET_SCENARIOS[idx]);
    return engine.compareStrategies(estate, strategies);
  }, [estate, selectedScenarios, hasRun]);

  const simulation = useMemo(() => {
    if (!hasRun) return null;
    const scenarios = selectedScenarios.map(idx => PRESET_SCENARIOS[idx]);
    return engine.simulate(estate, scenarios);
  }, [estate, selectedScenarios, hasRun]);

  const radarData = useMemo(() => {
    if (!comparison?.strategies) return [];
    const metrics = ['taxEfficiency', 'growthPotential', 'riskManagement', 'beneficiaryFit', 'diversification'];
    return metrics.map(metric => {
      const point = { metric: metric.replace(/([A-Z])/g, ' $1').trim() };
      comparison.strategies.forEach((s, idx) => {
        point[s.name] = Math.round((s.radarData[metric] || 0) * 100);
      });
      return point;
    });
  }, [comparison]);

  const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  const pct = (n) => `${(n * 100).toFixed(1)}%`;

  const toggleScenario = (idx) => {
    if (selectedScenarios.includes(idx)) {
      if (selectedScenarios.length > 2) {
        setSelectedScenarios(selectedScenarios.filter(i => i !== idx));
        setHasRun(false);
      }
    } else if (selectedScenarios.length < 3) {
      setSelectedScenarios([...selectedScenarios, idx]);
      setHasRun(false);
    }
  };

  const runComparison = () => {
    setHasRun(true);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Layers size={24} color="#06b6d4" />
        <div>
          <h2 style={styles.title}>Scenario Comparison</h2>
          <p style={styles.subtitle}>Compare up to 3 estate planning strategies side by side</p>
        </div>
      </div>

      <div style={styles.scenarioSelector}>
        <h3 style={styles.sectionTitle}>Select Scenarios (2-3)</h3>
        <div style={styles.presetGrid}>
          {PRESET_SCENARIOS.map((preset, idx) => {
            const isSelected = selectedScenarios.includes(idx);
            const colorIdx = selectedScenarios.indexOf(idx);
            return (
              <button
                key={idx}
                onClick={() => toggleScenario(idx)}
                style={{
                  ...styles.presetCard,
                  ...(isSelected ? {
                    borderColor: SCENARIO_COLORS[colorIdx],
                    background: `${SCENARIO_COLORS[colorIdx]}10`,
                  } : {}),
                }}
              >
                <div style={styles.presetHeader}>
                  <span style={styles.presetName}>{preset.name}</span>
                  {isSelected && (
                    <div style={{ ...styles.selectedDot, background: SCENARIO_COLORS[colorIdx] }} />
                  )}
                </div>
                <p style={styles.presetDesc}>{preset.description}</p>
              </button>
            );
          })}
        </div>
        <button onClick={runComparison} style={styles.runButton} disabled={selectedScenarios.length < 2}>
          <Play size={16} />
          Run Comparison
        </button>
      </div>

      {hasRun && comparison && (
        <>
          <div style={styles.radarSection}>
            <h3 style={styles.sectionTitle}>Strategy Radar</h3>
            {radarData.length > 0 && (
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart data={radarData} margin={{ top: 20, right: 40, bottom: 20, left: 40 }}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <PolarRadiusAxis tick={{ fontSize: 10, fill: '#6b7280' }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }} />
                  {comparison.strategies.map((s, idx) => (
                    <Radar
                      key={s.name}
                      name={s.name}
                      dataKey={s.name}
                      stroke={SCENARIO_COLORS[idx]}
                      fill={SCENARIO_COLORS[idx]}
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            )}
            <div style={styles.radarLegend}>
              {comparison.strategies.map((s, idx) => (
                <div key={s.name} style={styles.legendItem}>
                  <div style={{ ...styles.legendDot, background: SCENARIO_COLORS[idx] }} />
                  <span style={styles.legendLabel}>{s.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={styles.detailTable}>
            <h3 style={styles.sectionTitle}>Detailed Breakdown</h3>
            <div style={styles.tableContainer}>
              <div style={{ ...styles.tableHeaderRow, gridTemplateColumns: `200px repeat(${comparison.strategies.length}, 1fr)` }}>
                <span>Metric</span>
                {comparison.strategies.map((s, idx) => (
                  <span key={s.name} style={{ color: SCENARIO_COLORS[idx], fontWeight: '600' }}>{s.name}</span>
                ))}
              </div>

              <TableRow
                label="Estate Value"
                values={comparison.strategies.map(s => fmt(s.metrics.estateValue))}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
              />
              <TableRow
                label="Tax Burden"
                values={comparison.strategies.map(s => fmt(s.metrics.taxBurden))}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
                best="lowest"
                rawValues={comparison.strategies.map(s => s.metrics.taxBurden)}
              />
              <TableRow
                label="Net to Heirs"
                values={comparison.strategies.map(s => fmt(s.metrics.netToHeirs))}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
                best="highest"
                rawValues={comparison.strategies.map(s => s.metrics.netToHeirs)}
              />
              <TableRow
                label="Risk Score (VaR)"
                values={comparison.strategies.map(s => pct(s.metrics.riskScore))}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
                best="lowest"
                rawValues={comparison.strategies.map(s => s.metrics.riskScore)}
              />
              <TableRow
                label="Funding Ratio"
                values={comparison.strategies.map(s => pct(s.metrics.fundingRatio))}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
                best="highest"
                rawValues={comparison.strategies.map(s => s.metrics.fundingRatio)}
              />
              <TableRow
                label="Health Score"
                values={comparison.strategies.map(s => `${s.metrics.healthScore}/100`)}
                colors={SCENARIO_COLORS}
                cols={comparison.strategies.length}
                best="highest"
                rawValues={comparison.strategies.map(s => s.metrics.healthScore)}
              />
            </div>
          </div>

          <div style={styles.recommendations}>
            <h3 style={styles.sectionTitle}>Recommendation</h3>
            <div style={styles.recCards}>
              <div style={styles.recCard}>
                <CheckCircle size={16} color="#10b981" />
                <div>
                  <span style={styles.recLabel}>Best Overall</span>
                  <span style={styles.recValue}>{comparison.bestOverall}</span>
                </div>
              </div>
              <div style={styles.recCard}>
                <CheckCircle size={16} color="#6366f1" />
                <div>
                  <span style={styles.recLabel}>Best for Tax</span>
                  <span style={styles.recValue}>{comparison.bestForTax}</span>
                </div>
              </div>
              <div style={styles.recCard}>
                <CheckCircle size={16} color="#8b5cf6" />
                <div>
                  <span style={styles.recLabel}>Best for Growth</span>
                  <span style={styles.recValue}>{comparison.bestForGrowth}</span>
                </div>
              </div>
            </div>
          </div>

          {simulation && (
            <div style={styles.simulationSection}>
              <h3 style={styles.sectionTitle}>Simulation Results</h3>
              <div style={styles.simCards}>
                {simulation.scenarios.map((scenario, idx) => (
                  <motion.div
                    key={scenario.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    style={{
                      ...styles.simCard,
                      borderColor: scenario.name === simulation.bestScenario ? '#10b981' : 'var(--color-border)',
                    }}
                  >
                    {scenario.name === simulation.bestScenario && (
                      <div style={styles.bestBadge}>Best</div>
                    )}
                    <h4 style={styles.simName}>{scenario.name}</h4>
                    <div style={styles.simMetrics}>
                      <SimMetric label="Net to Heirs" value={fmt(scenario.netToHeirs)} />
                      <SimMetric label="Tax" value={fmt(scenario.optimizedTax)} />
                      <SimMetric label="Growth" value={pct(scenario.projectedGrowth)} positive={scenario.projectedGrowth > 0} />
                      <SimMetric label="Health" value={`${scenario.healthScore}/100`} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const TableRow = ({ label, values, colors, cols, best, rawValues }) => {
  let bestIdx = -1;
  if (best && rawValues) {
    if (best === 'highest') bestIdx = rawValues.indexOf(Math.max(...rawValues));
    else if (best === 'lowest') bestIdx = rawValues.indexOf(Math.min(...rawValues));
  }

  return (
    <div style={{ ...styles.tableRow, gridTemplateColumns: `200px repeat(${cols}, 1fr)` }}>
      <span style={styles.tableLabel}>{label}</span>
      {values.map((val, idx) => (
        <span key={idx} style={{
          ...styles.tableValue,
          fontWeight: bestIdx === idx ? '700' : '400',
          color: bestIdx === idx ? '#10b981' : '#d1d5db',
        }}>
          {val}
          {bestIdx === idx && ' ★'}
        </span>
      ))}
    </div>
  );
};

const SimMetric = ({ label, value, positive }) => (
  <div style={styles.simMetric}>
    <span style={styles.simMetricLabel}>{label}</span>
    <span style={{
      ...styles.simMetricValue,
      color: positive === true ? '#10b981' : positive === false ? '#ef4444' : '#f9fafb',
    }}>{value}</span>
  </div>
);

const styles = {
  container: { padding: '24px', maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' },
  title: { fontSize: '22px', fontWeight: '700', color: '#f9fafb', margin: '0 0 2px 0' },
  subtitle: { fontSize: '13px', color: '#9ca3af', margin: 0 },
  scenarioSelector: { marginBottom: '24px' },
  sectionTitle: { fontSize: '15px', fontWeight: '600', color: '#f9fafb', margin: '0 0 16px 0' },
  presetGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px', marginBottom: '16px' },
  presetCard: { padding: '14px', background: 'var(--color-surface)', border: '2px solid var(--color-border)', borderRadius: '10px', textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s' },
  presetHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' },
  presetName: { fontSize: '13px', fontWeight: '600', color: '#f9fafb' },
  selectedDot: { width: '10px', height: '10px', borderRadius: '50%' },
  presetDesc: { fontSize: '11px', color: '#6b7280', margin: 0, lineHeight: '1.4' },
  runButton: { display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' },
  radarSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  radarLegend: { display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '8px' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '6px' },
  legendDot: { width: '10px', height: '10px', borderRadius: '50%' },
  legendLabel: { fontSize: '12px', color: '#d1d5db' },
  detailTable: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  tableContainer: {},
  tableHeaderRow: { display: 'grid', padding: '10px 0', fontSize: '12px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)' },
  tableRow: { display: 'grid', padding: '10px 0', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.03)', alignItems: 'center' },
  tableLabel: { color: '#9ca3af' },
  tableValue: { color: '#d1d5db' },
  recommendations: { marginBottom: '20px' },
  recCards: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' },
  recCard: { display: 'flex', alignItems: 'center', gap: '10px', padding: '14px', background: 'var(--color-surface)', borderRadius: '10px', border: '1px solid var(--color-border)' },
  recLabel: { display: 'block', fontSize: '11px', color: '#6b7280' },
  recValue: { display: 'block', fontSize: '14px', fontWeight: '600', color: '#f9fafb' },
  simulationSection: {},
  simCards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' },
  simCard: { padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '2px solid var(--color-border)', position: 'relative' },
  bestBadge: { position: 'absolute', top: '8px', right: '8px', padding: '2px 8px', background: 'rgba(16,185,129,0.15)', color: '#10b981', borderRadius: '4px', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase' },
  simName: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: '0 0 12px 0' },
  simMetrics: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' },
  simMetric: {},
  simMetricLabel: { display: 'block', fontSize: '10px', color: '#6b7280', textTransform: 'uppercase' },
  simMetricValue: { display: 'block', fontSize: '15px', fontWeight: '600' },
};

export default ScenarioComparison;
