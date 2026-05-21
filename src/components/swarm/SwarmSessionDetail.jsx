import React, { useState, useEffect } from 'react';

/**
 * SwarmSessionDetail - View detailed session information including messages
 */
const SwarmSessionDetail = ({ sessionId, onClose, onResume }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `/api/swarm/session/${sessionId}?includeMessages=true`,
          { credentials: 'include' }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch session details');
        }

        const data = await response.json();

        if (data.success) {
          setSession(data.data);
        } else {
          throw new Error(data.error || 'Failed to load session');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (sessionId) {
      fetchSession();
    }
  }, [sessionId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '--';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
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

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingState}>Loading session details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <span style={styles.headerTitle}>Session Details</span>
          <button style={styles.closeButton} onClick={onClose}>✕</button>
        </div>
        <div style={styles.errorState}>{error}</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTitle}>
          <span style={styles.detailIcon}>📝</span>
          <span>Session Details</span>
        </div>
        <button style={styles.closeButton} onClick={onClose}>✕</button>
      </div>

      {/* Session Info */}
      <div style={styles.infoSection}>
        <div style={styles.topicRow}>
          <div style={styles.topic}>{session.topic || 'Untitled Session'}</div>
          <div
            style={{
              ...styles.status,
              background: `${getStatusColor(session.status)}20`,
              color: getStatusColor(session.status)
            }}
          >
            {session.status}
          </div>
        </div>

        <div style={styles.metaGrid}>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Started</div>
            <div style={styles.metaValue}>{formatDate(session.startedAt)}</div>
          </div>
          {session.endedAt && (
            <div style={styles.metaItem}>
              <div style={styles.metaLabel}>Ended</div>
              <div style={styles.metaValue}>{formatDate(session.endedAt)}</div>
            </div>
          )}
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Duration</div>
            <div style={styles.metaValue}>{formatDuration(session.durationMinutes)}</div>
          </div>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Credits Used</div>
            <div style={styles.metaValue}>{session.creditsUsed || 0}</div>
          </div>
        </div>

        {/* User Context */}
        {session.userContext && (
          <div style={styles.contextSection}>
            <div style={styles.sectionTitle}>User Context</div>
            <div style={styles.contextGrid}>
              {session.userContext.jurisdiction && (
                <div style={styles.contextItem}>
                  <span style={styles.contextLabel}>Jurisdiction:</span>
                  <span style={styles.contextValue}>{session.userContext.jurisdiction}</span>
                </div>
              )}
              {session.userContext.legalFramework && (
                <div style={styles.contextItem}>
                  <span style={styles.contextLabel}>Legal Framework:</span>
                  <span style={styles.contextValue}>{session.userContext.legalFramework}</span>
                </div>
              )}
              {session.userContext.culturalTradition && (
                <div style={styles.contextItem}>
                  <span style={styles.contextLabel}>Cultural Tradition:</span>
                  <span style={styles.contextValue}>{session.userContext.culturalTradition}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Agents Consulted */}
        <div style={styles.agentsSection}>
          <div style={styles.sectionTitle}>Agents Consulted ({session.agentsConsulted?.length || 0})</div>
          <div style={styles.agentsList}>
            {session.agentsConsulted?.map((agent, idx) => (
              <div key={idx} style={styles.agentChip}>
                <span style={styles.agentDot} />
                {typeof agent === 'object' ? agent.name : agent}
              </div>
            ))}
          </div>
        </div>

        {/* Delegations */}
        {session.delegations && session.delegations.length > 0 && (
          <div style={styles.delegationsSection}>
            <div style={styles.sectionTitle}>Delegations ({session.delegations.length})</div>
            <div style={styles.delegationsList}>
              {session.delegations.map((del, idx) => (
                <div key={idx} style={styles.delegationItem}>
                  <span style={styles.delegationFrom}>{del.fromAgent}</span>
                  <span style={styles.delegationArrow}>→</span>
                  <span style={styles.delegationTo}>{del.toAgent}</span>
                  {del.reason && (
                    <span style={styles.delegationReason}>({del.reason})</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      {session.messages && session.messages.length > 0 && (
        <div style={styles.messagesSection}>
          <div style={styles.sectionTitle}>Conversation ({session.messages.length} messages)</div>
          <div style={styles.messagesList}>
            {session.messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  ...styles.messageItem,
                  ...(msg.role === 'user' ? styles.messageUser : styles.messageAgent)
                }}
              >
                <div style={styles.messageHeader}>
                  <span style={styles.messageRole}>
                    {msg.role === 'user' ? 'You' : msg.agentName || msg.agentId || 'Agent'}
                  </span>
                  <span style={styles.messageTime}>
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div style={styles.messageContent}>{msg.content}</div>
                {msg.toolsExecuted && msg.toolsExecuted.length > 0 && (
                  <div style={styles.toolsUsed}>
                    <span style={styles.toolsLabel}>Tools used:</span>
                    {msg.toolsExecuted.map((tool, tIdx) => (
                      <span key={tIdx} style={styles.toolChip}>{tool.tool}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      {(session.status === 'active' || session.status === 'paused') && (
        <div style={styles.actions}>
          <button style={styles.resumeButton} onClick={() => onResume && onResume(sessionId)}>
            Resume Session
          </button>
        </div>
      )}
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
  detailIcon: {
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
  loadingState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--color-text-muted)',
    fontSize: 10,
  },
  errorState: {
    padding: 40,
    textAlign: 'center',
    color: '#ef4444',
    fontSize: 10,
  },
  infoSection: {
    padding: 20,
    borderBottom: '2px solid var(--color-border)',
    flexShrink: 0,
  },
  topicRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  topic: {
    color: 'var(--color-text)',
    fontSize: 11,
    flex: 1,
    marginRight: 12,
    lineHeight: 1.4,
  },
  status: {
    padding: '4px 10px',
    borderRadius: 4,
    fontSize: 8,
    textTransform: 'uppercase',
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
    marginBottom: 16,
  },
  metaItem: {
    background: 'var(--color-surface)',
    padding: 10,
    borderRadius: 4,
  },
  metaLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
    marginBottom: 4,
  },
  metaValue: {
    color: 'var(--color-text)',
    fontSize: 9,
  },
  contextSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  contextGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  contextItem: {
    background: 'rgba(79, 70, 229, 0.1)',
    border: '1px solid rgba(79, 70, 229, 0.3)',
    borderRadius: 4,
    padding: '6px 10px',
  },
  contextLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
    marginRight: 6,
  },
  contextValue: {
    color: 'var(--color-text)',
    fontSize: 8,
  },
  agentsSection: {
    marginBottom: 16,
  },
  agentsList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  agentChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    background: 'var(--color-surface)',
    padding: '6px 10px',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 8,
  },
  agentDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: '#10b981',
  },
  delegationsSection: {
    marginBottom: 16,
  },
  delegationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  delegationItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 12px',
    background: 'var(--color-surface)',
    borderRadius: 4,
    fontSize: 8,
  },
  delegationFrom: {
    color: '#f59e0b',
  },
  delegationArrow: {
    color: 'var(--color-text-subtle)',
  },
  delegationTo: {
    color: '#10b981',
  },
  delegationReason: {
    color: 'var(--color-text-muted)',
    marginLeft: 'auto',
  },
  messagesSection: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    padding: '0 20px 20px',
  },
  messagesList: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  messageItem: {
    padding: 12,
    borderRadius: 8,
    maxWidth: '85%',
  },
  messageUser: {
    alignSelf: 'flex-end',
    background: 'rgba(79, 70, 229, 0.2)',
    border: '1px solid rgba(79, 70, 229, 0.3)',
  },
  messageAgent: {
    alignSelf: 'flex-start',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
  },
  messageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  messageRole: {
    color: 'var(--color-text)',
    fontSize: 8,
    fontWeight: 'bold',
  },
  messageTime: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
  },
  messageContent: {
    color: 'var(--color-text)',
    fontSize: 9,
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
  },
  toolsUsed: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTop: '1px solid var(--color-border)',
  },
  toolsLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
  },
  toolChip: {
    background: 'rgba(16, 185, 129, 0.2)',
    color: '#10b981',
    padding: '2px 6px',
    borderRadius: 3,
    fontSize: 7,
  },
  actions: {
    padding: 20,
    borderTop: '2px solid var(--color-border)',
    flexShrink: 0,
  },
  resumeButton: {
    width: '100%',
    padding: '14px 20px',
    background: 'linear-gradient(135deg, #10b981, #059669)',
    border: 'none',
    borderRadius: 6,
    color: '#fff',
    fontSize: 10,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
};

export default SwarmSessionDetail;
