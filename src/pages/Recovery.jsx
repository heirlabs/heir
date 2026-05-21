import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, ArrowLeft, Building2, Wallet, FileText, Bot,
  Clock, CheckCircle, AlertCircle, XCircle, Filter, Coins,
  ChevronRight, ExternalLink, Info, DollarSign, MapPin, Calendar,
  Sparkles, TrendingUp, Users, FolderOpen, CreditCard, RefreshCw,
  Upload, Send, Download, Eye, Archive, MoreVertical
} from 'lucide-react';
import BackToDashboard from '../components/common/BackToDashboard';
import { RecoveryService } from '../services/recovery';

// Status configuration
const STATUS_CONFIG = {
  active: { color: '#10b981', gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', icon: CheckCircle, label: 'Active' },
  on_hold: { color: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', icon: Clock, label: 'On Hold' },
  pending_documents: { color: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', icon: FileText, label: 'Pending Documents' },
  in_progress: { color: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', icon: RefreshCw, label: 'In Progress' },
  completed: { color: '#22c55e', gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', icon: CheckCircle, label: 'Completed' },
  archived: { color: '#6b7280', gradient: 'linear-gradient(135deg, #374151 0%, #1f2937 100%)', icon: Archive, label: 'Archived' }
};

// Claim status configuration
const CLAIM_STATUS_CONFIG = {
  discovered: { color: '#6b7280', label: 'Discovered' },
  researching: { color: '#f59e0b', label: 'Researching' },
  ready_to_claim: { color: '#3b82f6', label: 'Ready to Claim' },
  notification_sent: { color: '#8b5cf6', label: 'Notification Sent' },
  pending_response: { color: '#f97316', label: 'Pending Response' },
  in_review: { color: '#8b5cf6', label: 'In Review' },
  approved: { color: '#10b981', label: 'Approved' },
  received: { color: '#22c55e', label: 'Received' },
  denied: { color: '#ef4444', label: 'Denied' }
};

// Animation variants - using animate prop directly to avoid hydration issues
const containerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } }
};

const cardHover = {
  scale: 1.02,
  transition: { duration: 0.2 }
};

function Recovery({ onBackToDashboard }) {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [credits, setCredits] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('cases');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [casesData, creditsData, statsData] = await Promise.all([
        RecoveryService.getCases(),
        RecoveryService.getCredits(),
        RecoveryService.getStats()
      ]);

      setCases(casesData.cases || []);
      setCredits(creditsData);
      setStats(statsData.stats || {});
    } catch (err) {
      console.error('Failed to load recovery data:', err);
      setError(err.message || 'Failed to load recovery data');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCases = cases.filter(c => {
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const name = `${c.deceased?.firstName} ${c.deceased?.lastName}`.toLowerCase();
      return name.includes(query) || c.caseNumber?.toLowerCase().includes(query);
    }
    return true;
  });

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Loading state
  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <RefreshCw size={48} color="#cfb53b" />
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      padding: '2rem'
    }}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ maxWidth: '1400px', margin: '0 auto' }}
      >
        {/* Header */}
        <motion.div variants={itemVariants} style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <BackToDashboard 
              onBackToDashboard={onBackToDashboard} 
              fallbackNavigate={navigate}
              section="recovery"
              style={{ 
                color: 'var(--color-text-muted)', 
                fontSize: '0.9rem', 
                marginBottom: '0.5rem',
                margin: 0
              }}
            />
            <h1 style={{
              fontSize: '2.5rem',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #cfb53b 0%, #ffd700 50%, #cfb53b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: '0.5rem 0 0 0'
            }}>
              Asset Recovery Center
            </h1>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
              Discover and recover assets for estates
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {/* Credit Balance */}
            <div style={{
              background: 'rgba(207, 181, 59, 0.1)',
              border: '1px solid rgba(207, 181, 59, 0.3)',
              borderRadius: '12px',
              padding: '0.75rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <Coins size={20} color="#cfb53b" />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Credits</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#cfb53b' }}>
                  {credits?.balance || 0}
                </div>
              </div>
              <button
                onClick={() => navigate('/recovery/credits')}
                style={{
                  background: 'rgba(207, 181, 59, 0.2)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.5rem',
                  cursor: 'pointer',
                  color: '#cfb53b'
                }}
              >
                <Plus size={16} />
              </button>
            </div>

            {/* New Case Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/recovery/new')}
              style={{
                background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
                border: 'none',
                borderRadius: '12px',
                padding: '0.75rem 1.5rem',
                color: '#000',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Plus size={18} />
              New Case
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div variants={itemVariants} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          {[
            { label: 'Active Cases', value: cases.filter(c => c.status === 'active').length, icon: FolderOpen, color: '#10b981' },
            { label: 'Total Claims', value: cases.reduce((sum, c) => sum + (c.claimCount || 0), 0), icon: FileText, color: '#3b82f6' },
            { label: 'Recovered', value: formatCurrency(stats?.claims?.reduce((sum, c) => sum + (c.totalAmount || 0), 0) || 0), icon: DollarSign, color: '#22c55e' },
            { label: 'Credits Used', value: credits?.stats?.totalUsed || 0, icon: Coins, color: '#f59e0b' }
          ].map((stat, i) => (
            <motion.div
              key={i}
              whileHover={cardHover}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: `${stat.color}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <stat.icon size={24} color={stat.color} />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{stat.label}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stat.value}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          {[
            { label: 'Search Assets', icon: Search, color: '#3b82f6', path: '/recovery/search' },
            { label: 'Scan Crypto', icon: Wallet, color: '#8b5cf6', path: '/recovery/crypto' },
            { label: 'AI Assistant', icon: Bot, color: '#10b981', path: '/recovery/assistant' },
            { label: 'Documents', icon: FileText, color: '#f59e0b', path: '/recovery/documents' },
            { label: 'Buy Credits', icon: CreditCard, color: '#cfb53b', path: '/recovery/credits' }
          ].map((action, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.05, background: `${action.color}15` }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate(action.path)}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '1rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s'
              }}
            >
              <action.icon size={24} color={action.color} />
              <span style={{ color: 'var(--color-text)', fontSize: '0.85rem' }}>{action.label}</span>
            </motion.button>
          ))}
        </motion.div>

        {/* Filters */}
        <motion.div variants={itemVariants} style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap'
        }}>
          <div style={{
            flex: 1,
            minWidth: '200px',
            position: 'relative'
          }}>
            <Search size={18} style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-subtle)'
            }} />
            <input
              type="text"
              placeholder="Search by name or case number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '0.875rem 1rem 0.875rem 2.75rem',
                color: 'var(--color-text)',
                fontSize: '0.95rem',
                outline: 'none'
              }}
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '0.875rem 1rem',
              color: 'var(--color-text)',
              fontSize: '0.95rem',
              cursor: 'pointer',
              outline: 'none',
              minWidth: '150px'
            }}
          >
            <option value="all">All Status</option>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
        </motion.div>

        {/* Error State */}
        {error && (
          <motion.div variants={itemVariants} style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} color="#ef4444" />
            <span style={{ color: '#ef4444' }}>{error}</span>
            <button
              onClick={loadData}
              style={{
                marginLeft: 'auto',
                background: 'rgba(239, 68, 68, 0.2)',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem 1rem',
                color: '#ef4444',
                cursor: 'pointer'
              }}
            >
              Retry
            </button>
          </motion.div>
        )}

        {/* Cases List */}
        <motion.div variants={itemVariants}>
          {filteredCases.length === 0 ? (
            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <FolderOpen size={48} color="var(--color-text-subtle)" style={{ marginBottom: '1rem' }} />
              <h3 style={{ margin: '0 0 0.5rem', color: 'var(--color-text)' }}>No Recovery Cases</h3>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
                {searchQuery || filterStatus !== 'all'
                  ? 'No cases match your filters'
                  : 'Start by creating your first recovery case'}
              </p>
              {!searchQuery && filterStatus === 'all' && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate('/recovery/new')}
                  style={{
                    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '0.75rem 1.5rem',
                    color: '#000',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Plus size={18} />
                  Create First Case
                </motion.button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {filteredCases.map((recoveryCase) => {
                const statusConfig = STATUS_CONFIG[recoveryCase.status] || STATUS_CONFIG.active;
                const StatusIcon = statusConfig.icon;

                return (
                  <motion.div
                    key={recoveryCase.id}
                    whileHover={cardHover}
                    onClick={() => navigate(`/recovery/case/${recoveryCase.id}`)}
                    style={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '16px',
                      padding: '1.5rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1rem'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          marginBottom: '0.5rem'
                        }}>
                          <span style={{
                            fontSize: '0.75rem',
                            color: 'var(--color-text-muted)',
                            fontFamily: 'monospace'
                          }}>
                            {recoveryCase.caseNumber}
                          </span>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '6px',
                            background: `${statusConfig.color}20`,
                            color: statusConfig.color,
                            fontSize: '0.75rem',
                            fontWeight: 500
                          }}>
                            <StatusIcon size={12} />
                            {statusConfig.label}
                          </span>
                        </div>

                        <h3 style={{
                          margin: '0 0 0.5rem',
                          fontSize: '1.25rem',
                          fontWeight: 600
                        }}>
                          {recoveryCase.deceased?.firstName} {recoveryCase.deceased?.lastName}
                        </h3>

                        <div style={{
                          display: 'flex',
                          gap: '1.5rem',
                          flexWrap: 'wrap',
                          fontSize: '0.85rem',
                          color: 'var(--color-text-muted)'
                        }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Calendar size={14} />
                            DOD: {formatDate(recoveryCase.deceased?.dateOfDeath)}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <MapPin size={14} />
                            {recoveryCase.jurisdiction?.state}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Users size={14} />
                            {recoveryCase.relationship}
                          </span>
                        </div>
                      </div>

                      <div style={{
                        display: 'flex',
                        gap: '2rem',
                        alignItems: 'center'
                      }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Claims</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3b82f6' }}>
                            {recoveryCase.claimCount || 0}
                          </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Documents</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                            {recoveryCase.documentCount || 0}
                          </div>
                        </div>
                        <ChevronRight size={20} color="var(--color-text-subtle)" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default Recovery;
