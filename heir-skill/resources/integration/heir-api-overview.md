# HEIR API Overview

## Introduction

The HEIR API provides programmatic access to inheritance contract generation, deployment estimation, and jurisdiction data. This document covers authentication, base URLs, rate limits, and general usage patterns.

## Base URLs

| Environment | URL | Purpose |
|-------------|-----|---------|
| Production | `https://api.heir.es/v1` | Live deployments |
| Staging | `https://staging-api.heir.es/v1` | Testing |
| Local | `http://localhost:3000/api` | Development |

## Authentication

### API Key Authentication

All API requests require an API key passed via header:

```http
GET /api/jurisdictions/france
Host: api.heir.es
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

### Obtaining API Keys

1. Create account at [heir.es/dashboard](https://heir.es/dashboard)
2. Navigate to Settings → API Keys
3. Generate new key with appropriate scopes
4. Store securely (shown only once)

### Key Scopes

| Scope | Permissions |
|-------|-------------|
| `read:jurisdictions` | Access jurisdiction data |
| `read:frameworks` | Access legal framework data |
| `write:contracts` | Generate contract code |
| `write:deploy` | Deploy contracts (requires wallet) |
| `admin` | Full access (use carefully) |

## Rate Limits

| Tier | Requests/Hour | Requests/Day | Concurrent |
|------|---------------|--------------|------------|
| Free | 100 | 1,000 | 2 |
| Pro | 1,000 | 10,000 | 10 |
| Enterprise | 10,000 | Unlimited | 50 |

### Rate Limit Headers

```http
HTTP/1.1 200 OK
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 998
X-RateLimit-Reset: 1704067200
```

### Handling Rate Limits

```javascript
async function apiCall(endpoint) {
  const response = await fetch(`https://api.heir.es/v1${endpoint}`, {
    headers: { 'Authorization': `Bearer ${API_KEY}` }
  });
  
  if (response.status === 429) {
    const resetTime = response.headers.get('X-RateLimit-Reset');
    const waitMs = (resetTime * 1000) - Date.now();
    await sleep(waitMs);
    return apiCall(endpoint); // Retry
  }
  
  return response.json();
}
```

## Core Endpoints

### Jurisdictions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/jurisdictions` | List all jurisdictions |
| GET | `/jurisdictions/:code` | Get jurisdiction details |
| GET | `/jurisdictions/:code/rules` | Get inheritance rules |
| GET | `/jurisdictions/search` | Search jurisdictions |

### Frameworks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/frameworks` | List all frameworks |
| GET | `/frameworks/:id` | Get framework details |
| GET | `/frameworks/:id/calculate` | Calculate shares |

### Contracts

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/contracts/generate` | Generate contract code |
| POST | `/contracts/validate` | Validate configuration |
| GET | `/contracts/templates` | List templates |

### Gas Estimation

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/estimate-gas` | Estimate deployment cost |
| GET | `/gas-prices` | Current gas prices |

## Request/Response Format

### Standard Request

```javascript
const response = await fetch('https://api.heir.es/v1/contracts/generate', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    framework: 'islamic',
    chain: 'ethereum',
    beneficiaries: [
      { name: 'Wife', share: 1250 },
      { name: 'Son', share: 4375 },
      { name: 'Daughter', share: 2187 }
    ],
    deadManSwitch: {
      interval: 45,
      gracePeriod: 14
    }
  })
});
```

### Standard Response

```json
{
  "success": true,
  "data": {
    "contractCode": "// SPDX-License-Identifier: MIT...",
    "abi": [...],
    "bytecode": "0x...",
    "estimatedGas": 2500000,
    "warnings": []
  },
  "meta": {
    "requestId": "req_abc123",
    "timestamp": "2024-01-15T10:30:00Z",
    "version": "1.0.0"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Beneficiary shares must total 10000 basis points",
    "details": {
      "field": "beneficiaries",
      "received": 7812,
      "expected": 10000
    }
  },
  "meta": {
    "requestId": "req_def456",
    "timestamp": "2024-01-15T10:31:00Z"
  }
}
```

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Invalid or missing API key |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Invalid request parameters |
| `RATE_LIMITED` | 429 | Too many requests |
| `SERVER_ERROR` | 500 | Internal server error |
| `CHAIN_ERROR` | 502 | Blockchain RPC error |

## Pagination

List endpoints support pagination:

```http
GET /api/jurisdictions?page=2&limit=20
```

### Response

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 20,
    "total": 195,
    "pages": 10,
    "hasNext": true,
    "hasPrev": true
  }
}
```

## Filtering & Sorting

### Filtering

```http
GET /api/jurisdictions?region=europe&forcedHeirship=true
```

### Sorting

```http
GET /api/jurisdictions?sort=name&order=asc
```

## Webhooks (Enterprise)

Enterprise users can configure webhooks for events:

```json
{
  "webhookUrl": "https://your-app.com/heir-webhook",
  "events": [
    "contract.deployed",
    "switch.triggered",
    "distribution.complete"
  ],
  "secret": "whsec_..."
}
```

### Webhook Payload

```json
{
  "event": "contract.deployed",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "contractAddress": "0x...",
    "chain": "ethereum",
    "txHash": "0x..."
  },
  "signature": "sha256=..."
}
```

## SDK Libraries

### JavaScript/TypeScript

```bash
npm install @heir/sdk
```

```typescript
import { HeirClient } from '@heir/sdk';

const heir = new HeirClient({
  apiKey: process.env.HEIR_API_KEY,
  environment: 'production'
});

const contract = await heir.contracts.generate({
  framework: 'common_law',
  chain: 'polygon',
  beneficiaries: [...]
});
```

### Python

```bash
pip install heir-sdk
```

```python
from heir import HeirClient

heir = HeirClient(api_key=os.environ['HEIR_API_KEY'])

contract = heir.contracts.generate(
    framework='islamic',
    chain='ethereum',
    beneficiaries=[...]
)
```

## Best Practices

### 1. Secure API Keys

```javascript
// ✅ Good: Environment variable
const apiKey = process.env.HEIR_API_KEY;

// ❌ Bad: Hardcoded
const apiKey = 'heir_live_abc123...';
```

### 2. Handle Errors Gracefully

```javascript
try {
  const result = await heir.contracts.generate(config);
} catch (error) {
  if (error.code === 'VALIDATION_ERROR') {
    // Show user-friendly message
    displayError(error.message);
  } else if (error.code === 'RATE_LIMITED') {
    // Retry after delay
    await retryWithBackoff();
  } else {
    // Log and alert
    logger.error(error);
    alertOps(error);
  }
}
```

### 3. Use Idempotency Keys

```http
POST /api/contracts/deploy
Idempotency-Key: unique-request-id-123
```

### 4. Cache Jurisdiction Data

```javascript
// Jurisdiction data changes infrequently
const jurisdictions = await cache.getOrSet(
  'jurisdictions',
  () => heir.jurisdictions.list(),
  { ttl: 86400 } // 24 hours
);
```

## Support

- **Documentation:** [docs.heir.es](https://docs.heir.es)
- **Status Page:** [status.heir.es](https://status.heir.es)
- **Email:** api-support@heir.es
- **Discord:** [discord.gg/heir](https://discord.gg/heir)

## Changelog

### v1.2.0 (2024-01)
- Added Solana contract generation
- New `/gas-prices` endpoint
- Improved rate limit headers

### v1.1.0 (2023-10)
- Added webhook support
- Bulk jurisdiction queries
- SDK v2 release

### v1.0.0 (2023-06)
- Initial release
- Core endpoints
- EVM support
