# Telegram Bot OTP Configuration - Implementation Summary

## ✅ Completed Tasks

### 1. **Telegram OTP Verification Handler** ✅
- **File**: `server/utils/telegramService.js`
- **Status**: Complete
- **What was fixed**:
  - `handleOtpVerification()` now properly verifies OTP codes against the database
  - Links Telegram user ID to owner address in UserVerification model
  - Stores Telegram username and user ID in method metadata
  - Provides clear success/error messages to users

### 2. **Webhook Security** ✅
- **File**: `server/routes/webhooks.js`
- **Status**: Complete
- **What was added**:
  - Webhook secret token verification using `x-telegram-bot-api-secret-token` header
  - Validates against `TELEGRAM_WEBHOOK_SECRET` environment variable
  - Returns 401 if secret doesn't match (when configured)

### 3. **Account Linking Flow** ✅
- **File**: `server/utils/telegramService.js`
- **Status**: Complete
- **What was implemented**:
  - `/verify` command now accepts wallet address as parameter
  - Handles deep links: `/start=0x123...` or `/verify=0x123...`
  - Stores verification sessions with owner address
  - `initiateVerification()` method creates verification session and sends OTP
  - Users can enter wallet address directly in chat or via deep link

### 4. **Frontend Instructions** ✅
- **File**: `src/components/wizard/VerificationMethodSelector.jsx`
- **Status**: Complete
- **What was added**:
  - Helpful instructions box when selecting Telegram method
  - Shows how to get Telegram ID using @userinfobot
  - Explains both ID and username options
  - Tips about using `/start` command after adding method

### 5. **Helper Endpoint** ✅
- **File**: `server/routes/multiVerification.js`
- **Status**: Complete
- **What was added**:
  - `GET /api/verification/telegram/user-id/:username` endpoint
  - Resolves Telegram username to user ID
  - Useful for frontend when user enters username instead of ID

## 🔧 Environment Variables Required

Make sure these are set in your `.env`:

```bash
# Telegram Bot (Required)
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
TELEGRAM_BOT_USERNAME=HeirProtocolBot
TELEGRAM_WEBHOOK_URL=https://heir.es/api/webhooks/telegram
TELEGRAM_WEBHOOK_SECRET=your-random-secret-string

# Other OTP Services
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your-brevo-smtp-user
SMTP_PASS=your-brevo-api-key

TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# Frontend
FRONTEND_URL=https://heir.es
```

## 📋 User Flow

### Option 1: From Dashboard (Recommended)
1. User goes to Dead Man's Switch step in wizard
2. Selects "Telegram" as verification method
3. Enters their Telegram ID (from @userinfobot) or username
4. Clicks "Send Verification Code"
5. Receives OTP via Telegram bot
6. Enters 6-digit code in dashboard
7. Method is verified and linked

### Option 2: From Telegram Bot
1. User adds Telegram method in dashboard with their Telegram ID
2. User goes to Telegram and sends `/verify` to bot
3. Bot asks for wallet address (or user uses deep link `/start=0x123...`)
4. User enters wallet address
5. Bot sends OTP code
6. User enters code in Telegram chat
7. Method is verified

### Option 3: Deep Link
1. User adds Telegram method in dashboard
2. Dashboard generates deep link: `https://t.me/HeirProtocolBot?start=0x123...`
3. User clicks link or sends `/start=0x123...` to bot
4. Bot automatically initiates verification
5. Bot sends OTP code
6. User enters code in Telegram chat
7. Method is verified

## 🔍 Testing Checklist

- [ ] Bot webhook is receiving updates (check server logs)
- [ ] `/start` command shows welcome message with Telegram ID
- [ ] `/verify` command prompts for wallet address
- [ ] Adding Telegram method in dashboard sends OTP
- [ ] OTP verification works from both dashboard and Telegram chat
- [ ] `/status` command shows linked account information
- [ ] Webhook secret verification works (test with wrong secret)
- [ ] Deep link flow works (`/start=0x123...`)
- [ ] Proof-of-life alerts can be sent via Telegram
- [ ] PIN verification works for resetting timer

## 🐛 Known Issues / Future Improvements

1. **Session Storage**: Currently using in-memory Map. Should migrate to Redis for production scalability
2. **Username Resolution**: The helper endpoint requires user to have interacted with bot first
3. **Error Handling**: Some edge cases could have better error messages
4. **Rate Limiting**: Consider per-user rate limiting for OTP requests
5. **Multi-device Support**: Currently assumes single Telegram session per user

## 📝 API Endpoints

### Backend Routes
- `POST /api/webhooks/telegram` - Telegram webhook handler
- `POST /api/verification/add-method` - Add Telegram verification method
- `POST /api/verification/send-otp` - Send OTP via Telegram
- `POST /api/verification/verify-method` - Verify OTP code
- `GET /api/verification/telegram/user-id/:username` - Get Telegram user ID from username
- `GET /api/verification/methods/:ownerAddress` - Get user's verification methods

### Telegram Bot Commands
- `/start` - Welcome message and account linking
- `/verify` - Start verification process
- `/status` - Check account status
- `/help` - Show help message

## 🔐 Security Notes

1. **Webhook Secret**: Always set `TELEGRAM_WEBHOOK_SECRET` in production
2. **OTP Expiry**: Codes expire after 5 minutes
3. **Rate Limiting**: All endpoints use `notificationLimiter` middleware
4. **Session Timeout**: Verification sessions expire after 10 minutes of inactivity
5. **Telegram ID Storage**: Telegram user IDs are stored in encrypted metadata

## 🚀 Next Steps

1. **Test the full flow** end-to-end
2. **Set up webhook** using Telegram Bot API:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://heir.es/api/webhooks/telegram",
       "secret_token": "your-webhook-secret"
     }'
   ```
3. **Verify webhook** is receiving updates
4. **Test OTP flow** from dashboard
5. **Test deep link** flow from Telegram

## 📞 Support

If you encounter issues:
1. Check server logs for Telegram webhook errors
2. Verify environment variables are set correctly
3. Test webhook manually using Telegram Bot API
4. Check that bot token is valid and bot is active

