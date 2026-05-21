import React, { useState, useEffect, useCallback } from 'react';

/**
 * SwarmSessionHistory - View past consultation sessions
 */
const SwarmSessionHistory = ({ onViewSession, onResumeSession, onClose }) => {
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all', 'completed', 'active'
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 10;

  const fetchSessions = useCallback(async (reset = false) => {
    try {
      setLoading(true);
      setError(null);

      const skip = reset ? 0 : page * PAGE_SIZE;
      const statusParam = filter !== 'all' ? `&status=${filter}` : '';

      const response = await fetch(
        `/api/swarm/sessions?limit=${PAGE_SIZE}&skip=${skip}${statusParam}`,
        { credentials: 'include' }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }

      const data = await response.json();

      if (data.success) {
        if (reset) {
          setSessions(data.data.sessions);
        } else {
          setSessions(prev => [...prev, ...data.data.sessions]);
        }
        setHasMore(data.data.sessions.length === PAGE_SIZE);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/swarm/sessions/stats', {
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStats(data.data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  useEffect(() => {
    fetchSessions(true);
    fetchStats();
  }, [filter]);

  useEffect(() => {
    if (page > 0) {
      fetchSessions(false);
    }
  }, [page]);

  const handleLoadMore = () => {
    setPage(prev => prev + 1);
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setPage(0);
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '--';
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#10b981';
      case 'completed': return '#6366f1';
      case 'paused': return '#f59e0b';
      case 'abandoned': return '#ef4444';
      default: return '#64748b';
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTitle}>
          <span style={styles.historyIcon}>📋</span>
          <span>Session History</span>
        </div>
        <button style={styles.closeButton} onClick={onClose}>
          ✕
        </button>
      </div>

      {/* Stats Summary */}
      {stats && (
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.totalSessions || 0}</div>
            <div style={styles.statLabel}>Total Sessions</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.completedSessions || 0}</div>
            <div style={styles.statLabel}>Completed</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.totalCreditsUsed || 0}</div>
            <div style={styles.statLabel}>Credits Used</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{formatDuration(stats.avgDurationMinutes)}</div>
            <div style={styles.statLabel}>Avg Duration</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={styles.filters}>
        {['all', 'active', 'completed', 'paused'].map((f) => (
          <button
            key={f}
            style={{
              ...styles.filterButton,
              ...(filter === f ? styles.filterButtonActive : {})
            }}
            onClick={() => handleFilterChange(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Session List */}
      <div style={styles.sessionList}>
        {loading && sessions.length === 0 ? (
          <div style={styles.loadingState}>Loading sessions...</div>
        ) : error ? (
          <div style={styles.errorState}>{error}</div>
        ) : sessions.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>💬</div>
            <div style={styles.emptyText}>No sessions yet</div>
            <div style={styles.emptySubtext}>Start a consultation to see your history here</div>
          </div>
        ) : (
          <>
            {sessions.map((session) => (
              <div key={session.sessionId} style={styles.sessionCard}>
                <div style={styles.sessionHeader}>
                  <div style={styles.sessionTopic}>{session.topic || 'Untitled Session'}</div>
                  <div
                    style={{
                      ...styles.sessionStatus,
                      background: `${getStatusColor(session.status)}20`,
                      color: getStatusColor(session.status)
                    }}
                  >
                    {session.status}
                  </div>
                </div>

                <div style={styles.sessionMeta}>
                  <div style={styles.metaItem}>
                    <span style={styles.metaIcon}>📅</span>
                    {formatDate(session.startedAt)}
                  </div>
                  <div style={styles.metaItem}>
                    <span style={styles.metaIcon}>⏱️</span>
                    {formatDuration(session.durationMinutes)}
                  </div>
                  <div style={styles.metaItem}>
                    <span style={styles.metaIcon}>👥</span>
                    {session.agentsConsulted || 0} agents
                  </div>
                  <div style={styles.metaItem}>
                    <span style={styles.metaIcon}>🪙</span>
                    {session.creditsUsed || 0} credits
                  </div>
                </div>

                {session.summary && (
                  <div style={styles.sessionSummary}>
                    {session.summary.outcome}
                  </div>
                )}

                <div style={styles.sessionActions}>
                  <button
                    style={styles.viewButton}
                    onClick={() => onViewSession && onViewSession(session.sessionId)}
                  >
                    View Details
                  </button>
                  {(session.status === 'active' || session.status === 'paused') && (
                    <button
                      style={styles.resumeButton}
                      onClick={() => onResumeSession && onResumeSession(session.sessionId)}
                    >
                      Resume
                    </button>
                  )}
                </div>
              </div>
            ))}

            {hasMore && (
              <button
                style={styles.loadMoreButton}
                onClick={handleLoadMore}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#1a1a2e',
    fontFamily: '"Press Start 2P", monospace',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '2px solid var(--color-border)',
    flexShrink: 0,
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    color: 'var(--color-text)',
    fontSize: 12,
  },
  historyIcon: {
    fontSize: 18,
  },
  closeButton: {
    width: 32,
    height: 32,
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: 14,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 12,
    padding: '16px 20px',
    borderBottom: '2px solid var(--color-border)',
    flexShrink: 0,
  },
  statCard: {
    background: 'var(--color-surface)',
    padding: 12,
    borderRadius: 6,
    textAlign: 'center',
  },
  statValue: {
    color: '#10b981',
    fontSize: 14,
    marginBottom: 4,
  },
  statLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
  },
  filters: {
    display: 'flex',
    gap: 8,
    padding: '12px 20px',
    borderBottom: '2px solid var(--color-border)',
    flexShrink: 0,
  },
  filterButton: {
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  filterButtonActive: {
    background: 'rgba(79, 70, 229, 0.2)',
    borderColor: '#4F46E5',
    color: 'var(--color-text)',
  },
  sessionList: {
    flex: 1,
    overflowY: 'auto',
    padding: 20,
  },
  loadingState: {
    textAlign: 'center',
    padding: 40,
    color: 'var(--color-text-muted)',
    fontSize: 10,
  },
  errorState: {
    textAlign: 'center',
    padding: 40,
    color: '#ef4444',
    fontSize: 10,
  },
  emptyState: {
    textAlign: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyText: {
    color: 'var(--color-text-muted)',
    fontSize: 10,
    marginBottom: 8,
  },
  emptySubtext: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  sessionCard: {
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  sessionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sessionTopic: {
    color: 'var(--color-text)',
    fontSize: 10,
    flex: 1,
    marginRight: 12,
    lineHeight: 1.4,
  },
  sessionStatus: {
    padding: '4px 8px',
    borderRadius: 4,
    fontSize: 7,
    textTransform: 'uppercase',
  },
  sessionMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  metaIcon: {
    fontSize: 12,
  },
  sessionSummary: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
    lineHeight: 1.5,
    marginBottom: 12,
    padding: '8px 12px',
    background: 'var(--color-surface)',
    borderRadius: 4,
  },
  sessionActions: {
    display: 'flex',
    gap: 8,
  },
  viewButton: {
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
  resumeButton: {
    padding: '8px 12px',
    background: 'rgba(16, 185, 129, 0.2)',
    border: '1px solid rgba(16, 185, 129, 0.5)',
    borderRadius: 4,
    color: '#10b981',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
  loadMoreButton: {
    width: '100%',
    padding: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    fontSize: 9,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    marginTop: 8,
  },
};

export default SwarmSessionHistory;
