import React from 'react';
import SwarmContextSelector from './SwarmContextSelector';

/**
 * SwarmStatusBar - Displays credit balance, session info, and controls
 */
const SwarmStatusBar = ({ 
  credits, 
  session, 
  onStartSession, 
  onEndSession,
  onPurchaseCredits,
  userContext,
  onContextChange 
}) => {
  const { balance, unlimited, estimatedSessions, testMode } = credits || {};
  
  return (
    <div style={styles.container}>
      {/* Logo / Title */}
      <div style={styles.titleSection}>
        <div style={styles.logo}>HEIR</div>
        <div style={styles.subtitle}>WEALTH ADVISORS</div>
      </div>
      
      {/* Context Selector */}
      <SwarmContextSelector 
        userContext={userContext}
        onContextChange={onContextChange}
        compact={true}
      />
      
      {/* Credits Display */}
      <div style={styles.creditsSection}>
        <div style={styles.creditsLabel}>{testMode ? 'MODE' : 'CREDITS'}</div>
        <div style={styles.creditsValue}>
          {testMode ? (
            <span style={{ color: '#22c55e' }}>FREE TEST</span>
          ) : unlimited ? (
            <span style={{ color: '#22c55e' }}>UNLIMITED</span>
          ) : (
            <>
              <span style={{ color: balance > 10 ? '#22c55e' : balance > 0 ? '#eab308' : '#ef4444' }}>
                {balance || 0}
              </span>
              {estimatedSessions !== undefined && (
                <span style={styles.sessionEstimate}>
                  (~{estimatedSessions} sessions)
                </span>
              )}
            </>
          )}
        </div>
        {!testMode && !unlimited && balance <= 10 && (
          <button 
            onClick={onPurchaseCredits}
            style={styles.buyButton}
          >
            BUY MORE
          </button>
        )}
      </div>
      
      {/* Session Controls */}
      <div style={styles.sessionSection}>
        {session ? (
          <>
            <div style={styles.sessionActive}>
              <div style={styles.sessionDot} />
              <span>SESSION ACTIVE</span>
            </div>
            <div style={styles.sessionTopic}>
              {session.topic?.substring(0, 30)}...
            </div>
            <button 
              onClick={onEndSession}
              style={styles.endButton}
            >
              END SESSION
            </button>
          </>
        ) : (
          <button 
            onClick={onStartSession}
            style={styles.startButton}
            disabled={!testMode && !unlimited && balance <= 0}
          >
            START CONSULTATION
          </button>
        )}
      </div>
      
      {/* Legend */}
      <div style={styles.legend}>
        <div style={styles.legendItem}>
          <div style={{ ...styles.statusDot, background: '#22c55e' }} />
          <span>Available</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.statusDot, background: '#eab308' }} />
          <span>Active</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.statusDot, background: '#ef4444' }} />
          <span>Busy</span>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 20px',
    background: 'var(--color-surface-strong)',
    borderBottom: '3px solid var(--color-border)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
    color: 'var(--color-text)',
    imageRendering: 'pixelated',
  },
  titleSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  logo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f59e0b',
    textShadow: '2px 2px 0 rgba(0,0,0,0.5)',
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    letterSpacing: 1,
  },
  creditsSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 16px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
  },
  creditsLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  creditsValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  sessionEstimate: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginLeft: 8,
  },
  buyButton: {
    padding: '6px 12px',
    background: '#f59e0b',
    border: 'none',
    borderRadius: 4,
    color: '#000',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'transform 0.1s',
  },
  sessionSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  sessionActive: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    color: '#22c55e',
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: '#22c55e',
    animation: 'pulse 1.5s infinite',
  },
  sessionTopic: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    maxWidth: 150,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  startButton: {
    padding: '10px 20px',
    background: 'linear-gradient(180deg, #22c55e 0%, #16a34a 100%)',
    border: '2px solid #15803d',
    borderRadius: 4,
    color: '#fff',
    fontSize: 10,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    textShadow: '1px 1px 0 rgba(0,0,0,0.3)',
    transition: 'transform 0.1s',
  },
  endButton: {
    padding: '8px 16px',
    background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
    border: '2px solid #b91c1c',
    borderRadius: 4,
    color: '#fff',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
  legend: {
    display: 'flex',
    gap: 16,
    fontSize: 8,
    color: 'var(--color-text-muted)',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
  },
};

export default SwarmStatusBar;
