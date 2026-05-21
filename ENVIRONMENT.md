# Environment Variables Documentation

This document describes all environment variables used by the HEIR.ES application.

## Server Configuration

### Basic Server Settings
- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Node environment (development, production, test)
- `MONGODB_URI` - MongoDB connection string
- `MONGODB_TEST_URI` - MongoDB test database URI (for tests)

### Authentication & Security
- `JWT_SECRET` - Secret key for JWT token signing
- `CSRF_SECRET` - Secret key for CSRF token generation
- `SESSION_SECRET` - Secret key for session management
- `CORS_ORIGIN` - Allowed CORS origins (comma-separated)

## MyHeir/Memoir Service Configuration

### ElizaOS Integration
- `ELIZA_SERVER_URL` - Base URL for ElizaOS server
- `ELIZA_SERVER_URL_MYHEIR` - Dedicated ElizaOS URL for MyHeir (overrides ELIZA_SERVER_URL)
- `ELIZA_SERVER_AUTH_TOKEN` - Authentication token for ElizaOS
- `ELIZA_SERVER_AUTH_TOKEN_MYHEIR` - Dedicated auth token for MyHeir (overrides ELIZA_SERVER_AUTH_TOKEN)

### ElizaOS Request Timeouts (New - Added for reliability)
- `ELIZA_REQUEST_TIMEOUT_MS` - Request timeout in milliseconds (default: 10000)
- `ELIZA_JOB_TIMEOUT_MS` - Job completion timeout in milliseconds (default: 20000)

### IPFS/Media Storage (Pinata)
- `PINATA_API_KEY` - Pinata API key for IPFS uploads
- `PINATA_SECRET_API_KEY` - Pinata secret key for IPFS uploads

### MyHeir Avatar Service  
- `MYHEIR_AVATAR_LIKENESS_MODE` - Avatar generation mode (stylized, realistic)

## Payment Processing
- `STRIPE_SECRET_KEY` - Stripe secret key for payment processing
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook endpoint secret

## External API Keys
- `INFURA_API_KEY` - Infura API key for Ethereum/Polygon
- `ALCHEMY_API_KEY` - Alchemy API key for blockchain data
- `HELIUS_API_KEY` - Helius API key for Solana data

## Frontend Environment Variables (Vite)

These are loaded by the Vite build process and must be prefixed with `VITE_`:

### API Configuration
- `VITE_API_URL` - Backend API base URL (default: http://localhost:3001)

### Blockchain Integration
- `VITE_WALLET_CONNECT_PROJECT_ID` - WalletConnect project ID
- `VITE_INFURA_API_KEY` - Infura API key (frontend usage)
- `VITE_ALCHEMY_API_KEY` - Alchemy API key (frontend usage)

### Payment Processing
- `VITE_STRIPE_PUBLIC_KEY` - Stripe publishable key

## Configuration Examples

### Development (.env)
```bash
# Server
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/heir_dev

# MyHeir Service
ELIZA_SERVER_URL_MYHEIR=http://localhost:3000
ELIZA_SERVER_AUTH_TOKEN_MYHEIR=your_eliza_token
ELIZA_REQUEST_TIMEOUT_MS=15000
ELIZA_JOB_TIMEOUT_MS=30000

# IPFS
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_API_KEY=your_pinata_secret

# Frontend
VITE_API_URL=http://localhost:3001
VITE_WALLET_CONNECT_PROJECT_ID=your_wc_project_id
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

### Production Environment
```bash
# Server  
PORT=3001
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/heir_prod

# MyHeir Service (with shorter timeouts for production)
ELIZA_SERVER_URL_MYHEIR=https://eliza.heir.es
ELIZA_REQUEST_TIMEOUT_MS=8000
ELIZA_JOB_TIMEOUT_MS=15000

# IPFS (Required for media uploads)
PINATA_API_KEY=your_production_pinata_key
PINATA_SECRET_API_KEY=your_production_pinata_secret

# Frontend
VITE_API_URL=https://api.heir.es
VITE_STRIPE_PUBLIC_KEY=pk_live_...
```

## Service Dependencies

### Required for Full Functionality
1. **MongoDB** - Database for user data, journals, questionnaires
2. **Pinata IPFS** - Media storage (photos, audio, video)
3. **ElizaOS Server** - AI agent functionality
4. **Stripe** - Payment processing

### Graceful Degradation
The application is designed to work with missing services:

- **Missing ElizaOS**: Chat operates in demo mode
- **Missing Pinata**: Media uploads show clear error messages
- **Missing Stripe**: Payment features are disabled
- **Missing MongoDB**: Application will not start

## Troubleshooting

### Common Issues

1. **Journal entries hanging**: 
   - Check `ELIZA_SERVER_URL_MYHEIR` is accessible
   - Verify `ELIZA_REQUEST_TIMEOUT_MS` is appropriate for your network
   - Ensure ElizaOS server is running and responsive

2. **Media uploads failing with 503 error**:
   - Verify `PINATA_API_KEY` and `PINATA_SECRET_API_KEY` are set
   - Test Pinata credentials with their API directly
   - Check Pinata account quota/limits

3. **Frontend can't reach API**:
   - Ensure `VITE_API_URL` matches your server URL
   - Verify CORS settings allow frontend origin
   - Check server is running on expected port

### Health Check Endpoints
- `GET /api/health` - Basic server health
- `GET /api/health/services` - External service status
- `GET /api/memoir/agent/status` - MyHeir service health

## Security Considerations

1. **Never commit secrets** to version control
2. **Use different keys** for development and production
3. **Rotate keys regularly** in production
4. **Monitor API key usage** to detect anomalies
5. **Use environment-specific MongoDB databases**

## New Features in This Release

### Enhanced Timeout Handling
- Added configurable timeouts for ElizaOS requests
- Prevents hanging operations when external services are slow
- Graceful degradation when services are unavailable

### Improved Error Messaging
- IPFS errors now provide clear admin guidance
- Development vs production error detail levels
- Better logging for debugging service issues