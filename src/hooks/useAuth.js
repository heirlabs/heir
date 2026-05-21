import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { VaultService } from '../services/vault';

/**
 * useAuth Hook
 * Provides authentication state and methods for React components
 */
// Singleton promise to prevent race conditions
let sessionCheckPromise = null;

export function useAuth({ redirect = true } = {}) {
  const [user, setUser] = useState(VaultService.user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Check session on mount and when VaultService.user changes
  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        setLoading(true);
        
        // Use singleton pattern to prevent multiple simultaneous checks
        if (!sessionCheckPromise) {
          sessionCheckPromise = VaultService.checkSession().finally(() => {
            // Clear the promise after completion
            setTimeout(() => {
              sessionCheckPromise = null;
            }, 100); // Small delay to batch rapid calls
          });
        }
        
        const sessionUser = await sessionCheckPromise;
        
        if (!mounted) return;
        
        if (sessionUser) {
          setUser(sessionUser);
          setError(null);
        } else {
          setUser(null);
          if (redirect) {
            navigate('/');
          }
        }
      } catch (err) {
        if (!mounted) return;
        setError(err.message);
        setUser(null);
        
        // Show user-friendly error message for auth failures
        console.error('Authentication check failed:', err);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    checkAuth();

    // Listen for auth state changes (if VaultService emits events)
    // This could be extended if VaultService supports event listeners

    return () => {
      mounted = false;
    };
  }, [navigate, redirect]);

  // Logout function
  const logout = useCallback(async () => {
    try {
      await VaultService.logout();
      setUser(null);
      navigate('/');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [navigate]);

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
    logout,
    refreshUser,
    hasRole,
    // Expose VaultService for direct access if needed
    service: VaultService
  };
}

/**
 * useRequireAuth Hook
 * Redirects to login if not authenticated
 */
export function useRequireAuth(redirectTo = '/') {
  const auth = useAuth({ redirect: true });

  useEffect(() => {
    if (!auth.loading && !auth.isAuthenticated) {
      window.location.href = redirectTo;
    }
  }, [auth.loading, auth.isAuthenticated, redirectTo]);

  return auth;
}

export default useAuth;

