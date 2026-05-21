import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// Mock dependencies
const mockSendCustomEmail = jest.fn();
const mockNotificationLogSave = jest.fn();
const mockNotificationLogFind = jest.fn();

jest.unstable_mockModule('../services/brevo.js', () => ({
  sendCustomEmail: mockSendCustomEmail
}));

jest.unstable_mockModule('../models/NotificationLog.js', () => {
  const mockNotificationLog = jest.fn().mockImplementation((data) => ({
    ...data,
    save: mockNotificationLogSave
  }));
  mockNotificationLog.getFailedForRetry = mockNotificationLogFind;
  mockNotificationLog.findByIdAndUpdate = jest.fn().mockResolvedValue(true);
  mockNotificationLog.findOneAndUpdate = jest.fn().mockResolvedValue({ _id: 'log1', type: 'check_in_reminder', userId: 'user1', userAddress: '0xuser', recipient: { email: 'retry@example.com' }, contractAddress: '0x123', metadata: { network: 'sepolia' } });
  return { NotificationLog: mockNotificationLog };
});

// Import after mocks
const { NotificationLog } = await import('../models/NotificationLog.js');
const { sendCheckInReminder, sendBeneficiaryNotification, retryFailedNotifications } = await import('../services/notificationDispatcher.js');

describe('NotificationDispatcher', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNotificationLogSave.mockResolvedValue(true);
    // Reset mocked methods
    NotificationLog.findOneAndUpdate.mockClear();
    NotificationLog.getFailedForRetry = mockNotificationLogFind;
  });

  describe('sendCheckInReminder', () => {
    const baseParams = {
      userId: 'user123',
      userAddress: '0xuser',
      toEmail: 'test@example.com',
      toName: 'Test User',
      contractAddress: '0x1234567890123456789012345678901234567890',
      network: 'sepolia',
      daysRemaining: 14,
      checkInUrl: 'https://heir.es/estate?contract=0x123'
    };

    it('sends email successfully and logs it', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'msg123' });

      const result = await sendCheckInReminder(baseParams);

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('msg123');
      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        toEmail: 'test@example.com',
        toName: 'Test User',
        subject: expect.stringContaining('Reminder')
      }));
      expect(mockNotificationLogSave).toHaveBeenCalled();
    });

    it('handles email failure and logs error', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: false, error: 'SMTP error' });

      const result = await sendCheckInReminder(baseParams);

      expect(result.success).toBe(false);
      expect(result.error).toBe('SMTP error');
      expect(mockNotificationLogSave).toHaveBeenCalledTimes(1); // Saved once with failure status
    });

    it('uses critical template for 3 days remaining', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'msg456' });

      await sendCheckInReminder({ ...baseParams, daysRemaining: 3 });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('CRITICAL')
      }));
    });

    it('uses final template for 1 day remaining', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'msg789' });

      await sendCheckInReminder({ ...baseParams, daysRemaining: 1 });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('FINAL')
      }));
    });

    it('uses email prefix as name when toName not provided', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'msg000' });

      await sendCheckInReminder({ ...baseParams, toName: undefined });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        htmlContent: expect.stringContaining('test') // From test@example.com
      }));
    });
  });

  describe('sendBeneficiaryNotification', () => {
    const baseParams = {
      userId: 'user123',
      userAddress: '0xbeneficiary',
      toEmail: 'beneficiary@example.com',
      toName: 'Beneficiary',
      contractAddress: '0x1234567890123456789012345678901234567890',
      network: 'sepolia',
      eventType: 'beneficiary_added',
      ownerName: 'Owner'
    };

    it('sends beneficiary_added notification', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'ben123' });

      const result = await sendBeneficiaryNotification(baseParams);

      expect(result.success).toBe(true);
      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('beneficiary')
      }));
    });

    it('sends contract_claimable notification', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'claim123' });

      await sendBeneficiaryNotification({ ...baseParams, eventType: 'contract_claimable' });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('claimable')
      }));
    });

    it('sends contract_terminated notification', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'term123' });

      await sendBeneficiaryNotification({ ...baseParams, eventType: 'contract_terminated' });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('terminated')
      }));
    });

    it('falls back to beneficiary_added for unknown event types', async () => {
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'fallback123' });

      await sendBeneficiaryNotification({ ...baseParams, eventType: 'unknown_type' });

      expect(mockSendCustomEmail).toHaveBeenCalledWith(expect.objectContaining({
        subject: expect.stringContaining('beneficiary')
      }));
    });
  });

  describe('retryFailedNotifications', () => {
    it('retries failed check-in notifications', async () => {
      const failedLog = {
        _id: 'log1',
        type: 'check_in_reminder',
        userId: 'user1',
        userAddress: '0xuser',
        recipient: { email: 'retry@example.com' },
        contractAddress: '0x123',
        metadata: { network: 'sepolia', daysBeforeExpiry: 7 },
        error: { attempts: 1 },
        save: jest.fn().mockResolvedValue(true)
      };

      mockNotificationLogFind.mockResolvedValue([failedLog]);
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'retry1' });

      const results = await retryFailedNotifications(3);

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true);
    });

    it('retries failed beneficiary notifications', async () => {
      const failedLog = {
        _id: 'log2',
        type: 'contract_claimable', // Not starting with check_in
        userId: 'user2',
        userAddress: '0xuser2',
        recipient: { email: 'beneficiary@example.com' },
        contractAddress: '0x456',
        metadata: { network: 'polygon' },
        error: { attempts: 1 },
        save: jest.fn().mockResolvedValue(true)
      };

      mockNotificationLogFind.mockResolvedValue([failedLog]);
      mockSendCustomEmail.mockResolvedValue({ success: true, messageId: 'retry2' });

      const results = await retryFailedNotifications(3);

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true);
    });

    it('handles empty failed list', async () => {
      mockNotificationLogFind.mockResolvedValue([]);

      const results = await retryFailedNotifications(3);

      expect(results).toEqual([]);
    });

    it('increments attempt count on retry', async () => {
      const failedLog = {
        _id: 'log3',
        type: 'check_in_urgent',
        userId: 'user3',
        recipient: { email: 'attempt@example.com' },
        contractAddress: '0x789',
        metadata: { daysBeforeExpiry: 5 },
        error: { attempts: 2 },
        save: jest.fn().mockResolvedValue(true)
      };

      mockNotificationLogFind.mockResolvedValue([failedLog]);
      mockSendCustomEmail.mockResolvedValue({ success: false, error: 'Still failing' });

      await retryFailedNotifications(3);

      expect(NotificationLog.findOneAndUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ _id: 'log3' }),
        expect.objectContaining({ $inc: { 'error.attempts': 1 } }),
        expect.anything()
      );
    });
  });
});
