/**
 * AdvisorClients Page
 * 
 * Page wrapper for the ClientCRM component, providing advisors
 * with tools to manage their client relationships.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { ClientCRM } from '../../components/advisor';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function AdvisorClients() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [advisorProfile, setAdvisorProfile] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadData = async () => {
    try {
      const [subscriptionRes, advisorRes] = await Promise.all([
        fetch(`${API.URL}/api/subscription`, {
          credentials: 'include',
          headers: getHeaders()
        }),
        fetch(`${API.URL}/api/advisors/me`, {
          credentials: 'include',
          headers: getHeaders()
        })
      ]);

      if (!advisorRes.ok) {
        if (advisorRes.status === 404) {
          navigate('/community/advisors/apply');
          return;
        }
        throw new Error('Failed to load advisor profile');
      }

      const [subscriptionData, advisorData] = await Promise.all([
        subscriptionRes.json(),
        advisorRes.json()
      ]);

      setSubscription(subscriptionData.subscription || subscriptionData);
      setAdvisorProfile(advisorData.advisor || advisorData);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.page}>
        <div style={styles.errorCard}>
          <AlertCircle size={32} color="#ef4444" />
          <p style={styles.errorText}>{error}</p>
          <button onClick={loadData} style={styles.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <Link to="/community/advisors/dashboard" style={styles.backLink}>
            ← Back to Dashboard
          </Link>
        </header>

        {/* Client CRM Component */}
        <ClientCRM subscription={subscription} />
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    padding: 'clamp(1rem, 4vw, 2rem)',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
  },
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
  },
  header: {
    marginBottom: '24px',
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem',
  },
  loadingCenter: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
  },
  spinner: {
    color: GOLD,
    animation: 'spin 1s linear infinite',
    marginBottom: '16px',
  },
  loadingText: {
    opacity: 0.7,
  },
  errorCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    gap: '16px',
  },
  errorText: {
    color: '#ef4444',
  },
  retryButton: {
    padding: '12px 24px',
    borderRadius: '12px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    cursor: 'pointer',
  },
};
