import React, { useEffect, useState } from 'react';
import { Calendar, Send } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const TimeCapsule = () => {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({
    recipientId: '',
    recipientEmail: '',
    deliveryDate: '',
    message: '',
  });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });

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
      // ignore
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleSubmit = async () => {
    if (!form.message.trim()) {
      setStatus({ loading: false, error: 'Please write a message.', success: '' });
      return;
    }
    if (!form.deliveryDate) {
      setStatus({ loading: false, error: 'Choose a delivery date.', success: '' });
      return;
    }
    setStatus({ loading: true, error: '', success: '' });
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/time-capsules`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          recipientId: form.recipientId || null,
          recipientEmail: form.recipientEmail.trim() || null,
          deliveryDate: form.deliveryDate,
          content: form.message.trim(),
          contentType: 'text',
          deliveryTrigger: 'date',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to schedule time capsule.');
      }
      setStatus({ loading: false, error: '', success: 'Time capsule scheduled.' });
      setForm({ recipientId: '', recipientEmail: '', deliveryDate: '', message: '' });
    } catch (err) {
      setStatus({ loading: false, error: err.message, success: '' });
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.icon}>
          <Calendar size={18} />
        </div>
        <div>
          <h3 style={styles.title}>Time Capsule</h3>
          <p style={styles.subtitle}>Schedule a message for a future date.</p>
        </div>
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Recipient (optional)</label>
        <select
          value={form.recipientId}
          onChange={(e) => setForm((prev) => ({ ...prev, recipientId: e.target.value }))}
          style={styles.select}
        >
          <option value="">Select from Family Tree</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name} · {member.relationship}
            </option>
          ))}
        </select>
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Recipient email (optional)</label>
        <input
          type="email"
          style={styles.input}
          value={form.recipientEmail}
          onChange={(e) => setForm((prev) => ({ ...prev, recipientEmail: e.target.value }))}
          placeholder="email@example.com"
        />
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Delivery date</label>
        <input
          type="date"
          style={styles.input}
          value={form.deliveryDate}
          onChange={(e) => setForm((prev) => ({ ...prev, deliveryDate: e.target.value }))}
        />
      </div>

      <div style={styles.fieldGroup}>
        <label style={styles.label}>Message</label>
        <textarea
          rows={4}
          style={styles.textarea}
          value={form.message}
          onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          placeholder="Write a message to be delivered later..."
        />
      </div>

      <button type="button" style={styles.primaryButton} onClick={handleSubmit} disabled={status.loading}>
        <Send size={16} />
        {status.loading ? 'Scheduling...' : 'Schedule Message'}
      </button>

      {status.error && <p style={styles.error}>{status.error}</p>}
      {status.success && <p style={styles.success}>{status.success}</p>}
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
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  textarea: {
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    resize: 'vertical',
  },
  select: {
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  primaryButton: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.4)',
    color: '#cfb53b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  error: {
    color: '#f87171',
    marginTop: '0.75rem',
  },
  success: {
    color: '#4ade80',
    marginTop: '0.75rem',
  },
};

export default TimeCapsule;
