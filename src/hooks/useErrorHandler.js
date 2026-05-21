/**
 * React Hook for Error Handling
 * Provides error handling utilities for React components
 */
import { useState, useCallback } from 'react';
import { handleError, parseError, getUserFriendlyMessage } from '../utils/errorHandler';

export function useErrorHandler() {
  const [notification, setNotification] = useState(null);

  const showNotification = useCallback((notificationData) => {
    setNotification(notificationData);
  }, []);

  const hideNotification = useCallback(() => {
    setNotification(null);
  }, []);

  const handleErrorWithNotification = useCallback(async (error, context = {}) => {
    const result = await handleError(error, {
      onNotify: showNotification,
      context
    });
    return result;
  }, [showNotification]);

  const parseErrorForDisplay = useCallback((error) => {
    const parsed = parseError(error);
    return {
      ...parsed,
      userMessage: getUserFriendlyMessage(parsed)
    };
  }, []);

  return {
    notification,
    showNotification,
    hideNotification,
    handleError: handleErrorWithNotification,
    parseError: parseErrorForDisplay
  };
}

export default useErrorHandler;

