/**
 * Auth Callback Page
 * 
 * Handles OAuth callbacks from Logto after sign-in.
 * This page processes the authorization code and completes the sign-in flow.
 * 
 * Routes:
 * - /callback - Standard Logto callback
 * - /callback/social - Social provider callback (Google, Apple, X)
 */

import { useEffect, useLayoutEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useHandleSignInCallback, useLogto } from '@logto/react';
import { AuthFeatureFlags } from '../config/authFeatureFlags';
import { API } from '../config';

/**
 * Set callback processing flag IMMEDIATELY on mount
 * Uses useLayoutEffect to run before any other effects
 * This prevents race conditions with other pages checking auth state
 */
function useCallbackProcessingFlag() {
  useLayoutEffect(() => {
    // Set flags immediately - before Logto SDK processes the callback
    sessionStorage.setItem('heir_callback_processing', 'true');
    sessionStorage.setItem('heir_callback_start', Date.now().toString());
    console.log('[AuthCallback] Processing flag set');
    
    // Don't clean up on unmount - let the redirect handler clean up
    // This ensures the flag persists through any re-renders
  }, []);
}

/**
 * Inner component that uses Logto hook
 * Only rendered when Logto is configured
 */
function LogtoCallbackHandler({ onComplete }) {
  const { getIdTokenClaims } = useLogto();
  const [signInComplete, setSignInComplete] = useState(false);
  
  // Set processing flag IMMEDIATELY before any SDK work
  useCallbackProcessingFlag();
  
  // Handle the sign-in callback - must be synchronous
  const { isLoading, isAuthenticated, error } = useHandleSignInCallback(() => {
    console.log('[AuthCallback] Sign-in callback triggered');
    AuthFeatureFlags.setActiveProvider('logto');
    setSignInComplete(true);
  });
  
  // Log state changes
  useEffect(() => {
    console.log('[AuthCallback] State - isLoading:', isLoading, 'isAuthenticated:', isAuthenticated, 'error:', error, 'signInComplete:', signInComplete);
  }, [isLoading, isAuthenticated, error, signInComplete]);
  
  // Handle async work after sign-in completes
  useEffect(() => {
    if (!signInComplete) return;
    
    const handlePostSignIn = async () => {
      console.log('[AuthCallback] Processing post-sign-in...');
      
      // Check for stored return URL (don't remove yet - wait until we have valid redirect)
      const storedReturnUrl = sessionStorage.getItem('heir_auth_return');
      
      try {
        // Determine if this is a VIP flow or regular early access flow
        const isVIPFlow = storedReturnUrl === '/early-vip';
        const isEarlyFlow = storedReturnUrl === '/early' || isVIPFlow;

        // For early access flows, use the new platform callbacks that create User + WaitlistEntry
        if (isEarlyFlow) {
          const claims = await getIdTokenClaims();
          const logtoId = claims?.sub;
          const userEmail = claims?.email;

          if (logtoId) {
            console.log('[AuthCallback] Syncing with platform callback for direct redirect...', { isVIP: isVIPFlow });

            // Determine which endpoint to use
            const endpoint = isVIPFlow
              ? `${API.URL}/api/auth/logto-platform-callback-vip`
              : `${API.URL}/api/auth/logto-platform-callback`;

            // Helper function to call API with retry
            const syncWithPlatform = async (retryCount = 0) => {
              try {
                const response = await fetch(endpoint, {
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
                  return await response.json();
                } else if (retryCount < 1) {
                  console.log('[AuthCallback] API call failed, retrying...');
                  await new Promise(resolve => setTimeout(resolve, 500));
                  return syncWithPlatform(retryCount + 1);
                }
                return null;
              } catch (err) {
                if (retryCount < 1) {
                  console.log('[AuthCallback] Network error, retrying...');
                  await new Promise(resolve => setTimeout(resolve, 500));
                  return syncWithPlatform(retryCount + 1);
                }
                throw err;
              }
            };

            const data = await syncWithPlatform();

            if (data) {
              // Store the tokens (platform callback returns both access and waitlist tokens)
              if (data.accessToken) {
                localStorage.setItem('heir_access_token', data.accessToken);
              }
              if (data.waitlistToken) {
                localStorage.setItem('heir_waitlist_token', data.waitlistToken);
              }
              if (data.vipWaitlistToken) {
                localStorage.setItem('heir_vip_waitlist_token', data.vipWaitlistToken);
              }

              // Use VIP waitlist for VIP flow, otherwise regular waitlist
              const waitlistData = isVIPFlow ? data.vipWaitlist : data.waitlist;
              const identifier = waitlistData?.username || waitlistData?.referralCode;

              if (identifier) {
                // Check if this is a new user who needs to set their username
                const needsUsername = data.needsUsername === true;
                const queryParam = needsUsername ? '?setup=username' : '';

                // Determine redirect path based on flow type
                const basePath = isVIPFlow ? `/vip-inv/${identifier}` : `/inv/${identifier}`;

                console.log('[AuthCallback] Direct redirect to referral dashboard:', identifier, needsUsername ? '(needs username)' : '', { isVIP: isVIPFlow });
                // Clear session storage now that we have a valid redirect
                sessionStorage.removeItem('heir_auth_return');
                sessionStorage.removeItem('heir_callback_processing');
                sessionStorage.removeItem('heir_callback_start');
                onComplete({ success: true, returnUrl: `${basePath}${queryParam}` });
                return;
              }
            }
          }
        }
        
        // Default: use stored return URL or fallback to /estate
        const returnUrl = storedReturnUrl || '/estate';
        console.log('[AuthCallback] Redirecting to:', returnUrl);
        sessionStorage.removeItem('heir_auth_return');
        sessionStorage.removeItem('heir_callback_processing');
        sessionStorage.removeItem('heir_callback_start');
        onComplete({ success: true, returnUrl });
      } catch (err) {
        console.error('[AuthCallback] Error in post-sign-in processing:', err);
        // On error, clear flags and redirect to stored URL or estate
        sessionStorage.removeItem('heir_auth_return');
        sessionStorage.removeItem('heir_callback_processing');
        sessionStorage.removeItem('heir_callback_start');
        const returnUrl = storedReturnUrl || '/estate';
        onComplete({ success: true, returnUrl });
      }
    };
    
    handlePostSignIn();
  }, [signInComplete, getIdTokenClaims, onComplete]);
  
  // Handle errors
  useEffect(() => {
    if (error) {
      console.error('[AuthCallback] Logto error:', error);
      // Clear flags on error
      sessionStorage.removeItem('heir_callback_processing');
      sessionStorage.removeItem('heir_callback_start');
      onComplete({ success: false, error: error.message || String(error) || 'Authentication failed' });
    }
  }, [error, onComplete]);
  
  if (isLoading) {
    return null; // Parent shows loading UI
  }
  
  return null;
}

export function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('processing');
  const [error, setError] = useState(null);
  
  // Check if Logto is properly configured
  const isLogtoConfigured = AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  
  const handleComplete = ({ success, returnUrl, error: errorMsg }) => {
    if (success) {
      setStatus('success');
      setTimeout(() => {
        navigate(returnUrl || '/estate', { replace: true });
      }, 500);
    } else {
      setError(errorMsg);
      setStatus('error');
    }
  };
  
  // If Logto is not configured, show error immediately
  useEffect(() => {
    if (!isLogtoConfigured) {
      const hasCode = searchParams.has('code');
      const hasError = searchParams.has('error');
      
      if (hasError) {
        setError(searchParams.get('error_description') || 'Authentication failed');
        setStatus('error');
      } else if (hasCode) {
        console.error('[AuthCallback] Received OAuth code but Logto is not configured');
        setError('Authentication system not available. Please try again.');
        setStatus('error');
      }
    }
  }, [isLogtoConfigured, searchParams]);

  // Render loading/error states
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      {/* Only render LogtoCallbackHandler when Logto is configured */}
      {isLogtoConfigured && status === 'processing' && (
        <LogtoCallbackHandler onComplete={handleComplete} />
      )}
      
      <div className="text-center max-w-md mx-auto px-6">
        {status === 'processing' ? (
          <>
            <div className="w-16 h-16 mx-auto mb-6">
              <div className="w-full h-full border-4 border-[#cfb53b] border-t-transparent rounded-full animate-spin" />
            </div>
            <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
              Completing Sign In...
            </h1>
            <p style={{ color: 'var(--color-text-muted)' }}>
              Please wait while we complete your authentication.
            </p>
          </>
        ) : status === 'success' ? (
          <>
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
              Sign In Successful
            </h1>
            <p style={{ color: 'var(--color-text-muted)' }}>
              Redirecting to your dashboard...
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
              Sign In Failed
            </h1>
            <p className="text-red-400 mb-6">
              {error || 'An unexpected error occurred'}
            </p>
            <button
              onClick={() => navigate('/', { replace: true })}
              className="px-6 py-3 bg-[#cfb53b] text-black font-semibold rounded-lg hover:bg-[#b8a235] transition-colors"
            >
              Return to Home
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default AuthCallback;
