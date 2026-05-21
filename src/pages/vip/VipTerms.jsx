/**
 * VipTerms Page
 * 
 * VIP Professional terms and conditions acceptance.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  ChevronLeft,
  Check,
  Loader2,
  AlertCircle,
  Shield
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function VipTerms() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState(null);
  const [terms, setTerms] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [checkbox, setCheckbox] = useState(false);

  useEffect(() => {
    loadTerms();
    checkStatus();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadTerms = async () => {
    try {
      const response = await fetch(`${API.VIP}/terms`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load terms');
      }

      const data = await response.json();
      setTerms(data);
    } catch (err) {
      console.error('Failed to load terms:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    try {
      const response = await fetch(`${API.VIP}/me`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        if (data.certification?.termsAccepted) {
          setAccepted(true);
        }
      }
    } catch (err) {
      console.error('Failed to check status:', err);
    }
  };

  const acceptTerms = async () => {
    if (!checkbox || accepting) return;

    setAccepting(true);
    setError(null);

    try {
      const response = await fetch(`${API.VIP}/terms/accept`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to accept terms');
      }

      setAccepted(true);
      setTimeout(() => {
        navigate('/vip', { state: { message: 'Terms accepted! Your VIP certification is being processed.' } });
      }, 1500);
    } catch (err) {
      console.error('Failed to accept terms:', err);
      setError(err.message);
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading terms...</p>
        </div>
      </div>
    );
  }

  if (accepted) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <header style={styles.header}>
            <button onClick={() => navigate('/vip')} style={styles.backButton}>
              <ChevronLeft size={20} />
              Back to VIP
            </button>
          </header>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={styles.acceptedCard}
          >
            <div style={styles.acceptedIcon}>
              <Check size={32} color="#22c55e" />
            </div>
            <h2 style={styles.acceptedTitle}>Terms Accepted</h2>
            <p style={styles.acceptedText}>
              You have accepted the VIP Professional Terms and Conditions.
            </p>
            <button onClick={() => navigate('/vip')} style={styles.continueButton}>
              Continue to VIP Dashboard
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <button onClick={() => navigate('/vip')} style={styles.backButton}>
            <ChevronLeft size={20} />
            Back to VIP
          </button>
          <div style={styles.headerContent}>
            <FileText size={28} color={GOLD} />
            <div>
              <h1 style={styles.title}>{terms?.title || 'VIP Professional Terms'}</h1>
              <p style={styles.subtitle}>
                Version {terms?.version} • Last updated: {terms?.lastUpdated}
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={styles.dismissButton}>×</button>
          </div>
        )}

        {/* Terms Content */}
        <div style={styles.termsCard}>
          <div style={styles.termsScroll}>
            {terms?.sections?.map((section, idx) => (
              <div key={idx} style={styles.section}>
                <h3 style={styles.sectionTitle}>{section.title}</h3>
                <div style={styles.sectionContent}>
                  {section.content.split('\n').map((para, pIdx) => (
                    para.trim() && <p key={pIdx} style={styles.paragraph}>{para}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Important Notice */}
          <div style={styles.notice}>
            <Shield size={20} color={GOLD} />
            <div>
              <strong>Important:</strong> By accepting these terms, you acknowledge that you have read, 
              understood, and agree to be bound by all provisions contained herein.
            </div>
          </div>

          {/* Checkbox */}
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={checkbox}
              onChange={(e) => setCheckbox(e.target.checked)}
              style={styles.checkbox}
            />
            <div style={styles.customCheckbox}>
              {checkbox && <Check size={14} color="#0a0a0a" />}
            </div>
            <span>
              I have read and agree to the VIP Professional Terms and Conditions
            </span>
          </label>

          {/* Accept Button */}
          <button
            onClick={acceptTerms}
            disabled={!checkbox || accepting}
            style={{
              ...styles.acceptButton,
              opacity: !checkbox || accepting ? 0.5 : 1,
              cursor: !checkbox || accepting ? 'not-allowed' : 'pointer',
            }}
          >
            {accepting ? (
              <>
                <Loader2 size={18} style={styles.buttonSpinner} />
                Accepting...
              </>
            ) : (
              <>
                <Check size={18} />
                Accept Terms
              </>
            )}
          </button>
        </div>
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
    maxWidth: '800px',
    margin: '0 auto',
  },
  header: {
    marginBottom: '1.5rem',
  },
  backButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginBottom: '12px',
    padding: '8px 0',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  title: {
    margin: 0,
    fontSize: 'clamp(1.4rem, 4vw, 1.8rem)',
    fontWeight: 700,
  },
  subtitle: {
    margin: '4px 0 0',
    opacity: 0.7,
    fontSize: '0.95rem',
  },
  termsCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '24px',
  },
  termsScroll: {
    maxHeight: '50vh',
    overflowY: 'auto',
    paddingRight: '16px',
    marginBottom: '20px',
  },
  section: {
    marginBottom: '24px',
    paddingBottom: '24px',
    borderBottom: '1px solid var(--color-border)',
  },
  sectionTitle: {
    margin: '0 0 12px',
    fontSize: '1.1rem',
    fontWeight: 600,
    color: GOLD,
  },
  sectionContent: {},
  paragraph: {
    margin: '0 0 12px',
    opacity: 0.85,
    lineHeight: 1.7,
    fontSize: '0.95rem',
  },
  notice: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '16px',
    background: 'rgba(207, 181, 59, 0.08)',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    borderRadius: '12px',
    marginBottom: '20px',
    fontSize: '0.9rem',
    lineHeight: 1.5,
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    marginBottom: '20px',
    fontSize: '0.95rem',
  },
  checkbox: {
    position: 'absolute',
    opacity: 0,
    width: 0,
    height: 0,
  },
  customCheckbox: {
    width: '24px',
    height: '24px',
    borderRadius: '6px',
    border: `2px solid ${GOLD}`,
    background: 'rgba(207, 181, 59, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  acceptButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '16px',
    borderRadius: '14px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    fontSize: '1rem',
    fontWeight: 600,
    transition: 'all 0.2s ease',
  },
  buttonSpinner: {
    animation: 'spin 1s linear infinite',
  },
  acceptedCard: {
    background: 'rgba(34, 197, 94, 0.05)',
    border: '1px solid rgba(34, 197, 94, 0.2)',
    borderRadius: '20px',
    padding: '40px',
    textAlign: 'center',
  },
  acceptedIcon: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: 'rgba(34, 197, 94, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
  },
  acceptedTitle: {
    margin: '0 0 12px',
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#22c55e',
  },
  acceptedText: {
    margin: '0 0 24px',
    opacity: 0.8,
  },
  continueButton: {
    padding: '14px 28px',
    borderRadius: '14px',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    color: '#22c55e',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '12px',
    marginBottom: '16px',
    color: '#ef4444',
  },
  dismissButton: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0 4px',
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
};
