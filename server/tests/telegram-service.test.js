import { jest } from '@jest/globals';

const fetchMock = jest.fn();
jest.unstable_mockModule('node-fetch', () => ({ default: fetchMock }));
const verificationCodeMock = { verifyCode: jest.fn() };
const userVerificationMock = { findByOwner: jest.fn() };
jest.unstable_mockModule('../models/VerificationCode.js', () => ({ default: verificationCodeMock }));
jest.unstable_mockModule('../models/UserVerification.js', () => ({ default: userVerificationMock }));

let telegramService;

describe('Telegram Service', () => {
  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();

    // Mock environment variables
    process.env.TELEGRAM_BOT_TOKEN = 'test_token';
    process.env.TELEGRAM_BOT_USERNAME = 'TestBot';
    process.env.TELEGRAM_WEBHOOK_SECRET = 'test_secret';

    ({ default: telegramService } = await import('../utils/telegramService.js'));
  });

  describe('sendOTP', () => {
    it('should send OTP message with inline keyboard', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          ok: true,
          result: { message_id: 123 }
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await telegramService.sendOTP('12345', '123456');

      expect(result.success).toBe(true);
      expect(result.messageId).toBe(123);
      
      const callArgs = fetchMock.mock.calls.find((call) => call[0].includes('sendMessage'));
      expect(callArgs).toBeDefined();
      const requestBody = JSON.parse(callArgs[1].body);
      
      expect(requestBody.text).toContain('123456');
      expect(requestBody.parse_mode).toBe('Markdown');
      expect(requestBody.reply_markup.inline_keyboard).toBeDefined();
    });

    it('should handle Telegram API errors', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          ok: false,
          description: 'Bad Request: chat not found'
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await telegramService.sendOTP('invalid', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Bad Request: chat not found');
    });

    it('should return error when not configured', async () => {
      delete process.env.TELEGRAM_BOT_TOKEN;
      
      // Create new instance
      jest.resetModules();
      const { default: unconfiguredService } = await import('../utils/telegramService.js');
      
      const result = await unconfiguredService.sendOTP('12345', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Telegram Bot not configured');
    });
  });

  describe('sendProofOfLifeAlert', () => {
    it('should send proof of life alert with action buttons', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          ok: true,
          result: { message_id: 124 }
        })
      };
      
      fetchMock.mockResolvedValue(mockResponse);

      const result = await telegramService.sendProofOfLifeAlert(
        '12345',
        'Your timer expires in 7 days'
      );

      expect(result.success).toBe(true);
      expect(result.messageId).toBe(124);
      
      const callArgs = fetchMock.mock.calls.find((call) => call[0].includes('sendMessage'));
      expect(callArgs).toBeDefined();
      const requestBody = JSON.parse(callArgs[1].body);
      
      expect(requestBody.text).toContain('HEIR PROTOCOL ALERT');
      expect(requestBody.text).toContain('Your timer expires in 7 days');
      expect(requestBody.reply_markup.inline_keyboard[0]).toContainEqual({
        text: "✅ I'm Alive",
        callback_data: 'proof_alive'
      });
    });
  });

  describe('handleWebhook', () => {
    it('should process incoming message', async () => {
      const update = {
        message: {
          chat: { id: 12345 },
          from: { id: 67890, username: 'testuser' },
          text: '/start'
        }
      };

      const result = await telegramService.handleWebhook(update);

      expect(result.processed).toBe(true);
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('sendMessage'),
        expect.any(Object)
      );
    });

    it('should process callback query', async () => {
      const update = {
        callback_query: {
          id: 'callback123',
          message: { chat: { id: 12345 } },
          from: { id: 67890 },
          data: 'proof_alive'
        }
      };

      // Mock API calls
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ ok: true })
      };
      fetchMock.mockResolvedValue(mockResponse);

      const result = await telegramService.handleWebhook(update);

      expect(result.processed).toBe(true);
      
      // Should answer callback query
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('answerCallbackQuery'),
        expect.any(Object)
      );
    });

    it('should handle PIN verification', async () => {
      const update = {
        message: {
          chat: { id: 12345 },
          from: { id: 67890 },
          text: '1234'
        }
      };

      // Mock the PIN verification
      const mockSendMessage = jest.spyOn(telegramService, 'sendMessage')
        .mockResolvedValue();

      const result = await telegramService.handleWebhook(update);

      expect(result.processed).toBe(true);
    });

    it('should handle OTP verification', async () => {
      verificationCodeMock.verifyCode.mockResolvedValue(true);
      userVerificationMock.findByOwner.mockResolvedValue({
        verificationMethods: [
          { type: 'telegram', identifier: '67890', verified: false }
        ],
        save: jest.fn().mockResolvedValue(true)
      });
      telegramService.userSessions.set(67890, {
        action: 'awaiting_otp',
        ownerAddress: '0x742d35cc6634c0532925a3b8d5c5be47a7c0f2d5',
        identifier: '67890',
        username: 'testuser'
      });

      const update = {
        message: {
          chat: { id: 12345 },
          from: { id: 67890 },
          text: '123456'
        }
      };

      const mockSendMessage = jest.spyOn(telegramService, 'sendMessage')
        .mockResolvedValue();

      const result = await telegramService.handleWebhook(update);

      expect(result.processed).toBe(true);
      expect(mockSendMessage).toHaveBeenCalledWith(
        12345,
        expect.stringContaining('Verification Successful'),
        'Markdown'
      );
    });
  });

  describe('Bot Commands', () => {
    beforeEach(() => {
      // Mock makeRequest method
      jest.spyOn(telegramService, 'makeRequest')
        .mockResolvedValue({ ok: true, result: {} });
    });

    it('should handle /start command', async () => {
      await telegramService.handleCommand(12345, '/start', 67890);

      expect(telegramService.makeRequest).toHaveBeenCalledWith(
        'sendMessage',
        expect.objectContaining({
          chat_id: 12345,
          text: expect.stringContaining('Welcome to Heir Protocol Bot'),
          parse_mode: 'Markdown',
          reply_markup: expect.objectContaining({
            inline_keyboard: expect.arrayContaining([
              expect.arrayContaining([
                expect.objectContaining({ text: '🔗 Link Account' })
              ])
            ])
          })
        })
      );
    });

    it('should handle /verify command', async () => {
      await telegramService.handleCommand(12345, '/verify', 67890);

      expect(telegramService.makeRequest).toHaveBeenCalledWith(
        'sendMessage',
        expect.objectContaining({
          chat_id: 12345,
          text: expect.stringContaining('Link Your Telegram Account'),
          parse_mode: 'Markdown'
        })
      );

      // Should store session
      expect(telegramService.userSessions.get(67890)).toEqual(
        expect.objectContaining({ action: 'awaiting_wallet' })
      );
    });

    it('should handle /help command', async () => {
      await telegramService.handleCommand(12345, '/help', 67890);

      expect(telegramService.makeRequest).toHaveBeenCalledWith(
        'sendMessage',
        expect.objectContaining({
          chat_id: 12345,
          text: expect.stringContaining('Heir Protocol Bot Help'),
          parse_mode: 'Markdown'
        })
      );
    });

    it('should handle unknown commands', async () => {
      const sendMessageSpy = jest.spyOn(telegramService, 'sendMessage')
        .mockResolvedValue();

      await telegramService.handleCommand(12345, '/unknown', 67890);

      expect(sendMessageSpy).toHaveBeenCalledWith(
        12345,
        'Unknown command. Type /help for available commands.'
      );
    });
  });

  describe('Webhook Security', () => {
    it('should verify webhook secret token', () => {
      const isValid = telegramService.verifyWebhookSignature('test_secret');
      expect(isValid).toBe(true);
    });

    it('should reject invalid secret token', () => {
      const isValid = telegramService.verifyWebhookSignature('wrong_secret');
      expect(isValid).toBe(false);
    });
  });

  describe('Deep Links', () => {
    it('should generate deep link with data', () => {
      const link = telegramService.getDeepLink('verify_12345');
      expect(link).toBe('https://t.me/TestBot?start=verify_12345');
    });
  });

  describe('Session Management', () => {
    it('should store user sessions', () => {
      telegramService.userSessions.set(12345, {
        action: 'enter_pin',
        timestamp: Date.now()
      });

      const session = telegramService.userSessions.get(12345);
      expect(session.action).toBe('enter_pin');
      expect(session.timestamp).toBeGreaterThan(0);
    });

    it('should clean up sessions after use', async () => {
      verificationCodeMock.verifyCode.mockResolvedValue(true);
      userVerificationMock.findByOwner.mockResolvedValue({
        verificationMethods: [
          { type: 'telegram', identifier: '67890', verified: false }
        ],
        save: jest.fn().mockResolvedValue(true)
      });
      telegramService.userSessions.set(67890, {
        action: 'awaiting_otp',
        ownerAddress: '0x742d35cc6634c0532925a3b8d5c5be47a7c0f2d5',
        identifier: '67890',
        timestamp: Date.now()
      });

      const update = {
        message: {
          chat: { id: 12345 },
          from: { id: 67890 },
          text: '123456'
        }
      };

      jest.spyOn(telegramService, 'sendMessage').mockResolvedValue();
      
      await telegramService.handleWebhook(update);

      // Session should be cleared after OTP verification
      expect(telegramService.userSessions.has(67890)).toBe(false);
    });
  });
});