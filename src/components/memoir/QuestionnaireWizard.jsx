import React, { useEffect, useState } from 'react';
import { CheckCircle, ClipboardList } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const CATEGORY_LABELS = {
  family: 'Family & Relationships',
  values: 'Core Values',
  memories: 'Life Memories',
  wishes: 'Legacy Wishes',
  personality: 'Personality & Preferences',
  estate: 'Estate Intentions',
};

const QuestionnaireWizard = () => {
  const [category, setCategory] = useState('family');
  const [questionnaire, setQuestionnaire] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchQuestionnaire = async (selectedCategory) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `${API.URL}/api/memoir/questionnaire/${selectedCategory}`,
        { credentials: 'include' }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load questionnaire');
      }
      setQuestionnaire(data.questionnaire);
    } catch (err) {
      setError(err.message || 'Failed to load questionnaire');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestionnaire(category);
  }, [category]);

  const updateAnswer = (questionId, value) => {
    setQuestionnaire((prev) => ({
      ...prev,
      questions: prev.questions.map((question) =>
        question.questionId === questionId
          ? { ...question, answer: value }
          : question
      ),
    }));
  };

  const saveAnswers = async () => {
    if (!questionnaire) return;
    setSaving(true);
    setError('');
    const answersPayload = {
      answers: questionnaire.questions.map((question) => ({
        questionId: question.questionId,
        answer: question.answer,
      })),
    };
    try {
      const csrfHeaders = await CsrfService.getHeaders(true);
      const headers = {
        'Content-Type': 'application/json',
        ...csrfHeaders,
      };
      const response = await fetch(
        `${API.URL}/api/memoir/questionnaire/${category}`,
        {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify(answersPayload),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        // If CSRF error, try to refresh token and retry once
        if (response.status === 403 && data.code === 'CSRF_VALIDATION_FAILED') {
          await CsrfService.initialize();
          const retryHeaders = await CsrfService.getHeaders(true);
          const retryResponse = await fetch(
            `${API.URL}/api/memoir/questionnaire/${category}`,
            {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', ...retryHeaders },
              body: JSON.stringify(answersPayload),
            }
          );
          const retryData = await retryResponse.json();
          if (!retryResponse.ok) {
            throw new Error(retryData.error || 'Failed to save questionnaire');
          }
          setQuestionnaire(retryData.questionnaire);
          return;
        }
        throw new Error(data.error || 'Failed to save questionnaire');
      }
      setQuestionnaire(data.questionnaire);
    } catch (err) {
      setError(err.message || 'Failed to save questionnaire');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <ClipboardList size={18} />
          <h3 style={styles.title}>Guided Questionnaire</h3>
        </div>
        {questionnaire && (
          <div style={styles.progress}>
            <CheckCircle size={14} />
            {questionnaire.completionPercent || 0}% complete
          </div>
        )}
      </div>
      <div style={styles.categoryRow}>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            style={{
              ...styles.categoryButton,
              ...(key === category ? styles.categoryActive : {}),
            }}
            onClick={() => setCategory(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {loading && <p style={styles.status}>Loading questions...</p>}
      {error && <p style={styles.error}>{error}</p>}
      {questionnaire && (
        <div style={styles.questions}>
          {questionnaire.questions.map((question) => (
            <div key={question.questionId} style={styles.questionCard}>
              <p style={styles.questionText}>{question.question}</p>
              <textarea
                value={question.answer || ''}
                onChange={(event) => updateAnswer(question.questionId, event.target.value)}
                style={styles.answer}
                placeholder="Write your answer..."
              />
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={saveAnswers} disabled={saving} style={styles.save}>
        {saving ? 'Saving...' : 'Save Responses'}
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
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    marginBottom: '1rem',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  title: {
    margin: 0,
  },
  progress: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.85rem',
    opacity: 0.8,
  },
  categoryRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  categoryButton: {
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '999px',
    padding: '0.35rem 0.8rem',
    color: 'var(--color-text)',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  categoryActive: {
    background: 'rgba(207,181,59,0.2)',
    borderColor: '#cfb53b',
  },
  status: {
    opacity: 0.8,
  },
  error: {
    color: '#ff6b6b',
  },
  questions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  questionCard: {
    background: 'var(--color-surface)',
    borderRadius: '10px',
    padding: '0.75rem',
  },
  questionText: {
    margin: 0,
    marginBottom: '0.5rem',
    fontWeight: 600,
  },
  answer: {
    width: '100%',
    minHeight: '80px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem',
    color: 'var(--color-text)',
    resize: 'vertical',
  },
  save: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)',
    border: 'none',
    borderRadius: '10px',
    padding: '0.55rem 1rem',
    fontWeight: 600,
    color: '#0a0a0a',
    cursor: 'pointer',
  },
};

export default QuestionnaireWizard;
