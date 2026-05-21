import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { API } from '../../config';

const DailyPrompt = ({ onPromptChange }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchPrompt = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/memoir/prompt`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setPrompt(data.prompt);
        if (onPromptChange) {
          onPromptChange(data.prompt);
        }
      }
    } catch (error) {
      console.error('Failed to load Memoir prompt:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrompt();
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Daily Prompt</h3>
        <button
          type="button"
          onClick={fetchPrompt}
          disabled={loading}
          style={styles.refreshButton}
        >
          <RefreshCw size={16} />
          {loading ? 'Loading' : 'New prompt'}
        </button>
      </div>
      <p style={styles.prompt}>{prompt || 'Loading prompt...'}</p>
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
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.75rem',
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
  },
  refreshButton: {
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    padding: '0.35rem 0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer',
  },
  prompt: {
    margin: 0,
    fontSize: '0.95rem',
    opacity: 0.85,
  },
};

export default DailyPrompt;
