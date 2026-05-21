import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, X, Mic, MicOff, Save, SkipForward, Printer } from 'lucide-react';
import {
  WelcomeStep, PersonalInfoStep, PhotoUploadStep, DedicationStep,
  InterludeStep, TimelineStep, StoryStep, LetterStep, BranchStep,
  FinalWishesStep, EstateStep, ReflectionsStep, CoverCustomizationStep,
  BookPreviewStep, CheckoutStep, CoverMediaStep
} from './steps/index';
import BookPrivacyFooter from './BookPrivacyFooter';
import { estimateRemainingMinutes } from '../../utils/memoirBook';

const STEP_COMPONENTS = {
  welcome: WelcomeStep,
  info: PersonalInfoStep,
  photo: PhotoUploadStep,
  'cover-media': CoverMediaStep,
  text: DedicationStep,
  interlude: InterludeStep,
  timeline: TimelineStep,
  story: StoryStep,
  letter: LetterStep,
  branch: BranchStep,
  'final-wishes': FinalWishesStep,
  estate: EstateStep,
  reflections: ReflectionsStep,
  cover: CoverCustomizationStep,
  preview: BookPreviewStep,
  checkout: CheckoutStep
};

const BookInterviewEngine = ({
  session, steps, updateSession, updateNestedSession,
  markStepSkipped, markStepBlankPrint, onOpenSaveForLater, onComplete, flushPendingSaves
}) => {
  const navigate = useNavigate();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [direction, setDirection] = useState('forward'); // for animation
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [showSkipMenu, setShowSkipMenu] = useState(false);

  // Filter steps based on conditional logic
  const activeSteps = useMemo(() => {
    if (!steps?.length) return [];
    return steps.filter(step => {
      if (!step.condition) return true;
      switch (step.condition) {
        case 'hasPartner': return session?.hasPartner === true;
        case 'hasChildren': return session?.hasChildren === true;
        case 'hasGrandchildren': return session?.hasGrandchildren === true;
        case 'finalWishesIncluded': return session?.finalWishesIncluded === true;
        case 'estateIncluded': return session?.estateIncluded === true;
        default: return true;
      }
    });
  }, [steps, session?.hasPartner, session?.hasChildren, session?.hasGrandchildren, session?.finalWishesIncluded, session?.estateIncluded]);

  const currentStep = activeSteps[currentStepIndex];
  const progress = activeSteps.length > 0 ? ((currentStepIndex + 1) / activeSteps.length) * 100 : 0;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === activeSteps.length - 1;

  // Sync currentStep to session for persistence
  useEffect(() => {
    if (currentStep && session) {
      updateSession({ currentStep: currentStepIndex + 1 });
    }
  }, [currentStepIndex, updateSession]); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore position from session on mount
  useEffect(() => {
    if (session?.currentStep && session.currentStep > 1 && activeSteps.length > 0) {
      const idx = Math.min(session.currentStep - 1, activeSteps.length - 1);
      setCurrentStepIndex(idx);
    }
  }, [activeSteps.length]);

  const goNext = useCallback(() => {
    if (isLastStep) {
      onComplete();
      return;
    }
    setDirection('forward');

    // Mark current step as completed
    const completedSteps = [...new Set([...(session?.completedSteps || []), currentStepIndex + 1])];
    updateSession({ completedSteps });

    setCurrentStepIndex(prev => Math.min(prev + 1, activeSteps.length - 1));
  }, [isLastStep, currentStepIndex, activeSteps.length, session?.completedSteps, updateSession, onComplete]);

  const goPrev = useCallback(() => {
    if (isFirstStep) return;
    setDirection('backward');
    setCurrentStepIndex(prev => Math.max(prev - 1, 0));
  }, [isFirstStep]);

  const handleExit = useCallback(async () => {
    if (typeof flushPendingSaves === 'function') {
      await flushPendingSaves();
    }
    navigate('/dashboard?section=memoir');
  }, [flushPendingSaves, navigate]);

  const handleSkip = useCallback((mode) => {
    if (!currentStep) return;
    if (mode === 'blank_print') {
      markStepBlankPrint?.(currentStep.id, currentStep.category);
    } else {
      markStepSkipped?.(currentStep.id);
    }
    setShowSkipMenu(false);
    if (!isLastStep) {
      setDirection('forward');
      setCurrentStepIndex(prev => Math.min(prev + 1, activeSteps.length - 1));
    }
  }, [currentStep, isLastStep, markStepBlankPrint, markStepSkipped, activeSteps.length]);

  const estimatedMinutes = useMemo(() => estimateRemainingMinutes(session, activeSteps), [session, activeSteps]);
  const skippable = currentStep && !['welcome', 'interlude', 'checkout'].includes(currentStep.type);
  const canHaveBlank = skippable && Boolean(currentStep?.category);

  // Voice-to-text via Web Speech API
  const toggleVoice = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      return;
    }
    setIsVoiceActive(prev => !prev);
  }, []);

  if (!currentStep || !steps?.length) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingSpinner} />
      </div>
    );
  }

  const StepComponent = STEP_COMPONENTS[currentStep.type];
  if (!StepComponent) {
    console.warn(`Unknown step type: "${currentStep.type}" (step: ${currentStep.id})`, currentStep);
    return (
      <div style={styles.page}>
        <div style={{ ...styles.stepContainer, textAlign: 'center', paddingTop: '20vh' }}>
          <p style={{ color: 'rgba(235,235,245,0.6)', marginBottom: '1rem' }}>
            This section is temporarily unavailable.
          </p>
          <button type="button" onClick={goNext} style={styles.primaryButton}>
            Skip to Next
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Progress bar */}
      <div style={styles.progressContainer}>
        <div style={{ ...styles.progressBar, width: `${progress}%` }} />
      </div>

      {/* Top bar */}
      <div style={styles.topBar}>
        <button type="button" onClick={handleExit} style={styles.exitButton} aria-label="Save and exit">
          <X size={20} />
        </button>
        <div style={styles.topMeta}>
          <span style={styles.stepCounter}>
            {currentStepIndex + 1} / {activeSteps.length}
          </span>
          {estimatedMinutes > 0 && (
            <span style={styles.timeChip} title="Approximate remaining time">
              ~{estimatedMinutes} min left
            </span>
          )}
        </div>
        <div style={styles.topActions}>
          {onOpenSaveForLater && (
            <button type="button" onClick={onOpenSaveForLater} style={styles.iconButton} aria-label="Save for later">
              <Save size={18} />
            </button>
          )}
          {('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) && (
            <button type="button" onClick={toggleVoice} style={styles.iconButton} aria-label={isVoiceActive ? 'Disable voice input' : 'Enable voice input'}>
              {isVoiceActive ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          )}
        </div>
      </div>

      {/* Step content */}
      <div
        key={currentStep.id}
        style={{
          ...styles.stepContainer,
          animation: `${direction === 'forward' ? 'slideInRight' : 'slideInLeft'} 0.3s ease-out`
        }}
      >
        <StepComponent
          step={currentStep}
          session={session}
          updateSession={updateSession}
          updateNestedSession={updateNestedSession}
          goNext={goNext}
          goPrev={goPrev}
          isVoiceActive={isVoiceActive}
          setIsVoiceActive={setIsVoiceActive}
          onOpenSaveForLater={onOpenSaveForLater}
          markStepSkipped={markStepSkipped}
        />
      </div>

      {/* Navigation */}
      {currentStep.type !== 'welcome' && (
        <div style={styles.navBar}>
          <button
            type="button"
            onClick={goPrev}
            style={{ ...styles.navButton, ...(isFirstStep ? styles.navButtonDisabled : {}) }}
            disabled={isFirstStep}
            aria-label="Go to previous step"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', position: 'relative' }}>
            {skippable && (
              <button
                type="button"
                onClick={() => setShowSkipMenu(prev => !prev)}
                style={styles.skipButton}
                aria-label="Skip this section"
              >
                <SkipForward size={16} />
                <span>Skip</span>
              </button>
            )}
            {showSkipMenu && (
              <div style={styles.skipMenu} role="menu">
                <button type="button" style={styles.skipMenuItem} onClick={() => handleSkip('skipped')}>
                  <SkipForward size={14} />
                  <div>
                    <p style={styles.skipMenuLabel}>Skip & omit from book</p>
                    <p style={styles.skipMenuHint}>Section won't be printed.</p>
                  </div>
                </button>
                {canHaveBlank && (
                  <button type="button" style={styles.skipMenuItem} onClick={() => handleSkip('blank_print')}>
                    <Printer size={14} />
                    <div>
                      <p style={styles.skipMenuLabel}>Print as blank pages</p>
                      <p style={styles.skipMenuHint}>Include the heading and blank lines you can hand-write later.</p>
                    </div>
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={goNext}
              style={styles.navButtonPrimary}
              aria-label={isLastStep ? 'Finish the interview' : 'Continue to next step'}
            >
              <span>{isLastStep ? 'Finish' : 'Continue'}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
      <BookPrivacyFooter compact />

      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    background: '#000',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative'
  },
  progressContainer: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    background: 'rgba(120,120,128,0.20)',
    zIndex: 100
  },
  progressBar: {
    height: '100%',
    background: 'linear-gradient(90deg, #b29345, #cfb53b)',
    transition: 'width 0.4s ease',
    borderRadius: '0 2px 2px 0'
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.5rem',
    position: 'fixed',
    top: 3,
    left: 0,
    right: 0,
    zIndex: 99,
    background: 'linear-gradient(180deg, rgba(0,0,0,0.9) 0%, transparent 100%)'
  },
  exitButton: {
    background: 'none',
    border: 'none',
    color: 'rgba(235,235,245,0.60)',
    cursor: 'pointer',
    padding: '0.3rem',
    display: 'flex'
  },
  topMeta: { display: 'flex', alignItems: 'center', gap: '0.6rem' },
  stepCounter: {
    fontSize: '0.8rem',
    color: 'rgba(235,235,245,0.45)',
    fontVariantNumeric: 'tabular-nums'
  },
  timeChip: {
    fontSize: '0.7rem', color: '#cfb53b', background: 'rgba(207,181,59,0.12)',
    border: '1px solid rgba(207,181,59,0.25)', padding: '0.15rem 0.5rem', borderRadius: 12
  },
  topActions: { display: 'flex', alignItems: 'center', gap: '0.4rem' },
  iconButton: {
    background: 'none', border: 'none', color: 'rgba(235,235,245,0.7)',
    cursor: 'pointer', padding: '0.3rem', display: 'flex'
  },
  voiceButton: {
    background: 'none',
    border: 'none',
    color: 'rgba(235,235,245,0.60)',
    cursor: 'pointer',
    padding: '0.3rem',
    display: 'flex'
  },
  skipButton: {
    display: 'flex', alignItems: 'center', gap: '0.35rem',
    background: 'rgba(120,120,128,0.15)', border: '1px solid rgba(84,84,88,0.5)',
    color: 'rgba(235,235,245,0.85)', padding: '0.55rem 0.9rem', borderRadius: 10,
    cursor: 'pointer', fontSize: '0.85rem'
  },
  skipMenu: {
    position: 'absolute', bottom: 'calc(100% + 8px)', right: 0, minWidth: 240,
    background: 'rgba(28,28,30,0.98)', border: '1px solid rgba(84,84,88,0.45)',
    borderRadius: 12, padding: '0.4rem', boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
    display: 'flex', flexDirection: 'column', gap: '0.25rem', zIndex: 200
  },
  skipMenuItem: {
    display: 'flex', alignItems: 'flex-start', gap: '0.55rem',
    background: 'transparent', border: 'none', color: '#fff', textAlign: 'left',
    padding: '0.55rem 0.65rem', borderRadius: 8, cursor: 'pointer'
  },
  skipMenuLabel: { margin: 0, fontSize: '0.85rem', fontWeight: 600 },
  skipMenuHint: { margin: '0.15rem 0 0', fontSize: '0.75rem', color: 'rgba(235,235,245,0.6)' },
  stepContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: '4rem 1.5rem 6rem',
    maxWidth: 640,
    margin: '0 auto',
    width: '100%'
  },
  navBar: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'space-between',
    padding: '1rem 1.5rem',
    background: 'linear-gradient(0deg, rgba(0,0,0,0.95) 0%, transparent 100%)',
    zIndex: 99
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    background: 'rgba(120,120,128,0.20)',
    border: '1px solid rgba(84,84,88,0.65)',
    color: '#fff',
    padding: '0.65rem 1.2rem',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '0.9rem',
    transition: 'all 0.2s'
  },
  navButtonDisabled: {
    opacity: 0.3,
    cursor: 'not-allowed'
  },
  navButtonPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    background: 'linear-gradient(135deg, #b29345, #cfb53b)',
    border: 'none',
    color: '#000',
    padding: '0.65rem 1.4rem',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 600,
    transition: 'all 0.2s'
  },
  loadingSpinner: {
    width: 40,
    height: 40,
    border: '3px solid rgba(207,181,59,0.2)',
    borderTop: '3px solid #cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '40vh auto'
  }
};

export default BookInterviewEngine;
