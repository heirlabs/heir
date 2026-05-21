import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock environment variables
const mockEnv = {
  VITE_FEATURE_DEFI_ENABLED: 'false',
  VITE_FEATURE_DEFI_SHOW_UI: 'false',
  VITE_FEATURE_DEFI_STAKING: 'false',
  VITE_FEATURE_DEFI_VESTING: 'false',
  VITE_FEATURE_DEFI_CROSSCHAIN: 'false',
  VITE_FEATURE_SALESFORCE_SYNC: 'false',
  VITE_FEATURE_SALESFORCE_CONNECT: 'false',
  VITE_FEATURE_PROFESSIONAL_TIER: 'true',
  VITE_FEATURE_PRO_ONBOARDING: 'false',
  VITE_FEATURE_PRO_INTEGRATIONS: 'false',
  VITE_DEBUG_MODE: 'false',
  VITE_DEBUG_LOGGING: 'false',
  VITE_USE_MOCK_DATA: 'false',
  NODE_ENV: 'test'
};

// Mock process.env
vi.stubGlobal('process', {
  env: { ...mockEnv }
});

describe('FeatureFlags', () => {
  let FeatureFlags;
  let consoleSpy;

  beforeEach(async () => {
    // Reset environment
    Object.assign(process.env, mockEnv);
    
    // Setup console spies
    consoleSpy = {
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {})
    };

    // Clear module cache and reimport
    vi.resetModules();
    const module = await import('../featureFlags');
    FeatureFlags = module.FeatureFlags;
  });

  afterEach(() => {
    consoleSpy.warn.mockRestore();
    consoleSpy.error.mockRestore();
    vi.resetModules();
  });

  describe('Feature Flag Configuration', () => {
    it('should have all required feature categories', () => {
      expect(FeatureFlags.DEFI_INTEGRATION).toBeDefined();
      expect(FeatureFlags.SALESFORCE_SYNC).toBeDefined();
      expect(FeatureFlags.PROFESSIONAL_TIER).toBeDefined();
      expect(FeatureFlags.DEBUG).toBeDefined();
    });

    it('should read environment variables correctly', () => {
      expect(FeatureFlags.DEFI_INTEGRATION.enabled).toBe(false);
      expect(FeatureFlags.SALESFORCE_SYNC.enabled).toBe(false);
      expect(FeatureFlags.DEBUG.enabled).toBe(false);
    });

    it('should handle undefined environment variables', () => {
      // Professional tier defaults to enabled unless explicitly disabled
      expect(FeatureFlags.PROFESSIONAL_TIER.enabled).toBe(true);
    });

    it('should include informational messages', () => {
      expect(FeatureFlags.DEFI_INTEGRATION.message).toContain('coming soon');
      expect(FeatureFlags.SALESFORCE_SYNC.message).toContain('coming soon');
    });
  });

  describe('isEnabled Method', () => {
    beforeEach(async () => {
      // Enable some features for testing
      process.env.VITE_FEATURE_DEFI_ENABLED = 'true';
      process.env.VITE_FEATURE_DEFI_STAKING = 'true';
      process.env.VITE_DEBUG_MODE = 'true';
      
      vi.resetModules();
      const module = await import('../featureFlags');
      FeatureFlags = module.FeatureFlags;
    });

    it('should check top-level features', () => {
      expect(FeatureFlags.isEnabled('DEFI_INTEGRATION')).toBe(true);
      expect(FeatureFlags.isEnabled('DEBUG')).toBe(true);
    });

    it('should check nested features', () => {
      expect(FeatureFlags.isEnabled('DEFI_INTEGRATION.staking')).toBe(true);
      expect(FeatureFlags.isEnabled('DEFI_INTEGRATION.vesting')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(FeatureFlags.isEnabled('NON_EXISTENT_FEATURE')).toBe(false);
      expect(FeatureFlags.isEnabled('DEFI_INTEGRATION.nonExistent')).toBe(false);
    });

    it('should handle deep nested paths', () => {
      expect(FeatureFlags.isEnabled('DEFI_INTEGRATION.enabled')).toBe(true);
      expect(FeatureFlags.isEnabled('PROFESSIONAL_TIER.enabled')).toBe(true);
    });
  });

  describe('getMessage Method', () => {
    it('should retrieve feature messages', () => {
      const defiMessage = FeatureFlags.getMessage('DEFI_INTEGRATION');
      expect(defiMessage).toContain('DeFi features are coming soon');

      const salesforceMessage = FeatureFlags.getMessage('SALESFORCE_SYNC');
      expect(salesforceMessage).toContain('Salesforce sync is coming soon');
    });

    it('should return null for features without messages', () => {
      const debugMessage = FeatureFlags.getMessage('DEBUG');
      expect(debugMessage).toBeNull();
    });

    it('should return null for non-existent features', () => {
      const nonExistentMessage = FeatureFlags.getMessage('NON_EXISTENT');
      expect(nonExistentMessage).toBeNull();
    });
  });

  describe('shouldShowInUI Method', () => {
    beforeEach(async () => {
      // Enable UI display for some features
      process.env.VITE_FEATURE_DEFI_SHOW_UI = 'true';
      process.env.VITE_FEATURE_SALESFORCE_CONNECT = 'true';
      
      vi.resetModules();
      const module = await import('../featureFlags');
      FeatureFlags = module.FeatureFlags;
    });

    it('should check UI visibility flags', () => {
      expect(FeatureFlags.shouldShowInUI('DEFI_INTEGRATION')).toBe(true);
      expect(FeatureFlags.shouldShowInUI('SALESFORCE_SYNC')).toBe(true);
    });

    it('should return false when UI flag is not set', () => {
      expect(FeatureFlags.shouldShowInUI('DEBUG')).toBe(false);
      expect(FeatureFlags.shouldShowInUI('PROFESSIONAL_TIER')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(FeatureFlags.shouldShowInUI('NON_EXISTENT')).toBe(false);
    });
  });

  describe('Development vs Production Behavior', () => {
    it('should not warn in development/test environment', () => {
      process.env.NODE_ENV = 'development';
      process.env.VITE_FEATURE_DEFI_ENABLED = 'true';
      process.env.VITE_DEBUG_MODE = 'true';
      
      // Reimport to trigger validation
      vi.resetModules();
      import('../featureFlags');
      
      expect(consoleSpy.warn).not.toHaveBeenCalled();
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });

    it('should warn about incomplete features in production', async () => {
      process.env.NODE_ENV = 'production';
      process.env.VITE_FEATURE_DEFI_ENABLED = 'true';
      process.env.VITE_FEATURE_SALESFORCE_SYNC = 'true';
      
      // Reimport to trigger production validation
      vi.resetModules();
      await import('../featureFlags');
      
      expect(consoleSpy.warn).toHaveBeenCalledWith(
        '⚠️ DeFi integration is enabled in production but is not fully implemented'
      );
      expect(consoleSpy.warn).toHaveBeenCalledWith(
        '⚠️ Salesforce sync is enabled in production but is not fully implemented'
      );
    });

    it('should error about debug features in production', async () => {
      process.env.NODE_ENV = 'production';
      process.env.VITE_DEBUG_MODE = 'true';
      process.env.VITE_DEBUG_LOGGING = 'true';
      
      // Reimport to trigger production validation
      vi.resetModules();
      await import('../featureFlags');
      
      expect(consoleSpy.error).toHaveBeenCalledWith(
        '🚨 Debug features are enabled in production! This should be disabled.'
      );
    });
  });

  describe('Feature Flag States', () => {
    it('should handle all boolean combinations correctly', () => {
      const testCases = [
        { env: 'true', expected: true },
        { env: 'false', expected: false },
        { env: undefined, expected: false },
        { env: '', expected: false },
        { env: '1', expected: false }, // Only 'true' should enable
        { env: 'TRUE', expected: false }, // Case sensitive
      ];

      testCases.forEach(({ env, expected }) => {
        process.env.VITE_FEATURE_DEFI_ENABLED = env;
        
        vi.resetModules();
        import('../featureFlags').then(module => {
          expect(module.FeatureFlags.DEFI_INTEGRATION.enabled).toBe(expected);
        });
      });
    });

    it('should handle professional tier special logic', async () => {
      // Professional tier is enabled by default unless explicitly disabled
      process.env.VITE_FEATURE_PROFESSIONAL_TIER = undefined;
      vi.resetModules();
      let module = await import('../featureFlags');
      expect(module.FeatureFlags.PROFESSIONAL_TIER.enabled).toBe(true);

      process.env.VITE_FEATURE_PROFESSIONAL_TIER = 'false';
      vi.resetModules();
      module = await import('../featureFlags');
      expect(module.FeatureFlags.PROFESSIONAL_TIER.enabled).toBe(false);

      process.env.VITE_FEATURE_PROFESSIONAL_TIER = 'true';
      vi.resetModules();
      module = await import('../featureFlags');
      expect(module.FeatureFlags.PROFESSIONAL_TIER.enabled).toBe(true);
    });
  });

  describe('Integration with Application Features', () => {
    it('should provide flags for all documented features', () => {
      // DeFi Integration
      expect(FeatureFlags.DEFI_INTEGRATION).toHaveProperty('staking');
      expect(FeatureFlags.DEFI_INTEGRATION).toHaveProperty('vesting');
      expect(FeatureFlags.DEFI_INTEGRATION).toHaveProperty('crossChain');

      // Professional Features
      expect(FeatureFlags.PROFESSIONAL_TIER).toHaveProperty('onboarding');
      expect(FeatureFlags.PROFESSIONAL_TIER).toHaveProperty('integrations');

      // Debug Features
      expect(FeatureFlags.DEBUG).toHaveProperty('logging');
      expect(FeatureFlags.DEBUG).toHaveProperty('mockData');
    });

    it('should handle complex feature checking scenarios', () => {
      // Scenario: DeFi is enabled but staking is disabled
      process.env.VITE_FEATURE_DEFI_ENABLED = 'true';
      process.env.VITE_FEATURE_DEFI_STAKING = 'false';
      
      vi.resetModules();
      import('../featureFlags').then(module => {
        expect(module.FeatureFlags.isEnabled('DEFI_INTEGRATION')).toBe(true);
        expect(module.FeatureFlags.isEnabled('DEFI_INTEGRATION.staking')).toBe(false);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed feature paths gracefully', () => {
      expect(FeatureFlags.isEnabled('')).toBe(false);
      expect(FeatureFlags.isEnabled('.')).toBe(false);
      expect(FeatureFlags.isEnabled('...')).toBe(false);
      expect(FeatureFlags.getMessage('')).toBeNull();
      expect(FeatureFlags.shouldShowInUI('')).toBe(false);
    });

    it('should not throw errors for null or undefined inputs', () => {
      expect(() => FeatureFlags.isEnabled(null)).not.toThrow();
      expect(() => FeatureFlags.isEnabled(undefined)).not.toThrow();
      expect(() => FeatureFlags.getMessage(null)).not.toThrow();
      expect(() => FeatureFlags.shouldShowInUI(undefined)).not.toThrow();
    });
  });

  describe('Performance Considerations', () => {
    it('should handle repeated calls efficiently', () => {
      const startTime = performance.now();
      
      // Make many calls to test performance
      for (let i = 0; i < 1000; i++) {
        FeatureFlags.isEnabled('DEFI_INTEGRATION.staking');
        FeatureFlags.getMessage('SALESFORCE_SYNC');
        FeatureFlags.shouldShowInUI('DEBUG');
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Should complete 3000 operations in under 10ms
      expect(duration).toBeLessThan(10);
    });
  });
});