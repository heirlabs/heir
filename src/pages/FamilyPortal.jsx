import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { API } from '../config';
import { CsrfService } from '../services/csrf';
import { VaultService } from '../services/vault';
import { Users, Mail, CheckCircle } from 'lucide-react';

const FamilyPortal = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('invite');
  const [invite, setInvite] = useState(null);
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const loadInvite = async () => {
      if (!token) return;
      setStatus({ loading: true, error: '', success: '' });
      try {
        const response = await fetch(`${API.URL}/api/memoir/invitations/${token}`, {
          credentials: 'include',
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Invitation not found.');
        }
        setInvite(data.invitation);
      } catch (err) {
        setStatus({ loading: false, error: err.message, success: '' });
      } finally {
        setStatus((prev) => ({ ...prev, loading: false }));
      }
    };

    const loadSession = async () => {
      try {
        const user = await VaultService.checkSession();
        setLoggedIn(!!user);
      } catch {
        setLoggedIn(false);
      }
    };

    loadInvite();
    loadSession();
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;
    setStatus({ loading: true, error: '', success: '' });
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/invitations/${token}/accept`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to accept invitation.');
      }
      setStatus({ loading: false, error: '', success: 'Invitation accepted. Welcome to Memoir.' });
    } catch (err) {
      setStatus({ loading: false, error: err.message, success: '' });
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <Users size={24} />
          <h1 style={styles.title}>Family Portal</h1>
        </div>
        {!token && <p style={styles.subtitle}>Missing invitation token.</p>}
        {status.loading && <p style={styles.subtitle}>Loading invitation...</p>}
        {status.error && <p style={styles.error}>{status.error}</p>}
        {invite && (
          <>
            <p style={styles.subtitle}>
              You have been invited to join a Memoir family circle.
            </p>
            <div style={styles.meta}>
              <Mail size={16} />
              <span>{invite.inviteeEmail}</span>
            </div>
            <p style={styles.body}>
              As a family member, you can contribute to the Family Tree and share recipes or memories that
              have been marked as shared.
            </p>
            {!loggedIn && (
              <p style={styles.notice}>
                Please log in to accept this invitation.
              </p>
            )}
            {loggedIn && (
              <button
                type="button"
                style={styles.acceptButton}
                onClick={handleAccept}
                disabled={status.loading}
              >
                <CheckCircle size={16} />
                {status.loading ? 'Accepting...' : 'Accept Invitation'}
              </button>
            )}
          </>
        )}
        {status.success && <p style={styles.success}>{status.success}</p>}
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    fontFamily: 'Inter, sans-serif',
  },
  card: {
    maxWidth: '520px',
    width: '100%',
    background: 'var(--color-surface)',
    borderRadius: '20px',
    padding: '2rem',
    border: '1px solid var(--color-border)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  title: {
    margin: 0,
    fontSize: '1.5rem',
  },
  subtitle: {
    opacity: 0.7,
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    margin: '1rem 0',
    fontSize: '0.9rem',
  },
  body: {
    opacity: 0.8,
    lineHeight: 1.6,
  },
  notice: {
    marginTop: '1rem',
    color: '#cfb53b',
  },
  acceptButton: {
    marginTop: '1rem',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.4)',
    color: '#cfb53b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  error: {
    color: '#f87171',
  },
  success: {
    color: '#4ade80',
    marginTop: '1rem',
  },
};

export default FamilyPortal;
