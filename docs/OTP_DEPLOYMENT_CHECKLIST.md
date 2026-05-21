# OTP Deployment Checklist

## ✅ Environment Variables Setup

### **Railway (Backend Server)** - REQUIRED

These MUST be set in Railway since the backend server runs there:

```bash
# Telegram Bot (Required for Telegram OTP)
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
TELEGRAM_BOT_USERNAME=HeirProtocolBot
TELEGRAM_WEBHOOK_URL=https://heir.es/api/webhooks/telegram
TELEGRAM_WEBHOOK_SECRET=your-random-secret-string

# Email OTP (Brevo/SMTP)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your-brevo-smtp-user
SMTP_PASS=your-brevo-api-key
# OR
EMAIL_PASSWORD=your-brevo-api-key

# SMS OTP (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# WhatsApp OTP (Optional)
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_ACCESS_TOKEN=your-meta-access-token
WHATSAPP_BUSINESS_ACCOUNT_ID=your-business-account-id
WHATSAPP_WEBHOOK_VERIFY_TOKEN=heir-protocol-verify

# Frontend URL (for email links and redirects)
FRONTEND_URL=https://heir.es

# Server URL (for webhooks)
SERVER_URL=https://api.heir.es

# JWT Secret (Required)
JWT_SECRET=your-secure-random-string
```

### **Vercel (Frontend)** - Optional

Only if your frontend needs to access these (usually not needed for OTP):

```bash
# Only if frontend code directly accesses Telegram API (unlikely)
VITE_TELEGRAM_BOT_USERNAME=HeirProtocolBot

# API URL for frontend to call backend
VITE_API_URL=https://api.heir.es

# Frontend URL
VITE_APP_URL=https://heir.es
```

**Note**: Most OTP functionality happens server-side, so Vercel only needs API URL.

---

## 🔧 Remaining Setup Tasks

### 1. **Set Telegram Webhook** ⚠️ CRITICAL

After deploying to Railway, you MUST set the webhook URL with Telegram:

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.heir.es/api/webhooks/telegram",
    "secret_token": "your-webhook-secret-from-railway-env"
  }'
```

**Or use the helper script:**
```bash
./scripts/set-telegram-webhook.sh <YOUR_BOT_TOKEN> <YOUR_WEBHOOK_SECRET>
```

**Verify webhook is set:**
```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

Expected response should show:
```json
{
  "ok": true,
  "result": {
    "url": "https://api.heir.es/api/webhooks/telegram",
    "has_custom_certificate": false,
    "pending_update_count": 0
  }
}
```

### 2. **Test Bot Commands**

Test these commands in Telegram:
- `/start` - Should show welcome message with Telegram ID
- `/verify` - Should prompt for wallet address
- `/status` - Should show account status (after linking)
- `/help` - Should show help message

### 3. **Test Deep Link Flow**

1. Go to dashboard → Dead Man's Switch step
2. Select "Telegram" method
3. Click "Setup Telegram"
4. Click "Open Telegram Bot" button
5. Bot should automatically send OTP
6. Enter code in dashboard → Should verify successfully

### 4. **Test OTP Verification**

Test from both places:
- **Dashboard**: Add method → Receive OTP → Enter code → Verify
- **Telegram**: Click deep link → Receive OTP → Reply with code → Verify

### 5. **Check Server Logs**

After deploying, check Railway logs for:
- ✅ "Telegram bot initialized" message
- ✅ "Telegram webhook set" message
- ❌ Any errors about missing env vars
- ❌ Webhook errors

---

## 🚨 Common Issues & Fixes

### Issue: Bot not responding
**Fix**: 
1. Check webhook is set correctly
2. Verify `TELEGRAM_BOT_TOKEN` in Railway
3. Check Railway logs for errors

### Issue: OTP not sending
**Fix**:
1. Verify bot token is valid
2. Check user has started chat with bot (`/start`)
3. Check Railway logs for API errors

### Issue: Webhook not receiving updates
**Fix**:
1. Verify webhook URL is correct
2. Check `TELEGRAM_WEBHOOK_SECRET` matches
3. Ensure Railway server is accessible (not behind firewall)
4. Check Railway logs for webhook requests

### Issue: Verification fails
**Fix**:
1. Check OTP codes expire after 5 minutes
2. Verify `VerificationCode` model is working
3. Check MongoDB connection in Railway
4. Verify identifier matches (Telegram ID)

---

## 📋 Quick Verification Script

Run this to verify everything is set up:

```bash
# 1. Check webhook
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"

# 2. Send test message to bot
# (Just send /start in Telegram)

# 3. Check Railway logs
# Look for "Telegram message received" logs

# 4. Test OTP endpoint (from your local machine)
curl -X POST "https://api.heir.es/api/verification/send-otp" \
  -H "Content-Type: application/json" \
  -d '{
    "ownerAddress": "0x123...",
    "type": "telegram",
    "identifier": "your_telegram_id"
  }'
```

---

## ✅ Final Checklist

- [ ] All env vars set in Railway
- [ ] Telegram webhook URL configured
- [ ] Webhook secret matches in Railway and Telegram
- [ ] Bot responds to `/start` command
- [ ] Deep link flow works end-to-end
- [ ] OTP codes are received via Telegram
- [ ] Verification works from dashboard
- [ ] Verification works from Telegram chat
- [ ] Server logs show no errors
- [ ] `/status` command works after verification

---

## 🎯 Next Steps After Setup

1. **Monitor Logs**: Watch Railway logs for first few OTP requests
2. **Test All Methods**: Test Email, SMS, WhatsApp (if configured)
3. **User Testing**: Have a real user test the flow
4. **Documentation**: Update user-facing docs with Telegram setup instructions

---

## 📞 Support

If issues persist:
1. Check Railway deployment logs
2. Verify all env vars are set (no typos)
3. Test webhook manually with curl
4. Check Telegram Bot API status: https://status.telegram.org/

