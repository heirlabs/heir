import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const TutorialContext = createContext();

export const useTutorial = () => {
  const context = useContext(TutorialContext);
  if (!context) {
    throw new Error('useTutorial must be used within a TutorialProvider');
  }
  return context;
};

export const TUTORIAL_TYPES = {
  DASHBOARD: 'dashboard',
  CONTRACT_BUILDER: 'contract-builder',
  WALLET_CONNECTION: 'wallet-connection',
  ASSET_INPUT: 'asset-input',
  BENEFICIARY_MANAGEMENT: 'beneficiary-management',
  INHERITANCE_TEMPLATE: 'inheritance-template',
  DEAD_MANS_SWITCH: 'dead-mans-switch',
  CONTRACT_REVIEW: 'contract-review',
  MEMOIR: 'memoir',
  DRAFTS: 'drafts',
  RECOVERY: 'recovery',
  SECURITY: 'security',
  VIP_FEATURES: 'vip-features',
  DEVELOPER_API: 'developer-api',
  SOCIAL_FEATURES: 'social-features',
  LEGAL_DOCUMENTS: 'legal-documents',
  ACTUARIAL_ANALYSIS: 'actuarial-analysis'
};

export const TUTORIAL_STATUS = {
  NOT_STARTED: 'not-started',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  SKIPPED: 'skipped'
};

export default function TutorialProvider({ children }) {
  const [activeTutorial, setActiveTutorial] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [tutorialProgress, setTutorialProgress] = useState({});
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);
  const [highlightedElement, setHighlightedElement] = useState(null);
  const [tutorialTooltip, setTutorialTooltip] = useState(null);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [tutorialHistory, setTutorialHistory] = useState([]);

  // Load tutorial progress from localStorage
  useEffect(() => {
    try {
      const savedProgress = localStorage.getItem('heir_tutorial_progress');
      if (savedProgress) {
        setTutorialProgress(JSON.parse(savedProgress));
      }

      const savedHistory = localStorage.getItem('heir_tutorial_history');
      if (savedHistory) {
        setTutorialHistory(JSON.parse(savedHistory));
      }

      const voiceEnabled = localStorage.getItem('heir_tutorial_voice_enabled');
      if (voiceEnabled !== null) {
        setIsVoiceEnabled(JSON.parse(voiceEnabled));
      }

      const muted = localStorage.getItem('heir_tutorial_muted');
      if (muted !== null) {
        setIsMuted(JSON.parse(muted));
      }
    } catch (error) {
      console.error('Error loading tutorial progress:', error);
    }
  }, []);

  // Save tutorial progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('heir_tutorial_progress', JSON.stringify(tutorialProgress));
    } catch (error) {
      console.error('Error saving tutorial progress:', error);
    }
  }, [tutorialProgress]);

  // Save tutorial history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('heir_tutorial_history', JSON.stringify(tutorialHistory));
    } catch (error) {
      console.error('Error saving tutorial history:', error);
    }
  }, [tutorialHistory]);

  // Save voice/mute preferences
  useEffect(() => {
    try {
      localStorage.setItem('heir_tutorial_voice_enabled', JSON.stringify(isVoiceEnabled));
      localStorage.setItem('heir_tutorial_muted', JSON.stringify(isMuted));
    } catch (error) {
      console.error('Error saving tutorial preferences:', error);
    }
  }, [isVoiceEnabled, isMuted]);

  const startTutorial = useCallback((tutorialType, fromStep = 0) => {
    setActiveTutorial(tutorialType);
    setCurrentStep(fromStep);
    setIsOverlayVisible(true);
    
    // Update progress
    setTutorialProgress(prev => ({
      ...prev,
      [tutorialType]: {
        status: TUTORIAL_STATUS.IN_PROGRESS,
        currentStep: fromStep,
        startedAt: new Date().toISOString(),
        lastAccessedAt: new Date().toISOString()
      }
    }));

    // Add to history
    setTutorialHistory(prev => [{
      tutorialType,
      action: 'started',
      step: fromStep,
      timestamp: new Date().toISOString()
    }, ...prev.slice(0, 49)]); // Keep only last 50 entries
  }, []);

  const nextStep = useCallback(() => {
    if (activeTutorial && currentStep >= 0) {
      const newStep = currentStep + 1;
      setCurrentStep(newStep);
      
      setTutorialProgress(prev => ({
        ...prev,
        [activeTutorial]: {
          ...prev[activeTutorial],
          currentStep: newStep,
          lastAccessedAt: new Date().toISOString()
        }
      }));

      setTutorialHistory(prev => [{
        tutorialType: activeTutorial,
        action: 'next',
        step: newStep,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 49)]);
    }
  }, [activeTutorial, currentStep]);

  const previousStep = useCallback(() => {
    if (activeTutorial && currentStep > 0) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      
      setTutorialProgress(prev => ({
        ...prev,
        [activeTutorial]: {
          ...prev[activeTutorial],
          currentStep: newStep,
          lastAccessedAt: new Date().toISOString()
        }
      }));

      setTutorialHistory(prev => [{
        tutorialType: activeTutorial,
        action: 'previous',
        step: newStep,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 49)]);
    }
  }, [activeTutorial, currentStep]);

  const completeTutorial = useCallback((tutorialType = activeTutorial) => {
    if (tutorialType) {
      setTutorialProgress(prev => ({
        ...prev,
        [tutorialType]: {
          ...prev[tutorialType],
          status: TUTORIAL_STATUS.COMPLETED,
          completedAt: new Date().toISOString(),
          lastAccessedAt: new Date().toISOString()
        }
      }));

      setTutorialHistory(prev => [{
        tutorialType,
        action: 'completed',
        step: currentStep,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 49)]);

      if (tutorialType === activeTutorial) {
        endTutorial();
      }
    }
  }, [activeTutorial, currentStep]);

  const skipTutorial = useCallback((tutorialType = activeTutorial) => {
    if (tutorialType) {
      setTutorialProgress(prev => ({
        ...prev,
        [tutorialType]: {
          ...prev[tutorialType],
          status: TUTORIAL_STATUS.SKIPPED,
          skippedAt: new Date().toISOString(),
          lastAccessedAt: new Date().toISOString()
        }
      }));

      setTutorialHistory(prev => [{
        tutorialType,
        action: 'skipped',
        step: currentStep,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 49)]);

      if (tutorialType === activeTutorial) {
        endTutorial();
      }
    }
  }, [activeTutorial, currentStep]);

  const endTutorial = useCallback(() => {
    setActiveTutorial(null);
    setCurrentStep(0);
    setIsOverlayVisible(false);
    setHighlightedElement(null);
    setTutorialTooltip(null);
    
    // Clean up any existing highlights
    document.querySelectorAll('.tutorial-highlight, .tutorial-pulse').forEach(el => {
      el.classList.remove('tutorial-highlight', 'tutorial-pulse');
    });
  }, []);

  const highlightElement = useCallback((selector, options = {}) => {
    // Remove previous highlights
    document.querySelectorAll('.tutorial-highlight, .tutorial-pulse').forEach(el => {
      el.classList.remove('tutorial-highlight', 'tutorial-pulse');
    });

    const element = document.querySelector(selector);
    if (element) {
      setHighlightedElement(element);
      element.classList.add('tutorial-highlight');
      
      if (options.pulse) {
        element.classList.add('tutorial-pulse');
      }

      if (options.scrollIntoView !== false) {
        element.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center',
          inline: 'nearest'
        });
      }

      return element;
    }
    return null;
  }, []);

  const showTooltip = useCallback((content, position = {}, options = {}) => {
    setTutorialTooltip({
      content,
      position,
      options
    });
  }, []);

  const hideTooltip = useCallback(() => {
    setTutorialTooltip(null);
  }, []);

  const getTutorialStatus = useCallback((tutorialType) => {
    return tutorialProgress[tutorialType]?.status || TUTORIAL_STATUS.NOT_STARTED;
  }, [tutorialProgress]);

  const isTutorialCompleted = useCallback((tutorialType) => {
    return getTutorialStatus(tutorialType) === TUTORIAL_STATUS.COMPLETED;
  }, [getTutorialStatus]);

  const resetTutorial = useCallback((tutorialType) => {
    setTutorialProgress(prev => ({
      ...prev,
      [tutorialType]: {
        status: TUTORIAL_STATUS.NOT_STARTED,
        currentStep: 0,
        resetAt: new Date().toISOString()
      }
    }));

    setTutorialHistory(prev => [{
      tutorialType,
      action: 'reset',
      step: 0,
      timestamp: new Date().toISOString()
    }, ...prev.slice(0, 49)]);
  }, []);

  const resetAllTutorials = useCallback(() => {
    setTutorialProgress({});
    setTutorialHistory([{
      action: 'reset-all',
      timestamp: new Date().toISOString()
    }]);
    endTutorial();
  }, [endTutorial]);

  const toggleVoice = useCallback(() => {
    setIsVoiceEnabled(prev => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  const value = {
    // State
    activeTutorial,
    currentStep,
    tutorialProgress,
    isOverlayVisible,
    highlightedElement,
    tutorialTooltip,
    isVoiceEnabled,
    isMuted,
    tutorialHistory,

    // Actions
    startTutorial,
    nextStep,
    previousStep,
    completeTutorial,
    skipTutorial,
    endTutorial,
    highlightElement,
    showTooltip,
    hideTooltip,
    resetTutorial,
    resetAllTutorials,
    toggleVoice,
    toggleMute,

    // Helpers
    getTutorialStatus,
    isTutorialCompleted,

    // Constants
    TUTORIAL_TYPES,
    TUTORIAL_STATUS
  };

  return (
    <TutorialContext.Provider value={value}>
      {children}
    </TutorialContext.Provider>
  );
}