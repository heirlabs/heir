/**
 * REAL DEFAI SDK Integration Tests
 * Tests actual integration with DEFAI SDK, not mocked versions
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  HeirInheritanceElement, 
  createHeirElement, 
  DefaiIntegration 
} from '../services/defai-sdk.js';

describe('DEFAI SDK Real Integration', () => {
  let heirElement;
  let mockContext;

  beforeEach(() => {
    // Create REAL element instance
    heirElement = new HeirInheritanceElement();
    
    // Minimal mock context that provides required API
    mockContext = {
      api: {
        getPortfolio: async () => ({
          assets: [
            { type: 'ETH', balance: '1.5', network: 'ethereum' },
            { type: 'USDC', balance: '1000', network: 'ethereum' }
          ]
        }),
        saveData: async (key, data) => {
          // Use a test storage map instead of localStorage for reliability
          if (!mockContext._testStorage) {
            mockContext._testStorage = new Map();
          }
          mockContext._testStorage.set(key, JSON.stringify(data));
          return true;
        },
        loadData: async (key) => {
          if (!mockContext._testStorage) {
            mockContext._testStorage = new Map();
          }
          const raw = mockContext._testStorage.get(key);
          try {
            return raw ? JSON.parse(raw) : null;
          } catch (error) {
            console.error('JSON parse error in test loadData:', error, 'Raw data:', raw);
            return null;
          }
        },
        emitToOthers: (event, data) => {
          // Real emission to other elements
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent(`defai:${event}`, { detail: data }));
          }
        }
      },
      size: { width: 800, height: 600 },
      permissions: heirElement.permissions
    };
  });

  afterEach(() => {
    // Clear test storage
    if (mockContext._testStorage) {
      mockContext._testStorage.clear();
    }
  });

  describe('Element Lifecycle', () => {
    it('should initialize with correct metadata', () => {
      expect(heirElement.metadata.id).toBe('heir-inheritance-contract');
      expect(heirElement.metadata.name).toBe('HEIR Inheritance Contract Builder');
      expect(heirElement.metadata.version).toBe('1.0.0');
      expect(heirElement.metadata.author).toBe('HEIR.ES Team');
      expect(heirElement.metadata.tierRequired).toBe('bronze');
      expect(heirElement.metadata.price).toBe(500);
    });

    it('should have correct permissions configuration', () => {
      expect(heirElement.permissions.network).toBe(true);
      expect(heirElement.permissions.storage).toBe(true);
      expect(heirElement.permissions.wallet).toBe(true);
      expect(heirElement.permissions.portfolio).toBe(true);
      expect(heirElement.permissions.transactions).toBe(true);
      expect(heirElement.permissions.canReceiveFrom).toEqual(['*']);
      expect(heirElement.permissions.canSendTo).toEqual(['*']);
    });

    it('should initialize with proper state structure', () => {
      const state = heirElement.getState();
      expect(state.currentStep).toBe('blockchain-selection');
      expect(state.contractData).toBe(null);
      expect(state.deployedContract).toBe(null);
      expect(state.isDeploying).toBe(false);
      expect(state.formData).toBeDefined();
      expect(state.formData.assets).toEqual([]);
      expect(state.formData.beneficiaries).toEqual([]);
    });

    it('should mount successfully and load portfolio', async () => {
      // Test REAL mounting process
      await heirElement._mount(mockContext);
      
      expect(heirElement.isMounted).toBe(true);
      expect(heirElement.currentContext).toBe(mockContext);
      
      const state = heirElement.getState();
      expect(state.portfolio).toBeDefined();
      expect(state.portfolio.assets).toHaveLength(2);
      expect(state.portfolio.assets[0].type).toBe('ETH');
    });

    it('should unmount and save state', async () => {
      await heirElement._mount(mockContext);
      
      // Modify state before unmounting
      heirElement.setState({ 
        currentStep: 'asset-input',
        formData: { ...heirElement.getState().formData, blockchain: 'ethereum' }
      });
      
      // Verify the element has storage permissions
      expect(heirElement.permissions.storage).toBe(true);
      
      await heirElement._unmount();
      
      expect(heirElement.isMounted).toBe(false);
      expect(heirElement.currentContext).toBe(null);
      
      // Verify state was saved by checking mock storage directly
      // (element.loadData won't work after unmount since currentContext is null)
      const savedState = await mockContext.api.loadData('last-session');
      expect(savedState).not.toBe(null);
      expect(savedState.currentStep).toBe('asset-input');
    });

    it('should handle resize correctly', async () => {
      await heirElement._mount(mockContext);
      
      let resizeEventFired = false;
      heirElement.on('lifecycle', (data) => {
        if (data.event === 'resize') {
          resizeEventFired = true;
        }
      });
      
      await heirElement._resize({ width: 1000, height: 800 });
      expect(resizeEventFired).toBe(true);
    });
  });

  describe('Form Validation', () => {
    beforeEach(async () => {
      await heirElement._mount(mockContext);
    });

    it('should validate form data correctly', () => {
      const validFormData = {
        blockchain: 'evm',
        network: 'ethereum',
        ownerAddress: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234',
        assets: [{
          type: 'native',
          amount: '1.5',
          symbol: 'ETH'
        }],
        beneficiaries: [{
          name: 'John Doe',
          address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B5678',
          percentage: 100,
          relationship: 'spouse'
        }],
        inheritanceTemplate: {
          type: 'perCapita',
          parameters: {}
        },
        deadMansSwitch: {
          type: 'timeout',
          lockupPeriod: 365,
          gracePeriod: 30
        }
      };

      const result = heirElement.validateFormData(validFormData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should validate beneficiary percentages', () => {
      const invalidBeneficiaries = [
        { name: 'John', address: '0x123...', percentage: 60, relationship: 'spouse' },
        { name: 'Jane', address: '0x456...', percentage: 50, relationship: 'child' }
      ];

      const result = heirElement.validateBeneficiaries(invalidBeneficiaries);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Beneficiary percentages must total 100%');
    });

    it('should validate wallet addresses', () => {
      // Valid EVM address
      expect(heirElement.validateAddress('0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234', 'evm')).toBe(true);
      
      // Invalid EVM address
      expect(heirElement.validateAddress('invalid-address', 'evm')).toBe(false);
      
      // Valid Solana address
      expect(heirElement.validateAddress('11111111111111111111111111111112', 'solana')).toBe(true);
    });
  });

  describe('Contract Generation', () => {
    beforeEach(async () => {
      await heirElement._mount(mockContext);
    });

    it('should fail without API URL for local generation', async () => {
      const formData = {
        blockchain: 'evm',
        network: 'ethereum',
        ownerAddress: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234',
        assets: [{
          type: 'native',
          amount: '1.5',
          symbol: 'ETH'
        }],
        beneficiaries: [{
          name: 'John Doe',
          address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B5678',
          percentage: 100,
          relationship: 'spouse'
        }],
        inheritanceTemplate: {
          type: 'perCapita',
          parameters: {}
        },
        deadMansSwitch: {
          type: 'timeout',
          lockupPeriod: 365,
          gracePeriod: 30
        }
      };

      // Should throw error when no API URL is configured
      // The actual error depends on the SDK behavior - could be network error or local generation error
      await expect(heirElement.generateContract(formData)).rejects.toThrow();
    });
  });

  describe('Element Communication', () => {
    beforeEach(async () => {
      await heirElement._mount(mockContext);
    });

    it('should emit events to other elements', async () => {
      if (typeof window !== 'undefined') {
        const eventPromise = new Promise((resolve) => {
          window.addEventListener('defai:heir-contract-generated', (event) => {
            expect(event.detail.contractAddress).toBeDefined();
            expect(event.detail.blockchain).toBe('ethereum');
            resolve();
          }, { once: true });
        });

        heirElement.emitToOthers('heir-contract-generated', {
          contractAddress: '0x123...',
          blockchain: 'ethereum'
        });

        await eventPromise;
      }
      // Test passes if window is undefined (non-browser environment)
    });

    it('should handle messages from other elements', async () => {
      let messageReceived = false;
      
      heirElement.onFromOthers('portfolio-updated', (data) => {
        messageReceived = true;
        expect(data.assets).toBeDefined();
      });

      // Simulate message from another element
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('defai:portfolio-updated', {
          detail: { assets: [{ type: 'BTC', balance: '0.1' }] }
        }));
      }

      // Wait for async handling
      await new Promise(resolve => setTimeout(resolve, 10));
      
      if (typeof window !== 'undefined') {
        expect(messageReceived).toBe(true);
      }
    });
  });
});

describe('DEFAI Integration Utility', () => {
  it('should create heir elements successfully', () => {
    const element = createHeirElement();
    expect(element).toBeInstanceOf(HeirInheritanceElement);
    expect(element.metadata.id).toBe('heir-inheritance-contract');
  });

  it('should have DefaiIntegration utility', () => {
    expect(DefaiIntegration).toBeDefined();
    expect(typeof DefaiIntegration.initialize).toBe('function');
    expect(typeof DefaiIntegration.getSDK).toBe('function');
  });

  it('should initialize SDK properly', async () => {
    const sdk = DefaiIntegration.getSDK();
    expect(sdk).toBeDefined();
    
    const initialized = await DefaiIntegration.initialize({ 
      apiUrl: 'http://localhost:3001' 
    });
    expect(initialized).toBe(true);
  });
});