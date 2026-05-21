import React, { useState, useEffect } from 'react';
import { Flame, Check, Clock, Trophy, Zap } from 'lucide-react';
import { API } from '../config';

const DailyCheckIn = ({ token, onPointsUpdate }) => {
  const [streakData, setStreakData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    fetchStreakData();
  }, [token]);

  const fetchStreakData = async () => {
    try {
      const res = await fetch(`${API.URL}/api/rewards/streak`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setStreakData(data);
      }
    } catch (error) {
      console.error('Failed to fetch streak data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!streakData?.canCheckIn || checkingIn) return;

    setCheckingIn(true);
    try {
      const res = await fetch(`${API.URL}/api/rewards/checkin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();

      if (res.ok) {
        setLastResult(data);
        setShowSuccess(true);
        setStreakData(prev => ({
          ...prev,
          currentStreak: data.currentStreak,
          longestStreak: data.longestStreak,
          totalCheckIns: data.totalCheckIns,
          canCheckIn: false,
          potentialPoints: 0
        }));
        if (onPointsUpdate) {
          onPointsUpdate(data.totalPoints);
        }
        // Hide success after 3 seconds
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        console.error('Check-in failed:', data.error);
      }
    } catch (error) {
      console.error('Check-in failed:', error);
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}></div>
      </div>
    );
  }

  const getStreakColor = (streak) => {
    if (streak >= 30) return '#f59e0b'; // Gold
    if (streak >= 14) return '#8b5cf6'; // Purple
    if (streak >= 7) return '#3b82f6';  // Blue
    return '#cfb53b'; // Default gold
  };

  const getMilestoneProgress = () => {
    if (!streakData?.nextMilestone) return 0;
    const { days, remaining } = streakData.nextMilestone;
    return ((days - remaining) / days) * 100;
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.streakBadge}>
          <Flame
            size={20}
            color={getStreakColor(streakData?.currentStreak || 0)}
            fill={streakData?.currentStreak > 0 ? getStreakColor(streakData?.currentStreak || 0) : 'none'}
          />
          <span style={{
            ...styles.streakCount,
            color: getStreakColor(streakData?.currentStreak || 0)
          }}>
            {streakData?.currentStreak || 0}
          </span>
        </div>
        <span style={styles.streakLabel}>day streak</span>
      </div>

      {/* Check-in Button or Status */}
      {showSuccess && lastResult ? (
        <div style={styles.successContainer}>
          <div style={styles.successIcon}>
            <Check size={24} color="#22c55e" />
          </div>
          <div style={styles.successText}>
            <span style={styles.pointsEarned}>+{lastResult.pointsEarned} pts</span>
            {lastResult.milestoneBonus > 0 && (
              <span style={styles.milestoneBonus}>
                <Trophy size={14} /> +{lastResult.milestoneBonus} milestone!
              </span>
            )}
          </div>
        </div>
      ) : streakData?.canCheckIn ? (
        <button
          onClick={handleCheckIn}
          disabled={checkingIn}
          style={{
            ...styles.checkInButton,
            opacity: checkingIn ? 0.7 : 1
          }}
        >
          {checkingIn ? (
            <span style={styles.buttonContent}>
              <div style={styles.spinner}></div>
              Checking in...
            </span>
          ) : (
            <span style={styles.buttonContent}>
              <Zap size={18} />
              Check In • +{streakData.potentialPoints} pts
            </span>
          )}
        </button>
      ) : (
        <div style={styles.checkedInStatus}>
          <Check size={18} color="#22c55e" />
          <span>Checked in today!</span>
        </div>
      )}

      {/* Streak warning */}
      {streakData?.willLoseStreak && (
        <div style={styles.warningBanner}>
          <Clock size={14} />
          <span>Check in soon or lose your streak!</span>
        </div>
      )}

      {/* Milestone Progress */}
      {streakData?.nextMilestone && !streakData.nextMilestone.completed && (
        <div style={styles.milestoneContainer}>
          <div style={styles.milestoneHeader}>
            <span style={styles.milestoneLabel}>
              Next: {streakData.nextMilestone.days} days
            </span>
            <span style={styles.milestoneRemaining}>
              {streakData.nextMilestone.remaining} to go
            </span>
          </div>
          <div style={styles.progressBar}>
            <div
              style={{
                ...styles.progressFill,
                width: `${getMilestoneProgress()}%`
              }}
            ></div>
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div style={styles.statsRow}>
        <div style={styles.stat}>
          <span style={styles.statValue}>{streakData?.longestStreak || 0}</span>
          <span style={styles.statLabel}>Best</span>
        </div>
        <div style={styles.statDivider}></div>
        <div style={styles.stat}>
          <span style={styles.statValue}>{streakData?.totalCheckIns || 0}</span>
          <span style={styles.statLabel}>Total</span>
        </div>
        {streakData?.streakFreezes > 0 && (
          <>
            <div style={styles.statDivider}></div>
            <div style={styles.stat}>
              <span style={styles.statValue}>{streakData.streakFreezes}</span>
              <span style={styles.statLabel}>Freezes</span>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    background: 'linear-gradient(135deg, rgba(207,181,59,0.1) 0%, rgba(207,181,59,0.05) 100%)',
    border: '1px solid rgba(207,181,59,0.2)',
    borderRadius: '12px',
    padding: '1.25rem',
    minWidth: '200px'
  },
  loadingPulse: {
    height: '100px',
    borderRadius: '8px',
    background: 'var(--color-surface-strong)',
    animation: 'pulse 1.5s infinite'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  streakBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    background: 'var(--color-surface)',
    padding: '0.35rem 0.75rem',
    borderRadius: '20px'
  },
  streakCount: {
    fontSize: '1.25rem',
    fontWeight: 700
  },
  streakLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.875rem'
  },
  checkInButton: {
    width: '100%',
    padding: '0.875rem 1rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '8px',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    marginBottom: '0.75rem'
  },
  buttonContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid rgba(0,0,0,0.2)',
    borderTopColor: '#000',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
  },
  successContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    marginBottom: '0.75rem'
  },
  successIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    background: 'rgba(34, 197, 94, 0.2)',
    borderRadius: '50%'
  },
  successText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem'
  },
  pointsEarned: {
    color: '#22c55e',
    fontSize: '1.1rem',
    fontWeight: 700
  },
  milestoneBonus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    color: '#f59e0b',
    fontSize: '0.8rem',
    fontWeight: 600
  },
  checkedInStatus: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid rgba(34, 197, 94, 0.2)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.875rem',
    marginBottom: '0.75rem'
  },
  warningBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '6px',
    color: '#ef4444',
    fontSize: '0.75rem',
    marginBottom: '0.75rem'
  },
  milestoneContainer: {
    marginBottom: '0.75rem'
  },
  milestoneHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.5rem'
  },
  milestoneLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem'
  },
  milestoneRemaining: {
    color: '#cfb53b',
    fontSize: '0.75rem',
    fontWeight: 600
  },
  progressBar: {
    height: '6px',
    background: 'var(--color-surface-strong)',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b 0%, #f59e0b 100%)',
    borderRadius: '3px',
    transition: 'width 0.3s ease'
  },
  statsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem'
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.125rem'
  },
  statValue: {
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600
  },
  statLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.7rem',
    textTransform: 'uppercase'
  },
  statDivider: {
    width: '1px',
    height: '24px',
    background: 'var(--color-border)'
  }
};

export default DailyCheckIn;
