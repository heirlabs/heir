import React, { useState, useMemo } from 'react';
import { Lightbulb, AlertTriangle, Award, Zap, ChevronDown, ChevronUp, Pin, X, Link2 } from 'lucide-react';

const TYPE_CONFIG = {
  opportunity: { icon: Lightbulb, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', label: 'Opportunity' },
  warning: { icon: AlertTriangle, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Warning' },
  achievement: { icon: Award, color: '#22c55e', bg: 'rgba(34,197,94,0.1)', label: 'Achievement' },
  recommendation: { icon: Zap, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', label: 'Recommendation' },
};

const IMPACT_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

function InsightCard({ insight, onDismiss, onPin, isPinned }) {
  const [expanded, setExpanded] = useState(false);
  const config = TYPE_CONFIG[insight.type] || TYPE_CONFIG.recommendation;
  const Icon = config.icon;

  return (
    <div style={{
      background: config.bg,
      border: `1px solid ${config.color}30`,
      borderRadius: 12,
      padding: '14px 16px',
      transition: 'all 0.2s ease',
      borderLeft: `3px solid ${config.color}`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: `${config.color}20`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Icon size={16} color={config.color} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em',
                color: config.color, padding: '2px 6px', borderRadius: 4, background: `${config.color}15`,
              }}>
                {config.label}
              </span>
              {insight.impact && (
                <span style={{
                  fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                  color: IMPACT_COLORS[insight.impact], padding: '2px 6px', borderRadius: 4,
                  background: `${IMPACT_COLORS[insight.impact]}15`,
                }}>
                  {insight.impact} impact
                </span>
              )}
              {insight.rank && (
                <span style={{ fontSize: 11, color: '#6b7280' }}>#{insight.rank}</span>
              )}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6', marginBottom: 4 }}>
              {insight.title}
            </div>
            <div style={{ fontSize: 13, color: '#9ca3af', lineHeight: 1.5 }}>
              {insight.description}
            </div>

            {expanded && (
              <div style={{ marginTop: 10, padding: 10, background: 'rgba(0,0,0,0.2)', borderRadius: 8, fontSize: 12 }}>
                {insight.action && (
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ color: '#6b7280', fontWeight: 500 }}>Action: </span>
                    <span style={{ color: '#d1d5db' }}>{insight.action}</span>
                  </div>
                )}
                {insight.metric && (
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ color: '#6b7280', fontWeight: 500 }}>Metric: </span>
                    <span style={{ color: '#d1d5db' }}>{insight.metric}</span>
                  </div>
                )}
                {insight.data && Array.isArray(insight.data) && (
                  <div>
                    <span style={{ color: '#6b7280', fontWeight: 500 }}>Supporting data: </span>
                    <span style={{ color: '#d1d5db' }}>{insight.data.length} data points</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', padding: 4,
              color: '#6b7280', borderRadius: 4,
            }}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={() => onPin(insight)}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', padding: 4,
              color: isPinned ? '#f59e0b' : '#6b7280', borderRadius: 4,
            }}
          >
            <Pin size={14} />
          </button>
          <button
            onClick={() => onDismiss(insight)}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', padding: 4,
              color: '#6b7280', borderRadius: 4,
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InsightPanel({ insights, correlations }) {
  const [dismissedIds, setDismissedIds] = useState(new Set());
  const [pinnedIds, setPinnedIds] = useState(new Set());
  const [filterType, setFilterType] = useState('all');

  const handleDismiss = (insight) => {
    setDismissedIds(prev => new Set([...prev, insight.rank || insight.title]));
  };

  const handlePin = (insight) => {
    const id = insight.rank || insight.title;
    setPinnedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredInsights = useMemo(() => {
    if (!insights) return [];
    return insights
      .filter(i => !dismissedIds.has(i.rank || i.title))
      .filter(i => filterType === 'all' || i.type === filterType)
      .sort((a, b) => {
        const aPinned = pinnedIds.has(a.rank || a.title);
        const bPinned = pinnedIds.has(b.rank || b.title);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        return (a.rank || 999) - (b.rank || 999);
      });
  }, [insights, dismissedIds, pinnedIds, filterType]);

  const typeCounts = useMemo(() => {
    if (!insights) return {};
    const counts = {};
    for (const i of insights) {
      counts[i.type] = (counts[i.type] || 0) + 1;
    }
    return counts;
  }, [insights]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[{ key: 'all', label: 'All' }, ...Object.entries(TYPE_CONFIG).map(([key, cfg]) => ({ key, label: cfg.label }))].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterType(f.key)}
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              border: `1px solid ${filterType === f.key ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
              background: filterType === f.key ? 'rgba(139,92,246,0.1)' : 'transparent',
              color: filterType === f.key ? '#a78bfa' : '#9ca3af',
              cursor: 'pointer',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {f.label}
            {f.key !== 'all' && typeCounts[f.key] > 0 && (
              <span style={{
                fontSize: 11, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 10,
              }}>
                {typeCounts[f.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filteredInsights.length > 0 ? (
          filteredInsights.map((insight, i) => (
            <InsightCard
              key={insight.rank || i}
              insight={insight}
              onDismiss={handleDismiss}
              onPin={handlePin}
              isPinned={pinnedIds.has(insight.rank || insight.title)}
            />
          ))
        ) : (
          <div style={{
            padding: 32, textAlign: 'center', color: '#6b7280', background: 'rgba(255,255,255,0.02)',
            borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)',
          }}>
            {dismissedIds.size > 0 ? 'All insights have been reviewed.' : 'No insights available for the selected filter.'}
          </div>
        )}
      </div>

      {correlations && correlations.length > 0 && (
        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#9ca3af', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Link2 size={14} />
            Correlated Metrics
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {correlations.map((corr, i) => {
              const absR = Math.abs(corr.correlation);
              const barColor = corr.correlation > 0 ? '#3b82f6' : '#ef4444';
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                  <div style={{ flex: 1, color: '#d1d5db', minWidth: 0 }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                      {corr.metricA} & {corr.metricB}
                    </span>
                  </div>
                  <div style={{ width: 120, height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${absR * 100}%`, height: '100%', background: barColor, borderRadius: 3, transition: 'width 0.3s ease' }} />
                  </div>
                  <span style={{ fontSize: 12, color: barColor, fontWeight: 600, minWidth: 50, textAlign: 'right' }}>
                    r={corr.correlation.toFixed(2)}
                  </span>
                  <span style={{
                    fontSize: 11, padding: '2px 6px', borderRadius: 4,
                    background: corr.significant ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.05)',
                    color: corr.significant ? '#22c55e' : '#6b7280',
                  }}>
                    {corr.strength}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
