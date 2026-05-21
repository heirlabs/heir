# Telegram Webhook Setup Guide

## Quick Setup

After setting DNS and Railway environment variables, set the Telegram webhook:

### Option 1: Using the Script (Recommended)

```bash
# From project root
./scripts/set-telegram-webhook.sh <YOUR_BOT_TOKEN> <YOUR_WEBHOOK_SECRET>
```

Or with environment variables:
```bash
export TELEGRAM_BOT_TOKEN="your_token"
export TELEGRAM_WEBHOOK_SECRET="your_secret"
./scripts/set-telegram-webhook.sh
```

### Option 2: Manual cURL

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.heir.es/api/webhooks/telegram",
    "secret_token": "your-webhook-secret-from-railway"
  }'
```

### Option 3: Verify Webhook is Set

```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

Expected response:
```json
{
  "ok": true,
  "result": {
    "url": "https://api.heir.es/api/webhooks/telegram",
    "has_custom_certificate": false,
    "pending_update_count": 0,
    "last_error_date": 0,
    "last_error_message": "",
    "max_connections": 40
  }
}
```

## Testing

1. **Send `/start` to your bot** in Telegram
2. **Check Railway logs** for:
   - "Telegram message received"
   - "Telegram bot initialized"
   - Any errors

3. **Test Deep Link Flow**:
   - Go to dashboard → Dead Man's Switch
   - Select Telegram method
   - Click "Setup Telegram"
   - Click "Open Telegram Bot"
   - Bot should send OTP automatically

## Troubleshooting

### Webhook not receiving updates?
1. Verify webhook URL is correct: `https://api.heir.es/api/webhooks/telegram`
2. Check Railway logs for incoming requests
3. Verify `TELEGRAM_WEBHOOK_SECRET` matches in Railway and webhook config
4. Ensure Railway service is running and accessible

### Bot not responding?
1. Check Railway logs for errors
2. Verify `TELEGRAM_BOT_TOKEN` is correct
3. Test webhook manually: Send message to bot, check logs
4. Verify DNS is properly configured (should resolve to Railway IP)

### OTP not sending?
1. Check Railway logs for "Telegram OTP sent" messages
2. Verify user has started chat with bot (`/start`)
3. Check Telegram Bot API status: https://status.telegram.org/

## Environment Variables Checklist

Make sure these are set in Railway:

```bash
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_BOT_USERNAME=HeirProtocolBot
TELEGRAM_WEBHOOK_URL=https://api.heir.es/api/webhooks/telegram
TELEGRAM_WEBHOOK_SECRET=your-random-secret-string
FRONTEND_URL=https://heir.es
SERVER_URL=https://api.heir.es
```

## Next Steps

After webhook is set:
1. ✅ Test `/start` command
2. ✅ Test `/verify` command  
3. ✅ Test deep link flow from dashboard
4. ✅ Test OTP verification
5. ✅ Monitor Railway logs for first few requests

