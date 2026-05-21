import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const SUGGESTED_NAMES = [
  'Legacy',
  'Memoir',
  'Memoria',
  'Guardian',
  'Chronicle',
  'Keeper',
  'Heritage',
  'Sentinel',
];

const NameAgentModal = ({ onComplete, onClose }) => {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a name for your companion');
      return;
    }
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (name.trim().length > 50) {
      setError('Name must be 50 characters or less');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await CsrfService.initialize();
      const csrfHeaders = await CsrfService.getHeaders(false);
      if (!csrfHeaders['x-csrf-token']) {
        throw new Error('CSRF token unavailable - please refresh the page');
      }
      const response = await fetch(`${API.URL}/api/memoir/setup`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders,
        },
        body: JSON.stringify({ agentName: name.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Retry with fresh CSRF token
        if (response.status === 403 && data.code === 'CSRF_VALIDATION_FAILED') {
          await CsrfService.initialize();
          const retryHeaders = await CsrfService.getHeaders(false);
          if (!retryHeaders['x-csrf-token']) {
            throw new Error('CSRF token unavailable - please refresh the page');
          }
          const retryResponse = await fetch(`${API.URL}/api/memoir/setup`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...retryHeaders,
            },
            body: JSON.stringify({ agentName: name.trim() }),
          });
          const retryData = await retryResponse.json();
          if (!retryResponse.ok) {
            throw new Error(retryData.error || 'Failed to save name');
          }
          onComplete(retryData.agentName);
          return;
        }
        throw new Error(data.error || 'Failed to save name');
      }

      onComplete(data.agentName);
    } catch (err) {
      setError(err.message || 'Failed to save name');
    } finally {
      setSaving(false);
    }
  };

  const selectSuggestion = (suggestion) => {
    setName(suggestion);
    setError('');
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <button
          type="button"
          onClick={onClose}
          style={styles.closeButton}
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Sparkles size={32} color="#cfb53b" />
          </div>
          <h2 style={styles.title}>Name Your Memoir Companion</h2>
          <p style={styles.subtitle}>
            Give your Memoir AI a name. This companion will learn your values, stories, and wishes
            to preserve your legacy for generations to come.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor="agentName" style={styles.label}>
              Companion Name
            </label>
            <input
              id="agentName"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Enter a name..."
              style={styles.input}
              maxLength={50}
              autoFocus
            />
            {error && <p style={styles.error}>{error}</p>}
          </div>

          <div style={styles.suggestions}>
            <p style={styles.suggestionsLabel}>Suggestions:</p>
            <div style={styles.suggestionChips}>
              {SUGGESTED_NAMES.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => selectSuggestion(suggestion)}
                  style={{
                    ...styles.chip,
                    ...(name === suggestion ? styles.chipActive : {}),
                  }}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} style={styles.submit}>
            {saving ? 'Creating...' : 'Create My Companion'}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '1rem',
  },
  modal: {
    background: 'linear-gradient(145deg, #1a1a2e 0%, #0f0f1a 100%)',
    borderRadius: '20px',
    padding: '2rem',
    maxWidth: '480px',
    width: '100%',
    position: 'relative',
    border: '1px solid rgba(207, 181, 59, 0.2)',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
  },
  closeButton: {
    position: 'absolute',
    top: '1rem',
    right: '1rem',
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '50%',
    padding: '0.5rem',
    cursor: 'pointer',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem',
  },
  iconCircle: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    background: 'rgba(207, 181, 59, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem',
  },
  title: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 700,
    color: 'var(--color-text)',
  },
  subtitle: {
    margin: '0.75rem 0 0',
    fontSize: '0.95rem',
    color: 'var(--color-text)',
    lineHeight: 1.5,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--color-text)',
  },
  input: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '0.9rem 1rem',
    fontSize: '1rem',
    color: 'var(--color-text)',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  error: {
    margin: 0,
    fontSize: '0.85rem',
    color: '#ff6b6b',
  },
  suggestions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  suggestionsLabel: {
    margin: 0,
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
  },
  suggestionChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  chip: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    padding: '0.4rem 0.9rem',
    fontSize: '0.85rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  chipActive: {
    background: 'rgba(207, 181, 59, 0.2)',
    borderColor: '#cfb53b',
    color: '#cfb53b',
  },
  submit: {
    background: 'linear-gradient(135deg, #b29345 0%, #cfb53b 100%)',
    border: 'none',
    borderRadius: '12px',
    padding: '0.9rem',
    fontSize: '1rem',
    fontWeight: 600,
    color: '#0a0a0a',
    cursor: 'pointer',
    marginTop: '0.5rem',
    transition: 'opacity 0.2s',
  },
};

export default NameAgentModal;
