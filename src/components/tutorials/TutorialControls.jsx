import React from 'react';
import { X, Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight, SkipForward } from 'lucide-react';
import { useTutorial } from './TutorialProvider';
import { useTheme } from '../../providers/ThemeProvider';

export default function TutorialControls() {
  const { 
    activeTutorial,
    currentStep,
    isVoiceEnabled,
    isMuted,
    nextStep,
    previousStep,
    endTutorial,
    skipTutorial,
    completeTutorial,
    toggleVoice,
    toggleMute
  } = useTutorial();
  const { theme } = useTheme();

  // Get current tutorial script for step counting
  const getCurrentScript = () => {
    // This would normally import the script, but for now we'll estimate
    // In a real implementation, this should be passed from TutorialEngine
    return { steps: Array(8).fill({}) }; // Placeholder
  };

  if (!activeTutorial) return null;

  const script = getCurrentScript();
  const totalSteps = script?.steps?.length || 0;
  const canGoBack = currentStep > 0;
  const canGoForward = currentStep < totalSteps - 1;
  const isLastStep = currentStep === totalSteps - 1;

  const handleNext = () => {
    if (isLastStep) {
      completeTutorial();
    } else {
      nextStep();
    }
  };

  const handleSkip = () => {
    skipTutorial();
  };

  return (
    <>
      {/* Mobile Controls - Bottom */}
      <div
        style={{
          position: 'fixed',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
          border: '1px solid var(--color-border)',
          borderRadius: '20px',
          padding: '0.75rem 1.5rem',
          zIndex: 10002,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          minWidth: '280px',
          justifyContent: 'space-between'
        }}
      >
        {/* Progress */}
        <div style={{
          fontSize: '0.8rem',
          color: 'var(--color-text-subtle)',
          fontWeight: '600'
        }}>
          {currentStep + 1} / {totalSteps}
        </div>

        {/* Navigation Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          {/* Previous */}
          <button
            onClick={previousStep}
            disabled={!canGoBack}
            style={{
              background: 'transparent',
              border: 'none',
              color: canGoBack ? 'var(--color-text)' : 'var(--color-text-subtle)',
              cursor: canGoBack ? 'pointer' : 'not-allowed',
              padding: '0.5rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ChevronLeft size={20} />
          </button>

          {/* Next/Complete */}
          <button
            onClick={handleNext}
            style={{
              background: 'var(--color-accent)',
              border: 'none',
              color: theme === 'dark' ? '#000' : '#fff',
              cursor: 'pointer',
              padding: '0.75rem 1.25rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem',
              fontWeight: '600'
            }}
          >
            {isLastStep ? 'Complete' : 'Next'}
            {!isLastStep && <ChevronRight size={16} />}
          </button>
        </div>

        {/* Audio Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem'
        }}>
          <button
            onClick={toggleVoice}
            style={{
              background: 'transparent',
              border: 'none',
              color: isVoiceEnabled ? 'var(--color-text)' : 'var(--color-text-subtle)',
              cursor: 'pointer',
              padding: '0.5rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title={isVoiceEnabled ? 'Disable Voice' : 'Enable Voice'}
          >
            {isVoiceEnabled ? 
              (isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />) :
              <VolumeX size={18} />
            }
          </button>

          {isVoiceEnabled && (
            <button
              onClick={toggleMute}
              style={{
                background: 'transparent',
                border: 'none',
                color: isMuted ? 'var(--color-text-subtle)' : 'var(--color-text)',
                cursor: 'pointer',
                padding: '0.5rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          )}
        </div>
      </div>

      {/* Desktop Controls - Top Right */}
      <div
        style={{
          position: 'fixed',
          top: '2rem',
          right: '2rem',
          background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '0.75rem',
          zIndex: 10002,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}
      >
        {/* Skip Tutorial */}
        <button
          onClick={handleSkip}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text-subtle)',
            cursor: 'pointer',
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}
          title="Skip Tutorial"
        >
          <SkipForward size={14} />
          Skip
        </button>

        {/* Close Tutorial */}
        <button
          onClick={endTutorial}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-subtle)',
            cursor: 'pointer',
            padding: '0.5rem',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="Close Tutorial"
        >
          <X size={20} />
        </button>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'rgba(0,0,0,0.2)',
          zIndex: 10001
        }}
      >
        <div
          style={{
            height: '100%',
            background: 'linear-gradient(90deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
            width: `${((currentStep + 1) / totalSteps) * 100}%`,
            transition: 'width 0.3s ease'
          }}
        />
      </div>
    </>
  );
}