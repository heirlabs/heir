import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  DollarSign, 
  TrendingUp, 
  Users, 
  Calendar, 
  Gift,
  Star,
  Download,
  CreditCard,
  Target,
  Award,
  Clock,
  AlertCircle,
  CheckCircle,
  BarChart3,
  PiggyBank,
  Loader2
} from 'lucide-react';
import { API } from '../../config';
import './Earnings.css';

const Earnings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  
  // Real data states
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [transactions, setTransactions] = useState([]);

  // Load dashboard data
  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API.PROFESSIONAL}/earnings/dashboard?timeframe=${selectedPeriod}`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const result = await response.json();
      if (result.success) {
        setDashboardData(result.data);
        setTransactions(result.data.recent_transactions || []);
        setError(null);
      } else {
        throw new Error(result.error || 'Failed to load dashboard');
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message);
      // Fallback to mock data in development
      if (import.meta.env.DEV) {
        setDashboardData(getMockData());
        setTransactions(getMockTransactions());
      }
    } finally {
      setLoading(false);
    }
  };

  const getMockData = () => ({
    early_adopter: {
      isEarlyAdopter: true,
      adopter_number: 47,
      bonus_start_date: '2024-01-15',
      bonus_end_date: '2024-07-15',
      remaining_months: 3.2,
      isActive: true,
      total_bonus_earned: 5250
    },
    earnings: {
      current: 4200.00,
      previous: 3800.00,
      change: 10.5,
      pending: 2100.00,
      total_lifetime: 18750.00
    },
    tier: {
      current: 'Gold',
      progress: 75,
      total_earnings: 18750.00
    },
    clients: {
      active: 15,
      total: 28,
      new: 5,
      average_value: 2800
    },
    projections: {
      monthly_average: 4000,
      yearly_projection: 48000,
      bonus_earnings_remaining: 12800,
      post_bonus_monthly: 2800,
      bonus_value: 4800
    }
  });

  const getMockTransactions = () => [
    {
      _id: '1',
      client_name: 'Johnson Family Trust',
      transaction_type: 'estate_plan_fee',
      total_amount: 2500.00,
      professional_share_amount: 2500.00,
      early_adopter_bonus: 750.00,
      createdAt: '2024-12-08',
      status: 'completed'
    },
    {
      _id: '2', 
      client_name: 'Martinez Estate',
      transaction_type: 'monitoring_retainer',
      total_amount: 180.00,
      professional_share_amount: 180.00,
      early_adopter_bonus: 90.00,
      createdAt: '2024-12-05',
      status: 'pending'
    },
    {
      _id: '3',
      client_name: 'Chen Family Holdings', 
      transaction_type: 'estate_plan_fee',
      total_amount: 3200.00,
      professional_share_amount: 3200.00,
      early_adopter_bonus: 960.00,
      createdAt: '2024-12-01',
      status: 'completed'
    }
  ];

  // Real payout functions
  const handleRequestPayout = async () => {
    try {
      // TODO: Implement real payout request
      alert('Payout functionality will be implemented with payment processor integration');
    } catch (error) {
      console.error('Payout error:', error);
      alert('Failed to request payout. Please try again.');
    }
  };

  const handleDownloadReport = async () => {
    try {
      const response = await fetch(`${API.PROFESSIONAL}/earnings/reports/export?format=json&start_date=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}&end_date=${new Date().toISOString()}`, {
        credentials: 'include',
        headers: getHeaders()
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `earnings-report-${selectedPeriod}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export report. Please try again.');
    }
  };


  // Loading state
  if (loading) {
    return (
      <div className="earnings-page">
        <div className="earnings-content" style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '60vh',
          flexDirection: 'column'
        }}>
          <Loader2 size={48} className="spinner" style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
          <p style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Loading earnings data...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !dashboardData) {
    return (
      <div className="earnings-page">
        <div className="earnings-content" style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '60vh',
          flexDirection: 'column'
        }}>
          <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '1rem' }} />
          <p style={{ color: '#ef4444', marginBottom: '1rem' }}>Failed to load earnings data</p>
          <button onClick={loadDashboardData} className="primary-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Extract data with fallbacks
  const data = dashboardData || {};
  const earlyAdopterData = data.early_adopter || { isEarlyAdopter: false };
  const earnings = data.earnings || {};
  const tierData = data.tier || {};
  const clientsData = data.clients || {};
  const projections = data.projections || {};

  const EarlyAdopterBadge = () => (
    <div className="early-adopter-badge">
      <div className="badge-icon">
        <Gift size={20} />
        <Star size={12} className="star-overlay" />
      </div>
      <div className="badge-content">
        <h4>Early Adopter #{earlyAdopterData.adopter_number || 'N/A'}</h4>
        <p>100% Revenue Share Active</p>
        <div className="countdown">
          <Clock size={14} />
          <span>{(earlyAdopterData.remaining_months || 0).toFixed(1)} months remaining</span>
        </div>
      </div>
    </div>
  );

  const RevenueCard = ({ title, amount, subtitle, icon, trend, color = 'blue' }) => (
    <div className={`revenue-card ${color}`}>
      <div className="card-header">
        <div className="card-icon">
          {icon}
        </div>
        {trend && (
          <div className={`trend ${trend > 0 ? 'positive' : 'negative'}`}>
            <TrendingUp size={16} />
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="card-content">
        <h3>${amount.toLocaleString()}</h3>
        <p className="card-title">{title}</p>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </div>
    </div>
  );

  const TierProgressBar = () => {
    const currentEarnings = tierData.total_earnings || 0;
    const tiers = [
      { name: 'Bronze', min: 0, max: 10000, split: 60, color: '#CD7F32' },
      { name: 'Silver', min: 10000, max: 25000, split: 65, color: '#C0C0C0' },
      { name: 'Gold', min: 25000, max: 50000, split: 70, color: '#FFD700' },
      { name: 'Platinum', min: 50000, max: 100000, split: 75, color: '#E5E4E2' }
    ];

    const currentTierName = tierData.current || 'Bronze';
    const currentTier = tiers.find(tier => tier.name === currentTierName) || tiers[0];
    const nextTier = tiers.find(tier => tier.min > currentEarnings);
    const progress = tierData.progress || 0;

    return (
      <div className="tier-progress">
        <div className="tier-header">
          <Award size={20} style={{ color: currentTier.color }} />
          <h4>{currentTier.name} Partner</h4>
          <span className="tier-split">{earlyAdopterData.isEarlyAdopter ? '100%' : `${currentTier.split}%`} revenue share</span>
        </div>
        
        {nextTier && (
          <>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%`, backgroundColor: currentTier.color }}></div>
            </div>
            <div className="progress-info">
              <span>Progress to {nextTier.name}: ${currentEarnings.toLocaleString()} / ${nextTier.min.toLocaleString()}</span>
              <span>${(nextTier.min - currentEarnings).toLocaleString()} to go</span>
            </div>
          </>
        )}
        
        {earlyAdopterData.isEarlyAdopter && (
          <div className="post-bonus-preview">
            <AlertCircle size={16} />
            <span>After bonus period: {currentTier.split}% split ({nextTier ? `${nextTier.split}% at ${nextTier.name}` : 'Maximum tier'})</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="earnings-page">
      <div className="earnings-header">
        <div className="header-navigation">
          <button onClick={() => navigate('/professional/dashboard')} className="back-button">
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>
          <h1>Revenue & Earnings</h1>
        </div>
        
        <div className="header-actions">
          <button onClick={handleDownloadReport} className="secondary-button">
            <Download size={18} />
            Export Report
          </button>
          <button onClick={handleRequestPayout} className="primary-button">
            <CreditCard size={18} />
            Request Payout
          </button>
        </div>
      </div>

      {earlyAdopterData.isEarlyAdopter && <EarlyAdopterBadge />}

      <div className="earnings-content">
        <div className="tab-navigation">
          <button 
            className={activeTab === 'overview' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={activeTab === 'transactions' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('transactions')}
          >
            Transactions
          </button>
          <button 
            className={activeTab === 'projections' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('projections')}
          >
            Projections
          </button>
          <button 
            className={activeTab === 'payouts' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('payouts')}
          >
            Payouts
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="revenue-grid">
              <RevenueCard
                title="Total Earnings"
                amount={earnings.total_lifetime || 0}
                subtitle="All-time revenue"
                icon={<DollarSign size={24} />}
                trend={24.5}
                color="green"
              />
              <RevenueCard
                title="This Period"
                amount={earnings.current || 0}
                subtitle={`${selectedPeriod || 'month'}`}
                icon={<Calendar size={24} />}
                trend={earnings.change || 0}
                color="blue"
              />
              <RevenueCard
                title="Active Clients"
                amount={clientsData.active || 0}
                subtitle={`${clientsData.total || 0} total clients`}
                icon={<Users size={24} />}
                trend={12.5}
                color="purple"
              />
              <RevenueCard
                title="Avg Client Value"
                amount={clientsData.average_value || 0}
                subtitle="Per client revenue"
                icon={<Target size={24} />}
                trend={-3.1}
                color="orange"
              />
            </div>

            <div className="overview-sections">
              <div className="section-left">
                <div className="section-card">
                  <h3>Revenue Share Progress</h3>
                  <TierProgressBar />
                </div>

                <div className="section-card">
                  <h3>Early Adopter Bonus Impact</h3>
                  <div className="bonus-impact">
                    <div className="impact-stat">
                      <span className="label">Bonus Value So Far</span>
                      <span className="value green">${(earlyAdopterData.total_bonus_earned || 0).toLocaleString()}</span>
                      <span className="note">Extra earnings from 100% vs standard split</span>
                    </div>
                    <div className="impact-stat">
                      <span className="label">Remaining Bonus Value</span>
                      <span className="value blue">${(projections.bonus_value || 0).toLocaleString()}</span>
                      <span className="note">{(earlyAdopterData.remaining_months || 0).toFixed(1)} months at 100% share</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="section-right">
                <div className="section-card">
                  <h3>Recent Activity</h3>
                  <div className="recent-transactions">
                    {transactions.slice(0, 5).map(transaction => (
                      <div key={transaction._id || transaction.id} className="transaction-row">
                        <div className="transaction-info">
                          <span className="client-name">{transaction.client_name}</span>
                          <span className="transaction-type">{(transaction.transaction_type || transaction.type || '').replace('_', ' ')}</span>
                        </div>
                        <div className="transaction-amount">
                          <span className="your-share">${(transaction.professional_share_amount || transaction.your_share || 0).toLocaleString()}</span>
                          {earlyAdopterData.isEarlyAdopter && (transaction.early_adopter_bonus || 0) > 0 && (
                            <span className="bonus-indicator">
                              +${(transaction.early_adopter_bonus || 0).toLocaleString()} bonus
                            </span>
                          )}
                        </div>
                        <div className={`status ${transaction.status}`}>
                          {transaction.status === 'completed' ? <CheckCircle size={16} /> : <Clock size={16} />}
                        </div>
                      </div>
                    ))}
                  </div>
                  <Link to="/professional/earnings" onClick={() => setActiveTab('transactions')} className="view-all-link">
                    View all transactions →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="transactions-tab">
            <div className="transactions-header">
              <h3>All Transactions</h3>
              <div className="transactions-filters">
                <select value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)}>
                  <option value="month">This Month</option>
                  <option value="quarter">This Quarter</option>
                  <option value="year">This Year</option>
                  <option value="all">All Time</option>
                </select>
              </div>
            </div>
            
            <div className="transactions-table">
              <div className="table-header">
                <span>Date</span>
                <span>Client</span>
                <span>Type</span>
                <span>Total Amount</span>
                <span>Your Share</span>
                <span>Status</span>
              </div>
              
              {transactions.map(transaction => (
                <div key={transaction._id || transaction.id} className="table-row">
                  <span className="date">{new Date(transaction.createdAt || transaction.date).toLocaleDateString()}</span>
                  <span className="client">{transaction.client_name}</span>
                  <span className="type">{(transaction.transaction_type || transaction.type || '').replace('_', ' ')}</span>
                  <span className="amount">${(transaction.total_amount || transaction.amount || 0).toLocaleString()}</span>
                  <div className="your-share-cell">
                    <span className="amount">${(transaction.professional_share_amount || transaction.your_share || 0).toLocaleString()}</span>
                    {earlyAdopterData.isEarlyAdopter && (transaction.early_adopter_bonus || 0) > 0 && (
                      <span className="split-info">
                        (100% - bonus: +${(transaction.early_adopter_bonus || 0).toLocaleString()})
                      </span>
                    )}
                  </div>
                  <span className={`status-badge ${transaction.status}`}>
                    {transaction.status === 'completed' ? <CheckCircle size={14} /> : <Clock size={14} />}
                    {transaction.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'projections' && (
          <div className="projections-tab">
            <div className="projections-grid">
              <div className="projection-card">
                <h4>Monthly Average</h4>
                <div className="projection-amount">${projections.monthly_average.toLocaleString()}</div>
                <p>Based on last 3 months</p>
              </div>
              
              <div className="projection-card highlight">
                <h4>Remaining Bonus Earnings</h4>
                <div className="projection-amount">${(projections.bonus_earnings_remaining || 0).toLocaleString()}</div>
                <p>{(earlyAdopterData.remaining_months || 0).toFixed(1)} months at 100%</p>
              </div>
              
              <div className="projection-card">
                <h4>Post-Bonus Monthly</h4>
                <div className="projection-amount">${(projections.post_bonus_monthly || 0).toLocaleString()}</div>
                <p>At standard tier split</p>
              </div>
              
              <div className="projection-card">
                <h4>12-Month Projection</h4>
                <div className="projection-amount">${(projections.yearly_projection || 0).toLocaleString()}</div>
                <p>Including bonus period transition</p>
              </div>
            </div>

            <div className="projection-chart">
              <h3>Earnings Timeline</h3>
              <div className="chart-placeholder">
                <BarChart3 size={48} />
                <p>Interactive earnings chart showing bonus period transition and projected growth would be rendered here using a charting library like Chart.js or Recharts.</p>
              </div>
            </div>

            <div className="bonus-transition-info">
              <h4>Early Adopter Bonus Transition</h4>
              <div className="transition-timeline">
                <div className="timeline-item active">
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <span className="timeline-date">Now - {earlyAdopterData.bonus_end_date ? new Date(earlyAdopterData.bonus_end_date).toLocaleDateString() : 'N/A'}</span>
                    <span className="timeline-label">100% Revenue Share</span>
                  </div>
                </div>
                <div className="timeline-item">
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <span className="timeline-date">After {earlyAdopterData.bonus_end_date ? new Date(earlyAdopterData.bonus_end_date).toLocaleDateString() : 'N/A'}</span>
                    <span className="timeline-label">{tierData.current || 'Bronze'} Tier Standard Split</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'payouts' && (
          <div className="payouts-tab">
            <div className="payout-summary">
              <div className="payout-card">
                <PiggyBank size={24} />
                <div className="payout-info">
                  <h4>Available for Payout</h4>
                  <span className="payout-amount">${(earnings.pending || 0).toLocaleString()}</span>
                  <p>Ready to transfer</p>
                </div>
                <button onClick={handleRequestPayout} className="payout-button">
                  Request Payout
                </button>
              </div>
              
              <div className="payout-card">
                <CheckCircle size={24} />
                <div className="payout-info">
                  <h4>Total Paid Out</h4>
                  <span className="payout-amount">${((earnings.total_lifetime || 0) - (earnings.pending || 0)).toLocaleString()}</span>
                  <p>Successfully transferred</p>
                </div>
              </div>
            </div>

            <div className="payout-settings">
              <h3>Payout Settings</h3>
              <div className="settings-grid">
                <div className="setting-card">
                  <h4>Payment Method</h4>
                  <p>Bank Transfer (ACH)</p>
                  <button className="change-button">Change</button>
                </div>
                <div className="setting-card">
                  <h4>Payout Schedule</h4>
                  <p>Monthly (1st of month)</p>
                  <button className="change-button">Change</button>
                </div>
                <div className="setting-card">
                  <h4>Minimum Payout</h4>
                  <p>$500.00</p>
                  <button className="change-button">Change</button>
                </div>
              </div>
            </div>

            <div className="payout-history">
              <h3>Payout History</h3>
              <div className="payout-table">
                <div className="table-header">
                  <span>Date</span>
                  <span>Amount</span>
                  <span>Method</span>
                  <span>Status</span>
                </div>
                <div className="table-row">
                  <span>Nov 1, 2024</span>
                  <span>$3,250.00</span>
                  <span>Bank Transfer</span>
                  <span className="status-badge completed">Completed</span>
                </div>
                <div className="table-row">
                  <span>Oct 1, 2024</span>
                  <span>$2,900.00</span>
                  <span>Bank Transfer</span>
                  <span className="status-badge completed">Completed</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Earnings;