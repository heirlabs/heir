# Contributing to HEIR.ES

Thank you for contributing to the open-source HEIR inheritance platform.

## Getting started

1. Fork and clone the repository
2. `cp .env.example .env` and configure local values
3. `npm install` && `cd server && npm install`
4. `npm run dev` (frontend) and `cd server && npm run dev` (API)

## Pull requests

1. Create a feature branch from `main`
2. Keep commits focused (one logical change per commit)
3. Ensure CI passes:
   ```bash
   npm run lint
   npm test
   npm run build
   cd server && npm run test:ci
   ```
4. Open a PR with a clear description and test steps

## Commit messages

```
feat(wizard): add beneficiary validation hint
fix(server): handle missing template params
docs: clarify Solana deploy steps
```

Do **not** add AI-generated footers or co-author attribution for bots.

## Code of conduct

See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately to **security@heir.es** — see [SECURITY.md](SECURITY.md).
