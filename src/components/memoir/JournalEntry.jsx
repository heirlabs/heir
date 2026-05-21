import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const JournalEntry = ({ prompt, onSaved }) => {
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('neutral');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submitEntry = async () => {
    if (!content.trim()) {
      setError('Please write a journal entry.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      // Ensure we have a fresh CSRF token
      const csrfHeaders = await CsrfService.getHeaders(true);
      const headers = {
        'Content-Type': 'application/json',
        ...csrfHeaders,
      };
      const response = await fetch(`${API.URL}/api/memoir/journal`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          content: content.trim(),
          mood,
          promptUsed: prompt || '',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        // If CSRF error, try to refresh token and retry once
        if (response.status === 403 && data.code === 'CSRF_VALIDATION_FAILED') {
          await CsrfService.initialize();
          const retryHeaders = await CsrfService.getHeaders(true);
          const retryResponse = await fetch(`${API.URL}/api/memoir/journal`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', ...retryHeaders },
            body: JSON.stringify({ content: content.trim(), mood, promptUsed: prompt || '' }),
          });
          const retryData = await retryResponse.json();
          if (!retryResponse.ok) {
            throw new Error(retryData.error || 'Failed to save journal');
          }
          setContent('');
          if (onSaved) onSaved(retryData.entry);
          return;
        }
        throw new Error(data.error || 'Failed to save journal');
      }
      setContent('');
      if (onSaved) {
        onSaved(data.entry);
      }
    } catch (err) {
      setError(err.message || 'Failed to save journal');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Journal Entry</h3>
      <div style={styles.fieldRow}>
        <label style={styles.label}>Mood</label>
        <select
          value={mood}
          onChange={(event) => setMood(event.target.value)}
          style={styles.select}
        >
          <option value="neutral">Neutral</option>
          <option value="happy">Happy</option>
          <option value="reflective">Reflective</option>
          <option value="grateful">Grateful</option>
          <option value="anxious">Anxious</option>
          <option value="hopeful">Hopeful</option>
        </select>
      </div>
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Write a reflection, story, or thought..."
        style={styles.textarea}
      />
      {error && <p style={styles.error}>{error}</p>}
      <button type="button" onClick={submitEntry} disabled={saving} style={styles.submit}>
        <Send size={16} />
        {saving ? 'Saving...' : 'Save Entry'}
      </button>
    </div>
  );
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1.25rem',
    color: 'var(--color-text)',
  },
  title: {
    marginTop: 0,
    marginBottom: '0.75rem',
  },
  fieldRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  label: {
    fontSize: '0.9rem',
    opacity: 0.8,
  },
  select: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.35rem 0.5rem',
    color: 'var(--color-text)',
  },
  textarea: {
    width: '100%',
    minHeight: '140px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '0.75rem',
    color: 'var(--color-text)',
    marginBottom: '0.75rem',
    resize: 'vertical',
  },
  error: {
    color: '#ff6b6b',
    marginBottom: '0.5rem',
  },
  submit: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)',
    color: '#0a0a0a',
    border: 'none',
    borderRadius: '10px',
    padding: '0.5rem 1rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer',
  },
};

export default JournalEntry;
