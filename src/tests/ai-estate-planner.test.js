/**
 * Test Suite for AI Estate Planner Integration
 * Tests the defaiza AI agent integration for estate planning and tax optimization
 */

import { describe, it, test, expect, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { aiEstatePlanner } from '../services/ai-estate-planner';
import { ESTATE_PLANNING_PROMPTS, PromptGenerator } from '../config/ai-estate-prompts';

describe('AI Estate Planner Service', () => {
  let mockFormData;

  beforeEach(() => {
    // Reset service state
    aiEstatePlanner.disconnect();
    
    // Mock form data for testing
    mockFormData = {
      blockchain: 'ethereum',
      network: 'mainnet',
      assets: [
        {
          type: 'native',
          symbol: 'ETH',
          amount: '100000',
          address: '0x0000000000000000000000000000000000000000'
        },
        {
          type: 'token',
          symbol: 'USDC',
          amount: '500000',
          address: '0xa0b86a33e6789e6f31f5b21fa4b16068cd8c3c5e'
        }
      ],
      beneficiaries: [
        {
          name: 'John Doe Jr.',
          address: '0x742d35Cc6634C0532925a3b8D2B0Db95B2da8b1e',
          percentage: 60,
          relationship: 'son'
        },
        {
          name: 'Jane Doe',
          address: '0x8ba1f109551bD432803012645Hac136c33d2a5e9',
          percentage: 40,
          relationship: 'daughter'
        }
      ],
      inheritanceTemplate: {
        type: 'perCapita',
        parameters: {}
      },
      deadMansSwitch: {
        type: 'timeout',
        lockupPeriod: 365,
        gracePeriod: 30
      },
      estateInterview: {
        totalNetWorth: 1000000,
        jurisdiction: 'United States',
        familyStructure: 'married-with-children'
      }
    };
  });

  describe('Initialization', () => {
    test('should initialize successfully', async () => {
      const result = await aiEstatePlanner.initialize();
      
      expect(result.success).toBe(true);
      expect(result.sessionId).toBeDefined();
      expect(aiEstatePlanner.isConnected).toBe(true);
    });

    test('should emit connected event on initialization', async () => {
      const mockEventHandler = vi.fn();
      aiEstatePlanner.on('connected', mockEventHandler);

      await aiEstatePlanner.initialize();

      expect(mockEventHandler).toHaveBeenCalled();
    });

    test('should handle initialization errors gracefully', async () => {
      // Mock fetch to fail
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const result = await aiEstatePlanner.initialize();

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Estate Planning Analysis', () => {
    beforeEach(async () => {
      await aiEstatePlanner.initialize();
    });

    test('should generate tax optimization analysis', async () => {
      const result = await aiEstatePlanner.analyzeTaxOptimization(mockFormData);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response).toContain('tax');
      expect(result.sessionId).toBeDefined();
    });

    test('should provide beneficiary structure recommendations', async () => {
      const result = await aiEstatePlanner.optimizeBeneficiaryStructure(mockFormData);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response).toContain('beneficiar');
    });

    test('should assess inheritance risks', async () => {
      const result = await aiEstatePlanner.assessInheritanceRisks(mockFormData);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response).toContain('risk');
    });

    test('should generate comprehensive estate insights', async () => {
      const result = await aiEstatePlanner.generateEstatePlanningInsights(mockFormData);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response).toContain('estate');
    });
  });

  describe('Step-Specific Recommendations', () => {
    beforeEach(async () => {
      await aiEstatePlanner.initialize();
    });

    const testSteps = [
      'blockchain-selection',
      'asset-input',
      'beneficiary-management',
      'inheritance-template',
      'dead-mans-switch',
      'contract-review'
    ];

    testSteps.forEach(step => {
      test(`should provide recommendations for ${step}`, async () => {
        const result = await aiEstatePlanner.getStepRecommendations(step, mockFormData);

        expect(result.success).toBe(true);
        expect(result.response).toBeDefined();
        expect(result.response.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Context Building', () => {
    test('should build context from form data correctly', () => {
      const context = aiEstatePlanner.buildContextFromFormData(mockFormData);

      expect(context.blockchain).toBe('ethereum');
      expect(context.network).toBe('mainnet');
      expect(context.assets).toHaveLength(2);
      expect(context.beneficiaries).toHaveLength(2);
      expect(context.totalAssetValue).toBe(600000);
      expect(context.assetTypes).toContain('native');
      expect(context.assetTypes).toContain('token');
    });

    test('should calculate total asset value correctly', () => {
      const totalValue = aiEstatePlanner.calculateTotalAssetValue(mockFormData.assets);
      
      expect(totalValue).toBe(600000);
    });

    test('should identify asset types correctly', () => {
      const assetTypes = aiEstatePlanner.getAssetTypes(mockFormData.assets);
      
      expect(assetTypes).toContain('native');
      expect(assetTypes).toContain('token');
      expect(assetTypes).toHaveLength(2);
    });
  });

  describe('Conversation Management', () => {
    beforeEach(async () => {
      await aiEstatePlanner.initialize();
    });

    test('should maintain conversation history', async () => {
      await aiEstatePlanner.sendMessage('Test message');
      
      const history = aiEstatePlanner.getConversationHistory();
      expect(history.length).toBeGreaterThan(0);
      
      const lastMessage = history[history.length - 1];
      expect(lastMessage.role).toBe('assistant');
    });

    test('should clear conversation history', async () => {
      await aiEstatePlanner.sendMessage('Test message');
      aiEstatePlanner.clearHistory();
      
      const history = aiEstatePlanner.getConversationHistory();
      expect(history).toHaveLength(0);
    });

    test('should emit response events', async () => {
      const mockEventHandler = vi.fn();
      aiEstatePlanner.on('response', mockEventHandler);

      await aiEstatePlanner.sendMessage('Test message');

      expect(mockEventHandler).toHaveBeenCalled();
      expect(mockEventHandler.mock.calls[0][0]).toHaveProperty('message');
      expect(mockEventHandler.mock.calls[0][0]).toHaveProperty('sessionId');
    });
  });

  describe('Utility Functions', () => {
    test('should format currency correctly', () => {
      const formatted = aiEstatePlanner.formatCurrency(1234567);
      expect(formatted).toBe('$1,234,567');
    });

    test('should format asset list correctly', () => {
      const formatted = aiEstatePlanner.formatAssetList(mockFormData.assets);
      expect(formatted).toContain('ETH: 100000');
      expect(formatted).toContain('USDC: 500000');
    });

    test('should format beneficiary list correctly', () => {
      const formatted = aiEstatePlanner.formatBeneficiaryList(mockFormData.beneficiaries);
      expect(formatted).toContain('John Doe Jr. (60%)');
      expect(formatted).toContain('Jane Doe (40%)');
    });
  });

  describe('Error Handling', () => {
    test('should handle service errors gracefully', async () => {
      // Force an error by not initializing
      const result = await aiEstatePlanner.sendMessage('Test message');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should emit error events', async () => {
      const mockErrorHandler = vi.fn();
      aiEstatePlanner.on('error', mockErrorHandler);

      // Force an error
      await aiEstatePlanner.sendMessage('Test message');

      expect(mockErrorHandler).toHaveBeenCalled();
    });
  });
});

describe('Estate Planning Scenarios', () => {
  describe('High Net Worth Individual', () => {
    const highNetWorthData = {
      blockchain: 'ethereum',
      network: 'mainnet',
      assets: [
        { type: 'native', symbol: 'ETH', amount: '2000000' },
        { type: 'token', symbol: 'USDC', amount: '5000000' },
        { type: 'nft', symbol: 'BAYC', amount: '1', tokenId: '1234' }
      ],
      beneficiaries: [
        { name: 'Spouse', percentage: 40, relationship: 'spouse' },
        { name: 'Child 1', percentage: 30, relationship: 'child' },
        { name: 'Child 2', percentage: 20, relationship: 'child' },
        { name: 'Charity', percentage: 10, relationship: 'charity' }
      ],
      estateInterview: {
        totalNetWorth: 15000000,
        jurisdiction: 'United States',
        familyStructure: 'married-with-children'
      }
    };

    test('should identify high-value estate tax optimization opportunities', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.analyzeTaxOptimization(highNetWorthData);

      expect(result.success).toBe(true);
      expect(result.response).toContain('estate tax');
    });

    test('should recommend generation-skipping strategies', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.generateEstatePlanningInsights(highNetWorthData);

      expect(result.success).toBe(true);
      // Should contain advanced planning strategies
      expect(result.response.length).toBeGreaterThan(100);
    });
  });

  describe('Single Parent Scenario', () => {
    const singleParentData = {
      blockchain: 'polygon',
      network: 'mainnet',
      assets: [
        { type: 'native', symbol: 'MATIC', amount: '150000' },
        { type: 'token', symbol: 'USDC', amount: '50000' }
      ],
      beneficiaries: [
        { name: 'Child', percentage: 80, relationship: 'child' },
        { name: 'Guardian', percentage: 20, relationship: 'guardian' }
      ],
      estateInterview: {
        totalNetWorth: 250000,
        jurisdiction: 'United States',
        familyStructure: 'single-parent'
      }
    };

    test('should provide guardian-focused recommendations', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.optimizeBeneficiaryStructure(singleParentData);

      expect(result.success).toBe(true);
      expect(result.response).toContain('guardian');
    });

    test('should assess minor beneficiary risks', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.assessInheritanceRisks(singleParentData);

      expect(result.success).toBe(true);
      expect(result.response).toContain('minor');
    });
  });

  describe('International Estate Planning', () => {
    const internationalData = {
      blockchain: 'ethereum',
      network: 'mainnet',
      assets: [
        { type: 'native', symbol: 'ETH', amount: '500000' },
        { type: 'token', symbol: 'USDC', amount: '300000' }
      ],
      beneficiaries: [
        { name: 'US Beneficiary', percentage: 50, relationship: 'child' },
        { name: 'UK Beneficiary', percentage: 50, relationship: 'child' }
      ],
      estateInterview: {
        totalNetWorth: 1200000,
        jurisdiction: 'United Kingdom',
        familyStructure: 'married-with-children',
        international: true
      }
    };

    test('should identify cross-border tax implications', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.analyzeTaxOptimization(internationalData);

      expect(result.success).toBe(true);
      expect(result.response).toContain('international');
    });

    test('should assess regulatory compliance risks', async () => {
      await aiEstatePlanner.initialize();
      const result = await aiEstatePlanner.assessInheritanceRisks(internationalData);

      expect(result.success).toBe(true);
      expect(result.response).toContain('compliance');
    });
  });
});

describe('Prompt Generation', () => {
  test('should generate step-specific prompts', () => {
    const prompt = PromptGenerator.generateStepPrompt('asset-input', mockFormData);
    
    expect(prompt).toBeDefined();
    expect(prompt).toContain(mockFormData.blockchain);
  });

  test('should inject form data into templates correctly', () => {
    const template = 'Total value: {totalValue}, Assets: {assetCount}';
    const injected = PromptGenerator.injectFormData(template, {
      totalValue: 100000,
      assetCount: 5
    });

    expect(injected).toBe('Total value: 100000, Assets: 5');
  });

  test('should calculate total value from form data', () => {
    const totalValue = PromptGenerator.calculateTotalValue(mockFormData.assets);
    expect(totalValue).toBe(600000);
  });

  test('should extract asset types from form data', () => {
    const assetTypes = PromptGenerator.getAssetTypes(mockFormData.assets);
    expect(assetTypes).toContain('native, token');
  });
});

// Mock setup for tests
beforeAll(() => {
  // Mock fetch for character file loading
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve({
      name: 'DeFAIza',
      system: 'Test AI agent for estate planning',
      bio: ['AI estate planning specialist'],
      knowledge: ['CPA/CFA training data']
    })
  });

  // Mock EventTarget for EventEmitter
  if (typeof EventTarget === 'undefined') {
    global.EventTarget = class EventTarget {
      constructor() {
        this.listeners = {};
      }
      
      addEventListener(type, listener) {
        if (!this.listeners[type]) this.listeners[type] = [];
        this.listeners[type].push(listener);
      }
      
      removeEventListener(type, listener) {
        if (this.listeners[type]) {
          this.listeners[type] = this.listeners[type].filter(l => l !== listener);
        }
      }
      
      dispatchEvent(event) {
        if (this.listeners[event.type]) {
          this.listeners[event.type].forEach(listener => listener(event));
        }
      }
    };
  }
});

afterAll(() => {
  // Clean up mocks
  vi.restoreAllMocks();
});