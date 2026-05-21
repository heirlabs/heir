import React, { useState, useEffect } from 'react';
import {
  Gift, Calendar, Star, Trophy, Clock, Check, Lock
} from 'lucide-react';
import { API } from '../../config';

const DailyBonusClaimButton = ({ token, squad, subscription }) => {
  const [canClaim, setCanClaim] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [streak, setStreak] = useState(0);
  const [nextReward, setNextReward] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [lastReward, setLastReward] = useState(null);
  const [timeUntilNext, setTimeUntilNext] = useState(null);

  useEffect(() => {
    if (subscription) {
      setStreak(subscription.dailyLoginStreak || 0);
      setCanClaim(subscription.canClaimDailyBonus);
      
      // Calculate next reward preview
      const nextStreak = (subscription.dailyLoginStreak || 0) + 1;
      setNextReward(calculateRewardPreview(nextStreak, subscription.isActive));
    }
  }, [subscription]);

  useEffect(() => {
    if (!canClaim && subscription?.lastDailyBonus) {
      const timer = setInterval(() => {
        const now = new Date();
        const lastClaim = new Date(subscription.lastDailyBonus);
        const nextClaim = new Date(lastClaim);
        nextClaim.setUTCDate(nextClaim.getUTCDate() + 1);
        nextClaim.setUTCHours(0, 0, 0, 0);
        
        const diff = nextClaim - now;
        if (diff <= 0) {
          setCanClaim(true);
          setTimeUntilNext(null);
          clearInterval(timer);
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          setTimeUntilNext(`${hours}h ${minutes}m`);
        }
      }, 60000); // Update every minute
      
      return () => clearInterval(timer);
    }
  }, [canClaim, subscription?.lastDailyBonus]);

  const calculateRewardPreview = (day, isPremium) => {
    const rewards = {
      points: 5,
      items: [],
      milestone: null
    };
    
    if (day === 1) {
      rewards.points = 5;
    } else if (day >= 2 && day <= 6) {
      rewards.points = 10;
      rewards.items = ['Common Item'];
    } else if (day === 7) {
      rewards.points = 50;
      rewards.items = ['Streak Freeze', 'XP Surge'];
      rewards.milestone = 'Week Milestone!';
    } else if (day === 14) {
      rewards.points = 100;
      rewards.items = ['2 Rare Items'];
      rewards.milestone = '2 Week Milestone!';
    } else if (day === 30) {
      rewards.points = 250;
      rewards.items = ['Legendary Item', 'Point Boost'];
      rewards.milestone = 'Monthly Master!';
    } else if (day > 7) {
      rewards.points = 25;
      rewards.items = ['Rally Cry'];
    }
    
    // Premium doubles points and adds extra item
    if (isPremium) {
      rewards.points *= 2;
      if (rewards.items.length > 0) {
        rewards.items.push('Fortify Bonus');
      }
    }
    
    return rewards;
  };

  const handleClaim = async () => {
    if (!canClaim || claiming || !squad?.id) return;
    
    setClaiming(true);
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/daily-bonus`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setClaimed(true);
        setCanClaim(false);
        setStreak(data.data.streak);
        setLastReward(data.data.rewards);
        setShowReward(true);
        
        // Hide reward after 5 seconds
        setTimeout(() => {
          setShowReward(false);
        }, 5000);
        
        // Reset claim state after 24 hours
        setTimeout(() => {
          setClaimed(false);
        }, 24 * 60 * 60 * 1000);
      } else {
        alert(data.error || 'Failed to claim daily bonus');
      }
    } catch (error) {
      console.error('Error claiming daily bonus:', error);
      alert('Failed to claim daily bonus');
    } finally {
      setClaiming(false);
    }
  };

  if (!subscription?.isActive) {
    return null; // Only show for premium squads
  }

  const milestones = [7, 14, 30];
  const nextMilestone = milestones.find(m => m > streak) || 30;
  const progressToMilestone = (streak % nextMilestone) / nextMilestone * 100;

  return (
    <div style={styles.container}>
      <div style={styles.streakCard}>
        <div style={styles.streakHeader}>
          <div style={styles.streakInfo}>
            <div style={styles.streakNumber}>
              <Calendar size={20} />
              <span style={styles.streakValue}>{streak}</span>
              <span style={styles.streakLabel}>Day Streak</span>
            </div>
          </div>
          
          <button
            onClick={handleClaim}
            disabled={!canClaim || claiming}
            style={{
              ...styles.claimBtn,
              ...(canClaim ? styles.claimBtnActive : styles.claimBtnDisabled)
            }}
          >
            {claiming ? (
              <>
                <Clock size={16} />
                Claiming...
              </>
            ) : claimed ? (
              <>
                <Check size={16} />
                Claimed!
              </>
            ) : canClaim ? (
              <>
                <Gift size={16} />
                Claim Bonus
              </>
            ) : (
              <>
                <Lock size={16} />
                {timeUntilNext || 'Tomorrow'}
              </>
            )}
          </button>
        </div>
        
        {/* Progress to next milestone */}
        <div style={styles.progressSection}>
          <div style={styles.progressHeader}>
            <span style={styles.progressLabel}>Next Milestone: Day {nextMilestone}</span>
            <span style={styles.progressDays}>{nextMilestone - streak} days</span>
          </div>
          <div style={styles.progressBar}>
            <div style={{
              ...styles.progressFill,
              width: `${progressToMilestone}%`
            }} />
          </div>
        </div>
        
        {/* Next reward preview */}
        {nextReward && canClaim && (
          <div style={styles.rewardPreview}>
            <span style={styles.previewTitle}>Today's Reward:</span>
            <div style={styles.previewContent}>
              <span style={styles.previewPoints}>+{nextReward.points} pts</span>
              {nextReward.items.length > 0 && (
                <span style={styles.previewItems}>
                  + {nextReward.items.join(', ')}
                </span>
              )}
            </div>
            {nextReward.milestone && (
              <div style={styles.milestone}>
                <Trophy size={14} />
                {nextReward.milestone}
              </div>
            )}
          </div>
        )}
        
        {/* Milestone badges */}
        <div style={styles.milestones}>
          {milestones.map(day => (
            <div
              key={day}
              style={{
                ...styles.milestoneBadge,
                ...(streak >= day ? styles.milestoneBadgeAchieved : {})
              }}
            >
              {streak >= day ? <Star size={14} /> : <Lock size={14} />}
              <span>{day}</span>
            </div>
          ))}
        </div>
      </div>
      
      {/* Reward popup */}
      {showReward && lastReward && (
        <div style={styles.rewardPopup}>
          <div style={styles.rewardContent}>
            <Gift size={24} color="#ffd700" />
            <h3 style={styles.rewardTitle}>Daily Bonus Claimed!</h3>
            <div style={styles.rewardDetails}>
              <div style={styles.rewardPoints}>+{lastReward.points} points</div>
              {lastReward.items?.length > 0 && (
                <div style={styles.rewardItems}>
                  {lastReward.items.map((item, i) => (
                    <span key={i} style={styles.rewardItem}>
                      {item.type} x{item.quantity}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div style={styles.streakContinue}>
              Keep your streak going! Come back tomorrow!
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    position: 'relative',
    marginBottom: '1rem'
  },
  streakCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem'
  },
  streakHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  streakInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  streakNumber: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  streakValue: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#cfb53b'
  },
  streakLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  claimBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1rem',
    borderRadius: '8px',
    border: 'none',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  claimBtnActive: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    color: '#000'
  },
  claimBtnDisabled: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-subtle)',
    cursor: 'not-allowed'
  },
  progressSection: {
    marginBottom: '1rem'
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  progressLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem'
  },
  progressDays: {
    color: '#cfb53b',
    fontSize: '0.75rem',
    fontWeight: 600
  },
  progressBar: {
    height: '6px',
    background: 'var(--color-surface)',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b 0%, #ffd700 100%)',
    borderRadius: '3px',
    transition: 'width 0.3s'
  },
  rewardPreview: {
    padding: '0.75rem',
    background: 'rgba(207,181,59,0.1)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '8px',
    marginBottom: '1rem'
  },
  previewTitle: {
    display: 'block',
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    marginBottom: '0.25rem'
  },
  previewContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  previewPoints: {
    color: '#cfb53b',
    fontSize: '1.1rem',
    fontWeight: 700
  },
  previewItems: {
    color: 'var(--color-text)',
    fontSize: '0.8rem'
  },
  milestone: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    marginTop: '0.5rem',
    padding: '0.25rem 0.5rem',
    background: 'rgba(255,215,0,0.2)',
    border: '1px solid rgba(255,215,0,0.3)',
    borderRadius: '4px',
    color: '#ffd700',
    fontSize: '0.7rem',
    fontWeight: 600
  },
  milestones: {
    display: 'flex',
    justifyContent: 'center',
    gap: '1rem'
  },
  milestoneBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.35rem 0.6rem',
    background: 'var(--color-surface)',
    borderRadius: '6px',
    color: 'var(--color-text-subtle)',
    fontSize: '0.8rem'
  },
  milestoneBadgeAchieved: {
    background: 'rgba(255,215,0,0.2)',
    border: '1px solid rgba(255,215,0,0.3)',
    color: '#ffd700'
  },
  rewardPopup: {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    background: 'var(--color-bg)',
    border: '2px solid #ffd700',
    borderRadius: '16px',
    padding: '2rem',
    zIndex: 1000,
    boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
    animation: 'popIn 0.3s ease'
  },
  rewardContent: {
    textAlign: 'center'
  },
  rewardTitle: {
    margin: '0.75rem 0',
    color: 'var(--color-text)',
    fontSize: '1.25rem'
  },
  rewardDetails: {
    margin: '1rem 0'
  },
  rewardPoints: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#cfb53b',
    marginBottom: '0.5rem'
  },
  rewardItems: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  rewardItem: {
    display: 'inline-block',
    padding: '0.25rem 0.5rem',
    background: 'var(--color-surface)',
    borderRadius: '4px',
    fontSize: '0.8rem',
    color: 'var(--color-text)'
  },
  streakContinue: {
    marginTop: '1rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  }
};

export default DailyBonusClaimButton;