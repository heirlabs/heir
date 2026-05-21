/**
 * Centralized Error Handling Utility
 * Provides consistent error handling, logging, and user notifications throughout the app
 */

import { API } from '../config';

/**
 * Error types for categorization
 */
export const ErrorType = {
  NETWORK: 'NETWORK',
  VALIDATION: 'VALIDATION',
  AUTH: 'AUTH',
  PERMISSION: 'PERMISSION',
  NOT_FOUND: 'NOT_FOUND',
  SERVER: 'SERVER',
  UNKNOWN: 'UNKNOWN'
};

/**
 * Error severity levels
 */
export const ErrorSeverity = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

/**
 * Parse error to extract user-friendly message
 */
export function parseError(error) {
  // Handle Error objects
  if (error instanceof Error) {
    return {
      message: error.message,
      type: ErrorType.UNKNOWN,
      severity: ErrorSeverity.MEDIUM,
      originalError: error
    };
  }

  // Handle string errors
  if (typeof error === 'string') {
    return {
      message: error,
      type: ErrorType.UNKNOWN,
      severity: ErrorSeverity.MEDIUM,
      originalError: null
    };
  }

  // Handle API error responses
  if (error?.response) {
    const status = error.response.status;
    const data = error.response.data || {};
    
    let type = ErrorType.UNKNOWN;
    let severity = ErrorSeverity.MEDIUM;
    
    if (status === 401 || status === 403) {
      type = ErrorType.AUTH;
      severity = ErrorSeverity.HIGH;
    } else if (status === 404) {
      type = ErrorType.NOT_FOUND;
      severity = ErrorSeverity.LOW;
    } else if (status === 400 || status === 422) {
      type = ErrorType.VALIDATION;
      severity = ErrorSeverity.MEDIUM;
    } else if (status >= 500) {
      type = ErrorType.SERVER;
      severity = ErrorSeverity.HIGH;
    } else if (status === 0 || error.code === 'ECONNABORTED') {
      type = ErrorType.NETWORK;
      severity = ErrorSeverity.HIGH;
    }

    return {
      message: data.error || data.message || `Request failed with status ${status}`,
      type,
      severity,
      status,
      originalError: error,
      details: data.details || data
    };
  }

  // Handle network errors
  if (error?.code === 'NETWORK_ERROR' || !navigator.onLine) {
    return {
      message: 'Network connection unavailable. Please check your internet connection.',
      type: ErrorType.NETWORK,
      severity: ErrorSeverity.HIGH,
      originalError: error
    };
  }

  // Handle timeout errors
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
    return {
      message: 'Request timed out. Please try again.',
      type: ErrorType.NETWORK,
      severity: ErrorSeverity.MEDIUM,
      originalError: error
    };
  }

  // Default fallback
  return {
    message: error?.message || 'An unexpected error occurred',
    type: ErrorType.UNKNOWN,
    severity: ErrorSeverity.MEDIUM,
    originalError: error
  };
}

/**
 * Get user-friendly error message based on error type
 */
export function getUserFriendlyMessage(parsedError) {
  const { message, type, status } = parsedError;

  // Custom messages for specific error types
  const customMessages = {
    [ErrorType.NETWORK]: 'Unable to connect to the server. Please check your internet connection and try again.',
    [ErrorType.AUTH]: 'Your session has expired. Please log in again.',
    [ErrorType.PERMISSION]: 'You do not have permission to perform this action.',
    [ErrorType.NOT_FOUND]: 'The requested resource was not found.',
    [ErrorType.VALIDATION]: message || 'Please check your input and try again.',
    [ErrorType.SERVER]: 'A server error occurred. Our team has been notified. Please try again later.',
    [ErrorType.UNKNOWN]: message || 'An unexpected error occurred. Please try again.'
  };

  return customMessages[type] || message;
}

/**
 * Log error to console and optionally report to backend
 */
export async function logError(error, context = {}) {
  const parsed = parseError(error);
  const userMessage = getUserFriendlyMessage(parsed);

  // Always log to console in development
  if (import.meta.env.DEV) {
    console.error('[ErrorHandler]', {
      message: userMessage,
      type: parsed.type,
      severity: parsed.severity,
      context,
      originalError: parsed.originalError
    });
  }

  // Report critical errors to backend in production
  if (parsed.severity === ErrorSeverity.CRITICAL || parsed.severity === ErrorSeverity.HIGH) {
    try {
      await fetch(`${API.URL}/api/errors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          message: userMessage,
          type: parsed.type,
          severity: parsed.severity,
          status: parsed.status,
          context,
          url: window.location.href,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent
        })
      });
    } catch (reportError) {
      // Silently fail error reporting to avoid cascading errors
      if (import.meta.env.DEV) {
        console.warn('[ErrorHandler] Failed to report error:', reportError);
      }
    }
  }

  return {
    parsed,
    userMessage,
    shouldNotify: parsed.severity !== ErrorSeverity.LOW
  };
}

/**
 * Handle error with consistent logging and user notification
 * @param {Error|string|object} error - The error to handle
 * @param {Object} options - Options for error handling
 * @param {Function} options.onNotify - Callback to show notification to user
 * @param {Object} options.context - Additional context for logging
 * @param {boolean} options.silent - If true, don't show user notification
 * @returns {Promise<Object>} Parsed error information
 */
export async function handleError(error, options = {}) {
  const { onNotify, context = {}, silent = false } = options;
  
  const { parsed, userMessage, shouldNotify } = await logError(error, context);

  // Show user notification if appropriate
  if (shouldNotify && !silent && onNotify) {
    onNotify({
      type: parsed.severity === ErrorSeverity.CRITICAL || parsed.severity === ErrorSeverity.HIGH ? 'error' : 'warning',
      message: userMessage,
      duration: parsed.severity === ErrorSeverity.CRITICAL ? 0 : 5000 // Critical errors don't auto-dismiss
    });
  }

  return {
    parsed,
    userMessage,
    shouldNotify
  };
}

/**
 * Wrap async function with error handling
 */
export function withErrorHandling(fn, options = {}) {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      await handleError(error, options);
      throw error; // Re-throw to allow caller to handle if needed
    }
  };
}

/**
 * Create error handler hook for React components
 */
export function createErrorHandler(onNotify) {
  return {
    handle: (error, context = {}) => handleError(error, { onNotify, context }),
    parse: parseError,
    getUserMessage: (error) => getUserFriendlyMessage(parseError(error))
  };
}

export default {
  parseError,
  getUserFriendlyMessage,
  logError,
  handleError,
  withErrorHandling,
  createErrorHandler,
  ErrorType,
  ErrorSeverity
};

