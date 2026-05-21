# Cutover after publishing `heirlabs/heir-open`

## Private repo (`heirlabs/web`)

On `develop`, add to the top of `README.md`:

```markdown
> **Public open source:** https://github.com/heirlabs/heir-open  
> This private repo is the historical monorepo; new OSS contributions go to `heir-open`.
```

Update `CLAUDE.md` / `AGENTS.md` on `develop` to reference the public repo for external contributors.

## GitHub settings (`heirlabs/heir-open`)

- [ ] Branch protection on `main` (require PR, no force-push)
- [ ] Enable Dependabot alerts
- [ ] Enable secret scanning (automatic for public repos)
- [ ] Add repository description and topics: `inheritance`, `smart-contracts`, `estate-planning`

## Monitoring (7 days)

- Watch Security → Secret scanning alerts
- Watch Dependabot PRs
- Re-run `gitleaks detect --source . --no-git` after any hotfix

## Optional launch

- Blog post / changelog on heir.es
- Hacker News / social (after credential rotation sign-off)
