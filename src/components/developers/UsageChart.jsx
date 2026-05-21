import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

/**
 * UsageChart - Line/Area chart for API usage over time
 * @param {array} data - Array of data points with timestamp and value
 * @param {string} period - '24h', '7d', '30d', '90d'
 * @param {function} onPeriodChange - Callback when period changes
 * @param {string} type - 'line' or 'area'
 */
export default function UsageChart({
  data = [],
  period = '7d',
  onPeriodChange,
  type = 'area',
  loading = false,
  height = 300
}) {
  const [activeMetric, setActiveMetric] = useState('requests');
  const MotionDiv = motion.div;

  const periods = [
    { value: '24h', label: '24H' },
    { value: '7d', label: '7D' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
  ];

  // REAL DATA ONLY - NO MORE MOCK DATA
  const chartData = useMemo(() => {
    // Return actual data or empty array - no fake data generation
    return data.length > 0 ? data : [];
  }, [data]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
      <div className="rounded-lg p-3 shadow-xl" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
        <p className="text-sm mb-2" style={{ color: 'var(--dev-text-secondary)' }}>{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm flex items-center gap-2">
            <span 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span style={{ color: 'var(--dev-text-secondary)' }}>{entry.name}:</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>
              {entry.name === 'Success Rate' 
                ? `${entry.value}%`
                : entry.name === 'Latency'
                ? `${entry.value}ms`
                : entry.value.toLocaleString()}
            </span>
          </p>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="dev-card">
        <div className="flex justify-between items-center mb-6">
          <div className="dev-skeleton h-6 w-32" />
          <div className="dev-skeleton h-8 w-48" />
        </div>
        <div className="dev-skeleton" style={{ height }} />
      </div>
    );
  }

  // Handle no data state - show message instead of fake data
  if (chartData.length === 0) {
    return (
      <motion.div 
        className="dev-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h3 className="dev-card-title">API Usage</h3>
        </div>
        <div className="flex items-center justify-center" style={{ height }}>
          <div className="text-center text-[var(--color-text-secondary)]">
            <p className="text-lg mb-2">No usage data available</p>
            <p className="text-sm">Start making API calls to see your usage metrics here</p>
          </div>
        </div>
      </motion.div>
    );
  }

  const ChartComponent = type === 'area' ? AreaChart : LineChart;
  const DataComponent = type === 'area' ? Area : Line;

  return (
    <MotionDiv 
      className="dev-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h3 className="dev-card-title">API Usage</h3>
        
        <div className="flex items-center gap-4">
          {/* Metric selector */}
          <div className="flex rounded-lg p-1 dev-toggle-group">
            {['requests', 'latency', 'errors'].map((metric) => (
              <button
                key={metric}
                onClick={() => setActiveMetric(metric)}
                className="px-3 py-1.5 text-sm rounded-md transition-all"
                style={{
                  background: activeMetric === metric ? 'var(--dev-accent-bg)' : 'transparent',
                  color: activeMetric === metric ? 'var(--dev-accent-hover)' : 'var(--dev-text-secondary)'
                }}
              >
                {metric.charAt(0).toUpperCase() + metric.slice(1)}
              </button>
            ))}
          </div>

          {/* Period selector */}
          <div className="flex rounded-lg p-1 dev-toggle-group">
            {periods.map((p) => (
              <button
                key={p.value}
                onClick={() => onPeriodChange?.(p.value)}
                className="px-3 py-1.5 text-sm rounded-md transition-all"
                style={{
                  background: period === p.value ? 'var(--dev-accent-bg)' : 'transparent',
                  color: period === p.value ? 'var(--dev-accent-hover)' : 'var(--dev-text-secondary)'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ChartComponent data={chartData}>
          <defs>
            <linearGradient id="requestsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="errorsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="successGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="rgba(99, 102, 241, 0.1)"
            vertical={false}
          />
          
          <XAxis 
            dataKey="label" 
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          
          <YAxis 
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => {
              if (activeMetric === 'latency') return `${value}ms`;
              if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
              return value;
            }}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          {activeMetric === 'requests' && (
            <DataComponent
              type="monotone"
              dataKey="requests"
              name="Requests"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#requestsGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#6366f1' }}
            />
          )}
          
          {activeMetric === 'errors' && (
            <DataComponent
              type="monotone"
              dataKey="errors"
              name="Errors"
              stroke="#ef4444"
              strokeWidth={2}
              fill="url(#errorsGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#ef4444' }}
            />
          )}
          
          {activeMetric === 'latency' && (
            <DataComponent
              type="monotone"
              dataKey="latency"
              name="Latency"
              stroke="#f59e0b"
              strokeWidth={2}
              fill="none"
              dot={false}
              activeDot={{ r: 4, fill: '#f59e0b' }}
            />
          )}
        </ChartComponent>
      </ResponsiveContainer>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-4 mt-6 pt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
        {[
          { label: 'Total Requests', value: chartData.reduce((sum, d) => sum + d.requests, 0), format: 'compact' },
          { label: 'Avg Success Rate', value: (chartData.reduce((sum, d) => sum + parseFloat(d.successRate), 0) / chartData.length).toFixed(1), format: 'percentage' },
          { label: 'Total Errors', value: chartData.reduce((sum, d) => sum + d.errors, 0), format: 'number' },
          { label: 'Avg Latency', value: Math.round(chartData.reduce((sum, d) => sum + d.latency, 0) / chartData.length), format: 'time' },
        ].map((stat, i) => (
          <div key={i} className="text-center">
            <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
              {stat.format === 'compact' 
                ? stat.value >= 1000 
                  ? `${(stat.value / 1000).toFixed(1)}K`
                  : stat.value.toLocaleString()
                : stat.format === 'percentage'
                ? `${stat.value}%`
                : stat.format === 'time'
                ? `${stat.value}ms`
                : stat.value.toLocaleString()
              }
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--dev-text-muted)' }}>{stat.label}</p>
          </div>
        ))}
      </div>
    </MotionDiv>
  );
}

