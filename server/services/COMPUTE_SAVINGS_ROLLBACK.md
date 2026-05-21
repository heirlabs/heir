# Compute Savings Plan — Rollback & Operational Notes

## Schema changes introduced by this feature

### New collections (additive, no existing-data risk)
- `computesavingsplans` (model: `ComputeSavingsPlan`)
- `computesavingsledgerentries` (model: `ComputeSavingsLedgerEntry`)
- `computesavingsapprovals` (model: `ComputeSavingsApproval`)

### Modified collection
- `auditlogs` — `resource` field changed from `String` to `{ type: String, id: String }` embedded sub-doc, AND a new TTL index on `createdAt` (default 365 days).

  **Pre-existing data assumption:** the previous schema cast `resource` to `String`, so any caller passing `{ type, id }` had its writes rejected by Mongoose with `Cast to string failed`. Net effect: **no existing rows have a populated `resource` field** because every write that tried to populate it failed. New writes will populate the sub-doc correctly.

  **If any rows do exist with `resource: "<string>"`,** they will read back as `resource.type === undefined` and `resource.id === undefined`. They are not corrupted, just untyped — older queries that filtered by `resource: "user"` will return nothing on a re-read.

## Rollback procedure

### Code rollback (git revert)
1. `git revert` the feature commit(s).
2. Restart the server. The new collections will simply be inert; nothing reads them anymore.
3. **Do not drop the new collections** — they may contain real money records (vault contributions). Leave them in place; they can be archived or migrated if the feature is permanently abandoned.

### AuditLog schema rollback
The `resource` field change is forwards- and backwards-compatible at the document level. To roll back:
1. Reverting the model file is enough; Mongoose will treat any `resource: { type, id }` documents written under v2 as `resource: "[object Object]"` cast failures (the old broken behavior).
2. **Better option:** keep the v2 schema even if the feature is removed. The fix is independently correct and unblocks audit logging across the entire codebase (`integrations.js`, `plugins.js`, etc).

### TTL index removal
If `AUDIT_LOG_RETENTION_DAYS=0`, no TTL index is built. Existing TTL indexes can be dropped manually:
```
db.auditlogs.dropIndex("createdAt_1")
```

## Required environment variables for production

### Required (server will start without these but feature won't work)
- `EVM_RPC_URL_<NETWORK>` for each chain you intend to support (e.g. `EVM_RPC_URL_BASE_SEPOLIA`). Without a configured RPC, plan creation on that network is rejected with HTTP 503 + code `NETWORK_RPC_UNCONFIGURED`.

### Optional with safe defaults
- `SHROUD_API_KEY` — required for inference and CU reservation; without it, `/shroud/*` endpoints return 503.
- `SHROUD_WEBHOOK_SECRET` — required for webhook ingestion; otherwise webhook returns 503 unless `ALLOW_UNSIGNED_SHROUD_WEBHOOK=true` is also set.
- `SHROUD_USD_PER_CU` (default `0.02`).
- `SHROUD_CU_PER_1K_TOKENS` (default `1.0`).
- `SHROUD_USAGE_PATH` — optional; reconciler best-effort partner usage snapshot.
- `SHROUD_PURCHASE_WEBHOOK` — optional; partner billing notification.
- `COMPUTE_SAVINGS_DISCLOSURES_VERSION` (default `csp-2026-01`).
- `ENABLE_COMPUTE_SAVINGS_RECONCILER` (default `true`; set `false` to disable).
- `AUDIT_LOG_RETENTION_DAYS` (default `365`; `0` disables).
- `ALLOW_UNSIGNED_SHROUD_WEBHOOK` (default `false` = fail-closed).

## Feature flag (kill switch)
Setting `ENABLE_COMPUTE_SAVINGS_RECONCILER=false` immediately stops the background reconciliation loop without code changes. Routes remain serving but no automatic reconciliation occurs.

For a full kill switch, comment out the `app.use('/api/compute-savings', computeSavingsRoutes)` line in `server/server.js` and redeploy. Existing data is untouched; UI calls 404.

## Data migration considerations

- **First deploy after the AuditLog schema change**: existing servers with the old in-memory schema will continue to fail audit writes. Once a single instance picks up the new model, audit writes start succeeding. There is no data-rewrite required.
- **Forward compatibility**: `AuditLog.log()` accepts BOTH `{entityType, entityId}` (legacy) and `{resource: {type, id}}` (new) shapes, so older callers continue to work.
- **TTL index buildout**: on a large existing AuditLog collection, building the TTL index uses background indexing; no service downtime, but iops will spike for the duration.

## Known operational caveats

1. Shroud's OpenAI-compatible API does NOT accept client idempotency keys today. If our DB save fails after Shroud has charged CU, we have a partial-failure window. Mitigate by configuring `SHROUD_USAGE_PATH` so the reconciler can detect drift via partner usage snapshots.
2. Vault provider cache is rebuilt on RPC URL change but not pre-warmed; the first request after a URL rotation pays a small connection cost.
3. The `EstateLink` collection is not touched by this feature; existing references continue to work independently.
4. Compute savings plan ledger entries grow unbounded by design (audit trail of money movement); consider per-plan archival policy after maturity/closure.
