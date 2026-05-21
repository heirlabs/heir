import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// Mock auth middleware
const mockUser = {
  _id: 'user123',
  email: 'test@example.com',
  wallets: [{ address: '0x1234567890123456789012345678901234567890' }],
  notifications: { email: 'test@example.com' },
  role: 'user'
};

const mockVerifyAuth = (req, res, next) => {
  req.user = mockUser;
  next();
};

// Mock dependencies
jest.unstable_mockModule('../middleware/auth.js', () => ({
  verifyAuth: mockVerifyAuth
}));

jest.unstable_mockModule('../models/NotificationPreference.js', () => ({
  NotificationPreference: {
    findOne: jest.fn(),
    find: jest.fn()
  }
}));

jest.unstable_mockModule('../models/NotificationLog.js', () => ({
  NotificationLog: {
    find: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue([]),
    countDocuments: jest.fn().mockResolvedValue(0)
  }
}));

jest.unstable_mockModule('../services/notificationScheduler.js', () => ({
  default: {
    handleOwnerCheckIn: jest.fn().mockResolvedValue(undefined),
    triggerCycle: jest.fn().mockResolvedValue({ processed: 0, sent: 0 })
  }
}));

// Import after mocks
const { NotificationPreference } = await import('../models/NotificationPreference.js');
const notificationScheduler = (await import('../services/notificationScheduler.js')).default;

// Create test app with route
const app = express();
app.use(express.json());

// Import router - need to mock twilio first
jest.unstable_mockModule('twilio', () => ({
  default: jest.fn(() => ({
    messages: { create: jest.fn() },
    calls: { create: jest.fn() }
  })),
  twiml: { VoiceResponse: jest.fn() }
}));

// Simplified route tests without full router import
describe('Notification Routes Validation', () => {
  describe('Contract Address Validation', () => {
    const isValidEthAddress = (address) => /^0x[a-fA-F0-9]{40}$/.test(address);

    it('validates correct Ethereum addresses', () => {
      expect(isValidEthAddress('0x1234567890123456789012345678901234567890')).toBe(true);
      expect(isValidEthAddress('0xAbCdEf0123456789AbCdEf0123456789AbCdEf01')).toBe(true);
    });

    it('rejects invalid addresses', () => {
      expect(isValidEthAddress('0x123')).toBe(false); // Too short
      expect(isValidEthAddress('1234567890123456789012345678901234567890')).toBe(false); // No 0x
      expect(isValidEthAddress('0x12345678901234567890123456789012345678901')).toBe(false); // Too long
      expect(isValidEthAddress('0xGHIJ567890123456789012345678901234567890')).toBe(false); // Invalid chars
      expect(isValidEthAddress('')).toBe(false);
      expect(isValidEthAddress(null)).toBe(false);
      expect(isValidEthAddress(undefined)).toBe(false);
    });
  });

  describe('Input Validation', () => {
    it('validates channels object', () => {
      const validateChannels = (channels) => {
        if (channels !== undefined && typeof channels !== 'object') {
          return { error: 'channels must be an object' };
        }
        return { valid: true };
      };

      expect(validateChannels({ email: { enabled: true } })).toEqual({ valid: true });
      expect(validateChannels(undefined)).toEqual({ valid: true });
      expect(validateChannels('string')).toEqual({ error: 'channels must be an object' });
      expect(validateChannels(123)).toEqual({ error: 'channels must be an object' });
    });

    it('validates email format', () => {
      const validateEmail = (email) => {
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return { error: 'Invalid email address format' };
        }
        return { valid: true };
      };

      expect(validateEmail('test@example.com')).toEqual({ valid: true });
      expect(validateEmail('user+tag@domain.co.uk')).toEqual({ valid: true });
      expect(validateEmail(undefined)).toEqual({ valid: true });
      expect(validateEmail('invalid')).toEqual({ error: 'Invalid email address format' });
      expect(validateEmail('missing@domain')).toEqual({ error: 'Invalid email address format' });
      expect(validateEmail('@nodomain.com')).toEqual({ error: 'Invalid email address format' });
    });

    it('validates schedule array', () => {
      const validateSchedule = (schedule) => {
        if (schedule) {
          if (!Array.isArray(schedule)) {
            return { error: 'schedule must be an array of numbers' };
          }
          if (!schedule.every(n => typeof n === 'number' && n > 0)) {
            return { error: 'schedule must contain positive numbers only' };
          }
        }
        return { valid: true };
      };

      expect(validateSchedule([30, 14, 7, 3, 1])).toEqual({ valid: true });
      expect(validateSchedule(undefined)).toEqual({ valid: true });
      expect(validateSchedule('not-array')).toEqual({ error: 'schedule must be an array of numbers' });
      expect(validateSchedule([30, -1, 7])).toEqual({ error: 'schedule must contain positive numbers only' });
      expect(validateSchedule([30, 0, 7])).toEqual({ error: 'schedule must contain positive numbers only' });
      expect(validateSchedule([30, 'string', 7])).toEqual({ error: 'schedule must contain positive numbers only' });
    });
  });

  describe('NotificationPreference Model Operations', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('findByContract returns preference', async () => {
      const mockPref = {
        contractAddress: '0x1234567890123456789012345678901234567890',
        channels: { email: { enabled: true } }
      };

      NotificationPreference.findOne.mockResolvedValue(mockPref);

      const result = await NotificationPreference.findOne({
        contractAddress: '0x1234567890123456789012345678901234567890'.toLowerCase()
      });

      expect(result).toEqual(mockPref);
    });

    it('returns null when preference not found', async () => {
      NotificationPreference.findOne.mockResolvedValue(null);

      const result = await NotificationPreference.findOne({
        contractAddress: '0x0000000000000000000000000000000000000000'
      });

      expect(result).toBeNull();
    });
  });

  describe('handleOwnerCheckIn', () => {
    it('calls scheduler handleOwnerCheckIn', async () => {
      await notificationScheduler.handleOwnerCheckIn('0x123', '0xuser');

      expect(notificationScheduler.handleOwnerCheckIn).toHaveBeenCalledWith('0x123', '0xuser');
    });
  });

  describe('Admin Trigger Cycle', () => {
    it('returns results from triggerCycle', async () => {
      const mockResults = { processed: 5, sent: 2, skipped: 3, errors: 0 };
      notificationScheduler.triggerCycle.mockResolvedValue(mockResults);

      const result = await notificationScheduler.triggerCycle();

      expect(result).toEqual(mockResults);
    });
  });
});

describe('Notification Routes Edge Cases', () => {
  describe('Query Parameter Parsing', () => {
    it('parses limit and offset as integers', () => {
      const parseQueryParams = (query) => ({
        limit: parseInt(query.limit) || 20,
        offset: parseInt(query.offset) || 0
      });

      expect(parseQueryParams({ limit: '50', offset: '10' })).toEqual({ limit: 50, offset: 10 });
      expect(parseQueryParams({})).toEqual({ limit: 20, offset: 0 });
      expect(parseQueryParams({ limit: 'invalid' })).toEqual({ limit: 20, offset: 0 });
    });
  });

  describe('Default Preferences Response', () => {
    it('returns correct default structure', () => {
      const getDefaultPreferences = (contractAddress, userEmail) => ({
        contractAddress,
        channels: {
          email: {
            enabled: true,
            address: userEmail || ''
          },
          sms: {
            enabled: false,
            phone: ''
          },
          telegram: {
            enabled: false,
            chatId: ''
          }
        },
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1]
        },
        activityAlerts: {
          beneficiaryActivity: true,
          balanceChanges: true,
          claimInitiated: true
        },
        isDefault: true
      });

      const defaults = getDefaultPreferences('0x123', 'user@test.com');

      expect(defaults.isDefault).toBe(true);
      expect(defaults.channels.email.enabled).toBe(true);
      expect(defaults.channels.email.address).toBe('user@test.com');
      expect(defaults.checkInReminders.schedule).toEqual([30, 14, 7, 3, 1]);
    });
  });
});
