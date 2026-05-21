import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import PitchDeck from '../components/dataroom/PitchDeck';

import overview from '../../docs/dataroom/overview.md?raw';
import legal from '../../docs/dataroom/legal-compliance.md?raw';
import risk from '../../docs/dataroom/risk-disclosure.md?raw';
import techArch from '../../docs/dataroom/technical-architecture.md?raw';

const DOCUMENTS = [
  { id: 'pitch', name: 'Product Deck', icon: '📊', component: 'pitch' },
  { id: 'overview', name: 'Product Overview', icon: '📄', content: overview },
  { id: 'legal', name: 'Legal & Compliance', icon: '⚖️', content: legal },
  { id: 'tech', name: 'Technical Architecture', icon: '🏗️', content: techArch },
  { id: 'risk', name: 'Risk Disclosure', icon: '⚠️', content: risk },
];

function PasswordGate({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/dataroom/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        sessionStorage.setItem('dataroom_auth', 'true');
        onSuccess();
      } else {
        setError('Invalid password');
      }
    } catch {
      setError('Connection error. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={styles.gateContainer}>
      <div style={styles.gateCard}>
        <div style={styles.logoSection}>
          <span style={styles.familyIcon}>👨‍👩‍👧‍👦</span>
          <h1 style={styles.gateTitle}>HEIR Data Room</h1>
          <p style={styles.gateSubtitle}>Product documentation</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter access code"
            style={styles.input}
            autoFocus
          />
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" style={styles.submitBtn} disabled={loading}>
            {loading ? 'Verifying...' : 'Access Data Room'}
          </button>
        </form>

        <p style={styles.disclaimer}>
          By accessing this data room, you agree to maintain confidentiality of all materials.
        </p>

        <Link to="/" style={styles.backLink}>← Back to HEIR</Link>
      </div>
    </div>
  );
}

function MarkdownViewer({ content }) {
  return (
    <div style={styles.markdownContainer}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 style={styles.mdH1}>{children}</h1>,
          h2: ({ children }) => <h2 style={styles.mdH2}>{children}</h2>,
          h3: ({ children }) => <h3 style={styles.mdH3}>{children}</h3>,
          p: ({ children }) => <p style={styles.mdP}>{children}</p>,
          ul: ({ children }) => <ul style={styles.mdUl}>{children}</ul>,
          ol: ({ children }) => <ol style={styles.mdOl}>{children}</ol>,
          li: ({ children }) => <li style={styles.mdLi}>{children}</li>,
          table: ({ children }) => <div style={styles.tableWrapper}><table style={styles.mdTable}>{children}</table></div>,
          thead: ({ children }) => <thead style={styles.mdThead}>{children}</thead>,
          th: ({ children }) => <th style={styles.mdTh}>{children}</th>,
          td: ({ children }) => <td style={styles.mdTd}>{children}</td>,
          code: ({ inline, children }) => inline
            ? <code style={styles.mdInlineCode}>{children}</code>
            : <pre style={styles.mdCodeBlock}><code>{children}</code></pre>,
          blockquote: ({ children }) => <blockquote style={styles.mdBlockquote}>{children}</blockquote>,
          hr: () => <hr style={styles.mdHr} />,
          a: ({ href, children }) => <a href={href} style={styles.mdLink} target="_blank" rel="noopener noreferrer">{children}</a>,
          strong: ({ children }) => <strong style={styles.mdStrong}>{children}</strong>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function DataRoom() {
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('pitch');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check if already authenticated in this session
    const isAuthenticated = sessionStorage.getItem('dataroom_auth') === 'true';
    setAuthenticated(isAuthenticated);

    // Check if mobile viewport
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      // Auto-collapse sidebar on mobile
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!authenticated) {
    return <PasswordGate onSuccess={() => setAuthenticated(true)} />;
  }

  const activeDoc = DOCUMENTS.find(d => d.id === activeTab);

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <aside style={{
        ...styles.sidebar,
        width: sidebarOpen ? '300px' : (isMobile ? '0px' : '70px'),
        position: isMobile ? 'absolute' : 'fixed',
        transform: isMobile && !sidebarOpen ? 'translateX(-100%)' : 'translateX(0)',
        zIndex: isMobile ? 1000 : 100,
      }}>
        <div style={styles.sidebarHeader}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={styles.toggleBtn}
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
          {sidebarOpen && (
            <div>
              <h2 style={styles.sidebarTitle}>👨‍👩‍👧‍👦 HEIR</h2>
              <p style={styles.sidebarSubtitle}>Data Room</p>
            </div>
          )}
        </div>

        <nav style={styles.nav}>
          {DOCUMENTS.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setActiveTab(doc.id)}
              style={{
                ...styles.navItem,
                ...(activeTab === doc.id ? styles.navItemActive : {}),
                justifyContent: sidebarOpen ? 'flex-start' : 'center',
              }}
            >
              <span style={styles.navIcon}>{doc.icon}</span>
              {sidebarOpen && <span style={styles.navText}>{doc.name}</span>}
            </button>
          ))}
        </nav>

        {sidebarOpen && (
          <div style={styles.sidebarFooter}>
            <Link to="/" style={styles.exitLink}>
              ← Exit Data Room
            </Link>
          </div>
        )}
      </aside>

      {/* Backdrop overlay for mobile when sidebar is open */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            zIndex: 999,
          }}
        />
      )}

      {/* Main Content */}
      <main style={{
        ...styles.main,
        marginLeft: isMobile ? '0' : (sidebarOpen ? '300px' : '70px'),
      }}>
        <header style={styles.header}>
          {/* Mobile menu button */}
          {isMobile && !sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(true)}
              style={{
                background: 'rgba(212, 175, 55, 0.1)',
                border: '1px solid rgba(212, 175, 55, 0.3)',
                borderRadius: '8px',
                color: '#d4af37',
                width: '40px',
                height: '40px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                marginRight: '12px',
              }}
            >
              ☰
            </button>
          )}
          <h1 style={styles.docTitle}>
            {activeDoc?.icon} {activeDoc?.name}
          </h1>
          <div style={styles.headerActions}>
            <span style={styles.confidential}>🔒 CONFIDENTIAL</span>
          </div>
        </header>

        <div style={styles.content}>
          {activeDoc?.component === 'pitch' ? (
            <PitchDeck />
          ) : (
            <MarkdownViewer content={activeDoc?.content || ''} />
          )}
        </div>
      </main>
    </div>
  );
}

// Gold accent color matching the platform
const GOLD = '#d4af37';
const GOLD_LIGHT = '#e5c76b';
const GOLD_DARK = '#b8962f';

const styles = {
  // Gate styles
  gateContainer: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  gateCard: {
    background: 'rgba(20, 20, 20, 0.95)',
    border: `1px solid rgba(212, 175, 55, 0.3)`,
    borderRadius: '20px',
    padding: '56px',
    maxWidth: '480px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
  },
  logoSection: {
    marginBottom: '40px',
  },
  familyIcon: {
    fontSize: '72px',
    display: 'block',
    marginBottom: '20px',
  },
  gateTitle: {
    color: 'var(--color-text)',
    fontSize: '36px',
    fontWeight: '600',
    margin: '0 0 12px 0',
    fontFamily: "'Playfair Display', Georgia, serif",
    letterSpacing: '-0.5px',
  },
  gateSubtitle: {
    color: GOLD,
    fontSize: '16px',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '3px',
    fontWeight: '500',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  input: {
    background: 'var(--color-surface)',
    border: `2px solid rgba(212, 175, 55, 0.3)`,
    borderRadius: '12px',
    padding: '18px 20px',
    color: 'var(--color-text)',
    fontSize: '18px',
    textAlign: 'center',
    outline: 'none',
    transition: 'border-color 0.3s, box-shadow 0.3s',
    fontFamily: "'Inter', sans-serif",
  },
  error: {
    color: '#ef4444',
    fontSize: '16px',
    margin: 0,
    fontWeight: '500',
  },
  submitBtn: {
    background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_DARK} 100%)`,
    border: 'none',
    borderRadius: '12px',
    padding: '18px 24px',
    color: '#0a0a0a',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.3s',
    fontFamily: "'Inter', sans-serif",
    letterSpacing: '0.5px',
  },
  disclaimer: {
    color: '#888',
    fontSize: '14px',
    marginTop: '32px',
    lineHeight: 1.7,
  },
  backLink: {
    color: '#999',
    fontSize: '16px',
    textDecoration: 'none',
    display: 'inline-block',
    marginTop: '20px',
    transition: 'color 0.2s',
  },

  // Main layout
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  sidebar: {
    position: 'fixed',
    top: 0,
    left: 0,
    height: '100vh',
    background: 'var(--color-bg)',
    borderRight: `1px solid rgba(212, 175, 55, 0.15)`,
    transition: 'width 0.3s ease, transform 0.3s ease',
    zIndex: 100,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sidebarHeader: {
    padding: '24px',
    borderBottom: `1px solid rgba(212, 175, 55, 0.15)`,
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  toggleBtn: {
    background: `rgba(212, 175, 55, 0.1)`,
    border: `1px solid rgba(212, 175, 55, 0.3)`,
    borderRadius: '8px',
    color: GOLD,
    width: '36px',
    height: '36px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    fontSize: '14px',
    transition: 'background 0.2s',
  },
  sidebarTitle: {
    color: 'var(--color-text)',
    fontSize: '24px',
    fontWeight: '600',
    margin: 0,
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  sidebarSubtitle: {
    color: GOLD,
    fontSize: '13px',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '3px',
    fontWeight: '500',
  },
  nav: {
    flex: 1,
    padding: '16px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px 16px',
    background: 'transparent',
    border: 'none',
    borderRadius: '10px',
    color: '#999',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left',
    width: '100%',
    fontFamily: "'Inter', sans-serif",
  },
  navItemActive: {
    background: `rgba(212, 175, 55, 0.12)`,
    color: 'var(--color-text)',
    borderLeft: `3px solid ${GOLD}`,
  },
  navIcon: {
    fontSize: '20px',
    flexShrink: 0,
  },
  navText: {
    fontSize: '16px',
    whiteSpace: 'nowrap',
    fontWeight: '500',
  },
  sidebarFooter: {
    padding: '24px',
    borderTop: `1px solid rgba(212, 175, 55, 0.15)`,
  },
  exitLink: {
    color: '#999',
    fontSize: '16px',
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    transition: 'color 0.2s',
  },

  // Main content
  main: {
    minHeight: '100vh',
    transition: 'margin-left 0.3s ease',
  },
  header: {
    position: 'sticky',
    top: 0,
    background: 'rgba(10, 10, 10, 0.95)',
    backdropFilter: 'blur(12px)',
    borderBottom: `1px solid rgba(212, 175, 55, 0.15)`,
    padding: '16px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 50,
  },
  docTitle: {
    color: 'var(--color-text)',
    fontSize: 'clamp(18px, 5vw, 28px)',
    fontWeight: '600',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    fontFamily: "'Playfair Display', Georgia, serif",
    flex: 1,
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  confidential: {
    background: `rgba(212, 175, 55, 0.1)`,
    border: `1px solid rgba(212, 175, 55, 0.3)`,
    borderRadius: '24px',
    padding: '8px 16px',
    color: GOLD,
    fontSize: 'clamp(11px, 2.5vw, 13px)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    whiteSpace: 'nowrap',
  },
  content: {
    padding: 'clamp(20px, 5vw, 40px)',
    maxWidth: '1200px',
    margin: '0 auto',
  },

  // Markdown styles - LARGER and more readable
  markdownContainer: {
    color: '#e5e5e5',
    lineHeight: 1.9,
    fontSize: '18px',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  mdH1: {
    color: 'var(--color-text)',
    fontSize: '42px',
    fontWeight: '600',
    marginTop: '56px',
    marginBottom: '28px',
    paddingBottom: '16px',
    borderBottom: `2px solid rgba(212, 175, 55, 0.3)`,
    fontFamily: "'Playfair Display', Georgia, serif",
    letterSpacing: '-0.5px',
  },
  mdH2: {
    color: 'var(--color-text)',
    fontSize: '32px',
    fontWeight: '600',
    marginTop: '48px',
    marginBottom: '20px',
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  mdH3: {
    color: GOLD,
    fontSize: '24px',
    fontWeight: '600',
    marginTop: '36px',
    marginBottom: '16px',
    fontFamily: "'Inter', sans-serif",
  },
  mdP: {
    marginBottom: '20px',
    color: '#d0d0d0',
    fontSize: '18px',
    lineHeight: 1.8,
  },
  mdUl: {
    paddingLeft: '28px',
    marginBottom: '20px',
  },
  mdOl: {
    paddingLeft: '28px',
    marginBottom: '20px',
  },
  mdLi: {
    marginBottom: '12px',
    color: '#d0d0d0',
    fontSize: '18px',
    lineHeight: 1.7,
  },
  tableWrapper: {
    overflowX: 'auto',
    marginBottom: '28px',
    borderRadius: '12px',
  },
  mdTable: {
    width: '100%',
    borderCollapse: 'collapse',
    background: 'rgba(20, 20, 20, 0.6)',
    borderRadius: '12px',
    overflow: 'hidden',
    fontSize: '16px',
  },
  mdThead: {
    background: `rgba(212, 175, 55, 0.1)`,
  },
  mdTh: {
    padding: '16px 20px',
    textAlign: 'left',
    color: 'var(--color-text)',
    fontWeight: '600',
    borderBottom: `1px solid rgba(212, 175, 55, 0.2)`,
    fontSize: '16px',
  },
  mdTd: {
    padding: '16px 20px',
    borderBottom: '1px solid var(--color-border)',
    color: '#d0d0d0',
    fontSize: '16px',
  },
  mdInlineCode: {
    background: `rgba(212, 175, 55, 0.1)`,
    padding: '4px 8px',
    borderRadius: '6px',
    fontFamily: "'SF Mono', 'Fira Code', monospace",
    fontSize: '16px',
    color: GOLD,
  },
  mdCodeBlock: {
    background: 'rgba(0, 0, 0, 0.5)',
    border: `1px solid rgba(212, 175, 55, 0.2)`,
    borderRadius: '12px',
    padding: '20px 24px',
    overflowX: 'auto',
    fontFamily: "'SF Mono', 'Fira Code', monospace",
    fontSize: '15px',
    lineHeight: 1.7,
    marginBottom: '20px',
  },
  mdBlockquote: {
    borderLeft: `4px solid ${GOLD}`,
    paddingLeft: '24px',
    marginLeft: 0,
    color: '#999',
    fontStyle: 'italic',
    fontSize: '18px',
  },
  mdHr: {
    border: 'none',
    height: '1px',
    background: `rgba(212, 175, 55, 0.2)`,
    margin: '40px 0',
  },
  mdLink: {
    color: GOLD,
    textDecoration: 'none',
    borderBottom: `1px solid rgba(212, 175, 55, 0.3)`,
    transition: 'border-color 0.2s',
  },
  mdStrong: {
    color: 'var(--color-text)',
    fontWeight: '600',
  },
};
