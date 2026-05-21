import request from 'supertest';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';

const sendEmailMock = jest.fn();
const sendSMSMock = jest.fn();
const whatsappMock = { sendOTP: jest.fn() };
const telegramMock = { sendOTP: jest.fn() };
let rateLimitCounter = 0;
let rateLimitThreshold = Number.POSITIVE_INFINITY;
const notificationLimiterMock = (req, res, next) => {
  rateLimitCounter += 1;
  if (rateLimitCounter > rateLimitThreshold) {
    return res.status(429).json({ error: 'Too many notification requests. Please wait before sending more.' });
  }
  return next();
};

jest.unstable_mockModule('../utils/email.js', () => ({ sendEmail: sendEmailMock }));
jest.unstable_mockModule('../utils/sms.js', () => ({ sendSMS: sendSMSMock, verifyProofOfLife: jest.fn() }));
jest.unstable_mockModule('../utils/whatsappService.js', () => ({ default: whatsappMock }));
jest.unstable_mockModule('../utils/telegramService.js', () => ({ default: telegramMock }));
jest.unstable_mockModule('../middleware/rateLimiter.js', () => {
  const passThrough = notificationLimiterMock;
  return {
    authLimiter: passThrough,
    magicLinkLimiter: passThrough,
    notificationLimiter: passThrough,
    contractLimiter: passThrough,
    generalLimiter: passThrough,
    pinLimiter: passThrough,
    dataRoomLimiter: passThrough,
    chatLimiter: passThrough,
    vipCopilotLimiter: passThrough,
    vipExamLimiter: passThrough,
    paymentLimiter: passThrough,
    errorReportLimiter: passThrough,
    createDynamicLimiter: () => passThrough,
    tierLimits: {},
    createTieredLimiter: () => passThrough,
    tieredGeneralLimiter: passThrough,
    tieredContractLimiter: passThrough,
    tieredChatLimiter: passThrough,
    tieredAuthLimiter: passThrough,
    tieredNotificationLimiter: passThrough,
    burstLimiter: passThrough,
    createSlidingWindowLimiter: () => passThrough,
    createCostBasedLimiter: () => passThrough
  };
});

let app;
let UserVerification;
let VerificationCode;
let otpService;

describe('Multi-OTP Verification System', () => {
  const testOwnerAddress = '0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5';
  
  beforeAll(async () => {
    ({ default: app } = await import('../server.js'));
    ({ default: UserVerification } = await import('../models/UserVerification.js'));
    ({ default: VerificationCode } = await import('../models/VerificationCode.js'));
    ({ default: otpService } = await import('../utils/otpService.js'));

    // Connect to test database
    const mongoUrl = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test';
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
    await mongoose.connect(mongoUrl);
  });
  
  beforeEach(async () => {
    rateLimitCounter = 0;
    rateLimitThreshold = Number.POSITIVE_INFINITY;

    // Clean up database before each test
    await UserVerification.deleteMany({});
    await VerificationCode.deleteMany({});
  });
  
  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('Add Verification Method', () => {
    it('should add a new email verification method', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com',
          metadata: { email: 'test@example.com' }
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.method.type).toBe('email');
      expect(response.body.method.identifier).toBe('test@example.com');
      expect(response.body.method.verified).toBe(false);
    });

    it('should add a new SMS verification method', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: '+1234567890',
          metadata: { phone: '+1234567890' }
        });

      expect(response.status).toBe(200);
      expect(response.body.method.type).toBe('sms');
    });

    it('should prevent duplicate verification methods', async () => {
      // Add first method
      await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com'
        });

      // Try to add same method again
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Verification method already exists');
    });

    it('should reject invalid method types', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'invalid',
          identifier: 'test@example.com'
        });

      expect(response.status).toBe(400);
    });

    it('should require all necessary fields', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email'
          // Missing identifier
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Missing required fields');
    });
  });

  describe('Send OTP', () => {
    beforeEach(async () => {
      // Set up a user with verification methods
      const user = new UserVerification({
        ownerAddress: testOwnerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'email',
            identifier: 'test@example.com',
            verified: true,
            priority: 1
          },
          {
            type: 'sms',
            identifier: '+1234567890',
            verified: true,
            priority: 2
          }
        ]
      });
      await user.save();
    });

    it('should send email OTP', async () => {
      // Mock the email service
      const mockSendEmailOTP = jest.spyOn(otpService, 'sendEmailOTP')
        .mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/api/verification/send-otp')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Verification code sent');
      expect(mockSendEmailOTP).toHaveBeenCalled();
    });

    it('should send SMS OTP', async () => {
      const mockSendSMSOTP = jest.spyOn(otpService, 'sendSMSOTP')
        .mockResolvedValue({ success: true });

      const response = await request(app)
        .post('/api/verification/send-otp')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: '+1234567890'
        });

      expect(response.status).toBe(200);
      expect(mockSendSMSOTP).toHaveBeenCalled();
    });

    it('should handle authenticator method without sending OTP', async () => {
      // Add authenticator method
      await UserVerification.findOneAndUpdate(
        { ownerAddress: testOwnerAddress.toLowerCase() },
        { 
          $push: { 
            verificationMethods: {
              type: 'authenticator',
              identifier: 'auth_' + testOwnerAddress,
              verified: true,
              priority: 3,
              metadata: { totpSecret: 'TESTSECRET' }
            }
          }
        }
      );

      const response = await request(app)
        .post('/api/verification/send-otp')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'authenticator',
          identifier: 'auth_' + testOwnerAddress
        });

      expect(response.status).toBe(200);
      expect(response.body.requiresAppCode).toBe(true);
    });

    it('should return 404 for non-existent method', async () => {
      const response = await request(app)
        .post('/api/verification/send-otp')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'nonexistent@example.com'
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Verification method not found');
    });
  });

  describe('Verify Method', () => {
    beforeEach(async () => {
      // Set up user and verification code
      const user = new UserVerification({
        ownerAddress: testOwnerAddress.toLowerCase(),
        verificationMethods: [{
          type: 'email',
          identifier: 'test@example.com',
          verified: false,
          priority: 1
        }]
      });
      await user.save();

      // Create verification code
      await VerificationCode.createCode('test@example.com', 'email', 5);
      await VerificationCode.updateOne(
        { identifier: 'test@example.com', type: 'email' },
        { $set: { code: '123456' } }
      );
    });

    it('should verify email method with correct code', async () => {
      const response = await request(app)
        .post('/api/verification/verify-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com',
          code: '123456'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Check that method is now verified
      const user = await UserVerification.findByOwner(testOwnerAddress);
      const method = user.verificationMethods.find(m => m.type === 'email');
      expect(method.verified).toBe(true);
    });

    it('should reject invalid verification code', async () => {
      const response = await request(app)
        .post('/api/verification/verify-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com',
          code: '999999'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid or expired verification code');
    });

    it('should verify TOTP for authenticator method', async () => {
      // Mock TOTP verification
      const mockVerifyTOTP = jest.spyOn(otpService, 'verifyTOTP')
        .mockReturnValue(true);

      // Add authenticator method
      await UserVerification.findOneAndUpdate(
        { ownerAddress: testOwnerAddress.toLowerCase() },
        { 
          $push: { 
            verificationMethods: {
              type: 'authenticator',
              identifier: 'auth_' + testOwnerAddress,
              verified: false,
              priority: 2,
              metadata: { totpSecret: 'TESTSECRET' }
            }
          }
        }
      );

      const response = await request(app)
        .post('/api/verification/verify-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'authenticator',
          identifier: 'auth_' + testOwnerAddress,
          code: '123456'
        });

      expect(response.status).toBe(200);
      expect(mockVerifyTOTP).toHaveBeenCalledWith('123456', 'TESTSECRET');
    });
  });

  describe('Authenticator Setup', () => {
    it('should generate TOTP secret and QR code', async () => {
      const mockGenerateTOTPSecret = jest.spyOn(otpService, 'generateTOTPSecret')
        .mockReturnValue({
          secret: 'TESTSECRET',
          url: 'otpauth://totp/test'
        });

      const mockGenerateTOTPQR = jest.spyOn(otpService, 'generateTOTPQR')
        .mockResolvedValue('data:image/png;base64,test');

      const response = await request(app)
        .post('/api/verification/authenticator/setup')
        .send({
          ownerAddress: testOwnerAddress
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.secret).toBe('TESTSECRET');
      expect(response.body.qrCode).toBe('data:image/png;base64,test');
      
      expect(mockGenerateTOTPSecret).toHaveBeenCalledWith(testOwnerAddress);
      expect(mockGenerateTOTPQR).toHaveBeenCalledWith('otpauth://totp/test');
    });

    it('should prevent duplicate authenticator setup', async () => {
      // First setup
      await request(app)
        .post('/api/verification/authenticator/setup')
        .send({ ownerAddress: testOwnerAddress });

      // Verify the method
      const user = await UserVerification.findByOwner(testOwnerAddress);
      await user.verifyMethod('authenticator', 'auth_' + testOwnerAddress);

      // Try to setup again
      const response = await request(app)
        .post('/api/verification/authenticator/setup')
        .send({ ownerAddress: testOwnerAddress });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Authenticator already set up');
    });
  });

  describe('Method Management', () => {
    beforeEach(async () => {
      const user = new UserVerification({
        ownerAddress: testOwnerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'email',
            identifier: 'test@example.com',
            verified: true,
            priority: 1
          },
          {
            type: 'sms',
            identifier: '+1234567890',
            verified: true,
            priority: 2
          }
        ]
      });
      await user.save();
    });

    it('should set primary method', async () => {
      const response = await request(app)
        .put('/api/verification/set-primary')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: '+1234567890'
        });

      expect(response.status).toBe(200);
      
      const user = await UserVerification.findByOwner(testOwnerAddress);
      const smsMethod = user.verificationMethods.find(m => m.type === 'sms');
      expect(smsMethod.priority).toBe(1);
      expect(user.preferredMethod).toBe('sms');
    });

    it('should remove method', async () => {
      const response = await request(app)
        .delete('/api/verification/remove-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: '+1234567890'
        });

      expect(response.status).toBe(200);
      
      const user = await UserVerification.findByOwner(testOwnerAddress);
      const smsMethod = user.verificationMethods.find(m => m.type === 'sms');
      expect(smsMethod).toBeUndefined();
    });

    it('should prevent removing the last verified method', async () => {
      // First remove email method, leaving only SMS
      await request(app)
        .delete('/api/verification/remove-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'test@example.com'
        });

      // Try to remove the last method
      const response = await request(app)
        .delete('/api/verification/remove-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: '+1234567890'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Cannot remove the last verified method');
    });

    it('should get user methods', async () => {
      const response = await request(app)
        .get(`/api/verification/methods/${testOwnerAddress}`);

      expect(response.status).toBe(200);
      expect(response.body.methods).toHaveLength(2);
      expect(response.body.methods[0].type).toBe('email');
      expect(response.body.methods[1].type).toBe('sms');
    });
  });

  describe('Recovery Codes', () => {
    beforeEach(async () => {
      const user = new UserVerification({
        ownerAddress: testOwnerAddress.toLowerCase(),
        verificationMethods: []
      });
      await user.save();
    });

    it('should generate recovery codes', async () => {
      const response = await request(app)
        .post('/api/verification/recovery-codes/generate')
        .send({
          ownerAddress: testOwnerAddress
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.codes).toHaveLength(8);
      expect(response.body.codes[0]).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);

      // Check that codes are hashed in database
      const user = await UserVerification.findByOwner(testOwnerAddress);
      expect(user.recoveryCodesHash).toHaveLength(8);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits on OTP sending', async () => {
      rateLimitThreshold = 5;

      // Set up user
      const user = new UserVerification({
        ownerAddress: testOwnerAddress.toLowerCase(),
        verificationMethods: [{
          type: 'email',
          identifier: 'test@example.com',
          verified: true,
          priority: 1
        }]
      });
      await user.save();

      // Mock successful OTP sending
      jest.spyOn(otpService, 'sendEmailOTP')
        .mockResolvedValue({ success: true });

      // Make multiple rapid requests (exact limit depends on rateLimiter config)
      const requests = Array.from({ length: 10 }, () =>
        request(app)
          .post('/api/verification/send-otp')
          .send({
            ownerAddress: testOwnerAddress,
            type: 'email',
            identifier: 'test@example.com'
          })
      );

      const responses = await Promise.all(requests);
      
      // Some requests should be rate limited (429 status)
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('Input Validation', () => {
    it('should validate email format', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'email',
          identifier: 'invalid-email'
        });

      expect(response.status).toBe(400);
    });

    it('should validate phone number format', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: testOwnerAddress,
          type: 'sms',
          identifier: 'invalid-phone'
        });

      expect(response.status).toBe(400);
    });

    it('should validate owner address format', async () => {
      const response = await request(app)
        .post('/api/verification/add-method')
        .send({
          ownerAddress: 'invalid-address',
          type: 'email',
          identifier: 'test@example.com'
        });

      expect(response.status).toBe(400);
    });
  });
});