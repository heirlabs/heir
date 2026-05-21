import React from 'react';

/**
 * SwarmProgressIndicator - 3-step progress bar for mobile flow
 *
 * Shows: Interview -> Consultation -> Build
 *
 * Features:
 * - Visual dots connected by lines
 * - Active step highlighted with glow effect
 * - Completed steps shown as filled
 * - Optional click navigation (when steps are accessible)
 */
const SwarmProgressIndicator = ({
  step = 'interview', // 'interview' | 'consultation' | 'build'
  onStepClick,
  stepAccessibility = { interview: true, consultation: false, build: false },
}) => {
  const steps = [
    { id: 'interview', label: 'Interview', icon: '1' },
    { id: 'consultation', label: 'Consultation', icon: '2' },
    { id: 'build', label: 'Build', icon: '3' },
  ];

  const currentIndex = steps.findIndex(s => s.id === step);

  const handleStepClick = (stepId) => {
    if (stepAccessibility[stepId] && onStepClick) {
      onStepClick(stepId);
    }
  };

  return (
    <div style={styles.container}>
      {steps.map((s, i) => {
        const isActive = s.id === step;
        const isCompleted = i < currentIndex;
        const isAccessible = stepAccessibility[s.id];

        return (
          <React.Fragment key={s.id}>
            {/* Step */}
            <div
              style={{
                ...styles.step,
                cursor: isAccessible && onStepClick ? 'pointer' : 'default',
                opacity: isAccessible ? 1 : 0.5,
              }}
              onClick={() => handleStepClick(s.id)}
            >
              <div
                style={{
                  ...styles.dot,
                  ...(isActive ? styles.activeDot : {}),
                  ...(isCompleted ? styles.completedDot : {}),
                }}
              >
                {isCompleted ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <span style={styles.dotNumber}>{s.icon}</span>
                )}
              </div>
              <span
                style={{
                  ...styles.label,
                  ...(isActive ? styles.activeLabel : {}),
                }}
              >
                {s.label}
              </span>
            </div>

            {/* Connector */}
            {i < steps.length - 1 && (
              <div
                style={{
                  ...styles.connector,
                  ...(i < currentIndex ? styles.activeConnector : {}),
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '16px 24px',
    gap: 0,
    background: 'var(--color-surface)',
    borderBottom: '1px solid var(--color-border)',
  },
  step: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    zIndex: 1,
    minWidth: 70,
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease',
    color: 'var(--color-text-muted)',
  },
  activeDot: {
    background: '#4F46E5',
    borderColor: '#4F46E5',
    boxShadow: '0 0 20px rgba(79,70,229,0.6)',
    color: '#fff',
  },
  completedDot: {
    background: '#22c55e',
    borderColor: '#22c55e',
    color: '#fff',
  },
  dotNumber: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
  },
  label: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 8,
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  activeLabel: {
    color: 'var(--color-text)',
  },
  connector: {
    flex: 1,
    height: 2,
    background: 'var(--color-border)',
    marginTop: 16, // Align with center of dots
    maxWidth: 60,
    minWidth: 30,
  },
  activeConnector: {
    background: '#22c55e',
  },
};

export default SwarmProgressIndicator;
