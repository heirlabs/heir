# Brevo Inbound Email Setup Guide

## ✅ Completed Via API
- Webhook endpoint: `https://api.heir.es/api/swarm/inbound/email`
- Webhook ID: `1826027` (created successfully)
- Your API endpoint is ready to receive email data

## 🎯 Manual Configuration Required

### Step 1: Configure Inbound Parsing in Brevo Dashboard

1. **Go to Brevo Dashboard**: https://app.brevo.com/
2. **Navigate to Email Settings**:
   - Click **Settings** → **Email** 
   - Look for **"Inbound Email"** or **"Email routing"**
   - Or try: Settings → **Developers** → **Webhooks**

3. **Set up Email Routing**:
   - **Target Email**: `leads@heir.es`
   - **Webhook URL**: `https://api.heir.es/api/swarm/inbound/email`
   - **Events**: Select inbound email processing events

### Step 2: DNS Configuration (Critical!)

Add these DNS records to your `heir.es` domain:

```dns
Type: MX
Name: @
Priority: 10
Value: mx.brevo.com
```

If you want a subdomain like `leads.heir.es`:
```dns
Type: MX  
Name: leads
Priority: 10
Value: mx.brevo.com
```

### Step 3: Verify Configuration

1. **Test Email**: Send a test email to `leads@heir.es`
2. **Check Logs**: Monitor your server logs for incoming webhook calls
3. **Database**: Verify that leads are being created in your system

## 🔧 Webhook Payload Format

Your endpoint will receive data like this:

```json
{
  "From": "user@example.com",
  "To": "leads@heir.es", 
  "Subject": "Interested in estate planning",
  "Text-body": "Hi, I need help with my estate plan...",
  "Html-body": "<p>Hi, I need help...</p>",
  "Message-Id": "<unique-id@brevo.com>",
  "In-Reply-To": null,
  "References": null,
  "Attachments": []
}
```

## 🚀 What Happens Next

When emails are received:

1. **Lead Creation**: Your system automatically creates/updates leads
2. **Swarm Conversations**: AI conversations are initiated  
3. **Sales Automation**: Follow-up sequences trigger
4. **CRM Integration**: All data flows into your pipeline

## 🔍 Troubleshooting

### Common Issues:

1. **No emails received**: Check MX records propagation
2. **Webhook not triggered**: Verify URL and SSL certificate
3. **Authentication errors**: Check webhook secret configuration

### Debug Steps:

```bash
# Test your webhook endpoint
curl -X POST https://api.heir.es/api/swarm/inbound/email \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'

# Check DNS propagation  
dig mx heir.es

# Monitor server logs
tail -f server/logs/app.log
```

## 📞 Support

If you encounter issues:
1. Check Brevo support docs: https://help.brevo.com/
2. Contact Brevo support for inbound parsing configuration
3. Monitor your server logs for debugging

---

**Status**: ✅ API setup complete, manual dashboard configuration needed
**Next Step**: Configure email routing in Brevo dashboard