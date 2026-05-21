# Credential rotation checklist (pre–public release)

**Status:** Manual execution required before publishing `heirlabs/heir-open`.

These credentials appeared in `server/.env.railway` (git history, commits through `320967b8`). Rotate in each provider console, then update Railway env vars for:

- `heir-dev` — `547771d2-fd6b-4240-a52d-29772547e1b5`
- `heir-preprod` — `4ada5aca-bf9f-41c2-a23e-26f2e4893f15`
- `heir-prod` — `ec952114-4734-4821-9ff1-46a53539ddd4`
- `heir-eliza` — `12520d57-4a06-4912-a3da-8151d2d124f5`
- `heir-verifier-prod` — `bb0bd1b4-b31f-4694-97c9-548f14a7c732`

## Provider checklist

| Provider | Variables / assets | Action |
|----------|-------------------|--------|
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Roll keys in Dashboard → Developers → API keys; update webhook signing secret |
| MongoDB Atlas | `MONGODB_URI` (user `defai` on `heir.zlmbkyb.mongodb.net`) | Reset password or delete user; update connection string in Railway |
| Apple Sign-In | `APPLE_*` + EC private key | Revoke key in Apple Developer; create new key |
| Brevo | `BREVO_API_KEY` | Regenerate API key |
| Pinata | `PINATA_API_KEY`, `PINATA_API_SECRET`, `PINATA_JWT` | Revoke and create new keys |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Rotate auth token |
| Telegram | `TELEGRAM_BOT_TOKEN` | Revoke via @BotFather; issue new token |
| Venice AI | `VENICE_API_KEY` | Regenerate |
| Helius | `VITE_HELIUS_*`, `REACT_APP_HELIUS_*` | Regenerate API keys |
| Solana | `SOLANA_DEPLOYER_PRIVATE_KEY` | Move funds; retire key; use new deployer |
| Google OAuth | `GOOGLE_CLIENT_SECRET` | Reset in Google Cloud Console |
| X / Twitter | `X_*` tokens | Regenerate in developer portal |
| ElevenLabs | `ELEVENLABS_API_KEY` | Regenerate |
| Kling AI | `KLING_*` | Regenerate |
| Jira | `JIRA_API_KEY` | Revoke token |
| Etherscan | `ETHERSCAN_API_KEY` | Regenerate |
| App secrets | `JWT_SECRET`, `CSRF_SECRET`, `LOGTO_WEBHOOK_SECRET`, `TELEGRAM_WEBHOOK_SECRET`, `COMPILER_SERVICE_SECRET`, `VERIFIER_WEBHOOK_SECRET`, `MIDNIGHT_STORAGE_PASSWORD` | `openssl rand -hex 32` (or provider UI); update all services |
| WalletConnect / Reown | `VITE_PROJECT_ID` | Optional: new public project for OSS release |

## Verification

- [ ] All items above rotated
- [ ] Railway variables updated for dev, preprod, prod, eliza, verifier
- [ ] Production smoke test on preprod after rotation
- [ ] No clone of `heirlabs/web` still uses old values in local `.env` / `railway-env/`
- [ ] User in `server/db/notifications.json.bak` notified / PIN invalidated (wallet `0x96706EB471F875a9a41442f358d3B34ba02F868b`)

## Post-rotation

Proceed with `chore/open-source-snapshot` → `git archive` → `heirlabs/heir-open` only after this checklist is signed off.
