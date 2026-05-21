import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLogto } from '@logto/react';
import { 
  Copy, 
  Medal, 
  Users, 
  ArrowRight, 
  Trophy,
  Zap,
  Gift,
  CheckCircle,
  Share2,
  Sparkles,
  Clock,
  Lock
} from 'lucide-react';
import { API } from '../config';
import { AuthFeatureFlags } from '../config/authFeatureFlags';
import PremiumUsernamePayment from '../components/PremiumUsernamePayment';
import RewardClaimButton from '../components/RewardClaimButton';
import RewardClaimModal from '../components/RewardClaimModal';
import DailyCheckIn from '../components/DailyCheckIn';
import SquadDashboard from '../components/SquadDashboard';
import DefaiMigrationTab from '../components/DefaiMigrationTab';
import ThemeToggle from '../components/ThemeToggle';

/**
 * LogtoAuthState - Child component that uses useLogto()
 * Only rendered when Logto is configured
 */
function LogtoAuthState({ onAuthStateChange }) {
  const { isAuthenticated } = useLogto();
  
  useEffect(() => {
    onAuthStateChange(isAuthenticated);
  }, [isAuthenticated, onAuthStateChange]);
  
  return null;
}

const standardRewardTiers = [
  { points: 100, label: 'Priority TestFlight access', icon: Zap, color: '#fbbf24' },
  { points: 500, label: '1 month Premium free', icon: Gift, color: '#22c55e' },
  { points: 1000, label: 'Lifetime early adopter badge', icon: Trophy, color: '#ec4899' }
];

const vipRewardTiers = [
  { points: 100, label: 'VIP access priority', icon: Zap, color: '#fbbf24' },
  { points: 500, label: 'Concierge onboarding session', icon: Gift, color: '#22c55e' },
  { points: 1000, label: 'Founding VIP badge', icon: Trophy, color: '#ec4899' }
];

export default function ReferralDashboard() {
  // Add spin animation CSS
  React.useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(styleElement);
    
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  const { identifier } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isLogtoConfigured = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  const isVip = location.pathname.startsWith('/vip-inv');

  // Check if we should auto-show the username form (for new users after signup)
  const searchParams = new URLSearchParams(location.search);
  const shouldSetupUsername = searchParams.get('setup') === 'username';

  // Logto auth state - only populated when Logto is configured
  const [logtoAuthenticated, setLogtoAuthenticated] = useState(false);
  const handleLogtoAuthChange = useCallback((isAuth) => {
    setLogtoAuthenticated(isAuth);
  }, []);
  const [entry, setEntry] = useState(null);
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);

  // Authentication and ownership states
  const [currentUser, setCurrentUser] = useState(null);
  const [isProfileOwner, setIsProfileOwner] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Username customization state - auto-show if setup=username query param
  const [showUsernameForm, setShowUsernameForm] = useState(shouldSetupUsername);
  const [customUsername, setCustomUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState('');
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [submittingUsername, setSubmittingUsername] = useState(false);

  // Premium username state
  const [premiumInfo, setPremiumInfo] = useState(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestReason, setRequestReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [showPaymentFlow, setShowPaymentFlow] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState(null);

  // Engagement rewards state
  const [rewardsData, setRewardsData] = useState(null);

  // Squad join notification
  const [squadJoinNotification, setSquadJoinNotification] = useState(null);

  // Leaderboard tab state
  const [leaderboardTab, setLeaderboardTab] = useState('points');

  // Reward claim modal state
  const [showClaimModal, setShowClaimModal] = useState(false);

  // Resolve the correct auth token based on VIP vs regular path
  const getAuthToken = useCallback(() => {
    if (isVip) {
      return localStorage.getItem('heir_vip_waitlist_token') || localStorage.getItem('heir_waitlist_token');
    }
    return localStorage.getItem('heir_waitlist_token');
  }, [isVip]);

  // The referral link should point to /early with ref param
  // Use referralCode if available (works for both approved users with usernames and pending users with random codes)
  const referralLink = useMemo(() => {
    const basePath = isVip ? '/early-vip' : '/early';
    const refCode = entry?.referralCode || entry?.username || identifier;
    return `${window.location.origin}${basePath}?ref=${refCode}`;
  }, [isVip, identifier, entry]);

  // Determine display name: show approved username or pending info
  const displayName = useMemo(() => {
    if (entry?.username) return `@${entry.username}`;
    if (entry?.requestedUsername && entry?.usernameStatus === 'pending') {
      return `@${entry.requestedUsername}`;
    }
    return `#${entry?.referralCode || identifier}`;
  }, [entry, identifier]);

  const isPending = entry && !entry.username && entry.usernameStatus === 'pending';

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Check authentication and profile ownership
  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
        const authToken = isVip 
          ? (localStorage.getItem('heir_vip_waitlist_token') || localStorage.getItem('heir_waitlist_token'))
          : localStorage.getItem('heir_waitlist_token');
        
        if (!authToken) {
          setIsProfileOwner(false);
          setCheckingAuth(false);
          return;
        }

        const response = await fetch(`${API.URL}${basePath}/me`, {
          headers: {
            'Authorization': `Bearer ${authToken}`
          },
          credentials: 'include'
        });

        if (response.ok) {
          const data = await response.json();
          setCurrentUser(data.entry);
          
          // Check if current user is viewing their own profile
          const userIdentifier = data.entry.username || data.entry.referralCode;
          setIsProfileOwner(userIdentifier === identifier);
        } else {
          // Invalid token or not authenticated
          setIsProfileOwner(false);
        }
      } catch (err) {
        console.log('Authentication check failed:', err);
        setIsProfileOwner(false);
      } finally {
        setCheckingAuth(false);
      }
    };

    checkAuthentication();
  }, [identifier, isVip]);

  // Auto-show username form and clear query param for new users
  useEffect(() => {
    if (shouldSetupUsername && isProfileOwner && entry && !entry.username && !checkingAuth && !loading) {
      // Clear the query parameter from URL without triggering a re-render
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);

      // Scroll to the username form section
      setTimeout(() => {
        const formSection = document.getElementById('username-setup-section');
        if (formSection) {
          formSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }, [shouldSetupUsername, isProfileOwner, entry, checkingAuth, loading]);

  // Handle post-auth squad join intent
  useEffect(() => {
    const handleSquadJoinIntent = async () => {
      const squadCode = sessionStorage.getItem('heir_squad_join_intent');
      if (!squadCode || !isProfileOwner || checkingAuth) return;

      const token = localStorage.getItem('heir_waitlist_token');
      if (!token) return;

      // Clear intent immediately to prevent re-processing
      sessionStorage.removeItem('heir_squad_join_intent');

      try {
        const res = await fetch(`${API.URL}/api/rewards/squads/join-by-code`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ inviteCode: squadCode })
        });

        const data = await res.json();

        if (res.ok) {
          setSquadJoinNotification({
            type: 'success',
            message: data.message,
            bonusPoints: data.bonusPoints,
            squadName: data.squad?.name
          });
          // Refresh rewards data to update squad info
          const rewardsRes = await fetch(`${API.URL}/api/rewards/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (rewardsRes.ok) {
            const rewards = await rewardsRes.json();
            setRewardsData(rewards);
          }
        } else if (data.error === 'already_member') {
          setSquadJoinNotification({
            type: 'info',
            message: "You're already a member of this squad!"
          });
        } else {
          setSquadJoinNotification({
            type: 'error',
            message: data.message || 'Failed to join squad'
          });
        }

        // Clear notification after 5 seconds
        setTimeout(() => setSquadJoinNotification(null), 5000);
      } catch (err) {
        console.error('Squad join failed:', err);
      }
    };

    handleSquadJoinIntent();
  }, [isProfileOwner, checkingAuth]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    const loadData = async () => {
      try {
        const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
        const token = localStorage.getItem('heir_waitlist_token');
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        
        const [entryRes, leaderRes] = await Promise.all([
          fetch(`${API.URL}${basePath}/public/${identifier}`, { headers }),
          fetch(`${API.URL}${basePath}/leaderboard`)
        ]);
        const entryData = await entryRes.json();
        const leaderData = await leaderRes.json();

        if (!entryRes.ok) {
          throw new Error(entryData.error || 'Referral not found');
        }

        if (isMounted) {
          setEntry(entryData.entry);
          setLeaders(leaderData.leaders || []);

          // Fetch rewards data if user is authenticated
          if (token) {
            try {
              const rewardsRes = await fetch(`${API.URL}/api/rewards/me`, { headers });
              if (rewardsRes.ok) {
                const rewards = await rewardsRes.json();
                setRewardsData(rewards);
              }
            } catch (rewardsErr) {
              console.log('Rewards fetch optional:', rewardsErr);
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load referral info');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => { isMounted = false; };
  }, [identifier]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = referralLink;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    const inviteText = isVip
      ? 'Join me on the HEIR VIP mobile waitlist for iOS + Android!'
      : 'Join me on the HEIR early access waitlist for iOS + Android!';
    if (navigator.share) {
      try {
        await navigator.share({
          title: isVip ? 'Join HEIR VIP Early Access' : 'Join HEIR Early Access',
          text: inviteText,
          url: referralLink
        });
      } catch {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  // Sign out handled by global AuthStatusBar

  // Username checking and submission
  const checkUsernameAvailability = async (username) => {
    if (!username || username.length < 3) {
      setUsernameStatus('');
      setPremiumInfo(null);
      return;
    }

    setCheckingUsername(true);
    try {
      const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
      const response = await fetch(`${API.URL}${basePath}/check-username`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username })
      });

      const data = await response.json();

      if (data.available && data.isPremium) {
        // Premium username - show category and price
        setPremiumInfo({
          category: data.premiumCategory,
          price: data.price,
          priceDisplay: data.priceDisplay
        });
        setUsernameStatus('premium');
      } else if (data.available) {
        // Regular available username
        setPremiumInfo(null);
        setUsernameStatus('available');
      } else {
        // Not available
        setPremiumInfo(null);
        setUsernameStatus(data.message || 'taken');
      }
    } catch (err) {
      setUsernameStatus('Error checking username');
      setPremiumInfo(null);
    } finally {
      setCheckingUsername(false);
    }
  };

  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    if (!customUsername || usernameStatus !== 'available') return;

    setSubmittingUsername(true);
    setError('');

    try {
      const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
      const response = await fetch(`${API.URL}${basePath}/claim-username`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: customUsername })
      });

      const data = await response.json();
      
      if (data.success) {
        // Update entry and navigate to new username URL
        setEntry({ ...entry, username: customUsername });
        setShowUsernameForm(false);
        navigate(`${isVip ? '/vip-inv' : '/inv'}/${customUsername}`, { replace: true });
      } else {
        setError(data.error || 'Failed to claim username');
      }
    } catch (err) {
      setError('Failed to claim username. Please try again.');
    } finally {
      setSubmittingUsername(false);
    }
  };

  // Handle premium username request (free, requires admin approval)
  const handleRequestPremiumUsername = async () => {
    if (!customUsername || !requestReason.trim()) {
      setError('Please provide a reason for your request');
      return;
    }

    setSubmittingRequest(true);
    setError('');

    try {
      const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
      const authToken = getAuthToken();
      const response = await fetch(`${API.URL}${basePath}/username-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        credentials: 'include',
        body: JSON.stringify({
          requestedUsername: customUsername,
          reason: requestReason.trim()
        })
      });

      const data = await response.json();

      if (data.success) {
        // Update entry with pending request info
        setEntry({
          ...entry,
          requestedUsername: customUsername,
          usernameStatus: 'pending'
        });
        setShowUsernameForm(false);
        setShowRequestForm(false);
        setRequestReason('');
        setPremiumInfo(null);
      } else {
        setError(data.error || 'Failed to submit request');
      }
    } catch (err) {
      setError('Failed to submit request. Please try again.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Handle premium username payment
  const handlePayForPremiumUsername = async () => {
    if (!customUsername || !premiumInfo) return;

    setPaymentProcessing(true);
    setError('');

    try {
      const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
      const authToken = getAuthToken();

      // Create payment intent
      const intentResponse = await fetch(`${API.URL}${basePath}/premium-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        credentials: 'include',
        body: JSON.stringify({ username: customUsername })
      });

      const intentData = await intentResponse.json();

      if (!intentData.success) {
        setError(intentData.error || 'Failed to create payment');
        setPaymentProcessing(false);
        return;
      }

      // Store the client secret and show payment modal
      setPaymentClientSecret(intentData.clientSecret);
      setShowPaymentFlow(true);

    } catch (err) {
      setError('Failed to start payment. Please try again.');
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Handle successful payment completion
  const handlePaymentSuccess = async (paymentIntentId) => {
    setPaymentProcessing(true);
    setError('');

    try {
      const basePath = isVip ? '/api/vip-waitlist' : '/api/waitlist';
      const authToken = getAuthToken();

      const response = await fetch(`${API.URL}${basePath}/claim-username`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        credentials: 'include',
        body: JSON.stringify({
          username: customUsername,
          paymentIntentId
        })
      });

      const data = await response.json();

      if (data.success) {
        setEntry({ ...entry, username: customUsername, isPremium: true });
        setShowUsernameForm(false);
        setShowPaymentFlow(false);
        setPremiumInfo(null);
        navigate(`${isVip ? '/vip-inv' : '/inv'}/${customUsername}`, { replace: true });
      } else {
        setError(data.error || 'Failed to claim username after payment');
      }
    } catch (err) {
      setError('Failed to complete username claim. Please contact support.');
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Reward claim handlers
  const handleClaimSuccess = async (claimResult) => {
    // Refresh user data to reflect new subscription status
    await fetchEntry();
    setShowClaimModal(false);
    
    // Show success notification or toast
    setSquadJoinNotification({
      type: 'success',
      message: 'Premium subscription activated successfully!',
      duration: 5000
    });
  };

  const handleClaimError = (error) => {
    console.error('Claim error:', error);
    setShowClaimModal(false);
    
    // Show error notification
    setSquadJoinNotification({
      type: 'error', 
      message: error.message || 'Failed to claim premium. Please try again.',
      duration: 5000
    });
  };

  // Check username availability when it changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (customUsername && customUsername.length >= 3) {
        checkUsernameAvailability(customUsername);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [customUsername]);

  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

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
      background: 'radial-gradient(ellipse 80% 50% at 50% -20%, var(--color-accent-bg), transparent)'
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
      maxWidth: '980px',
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
    main: {
      position: 'relative',
      zIndex: 10,
      maxWidth: '980px',
      margin: '0 auto',
      padding: isMobile ? '2.5rem 1.5rem 4rem' : '3.5rem 2rem 4rem'
    },
    heroBadge: {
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
    heroTitle: {
      fontFamily: 'var(--font-serif)',
      fontSize: isCompact ? '2rem' : '2.8rem',
      margin: '1rem 0 0.6rem'
    },
    heroSubtitle: {
      color: 'var(--color-text-muted)',
      fontSize: '1rem',
      maxWidth: '560px',
      margin: '0 auto',
      lineHeight: 1.6
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
      gap: '1rem',
      marginBottom: '2rem'
    },
    card: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '18px',
      padding: '1.5rem'
    },
    cardCenter: {
      textAlign: 'center'
    },
    sectionTitle: {
      fontSize: '1.2rem',
      fontWeight: 600,
      marginBottom: '1rem'
    },
    linkCard: {
      background: 'linear-gradient(135deg, var(--color-accent-bg), var(--color-surface))',
      border: '1px solid var(--color-accent-border)',
      borderRadius: '20px',
      padding: '1.5rem',
      marginBottom: '2rem'
    },
    linkBox: {
      flex: 1,
      padding: '0.75rem 1rem',
      borderRadius: '12px',
      background: 'var(--color-surface-strong)',
      border: '1px solid var(--color-border)',
      color: 'var(--color-text-muted)',
      fontSize: '0.9rem',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    },
    buttonPrimary: {
      background: 'var(--color-accent)',
      color: 'var(--color-text-on-accent)',
      border: 'none',
      borderRadius: '12px',
      padding: '0.75rem 1.1rem',
      fontWeight: 600,
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    buttonGhost: {
      background: 'var(--color-surface)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.75rem 1.1rem',
      fontWeight: 600,
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    rewardsGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
      gap: '1rem',
      marginBottom: '2rem'
    },
    leaderboard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '18px',
      overflow: 'hidden'
    },
    leaderboardTabs: {
      display: 'flex',
      gap: '0.5rem',
      marginBottom: '1rem',
      background: 'var(--color-surface)',
      padding: '0.25rem',
      borderRadius: '10px'
    },
    leaderboardTab: {
      flex: 1,
      padding: '0.65rem 1rem',
      background: 'transparent',
      border: 'none',
      borderRadius: '8px',
      color: 'var(--color-text-muted)',
      fontSize: '0.85rem',
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    leaderboardTabActive: {
      background: 'var(--color-accent-bg)',
      color: 'var(--color-accent)'
    },
    footer: {
      borderTop: '1px solid var(--color-border)',
      padding: '2rem',
      marginTop: '3rem'
    },
    footerInner: {
      maxWidth: '980px',
      margin: '0 auto',
      display: 'flex',
      flexDirection: isMobile ? 'column' : 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      color: 'var(--color-text-subtle)',
      fontSize: '0.85rem'
    }
  }), [isCompact, isMobile]);

  if (loading || checkingAuth) {
    return (
      <div style={{ ...styles.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '22px',
            height: '22px',
            borderRadius: '999px',
            border: '2px solid var(--color-accent)',
            borderTopColor: 'transparent'
          }} />
          <span style={{ color: 'var(--color-text-muted)' }}>Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ ...styles.page, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>User not found</h1>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>{error}</p>
          <Link to={isVip ? '/early-vip' : '/early'} style={{ ...styles.buttonPrimary, textDecoration: 'none' }}>
            {isVip ? 'Join VIP Access' : 'Join the Waitlist'} <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  const rank = leaders.findIndex((leader) => leader.username === entry?.username) + 1;

  return (
    <div style={styles.page}>
      {/* Logto auth state handler - only when Logto is configured */}
      {isLogtoConfigured && <LogtoAuthState onAuthStateChange={handleLogtoAuthChange} />}
      
      {/* Gradient background */}
      <div style={styles.gradient} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <Link to="/" style={styles.brand}>
            <img src="/assets/logo-geometric.png" alt="HEIR" style={{ width: '36px', height: '36px' }} />
            <span style={{ fontSize: '1.1rem', letterSpacing: '0.3em', fontWeight: 600 }}>HEIR</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Theme Toggle - visible on desktop only */}
            <div style={{ display: viewportWidth > 768 ? 'block' : 'none' }}>
              <ThemeToggle compact />
            </div>
            {/* Sign out handled by global AuthStatusBar */}
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Squad Join Notification */}
        {squadJoinNotification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{
              padding: '12px 20px',
              borderRadius: '12px',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              ...(squadJoinNotification.type === 'success' ? {
                background: 'rgba(34, 197, 94, 0.15)',
                border: '1px solid rgba(34, 197, 94, 0.3)'
              } : squadJoinNotification.type === 'error' ? {
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)'
              } : {
                background: 'rgba(207, 181, 59, 0.15)',
                border: '1px solid rgba(207, 181, 59, 0.3)'
              })
            }}
          >
            <CheckCircle
              size={20}
              color={squadJoinNotification.type === 'success' ? '#22c55e' : squadJoinNotification.type === 'error' ? '#ef4444' : '#cfb53b'}
            />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, color: 'var(--color-text)', fontWeight: 500 }}>
                {squadJoinNotification.message}
              </p>
              {squadJoinNotification.bonusPoints && (
                <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  +{squadJoinNotification.bonusPoints} bonus points earned!
                </p>
              )}
            </div>
            <button
              onClick={() => setSquadJoinNotification(null)}
              style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', padding: '4px' }}
            >
              ×
            </button>
          </motion.div>
        )}

        {/* Hero */}
        {isProfileOwner ? (
          /* Owner Hero - Dashboard View */
          <motion.div initial="hidden" animate="visible" variants={fadeUp} style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={styles.heroBadge}>
              <Sparkles size={16} />
              {isVip ? 'VIP Referral Dashboard' : 'Referral Dashboard'}
            </div>
            <h1 style={styles.heroTitle}>{displayName}</h1>
            {isPending && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: '999px',
                background: 'rgba(251,191,36,0.15)',
                border: '1px solid rgba(251,191,36,0.3)',
                color: '#fbbf24',
                fontSize: '0.85rem',
                fontWeight: 500,
                marginBottom: '0.75rem'
              }}>
                <Clock size={14} />
                Username pending approval
              </div>
            )}
            <p style={styles.heroSubtitle}>
              Share your link to earn points and unlock exclusive rewards.
            </p>
          </motion.div>
        ) : (
          /* Visitor Hero - Join CTA */
          <motion.div initial="hidden" animate="visible" variants={fadeUp} style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={styles.heroBadge}>
              <Users size={16} />
              {entry?.username ? `@${entry.username}'s Profile` : `${isVip ? 'VIP' : 'Early Access'} Referral`}
            </div>
            <h1 style={styles.heroTitle}>{displayName}</h1>
            {!entry?.statsHidden && (
              <p style={{ ...styles.heroSubtitle, marginBottom: '2rem' }}>
                {entry?.username ? `${entry.username} has` : 'This person has'} earned <strong style={{ color: 'var(--color-accent)' }}>{entry?.points || 0} points</strong> by referring friends to HEIR.
              </p>
            )}
            {/* Only show Join button if viewer is not authenticated */}
            {!currentUser ? (
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1rem', justifyContent: 'center', alignItems: 'center' }}>
                <Link 
                  to={`${isVip ? '/early-vip' : '/early'}?ref=${entry?.username || entry?.referralCode || identifier}`} 
                  style={{ 
                    ...styles.buttonPrimary, 
                    textDecoration: 'none', 
                    padding: '1rem 2rem',
                    fontSize: '1.1rem',
                    borderRadius: '16px'
                  }}
                >
                  <Gift size={20} />
                  {isVip ? 'Join VIP Waitlist' : 'Join Early Access'}
                </Link>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                  <strong style={{ color: 'var(--color-accent)' }}>Get 100 points</strong> when you join with this link
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.95rem', color: 'var(--color-text-muted)' }}>
                You're viewing {entry?.username ? `@${entry.username}'s` : 'this user\'s'} referral profile
              </div>
            )}
          </motion.div>
        )}

        {/* Username Customization - Only show to profile owner if user doesn't have a custom username yet */}
        {isProfileOwner && entry && !entry.username && !entry.requestedUsername && (
          <motion.div id="username-setup-section" initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.1 }} style={{ marginBottom: '2rem' }}>
            <div style={styles.card}>
              {!showUsernameForm ? (
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--color-text)' }}>
                    Customize Your Referral Link
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                    You currently have a random referral code. Upgrade to a custom username to make your link more memorable and professional.
                  </p>
                  <button 
                    onClick={() => setShowUsernameForm(true)} 
                    style={{
                      ...styles.buttonPrimary,
                      padding: '0.75rem 1.5rem',
                      fontSize: '0.9rem'
                    }}
                  >
                    <Sparkles size={16} />
                    Change Referral Name
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--color-text)' }}>
                      Choose Your Username
                    </h3>
                    <div style={{
                      padding: '0.75rem 1rem',
                      background: 'rgba(251,191,36,0.15)',
                      border: '1px solid rgba(251,191,36,0.3)',
                      borderRadius: '8px',
                      color: '#fbbf24',
                      fontSize: '0.85rem',
                      marginBottom: '1rem'
                    }}>
                      ⚠️ This can only be done once. Choose carefully!
                    </div>
                  </div>
                  
                  <form onSubmit={handleUsernameSubmit}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.9rem', 
                        fontWeight: 500, 
                        marginBottom: '0.5rem',
                        color: 'var(--color-text)'
                      }}>
                        Username (3+ characters, letters/numbers/hyphens only)
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          value={customUsername}
                          onChange={(e) => {
                            const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                            setCustomUsername(value);
                          }}
                          placeholder="enter-your-username"
                          disabled={submittingUsername}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            paddingLeft: '2.5rem',
                            background: 'var(--color-surface)',
                            border: '1px solid var(--color-border)',
                            borderRadius: '8px',
                            color: 'var(--color-text)',
                            fontSize: '0.9rem',
                            outline: 'none',
                            transition: 'all 0.2s ease',
                            ...(usernameStatus === 'available' && { borderColor: '#22c55e' }),
                            ...(usernameStatus === 'premium' && { borderColor: '#cfb53b' }),
                            ...(usernameStatus !== 'available' && usernameStatus !== 'premium' && usernameStatus && { borderColor: '#ef4444' })
                          }}
                        />
                        <span style={{
                          position: 'absolute',
                          left: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--color-text-muted)',
                          fontSize: '0.9rem',
                          pointerEvents: 'none'
                        }}>
                          @
                        </span>
                      </div>
                      
                      {/* Username Status */}
                      {customUsername.length >= 3 && (
                        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
                          {checkingUsername ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <div style={{
                                width: '12px',
                                height: '12px',
                                border: '2px solid var(--color-border)',
                                borderTop: '2px solid var(--color-text)',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite'
                              }} />
                              <span style={{ color: 'var(--color-text-muted)' }}>Checking availability...</span>
                            </div>
                          ) : usernameStatus === 'available' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <CheckCircle size={12} color="#22c55e" />
                              <span style={{ color: '#22c55e' }}>Username available!</span>
                            </div>
                          ) : usernameStatus === 'premium' && premiumInfo ? (
                            /* Premium Username Card */
                            <div style={{
                              marginTop: '1rem',
                              padding: '1rem',
                              background: 'linear-gradient(135deg, rgba(207,181,59,0.15) 0%, rgba(207,181,59,0.05) 100%)',
                              border: '1px solid rgba(207,181,59,0.4)',
                              borderRadius: '12px'
                            }}>
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                marginBottom: '0.75rem'
                              }}>
                                <Sparkles size={16} color="#cfb53b" />
                                <span style={{
                                  color: '#cfb53b',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  fontSize: '0.75rem',
                                  letterSpacing: '0.5px'
                                }}>
                                  Premium {premiumInfo.category} username
                                </span>
                              </div>
                              <div style={{
                                fontSize: '1.5rem',
                                fontWeight: 700,
                                color: 'var(--color-text)',
                                marginBottom: '0.75rem'
                              }}>
                                {premiumInfo.priceDisplay}
                              </div>
                              <p style={{
                                color: 'var(--color-text-muted)',
                                fontSize: '0.8rem',
                                marginBottom: '1rem',
                                lineHeight: 1.5
                              }}>
                                Short usernames are premium and require payment or admin approval.
                              </p>

                              {!showRequestForm ? (
                                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => setShowRequestForm(true)}
                                    style={{
                                      ...styles.buttonGhost,
                                      padding: '0.6rem 1rem',
                                      fontSize: '0.85rem',
                                      flex: 1,
                                      minWidth: '120px'
                                    }}
                                  >
                                    Request (Free)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handlePayForPremiumUsername}
                                    disabled={paymentProcessing}
                                    style={{
                                      ...styles.buttonPrimary,
                                      padding: '0.6rem 1rem',
                                      fontSize: '0.85rem',
                                      flex: 1,
                                      minWidth: '120px'
                                    }}
                                  >
                                    {paymentProcessing ? 'Processing...' : `Pay ${premiumInfo.priceDisplay}`}
                                  </button>
                                </div>
                              ) : (
                                /* Request Form */
                                <div>
                                  <label style={{
                                    display: 'block',
                                    fontSize: '0.8rem',
                                    fontWeight: 500,
                                    marginBottom: '0.4rem',
                                    color: 'var(--color-text)'
                                  }}>
                                    Why do you want this username? (Required)
                                  </label>
                                  <textarea
                                    value={requestReason}
                                    onChange={(e) => setRequestReason(e.target.value)}
                                    placeholder="Explain why you should have this premium username..."
                                    rows={3}
                                    style={{
                                      width: '100%',
                                      padding: '0.6rem',
                                      background: 'var(--color-surface)',
                                      border: '1px solid var(--color-border)',
                                      borderRadius: '8px',
                                      color: 'var(--color-text)',
                                      fontSize: '0.85rem',
                                      resize: 'vertical',
                                      marginBottom: '0.75rem'
                                    }}
                                  />
                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setShowRequestForm(false);
                                        setRequestReason('');
                                      }}
                                      style={{
                                        ...styles.buttonGhost,
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.8rem'
                                      }}
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleRequestPremiumUsername}
                                      disabled={!requestReason.trim() || submittingRequest}
                                      style={{
                                        ...styles.buttonPrimary,
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.8rem',
                                        opacity: (!requestReason.trim() || submittingRequest) ? 0.5 : 1
                                      }}
                                    >
                                      {submittingRequest ? 'Submitting...' : 'Submit Request'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : usernameStatus && usernameStatus !== 'available' && usernameStatus !== 'premium' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <div style={{ width: '12px', height: '12px', background: '#ef4444', borderRadius: '50%' }} />
                              <span style={{ color: '#ef4444' }}>{usernameStatus}</span>
                            </div>
                          ) : null}
                        </div>
                      )}
                      
                      {customUsername.length > 0 && customUsername.length < 3 && (
                        <div style={{ 
                          marginTop: '0.5rem', 
                          fontSize: '0.8rem', 
                          color: 'var(--color-text-muted)' 
                        }}>
                          Username must be at least 3 characters
                        </div>
                      )}
                    </div>
                    
                    {/* Only show Cancel/Claim buttons for non-premium usernames */}
                    {usernameStatus !== 'premium' && (
                      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setShowUsernameForm(false);
                            setCustomUsername('');
                            setUsernameStatus('');
                            setPremiumInfo(null);
                            setShowRequestForm(false);
                            setRequestReason('');
                          }}
                          disabled={submittingUsername}
                          style={{
                            ...styles.buttonGhost,
                            padding: '0.75rem 1.25rem',
                            fontSize: '0.9rem'
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!customUsername || usernameStatus !== 'available' || submittingUsername}
                          style={{
                            ...styles.buttonPrimary,
                            padding: '0.75rem 1.25rem',
                            fontSize: '0.9rem',
                            opacity: (!customUsername || usernameStatus !== 'available' || submittingUsername) ? 0.5 : 1,
                            cursor: (!customUsername || usernameStatus !== 'available' || submittingUsername) ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {submittingUsername ? 'Claiming...' : 'Claim Username'}
                        </button>
                      </div>
                    )}

                    {/* Show a different cancel for premium usernames */}
                    {usernameStatus === 'premium' && !showRequestForm && (
                      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setShowUsernameForm(false);
                            setCustomUsername('');
                            setUsernameStatus('');
                            setPremiumInfo(null);
                            setShowRequestForm(false);
                            setRequestReason('');
                          }}
                          style={{
                            ...styles.buttonGhost,
                            padding: '0.6rem 1rem',
                            fontSize: '0.85rem'
                          }}
                        >
                          Try a different username
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Stats Cards */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.1 }} style={styles.statsGrid}>
          {/* Points Earned */}
          <Link 
            to={`${isVip ? '/early-vip' : '/early'}?ref=${entry?.username || entry?.referralCode || identifier}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div style={{ 
              ...styles.card, 
              ...styles.cardCenter,
              cursor: entry?.statsHidden ? 'pointer' : 'default',
              transition: 'all 0.2s ease',
              ...(entry?.statsHidden && {
                '&:hover': { borderColor: 'rgba(207,181,59,0.3)' }
              })
            }}>
              {entry?.statsHidden ? (
                <>
                  <div style={{ fontSize: '2.4rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Lock size={32} style={{ opacity: 0.5 }} />
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Join to unlock</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '2.4rem', fontWeight: 700, color: 'var(--color-accent)' }}>{entry?.points || 0}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Points Earned</div>
                </>
              )}
            </div>
          </Link>
          
          {/* Friends Referred */}
          <Link 
            to={`${isVip ? '/early-vip' : '/early'}?ref=${entry?.username || entry?.referralCode || identifier}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div style={{ 
              ...styles.card, 
              ...styles.cardCenter,
              cursor: entry?.statsHidden ? 'pointer' : 'default',
              transition: 'all 0.2s ease',
              ...(entry?.statsHidden && {
                '&:hover': { borderColor: 'rgba(207,181,59,0.3)' }
              })
            }}>
              {entry?.statsHidden ? (
                <>
                  <div style={{ fontSize: '2.4rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Lock size={32} style={{ opacity: 0.5 }} />
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Join to unlock</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '2.4rem', fontWeight: 700 }}>{entry?.referralCount || 0}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Friends Referred</div>
                </>
              )}
            </div>
          </Link>
          
          {/* Leaderboard Rank - Always visible */}
          <div style={{ ...styles.card, ...styles.cardCenter }}>
            <div style={{ fontSize: '2.4rem', fontWeight: 700 }}>{rank > 0 ? `#${rank}` : '—'}</div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Leaderboard Rank</div>
          </div>
        </motion.div>

        {/* Engagement Section - Only show to profile owner */}
        {isProfileOwner && (
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.15 }} style={{ marginBottom: '2rem' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'minmax(200px, 1fr) minmax(300px, 2fr)',
              gap: '1rem'
            }}>
              {/* Daily Check-In Card */}
              <DailyCheckIn
                token={localStorage.getItem('heir_waitlist_token')}
                onPointsUpdate={(newPoints) => {
                  setEntry(prev => ({ ...prev, points: newPoints }));
                }}
              />

              {/* Squad Card */}
              <SquadDashboard
                token={localStorage.getItem('heir_waitlist_token')}
                userSquad={rewardsData?.squad}
                onSquadUpdate={(squad) => {
                  setRewardsData(prev => ({ ...prev, squad }));
                }}
              />
            </div>
          </motion.div>
        )}

        {/* Referral Link - Only show to profile owner */}
        {isProfileOwner && (
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.2 }} style={styles.linkCard}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
              <Share2 size={18} color="var(--color-accent)" />
              <h2 style={styles.sectionTitle}>Your Invite Link</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '0.75rem' }}>
              <div style={styles.linkBox}>{referralLink}</div>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button onClick={handleCopy} style={styles.buttonPrimary}>
                  {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button onClick={handleShare} style={styles.buttonGhost}>
                  <Share2 size={16} />
                  Share
                </button>
              </div>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.9rem' }}>
              Earn <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>100 points</span> for every friend who joins with your link.
            </p>
          </motion.div>
        )}

        {/* Rewards */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.3 }}>
          <h2 style={{ ...styles.sectionTitle, marginBottom: '1rem' }}>Unlock Rewards</h2>
          <div style={styles.rewardsGrid}>
            {(isVip ? vipRewardTiers : standardRewardTiers).map((tier) => {
              const unlocked = (entry?.points || 0) >= tier.points;
              const Icon = tier.icon;
              return (
                <div
                  key={tier.points}
                  style={{
                    ...styles.card,
                    borderColor: unlocked ? 'rgba(34,197,94,0.4)' : 'var(--color-border)',
                    background: unlocked ? 'rgba(34,197,94,0.08)' : 'var(--color-surface)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: `${tier.color}22`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Icon size={18} color={tier.color} />
                    </div>
                    {unlocked && (
                      <span style={{ color: '#4ade80', fontSize: '0.75rem', display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                        <CheckCircle size={12} /> Unlocked
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{tier.points}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>{tier.label}</div>
                  
                  {/* Claim button for premium tier (500 points) */}
                  {tier.points === 500 && (
                    <div style={{ marginTop: '1rem' }}>
                      <RewardClaimButton
                        rewardTier={tier}
                        userPoints={entry?.points || 0}
                        token={isVip ? (localStorage.getItem('heir_vip_waitlist_token') || localStorage.getItem('heir_waitlist_token')) : localStorage.getItem('heir_waitlist_token')}
                        onClick={() => setShowClaimModal(true)}
                        onClaimSuccess={handleClaimSuccess}
                        onClaimError={handleClaimError}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Leaderboard */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <Medal size={18} color="var(--color-accent)" />
            <h2 style={styles.sectionTitle}>Leaderboard</h2>
          </div>

          {/* Leaderboard Tab Navigation */}
          <div style={styles.leaderboardTabs}>
            <button
              onClick={() => setLeaderboardTab('points')}
              style={{
                ...styles.leaderboardTab,
                ...(leaderboardTab === 'points' ? styles.leaderboardTabActive : {})
              }}
            >
              Points
            </button>
            <button
              onClick={() => setLeaderboardTab('defai')}
              style={{
                ...styles.leaderboardTab,
                ...(leaderboardTab === 'defai' ? styles.leaderboardTabActive : {})
              }}
            >
              DEFAI Migration
            </button>
          </div>

          {/* Points Leaderboard Tab */}
          {leaderboardTab === 'points' && (
            <div style={styles.leaderboard}>
              {leaders.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  <Users size={28} style={{ opacity: 0.5, marginBottom: '0.8rem' }} />
                  <p>Be the first to climb the leaderboard!</p>
                </div>
              ) : (
                leaders.slice(0, 10).map((leader, index) => {
                  const isCurrentUser = leader.username === entry?.username;
                  return (
                    <div
                      key={leader.username}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.9rem 1.2rem',
                        borderBottom: index === leaders.length - 1 ? 'none' : '1px solid var(--color-border)',
                        background: isCurrentUser ? 'var(--color-accent-bg)' : 'transparent'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '999px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          background: index === 0 ? 'var(--color-accent)' : 'var(--color-surface)',
                          color: index === 0 ? 'var(--color-text-on-accent)' : 'var(--color-text-muted)'
                        }}>
                          {index + 1}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: isCurrentUser ? 'var(--color-accent)' : 'var(--color-text)' }}>
                            @{leader.username} {isCurrentUser && <span style={{ opacity: 0.6, fontSize: '0.75rem' }}>(you)</span>}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>{leader.referralCount} referrals</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700 }}>{leader.points}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>points</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* DEFAI Migration Tab */}
          {leaderboardTab === 'defai' && (
            <DefaiMigrationTab
              token={localStorage.getItem('heir_waitlist_token')}
              isProfileOwner={isProfileOwner}
            />
          )}
        </motion.div>

        {/* Sign out handled by global AuthStatusBar */}
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <img src="/assets/logo-geometric.png" alt="" style={{ width: '20px', height: '20px', opacity: 0.6 }} />
            <span>© 2026 Heir Protocol</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            {/* Theme Toggle - visible on mobile */}
            <div style={{ display: viewportWidth <= 768 ? 'block' : 'none' }}>
              <ThemeToggle compact />
            </div>
            <a href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</a>
          </div>
        </div>
      </footer>

      {/* Premium Username Payment Modal */}
      {showPaymentFlow && paymentClientSecret && premiumInfo && (
        <PremiumUsernamePayment
          username={customUsername}
          clientSecret={paymentClientSecret}
          price={premiumInfo.price}
          priceDisplay={premiumInfo.priceDisplay}
          category={premiumInfo.category}
          onSuccess={handlePaymentSuccess}
          onCancel={() => {
            setShowPaymentFlow(false);
            setPaymentClientSecret(null);
          }}
        />
      )}

      {/* Reward Claim Modal */}
      <RewardClaimModal
        isOpen={showClaimModal}
        onClose={() => setShowClaimModal(false)}
        userPoints={entry?.points || 0}
        token={isVip ? (localStorage.getItem('heir_vip_waitlist_token') || localStorage.getItem('heir_waitlist_token')) : localStorage.getItem('heir_waitlist_token')}
        onClaimSuccess={handleClaimSuccess}
        onClaimError={handleClaimError}
      />
    </div>
  );
}
