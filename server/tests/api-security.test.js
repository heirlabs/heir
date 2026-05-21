import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import UserVerification from '../models/UserVerification.js';

// Mock dependencies
jest.mock('../models/UserVerification.js');
jest.mock('../models/VerificationCode.js');
jest.mock('../utils/otpService.js');
jest.mock('../middleware/rateLimiter.js', () => ({
  notificationLimiter: (req, res, next) => next()
}));

describe('API Endpoint Security - Phone Number Masking', () => {
  let app;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    const module = await import('../routes/multiVerification.js');
    app.use('/api/verification', module.default);
  });

  describe('GET /api/verification/methods/:ownerAddress', () => {
    it('should mask phone numbers in SMS methods', async () => {
      const ownerAddress = '0x1234567890123456789012345678901234567890';
      const mockUser = {
        ownerAddress: ownerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'sms',
            identifier: '+1234567890',
            verified: true,
            verifiedAt: new Date(),
            priority: 1
          }
        ],
        preferredMethod: 'sms',
        lastProofOfLife: new Date()
      };

      UserVerification.findByOwner = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .get(`/api/verification/methods/${ownerAddress}`)
        .expect(200);

      expect(response.body.methods).toHaveLength(1);
      expect(response.body.methods[0].identifier).toBe('+1******7890');
      expect(response.body.methods[0].identifier).not.toContain('123456');
    });

    it('should mask email addresses in email methods', async () => {
      const ownerAddress = '0x1234567890123456789012345678901234567890';
      const mockUser = {
        ownerAddress: ownerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'email',
            identifier: 'test@example.com',
            verified: true,
            verifiedAt: new Date(),
            priority: 1
          }
        ],
        preferredMethod: 'email',
        lastProofOfLife: new Date()
      };

      UserVerification.findByOwner = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .get(`/api/verification/methods/${ownerAddress}`)
        .expect(200);

      expect(response.body.methods[0].identifier).toBe('te****@example.com');
      expect(response.body.methods[0].identifier).not.toContain('test@');
    });

    it('should mask WhatsApp phone numbers', async () => {
      const ownerAddress = '0x1234567890123456789012345678901234567890';
      const mockUser = {
        ownerAddress: ownerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'whatsapp',
            identifier: '+15551234567',
            verified: true,
            verifiedAt: new Date(),
            priority: 1
          }
        ],
        preferredMethod: 'whatsapp',
        lastProofOfLife: new Date()
      };

      UserVerification.findByOwner = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .get(`/api/verification/methods/${ownerAddress}`)
        .expect(200);

      expect(response.body.methods[0].identifier).toBe('+3******5068');
      expect(response.body.methods[0].identifier).not.toContain('914965068');
    });

    it('should not expose Telegram IDs', async () => {
      const ownerAddress = '0x1234567890123456789012345678901234567890';
      const mockUser = {
        ownerAddress: ownerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'telegram',
            identifier: '123456789',
            verified: true,
            verifiedAt: new Date(),
            priority: 1
          }
        ],
        preferredMethod: 'telegram',
        lastProofOfLife: new Date()
      };

      UserVerification.findByOwner = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .get(`/api/verification/methods/${ownerAddress}`)
        .expect(200);

      expect(response.body.methods[0].identifier).toBe('Linked Telegram Account');
      expect(response.body.methods[0].identifier).not.toContain('123456789');
    });

    it('should return empty array for non-existent user', async () => {
      UserVerification.findByOwner = jest.fn().mockResolvedValue(null);

      const response = await request(app)
        .get('/api/verification/methods/0x0000000000000000000000000000000000000000')
        .expect(200);

      expect(response.body.methods).toEqual([]);
    });

    it('should mask all sensitive identifiers in multiple methods', async () => {
      const ownerAddress = '0x1234567890123456789012345678901234567890';
      const mockUser = {
        ownerAddress: ownerAddress.toLowerCase(),
        verificationMethods: [
          {
            type: 'sms',
            identifier: '+1234567890',
            verified: true,
            verifiedAt: new Date(),
            priority: 1
          },
          {
            type: 'email',
            identifier: 'user@example.com',
            verified: true,
            verifiedAt: new Date(),
            priority: 2
          },
          {
            type: 'authenticator',
            identifier: 'auth_0x123',
            verified: true,
            verifiedAt: new Date(),
            priority: 3
          }
        ],
        preferredMethod: 'sms',
        lastProofOfLife: new Date()
      };

      UserVerification.findByOwner = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .get(`/api/verification/methods/${ownerAddress}`)
        .expect(200);

      expect(response.body.methods).toHaveLength(3);
      expect(response.body.methods[0].identifier).toBe('+1******7890');
      expect(response.body.methods[1].identifier).toBe('us****@example.com');
      expect(response.body.methods[2].identifier).toBe('Configured');
    });
  });
});
