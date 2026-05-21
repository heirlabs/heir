#!/bin/bash

# Script to set Telegram webhook for Heir Protocol Bot
# Usage: ./scripts/set-telegram-webhook.sh <BOT_TOKEN> <WEBHOOK_SECRET>

set -e

BOT_TOKEN=${1:-$TELEGRAM_BOT_TOKEN}
WEBHOOK_SECRET=${2:-$TELEGRAM_WEBHOOK_SECRET}
WEBHOOK_URL="https://api.heir.es/api/webhooks/telegram"

if [ -z "$BOT_TOKEN" ]; then
  echo "❌ Error: TELEGRAM_BOT_TOKEN not provided"
  echo "Usage: $0 <BOT_TOKEN> <WEBHOOK_SECRET>"
  echo "Or set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET environment variables"
  exit 1
fi

if [ -z "$WEBHOOK_SECRET" ]; then
  echo "⚠️  Warning: TELEGRAM_WEBHOOK_SECRET not provided, webhook will be set without secret token"
fi

echo "🔧 Setting Telegram webhook..."
echo "   URL: $WEBHOOK_URL"
echo "   Secret: ${WEBHOOK_SECRET:+***hidden***}"

# Set webhook
if [ -z "$WEBHOOK_SECRET" ]; then
  RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
    -H "Content-Type: application/json" \
    -d "{\"url\": \"${WEBHOOK_URL}\"}")
else
  RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
    -H "Content-Type: application/json" \
    -d "{\"url\": \"${WEBHOOK_URL}\", \"secret_token\": \"${WEBHOOK_SECRET}\"}")
fi

# Check response
if echo "$RESPONSE" | grep -q '"ok":true'; then
  echo "✅ Webhook set successfully!"
  echo ""
  echo "📋 Verifying webhook..."
  
  # Get webhook info
  WEBHOOK_INFO=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo")
  echo "$WEBHOOK_INFO" | grep -o '"url":"[^"]*"' | head -1
  echo "$WEBHOOK_INFO" | grep -o '"pending_update_count":[0-9]*' || echo "pending_update_count: 0"
  
  echo ""
  echo "✅ Setup complete! Test by sending /start to your bot in Telegram."
else
  echo "❌ Failed to set webhook:"
  echo "$RESPONSE"
  exit 1
fi

