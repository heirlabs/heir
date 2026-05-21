import React, { useMemo } from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

const THEMES = {
  blue: { bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.2)', accent: '#3b82f6', sparkline: '#3b82f6' },
  green: { bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.2)', accent: '#22c55e', sparkline: '#22c55e' },
  purple: { bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.2)', accent: '#8b5cf6', sparkline: '#8b5cf6' },
  amber: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', accent: '#f59e0b', sparkline: '#f59e0b' },
  red: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', accent: '#ef4444', sparkline: '#ef4444' },
  cyan: { bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)', accent: '#06b6d4', sparkline: '#06b6d4' },
};

function formatValue(value, format) {
  if (value == null || isNaN(value)) return '--';
  switch (format) {
    case 'currency':
      if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
      if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
      if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
      return `$${value.toFixed(2)}`;
    case 'percentage':
      return `${value.toFixed(1)}%`;
    case 'number':
      if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
      if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
      return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    case 'duration':
      if (value >= 60000) return `${(value / 60000).toFixed(1)}m`;
      if (value >= 1000) return `${(value / 1000).toFixed(1)}s`;
      return `${Math.round(value)}ms`;
    case 'bytes':
      if (value >= 1073741824) return `${(value / 1073741824).toFixed(1)}GB`;
      if (value >= 1048576) return `${(value / 1048576).toFixed(1)}MB`;
      if (value >= 1024) return `${(value / 1024).toFixed(1)}KB`;
      return `${value}B`;
    default:
      return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value);
  }
}

export default function MetricCard({
  title,
  value,
  format = 'number',
  trend,
  trendValue,
  sparklineData,
  periodLabel,
  theme = 'blue',
  icon: Icon,
  onClick,
}) {
  const colors = THEMES[theme] || THEMES.blue;

  const trendDirection = useMemo(() => {
    if (trendValue > 0) return 'up';
    if (trendValue < 0) return 'down';
    return 'flat';
  }, [trendValue]);

  const trendColor = trendDirection === 'up' ? '#22c55e' : trendDirection === 'down' ? '#ef4444' : '#6b7280';

  const chartData = useMemo(() => {
    if (!sparklineData || sparklineData.length === 0) return null;
    return sparklineData.map((d, i) => ({
      i,
      v: typeof d === 'number' ? d : d.value ?? 0,
    }));
  }, [sparklineData]);

  return (
    <div
      onClick={onClick}
      style={{
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: 12,
        padding: '16px 20px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        minWidth: 200,
      }}
      onMouseEnter={e => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
        }
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontSize: 13, color: '#9ca3af', fontWeight: 500 }}>{title}</span>
        {Icon && <Icon size={16} color={colors.accent} />}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 28, fontWeight: 700, color: '#f3f4f6', letterSpacing: '-0.02em' }}>
          {formatValue(value, format)}
        </span>
        {trendValue != null && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 13, fontWeight: 600, color: trendColor }}>
            {trendDirection === 'up' && <ArrowUpRight size={14} />}
            {trendDirection === 'down' && <ArrowDownRight size={14} />}
            {trendDirection === 'flat' && <Minus size={14} />}
            {Math.abs(trendValue).toFixed(1)}%
          </span>
        )}
      </div>

      {periodLabel && (
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: chartData ? 8 : 0 }}>
          {trend && <span style={{ color: trendColor, marginRight: 4 }}>{trend}</span>}
          {periodLabel}
        </div>
      )}

      {chartData && chartData.length > 1 && (
        <div style={{ width: '100%', height: 40, marginTop: 4 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={colors.sparkline}
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
