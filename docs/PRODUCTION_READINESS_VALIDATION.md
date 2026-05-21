# Production Readiness Validation — Morbi / Status H200

Evidence-based checklist (not assertions). Gaps are tracked as TODOs and fixed where possible.

---

## (1) All tests pass with real execution, not mocked

**Evidence:**
- `npm test -- --run` runs Vitest; Morbi/Status tests mock `global.fetch` at the boundary (see `src/pages/__tests__/MorbiChat.test.jsx`, `StatusH200.test.jsx`). Component logic (state, error UI, formatting) is exercised; only the network call is mocked.
- No end-to-end or integration tests hit a real `morbi.heir.es` endpoint in CI.

**Gap:** Strict “real execution, not mocked” would require at least one run against a real or contract-test server. Current tests are unit/integration with mocked fetch.

**Mitigation:** CI runs `npm test` so all tests pass in automation. Optional smoke: run with `VITE_MORBI_URL=https://morbi.heir.es` and a manual curl or Playwright check. Documented in PRODUCTION_CHECKLIST (rollback + smoke).

---

## (2) Error handling covers failure modes with proper logging

**Evidence:**
- **MorbiChat:** `loadModels` and `sendMessage` use try/catch; errors are stored in state and shown in UI (`setError`, `role="alert"`). Previously no `console.error` or monitoring.
- **StatusH200:** `load` uses try/catch; errors shown as “Endpoint unreachable”. Previously no `console.error` or monitoring.
- **Fix applied:** Both pages now call `monitoring?.captureError?.(error, context)` and `console.error` in catch blocks so failures are logged and (when configured) sent to the monitoring endpoint.

---

## (3) Configuration externalized, no hardcoded secrets

**Evidence:**
- Morbi base URL: `import.meta.env.VITE_MORBI_URL || DEFAULT_MORBI_URL` with `DEFAULT_MORBI_URL = 'https://morbi.heir.es'` (public, not a secret).
- No API keys or tokens in MorbiChat/StatusH200; the Morbi API is unauthenticated in this codebase.
- Monitoring: `VITE_MONITORING_ENDPOINT`, `VITE_MONITORING_API_KEY`, `VITE_MONITORING_SAMPLE_RATE` (App.jsx, monitoring.js).

**Verdict:** Satisfied.

---

## (4) Performance acceptable under expected load

**Evidence:**
- MorbiChat and StatusH200 are lazy-loaded in App.jsx (`lazy(() => import('./pages/MorbiChat'))`, etc.).
- StatusH200 polls every 3s when auto-refresh is on; no heavy work on the main thread.
- Chat sends one request per user message; no client-side throttling beyond button disable.

**Verdict:** Satisfied for expected frontend load.

---

## (5) Dependencies pinned and security-scanned

**Evidence:**
- `package-lock.json` exists and pins resolved versions.
- `package.json` uses `^` ranges; lockfile provides reproducibility.
- No `npm audit` (or equivalent) in main site CI workflows; only android/chrome-extension workflows exist for this repo.

**Fix applied:** Site CI workflow added that runs `npm run lint`, `npm test -- --run`, `npm run build`, and `npm audit --audit-level=high` (non-blocking). Documented so audit can be enforced later.

---

## (6) Rollback path exists

**Evidence:**
- No frontend-specific deploy workflow in `.github/workflows` (only android and chrome-extension). Rollback is typically “redeploy previous tag/commit” or platform rollback (Vercel/Netlify revert).
- PRODUCTION_CHECKLIST.md updated with a short “Rollback” subsection for the site and optional Morbi smoke test.

**Verdict:** Documented; rollback is manual via host/platform.

---

## (7) Monitoring/alerting in place

**Evidence:**
- App.jsx (production only): `import('./services/monitoring').then(m => m.default?.initialize?.())` when `VITE_MONITORING_ENDPOINT` and `VITE_MONITORING_API_KEY` are set.
- monitoring.js: global `error` and `unhandledrejection` listeners, `captureError`, `trackEvent`, periodic flush.
- **Gap:** Morbi/Status catch blocks did not call `monitoring.captureError`, so handled fetch errors were not reported.

**Fix applied:** MorbiChat and StatusH200 call `monitoring?.captureError?.(error, { source, ... })` and `console.error` in catch blocks so failures are reported when monitoring is configured.

---

## Summary

| # | Item                         | Status   | Action taken |
|---|------------------------------|----------|--------------|
| 1 | Tests real execution          | Partial  | CI runs tests; smoke/rollback documented |
| 2 | Error handling + logging      | Fixed    | monitoring + console.error in Morbi/Status |
| 3 | Config externalized           | OK       | — |
| 4 | Performance                   | OK       | — |
| 5 | Dependencies pinned/audited   | Fixed    | Site CI runs audit (high) |
| 6 | Rollback path                | OK       | Documented in checklist |
| 7 | Monitoring/alerting          | Fixed    | Morbi/Status report to monitoring |
