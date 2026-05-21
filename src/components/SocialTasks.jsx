import React, { useState, useEffect } from 'react';
import { Twitter, Share2, CheckCircle, ExternalLink, Sparkles, RefreshCw } from 'lucide-react';
import { API } from '../config';

const SocialTasks = ({ token, onPointsUpdate }) => {
  const [tasks, setTasks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchTasks();
  }, [token]);

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API.URL}/api/rewards/social/tasks`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Failed to fetch social tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyFollow = async () => {
    setVerifying('follow');
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${API.URL}/api/rewards/social/verify-follow`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();

      if (res.ok && data.verified) {
        setSuccess(`Verified! +${data.pointsAwarded} points`);
        setTasks(prev => ({
          ...prev,
          xFollowed: true,
          totalSocialPoints: (prev?.totalSocialPoints || 0) + data.pointsAwarded
        }));
        if (onPointsUpdate) onPointsUpdate(data.totalPoints);
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Could not verify follow. Make sure you follow @heir_es');
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
    } finally {
      setVerifying(null);
    }
  };

  const handleShare = async () => {
    const shareText = `I'm on the @heir_es waitlist! Join me and earn points for early access 🏆`;
    const shareUrl = tasks?.referralLink || 'https://heir.es/early';

    // Open Twitter share dialog
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(twitterUrl, '_blank', 'width=600,height=400');

    // Record the share attempt
    setVerifying('share');
    try {
      const res = await fetch(`${API.URL}/api/rewards/social/verify-share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();

      if (res.ok && data.pointsAwarded > 0) {
        setSuccess(`+${data.pointsAwarded} points for sharing!`);
        setTasks(prev => ({
          ...prev,
          shareCount: (prev?.shareCount || 0) + 1,
          lastShare: new Date().toISOString(),
          totalSocialPoints: (prev?.totalSocialPoints || 0) + data.pointsAwarded
        }));
        if (onPointsUpdate) onPointsUpdate(data.totalPoints);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      console.error('Share tracking failed:', err);
    } finally {
      setVerifying(null);
    }
  };

  const canShareToday = () => {
    if (!tasks?.lastShare) return true;
    const lastShare = new Date(tasks.lastShare);
    const today = new Date();
    return lastShare.toDateString() !== today.toDateString();
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}></div>
      </div>
    );
  }

  const taskList = [
    {
      id: 'follow',
      icon: Twitter,
      title: 'Follow @heir_es',
      description: 'Follow us on X/Twitter',
      points: 50,
      completed: tasks?.xFollowed,
      action: () => {
        window.open('https://twitter.com/heir_es', '_blank');
      },
      verify: handleVerifyFollow,
      frequency: 'one-time'
    },
    {
      id: 'share',
      icon: Share2,
      title: 'Share your link',
      description: 'Post about HEIR on X',
      points: 30,
      completed: !canShareToday(),
      action: handleShare,
      frequency: 'daily',
      count: tasks?.shareCount || 0
    }
  ];

  const completedCount = taskList.filter(t => t.completed).length;
  const totalAvailable = taskList.reduce((sum, t) => {
    if (t.frequency === 'one-time' && t.completed) return sum;
    if (t.frequency === 'daily' && t.completed) return sum;
    return sum + t.points;
  }, 0);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <Sparkles size={18} color="#cfb53b" />
          <span style={styles.headerTitle}>Social Tasks</span>
        </div>
        <div style={styles.headerRight}>
          <span style={styles.pointsEarned}>
            {tasks?.totalSocialPoints || 0} pts earned
          </span>
        </div>
      </div>

      {/* Progress */}
      <div style={styles.progressSection}>
        <div style={styles.progressBar}>
          <div style={{
            ...styles.progressFill,
            width: `${(completedCount / taskList.length) * 100}%`
          }}></div>
        </div>
        <span style={styles.progressText}>
          {completedCount}/{taskList.length} completed today
          {totalAvailable > 0 && ` • +${totalAvailable} pts available`}
        </span>
      </div>

      {/* Messages */}
      {success && (
        <div style={styles.successBanner}>
          <CheckCircle size={14} />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div style={styles.errorBanner}>
          <span>{error}</span>
          <button onClick={() => setError('')} style={styles.dismissBtn}>×</button>
        </div>
      )}

      {/* Tasks List */}
      <div style={styles.tasksList}>
        {taskList.map(task => {
          const Icon = task.icon;
          return (
            <div key={task.id} style={{
              ...styles.taskCard,
              ...(task.completed && styles.completedTask)
            }}>
              <div style={styles.taskIcon}>
                <Icon size={18} color={task.completed ? '#22c55e' : '#cfb53b'} />
              </div>

              <div style={styles.taskContent}>
                <div style={styles.taskHeader}>
                  <span style={styles.taskTitle}>{task.title}</span>
                  <span style={{
                    ...styles.taskPoints,
                    ...(task.completed && styles.completedPoints)
                  }}>
                    {task.completed ? (
                      <CheckCircle size={12} />
                    ) : (
                      `+${task.points}`
                    )}
                  </span>
                </div>
                <span style={styles.taskDescription}>{task.description}</span>
                {task.frequency === 'daily' && task.count > 0 && (
                  <span style={styles.taskCount}>
                    Shared {task.count} time{task.count !== 1 ? 's' : ''} total
                  </span>
                )}
              </div>

              <div style={styles.taskActions}>
                {task.completed && task.frequency === 'one-time' ? (
                  <div style={styles.completedBadge}>Done</div>
                ) : task.id === 'follow' && !task.completed ? (
                  <>
                    <button
                      onClick={task.action}
                      style={styles.actionBtn}
                    >
                      <ExternalLink size={14} />
                    </button>
                    <button
                      onClick={task.verify}
                      disabled={verifying === 'follow'}
                      style={styles.verifyBtn}
                    >
                      {verifying === 'follow' ? (
                        <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />
                      ) : (
                        'Verify'
                      )}
                    </button>
                  </>
                ) : task.id === 'share' ? (
                  <button
                    onClick={task.action}
                    disabled={verifying === 'share' || task.completed}
                    style={{
                      ...styles.shareBtn,
                      ...(task.completed && { opacity: 0.5, cursor: 'not-allowed' })
                    }}
                  >
                    {verifying === 'share' ? (
                      <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />
                    ) : task.completed ? (
                      'Shared today'
                    ) : (
                      <>
                        <Share2 size={14} />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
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
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1rem'
  },
  loadingPulse: {
    height: '120px',
    borderRadius: '8px',
    background: 'var(--color-surface-strong)',
    animation: 'pulse 1.5s infinite'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.75rem'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  headerTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  headerRight: {},
  pointsEarned: {
    fontSize: '0.8rem',
    color: '#cfb53b',
    fontWeight: 600
  },
  progressSection: {
    marginBottom: '1rem'
  },
  progressBar: {
    height: '4px',
    background: 'var(--color-surface-strong)',
    borderRadius: '2px',
    overflow: 'hidden',
    marginBottom: '0.35rem'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b 0%, #22c55e 100%)',
    borderRadius: '2px',
    transition: 'width 0.3s ease'
  },
  progressText: {
    fontSize: '0.7rem',
    color: 'var(--color-text-muted)'
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    color: '#22c55e',
    fontSize: '0.8rem',
    marginBottom: '0.75rem'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.6rem',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '0.8rem',
    marginBottom: '0.75rem'
  },
  dismissBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.1rem',
    cursor: 'pointer',
    padding: '0 0.25rem'
  },
  tasksList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  taskCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px'
  },
  completedTask: {
    opacity: 0.7,
    background: 'rgba(34, 197, 94, 0.05)',
    borderColor: 'rgba(34, 197, 94, 0.15)'
  },
  taskIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  taskContent: {
    flex: 1,
    minWidth: 0
  },
  taskHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem'
  },
  taskTitle: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  taskPoints: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#cfb53b'
  },
  completedPoints: {
    color: '#22c55e',
    display: 'flex',
    alignItems: 'center'
  },
  taskDescription: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  taskCount: {
    display: 'block',
    fontSize: '0.7rem',
    color: 'var(--color-text-subtle)',
    marginTop: '0.15rem'
  },
  taskActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    flexShrink: 0
  },
  actionBtn: {
    padding: '0.4rem',
    background: 'var(--color-surface-strong)',
    border: 'none',
    borderRadius: '6px',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  verifyBtn: {
    padding: '0.4rem 0.75rem',
    background: '#cfb53b',
    border: 'none',
    borderRadius: '6px',
    color: '#000',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem'
  },
  shareBtn: {
    padding: '0.4rem 0.75rem',
    background: 'rgba(29, 161, 242, 0.2)',
    border: '1px solid rgba(29, 161, 242, 0.4)',
    borderRadius: '6px',
    color: '#1da1f2',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem'
  },
  completedBadge: {
    padding: '0.3rem 0.6rem',
    background: 'rgba(34, 197, 94, 0.15)',
    borderRadius: '6px',
    color: '#22c55e',
    fontSize: '0.7rem',
    fontWeight: 500
  }
};

export default SocialTasks;
