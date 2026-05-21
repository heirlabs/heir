/**
 * VipExam Page
 * 
 * VIP certification exam with multiple choice questions.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Loader2,
  AlertCircle,
  Award,
  Clock,
  RefreshCw
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function VipExam() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [examData, setExamData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [results, setResults] = useState(null);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    loadExam();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadExam = async () => {
    try {
      const response = await fetch(`${API.VIP}/exam`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to load exam');
      }

      const data = await response.json();
      setExamData(data);
      
      // If already passed, show that
      if (data.passed) {
        setShowResults(true);
      }
    } catch (err) {
      console.error('Failed to load exam:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, optionId) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  };

  const submitExam = async () => {
    if (submitting) return;

    // Check if all questions answered
    const unanswered = examData.questions.filter(q => !answers[q.id]);
    if (unanswered.length > 0) {
      setError(`Please answer all questions (${unanswered.length} remaining)`);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${API.VIP}/exam/submit`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify({ answers })
      });

      if (response.status === 429) {
        const data = await response.json();
        throw new Error(`Please wait ${Math.ceil(data.retryAfter / 60)} minutes before retrying`);
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit exam');
      }

      const data = await response.json();
      setResults(data);
      setShowResults(true);
    } catch (err) {
      console.error('Failed to submit exam:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingCenter}>
          <Loader2 size={32} style={styles.spinner} />
          <p style={styles.loadingText}>Loading exam...</p>
        </div>
      </div>
    );
  }

  // Already passed view
  if (examData?.passed && !results) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <header style={styles.header}>
            <button onClick={() => navigate('/vip')} style={styles.backButton}>
              <ChevronLeft size={20} />
              Back to VIP
            </button>
          </header>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={styles.passedCard}
          >
            <div style={styles.passedIcon}>
              <Award size={48} color={GOLD} />
            </div>
            <h2 style={styles.passedTitle}>Exam Already Passed!</h2>
            <p style={styles.passedText}>
              You've already successfully passed the VIP certification exam.
            </p>
            <button onClick={() => navigate('/vip')} style={styles.continueButton}>
              Continue to VIP Dashboard
              <ChevronRight size={18} />
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  // Results view
  if (showResults && results) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <header style={styles.header}>
            <button onClick={() => navigate('/vip')} style={styles.backButton}>
              <ChevronLeft size={20} />
              Back to VIP
            </button>
          </header>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              ...styles.resultsCard,
              borderColor: results.passed ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
              background: results.passed ? 'rgba(34, 197, 94, 0.05)' : 'rgba(239, 68, 68, 0.05)',
            }}
          >
            <div style={{
              ...styles.resultsIcon,
              background: results.passed ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            }}>
              {results.passed ? (
                <Award size={48} color="#22c55e" />
              ) : (
                <X size={48} color="#ef4444" />
              )}
            </div>

            <h2 style={styles.resultsTitle}>
              {results.passed ? 'Congratulations!' : 'Not Quite There'}
            </h2>

            <div style={styles.scoreDisplay}>
              <div style={styles.scoreBig}>{results.score}%</div>
              <div style={styles.scoreLabel}>
                {results.correctAnswers} of {results.totalQuestions} correct
              </div>
              <div style={styles.passingScore}>
                Passing score: {results.passingScore}%
              </div>
            </div>

            {results.passed ? (
              <p style={styles.resultsText}>
                You've passed the VIP certification exam! 
                {examData?.termsAccepted !== false && ' Your VIP certification is now active.'}
              </p>
            ) : (
              <p style={styles.resultsText}>
                You needed {results.passingScore}% to pass. 
                {results.remainingAttempts > 0 
                  ? ` You have ${results.remainingAttempts} attempt(s) remaining.`
                  : ' You have no remaining attempts. Please contact support.'}
              </p>
            )}

            {/* Question breakdown */}
            <div style={styles.breakdown}>
              <h4 style={styles.breakdownTitle}>Question Breakdown</h4>
              {results.results?.map((r, idx) => (
                <div key={r.questionId} style={styles.breakdownItem}>
                  <div style={{
                    ...styles.breakdownIcon,
                    color: r.correct ? '#22c55e' : '#ef4444',
                  }}>
                    {r.correct ? <Check size={16} /> : <X size={16} />}
                  </div>
                  <span style={styles.breakdownText}>Question {idx + 1}</span>
                  {!r.correct && (
                    <span style={styles.breakdownExplanation}>{r.explanation}</span>
                  )}
                </div>
              ))}
            </div>

            <div style={styles.resultsActions}>
              {results.passed ? (
                <button onClick={() => navigate('/vip')} style={styles.successButton}>
                  Continue to VIP Dashboard
                  <ChevronRight size={18} />
                </button>
              ) : results.canRetake ? (
                <button 
                  onClick={() => {
                    setShowResults(false);
                    setResults(null);
                    setAnswers({});
                    setCurrentQuestion(0);
                  }} 
                  style={styles.retakeButton}
                >
                  <RefreshCw size={18} />
                  Retake Exam
                </button>
              ) : (
                <button onClick={() => navigate('/vip')} style={styles.backButtonLarge}>
                  Back to VIP Dashboard
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // No remaining attempts
  if (examData?.remainingAttempts === 0) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <header style={styles.header}>
            <button onClick={() => navigate('/vip')} style={styles.backButton}>
              <ChevronLeft size={20} />
              Back to VIP
            </button>
          </header>

          <div style={styles.noAttemptsCard}>
            <AlertCircle size={48} color="#ef4444" />
            <h2 style={styles.noAttemptsTitle}>No Attempts Remaining</h2>
            <p style={styles.noAttemptsText}>
              You've used all your exam attempts. Please contact support for assistance.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const questions = examData?.questions || [];
  const question = questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <button onClick={() => navigate('/vip')} style={styles.backButton}>
            <ChevronLeft size={20} />
            Back to VIP
          </button>
          <div style={styles.headerContent}>
            <ClipboardCheck size={28} color={GOLD} />
            <div>
              <h1 style={styles.title}>VIP Certification Exam</h1>
              <p style={styles.subtitle}>
                {examData?.remainingAttempts} attempt(s) remaining • Passing: {examData?.passingScore}%
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={styles.dismissButton}>×</button>
          </div>
        )}

        {/* Progress */}
        <div style={styles.examProgress}>
          <div style={styles.progressInfo}>
            <span>Question {currentQuestion + 1} of {questions.length}</span>
            <span>{answeredCount} answered</span>
          </div>
          <div style={styles.progressBar}>
            <div 
              style={{ 
                ...styles.progressFill, 
                width: `${((currentQuestion + 1) / questions.length) * 100}%` 
              }} 
            />
          </div>
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          {question && (
            <motion.div
              key={question.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              style={styles.questionCard}
            >
              <div style={styles.questionNumber}>
                Question {currentQuestion + 1}
              </div>
              <h3 style={styles.questionText}>{question.question}</h3>

              <div style={styles.options}>
                {question.options.map(option => (
                  <button
                    key={option.id}
                    onClick={() => handleAnswer(question.id, option.id)}
                    style={{
                      ...styles.optionButton,
                      borderColor: answers[question.id] === option.id 
                        ? GOLD 
                        : 'var(--color-border)',
                      background: answers[question.id] === option.id 
                        ? 'rgba(207, 181, 59, 0.12)' 
                        : 'var(--color-surface)',
                    }}
                  >
                    <div style={{
                      ...styles.optionIndicator,
                      background: answers[question.id] === option.id 
                        ? GOLD 
                        : 'transparent',
                      borderColor: answers[question.id] === option.id 
                        ? GOLD 
                        : 'var(--color-border)',
                    }}>
                      {answers[question.id] === option.id && (
                        <Check size={12} color="#0a0a0a" />
                      )}
                    </div>
                    <span style={styles.optionText}>{option.text}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div style={styles.navigation}>
          <button
            onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
            disabled={currentQuestion === 0}
            style={{
              ...styles.navButton,
              opacity: currentQuestion === 0 ? 0.4 : 1,
            }}
          >
            <ChevronLeft size={18} />
            Previous
          </button>

          {currentQuestion < questions.length - 1 ? (
            <button
              onClick={() => setCurrentQuestion(prev => prev + 1)}
              style={styles.navButton}
            >
              Next
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              onClick={submitExam}
              disabled={submitting}
              style={styles.submitButton}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} style={styles.buttonSpinner} />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Exam
                  <Check size={18} />
                </>
              )}
            </button>
          )}
        </div>

        {/* Question dots */}
        <div style={styles.questionDots}>
          {questions.map((q, idx) => (
            <button
              key={q.id}
              onClick={() => setCurrentQuestion(idx)}
              style={{
                ...styles.dot,
                background: answers[q.id] 
                  ? GOLD 
                  : idx === currentQuestion 
                    ? 'var(--color-text-muted)' 
                    : 'var(--color-surface)',
              }}
              title={`Question ${idx + 1}${answers[q.id] ? ' (answered)' : ''}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    padding: 'clamp(1rem, 4vw, 2rem)',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
  },
  container: {
    maxWidth: '700px',
    margin: '0 auto',
  },
  header: {
    marginBottom: '1.5rem',
  },
  backButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginBottom: '12px',
    padding: '8px 0',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  title: {
    margin: 0,
    fontSize: 'clamp(1.4rem, 4vw, 1.8rem)',
    fontWeight: 700,
  },
  subtitle: {
    margin: '4px 0 0',
    opacity: 0.7,
    fontSize: '0.95rem',
  },
  examProgress: {
    marginBottom: '1.5rem',
  },
  progressInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
    fontSize: '0.9rem',
    opacity: 0.7,
  },
  progressBar: {
    height: '6px',
    background: 'var(--color-surface)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: GOLD,
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  questionCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '24px',
    marginBottom: '1.5rem',
  },
  questionNumber: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: GOLD,
    marginBottom: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  questionText: {
    margin: '0 0 20px',
    fontSize: '1.15rem',
    lineHeight: 1.5,
    fontWeight: 500,
  },
  options: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  optionButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '16px',
    borderRadius: '12px',
    border: '1px solid',
    background: 'transparent',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    width: '100%',
    color: 'var(--color-text)',
  },
  optionIndicator: {
    width: '22px',
    height: '22px',
    borderRadius: '50%',
    border: '2px solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionText: {
    fontSize: '0.95rem',
    lineHeight: 1.4,
  },
  navigation: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '1.5rem',
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '12px 20px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  submitButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 24px',
    borderRadius: '12px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  buttonSpinner: {
    animation: 'spin 1s linear infinite',
  },
  questionDots: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '8px',
  },
  dot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  resultsCard: {
    border: '1px solid',
    borderRadius: '20px',
    padding: '32px',
    textAlign: 'center',
  },
  resultsIcon: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
  },
  resultsTitle: {
    margin: '0 0 16px',
    fontSize: '1.6rem',
    fontWeight: 700,
  },
  scoreDisplay: {
    marginBottom: '20px',
  },
  scoreBig: {
    fontSize: '3rem',
    fontWeight: 800,
    color: GOLD,
  },
  scoreLabel: {
    fontSize: '1rem',
    opacity: 0.8,
    marginTop: '4px',
  },
  passingScore: {
    fontSize: '0.9rem',
    opacity: 0.6,
    marginTop: '8px',
  },
  resultsText: {
    margin: '0 0 24px',
    opacity: 0.8,
    lineHeight: 1.6,
    maxWidth: '400px',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  breakdown: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '24px',
    textAlign: 'left',
  },
  breakdownTitle: {
    margin: '0 0 12px',
    fontSize: '0.9rem',
    fontWeight: 600,
    opacity: 0.7,
  },
  breakdownItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '8px 0',
    borderBottom: '1px solid var(--color-border)',
  },
  breakdownIcon: {
    flexShrink: 0,
    marginTop: '2px',
  },
  breakdownText: {
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  breakdownExplanation: {
    fontSize: '0.8rem',
    opacity: 0.6,
    marginLeft: 'auto',
    maxWidth: '250px',
    textAlign: 'right',
  },
  resultsActions: {
    display: 'flex',
    justifyContent: 'center',
    gap: '12px',
  },
  successButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 28px',
    borderRadius: '14px',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    color: '#22c55e',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  retakeButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 28px',
    borderRadius: '14px',
    background: 'rgba(207, 181, 59, 0.12)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    color: GOLD,
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  backButtonLarge: {
    padding: '14px 28px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    fontSize: '1rem',
    cursor: 'pointer',
  },
  passedCard: {
    background: 'rgba(34, 197, 94, 0.05)',
    border: '1px solid rgba(34, 197, 94, 0.2)',
    borderRadius: '20px',
    padding: '40px',
    textAlign: 'center',
  },
  passedIcon: {
    marginBottom: '20px',
  },
  passedTitle: {
    margin: '0 0 12px',
    fontSize: '1.6rem',
    fontWeight: 700,
  },
  passedText: {
    margin: '0 0 24px',
    opacity: 0.8,
  },
  continueButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 28px',
    borderRadius: '14px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  noAttemptsCard: {
    background: 'rgba(239, 68, 68, 0.05)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '20px',
    padding: '40px',
    textAlign: 'center',
  },
  noAttemptsTitle: {
    margin: '20px 0 12px',
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#ef4444',
  },
  noAttemptsText: {
    margin: 0,
    opacity: 0.8,
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '12px',
    marginBottom: '16px',
    color: '#ef4444',
  },
  dismissButton: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0 4px',
  },
  loadingCenter: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
  },
  spinner: {
    color: GOLD,
    animation: 'spin 1s linear infinite',
    marginBottom: '16px',
  },
  loadingText: {
    opacity: 0.7,
  },
};
