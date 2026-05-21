import React, { useEffect, useState, useRef, useCallback } from 'react';
import Joyride, { STATUS, ACTIONS } from 'react-joyride';
import { useDashboardOnboarding } from '../../hooks/useDashboardOnboarding';

const TOUR_STEPS = [
  {
    target: '.dashboard-header',
    content: 'Welcome to your digital legacy command center! This is where you manage all your inheritance plans and digital assets.',
    disableBeacon: true,
    title: 'Welcome to Your Dashboard',
    placement: 'bottom'
  },
  {
    target: '.dashboard-overview-stats',
    content: 'These cards show your estate overview: total value, active contracts, draft plans, and your legacy completion progress.',
    title: 'Estate Overview',
    placement: 'bottom'
  },
  {
    target: '.dashboard-quick-actions',
    content: 'Quick actions for the most common tasks - create new plans, view drafts, write memories, and check in weekly.',
    title: 'Quick Actions',
    placement: 'bottom'
  },
  {
    target: '.dashboard-new-plan-button',
    content: 'Start here to create your first inheritance plan. The wizard will guide you through the entire process.',
    title: 'Create Your First Plan',
    placement: 'bottom'
  },
  {
    target: '.dashboard-wallet-section',
    content: 'Connect and link your crypto wallets here. This lets us track your digital assets for inheritance planning.',
    title: 'Wallet Connection',
    placement: 'top'
  },
  {
    target: '.dashboard-contracts-section',
    content: 'View and manage your deployed smart contracts. These are your active inheritance plans on the blockchain.',
    title: 'Active Contracts',
    placement: 'top'
  },
  {
    target: '.dashboard-drafts-section',
    content: 'Access your saved estate plan drafts. Continue working on plans or review your progress anytime.',
    title: 'Draft Plans',
    placement: 'top'
  },
  {
    target: '.dashboard-new-plan-button',
    content: 'Ready to secure your digital legacy? Click here to create your first inheritance plan and protect your assets for your beneficiaries.',
    title: 'Ready to Get Started?',
    placement: 'bottom',
    spotlightClicks: false
  }
];

const REQUIRED_SELECTORS = [
  '.dashboard-header',
  '.dashboard-overview-stats', 
  '.dashboard-quick-actions',
  '.dashboard-new-plan-button'
];

const TOUR_STYLES = {
  options: {
    primaryColor: '#cfb53b',
    backgroundColor: '#1a1a2e',
    textColor: '#ffffff',
    overlayColor: 'rgba(0, 0, 0, 0.75)',
    zIndex: 9999,
    arrowColor: '#1a1a2e',
    beaconSize: 36,
  },
  tooltip: {
    fontSize: '14px',
    padding: '20px',
    borderRadius: '16px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    maxWidth: '90vw'
  },
  tooltipTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '12px',
    color: '#cfb53b',
    fontFamily: 'Inter, sans-serif'
  },
  tooltipContent: {
    padding: '8px 0',
    fontSize: '14px',
    lineHeight: '1.6',
    color: '#ffffff',
    fontFamily: 'Inter, sans-serif'
  },
  buttonNext: {
    backgroundColor: '#cfb53b',
    fontSize: '14px',
    fontWeight: '600',
    padding: '10px 20px',
    borderRadius: '8px',
    color: '#000000',
    border: 'none',
    boxShadow: '0 4px 12px rgba(207, 181, 59, 0.3)'
  },
  buttonBack: {
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '500',
    padding: '10px 16px',
    borderRadius: '8px',
    marginRight: '12px',
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,255,255,0.2)'
  },
  spotlight: { borderRadius: '12px' },
  overlay: { backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(2px)' },
  beacon: {
    backgroundColor: '#cfb53b',
    border: '3px solid rgba(207, 181, 59, 0.3)',
    boxShadow: '0 0 20px rgba(207, 181, 59, 0.5)'
  }
};

export default function DashboardTour({ isUnlocked, hasProfile }) {
  const { isCompleted, complete, shouldShow } = useDashboardOnboarding();
  const [run, setRun] = useState(false);
  const timerRef = useRef(null);
  const retryTimeoutsRef = useRef([]);

  const validateElements = useCallback(() => {
    try {
      const missing = REQUIRED_SELECTORS.filter(sel => !document.querySelector(sel));
      if (missing.length) {
        console.warn('Tour: Missing elements', missing);
        return false;
      }
      return true;
    } catch (error) {
      console.error('Tour: DOM validation error', error);
      return false;
    }
  }, []);

  const startTourWithRetry = useCallback((attempt = 1, maxAttempts = 5) => {
    if (validateElements()) {
      console.log('Tour: Starting with all elements found');
      setRun(true);
    } else if (attempt < maxAttempts) {
      const timeout = setTimeout(() => startTourWithRetry(attempt + 1), 500 * attempt);
      retryTimeoutsRef.current.push(timeout);
    } else {
      console.error('Tour: Elements not found after retries, cancelled');
    }
  }, [validateElements]);

  useEffect(() => {
    // Clear any existing timers
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    retryTimeoutsRef.current.forEach(clearTimeout);
    retryTimeoutsRef.current = [];

    if (!shouldShow(isUnlocked, hasProfile)) {
      setRun(false);
      return;
    }

    timerRef.current = setTimeout(startTourWithRetry, 1500);
    
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      retryTimeoutsRef.current.forEach(clearTimeout);
      retryTimeoutsRef.current = [];
    };
  }, [isUnlocked, hasProfile, shouldShow, startTourWithRetry]);

  // Listen for manual restart event
  useEffect(() => {
    const handleRestart = () => {
      setRun(false);
      setTimeout(() => {
        if (validateElements()) {
          setRun(true);
        } else {
          startTourWithRetry();
        }
      }, 200);
    };

    window.addEventListener('restart-dashboard-tour', handleRestart);
    return () => window.removeEventListener('restart-dashboard-tour', handleRestart);
  }, [validateElements, startTourWithRetry]);

  const handleCallback = useCallback(({ status, action, type, index }) => {
    console.log('Tour event:', { status, action, type, index });
    
    if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status) || action === ACTIONS.CLOSE) {
      complete();
      setRun(false);
      
      // Clear all timers on completion
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      retryTimeoutsRef.current.forEach(clearTimeout);
      retryTimeoutsRef.current = [];
    }
    
    if (status === STATUS.ERROR) {
      console.error('Tour error');
      setRun(false);
    }
  }, [complete]);

  if (!shouldShow(isUnlocked, hasProfile)) return null;

  return (
    <Joyride
      callback={handleCallback}
      continuous
      run={run}
      scrollToFirstStep
      showProgress
      showSkipButton
      steps={TOUR_STEPS}
      disableCloseOnEsc={false}
      hideCloseButton={false}
      spotlightClicks
      disableOverlayClose={false}
      styles={TOUR_STYLES}
      floaterProps={{
        disableAnimation: false,
        styles: { floater: { filter: 'drop-shadow(0 10px 15px rgba(0, 0, 0, 0.25))' }}
      }}
    />
  );
}