/**
 * Global Error Handler Service
 * Provides consistent error handling, logging, and user feedback across the platform
 */

import { analytics } from './analytics';

// Error severity levels
export const ErrorSeverity = {
  CRITICAL: 'critical',  // System failure, data loss risk
  ERROR: 'error',        // Operation failed
  WARNING: 'warning',    // Degraded performance
  INFO: 'info'          // Informational
};

// Error categories
export const ErrorCategory = {
  AUTH: 'authentication',
  WALLET: 'wallet',
  CONTRACT: 'contract',
  NETWORK: 'network',
  VALIDATION: 'validation',
  API: 'api',
  STORAGE: 'storage',
  DEFI: 'defi',
  PAYMENT: 'payment',
  UNKNOWN: 'unknown'
};

// Recoverable error codes
const RECOVERABLE_ERRORS = [
  'NETWORK_ERROR',
  'TIMEOUT',
  'RATE_LIMIT',
  'SESSION_EXPIRED',
  'WALLET_LOCKED',
  'INSUFFICIENT_GAS'
];

// Error code to user message mapping
const ERROR_MESSAGES = {
  // Authentication errors
  'AUTH_SESSION_EXPIRED': 'Your session has expired. Please log in again.',
  'AUTH_INVALID_CREDENTIALS': 'Invalid credentials. Please check and try again.',
  'AUTH_UNAUTHORIZED': 'You are not authorized to perform this action.',
  'AUTH_FAILED': 'Authentication failed. Please try again.',
  
  // Wallet errors
  'WALLET_LOCKED': 'Please unlock your wallet to continue.',
  'WALLET_NOT_CONNECTED': 'Please connect your wallet first.',
  'WALLET_WRONG_NETWORK': 'Please switch to the correct network.',
  'INSUFFICIENT_FUNDS': 'Insufficient funds for this transaction.',
  'INSUFFICIENT_GAS': 'Insufficient gas for this transaction.',
  'TRANSACTION_REJECTED': 'Transaction was rejected.',
  'TRANSACTION_FAILED': 'Transaction failed. Please try again.',
  
  // Network errors
  'NETWORK_ERROR': 'Connection issue. Please check your internet connection.',
  'TIMEOUT': 'Request timed out. Please try again.',
  'RATE_LIMIT': 'Too many requests. Please wait a moment and try again.',
  'SERVICE_UNAVAILABLE': 'Service temporarily unavailable. Please try again later.',
  
  // Validation errors
  'VALIDATION_ERROR': 'Please check your input and try again.',
  'INVALID_ADDRESS': 'Invalid blockchain address format.',
  'INVALID_AMOUNT': 'Invalid amount entered.',
  'MISSING_REQUIRED': 'Please fill in all required fields.',
  
  // Contract errors
  'CONTRACT_DEPLOY_FAILED': 'Failed to deploy contract. Please try again.',
  'CONTRACT_CALL_FAILED': 'Contract operation failed.',
  'CONTRACT_NOT_FOUND': 'Contract not found on the blockchain.',
  
  // DeFi errors
  'DEFI_DISABLED': 'DeFi features are currently disabled.',
  'DEFI_NOT_INITIALIZED': 'DeFi service is not available.',
  'STAKING_FAILED': 'Staking operation failed.',
  'VESTING_FAILED': 'Vesting operation failed.',
  
  // Payment errors
  'PAYMENT_FAILED': 'Payment processing failed. Please try again.',
  'PAYMENT_DECLINED': 'Payment was declined.',
  'INVALID_PAYMENT_METHOD': 'Invalid payment method.',
  
  // Storage errors
  'STORAGE_QUOTA_EXCEEDED': 'Storage quota exceeded. Please clear some data.',
  'STORAGE_UNAVAILABLE': 'Local storage is not available.',
  
  // Generic errors
  'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again.',
  'OPERATION_FAILED': 'Operation failed. Please try again.',
  'NOT_IMPLEMENTED': 'This feature is not yet available.'
};

/**
 * Global Error Handler Class
 */
class ErrorHandler {
  constructor() {
    this.errorListeners = [];
    this.errorHistory = [];
    this.maxHistorySize = 100;
    this.notificationCallback = null;
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  /**
   * Main error handling method
   * @param {Error|Object} error - The error to handle
   * @param {Object} context - Additional context about the error
   * @param {string} severity - Error severity level
   */
  handle(error, context = {}, severity = ErrorSeverity.ERROR) {
    try {
      // Normalize error object
      const normalizedError = this.normalizeError(error, context);
      
      // Add to history
      this.addToHistory(normalizedError);
      
      // Log to console in development
      if (!this.isProduction) {
        this.logToConsole(normalizedError, severity);
      }
      
      // Log to monitoring service
      this.logToMonitoring(normalizedError, context, severity);
      
      // Get user-friendly message
      const userMessage = this.getUserMessage(normalizedError);
      
      // Show notification to user
      this.showNotification(userMessage, severity, normalizedError);
      
      // Track in analytics
      this.trackError(normalizedError, context);
      
      // Notify listeners
      this.notifyListeners(normalizedError, severity);
      
      // Offer recovery if applicable
      if (this.isRecoverable(normalizedError)) {
        this.offerRecovery(normalizedError, context);
      }
      
      return normalizedError;
    } catch (handlerError) {
      // Fallback if error handler itself fails
      console.error('Error handler failed:', handlerError);
      console.error('Original error:', error);
    }
  }

  /**
   * Normalize error into consistent format
   */
  normalizeError(error, context) {
    if (error instanceof Error) {
      return {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message,
        stack: error.stack,
        category: this.categorizeError(error),
        timestamp: Date.now(),
        context
      };
    }
    
    if (typeof error === 'object') {
      return {
        code: error.code || error.type || 'UNKNOWN_ERROR',
        message: error.message || error.error || 'Unknown error',
        details: error.details || error.data,
        category: error.category || this.categorizeError(error),
        timestamp: Date.now(),
        context
      };
    }
    
    return {
      code: 'UNKNOWN_ERROR',
      message: String(error),
      category: ErrorCategory.UNKNOWN,
      timestamp: Date.now(),
      context
    };
  }

  /**
   * Categorize error based on code or message
   */
  categorizeError(error) {
    const code = error.code || '';
    const message = error.message || '';
    
    if (code.startsWith('AUTH_') || message.includes('auth')) {
      return ErrorCategory.AUTH;
    }
    if (code.startsWith('WALLET_') || message.includes('wallet')) {
      return ErrorCategory.WALLET;
    }
    if (code.startsWith('CONTRACT_') || message.includes('contract')) {
      return ErrorCategory.CONTRACT;
    }
    if (code.includes('NETWORK') || message.includes('network') || message.includes('fetch')) {
      return ErrorCategory.NETWORK;
    }
    if (code.includes('VALIDATION') || message.includes('invalid')) {
      return ErrorCategory.VALIDATION;
    }
    if (code.includes('DEFI') || message.includes('defi') || message.includes('staking')) {
      return ErrorCategory.DEFI;
    }
    if (code.includes('PAYMENT') || message.includes('payment') || message.includes('stripe')) {
      return ErrorCategory.PAYMENT;
    }
    if (code.includes('STORAGE') || message.includes('storage')) {
      return ErrorCategory.STORAGE;
    }
    
    return ErrorCategory.UNKNOWN;
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage(error) {
    // Check for specific error code
    if (ERROR_MESSAGES[error.code]) {
      return ERROR_MESSAGES[error.code];
    }
    
    // Check for validation errors with details
    if (error.category === ErrorCategory.VALIDATION && error.details) {
      return error.details;
    }
    
    // Check for API errors with message
    if (error.category === ErrorCategory.API && error.message) {
      // Sanitize technical details from API messages
      const sanitized = error.message
        .replace(/\b(0x[a-fA-F0-9]+)\b/g, '[address]')
        .replace(/\b(\d{3,})\b/g, '[number]')
        .replace(/https?:\/\/[^\s]+/g, '[url]');
      return sanitized;
    }
    
    // Generic messages by category
    const categoryMessages = {
      [ErrorCategory.AUTH]: 'Authentication error. Please try logging in again.',
      [ErrorCategory.WALLET]: 'Wallet error. Please check your wallet connection.',
      [ErrorCategory.CONTRACT]: 'Smart contract error. Please try again.',
      [ErrorCategory.NETWORK]: 'Network error. Please check your connection.',
      [ErrorCategory.VALIDATION]: 'Please check your input and try again.',
      [ErrorCategory.DEFI]: 'DeFi service error. Please try again.',
      [ErrorCategory.PAYMENT]: 'Payment error. Please try again.',
      [ErrorCategory.STORAGE]: 'Storage error. Please try again.'
    };
    
    return categoryMessages[error.category] || 'An unexpected error occurred. Please try again.';
  }

  /**
   * Check if error is recoverable
   */
  isRecoverable(error) {
    return RECOVERABLE_ERRORS.includes(error.code) || 
           error.category === ErrorCategory.NETWORK ||
           error.code === 'SESSION_EXPIRED';
  }

  /**
   * Offer recovery options to user
   */
  offerRecovery(error, context) {
    const recoveryOptions = {
      'NETWORK_ERROR': { action: 'retry', label: 'Retry Connection' },
      'TIMEOUT': { action: 'retry', label: 'Try Again' },
      'RATE_LIMIT': { action: 'wait', label: 'Wait and Retry' },
      'SESSION_EXPIRED': { action: 'login', label: 'Log In Again' },
      'WALLET_LOCKED': { action: 'unlock', label: 'Unlock Wallet' },
      'INSUFFICIENT_GAS': { action: 'adjust', label: 'Adjust Gas' }
    };
    
    const recovery = recoveryOptions[error.code];
    if (recovery && this.notificationCallback) {
      this.notificationCallback({
        type: 'recovery',
        action: recovery.action,
        label: recovery.label,
        error,
        context
      });
    }
  }

  /**
   * Show notification to user
   */
  showNotification(message, severity, error) {
    if (this.notificationCallback) {
      this.notificationCallback({
        type: 'error',
        message,
        severity,
        error,
        timestamp: Date.now()
      });
    }
  }

  /**
   * Log to console (development only)
   */
  logToConsole(error, severity) {
    const style = {
      [ErrorSeverity.CRITICAL]: 'color: red; font-weight: bold;',
      [ErrorSeverity.ERROR]: 'color: red;',
      [ErrorSeverity.WARNING]: 'color: orange;',
      [ErrorSeverity.INFO]: 'color: blue;'
    };
    
    console.group(`%c[${severity.toUpperCase()}] ${error.code}`, style[severity]);
    console.error('Error:', error.message);
    if (error.details) console.error('Details:', error.details);
    if (error.context) console.error('Context:', error.context);
    if (error.stack) console.error('Stack:', error.stack);
    console.groupEnd();
  }

  /**
   * Log to monitoring service (e.g., Sentry)
   */
  logToMonitoring(error, context, severity) {
    // Integration with monitoring service
    if (window.Sentry && this.isProduction) {
      window.Sentry.captureException(new Error(error.message), {
        level: severity,
        tags: {
          category: error.category,
          code: error.code
        },
        extra: {
          context,
          details: error.details
        }
      });
    }
  }

  /**
   * Track error in analytics
   */
  trackError(error, context) {
    analytics.track('error_occurred', {
      error_code: error.code,
      error_category: error.category,
      error_message: error.message,
      ...context
    });
  }

  /**
   * Add error to history
   */
  addToHistory(error) {
    this.errorHistory.push(error);
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.shift();
    }
  }

  /**
   * Register error listener
   */
  addListener(callback) {
    this.errorListeners.push(callback);
  }

  /**
   * Remove error listener
   */
  removeListener(callback) {
    this.errorListeners = this.errorListeners.filter(l => l !== callback);
  }

  /**
   * Notify all listeners
   */
  notifyListeners(error, severity) {
    this.errorListeners.forEach(listener => {
      try {
        listener(error, severity);
      } catch (e) {
        console.error('Error listener failed:', e);
      }
    });
  }

  /**
   * Set notification callback
   */
  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  /**
   * Get error history
   */
  getHistory() {
    return [...this.errorHistory];
  }

  /**
   * Clear error history
   */
  clearHistory() {
    this.errorHistory = [];
  }

  /**
   * Create wrapped async function with error handling
   */
  wrapAsync(fn, context = {}) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        this.handle(error, {
          function: fn.name || 'anonymous',
          arguments: args.map(a => typeof a),
          ...context
        });
        throw error;
      }
    };
  }

  /**
   * Create wrapped function with error handling
   */
  wrap(fn, context = {}) {
    return (...args) => {
      try {
        return fn(...args);
      } catch (error) {
        this.handle(error, {
          function: fn.name || 'anonymous',
          arguments: args.map(a => typeof a),
          ...context
        });
        throw error;
      }
    };
  }
}

// Create singleton instance
const errorHandler = new ErrorHandler();

// Set up global error handlers
if (typeof window !== 'undefined') {
  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    errorHandler.handle(event.reason, {
      type: 'unhandledRejection',
      promise: event.promise
    }, ErrorSeverity.ERROR);
  });
  
  // Handle global errors
  window.addEventListener('error', (event) => {
    errorHandler.handle(event.error || event, {
      type: 'globalError',
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno
    }, ErrorSeverity.CRITICAL);
  });
}

// Export singleton instance and utilities
export default errorHandler;
export { errorHandler };