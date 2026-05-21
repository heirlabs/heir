import { jest } from '@jest/globals';

const sendEmail = jest.fn();
const sendSMS = jest.fn();
const speakeasyMock = {
  generateSecret: jest.fn(),
  totp: { verify: jest.fn() }
};
const qrcodeMock = { toDataURL: jest.fn() };

jest.unstable_mockModule('../utils/email.js', () => ({ sendEmail }));
jest.unstable_mockModule('../utils/sms.js', () => ({ sendSMS }));
jest.unstable_mockModule('speakeasy', () => ({ default: speakeasyMock }));
jest.unstable_mockModule('qrcode', () => ({ toDataURL: qrcodeMock.toDataURL, default: qrcodeMock }));

let otpService;
let speakeasy;
let qrcode;

describe('OTP Service', () => {
  beforeAll(async () => {
    ({ default: otpService } = await import('../utils/otpService.js'));
    ({ default: speakeasy } = await import('speakeasy'));
    qrcode = await import('qrcode');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateOTP', () => {
    it('should generate 6-digit OTP by default', () => {
      const otp = otpService.generateOTP();
      expect(otp).toMatch(/^\d{6}$/);
    });

    it('should generate OTP of specified length', () => {
      const otp = otpService.generateOTP(4);
      expect(otp).toMatch(/^\d{4}$/);
    });

    it('should generate different OTPs on multiple calls', () => {
      const otp1 = otpService.generateOTP();
      const otp2 = otpService.generateOTP();
      // Very unlikely to be the same (1 in 1,000,000 chance)
      expect(otp1).not.toBe(otp2);
    });
  });

  describe('sendEmailOTP', () => {
    it('should send email OTP with proper formatting', async () => {
      sendEmail.mockResolvedValue({ success: true });

      const result = await otpService.sendEmailOTP('test@example.com', '123456', {
        userName: 'Test User',
        contractName: 'Test Contract'
      });

      expect(result.success).toBe(true);
      expect(sendEmail).toHaveBeenCalledWith({
        to: 'test@example.com',
        subject: 'Heir Protocol - Verification Code',
        text: expect.stringContaining('123456'),
        html: expect.stringContaining('123456')
      });
    });

    it('should handle email sending failures', async () => {
      sendEmail.mockRejectedValue(new Error('Email service unavailable'));

      const result = await otpService.sendEmailOTP('test@example.com', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Email service unavailable');
    });

    it('should include security warnings in email', async () => {
      sendEmail.mockResolvedValue({ success: true });

      await otpService.sendEmailOTP('test@example.com', '123456');

      const emailCall = sendEmail.mock.calls[0][0];
      const { html: htmlContent, text: textContent } = emailCall;

      expect(htmlContent).toContain('Never share this code');
      expect(textContent).toContain('Security Notice');
    });
  });

  describe('sendSMSOTP', () => {
    it('should send SMS OTP', async () => {
      sendSMS.mockResolvedValue({ success: true });

      const result = await otpService.sendSMSOTP('+1234567890', '123456');

      expect(result.success).toBe(true);
      expect(sendSMS).toHaveBeenCalledWith(
        '+1234567890',
        'Your Heir Protocol verification code is: 123456. This code will expire in 5 minutes.'
      );
    });

    it('should handle SMS sending failures', async () => {
      sendSMS.mockResolvedValue({ success: false, error: 'Invalid phone number' });

      const result = await otpService.sendSMSOTP('+invalid', '123456');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid phone number');
    });
  });

  describe('TOTP Functions', () => {
    describe('generateTOTPSecret', () => {
      it('should generate TOTP secret with proper format', () => {
        speakeasy.generateSecret.mockReturnValue({
          base32: 'TESTSECRET123456',
          otpauth_url: 'otpauth://totp/Heir%20Protocol%20(0x742d...F2D5)?secret=TESTSECRET123456&issuer=Heir%20Protocol'
        });

        const result = otpService.generateTOTPSecret('0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5');

        expect(result.secret).toBe('TESTSECRET123456');
        expect(result.url).toContain('otpauth://totp/');
        expect(result.url).toContain('0x742d...F2D5');
        expect(speakeasy.generateSecret).toHaveBeenCalledWith({
          name: 'Heir Protocol (0x742d...F2D5)',
          issuer: 'Heir Protocol',
          length: 32
        });
      });

      it('should handle custom app name', () => {
        speakeasy.generateSecret.mockReturnValue({
          base32: 'TESTSECRET',
          otpauth_url: 'otpauth://totp/Custom%20App'
        });

        const result = otpService.generateTOTPSecret(
          '0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5',
          'Custom App'
        );

        expect(speakeasy.generateSecret).toHaveBeenCalledWith(
          expect.objectContaining({
            issuer: 'Custom App'
          })
        );
      });
    });

    describe('generateTOTPQR', () => {
      it('should generate QR code data URL', async () => {
      qrcode.toDataURL.mockResolvedValue('data:image/png;base64,test123');

        const result = await otpService.generateTOTPQR('otpauth://totp/test');

        expect(result).toBe('data:image/png;base64,test123');
        expect(qrcode.toDataURL).toHaveBeenCalledWith(
          'otpauth://totp/test',
          expect.objectContaining({
            width: 256,
            margin: 2
          })
        );
      });

      it('should handle QR code generation errors', async () => {
        qrcode.toDataURL.mockRejectedValue(new Error('QR generation failed'));

        await expect(otpService.generateTOTPQR('invalid-url'))
          .rejects.toThrow('QR generation failed');
      });
    });

    describe('verifyTOTP', () => {
      it('should verify valid TOTP token', () => {
        speakeasy.totp.verify.mockReturnValue(true);

        const result = otpService.verifyTOTP('123456', 'TESTSECRET');

        expect(result).toBe(true);
        expect(speakeasy.totp.verify).toHaveBeenCalledWith({
          secret: 'TESTSECRET',
          encoding: 'base32',
          token: '123456',
          window: 2
        });
      });

      it('should reject invalid TOTP token', () => {
        speakeasy.totp.verify.mockReturnValue(false);

        const result = otpService.verifyTOTP('999999', 'TESTSECRET');

        expect(result).toBe(false);
      });

      it('should handle verification errors', () => {
        speakeasy.totp.verify.mockImplementation(() => {
          throw new Error('Invalid secret');
        });

        const result = otpService.verifyTOTP('123456', 'INVALID');

        expect(result).toBe(false);
      });
    });
  });

  describe('sendProofOfLifeAlert', () => {
    const mockUser = {
      ownerAddress: '0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5'
    };

    it('should send SMS proof of life alert', async () => {
      sendSMS.mockResolvedValue({ success: true });

      const method = {
        type: 'sms',
        identifier: '+1234567890'
      };

      const result = await otpService.sendProofOfLifeAlert(
        mockUser,
        method,
        'Test alert message'
      );

      expect(result.success).toBe(true);
      expect(sendSMS).toHaveBeenCalledWith(
        '+1234567890',
        'Heir Protocol: Test alert message Reply with your PIN to reset.'
      );
    });

    it('should send email proof of life alert', async () => {
      sendEmail.mockResolvedValue({ success: true });

      const method = {
        type: 'email',
        identifier: 'test@example.com'
      };

      const result = await otpService.sendProofOfLifeAlert(
        mockUser,
        method,
        'Test alert message'
      );

      expect(result.success).toBe(true);
      expect(sendEmail).toHaveBeenCalledWith({
        to: 'test@example.com',
        subject: '⚠️ Heir Protocol - Proof of Life Required',
        text: expect.stringContaining('Test alert message'),
        html: expect.stringContaining('Test alert message')
      });
    });

    it('should handle authenticator method as passive', async () => {
      const method = {
        type: 'authenticator',
        identifier: 'auth_test'
      };

      const result = await otpService.sendProofOfLifeAlert(
        mockUser,
        method,
        'Test message'
      );

      expect(result.success).toBe(true);
      expect(result.passive).toBe(true);
    });

    it('should handle passkey method as passive', async () => {
      const method = {
        type: 'passkey',
        identifier: 'passkey_test'
      };

      const result = await otpService.sendProofOfLifeAlert(
        mockUser,
        method,
        'Test message'
      );

      expect(result.success).toBe(true);
      expect(result.passive).toBe(true);
    });

    it('should reject unknown method types', async () => {
      const method = {
        type: 'unknown',
        identifier: 'test'
      };

      const result = await otpService.sendProofOfLifeAlert(
        mockUser,
        method,
        'Test message'
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown method type');
    });

    it('should use default message when none provided', async () => {
      const { sendSMS } = await import('../utils/sms.js');
      sendSMS.mockResolvedValue({ success: true });

      const method = {
        type: 'sms',
        identifier: '+1234567890'
      };

      await otpService.sendProofOfLifeAlert(mockUser, method);

      expect(sendSMS).toHaveBeenCalledWith(
        '+1234567890',
        expect.stringContaining('WARNING: Your inheritance timer expires in 7 days')
      );
    });
  });

  describe('sendProofOfLifeEmail', () => {
    it('should send formatted proof of life email', async () => {
      const { sendEmail } = await import('../utils/email.js');
      sendEmail.mockResolvedValue({ success: true });

      process.env.FRONTEND_URL = 'https://test.heir.es';

      const result = await otpService.sendProofOfLifeEmail(
        'test@example.com',
        '0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5',
        'Your timer expires soon'
      );

      expect(result.success).toBe(true);
      
      const emailCall = sendEmail.mock.calls[0][0];
      const { to: email, subject, text: textContent, html: htmlContent } = emailCall;

      expect(email).toBe('test@example.com');
      expect(subject).toBe('⚠️ Heir Protocol - Proof of Life Required');
      expect(htmlContent).toContain('Your timer expires soon');
      expect(htmlContent).toContain('https://test.heir.es/verify?address=0x742d35Cc6634C0532925a3b8D5c5bE47A7c0F2D5');
      expect(textContent).toContain('Your timer expires soon');
    });

    it('should handle email sending failures', async () => {
      sendEmail.mockRejectedValue(new Error('Email failed'));

      const result = await otpService.sendProofOfLifeEmail(
        'test@example.com',
        '0x123',
        'Test message'
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Email failed');
    });
  });

  describe('generateRecoveryCodes', () => {
    it('should generate 8 recovery codes by default', () => {
      const codes = otpService.generateRecoveryCodes();

      expect(codes).toHaveLength(8);
      codes.forEach(code => {
        expect(code).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);
      });
    });

    it('should generate specified number of recovery codes', () => {
      const codes = otpService.generateRecoveryCodes(5);

      expect(codes).toHaveLength(5);
    });

    it('should generate unique recovery codes', () => {
      const codes = otpService.generateRecoveryCodes(10);
      const uniqueCodes = new Set(codes);

      expect(uniqueCodes.size).toBe(10);
    });
  });
});