import React from 'react';

/**
 * SwarmWelcome - Welcome panel with Lead Advisor introduction
 */
const SwarmWelcome = ({ onStartConsultation, session, hasCredits }) => {
  const isSessionActive = session?.sessionId;

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        {/* Pixel art logo/icon */}
        <div style={styles.iconWrapper}>
          <div style={styles.buildingIcon}>
            <div style={styles.roof} />
            <div style={styles.pillars}>
              <div style={styles.pillar} />
              <div style={styles.pillar} />
              <div style={styles.pillar} />
              <div style={styles.pillar} />
            </div>
            <div style={styles.buildingSteps} />
          </div>
        </div>

        <h1 style={styles.title}>HEIR Advisory Swarm</h1>
        <p style={styles.subtitle}>
          Multi-Agent Wealth Planning Consultation
        </p>

        <div style={styles.description}>
          <p>
            Welcome to HEIR's AI-powered advisory team. Our specialists work together
            to help you plan your digital asset inheritance with precision and care.
          </p>
        </div>

        <div style={styles.features}>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>👑</span>
            <span style={styles.featureText}>Lead Advisor coordinates your consultation</span>
          </div>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>🔄</span>
            <span style={styles.featureText}>Specialists collaborate seamlessly</span>
          </div>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>⚡</span>
            <span style={styles.featureText}>Build smart contracts from your plan</span>
          </div>
        </div>

        {!isSessionActive ? (
          <button
            onClick={onStartConsultation}
            style={styles.startButton}
            disabled={!hasCredits}
          >
            <span style={styles.buttonIcon}>🎯</span>
            <span>START CONSULTATION</span>
          </button>
        ) : (
          <div style={styles.activeSession}>
            <div style={styles.sessionBadge}>
              <span style={styles.sessionDot} />
              Session Active
            </div>
            <p style={styles.sessionHint}>
              Select an advisor from the tabs above, or click the Lead Advisor to continue.
            </p>
          </div>
        )}

        {!hasCredits && !isSessionActive && (
          <p style={styles.creditsWarning}>
            You need credits to start a consultation. Purchase credits above.
          </p>
        )}

        <div style={styles.howItWorks}>
          <h3 style={styles.howItWorksTitle}>How It Works</h3>
          <div style={styles.stepsContainer}>
            <div style={styles.step}>
              <div style={styles.stepNumber}>1</div>
              <div style={styles.stepText}>Start a consultation session</div>
            </div>
            <div style={styles.stepArrow}>→</div>
            <div style={styles.step}>
              <div style={styles.stepNumber}>2</div>
              <div style={styles.stepText}>Chat with advisors about your needs</div>
            </div>
            <div style={styles.stepArrow}>→</div>
            <div style={styles.step}>
              <div style={styles.stepNumber}>3</div>
              <div style={styles.stepText}>Build your smart contract estate</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100%',
    padding: 40,
  },
  content: {
    maxWidth: 600,
    textAlign: 'center',
  },
  iconWrapper: {
    marginBottom: 24,
  },
  buildingIcon: {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  roof: {
    width: 80,
    height: 20,
    background: '#4F46E5',
    clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)',
  },
  pillars: {
    display: 'flex',
    gap: 8,
    padding: '0 8px',
  },
  pillar: {
    width: 12,
    height: 40,
    background: '#6366F1',
    borderRadius: '2px 2px 0 0',
  },
  buildingSteps: {
    width: 88,
    height: 8,
    background: '#4F46E5',
    borderRadius: 2,
  },
  title: {
    fontSize: 18,
    color: 'var(--color-text)',
    margin: '0 0 8px 0',
    fontFamily: '"Press Start 2P", monospace',
    letterSpacing: '2px',
  },
  subtitle: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: '0 0 24px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  description: {
    fontSize: 12,
    color: 'var(--color-text)',
    lineHeight: 1.8,
    marginBottom: 24,
    fontFamily: 'system-ui, sans-serif',
  },
  features: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginBottom: 32,
    textAlign: 'left',
    padding: '0 20px',
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    fontSize: 18,
    width: 32,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 11,
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    lineHeight: 1.4,
  },
  startButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 12,
    padding: '16px 32px',
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: '3px solid #6366F1',
    borderRadius: 8,
    color: '#fff',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 0 #312E81, 0 8px 16px rgba(79, 70, 229, 0.3)',
  },
  buttonIcon: {
    fontSize: 16,
  },
  activeSession: {
    padding: 24,
    background: 'rgba(34, 197, 94, 0.1)',
    border: '2px solid rgba(34, 197, 94, 0.3)',
    borderRadius: 8,
  },
  sessionBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 16px',
    background: 'rgba(34, 197, 94, 0.2)',
    borderRadius: 4,
    color: '#22c55e',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
    marginBottom: 12,
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: '#22c55e',
    animation: 'pulse 1.5s infinite',
  },
  sessionHint: {
    fontSize: 11,
    color: 'var(--color-text-muted)',
    margin: 0,
    fontFamily: 'system-ui, sans-serif',
  },
  creditsWarning: {
    fontSize: 10,
    color: '#f59e0b',
    marginTop: 12,
    fontFamily: '"Press Start 2P", monospace',
  },
  howItWorks: {
    marginTop: 40,
    padding: 24,
    background: 'var(--color-surface)',
    borderRadius: 8,
    border: '1px solid var(--color-border)',
  },
  howItWorksTitle: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: '0 0 16px 0',
    fontFamily: '"Press Start 2P", monospace',
    letterSpacing: '1px',
  },
  stepsContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  step: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    minWidth: 100,
  },
  stepNumber: {
    width: 28,
    height: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#4F46E5',
    borderRadius: '50%',
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
  },
  stepText: {
    fontSize: 9,
    color: 'var(--color-text)',
    textAlign: 'center',
    fontFamily: '"Press Start 2P", monospace',
    lineHeight: 1.4,
  },
  stepArrow: {
    color: 'var(--color-text-subtle)',
    fontSize: 16,
  },
};

export default SwarmWelcome;
