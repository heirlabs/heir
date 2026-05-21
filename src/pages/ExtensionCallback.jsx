import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Extension Callback Page
 * 
 * This page handles the auth handoff from the website to the Chrome extension.
 * After a user logs in via magic link with ?from=extension, they land here.
 * The content script running on this page transfers the JWT to the extension.
 */
export default function ExtensionCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('connecting');
  const [extensionDetected, setExtensionDetected] = useState(false);
  
  useEffect(() => {
    // Listen for extension detection
    const handleMessage = (event) => {
      if (event.data?.type === 'HEIR_EXTENSION_AVAILABLE') {
        console.log('[ExtensionCallback] Extension detected, version:', event.data.version);
        setExtensionDetected(true);
      }
      
      if (event.data?.type === 'HEIR_EXTENSION_AUTH_RECEIVED') {
        console.log('[ExtensionCallback] Extension received auth!');
        setStatus('success');
      }
    };
    
    window.addEventListener('message', handleMessage);
    
    // Check if we have auth to transfer
    const jwt = localStorage.getItem('heir_jwt');
    const email = localStorage.getItem('heir_email');
    
    if (!jwt) {
      console.log('[ExtensionCallback] No JWT found in localStorage');
      setStatus('no_auth');
      return;
    }
    
    console.log('[ExtensionCallback] JWT found, waiting for extension...');
    
    // Send auth via postMessage for content script to pick up
    // (Content script handles the actual transfer to background)
    window.postMessage({
      type: 'HEIR_EXTENSION_AUTH',
      jwt: jwt,
      email: email
    }, '*');
    
    // Timeout - if extension doesn't respond in 5 seconds, show manual instructions
    const timeout = setTimeout(() => {
      if (status === 'connecting') {
        setStatus('manual');
      }
    }, 5000);
    
    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimeout(timeout);
    };
  }, [status]);
  
  const handleGoToDashboard = () => {
    navigate('/dashboard');
  };
  
  const handleRetry = () => {
    setStatus('connecting');
    const jwt = localStorage.getItem('heir_jwt');
    const email = localStorage.getItem('heir_email');
    
    window.postMessage({
      type: 'HEIR_EXTENSION_AUTH',
      jwt: jwt,
      email: email
    }, '*');
    
    setTimeout(() => {
      if (status === 'connecting') {
        setStatus('manual');
      }
    }, 3000);
  };
  
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    }}>
      <div style={{
        maxWidth: '400px',
        width: '100%',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '20px',
        padding: '40px',
        textAlign: 'center'
      }}>
        {/* Logo */}
        <div style={{
          width: '64px',
          height: '64px',
          margin: '0 auto 24px',
          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          borderRadius: '16px',
          display: flex,
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          fontWeight: 'bold',
          color: 'white',
          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.3)'
        }}>
          H
        </div>
        
        {status === 'connecting' && (
          <>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: 'var(--color-text)',
              marginBottom: '12px'
            }}>
              Connecting to Extension...
            </h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
              {extensionDetected 
                ? 'Extension detected! Transferring your login...'
                : 'Looking for HEIR extension...'}
            </p>
            <div style={{
              width: '48px',
              height: '48px',
              margin: '0 auto',
              border: '3px solid rgba(99, 102, 241, 0.2)',
              borderTopColor: '#6366f1',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
          </>
        )}
        
        {status === 'success' && (
          <>
            <div style={{
              width: '64px',
              height: '64px',
              margin: '0 auto 24px',
              background: 'rgba(34, 197, 94, 0.1)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              color: '#4ade80'
            }}>
              ✓
            </div>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: '#4ade80',
              marginBottom: '12px'
            }}>
              Extension Connected!
            </h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
              Your HEIR extension is now signed in. You can close this tab and use the extension from your browser toolbar.
            </p>
            <button 
              onClick={handleGoToDashboard}
              style={{
                padding: '14px 24px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                border: 'none',
                borderRadius: '10px',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Go to Dashboard
            </button>
          </>
        )}
        
        {status === 'manual' && (
          <>
            <div style={{
              width: '64px',
              height: '64px',
              margin: '0 auto 24px',
              background: 'rgba(245, 158, 11, 0.1)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px'
            }}>
              🔌
            </div>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: 'var(--color-text)',
              marginBottom: '12px'
            }}>
              {extensionDetected ? 'Almost There!' : 'Extension Not Found'}
            </h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
              {extensionDetected 
                ? 'The extension was detected but the connection timed out. Try refreshing the extension.'
                : 'Make sure the HEIR extension is installed and enabled in Chrome.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button 
                onClick={handleRetry}
                style={{
                  padding: '14px 24px',
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
              <button 
                onClick={handleGoToDashboard}
                style={{
                  padding: '14px 24px',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '10px',
                  color: 'var(--color-text-muted)',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Skip to Dashboard
              </button>
            </div>
            <p style={{ 
              marginTop: '20px', 
              fontSize: '12px', 
              color: 'var(--color-text-subtle)',
              lineHeight: '1.5'
            }}>
              You're logged in on this device. The extension will sync automatically when you open it.
            </p>
          </>
        )}
        
        {status === 'no_auth' && (
          <>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: '#f87171',
              marginBottom: '12px'
            }}>
              Not Logged In
            </h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
              Please log in first, then return to connect your extension.
            </p>
            <button 
              onClick={() => navigate('/')}
              style={{
                padding: '14px 24px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                border: 'none',
                borderRadius: '10px',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Go to Login
            </button>
          </>
        )}
      </div>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
