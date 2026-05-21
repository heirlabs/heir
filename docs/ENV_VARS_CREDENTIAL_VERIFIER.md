# Credential Verification Service - Environment Variables

This document describes all environment variables required for the Credential Verification microservice.

## Required Variables

### Service Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `VERIFIER_PORT` | Port for the verification service | `3002` | No (default: 3002) |
| `NODE_ENV` | Environment mode | `production` | Yes in production |

### Database

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `VERIFIER_MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` | Yes in production |
| `VERIFIER_MONGODB_DB_NAME` | Database name | `heirv3` | No (default: heirv3) |

**Note:** Falls back to `MONGODB_URI` and `MONGODB_DB_NAME` if verifier-specific vars not set.

### Redis (Job Queue)

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `VERIFIER_REDIS_URL` | Redis connection URL for Bull queue | `redis://...` | Yes in production |

**Note:** Falls back to `REDIS_URL` if verifier-specific var not set.

### Webhook Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `MAIN_APP_WEBHOOK_URL` | URL to send verification results | `https://api.heir.es/api/advisors/verification-callback` | Yes |
| `MAIN_APP_WEBHOOK_SECRET` | HMAC secret for webhook signatures | `your-secure-secret` | Yes in production |

### Admin Access

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `ADMIN_API_KEY` | API key for admin endpoints | `your-admin-api-key` | Yes in production |

---

## Optional Variables (Enterprise APIs - Future)

| Variable | Description | Example |
|----------|-------------|---------|
| `CERTEMY_API_KEY` | Certemy API key for automated verification | `ck_...` |
| `MEDALLION_API_KEY` | Medallion API key for provider verification | `mk_...` |

---

## Main Backend Integration Variables

Add these to your main HEIR backend `.env`:

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `CREDENTIAL_VERIFIER_URL` | URL of the verification service | `https://verifier.heir.es` | Yes |
| `VERIFIER_WEBHOOK_SECRET` | Must match `MAIN_APP_WEBHOOK_SECRET` | `your-secure-secret` | Yes in production |
| `INTERNAL_SERVICE_SECRET` | Secret for internal service auth | `internal-secret` | Recommended |

---

## Example .env for Development

```bash
# Credential Verifier Service
VERIFIER_PORT=3002
NODE_ENV=development

# Uses main app's MongoDB
# VERIFIER_MONGODB_URI=mongodb://localhost:27017/heirv3

# Local Redis
# VERIFIER_REDIS_URL=redis://localhost:6379

# Webhook to local main app
MAIN_APP_WEBHOOK_URL=http://localhost:3000/api/advisors/verification-callback
MAIN_APP_WEBHOOK_SECRET=dev-secret

# No admin key needed in dev
# ADMIN_API_KEY=
```

---

## Example .env for Production

```bash
# Credential Verifier Service
VERIFIER_PORT=3002
NODE_ENV=production

# Dedicated or shared MongoDB
VERIFIER_MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/
VERIFIER_MONGODB_DB_NAME=heirv3

# Redis for job queue
VERIFIER_REDIS_URL=redis://user:pass@redis-host:6379

# Webhook configuration
MAIN_APP_WEBHOOK_URL=https://api.heir.es/api/advisors/verification-callback
MAIN_APP_WEBHOOK_SECRET=your-very-secure-webhook-secret-min-32-chars

# Admin access
ADMIN_API_KEY=your-secure-admin-api-key

# Future enterprise APIs
# CERTEMY_API_KEY=
# MEDALLION_API_KEY=
```

---

## Security Notes

1. **MAIN_APP_WEBHOOK_SECRET**: Use a strong random string (32+ characters). Both services must use the same value.

2. **ADMIN_API_KEY**: Required for accessing `/api/admin/*` endpoints. Use a unique, strong key.

3. **INTERNAL_SERVICE_SECRET**: Used for service-to-service authentication. Should be different from other secrets.

4. **MongoDB URI**: In production, ensure the URI includes authentication and uses TLS.

5. **Redis URL**: If using Redis Cloud or similar, ensure TLS is enabled.

---

## Railway Deployment

The service includes `railway.toml` for Railway deployment:

```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "node server.js"
healthcheckPath = "/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 3
```

### Railway Environment Variables

Set these in your Railway project dashboard:

1. `VERIFIER_PORT` - Set automatically by Railway
2. `VERIFIER_MONGODB_URI` - Link to MongoDB plugin or external
3. `VERIFIER_REDIS_URL` - Link to Redis plugin or external
4. `MAIN_APP_WEBHOOK_URL` - Your production API URL
5. `MAIN_APP_WEBHOOK_SECRET` - Generate a secure secret
6. `ADMIN_API_KEY` - Generate a secure key
7. `NODE_ENV` - Set to `production`

---

## Health Check

The service exposes a health check endpoint:

```
GET /health
```

Response:
```json
{
  "status": "ok",
  "service": "credential-verifier",
  "timestamp": "2026-01-11T...",
  "version": "1.0.0"
}
```

---

## Troubleshooting

### Queue Not Working

1. Check Redis connection: `VERIFIER_REDIS_URL` must be accessible
2. Check Redis logs for connection errors
3. Verify no firewall blocking Redis port

### Webhooks Not Received

1. Verify `MAIN_APP_WEBHOOK_URL` is correct and accessible
2. Check `MAIN_APP_WEBHOOK_SECRET` matches on both services
3. Check main app logs for signature validation errors

### Scrapers Failing

1. Check if target site structure has changed
2. Verify Playwright can access the sites
3. Check rate limits haven't been exceeded
4. Some sites may block automated access - escalates to manual review

---

*Last updated: January 2026*

