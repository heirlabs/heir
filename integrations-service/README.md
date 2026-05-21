# HEIR Integrations Service

Standalone microservice for the HEIR Plugin Marketplace and Integration Connectors.

## Overview

This service handles:
- **Plugin Marketplace**: Browse, install, and manage integration plugins
- **OAuth Flows**: Securely connect to external providers
- **Token Management**: Encrypted storage and automatic refresh
- **Sync Operations**: Background data synchronization via BullMQ
- **Provider Connectors**: Salesforce, Wealthbox, Redtail, Plaid, and more

## Architecture

```
integrations-service/
├── src/
│   ├── server.js           # Express entry point
│   ├── config/             # Environment configuration
│   ├── middleware/         # Auth, audit, logging
│   ├── models/             # Mongoose schemas
│   ├── routes/             # API endpoints
│   ├── services/           # Connector implementations
│   ├── workers/            # BullMQ job processors
│   └── types/              # Plugin manifest schema
├── package.json
└── railway.toml
```

## Setup

### Prerequisites

- Node.js 18+
- MongoDB (shared with main HEIR service)
- Redis (for job queue)

### Environment Variables

```bash
# Required
MONGODB_URI=mongodb+srv://...
JWT_SECRET=same-secret-as-main-service
OAUTH_ENCRYPTION_KEY=32-char-secret-for-token-encryption

# Optional
PORT=3002
NODE_ENV=development
REDIS_URL=redis://localhost:6379
LOG_LEVEL=info

# Service URLs
SERVICE_URL=http://localhost:3002
MAIN_SERVICE_URL=http://localhost:3001

# CORS
CORS_ORIGINS=http://localhost:5173,https://heir.es

# Provider Credentials
SALESFORCE_CLIENT_ID=
SALESFORCE_CLIENT_SECRET=
WEALTHBOX_CLIENT_ID=
WEALTHBOX_CLIENT_SECRET=
REDTAIL_API_KEY=
PLAID_CLIENT_ID=
PLAID_SECRET=
PLAID_ENV=sandbox
```

### Installation

```bash
cd integrations-service
npm install
```

### Development

```bash
npm run dev
```

### Production

```bash
npm start
```

## API Endpoints

### Plugin Marketplace

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/plugins` | List marketplace plugins |
| GET | `/api/plugins/categories` | Get categories with counts |
| GET | `/api/plugins/featured` | Get featured plugins |
| GET | `/api/plugins/:slug` | Get plugin details |
| POST | `/api/plugins/:slug/install` | Install plugin (auth required) |
| POST | `/api/plugins/:slug/uninstall` | Uninstall plugin (auth required) |
| GET | `/api/plugins/user/installed` | Get user's installed plugins |
| GET | `/api/plugins/user/connections/:id` | Get connection details |

### Integration Connectors

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations/:provider/oauth/start` | Start OAuth flow |
| GET | `/api/integrations/:provider/oauth/callback` | OAuth callback |
| POST | `/api/integrations/:provider/disconnect` | Disconnect integration |
| GET | `/api/integrations/:provider/status` | Get connection status |
| POST | `/api/integrations/:provider/sync` | Trigger sync |
| GET | `/api/integrations/:provider/sync/history` | Get sync history |

## Railway Deployment

1. Create new service in Railway linked to `integrations-service/` folder
2. Add Redis add-on
3. Set environment variables:
   - Copy `MONGODB_URI` and `JWT_SECRET` from main service
   - Set `OAUTH_ENCRYPTION_KEY`
   - Set `SERVICE_URL` to the Railway service URL
   - Set `MAIN_SERVICE_URL` to main HEIR service URL
   - Add provider credentials as needed
4. Configure custom domain (e.g., `integrations.heir.es`)
5. Update frontend `VITE_INTEGRATIONS_URL` to point to this service

## Seeding Plugins

To populate the marketplace with initial plugins:

```bash
npm run seed
```

## Authentication

This service validates JWTs issued by the main HEIR service. Both services must share the same `JWT_SECRET`.

Tokens can be passed via:
- Cookie: `token`
- Header: `Authorization: Bearer <token>`
- Header: `X-Auth-Token: <token>`

## Security

- OAuth tokens are encrypted at rest using AES-256-GCM
- The `OAUTH_ENCRYPTION_KEY` must be kept secure
- Never expose refresh tokens to the frontend
- All integration actions are audit logged
