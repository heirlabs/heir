import React, { useEffect, useState } from 'react';
import { Mail, UserPlus } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const InviteClient = () => {
  const [form, setForm] = useState({ name: '', email: '' });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [stats, setStats] = useState(null);

  const loadStats = async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/invitations/stats`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setStats(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleInvite = async () => {
    if (!form.email.trim()) {
      setStatus({ loading: false, error: 'Client email is required.', success: '' });
      return;
    }
    setStatus({ loading: true, error: '', success: '' });
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/invitations/client`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send invitation.');
      }
      setStatus({ loading: false, error: '', success: 'Client invited successfully.' });
      setForm({ name: '', email: '' });
    } catch (err) {
      setStatus({ loading: false, error: err.message, success: '' });
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.icon}>
          <UserPlus size={18} />
        </div>
        <div>
          <h3 style={styles.title}>Invite a Client</h3>
          <p style={styles.subtitle}>Send a Memoir invitation to a single client.</p>
        </div>
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>Client name</label>
        <input
          style={styles.input}
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Client full name"
        />
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>Client email</label>
        <div style={styles.inputIconRow}>
          <Mail size={16} />
          <input
            type="email"
            style={styles.input}
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="email@example.com"
          />
        </div>
      </div>
      <button type="button" style={styles.primaryButton} onClick={handleInvite} disabled={status.loading}>
        {status.loading ? 'Sending...' : 'Send Client Invite'}
      </button>
      {status.error && <p style={styles.error}>{status.error}</p>}
      {status.success && <p style={styles.success}>{status.success}</p>}
      {stats && (
        <div style={styles.statsRow}>
          <span>Invites sent: {stats.total}</span>
          <span>Accepted: {stats.accepted}</span>
          <span>Acceptance: {stats.acceptanceRate}%</span>
        </div>
      )}
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '1.5rem',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  icon: {
    width: '42px',
    height: '42px',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#cfb53b',
  },
  title: {
    margin: 0,
    fontSize: '1.05rem',
  },
  subtitle: {
    margin: 0,
    opacity: 0.7,
    fontSize: '0.85rem',
  },
  fieldGroup: {
    display: 'grid',
    gap: '0.5rem',
    marginBottom: '0.9rem',
  },
  label: {
    fontSize: '0.8rem',
    opacity: 0.7,
  },
  input: {
    flex: 1,
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  inputIconRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.2rem 0.4rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
  },
  primaryButton: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.4)',
    color: '#cfb53b',
    cursor: 'pointer',
  },
  error: {
    color: '#f87171',
    marginTop: '0.75rem',
  },
  success: {
    color: '#4ade80',
    marginTop: '0.75rem',
  },
  statsRow: {
    marginTop: '1rem',
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    opacity: 0.7,
  },
};

export default InviteClient;
