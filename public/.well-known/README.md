# `.well-known` static discovery (Vercel)

## OAuth / OIDC

- `oauth-protected-resource` — RFC 9728 metadata for `https://api.heir.es/`
- `oauth-authorization-server` — RFC 8414 AS metadata (includes `registration_endpoint` for DCR)
- `openid-configuration` — OIDC discovery mirror (includes `registration_endpoint`)

Dynamic client registration is implemented on the API server: `POST https://api.heir.es/oauth/register` (see `server/routes/oauthRegister.js`). It requires Logto M2M credentials (`LOGTO_MANAGEMENT_API_*` in `server/.env.example`).

## Web Bot Auth (JWKS directory)

File: `http-message-signatures-directory` — JSON Web Key Set for [Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/) discovery.

### Generate / rotate keys

From the repo root:

```bash
node scripts/generate-web-bot-auth-key.mjs
```

- Writes **private** key to `secrets/web-bot-auth-private.pem` (gitignored; never deploy or commit).
- Updates **`http-message-signatures-directory`** — commit this file to the repo.

### Signing responses and outbound requests

The static JWKS satisfies discovery scanners. **Signing** the directory HTTP response (per IETF drafts) and attaching `Signature-Agent` / `Signature-Input` / `Signature` on outbound bot traffic is not implemented in this repo yet; add Edge middleware or an API route if you need full verification with Cloudflare or third parties.
