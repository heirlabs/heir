
import { jest } from '@jest/globals';
import { 
  validateEmail, 
  validateAddress, 
  validatePercentage, 
  validateAmount, 
  validatePIN, 
  validateName, 
  validateTokenId 
} from '../../src/utils/formValidation.js';

describe('Form Validation Utility', () => {
  describe('validateEmail', () => {
    test('should validate correct emails', () => {
      expect(validateEmail('test@example.com').isValid).toBe(true);
      expect(validateEmail('user.name+tag@company.co.uk').isValid).toBe(true);
    });

    test('should reject incorrect emails', () => {
      expect(validateEmail('invalid').isValid).toBe(false);
      expect(validateEmail('test@').isValid).toBe(false);
      expect(validateEmail('@example.com').isValid).toBe(false);
      expect(validateEmail('test@example').isValid).toBe(false);
    });
  });

  describe('validateAddress', () => {
    test('should validate EVM addresses', () => {
      const validEvm = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1';
      expect(validateAddress(validEvm, 'evm').isValid).toBe(true);
      expect(validateAddress(validEvm, 'ethereum').isValid).toBe(true);
      expect(validateAddress(validEvm).isValid).toBe(true); // Default to EVM
    });

    test('should validate Solana addresses', () => {
      const validSolana = 'Eb5X5V6x6x6x6x6x6x6x6x6x6x6x6x6x6x6x6x6x6x6'; // 43 chars, base58-like
      // Using a known valid pattern or mocking the regex check
      // The regex is /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
      const validSol = '5U3bKWcuyxKbBBdQGQ8gKaK9F7savK3E8qW9Vj9v1y1'; // Example
      // Since we don't have a real validator library in the test, we rely on the regex in the util
      // Let's use a string that matches the regex
      const matchingSol = '11111111111111111111111111111111'; // 32 chars
      expect(validateAddress(matchingSol, 'solana').isValid).toBe(true);
    });

    test('should validate TON addresses', () => {
      const validTon = 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N';
      expect(validateAddress(validTon, 'ton').isValid).toBe(true);
    });

    test('should reject invalid addresses', () => {
      expect(validateAddress('invalid', 'evm').isValid).toBe(false);
      expect(validateAddress('0x123', 'evm').isValid).toBe(false); // Too short
      expect(validateAddress('0xZ...', 'evm').isValid).toBe(false); // Invalid chars
    });
  });

  describe('validatePercentage', () => {
    test('should validate correct percentages', () => {
      expect(validatePercentage(0).isValid).toBe(true);
      expect(validatePercentage(50).isValid).toBe(true);
      expect(validatePercentage(100).isValid).toBe(true);
      expect(validatePercentage('50').isValid).toBe(true);
    });

    test('should reject invalid percentages', () => {
      expect(validatePercentage(-1).isValid).toBe(false);
      expect(validatePercentage(101).isValid).toBe(false);
      expect(validatePercentage('abc').isValid).toBe(false);
    });
  });

  describe('validateAmount', () => {
    test('should validate positive amounts', () => {
      expect(validateAmount(100).isValid).toBe(true);
      expect(validateAmount(0.0001).isValid).toBe(true);
    });

    test('should reject negative amounts', () => {
      expect(validateAmount(-1).isValid).toBe(false);
    });
  });

  describe('validatePIN', () => {
    test('should validate 4-digit PINs', () => {
      expect(validatePIN('1234').isValid).toBe(true);
      expect(validatePIN('0000').isValid).toBe(true);
    });

    test('should reject invalid PINs', () => {
      expect(validatePIN('123').isValid).toBe(false);
      expect(validatePIN('12345').isValid).toBe(false);
      expect(validatePIN('abcd').isValid).toBe(false);
    });
  });
});

