import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, CheckCircle, AlertTriangle, Clock, ArrowRight, Copy } from 'lucide-react';
import StatCard from '../../components/developers/StatCard';
import UsageChart from '../../components/developers/UsageChart';
import ActivityFeed from '../../components/developers/ActivityFeed';
import { useAuth } from '../../hooks/useAuth';
import { API } from '../../config';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [activity, setActivity] = useState([]);
  const [period, setPeriod] = useState('7d');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [period]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch all data in parallel
      const [summaryRes, timelineRes, activityRes] = await Promise.all([
        fetch(`${API.URL}/api/v1/usage/summary?period=${period}`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/usage/timeline?period=${period}`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/usage/activity?limit=10`, { credentials: 'include' })
      ]);

      const [summaryData, timelineData, activityData] = await Promise.all([
        summaryRes.json(),
        timelineRes.json(),
        activityRes.json()
      ]);

      if (summaryData.success) {
        setStats(summaryData.data);
      }
      if (timelineData.success) {
        setTimeline(timelineData.data.timeline);
      }
      if (activityData.success) {
        setActivity(activityData.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyExample = async () => {
    const example = `curl -X POST https://api.heir.es/api/v1/contracts/generate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"blockchain": "evm", "ownerAddress": "0x..."}'`;
    
    await navigator.clipboard.writeText(example);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="mb-8">
        <h1 className="dev-page-title">
          Welcome back, {user?.profile?.firstName || 'Developer'}
        </h1>
        <p className="dev-page-subtitle">
          Here's what's happening with your API
        </p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="dev-grid dev-grid-4 mb-8">
        <StatCard
          label="Total Requests"
          value={stats?.summary?.totalRequests || 0}
          format="compact"
          change={12.5}
          changeLabel={`vs last ${period}`}
          icon={<Zap size={20} />}
          color="indigo"
          loading={loading}
        />
        <StatCard
          label="Success Rate"
          value={stats?.summary?.successRate || 100}
          format="percentage"
          change={0.3}
          changeLabel={`vs last ${period}`}
          icon={<CheckCircle size={20} />}
          color="green"
          loading={loading}
        />
        <StatCard
          label="Errors"
          value={stats?.summary?.errorRequests || 0}
          format="number"
          change={-5.2}
          changeLabel={`vs last ${period}`}
          icon={<AlertTriangle size={20} />}
          color="red"
          loading={loading}
        />
        <StatCard
          label="Avg Latency"
          value={stats?.summary?.avgResponseTime || 0}
          format="time"
          change={-8.1}
          changeLabel={`vs last ${period}`}
          icon={<Clock size={20} />}
          color="yellow"
          loading={loading}
        />
      </motion.div>

      {/* Usage Chart */}
      <motion.div variants={itemVariants} className="mb-8">
        <UsageChart
          data={timeline}
          period={period}
          onPeriodChange={setPeriod}
          loading={loading}
        />
      </motion.div>

      {/* Bottom Grid: Quick Start + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Start */}
        <motion.div variants={itemVariants} className="dev-card">
          <h3 className="dev-card-title mb-4">Quick Start</h3>
          <p className="text-sm mb-4" style={{ color: 'var(--dev-text-secondary)' }}>
            Generate your first inheritance contract with a single API call:
          </p>
          
          <div className="dev-code-block relative mb-4">
            <pre className="text-sm overflow-x-auto" style={{ color: 'var(--dev-text-primary)' }}>
{`curl -X POST https://api.heir.es/api/v1/contracts/generate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"blockchain": "evm", "ownerAddress": "0x..."}'`}
            </pre>
            <button
              onClick={handleCopyExample}
              className="dev-code-copy"
            >
              <Copy size={16} style={{ color: copied ? 'var(--dev-success)' : 'var(--dev-text-muted)' }} />
            </button>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/developers/keys" className="dev-btn dev-btn-primary dev-btn-sm">
              Get API Key
              <ArrowRight size={16} />
            </Link>
            <a
              href="https://docs.heir.es"
              target="_blank"
              rel="noopener noreferrer"
              className="dev-btn dev-btn-secondary dev-btn-sm"
            >
              View Documentation
            </a>
          </div>
        </motion.div>

        {/* Activity Feed */}
        <motion.div variants={itemVariants}>
          <ActivityFeed
            activities={activity}
            limit={8}
            onViewAll={() => window.location.href = '/developers/usage'}
            loading={loading}
          />
        </motion.div>
      </div>

      {/* Plan Usage */}
      {stats?.plan && (
        <motion.div variants={itemVariants} className="dev-card mt-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h3 className="dev-card-title">Plan Usage</h3>
              <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
                {stats.plan.name.charAt(0).toUpperCase() + stats.plan.name.slice(1)} Plan •
                {stats.plan.limit === -1 
                  ? ' Unlimited requests'
                  : ` ${stats.plan.usage.toLocaleString()} / ${stats.plan.limit.toLocaleString()} requests`
                }
              </p>
            </div>
            {stats.plan.name !== 'enterprise' && (
              <Link to="/developers/billing" className="dev-btn dev-btn-secondary dev-btn-sm">
                Upgrade Plan
              </Link>
            )}
          </div>
          
          {stats.plan.limit !== -1 && (
            <div className="mt-4">
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--dev-card-border)' }}>
                <motion.div
                  className="h-full"
                  style={{
                    background: stats.plan.percentUsed > 90 ? 'var(--dev-error)' :
                      stats.plan.percentUsed > 70 ? 'var(--dev-warning)' :
                      'var(--dev-stat-gradient)'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, stats.plan.percentUsed)}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--dev-text-muted)' }}>
                {stats.plan.percentUsed}% of monthly limit used
              </p>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

