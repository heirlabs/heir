# Main Backend Environment Variables

Complete list of environment variables for the main backend server (`/server`).

## 🔴 CRITICAL (Hard-Fail in Production)

These **MUST** be set or the server will crash on startup:

| Variable | Description | Example |
|----------|-------------|---------|
| `JWT_SECRET` | Secret key for signing/verifying JWT tokens | `your-super-secret-jwt-key-32-chars-min` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://user:pass@cluster.mongodb.net/heirv3` |

## 🟠 REQUIRED (Core Functionality)

These are needed for essential features:

| Variable | Description | Example |
|----------|-------------|---------|
| `COMPILER_SERVICE_URL` | Internal URL to chain-compiler service | `http://chain-compiler.railway.internal:3002` |
| `COMPILER_SERVICE_SECRET` | Secret to authenticate with compiler service | `must-match-compiler-api-secret` |
| `CSRF_SECRET` | Secret for CSRF token generation | `your-csrf-secret-32-chars-min` |
| `SMTP_USER` | SMTP email username (Brevo/SendGrid) | `your-smtp-username` |
| `SMTP_PASS` or `EMAIL_PASSWORD` | SMTP email password | `your-smtp-password` |

## 🟡 RECOMMENDED (Important Features)

| Variable | Description | Example |
|----------|-------------|---------|
| `SMTP_HOST` | SMTP server hostname | `smtp-relay.brevo.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `CLIENT_URL` | Frontend URL for magic links | `https://www.heir.es` |
| `API_URL` | Backend API URL (for webhooks) | `https://api.heir.es` |
| `STRIPE_SECRET_KEY` | Stripe secret key for payments | `sk_live_...` |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | `pk_live_...` |
| `MONGODB_DB_NAME` | MongoDB database name | `heirv3` |

## 🔵 OPTIONAL (Feature-Specific)

### Solana/TON Compiler Integration
| Variable | Description | Example |
|----------|-------------|---------|
| `SOLANA_DEVNET_RPC` | Solana devnet RPC (fallback if compiler unavailable) | `https://api.devnet.solana.com` |
| `SOLANA_MAINNET_RPC` | Solana mainnet RPC | `https://api.mainnet-beta.solana.com` |
| `TON_CENTER_TESTNET` | TON testnet endpoint | `https://testnet.toncenter.com/api/v2/jsonRPC` |
| `TON_CENTER_MAINNET` | TON mainnet endpoint | `https://toncenter.com/api/v2/jsonRPC` |
| `TON_CENTER_API_KEY_TESTNET` | TonCenter API key (testnet) | `your-ton-api-key` |
| `TON_CENTER_API_KEY_MAINNET` | TonCenter API key (mainnet) | `your-ton-api-key` |

### EVM Gasless Deployment
| Variable | Description | Example |
|----------|-------------|---------|
| `RELAYER_PRIVATE_KEY` | EVM relayer wallet private key | `0x...` |
| `ETHEREUM_RPC_URL` | Ethereum mainnet RPC | `https://eth-mainnet.g.alchemy.com/v2/...` |
| `POLYGON_RPC_URL` | Polygon RPC | `https://polygon-rpc.com` |
| `BASE_RPC_URL` | Base RPC | `https://mainnet.base.org` |
| `SEPOLIA_RPC_URL` | Sepolia testnet RPC | `https://sepolia.infura.io/v3/...` |
| `MUMBAI_RPC_URL` | Mumbai testnet RPC | `https://rpc-mumbai.maticvigil.com` |
| `BASE_SEPOLIA_RPC_URL` | Base Sepolia testnet RPC | `https://sepolia.base.org` |
| `RPC_URL` | Fallback RPC URL | `https://eth-mainnet.g.alchemy.com/v2/...` |

### Telegram Integration
| Variable | Description | Example |
|----------|-------------|---------|
| `TELEGRAM_BOT_TOKEN` | Telegram bot token | `123456:ABC-DEF...` |
| `TELEGRAM_WEBHOOK_SECRET` | Secret for Telegram webhook verification | `your-telegram-webhook-secret` |

### WhatsApp Integration
| Variable | Description | Example |
|----------|-------------|---------|
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Business phone number ID | `123456789012345` |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp Business API access token | `your-whatsapp-token` |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Secret for WhatsApp webhook verification | `your-whatsapp-verify-token` |

### AI/Chat Features
| Variable | Description | Example |
|----------|-------------|---------|
| `VENICE_API_KEY` | Venice AI API key | `your-venice-api-key` |
| `VENICE_MODEL` | Venice AI model name | `llama-3.3-70b` |
| `VENICE_TEMPERATURE` | Venice AI temperature | `0.7` |
| `VENICE_MAX_TOKENS` | Venice AI max tokens | `1000` |
| `ELIZA_SERVICE_URL` | Eliza agent runtime base URL (used by `POST /api/chat` when configured) | `http://eliza-service.railway.internal:3000/api` |
| `ELIZA_API_KEY` | Optional bearer token for the Eliza agent runtime | `your-eliza-service-api-key` |

### Swarm Sales Automation
| Variable | Description | Example |
|----------|-------------|---------|
| `SALES_AUTOMATION_ENABLED` | Enable automated sales sequences (true/false) | `true` |
| `BREVO_INBOUND_WEBHOOK_SECRET` | Secret for verifying Brevo inbound email webhooks | `your-brevo-inbound-secret` |
| `BREVO_SWARM_SENDER_EMAIL` | Email address for swarm agent responses | `advisors@heir.es` |
| `BREVO_SWARM_SENDER_NAME` | Display name for swarm agent emails | `HEIR Advisor` |
| `BREVO_SWARM_RESPONSE_TEMPLATE_ID` | Brevo template ID for agent responses | `123` |
| `BREVO_SWARM_FOLLOWUP_TEMPLATE_ID` | Brevo template ID for follow-up emails | `124` |
| `BREVO_SWARM_PROPOSAL_TEMPLATE_ID` | Brevo template ID for proposal emails | `125` |
| `BREVO_REFERRAL_REMINDER_TEMPLATE_ID` | Brevo template ID for referral program reminders | `126` |
| `HEIR_API_BASE_URL` | Base URL for internal swarm API calls | `http://localhost:3001` |

### Midnight Privacy Layer (Preview Network)
| Variable | Description | Example |
|----------|-------------|---------|
| `MIDNIGHT_ENABLED` | Enable Midnight integration (true/false) | `true` |
| `MIDNIGHT_ADMIN_MNEMONIC` | 24-word mnemonic for bouncer service | `word1 word2 ... word24` |
| `MIDNIGHT_NETWORK_ID` | Network identifier (preview, testnet-02, mainnet) | `preview` |
| `MIDNIGHT_RPC_URL` | Midnight RPC WebSocket endpoint | `wss://rpc.preview.midnight.network` |
| `MIDNIGHT_INDEXER_URL` | Midnight Indexer GraphQL endpoint | `wss://indexer.preview.midnight.network/api/v3/graphql` |
| `MIDNIGHT_PROOF_SERVER_URL` | Local proof server URL | `http://localhost:6300` |
| `MIDNIGHT_STORAGE_PASSWORD` | Password for encrypted private state storage | `secure-storage-password` |

**Notes:**
- The Midnight bouncer service allows users to interact with Midnight Network without needing Lace wallet
- All Midnight operations are relayed through the backend using the admin mnemonic
- Requires proof server running locally: `docker run -p 6300:6300 midnightnetwork/proof-server:6.1.0-alpha.6 -- midnight-proof-server --network preview`
- SDK v3.0.0 uses encrypted storage requiring `MIDNIGHT_STORAGE_PASSWORD`
- Token model: NIGHT (primary token) + DUST (transaction fees)

### Legal Document Signing
| Variable | Description | Example |
|----------|-------------|---------|
| `OPENSIGN_API_KEY` | OpenSign API key | `your-opensign-key` |
| `OPENSIGN_WEBHOOK_SECRET` | OpenSign webhook secret | `your-opensign-webhook-secret` |
| `STORE_SIGNED_DOCS` | Store signed documents (true/false) | `true` |

### Oracle/Signing
| Variable | Description | Example |
|----------|-------------|---------|
| `ORACLE_PRIVATE_KEY` | Oracle signing private key | `0x...` |

### Admin/Governance
| Variable | Description | Example |
|----------|-------------|---------|
| `ADMIN_EMAIL` | Admin email for security endpoints | `admin@heir.es` |
| `GOV_APPROVED_EMAILS` | Comma-separated approved emails for gov routes | `gov1@example.com,gov2@example.com` |

### Data Room
| Variable | Description | Example |
|----------|-------------|---------|
| `DATAROOM_PW` | Password for data room access | `secure-password` |

### Relayer Webhooks
| Variable | Description | Example |
|----------|-------------|---------|
| `RELAYER_WEBHOOK_SECRET` | Secret for relayer webhook verification | `your-relayer-secret` |

### Development/Testing
| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` or `development` |
| `PORT` | Server port (Railway auto-sets) | `3001` |
| `LOG_LEVEL` | Logging level | `ERROR`, `WARN`, `INFO`, `DEBUG` |
| `USE_MOCK` | Use mock AI responses (true/false) | `false` |

## Railway Auto-Set Variables

Railway automatically sets these (don't set manually):

- `PORT` - Railway assigns this
- `RAILWAY_ENVIRONMENT` - Railway environment name
- `RAILWAY_PROJECT_ID` - Your project ID
- `RAILWAY_SERVICE_ID` - Your service ID

## Quick Setup Checklist

**Minimum for production:**
- ✅ `JWT_SECRET`
- ✅ `MONGODB_URI`
- ✅ `CSRF_SECRET`
- ✅ `SMTP_USER` + `SMTP_PASS`
- ✅ `COMPILER_SERVICE_URL` + `COMPILER_SERVICE_SECRET`
- ✅ `CLIENT_URL`
- ✅ `STRIPE_SECRET_KEY` + `STRIPE_PUBLISHABLE_KEY` (if using payments)

**For full functionality:**
- Add all variables from REQUIRED section
- Add variables for features you use (Telegram, WhatsApp, etc.)

## Security Notes

1. **Never commit secrets** - Use Railway's Variables tab
2. **Rotate secrets regularly** - Especially `JWT_SECRET` and `CSRF_SECRET`
3. **Use different secrets per environment** - Dev/staging/production should have different values
4. **Keep compiler service secret matching** - `COMPILER_SERVICE_SECRET` must match compiler service's `API_SECRET`

