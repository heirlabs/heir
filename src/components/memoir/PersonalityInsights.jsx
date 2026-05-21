import React, { useEffect, useState } from 'react';
import { Brain } from 'lucide-react';
import { API } from '../../config';

const PersonalityInsights = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/memoir/insights`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        setSummary(data.summary);
      }
    } catch (error) {
      console.error('Failed to load Memoir insights:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const renderList = (items) => {
    if (!items || items.length === 0) return <p style={styles.empty}>Not enough data yet.</p>;
    return (
      <ul style={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Brain size={18} />
        <h3 style={styles.title}>Personality Insights</h3>
      </div>
      {loading && <p style={styles.status}>Summarizing your insights...</p>}
      {!loading && summary && (
        <div style={styles.grid}>
          <div>
            <h4 style={styles.sectionTitle}>Values</h4>
            {renderList(summary.values)}
          </div>
          <div>
            <h4 style={styles.sectionTitle}>Memories</h4>
            {renderList(summary.memories)}
          </div>
          <div>
            <h4 style={styles.sectionTitle}>Relationships</h4>
            {renderList(summary.relationships)}
          </div>
          <div>
            <h4 style={styles.sectionTitle}>Wishes</h4>
            {renderList(summary.wishes)}
          </div>
        </div>
      )}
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
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  title: {
    margin: 0,
  },
  status: {
    opacity: 0.8,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '0.75rem',
  },
  sectionTitle: {
    marginTop: 0,
  },
  list: {
    margin: 0,
    paddingLeft: '1.1rem',
    opacity: 0.85,
  },
  empty: {
    opacity: 0.7,
  },
};

export default PersonalityInsights;
