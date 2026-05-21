/**
 * End-to-end tests for complete Stripe payment flow
 * Tests the entire user journey from payment initiation to completion
 */

import { test, expect, beforeEach, afterEach, describe, vi } from 'vitest';
import fetch from 'node-fetch';
import { JSDOM } from 'jsdom';
import { TEST_ENV, TEST_USER as TEST_USER_DATA, TEST_STRIPE_KEYS, TEST_ADDRESSES } from '../testConfig';

// Mock Stripe for testing
const mockStripe = {
  redirectToCheckout: vi.fn(),
  createPaymentMethod: vi.fn(),
  confirmPayment: vi.fn(),
  retrievePaymentIntent: vi.fn()
};

// Mock environment
const TEST_CONFIG = {
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  API_URL: process.env.TEST_API_URL || TEST_ENV.localUrl,
  STRIPE_PUBLIC_KEY: process.env.VITE_STRIPE_PUBLISHABLE_KEY || TEST_STRIPE_KEYS.publishable,
  TEST_TIMEOUT: 30000
};

// Test user data
const TEST_USER = {
  address: TEST_ADDRESSES.evm,
  email: TEST_USER_DATA.email,
  credits: 100
};

// Test payment data
const TEST_PAYMENT = {
  amount: 1000, // $10.00 in cents
  currency: 'usd',
  description: 'Test credit purchase'
};

// These E2E tests require a running server at TEST_API_URL
// Skip when server is not available (CI, local development without server)
const serverAvailable = await fetch(`${TEST_CONFIG.API_URL}/api/health`, { signal: AbortSignal.timeout(2000) })
  .then(() => true)
  .catch(() => false);

describe.skipIf(!serverAvailable)('Stripe Payment Flow E2E Tests', () => {
  let dom;
  let window;
  let document;

  beforeEach(() => {
    // Set up DOM environment
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test</title>
        </head>
        <body>
          <div id="root"></div>
        </body>
      </html>
    `, {
      url: TEST_CONFIG.FRONTEND_URL,
      resources: 'usable',
      runScripts: 'dangerously'
    });

    window = dom.window;
    document = window.document;
    global.window = window;
    global.document = document;

    // Mock Stripe globally
    window.Stripe = vi.fn(() => mockStripe);

    // Clear all mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (dom) {
      dom.window.close();
    }
  });

  describe('Payment Initiation', () => {
    test('should create payment session successfully', async () => {
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: TEST_PAYMENT.amount,
          currency: TEST_PAYMENT.currency,
          userAddress: TEST_USER.address,
          successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('sessionId');
      expect(data).toHaveProperty('url');
      expect(data.url).toMatch(/^https:\/\/checkout\.stripe\.com/);
    }, TEST_CONFIG.TEST_TIMEOUT);

    test('should handle invalid payment amount', async () => {
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: -100, // Invalid negative amount
          currency: TEST_PAYMENT.currency,
          userAddress: TEST_USER.address,
          successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should validate required fields', async () => {
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          // Missing required fields
          amount: TEST_PAYMENT.amount
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('Payment Redirect Handling', () => {
    test('should handle successful payment redirect', async () => {
      const successUrl = `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success&session_id=cs_test_123`;
      
      // Simulate navigation to success URL
      const response = await fetch(successUrl);
      expect(response.status).toBe(200);

      // Test that the success page loads correctly
      const html = await response.text();
      expect(html).toContain('Payment Successful');
    });

    test('should handle payment error redirect', async () => {
      const errorUrl = `${TEST_CONFIG.FRONTEND_URL}/myheir?error=payment_failed`;
      
      // Simulate navigation to error URL
      const response = await fetch(errorUrl);
      expect(response.status).toBe(200);

      // Test that the error page loads correctly
      const html = await response.text();
      expect(html).toContain('Payment Failed');
    });

    test('should handle payment cancellation redirect', async () => {
      const cancelUrl = `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`;
      
      // Simulate navigation to cancel URL
      const response = await fetch(cancelUrl);
      expect(response.status).toBe(200);

      // Test that the cancel page loads correctly
      const html = await response.text();
      expect(html).toContain('Payment Canceled');
    });
  });

  describe('Session Validation', () => {
    test('should validate successful payment session', async () => {
      const sessionId = 'cs_test_success_session';
      
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/validate-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address
        })
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('valid', true);
      expect(data).toHaveProperty('status', 'complete');
      expect(data).toHaveProperty('amount');
    });

    test('should reject invalid session', async () => {
      const sessionId = 'cs_test_invalid_session';
      
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/validate-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('valid', false);
    });

    test('should handle session timeout', async () => {
      const expiredSessionId = 'cs_test_expired_session';
      
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/validate-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId: expiredSessionId,
          userAddress: TEST_USER.address
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
      expect(data.error).toMatch(/expired|timeout/i);
    });
  });

  describe('Credit Application', () => {
    test('should apply credits after successful payment', async () => {
      const sessionId = 'cs_test_success_with_credits';
      
      // First validate the payment
      const validateResponse = await fetch(`${TEST_CONFIG.API_URL}/api/validate-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address
        })
      });

      expect(validateResponse.status).toBe(200);

      // Then apply credits
      const applyResponse = await fetch(`${TEST_CONFIG.API_URL}/api/apply-credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address,
          credits: TEST_USER.credits
        })
      });

      expect(applyResponse.status).toBe(200);
      const data = await applyResponse.json();
      
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('creditsAdded', TEST_USER.credits);
      expect(data).toHaveProperty('newBalance');
    });

    test('should prevent duplicate credit application', async () => {
      const sessionId = 'cs_test_duplicate_session';
      
      // Apply credits first time
      const firstResponse = await fetch(`${TEST_CONFIG.API_URL}/api/apply-credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address,
          credits: TEST_USER.credits
        })
      });

      expect(firstResponse.status).toBe(200);

      // Try to apply credits again
      const secondResponse = await fetch(`${TEST_CONFIG.API_URL}/api/apply-credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          userAddress: TEST_USER.address,
          credits: TEST_USER.credits
        })
      });

      expect(secondResponse.status).toBe(400);
      const data = await secondResponse.json();
      expect(data).toHaveProperty('error');
      expect(data.error).toMatch(/already applied|duplicate/i);
    });
  });

  describe('Error Scenarios', () => {
    test('should handle network timeouts gracefully', async () => {
      // Mock slow network response
      const slowFetch = vi.fn(() => 
        new Promise(resolve => setTimeout(resolve, 35000))
      );

      vi.spyOn(global, 'fetch').mockImplementation(slowFetch);

      const startTime = Date.now();
      
      try {
        await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: TEST_PAYMENT.amount,
            currency: TEST_PAYMENT.currency,
            userAddress: TEST_USER.address,
            successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
            cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
          }),
          timeout: TEST_CONFIG.TEST_TIMEOUT
        });
      } catch (error) {
        const elapsed = Date.now() - startTime;
        expect(elapsed).toBeLessThan(TEST_CONFIG.TEST_TIMEOUT + 1000);
        expect(error.message).toMatch(/timeout|abort/i);
      }

      global.fetch.mockRestore();
    });

    test('should handle server errors', async () => {
      // Mock server error response
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 500,
        json: () => Promise.resolve({ error: 'Internal server error' })
      });

      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: TEST_PAYMENT.amount,
          currency: TEST_PAYMENT.currency,
          userAddress: TEST_USER.address,
          successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data).toHaveProperty('error');

      global.fetch.mockRestore();
    });

    test('should handle malformed responses', async () => {
      // Mock malformed JSON response
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: () => Promise.reject(new Error('Invalid JSON'))
      });

      try {
        const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: TEST_PAYMENT.amount,
            currency: TEST_PAYMENT.currency,
            userAddress: TEST_USER.address,
            successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
            cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
          })
        });

        await response.json();
      } catch (error) {
        expect(error.message).toMatch(/Invalid JSON/i);
      }

      global.fetch.mockRestore();
    });
  });

  describe('Security Tests', () => {
    test('should validate user address format', async () => {
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: TEST_PAYMENT.amount,
          currency: TEST_PAYMENT.currency,
          userAddress: 'invalid_address_format', // Invalid address
          successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
      expect(data.error).toMatch(/invalid.*address/i);
    });

    test('should sanitize redirect URLs', async () => {
      const maliciousUrl = 'javascript:alert("xss")';
      
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: TEST_PAYMENT.amount,
          currency: TEST_PAYMENT.currency,
          userAddress: TEST_USER.address,
          successUrl: maliciousUrl,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
      expect(data.error).toMatch(/invalid.*url/i);
    });

    test('should prevent amount manipulation', async () => {
      const response = await fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: 0.01, // Trying to pay almost nothing
          currency: TEST_PAYMENT.currency,
          userAddress: TEST_USER.address,
          successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
          cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
        })
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
      expect(data.error).toMatch(/minimum.*amount/i);
    });
  });

  describe('Rate Limiting', () => {
    test('should respect rate limits for payment creation', async () => {
      const requests = [];
      
      // Make multiple rapid requests
      for (let i = 0; i < 35; i++) {
        requests.push(
          fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              amount: TEST_PAYMENT.amount,
              currency: TEST_PAYMENT.currency,
              userAddress: TEST_USER.address,
              successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
              cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
            })
          })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });

    test('should include retry-after header on rate limit', async () => {
      // First, trigger rate limit
      const requests = [];
      for (let i = 0; i < 35; i++) {
        requests.push(
          fetch(`${TEST_CONFIG.API_URL}/api/create-payment-session`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              amount: TEST_PAYMENT.amount,
              currency: TEST_PAYMENT.currency,
              userAddress: TEST_USER.address,
              successUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?credits=success`,
              cancelUrl: `${TEST_CONFIG.FRONTEND_URL}/myheir?canceled=true`
            })
          })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponse = responses.find(r => r.status === 429);
      
      if (rateLimitedResponse) {
        expect(rateLimitedResponse.headers.get('retry-after')).toBeTruthy();
        const retryAfter = parseInt(rateLimitedResponse.headers.get('retry-after'));
        expect(retryAfter).toBeGreaterThan(0);
      }
    });
  });
});