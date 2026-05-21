import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Minus, BarChart3 } from 'lucide-react';

const AVAILABLE_METRICS = [
  { key: 'value', label: 'Total Value', color: '#3b82f6' },
  { key: 'returns', label: 'Returns', color: '#22c55e' },
  { key: 'tvl', label: 'TVL', color: '#8b5cf6' },
  { key: 'apiResponse', label: 'API Response', color: '#f59e0b' },
  { key: 'errorRate', label: 'Error Rate', color: '#ef4444' },
];

function formatTimestamp(ts) {
  const date = new Date(ts);
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatCompactNumber(val) {
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `${(val / 1e3).toFixed(1)}K`;
  return val.toFixed(1);
}

export default function PerformancePanel({ performanceData, comparisonData, dateRange }) {
  const [selectedMetrics, setSelectedMetrics] = useState(['value', 'returns']);
  const [compareMode, setCompareMode] = useState(false);

  const chartData = useMemo(() => {
    if (!performanceData || !Array.isArray(performanceData)) return [];
    return performanceData.map(entry => {
      const point = { timestamp: entry.timestamp, label: formatTimestamp(entry.timestamp) };
      for (const m of AVAILABLE_METRICS) {
        point[m.key] = entry[m.key] ?? null;
      }
      if (compareMode && comparisonData) {
        for (const m of AVAILABLE_METRICS) {
          const compEntry = comparisonData.find(c => {
            const cDate = new Date(c.timestamp);
            const eDate = new Date(entry.timestamp);
            return cDate.getDate() === eDate.getDate() && cDate.getHours() === eDate.getHours();
          });
          point[`${m.key}_prev`] = compEntry?.[m.key] ?? null;
        }
      }
      return point;
    });
  }, [performanceData, comparisonData, compareMode]);

  const stats = useMemo(() => {
    if (!performanceData || performanceData.length === 0) return {};
    const result = {};
    for (const m of AVAILABLE_METRICS) {
      const values = performanceData.map(d => d[m.key]).filter(v => v != null);
      if (values.length === 0) continue;
      const sorted = [...values].sort((a, b) => a - b);
      result[m.key] = {
        avg: values.reduce((s, v) => s + v, 0) / values.length,
        min: sorted[0],
        max: sorted[sorted.length - 1],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        latest: values[values.length - 1],
        first: values[0],
      };
    }
    return result;
  }, [performanceData]);

  const toggleMetric = (key) => {
    setSelectedMetrics(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {AVAILABLE_METRICS.map(m => (
            <label
              key={m.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                background: selectedMetrics.includes(m.key) ? `${m.color}20` : 'rgba(255,255,255,0.03)',
                border: `1px solid ${selectedMetrics.includes(m.key) ? `${m.color}60` : 'rgba(255,255,255,0.08)'}`,
                fontSize: 13,
                color: selectedMetrics.includes(m.key) ? m.color : '#9ca3af',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                type="checkbox"
                checked={selectedMetrics.includes(m.key)}
                onChange={() => toggleMetric(m.key)}
                style={{ display: 'none' }}
              />
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: m.color, opacity: selectedMetrics.includes(m.key) ? 1 : 0.3 }} />
              {m.label}
            </label>
          ))}
        </div>

        <button
          onClick={() => setCompareMode(!compareMode)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 14px',
            borderRadius: 8,
            border: `1px solid ${compareMode ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.1)'}`,
            background: compareMode ? 'rgba(139,92,246,0.1)' : 'transparent',
            color: compareMode ? '#a78bfa' : '#9ca3af',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          <BarChart3 size={14} />
          Compare Period
        </button>
      </div>

      <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 20, height: 340 }}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickFormatter={formatCompactNumber} />
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f3f4f6', fontSize: 13 }}
                labelStyle={{ color: '#9ca3af' }}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
              {AVAILABLE_METRICS.filter(m => selectedMetrics.includes(m.key)).map(m => (
                <Line
                  key={m.key}
                  type="monotone"
                  dataKey={m.key}
                  name={m.label}
                  stroke={m.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: m.color }}
                />
              ))}
              {compareMode && AVAILABLE_METRICS.filter(m => selectedMetrics.includes(m.key)).map(m => (
                <Line
                  key={`${m.key}_prev`}
                  type="monotone"
                  dataKey={`${m.key}_prev`}
                  name={`${m.label} (prev)`}
                  stroke={m.color}
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  dot={false}
                  opacity={0.5}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6b7280' }}>
            No performance data available for this period
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
        {AVAILABLE_METRICS.filter(m => selectedMetrics.includes(m.key) && stats[m.key]).map(m => {
          const s = stats[m.key];
          const growthPct = s.first === 0 ? 0 : ((s.latest - s.first) / Math.abs(s.first)) * 100;
          const isPositive = growthPct > 0;
          const isNegative = growthPct < 0;

          return (
            <div key={m.key} style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: `${m.color}08`,
              border: `1px solid ${m.color}20`,
            }}>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>{m.label}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 12 }}>
                <div><span style={{ color: '#6b7280' }}>Avg: </span><span style={{ color: '#d1d5db' }}>{formatCompactNumber(s.avg)}</span></div>
                <div><span style={{ color: '#6b7280' }}>Min: </span><span style={{ color: '#d1d5db' }}>{formatCompactNumber(s.min)}</span></div>
                <div><span style={{ color: '#6b7280' }}>Max: </span><span style={{ color: '#d1d5db' }}>{formatCompactNumber(s.max)}</span></div>
                <div><span style={{ color: '#6b7280' }}>P95: </span><span style={{ color: '#d1d5db' }}>{formatCompactNumber(s.p95)}</span></div>
              </div>
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: isPositive ? '#22c55e' : isNegative ? '#ef4444' : '#6b7280' }}>
                {isPositive && <TrendingUp size={12} />}
                {isNegative && <TrendingDown size={12} />}
                {!isPositive && !isNegative && <Minus size={12} />}
                {Math.abs(growthPct).toFixed(1)}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
