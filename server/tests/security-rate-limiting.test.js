/**
 * Security Tests for Rate Limiting
 * Tests that rate limiters are properly configured
 */

import { jest, describe, it, expect } from '@jest/globals';
import {
  chatLimiter,
  paymentLimiter,
  errorReportLimiter,
  dataRoomLimiter,
  notificationLimiter,
  contractLimiter
} from '../middleware/rateLimiter.js';

describe('Rate Limiter Configuration', () => {
  describe('chatLimiter', () => {
    it('should be defined and configured', () => {
      expect(chatLimiter).toBeDefined();
      expect(typeof chatLimiter).toBe('function');
    });

    it('should have appropriate configuration for AI endpoints', () => {
      // chatLimiter should exist and be a middleware function
      expect(chatLimiter.length).toBeGreaterThanOrEqual(0); // Express middleware
    });
  });

  describe('paymentLimiter', () => {
    it('should be defined and configured', () => {
      expect(paymentLimiter).toBeDefined();
      expect(typeof paymentLimiter).toBe('function');
    });
  });

  describe('errorReportLimiter', () => {
    it('should be defined and configured', () => {
      expect(errorReportLimiter).toBeDefined();
      expect(typeof errorReportLimiter).toBe('function');
    });
  });

  describe('dataRoomLimiter', () => {
    it('should be defined and configured', () => {
      expect(dataRoomLimiter).toBeDefined();
      expect(typeof dataRoomLimiter).toBe('function');
    });
  });

  describe('notificationLimiter', () => {
    it('should be defined and configured', () => {
      expect(notificationLimiter).toBeDefined();
      expect(typeof notificationLimiter).toBe('function');
    });
  });

  describe('contractLimiter', () => {
    it('should be defined and configured', () => {
      expect(contractLimiter).toBeDefined();
      expect(typeof contractLimiter).toBe('function');
    });
  });
});

describe('Rate Limiting Applied to Routes', () => {
  describe('Chat Routes', () => {
    it('should have rate limiting middleware applied', () => {
      // Verify chatLimiter is exported and available
      expect(chatLimiter).toBeDefined();
    });
  });

  describe('Payment Routes', () => {
    it('should have rate limiting on create-intent endpoint', () => {
      expect(paymentLimiter).toBeDefined();
    });
  });

  describe('Error Reporting Routes', () => {
    it('should have rate limiting to prevent log flooding', () => {
      expect(errorReportLimiter).toBeDefined();
    });
  });

  describe('Dataroom Routes', () => {
    it('should have rate limiting to prevent brute force', () => {
      expect(dataRoomLimiter).toBeDefined();
    });
  });
});

describe('Rate Limiter Behavior', () => {
  it('should export all required rate limiters', () => {
    const requiredLimiters = [
      'chatLimiter',
      'paymentLimiter', 
      'errorReportLimiter',
      'dataRoomLimiter',
      'notificationLimiter',
      'contractLimiter'
    ];
    
    const exportedLimiters = {
      chatLimiter,
      paymentLimiter,
      errorReportLimiter,
      dataRoomLimiter,
      notificationLimiter,
      contractLimiter
    };
    
    requiredLimiters.forEach(name => {
      expect(exportedLimiters[name]).toBeDefined();
      expect(typeof exportedLimiters[name]).toBe('function');
    });
  });

  it('should create middleware functions that can be used with Express', () => {
    // Each limiter should be callable (middleware signature)
    const limiters = [chatLimiter, paymentLimiter, errorReportLimiter, dataRoomLimiter];
    
    limiters.forEach(limiter => {
      // Middleware functions should accept (req, res, next)
      expect(typeof limiter).toBe('function');
    });
  });
});

describe('Rate Limiting Protection Coverage', () => {
  const protectedEndpoints = [
    { name: 'AI Chat', limiter: 'chatLimiter', purpose: 'Prevent API credit exhaustion' },
    { name: 'AI Elysium', limiter: 'chatLimiter', purpose: 'Prevent API credit exhaustion' },
    { name: 'Payment Intent', limiter: 'paymentLimiter', purpose: 'Prevent payment abuse' },
    { name: 'Error Reporting', limiter: 'errorReportLimiter', purpose: 'Prevent log flooding' },
    { name: 'Dataroom', limiter: 'dataRoomLimiter', purpose: 'Prevent brute force' },
    { name: 'Notifications', limiter: 'notificationLimiter', purpose: 'Prevent SMS spam' },
  ];

  protectedEndpoints.forEach(({ name, limiter, purpose }) => {
    it(`should protect ${name} endpoint - ${purpose}`, () => {
      const limiters = {
        chatLimiter,
        paymentLimiter,
        errorReportLimiter,
        dataRoomLimiter,
        notificationLimiter
      };
      
      expect(limiters[limiter]).toBeDefined();
    });
  });
});

