# Multi-OTP Verification System Documentation

## Overview
The HEIR.ES platform now supports multiple OTP (One-Time Password) verification methods for the Dead Man's Switch, moving beyond SMS-only verification to provide users with more flexible and reliable proof-of-life options.

## Available Verification Methods

### ✅ Currently Implemented
1. **Email OTP** - Receive verification codes via email (Brevo)
2. **SMS OTP** - Traditional SMS verification (Twilio)
3. **Authenticator Apps** - TOTP support for Google Authenticator, Authy, etc.
4. **WhatsApp Business** - OTP via WhatsApp messages with interactive buttons
5. **Telegram Bot** - Verification through @HeirProtocolBot with commands

### 🚧 Coming Soon
6. **Passkeys/WebAuthn** - Biometric authentication

## System Architecture

### Backend Components

#### 1. Database Models
- **UserVerification** (`/server/models/UserVerification.js`)
  - Stores multiple verification methods per user
  - Supports method priorities (primary/backup)
  - Encrypted storage for sensitive data

- **VerificationCode** (existing model)
  - Temporary OTP storage with TTL
  - Automatic cleanup after expiry

#### 2. Services
- **OTP Service** (`/server/utils/otpService.js`)
  - Generic OTP generation and verification
  - Email templates with Brevo integration
  - TOTP secret generation and QR codes
  - Recovery code generation

#### 3. API Routes
- **Multi-Verification Routes** (`/server/routes/multiVerification.js`)
  - `/api/verification/add-method` - Add new verification method
  - `/api/verification/send-otp` - Send OTP via any method
  - `/api/verification/verify-method` - Verify OTP code
  - `/api/verification/remove-method` - Remove a method
  - `/api/verification/set-primary` - Set primary method
  - `/api/verification/methods/:address` - Get user's methods
  - `/api/verification/authenticator/setup` - Setup TOTP
  - `/api/verification/recovery-codes/generate` - Generate recovery codes

### Frontend Components

#### 1. VerificationMethodSelector
Location: `/src/components/wizard/VerificationMethodSelector.jsx`

Features:
- Visual method selection grid
- Real-time verification status
- Drag-to-reorder priorities
- Method management (add/remove/verify)

#### 2. DeadMansSwitchV2
Location: `/src/components/wizard/DeadMansSwitchV2.jsx`

Features:
- Toggle between legacy SMS and multi-method
- Integrated method selector
- PIN configuration
- Backwards compatibility

## Setup Instructions

### Environment Variables

Add to `.env`:
```bash
# Email (Brevo)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your-brevo-smtp-user
EMAIL_PASSWORD=your-brevo-smtp-password

# SMS (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# WhatsApp Business
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_ACCESS_TOKEN=your-meta-access-token
WHATSAPP_BUSINESS_ACCOUNT_ID=your-business-account-id
WHATSAPP_WEBHOOK_VERIFY_TOKEN=heir-protocol-verify

# Telegram Bot
TELEGRAM_BOT_TOKEN=your-bot-token-from-botfather
TELEGRAM_BOT_USERNAME=HeirProtocolBot
TELEGRAM_WEBHOOK_URL=https://your-domain.com/api/webhooks/telegram
TELEGRAM_WEBHOOK_SECRET=your-webhook-secret

# Frontend URL (for email links)
FRONTEND_URL=https://heir.es
```

### Testing

1. **Run Test Script**
```bash
cd server
node scripts/test-multi-otp.js
```

2. **Test Features**
- Add email verification
- Add SMS verification
- Setup authenticator app
- Test OTP delivery
- Verify codes
- Set primary methods

### User Flow

1. **Initial Setup**
   - User navigates to Dead Man's Switch step
   - Toggles to "Multiple Verification Methods"
   - Enters 4-digit PIN (same as vault)

2. **Adding Methods**
   - Click "Add Verification Method"
   - Select method type (Email/SMS/Authenticator)
   - Enter identifier (email/phone)
   - Receive and verify OTP

3. **Authenticator Setup**
   - Select Authenticator App
   - Scan QR code or enter secret
   - Enter 6-digit code from app
   - Method verified and saved

4. **Managing Methods**
   - View all configured methods
   - Set primary method
   - Remove unused methods
   - Test each method

## Security Considerations

### Data Protection
- **PIN Storage**: BCrypt hashed with salt rounds
- **TOTP Secrets**: Should be encrypted at rest (TODO)
- **Recovery Codes**: SHA-256 hashed, single-use
- **Rate Limiting**: Applied to all verification endpoints

### Best Practices
1. Always require at least one verified method
2. Encourage users to add backup methods
3. Regular testing of proof-of-life alerts
4. Secure storage of recovery codes

## API Examples

### Add Email Method
```javascript
POST /api/verification/add-method
{
  "ownerAddress": "0x123...",
  "type": "email",
  "identifier": "user@example.com",
  "metadata": {
    "email": "user@example.com"
  }
}
```

### Send OTP
```javascript
POST /api/verification/send-otp
{
  "ownerAddress": "0x123...",
  "type": "email",
  "identifier": "user@example.com"
}
```

### Verify Method
```javascript
POST /api/verification/verify-method
{
  "ownerAddress": "0x123...",
  "type": "email",
  "identifier": "user@example.com",
  "code": "123456"
}
```

### Setup Authenticator
```javascript
POST /api/verification/authenticator/setup
{
  "ownerAddress": "0x123..."
}

Response:
{
  "success": true,
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCode": "data:image/png;base64,...",
  "manualEntry": "otpauth://totp/..."
}
```

## Troubleshooting

### Common Issues

1. **Email not sending**
   - Check Brevo SMTP credentials
   - Verify sender domain is authenticated
   - Check spam folders

2. **SMS failures**
   - Verify Twilio account has credits
   - Check phone number format (E.164)
   - Confirm number can receive SMS

3. **Authenticator sync issues**
   - Ensure device time is synchronized
   - Try wider time window in verification

4. **Database errors**
   - Check MongoDB connection
   - Verify unique indexes aren't duplicated
   - Clear expired verification codes

## Future Enhancements

### Phase 1 - WhatsApp Integration
- WhatsApp Business API setup
- Template message approval
- Interactive response handling

### Phase 2 - Telegram Bot
- Bot creation and token
- Webhook configuration
- Command handling

### Phase 3 - Passkeys/WebAuthn
- Browser compatibility checks
- Credential storage
- Platform authenticator support

### Phase 4 - Advanced Features
- Risk-based authentication
- Geolocation verification
- Multi-factor requirements
- Delegated verification

## Migration Guide

### For Existing SMS Users
1. System maintains backwards compatibility
2. Users can continue with SMS-only
3. Gradual migration encouraged
4. No breaking changes to existing contracts

### Database Migration
```javascript
// Migration script available at:
// server/scripts/migrate-sms-users.js
```

## Support

For issues or questions:
- GitHub Issues: [heir-protocol/issues](https://github.com/heir-protocol/issues)
- Documentation: [heir.es/docs](https://heir.es/docs)
- Support Email: support@heir.es

## License
Copyright © 2024 HEIR Protocol. All rights reserved.