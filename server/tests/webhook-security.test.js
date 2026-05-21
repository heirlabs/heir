import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';

const userMock = { findOne: jest.fn() };
const verificationCodeMock = {};
const relayerTransactionMock = {};
const relayerServiceMock = { addTransaction: jest.fn(), trackUsage: jest.fn() };
const sendSMSMock = jest.fn();
const verifyProofOfLifeMock = jest.fn();
const notificationLimiterMock = (req, res, next) => next();

jest.unstable_mockModule('../models/User.js', () => ({ default: userMock }));
jest.unstable_mockModule('../models/VerificationCode.js', () => ({ default: verificationCodeMock }));
jest.unstable_mockModule('../models/RelayerTransaction.js', () => ({ default: relayerTransactionMock }));
jest.unstable_mockModule('../services/relayerService.js', () => ({ default: relayerServiceMock }));
jest.unstable_mockModule('twilio', () => {
  const mockVoiceResponse = jest.fn(() => ({
    say: jest.fn().mockReturnThis(),
    pause: jest.fn().mockReturnThis(),
    hangup: jest.fn().mockReturnThis(),
    toString: jest.fn().mockReturnValue('<Response><Say>Heir Protocol</Say></Response>')
  }));
  
  return {
    __esModule: true,
    default: {
      validateRequest: jest.fn(),
      twiml: {
        VoiceResponse: mockVoiceResponse
      }
    }
  };
});
jest.unstable_mockModule('../utils/sms.js', () => ({
  sendSMS: sendSMSMock,
  verifyProofOfLife: verifyProofOfLifeMock
}));
jest.unstable_mockModule('../middleware/rateLimiter.js', () => ({
  notificationLimiter: notificationLimiterMock
}));

describe('Twilio Webhook Security', () => {
  let app;
  let router;
  const originalEnv = process.env;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    process.env.TWILIO_AUTH_TOKEN = 'test_auth_token';
    process.env.NODE_ENV = 'production';

    app = express();
    app.use(express.urlencoded({ extended: true }));
    app.use(express.json());
    
    const module = await import('../routes/notifications.js');
    router = module.default;
    app.use('/api/notifications', router);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('POST /api/notifications/webhook/sms', () => {
    it('should reject requests without Twilio signature', async () => {
      const response = await request(app)
        .post('/api/notifications/webhook/sms')
        .send({ From: '+1234567890', Body: '1234' })
        .expect(403);

      expect(response.text).toBe('Forbidden');
    });

    it('should reject requests with invalid Twilio signature', async () => {
      const twilio = (await import('twilio')).default;
      twilio.validateRequest.mockReturnValue(false);

      const response = await request(app)
        .post('/api/notifications/webhook/sms')
        .set('x-twilio-signature', 'invalid_signature')
        .send({ From: '+1234567890', Body: '1234' })
        .expect(403);

      expect(response.text).toBe('Forbidden');
      expect(twilio.validateRequest).toHaveBeenCalled();
    });

    it('should accept requests with valid Twilio signature', async () => {
      const twilio = (await import('twilio')).default;
      twilio.validateRequest.mockReturnValue(true);
      
      const mockUser = {
        pinHash: await bcrypt.hash('1234', 10),
        wallets: [{ address: '0x123' }],
        notifications: { phoneNumber: '+1234567890' },
        save: jest.fn().mockResolvedValue(true)
      };

      userMock.findOne.mockResolvedValue(mockUser);
      sendSMSMock.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/api/notifications/webhook/sms')
        .set('x-twilio-signature', 'valid_signature')
        .set('host', 'test.example.com')
        .set('x-forwarded-proto', 'https')
        .send({ From: '+1234567890', Body: '1234' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/xml');
      expect(twilio.validateRequest).toHaveBeenCalledWith(
        'test_auth_token',
        'valid_signature',
        expect.stringContaining('/api/notifications/webhook/sms'),
        expect.any(Object)
      );
    });

    it('should skip validation in dev mode when SKIP_TWILIO_VALIDATION is set', async () => {
      process.env.NODE_ENV = 'development';
      process.env.SKIP_TWILIO_VALIDATION = 'true';

      const mockUser = {
        pinHash: await bcrypt.hash('1234', 10),
        wallets: [{ address: '0x123' }],
        notifications: { phoneNumber: '+1234567890' },
        save: jest.fn().mockResolvedValue(true)
      };

      userMock.findOne.mockResolvedValue(mockUser);
      sendSMSMock.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/api/notifications/webhook/sms')
        .send({ From: '+1234567890', Body: '1234' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/xml');
      const twilio = (await import('twilio')).default;
      expect(twilio.validateRequest).not.toHaveBeenCalled();
    });

    it('should skip validation when TWILIO_AUTH_TOKEN is missing', async () => {
      delete process.env.TWILIO_AUTH_TOKEN;

      const mockUser = {
        pinHash: await bcrypt.hash('1234', 10),
        wallets: [{ address: '0x123' }],
        notifications: { phoneNumber: '+1234567890' },
        save: jest.fn().mockResolvedValue(true)
      };

      userMock.findOne.mockResolvedValue(mockUser);
      sendSMSMock.mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/api/notifications/webhook/sms')
        .send({ From: '+1234567890', Body: '1234' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/xml');
    });
  });

  describe('POST /api/notifications/webhook/voice', () => {
    it('should reject requests without Twilio signature', async () => {
      const response = await request(app)
        .post('/api/notifications/webhook/voice')
        .send({})
        .expect(403);

      expect(response.text).toBe('Forbidden');
    });

    it('should accept valid Twilio voice webhook', async () => {
      const twilio = (await import('twilio')).default;
      twilio.validateRequest.mockReturnValue(true);

      const response = await request(app)
        .post('/api/notifications/webhook/voice')
        .set('x-twilio-signature', 'valid_signature')
        .set('host', 'test.example.com')
        .set('x-forwarded-proto', 'https')
        .send({})
        .expect(200);

      expect(response.headers['content-type']).toContain('text/xml');
      expect(response.text).toContain('Heir Protocol');
    });
  });
});
