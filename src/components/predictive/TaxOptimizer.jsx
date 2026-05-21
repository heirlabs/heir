import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import {
  DollarSign, TrendingDown, Gift, Building, Clock, CheckCircle, ChevronDown, ChevronUp
} from 'lucide-react';
import { TaxOptimizer as TaxOptimizerService } from '../../services/predictive/tax-optimizer';

const taxService = new TaxOptimizerService();

const TaxOptimizerComponent = ({ formData }) => {
  const [expandedStrategy, setExpandedStrategy] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const estate = useMemo(() => ({
    assets: formData?.assets || [],
    beneficiaries: formData?.beneficiaries || [],
    jurisdiction: formData?.jurisdiction || 'US-CA',
  }), [formData]);

  const analysis = useMemo(() => taxService.calculateOptimalStructure(estate), [estate]);
  const giftingSchedule = useMemo(() => taxService.optimizeGiftingSchedule(estate), [estate]);
  const exemption = useMemo(() => taxService.calculateEstateExemption(estate), [estate]);

  const comparisonData = useMemo(() => [
    { name: 'Current', federal: analysis.currentTaxLiability.federal, state: analysis.currentTaxLiability.state },
    { name: 'Optimized', federal: analysis.optimizedTaxLiability.federal, state: analysis.optimizedTaxLiability.state },
  ], [analysis]);

  const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'strategies', label: 'Strategies' },
    { id: 'gifting', label: 'Gifting' },
    { id: 'exemptions', label: 'Exemptions' },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <DollarSign size={24} color="#10b981" />
        <div>
          <h2 style={styles.title}>Tax Optimization</h2>
          <p style={styles.subtitle}>Minimize estate tax through strategic planning</p>
        </div>
      </div>

      <div style={styles.tabs}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{ ...styles.tab, ...(activeTab === tab.id ? styles.tabActive : {}) }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          <div style={styles.comparisonSection}>
            <h3 style={styles.sectionTitle}>Current vs Optimized Tax Burden</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 13 }} />
                <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }}
                  formatter={(value) => [fmt(value), '']}
                />
                <Bar dataKey="federal" name="Federal Tax" stackId="tax" radius={[0, 0, 0, 0]}>
                  {comparisonData.map((_, idx) => (
                    <Cell key={idx} fill={idx === 0 ? '#ef4444' : '#10b981'} />
                  ))}
                </Bar>
                <Bar dataKey="state" name="State Tax" stackId="tax" radius={[4, 4, 0, 0]}>
                  {comparisonData.map((_, idx) => (
                    <Cell key={idx} fill={idx === 0 ? '#f87171' : '#34d399'} opacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <div style={styles.savingsBanner}>
              <TrendingDown size={20} color="#10b981" />
              <span style={styles.savingsText}>
                Potential savings: <strong style={{ color: '#10b981' }}>{fmt(analysis.totalSavings)}</strong>
              </span>
            </div>
          </div>

          <div style={styles.ratesRow}>
            <div style={styles.rateBox}>
              <span style={styles.rateLabel}>Current Effective Rate</span>
              <span style={{ ...styles.rateValue, color: '#ef4444' }}>{(analysis.effectiveTaxRate * 100).toFixed(1)}%</span>
            </div>
            <div style={styles.rateBox}>
              <span style={styles.rateLabel}>Optimized Effective Rate</span>
              <span style={{ ...styles.rateValue, color: '#10b981' }}>{(analysis.optimizedEffectiveRate * 100).toFixed(1)}%</span>
            </div>
            <div style={styles.rateBox}>
              <span style={styles.rateLabel}>Exemption Utilization</span>
              <div style={styles.utilizationBar}>
                <div style={{ ...styles.utilizationFill, width: `${Math.min(analysis.exemptionUtilization * 100, 100)}%` }} />
              </div>
              <span style={styles.rateSubtext}>{(analysis.exemptionUtilization * 100).toFixed(0)}%</span>
            </div>
          </div>
        </>
      )}

      {activeTab === 'strategies' && (
        <div style={styles.strategiesSection}>
          {analysis.strategies.map((strategy, idx) => (
            <motion.div
              key={strategy.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              style={styles.strategyCard}
            >
              <div
                style={styles.strategyHeader}
                onClick={() => setExpandedStrategy(expandedStrategy === idx ? null : idx)}
              >
                <div style={styles.strategyMain}>
                  <div style={{ ...styles.strategyRank, background: idx < 3 ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.1)' }}>
                    #{idx + 1}
                  </div>
                  <div>
                    <h4 style={styles.strategyName}>{strategy.name}</h4>
                    <div style={styles.strategyMeta}>
                      <span style={styles.complexityBadge}>{strategy.complexity}</span>
                      <span style={styles.timeframe}><Clock size={12} /> {strategy.timeframe}</span>
                    </div>
                  </div>
                </div>
                <div style={styles.strategySavings}>
                  <span style={styles.savingsAmount}>{fmt(strategy.estimatedSavings)}</span>
                  {expandedStrategy === idx ? <ChevronUp size={16} color="#6b7280" /> : <ChevronDown size={16} color="#6b7280" />}
                </div>
              </div>

              {expandedStrategy === idx && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  style={styles.strategyBody}
                >
                  <p style={styles.strategyDescription}>{strategy.description}</p>
                  {strategy.implementationSteps && (
                    <div style={styles.stepsSection}>
                      <h5 style={styles.stepsTitle}>Implementation Steps</h5>
                      {strategy.implementationSteps.map((step, stepIdx) => (
                        <div key={stepIdx} style={styles.step}>
                          <CheckCircle size={14} color="#6366f1" />
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {activeTab === 'gifting' && (
        <div style={styles.giftingSection}>
          <div style={styles.giftingHeader}>
            <Gift size={20} color="#8b5cf6" />
            <h3 style={styles.sectionTitle}>Optimal Gifting Schedule</h3>
          </div>

          <div style={styles.giftingStats}>
            <div style={styles.giftStat}>
              <span style={styles.giftStatLabel}>Annual Exclusion</span>
              <span style={styles.giftStatValue}>{fmt(giftingSchedule.annualExclusion)}/person</span>
            </div>
            <div style={styles.giftStat}>
              <span style={styles.giftStatLabel}>Total Annual Capacity</span>
              <span style={styles.giftStatValue}>{fmt(giftingSchedule.totalAnnualCapacity)}</span>
            </div>
            <div style={styles.giftStat}>
              <span style={styles.giftStatLabel}>10-Year Tax Savings</span>
              <span style={{ ...styles.giftStatValue, color: '#10b981' }}>{fmt(giftingSchedule.totalTaxSaved)}</span>
            </div>
            <div style={styles.giftStat}>
              <span style={styles.giftStatLabel}>Gift Splitting</span>
              <span style={styles.giftStatValue}>{giftingSchedule.giftSplitting ? 'Yes (married)' : 'No'}</span>
            </div>
          </div>

          <div style={styles.scheduleTable}>
            <div style={styles.tableHeader}>
              <span>Year</span>
              <span>Annual Gift</span>
              <span>Cumulative</span>
              <span>Tax Saved</span>
            </div>
            {giftingSchedule.schedule.map(row => (
              <div key={row.year} style={styles.tableRow}>
                <span>{row.year}</span>
                <span>{fmt(row.annualGift)}</span>
                <span>{fmt(row.cumulativeGifted)}</span>
                <span style={{ color: '#10b981' }}>{fmt(row.cumulativeTaxSaved)}</span>
              </div>
            ))}
          </div>

          {giftingSchedule.recommendations.map((rec, idx) => (
            <div key={idx} style={styles.recNote}>
              <CheckCircle size={14} color="#818cf8" />
              <span>{rec}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'exemptions' && (
        <div style={styles.exemptionSection}>
          <div style={styles.exemptionHeader}>
            <Building size={20} color="#6366f1" />
            <h3 style={styles.sectionTitle}>Estate Tax Exemptions</h3>
          </div>

          <div style={styles.exemptionCards}>
            <div style={styles.exemptionCard}>
              <span style={styles.exemptionLabel}>Federal Exemption</span>
              <span style={styles.exemptionValue}>{fmt(exemption.federal)}</span>
              <span style={styles.exemptionYear}>Tax Year {exemption.taxYear}</span>
            </div>
            {exemption.state && (
              <div style={styles.exemptionCard}>
                <span style={styles.exemptionLabel}>State Exemption</span>
                <span style={styles.exemptionValue}>{fmt(exemption.state)}</span>
                <span style={styles.exemptionYear}>{estate.jurisdiction}</span>
              </div>
            )}
            {exemption.portabilityAvailable && (
              <div style={styles.exemptionCard}>
                <span style={styles.exemptionLabel}>Portability Amount</span>
                <span style={styles.exemptionValue}>{fmt(exemption.portabilityAmount)}</span>
                <span style={styles.exemptionYear}>Deceased spouse unused</span>
              </div>
            )}
          </div>

          <div style={styles.exemptionUtilization}>
            <span style={styles.utilizationLabel}>Exemption Utilization</span>
            <div style={styles.bigUtilizationBar}>
              <div style={{
                ...styles.bigUtilizationFill,
                width: `${Math.min(analysis.exemptionUtilization * 100, 100)}%`,
                background: analysis.exemptionUtilization > 1 ? '#ef4444' : analysis.exemptionUtilization > 0.8 ? '#f59e0b' : '#10b981',
              }} />
            </div>
            <div style={styles.utilizationLabels}>
              <span>{fmt(0)}</span>
              <span>{fmt(analysis.currentEstateValue)} / {fmt(exemption.federal)}</span>
            </div>
          </div>

          {exemption.sunsetRisk && (
            <div style={styles.sunsetAlert}>
              <span style={styles.sunsetAlertTitle}>2026 Sunset Risk</span>
              <p style={styles.sunsetAlertText}>
                The federal exemption is projected to drop from {fmt(exemption.federal)} to approximately {fmt(7000000)} after 2025 when the TCJA provisions expire.
              </p>
            </div>
          )}

          {giftingSchedule.lifetimeExemption && (
            <div style={styles.lifetimeSection}>
              <h4 style={styles.lifetimeTitle}>Lifetime Gift Tax Exemption</h4>
              <div style={styles.lifetimeRow}>
                <span>Total Exemption</span>
                <span>{fmt(giftingSchedule.lifetimeExemption.total)}</span>
              </div>
              <div style={styles.lifetimeRow}>
                <span>Used</span>
                <span>{fmt(giftingSchedule.lifetimeExemption.used)}</span>
              </div>
              <div style={{ ...styles.lifetimeRow, color: '#10b981', fontWeight: '600' }}>
                <span>Remaining</span>
                <span>{fmt(giftingSchedule.lifetimeExemption.remaining)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: { padding: '24px', maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' },
  title: { fontSize: '22px', fontWeight: '700', color: '#f9fafb', margin: '0 0 2px 0' },
  subtitle: { fontSize: '13px', color: '#9ca3af', margin: 0 },
  tabs: { display: 'flex', gap: '4px', marginBottom: '24px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', padding: '4px' },
  tab: { flex: 1, padding: '8px 16px', background: 'transparent', border: 'none', borderRadius: '8px', color: '#9ca3af', fontSize: '13px', fontWeight: '500', cursor: 'pointer', transition: 'all 0.2s' },
  tabActive: { background: 'rgba(99,102,241,0.15)', color: '#818cf8' },
  comparisonSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  sectionTitle: { fontSize: '15px', fontWeight: '600', color: '#f9fafb', margin: '0 0 16px 0' },
  savingsBanner: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: 'rgba(16,185,129,0.08)', borderRadius: '10px', marginTop: '16px' },
  savingsText: { fontSize: '14px', color: '#d1d5db' },
  ratesRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' },
  rateBox: { padding: '16px', background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', textAlign: 'center' },
  rateLabel: { fontSize: '12px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  rateValue: { fontSize: '22px', fontWeight: '700' },
  rateSubtext: { fontSize: '12px', color: '#6b7280', display: 'block', marginTop: '4px' },
  utilizationBar: { height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden', margin: '8px 0 4px' },
  utilizationFill: { height: '100%', background: '#6366f1', borderRadius: '3px', transition: 'width 0.6s ease' },
  strategiesSection: { display: 'flex', flexDirection: 'column', gap: '10px' },
  strategyCard: { background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', overflow: 'hidden' },
  strategyHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', cursor: 'pointer' },
  strategyMain: { display: 'flex', alignItems: 'center', gap: '12px' },
  strategyRank: { width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', color: '#10b981' },
  strategyName: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: 0 },
  strategyMeta: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' },
  complexityBadge: { fontSize: '11px', padding: '1px 8px', borderRadius: '4px', background: 'rgba(99,102,241,0.1)', color: '#818cf8', textTransform: 'capitalize' },
  timeframe: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#6b7280' },
  strategySavings: { display: 'flex', alignItems: 'center', gap: '8px' },
  savingsAmount: { fontSize: '14px', fontWeight: '700', color: '#10b981' },
  strategyBody: { padding: '0 16px 16px', borderTop: '1px solid var(--color-border)' },
  strategyDescription: { fontSize: '13px', color: '#d1d5db', margin: '12px 0', lineHeight: '1.6' },
  stepsSection: { marginTop: '12px' },
  stepsTitle: { fontSize: '12px', fontWeight: '600', color: '#9ca3af', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.5px' },
  step: { display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '6px 0', fontSize: '13px', color: '#d1d5db' },
  giftingSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)' },
  giftingHeader: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' },
  giftingStats: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' },
  giftStat: { padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' },
  giftStatLabel: { fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  giftStatValue: { fontSize: '16px', fontWeight: '600', color: '#f9fafb' },
  scheduleTable: { marginBottom: '16px' },
  tableHeader: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', padding: '8px 12px', fontSize: '11px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)' },
  tableRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', padding: '10px 12px', fontSize: '13px', color: '#d1d5db', borderBottom: '1px solid rgba(255,255,255,0.03)' },
  recNote: { display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 0', fontSize: '13px', color: '#d1d5db' },
  exemptionSection: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)' },
  exemptionHeader: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' },
  exemptionCards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' },
  exemptionCard: { padding: '16px', background: 'rgba(99,102,241,0.05)', borderRadius: '10px', textAlign: 'center' },
  exemptionLabel: { fontSize: '12px', color: '#9ca3af', display: 'block', marginBottom: '4px' },
  exemptionValue: { fontSize: '20px', fontWeight: '700', color: '#f9fafb', display: 'block' },
  exemptionYear: { fontSize: '11px', color: '#6b7280', display: 'block', marginTop: '4px' },
  exemptionUtilization: { marginBottom: '20px' },
  utilizationLabel: { fontSize: '13px', color: '#d1d5db', display: 'block', marginBottom: '8px' },
  bigUtilizationBar: { height: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', overflow: 'hidden' },
  bigUtilizationFill: { height: '100%', borderRadius: '6px', transition: 'width 0.6s ease' },
  utilizationLabels: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6b7280', marginTop: '4px' },
  sunsetAlert: { padding: '14px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', marginBottom: '16px' },
  sunsetAlertTitle: { fontSize: '13px', fontWeight: '600', color: '#fbbf24', display: 'block', marginBottom: '4px' },
  sunsetAlertText: { fontSize: '12px', color: '#d1d5db', margin: 0, lineHeight: '1.5' },
  lifetimeSection: { padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px' },
  lifetimeTitle: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: '0 0 12px 0' },
  lifetimeRow: { display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px', color: '#d1d5db', borderBottom: '1px solid rgba(255,255,255,0.03)' },
};

export default TaxOptimizerComponent;
