import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, AlertCircle, Loader } from 'lucide-react';

// Configuration constants
const REDIRECT_DELAYS = {
  success: 3000,
  error: 5000, 
  canceled: 3000
};

const VALID_STATUSES = ['success', 'error', 'canceled'];

function StripeRedirect() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  // Use refs to track timers for cleanup
  const redirectTimer = useRef(null);
  const isMounted = useRef(true);

  // Safe state setter that only updates if component is mounted
  const safeSetState = useCallback((setter, value) => {
    if (isMounted.current) {
      setter(value);
    }
  }, []);

  // Clean redirect function with proper error handling
  const performRedirect = useCallback(() => {
    if (isRedirecting) return; // Prevent multiple redirects
    
    safeSetState(setIsRedirecting, true);
    
    try {
      navigate('/estate', { replace: true });
    } catch (error) {
      console.error('Navigation error:', error);
      // Fallback: try window location if React Router fails
      window.location.replace('/estate');
    }
  }, [navigate, isRedirecting, safeSetState]);

  // Validate and process URL parameters
  const processPaymentStatus = useCallback(() => {
    try {
      const credits = searchParams.get('credits');
      const error = searchParams.get('error');
      const canceled = searchParams.get('canceled');
      
      // Validate URL parameters
      if (!credits && !error && !canceled) {
        // No valid parameters, redirect immediately
        safeSetState(setStatus, 'unknown');
        safeSetState(setMessage, 'Redirecting to dashboard...');
        performRedirect();
        return;
      }

      // Determine status and message
      if (credits === 'success') {
        safeSetState(setStatus, 'success');
        safeSetState(setMessage, 'Payment successful! Your credits have been added to your account.');
        
        // Schedule redirect
        redirectTimer.current = setTimeout(() => {
          performRedirect();
        }, REDIRECT_DELAYS.success);
        
      } else if (error) {
        safeSetState(setStatus, 'error');
        safeSetState(setMessage, 'Payment failed. Please try again or contact support if the issue persists.');
        
        // Schedule redirect 
        redirectTimer.current = setTimeout(() => {
          performRedirect();
        }, REDIRECT_DELAYS.error);
        
      } else if (canceled) {
        safeSetState(setStatus, 'canceled');
        safeSetState(setMessage, 'Payment was canceled. You can try again from your dashboard.');
        
        // Schedule redirect
        redirectTimer.current = setTimeout(() => {
          performRedirect();
        }, REDIRECT_DELAYS.canceled);
        
      } else {
        // Invalid parameter values
        safeSetState(setStatus, 'unknown');
        safeSetState(setMessage, 'Invalid payment status. Redirecting to dashboard...');
        performRedirect();
      }
    } catch (error) {
      console.error('Error processing payment status:', error);
      safeSetState(setStatus, 'error');
      safeSetState(setMessage, 'An error occurred processing your payment status.');
      
      // Redirect after error
      redirectTimer.current = setTimeout(() => {
        performRedirect();
      }, REDIRECT_DELAYS.error);
    }
  }, [searchParams, safeSetState, performRedirect]);

  // Component mount/unmount lifecycle
  useEffect(() => {
    isMounted.current = true;
    processPaymentStatus();
    
    return () => {
      isMounted.current = false;
      // Clean up timer on unmount
      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current);
        redirectTimer.current = null;
      }
    };
  }, [processPaymentStatus]);

  // Memoized icon getter for performance
  const getIcon = useCallback(() => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-400" size={48} aria-label="Success" />;
      case 'error':
        return <AlertCircle className="text-red-400" size={48} aria-label="Error" />;
      case 'canceled':
        return <AlertCircle className="text-yellow-400" size={48} aria-label="Canceled" />;
      default:
        return <Loader className="text-purple-400 animate-spin" size={48} aria-label="Loading" />;
    }
  }, [status]);

  // Memoized status color getter for performance
  const getStatusColor = useCallback(() => {
    switch (status) {
      case 'success':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'canceled':
        return 'text-yellow-400';
      default:
        return 'text-purple-400';
    }
  }, [status]);

  // Status title mapping
  const getStatusTitle = useCallback(() => {
    switch (status) {
      case 'success':
        return 'Payment Successful!';
      case 'error':
        return 'Payment Failed';
      case 'canceled':
        return 'Payment Canceled';
      case 'loading':
        return 'Processing...';
      case 'unknown':
        return 'Redirecting...';
      default:
        return 'Processing...';
    }
  }, [status]);

  // Handle manual redirect with prevention of multiple clicks
  const handleManualRedirect = useCallback(() => {
    if (redirectTimer.current) {
      clearTimeout(redirectTimer.current);
      redirectTimer.current = null;
    }
    performRedirect();
  }, [performRedirect]);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div className="max-w-md mx-auto p-8 text-center">
        <div className="mb-6 flex justify-center" role="img" aria-labelledby="status-title">
          {getIcon()}
        </div>
        
        <h1 
          id="status-title"
          className={`text-2xl font-bold mb-4 ${getStatusColor()}`}
          aria-live="polite"
        >
          {getStatusTitle()}
        </h1>
        
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }} aria-live="polite">
          {message}
        </p>
        
        {/* Manual redirect button for non-loading/unknown states */}
        {!isRedirecting && status !== 'loading' && status !== 'unknown' && (
          <button
            onClick={handleManualRedirect}
            disabled={isRedirecting}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors"
            aria-label="Return to dashboard manually"
          >
            {isRedirecting ? 'Redirecting...' : 'Return to Dashboard'}
          </button>
        )}
        
        {/* Loading state additional info */}
        {status === 'loading' && (
          <div className="text-sm" style={{ color: 'var(--color-text-subtle)' }}>
            Please wait while we process your payment...
          </div>
        )}

        {/* Redirecting state */}
        {isRedirecting && (
          <div className="text-sm animate-pulse" style={{ color: 'var(--color-text-subtle)' }}>
            Redirecting to dashboard...
          </div>
        )}
      </div>
    </div>
  );
}

export default StripeRedirect;