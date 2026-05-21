import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Briefcase, Globe, Calendar,
  UserPlus, MessageCircle, Shield, Award,
  Edit, MoreHorizontal, Check, X, Users,
  Mail, ExternalLink, Crown
} from 'lucide-react';
import { Facehash } from 'facehash';
import { API } from '../../config';

function Profile() {
  const { handle } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [isConnection, setIsConnection] = useState(false);
  const [canMessage, setCanMessage] = useState(false);
  const [canConnect, setCanConnect] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [sendingRequest, setSendingRequest] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [handle]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/social/profile/${handle}`, {
        credentials: 'include'
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Profile not found');
      }
      
      setProfile(data.profile);
      setIsOwner(data.isOwner || false);
      setIsConnection(data.isConnection || false);
      setCanMessage(data.canMessage || false);
      setCanConnect(data.canConnect !== false);
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendConnectionRequest = async () => {
    setSendingRequest(true);
    try {
      const response = await fetch(`${API.URL}/api/social/connections/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ recipientId: profile.userId })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setConnectionStatus('pending');
      } else {
        alert(data.error || 'Failed to send request');
      }
    } catch (err) {
      console.error('Error sending request:', err);
    } finally {
      setSendingRequest(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div style={styles.container}>
        <div style={styles.notFound}>
          <h2>Profile Not Found</h2>
          <p>This user doesn't exist or their profile is private.</p>
          <Link to="/community" style={styles.backButton}>
            Back to Community
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <Link to="/community" style={styles.backLink}>← Community</Link>
        {isOwner && (
          <button 
            style={styles.editButton}
            onClick={() => navigate('/community/settings')}
          >
            <Edit size={18} />
            Edit Profile
          </button>
        )}
      </header>

      {/* Cover & Avatar */}
      <div style={styles.coverSection}>
        <div style={styles.cover}>
          {profile.coverImage && (
            <img src={profile.coverImage} alt="" style={styles.coverImage} />
          )}
        </div>
        <div style={styles.avatarWrapper}>
          {profile.avatar ? (
            <img src={profile.avatar} alt="" style={styles.avatar} />
          ) : (
            <div style={styles.avatarFacehash}>
              <Facehash
                name={profile.displayName || profile.handle || '?'}
                size={100}
                colors={['#cfb53b', '#b8942d', '#8b6914', '#d4a843', '#e8c84a']}
                variant="gradient"
                interactive={false}
                showInitial
                enableBlink
              />
            </div>
          )}
        </div>
      </div>

      {/* Profile Info */}
      <div style={styles.profileInfo}>
        <div style={styles.nameRow}>
          <h1 style={styles.displayName}>
            {profile.displayName}
            {profile.badges?.kycVerified && (
              <span style={styles.verifiedBadge} title="KYC Verified">
                <Shield size={18} />
              </span>
            )}
            {profile.badges?.advisorVerified && (
              <span style={styles.advisorBadge} title="Verified Advisor">
                <Award size={18} />
              </span>
            )}
            {profile.badges?.vipProvider && (
              <span style={styles.vipBadge} title="Verified Inheritance Professional">
                <Crown size={18} />
              </span>
            )}
          </h1>
        </div>
        
        <p style={styles.handle}>@{profile.handle}</p>
        
        {profile.bio && (
          <p style={styles.bio}>{profile.bio}</p>
        )}

        {/* Meta Info */}
        <div style={styles.metaRow}>
          {profile.location && (
            <span style={styles.metaItem}>
              <MapPin size={16} /> {profile.location}
            </span>
          )}
          {profile.profession && (
            <span style={styles.metaItem}>
              <Briefcase size={16} /> 
              {profile.profession}
              {profile.company && ` at ${profile.company}`}
            </span>
          )}
          {profile.website && (
            <a 
              href={profile.website} 
              target="_blank" 
              rel="noopener noreferrer"
              style={styles.metaLink}
            >
              <Globe size={16} /> Website
              <ExternalLink size={12} />
            </a>
          )}
          <span style={styles.metaItem}>
            <Calendar size={16} /> 
            Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { 
              month: 'short', 
              year: 'numeric' 
            })}
          </span>
        </div>

        {/* Stats */}
        <div style={styles.statsRow}>
          <div style={styles.stat}>
            <strong>{profile.stats?.connectionCount || 0}</strong>
            <span>Connections</span>
          </div>
          <div style={styles.stat}>
            <strong>{profile.stats?.postCount || 0}</strong>
            <span>Posts</span>
          </div>
          <div style={styles.stat}>
            <strong>{profile.stats?.helpfulVotes || 0}</strong>
            <span>Helpful</span>
          </div>
        </div>

        {/* Action Buttons */}
        {!isOwner && (
          <div style={styles.actions}>
            {isConnection ? (
              <>
                <button 
                  style={styles.primaryButton}
                  onClick={() => navigate(`/community/messages/${profile.userId}`)}
                >
                  <MessageCircle size={18} />
                  Message
                </button>
                <button style={styles.secondaryButton}>
                  <Users size={18} />
                  Connected
                </button>
              </>
            ) : connectionStatus === 'pending' ? (
              <button style={styles.pendingButton} disabled>
                <Check size={18} />
                Request Sent
              </button>
            ) : canConnect ? (
              <button 
                style={styles.primaryButton}
                onClick={sendConnectionRequest}
                disabled={sendingRequest}
              >
                <UserPlus size={18} />
                {sendingRequest ? 'Sending...' : 'Connect'}
              </button>
            ) : null}
            
            {canMessage && !isConnection && (
              <button 
                style={styles.secondaryButton}
                onClick={() => navigate(`/community/messages/${profile.userId}`)}
              >
                <MessageCircle size={18} />
                Message
              </button>
            )}
          </div>
        )}

        {/* Interests */}
        {profile.interests?.length > 0 && (
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Interests</h3>
            <div style={styles.tags}>
              {profile.interests.map(interest => (
                <span key={interest} style={styles.tag}>
                  {interest.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Credentials (for advisors) */}
        {profile.credentials?.length > 0 && (
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Credentials</h3>
            <div style={styles.tags}>
              {profile.credentials.map((cred, i) => (
                <span key={i} style={styles.credentialTag}>
                  {cred}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)'
  },
  loadingContainer: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    display: 'flex',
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
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    position: 'sticky',
    top: 0,
    background: 'var(--color-surface)',
    backdropFilter: 'blur(10px)',
    zIndex: 10
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.95rem'
  },
  editButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer'
  },
  coverSection: {
    position: 'relative',
    marginBottom: '60px'
  },
  cover: {
    height: '150px',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.3) 0%, rgba(26, 26, 46, 0.8) 100%)',
    borderBottomLeftRadius: '20px',
    borderBottomRightRadius: '20px',
    overflow: 'hidden'
  },
  coverImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  avatarWrapper: {
    position: 'absolute',
    bottom: '-50px',
    left: '20px'
  },
  avatar: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    border: '4px solid #0a0a0a',
    objectFit: 'cover'
  },
  avatarFacehash: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    border: '4px solid #0a0a0a',
    overflow: 'hidden'
  },
  profileInfo: {
    padding: '0 20px 40px'
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  displayName: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  verifiedBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#34a853'
  },
  advisorBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#cfb53b'
  },
  vipBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2px 6px',
    borderRadius: '6px',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.2) 0%, rgba(218, 165, 32, 0.2) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.4)',
    color: '#cfb53b'
  },
  handle: {
    fontSize: '1rem',
    color: '#888',
    margin: '4px 0 12px 0'
  },
  bio: {
    fontSize: '1rem',
    lineHeight: 1.5,
    color: '#ccc',
    margin: '0 0 16px 0'
  },
  metaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '20px'
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.9rem',
    color: '#888'
  },
  metaLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.9rem',
    color: '#4285f4',
    textDecoration: 'none'
  },
  statsRow: {
    display: 'flex',
    gap: '32px',
    marginBottom: '20px',
    paddingBottom: '20px',
    borderBottom: '1px solid var(--color-border)'
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    color: 'var(--color-text)'
  },
  actions: {
    display: 'flex',
    gap: '12px',
    marginBottom: '24px'
  },
  primaryButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    flex: 1,
    padding: '12px 20px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '12px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  secondaryButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    flex: 1,
    padding: '12px 20px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    cursor: 'pointer'
  },
  pendingButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    flex: 1,
    padding: '12px 20px',
    background: 'rgba(52, 168, 83, 0.2)',
    border: '1px solid rgba(52, 168, 83, 0.3)',
    borderRadius: '12px',
    color: '#34a853',
    fontSize: '0.95rem',
    cursor: 'default'
  },
  section: {
    marginTop: '24px'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    margin: '0 0 12px 0'
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  tag: {
    padding: '6px 12px',
    background: 'rgba(207, 181, 59, 0.15)',
    borderRadius: '16px',
    fontSize: '0.85rem',
    color: '#cfb53b',
    textTransform: 'capitalize'
  },
  credentialTag: {
    padding: '6px 12px',
    background: 'rgba(66, 133, 244, 0.15)',
    borderRadius: '16px',
    fontSize: '0.85rem',
    color: '#4285f4'
  },
  notFound: {
    textAlign: 'center',
    padding: '60px 20px'
  },
  backButton: {
    display: 'inline-block',
    marginTop: '20px',
    padding: '12px 24px',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    textDecoration: 'none'
  }
};

export default Profile;

