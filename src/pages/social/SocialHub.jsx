import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, MessageCircle, BookOpen, Briefcase, 
  Bell, Search, Settings, ChevronRight,
  UserCheck, Shield, Award
} from 'lucide-react';
import { API } from '../../config';

function SocialHub() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    pendingConnections: 0,
    unreadMessages: 0,
    newForumActivity: 0
  });
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchStats();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API.URL}/api/social/profile`, {
        credentials: 'include'
      });
      const data = await response.json();
      
      if (data.needsSetup) {
        setNeedsSetup(true);
      } else if (data.profile) {
        setProfile(data.profile);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const [connectionsRes, messagesRes] = await Promise.all([
        fetch(`${API.URL}/api/social/connections/pending`, { credentials: 'include' }),
        fetch(`${API.URL}/api/messages/unread/count`, { credentials: 'include' })
      ]);
      
      const connectionsData = await connectionsRes.json();
      const messagesData = await messagesRes.json();
      
      setStats({
        pendingConnections: connectionsData.requests?.length || 0,
        unreadMessages: messagesData.unreadCount || 0,
        newForumActivity: 0
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={styles.loadingText}>Loading community...</p>
      </div>
    );
  }

  if (needsSetup) {
    return (
      <div style={styles.container}>
        <div style={styles.setupCard}>
          <div style={styles.setupIcon}>
            <Users size={64} color="#cfb53b" />
          </div>
          <h1 style={styles.setupTitle}>Welcome to the HEIR Community</h1>
          <p style={styles.setupDescription}>
            Connect with verified members, get advice from professional advisors, 
            and participate in discussions about estate planning.
          </p>
          <div style={styles.setupFeatures}>
            <div style={styles.feature}>
              <UserCheck size={24} color="#34a853" />
              <span>KYC-Verified Members</span>
            </div>
            <div style={styles.feature}>
              <Shield size={24} color="#4285f4" />
              <span>Privacy-First Design</span>
            </div>
            <div style={styles.feature}>
              <Award size={24} color="#cfb53b" />
              <span>Professional Advisors</span>
            </div>
          </div>
          <button 
            style={styles.setupButton}
            onClick={() => navigate('/community/setup')}
          >
            Set Up Your Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <Link to="/estate" style={styles.backLink}>← Dashboard</Link>
          <h1 style={styles.title}>Community</h1>
        </div>
        <div style={styles.headerRight}>
          <button style={styles.iconButton} onClick={() => navigate('/community/search')}>
            <Search size={20} />
          </button>
          <button style={styles.iconButton} onClick={() => navigate('/community/settings')}>
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Profile Summary */}
      {profile && (
        <Link to={`/community/profile/${profile.handle}`} style={styles.profileSummary}>
          <div style={styles.avatarContainer}>
            {profile.avatar ? (
              <img src={profile.avatar} alt="" style={styles.avatar} />
            ) : (
              <div style={styles.avatarPlaceholder}>
                {profile.displayName?.charAt(0) || '?'}
              </div>
            )}
            {profile.badges?.kycVerified && (
              <div style={styles.verifiedBadge}>✓</div>
            )}
          </div>
          <div style={styles.profileInfo}>
            <h2 style={styles.displayName}>{profile.displayName}</h2>
            <p style={styles.handle}>@{profile.handle}</p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>
      )}

      {/* Quick Stats */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statNumber}>{profile?.stats?.connectionCount || 0}</span>
          <span style={styles.statLabel}>Connections</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statNumber}>{profile?.stats?.postCount || 0}</span>
          <span style={styles.statLabel}>Posts</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statNumber}>{profile?.stats?.helpfulVotes || 0}</span>
          <span style={styles.statLabel}>Helpful</span>
        </div>
      </div>

      {/* Navigation Cards */}
      <div style={styles.navGrid}>
        <Link to="/community/connections" style={styles.navCard}>
          <div style={styles.navIconWrapper}>
            <Users size={28} color="#4285f4" />
            {stats.pendingConnections > 0 && (
              <span style={styles.badge}>{stats.pendingConnections}</span>
            )}
          </div>
          <div style={styles.navContent}>
            <h3 style={styles.navTitle}>Connections</h3>
            <p style={styles.navDescription}>
              Manage your network and connection requests
            </p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>

        <Link to="/community/messages" style={styles.navCard}>
          <div style={styles.navIconWrapper}>
            <MessageCircle size={28} color="#34a853" />
            {stats.unreadMessages > 0 && (
              <span style={styles.badge}>{stats.unreadMessages}</span>
            )}
          </div>
          <div style={styles.navContent}>
            <h3 style={styles.navTitle}>Messages</h3>
            <p style={styles.navDescription}>
              Direct conversations with connections
            </p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>

        <Link to="/community/forums" style={styles.navCard}>
          <div style={styles.navIconWrapper}>
            <BookOpen size={28} color="#fbbc04" />
          </div>
          <div style={styles.navContent}>
            <h3 style={styles.navTitle}>Forums</h3>
            <p style={styles.navDescription}>
              Discuss strategies and ask questions
            </p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>

        <Link to="/community/advisors" style={styles.navCard}>
          <div style={styles.navIconWrapper}>
            <Briefcase size={28} color="#cfb53b" />
          </div>
          <div style={styles.navContent}>
            <h3 style={styles.navTitle}>Find an Advisor</h3>
            <p style={styles.navDescription}>
              Connect with verified professionals
            </p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>

        <Link to="/community/discover" style={styles.navCard}>
          <div style={styles.navIconWrapper}>
            <Search size={28} color="#9c27b0" />
          </div>
          <div style={styles.navContent}>
            <h3 style={styles.navTitle}>Discover Members</h3>
            <p style={styles.navDescription}>
              Find and connect with other members
            </p>
          </div>
          <ChevronRight size={20} color="#888" />
        </Link>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    padding: '20px',
    color: 'var(--color-text)'
  },
  loadingContainer: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  },
  spinner: {
    width: '50px',
    height: '50px',
    border: '3px solid rgba(207, 181, 59, 0.3)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  loadingText: {
    color: '#cfb53b',
    marginTop: '20px',
    fontSize: '1.1rem'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px'
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  headerRight: {
    display: 'flex',
    gap: '12px'
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem'
  },
  title: {
    fontSize: '1.8rem',
    fontWeight: '700',
    margin: 0,
    background: 'linear-gradient(135deg, #cfb53b 0%, #f4d794 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  iconButton: {
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '10px',
    padding: '10px',
    cursor: 'pointer',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  profileSummary: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '16px',
    marginBottom: '20px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    border: '1px solid rgba(207, 181, 59, 0.2)'
  },
  avatarContainer: {
    position: 'relative'
  },
  avatar: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  avatarPlaceholder: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: '600',
    color: '#000'
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: '-2px',
    right: '-2px',
    background: '#34a853',
    borderRadius: '50%',
    width: '20px',
    height: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    border: '2px solid #0a0a0a'
  },
  profileInfo: {
    flex: 1
  },
  displayName: {
    fontSize: '1.1rem',
    fontWeight: '600',
    margin: 0
  },
  handle: {
    fontSize: '0.9rem',
    color: '#888',
    margin: 0
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
    marginBottom: '24px'
  },
  statCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '16px',
    textAlign: 'center',
    border: '1px solid var(--color-border)'
  },
  statNumber: {
    display: 'block',
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#cfb53b'
  },
  statLabel: {
    fontSize: '0.8rem',
    color: '#888'
  },
  navGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  navCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '16px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)',
    transition: 'all 0.2s'
  },
  navIconWrapper: {
    position: 'relative',
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  badge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    background: '#ea4335',
    color: 'var(--color-text)',
    fontSize: '11px',
    fontWeight: '600',
    borderRadius: '10px',
    padding: '2px 6px',
    minWidth: '18px',
    textAlign: 'center'
  },
  navContent: {
    flex: 1
  },
  navTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: '0 0 4px 0'
  },
  navDescription: {
    fontSize: '0.85rem',
    color: '#888',
    margin: 0
  },
  setupCard: {
    maxWidth: '500px',
    margin: '60px auto',
    textAlign: 'center',
    background: 'var(--color-surface)',
    borderRadius: '24px',
    padding: '48px 32px',
    border: '1px solid rgba(207, 181, 59, 0.2)'
  },
  setupIcon: {
    marginBottom: '24px'
  },
  setupTitle: {
    fontSize: '1.8rem',
    fontWeight: '700',
    margin: '0 0 16px 0',
    background: 'linear-gradient(135deg, #cfb53b 0%, #f4d794 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  setupDescription: {
    fontSize: '1rem',
    color: '#aaa',
    lineHeight: 1.6,
    marginBottom: '32px'
  },
  setupFeatures: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginBottom: '32px'
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    color: 'var(--color-text)'
  },
  setupButton: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    color: '#000',
    border: 'none',
    borderRadius: '12px',
    padding: '16px 32px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    width: '100%'
  }
};

export default SocialHub;

