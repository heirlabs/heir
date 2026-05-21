import React, { useState, useEffect } from 'react';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);

  // Check if user dismissed or installed recently
  const shouldShowPrompt = () => {
    try {
      // Check if already installed (running as standalone PWA)
      if (typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches) {
        return false;
      }
      
      // Check if user already installed
      const installed = localStorage.getItem('pwa-installed');
      if (installed) {
        return false;
      }
      
      // Check if user dismissed recently (30 days)
      const dismissed = localStorage.getItem('pwa-prompt-dismissed');
      if (dismissed) {
        const dismissedTime = parseInt(dismissed);
        const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
        if (dismissedTime > thirtyDaysAgo) {
          return false;
        }
      }
      
      return true;
    } catch (e) {
      // If localStorage fails, don't show prompt
      return false;
    }
  };

  useEffect(() => {
    // Don't set up listeners if we shouldn't show the prompt
    if (!shouldShowPrompt()) {
      return;
    }

    const handleBeforeInstallPrompt = (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      // Only show if we should
      if (shouldShowPrompt()) {
        setShowPrompt(true);
      }
    };

    const handleAppInstalled = () => {
      // Mark as installed permanently
      try {
        localStorage.setItem('pwa-installed', 'true');
      } catch (e) {
        // localStorage may be unavailable, silently fail
        if (import.meta.env.DEV) {
          console.warn('[PWAInstallPrompt] Failed to save install status:', e);
        }
      }
      setShowPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      // Mark as installed
      localStorage.setItem('pwa-installed', 'true');
    } else {
      // User dismissed - don't show again for 30 days
      localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
    }

    // Clear the deferredPrompt
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Store in localStorage to not show again for 30 days
    localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
  };

  if (!showPrompt || !deferredPrompt) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.prompt}>
        <div style={styles.header}>
          <span style={styles.icon}>📱</span>
          <h3 style={styles.title}>Install HEIR App</h3>
        </div>
        
        <p style={styles.description}>
          Get the full HEIR experience with offline access, faster loading, and app-like features.
        </p>
        
        <div style={styles.features}>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>⚡</span>
            <span>Faster loading</span>
          </div>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>📴</span>
            <span>Works offline</span>
          </div>
          <div style={styles.feature}>
            <span style={styles.featureIcon}>🏠</span>
            <span>Home screen icon</span>
          </div>
        </div>
        
        <div style={styles.buttons}>
          <button style={styles.dismissButton} onClick={handleDismiss}>
            Not now
          </button>
          <button style={styles.installButton} onClick={handleInstallClick}>
            Install App
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
    padding: '20px'
  },
  prompt: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '24px',
    maxWidth: '400px',
    width: '100%',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
    animation: 'slideUp 0.3s ease-out'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '16px'
  },
  icon: {
    fontSize: '32px',
    marginRight: '12px'
  },
  title: {
    margin: 0,
    fontSize: '20px',
    fontWeight: '600',
    color: '#1a1a2e'
  },
  description: {
    color: '#666',
    marginBottom: '20px',
    lineHeight: '1.5'
  },
  features: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '24px'
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '14px',
    color: '#555'
  },
  featureIcon: {
    marginRight: '8px',
    fontSize: '16px'
  },
  buttons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end'
  },
  dismissButton: {
    padding: '10px 20px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: 'transparent',
    color: '#666',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s ease'
  },
  installButton: {
    padding: '10px 20px',
    border: 'none',
    borderRadius: '8px',
    backgroundColor: '#1a1a2e',
    color: 'white',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s ease'
  }
};

// Add CSS animation (only in browser environment)
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = `
    @keyframes slideUp {
      from {
        transform: translateY(100px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(styleSheet);
}