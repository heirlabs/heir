import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  AreaChart, Area
} from 'recharts';
import {
  Users, GraduationCap, Heart, Home, ShoppingBag, ChevronDown, ChevronUp
} from 'lucide-react';
import { BeneficiaryAnalyzer } from '../../services/predictive/beneficiary-analyzer';

const analyzer = new BeneficiaryAnalyzer();

const CATEGORY_COLORS = {
  education: '#6366f1',
  healthcare: '#ec4899',
  housing: '#f59e0b',
  living: '#10b981',
};

const CATEGORY_ICONS = {
  education: GraduationCap,
  healthcare: Heart,
  housing: Home,
  living: ShoppingBag,
};

const BeneficiaryNeedChart = ({ formData }) => {
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);
  const [projectionYears, setProjectionYears] = useState(10);

  const beneficiaries = formData?.beneficiaries || [];

  const assessments = useMemo(
    () => beneficiaries.map(b => ({ beneficiary: b, assessment: analyzer.assessNeeds(b) })),
    [beneficiaries]
  );

  const allocation = useMemo(
    () => analyzer.calculateOptimalAllocation(beneficiaries),
    [beneficiaries]
  );

  const rankings = useMemo(
    () => analyzer.rankBeneficiariesByNeed(beneficiaries),
    [beneficiaries]
  );

  const stackedData = useMemo(() => {
    return assessments.map(({ assessment }) => ({
      name: assessment.beneficiary.name,
      education: assessment.needs.education.lifetimeCost,
      healthcare: assessment.needs.healthcare.lifetimeCost,
      housing: assessment.needs.housing.lifetimeCost,
      living: assessment.needs.living.lifetimeCost,
    }));
  }, [assessments]);

  const allocationPieData = useMemo(() => {
    return allocation.allocations?.map((a, idx) => ({
      name: a.beneficiary.name,
      value: a.recommendedPercentage,
      fill: ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'][idx % 6],
    })) || [];
  }, [allocation]);

  const projectionData = useMemo(() => {
    if (expandedBeneficiary === null) return [];
    const ben = beneficiaries[expandedBeneficiary];
    if (!ben) return [];
    const future = analyzer.predictFutureNeeds(ben, projectionYears);
    return future.projections;
  }, [expandedBeneficiary, beneficiaries, projectionYears]);

  const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  if (beneficiaries.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <Users size={48} color="#6b7280" />
          <p style={styles.emptyText}>Add beneficiaries to see need analysis</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Users size={24} color="#ec4899" />
        <div>
          <h2 style={styles.title}>Beneficiary Need Analysis</h2>
          <p style={styles.subtitle}>Projected financial needs and optimal allocation</p>
        </div>
      </div>

      <div style={styles.chartCard}>
        <h3 style={styles.sectionTitle}>Needs by Category</h3>
        <div style={styles.legend}>
          {Object.entries(CATEGORY_COLORS).map(([cat, color]) => {
            const Icon = CATEGORY_ICONS[cat];
            return (
              <div key={cat} style={styles.legendItem}>
                <Icon size={12} color={color} />
                <div style={{ ...styles.legendDot, background: color }} />
                <span style={styles.legendLabel}>{cat}</span>
              </div>
            );
          })}
        </div>
        {stackedData.length > 0 && (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stackedData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`} />
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }}
                formatter={(value) => [fmt(value), '']}
              />
              <Bar dataKey="education" stackId="needs" fill={CATEGORY_COLORS.education} name="Education" />
              <Bar dataKey="healthcare" stackId="needs" fill={CATEGORY_COLORS.healthcare} name="Healthcare" />
              <Bar dataKey="housing" stackId="needs" fill={CATEGORY_COLORS.housing} name="Housing" />
              <Bar dataKey="living" stackId="needs" fill={CATEGORY_COLORS.living} name="Living" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={styles.twoColumns}>
        <div style={styles.chartCard}>
          <h3 style={styles.sectionTitle}>Recommended Allocation</h3>
          {allocationPieData.length > 0 && (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={allocationPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {allocationPieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }}
                  formatter={(value) => [`${value.toFixed(1)}%`, '']}
                />
                <Legend formatter={(value) => <span style={{ color: '#d1d5db', fontSize: '12px' }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div style={styles.chartCard}>
          <h3 style={styles.sectionTitle}>Priority Ranking</h3>
          <div style={styles.rankingList}>
            {rankings.map((r, idx) => (
              <div key={idx} style={styles.rankItem}>
                <div style={{
                  ...styles.rankBadge,
                  background: idx === 0 ? 'rgba(239,68,68,0.15)' : idx === 1 ? 'rgba(245,158,11,0.15)' : 'rgba(107,114,128,0.1)',
                  color: idx === 0 ? '#f87171' : idx === 1 ? '#fbbf24' : '#9ca3af',
                }}>
                  #{r.rank}
                </div>
                <div style={styles.rankInfo}>
                  <span style={styles.rankName}>{r.beneficiary.name}</span>
                  <span style={styles.rankMeta}>{r.beneficiary.stage} · {r.urgency}</span>
                </div>
                <div style={styles.rankNeed}>
                  <span style={styles.rankNeedValue}>{fmt(r.annualNeed)}</span>
                  <span style={styles.rankNeedLabel}>/year</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.beneficiaryCards}>
        <h3 style={styles.sectionTitle}>Individual Analysis</h3>
        {assessments.map(({ beneficiary, assessment }, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            style={styles.benCard}
          >
            <div
              style={styles.benHeader}
              onClick={() => setExpandedBeneficiary(expandedBeneficiary === idx ? null : idx)}
            >
              <div style={styles.benInfo}>
                <h4 style={styles.benName}>{assessment.beneficiary.name}</h4>
                <span style={styles.benMeta}>
                  Age {assessment.beneficiary.age} · {assessment.beneficiary.stage} · {assessment.beneficiary.relationship}
                </span>
              </div>
              <div style={styles.benSummary}>
                <span style={{
                  ...styles.urgencyBadge,
                  background: assessment.summary.urgency === 'critical' ? 'rgba(239,68,68,0.15)' : assessment.summary.urgency === 'high' ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.1)',
                  color: assessment.summary.urgency === 'critical' ? '#f87171' : assessment.summary.urgency === 'high' ? '#fbbf24' : '#818cf8',
                }}>
                  {assessment.summary.urgency}
                </span>
                <span style={styles.benTotal}>{fmt(assessment.summary.totalLifetime)}</span>
                {expandedBeneficiary === idx ? <ChevronUp size={16} color="#6b7280" /> : <ChevronDown size={16} color="#6b7280" />}
              </div>
            </div>

            {expandedBeneficiary === idx && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                style={styles.benExpanded}
              >
                <div style={styles.needsGrid}>
                  {Object.entries(assessment.needs).map(([cat, need]) => {
                    const Icon = CATEGORY_ICONS[cat];
                    return (
                      <div key={cat} style={styles.needCard}>
                        <Icon size={16} color={CATEGORY_COLORS[cat]} />
                        <span style={styles.needCat}>{cat}</span>
                        <span style={styles.needImmediate}>{fmt(need.immediateNeed)}/yr</span>
                        <span style={styles.needLifetime}>Lifetime: {fmt(need.lifetimeCost)}</span>
                      </div>
                    );
                  })}
                </div>

                {projectionData.length > 0 && (
                  <div style={styles.projectionChart}>
                    <div style={styles.projectionHeader}>
                      <h4 style={styles.projectionTitle}>Projected Needs Timeline</h4>
                      <div style={styles.yearButtons}>
                        {[5, 10, 20].map(y => (
                          <button
                            key={y}
                            onClick={() => setProjectionYears(y)}
                            style={{ ...styles.yearBtn, ...(projectionYears === y ? styles.yearBtnActive : {}) }}
                          >
                            {y}yr
                          </button>
                        ))}
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="age" stroke="#6b7280" tick={{ fontSize: 11 }} label={{ value: 'Age', position: 'insideBottom', offset: -5, fill: '#6b7280', fontSize: 11 }} />
                        <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb' }} formatter={(value) => [fmt(value), '']} />
                        <Area type="monotone" dataKey="education" stackId="1" fill={CATEGORY_COLORS.education} stroke={CATEGORY_COLORS.education} fillOpacity={0.6} />
                        <Area type="monotone" dataKey="healthcare" stackId="1" fill={CATEGORY_COLORS.healthcare} stroke={CATEGORY_COLORS.healthcare} fillOpacity={0.6} />
                        <Area type="monotone" dataKey="housing" stackId="1" fill={CATEGORY_COLORS.housing} stroke={CATEGORY_COLORS.housing} fillOpacity={0.6} />
                        <Area type="monotone" dataKey="living" stackId="1" fill={CATEGORY_COLORS.living} stroke={CATEGORY_COLORS.living} fillOpacity={0.6} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {allocation.deviations && (
                  <div style={styles.deviationNote}>
                    {(() => {
                      const dev = allocation.deviations.find(d => d.name === assessment.beneficiary.name);
                      if (!dev || dev.current === null) return null;
                      const diff = dev.recommended - dev.current;
                      if (Math.abs(diff) < 2) return <span style={{ color: '#10b981' }}>Allocation is well-aligned with needs.</span>;
                      return (
                        <span style={{ color: diff > 0 ? '#f59e0b' : '#818cf8' }}>
                          {diff > 0
                            ? `Consider increasing allocation by ${diff.toFixed(1)}% (currently ${dev.current}%, recommended ${dev.recommended.toFixed(1)}%)`
                            : `Could reduce allocation by ${Math.abs(diff).toFixed(1)}% (currently ${dev.current}%, recommended ${dev.recommended.toFixed(1)}%)`
                          }
                        </span>
                      );
                    })()}
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  container: { padding: '24px', maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' },
  title: { fontSize: '22px', fontWeight: '700', color: '#f9fafb', margin: '0 0 2px 0' },
  subtitle: { fontSize: '13px', color: '#9ca3af', margin: 0 },
  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: '16px' },
  emptyText: { color: '#9ca3af', fontSize: '14px' },
  chartCard: { padding: '20px', background: 'var(--color-surface)', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' },
  sectionTitle: { fontSize: '15px', fontWeight: '600', color: '#f9fafb', margin: '0 0 16px 0' },
  legend: { display: 'flex', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '4px' },
  legendDot: { width: '8px', height: '8px', borderRadius: '2px' },
  legendLabel: { fontSize: '12px', color: '#9ca3af', textTransform: 'capitalize' },
  twoColumns: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '20px', marginBottom: '20px' },
  rankingList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  rankItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' },
  rankBadge: { width: '28px', height: '28px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700', flexShrink: 0 },
  rankInfo: { flex: 1 },
  rankName: { display: 'block', fontSize: '13px', fontWeight: '500', color: '#f9fafb' },
  rankMeta: { display: 'block', fontSize: '11px', color: '#6b7280' },
  rankNeed: { textAlign: 'right' },
  rankNeedValue: { display: 'block', fontSize: '14px', fontWeight: '600', color: '#f9fafb' },
  rankNeedLabel: { fontSize: '10px', color: '#6b7280' },
  beneficiaryCards: { marginBottom: '20px' },
  benCard: { background: 'var(--color-surface)', borderRadius: '12px', border: '1px solid var(--color-border)', marginBottom: '10px', overflow: 'hidden' },
  benHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', cursor: 'pointer' },
  benInfo: { flex: 1 },
  benName: { fontSize: '14px', fontWeight: '600', color: '#f9fafb', margin: 0 },
  benMeta: { fontSize: '12px', color: '#6b7280' },
  benSummary: { display: 'flex', alignItems: 'center', gap: '10px' },
  urgencyBadge: { padding: '2px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '600', textTransform: 'uppercase' },
  benTotal: { fontSize: '14px', fontWeight: '600', color: '#d1d5db' },
  benExpanded: { padding: '0 16px 16px', borderTop: '1px solid var(--color-border)' },
  needsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginTop: '12px', marginBottom: '16px' },
  needCard: { padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', textAlign: 'center' },
  needCat: { display: 'block', fontSize: '11px', color: '#9ca3af', textTransform: 'capitalize', marginTop: '4px' },
  needImmediate: { display: 'block', fontSize: '14px', fontWeight: '600', color: '#f9fafb', marginTop: '4px' },
  needLifetime: { display: 'block', fontSize: '10px', color: '#6b7280', marginTop: '2px' },
  projectionChart: { marginBottom: '12px' },
  projectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  projectionTitle: { fontSize: '13px', fontWeight: '600', color: '#d1d5db', margin: 0 },
  yearButtons: { display: 'flex', gap: '4px' },
  yearBtn: { padding: '3px 10px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '4px', color: '#6b7280', fontSize: '11px', cursor: 'pointer' },
  yearBtnActive: { background: 'rgba(99,102,241,0.15)', borderColor: '#6366f1', color: '#818cf8' },
  deviationNote: { padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', fontSize: '12px', lineHeight: '1.5' },
};

export default BeneficiaryNeedChart;
