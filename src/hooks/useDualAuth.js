/**
 * useDualAuth Hook
 * 
 * Provides authentication that works with both legacy and Logto auth systems.
 * This hook checks feature flags to determine which auth provider to use.
 * 
 * For most components, continue using useAuth - it will continue to work.
 * Use this hook when you need access to Logto-specific features or 
 * want to support both auth systems explicitly.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLogto } from '@logto/react';
import { VaultService } from '../services/vault';
import { AuthFeatureFlags } from '../config/authFeatureFlags';

/**
 * useDualAuth Hook
 * 
 * Automatically selects between legacy and Logto authentication based on feature flags.
 * Falls back to legacy auth if Logto is not enabled or user is not in rollout.
 */
export function useDualAuth({ redirect = true } = {}) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [authProvider, setAuthProvider] = useState('legacy');

  const canUseLogto = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  let logtoHook = null;
  if (canUseLogto) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- build-time gated by env flags; matches HeirLogtoProvider wrapping behavior
    logtoHook = useLogto();
  }

  // Check which provider is active
  useEffect(() => {
    const provider = AuthFeatureFlags.getActiveProvider();
    setAuthProvider(provider);
  }, []);

  // Check authentication on mount
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        setLoading(true);

        // If using Logto and it's authenticated
        if (authProvider === 'logto' && logtoHook?.isAuthenticated) {
          const userInfo = await logtoHook.fetchUserInfo();
          
          if (!mounted) return;
          
          // Logto user info - we still need to get the full user from our backend
          // The Logto token will be verified by our dual auth middleware
          const sessionUser = await VaultService.checkSession();
          
          if (sessionUser) {
            setUser(sessionUser);
            setError(null);
          } else {
            setUser(null);
            if (redirect) navigate('/');
          }
        } else {
          // Use legacy auth
          const sessionUser = await VaultService.checkSession();
          
          if (!mounted) return;
          
          if (sessionUser) {
            setUser(sessionUser);
            setError(null);
          } else {
            setUser(null);
            if (redirect) navigate('/');
          }
        }
      } catch (err) {
        if (!mounted) return;
        setError(err.message);
        setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    checkAuth();

    return () => { mounted = false; };
  }, [authProvider, logtoHook?.isAuthenticated, navigate, redirect]);

  // Logout function - handles both auth systems
  const logout = useCallback(async () => {
    try {
      // Clear feature flag provider setting
      AuthFeatureFlags.clearActiveProvider();

      // If using Logto, sign out from Logto
      if (authProvider === 'logto' && logtoHook) {
        await logtoHook.signOut(window.location.origin);
      }

      // Also logout from legacy system (clears cookies/tokens)
      await VaultService.logout();
      
      setUser(null);
      navigate('/');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [authProvider, logtoHook, navigate]);

  // Refresh user data
  const refreshUser = useCallback(async () => {
    try {
      setLoading(true);
      const sessionUser = await VaultService.checkSession();
      setUser(sessionUser);
      return sessionUser;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get access token (for API calls)
  const getAccessToken = useCallback(async () => {
    if (authProvider === 'logto' && logtoHook) {
      try {
        return await logtoHook.getAccessToken(import.meta.env.VITE_API_URL);
      } catch (e) {
        console.warn('[useDualAuth] Failed to get Logto token, falling back');
      }
    }
    // For legacy auth, token is in cookie - no need to return it
    return null;
  }, [authProvider, logtoHook]);

  // Check if user has a specific role
  const hasRole = useCallback((role) => {
    if (!user) return false;
    return user.role === role || user.roles?.includes(role);
  }, [user]);

  // Check if user is authenticated
  const isAuthenticated = useMemo(() => {
    return !!user;
  }, [user]);

  return {
    user,
    loading,
    error,
    isAuthenticated,
    authProvider,
    logout,
    refreshUser,
    hasRole,
    getAccessToken,
    // Expose feature flags for debugging
    featureFlags: AuthFeatureFlags.getConfig(),
    // Expose VaultService for direct access
    service: VaultService,
    // Expose Logto hook if available
    logto: logtoHook,
  };
}

/**
 * Hook to determine which sign-in method to use for a given email
 * Call this before initiating sign-in to route to correct auth flow
 */
export function useAuthMethodForEmail(email) {
  const shouldUseLogto = useMemo(() => {
    return AuthFeatureFlags.shouldUseLogtoForEmail(email);
  }, [email]);

  return {
    shouldUseLogto,
    authMethod: shouldUseLogto ? 'logto' : 'legacy',
  };
}

export default useDualAuth;
