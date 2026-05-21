/**
 * AuthStatusBar - Global floating auth status indicator
 * Shows a sign out button when user is authenticated
 * 
 * Split into conditional components to avoid useLogto() crash when Logto is disabled
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLogto } from '@logto/react';
import { LogOut, User, ChevronDown } from 'lucide-react';
import { AuthFeatureFlags } from '../config/authFeatureFlags';
import { API } from '../config';

/**
 * LogtoSignOutHandler - Child component that uses useLogto()
 * Only rendered when Logto is configured
 */
function LogtoSignOutHandler({ onLogtoReady }) {
  const { signOut: logtoSignOut, isAuthenticated } = useLogto();
  
  useEffect(() => {
    onLogtoReady({ logtoSignOut, isAuthenticated });
  }, [logtoSignOut, isAuthenticated, onLogtoReady]);
  
  return null;
}

/**
 * Main AuthStatusBar component
 */
export default function AuthStatusBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const isLogtoConfigured = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  
  const [showDropdown, setShowDropdown] = useState(false);
  const [waitlistEntry, setWaitlistEntry] = useState(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  
  // Logto auth state - only populated when Logto is configured
  const [logtoState, setLogtoState] = useState({ logtoSignOut: null, isAuthenticated: false });
  
  const handleLogtoReady = useCallback((state) => {
    setLogtoState(state);
  }, []);
  
  // Check for waitlist token and load user data
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('heir_waitlist_token');
      if (!token) {
        setWaitlistEntry(null);
        return;
      }
      
      // Check if user is on a VIP path
      const isVipPath = location.pathname.includes('/vip-inv') || location.pathname.includes('/early-vip');
      
      try {
        // Try regular waitlist first
        let response = await fetch(`${API.URL}/api/waitlist/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        
        // If regular waitlist fails and we're on a VIP path, try VIP endpoint
        if (!response.ok && isVipPath) {
          response = await fetch(`${API.URL}/api/vip-waitlist/me`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include'
          });
        }
        
        // If neither worked but we have a token, try VIP endpoint as fallback
        if (!response.ok && token) {
          response = await fetch(`${API.URL}/api/vip-waitlist/me`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include'
          });
        }
        
        if (response.ok) {
          const data = await response.json();
          setWaitlistEntry(data.entry);
        } else {
          setWaitlistEntry(null);
        }
      } catch (err) {
        console.error('[AuthStatusBar] Error checking auth:', err);
        setWaitlistEntry(null);
      }
    };
    
    checkAuth();
  }, [location.pathname]);
  
  const handleSignOut = async () => {
    setIsSigningOut(true);
    
    try {
      // Clear all auth tokens
      localStorage.removeItem('heir_waitlist_token');
      localStorage.removeItem('waitlistEntry');
      localStorage.removeItem('vipWaitlistEntry');
      sessionStorage.removeItem('heir_auth_return');
      
      // If using Logto, sign out from Logto session
      if (isLogtoConfigured && logtoState.isAuthenticated && logtoState.logtoSignOut) {
        try {
          await logtoState.logtoSignOut(window.location.origin);
          return; // Logto will redirect after sign out
        } catch (err) {
          console.error('[AuthStatusBar] Logto sign out failed:', err);
        }
      }
      
      // Navigate to home
      setWaitlistEntry(null);
      navigate('/');
    } catch (err) {
      console.error('[AuthStatusBar] Sign out error:', err);
    } finally {
      setIsSigningOut(false);
      setShowDropdown(false);
    }
  };
  
  const handleProfileClick = () => {
    const identifier = waitlistEntry?.username || waitlistEntry?.referralCode;
    if (identifier) {
      // Check if user is VIP based on current path or entry data
      const isVip = location.pathname.includes('/vip-inv') || 
                    location.pathname.includes('/early-vip') || 
                    waitlistEntry?.isVip;
      const profilePath = isVip ? `/vip-inv/${identifier}` : `/inv/${identifier}`;
      navigate(profilePath);
    }
    setShowDropdown(false);
  };
  
  // Determine if user is authenticated
  const isAuthenticated = waitlistEntry || (isLogtoConfigured && logtoState.isAuthenticated);
  
  // Don't show if not authenticated
  if (!isAuthenticated) {
    return null;
  }
  
  // Only hide on callback/auth pages where it would interfere
  const hideOnPaths = ['/callback', '/login/verify'];
  if (hideOnPaths.some(p => location.pathname.startsWith(p))) {
    return null;
  }
  
  const displayName = waitlistEntry?.username || waitlistEntry?.email?.split('@')[0] || 'User';
  
  return (
    <>
      {/* Logto handler - only rendered when Logto is configured */}
      {isLogtoConfigured && <LogtoSignOutHandler onLogtoReady={handleLogtoReady} />}
      
      {/* Floating auth button */}
      <div style={{
        position: 'fixed',
        top: '16px',
        right: '16px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            background: 'var(--glass-surface)',
            backdropFilter: 'blur(var(--glass-blur))',
            border: '1px solid var(--glass-border)',
            borderRadius: '999px',
            color: 'var(--color-text)',
            fontSize: '0.875rem',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'var(--transition-glass)',
            boxShadow: 'var(--glass-shadow-md)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'rgba(207, 181, 59, 0.5)';
            e.currentTarget.style.background = 'var(--glass-surface-strong)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--glass-border)';
            e.currentTarget.style.background = 'var(--glass-surface)';
          }}
        >
          <User size={16} style={{ color: 'var(--color-accent)' }} />
          <span style={{ maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayName}
          </span>
          <ChevronDown
            size={14}
            style={{
              opacity: 0.6,
              transform: showDropdown ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease'
            }}
          />
        </button>
      </div>
      
      {/* Dropdown menu */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998
            }}
            onClick={() => setShowDropdown(false)}
          />
          
          {/* Menu */}
          <div style={{
            position: 'fixed',
            top: '60px',
            right: '16px',
            zIndex: 9999,
            minWidth: '180px',
            background: 'var(--glass-surface-strong)',
            backdropFilter: 'blur(var(--glass-blur-strong))',
            border: '1px solid var(--glass-border)',
            borderRadius: '12px',
            boxShadow: 'var(--glass-shadow-lg)',
            overflow: 'hidden'
          }}>
            {/* Profile link */}
            <button
              onClick={handleProfileClick}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text)',
                fontSize: '0.9rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.2s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--color-surface)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <User size={16} style={{ color: 'var(--color-accent)' }} />
              My Profile
            </button>

            {/* Divider */}
            <div style={{ height: '1px', background: 'var(--color-border)', margin: '0 12px' }} />

            {/* Sign out */}
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-error)',
                fontSize: '0.9rem',
                cursor: isSigningOut ? 'wait' : 'pointer',
                textAlign: 'left',
                opacity: isSigningOut ? 0.6 : 1,
                transition: 'background 0.2s ease'
              }}
              onMouseEnter={e => !isSigningOut && (e.currentTarget.style.background = 'var(--color-error-bg)')}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <LogOut size={16} />
              {isSigningOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </>
      )}
    </>
  );
}
