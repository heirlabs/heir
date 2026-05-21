import React, { useEffect, useState } from 'react';
import { Mail, UserPlus } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const InviteFamily = () => {
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [stats, setStats] = useState(null);

  const loadMembers = async () => {
    try {
      const response = await fetch(`${API.URL}/api/memoir/family-tree`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setMembers(data.members || []);
      }
    } catch {
      // ignore, invitation still works with manual input
    }
  };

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
    loadMembers();
    loadStats();
  }, []);

  const handleInvite = async () => {
    if (!email.trim()) {
      setStatus({ loading: false, error: 'Email is required.', success: '' });
      return;
    }
    setStatus({ loading: true, error: '', success: '' });
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/invitations/family`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          relationship: relationship.trim(),
          familyTreeMemberId: selectedMember || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send invitation.');
      }
      setStatus({ loading: false, error: '', success: 'Invitation sent!' });
      setEmail('');
      setRelationship('');
      setName('');
      setSelectedMember('');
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
          <h3 style={styles.title}>Invite Family</h3>
          <p style={styles.subtitle}>Invite loved ones to shared Memoir features.</p>
        </div>
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Family Tree member (optional)</label>
        <select
          value={selectedMember}
          onChange={(e) => setSelectedMember(e.target.value)}
          style={styles.select}
        >
          <option value="">Select a member</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name} · {member.relationship}
            </option>
          ))}
        </select>
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Name</label>
        <input
          style={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Family member name"
        />
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Relationship</label>
        <input
          style={styles.input}
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          placeholder="e.g., sister, cousin"
        />
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Email</label>
        <div style={styles.inputIconRow}>
          <Mail size={16} />
          <input
            type="email"
            style={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
          />
        </div>
      </div>

      <button type="button" style={styles.primaryButton} onClick={handleInvite} disabled={status.loading}>
        {status.loading ? 'Sending...' : 'Send Invitation'}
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
  select: {
    width: '100%',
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

export default InviteFamily;
