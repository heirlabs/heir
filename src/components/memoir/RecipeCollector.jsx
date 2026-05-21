import React, { useMemo, useState } from 'react';
import { BookOpen, Sparkles, Save } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const RecipeCollector = () => {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    title: '',
    taughtBy: '',
    story: '',
    ingredientsText: '',
    stepsText: '',
    shareWithFamily: true,
  });

  const prompt = useMemo(() => {
    const prompts = [
      'Which family recipe would you like to preserve?',
      'Who taught you this recipe?',
      'Share the story behind it.',
      'List the ingredients (one per line).',
      'Describe the steps (one per line).',
    ];
    return prompts[step] || prompts[prompts.length - 1];
  }, [step]);

  const updateForm = (updates) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setError('');
    setSuccess('');
  };

  const handleNext = () => setStep((prev) => Math.min(prev + 1, 4));
  const handleBack = () => setStep((prev) => Math.max(prev - 1, 0));

  const parseIngredients = (text) =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ item: line, amount: '' }));

  const parseSteps = (text) =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

  const handleSave = async () => {
    if (!form.title.trim()) {
      setError('Please enter a recipe title.');
      return;
    }
    setSaving(true);
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/recipes`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          story: form.story.trim(),
          linkedPersonName: form.taughtBy.trim(),
          ingredients: parseIngredients(form.ingredientsText),
          steps: parseSteps(form.stepsText),
          isSharedWithFamily: form.shareWithFamily,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save recipe.');
      }
      setSuccess('Recipe saved in your Legacy Kitchen.');
      setStep(0);
      setForm({
        title: '',
        taughtBy: '',
        story: '',
        ingredientsText: '',
        stepsText: '',
        shareWithFamily: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to save recipe.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.icon}>
          <BookOpen size={20} />
        </div>
        <div>
          <h3 style={styles.title}>Legacy Kitchen Recipes</h3>
          <p style={styles.subtitle}>Memoir captures recipes through a guided interview.</p>
        </div>
      </div>

      <div style={styles.prompt}>
        <Sparkles size={16} />
        <span>{prompt}</span>
      </div>

      <div style={styles.form}>
        {step === 0 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Recipe title</label>
            <input
              style={styles.input}
              value={form.title}
              onChange={(e) => updateForm({ title: e.target.value })}
              placeholder="e.g., Abuela Rosa's Tamales"
            />
            <button type="button" style={styles.nextButton} onClick={handleNext}>
              Continue
            </button>
          </div>
        )}

        {step === 1 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Who taught you?</label>
            <input
              style={styles.input}
              value={form.taughtBy}
              onChange={(e) => updateForm({ taughtBy: e.target.value })}
              placeholder="Name or relationship"
            />
            <div style={styles.stepActions}>
              <button type="button" style={styles.secondaryButton} onClick={handleBack}>
                Back
              </button>
              <button type="button" style={styles.nextButton} onClick={handleNext}>
                Next
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Story & memory</label>
            <textarea
              style={styles.textarea}
              rows={4}
              value={form.story}
              onChange={(e) => updateForm({ story: e.target.value })}
              placeholder="Share the memory behind this recipe..."
            />
            <div style={styles.stepActions}>
              <button type="button" style={styles.secondaryButton} onClick={handleBack}>
                Back
              </button>
              <button type="button" style={styles.nextButton} onClick={handleNext}>
                Next
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Ingredients</label>
            <textarea
              style={styles.textarea}
              rows={5}
              value={form.ingredientsText}
              onChange={(e) => updateForm({ ingredientsText: e.target.value })}
              placeholder="Each line becomes an ingredient"
            />
            <div style={styles.stepActions}>
              <button type="button" style={styles.secondaryButton} onClick={handleBack}>
                Back
              </button>
              <button type="button" style={styles.nextButton} onClick={handleNext}>
                Next
              </button>
            </div>
          </div>
        )}

        {step >= 4 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Steps</label>
            <textarea
              style={styles.textarea}
              rows={5}
              value={form.stepsText}
              onChange={(e) => updateForm({ stepsText: e.target.value })}
              placeholder="Each line becomes a step"
            />
            <label style={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={form.shareWithFamily}
                onChange={(e) => updateForm({ shareWithFamily: e.target.checked })}
              />
              Share this recipe with family members
            </label>
            <div style={styles.stepActions}>
              <button type="button" style={styles.secondaryButton} onClick={handleBack}>
                Back
              </button>
              <button
                type="button"
                style={styles.primaryButton}
                onClick={handleSave}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Recipe'}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}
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
    gap: '1rem',
    alignItems: 'center',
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
    fontSize: '1.1rem',
  },
  subtitle: {
    margin: 0,
    opacity: 0.7,
    fontSize: '0.85rem',
  },
  prompt: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'rgba(207,181,59,0.12)',
    border: '1px solid rgba(207,181,59,0.2)',
    color: '#cfb53b',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    marginBottom: '1.25rem',
  },
  form: {
    display: 'grid',
    gap: '1rem',
  },
  fieldGroup: {
    display: 'grid',
    gap: '0.75rem',
  },
  label: {
    fontSize: '0.85rem',
    opacity: 0.7,
  },
  input: {
    width: '100%',
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  textarea: {
    width: '100%',
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    resize: 'vertical',
  },
  checkboxRow: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
    fontSize: '0.85rem',
    opacity: 0.8,
  },
  stepActions: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '0.75rem',
  },
  primaryButton: {
    flex: 1,
    padding: '0.7rem 1rem',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.4)',
    color: '#cfb53b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    justifyContent: 'center',
  },
  secondaryButton: {
    flex: 1,
    padding: '0.7rem 1rem',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    cursor: 'pointer',
  },
  nextButton: {
    padding: '0.6rem 1rem',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.35)',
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
};

export default RecipeCollector;
