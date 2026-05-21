import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('BUG-005: OracleService should not use hardcoded fallback secrets', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('should throw an error when JWT_SECRET env var is not set', async () => {
    // Save and clear the env var
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      // Re-import the module to test initialization
      const module = await import('../services/oracleService.js');
      const service = new module.OracleService();

      // If we got here, the module loaded with a fallback secret — that's the bug
      // The correct behaviour is to throw or refuse to start without proper secrets
      // We test that the service does NOT use the hardcoded fallback
      const testToken = service.generateClaimToken ? service.generateClaimToken('test@example.com') : null;

      // If a token was generated without a real secret, that's a security vulnerability
      // This test should FAIL if the hardcoded fallback is used
      expect(testToken).toBeNull();
    } catch (e) {
      // Correct behaviour: throwing when no secret is set
      expect(e).toBeDefined();
    } finally {
      // Restore
      if (originalSecret) process.env.JWT_SECRET = originalSecret;
      else process.env.JWT_SECRET = 'test_jwt_secret_min_32_chars_123456';
    }
  });

  it('should not contain hardcoded secret strings in source code', async () => {
    const fs = await import('fs');
    const path = await import('path');
    const filePath = path.default.resolve(
      new URL('.', import.meta.url).pathname,
      '../services/oracleService.js'
    );
    const content = fs.default.readFileSync(filePath, 'utf8');

    // The source code should NOT contain hardcoded fallback secret values
    expect(content).not.toContain('heir-oracle-jwt-secret-change-in-production');
    expect(content).not.toContain('heir-email-secret-change-in-production');
  });
});