import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLogto } from '@logto/react';
import { 
  ArrowRight, 
  CheckCircle, 
  Shield, 
  Sparkles, 
  Smartphone,
  Lock,
  Globe,
  Zap,
  Users,
  Trophy,
  Gift,
  BookOpen,
  FileText,
  Image,
  MessageCircle,
  Lightbulb,
  Edit3,
  User,
  X
} from 'lucide-react';
import { API } from '../config';
import { AuthFeatureFlags } from '../config/authFeatureFlags';
import { useTheme } from '../providers/ThemeProvider';
import ThemeToggle from '../components/ThemeToggle';

/**
 * LogtoAuthHandler - Child component that uses useLogto()
 * ONLY rendered when Logto is configured, avoiding context errors
 */
function LogtoAuthHandler({ onSignIn, onAuthRedirect, onError }) {
  const { signIn, isAuthenticated, getIdTokenClaims } = useLogto();
  const navigate = useNavigate();
  
  // Expose signIn function to parent
  useEffect(() => {
    if (onSignIn) {
      onSignIn(async (redirectUri) => {
        sessionStorage.setItem('heir_auth_return', '/early');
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
          console.log('[LogtoAuthHandler] Callback in progress, skipping');
          return;
        }
        // Stale flags - clean up
        sessionStorage.removeItem('heir_callback_processing');
        sessionStorage.removeItem('heir_callback_start');
      }
      
      if (sessionStorage.getItem('heir_callback_processing') === 'true') {
        console.log('[LogtoAuthHandler] Callback processing flag set, skipping');
        return;
      }
      
      // Only proceed if authenticated
      if (!isAuthenticated) return;
      
      const existingToken = localStorage.getItem('heir_waitlist_token');
      if (existingToken) return; // Already have token, parent will handle
      
      try {
        const claims = await getIdTokenClaims();
        const logtoId = claims?.sub;
        const userEmail = claims?.email;
        
        if (!logtoId) {
          console.warn('[LogtoAuthHandler] Authenticated but no sub in token');
          return;
        }
        
        console.log('[LogtoAuthHandler] Syncing with waitlist:', { logtoId, email: userEmail });
        
        const response = await fetch(`${API.URL}/api/auth/logto-callback`, {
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
          if (data.waitlistToken) {
            localStorage.setItem('heir_waitlist_token', data.waitlistToken);
          }
          const identifier = data.waitlist?.username || data.waitlist?.referralCode;
          if (identifier) {
            const needsUsername = data.needsUsername === true;
            const queryParam = needsUsername ? '?setup=username' : '';
            console.log('[LogtoAuthHandler] Redirecting to:', identifier, needsUsername ? '(needs username)' : '');
            navigate(`/inv/${identifier}${queryParam}`, { replace: true });
          }
        } else {
          // Handle API errors (including 500)
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          console.error('[LogtoAuthHandler] API error:', response.status, errorData);
          if (onError) onError(errorData.error || `Authentication failed (${response.status})`);
        }
      } catch (err) {
        console.error('[LogtoAuthHandler] Error:', err);
        if (onError) onError(err.message);
      }
    };
    
    handleAuthRedirect();
  }, [isAuthenticated, getIdTokenClaims, navigate, onError]);
  
  return null; // This component only handles side effects
}

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

const rewardTiers = [
  { points: 100, label: 'Priority early access', icon: Zap },
  { points: 500, label: '1 month Premium free', icon: Gift },
  { points: 1000, label: 'Lifetime early adopter badge', icon: Trophy }
];

const features = [
  {
    title: 'AI Estate Planning',
    description: 'Chat with Eliza to create legally-valid wills and inheritance plans in minutes.',
    icon: Sparkles,
    color: '#fbbf24'
  },
  {
    title: 'Biometric Security',
    description: 'Face ID & Touch ID protection for your most sensitive data and private keys.',
    icon: Lock,
    color: '#22c55e'
  },
  {
    title: 'Multi-Chain Support',
    description: 'Ethereum, Solana, Base, Arbitrum, Optimism, Polygon — all in one app.',
    icon: Globe,
    color: '#3b82f6'
  },
  {
    title: 'Dead Man\'s Switch',
    description: 'Automated proof-of-life check-ins ensure your assets reach your beneficiaries.',
    icon: Shield,
    color: '#ec4899'
  }
];

export default function EarlyAccessLanding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme } = useTheme();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [waitlist, setWaitlist] = useState(null);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [connectingTwitter, setConnectingTwitter] = useState(false);
  
  // Logto sign-in function - set by LogtoAuthHandler when Logto is configured
  const [logtoSignInFn, setLogtoSignInFn] = useState(null);

  // Squad join context
  const [squadContext, setSquadContext] = useState(null);

  // Rotating text animation
  const rotatingWords = ['Memories', 'Assets', 'Emotions', 'Feelings', 'Stories', 'Bitcoin', 'Relationships', 'Chats', 'Crypto', 'Files'];
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  
  // Check if Logto is configured - determines if we render LogtoAuthHandler
  const isLogtoConfigured = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  
  // Callback to receive signIn function from LogtoAuthHandler
  const handleLogtoSignInReady = useCallback((signInFn) => {
    setLogtoSignInFn(() => signInFn);
  }, []);
  
  // Check if Logto is ready for sign-in
  const isLogtoReady = isLogtoConfigured && logtoSignInFn !== null;

  // Redirect authenticated users with existing waitlist token
  // Logto authentication redirect is handled by LogtoAuthHandler component
  useEffect(() => {
    const checkExistingToken = async () => {
      // Skip if callback is processing
      const callbackStart = sessionStorage.getItem('heir_callback_start');
      if (callbackStart) {
        const elapsed = Date.now() - parseInt(callbackStart, 10);
        if (elapsed < 30000) {
          console.log('[EarlyAccess] Callback in progress, skipping token check');
          return;
        }
      }
      if (sessionStorage.getItem('heir_callback_processing') === 'true') {
        return;
      }
      
      const existingToken = localStorage.getItem('heir_waitlist_token');
      if (!existingToken || isSignedIn) return;
      
      try {
        console.log('[EarlyAccess] Checking existing waitlist token...');
        const meResponse = await fetch(`${API.URL}/api/waitlist/me`, {
          headers: { Authorization: `Bearer ${existingToken}` },
          credentials: 'include'
        });
        
        if (meResponse.ok) {
          const data = await meResponse.json();
          if (data.entry) {
            const identifier = data.entry.username || data.entry.referralCode;
            if (identifier) {
              console.log('[EarlyAccess] Token valid, redirecting:', identifier);
              setWaitlist(data.entry);
              setIsSignedIn(true);
              navigate(`/inv/${identifier}`, { replace: true });
            }
          }
        } else {
          console.log('[EarlyAccess] Token invalid, removing');
          localStorage.removeItem('heir_waitlist_token');
        }
      } catch (err) {
        console.error('[EarlyAccess] Error checking waitlist token:', err);
      }
    };
    
    checkExistingToken();
  }, [navigate, isSignedIn]);

  // Rotating text animation effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentWordIndex((prevIndex) => (prevIndex + 1) % rotatingWords.length);
    }, 2500); // Change word every 2.5 seconds - slow enough to read

    return () => clearInterval(interval);
  }, []);

  // Inject CSS animation keyframes
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeInUp {
        0% {
          opacity: 0;
          transform: translateY(20px);
        }
        100% {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `;
    document.head.appendChild(style);
    
    return () => document.head.removeChild(style);
  }, []);

  // Handle referral code from URL
  useEffect(() => {
    const ref = searchParams.get('ref') || searchParams.get('referral');
    if (ref) {
      fetch(`${API.URL}/api/waitlist/referral/${ref}`, { credentials: 'include' })
        .catch((error) => {
          console.error('Failed to track referral:', error);
        });
    }
  }, [searchParams]);

  // Handle squad join context from URL
  useEffect(() => {
    const squadCode = searchParams.get('squad');
    if (squadCode) {
      // Store intent for post-auth join
      sessionStorage.setItem('heir_squad_join_intent', squadCode.toUpperCase());
      // Fetch squad info for display
      fetch(`${API.URL}/api/rewards/squads/code/${squadCode.toUpperCase()}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.squad) {
            setSquadContext(data.squad);
          }
        })
        .catch((error) => {
          console.error('Failed to fetch squad data:', error);
          // Squad context not critical for page functionality, continue without it
        });
    }
  }, [searchParams]);

  // Handle OAuth callback parameters (X/Twitter OAuth redirects)
  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const scope = searchParams.get('scope');
    
    // Handle X (Twitter) OAuth callback
    if (code && state && scope && scope.includes('tweet.read')) {
      console.warn('Processing X OAuth callback:', { code: code.substring(0, 20) + '...', hasState: !!state });
      setConnectingTwitter(true);
      setError('');
      
      // Exchange authorization code for user data
      fetch(`${API.URL}/api/auth/twitter-callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code, state })
      })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          console.warn('X OAuth callback failed:', data);
          throw new Error(data.error || 'X authentication failed');
        }
        
        if (data.waitlistToken) {
          localStorage.setItem('heir_waitlist_token', data.waitlistToken);
        }
        
        setWaitlist(data.waitlist);
        setIsSignedIn(true);

        // Navigate to referral dashboard
        const identifier = data.waitlist?.username || data.waitlist?.referralCode;
        const needsUsername = data.needsUsername === true;
        const queryParam = needsUsername ? '?setup=username' : '';

        console.warn('X OAuth callback - navigating to profile:', { identifier, waitlist: data.waitlist, needsUsername });
        if (identifier) {
          // Clean the URL first, then navigate
          window.history.replaceState({}, '', window.location.pathname);
          setTimeout(() => navigate(`/inv/${identifier}${queryParam}`), 100);
        }
      })
      .catch((err) => {
        console.error('X OAuth callback error:', err);
        setError(err.message || 'X authentication failed. Please try again.');
        // Clean the URL on error
        window.history.replaceState({}, '', window.location.pathname);
      })
      .finally(() => {
        setConnectingTwitter(false);
      });
    }
  }, [searchParams, navigate]);

  // Check for existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('heir_waitlist_token');
    if (token) {
      fetch(`${API.URL}/api/waitlist/me`, {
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
          localStorage.removeItem('heir_waitlist_token');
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
      background: 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(207, 181, 59, 0.18), transparent)'
    },
    header: {
      position: 'relative',
      zIndex: 10,
      padding: isCompact ? '1rem' : '1.25rem 1.5rem',
      borderBottom: '1px solid var(--color-border)',
      background: 'var(--color-bg-secondary)',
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
      fontWeight: 600,
      color: 'var(--color-text)'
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
      background: 'rgba(207,181,59,0.12)',
      border: '1px solid rgba(207,181,59,0.3)',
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
      background: theme === 'dark' ? 'linear-gradient(180deg, #1f1f1f 0%, #0f0f0f 100%)' : 'linear-gradient(180deg, #e5e7eb 0%, #d1d5db 100%)',
      borderRadius: '36px',
      padding: '10px',
      boxShadow: theme === 'dark' ? '0 30px 80px rgba(0,0,0,0.6)' : '0 30px 80px rgba(0,0,0,0.2)',
      border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
      position: 'relative'
    },
    phoneScreen: {
      width: '100%',
      height: '100%',
      borderRadius: '30px',
      background: theme === 'dark' ? 'linear-gradient(180deg, #111 0%, #000 100%)' : 'linear-gradient(180deg, #f8f9fa 0%, #e9ecef 100%)',
      position: 'relative',
      overflow: 'hidden',
      padding: '1.5rem'
    },
    phoneNotch: {
      position: 'absolute',
      top: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '120px',
      height: '24px',
      background: theme === 'dark' ? '#000' : '#fff',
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
      marginBottom: '0.8rem',
      color: 'var(--color-text)',
      fontWeight: '600'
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
      background: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
      border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
      borderRadius: '18px',
      padding: '1.5rem'
    },
    rewardBlock: {
      background: theme === 'dark' 
        ? 'linear-gradient(135deg, rgba(207,181,59,0.15), rgba(255,255,255,0.02))'
        : 'linear-gradient(135deg, rgba(154,124,21,0.15), rgba(0,0,0,0.02))',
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
      background: theme === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)',
      border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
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
      color: 'var(--color-text-subtle)',
      fontSize: '0.85rem'
    },
    modalBackdrop: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      zIndex: 200
    },
    modal: {
      width: '100%',
      maxWidth: '420px',
      background: 'var(--color-bg-secondary)',
      border: '1px solid var(--color-border)',
      borderRadius: '24px',
      padding: '2rem'
    },
    inputWrap: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '14px',
      padding: '0.7rem 0.9rem'
    },
    input: {
      flex: 1,
      background: 'transparent',
      border: 'none',
      outline: 'none',
      color: 'var(--color-text)',
      fontSize: '1rem'
    }
  }), [isCompact, isMobile, isSmall, isTablet]);


  // Handle sign-in via Logto SDK
  // Uses SDK's signIn which handles PKCE, state, and all OAuth complexity
  const handleLogtoSignIn = async () => {
    if (signingIn || !logtoSignInFn) return;
    setSigningIn(true);
    setError('');
    
    try {
      // Use the signIn function provided by LogtoAuthHandler
      const redirectUri = `${window.location.origin}/callback`;
      await logtoSignInFn(redirectUri);
      // Page will redirect - no further code runs
    } catch (err) {
      console.error('Sign-in failed:', err);
      setError(err.message || 'Sign-in failed. Please try again.');
      setSigningIn(false);
    }
  };

  const handleScrollToJoin = () => {
    const target = document.getElementById('early-access-cta');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };


  const handleTwitterLogin = () => {
    setConnectingTwitter(true);
    setError('');

    // Redirect to Twitter OAuth
    const twitterAuthUrl = `${API.URL}/api/auth/twitter`;
    window.location.href = twitterAuthUrl;
  };

  const handleSignOut = () => {
    localStorage.removeItem('heir_waitlist_token');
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
        <LogtoAuthHandler 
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
          <nav style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <a 
              href="/news" 
              style={{ 
                color: 'var(--color-text)', 
                textDecoration: 'none', 
                fontSize: '0.95rem',
                fontWeight: 500,
                transition: 'color 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.color = '#cfb53b'}
              onMouseLeave={(e) => e.target.style.color = 'var(--color-text)'}
            >
              News
            </a>
            <ThemeToggle compact={true} />
            {isSignedIn ? (
              <button
                onClick={() => {
                  const identifier = waitlist?.username || waitlist?.referralCode;
                  if (identifier) {
                    navigate(`/inv/${identifier}`);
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
                Get Early Access
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section id="early-access-cta" style={{ ...styles.hero, ...styles.heroInner }}>
            {/* Left: Content */}
            <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.6 }}>
              <div style={styles.badge}>
                <Smartphone size={16} />
                Early Access Now Open
              </div>

              <h1 style={styles.title}>
                Own Your{' '}
                <span 
                  style={{
                    ...styles.titleAccent,
                    display: 'inline-block',
                    minWidth: '280px',
                    textAlign: 'left',
                    position: 'relative'
                  }}
                >
                  <span
                    key={currentWordIndex}
                    style={{
                      display: 'inline-block',
                      animation: 'fadeInUp 0.6s ease-in-out'
                    }}
                  >
                    {rotatingWords[currentWordIndex]}
                  </span>
                </span>
                <br />
                Forever
              </h1>

              <p style={styles.subtitle}>
                Intelligent Inheritance Planning. 
                Onchain Estates, Agentic Memoirs, and Autonomous Assets.
              </p>

              <div style={styles.trustRow}>
                <div style={styles.trustItem}>
                  <CheckCircle size={16} color="#22c55e" />
                  <span>100% free to join</span>
                </div>
                <div style={styles.trustItem}>
                  <CheckCircle size={16} color="#22c55e" />
                  <span>Earn referral rewards</span>
                </div>
              </div>

              <button
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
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
                Learn More
                <ArrowRight size={16} style={{ transform: 'rotate(90deg)' }} />
              </button>
            </motion.div>

            {/* Right: Join Early Access CTA */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              style={{ 
                display: 'flex', 
                justifyContent: isTablet ? 'center' : 'flex-end',
                alignItems: 'center' 
              }}
            >
              <div style={{
                background: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                borderRadius: '24px',
                padding: isCompact ? '2rem' : '3rem',
                maxWidth: '400px',
                width: '100%',
                textAlign: 'center'
              }}>
                <div className="auth-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', width: '100%' }}>
                  {/* Squad Join Context Banner */}
                  {squadContext && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 16px',
                      background: 'rgba(207, 181, 59, 0.15)',
                      border: '1px solid rgba(207, 181, 59, 0.3)',
                      borderRadius: '12px',
                      width: '100%'
                    }}>
                      <span style={{ fontSize: '1.5rem' }}>{squadContext.avatar || '🏆'}</span>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, color: '#cfb53b', fontWeight: 600, fontSize: '0.9rem' }}>
                          Join {squadContext.name}
                        </p>
                        <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                          Sign up to join this squad!
                        </p>
                      </div>
                      <Users size={18} color="var(--color-text-subtle)" />
                    </div>
                  )}

                  <div style={{ marginBottom: '1rem' }}>
                    <h3 style={{ 
                      fontSize: '1.5rem', 
                      fontWeight: 600, 
                      marginBottom: '0.5rem', 
                      color: 'var(--color-text)' 
                    }}>
                      Join the Waitlist
                    </h3>
                    <p style={{ 
                      color: 'var(--color-text-muted)', 
                      fontSize: '0.9rem', 
                      margin: 0 
                    }}>
                      Get early access to intelligent inheritance planning
                    </p>
                  </div>

                  {/* Single Sign-In Button - redirects to Logto auth page */}
                  <button
                    onClick={handleLogtoSignIn}
                    disabled={!isLogtoReady || signingIn}
                    className="auth-button-primary"
                    style={{ width: '100%' }}
                  >
                    {signingIn ? (
                      <>
                        <span className="auth-button-spinner" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        <Sparkles size={20} />
                        Join Early Access
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                  
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-subtle)', textAlign: 'center', margin: 0 }}>
                    Sign in with Apple, Google, or Email
                  </p>

                  {error && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={error.includes('sent') ? 'auth-success' : 'auth-error'}>
                      {error}
                    </motion.p>
                  )}
                </div>
              </div>
            </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" style={{ ...styles.section, background: 'var(--color-bg-secondary)' }}>
        <div style={styles.sectionInner}>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <h2 style={styles.sectionTitle}>Everything You Need</h2>
            <p style={styles.sectionSubtitle}>
              Built for the modern era of digital wealth. Secure, compliant, and beautifully designed.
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
                <h3 style={{ fontSize: '1.05rem', marginBottom: '0.5rem', color: 'var(--color-text)', fontWeight: '600' }}>{feature.title}</h3>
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
                Invite Friends, Earn Rewards
              </h2>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: 1.6 }}>
              Earn <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>100 points</span> for each friend who joins the waitlist.
              Climb the leaderboard and unlock exclusive perks.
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
                    <Sparkles size={20} />
                    Join Early Access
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
