import { createLogger } from '../utils/logger.js';

const logger = createLogger('ErrorHandler');

// Custom error classes
export class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.field = field;
  }
}

export class AuthenticationError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'AuthenticationError';
    this.statusCode = 401;
  }
}

export class AuthorizationError extends Error {
  constructor(message = 'Insufficient permissions') {
    super(message);
    this.name = 'AuthorizationError';
    this.statusCode = 403;
  }
}

export class NotFoundError extends Error {
  constructor(resource = 'Resource') {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

export class RateLimitError extends Error {
  constructor(message = 'Too many requests', retryAfter = null) {
    super(message);
    this.name = 'RateLimitError';
    this.statusCode = 429;
    this.retryAfter = retryAfter;
  }
}

export class ExternalServiceError extends Error {
  constructor(service, originalError = null) {
    super(`External service error: ${service}`);
    this.name = 'ExternalServiceError';
    this.statusCode = 503;
    this.service = service;
    this.originalError = originalError;
  }
}

// Async error wrapper for route handlers
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Global error handler middleware
export const globalErrorHandler = (err, req, res, next) => {
  // Default error values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errorResponse = {
    error: message,
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  // Log error details
  const logContext = {
    error: err.message,
    stack: err.stack,
    statusCode,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userId: req.user?._id,
    requestId: req.requestId
  };

  // Handle specific error types
  if (err.name === 'ValidationError' && err.errors) {
    // Mongoose validation error
    statusCode = 400;
    const errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
    errorResponse = {
      ...errorResponse,
      error: 'Validation failed',
      errors
    };
    logger.warn('Validation error', { ...logContext, errors });
  } else if (err.name === 'MongoServerError' && err.code === 11000) {
    // MongoDB duplicate key error
    statusCode = 409;
    const field = Object.keys(err.keyPattern)[0];
    errorResponse = {
      ...errorResponse,
      error: 'Duplicate value',
      field,
      message: `${field} already exists`
    };
    logger.warn('Duplicate key error', { ...logContext, field });
  } else if (err.name === 'JsonWebTokenError') {
    // JWT errors
    statusCode = 401;
    errorResponse.error = 'Invalid authentication token';
    logger.warn('JWT error', logContext);
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    errorResponse.error = 'Authentication token expired';
    logger.warn('JWT expired', logContext);
  } else if (err.name === 'CastError') {
    // Mongoose cast error (invalid ObjectId, etc)
    statusCode = 400;
    errorResponse.error = 'Invalid data format';
    logger.warn('Cast error', logContext);
  } else if (statusCode >= 500) {
    // Server errors - log with error level
    logger.error('Server error', logContext);
    
    // Don't expose internal error details in production
    if (process.env.NODE_ENV === 'production') {
      errorResponse = {
        error: 'An error occurred processing your request',
        timestamp: errorResponse.timestamp,
        path: errorResponse.path,
        method: errorResponse.method,
        requestId: req.requestId
      };
    } else {
      // Include stack trace in development
      errorResponse.stack = err.stack;
    }
  } else {
    // Client errors - log with warn level
    logger.warn('Client error', logContext);
  }

  // Add rate limit headers if applicable
  if (err.name === 'RateLimitError' && err.retryAfter) {
    res.set('Retry-After', err.retryAfter);
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

// 404 handler
export const notFoundHandler = (req, res) => {
  logger.warn('Route not found', {
    path: req.path,
    method: req.method,
    ip: req.ip
  });
  
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
};

// Graceful shutdown handler
export const setupGracefulShutdown = (server) => {
  let isShuttingDown = false;

  const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    logger.info(`Received ${signal}, starting graceful shutdown...`);

    // Stop accepting new requests
    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        // Close database connections
        const mongoose = await import('mongoose');
        await mongoose.connection.close();
        logger.info('MongoDB connection closed');

        // Cleanup other resources
        // Add any other cleanup tasks here

        logger.info('Graceful shutdown complete');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', error);
        process.exit(1);
      }
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  // Handle termination signals
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Handle uncaught errors
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', { error: error.message, stack: error.stack });
    gracefulShutdown('uncaughtException');
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection', { reason, promise });
    gracefulShutdown('unhandledRejection');
  });
};

export default {
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  ExternalServiceError,
  asyncHandler,
  globalErrorHandler,
  notFoundHandler,
  setupGracefulShutdown
};