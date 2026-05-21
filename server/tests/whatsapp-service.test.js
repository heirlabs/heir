import { jest } from '@jest/globals';
import crypto from 'crypto';

const fetchMock = jest.fn();
jest.unstable_mockModule('node-fetch', () => ({ default: fetchMock }));

let whatsappService;

describe('WhatsApp Service', () => {
  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();
    
    // Mock environment variables
    process.env.WHATSAPP_ACCESS_TOKEN = 'test_token';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '123456789';

    ({ default: whatsappService } = await import('../utils/whatsappService.js'));
  });

  describe('sendOTP', () => {
    it('should send OTP message successfully', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          messaging_product: 'whatsapp',
          contacts: [{ wa_id: '1234567890' }],
          messages: [{ id: 'wamid.test' }]
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await whatsappService.sendOTP('+1234567890', '123456');

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('wamid.test');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://graph.facebook.com/v18.0/123456789/messages',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Authorization': 'Bearer test_token',
            'Content-Type': 'application/json'
          }
        })
      );
    });

    it('should handle API errors', async () => {
      const mockResponse = {
        ok: false,
        json: jest.fn().mockResolvedValue({
          error: { message: 'Invalid phone number' }
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await whatsappService.sendOTP('+invalid', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid phone number');
    });

    it('should handle network errors', async () => {
      fetchMock.mockRejectedValue(new Error('Network error'));

      const result = await whatsappService.sendOTP('+1234567890', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });

    it('should return error when not configured', async () => {
      delete process.env.WHATSAPP_ACCESS_TOKEN;
      
      // Create new instance to pick up env change
      jest.resetModules();
      const { default: unconfiguredService } = await import('../utils/whatsappService.js');
      
      const result = await unconfiguredService.sendOTP('+1234567890', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('WhatsApp Business API not configured');
    });
  });

  describe('sendProofOfLifeAlert', () => {
    it('should send proof of life alert with buttons', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          messaging_product: 'whatsapp',
          messages: [{ id: 'wamid.alert' }]
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await whatsappService.sendProofOfLifeAlert(
        '+1234567890',
        'Your inheritance timer expires soon'
      );

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('wamid.alert');
      
      const callArgs = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);
      
      expect(requestBody.type).toBe('interactive');
      expect(requestBody.interactive.type).toBe('button');
      expect(requestBody.interactive.action.buttons).toHaveLength(2);
    });
  });

  describe('handleWebhook', () => {
    it('should process incoming message webhook', async () => {
      const webhook = {
        entry: [{
          changes: [{
            value: {
              messages: [{
                from: '1234567890',
                text: { body: '1234' },
                timestamp: '1234567890'
              }]
            }
          }]
        }]
      };

      const result = await whatsappService.handleWebhook(webhook);

      expect(result.processed).toBe(true);
    });

    it('should process button interaction webhook', async () => {
      const webhook = {
        entry: [{
          changes: [{
            value: {
              messages: [{
                from: '1234567890',
                type: 'interactive',
                interactive: {
                  type: 'button_reply',
                  button_reply: {
                    id: 'proof_alive',
                    title: "I'm Alive"
                  }
                }
              }]
            }
          }]
        }]
      };

      const result = await whatsappService.handleWebhook(webhook);

      expect(result.processed).toBe(true);
    });

    it('should verify webhook signature', () => {
      const body = JSON.stringify({ test: 'data' });
      const secret = process.env.WHATSAPP_ACCESS_TOKEN;
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      const isValid = whatsappService.verifyWebhookSignature(
        `sha256=${expectedSignature}`,
        body
      );

      expect(isValid).toBe(true);
    });

    it('should reject invalid webhook signature', () => {
      const body = JSON.stringify({ test: 'data' });
      const secret = 'test_secret';

      const isValid = whatsappService.verifyWebhookSignature(
        'sha256=invalid_signature',
        body
      );

      expect(isValid).toBe(false);
    });
  });

  describe('verifyWebhookSignature', () => {
    it('should return false when not configured', () => {
      delete process.env.WHATSAPP_ACCESS_TOKEN;
      jest.resetModules();
      return import('../utils/whatsappService.js').then(({ default: unconfigured }) => {
        expect(unconfigured.verifyWebhookSignature('sha256=test', '{}')).toBe(false);
      });
    });
  });
});