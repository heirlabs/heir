import React, { useMemo, useState } from 'react';
import { Users, UserPlus, Heart, Save, Mail } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const relationshipOptions = [
  'Self',
  'Mother',
  'Father',
  'Spouse',
  'Partner',
  'Child',
  'Sibling',
  'Grandparent',
  'Grandchild',
  'Aunt/Uncle',
  'Cousin',
  'Friend',
  'Other',
];

const FamilyTreeBuilder = ({ onSaved }) => {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    relationship: 'Mother',
    email: '',
    birthDate: '',
    isLiving: true,
    story: '',
  });

  const prompt = useMemo(() => {
    const prompts = [
      'Let’s map out your family. Who would you like to add first?',
      'What is their name?',
      'How are they related to you?',
      'Is this person still living?',
      'Do you want to add an email for invitations?',
      'Anything special you want to note about them?',
    ];
    return prompts[step] || prompts[prompts.length - 1];
  }, [step]);

  const updateForm = (updates) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setSuccess('');
    setError('');
  };

  const handleNext = () => {
    setStep((prev) => Math.min(prev + 1, 5));
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const resetForm = () => {
    setForm({
      name: '',
      relationship: 'Mother',
      email: '',
      birthDate: '',
      isLiving: true,
      story: '',
    });
    setStep(0);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError('Please enter a name.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/family-tree`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          relationship: form.relationship,
          email: form.email.trim() || null,
          birthDate: form.birthDate || null,
          isLiving: form.isLiving,
          story: form.story.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save family member.');
      }
      setSuccess('Family member added to your tree.');
      if (onSaved) onSaved();
      resetForm();
    } catch (err) {
      setError(err.message || 'Unable to save family member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.icon}>
          <Users size={20} />
        </div>
        <div>
          <h3 style={styles.title}>Memoir Guided Family Tree</h3>
          <p style={styles.subtitle}>Let Memoir capture your family history step by step.</p>
        </div>
      </div>

      <div style={styles.prompt}>
        <Heart size={16} />
        <span>{prompt}</span>
      </div>

      <div style={styles.form}>
        {step === 0 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Start with</label>
            <select
              value={form.relationship}
              onChange={(e) => updateForm({ relationship: e.target.value })}
              style={styles.select}
            >
              {relationshipOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <button type="button" style={styles.nextButton} onClick={handleNext}>
              Continue
            </button>
          </div>
        )}

        {step === 1 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => updateForm({ name: e.target.value })}
              placeholder="Enter their full name"
              style={styles.input}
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
            <label style={styles.label}>Relationship</label>
            <select
              value={form.relationship}
              onChange={(e) => updateForm({ relationship: e.target.value })}
              style={styles.select}
            >
              {relationshipOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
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
            <label style={styles.label}>Living status</label>
            <div style={styles.toggleRow}>
              <button
                type="button"
                onClick={() => updateForm({ isLiving: true })}
                style={{
                  ...styles.toggleButton,
                  ...(form.isLiving ? styles.toggleActive : {}),
                }}
              >
                Living
              </button>
              <button
                type="button"
                onClick={() => updateForm({ isLiving: false })}
                style={{
                  ...styles.toggleButton,
                  ...(!form.isLiving ? styles.toggleActive : {}),
                }}
              >
                In Memoriam
              </button>
            </div>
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

        {step === 4 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Invitation email (optional)</label>
            <div style={styles.inputIconRow}>
              <Mail size={16} />
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateForm({ email: e.target.value })}
                placeholder="name@email.com"
                style={styles.input}
              />
            </div>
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

        {step >= 5 && (
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Story note</label>
            <textarea
              value={form.story}
              onChange={(e) => updateForm({ story: e.target.value })}
              placeholder="Share a short memory or detail about them..."
              style={styles.textarea}
              rows={4}
            />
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
                {saving ? 'Saving...' : 'Save Member'}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      <div style={styles.footer}>
        <UserPlus size={14} />
        <span>Memoir will use this to build your Family Tree and invitations.</span>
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
  select: {
    width: '100%',
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  toggleRow: {
    display: 'flex',
    gap: '0.5rem',
  },
  toggleButton: {
    flex: 1,
    padding: '0.6rem 0.8rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    cursor: 'pointer',
  },
  toggleActive: {
    borderColor: 'rgba(207,181,59,0.4)',
    color: '#cfb53b',
    background: 'rgba(207,181,59,0.1)',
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
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '1.25rem',
    fontSize: '0.8rem',
    opacity: 0.6,
  },
};

export default FamilyTreeBuilder;
