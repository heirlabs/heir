import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, Download, CheckCircle, AlertTriangle,
  AlertCircle, Clock, TrendingUp, Shield, ChevronDown, ChevronUp
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Area, AreaChart
} from 'recharts';
import ComplianceEngine from '../../services/compliance/compliance-engine';

const engine = new ComplianceEngine();

const STATUS_CONFIG = {
  compliant: { color: '#22c55e', icon: CheckCircle, label: 'Compliant' },
  compliant_with_warnings: { color: '#eab308', icon: AlertCircle, label: 'Compliant (Warnings)' },
  needs_attention: { color: '#f97316', icon: AlertTriangle, label: 'Needs Attention' },
  non_compliant: { color: '#ef4444', icon: AlertTriangle, label: 'Non-Compliant' }
};

const SEVERITY_COLORS = { critical: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e' };

function SectionHeader({ title, icon: Icon, expanded, onToggle, badge }) {
  return (
    <button
      onClick={onToggle}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
        padding: '1rem 1.25rem', background: 'rgba(255,255,255,0.02)',
        border: 'none', borderBottom: '1px solid var(--color-border)',
        cursor: 'pointer', color: 'var(--color-text)'
      }}
    >
      <Icon size={18} color="#cfb53b" />
      <span style={{ flex: 1, textAlign: 'left', fontSize: '1rem', fontWeight: '600' }}>{title}</span>
      {badge !== undefined && (
        <span style={{
          fontSize: '0.75rem', fontWeight: '600', padding: '0.125rem 0.5rem',
          borderRadius: '100px', background: badge > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
          color: badge > 0 ? '#ef4444' : '#22c55e'
        }}>
          {badge}
        </span>
      )}
      {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
    </button>
  );
}

function IssueItem({ issue }) {
  const color = SEVERITY_COLORS[issue.severity] || '#eab308';
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
      padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.02)'
    }}>
      <AlertTriangle size={16} color={color} style={{ flexShrink: 0, marginTop: '0.125rem' }} />
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text)' }}>{issue.title}</span>
          <span style={{
            fontSize: '0.65rem', fontWeight: '600', padding: '0.0625rem 0.375rem',
            borderRadius: '100px', background: `${color}15`, color,
            textTransform: 'uppercase'
          }}>
            {issue.severity}
          </span>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>{issue.description}</div>
        {issue.resolution && (
          <div style={{
            fontSize: '0.8rem', color: '#cfb53b', marginTop: '0.375rem',
            display: 'flex', alignItems: 'flex-start', gap: '0.25rem'
          }}>
            <span style={{ fontWeight: '600' }}>Fix:</span> {issue.resolution}
          </div>
        )}
        {issue.deadline && (
          <div style={{ fontSize: '0.75rem', color, marginTop: '0.25rem' }}>
            Deadline: {new Date(issue.deadline).toLocaleDateString()}
          </div>
        )}
      </div>
    </div>
  );
}

function PassedItem({ text }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      padding: '0.375rem 1.25rem', fontSize: '0.8rem', color: 'var(--color-text-muted)'
    }}>
      <CheckCircle size={14} color="#22c55e" />
      {text}
    </div>
  );
}

function ComplianceTrendChart({ data }) {
  if (!data || data.length < 2) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
        Insufficient data for trend chart. Run more compliance checks to see historical trends.
      </div>
    );
  }

  const chartData = data.map(entry => ({
    date: new Date(entry.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: entry.score,
    issues: entry.issueCount,
    warnings: entry.warningCount
  }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#cfb53b" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#cfb53b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" fontSize={11} />
        <YAxis stroke="rgba(255,255,255,0.3)" fontSize={11} domain={[0, 100]} />
        <Tooltip
          contentStyle={{
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: '8px', fontSize: '0.8rem'
          }}
        />
        <Area type="monotone" dataKey="score" stroke="#cfb53b" fill="url(#scoreGradient)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function ComplianceReport({ estate }) {
  const [expandedSections, setExpandedSections] = useState(new Set(['summary', 'issues']));

  const report = useMemo(() => {
    if (!estate) return null;
    return engine.getComplianceReport(estate);
  }, [estate]);

  const toggleSection = (section) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  };

  const handleExportPDF = () => {
    if (!report) return;
    const lines = [];
    lines.push('HEIR.ES COMPLIANCE REPORT');
    lines.push('='.repeat(40));
    lines.push(`Estate: ${report.estateName}`);
    lines.push(`Jurisdiction: ${report.jurisdictionName}`);
    lines.push(`Generated: ${new Date(report.generatedAt).toLocaleString()}`);
    lines.push(`Overall Score: ${report.summary.overallScore}/100`);
    lines.push(`Status: ${report.summary.status.replace(/_/g, ' ')}`);
    lines.push('');
    lines.push('SUMMARY');
    lines.push('-'.repeat(20));
    lines.push(`Critical Issues: ${report.summary.criticalIssues}`);
    lines.push(`High Issues: ${report.summary.highIssues}`);
    lines.push(`Total Issues: ${report.summary.totalIssues}`);
    lines.push(`Warnings: ${report.summary.warnings}`);
    lines.push(`Passed Checks: ${report.summary.passedChecks}`);
    lines.push('');

    for (const cat of report.categoryBreakdown) {
      lines.push(`${cat.label}: ${cat.score}/100 (weight: ${Math.round(cat.weight * 100)}%)`);
      for (const issue of cat.issues) {
        lines.push(`  [${issue.severity.toUpperCase()}] ${issue.title}`);
        lines.push(`    ${issue.description}`);
        if (issue.resolution) lines.push(`    Fix: ${issue.resolution}`);
      }
      for (const warning of cat.warnings) {
        lines.push(`  [WARNING] ${warning.title}: ${warning.description}`);
      }
      for (const passed of cat.passed) {
        lines.push(`  [PASS] ${passed}`);
      }
      lines.push('');
    }

    if (report.actionItems.length > 0) {
      lines.push('ACTION ITEMS');
      lines.push('-'.repeat(20));
      for (const item of report.actionItems) {
        lines.push(`${item.priority}. [${item.type.toUpperCase()}] ${item.title}`);
        lines.push(`   ${item.description}`);
        if (item.deadline) lines.push(`   Deadline: ${new Date(item.deadline).toLocaleDateString()}`);
      }
    }

    lines.push('');
    lines.push('DISCLAIMER: This report is generated by HEIR.ES for informational purposes.');
    lines.push('It does not constitute legal advice. Consult a qualified attorney.');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compliance-report-${estate.id || 'estate'}-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const styles = {
    container: { maxWidth: '900px', margin: '0 auto', padding: '1.5rem' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' },
    title: {
      fontSize: '1.3rem', fontWeight: '700', color: 'var(--color-text)',
      display: 'flex', alignItems: 'center', gap: '0.75rem'
    },
    exportBtn: {
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      background: 'rgba(207,181,59,0.1)', border: '1px solid rgba(207,181,59,0.3)',
      borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer',
      color: '#cfb53b', fontSize: '0.85rem'
    },
    summaryGrid: {
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
      gap: '0.75rem', marginBottom: '1.5rem'
    },
    summaryCard: (color) => ({
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '12px', padding: '1rem', textAlign: 'center',
      borderTop: `3px solid ${color}`
    }),
    summaryValue: (color) => ({
      fontSize: '1.75rem', fontWeight: '700', color, marginBottom: '0.125rem'
    }),
    summaryLabel: { fontSize: '0.75rem', color: 'var(--color-text-muted)' },
    card: {
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '16px', overflow: 'hidden', marginBottom: '1rem'
    },
    categoryScore: (score) => ({
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--color-border)'
    }),
    scoreBar: { height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', flex: 1, margin: '0 1rem' },
    emptyState: {
      textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)'
    }
  };

  if (!estate || !report) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.card, ...styles.emptyState }}>
          <Shield size={48} color="var(--color-text-subtle)" style={{ margin: '0 auto 1rem' }} />
          <p>Select an estate to generate a compliance report.</p>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[report.summary.status] || STATUS_CONFIG.needs_attention;
  const StatusIcon = statusConfig.icon;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>
          <FileText size={24} color="#cfb53b" />
          Compliance Report
        </h2>
        <button style={styles.exportBtn} onClick={handleExportPDF}>
          <Download size={16} /> Export
        </button>
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        padding: '1rem 1.25rem', borderRadius: '12px', marginBottom: '1.5rem',
        background: `${statusConfig.color}10`, border: `1px solid ${statusConfig.color}30`
      }}>
        <StatusIcon size={24} color={statusConfig.color} />
        <div>
          <div style={{ fontSize: '1rem', fontWeight: '600', color: statusConfig.color }}>{statusConfig.label}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {report.estateName} &middot; {report.jurisdictionName} &middot; Generated {new Date(report.generatedAt).toLocaleDateString()}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: statusConfig.color }}>{report.summary.overallScore}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>out of 100</div>
        </div>
      </div>

      <div style={styles.summaryGrid}>
        <div style={styles.summaryCard('#ef4444')}>
          <div style={styles.summaryValue('#ef4444')}>{report.summary.criticalIssues}</div>
          <div style={styles.summaryLabel}>Critical</div>
        </div>
        <div style={styles.summaryCard('#f97316')}>
          <div style={styles.summaryValue('#f97316')}>{report.summary.highIssues}</div>
          <div style={styles.summaryLabel}>High</div>
        </div>
        <div style={styles.summaryCard('#eab308')}>
          <div style={styles.summaryValue('#eab308')}>{report.summary.warnings}</div>
          <div style={styles.summaryLabel}>Warnings</div>
        </div>
        <div style={styles.summaryCard('#22c55e')}>
          <div style={styles.summaryValue('#22c55e')}>{report.summary.passedChecks}</div>
          <div style={styles.summaryLabel}>Passed</div>
        </div>
      </div>

      {report.categoryBreakdown.map(cat => {
        const isExpanded = expandedSections.has(cat.category);
        const barColor = cat.score >= 80 ? '#22c55e' : cat.score >= 60 ? '#eab308' : cat.score >= 40 ? '#f97316' : '#ef4444';

        return (
          <div key={cat.category} style={styles.card}>
            <SectionHeader
              title={cat.label}
              icon={cat.score >= 80 ? CheckCircle : cat.score >= 40 ? AlertCircle : AlertTriangle}
              expanded={isExpanded}
              onToggle={() => toggleSection(cat.category)}
              badge={cat.issues.length + cat.warnings.length}
            />

            <div style={styles.categoryScore(cat.score)}>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', minWidth: '3rem' }}>{cat.score}%</span>
              <div style={styles.scoreBar}>
                <motion.div
                  style={{ height: '100%', borderRadius: 3, background: barColor }}
                  initial={{ width: 0 }}
                  animate={{ width: `${cat.score}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>
                Weight: {Math.round(cat.weight * 100)}%
              </span>
            </div>

            {isExpanded && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {cat.issues.map(issue => (
                  <IssueItem key={issue.id} issue={issue} />
                ))}
                {cat.warnings.map(warning => (
                  <IssueItem key={warning.id} issue={warning} />
                ))}
                {cat.passed.map((text, i) => (
                  <PassedItem key={i} text={text} />
                ))}
                {cat.issues.length === 0 && cat.warnings.length === 0 && cat.passed.length === 0 && (
                  <div style={{ padding: '0.75rem 1.25rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                    No items to display in this category.
                  </div>
                )}
              </motion.div>
            )}
          </div>
        );
      })}

      <div style={styles.card}>
        <SectionHeader
          title="Compliance Trend"
          icon={TrendingUp}
          expanded={expandedSections.has('trend')}
          onToggle={() => toggleSection('trend')}
        />
        {expandedSections.has('trend') && (
          <div style={{ padding: '1rem' }}>
            <ComplianceTrendChart data={report.timeline} />
          </div>
        )}
      </div>

      {report.actionItems.length > 0 && (
        <div style={styles.card}>
          <SectionHeader
            title="Action Items"
            icon={Clock}
            expanded={expandedSections.has('actions')}
            onToggle={() => toggleSection('actions')}
            badge={report.actionItems.length}
          />
          {expandedSections.has('actions') && (
            <div>
              {report.actionItems.map(item => (
                <div key={item.id} style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.75rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.02)'
                }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(207,181,59,0.1)', color: '#cfb53b',
                    fontSize: '0.75rem', fontWeight: '700', flexShrink: 0
                  }}>
                    {item.priority}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text)' }}>{item.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{item.description}</div>
                  </div>
                  {item.deadline && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', flexShrink: 0 }}>
                      {new Date(item.deadline).toLocaleDateString()}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{
        textAlign: 'center', marginTop: '1.5rem', fontSize: '0.75rem',
        color: 'var(--color-text-subtle)', lineHeight: 1.5
      }}>
        This report is generated by HEIR.ES for informational purposes only and does not constitute legal advice.
        <br />Consult a qualified estate planning attorney for professional guidance.
        {report.nextReviewDate && (
          <div style={{ marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
            Next recommended review: {new Date(report.nextReviewDate).toLocaleDateString()}
          </div>
        )}
      </div>
    </div>
  );
}
