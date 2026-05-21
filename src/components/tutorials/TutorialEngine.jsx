import React, { useEffect, useCallback, useRef } from 'react';
import { useTutorial } from './TutorialProvider';

// Import tutorial scripts
import DashboardTutorial from './tutorials/DashboardTutorial';
import ContractBuilderTutorial from './tutorials/ContractBuilderTutorial';
import WalletConnectionTutorial from './tutorials/WalletConnectionTutorial';
import AssetInputTutorial from './tutorials/AssetInputTutorial';
import BeneficiaryTutorial from './tutorials/BeneficiaryTutorial';
import InheritanceTutorial from './tutorials/InheritanceTutorial';
import DeadMansSwitchTutorial from './tutorials/DeadMansSwitchTutorial';
import ContractReviewTutorial from './tutorials/ContractReviewTutorial';
import MemoirTutorial from './tutorials/MemoirTutorial';
import DraftsTutorial from './tutorials/DraftsTutorial';
import RecoveryTutorial from './tutorials/RecoveryTutorial';
import SecurityTutorial from './tutorials/SecurityTutorial';

const TUTORIAL_SCRIPTS = {
  'dashboard': DashboardTutorial,
  'contract-builder': ContractBuilderTutorial,
  'wallet-connection': WalletConnectionTutorial,
  'asset-input': AssetInputTutorial,
  'beneficiary-management': BeneficiaryTutorial,
  'inheritance-template': InheritanceTutorial,
  'dead-mans-switch': DeadMansSwitchTutorial,
  'contract-review': ContractReviewTutorial,
  'memoir': MemoirTutorial,
  'drafts': DraftsTutorial,
  'recovery': RecoveryTutorial,
  'security': SecurityTutorial
};

export default function TutorialEngine() {
  const {
    activeTutorial,
    currentStep,
    isVoiceEnabled,
    isMuted,
    highlightElement,
    showTooltip,
    hideTooltip,
    nextStep,
    completeTutorial,
    endTutorial
  } = useTutorial();

  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const currentScriptRef = useRef(null);

  // Get current tutorial script
  const getCurrentScript = useCallback(() => {
    if (!activeTutorial || !TUTORIAL_SCRIPTS[activeTutorial]) {
      return null;
    }
    return TUTORIAL_SCRIPTS[activeTutorial];
  }, [activeTutorial]);

  // Get current step data
  const getCurrentStep = useCallback(() => {
    const script = getCurrentScript();
    if (!script || !script.steps || currentStep >= script.steps.length) {
      return null;
    }
    return script.steps[currentStep];
  }, [getCurrentScript, currentStep]);

  // Generate voice with ElevenLabs or fallback to browser TTS
  const generateVoice = useCallback(async (text) => {
    if (!isVoiceEnabled || isMuted) return;

    try {
      const elevenLabsApiKey = import.meta.env.VITE_ELEVENLABS_API_KEY;
      const voiceId = import.meta.env.VITE_ELEVENLABS_VOICE_ID || 'rachel';
      
      if (!elevenLabsApiKey) {
        // Fallback to browser text-to-speech
        if ('speechSynthesis' in window) {
          // Cancel any ongoing speech
          speechSynthesis.cancel();
          
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.95;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
          
          // Select a nice voice if available
          const voices = speechSynthesis.getVoices();
          const preferredVoice = voices.find(voice => 
            voice.name.includes('Samantha') || 
            voice.name.includes('Karen') || 
            voice.name.includes('Susan') ||
            voice.name.includes('Female')
          );
          if (preferredVoice) {
            utterance.voice = preferredVoice;
          }
          
          speechSynthesis.speak(utterance);
        }
        return;
      }

      // Generate speech with ElevenLabs
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
        method: 'POST',
        headers: {
          'xi-api-key': elevenLabsApiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.5,
            use_speaker_boost: true
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate speech');
      }

      // Create audio element from stream
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.volume = 1.0;
        await audioRef.current.play();
        
        // Clean up URL after playback
        audioRef.current.addEventListener('ended', () => {
          URL.revokeObjectURL(audioUrl);
        }, { once: true });
      }
    } catch (error) {
      console.error('Failed to generate voice:', error);
      // Fallback to browser TTS
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        speechSynthesis.speak(utterance);
      }
    }
  }, [isVoiceEnabled, isMuted]);

  // Execute tutorial step
  const executeStep = useCallback(async () => {
    const stepData = getCurrentStep();
    const script = getCurrentScript();
    
    if (!stepData || !script) return;

    // Clear any existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Clear previous highlights and tooltips
    document.querySelectorAll('.tutorial-highlight, .tutorial-pulse').forEach(el => {
      el.classList.remove('tutorial-highlight', 'tutorial-pulse');
    });
    hideTooltip();

    try {
      // Execute pre-step action if defined
      if (stepData.preAction && typeof stepData.preAction === 'function') {
        await stepData.preAction();
      }

      // Highlight target element if specified
      if (stepData.target) {
        const element = highlightElement(stepData.target, {
          pulse: stepData.action === 'pulse',
          scrollIntoView: stepData.scrollIntoView !== false
        });

        if (element && stepData.tooltip) {
          // Calculate tooltip position
          const rect = element.getBoundingClientRect();
          const position = {
            top: rect.bottom + window.scrollY + 10,
            left: rect.left + window.scrollX + (rect.width / 2),
            ...stepData.tooltipPosition
          };

          showTooltip(stepData.tooltip || stepData.text, position, {
            arrow: true,
            ...stepData.tooltipOptions
          });
        }
      }

      // Generate voice narration
      if (stepData.text) {
        await generateVoice(stepData.text);
      }

      // Execute post-step action if defined
      if (stepData.postAction && typeof stepData.postAction === 'function') {
        await stepData.postAction();
      }

      // Auto-advance to next step if specified
      const duration = stepData.duration || script.defaultDuration || 8000;
      timerRef.current = setTimeout(() => {
        if (currentStep < script.steps.length - 1) {
          nextStep();
        } else {
          completeTutorial();
        }
      }, duration);

    } catch (error) {
      console.error('Error executing tutorial step:', error);
      // Continue to next step on error
      if (currentStep < script.steps.length - 1) {
        nextStep();
      } else {
        completeTutorial();
      }
    }
  }, [getCurrentStep, getCurrentScript, highlightElement, showTooltip, hideTooltip, generateVoice, currentStep, nextStep, completeTutorial]);

  // Effect to execute current step when tutorial changes
  useEffect(() => {
    if (activeTutorial && getCurrentScript()) {
      executeStep();
    } else if (!activeTutorial) {
      // Clean up when tutorial ends
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      document.querySelectorAll('.tutorial-highlight, .tutorial-pulse').forEach(el => {
        el.classList.remove('tutorial-highlight', 'tutorial-pulse');
      });
      hideTooltip();
      speechSynthesis.cancel();
    }

    // Cleanup function
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [activeTutorial, currentStep, executeStep, hideTooltip]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      speechSynthesis.cancel();
      document.querySelectorAll('.tutorial-highlight, .tutorial-pulse').forEach(el => {
        el.classList.remove('tutorial-highlight', 'tutorial-pulse');
      });
    };
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeydown = (event) => {
      if (!activeTutorial) return;

      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          endTutorial();
          break;
        case 'ArrowRight':
        case ' ':
          event.preventDefault();
          if (timerRef.current) {
            clearTimeout(timerRef.current);
          }
          if (currentStep < getCurrentScript()?.steps?.length - 1) {
            nextStep();
          } else {
            completeTutorial();
          }
          break;
        case 'ArrowLeft':
          event.preventDefault();
          // Previous step handled by TutorialControls component
          break;
      }
    };

    if (activeTutorial) {
      document.addEventListener('keydown', handleKeydown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeydown);
    };
  }, [activeTutorial, currentStep, nextStep, completeTutorial, endTutorial, getCurrentScript]);

  // Store current script reference for external access
  currentScriptRef.current = getCurrentScript();

  return (
    <>
      {/* Hidden audio element for voice playback */}
      <audio ref={audioRef} style={{ display: 'none' }} />
    </>
  );
}