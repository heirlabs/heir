# Open-source release process

This directory documents how `heirlabs/web` (private) becomes `heirlabs/heir-open` (public).

## Branches

| Repo | Branch | Purpose |
|------|--------|---------|
| `heirlabs/web` | `chore/open-source-snapshot` | Scrubbed tree; never merge to `main` |
| `heirlabs/heir-open` | `main` | Single-commit public snapshot |

## Before publishing

1. Complete [CREDENTIAL_ROTATION_CHECKLIST.md](./CREDENTIAL_ROTATION_CHECKLIST.md)
2. Review `git diff develop..chore/open-source-snapshot`
3. Run verification on the snapshot directory (see plan Phase 3)

## Create snapshot

```bash
git checkout chore/open-source-snapshot
rm -rf /tmp/heir-open-snapshot && mkdir /tmp/heir-open-snapshot
git archive --format=tar HEAD | tar -x -C /tmp/heir-open-snapshot
cd /tmp/heir-open-snapshot
git init -b main
git add .
git commit -m "Initial public release v1.0.0"
gh repo create heirlabs/heir-open --public --source=. --remote=origin
git push -u origin main
```

## Eliza

Agent runtime code is **not** in the public snapshot. Integrate via
[heirlabs/heir-eliza](https://github.com/heirlabs/heir-eliza) separately.
