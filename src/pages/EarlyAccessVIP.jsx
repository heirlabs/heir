import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLogto } from '@logto/react';
import {
  ArrowRight,
  CheckCircle,
  Shield,
  Sparkles,
  Lock,
  Globe,
  Zap,
  Users,
  Trophy,
  Gift,
  BookOpen,
  FileText,
  MessageCircle,
  Lightbulb,
  Edit3,
  Crown,
  User
} from 'lucide-react';
import { API } from '../config';
import { AuthFeatureFlags } from '../config/authFeatureFlags';

/**
 * LogtoAuthHandlerVIP - Child component that uses useLogto()
 * ONLY rendered when Logto is configured, avoiding context errors
 * VIP version - syncs with VIP waitlist
 */
function LogtoAuthHandlerVIP({ onSignIn, onError }) {
  const { signIn, isAuthenticated, getIdTokenClaims } = useLogto();
  const navigate = useNavigate();

  // Expose signIn function to parent
  useEffect(() => {
    if (onSignIn) {
      onSignIn(async (redirectUri) => {
        sessionStorage.setItem('heir_auth_return', '/early-vip');
        await signIn(redirectUri);
      });
    }
  }, [signIn, onSignIn]);

  // Handle redirect for authenticated users
  useEffect(() => {
    const handleAuthRedirect = async () => {
      // Skip if callback is processing - check both flag AND timestamp for robustness
      const callbackStart = sessionStorage.getItem('heir_callback_start');
      if (callbackStart) {
        const elapsed = Date.now() - parseInt(callbackStart, 10);
        if (elapsed < 30000) {
          console.log('[LogtoAuthHandlerVIP] Callback in progress, skipping');
          return;
        }
        // Stale flags - clean up
        sessionStorage.removeItem('heir_callback_processing');
        sessionStorage.removeItem('heir_callback_start');
      }

      if (sessionStorage.getItem('heir_callback_processing') === 'true') {
        console.log('[LogtoAuthHandlerVIP] Callback processing flag set, skipping');
        return;
      }

      // Only proceed if authenticated
      if (!isAuthenticated) return;

      const existingToken = localStorage.getItem('heir_vip_waitlist_token');
      if (existingToken) return; // Already have token, parent will handle

      try {
        const claims = await getIdTokenClaims();
        const logtoId = claims?.sub;
        const userEmail = claims?.email;

        if (!logtoId) {
          console.warn('[LogtoAuthHandlerVIP] Authenticated but no sub in token');
          return;
        }

        console.log('[LogtoAuthHandlerVIP] Syncing with VIP platform callback:', { logtoId, email: userEmail });

        // Use the new unified platform callback that creates User + VIPWaitlistEntry
        const response = await fetch(`${API.URL}/api/auth/logto-platform-callback-vip`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            logtoId,
            email: userEmail,
            name: claims?.name
          })
        });

        if (response.ok) {
          const data = await response.json();
          // Store all tokens from the platform callback
          if (data.accessToken) {
            localStorage.setItem('heir_access_token', data.accessToken);
          }
          if (data.waitlistToken) {
            localStorage.setItem('heir_waitlist_token', data.waitlistToken);
          }
          if (data.vipWaitlistToken) {
            localStorage.setItem('heir_vip_waitlist_token', data.vipWaitlistToken);
          }
          // Use VIP waitlist data for redirect
          const identifier = data.vipWaitlist?.username || data.vipWaitlist?.referralCode;
          if (identifier) {
            const needsUsername = data.needsUsername === true;
            const queryParam = needsUsername ? '?setup=username' : '';
            console.log('[LogtoAuthHandlerVIP] Redirecting to:', identifier, needsUsername ? '(needs username)' : '');
            navigate(`/vip-inv/${identifier}${queryParam}`, { replace: true });
          }
        } else {
          // Handle API errors (including 500)
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('[LogtoAuthHandlerVIP] API error:', response.status, errorData);
          if (onError) onError(errorData.error || `Authentication failed (${response.status})`);
        }
      } catch (err) {
        console.error('[LogtoAuthHandlerVIP] Error:', err);
        if (onError) onError(err.message);
      }
    };

    handleAuthRedirect();
  }, [isAuthenticated, getIdTokenClaims, navigate, onError]);

  return null; // This component only handles side effects
}

const rewardTiers = [
  { points: 100, label: 'VIP early access priority', icon: Zap },
  { points: 500, label: 'Concierge onboarding session', icon: Gift },
  { points: 1000, label: 'Founding VIP badge', icon: Trophy }
];

const features = [
  {
    title: 'Client Estate Builder',
    description: 'Create and manage estates for clients directly in the VIP app.',
    icon: Sparkles,
    color: '#fbbf24'
  },
  {
    title: 'Advisor Certification',
    description: 'Complete VIP certification and compliance steps inside the app.',
    icon: Lock,
    color: '#22c55e'
  },
  {
    title: 'Secure Client Vaults',
    description: 'Protect client assets with biometric access and audited workflows.',
    icon: Globe,
    color: '#3b82f6'
  },
  {
    title: 'Family Governance',
    description: 'Set beneficiary access and automated proof-of-life for every estate.',
    icon: Shield,
    color: '#ec4899'
  }
];

export default function EarlyAccessVIP() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [waitlist, setWaitlist] = useState(null);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [isSignedIn, setIsSignedIn] = useState(false);

  // Logto sign-in function - set by LogtoAuthHandlerVIP when Logto is configured
  const [logtoSignInFn, setLogtoSignInFn] = useState(null);

  // Check if Logto is configured - determines if we render LogtoAuthHandlerVIP
  const isLogtoConfigured = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;

  // Callback to receive signIn function from LogtoAuthHandlerVIP
  const handleLogtoSignInReady = useCallback((signInFn) => {
    setLogtoSignInFn(() => signInFn);
  }, []);

  // Check if Logto is ready for sign-in
  const isLogtoReady = isLogtoConfigured && logtoSignInFn !== null;

  // Redirect authenticated users with existing VIP waitlist token
  // Logto authentication redirect is handled by LogtoAuthHandlerVIP component
  useEffect(() => {
    const checkExistingToken = async () => {
      // Skip if callback is processing
      const callbackStart = sessionStorage.getItem('heir_callback_start');
      if (callbackStart) {
        const elapsed = Date.now() - parseInt(callbackStart, 10);
        if (elapsed < 30000) {
          console.log('[EarlyAccessVIP] Callback in progress, skipping token check');
          return;
        }
      }
      if (sessionStorage.getItem('heir_callback_processing') === 'true') {
        return;
      }

      const existingToken = localStorage.getItem('heir_vip_waitlist_token');
      if (!existingToken || isSignedIn) return;

      try {
        console.log('[EarlyAccessVIP] Checking existing VIP waitlist token...');
        const meResponse = await fetch(`${API.URL}/api/vip-waitlist/me`, {
          headers: { Authorization: `Bearer ${existingToken}` },
          credentials: 'include'
        });

        if (meResponse.ok) {
          const data = await meResponse.json();
          if (data.entry) {
            const identifier = data.entry.username || data.entry.referralCode;
            if (identifier) {
              console.log('[EarlyAccessVIP] Token valid, redirecting:', identifier);
              setWaitlist(data.entry);
              setIsSignedIn(true);
              navigate(`/vip-inv/${identifier}`, { replace: true });
            }
          }
        } else {
          console.log('[EarlyAccessVIP] Token invalid, removing');
          localStorage.removeItem('heir_vip_waitlist_token');
        }
      } catch (err) {
        console.error('[EarlyAccessVIP] Error checking VIP waitlist token:', err);
      }
    };

    checkExistingToken();
  }, [navigate, isSignedIn]);

  // Handle referral code from URL
  useEffect(() => {
    const ref = searchParams.get('ref') || searchParams.get('referral');
    if (ref) {
      fetch(`${API.URL}/api/vip-waitlist/referral/${ref}`, { credentials: 'include' })
        .catch(() => {});
    }
  }, [searchParams]);

  // Check for existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('heir_vip_waitlist_token');
    if (token) {
      fetch(`${API.URL}/api/vip-waitlist/me`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      })
        .then(res => res.ok ? res.json() : Promise.reject())
        .then(data => {
          if (data.entry) {
            setWaitlist(data.entry);
            setIsSignedIn(true);
          }
        })
        .catch(() => {
          localStorage.removeItem('heir_vip_waitlist_token');
        });
    }
  }, []);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isSmall = viewportWidth <= 640;
  const isTablet = viewportWidth <= 900;
  const isMobile = viewportWidth <= 768;
  const isCompact = viewportWidth <= 480;

  const styles = useMemo(() => ({
    page: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'var(--font-sans)',
      position: 'relative',
      overflowX: 'hidden'
    },
    gradient: {
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(207, 181, 59, 0.22), transparent)'
    },
    header: {
      position: 'relative',
      zIndex: 10,
      padding: isCompact ? '1rem' : '1.25rem 1.5rem',
      borderBottom: '1px solid var(--color-border)',
      background: 'var(--color-surface)',
      backdropFilter: 'blur(18px)'
    },
    headerInner: {
      maxWidth: '1100px',
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem'
    },
    brand: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      textDecoration: 'none',
      color: 'inherit'
    },
    brandText: {
      fontSize: isCompact ? '1rem' : '1.1rem',
      letterSpacing: '0.3em',
      fontWeight: 600
    },
    primaryButton: {
      display: isMobile ? 'none' : 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'white',
      color: 'black',
      border: 'none',
      padding: '0.65rem 1.1rem',
      borderRadius: '999px',
      fontWeight: 600,
      cursor: 'pointer'
    },
    hero: {
      position: 'relative',
      zIndex: 10,
      padding: isCompact ? '2.5rem 1.25rem' : isMobile ? '3rem 1.5rem' : '5rem 2rem'
    },
    heroInner: {
      maxWidth: '1100px',
      margin: '0 auto',
      display: 'grid',
      gridTemplateColumns: isTablet ? '1fr' : '1.1fr 0.9fr',
      gap: isTablet ? '2.5rem' : '3rem',
      alignItems: 'center'
    },
    badge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.4rem 0.9rem',
      borderRadius: '999px',
      background: 'rgba(207,181,59,0.16)',
      border: '1px solid rgba(207,181,59,0.35)',
      color: 'var(--color-accent)',
      fontSize: '0.85rem',
      fontWeight: 600
    },
    title: {
      fontFamily: 'var(--font-serif)',
      fontSize: isCompact ? '2.1rem' : isMobile ? '2.6rem' : '3.4rem',
      lineHeight: 1.1,
      margin: '1.2rem 0 0.8rem'
    },
    titleAccent: {
      color: 'var(--color-accent)',
      display: 'block'
    },
    subtitle: {
      color: 'var(--color-text-muted)',
      fontSize: isCompact ? '1rem' : '1.1rem',
      lineHeight: 1.6,
      maxWidth: '520px'
    },
    heroActions: {
      display: 'flex',
      flexDirection: isSmall ? 'column' : 'row',
      gap: '1rem',
      marginTop: '1.8rem'
    },
    heroButton: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.75rem',
      background: 'white',
      color: 'black',
      border: 'none',
      padding: '0.9rem 1.6rem',
      borderRadius: '16px',
      fontWeight: 700,
      fontSize: '1rem',
      cursor: 'pointer'
    },
    trustRow: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '1.2rem',
      marginTop: '1.5rem',
      color: 'var(--color-text-muted)',
      fontSize: '0.9rem'
    },
    trustItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    error: {
      background: 'rgba(239,68,68,0.15)',
      border: '1px solid rgba(239,68,68,0.3)',
      color: '#fca5a5',
      padding: '0.75rem 1rem',
      borderRadius: '12px',
      fontSize: '0.9rem',
      marginTop: '1rem'
    },
    phoneWrap: {
      display: 'flex',
      justifyContent: isTablet ? 'center' : 'flex-end'
    },
    phoneFrame: {
      width: isCompact ? '230px' : '280px',
      aspectRatio: '9 / 18.5',
      background: 'linear-gradient(180deg, #1f1f1f 0%, #0f0f0f 100%)',
      borderRadius: '32px',
      padding: '10px',
      boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
      border: '1px solid var(--color-border)',
      position: 'relative'
    },
    phoneScreen: {
      width: '100%',
      height: '100%',
      borderRadius: '26px',
      background: 'linear-gradient(180deg, #111 0%, #000 100%)',
      position: 'relative',
      overflow: 'hidden',
      padding: '1.2rem'
    },
    phoneNotch: {
      position: 'absolute',
      top: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '110px',
      height: '22px',
      background: '#000',
      borderRadius: '0 0 14px 14px'
    },
    section: {
      position: 'relative',
      zIndex: 10,
      padding: isMobile ? '3.5rem 1.5rem' : '4.5rem 2rem'
    },
    sectionInner: {
      maxWidth: '1100px',
      margin: '0 auto'
    },
    sectionTitle: {
      fontFamily: 'var(--font-serif)',
      fontSize: isCompact ? '2rem' : '2.5rem',
      textAlign: 'center',
      marginBottom: '0.8rem'
    },
    sectionSubtitle: {
      textAlign: 'center',
      color: 'var(--color-text-muted)',
      maxWidth: '700px',
      margin: '0 auto 2.5rem',
      lineHeight: 1.6
    },
    featureGrid: {
      display: 'grid',
      gridTemplateColumns: isTablet ? '1fr' : 'repeat(4, 1fr)',
      gap: '1.4rem'
    },
    featureCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '18px',
      padding: '1.5rem'
    },
    rewardBlock: {
      background: 'linear-gradient(135deg, rgba(207,181,59,0.18), rgba(255,255,255,0.02))',
      border: '1px solid rgba(207,181,59,0.25)',
      borderRadius: '28px',
      padding: isMobile ? '2rem' : '2.8rem'
    },
    rewardGrid: {
      display: 'grid',
      gridTemplateColumns: isSmall ? '1fr' : 'repeat(3, 1fr)',
      gap: '1rem',
      marginTop: '1.8rem'
    },
    rewardCard: {
      background: 'rgba(0,0,0,0.35)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      padding: '1rem',
      textAlign: 'center'
    },
    footer: {
      position: 'relative',
      zIndex: 10,
      padding: '2rem',
      borderTop: '1px solid var(--color-border)'
    },
    footerInner: {
      maxWidth: '1100px',
      margin: '0 auto',
      display: 'flex',
      flexDirection: isMobile ? 'column' : 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      color: 'var(--color-text-muted)',
      fontSize: '0.85rem'
    }
  }), [isCompact, isMobile, isSmall, isTablet]);

  // Handle sign-in via Logto SDK
  // Uses SDK's signIn which handles PKCE, state, and all OAuth complexity
  const handleLogtoSignIn = async () => {
    if (signingIn || !logtoSignInFn) return;
    setSigningIn(true);
    setError('');

    try {
      // Use the signIn function provided by LogtoAuthHandlerVIP
      const redirectUri = `${window.location.origin}/callback`;
      await logtoSignInFn(redirectUri);
      // Page will redirect - no further code runs
    } catch (err) {
      console.error('VIP Sign-in failed:', err);
      setError(err.message || 'Sign-in failed. Please try again.');
      setSigningIn(false);
    }
  };

  const handleScrollToJoin = () => {
    const target = document.getElementById('vip-early-access-cta');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('heir_vip_waitlist_token');
    setWaitlist(null);
    setIsSignedIn(false);
    setError('');
  };

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div style={styles.page}>
      {/* Logto Auth Handler - only rendered when Logto is configured */}
      {isLogtoConfigured && (
        <LogtoAuthHandlerVIP
          onSignIn={handleLogtoSignInReady}
          onError={setError}
        />
      )}

      {/* Gradient background */}
      <div style={styles.gradient} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <a href="/" style={styles.brand}>
            <img src="/assets/logo-geometric.png" alt="HEIR" style={{ height: '36px', width: '36px' }} />
            <span style={styles.brandText}>HEIR</span>
          </a>
          {isSignedIn ? (
            <button
              onClick={() => {
                const identifier = waitlist?.username || waitlist?.referralCode;
                if (identifier) {
                  navigate(`/vip-inv/${identifier}`);
                }
              }}
              style={{
                ...styles.primaryButton,
                background: 'var(--color-accent)',
                color: 'black',
                cursor: 'pointer'
              }}
            >
              <User size={16} />
              Go to Profile
            </button>
          ) : (
            <button
              onClick={handleScrollToJoin}
              style={{
                ...styles.primaryButton,
                opacity: 1,
                cursor: 'pointer'
              }}
            >
              Get VIP Access
            </button>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section id="vip-early-access-cta" style={{ ...styles.hero, ...styles.heroInner }}>
            {/* Left: Content */}
            <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.6 }}>
              <div style={styles.badge}>
                <Crown size={16} />
                Heir VIP Mobile
              </div>

              <h1 style={styles.title}>
                Private
                <span style={styles.titleAccent}>Legacy Control</span>
              </h1>

              <p style={styles.subtitle}>
                The VIP platform where advisors build estates for clients and
                complete certification directly inside the app.
              </p>

              <div className="auth-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', width: '100%', maxWidth: '400px', margin: '0 auto' }}>
                {/* Single Sign-In Button - redirects to Logto auth page */}
                <button
                  onClick={handleLogtoSignIn}
                  disabled={!isLogtoReady || signingIn}
                  className="auth-button-primary"
                >
                  {signingIn ? (
                    <>
                      <span className="auth-button-spinner" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <Crown size={20} />
                      Join VIP Access
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                  Sign in with Apple, Google, or Email
                </p>
              </div>

              {error && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={error.includes('sent') ? 'auth-success' : 'auth-error'}>
                  {error}
                </motion.p>
              )}

              <div style={styles.trustRow}>
                <div style={styles.trustItem}>
                  <CheckCircle size={16} color="#22c55e" />
                  <span>Private VIP waitlist</span>
                </div>
                <div style={styles.trustItem}>
                  <CheckCircle size={16} color="#22c55e" />
                  <span>Dedicated concierge onboarding</span>
                </div>
              </div>

              <button
                onClick={() => document.getElementById('vip-features')?.scrollIntoView({ behavior: 'smooth' })}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  marginTop: '1.5rem',
                  padding: 0
                }}
              >
                View VIP features
                <ArrowRight size={16} style={{ transform: 'rotate(90deg)' }} />
              </button>
            </motion.div>

            {/* Right: VIP App Preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              style={styles.phoneWrap}
            >
              <div style={styles.phoneFrame}>
                <div style={styles.phoneScreen}>
                  <div style={{ textAlign: 'center', fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.7rem' }}>VIP Client Estates</div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.7rem' }}>
                    <div style={{ flex: 1, background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', borderRadius: '12px', padding: '0.6rem' }}>
                      <Users size={14} color="#93c5fd" />
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.3rem' }}>18</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>Clients</div>
                    </div>
                    <div style={{ flex: 1, background: 'linear-gradient(135deg, #14532d, #22c55e)', borderRadius: '12px', padding: '0.6rem' }}>
                      <FileText size={14} color="#bbf7d0" />
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.3rem' }}>92%</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>Complete</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.3rem', marginBottom: '0.7rem', background: 'var(--color-surface)', borderRadius: '10px', padding: '0.3rem' }}>
                    <div style={{ flex: 1, background: 'rgba(202,138,4,0.3)', borderRadius: '8px', padding: '0.35rem', textAlign: 'center', fontSize: '0.6rem', color: '#fbbf24' }}>
                      <Crown size={12} style={{ display: 'block', margin: '0 auto 2px' }} />
                      Estates
                    </div>
                    <div style={{ flex: 1, padding: '0.35rem', textAlign: 'center', fontSize: '0.6rem', color: 'var(--color-text-muted)' }}>
                      <BookOpen size={12} style={{ display: 'block', margin: '0 auto 2px' }} />
                      Certification
                    </div>
                    <div style={{ flex: 1, padding: '0.35rem', textAlign: 'center', fontSize: '0.6rem', color: 'var(--color-text-muted)' }}>
                      <MessageCircle size={12} style={{ display: 'block', margin: '0 auto 2px' }} />
                      Concierge
                    </div>
                  </div>
                  <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '0.6rem', marginBottom: '0.6rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                      <Lightbulb size={14} color="#fbbf24" />
                      <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Certification Module</span>
                    </div>
                    <div style={{ fontSize: '0.7rem', fontStyle: 'italic', color: 'var(--color-text-muted)', lineHeight: 1.4 }}>
                      Complete VIP estate planning certification in-app.
                    </div>
                  </div>
                  <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '0.6rem', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                      <Edit3 size={14} color="#fbbf24" />
                      <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Estate Workflow</span>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                      Draft, approve, and deploy client estates from the app.
                    </div>
                  </div>
                  <div style={styles.phoneNotch} />
                </div>
              </div>
            </motion.div>
      </section>

      {/* Features Grid */}
      <section id="vip-features" style={{ ...styles.section, background: 'rgba(0,0,0,0.4)' }}>
        <div style={styles.sectionInner}>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <h2 style={styles.sectionTitle}>VIP App Functions</h2>
            <p style={styles.sectionSubtitle}>
              Built for private wealth, family offices, and trusted advisors who build client estates and certify in-app.
            </p>
          </motion.div>
          <div style={styles.featureGrid}>
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                transition={{ delay: i * 0.1 }}
                style={styles.featureCard}
              >
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '14px',
                  background: `${feature.color}22`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem'
                }}>
                  <feature.icon size={22} color={feature.color} />
                </div>
                <h3 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>{feature.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Referral Section */}
      <section style={styles.section}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} style={styles.rewardBlock}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1rem' }}>
              <Users size={24} color="var(--color-accent)" />
              <h2 style={{ fontSize: isCompact ? '1.8rem' : '2.3rem', fontFamily: 'var(--font-serif)' }}>
                Invite VIPs, Earn Points
              </h2>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: 1.6 }}>
              Earn <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>100 points</span> for each VIP who joins your list.
              Unlock concierge perks and private beta priority.
            </p>
            <div style={styles.rewardGrid}>
              {rewardTiers.map((tier) => (
                <div key={tier.points} style={styles.rewardCard}>
                  <tier.icon size={22} color="var(--color-accent)" />
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.4rem' }}>{tier.points}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>{tier.label}</div>
                </div>
              ))}
            </div>
            <div className="auth-container" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', width: '100%', maxWidth: '400px', margin: '1.8rem auto 0' }}>
              <button
                onClick={handleLogtoSignIn}
                disabled={!isLogtoReady || signingIn}
                className="auth-button-primary"
              >
                {signingIn ? (
                  <>
                    <span className="auth-button-spinner" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <Crown size={20} />
                    Join VIP Access
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <img src="/assets/logo-geometric.png" alt="" style={{ width: '20px', height: '20px', opacity: 0.6 }} />
            <span>© 2026 Heir Protocol</span>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</a>
            <a href="https://twitter.com/heirprotocol" style={{ color: 'inherit', textDecoration: 'none' }}>Twitter</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
