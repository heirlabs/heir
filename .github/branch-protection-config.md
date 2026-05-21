# GitHub Branch Protection Configuration

This document outlines the required branch protection rules for the `main` and `develop` branches to enforce quality gates and prevent performative code from being merged.

## Required Branch Protection Settings

### Main Branch Protection Rules

**Repository Settings → Branches → Add Rule for `main`:**

1. **Require a pull request before merging** ✅
   - Require approvals: `1`
   - Dismiss stale PR approvals when new commits are pushed ✅
   - Require review from code owners ✅

2. **Require status checks to pass before merging** ✅
   - Require branches to be up to date before merging ✅
   - **Required status checks:**
     - `ci / Lint, Test, Build (STRICT)` ✅
     - `quality-gates / Quality Gates` ✅
     - `validate-commits / Validate Commit Quality` ✅

3. **Require conversation resolution before merging** ✅

4. **Require signed commits** ✅

5. **Require linear history** ✅
   - This prevents merge commits and enforces clean git history

6. **Do not allow bypassing the above settings** ✅
   - Include administrators ✅
   - Allow force pushes ❌
   - Allow deletions ❌

### Develop Branch Protection Rules

**Repository Settings → Branches → Add Rule for `develop`:**

1. **Require a pull request before merging** ✅
   - Require approvals: `1`
   - Dismiss stale PR approvals when new commits are pushed ✅

2. **Require status checks to pass before merging** ✅
   - Require branches to be up to date before merging ✅
   - **Required status checks:**
     - `ci / Lint, Test, Build (STRICT)` ✅
     - `quality-gates / Quality Gates` ✅
     - `validate-commits / Validate Commit Quality` ✅

3. **Require conversation resolution before merging** ✅

4. **Require linear history** ✅

5. **Do not allow bypassing the above settings** ✅
   - Include administrators ✅
   - Allow force pushes ❌
   - Allow deletions ❌

## Quality Gate Enforcement

### What Gets Blocked:

1. **Failing Tests**: If any test fails, merge is blocked
2. **Lint Errors**: Code style violations block merge
3. **Type Errors**: TypeScript compilation errors block merge
4. **Build Failures**: If code doesn't compile, merge is blocked
5. **Security Vulnerabilities**: High/critical npm audit issues block merge

### Emergency Override Process:

In exceptional circumstances, administrators can:

1. Create a hotfix branch from main
2. Apply minimal fix
3. Use admin privileges to override protection (with explicit justification)
4. Immediately create follow-up PR to fix quality issues

**Note**: Emergency overrides must be documented and addressed within 24 hours.

## Implementation Steps:

1. Go to Repository Settings → Branches
2. Click "Add rule" 
3. Enter branch name pattern: `main`
4. Configure all settings above for main branch
5. Repeat for `develop` branch
6. Test by creating a PR with intentionally failing tests
7. Verify that merge is blocked until tests pass

## Verification:

After implementing these rules:

1. The current branch with 84 failing tests CANNOT be merged
2. All future PRs must pass ALL quality gates
3. No performative code can enter the main branch
4. CI pipeline failures will prevent any merges

This configuration transforms the development workflow from performative to functional, ensuring only tested, working code reaches production.