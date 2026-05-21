import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Trophy, Shield, Crown, Check, AlertCircle,
  ArrowRight, Loader2, Home, UserPlus
} from 'lucide-react';
import { API } from '../config';

const SQUAD_JOIN_INTENT_KEY = 'heir_squad_join_intent';

const getTierColor = (tier) => {
  const colors = {
    bronze: '#cd7f32',
    silver: '#c0c0c0',
    gold: '#ffd700',
    platinum: '#e5e4e2',
    diamond: '#b9f2ff'
  };
  return colors[tier] || '#cfb53b';
};

const getTierIcon = (tier) => {
  if (tier === 'diamond' || tier === 'platinum') return <Crown size={18} />;
  if (tier === 'gold') return <Trophy size={18} />;
  return <Shield size={18} />;
};

export default function SquadJoinPage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();

  const [squad, setSquad] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState(null);
  const [canJoin, setCanJoin] = useState(true);
  const [joinReason, setJoinReason] = useState(null);
  const [joinResult, setJoinResult] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status
  useEffect(() => {
    const token = localStorage.getItem('heir_waitlist_token');
    setIsAuthenticated(!!token);
  }, []);

  // Fetch squad preview
  useEffect(() => {
    const fetchSquad = async () => {
      if (!inviteCode) {
        setError({ code: 'invalid_code', message: 'No invite code provided' });
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API.URL}/api/rewards/squads/code/${inviteCode.toUpperCase()}`);
        const data = await res.json();

        if (!res.ok) {
          setError({ code: data.error, message: data.message });
          setLoading(false);
          return;
        }

        setSquad(data.squad);
        setCanJoin(data.canJoin);
        setJoinReason(data.reason);
      } catch (err) {
        setError({ code: 'network_error', message: 'Failed to load squad details' });
      } finally {
        setLoading(false);
      }
    };

    fetchSquad();
  }, [inviteCode]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      // Store intent and redirect to signup
      sessionStorage.setItem(SQUAD_JOIN_INTENT_KEY, inviteCode.toUpperCase());
      navigate(`/early?squad=${inviteCode.toUpperCase()}`);
      return;
    }

    setJoining(true);
    setError(null);

    try {
      const token = localStorage.getItem('heir_waitlist_token');
      const res = await fetch(`${API.URL}/api/rewards/squads/join-by-code`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ inviteCode: inviteCode.toUpperCase() })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'already_member') {
          setJoinResult({ success: true, alreadyMember: true, squad: squad });
        } else {
          setError({ code: data.error, message: data.message });
        }
        setJoining(false);
        return;
      }

      setJoinResult({
        success: true,
        message: data.message,
        bonusPoints: data.bonusPoints,
        squad: data.squad
      });
    } catch (err) {
      setError({ code: 'network_error', message: 'Failed to join squad' });
    } finally {
      setJoining(false);
    }
  };

  const handleGoToDashboard = () => {
    // Get username from localStorage if available
    const token = localStorage.getItem('heir_waitlist_token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.username || payload.referralCode) {
          navigate(`/inv/${payload.username || payload.referralCode}`);
          return;
        }
      } catch (e) {
        // Token parse failed, use default redirect
      }
    }
    navigate('/early');
  };

  // Loading state
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.loadingState}>
            <Loader2 size={40} style={{ animation: 'spin 1s linear infinite' }} />
            <p>Loading squad...</p>
          </div>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Error state (invalid code, etc.)
  if (error && !squad) {
    return (
      <div style={styles.container}>
        <motion.div
          style={styles.card}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={styles.errorState}>
            <AlertCircle size={48} color="#ef4444" />
            <h2 style={styles.errorTitle}>
              {error.code === 'invalid_code' ? 'Invalid Invite Link' : 'Something went wrong'}
            </h2>
            <p style={styles.errorMessage}>{error.message}</p>
            <div style={styles.errorActions}>
              <Link to="/early" style={styles.secondaryBtn}>
                <Home size={16} />
                Go to Home
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Success state
  if (joinResult?.success) {
    return (
      <div style={styles.container}>
        <motion.div
          style={styles.card}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div style={styles.successState}>
            <div style={styles.successIcon}>
              <Check size={32} color="#22c55e" />
            </div>
            <h2 style={styles.successTitle}>
              {joinResult.alreadyMember ? "You're already a member!" : "Welcome to the squad!"}
            </h2>
            {!joinResult.alreadyMember && (
              <p style={styles.successMessage}>
                You've joined <strong>{squad?.name}</strong> and earned <strong>+{joinResult.bonusPoints} points</strong>!
              </p>
            )}
            <button onClick={handleGoToDashboard} style={styles.primaryBtn}>
              Go to Dashboard
              <ArrowRight size={16} />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Main squad preview
  return (
    <div style={styles.container}>
      <motion.div
        style={styles.card}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Squad Header */}
        <div style={styles.squadHeader}>
          <div style={styles.avatarLarge}>{squad.avatar || '🏆'}</div>
          <h1 style={styles.squadName}>{squad.name}</h1>
          <div style={{
            ...styles.tierBadge,
            background: `${getTierColor(squad.tier)}20`,
            border: `1px solid ${getTierColor(squad.tier)}40`,
            color: getTierColor(squad.tier)
          }}>
            {getTierIcon(squad.tier)}
            <span>{squad.tier?.toUpperCase()}</span>
          </div>
        </div>

        {/* Squad Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <Users size={20} color="#cfb53b" />
            <span style={styles.statNumber}>{squad.memberCount}/{squad.maxMembers}</span>
            <span style={styles.statLabel}>Members</span>
          </div>
          <div style={styles.statCard}>
            <Trophy size={20} color="#cfb53b" />
            <span style={styles.statNumber}>{squad.totalPoints?.toLocaleString()}</span>
            <span style={styles.statLabel}>Points</span>
          </div>
        </div>

        {/* Description */}
        {squad.description && (
          <p style={styles.description}>{squad.description}</p>
        )}

        {/* Creator */}
        {squad.createdBy && (
          <p style={styles.createdBy}>Created by @{squad.createdBy}</p>
        )}

        {/* Error message */}
        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={16} />
            <span>{error.message}</span>
          </div>
        )}

        {/* Join Button */}
        {canJoin ? (
          <button
            onClick={handleJoin}
            disabled={joining}
            style={styles.primaryBtn}
          >
            {joining ? (
              <>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                Joining...
              </>
            ) : (
              <>
                <UserPlus size={18} />
                {isAuthenticated ? 'Join Squad (+50 pts)' : 'Sign Up to Join'}
              </>
            )}
          </button>
        ) : (
          <div style={styles.cantJoinBanner}>
            <AlertCircle size={16} />
            <span>
              {joinReason === 'squad_full'
                ? 'This squad is at maximum capacity'
                : 'This squad cannot accept members right now'}
            </span>
          </div>
        )}

        {/* Secondary action */}
        <Link to="/early" style={styles.backLink}>
          Back to Home
        </Link>
      </motion.div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-bg)',
    padding: '24px',
    fontFamily: 'Inter, system-ui, sans-serif'
  },
  card: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    padding: '32px',
    maxWidth: '420px',
    width: '100%',
    textAlign: 'center'
  },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    color: 'var(--color-text-muted)',
    padding: '40px 0'
  },
  errorState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    padding: '20px 0'
  },
  errorTitle: {
    margin: 0,
    color: 'var(--color-text)',
    fontSize: '1.5rem',
    fontWeight: 600
  },
  errorMessage: {
    margin: 0,
    color: 'var(--color-text-muted)',
    fontSize: '0.95rem'
  },
  errorActions: {
    marginTop: '8px'
  },
  successState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    padding: '20px 0'
  },
  successIcon: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '2px solid rgba(34, 197, 94, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  successTitle: {
    margin: 0,
    color: 'var(--color-text)',
    fontSize: '1.5rem',
    fontWeight: 600
  },
  successMessage: {
    margin: 0,
    color: 'var(--color-text-muted)',
    fontSize: '1rem'
  },
  squadHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '24px'
  },
  avatarLarge: {
    width: '80px',
    height: '80px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '20px',
    fontSize: '3rem'
  },
  squadName: {
    margin: 0,
    color: 'var(--color-text)',
    fontSize: '1.75rem',
    fontWeight: 700
  },
  tierBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '20px'
  },
  statCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '12px'
  },
  statNumber: {
    color: 'var(--color-text)',
    fontSize: '1.25rem',
    fontWeight: 600
  },
  statLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    textTransform: 'uppercase'
  },
  description: {
    margin: '0 0 16px 0',
    color: 'var(--color-text-muted)',
    fontSize: '0.95rem',
    lineHeight: 1.5
  },
  createdBy: {
    margin: '0 0 20px 0',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  primaryBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '12px',
    color: '#000',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
    marginBottom: '16px'
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 20px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: 500,
    textDecoration: 'none',
    cursor: 'pointer'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '10px',
    color: '#ef4444',
    fontSize: '0.9rem',
    marginBottom: '16px'
  },
  cantJoinBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px 20px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    marginBottom: '16px'
  },
  backLink: {
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    textDecoration: 'none'
  }
};
