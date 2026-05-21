# Logto Environment Variables

Copy these to your `.env.logto` file and fill in the values.

## Logto Infrastructure

```bash
# Database password for Logto's PostgreSQL
LOGTO_DB_PASSWORD=your_secure_password_here

# Logto endpoints (production values)
LOGTO_ENDPOINT=https://auth.heir.es
LOGTO_ADMIN_ENDPOINT=https://auth-admin.heir.es
```

## Logto Application IDs

These are created in the Logto Admin Console after setup.

```bash
# Main web application (SPA)
LOGTO_APP_ID_WEB=
LOGTO_APP_SECRET_WEB=

# Mobile application (Native)
LOGTO_APP_ID_MOBILE=

# Waitlist application (SPA)
LOGTO_APP_ID_WAITLIST=
LOGTO_APP_SECRET_WAITLIST=

# Government portal application (SPA)
LOGTO_APP_ID_GOV=
LOGTO_APP_SECRET_GOV=
```

## Logto Management API

For user migration scripts.

```bash
LOGTO_MANAGEMENT_API_RESOURCE=https://auth.heir.es/api
LOGTO_MANAGEMENT_API_APP_ID=
LOGTO_MANAGEMENT_API_APP_SECRET=
```

## Feature Flags - Auth Provider Selection

```bash
# Master switch for Logto (false = use legacy auth only)
LOGTO_ENABLED=false

# Auth provider: 'legacy' | 'logto' | 'dual'
# - legacy: Only use existing magic link / Apple ID auth
# - logto: Only use Logto auth (NOT RECOMMENDED until fully tested)
# - dual: Accept both token types (RECOMMENDED during migration)
AUTH_PROVIDER=legacy

# Percentage of users to route to Logto (0-100)
# Only applies when AUTH_PROVIDER=dual
LOGTO_ROLLOUT_PERCENTAGE=0

# Comma-separated list of emails that always use Logto (for beta testing)
LOGTO_BETA_EMAILS=dev@heir.es,test@heir.es
```

## Frontend Environment Variables

Add these to `.env.development` or `.env.production` with `VITE_` prefix:

```bash
VITE_LOGTO_ENDPOINT=https://auth.heir.es
VITE_LOGTO_APP_ID=your_web_app_id
VITE_LOGTO_ENABLED=false
VITE_AUTH_PROVIDER=legacy
VITE_LOGTO_ROLLOUT_PERCENTAGE=0
VITE_LOGTO_BETA_EMAILS=dev@heir.es,test@heir.es
```

## Social Connector IDs

Auto-generated when you configure connectors in Logto Admin Console.

```bash
LOGTO_CONNECTOR_GOOGLE=
LOGTO_CONNECTOR_APPLE=
LOGTO_CONNECTOR_TWITTER=
```
