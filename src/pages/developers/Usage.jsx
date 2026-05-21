import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, Filter } from 'lucide-react';
import StatCard from '../../components/developers/StatCard';
import UsageChart from '../../components/developers/UsageChart';
import { API } from '../../config';

export default function Usage() {
  const [summary, setSummary] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [errors, setErrors] = useState([]);
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchUsageData();
  }, [period]);

  const fetchUsageData = async () => {
    try {
      setLoading(true);
      
      const [summaryRes, timelineRes, endpointsRes, errorsRes] = await Promise.all([
        fetch(`${API.URL}/api/v1/usage/summary?period=${period}`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/usage/timeline?period=${period}`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/usage/endpoints?period=${period}`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/usage/errors?limit=20`, { credentials: 'include' })
      ]);

      const [summaryData, timelineData, endpointsData, errorsData] = await Promise.all([
        summaryRes.json(),
        timelineRes.json(),
        endpointsRes.json(),
        errorsRes.json()
      ]);

      if (summaryData.success) setSummary(summaryData.data);
      if (timelineData.success) setTimeline(timelineData.data.timeline);
      if (endpointsData.success) setEndpoints(endpointsData.data.endpoints);
      if (errorsData.success) setErrors(errorsData.data);
    } catch (error) {
      console.error('Error fetching usage data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format = 'csv') => {
    try {
      const response = await fetch(
        `${API.URL}/api/v1/usage/export?period=${period}&format=${format}`,
        { credentials: 'include' }
      );
      
      if (format === 'csv') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `api-usage-${period}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      }
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="dev-page-title">Usage Analytics</h1>
          <p className="dev-page-subtitle">
            Monitor your API usage and performance
          </p>
        </div>
        <button
          onClick={() => handleExport('csv')}
          className="dev-btn dev-btn-secondary"
        >
          <Download size={20} />
          Export CSV
        </button>
      </div>

      {/* Summary Stats */}
      <div className="dev-grid dev-grid-4 mb-8">
        <StatCard
          label="Total Requests"
          value={summary?.summary?.totalRequests || 0}
          format="compact"
          color="indigo"
          loading={loading}
        />
        <StatCard
          label="Success Rate"
          value={summary?.summary?.successRate || 100}
          format="percentage"
          color="green"
          loading={loading}
        />
        <StatCard
          label="Errors"
          value={summary?.summary?.errorRequests || 0}
          format="number"
          color="red"
          loading={loading}
        />
        <StatCard
          label="Avg Response Time"
          value={summary?.summary?.avgResponseTime || 0}
          format="time"
          color="yellow"
          loading={loading}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6" style={{ borderBottom: '1px solid var(--dev-card-border)' }}>
        {['overview', 'endpoints', 'errors'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-4 py-2 text-sm font-medium border-b-2 transition-colors"
            style={{
              borderColor: activeTab === tab ? 'var(--dev-accent)' : 'transparent',
              color: activeTab === tab ? 'var(--dev-accent-hover)' : 'var(--dev-text-secondary)'
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <UsageChart
            data={timeline}
            period={period}
            onPeriodChange={setPeriod}
            loading={loading}
            height={400}
          />
        </motion.div>
      )}

      {/* Endpoints Tab */}
      {activeTab === 'endpoints' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="dev-card"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="dev-card-title">Endpoint Breakdown</h3>
            <div className="flex items-center gap-2">
              <Filter size={16} style={{ color: 'var(--dev-text-muted)' }} />
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="dev-select w-auto"
              >
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="dev-skeleton h-12 w-full" />
              ))}
            </div>
          ) : endpoints.length === 0 ? (
            <p className="text-center py-8" style={{ color: 'var(--dev-text-muted)' }}>No endpoint data available</p>
          ) : (
            <table className="dev-table">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Method</th>
                  <th className="text-right">Requests</th>
                  <th className="text-right">Avg Latency</th>
                  <th className="text-right">Success Rate</th>
                  <th className="text-right">Errors</th>
                </tr>
              </thead>
              <tbody>
                {endpoints.map((endpoint, i) => (
                  <tr key={i}>
                    <td>
                      <code className="text-sm" style={{ color: 'var(--dev-text-primary)' }}>{endpoint.endpoint}</code>
                    </td>
                    <td>
                      <span className={`dev-activity-method ${endpoint.method?.toLowerCase()}`}>
                        {endpoint.method}
                      </span>
                    </td>
                    <td className="text-right">{endpoint.count.toLocaleString()}</td>
                    <td className="text-right">{endpoint.avgLatency}ms</td>
                    <td className="text-right">
                      <span style={{
                        color: endpoint.successRate >= 99 ? 'var(--dev-success)' : endpoint.successRate >= 95 ? 'var(--dev-warning)' : 'var(--dev-error)'
                      }}>
                        {endpoint.successRate}%
                      </span>
                    </td>
                    <td className="text-right" style={{ color: 'var(--dev-error)' }}>{endpoint.errors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      )}

      {/* Errors Tab */}
      {activeTab === 'errors' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="dev-card"
        >
          <h3 className="dev-card-title mb-6">Recent Errors</h3>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="dev-skeleton h-16 w-full" />
              ))}
            </div>
          ) : errors.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: 'var(--dev-success-bg)' }}>
                <span className="text-2xl">🎉</span>
              </div>
              <h4 className="font-medium mb-2" style={{ color: 'var(--dev-success)' }}>No errors!</h4>
              <p style={{ color: 'var(--dev-text-muted)' }}>Your API is running smoothly</p>
            </div>
          ) : (
            <div className="space-y-3">
              {errors.map((error, i) => (
                <div
                  key={i}
                  className="p-4 rounded-lg"
                  style={{ background: 'var(--dev-accent-bg)', border: '1px solid var(--dev-card-border)' }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`dev-activity-method ${error.method?.toLowerCase()}`}>
                        {error.method}
                      </span>
                      <code className="text-sm" style={{ color: 'var(--dev-text-primary)' }}>{error.endpoint}</code>
                    </div>
                    <span className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>{formatDate(error.timestamp)}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span style={{ color: 'var(--dev-error)' }}>Status: {error.statusCode}</span>
                    {error.error?.message && (
                      <span style={{ color: 'var(--dev-text-secondary)' }}>{error.error.message}</span>
                    )}
                    {error.ip && (
                      <span style={{ color: 'var(--dev-text-muted)' }}>IP: {error.ip}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Usage by Plan */}
      {summary?.plan && (
        <div className="dev-card mt-8">
          <h3 className="dev-card-title mb-4">Plan Usage</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Current Plan</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                {summary.plan.name.charAt(0).toUpperCase() + summary.plan.name.slice(1)}
              </p>
            </div>
            <div>
              <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Monthly Usage</p>
              <p className="text-2xl font-bold">
                {summary.plan.usage.toLocaleString()}
                <span className="text-sm font-normal" style={{ color: 'var(--dev-text-muted)' }}>
                  {' '}/ {summary.plan.limit === -1 ? '∞' : summary.plan.limit.toLocaleString()}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Percent Used</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--dev-card-border)' }}>
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, summary.plan.percentUsed)}%`,
                      background: summary.plan.percentUsed > 90 ? 'var(--dev-error)' :
                        summary.plan.percentUsed > 70 ? 'var(--dev-warning)' :
                        'var(--dev-stat-gradient)'
                    }}
                  />
                </div>
                <span className="text-sm font-medium">{summary.plan.percentUsed}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

