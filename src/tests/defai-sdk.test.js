/**
 * REAL DEFAI SDK Tests (No Mocks - Testing Actual Implementation)
 * Tests the actual DEFAI SDK integration with minimal mocking
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { 
  HeirInheritanceElement, 
  createHeirElement, 
  DefaiIntegration 
} from '../services/defai-sdk.js';

describe('DEFAI SDK Integration', () => {
  let heirElement;

  beforeEach(() => {
    heirElement = new HeirInheritanceElement();
  });

  describe('DefaiIntegration utility', () => {
    it('should initialize successfully', async () => {
      const result = await DefaiIntegration.initialize();
      expect(result).toBe(true);
    });

    it('should have required methods', () => {
      expect(typeof DefaiIntegration.initialize).toBe('function');
      expect(typeof DefaiIntegration.getSDK).toBe('function');
      expect(typeof DefaiIntegration.registerElementTypes).toBe('function');
      expect(typeof DefaiIntegration.setupEventListeners).toBe('function');
    });

    it('should create element manifests', () => {
      const manifest = DefaiIntegration.createElementManifest();
      expect(manifest.manifest).toBeDefined();
      expect(manifest.manifest.metadata).toBeDefined();
      expect(manifest.manifest.permissions).toBeDefined();
    });
  });

  describe('HeirInheritanceElement', () => {
    it('should have proper metadata', () => {
      expect(heirElement.metadata.id).toBe('heir-inheritance-contract');
      expect(heirElement.metadata.name).toBe('HEIR Inheritance Contract Builder');
      expect(heirElement.metadata.author).toBe('HEIR.ES Team');
    });

    it('should have correct permissions', () => {
      expect(heirElement.permissions.network).toBe(true);
      expect(heirElement.permissions.storage).toBe(true);
      expect(heirElement.permissions.wallet).toBe(true);
    });

    it('should validate addresses correctly', () => {
      // EVM addresses
      expect(heirElement.validateAddress('0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234', 'evm')).toBe(true);
      expect(heirElement.validateAddress('invalid', 'evm')).toBe(false);
      
      // Solana addresses
      expect(heirElement.validateAddress('11111111111111111111111111111112', 'solana')).toBe(true);
      expect(heirElement.validateAddress('invalid', 'solana')).toBe(false);
    });

    it('should validate beneficiaries', () => {
      const validBeneficiaries = [
        { name: 'Alice', address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234', percentage: 50, relationship: 'spouse' },
        { name: 'Bob', address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B5678', percentage: 50, relationship: 'child' }
      ];

      const result = heirElement.validateBeneficiaries(validBeneficiaries);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should detect invalid beneficiary percentages', () => {
      const invalidBeneficiaries = [
        { name: 'Alice', address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234', percentage: 60, relationship: 'spouse' },
        { name: 'Bob', address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B5678', percentage: 30, relationship: 'child' }
      ];

      const result = heirElement.validateBeneficiaries(invalidBeneficiaries);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Beneficiary percentages must total 100%');
    });

    it('should validate form data', () => {
      const validFormData = {
        blockchain: 'evm',
        network: 'ethereum',
        ownerAddress: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B1234',
        assets: [{ type: 'native', amount: '1.0', symbol: 'ETH' }],
        beneficiaries: [{ 
          name: 'Alice', 
          address: '0x742d35Cc6634C0532925a3b8D0B3C24F7b4B5678', 
          percentage: 100, 
          relationship: 'spouse' 
        }],
        inheritanceTemplate: { type: 'perCapita', parameters: {} },
        deadMansSwitch: { type: 'timeout', lockupPeriod: 365, gracePeriod: 30 }
      };

      const result = heirElement.validateFormData(validFormData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should handle contract generation with proper error handling', async () => {
      const invalidFormData = {
        blockchain: 'invalid',
        network: 'ethereum'
        // Missing required fields
      };

      await expect(heirElement.generateContract(invalidFormData)).rejects.toThrow('Form validation failed');
    });
  });

  describe('createHeirElement utility', () => {
    it('should create new heir element instances', () => {
      const element = createHeirElement();
      expect(element).toBeInstanceOf(HeirInheritanceElement);
      expect(element.metadata.id).toBe('heir-inheritance-contract');
    });
  });

  describe('Real SDK Integration', () => {
    it('should get SDK instance', () => {
      const sdk = DefaiIntegration.getSDK();
      expect(sdk).toBeDefined();
      expect(typeof sdk.generateContract).toBe('function');
    });

    it('should handle API URL configuration', async () => {
      await DefaiIntegration.initialize({ apiUrl: 'http://localhost:3001' });
      const sdk = DefaiIntegration.getSDK();
      expect(sdk).toBeDefined();
    });
  });
});