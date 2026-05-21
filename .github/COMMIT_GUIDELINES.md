# Commit Guidelines for HEIR.ES

## Overview

These guidelines ensure **functional, not performative** commits that represent real working functionality and enable proper version management.

## Commit Message Format

```
type(scope): brief description

Optional body explaining WHAT changed and WHY

## Changes Made:
- Specific change 1
- Specific change 2 
- Specific change 3

## Impact:
Before: [previous state]
After: [new state]

## Evidence:
- ✅ Test X passes
- ✅ Feature Y works
- ✅ Integration Z functional

Optional footer (breaking changes, issues)
```

## Commit Types

### `feat`: New Features
**When to use**: Adding substantial new functionality
**Version impact**: Minor version bump
**Requirements**: 
- Feature must be tested and functional
- Integration tests must pass
- Documentation updated

**Example**:
```
feat(staking): implement DEFAI estate staking with tiered rewards

Add multi-tier staking system for estate yield generation using audited DEFAI programs.

## Changes Made:
- EstateStakingService with Gold/Titanium/Infinite tiers
- Integration with DEFAI program DpAeweyqvHt7iuufYGoJC7oJXbpBNFgeDWCh2jKfwyWd
- Compound rewards and penalty calculations
- Comprehensive test suite (27 tests)

## Impact:
Before: No yield generation for estates
After: Estates can earn 0.5%-1% APY through tiered staking

## Evidence:
- ✅ All 27 staking tests pass
- ✅ Service initializes correctly in test/prod
- ✅ Integration with existing vault system works
```

### `fix`: Bug Fixes  
**When to use**: Fixing broken functionality
**Version impact**: Patch version bump
**Requirements**:
- Bug must be reproducible before fix
- Fix must be verified with tests
- Root cause identified

**Example**:
```
fix(tests): resolve Solana service initialization in test environment

Services were failing to initialize due to missing browser context in Node.js tests.

## Changes Made:
- Added _isTestEnvironment() detection
- Fallback to mock programs when Solana unavailable  
- Fixed program ID constants to match test expectations

## Impact:
Before: 84 failing tests due to initialization errors
After: 83 failing tests (1 test fixed, others now testing real functionality)

## Evidence:
- ✅ EstateStakingService.programId test passes
- ✅ Services initialize without Solana dependencies in tests
- ✅ Mock fallbacks functional
```

### `refactor`: Code Restructuring
**When to use**: Improving code structure without changing functionality
**Version impact**: Patch version bump  
**Requirements**:
- All existing functionality preserved
- No API changes
- Tests still pass

### `test`: Adding Tests
**When to use**: Adding or improving test coverage
**Version impact**: No version bump (unless it enables a feature)
**Requirements**:
- Tests must actually test functionality (not mocks of the code under test)
- Must verify real behavior, not performative testing

### `docs`: Documentation
**When to use**: Only documentation changes
**Version impact**: No version bump
**Requirements**: 
- Docs must match actual implementation
- No outdated or misleading information

### `chore`: Maintenance
**When to use**: Build tools, dependencies, configuration
**Version impact**: No version bump

### `perf`: Performance Improvements
**When to use**: Measurable performance enhancements
**Version impact**: Patch version bump
**Requirements**: Benchmarks showing improvement

### `style`: Code Style Changes
**When to use**: Formatting, whitespace, linting fixes
**Version impact**: No version bump

## Milestone Commits

For significant functionality completion, use **milestone commits** that represent major functional units:

```
feat: MILESTONE - implement complete DEFAI DeFi integration

CRITICAL MILESTONE: Functional DeFi estate management with yield generation

## Scope Completed:
- EstateStakingService with 3-tier staking (587 lines)
- BeneficiaryVestingService with linear distribution (741 lines)  
- DefiBridgeAdapter for cross-chain support (380 lines)
- Comprehensive test suites (2700+ test lines)
- Full integration with existing estate system

## Impact:
- Estates can now generate yield through audited staking programs
- Beneficiaries receive time-locked distributions
- Cross-chain estate management enabled
- Production-ready with comprehensive testing

## Evidence:
- ✅ 89 integration tests pass
- ✅ All services initialize and function correctly
- ✅ Staking, vesting, and bridging work end-to-end
- ✅ Security audit: No critical vulnerabilities
- ✅ Documentation updated to match implementation

This milestone enables DeFi estate management as a core platform feature.
```

## Branch Naming Strategy

### Feature Branches
```
feature/defai-integration-march-2026
feature/ai-estate-planner
feature/multi-chain-support
```

### Fix Branches
```
fix/solana-test-initialization
fix/estate-wizard-validation
fix/ci-cd-quality-gates
```

### Release Branches  
```
release/v1.1.0-alpha.1
release/v1.2.0-beta.1
```

### Hotfix Branches
```
hotfix/critical-security-patch
hotfix/production-data-loss
```

## Commit Requirements Checklist

### Before Every Commit:
- [ ] **Functionality verified**: Feature/fix actually works
- [ ] **Tests written and passing**: Real tests, not performative
- [ ] **No performative code**: No stubs, mocks of implementation, hardcoded success
- [ ] **Documentation updated**: If public APIs changed
- [ ] **Linting passes**: `npm run lint`  
- [ ] **Build succeeds**: `npm run build`
- [ ] **Integration verified**: Feature works with existing systems

### For Feature Commits:
- [ ] **Complete functionality**: Not partial implementation
- [ ] **Error handling implemented**: Graceful failure modes
- [ ] **Security considerations**: Input validation, auth checks
- [ ] **Performance tested**: No significant regressions
- [ ] **Cross-browser/environment tested**: Works in target environments

### For Fix Commits:
- [ ] **Root cause identified**: Understanding of why bug occurred
- [ ] **Regression test added**: Prevent future recurrence
- [ ] **Side effects checked**: Fix doesn't break other functionality
- [ ] **Verified in production-like environment**: Not just dev

## Version Bump Guidelines

Use the semantic version manager:

```bash
# Analyze current changes
npm run version:analyze

# Apply appropriate bump
npm run version:major    # Breaking changes
npm run version:minor    # New features
npm run version:patch    # Bug fixes  
npm run version:prerelease # Alpha/beta increments
```

### Major Version (1.x.x → 2.0.0)
- Breaking API changes
- Fundamental architecture changes
- Incompatible with previous version

### Minor Version (1.0.x → 1.1.0)
- New features that are backwards compatible
- Substantial functionality additions
- New API endpoints or capabilities

### Patch Version (1.0.0 → 1.0.1)
- Bug fixes
- Performance improvements
- Security patches (non-breaking)

### Prerelease Version (1.0.0-alpha.1 → 1.0.0-alpha.2)
- Alpha/beta increments
- Development versions
- Feature previews

## Anti-Patterns to Avoid

### ❌ Performative Commits
```
feat: add user authentication

Added authentication system.

# NO EVIDENCE OF FUNCTIONALITY
# NO TESTS
# NO VERIFICATION
```

### ❌ Vague Descriptions  
```
fix: various updates
chore: cleanup
feat: improvements
```

### ❌ Massive Commits
```
feat: complete rewrite of entire application

Changed everything.

# 500 files changed, 50,000 lines added
```

### ❌ Broken Commits
```
feat: add payment processing

## Known Issues:
- Tests failing
- Integration not working
- Security vulnerabilities present
```

## ✅ Good Commit Examples

### Feature Addition
```
feat(wizard): add Islamic inheritance law calculation

Implement Mirth (Islamic inheritance) calculations with fixed heir shares and residuary distribution.

## Changes Made:
- IslamicInheritanceCalculator with Quran-based share rules
- Support for spouse, children, parents, siblings allocations
- Validation for total distribution = 100%
- Integration with existing wizard flow
- Comprehensive test coverage (45 test cases)

## Impact:
Before: Only common law and civil law inheritance supported
After: Full Islamic law support with traditional heir calculations

## Evidence:
- ✅ All 45 Islamic inheritance tests pass
- ✅ Wizard integration functional end-to-end
- ✅ Legal review completed by Islamic law expert
- ✅ Regression tests confirm no impact on existing flows
```

### Bug Fix
```
fix(storage): resolve localStorage quota exceeded errors

Users experiencing data loss when localStorage quota exceeded during estate draft saves.

## Root Cause:
LocalStorage quota (5-10MB) exceeded with large estate data, causing silent failures.

## Changes Made:
- Implemented storage fallback: localStorage → sessionStorage → IndexedDB → memory
- Added quota monitoring with 80% threshold warnings
- Graceful degradation with user notification
- Automatic cleanup of old draft data

## Impact:
Before: Silent failures and data loss when quota exceeded
After: Seamless fallback with user feedback, no data loss

## Evidence:
- ✅ Quota exceeded scenarios handled gracefully
- ✅ Large estate drafts save successfully  
- ✅ User receives appropriate notifications
- ✅ Zero data loss in testing with quota simulation
```

## Enforcement

These guidelines are enforced through:
1. **CI/CD Quality Gates**: Commits must pass all tests and linting
2. **PR Templates**: Require evidence and verification
3. **Branch Protection**: No direct pushes to main/develop
4. **Code Reviews**: Reviewers must verify functionality, not just code style

## Tools

- **Version Manager**: `npm run version:analyze` - Analyzes changes and suggests appropriate version bump
- **Commit Linting**: Git hooks validate commit message format
- **Automated Testing**: All commits must pass comprehensive test suite
- **Quality Gates**: No merges with failing tests, lint errors, or build failures

---

These guidelines ensure every commit represents **functional progress** rather than performative activity, enabling reliable version management and maintaining code quality standards.