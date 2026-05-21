import React, { Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SwarmLawFirm } from '../components/swarm';
import '../components/swarm/swarm-mobile.css';

/**
 * Swarm Page - Pixel art law firm visualization for the wealth advisor swarm
 */
const SwarmPage = () => {
  const navigate = useNavigate();
  const [selectedAgent, setSelectedAgent] = useState(null);

  const handleSelectAgent = (agent) => {
    setSelectedAgent(agent);
    console.log('Selected agent:', agent);
  };

  const handlePurchaseCredits = () => {
    // Navigate to purchase modal or pricing page
    navigate('/pricing?product=swarm');
  };

  return (
    <div style={styles.container} className="swarm-page">
      {/* Header - hidden on mobile via CSS */}
      <header style={styles.header} className="swarm-page-header glass-performance">
        <button
          onClick={() => navigate('/dashboard')}
          style={styles.backButton}
          className="glass-hover"
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
            e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.5)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(212, 175, 55, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = '';
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
          }}
        >
          ← Back to Dashboard
        </button>
        <h1 style={styles.title} className="glass-shimmer">Wealth Advisor Swarm</h1>
        <div style={styles.headerRight}>
          <button
            onClick={() => navigate('/swarm/builder')}
            style={styles.builderButton}
            className="glass-hover"
            title="Create custom AI advisor swarm"
          >
            🛠️ Build Custom Swarm
          </button>
          <a
            href="/resources/swarm-onboarding"
            style={styles.helpLink}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-surface)';
              e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.3)';
              e.currentTarget.style.color = '#f0d060';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-surface)';
              e.currentTarget.style.borderColor = 'transparent';
              e.currentTarget.style.color = 'var(--color-text-muted)';
              e.currentTarget.style.transform = '';
            }}
          >
            How it works
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main} className="swarm-page-main">
        <Suspense fallback={<LoadingFallback />}>
          <SwarmLawFirm
            onSelectAgent={handleSelectAgent}
            onPurchaseCredits={handlePurchaseCredits}
          />
        </Suspense>
      </main>

      {/* Footer info - hidden on mobile via CSS */}
      <footer style={styles.footer} className="swarm-page-footer">
        <p>
          Our AI advisors provide educational guidance only.
          Always consult licensed professionals for legal, tax, or investment advice.
        </p>
      </footer>
    </div>
  );
};

const LoadingFallback = () => (
  <div style={styles.loading}>
    <div style={styles.loadingSpinner} />
    <p>Loading Wealth Advisors...</p>
  </div>
);

const styles = {
  container: {
    height: '100vh',
    maxHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    overflow: 'hidden',
    position: 'relative',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 24px',
    borderBottom: '1px solid var(--color-border)',
    background: 'var(--color-bg-secondary)',
    backdropFilter: 'blur(40px) saturate(1.8)',
    flexShrink: 0,
    position: 'relative',
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.1)',
  },
  backButton: {
    padding: '8px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 12,
    color: 'var(--color-text)',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    position: 'relative',
    overflow: 'hidden',
  },
  title: {
    margin: 0,
    fontSize: 20,
    fontWeight: 600,
    background: 'linear-gradient(90deg, #d4af37, #f0d060)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    textShadow: '0 2px 12px rgba(212, 175, 55, 0.3)',
    letterSpacing: '-0.02em',
  },
  headerRight: {
    display: 'flex',
    gap: 16,
    alignItems: 'center',
  },
  builderButton: {
    padding: '8px 16px',
    background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-secondary, #8b5cf6) 100%)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: 12,
    color: 'white',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.2)',
    position: 'relative',
    overflow: 'hidden',
  },
  helpLink: {
    color: 'var(--color-text-muted)',
    textDecoration: 'none',
    fontSize: 13,
    fontWeight: 500,
    transition: 'all 0.3s ease',
    padding: '8px 16px',
    borderRadius: 10,
    background: 'var(--color-surface)',
    border: '1px solid transparent',
    backdropFilter: 'blur(10px)',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minHeight: 0,
    position: 'relative',
    background: 'radial-gradient(circle at 20% 50%, rgba(212, 175, 55, 0.03) 0%, transparent 40%)',
  },
  footer: {
    padding: '12px 24px',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-bg-secondary)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    fontSize: 11,
    color: 'var(--color-text-muted)',
    textAlign: 'center',
    flexShrink: 0,
  },
  loading: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    background: 'radial-gradient(circle at center, rgba(212, 175, 55, 0.05) 0%, transparent 50%)',
  },
  loadingSpinner: {
    width: 48,
    height: 48,
    border: '3px solid var(--color-border)',
    borderTop: '3px solid #d4af37',
    borderRadius: '50%',
    animation: 'spin 1s cubic-bezier(0.68, -0.55, 0.265, 1.55) infinite',
    boxShadow: '0 0 24px rgba(212, 175, 55, 0.2)',
  },
};

export default SwarmPage;
