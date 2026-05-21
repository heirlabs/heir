import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { VaultService } from '../services/vault';
import { Shield, CheckCircle, AlertCircle, Loader, Chrome } from 'lucide-react';

export default function VerifyLogin() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [error, setError] = useState('');
  const [showExtensionOption, setShowExtensionOption] = useState(false);

  // Check if this login was initiated from the Chrome extension
  const fromExtension = searchParams.get('from') === 'extension';

  useEffect(() => {
    const verify = async () => {
      const email = searchParams.get('email');
      const token = searchParams.get('token');

      if (!email || !token) {
        setStatus('error');
        setError('Invalid login link.');
        return;
      }

      try {
        // 1. Verify the magic link token
        const result = await VaultService.verifyLogin(email, token);

        if (result.success) {
          // 2. Double-check session establishment (fix for race conditions)
          // Sometimes the cookie isn't immediately available for the next request
          let sessionUser = null;
          let attempts = 0;

          while (!sessionUser && attempts < 5) {
            if (attempts > 0) await new Promise(r => setTimeout(r, 1000)); // Wait 1s between retries
            sessionUser = await VaultService.checkSession();
            attempts++;
          }

          if (sessionUser) {
            setStatus('success');
            
            // If from extension, redirect to extension callback
            if (fromExtension) {
              setTimeout(() => navigate('/extension/callback'), 1500);
            } else {
              // Redirect to estate page (web only, not app)
              setShowExtensionOption(true);
              setTimeout(() => {
                // Use replace to prevent back button issues
                navigate('/estate', { replace: true });
              }, 3000);
            }
          } else {
            console.error('Session establishment failed after retries');
            setStatus('error');
            // Token is likely burned, so we must ask them to start over
            setError('Browser blocked the session cookie. Please return to the login page and try again, but open the magic link in your main browser (Safari/Chrome).');
          }
        } else {
          setStatus('error');
          setError(result.error || 'Verification failed');
        }
      } catch (err) {
        console.error(err);
        setStatus('error');
        setError('Network error or invalid token');
      }
    };

    verify();
  }, [searchParams, navigate, fromExtension]);

  const handleConnectExtension = () => {
    navigate('/extension/callback');
  };

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, sans-serif'
    }}>
      <div style={{
        background: 'var(--color-surface)',
        padding: '3rem',
        borderRadius: '24px',
        textAlign: 'center',
        maxWidth: '400px',
        width: '90%',
        border: '1px solid var(--color-border)'
      }}>
        {status === 'verifying' && (
          <>
            <Loader className="animate-spin" size={48} color="#cfb53b" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Verifying Login...</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>Please wait while we secure your session.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={48} color="#4caf50" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Login Successful</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
              {fromExtension ? 'Connecting to extension...' : 'Redirecting to your vault...'}
            </p>
            
            {showExtensionOption && !fromExtension && (
              <div style={{
                marginTop: '1rem',
                padding: '1rem',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                borderRadius: '12px'
              }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
                  Have the HEIR Chrome extension?
                </p>
                <button
                  onClick={handleConnectExtension}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    border: 'none',
                    padding: '0.6rem 1rem',
                    color: 'white',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '500'
                  }}
                >
                  <Chrome size={16} />
                  Connect Extension
                </button>
              </div>
            )}
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle size={48} color="#ff6b6b" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Login Failed</h2>
            <p style={{ color: '#ff6b6b', marginBottom: '1.5rem' }}>{error}</p>
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'var(--color-surface-strong)',
                border: 'none',
                padding: '0.75rem 1.5rem',
                color: 'var(--color-text)',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Back to Home
            </button>
          </>
        )}
      </div>
    </div>
  );
}
