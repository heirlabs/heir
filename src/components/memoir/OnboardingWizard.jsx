import React, { useMemo } from 'react';
import { CheckCircle, Mic, Image, Sparkles, Users } from 'lucide-react';

const OnboardingWizard = ({ agentName, status, voiceStatus, familyCount = 0 }) => {
  const steps = useMemo(() => [
    {
      id: 'name',
      label: 'Name your Memoir',
      done: !!agentName,
      icon: <Sparkles size={16} />,
    },
    {
      id: 'voice',
      label: 'Record 30 seconds of audio',
      done: (voiceStatus?.samplesCount || 0) >= 1,
      icon: <Mic size={16} />,
    },
    {
      id: 'memory',
      label: 'Add your first memory',
      done: (status?.journalCount || 0) > 0,
      icon: <Image size={16} />,
    },
    {
      id: 'family',
      label: 'Tell Memoir about one family member',
      done: familyCount > 0,
      icon: <Users size={16} />,
    },
  ], [agentName, status, voiceStatus, familyCount]);

  const completed = steps.filter((step) => step.done).length;
  const progress = Math.round((completed / steps.length) * 100);

  if (completed === steps.length) {
    return null;
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h3 style={styles.title}>Memoir Setup</h3>
        <span style={styles.progress}>{progress}%</span>
      </div>
      <div style={styles.progressBar}>
        <div style={{ ...styles.progressFill, width: `${progress}%` }} />
      </div>
      <div style={styles.steps}>
        {steps.map((step) => (
          <div key={step.id} style={{ ...styles.stepRow, opacity: step.done ? 1 : 0.6 }}>
            <div style={{ ...styles.stepIcon, color: step.done ? '#4caf50' : '#cfb53b' }}>
              {step.done ? <CheckCircle size={16} /> : step.icon}
            </div>
            <span>{step.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '1.25rem 1.5rem',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    marginBottom: '1.5rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  title: {
    margin: 0,
    fontSize: '1.05rem',
  },
  progress: {
    color: '#cfb53b',
    fontWeight: 600,
  },
  progressBar: {
    height: '8px',
    background: 'var(--color-surface)',
    borderRadius: '999px',
    overflow: 'hidden',
    marginBottom: '1rem',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b, #e0c84a)',
  },
  steps: {
    display: 'grid',
    gap: '0.6rem',
    fontSize: '0.9rem',
  },
  stepRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  stepIcon: {
    width: '24px',
    height: '24px',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};

export default OnboardingWizard;
