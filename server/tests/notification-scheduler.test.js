import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

// Mock dependencies before importing the module
const mockSendCheckInReminder = jest.fn();
const mockRetryFailedNotifications = jest.fn();

jest.unstable_mockModule('../services/notificationDispatcher.js', () => ({
  sendCheckInReminder: mockSendCheckInReminder,
  retryFailedNotifications: mockRetryFailedNotifications
}));

jest.unstable_mockModule('../models/NotificationPreference.js', () => ({
  NotificationPreference: {
    findByContract: jest.fn(),
    findOne: jest.fn()
  }
}));

jest.unstable_mockModule('../models/NotificationLog.js', () => ({
  NotificationLog: jest.fn()
}));

jest.unstable_mockModule('../models/DeployedContract.js', () => ({
  DeployedContract: {
    find: jest.fn()
  }
}));

jest.unstable_mockModule('../models/User.js', () => ({
  default: {
    findOne: jest.fn(),
    findById: jest.fn()
  }
}));

jest.unstable_mockModule('ethers', () => ({
  ethers: {
    JsonRpcProvider: jest.fn().mockImplementation(() => ({})),
    Contract: jest.fn().mockImplementation(() => ({
      isActive: jest.fn().mockResolvedValue(true),
      isTerminated: jest.fn().mockResolvedValue(false),
      lastOwnerActivity: jest.fn().mockResolvedValue(BigInt(Date.now() / 1000 - 86400 * 20)),
      defaultLockupPeriod: jest.fn().mockResolvedValue(BigInt(86400 * 30)),
      timeUntilClaimable: jest.fn().mockResolvedValue(BigInt(86400 * 10))
    }))
  }
}));

// Now import the module under test
const { default: notificationScheduler } = await import('../services/notificationScheduler.js');
const { NotificationPreference } = await import('../models/NotificationPreference.js');
const { DeployedContract } = await import('../models/DeployedContract.js');
const User = (await import('../models/User.js')).default;

describe('NotificationScheduler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Set up environment for tests
    process.env.SEPOLIA_RPC_URL = 'https://test-rpc.example.com';
  });

  afterEach(() => {
    notificationScheduler.stop();
  });

  describe('shouldSendReminder', () => {
    it('returns false when reminders are disabled', () => {
      const preference = {
        checkInReminders: {
          enabled: false,
          schedule: [30, 14, 7, 3, 1],
          sentReminders: []
        }
      };

      const result = notificationScheduler.shouldSendReminder(preference, 10);
      expect(result).toBe(false);
    });

    it('returns true when reminder is due and not sent', () => {
      const preference = {
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1],
          sentReminders: [],
          lastCheckInAt: new Date(Date.now() - 86400000 * 25) // 25 days ago
        }
      };

      const result = notificationScheduler.shouldSendReminder(preference, 10);
      expect(result).toBe(true);
    });

    it('returns false when reminder already sent for this threshold', () => {
      const lastCheckIn = new Date(Date.now() - 86400000 * 25);
      const preference = {
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1],
          sentReminders: [
            { daysBeforeExpiry: 14, sentAt: new Date() } // Already sent
          ],
          lastCheckInAt: lastCheckIn
        }
      };

      const result = notificationScheduler.shouldSendReminder(preference, 10);
      expect(result).toBe(false);
    });

    it('returns true after check-in resets the cycle', () => {
      const preference = {
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1],
          sentReminders: [
            { daysBeforeExpiry: 14, sentAt: new Date(Date.now() - 86400000 * 5) } // Old reminder
          ],
          lastCheckInAt: new Date(Date.now() - 86400000 * 2) // Recent check-in
        }
      };

      // Days remaining = 10, should match threshold 14
      // But sentReminder is from before lastCheckInAt, so it should send
      const result = notificationScheduler.shouldSendReminder(preference, 10);
      expect(result).toBe(true);
    });

    it('returns false when days remaining is beyond schedule', () => {
      const preference = {
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1],
          sentReminders: []
        }
      };

      const result = notificationScheduler.shouldSendReminder(preference, 45);
      expect(result).toBe(false);
    });
  });

  describe('getProvider', () => {
    it('returns null for unknown network', () => {
      const provider = notificationScheduler.getProvider('unknown_network');
      expect(provider).toBeNull();
    });

    it('returns null for network without RPC URL', () => {
      delete process.env.ETHEREUM_RPC_URL;
      const provider = notificationScheduler.getProvider('ethereum');
      expect(provider).toBeNull();
    });
  });

  describe('handleOwnerCheckIn', () => {
    it('resets sentReminders and updates lastCheckInAt', async () => {
      const mockPreference = {
        checkInReminders: {
          lastCheckInAt: null,
          sentReminders: [{ daysBeforeExpiry: 14, sentAt: new Date() }]
        },
        save: jest.fn().mockResolvedValue(true)
      };

      NotificationPreference.findByContract.mockResolvedValue(mockPreference);

      await notificationScheduler.handleOwnerCheckIn('0x123', '0xuser');

      expect(mockPreference.checkInReminders.sentReminders).toEqual([]);
      expect(mockPreference.checkInReminders.lastCheckInAt).toBeInstanceOf(Date);
      expect(mockPreference.save).toHaveBeenCalled();
    });

    it('handles missing preference gracefully', async () => {
      NotificationPreference.findByContract.mockResolvedValue(null);

      // Should not throw
      await expect(
        notificationScheduler.handleOwnerCheckIn('0x123', '0xuser')
      ).resolves.toBeUndefined();
    });
  });

  describe('runReminderCycle', () => {
    it('returns early if already running', async () => {
      notificationScheduler.isRunning = true;

      const result = await notificationScheduler.runReminderCycle();

      expect(result).toBeUndefined();
      expect(DeployedContract.find).not.toHaveBeenCalled();

      notificationScheduler.isRunning = false;
    });

    it('returns processed: 0 when no active contracts', async () => {
      DeployedContract.find.mockResolvedValue([]);

      const result = await notificationScheduler.runReminderCycle();

      expect(result).toEqual({ processed: 0 });
    });

    it('processes contracts in batches', async () => {
      const mockContracts = Array(15).fill(null).map((_, i) => ({
        contractAddress: `0x${i.toString().padStart(40, '0')}`,
        userAddress: `0xuser${i}`,
        network: 'sepolia',
        abi: []
      }));

      DeployedContract.find.mockResolvedValue(mockContracts);
      NotificationPreference.findByContract.mockResolvedValue(null);
      User.findOne.mockResolvedValue(null);

      const result = await notificationScheduler.runReminderCycle();

      expect(result.processed).toBe(15);
      expect(result.skipped).toBe(15); // All skipped due to no user
    });
  });

  describe('start/stop', () => {
    it('does not start when ENABLE_NOTIFICATION_SCHEDULER is false', () => {
      process.env.ENABLE_NOTIFICATION_SCHEDULER = 'false';

      notificationScheduler.start();

      expect(notificationScheduler.intervalId).toBeNull();

      delete process.env.ENABLE_NOTIFICATION_SCHEDULER;
    });

    it('does not start twice', () => {
      notificationScheduler.intervalId = 'already-running';

      notificationScheduler.start();

      expect(notificationScheduler.intervalId).toBe('already-running');

      notificationScheduler.intervalId = null;
    });

    it('stop clears interval', () => {
      notificationScheduler.intervalId = setInterval(() => {}, 1000);

      notificationScheduler.stop();

      expect(notificationScheduler.intervalId).toBeNull();
    });
  });
});
