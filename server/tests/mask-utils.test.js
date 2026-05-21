import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { maskPhoneNumber, maskEmail, maskIdentifier } from '../utils/mask.js';

describe('Mask Utilities', () => {
  describe('maskPhoneNumber', () => {
    it('should mask phone number showing only last 4 digits', () => {
      expect(maskPhoneNumber('+1234567890')).toBe('+1******7890');
    });

    it('should handle phone numbers without + prefix', () => {
      expect(maskPhoneNumber('1234567890')).toBe('******7890');
    });

    it('should handle international phone numbers', () => {
      expect(maskPhoneNumber('+15551234567')).toBe('+1******4567');
    });

    it('should handle short phone numbers', () => {
      expect(maskPhoneNumber('1234')).toBe('****');
    });

    it('should handle empty string', () => {
      expect(maskPhoneNumber('')).toBe('');
    });

    it('should handle null/undefined', () => {
      expect(maskPhoneNumber(null)).toBe('');
      expect(maskPhoneNumber(undefined)).toBe('');
    });

    it('should preserve country code digit', () => {
      const masked = maskPhoneNumber('+1234567890');
      expect(masked).toMatch(/^\+1/);
      expect(masked).toMatch(/7890$/);
    });
  });

  describe('maskEmail', () => {
    it('should mask email showing first 2 chars of local part', () => {
      expect(maskEmail('test@example.com')).toBe('te****@example.com');
    });

    it('should handle short local part', () => {
      expect(maskEmail('ab@example.com')).toBe('ab****@example.com');
    });

    it('should handle single char local part', () => {
      expect(maskEmail('a@example.com')).toBe('a****@example.com');
    });

    it('should handle email without @', () => {
      expect(maskEmail('invalid')).toBe('****@****.***');
    });

    it('should handle empty string', () => {
      expect(maskEmail('')).toBe('****@****.***');
    });

    it('should preserve domain', () => {
      const masked = maskEmail('user@example.com');
      expect(masked).toContain('@example.com');
    });
  });

  describe('maskIdentifier', () => {
    it('should mask SMS phone numbers', () => {
      expect(maskIdentifier('sms', '+1234567890')).toBe('+1******7890');
    });

    it('should mask WhatsApp phone numbers', () => {
      expect(maskIdentifier('whatsapp', '+1234567890')).toBe('+1******7890');
    });

    it('should mask email identifiers', () => {
      expect(maskIdentifier('email', 'test@example.com')).toBe('te****@example.com');
    });

    it('should return generic message for Telegram', () => {
      expect(maskIdentifier('telegram', '123456789')).toBe('Linked Telegram Account');
    });

    it('should return configured for authenticator', () => {
      expect(maskIdentifier('authenticator', 'auth_0x123')).toBe('Configured');
    });

    it('should return registered for passkey', () => {
      expect(maskIdentifier('passkey', 'passkey_0x123')).toBe('Registered Passkey');
    });

    it('should mask unknown types with last 4 digits', () => {
      expect(maskIdentifier('unknown', 'abcdefghijkl')).toBe('******ijkl');
    });

    it('should handle empty identifier', () => {
      expect(maskIdentifier('sms', '')).toBe('');
    });
  });
});

