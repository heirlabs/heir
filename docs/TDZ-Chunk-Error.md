# TDZ Chunk Error - Blank Screen

## Summary
The site loads, then fails with:

```
Uncaught ReferenceError: Cannot access 'e' before initialization
    at chunk-D4TbA0wY.js:1:52442
```

Result: black screen after initial load.

## Context
- Rollback target: `de19e59` (known good)
- Regression introduced at: `62727ac`
- Symptom persists even after reverting chunking changes

## Observations
- The error is a Temporal Dead Zone (TDZ) access in a bundled chunk.
- The failing chunk is `chunk-D4TbA0wY.js` at byte offset ~52442.
- The chunk appears to include i18n/http-backend logic and/or global polyfill usage.

## What Was Tried
1. Reverted aggressive manual chunking in `vite.config.js` to static vendor chunks.
2. Built successfully after revert, but runtime TDZ error persists.

## Likely Cause
Circular dependency between chunks causes a variable (compiled as `e`) to be accessed before its declaration executes. The circularity may be between:
- i18n/http backend, and
- a global polyfill or shared vendor chunk.

## Next Steps
1. Produce a build with sourcemaps enabled to trace the exact module at `chunk-D4TbA0wY.js:1:52442`.
2. Inspect the dependency chain for circular imports:
   - i18n initialization (`src/i18n.js`)
   - any polyfill or global injection (e.g., `vite-plugin-node-polyfills`)
3. Force i18n-related modules into a dedicated chunk and ensure it loads after globals.
4. As a fallback, temporarily disable i18n initialization to confirm the source.

## Notes
This issue is runtime-only; build completes successfully.
PWA caching may cause stale chunks. Recommend hard refresh or cache clear when testing.

