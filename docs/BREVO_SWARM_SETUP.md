# Brevo Swarm Sales Automation Setup

This document describes how to configure Brevo for the swarm sales automation system.

## Overview

The swarm sales automation uses Brevo for:
1. **Inbound Email Processing** - Receive emails to `leads@heir.es` via webhook
2. **Outbound Responses** - Send AI agent replies to leads
3. **Automated Sequences** - Drip campaigns and follow-ups
4. **Proposals** - Pricing proposals with checkout links

## 1. Inbound Email Setup (Brevo Inbound Parse)

### Configure Inbound Domain

1. Go to Brevo Dashboard → **Transactional** → **Settings** → **Inbound Parse**
2. Add a new inbound domain: `leads.heir.es` (or your preferred subdomain)
3. Configure the webhook URL:
   - URL: `https://api.heir.es/api/swarm/inbound/email`
   - Method: POST
   - Content-Type: JSON

### DNS Configuration

Add MX records for inbound email:

```
leads.heir.es  MX  10  inbound-smtp.brevo.com
```

Or for the Brevo EU region:
```
leads.heir.es  MX  10  inbound-smtp.eu.brevo.com
```

### Webhook Payload

Brevo will send inbound emails as:

```json
{
  "From": "sender@example.com",
  "To": "leads@heir.es",
  "Subject": "Email Subject",
  "Text-body": "Plain text content",
  "Html-body": "<p>HTML content</p>",
  "Message-Id": "<unique-id@mail.example.com>",
  "In-Reply-To": "<previous-message-id>",
  "References": "<thread-references>",
  "Attachments": []
}
```

### Webhook Security

Set up webhook signature verification:

1. In Brevo, enable webhook signing
2. Copy the webhook secret
3. Set `BREVO_INBOUND_WEBHOOK_SECRET` in your environment

## 2. Email Templates

Create the following templates in Brevo (**Transactional** → **Templates**):

### Template 1: Swarm Agent Response

**Template ID:** Store as `BREVO_SWARM_RESPONSE_TEMPLATE_ID`

**Subject:** `{{params.subject}}`

**Variables:**
- `recipientName` - Lead's name
- `agentName` - AI agent display name
- `responseContent` - HTML-formatted agent response
- `calculatorResults` - Optional calculator output HTML
- `checkoutUrl` - Optional checkout link
- `hasCheckout` - Boolean for conditional checkout button

**Suggested Design:**
```html
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, sans-serif; color: #1f2937; }
    .header { background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .cta-button { display: inline-block; padding: 14px 28px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>HEIR</h1>
    <p>Your Estate Planning Partner</p>
  </div>
  <div class="content">
    <p>Hi {{params.recipientName}},</p>
    
    {{params.responseContent}}
    
    {{#if params.calculatorResults}}
    {{params.calculatorResults}}
    {{/if}}
    
    {{#if params.hasCheckout}}
    <center>
      <a href="{{params.checkoutUrl}}" class="cta-button">Get Started Now</a>
    </center>
    {{/if}}
    
    <p>Best regards,<br><strong>{{params.agentName}}</strong><br>HEIR Advisor Team</p>
  </div>
</body>
</html>
```

### Template 2: Follow-Up Email

**Template ID:** Store as `BREVO_SWARM_FOLLOWUP_TEMPLATE_ID`

**Subject:** `{{params.subject}}`

**Variables:**
- `recipientName` - Lead's name
- `content` - Email body content
- `ctaUrl` - Optional call-to-action URL
- `ctaText` - CTA button text
- `hasCta` - Boolean for conditional CTA
- `followUpType` - Type of follow-up (for analytics)

### Template 3: Proposal Email

**Template ID:** Store as `BREVO_SWARM_PROPOSAL_TEMPLATE_ID`

**Subject:** `Your Personalized HEIR Plan`

**Variables:**
- `recipientName` - Lead's name
- `planName` - Plan name (Basic, Family, Estate)
- `planPrice` - Plan price string
- `planFeatures` - Plan features summary
- `checkoutUrl` - Stripe checkout URL
- `urgency` - Lead urgency level

**Suggested Design:**
```html
<div class="plan-card" style="background: #f9fafb; border: 2px solid #4F46E5; border-radius: 12px; padding: 25px; text-align: center;">
  <h2 style="color: #4F46E5;">{{params.planName}} Plan</h2>
  <p style="font-size: 36px; font-weight: bold;">{{params.planPrice}}</p>
  <p>{{params.planFeatures}}</p>
</div>
<center>
  <a href="{{params.checkoutUrl}}" class="cta-button">Get Started</a>
</center>
```

## 3. Environment Variables

**Already configured in `.env.local`:**

```bash
# Brevo API (existing)
BREVO_API_KEY=xkeysib-...
BREVO_SENDER_EMAIL=noreply@heir.es

# Swarm Sales Automation (added)
SALES_AUTOMATION_ENABLED=true
BREVO_SWARM_SENDER_EMAIL=no_reply@heir.es
BREVO_SWARM_SENDER_NAME=HEIR Advisor
BREVO_SWARM_RESPONSE_TEMPLATE_ID=13
BREVO_SWARM_FOLLOWUP_TEMPLATE_ID=14
BREVO_SWARM_PROPOSAL_TEMPLATE_ID=15
HEIR_API_BASE_URL=http://localhost:3001

# Inbound Email Webhook (configure if using inbound parse)
BREVO_INBOUND_WEBHOOK_SECRET=your-webhook-secret
```

**Templates Created:**
| Template | ID | Subject |
|----------|----|---------| 
| `swarm_agent_response` | 13 | `{{params.subject}}` |
| `swarm_followup` | 14 | `{{params.subject}}` |
| `swarm_proposal` | 15 | Your Personalized HEIR Plan |

## 4. Testing

### Test Inbound Email

1. Send a test email to `leads@heir.es`
2. Check logs for webhook receipt:
   ```
   [SwarmInbound] Received inbound email { from: "test@example.com", subject: "Test" }
   ```
3. Verify lead creation in MongoDB `leads` collection

### Test Outbound Response

Use the API to trigger a consultation:

```bash
curl -X POST https://api.heir.es/api/swarm/inbound/consult/LEAD_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message": "I need help with estate planning"}'
```

### Test Sequences

1. Create a lead manually:
   ```bash
   curl -X POST https://api.heir.es/api/swarm/inbound/lead \
     -H "Content-Type: application/json" \
     -d '{"email": "test@example.com", "name": "Test User", "message": "I need a will"}'
   ```

2. Check that the `new_lead` sequence is started
3. Wait for sequence steps to execute (or manually trigger)

## 5. Monitoring

### Pipeline Dashboard

View the sales pipeline:
```bash
GET /api/swarm/inbound/pipeline
```

Returns:
```json
{
  "success": true,
  "pipeline": [
    { "_id": "new", "count": 10, "avgScore": 35 },
    { "_id": "qualified", "count": 5, "avgScore": 65 },
    { "_id": "consultation", "count": 3, "avgScore": 75 },
    { "_id": "proposal", "count": 2, "avgScore": 80 }
  ],
  "metrics": {
    "dueFollowUps": 3,
    "dueSequences": 2
  }
}
```

### Lead List

View leads with filtering:
```bash
GET /api/swarm/inbound/leads?stage=qualified&minScore=50
```

## 6. Automation Sequences

The system includes these pre-built sequences:

| Sequence | Trigger | Steps |
|----------|---------|-------|
| `new_lead` | New inbound email | 6 steps over 20 days |
| `consultation_completed` | After consultation | 4 steps over 14 days |
| `cart_abandoned` | Checkout not completed | 3 steps over 3 days |
| `high_value` | Score >= 70 | 3 steps over 1 day |
| `reengagement` | Manual trigger | 3 steps over 14 days |

## 7. Stripe Integration

The system automatically:
1. Creates Stripe customers for leads
2. Generates checkout sessions with lead metadata
3. Tracks checkout completion via webhooks
4. Updates lead stage on conversion

Ensure your Stripe webhook is configured to receive:
- `checkout.session.completed`
- `checkout.session.expired`

## Troubleshooting

### Inbound emails not received
1. Check MX records are propagated: `dig MX leads.heir.es`
2. Verify webhook URL in Brevo dashboard
3. Check server logs for webhook errors

### Templates not rendering
1. Verify template IDs are correct
2. Check Brevo template syntax (use their preview)
3. Ensure variables match expected names

### Sequences not executing
1. Verify `SALES_AUTOMATION_ENABLED=true`
2. Check that leads have `sequence.nextAction` set
3. Review server logs for sequence processor errors

## Support

For issues with:
- **Brevo Configuration**: Contact Brevo support
- **HEIR Integration**: Check server logs or open a GitHub issue
