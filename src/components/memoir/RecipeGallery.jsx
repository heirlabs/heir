import React, { useEffect, useState } from 'react';
import { API } from '../../config';
import { RefreshCcw } from 'lucide-react';
import RecipeCard from './RecipeCard';

const RecipeGallery = () => {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRecipes = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API.URL}/api/memoir/recipes`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load recipes.');
      }
      setRecipes(data.recipes || []);
    } catch (err) {
      setError(err.message || 'Unable to load recipes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h3 style={styles.title}>Recipe Gallery</h3>
        <button type="button" style={styles.refreshButton} onClick={loadRecipes}>
          <RefreshCcw size={14} />
          Refresh
        </button>
      </div>
      {loading && <p style={styles.statusText}>Loading recipes...</p>}
      {error && <p style={styles.error}>{error}</p>}
      {!loading && !error && recipes.length === 0 && (
        <p style={styles.statusText}>No recipes yet. Add your first family dish.</p>
      )}
      <div style={styles.grid}>
        {recipes.map((recipe) => (
          <RecipeCard key={recipe._id} recipe={recipe} />
        ))}
      </div>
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
    justifyContent: 'space-between',
    marginBottom: '1rem',
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
  },
  refreshButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.4rem 0.7rem',
    borderRadius: '999px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
  },
  statusText: {
    opacity: 0.6,
    fontSize: '0.9rem',
  },
  error: {
    color: '#f87171',
  },
  grid: {
    display: 'grid',
    gap: '1rem',
    marginTop: '1rem',
  },
};

export default RecipeGallery;
