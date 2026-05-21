/**
 * AdvisorDashboard Page
 * 
 * Central hub for professional advisors to view analytics,
 * manage leads, and track their profile performance.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart2,
  Eye,
  Users,
  MessageSquare,
  Search,
  Shield,
  Award,
  ChevronRight,
  TrendingUp,
  Clock,
  Star,
  Crown,
  Mail,
  Phone,
  Calendar,
  UserPlus,
  FileText,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle,
  ArrowUpRight
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function AdvisorDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [advisorData, setAdvisorData] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [leads, setLeads] = useState([]);
  const [analytics, setAnalytics] = useState({
    profileViews: 0,
    searchAppearances: 0,
    contactRequests: 0,
    profileViewsTrend: 0,
    searchTrend: 0,
    contactTrend: 0
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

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
      
      // Fetch advisor profile, subscription, and analytics in parallel
      const [profileRes, subscriptionRes, analyticsRes, leadsRes] = await Promise.all([
        fetch(`${API.URL}/api/advisors/me`, {
          credentials: 'include',
          headers: getHeaders()
        }),
        fetch(`${API.URL}/api/subscription`, {
          credentials: 'include',
          headers: getHeaders()
        }),
        fetch(`${API.URL}/api/advisors/me/analytics`, {
          credentials: 'include',
          headers: getHeaders()
        }),
        fetch(`${API.URL}/api/advisors/me/leads`, {
          credentials: 'include',
          headers: getHeaders()
        })
      ]);

      if (!profileRes.ok) {
        if (profileRes.status === 404) {
          // User is not an advisor, redirect to apply page
          navigate('/community/advisors/apply');
          return;
        }
        throw new Error('Failed to load advisor data');
      }

      const [profileData, subscriptionData, analyticsData, leadsData] = await Promise.all([
        profileRes.json(),
        subscriptionRes.json(),
        analyticsRes.ok ? analyticsRes.json() : { analytics: {} },
        leadsRes.ok ? leadsRes.json() : { leads: [] }
      ]);

      setAdvisorData(profileData.advisor || profileData);
      setSubscription(subscriptionData.subscription || subscriptionData);
      setAnalytics(analyticsData.analytics || analyticsData);
      setLeads(leadsData.leads || []);

    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading Advisor Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.page}>
        <div style={styles.errorCard}>
          <AlertCircle size={32} color="#ef4444" />
          <p style={styles.errorText}>{error}</p>
          <button onClick={loadDashboardData} style={styles.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const isPro = subscription?.plan === 'advisor_pro' || subscription?.plan === 'enterprise';
  const isVerified = advisorData?.verificationStatus === 'verified';
  const hasAnalytics = subscription?.limits?.analyticsAccess;
  const hasClientCrm = subscription?.limits?.clientCrm;

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.headerLeft}>
            <Link to="/community/advisors" style={styles.backLink}>← Advisor Directory</Link>
            <h1 style={styles.title}>Advisor Dashboard</h1>
          </div>
          <div style={styles.headerBadges}>
            {isVerified && (
              <div style={styles.verifiedBadge}>
                <Shield size={14} />
                <span>Verified</span>
              </div>
            )}
            {isPro && (
              <div style={styles.proBadge}>
                <Crown size={14} />
                <span>Pro</span>
              </div>
            )}
          </div>
        </header>

        {/* Pro Upgrade Banner (if not Pro) */}
        {!isPro && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={styles.upgradeBanner}
          >
            <div style={styles.upgradeBannerContent}>
              <Crown size={24} color={GOLD} />
              <div>
                <h3 style={styles.upgradeBannerTitle}>Upgrade to Pro</h3>
                <p style={styles.upgradeBannerText}>
                  Get featured listing, unlimited leads, client CRM, and more
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/community/advisors/upgrade')}
              style={styles.upgradeBannerButton}
            >
              Upgrade Now
              <ArrowUpRight size={16} />
            </button>
          </motion.div>
        )}

        {/* VIP Certification Status */}
        {!isVerified && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={styles.certificationCard}
          >
            <div style={styles.certificationIcon}>
              <Award size={24} color={GOLD} />
            </div>
            <div style={styles.certificationContent}>
              <h3 style={styles.certificationTitle}>Complete VIP Certification</h3>
              <p style={styles.certificationText}>
                Get verified to build trust and appear higher in search results
              </p>
            </div>
            <Link to="/vip" style={styles.certificationButton}>
              Start Certification
              <ChevronRight size={16} />
            </Link>
          </motion.div>
        )}

        {/* Analytics Cards */}
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <BarChart2 size={20} />
            Profile Analytics
          </h2>
          {!hasAnalytics && (
            <span style={styles.proFeatureTag}>
              <Lock size={12} />
              Pro Feature
            </span>
          )}
        </div>

        <div style={styles.analyticsGrid}>
          <AnalyticsCard
            icon={<Eye size={24} />}
            label="Profile Views"
            value={hasAnalytics ? analytics.profileViews : '—'}
            trend={hasAnalytics ? analytics.profileViewsTrend : null}
            locked={!hasAnalytics}
            color="#4285f4"
          />
          <AnalyticsCard
            icon={<Search size={24} />}
            label="Search Appearances"
            value={hasAnalytics ? analytics.searchAppearances : '—'}
            trend={hasAnalytics ? analytics.searchTrend : null}
            locked={!hasAnalytics}
            color="#34a853"
          />
          <AnalyticsCard
            icon={<MessageSquare size={24} />}
            label="Contact Requests"
            value={hasAnalytics ? analytics.contactRequests : '—'}
            trend={hasAnalytics ? analytics.contactTrend : null}
            locked={!hasAnalytics}
            color={GOLD}
          />
        </div>

        {/* Leads Inbox */}
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <Users size={20} />
            Lead Inbox
          </h2>
          <div style={styles.usageInfo}>
            {subscription?.limits?.leadsViewable === -1 ? (
              <span style={styles.unlimited}>Unlimited</span>
            ) : (
              <span>
                {subscription?.usage?.leadsViewed || 0} / {subscription?.limits?.leadsViewable || 0} viewed
              </span>
            )}
          </div>
        </div>

        <div style={styles.leadsSection}>
          {leads.length === 0 ? (
            <div style={styles.emptyLeads}>
              <Users size={48} color="#555" />
              <h3 style={styles.emptyTitle}>No Leads Yet</h3>
              <p style={styles.emptyText}>
                When potential clients request to connect, they'll appear here
              </p>
            </div>
          ) : (
            <div style={styles.leadsList}>
              {leads.slice(0, 5).map((lead, index) => (
                <LeadCard
                  key={lead._id || index}
                  lead={lead}
                  canView={subscription?.limits?.leadsViewable === -1 || 
                           (subscription?.usage?.leadsViewed || 0) < (subscription?.limits?.leadsViewable || 0)}
                  onView={() => navigate(`/community/advisors/leads/${lead._id}`)}
                />
              ))}
              {leads.length > 5 && (
                <Link to="/community/advisors/leads" style={styles.viewAllLink}>
                  View all {leads.length} leads
                  <ChevronRight size={16} />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Quick Actions</h2>
        </div>

        <div style={styles.actionsGrid}>
          <ActionCard
            icon={<FileText size={24} />}
            title="Edit Profile"
            description="Update your bio, specializations, and contact info"
            onClick={() => navigate('/community/advisors/edit')}
          />
          <ActionCard
            icon={<UserPlus size={24} />}
            title="Invite Clients"
            description="Send invitations to your existing clients"
            onClick={() => navigate('/community/advisors/clients')}
            locked={!hasClientCrm}
            proFeature={!hasClientCrm}
          />
          <ActionCard
            icon={<Star size={24} />}
            title="Request Reviews"
            description="Ask satisfied clients for testimonials"
            onClick={() => navigate('/community/advisors/reviews')}
          />
          <ActionCard
            icon={<Award size={24} />}
            title="VIP Training"
            description="Access VIP Copilot and professional tools"
            onClick={() => navigate('/vip')}
          />
        </div>

        {/* Profile Stats */}
        <div style={styles.profileStatsCard}>
          <h3 style={styles.profileStatsTitle}>Your Profile</h3>
          <div style={styles.profileStatsGrid}>
            <div style={styles.profileStat}>
              <Star size={16} color={GOLD} />
              <span style={styles.profileStatValue}>
                {advisorData?.stats?.rating?.toFixed(1) || 'New'}
              </span>
              <span style={styles.profileStatLabel}>Rating</span>
            </div>
            <div style={styles.profileStat}>
              <MessageSquare size={16} color="#4285f4" />
              <span style={styles.profileStatValue}>
                {advisorData?.stats?.reviewCount || 0}
              </span>
              <span style={styles.profileStatLabel}>Reviews</span>
            </div>
            <div style={styles.profileStat}>
              <Users size={16} color="#34a853" />
              <span style={styles.profileStatValue}>
                {advisorData?.stats?.clientsHelped || 0}
              </span>
              <span style={styles.profileStatLabel}>Clients</span>
            </div>
            <div style={styles.profileStat}>
              <Clock size={16} color="#9c27b0" />
              <span style={styles.profileStatValue}>
                {advisorData?.yearsExperience || 0}
              </span>
              <span style={styles.profileStatLabel}>Years Exp.</span>
            </div>
          </div>
          <Link 
            to={`/community/advisors/${advisorData?._id}`} 
            style={styles.viewProfileLink}
          >
            View Public Profile
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function AnalyticsCard({ icon, label, value, trend, locked, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        ...styles.analyticsCard,
        opacity: locked ? 0.6 : 1
      }}
    >
      <div style={{ ...styles.analyticsIcon, color }}>
        {icon}
      </div>
      <div style={styles.analyticsContent}>
        <span style={styles.analyticsValue}>
          {locked ? (
            <Lock size={20} color="#666" />
          ) : (
            value?.toLocaleString?.() || value
          )}
        </span>
        <span style={styles.analyticsLabel}>{label}</span>
      </div>
      {!locked && trend !== null && trend !== undefined && (
        <div style={{
          ...styles.analyticsTrend,
          color: trend >= 0 ? '#34a853' : '#ea4335'
        }}>
          <TrendingUp size={14} style={trend < 0 ? { transform: 'rotate(180deg)' } : {}} />
          {Math.abs(trend)}%
        </div>
      )}
    </motion.div>
  );
}

function LeadCard({ lead, canView, onView }) {
  const initials = lead.name 
    ? lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <div style={styles.leadCard}>
      <div style={styles.leadAvatar}>
        {initials}
      </div>
      <div style={styles.leadInfo}>
        <h4 style={styles.leadName}>
          {canView ? lead.name : '••••••••'}
        </h4>
        <p style={styles.leadMeta}>
          {lead.specialization || 'Estate Planning'} • {lead.createdAt ? 
            new Date(lead.createdAt).toLocaleDateString() : 'Recently'}
        </p>
      </div>
      {canView ? (
        <button onClick={onView} style={styles.leadViewButton}>
          View
          <ChevronRight size={14} />
        </button>
      ) : (
        <div style={styles.leadLocked}>
          <Lock size={14} />
          <span>Upgrade</span>
        </div>
      )}
    </div>
  );
}

function ActionCard({ icon, title, description, onClick, locked, proFeature }) {
  return (
    <motion.button
      onClick={locked ? undefined : onClick}
      style={{
        ...styles.actionCard,
        opacity: locked ? 0.6 : 1,
        cursor: locked ? 'not-allowed' : 'pointer'
      }}
      whileHover={!locked ? { scale: 1.02 } : {}}
      whileTap={!locked ? { scale: 0.98 } : {}}
    >
      <div style={styles.actionIcon}>
        {icon}
      </div>
      <div style={styles.actionContent}>
        <h4 style={styles.actionTitle}>
          {title}
          {proFeature && (
            <span style={styles.proTag}>PRO</span>
          )}
        </h4>
        <p style={styles.actionDescription}>{description}</p>
      </div>
      {locked ? (
        <Lock size={16} color="#666" />
      ) : (
        <ChevronRight size={16} color="#888" />
      )}
    </motion.button>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    padding: 'clamp(1rem, 4vw, 2rem)',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
  },
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1.5rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem',
  },
  title: {
    margin: 0,
    fontSize: 'clamp(1.5rem, 4vw, 2rem)',
    fontWeight: 700,
    background: `linear-gradient(135deg, ${GOLD} 0%, #f4d794 100%)`,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  headerBadges: {
    display: 'flex',
    gap: '8px',
  },
  verifiedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '999px',
    background: 'rgba(34, 197, 94, 0.12)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    color: '#22c55e',
    fontSize: '0.85rem',
    fontWeight: 500,
  },
  proBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '999px',
    background: `rgba(207, 181, 59, 0.12)`,
    border: `1px solid rgba(207, 181, 59, 0.3)`,
    color: GOLD,
    fontSize: '0.85rem',
    fontWeight: 500,
  },
  upgradeBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '16px',
    padding: '20px',
    marginBottom: '1.5rem',
    borderRadius: '16px',
    background: `linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(184, 148, 45, 0.05) 100%)`,
    border: `1px solid rgba(207, 181, 59, 0.2)`,
  },
  upgradeBannerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  upgradeBannerTitle: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  upgradeBannerText: {
    margin: '4px 0 0',
    fontSize: '0.9rem',
    color: '#aaa',
  },
  upgradeBannerButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 20px',
    borderRadius: '10px',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    border: 'none',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  certificationCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    marginBottom: '1.5rem',
    borderRadius: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
  },
  certificationIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: `rgba(207, 181, 59, 0.1)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  certificationContent: {
    flex: 1,
  },
  certificationTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
  },
  certificationText: {
    margin: '4px 0 0',
    fontSize: '0.85rem',
    color: '#888',
  },
  certificationButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '1rem',
    marginTop: '1.5rem',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  proFeatureTag: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 10px',
    borderRadius: '6px',
    background: 'rgba(139, 92, 246, 0.15)',
    color: '#a78bfa',
    fontSize: '0.75rem',
    fontWeight: 500,
  },
  usageInfo: {
    fontSize: '0.85rem',
    color: '#888',
  },
  unlimited: {
    color: '#22c55e',
  },
  analyticsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  },
  analyticsCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    borderRadius: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
  },
  analyticsIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyticsContent: {
    flex: 1,
  },
  analyticsValue: {
    display: 'block',
    fontSize: '1.5rem',
    fontWeight: 700,
  },
  analyticsLabel: {
    fontSize: '0.85rem',
    color: '#888',
  },
  analyticsTrend: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.85rem',
    fontWeight: 500,
  },
  leadsSection: {
    borderRadius: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    overflow: 'hidden',
  },
  emptyLeads: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 24px',
    textAlign: 'center',
  },
  emptyTitle: {
    margin: '16px 0 8px',
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  emptyText: {
    margin: 0,
    fontSize: '0.9rem',
    color: '#888',
  },
  leadsList: {
    display: 'flex',
    flexDirection: 'column',
  },
  leadCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderBottom: '1px solid var(--color-border)',
  },
  leadAvatar: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#000',
  },
  leadInfo: {
    flex: 1,
  },
  leadName: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
  },
  leadMeta: {
    margin: '4px 0 0',
    fontSize: '0.85rem',
    color: '#888',
  },
  leadViewButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    background: `rgba(207, 181, 59, 0.12)`,
    border: `1px solid rgba(207, 181, 59, 0.25)`,
    color: GOLD,
    fontSize: '0.85rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  leadLocked: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: '#888',
    fontSize: '0.85rem',
  },
  viewAllLink: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '14px',
    color: GOLD,
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  actionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '12px',
  },
  actionCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    borderRadius: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    textAlign: 'left',
    width: '100%',
  },
  actionIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: GOLD,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    margin: 0,
    fontSize: '0.95rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  proTag: {
    padding: '2px 6px',
    borderRadius: '4px',
    background: `rgba(207, 181, 59, 0.2)`,
    color: GOLD,
    fontSize: '0.65rem',
    fontWeight: 700,
  },
  actionDescription: {
    margin: '4px 0 0',
    fontSize: '0.8rem',
    color: '#888',
  },
  profileStatsCard: {
    marginTop: '1.5rem',
    padding: '24px',
    borderRadius: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
  },
  profileStatsTitle: {
    margin: '0 0 16px',
    fontSize: '1rem',
    fontWeight: 600,
  },
  profileStatsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px',
    marginBottom: '16px',
  },
  profileStat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
  },
  profileStatValue: {
    fontSize: '1.25rem',
    fontWeight: 700,
  },
  profileStatLabel: {
    fontSize: '0.75rem',
    color: '#888',
  },
  viewProfileLink: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '12px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  loadingCenter: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
  },
  spinner: {
    color: GOLD,
    animation: 'spin 1s linear infinite',
    marginBottom: '16px',
  },
  loadingText: {
    opacity: 0.7,
  },
  errorCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    gap: '16px',
  },
  errorText: {
    color: '#ef4444',
  },
  retryButton: {
    padding: '12px 24px',
    borderRadius: '12px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    cursor: 'pointer',
  },
};
