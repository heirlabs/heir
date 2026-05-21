# Scripts Documentation

## Deploys are merge-triggered in service repos — not by `railway up`

HEIR uses Garry Tan's `gstack` Claude Code skill pack. Every deploy is
**merge-triggered** in the appropriate service repo (`heirlabs/heir-front`,
`heirlabs/heir-back`, `heirlabs/heir-mcp`, `heirlabs/heir-verifier`,
`heirlabs/heir-integrations`, `heirlabs/heir-eliza`). The gstack skill
opens and merges the PR; the merge fires the service's Railway/Vercel
auto-deploy webhook. Do **not** run `railway up`, `vercel --prod`, or
`gh workflow run deploy-*.yml` manually — those are reserved for incident
rollback when `gh pr revert` is insufficient.

| Environment | Skill | Promotion (in service repo) |
| --- | --- | --- |
| dev | `heir-deploy-dev` | merge `feat/* → develop` |
| preprod | `heir-deploy-preprod` | merge `develop → preprod` |
| prod | `heir-deploy-prod` | merge `preprod → main` |

Background:
- `GSTACK.md` — install + skill list + override rules
- `docs/gstack/ENVIRONMENTS.md` — per-service Railway config map and
  promotion gates
- `docs/gstack/LIFECYCLE.md` — office-hours → ship → retro flow
- `docs/gstack/SECURITY.md` — `/guard`, `/freeze`/`/unfreeze`, canary
  token, weekly attempt-log audit
- `ROLLBACK.md` — the only place where `scripts/emergency-rollback.sh`
  is invoked; always wrap it in `/freeze` … `/unfreeze` … `/retro`.
- `.cursor/rules/65-web-deprecation-service-repos.mdc` — the
  service-repo-first policy that this deploy model encodes.

## Upload Logo to IPFS

The email template uses an IPFS-hosted logo for reliability and permanence. 

### Current IPFS Hash
- **Hash**: `QmZ4tDuvesekSs4qM5ZBKpXiZGun7S2CYtEZRB3DYXkjGx`
- **URL**: `https://ipfs.io/ipfs/QmZ4tDuvesekSs4qM5ZBKpXiZGun7S2CYtEZRB3DYXkjGx`

### To Upload a New Logo

1. **Option 1: Using Pinata (Recommended)**
   ```bash
   # Add to .env file:
   PINATA_API_KEY=your_api_key
   PINATA_SECRET_API_KEY=your_secret_key
   
   # Run the upload script:
   node scripts/upload_logo_to_pinata.js
   ```

2. **Option 2: Using Web Interface**
   - Go to [Pinata](https://pinata.cloud) or [NFT.Storage](https://nft.storage)
   - Upload the file manually
   - Copy the IPFS hash

3. **Option 3: Using IPFS Desktop**
   - Install IPFS Desktop
   - Add the file
   - Pin it to ensure persistence

### Update Email Template
After uploading, update the logo URL in `/server/routes/auth.js`:
```html
<img src="https://ipfs.io/ipfs/YOUR_NEW_HASH_HERE" alt="Heir Logo" width="60" height="60" />
```

### Gateway Options
You can use any of these gateways:
- `https://ipfs.io/ipfs/{hash}`
- `https://gateway.pinata.cloud/ipfs/{hash}`
- `https://cloudflare-ipfs.com/ipfs/{hash}`
- `https://nftstorage.link/ipfs/{hash}`

Choose based on reliability and speed in your region.
