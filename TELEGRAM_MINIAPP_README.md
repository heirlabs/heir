# Heir Protocol - Telegram Mini App

This document explains how Heir Protocol has been transformed into a Telegram Mini App for seamless integration with the Telegram ecosystem.

## Features Implemented

### ✅ Core Telegram Integration
- **Telegram Web App SDK** - Full integration with Telegram's Mini App framework
- **Authentication** - Secure authentication using Telegram user data
- **Theme Integration** - Automatic adaptation to Telegram's light/dark themes
- **Native UI Controls** - MainButton, BackButton, and popup integrations
- **Haptic Feedback** - Enhanced user experience with vibration feedback

### ✅ Bot Integration
- **Welcome Bot** - Automated onboarding with inline keyboards
- **Deep Linking** - Direct navigation to specific app sections
- **Notifications** - Real-time updates via Telegram messages
- **Help System** - Interactive help and support through bot commands

### ✅ Payment Integration
- **Telegram Payments** - Support for Telegram's native payment system
- **Telegram Stars** - Integration with Telegram's premium currency
- **Multiple Payment Methods** - Fallback to Stripe for broader compatibility

### ✅ Progressive Web App Features
- **PWA Support** - Works as both Mini App and standalone PWA
- **Offline Capabilities** - Service worker integration
- **Mobile Optimization** - Responsive design for mobile-first experience

## File Structure

```
/src/
├── providers/
│   └── TelegramProvider.jsx     # Telegram Web App context and hooks
├── components/
│   ├── TelegramLayout.jsx       # Layout wrapper for Telegram UI
│   └── TelegramLayout.css       # Telegram-specific styling
├── hooks/
│   └── useTelegramPayments.js   # Payment integration hooks
├── utils/
│   └── telegramDeepLink.js      # Deep linking and navigation utils
└── config/
    └── telegram.js              # Telegram configuration constants

/server/
├── routes/
│   └── telegram.js              # Bot webhooks and API routes
└── middleware/
    └── telegramAuth.js          # Telegram authentication middleware
```

## Setup Instructions

### 1. Create Telegram Bot

1. Message [@BotFather](https://t.me/BotFather) on Telegram
2. Create a new bot with `/newbot`
3. Set bot commands with `/setcommands`:
```
start - Launch Heir Protocol Mini App
help - Get help and support
dashboard - Open your dashboard
create - Create a new will
status - Check your will status
settings - Manage settings
```

### 2. Configure Mini App

1. Set Mini App URL with `/newapp`:
   - Production: `https://heir.es`
   - Development: `https://your-dev-domain.com`

2. Configure bot settings:
   - Set description: "Secure your digital legacy with blockchain-powered inheritance planning"
   - Upload bot avatar (use `/assets/logo-geometric.png`)
   - Set inline mode if needed

### 3. Environment Variables

Add to your `.env.local`:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_BOT_USERNAME=YourBotUsername

# Mini App URLs
VITE_APP_URL=https://heir.es
VITE_API_URL=https://api.heir.es
SERVER_URL=https://api.heir.es

# Optional: Payment Provider Token for Telegram Payments
TELEGRAM_PAYMENT_PROVIDER_TOKEN=your_payment_token
```

### 4. Deploy and Test

1. Build the application:
```bash
npm run build
```

2. Deploy to your hosting platform

3. Test the Mini App:
   - Send `/start` to your bot
   - Click "Launch Heir App" button
   - Verify authentication and navigation

## How It Works

### Authentication Flow

1. User starts bot with `/start`
2. Bot displays inline keyboard with "Launch App" button
3. App opens in Telegram WebView
4. TelegramProvider validates user data using HMAC-SHA256
5. Server creates/updates user record with Telegram ID
6. JWT token issued for authenticated sessions

### Navigation & Deep Linking

The app supports deep linking through start parameters:
- `/start=wizard` - Direct to will creation
- `/start=dashboard` - Open dashboard
- `/start=beneficiaries` - Manage beneficiaries
- `/start=settings` - App settings

### Payment Integration

Multiple payment methods are supported:
1. **Telegram Stars** - For premium Telegram users
2. **Telegram Payments** - Via payment providers
3. **Web Payments** - Fallback to Stripe

### Theme Integration

The app automatically adapts to Telegram's theme:
- Reads `themeParams` from Telegram WebApp
- Applies colors to CSS custom properties
- Supports both light and dark modes
- Maintains brand identity within Telegram guidelines

## API Endpoints

### Bot Webhooks
- `POST /api/telegram/webhook` - Receives bot updates
- `POST /api/telegram/auth/telegram` - Authenticates Telegram users
- `POST /api/telegram/send-notification` - Sends messages via bot

### Mini App Integration
- User data validation using Telegram's crypto verification
- JWT token generation for authenticated sessions
- Cross-platform user management (Telegram + email users)

## Development

### Testing Locally

1. Use ngrok or similar tool to expose local server:
```bash
ngrok http 3001
```

2. Update bot webhook URL:
```bash
curl -X POST https://api.telegram.org/bot<TOKEN>/setWebhook \
     -H "Content-Type: application/json" \
     -d '{"url":"https://your-ngrok-url.ngrok.io/api/telegram/webhook"}'
```

3. Set Mini App URL to your local frontend (also with ngrok if needed)

### Key Components

#### TelegramProvider
Manages all Telegram Web App integration:
- Initializes Telegram SDK
- Handles authentication
- Provides theme data
- Manages UI controls (MainButton, BackButton)

#### TelegramLayout
Wrapper component that:
- Applies Telegram themes
- Handles safe area insets
- Manages button states
- Provides loading states

#### Deep Link Handler
Utility for navigation:
- Parses start parameters
- Handles hash-based navigation
- Provides sharing functionality

## Security Considerations

- All Telegram WebApp data is cryptographically verified
- HMAC-SHA256 validation prevents data tampering
- JWT tokens have appropriate expiration times
- User data is validated before database storage

## Deployment Checklist

- [ ] Environment variables configured
- [ ] Bot webhook URL set
- [ ] Mini App URL configured
- [ ] SSL certificate valid
- [ ] Bot commands configured
- [ ] Payment provider configured (if using Telegram Payments)
- [ ] Domain verified with Telegram
- [ ] Test all major user flows

## Support

For issues with Telegram Mini App integration:
1. Check bot logs in server console
2. Verify webhook is receiving updates
3. Test authentication flow
4. Check Telegram WebApp console for errors

The implementation provides a seamless bridge between Heir Protocol's web platform and Telegram's messaging ecosystem, making digital inheritance planning accessible to millions of Telegram users worldwide.