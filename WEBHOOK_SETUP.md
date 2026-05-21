# Stripe Webhook Configuration for Memoir Credits

## Problem
Users are purchasing credits but not seeing them applied to their account after successful payment.

## Solution Implemented

### 1. Webhook Endpoint
The webhook endpoint is located at: `/api/stripe/webhook`

### 2. Missing Configuration
**CRITICAL:** The `STRIPE_WEBHOOK_SECRET` environment variable is not set in `.env`

## Setup Instructions

### Option A: Production Setup (Recommended)
1. Go to Stripe Dashboard > Webhooks
2. Add endpoint URL: `https://heir.es/api/stripe/webhook`
3. Select events:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
4. Copy the signing secret (starts with `whsec_`)
5. Add to `.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
   ```

### Option B: Local Testing with Stripe CLI
1. Install Stripe CLI: `brew install stripe/stripe-cli/stripe`
2. Login: `stripe login`
3. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:3001/api/stripe/webhook
   ```
4. Copy the webhook signing secret shown
5. Add to `.env` as above

### Option C: Development Mode (Insecure)
The code now allows webhooks without signature verification in development mode.
**WARNING:** This is insecure and should never be used in production!

## Testing a Purchase

1. Start the server: `npm run dev`
2. Make a test purchase
3. Check server logs for:
   - "Processing MyHeir credit purchase"
   - "MyHeir credits applied successfully"
4. Verify credits appear in the UI

## Troubleshooting

### Credits Not Showing After Purchase
1. Check server logs for webhook errors
2. Verify webhook secret is configured
3. Check Stripe Dashboard > Webhooks for failed attempts
4. Ensure the webhook URL is accessible from internet

### Common Issues
- **401 Invalid signature**: Wrong or missing `STRIPE_WEBHOOK_SECRET`
- **404 Not Found**: Wrong webhook URL
- **500 Server Error**: Check server logs for database issues

## What Was Fixed
1. Added fallback for missing webhook secret in development
2. Enhanced logging for webhook processing
3. Added auto-refresh of credits after successful payment
4. Added success notification in UI
5. Fixed user Stripe customer ID not being saved

## Remaining Concerns
1. Webhook secret is not configured in production
2. Need to verify webhook is registered in Stripe Dashboard
3. Should add retry logic for failed credit applications
4. Consider adding a manual "Sync Credits" button as backup