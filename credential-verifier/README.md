# Credential Verification Service

A microservice for verifying professional credentials (attorney bar licenses, CPA licenses, CFP certifications) for the HEIR platform's advisor network.

## Features

- **Automated Verification**: Web scrapers for CPAverify.org, CFP Board, and state bar associations (CA, NY, TX, FL)
- **Manual Review Workflow**: Admin interface for credentials that can't be auto-verified
- **Job Queue**: Bull/Redis-based queue for reliable async processing
- **Webhook Notifications**: Callbacks to main app when verifications complete
- **Rate Limiting**: Per-provider rate limits to avoid blocking
- **Enterprise-Ready**: Designed for future Certemy/Medallion API integration

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB
- Redis (for job queue)

### Installation

```bash
cd credential-verifier
npm install

# Install Playwright browsers
npx playwright install chromium
```

### Development

```bash
# Copy environment file
cp .env.example .env

# Start in development mode
npm run dev
```

### Production

```bash
npm start
```

## API Endpoints

### Verification

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/verify` | Queue a credential verification |
| GET | `/api/verify/:jobId` | Check verification status |
| GET | `/api/verify/advisor/:advisorId` | Get all jobs for an advisor |
| POST | `/api/verify/:jobId/cancel` | Cancel a pending job |
| GET | `/api/verify/stats/overview` | Get verification statistics |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/pending` | Get jobs awaiting manual review |
| GET | `/api/admin/job/:jobId` | Get full job details |
| POST | `/api/admin/review/:jobId` | Submit review decision |
| POST | `/api/admin/job/:jobId/retry` | Retry a failed job |
| POST | `/api/admin/job/:jobId/documents` | Upload supporting documents |
| GET | `/api/admin/stats` | Get admin statistics |

## Supported Credential Types

| Type | Provider | Coverage |
|------|----------|----------|
| `cpa_license` | CPAverify.org | All US states |
| `cfp_certification` | CFP Board | US |
| `bar_license` | State Bar scrapers | CA, NY, TX, FL |
| `*` | Manual Review | All jurisdictions |

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Main HEIR Backend                     │
│                                                          │
│  POST /api/advisors/verify-credentials                  │
│  GET /api/advisors/:id/verification-status              │
│  POST /api/advisors/verification-callback (webhook)     │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│              Credential Verification Service             │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  API Routes  │──│  Bull Queue  │──│   Workers    │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
│                                            │             │
│                                            ▼             │
│  ┌─────────────────────────────────────────────────┐    │
│  │                 Providers                        │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌───────┐ │    │
│  │  │CPAVerify│ │CFP Board│ │State Bar│ │Manual │ │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └───────┘ │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
└─────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                    External Sources                       │
│                                                          │
│  • cpaverify.org (NASBA)                                │
│  • letsmakeaplan.org (CFP Board)                        │
│  • State Bar websites (CA, NY, TX, FL)                  │
│  • Future: Certemy, Medallion APIs                      │
└─────────────────────────────────────────────────────────┘
```

## Verification Flow

1. Main app calls `POST /api/verify` with credential details
2. Job is queued in Bull/Redis
3. Worker picks up job and routes to appropriate provider
4. Provider attempts automated verification (scraper/API)
5. If automated fails, escalates to manual review
6. On completion, webhook notifies main app
7. Main app updates `AdvisorProfile.credentialVerifications`

## Adding New Providers

1. Create a new provider class extending `BaseProvider`:

```javascript
// providers/NewProvider.js
import BaseProvider from './BaseProvider.js';

export default class NewProvider extends BaseProvider {
  constructor() {
    super({
      name: 'newProvider',
      displayName: 'New Provider',
      supportedTypes: ['credential_type'],
      supportedJurisdictions: ['US', 'UK']
    });
  }
  
  async verify(params) {
    // Implementation
    return this.successResult(verifiedData, rawResponse);
  }
}
```

2. Register in `providers/index.js`:

```javascript
import NewProvider from './NewProvider.js';

const providers = {
  // ...existing providers
  newProvider: new NewProvider()
};
```

3. Update `providerMapping` to route credentials to your provider.

## Environment Variables

See [ENV_VARS_CREDENTIAL_VERIFIER.md](../docs/ENV_VARS_CREDENTIAL_VERIFIER.md) for full documentation.

Key variables:

```bash
VERIFIER_PORT=3002
VERIFIER_MONGODB_URI=mongodb://...
VERIFIER_REDIS_URL=redis://...
MAIN_APP_WEBHOOK_URL=https://api.heir.es/api/advisors/verification-callback
MAIN_APP_WEBHOOK_SECRET=your-secret
ADMIN_API_KEY=your-admin-key
```

## Testing

```bash
# Run tests
npm test

# Test a specific provider
npm test -- --grep "CPAVerify"
```

## Deployment

### Railway

```bash
railway up
```

The service includes `railway.toml` with health check configuration.

### Docker

```dockerfile
FROM node:18-slim

# Install Playwright dependencies
RUN npx playwright install-deps chromium

WORKDIR /app
COPY package*.json ./
RUN npm ci --production

COPY . .

EXPOSE 3002
CMD ["node", "server.js"]
```

## Rate Limits

Default rate limits per provider:

| Provider | Requests | Per |
|----------|----------|-----|
| CPAverify | 10 | 60 seconds |
| CFP Board | 10 | 60 seconds |
| State Bars | 5 | 60 seconds |

Configure in `config/index.js` or via environment variables.

## Monitoring

- Health check: `GET /health`
- Queue stats: `GET /api/verify/stats/overview`
- Admin stats: `GET /api/admin/stats`

## Security

- Admin endpoints require `X-Admin-Api-Key` header
- Webhooks are signed with HMAC-SHA256
- Credentials are stored encrypted in MongoDB
- Rate limiting prevents abuse
- Playwright runs in sandboxed mode

## Future Enhancements

- [ ] Additional state bar scrapers
- [ ] UK/UAE/international lookups
- [ ] Certemy API integration
- [ ] Medallion API integration
- [ ] Automated re-verification scheduler
- [ ] Real-time license monitoring

## Support

For issues with the verification service, check:

1. Service health: `GET /health`
2. Queue status in Redis
3. MongoDB connection
4. Provider-specific rate limits
5. Target site availability

---

*Part of the HEIR platform*

