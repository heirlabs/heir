import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Plus, ArrowLeft, Building2, Home, Scale, RefreshCw,
  Clock, CheckCircle, AlertCircle, XCircle, Search, Filter,
  ChevronRight, ExternalLink, Info, DollarSign, MapPin, Calendar,
  Sparkles, TrendingUp, Landmark, ScrollText, Gavel, X
} from 'lucide-react';
import BackToDashboard from '../components/common/BackToDashboard';
import { FilingsService } from '../services/filings';
import { VaultService } from '../services/vault';

// Status configuration with colors and icons
const STATUS_CONFIG = {
  draft: { color: '#6b7280', gradient: 'linear-gradient(135deg, #374151 0%, #1f2937 100%)', icon: FileText, label: 'Draft' },
  validated: { color: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', icon: CheckCircle, label: 'Ready to Submit' },
  queued: { color: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', icon: Clock, label: 'In Queue' },
  submitted: { color: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', icon: Clock, label: 'Submitted' },
  processing: { color: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', icon: RefreshCw, label: 'Processing' },
  pending_review: { color: '#f97316', gradient: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', icon: Clock, label: 'Under Review' },
  correction_needed: { color: '#ef4444', gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', icon: AlertCircle, label: 'Correction Needed' },
  accepted: { color: '#10b981', gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', icon: CheckCircle, label: 'Accepted' },
  recorded: { color: '#22c55e', gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', icon: CheckCircle, label: 'Recorded' },
  cancelled: { color: '#4b5563', gradient: 'linear-gradient(135deg, #4b5563 0%, #374151 100%)', icon: XCircle, label: 'Cancelled' },
  failed: { color: '#dc2626', gradient: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', icon: XCircle, label: 'Failed' }
};

// Category icons and styling
const CATEGORY_CONFIG = {
  business_formation: { 
    icon: Building2, 
    gradient: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    label: 'Business Formation'
  },
  deed_recording: { 
    icon: Home, 
    gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
    label: 'Deed Recording'
  },
  court_filing: { 
    icon: Gavel, 
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    label: 'Court Filing'
  },
  annual_report: { 
    icon: ScrollText, 
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    label: 'Annual Report'
  },
  amendment: { 
    icon: FileText, 
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    label: 'Amendment'
  }
};

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } }
};

const cardHover = {
  scale: 1.02,
  transition: { duration: 0.2 }
};

function FilingDashboard({ onBackToDashboard }) {
  const navigate = useNavigate();
  const [filings, setFilings] = useState([]);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFiling, setSelectedFiling] = useState(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const [filingsData, statsData, categoriesData] = await Promise.all([
        FilingsService.getFilings(),
        FilingsService.getStats(),
        FilingsService.getCategories()
      ]);
      
      setFilings(filingsData.filings || []);
      setStats(statsData.stats || {});
      setCategories(categoriesData.categories || []);
    } catch (err) {
      console.error('Failed to load filings:', err);
      setError(err.message || 'Failed to load filings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshStatus = async (filing) => {
    try {
      const result = await FilingsService.checkStatus(filing.id);
      setFilings(prev => prev.map(f => 
        f.id === filing.id ? { ...f, ...result.filing } : f
      ));
    } catch (err) {
      console.error('Failed to refresh status:', err);
    }
  };

  const handleValidate = async (filing) => {
    try {
      const result = await FilingsService.validateFiling(filing.id);
      if (result.valid) {
        setFilings(prev => prev.map(f => 
          f.id === filing.id ? { ...f, status: 'validated', displayStatus: 'Ready to Submit' } : f
        ));
      } else {
        alert(`Validation failed:\n${result.errors.map(e => e.message || e).join('\n')}`);
      }
    } catch (err) {
      console.error('Failed to validate:', err);
      alert(err.message);
    }
  };

  const handleSubmit = async (filing) => {
    if (!window.confirm('Submit this filing to the state? This action cannot be undone.')) {
      return;
    }
    
    try {
      const result = await FilingsService.queueFiling(filing.id);
      setFilings(prev => prev.map(f => 
        f.id === filing.id ? { ...f, ...result.filing } : f
      ));
    } catch (err) {
      console.error('Failed to submit:', err);
      alert(err.message);
    }
  };

  const handleCancel = async (filing) => {
    if (!window.confirm('Are you sure you want to cancel this filing?')) {
      return;
    }
    
    try {
      await FilingsService.cancelFiling(filing.id);
      setFilings(prev => prev.map(f => 
        f.id === filing.id ? { ...f, status: 'cancelled', displayStatus: 'Cancelled' } : f
      ));
    } catch (err) {
      console.error('Failed to cancel:', err);
      alert(err.message);
    }
  };

  // Filter filings
  const filteredFilings = filings.filter(filing => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        filing.filingType?.toLowerCase().includes(query) ||
        filing.jurisdiction?.state?.toLowerCase().includes(query) ||
        filing.displayStatus?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    if (filterStatus !== 'all' && filing.status !== filterStatus) {
      return false;
    }
    
    if (filterCategory !== 'all' && filing.category !== filterCategory) {
      return false;
    }
    
    return true;
  });

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const getCategoryLabel = (category) => {
    return CATEGORY_CONFIG[category]?.label || category?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown';
  };

  const getFilingTypeLabel = (type) => {
    return type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown';
  };

  // Styles
  const styles = {
    container: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: "'Instrument Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      position: 'relative',
      overflow: 'hidden'
    },
    backgroundOrb: {
      position: 'absolute',
      borderRadius: '50%',
      filter: 'blur(120px)',
      opacity: 0.15,
      pointerEvents: 'none'
    },
    header: {
      background: 'var(--glass-surface)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--color-border)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    },
    headerContent: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '1rem 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    backButton: {
      color: 'var(--color-text-muted)',
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: '0.5rem',
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s ease'
    },
    titleSection: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    titleIcon: {
      width: '48px',
      height: '48px',
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 0 30px rgba(207, 181, 59, 0.3)'
    },
    title: {
      fontSize: '1.75rem',
      fontWeight: '700',
      background: 'linear-gradient(135deg, #ffffff 0%, #cfb53b 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      letterSpacing: '-0.02em'
    },
    subtitle: {
      fontSize: '0.9rem',
      color: 'var(--color-text-muted)',
      marginTop: '0.25rem'
    },
    newButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      border: 'none',
      color: '#0a0a0a',
      padding: '0.75rem 1.5rem',
      borderRadius: '12px',
      cursor: 'pointer',
      fontWeight: '600',
      fontSize: '0.95rem',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 20px rgba(207, 181, 59, 0.3)'
    },
    main: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '2rem',
      position: 'relative',
      zIndex: 1
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '1.5rem',
      marginBottom: '3rem'
    },
    statCard: {
      background: 'var(--color-surface)',
      backdropFilter: 'blur(20px)',
      borderRadius: '20px',
      padding: '1.5rem',
      border: '1px solid var(--color-border)',
      position: 'relative',
      overflow: 'hidden'
    },
    statNumber: {
      fontSize: '2.5rem',
      fontWeight: '800',
      lineHeight: 1,
      marginBottom: '0.5rem',
      letterSpacing: '-0.03em'
    },
    statLabel: {
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)',
      fontWeight: '500',
      textTransform: 'uppercase',
      letterSpacing: '0.05em'
    },
    sectionTitle: {
      fontSize: '1.25rem',
      fontWeight: '700',
      marginBottom: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    categoryGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '1rem',
      marginBottom: '3rem'
    },
    categoryCard: {
      background: 'var(--color-surface)',
      backdropFilter: 'blur(10px)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid var(--color-border)',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      textDecoration: 'none',
      color: 'var(--color-text)',
      display: 'block'
    },
    filterBar: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '1rem',
      marginBottom: '2rem',
      alignItems: 'center'
    },
    searchInput: {
      flex: '1 1 300px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.875rem 1rem 0.875rem 3rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      transition: 'all 0.2s ease'
    },
    selectInput: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.875rem 1rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      cursor: 'pointer',
      minWidth: '160px'
    },
    refreshButton: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.875rem',
      color: 'var(--color-text-muted)',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s ease'
    },
    filingCard: {
      background: 'var(--color-surface)',
      backdropFilter: 'blur(10px)',
      borderRadius: '20px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden',
      transition: 'all 0.3s ease'
    },
    filingCardContent: {
      padding: '1.5rem 2rem'
    },
    filingHeader: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '1rem',
      marginBottom: '1rem'
    },
    filingInfo: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      flex: 1
    },
    filingIcon: {
      width: '52px',
      height: '52px',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    filingTitle: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.25rem'
    },
    filingMeta: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)'
    },
    statusBadge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.5rem 1rem',
      borderRadius: '100px',
      fontSize: '0.8rem',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.03em'
    },
    actionBar: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      paddingTop: '1.25rem',
      borderTop: '1px solid var(--color-border)',
      flexWrap: 'wrap'
    },
    actionButton: {
      padding: '0.5rem 1rem',
      borderRadius: '8px',
      fontSize: '0.85rem',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      border: 'none'
    },
    emptyState: {
      textAlign: 'center',
      padding: '4rem 2rem',
      background: 'var(--color-surface)',
      borderRadius: '24px',
      border: '1px solid var(--color-border)'
    },
    modalOverlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      zIndex: 100
    },
    modal: {
      background: 'var(--color-bg-secondary)',
      borderRadius: '24px',
      maxWidth: '600px',
      width: '100%',
      maxHeight: '90vh',
      overflow: 'auto',
      border: '1px solid var(--color-border)',
      boxShadow: '0 25px 100px rgba(0, 0, 0, 0.5)'
    },
    modalHeader: {
      padding: '1.5rem 2rem',
      borderBottom: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    modalTitle: {
      fontSize: '1.5rem',
      fontWeight: '700',
      background: 'linear-gradient(135deg, #ffffff 0%, #cfb53b 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    },
    modalContent: {
      padding: '2rem'
    },
    infoGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: '1.5rem'
    },
    infoItem: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.25rem'
    },
    infoLabel: {
      fontSize: '0.75rem',
      color: 'var(--color-text-subtle)',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      fontWeight: '500'
    },
    infoValue: {
      fontSize: '1rem',
      color: 'var(--color-text)',
      fontWeight: '500'
    },
    feeSection: {
      background: 'var(--color-surface)',
      borderRadius: '16px',
      padding: '1.5rem',
      marginTop: '1.5rem'
    },
    feeRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.5rem 0'
    },
    feeTotal: {
      borderTop: '1px solid var(--color-border)',
      marginTop: '0.75rem',
      paddingTop: '0.75rem'
    }
  };

  return (
    <div style={styles.container}>
      {/* Background orbs */}
      <div style={{ ...styles.backgroundOrb, width: '600px', height: '600px', background: '#cfb53b', top: '-200px', right: '-100px' }} />
      <div style={{ ...styles.backgroundOrb, width: '400px', height: '400px', background: '#22c55e', bottom: '100px', left: '-100px' }} />
      <div style={{ ...styles.backgroundOrb, width: '300px', height: '300px', background: '#8b5cf6', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <BackToDashboard 
              onBackToDashboard={onBackToDashboard} 
              fallbackNavigate={navigate}
              section="filings"
              style={{ color: 'var(--color-text-muted)', margin: 0 }}
            />
            <div style={styles.titleSection}>
              <div style={styles.titleIcon}>
                <Landmark size={24} color="#0a0a0a" />
              </div>
              <div>
                <h1 style={styles.title}>Government Filings</h1>
                <p style={styles.subtitle}>Track and manage state registrar filings</p>
              </div>
            </div>
          </div>
          <Link
            to="/filings/new"
            style={styles.newButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(207, 181, 59, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(207, 181, 59, 0.3)';
            }}
          >
            <Plus size={18} />
            New Filing
          </Link>
        </div>
      </header>

      <main style={styles.main}>
        {/* Stats Cards */}
        {stats && (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={styles.statsGrid}
          >
            <motion.div variants={itemVariants} style={styles.statCard}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, transparent 100%)', borderRadius: '0 20px 0 100px' }} />
              <div style={{ ...styles.statNumber, color: '#cfb53b' }}>{stats.total || 0}</div>
              <div style={styles.statLabel}>Total Filings</div>
            </motion.div>
            
            <motion.div variants={itemVariants} style={styles.statCard}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, transparent 100%)', borderRadius: '0 20px 0 100px' }} />
              <div style={{ ...styles.statNumber, color: '#22c55e' }}>{stats.completed || 0}</div>
              <div style={styles.statLabel}>Completed</div>
            </motion.div>
            
            <motion.div variants={itemVariants} style={styles.statCard}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, transparent 100%)', borderRadius: '0 20px 0 100px' }} />
              <div style={{ ...styles.statNumber, color: '#f59e0b' }}>{stats.active || 0}</div>
              <div style={styles.statLabel}>In Progress</div>
            </motion.div>
            
            <motion.div variants={itemVariants} style={styles.statCard}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, transparent 100%)', borderRadius: '0 20px 0 100px' }} />
              <div style={{ ...styles.statNumber, color: '#ef4444' }}>
                {(stats.byStatus?.correction_needed || 0) + (stats.byStatus?.failed || 0)}
              </div>
              <div style={styles.statLabel}>Need Attention</div>
            </motion.div>
          </motion.div>
        )}

        {/* Quick Actions / Category Cards */}
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={styles.sectionTitle}>
            <Sparkles size={20} color="#cfb53b" />
            Start a New Filing
          </h2>
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={styles.categoryGrid}
          >
            {categories.slice(0, 3).map((category, index) => {
              const config = CATEGORY_CONFIG[category.id] || { icon: FileText, gradient: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)' };
              const Icon = config.icon;
              return (
                <motion.div key={category.id} variants={itemVariants}>
                  <Link
                    to={`/filings/new?category=${category.id}`}
                    style={styles.categoryCard}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                      e.currentTarget.style.borderColor = 'rgba(207, 181, 59, 0.3)';
                      e.currentTarget.style.transform = 'translateY(-4px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                      <div style={{
                        width: '56px',
                        height: '56px',
                        background: config.gradient,
                        borderRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 0 30px ${config.gradient.includes('#cfb53b') ? 'rgba(207, 181, 59, 0.2)' : 'rgba(0, 0, 0, 0.2)'}`
                      }}>
                        <Icon size={24} color="white" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.5rem' }}>
                          {category.name}
                        </h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                          {category.description}
                        </p>
                      </div>
                      <ChevronRight size={20} style={{ color: 'var(--color-text-subtle)' }} />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Filters */}
        <div style={styles.filterBar}>
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-subtle)' }} />
            <input
              type="text"
              placeholder="Search filings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
              onFocus={(e) => e.currentTarget.style.borderColor = 'rgba(207, 181, 59, 0.5)'}
              onBlur={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={styles.selectInput}
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={styles.selectInput}
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <button
            onClick={loadData}
            style={styles.refreshButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(207, 181, 59, 0.5)';
              e.currentTarget.style.color = '#cfb53b';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)';
            }}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Filings List */}
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
              <RefreshCw size={40} color="#cfb53b" />
            </motion.div>
            <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Loading filings...</p>
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '4rem' }}>
            <AlertCircle size={48} color="#ef4444" style={{ marginBottom: '1rem' }} />
            <p style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</p>
            <button
              onClick={loadData}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Try Again
            </button>
          </div>
        ) : filteredFilings.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={styles.emptyState}
          >
            <div style={{
              width: '80px',
              height: '80px',
              background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <FileText size={36} color="#cfb53b" />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.5rem' }}>
              No Filings Found
            </h3>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
              {searchQuery || filterStatus !== 'all' || filterCategory !== 'all'
                ? 'Try adjusting your filters to see more results'
                : 'Start by creating your first government filing to manage your estate documentation'}
            </p>
            <Link
              to="/filings/new"
              style={{
                ...styles.newButton,
                display: 'inline-flex'
              }}
            >
              <Plus size={18} />
              Create Your First Filing
            </Link>
          </motion.div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            {filteredFilings.map(filing => {
              const statusConfig = STATUS_CONFIG[filing.status] || STATUS_CONFIG.draft;
              const StatusIcon = statusConfig.icon;
              const categoryConfig = CATEGORY_CONFIG[filing.category] || { icon: FileText, gradient: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)' };
              const CategoryIcon = categoryConfig.icon;
              
              return (
                <motion.div
                  key={filing.id}
                  variants={itemVariants}
                  style={styles.filingCard}
                  whileHover={{ borderColor: 'rgba(207, 181, 59, 0.2)' }}
                >
                  <div style={styles.filingCardContent}>
                    <div style={styles.filingHeader}>
                      <div style={styles.filingInfo}>
                        <div style={{ ...styles.filingIcon, background: categoryConfig.gradient }}>
                          <CategoryIcon size={24} color="white" />
                        </div>
                        <div>
                          <h3 style={styles.filingTitle}>
                            {getFilingTypeLabel(filing.filingType)}
                          </h3>
                          <div style={styles.filingMeta}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                              <MapPin size={14} />
                              {filing.jurisdiction?.state || 'Unknown'}
                            </span>
                            <span style={{ color: 'var(--color-text-subtle)' }}>•</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                              <Calendar size={14} />
                              {formatDate(filing.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{
                          ...styles.statusBadge,
                          background: `${statusConfig.color}20`,
                          color: statusConfig.color
                        }}>
                          <StatusIcon size={14} />
                          {filing.displayStatus || statusConfig.label}
                        </div>

                        {filing.fees?.total > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: 'var(--color-text-muted)' }}>
                            <DollarSign size={16} />
                            <span style={{ fontWeight: '600' }}>{formatCurrency(filing.fees.total)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={styles.actionBar}>
                      <button
                        onClick={() => setSelectedFiling(filing)}
                        style={{
                          ...styles.actionButton,
                          background: 'var(--color-surface)',
                          color: 'var(--color-text)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
                      >
                        View Details
                      </button>
                      
                      {filing.status === 'draft' && (
                        <>
                          <button
                            onClick={() => navigate(`/filings/edit/${filing.id}`)}
                            style={{
                              ...styles.actionButton,
                              background: 'var(--color-surface)',
                              color: 'var(--color-text)'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleValidate(filing)}
                            style={{
                              ...styles.actionButton,
                              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                              color: 'white'
                            }}
                          >
                            <CheckCircle size={14} />
                            Validate
                          </button>
                        </>
                      )}
                      
                      {filing.status === 'validated' && (
                        <button
                          onClick={() => handleSubmit(filing)}
                          style={{
                            ...styles.actionButton,
                            background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
                            color: '#0a0a0a'
                          }}
                        >
                          <Sparkles size={14} />
                          Submit to State
                        </button>
                      )}
                      
                      {filing.status === 'correction_needed' && (
                        <button
                          onClick={() => navigate(`/filings/edit/${filing.id}`)}
                          style={{
                            ...styles.actionButton,
                            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                            color: 'white'
                          }}
                        >
                          <AlertCircle size={14} />
                          Fix & Resubmit
                        </button>
                      )}
                      
                      {['submitted', 'processing', 'pending_review', 'accepted'].includes(filing.status) && (
                        <button
                          onClick={() => handleRefreshStatus(filing)}
                          style={{
                            ...styles.actionButton,
                            background: 'var(--color-surface)',
                            color: 'var(--color-text)'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
                        >
                          <RefreshCw size={14} />
                          Refresh Status
                        </button>
                      )}
                      
                      {filing.provider?.trackingUrl && (
                        <a
                          href={filing.provider.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            ...styles.actionButton,
                            background: 'var(--color-surface)',
                            color: 'var(--color-text)',
                            textDecoration: 'none'
                          }}
                        >
                          <ExternalLink size={14} />
                          Track
                        </a>
                      )}
                      
                      {['draft', 'validated', 'queued'].includes(filing.status) && (
                        <button
                          onClick={() => handleCancel(filing)}
                          style={{
                            ...styles.actionButton,
                            background: 'rgba(239, 68, 68, 0.1)',
                            color: '#ef4444',
                            marginLeft: 'auto'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    {/* Rejection Info */}
                    {filing.status === 'correction_needed' && filing.rejections?.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{
                          marginTop: '1rem',
                          padding: '1rem',
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          borderRadius: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                          <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <p style={{ fontSize: '0.9rem', color: '#fca5a5', fontWeight: '500', marginBottom: '0.5rem' }}>
                              Correction Required
                            </p>
                            {filing.rejections.map((rejection, idx) => (
                              <p key={idx} style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                                {rejection.field && (
                                  <span style={{ 
                                    background: 'rgba(239, 68, 68, 0.2)', 
                                    padding: '0.125rem 0.5rem', 
                                    borderRadius: '4px',
                                    fontFamily: 'monospace',
                                    fontSize: '0.8rem',
                                    marginRight: '0.5rem'
                                  }}>
                                    {rejection.field}
                                  </span>
                                )}
                                {rejection.message}
                                {rejection.suggestedFix && (
                                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                                    💡 {rejection.suggestedFix}
                                  </span>
                                )}
                              </p>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Success Info */}
                    {filing.status === 'recorded' && filing.result && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{
                          marginTop: '1rem',
                          padding: '1rem',
                          background: 'rgba(34, 197, 94, 0.1)',
                          border: '1px solid rgba(34, 197, 94, 0.2)',
                          borderRadius: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                          <CheckCircle size={18} color="#22c55e" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <p style={{ fontSize: '0.9rem', color: '#86efac', fontWeight: '500', marginBottom: '0.5rem' }}>
                              Successfully Recorded
                            </p>
                            {filing.result.filingNumber && (
                              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                                Filing #: <span style={{ fontFamily: 'monospace', color: 'var(--color-text)' }}>{filing.result.filingNumber}</span>
                              </p>
                            )}
                            {filing.result.recordedDate && (
                              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                                Recorded: {formatDate(filing.result.recordedDate)}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Filing Detail Modal */}
        <AnimatePresence>
          {selectedFiling && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={styles.modalOverlay}
              onClick={() => setSelectedFiling(null)}
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                style={styles.modal}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={styles.modalHeader}>
                  <h2 style={styles.modalTitle}>Filing Details</h2>
                  <button
                    onClick={() => setSelectedFiling(null)}
                    style={{
                      background: 'var(--color-surface)',
                      border: 'none',
                      color: 'var(--color-text-muted)',
                      padding: '0.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div style={styles.modalContent}>
                  {/* Basic Info */}
                  <div style={styles.infoGrid}>
                    <div style={styles.infoItem}>
                      <span style={styles.infoLabel}>Filing Type</span>
                      <span style={styles.infoValue}>{getFilingTypeLabel(selectedFiling.filingType)}</span>
                    </div>
                    <div style={styles.infoItem}>
                      <span style={styles.infoLabel}>Category</span>
                      <span style={styles.infoValue}>{getCategoryLabel(selectedFiling.category)}</span>
                    </div>
                    <div style={styles.infoItem}>
                      <span style={styles.infoLabel}>State</span>
                      <span style={styles.infoValue}>{selectedFiling.jurisdiction?.state}</span>
                    </div>
                    <div style={styles.infoItem}>
                      <span style={styles.infoLabel}>Status</span>
                      <span style={{ 
                        ...styles.infoValue, 
                        color: STATUS_CONFIG[selectedFiling.status]?.color || 'var(--color-text)'
                      }}>
                        {selectedFiling.displayStatus}
                      </span>
                    </div>
                  </div>

                  {/* Fees */}
                  {selectedFiling.fees && (
                    <div style={styles.feeSection}>
                      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem', color: 'var(--color-text-muted)' }}>
                        Fee Breakdown
                      </h3>
                      <div style={styles.feeRow}>
                        <span style={{ color: 'var(--color-text-muted)' }}>State Filing Fee</span>
                        <span style={{ color: 'var(--color-text)' }}>{formatCurrency(selectedFiling.fees.stateFee)}</span>
                      </div>
                      <div style={styles.feeRow}>
                        <span style={{ color: 'var(--color-text-muted)' }}>Service Fee</span>
                        <span style={{ color: 'var(--color-text)' }}>{formatCurrency(selectedFiling.fees.serviceFee)}</span>
                      </div>
                      {selectedFiling.fees.expediteFee > 0 && (
                        <div style={styles.feeRow}>
                          <span style={{ color: 'var(--color-text-muted)' }}>Expedite Fee</span>
                          <span style={{ color: 'var(--color-text)' }}>{formatCurrency(selectedFiling.fees.expediteFee)}</span>
                        </div>
                      )}
                      <div style={{ ...styles.feeRow, ...styles.feeTotal }}>
                        <span style={{ color: 'var(--color-text)', fontWeight: '600' }}>Total</span>
                        <span style={{ color: '#cfb53b', fontWeight: '700', fontSize: '1.1rem' }}>
                          {formatCurrency(selectedFiling.fees.totalFee)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Provider Info */}
                  {selectedFiling.provider?.orderId && (
                    <div style={{ ...styles.feeSection, marginTop: '1rem' }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem', color: 'var(--color-text-muted)' }}>
                        Tracking Information
                      </h3>
                      <div style={styles.feeRow}>
                        <span style={{ color: 'var(--color-text-muted)' }}>Order ID</span>
                        <span style={{ color: 'var(--color-text)', fontFamily: 'monospace' }}>{selectedFiling.provider.orderId}</span>
                      </div>
                      {selectedFiling.provider.confirmationNumber && (
                        <div style={styles.feeRow}>
                          <span style={{ color: 'var(--color-text-muted)' }}>Confirmation #</span>
                          <span style={{ color: 'var(--color-text)', fontFamily: 'monospace' }}>{selectedFiling.provider.confirmationNumber}</span>
                        </div>
                      )}
                      {selectedFiling.provider.submittedAt && (
                        <div style={styles.feeRow}>
                          <span style={{ color: 'var(--color-text-muted)' }}>Submitted</span>
                          <span style={{ color: 'var(--color-text)' }}>{formatDate(selectedFiling.provider.submittedAt)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Result */}
                  {selectedFiling.result?.filingNumber && (
                    <div style={{
                      ...styles.feeSection,
                      marginTop: '1rem',
                      background: 'rgba(34, 197, 94, 0.1)',
                      border: '1px solid rgba(34, 197, 94, 0.2)'
                    }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem', color: '#86efac' }}>
                        Result
                      </h3>
                      <div style={styles.feeRow}>
                        <span style={{ color: 'var(--color-text-muted)' }}>Filing Number</span>
                        <span style={{ color: '#cfb53b', fontFamily: 'monospace', fontWeight: '700' }}>
                          {selectedFiling.result.filingNumber}
                        </span>
                      </div>
                      {selectedFiling.result.recordedDate && (
                        <div style={styles.feeRow}>
                          <span style={{ color: 'var(--color-text-muted)' }}>Recorded Date</span>
                          <span style={{ color: 'var(--color-text)' }}>{formatDate(selectedFiling.result.recordedDate)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Timestamps */}
                  <div style={{ 
                    marginTop: '1.5rem', 
                    paddingTop: '1rem', 
                    borderTop: '1px solid var(--color-border)',
                    fontSize: '0.8rem',
                    color: 'var(--color-text-subtle)'
                  }}>
                    <p>Created: {formatDate(selectedFiling.createdAt)}</p>
                    <p>Last Updated: {formatDate(selectedFiling.updatedAt)}</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default FilingDashboard;
