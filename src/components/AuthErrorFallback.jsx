import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Authentication Error Fallback Component
 * Displays when authentication services are unavailable or misconfigured
 */
export function AuthErrorFallback({ message, onRetry }) {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/');
  };

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="auth-error-fallback">
      <div className="error-container">
        <AlertTriangle className="error-icon" size={48} />
        
        <h2>Authentication Service Unavailable</h2>
        
        <p className="error-message">
          {message || 'We are unable to connect to the authentication service. Please try again.'}
        </p>
        
        <div className="error-actions">
          <button onClick={handleRetry} className="btn-retry">
            <RefreshCw size={16} />
            Try Again
          </button>
          
          <button onClick={handleGoHome} className="btn-home">
            <Home size={16} />
            Go to Homepage
          </button>
        </div>
        
        <div className="error-details">
          <p>If this problem persists, please try:</p>
          <ul>
            <li>Checking your internet connection</li>
            <li>Clearing your browser cache</li>
            <li>Using a different browser</li>
            <li>Contacting support if the issue continues</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default AuthErrorFallback;