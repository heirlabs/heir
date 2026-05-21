/**
 * VipProtectedRoute Component
 * 
 * Protects VIP-only routes by checking VIP certification status.
 * Redirects users who are not active VIPs.
 */

import React, { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { API } from '../../config';
import { Shield, Loader2 } from 'lucide-react';

const VipProtectedRoute = ({ children, requireActive = false }) => {
  const [loading, setLoading] = useState(true);
  const [vipStatus, setVipStatus] = useState(null);
  const [error, setError] = useState(null);
  const location = useLocation();

  useEffect(() => {
    checkVipStatus();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const checkVipStatus = async () => {
    try {
      const response = await fetch(`${API.VIP}/me`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (response.status === 401) {
        // Not authenticated
        setVipStatus({ authenticated: false });
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to check VIP status');
      }

      const data = await response.json();
      setVipStatus({
        authenticated: true,
        eligible: data.eligible,
        isActive: data.certification?.isActive || false,
        status: data.certification?.status || 'not_started'
      });
    } catch (err) {
      console.error('VIP status check failed:', err);
      setError(err.message);
      setVipStatus({ authenticated: false });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loadingCard}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Verifying VIP status...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.errorCard}>
          <Shield size={32} color="#ef4444" />
          <p style={styles.errorText}>Failed to verify access</p>
          <button 
            onClick={() => window.location.reload()}
            style={styles.retryButton}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Not authenticated - redirect to login
  if (!vipStatus?.authenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // Not eligible for VIP (not a verified advisor)
  if (!vipStatus.eligible) {
    return <Navigate to="/social/advisors/apply" state={{ from: location, message: 'VIP certification requires advisor verification' }} replace />;
  }

  // Require active VIP status for certain routes
  if (requireActive && !vipStatus.isActive) {
    return <Navigate to="/vip" state={{ message: 'Please complete VIP certification to access this feature' }} replace />;
  }

  return children;
};

const styles = {
  loadingContainer: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  },
  loadingCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    padding: '40px',
    textAlign: 'center',
    minWidth: '280px',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
    color: '#cfb53b',
    marginBottom: '16px',
  },
  loadingText: {
    color: 'var(--color-text-muted)',
    margin: 0,
  },
  errorCard: {
    background: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '20px',
    padding: '40px',
    textAlign: 'center',
    minWidth: '280px',
  },
  errorText: {
    color: '#ef4444',
    margin: '16px 0',
  },
  retryButton: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '12px',
    padding: '12px 24px',
    color: '#ef4444',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
};

export default VipProtectedRoute;
