import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Users,
  DollarSign,
  BookOpen,
  TrendingUp,
  Calendar,
  Bell,
  Star,
  ChevronRight,
  Clock,
  Target,
  Briefcase,
  FileText,
  MessageSquare,
  BarChart3,
  Zap,
  Trophy,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { API } from '../../config';
import './ProfessionalDashboard.css';

const GOLD = '#cfb53b';

export default function ProfessionalDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [timeframe, setTimeframe] = useState('month');

  useEffect(() => {
    loadDashboardData();
    loadNotifications();
  }, [timeframe]);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadDashboardData = async () => {
    try {
      const response = await fetch(`${API.PROFESSIONAL}/dashboard?timeframe=${timeframe}`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setDashboardData(getMockData());
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await fetch(`${API.PROFESSIONAL}/notifications`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) return;

      const data = await response.json();
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const getMockData = () => ({
    professional: {
      name: 'John Smith',
      title: 'Estate Planning Attorney',
      level: 'Gold',
      certification: {
        status: 'certified',
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        completedModules: 12,
        totalModules: 12,
        examScore: 92
      },
      profileCompleteness: 85,
      rating: 4.8,
      totalReviews: 47
    },
    earnings: {
      current: 12450,
      previous: 10200,
      change: 22,
      pending: 3200,
      nextPayout: '2025-02-15',
      commissionRate: 25,
      bonusEarned: 500
    },
    clients: {
      active: 24,
      new: 5,
      completed: 142,
      satisfaction: 96,
      pendingLeads: 3,
      conversion: 68
    },
    performance: {
      documentsGenerated: 89,
      contractsDeployed: 15,
      copilotSessions: 234,
      averageResponseTime: '2.3 hours',
      tasksCompleted: 156,
      upcomingAppointments: 7
    },
    achievements: {
      recent: [
        { id: 1, name: 'Client Champion', icon: '🏆', date: '2025-02-01' },
        { id: 2, name: '100 Documents', icon: '📄', date: '2025-01-28' }
      ],
      progress: [
        { name: 'Elite Professional', current: 85, target: 100 },
        { name: 'Revenue Master', current: 62, target: 100 }
      ]
    },
    activity: {
      recent: [
        { type: 'client', action: 'New client onboarded', time: '2 hours ago', client: 'Sarah Johnson' },
        { type: 'document', action: 'Trust document generated', time: '4 hours ago', client: 'Michael Chen' },
        { type: 'payment', action: 'Commission earned', time: '1 day ago', amount: 450 },
        { type: 'lead', action: 'New lead assigned', time: '2 days ago', client: 'Robert Williams' }
      ]
    }
  });

  if (loading) {
    return (
      <div className="professional-dashboard loading">
        <Loader2 className="spinner" />
        <p>Loading your professional dashboard...</p>
      </div>
    );
  }

  const data = dashboardData;

  return (
    <div className="professional-dashboard">
      <div className="dashboard-container">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-content">
            <div className="welcome-section">
              <h1>Welcome back, {data.professional.name}</h1>
              <p className="subtitle">{data.professional.title} • {data.professional.level} Professional</p>
            </div>
            <div className="header-actions">
              <div className="notification-bell">
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="notification-badge">{notifications.length}</span>
                )}
              </div>
              <button 
                className="btn-practice-mode"
                onClick={() => navigate('/professional/practice')}
              >
                <Zap size={16} />
                Practice Mode
              </button>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="quick-stats">
            <div className="stat-card">
              <div className="stat-icon earnings">
                <DollarSign size={20} />
              </div>
              <div className="stat-content">
                <span className="stat-label">This Month</span>
                <span className="stat-value">${data.earnings.current.toLocaleString()}</span>
                <span className={`stat-change ${data.earnings.change >= 0 ? 'positive' : 'negative'}`}>
                  {data.earnings.change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {Math.abs(data.earnings.change)}%
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon clients">
                <Users size={20} />
              </div>
              <div className="stat-content">
                <span className="stat-label">Active Clients</span>
                <span className="stat-value">{data.clients.active}</span>
                <span className="stat-subtitle">+{data.clients.new} new</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon rating">
                <Star size={20} />
              </div>
              <div className="stat-content">
                <span className="stat-label">Rating</span>
                <span className="stat-value">{data.professional.rating}</span>
                <span className="stat-subtitle">{data.professional.totalReviews} reviews</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon performance">
                <TrendingUp size={20} />
              </div>
              <div className="stat-content">
                <span className="stat-label">Satisfaction</span>
                <span className="stat-value">{data.clients.satisfaction}%</span>
                <span className="stat-subtitle">Client score</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Dashboard Grid */}
        <div className="dashboard-grid">
          {/* Left Column */}
          <div className="dashboard-column left">
            {/* Certification Status */}
            <motion.div 
              className="dashboard-card certification-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="card-header">
                <h3>
                  <Award size={18} />
                  Certification Status
                </h3>
                {data.professional.certification.status === 'certified' && (
                  <span className="badge badge-success">Active</span>
                )}
              </div>
              <div className="certification-content">
                <div className="cert-progress">
                  <div className="progress-circle">
                    <svg width="120" height="120">
                      <circle cx="60" cy="60" r="54" className="progress-bg" />
                      <circle 
                        cx="60" 
                        cy="60" 
                        r="54" 
                        className="progress-fill"
                        strokeDasharray={`${339 * (data.professional.profileCompleteness / 100)} 339`}
                      />
                    </svg>
                    <div className="progress-text">
                      {data.professional.profileCompleteness}%
                    </div>
                  </div>
                  <div className="cert-details">
                    <p className="cert-label">Profile Completeness</p>
                    <p className="cert-expiry">
                      Expires: {new Date(data.professional.certification.expiresAt).toLocaleDateString()}
                    </p>
                    <Link to="/professional/training" className="cert-link">
                      Continue Education →
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Earnings Summary */}
            <motion.div 
              className="dashboard-card earnings-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="card-header">
                <h3>
                  <DollarSign size={18} />
                  Earnings Overview
                </h3>
                <select 
                  value={timeframe} 
                  onChange={(e) => setTimeframe(e.target.value)}
                  className="timeframe-selector"
                >
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
              </div>
              <div className="earnings-content">
                <div className="earnings-main">
                  <div className="earnings-current">
                    <span className="amount">${data.earnings.current.toLocaleString()}</span>
                    <span className={`change ${data.earnings.change >= 0 ? 'positive' : 'negative'}`}>
                      {data.earnings.change >= 0 ? '+' : ''}{data.earnings.change}% vs last period
                    </span>
                  </div>
                  <div className="earnings-breakdown">
                    <div className="breakdown-item">
                      <span className="label">Commission ({data.earnings.commissionRate}%)</span>
                      <span className="value">${(data.earnings.current - data.earnings.bonusEarned).toLocaleString()}</span>
                    </div>
                    <div className="breakdown-item">
                      <span className="label">Bonuses</span>
                      <span className="value">${data.earnings.bonusEarned.toLocaleString()}</span>
                    </div>
                    <div className="breakdown-item pending">
                      <span className="label">Pending</span>
                      <span className="value">${data.earnings.pending.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <div className="next-payout">
                  <Clock size={14} />
                  Next payout: {new Date(data.earnings.nextPayout).toLocaleDateString()}
                </div>
                <Link to="/professional/earnings" className="view-details-link">
                  View Details →
                </Link>
              </div>
            </motion.div>

            {/* Client Pipeline */}
            <motion.div 
              className="dashboard-card pipeline-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="card-header">
                <h3>
                  <Users size={18} />
                  Client Pipeline
                </h3>
                <Link to="/professional/clients" className="view-all">View All</Link>
              </div>
              <div className="pipeline-content">
                <div className="pipeline-stages">
                  <div className="stage">
                    <span className="stage-label">Leads</span>
                    <span className="stage-count">{data.clients.pendingLeads}</span>
                  </div>
                  <ChevronRight size={16} className="stage-arrow" />
                  <div className="stage">
                    <span className="stage-label">Active</span>
                    <span className="stage-count">{data.clients.active}</span>
                  </div>
                  <ChevronRight size={16} className="stage-arrow" />
                  <div className="stage">
                    <span className="stage-label">Completed</span>
                    <span className="stage-count">{data.clients.completed}</span>
                  </div>
                </div>
                <div className="conversion-rate">
                  <Target size={14} />
                  <span>Conversion Rate: {data.clients.conversion}%</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column */}
          <div className="dashboard-column right">
            {/* Recent Activity */}
            <motion.div 
              className="dashboard-card activity-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="card-header">
                <h3>
                  <Clock size={18} />
                  Recent Activity
                </h3>
              </div>
              <div className="activity-list">
                {data.activity.recent.map((item, index) => (
                  <div key={index} className="activity-item">
                    <div className={`activity-icon ${item.type}`}>
                      {item.type === 'client' && <Users size={14} />}
                      {item.type === 'document' && <FileText size={14} />}
                      {item.type === 'payment' && <DollarSign size={14} />}
                      {item.type === 'lead' && <Briefcase size={14} />}
                    </div>
                    <div className="activity-content">
                      <p className="activity-action">{item.action}</p>
                      {item.client && <p className="activity-client">{item.client}</p>}
                      {item.amount && <p className="activity-amount">${item.amount}</p>}
                    </div>
                    <span className="activity-time">{item.time}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Performance Metrics */}
            <motion.div 
              className="dashboard-card performance-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="card-header">
                <h3>
                  <BarChart3 size={18} />
                  Performance
                </h3>
              </div>
              <div className="performance-metrics">
                <div className="metric">
                  <FileText size={16} />
                  <div className="metric-content">
                    <span className="metric-value">{data.performance.documentsGenerated}</span>
                    <span className="metric-label">Documents</span>
                  </div>
                </div>
                <div className="metric">
                  <Shield size={16} />
                  <div className="metric-content">
                    <span className="metric-value">{data.performance.contractsDeployed}</span>
                    <span className="metric-label">Contracts</span>
                  </div>
                </div>
                <div className="metric">
                  <MessageSquare size={16} />
                  <div className="metric-content">
                    <span className="metric-value">{data.performance.copilotSessions}</span>
                    <span className="metric-label">AI Sessions</span>
                  </div>
                </div>
                <div className="metric">
                  <Clock size={16} />
                  <div className="metric-content">
                    <span className="metric-value">{data.performance.averageResponseTime}</span>
                    <span className="metric-label">Response Time</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Achievements */}
            <motion.div 
              className="dashboard-card achievements-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div className="card-header">
                <h3>
                  <Trophy size={18} />
                  Achievements
                </h3>
                <Link to="/professional/achievements" className="view-all">View All</Link>
              </div>
              <div className="achievements-content">
                <div className="recent-achievements">
                  {data.achievements.recent.map((achievement) => (
                    <div key={achievement.id} className="achievement-badge">
                      <span className="badge-icon">{achievement.icon}</span>
                      <div className="badge-info">
                        <span className="badge-name">{achievement.name}</span>
                        <span className="badge-date">{achievement.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="achievement-progress">
                  {data.achievements.progress.map((item, index) => (
                    <div key={index} className="progress-item">
                      <div className="progress-header">
                        <span className="progress-name">{item.name}</span>
                        <span className="progress-percent">{item.current}%</span>
                      </div>
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ width: `${item.current}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="actions-grid">
            <button 
              className="action-card"
              onClick={() => navigate('/professional/clients/new')}
            >
              <Users size={24} />
              <span>Add Client</span>
            </button>
            <button 
              className="action-card"
              onClick={() => navigate('/vip/copilot')}
            >
              <MessageSquare size={24} />
              <span>AI Copilot</span>
            </button>
            <button 
              className="action-card"
              onClick={() => navigate('/builder')}
            >
              <FileText size={24} />
              <span>Contract Builder</span>
            </button>
            <button 
              className="action-card"
              onClick={() => navigate('/professional/resources')}
            >
              <BookOpen size={24} />
              <span>Resources</span>
            </button>
            <button 
              className="action-card"
              onClick={() => navigate('/professional/schedule')}
            >
              <Calendar size={24} />
              <span>Schedule</span>
            </button>
            <button 
              className="action-card"
              onClick={() => navigate('/professional/earnings')}
            >
              <DollarSign size={24} />
              <span>Earnings</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}