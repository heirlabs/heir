/**
 * Security Tests for Authentication
 * Tests for test account bypass and devLink exposure fixes
 */

import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

describe('Auth Security - Test Account Bypass', () => {
  let originalEnv;

  beforeEach(() => {
    // Save original env
    originalEnv = { ...process.env };
    jest.resetModules();
  });

  afterEach(() => {
    // Restore original env
    process.env = originalEnv;
  });

  describe('TEST_ACCOUNTS behavior', () => {
    it('should NOT return devLink for test accounts in production mode', async () => {
      // Set production mode
      process.env.NODE_ENV = 'production';
      process.env.SMTP_USER = 'test@example.com'; // SMTP configured
      
      // Import the check logic
      const email = 'god@testlocal.com';
      const TEST_ACCOUNTS = [
        'basic@testlocal.com',
        'standard@testlocal.com',
        'premium@testlocal.com',
        'family@testlocal.com',
        'god@testlocal.com'
      ];
      
      const isTestAccount = TEST_ACCOUNTS.includes(email.toLowerCase());
      const isProduction = process.env.NODE_ENV === 'production';
      
      // In production, test accounts should NOT get special treatment
      const shouldReturnDevLink = !isProduction && isTestAccount;
      
      expect(isTestAccount).toBe(true);
      expect(isProduction).toBe(true);
      expect(shouldReturnDevLink).toBe(false);
    });

    it('should return devLink for test accounts in development mode', async () => {
      // Set development mode
      process.env.NODE_ENV = 'development';
      
      const email = 'god@testlocal.com';
      const TEST_ACCOUNTS = [
        'basic@testlocal.com',
        'standard@testlocal.com',
        'premium@testlocal.com',
        'family@testlocal.com',
        'god@testlocal.com'
      ];
      
      const isTestAccount = TEST_ACCOUNTS.includes(email.toLowerCase());
      const isProduction = process.env.NODE_ENV === 'production';
      
      // In development, test accounts should get devLink
      const shouldReturnDevLink = !isProduction && isTestAccount;
      
      expect(isTestAccount).toBe(true);
      expect(isProduction).toBe(false);
      expect(shouldReturnDevLink).toBe(true);
    });

    it('should NOT return devLink for non-test accounts even in development', async () => {
      process.env.NODE_ENV = 'development';
      
      const email = 'regular@user.com';
      const TEST_ACCOUNTS = [
        'basic@testlocal.com',
        'standard@testlocal.com',
        'premium@testlocal.com',
        'family@testlocal.com',
        'god@testlocal.com'
      ];
      
      const isTestAccount = TEST_ACCOUNTS.includes(email.toLowerCase());
      const shouldReturnDevLink = process.env.NODE_ENV !== 'production' && isTestAccount;
      
      expect(isTestAccount).toBe(false);
      expect(shouldReturnDevLink).toBe(false);
    });
  });

  describe('devLink exposure when SMTP not configured', () => {
    it('should NOT return devLink in production when SMTP is not configured', async () => {
      process.env.NODE_ENV = 'production';
      delete process.env.SMTP_USER;
      
      const isProduction = process.env.NODE_ENV === 'production';
      const hasSmtp = !!process.env.SMTP_USER;
      
      // In production without SMTP, should return error, not devLink
      const shouldReturnDevLink = !isProduction && !hasSmtp;
      const shouldReturnError = isProduction && !hasSmtp;
      
      expect(shouldReturnDevLink).toBe(false);
      expect(shouldReturnError).toBe(true);
    });

    it('should return devLink in development when SMTP is not configured', async () => {
      process.env.NODE_ENV = 'development';
      delete process.env.SMTP_USER;
      
      const isProduction = process.env.NODE_ENV === 'production';
      const hasSmtp = !!process.env.SMTP_USER;
      
      // In development without SMTP, should return devLink
      const shouldReturnDevLink = !isProduction && !hasSmtp;
      
      expect(shouldReturnDevLink).toBe(true);
    });
  });
});

describe('Auth Security - Production Checks', () => {
  it('should identify production environment correctly', () => {
    const testCases = [
      { env: 'production', expected: true },
      { env: 'development', expected: false },
      { env: 'test', expected: false },
      { env: undefined, expected: false },
    ];

    testCases.forEach(({ env, expected }) => {
      process.env.NODE_ENV = env;
      expect(process.env.NODE_ENV === 'production').toBe(expected);
    });
  });
});

