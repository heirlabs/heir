# Logto Setup Guide

This guide walks through setting up Logto for HEIR.ES authentication.

## Prerequisites

- Docker and Docker Compose installed
- Access to DNS for `auth.heir.es` domain
- Existing OAuth credentials (Google, Apple, X)

## Step 1: Deploy Logto Infrastructure

### Development (Local)

```bash
cd /path/to/heir/site
docker compose -f docker-compose.logto.yml up -d
```

Access:
- Logto App: http://localhost:3001
- Admin Console: http://localhost:3002

### Production

1. Update `docker-compose.logto.yml` environment variables:
   ```yaml
   environment:
     - LOGTO_DB_PASSWORD=<secure-password>
     - ENDPOINT=https://auth.heir.es
     - ADMIN_ENDPOINT=https://auth-admin.heir.es
   ```

2. Configure reverse proxy (Caddy/Nginx) for SSL termination

3. Deploy:
   ```bash
   docker compose -f docker-compose.logto.yml up -d
   ```

## Step 2: Initial Logto Configuration

1. Open Admin Console (http://localhost:3002 or https://auth-admin.heir.es)

2. Complete the setup wizard:
   - Create admin account
   - Set up initial configuration

## Step 3: Create Applications

Create the following applications in Admin Console → Applications:

### 1. HEIR Web (SPA)
- Type: Single Page Application
- Redirect URIs:
  - `https://heir.es/callback`
  - `http://localhost:5173/callback` (dev)
- Post Sign-out Redirect URIs:
  - `https://heir.es`
  - `http://localhost:5173`
- CORS allowed origins:
  - `https://heir.es`
  - `http://localhost:5173`

### 2. HEIR Mobile (Native)
- Type: Native Application
- Redirect URIs:
  - `heires://callback`
- Post Sign-out Redirect URIs:
  - `heires://`

### 3. Waitlist (SPA)
- Type: Single Page Application
- Redirect URIs:
  - `https://heir.es/early/callback`

### 4. Government Portal (SPA)
- Type: Single Page Application
- Redirect URIs:
  - `https://heir.es/gov/callback`

### 5. Management API (M2M)
- Type: Machine-to-Machine
- API Resource: Default Management API
- Scopes: all

## Step 4: Configure Social Connectors

Navigate to Admin Console → Connectors → Social Connectors.

### Google
1. Click "Add social connector" → Google
2. Enter:
   - Client ID: `<your GOOGLE_CLIENT_ID>`
   - Client Secret: `<your GOOGLE_CLIENT_SECRET>`
3. Save

### Apple
1. Click "Add social connector" → Apple
2. Enter:
   - Client ID: `<your APPLE_CLIENT_ID>`
   - Upload private key file
3. Save

### X (Twitter)
1. Click "Add social connector" → Twitter
2. Enter:
   - Client ID: `<your X_CLIENT_ID>`
   - Client Secret: `<your X_CLIENT_SECRET>`
3. Save

## Step 5: Configure Sign-In Experience

Navigate to Admin Console → Sign-in Experience.

### Branding
1. Upload HEIR logo
2. Set colors:
   - Primary color: `#CFB53B` (gold)
   - Background color: `#0A0A0A` (dark)
3. Disable "Powered by Logto" footer

### Sign-in Methods
1. Enable:
   - Email (passwordless)
   - Google
   - Apple
   - Twitter
2. Disable password (we use magic link)

### Email Templates
Configure verification code email template to match HEIR branding.

## Step 6: Update Environment Variables

### Backend (.env)

```bash
# Logto Configuration
LOGTO_ENDPOINT=https://auth.heir.es
LOGTO_APP_ID_WEB=<from step 3>
LOGTO_APP_ID_MOBILE=<from step 3>
LOGTO_MANAGEMENT_API_APP_ID=<from step 3>
LOGTO_MANAGEMENT_API_APP_SECRET=<from step 3>

# Feature Flags - Keep disabled until ready
LOGTO_ENABLED=false
AUTH_PROVIDER=legacy
LOGTO_ROLLOUT_PERCENTAGE=0
LOGTO_BETA_EMAILS=dev@heir.es
```

### Frontend (.env.production)

```bash
VITE_LOGTO_ENDPOINT=https://auth.heir.es
VITE_LOGTO_APP_ID=<web app id>
VITE_LOGTO_ENABLED=false
VITE_AUTH_PROVIDER=legacy
VITE_LOGTO_ROLLOUT_PERCENTAGE=0
VITE_LOGTO_BETA_EMAILS=dev@heir.es
```

## Step 7: Install Dependencies

```bash
# Backend
cd server
npm install jose

# Frontend
cd ..
npm install @logto/react
```

## Step 8: User Migration (Optional)

After Logto is configured, migrate existing users:

```bash
# Preview migration
node scripts/migrate-users-to-logto.js --dry-run

# Execute migration
node scripts/migrate-users-to-logto.js
```

This links existing MongoDB users to Logto by creating corresponding Logto accounts.

## Step 9: Testing

### Enable for Beta Testers

1. Set environment variable:
   ```bash
   LOGTO_ENABLED=true
   AUTH_PROVIDER=dual
   LOGTO_BETA_EMAILS=your-test-email@example.com
   ```

2. Restart the server

3. Test sign-in with the beta email

### Verify Legacy Auth Still Works

1. Sign in with a non-beta email
2. Verify magic link flow works
3. Verify Apple ID sign-in works

## Step 10: Gradual Rollout

Once testing is complete, gradually increase rollout:

```bash
# 5% rollout
LOGTO_ROLLOUT_PERCENTAGE=5

# 25% rollout
LOGTO_ROLLOUT_PERCENTAGE=25

# 50% rollout
LOGTO_ROLLOUT_PERCENTAGE=50

# 100% rollout
LOGTO_ROLLOUT_PERCENTAGE=100
```

Monitor error rates and user feedback at each stage.

## Step 11: Deprecate Legacy Auth

After 100% rollout is stable:

1. Set `AUTH_PROVIDER=logto`
2. Remove legacy auth routes
3. Clean up legacy code

## Troubleshooting

### "Invalid token" errors
- Check that `LOGTO_ENDPOINT` matches the token issuer
- Verify `LOGTO_APP_ID` is correct

### Social sign-in not working
- Verify connector is enabled in Logto Admin
- Check callback URLs are correct

### User not found after Logto auth
- Run user migration script to link existing users
- Check that email matches between systems

## Rollback

If issues occur, instant rollback:

```bash
LOGTO_ENABLED=false
# Restart server
```

All users will immediately use legacy auth again.
