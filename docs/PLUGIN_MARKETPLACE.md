# HEIR Plugin Marketplace

## Overview

The HEIR Plugin Marketplace enables integrations with external financial tools, CRMs, and services. It follows a **phased publishing model**: curated integrations first, with a path to third-party plugins.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         HEIR Web App                             │
├─────────────────────────────────────────────────────────────────┤
│  Marketplace UI   │   ElementHost   │   Settings UI             │
├───────────────────┴─────────────────┴───────────────────────────┤
│                         HEIR API                                 │
├─────────────────────────────────────────────────────────────────┤
│  Plugin Registry  │  Connector Runtime  │  Token Vault          │
├───────────────────┴─────────────────────┴───────────────────────┤
│                    Provider Adapters                             │
│  Salesforce │ Wealthbox │ Redtail │ Plaid │ Schwab │ ...       │
└─────────────────────────────────────────────────────────────────┘
```

## Phase 1: Curated Integrations (Current)

### Available Integrations

| Provider | Category | Status | Auth Type |
|----------|----------|--------|-----------|
| Salesforce | CRM | ✅ Active | OAuth 2.0 |
| Wealthbox | CRM | ✅ Active | OAuth 2.0 |
| Redtail | CRM | ✅ Active | API Key |
| Plaid | Banking | ✅ Active | Link Token |
| Charles Schwab | Brokerage | 🔄 Pending | OAuth 2.0 |
| eMoney | Financial Planning | 🔄 Pending | OAuth 2.0 |
| Addepar | Portfolio | 🔄 Pending | OAuth 2.0 |
| Black Diamond | Portfolio | 🔄 Pending | OAuth 2.0 |

### User Flow

1. **Browse Marketplace**: Users view available integrations at `/integrations/marketplace`
2. **Install Plugin**: One-click installation creates an `IntegrationConnection`
3. **Connect Account**: OAuth flow (or API key entry) to authenticate with provider
4. **Configure Sync**: Select entities to sync, enable auto-sync
5. **Sync Data**: Manual or scheduled sync pulls data from provider

### Backend Components

- **Models**: `Plugin`, `PluginVersion`, `IntegrationConnection`, `OAuthCredential`, `SyncRun`
- **Routes**: `/api/plugins/*` (registry), `/api/integrations/*` (runtime)
- **Services**: `ConnectorRegistry`, provider-specific adapters

---

## Phase 2: Operationalization

### Features

- [ ] Background sync scheduler (cron-based)
- [ ] Delta/incremental sync with cursor tracking
- [ ] Automatic token refresh with retry logic
- [ ] Webhook ingestion from providers
- [ ] Richer data mapping to HEIR entities
- [ ] Sync conflict resolution

### Monitoring

- Sync run metrics (duration, record counts, errors)
- Token refresh success/failure rates
- API call latency per provider
- Error categorization and alerting

---

## Phase 3: Third-Party Plugin Marketplace

### Overview

Enable external developers to build and publish plugins for the HEIR ecosystem.

### Submission Workflow

```
Developer → Submit → Auto-Validate → Manual Review → Sign → Publish
    ↓           ↓           ↓              ↓           ↓
 Build      Upload to   Element SDK    Security    Code Sign
 Plugin     Registry    Validator      Review      & Host
```

### Developer Experience

1. **SDK & CLI**
   - Use `@defai/element-sdk` patterns for manifest/types
   - CLI tool for scaffolding, validation, and publishing
   - Local development sandbox with mock HEIR APIs

2. **Submission**
   - Submit via Developer Portal (`/developers/plugins/submit`)
   - Upload plugin bundle (zip with manifest + code)
   - Provide documentation, screenshots, pricing info

3. **Automated Validation**
   - Manifest schema validation
   - Code security scanning (no eval, limited APIs)
   - Bundle size limits
   - Dependency audit
   - Permission scope verification

4. **Manual Review**
   - Security review for OAuth flows
   - Data handling compliance check
   - UX/UI quality review
   - Documentation completeness

5. **Signing & Hosting**
   - HEIR signs approved plugins
   - Plugin hosted on HEIR CDN with integrity hash
   - Version management and rollback capability

### Plugin Contract (Third-Party)

```javascript
// plugin-manifest.json
{
  "id": "my-crm-integration",
  "name": "My CRM",
  "version": "1.0.0",
  "description": "Connect My CRM to HEIR",
  "category": "crm",
  
  "vendor": {
    "name": "Developer Name",
    "url": "https://example.com",
    "email": "support@example.com"
  },
  
  "permissions": {
    "network": ["api.mycrm.com"],
    "storage": true,
    "heirApi": ["heir:contacts:write", "heir:user:read"]
  },
  
  "capabilities": ["contacts:read", "contacts:sync"],
  
  "connector": {
    "authType": "oauth2_authorization_code",
    "oauth": {
      "authorizationUrl": "https://mycrm.com/oauth/authorize",
      "tokenUrl": "https://mycrm.com/oauth/token",
      "scopes": ["read", "write"]
    }
  },
  
  "ui": {
    "entrypoint": "dist/index.js",
    "settingsComponent": "dist/settings.js"
  }
}
```

### Security Model

#### Sandboxing
- Third-party UI runs in sandboxed iframe
- Limited postMessage API for HEIR communication
- No direct DOM access to parent page
- CSP policies restrict network access to declared domains

#### Permission System
- Granular HEIR API scopes (read vs write)
- User approval required for each scope
- Revocable permissions
- Audit logging of all plugin actions

#### Code Signing
- All published plugins signed by HEIR
- Integrity hash verified on load
- Automatic updates with version pinning option

### Monetization (Future)

- Free plugins (community)
- Paid plugins (one-time or subscription)
- Revenue share model (70/30)
- Tiered pricing support

### Developer Portal Features

- Plugin analytics (installs, active users, errors)
- Version management and rollbacks
- User feedback and ratings
- Revenue dashboard (for paid plugins)
- Documentation hosting

---

## API Reference

### Plugin Registry

```
GET  /api/plugins                    # List marketplace plugins
GET  /api/plugins/categories         # Get categories with counts
GET  /api/plugins/featured           # Get featured plugins
GET  /api/plugins/:slug              # Get plugin details
POST /api/plugins/:slug/install      # Install plugin
POST /api/plugins/:slug/uninstall    # Uninstall plugin
GET  /api/plugins/user/installed     # Get user's installed plugins
GET  /api/plugins/user/connections/:id  # Get connection details
PATCH /api/plugins/user/connections/:id/config  # Update config
```

### Integration Runtime

```
GET  /api/integrations/:provider/oauth/start     # Start OAuth
GET  /api/integrations/:provider/oauth/callback  # OAuth callback
POST /api/integrations/:provider/disconnect      # Disconnect
GET  /api/integrations/:provider/status          # Get status
POST /api/integrations/:provider/sync            # Trigger sync
GET  /api/integrations/:provider/sync/history    # Sync history
GET  /api/integrations/:provider/sync/:runId     # Sync run details
GET  /api/integrations/:provider/data/:entity    # Fetch data
POST /api/integrations/:provider/webhook         # Provider webhooks
```

---

## Environment Variables

### Required for OAuth Providers

```bash
# Salesforce
SALESFORCE_CLIENT_ID=
SALESFORCE_CLIENT_SECRET=

# Wealthbox
WEALTHBOX_CLIENT_ID=
WEALTHBOX_CLIENT_SECRET=

# Redtail
REDTAIL_API_KEY=
REDTAIL_USER_KEY=

# Plaid
PLAID_CLIENT_ID=
PLAID_SECRET=
PLAID_ENV=sandbox  # or production

# Schwab (pending partner access)
SCHWAB_CLIENT_ID=
SCHWAB_CLIENT_SECRET=

# eMoney (pending partner access)
EMONEY_CLIENT_ID=
EMONEY_CLIENT_SECRET=

# Addepar (pending partner access)
ADDEPAR_CLIENT_ID=
ADDEPAR_CLIENT_SECRET=

# Black Diamond (pending partner access)
BLACKDIAMOND_CLIENT_ID=
BLACKDIAMOND_CLIENT_SECRET=

# Token encryption
OAUTH_ENCRYPTION_KEY=  # 32+ character secret for token encryption
```

---

## Seeding Plugins

To populate the marketplace with initial plugins:

```bash
cd server
node scripts/seed-plugins.js
```

---

## Future Considerations

1. **Rate Limiting**: Per-provider rate limits to respect API quotas
2. **Caching**: Cache frequently accessed data to reduce API calls
3. **Offline Support**: Queue sync operations when offline
4. **Multi-tenancy**: Organization-level plugin installations
5. **Custom Connectors**: Let users build simple integrations without code
