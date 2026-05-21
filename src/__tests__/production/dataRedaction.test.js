/**
 * Production Data Redaction Tests
 * Tests real data redaction patterns with actual sensitive data to ensure
 * production logging doesn't leak sensitive information
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Production Data Redaction', () => {
  let getLogger;
  let originalNodeEnv;
  let consoleSpy;

  beforeEach(async () => {
    originalNodeEnv = process.env.NODE_ENV;
    
    consoleSpy = {
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {})
    };

    // Clear module cache to get fresh logger
    vi.resetModules();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    Object.values(consoleSpy).forEach(spy => spy.mockRestore());
    vi.resetModules();
  });

  describe('Real Sensitive Data Patterns', () => {
    it('should redact real wallet private keys', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('wallet-test');
      
      const realSensitiveData = {
        // Real-looking private keys (not actual keys)
        ethereumPrivateKey: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        solanaPrivateKey: 'base58-encoded-private-key-example-1234567890abcdefghijklmnopqrstuv',
        
        // Seed phrases
        mnemonicPhrase: 'abandon ability able about above absent absorb abstract absurd abuse access accident',
        
        // API keys
        stripeSecretKey: 'sk_test_redact_fixture_1234567890abcdef',
        pinataApiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
        
        // User passwords
        userPassword: 'MySecurePassword123!',
        hashedPassword: '$2b$10$rOj/VlMZoIelFYGc2qp9vOFkCc0OAHiJCjLZUx8u3KrZ8H.QY.gNu',
        
        // OAuth tokens
        accessToken: 'ya29.a0ARrdaM8-1234567890abcdef-xyz_abcdef1234567890',
        refreshToken: '1//04567890abcdef-1234567890abcdef_xyz1234567890',
        
        // Database URLs
        mongodbUrl: 'mongodb://admin:SuperSecret123@cluster0.mongodb.net/heir?retryWrites=true&w=majority',
        postgresUrl: 'postgres://user:password123@database.server.com:5432/heirdb',
        
        // Safe data that should NOT be redacted
        username: 'john.doe',
        email: 'john@example.com',
        publicAddress: '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2'
      };

      logger.info('User wallet data', realSensitiveData);

      // Get the logged data
      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // Verify sensitive data was redacted
      expect(loggedData.ethereumPrivateKey).toBe('[REDACTED]');
      expect(loggedData.solanaPrivateKey).toBe('[REDACTED]');
      expect(loggedData.mnemonicPhrase).toBe('[REDACTED]');
      expect(loggedData.stripeSecretKey).toBe('[REDACTED]');
      expect(loggedData.pinataApiKey).toBe('[REDACTED]');
      expect(loggedData.userPassword).toBe('[REDACTED]');
      expect(loggedData.hashedPassword).toBe('[REDACTED]');
      expect(loggedData.accessToken).toBe('[REDACTED]');
      expect(loggedData.refreshToken).toBe('[REDACTED]');
      
      // Database URLs should be redacted
      expect(loggedData.mongodbUrl).toBe('[REDACTED]');
      expect(loggedData.postgresUrl).toBe('[REDACTED]');

      // Safe data should remain
      expect(loggedData.username).toBe('john.doe');
      expect(loggedData.email).toBe('john@example.com');
      expect(loggedData.publicAddress).toBe('0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2');
    });

    it('should redact nested sensitive data', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('nested-test');
      
      const nestedSensitiveData = {
        user: {
          id: 'user123',
          profile: {
            name: 'John Doe',
            auth: {
              password: 'SuperSecretPassword123!',
              tokens: {
                access: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                refresh: '1//04567890abcdef-refresh-token-example'
              },
              mfa: {
                secret: 'JBSWY3DPEHPK3PXP', // TOTP secret
                backupCodes: ['12345678', '87654321']
              }
            }
          },
          wallet: {
            address: '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2', // Public
            privateKey: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
            seedPhrase: 'word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12'
          },
          settings: {
            theme: 'dark',
            apiKeys: {
              stripe: 'sk_test_redact_fixture_abcdef',
              salesforce: 'OAuth_token_sensitive_data_here'
            }
          }
        }
      };

      logger.info('Nested user data', nestedSensitiveData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // Verify nested sensitive data was redacted
      expect(loggedData.user.profile.auth.password).toBe('[REDACTED]');
      expect(loggedData.user.profile.auth.tokens.access).toBe('[REDACTED]');
      expect(loggedData.user.profile.auth.tokens.refresh).toBe('[REDACTED]');
      expect(loggedData.user.profile.auth.mfa.secret).toBe('[REDACTED]');
      expect(loggedData.user.profile.auth.mfa.backupCodes).toEqual(['[REDACTED]', '[REDACTED]']);
      expect(loggedData.user.wallet.privateKey).toBe('[REDACTED]');
      expect(loggedData.user.wallet.seedPhrase).toBe('[REDACTED]');
      expect(loggedData.user.settings.apiKeys.stripe).toBe('[REDACTED]');
      expect(loggedData.user.settings.apiKeys.salesforce).toBe('[REDACTED]');

      // Safe data should remain
      expect(loggedData.user.id).toBe('user123');
      expect(loggedData.user.profile.name).toBe('John Doe');
      expect(loggedData.user.wallet.address).toBe('0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2');
      expect(loggedData.user.settings.theme).toBe('dark');
    });

    it('should redact sensitive data in arrays', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('array-test');
      
      const arraySensitiveData = {
        users: [
          {
            id: 1,
            name: 'User 1',
            password: 'password123',
            token: 'token_user_1_sensitive'
          },
          {
            id: 2,
            name: 'User 2',
            password: 'mySecretPass',
            token: 'token_user_2_sensitive'
          }
        ],
        apiKeys: [
          'sk_test_redact_key1_sensitive_data',
          'sk_test_key2_sensitive_data'
        ],
        walletKeys: [
          {
            address: '0x1234567890abcdef1234567890abcdef12345678',
            privateKey: '0x1111111111111111111111111111111111111111111111111111111111111111'
          },
          {
            address: '0xabcdef1234567890abcdef1234567890abcdef12',
            privateKey: '0x2222222222222222222222222222222222222222222222222222222222222222'
          }
        ]
      };

      logger.info('Array sensitive data', arraySensitiveData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // Verify array sensitive data was redacted
      expect(loggedData.users[0].password).toBe('[REDACTED]');
      expect(loggedData.users[0].token).toBe('[REDACTED]');
      expect(loggedData.users[1].password).toBe('[REDACTED]');
      expect(loggedData.users[1].token).toBe('[REDACTED]');
      
      expect(loggedData.apiKeys[0]).toBe('[REDACTED]');
      expect(loggedData.apiKeys[1]).toBe('[REDACTED]');
      
      expect(loggedData.walletKeys[0].privateKey).toBe('[REDACTED]');
      expect(loggedData.walletKeys[1].privateKey).toBe('[REDACTED]');

      // Safe data should remain
      expect(loggedData.users[0].id).toBe(1);
      expect(loggedData.users[0].name).toBe('User 1');
      expect(loggedData.users[1].id).toBe(2);
      expect(loggedData.users[1].name).toBe('User 2');
      expect(loggedData.walletKeys[0].address).toBe('0x1234567890abcdef1234567890abcdef12345678');
      expect(loggedData.walletKeys[1].address).toBe('0xabcdef1234567890abcdef1234567890abcdef12');
    });

    it('should not redact data in development', async () => {
      process.env.NODE_ENV = 'development';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('dev-test');
      
      const sensitiveData = {
        password: 'devPassword123',
        token: 'dev_token_should_be_visible',
        apiKey: 'dev_api_key_visible'
      };

      logger.info('Dev sensitive data', sensitiveData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // In development, data should NOT be redacted
      expect(loggedData.password).toBe('devPassword123');
      expect(loggedData.token).toBe('dev_token_should_be_visible');
      expect(loggedData.apiKey).toBe('dev_api_key_visible');
    });

    it('should handle edge cases in redaction', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('edge-case-test');
      
      const edgeCaseData = {
        // Null and undefined values
        nullPassword: null,
        undefinedToken: undefined,
        
        // Empty strings
        emptyPassword: '',
        emptyApiKey: '',
        
        // Non-string sensitive fields
        numericPassword: 123456,
        booleanToken: true,
        
        // Fields that look sensitive but aren't (should not be redacted)
        passwordDescription: 'This is a description about passwords',
        tokenExplanation: 'Explanation about tokens',
        
        // Real sensitive data mixed in
        realPassword: 'ActualSensitivePassword123!',
        realToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.real.token',
        
        // Circular reference test (should not crash)
        circularRef: null
      };
      
      // Create circular reference
      edgeCaseData.circularRef = edgeCaseData;

      // Should not throw error even with circular reference
      expect(() => {
        logger.info('Edge case data', edgeCaseData);
      }).not.toThrow();

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // Real sensitive data should be redacted
      expect(loggedData.realPassword).toBe('[REDACTED]');
      expect(loggedData.realToken).toBe('[REDACTED]');
      
      // Non-sensitive fields should remain
      expect(loggedData.passwordDescription).toBe('This is a description about passwords');
      expect(loggedData.tokenExplanation).toBe('Explanation about tokens');
      
      // Null/undefined should remain
      expect(loggedData.nullPassword).toBeNull();
      expect(loggedData.undefinedToken).toBeUndefined();
      
      // Empty strings should remain
      expect(loggedData.emptyPassword).toBe('');
      expect(loggedData.emptyApiKey).toBe('');
    });

    it('should redact URLs with credentials', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('url-test');
      
      const urlData = {
        // URLs with embedded credentials (should be redacted)
        databaseUrl: 'postgres://user:password@hostname:5432/dbname',
        redisUrl: 'redis://user:password@redis-server:6379',
        mongoUrl: 'mongodb://admin:secret123@mongo.server.com:27017/database',
        httpWithAuth: 'https://user:pass@api.example.com/endpoint',
        
        // URLs without credentials (should remain)
        publicApi: 'https://api.example.com/public/endpoint',
        websiteUrl: 'https://heir.es/dashboard',
        
        // API endpoints
        apiEndpoint: '/api/v1/users',
        fullApiUrl: 'https://api.heir.es/v1/contracts'
      };

      logger.info('URL data', urlData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // URLs with credentials should be redacted
      expect(loggedData.databaseUrl).toBe('[REDACTED]');
      expect(loggedData.redisUrl).toBe('[REDACTED]');
      expect(loggedData.mongoUrl).toBe('[REDACTED]');
      expect(loggedData.httpWithAuth).toBe('[REDACTED]');

      // Public URLs should remain
      expect(loggedData.publicApi).toBe('https://api.example.com/public/endpoint');
      expect(loggedData.websiteUrl).toBe('https://heir.es/dashboard');
      expect(loggedData.apiEndpoint).toBe('/api/v1/users');
      expect(loggedData.fullApiUrl).toBe('https://api.heir.es/v1/contracts');
    });

    it('should redact credit card and SSN patterns', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('pii-test');
      
      const piiData = {
        // Credit card numbers
        creditCard1: '4532-1234-5678-9012',
        creditCard2: '4532123456789012',
        creditCard3: '4532 1234 5678 9012',
        
        // SSN patterns
        ssn1: '123-45-6789',
        ssn2: '123456789',
        
        // Phone numbers (US format)
        phone1: '(555) 123-4567',
        phone2: '555-123-4567',
        phone3: '+1-555-123-4567',
        
        // Safe data
        contractId: '1234567890', // 10 digits, not 16 like CC
        userId: 'user_123456',
        reference: 'REF-123-456'
      };

      logger.info('PII data', piiData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];

      // PII should be redacted
      expect(loggedData.creditCard1).toBe('[REDACTED]');
      expect(loggedData.creditCard2).toBe('[REDACTED]');
      expect(loggedData.creditCard3).toBe('[REDACTED]');
      expect(loggedData.ssn1).toBe('[REDACTED]');
      expect(loggedData.ssn2).toBe('[REDACTED]');
      expect(loggedData.phone1).toBe('[REDACTED]');
      expect(loggedData.phone2).toBe('[REDACTED]');
      expect(loggedData.phone3).toBe('[REDACTED]');

      // Safe data should remain
      expect(loggedData.contractId).toBe('1234567890');
      expect(loggedData.userId).toBe('user_123456');
      expect(loggedData.reference).toBe('REF-123-456');
    });
  });

  describe('Performance Impact', () => {
    it('should not significantly impact logging performance in production', async () => {
      process.env.NODE_ENV = 'production';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('perf-test');
      
      // Create large object with sensitive data
      const largeData = {
        users: Array.from({ length: 1000 }, (_, i) => ({
          id: i,
          name: `User ${i}`,
          password: `password_${i}_sensitive`,
          token: `token_${i}_secret_data`,
          email: `user${i}@example.com`
        }))
      };

      const startTime = performance.now();
      logger.info('Large data test', largeData);
      const endTime = performance.now();

      const duration = endTime - startTime;
      
      // Should complete in reasonable time (less than 100ms for 1000 objects)
      expect(duration).toBeLessThan(100);
      
      // Verify redaction worked
      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];
      
      expect(loggedData.users[0].password).toBe('[REDACTED]');
      expect(loggedData.users[999].password).toBe('[REDACTED]');
      expect(loggedData.users[0].email).toBe('user0@example.com'); // Should remain
    });

    it('should handle development logging without redaction overhead', async () => {
      process.env.NODE_ENV = 'development';
      const module = await import('../../services/logger');
      getLogger = module.getLogger;
      
      const logger = getLogger('dev-perf-test');
      
      const largeData = {
        users: Array.from({ length: 1000 }, (_, i) => ({
          id: i,
          password: `password_${i}`,
          token: `token_${i}`
        }))
      };

      const startTime = performance.now();
      logger.info('Dev large data test', largeData);
      const endTime = performance.now();

      const duration = endTime - startTime;
      
      // Development should be even faster (no redaction processing)
      expect(duration).toBeLessThan(50);
      
      // Verify no redaction in development
      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];
      
      expect(loggedData.users[0].password).toBe('password_0');
      expect(loggedData.users[999].token).toBe('token_999');
    });
  });
});