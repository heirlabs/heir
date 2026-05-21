import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Globe, Lock, ArrowRight, Scale,
  CheckCircle, Code, Copy, X, LogOut
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LoginModal from '../components/LoginModal';
import LocalTestMenu from '../components/LocalTestMenu';
import TelegramLayout from '../components/TelegramLayout';
import { useTelegram } from '../providers/TelegramProvider';
import { VaultService } from '../services/vault';

export default function LandingTest2() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMcpModalOpen, setIsMcpModalOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const navigate = useNavigate();
  const { webApp, user } = useTelegram();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const sessionUser = await VaultService.checkSession();
        setIsLoggedIn(!!sessionUser);
      } catch (error) {
        setIsLoggedIn(false);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const handleGetStarted = () => {
    if (isLoggedIn) {
      navigate('/estate');
    } else if (webApp && user) {
      navigate('/estate/new');
    } else {
      setIsLoginModalOpen(true);
    }
  };

  const handleMyEstate = () => navigate('/estate');
  const handleEarlyAccess = () => navigate('/early');

  const handleLogout = async () => {
    try {
      await VaultService.logout();
      setIsLoggedIn(false);
      navigate('/');
    } catch (error) {
      setIsLoggedIn(false);
      navigate('/');
    }
  };

  return (
    <TelegramLayout
      showMainButton={!!webApp && !!user}
      mainButtonText="Start Creating Will"
      onMainButtonClick={handleGetStarted}
    >
      <div style={{
        color: 'var(--color-text)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        overflowX: 'hidden',
        background: 'var(--color-bg)',
      }}>
        <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
        {isMcpModalOpen && <McpModal onClose={() => setIsMcpModalOpen(false)} />}

        {/* ─── Hero: Full-Screen Video Background (Harvey-style) ─── */}
        <section style={{
          position: 'relative',
          minHeight: '100vh',
          overflow: 'hidden',
          background: '#000',
        }}>
          {/* Background Video */}
          <video
            autoPlay
            muted
            loop
            playsInline
            src="/assets/video-revolution.mp4"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
            }}
          />

          {/* Dark gradient overlay for text readability */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)',
            zIndex: 1,
          }} />
          {/* Bottom fade */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '200px',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.6))',
            zIndex: 1,
          }} />

          {/* Navbar — overlaid on video */}
          <nav style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.5rem clamp(1rem, 5vw, 4rem)',
            position: 'relative',
            zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '36px' }} />
              <span style={{ fontSize: '1.4rem', fontWeight: 'bold', letterSpacing: '2px', color: '#fff' }}>HEIR</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <NavLink label="Product" onClick={() => navigate('/product')} light />
              <NavLink label="Pricing" onClick={() => navigate('/pricing')} light />
              <LocalTestMenu />
              {isLoggedIn ? (
                <>
                  <NavButton label="My Estate" icon={<ArrowRight size={15} />} primary onClick={handleMyEstate} />
                  <NavButton label="Logout" icon={<LogOut size={15} />} onClick={handleLogout} light />
                </>
              ) : (
                <NavButton label="Get Early Access" primary onClick={handleEarlyAccess} />
              )}
            </div>
          </nav>

          {/* Hero content — left-aligned over video */}
          <div style={{
            position: 'relative',
            zIndex: 5,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 180px)',
            padding: '0 clamp(1.5rem, 5vw, 4rem)',
            maxWidth: '700px',
          }}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9 }}
            >
              <h1 style={{
                fontSize: 'clamp(2.5rem, 7vw, 5.5rem)',
                lineHeight: 1.05,
                marginBottom: '1.5rem',
                fontWeight: 400,
                fontFamily: "'Playfair Display', Georgia, serif",
                letterSpacing: '-0.02em',
                color: '#f5f0e8',
              }}>
                Intelligent<br />
                <span style={{ color: '#d4af37' }}>Inheritance</span>
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15 }}
              style={{
                fontSize: 'clamp(0.95rem, 2vw, 1.2rem)',
                lineHeight: 1.65,
                color: 'rgba(245, 240, 232, 0.75)',
                marginBottom: '2rem',
                maxWidth: '480px',
              }}
            >
              Protect your family's future. Create smart wills, manage estates,
              and ensure your assets reach the right people.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3 }}
            >
              <button onClick={handleEarlyAccess} style={{
                padding: '0.85rem 2rem',
                borderRadius: '4px',
                fontSize: '0.95rem',
                fontWeight: '600',
                background: 'transparent',
                color: '#f5f0e8',
                border: '1px solid rgba(245, 240, 232, 0.5)',
                cursor: 'pointer',
                letterSpacing: '0.5px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(245, 240, 232, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(245, 240, 232, 0.8)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(245, 240, 232, 0.5)';
              }}
              >
                Sign up Today
              </button>
            </motion.div>
          </div>

          {/* Logo bar at bottom of hero — Harvey-style social proof */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 5,
            padding: '1.25rem clamp(1.5rem, 5vw, 4rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.1)',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'clamp(1.5rem, 4vw, 3rem)',
              opacity: 0.5,
              flexWrap: 'wrap',
            }}>
              <Badge icon={<Shield size={13} />} text="Non-Custodial" light />
              <Badge icon={<Globe size={13} />} text="190+ Jurisdictions" light />
              <Badge icon={<Scale size={13} />} text="Court-Valid" light />
              <Badge icon={<Lock size={13} />} text="Multi-Chain" light />
            </div>
          </div>
        </section>

        {/* ─── Footer ─── */}
        <footer style={{
          padding: '2rem',
          textAlign: 'center',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-bg-secondary)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', fontSize: '0.9rem', opacity: 0.6 }}>
            <span>&copy; {new Date().getFullYear()} Heir Labs</span>
            <a href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</a>
            <a href="mailto:support@heir.es" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</a>
          </div>
        </footer>
      </div>
    </TelegramLayout>
  );
}

/* Video is now embedded as hero background — no separate showcase needed */

/* ═══════════════════════════════════════════
   Reusable Components
   ═══════════════════════════════════════════ */

function NavLink({ label, onClick, light }) {
  return (
    <span
      onClick={onClick}
      style={{
        cursor: 'pointer',
        fontWeight: '500',
        fontSize: '0.95rem',
        opacity: 0.85,
        transition: 'opacity 0.2s',
        color: light ? '#f5f0e8' : 'var(--color-text)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
      onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.85')}
    >
      {label}
    </span>
  );
}

function NavButton({ label, icon, primary, onClick, light }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: primary ? 'var(--color-accent)' : 'transparent',
        border: primary ? 'none' : `1px solid ${light ? 'rgba(245,240,232,0.3)' : 'var(--color-border)'}`,
        color: primary ? '#000' : light ? '#f5f0e8' : 'var(--color-text)',
        padding: '0.55rem 1.1rem',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: '600',
        fontSize: '0.9rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem',
        transition: 'all 0.2s',
      }}
    >
      {icon && !primary && icon}
      {label}
      {icon && primary && icon}
    </button>
  );
}

function Badge({ icon, text, light }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: light ? '#f5f0e8' : 'inherit' }}>
      {icon} {text}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MCP Modal (simplified from Home.jsx)
   ═══════════════════════════════════════════ */

function McpModal({ onClose }) {
  const [copiedCommand, setCopiedCommand] = useState('');

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedCommand(id);
    setTimeout(() => setCopiedCommand(''), 2000);
  };

  const ides = [
    {
      id: 'cursor',
      name: 'Cursor',
      icon: '🔍',
      command: null,
      config: JSON.stringify({ mcpServers: { heir: { url: "https://mcp.heir.es" } } }, null, 2),
      configFile: '~/.cursor/mcp.json',
    },
    {
      id: 'claude-code',
      name: 'Claude Code',
      icon: '🤖',
      command: 'claude mcp add heir https://mcp.heir.es',
      config: null,
      configFile: null,
    },
    {
      id: 'vscode',
      name: 'VS Code',
      icon: '💻',
      command: null,
      config: JSON.stringify({ servers: { heir: { url: "https://mcp.heir.es" } } }, null, 2),
      configFile: '.vscode/mcp.json',
    },
  ];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'var(--color-shadow-strong)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }}>
      <div style={{
        background: 'linear-gradient(135deg, var(--color-bg-secondary) 0%, var(--color-bg) 100%)',
        border: '1px solid rgba(207, 181, 59, 0.3)',
        borderRadius: '20px',
        padding: '2rem',
        maxWidth: '700px',
        width: '100%',
        maxHeight: '80vh',
        overflowY: 'auto',
        position: 'relative',
      }}>
        <button onClick={onClose} style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          background: 'var(--color-surface)',
          border: 'none',
          borderRadius: '50%',
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--color-text)',
        }}>
          <X size={18} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Code size={28} color="var(--color-accent)" />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginTop: '0.5rem' }}>Use HEIR MCP Tools</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', marginTop: '0.5rem' }}>
            Add HEIR's AI tools to your IDE.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {ides.map(ide => (
            <div key={ide.id} style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.25rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '1.5rem' }}>{ide.icon}</span>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--color-accent)' }}>{ide.name}</h3>
              </div>

              {ide.command && (
                <div style={{
                  background: 'var(--glass-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  fontFamily: 'Monaco, monospace',
                  fontSize: '0.8rem',
                  position: 'relative',
                }}>
                  <code style={{ color: 'var(--color-success)', wordBreak: 'break-all' }}>{ide.command}</code>
                  <button onClick={() => copyToClipboard(ide.command, ide.id)} style={{
                    position: 'absolute',
                    right: '0.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: copiedCommand === ide.id ? 'var(--color-success)' : 'var(--color-surface)',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '0.25rem',
                    cursor: 'pointer',
                    color: 'var(--color-text)',
                    display: 'flex',
                    alignItems: 'center',
                  }}>
                    {copiedCommand === ide.id ? <CheckCircle size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              )}

              {ide.config && (
                <div>
                  <span style={{ fontSize: '0.75rem', opacity: 0.5, display: 'block', marginBottom: '0.25rem' }}>{ide.configFile}</span>
                  <div style={{
                    background: 'var(--glass-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontFamily: 'Monaco, monospace',
                    fontSize: '0.75rem',
                    position: 'relative',
                    overflow: 'auto',
                    maxHeight: '100px',
                  }}>
                    <pre style={{ margin: 0, color: 'var(--color-success)', whiteSpace: 'pre' }}>{ide.config}</pre>
                    <button onClick={() => copyToClipboard(ide.config, `${ide.id}-config`)} style={{
                      position: 'absolute',
                      right: '0.5rem',
                      top: '0.5rem',
                      background: copiedCommand === `${ide.id}-config` ? 'var(--color-success)' : 'var(--color-surface)',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '0.25rem',
                      cursor: 'pointer',
                      color: 'var(--color-text)',
                      display: 'flex',
                      alignItems: 'center',
                    }}>
                      {copiedCommand === `${ide.id}-config` ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
