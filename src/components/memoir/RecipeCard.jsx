import React from 'react';
import { BookOpen, Users } from 'lucide-react';

const RecipeCard = ({ recipe }) => {
  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <BookOpen size={18} />
        <span style={styles.title}>{recipe.title}</span>
      </div>
      {recipe.linkedPersonName && (
        <div style={styles.metaRow}>
          <Users size={14} />
          <span>From {recipe.linkedPersonName}</span>
        </div>
      )}
      {recipe.story && <p style={styles.story}>{recipe.story}</p>}
      {recipe.ingredients?.length > 0 && (
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Ingredients</h4>
          <ul style={styles.list}>
            {recipe.ingredients.map((item, index) => (
              <li key={`${item.item}-${index}`}>
                {item.amount ? `${item.amount} ` : ''}{item.item}
              </li>
            ))}
          </ul>
        </div>
      )}
      {recipe.steps?.length > 0 && (
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Steps</h4>
          <ol style={styles.list}>
            {recipe.steps.map((step, index) => (
              <li key={`${step}-${index}`}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '1.25rem',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '0.75rem',
  },
  title: {
    fontWeight: 600,
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    opacity: 0.75,
    marginBottom: '0.5rem',
  },
  story: {
    fontSize: '0.9rem',
    opacity: 0.8,
    marginBottom: '0.75rem',
  },
  section: {
    marginTop: '0.75rem',
  },
  sectionTitle: {
    margin: '0 0 0.5rem',
    fontSize: '0.9rem',
  },
  list: {
    margin: 0,
    paddingLeft: '1.2rem',
    fontSize: '0.85rem',
    opacity: 0.8,
    display: 'grid',
    gap: '0.35rem',
  },
};

export default RecipeCard;
