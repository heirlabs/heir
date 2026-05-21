import React, { useState, useMemo, useCallback } from 'react';
import SwarmProgressIndicator from './SwarmProgressIndicator';
import SwarmMobileMenu from './SwarmMobileMenu';
import LeadAdvisorInterview from './LeadAdvisorInterview';
import SwarmOrchestration from './SwarmOrchestration';
import SwarmBuildPanel from './SwarmBuildPanel';

/**
 * SwarmMobileFlow - Mobile-optimized 3-step flow for swarm interface
 *
 * Replaces the cluttered 7-tab interface with a guided flow:
 * Interview -> Consultation -> Build
 *
 * Features:
 * - Progress indicator showing current step
 * - Full-screen content for each step
 * - Hamburger menu for browsing agents
 * - No bottom sheet - chat is integrated into flow
 */
const SwarmMobileFlow = ({
  currentStep = 'interview', // 'interview' | 'consultation' | 'build'
  session,
  userContext,
  agents = [],
  onStepChange,
  onInterviewComplete,
  onSaveProgress,
  savedProgress,
  onReset,
  onAgentSelect,
  recommendedSpecialists = [],
  consultationSummary,
  updateUserContext,
  startSession, // Function to start a session
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [isStartingSession, setIsStartingSession] = useState(false);

  // Handle step navigation
  const handleStepClick = useCallback((step) => {
    if (onStepChange) {
      onStepChange(step);
    }
  }, [onStepChange]);

  // Handle interview completion - start session if needed, then proceed
  const handleMobileInterviewComplete = useCallback(async (data) => {
    // First, call the parent's onInterviewComplete to save the data
    if (onInterviewComplete) {
      onInterviewComplete(data);
    }

    // If no session exists, start one before moving to consultation
    if (!session?.sessionId && startSession) {
      setIsStartingSession(true);
      try {
        await startSession('Estate planning consultation');
        console.log('[MobileFlow] Session started after interview');
      } catch (err) {
        console.error('[MobileFlow] Failed to start session:', err);
      } finally {
        setIsStartingSession(false);
      }
    }
  }, [onInterviewComplete, session?.sessionId, startSession]);

  // Handle agent selection from menu
  const handleAgentSelectFromMenu = useCallback((agent) => {
    setShowMenu(false);
    if (onAgentSelect) {
      onAgentSelect(agent);
    }
  }, [onAgentSelect]);

  // Handle orchestration completion - memoized to prevent re-renders
  const handleOrchestrationComplete = useCallback((result) => {
    if (updateUserContext && userContext) {
      updateUserContext({
        ...userContext,
        orchestrationResult: result
      });
    }
    if (onStepChange) {
      onStepChange('build');
    }
  }, [updateUserContext, userContext, onStepChange]);

  // Handle agent selection from orchestration - memoized
  const handleOrchestrationAgentSelect = useCallback((agentId) => {
    const agent = agents.find(a => a.id === agentId);
    if (agent) {
      handleAgentSelectFromMenu(agent);
    }
  }, [agents, handleAgentSelectFromMenu]);

  // Handle menu close
  const handleMenuClose = useCallback(() => {
    setShowMenu(false);
  }, []);

  // Handle step change from menu
  const handleMenuStepChange = useCallback((step) => {
    setShowMenu(false);
    handleStepClick(step);
  }, [handleStepClick]);

  // Determine which steps are accessible
  const stepAccessibility = useMemo(() => {
    const hasInterviewData = savedProgress?.progress > 0;
    const hasInterviewComplete = userContext?.interviewInsights;
    const hasOrchestrationComplete = userContext?.orchestrationResult;

    return {
      interview: true, // Always accessible
      consultation: hasInterviewComplete, // After interview
      build: hasOrchestrationComplete || hasInterviewComplete, // After consultation or interview
    };
  }, [savedProgress, userContext]);

  return (
    <div className="swarm-mobile-flow">
      {/* Slim Header with Hamburger */}
      <header className="mobile-header">
        <span className="logo">HEIR.ES</span>
        <button
          className="menu-button"
          onClick={() => setShowMenu(true)}
          aria-label="Open menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </header>

      {/* Progress Indicator */}
      <SwarmProgressIndicator
        step={currentStep}
        onStepClick={handleStepClick}
        stepAccessibility={stepAccessibility}
      />

      {/* Main Content Area */}
      <div className="mobile-content">
        {/* Interview Step */}
        {currentStep === 'interview' && (
          <LeadAdvisorInterview
            session={session}
            onComplete={handleMobileInterviewComplete}
            onSaveProgress={onSaveProgress}
            savedProgress={savedProgress}
            userContext={userContext}
            onReset={onReset}
            isMobile={true}
          />
        )}

        {/* Session starting overlay */}
        {isStartingSession && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}>
            <div style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: 10,
              color: 'var(--color-text)',
              marginBottom: 16,
            }}>
              STARTING SESSION...
            </div>
            <div style={{
              width: 100,
              height: 8,
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 4,
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                background: '#4F46E5',
                animation: 'sessionLoadingAnimation 1.5s ease-in-out infinite',
              }} />
            </div>
            <style>{`
              @keyframes sessionLoadingAnimation {
                0% { width: 0%; }
                50% { width: 100%; }
                100% { width: 0%; }
              }
            `}</style>
          </div>
        )}

        {/* Consultation Step */}
        {currentStep === 'consultation' && (
          <SwarmOrchestration
            session={session}
            userContext={userContext}
            recommendedSpecialists={recommendedSpecialists}
            onComplete={handleOrchestrationComplete}
            onSelectAgent={handleOrchestrationAgentSelect}
            isMobile={true}
          />
        )}

        {/* Build Step */}
        {currentStep === 'build' && (
          <SwarmBuildPanel
            session={session}
            userContext={userContext}
            consultationSummary={consultationSummary}
            isMobile={true}
          />
        )}
      </div>

      {/* Slide-out Menu */}
      {showMenu && (
        <SwarmMobileMenu
          agents={agents}
          onClose={handleMenuClose}
          onAgentSelect={handleAgentSelectFromMenu}
          recommendedSpecialists={recommendedSpecialists}
          currentStep={currentStep}
          onStepChange={handleMenuStepChange}
        />
      )}

      {/* Pixel art font */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
      `}</style>
    </div>
  );
};

export default SwarmMobileFlow;
