import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, AlertCircle, Info, CheckCircle,
  ChevronDown, ChevronUp, X, Bell, Filter, MapPin
} from 'lucide-react';

const SEVERITY_CONFIG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', icon: AlertTriangle, label: 'Critical' },
  high: { color: '#f97316', bg: 'rgba(249,115,22,0.1)', border: 'rgba(249,115,22,0.3)', icon: AlertCircle, label: 'High' },
  medium: { color: '#eab308', bg: 'rgba(234,179,8,0.1)', border: 'rgba(234,179,8,0.3)', icon: Info, label: 'Medium' },
  low: { color: '#22c55e', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.3)', icon: CheckCircle, label: 'Low' }
};

const CATEGORY_LABELS = {
  tax_rate: 'Tax Rate',
  exemption_amount: 'Exemption Amount',
  filing_requirement: 'Filing Requirement',
  inheritance_law: 'Inheritance Law',
  probate_rule: 'Probate Rule',
  beneficiary_rule: 'Beneficiary Rule',
  reporting_requirement: 'Reporting',
  trust_regulation: 'Trust Regulation'
};

function ChangeCard({ change, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const config = SEVERITY_CONFIG[change.severity] || SEVERITY_CONFIG.low;
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
      style={{
        background: 'var(--color-surface)',
        border: `1px solid var(--color-border)`,
        borderLeft: `4px solid ${config.color}`,
        borderRadius: '12px',
        marginBottom: '0.75rem',
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          padding: '1rem 1.25rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.75rem'
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <Icon size={20} color={config.color} style={{ flexShrink: 0, marginTop: '0.125rem' }} />

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
            <span style={{
              fontSize: '0.7rem', fontWeight: '600', padding: '0.125rem 0.5rem',
              borderRadius: '100px', background: config.bg, color: config.color,
              border: `1px solid ${config.border}`
            }}>
              {config.label}
            </span>
            <span style={{
              fontSize: '0.7rem', padding: '0.125rem 0.5rem',
              borderRadius: '100px', background: 'rgba(207,181,59,0.1)',
              color: '#cfb53b', border: '1px solid rgba(207,181,59,0.3)'
            }}>
              {CATEGORY_LABELS[change.category] || change.category}
            </span>
            <span style={{
              fontSize: '0.7rem', padding: '0.125rem 0.5rem',
              borderRadius: '100px', background: 'rgba(99,102,241,0.1)',
              color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)',
              display: 'flex', alignItems: 'center', gap: '0.25rem'
            }}>
              <MapPin size={10} /> {change.jurisdictionName || change.jurisdiction}
            </span>
          </div>

          <div style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--color-text)' }}>
            {change.title}
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            {change.description.length > 150 && !expanded
              ? change.description.slice(0, 150) + '...'
              : change.description}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {change.priorityScore && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
              P{change.priorityScore}
            </span>
          )}
          {expanded ? <ChevronUp size={16} color="var(--color-text-muted)" /> : <ChevronDown size={16} color="var(--color-text-muted)" />}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '0 1.25rem 1.25rem',
              borderTop: '1px solid var(--color-border)',
              paddingTop: '1rem'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.25rem' }}>Effective Date</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>
                    {change.effectiveDate ? new Date(change.effectiveDate).toLocaleDateString() : 'TBD'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.25rem' }}>Detected</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>
                    {change.detectedDate ? new Date(change.detectedDate).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>
                {change.previousValue !== null && change.previousValue !== undefined && (
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.25rem' }}>Previous Value</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>
                      {typeof change.previousValue === 'object'
                        ? JSON.stringify(change.previousValue)
                        : typeof change.previousValue === 'number'
                          ? '$' + change.previousValue.toLocaleString()
                          : String(change.previousValue)}
                    </div>
                  </div>
                )}
                {change.newValue !== null && change.newValue !== undefined && (
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.25rem' }}>New Value</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>
                      {typeof change.newValue === 'object'
                        ? JSON.stringify(change.newValue)
                        : typeof change.newValue === 'number'
                          ? '$' + change.newValue.toLocaleString()
                          : String(change.newValue)}
                    </div>
                  </div>
                )}
              </div>

              {change.source && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.25rem' }}>Source</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>{change.source}</div>
                </div>
              )}

              {change.actionRequired && (
                <div style={{
                  background: 'rgba(207,181,59,0.05)',
                  border: '1px solid rgba(207,181,59,0.2)',
                  borderRadius: '8px', padding: '0.75rem', marginBottom: '0.75rem'
                }}>
                  <div style={{ fontSize: '0.75rem', color: '#cfb53b', fontWeight: '600', marginBottom: '0.25rem' }}>Action Required</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>{change.actionRequired}</div>
                </div>
              )}

              {change.tags && change.tags.length > 0 && (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {change.tags.map(tag => (
                    <span key={tag} style={{
                      fontSize: '0.7rem', padding: '0.125rem 0.5rem',
                      borderRadius: '100px', background: 'rgba(255,255,255,0.05)',
                      color: 'var(--color-text-subtle)'
                    }}>
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                {onDismiss && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDismiss(change.id); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.25rem',
                      background: 'none', border: '1px solid var(--color-border)',
                      borderRadius: '6px', padding: '0.375rem 0.75rem',
                      color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: '0.8rem'
                    }}
                  >
                    <X size={12} /> Dismiss
                  </button>
                )}
                <button
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.25rem',
                    background: 'rgba(207,181,59,0.1)',
                    border: '1px solid rgba(207,181,59,0.3)',
                    borderRadius: '6px', padding: '0.375rem 0.75rem',
                    color: '#cfb53b', cursor: 'pointer', fontSize: '0.8rem'
                  }}
                >
                  <CheckCircle size={12} /> Acknowledge
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function RegulatoryFeed({ changes = [], estate }) {
  const [filter, setFilter] = useState('all');
  const [dismissed, setDismissed] = useState(new Set());

  const filteredChanges = changes.filter(c => {
    if (dismissed.has(c.id)) return false;
    if (filter === 'all') return true;
    return c.severity === filter;
  });

  const severityCounts = {
    critical: changes.filter(c => c.severity === 'critical' && !dismissed.has(c.id)).length,
    high: changes.filter(c => c.severity === 'high' && !dismissed.has(c.id)).length,
    medium: changes.filter(c => c.severity === 'medium' && !dismissed.has(c.id)).length,
    low: changes.filter(c => c.severity === 'low' && !dismissed.has(c.id)).length
  };

  const handleDismiss = (changeId) => {
    setDismissed(prev => new Set([...prev, changeId]));
  };

  const styles = {
    container: { maxWidth: '800px' },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      marginBottom: '1rem'
    },
    title: {
      fontSize: '1.1rem', fontWeight: '600', color: 'var(--color-text)',
      display: 'flex', alignItems: 'center', gap: '0.5rem'
    },
    filters: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' },
    filterBtn: (active, color) => ({
      display: 'flex', alignItems: 'center', gap: '0.375rem',
      padding: '0.375rem 0.75rem', borderRadius: '100px', cursor: 'pointer',
      border: `1px solid ${active ? color : 'var(--color-border)'}`,
      background: active ? `${color}15` : 'transparent',
      color: active ? color : 'var(--color-text-muted)',
      fontSize: '0.8rem'
    }),
    badge: (color) => ({
      fontSize: '0.7rem', fontWeight: '600',
      background: color, color: '#fff',
      borderRadius: '100px', padding: '0 0.375rem',
      minWidth: '18px', textAlign: 'center', lineHeight: '18px'
    }),
    emptyState: {
      textAlign: 'center', padding: '3rem',
      color: 'var(--color-text-muted)', fontSize: '0.9rem',
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '12px'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>
          <Bell size={18} color="#cfb53b" />
          Regulatory Changes
          {filteredChanges.length > 0 && (
            <span style={styles.badge('#cfb53b')}>{filteredChanges.length}</span>
          )}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={14} color="var(--color-text-subtle)" />
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>Filter:</span>
        </div>
      </div>

      <div style={styles.filters}>
        <button style={styles.filterBtn(filter === 'all', '#cfb53b')} onClick={() => setFilter('all')}>
          All <span style={styles.badge('rgba(207,181,59,0.6)')}>{changes.length - dismissed.size}</span>
        </button>
        {Object.entries(SEVERITY_CONFIG).map(([key, cfg]) => (
          <button key={key} style={styles.filterBtn(filter === key, cfg.color)} onClick={() => setFilter(key)}>
            {cfg.label}
            {severityCounts[key] > 0 && <span style={styles.badge(cfg.color)}>{severityCounts[key]}</span>}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {filteredChanges.length > 0 ? (
          filteredChanges.map(change => (
            <ChangeCard key={change.id} change={change} onDismiss={handleDismiss} />
          ))
        ) : (
          <div style={styles.emptyState}>
            <CheckCircle size={32} color="#22c55e" style={{ margin: '0 auto 0.75rem' }} />
            <p>No regulatory changes to display.</p>
            <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
              {filter !== 'all' ? 'Try adjusting your filters.' : 'All changes have been acknowledged.'}
            </p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
