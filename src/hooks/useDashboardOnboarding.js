import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'heir-dashboard-onboarding-completed';

const safeLocalStorage = {
  get: (key) => {
    try {
      return localStorage?.getItem?.(key) === 'true';
    } catch {
      return false;
    }
  },
  set: (key, value) => {
    try {
      if (typeof Storage !== 'undefined' && localStorage?.setItem) {
        localStorage.setItem(key, String(value));
      }
    } catch (error) {
      console.warn('Dashboard onboarding: localStorage write failed', error);
    }
  }
};

export function useDashboardOnboarding() {
  const [isCompleted, setIsCompleted] = useState(() => safeLocalStorage.get(STORAGE_KEY));

  useEffect(() => {
    safeLocalStorage.set(STORAGE_KEY, isCompleted);
  }, [isCompleted]);

  const complete = useCallback(() => setIsCompleted(true), []);
  const reset = useCallback(() => setIsCompleted(false), []);
  const restart = useCallback(() => {
    setIsCompleted(false);
    // Add a small delay to ensure tour starts after state update
    setTimeout(() => window.dispatchEvent(new Event('restart-dashboard-tour')), 100);
  }, []);
  const shouldShow = useCallback((isUnlocked, hasProfile, forceShow = false) => 
    forceShow || (!isCompleted && isUnlocked && hasProfile), [isCompleted]);

  return {
    isCompleted,
    complete,
    reset,
    restart,
    shouldShow
  };
}

export default useDashboardOnboarding;