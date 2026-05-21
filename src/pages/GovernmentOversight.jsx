import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, AlertTriangle, CheckCircle, TrendingUp, Users, DollarSign,
  FileText, Globe, Activity, Eye, Lock, BarChart3, PieChart,
  Calendar, AlertCircle, Gavel, Building, MapPin, Clock, RefreshCw
} from 'lucide-react';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Set Chart.js defaults for dark theme
ChartJS.defaults.color = '#9CA3AF';
ChartJS.defaults.borderColor = 'rgba(75, 85, 99, 0.3)';

const GovernmentOversight = () => {
  const [selectedJurisdiction, setSelectedJurisdiction] = useState('all');
  const [timeRange, setTimeRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('overview');
  const [alerts, setAlerts] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Mock data for demo
  const jurisdictions = [
    { code: 'US', name: 'United States', flag: '🇺🇸' },
    { code: 'UK', name: 'United Kingdom', flag: '🇬🇧' },
    { code: 'EU', name: 'European Union', flag: '🇪🇺' },
    { code: 'JP', name: 'Japan', flag: '🇯🇵' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬' }
  ];

  const stats = {
    totalEstates: 15847,
    totalValue: 4.2e9,
    activeContracts: 3421,
    pendingReviews: 142,
    complianceRate: 97.3,
    taxCollected: 487000000,
    flaggedTransactions: 23,
    averageProcessTime: 4.2
  };

  // Chart data with dark theme colors
  const transactionVolumeData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Estate Transactions',
        data: [2400, 2800, 3200, 3800, 4100, 4500],
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.05)',
        borderWidth: 2,
        tension: 0.4,
        fill: true
      },
      {
        label: 'Smart Contracts Deployed',
        data: [180, 220, 280, 340, 380, 420],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.05)',
        borderWidth: 2,
        tension: 0.4,
        fill: true
      }
    ]
  };

  const jurisdictionDistribution = {
    labels: jurisdictions.map(j => j.name),
    datasets: [{
      data: [35, 25, 20, 12, 8],
      backgroundColor: [
        '#6366f1',
        '#22c55e',
        '#fb923c',
        '#9333ea',
        '#ec4899'
      ],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const complianceMetrics = {
    labels: ['KYC/AML', 'Tax Reporting', 'Legal Docs', 'Asset Verify', 'Beneficiary'],
    datasets: [{
      label: 'Compliance Score',
      data: [98, 95, 97, 94, 96],
      backgroundColor: 'rgba(34, 197, 94, 0.1)',
      borderColor: '#22c55e',
      borderWidth: 2,
      pointBackgroundColor: '#22c55e',
      pointBorderColor: '#0a0a0a',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6
    }]
  };

  const riskDistribution = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical'],
    datasets: [{
      data: [78, 18, 3, 1],
      backgroundColor: [
        '#22c55e',
        '#fb923c',
        '#ef4444',
        '#991b1b'
      ],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  // Chart options for dark theme
  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          padding: 15,
          font: { size: 12 },
          usePointStyle: true
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        padding: 12,
        cornerRadius: 8,
        titleFont: { size: 13 },
        bodyFont: { size: 12 }
      }
    },
    scales: {
      y: {
        grid: {
          color: 'rgba(75, 85, 99, 0.2)',
          drawBorder: false
        },
        ticks: {
          padding: 8,
          font: { size: 11 }
        }
      },
      x: {
        grid: {
          color: 'rgba(75, 85, 99, 0.2)',
          drawBorder: false
        },
        ticks: {
          padding: 8,
          font: { size: 11 }
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 12,
          font: { size: 11 },
          usePointStyle: true
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        padding: 12,
        cornerRadius: 8
      }
    }
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        padding: 12,
        cornerRadius: 8
      }
    },
    scales: {
      r: {
        grid: {
          color: 'rgba(75, 85, 99, 0.2)',
          circular: true
        },
        angleLines: {
          color: 'rgba(75, 85, 99, 0.2)'
        },
        ticks: {
          display: false
        },
        pointLabels: {
          font: { size: 11 },
          padding: 15
        }
      }
    }
  };

  // Mock alerts
  useEffect(() => {
    setAlerts([
      {
        id: 1,
        type: 'critical',
        title: 'Large Estate Transfer Detected',
        description: 'Estate value exceeds $50M threshold',
        jurisdiction: 'US',
        time: '2 hours ago',
        contractId: '0x742d...8921'
      },
      {
        id: 2,
        type: 'warning',
        title: 'Missing Tax Documentation',
        description: 'Estate #4821 missing Form 706',
        jurisdiction: 'US',
        time: '5 hours ago',
        contractId: '0x8f3a...1247'
      },
      {
        id: 3,
        type: 'info',
        title: 'Forced Heirship Compliance',
        description: 'Estate adjusted for French law',
        jurisdiction: 'EU',
        time: '1 day ago',
        contractId: '0x3c9f...8832'
      }
    ]);
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const StatCard = ({ icon: Icon, title, value, change, color }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="relative overflow-hidden"
      style={{
        background: 'var(--color-surface)',
        backdropFilter: 'blur(10px)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '24px'
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black opacity-20" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div 
            className="p-3 rounded-xl flex items-center justify-center"
            style={{
              background: color,
              boxShadow: `0 4px 12px ${color}40`
            }}
          >
            <Icon className="w-5 h-5 text-white" />
          </div>
          {change && (
            <span 
              className="text-xs font-semibold px-2 py-1 rounded-full"
              style={{
                background: change > 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: change > 0 ? '#22c55e' : '#ef4444'
              }}
            >
              {change > 0 ? '↑' : '↓'} {Math.abs(change)}%
            </span>
          )}
        </div>
        <h3 className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-1">{title}</h3>
        <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>{value}</p>
      </div>
    </motion.div>
  );

  const AlertItem = ({ alert }) => {
    const getAlertStyles = (type) => {
      switch(type) {
        case 'critical': 
          return {
            bg: 'rgba(239, 68, 68, 0.05)',
            border: '#dc2626',
            icon: '#ef4444'
          };
        case 'warning':
          return {
            bg: 'rgba(245, 158, 11, 0.05)',
            border: '#f59e0b',
            icon: '#fb923c'
          };
        case 'info':
          return {
            bg: 'rgba(59, 130, 246, 0.05)',
            border: '#3b82f6',
            icon: '#60a5fa'
          };
        default:
          return {
            bg: 'rgba(107, 114, 128, 0.05)',
            border: '#6b7280',
            icon: '#9ca3af'
          };
      }
    };

    const styles = getAlertStyles(alert.type);

    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="rounded-xl p-3 mb-3"
        style={{
          background: styles.bg,
          borderLeft: `3px solid ${styles.border}`,
          backdropFilter: 'blur(10px)'
        }}
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: styles.icon }} />
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-sm mb-1" style={{ color: 'var(--color-text)' }}>{alert.title}</h4>
            <p className="text-xs text-gray-400 mb-2">{alert.description}</p>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span>{alert.contractId}</span>
              <span>•</span>
              <span>{alert.time}</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)' }}>
      {/* Header */}
      <div className="sticky top-0 z-50" style={{ 
        background: 'var(--color-surface)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--color-border)'
      }}>
        <div className="max-w-[1400px] mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Shield className="w-7 h-7" style={{ color: '#6366f1' }} />
              <h1 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>Government Oversight Dashboard</h1>
              <span className="px-2 py-1 rounded-full text-xs font-medium animate-pulse"
                style={{ 
                  background: 'rgba(34, 197, 94, 0.15)',
                  color: '#22c55e',
                  border: '1px solid rgba(34, 197, 94, 0.3)'
                }}>
                LIVE MONITORING
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                className={`p-2 rounded-lg transition-all ${isRefreshing ? 'animate-spin' : ''}`}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)'
                }}
              >
                <RefreshCw className="w-4 h-4 text-gray-400" />
              </button>
              <select 
                className="px-3 py-1.5 rounded-lg text-sm text-gray-300 appearance-none cursor-pointer"
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)'
                }}
                value={selectedJurisdiction}
                onChange={(e) => setSelectedJurisdiction(e.target.value)}
              >
                <option value="all">All Jurisdictions</option>
                {jurisdictions.map(j => (
                  <option key={j.code} value={j.code}>{j.flag} {j.name}</option>
                ))}
              </select>
              <select 
                className="px-3 py-1.5 rounded-lg text-sm text-gray-300 appearance-none cursor-pointer"
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)'
                }}
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ 
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-surface)'
      }}>
        <div className="max-w-[1400px] mx-auto px-6">
          <div className="flex gap-1">
            {['overview', 'compliance', 'transactions', 'risk', 'reports'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="relative py-3 px-6 text-sm font-medium capitalize transition-all"
                style={{
                  color: activeTab === tab ? '#6366f1' : '#6b7280',
                  background: activeTab === tab ? 'rgba(99, 102, 241, 0.05)' : 'transparent'
                }}
              >
                {tab}
                {activeTab === tab && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5"
                    style={{ background: '#6366f1' }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 py-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={FileText}
            title="Total Estates"
            value={stats.totalEstates.toLocaleString()}
            change={12.5}
            color="#6366f1"
          />
          <StatCard
            icon={DollarSign}
            title="Total Value"
            value={`$${(stats.totalValue / 1e9).toFixed(1)}B`}
            change={8.3}
            color="#22c55e"
          />
          <StatCard
            icon={CheckCircle}
            title="Compliance Rate"
            value={`${stats.complianceRate}%`}
            change={2.1}
            color="#3b82f6"
          />
          <StatCard
            icon={AlertTriangle}
            title="Flagged Transactions"
            value={stats.flaggedTransactions}
            change={-15.2}
            color="#ef4444"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Charts Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Transaction Volume */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl p-6"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                <Activity className="w-4 h-4" style={{ color: '#6366f1' }} />
                Transaction Volume
              </h2>
              <div style={{ height: '250px' }}>
                <Line data={transactionVolumeData} options={lineChartOptions} />
              </div>
            </motion.div>

            {/* Compliance Metrics */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl p-6"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                <Shield className="w-4 h-4" style={{ color: '#22c55e' }} />
                Compliance Metrics
              </h2>
              <div style={{ height: '250px' }}>
                <Radar data={complianceMetrics} options={radarOptions} />
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Alerts */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl p-5"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <h2 className="text-base font-semibold mb-4 flex items-center justify-between" style={{ color: 'var(--color-text)' }}>
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" style={{ color: '#fb923c' }} />
                  Active Alerts
                </span>
                <span className="text-xs px-2 py-1 rounded-full" style={{
                  background: 'rgba(251, 146, 60, 0.15)',
                  color: '#fb923c'
                }}>{alerts.length}</span>
              </h2>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {alerts.map(alert => (
                  <AlertItem key={alert.id} alert={alert} />
                ))}
              </div>
            </motion.div>

            {/* Jurisdiction Distribution */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl p-5"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                <Globe className="w-4 h-4" style={{ color: '#9333ea' }} />
                Jurisdiction Distribution
              </h2>
              <div style={{ height: '200px' }}>
                <Doughnut data={jurisdictionDistribution} options={doughnutOptions} />
              </div>
            </motion.div>

            {/* Risk Distribution */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="rounded-2xl p-5"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                <BarChart3 className="w-4 h-4" style={{ color: '#fb923c' }} />
                Risk Distribution
              </h2>
              <div style={{ height: '200px' }}>
                <Doughnut data={riskDistribution} options={doughnutOptions} />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GovernmentOversight;