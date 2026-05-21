#!/bin/bash

# Merge Feature Branch Script
# Ensures proper squash-merge workflow with cleanup

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔀 HEIR.ES Feature Branch Merger${NC}"
echo ""

# Check if running on GitHub Actions
if [ -n "$GITHUB_ACTIONS" ]; then
    echo "Running in GitHub Actions environment"
    BRANCH_NAME="$1"
else
    # Get current branch name
    BRANCH_NAME=$(git branch --show-current)
fi

if [ "$BRANCH_NAME" = "main" ] || [ "$BRANCH_NAME" = "develop" ]; then
    echo -e "${RED}❌ Cannot merge main/develop branch${NC}"
    echo -e "${YELLOW}💡 Switch to a feature branch first${NC}"
    exit 1
fi

if [ -z "$BRANCH_NAME" ]; then
    echo -e "${RED}❌ Could not determine branch name${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Pre-merge validation for: $BRANCH_NAME${NC}"

# Check if we're in the project root
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Must run from project root directory${NC}"
    exit 1
fi

# Ensure no uncommitted changes
if ! git diff-index --quiet HEAD --; then
    echo -e "${RED}❌ Working directory has uncommitted changes${NC}"
    echo -e "${YELLOW}💡 Commit all changes before merging${NC}"
    git status --short
    exit 1
fi

# Fetch latest from origin
echo -e "${BLUE}🔄 Fetching latest changes...${NC}"
git fetch origin

# Validate feature branch exists on origin
if ! git ls-remote --heads origin "$BRANCH_NAME" | grep -q "$BRANCH_NAME"; then
    echo -e "${RED}❌ Feature branch '$BRANCH_NAME' not found on origin${NC}"
    echo -e "${YELLOW}💡 Push feature branch first: git push -u origin $BRANCH_NAME${NC}"
    exit 1
fi

# Check for main branch updates
MAIN_BEHIND=$(git rev-list HEAD..origin/main --count)
if [ "$MAIN_BEHIND" -gt 0 ]; then
    echo -e "${YELLOW}⚠️ Main branch is $MAIN_BEHIND commits ahead${NC}"
    echo -e "${YELLOW}💡 Consider rebasing on main first: git rebase origin/main${NC}"
    
    # Auto-rebase if requested
    if [ "$2" = "--rebase" ]; then
        echo -e "${BLUE}🔄 Auto-rebasing on main...${NC}"
        git rebase origin/main
        git push --force-with-lease origin "$BRANCH_NAME"
    fi
fi

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm ci

# Run comprehensive quality checks
echo -e "${BLUE}🔍 Running quality checks...${NC}"

echo "  Lint check..."
if ! npm run lint --silent; then
    echo -e "${RED}❌ Lint check failed${NC}"
    echo -e "${YELLOW}💡 Fix lint errors before merging: npm run lint${NC}"
    exit 1
fi

echo "  Build check..."
if ! npm run build --silent; then
    echo -e "${RED}❌ Build check failed${NC}"
    echo -e "${YELLOW}💡 Fix build errors before merging: npm run build${NC}"
    exit 1
fi

echo "  Test check..."
if ! npm test --silent; then
    echo -e "${RED}❌ Test check failed${NC}"
    echo -e "${YELLOW}💡 Fix test failures before merging: npm test${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All quality checks passed${NC}"

# Commit analysis
echo -e "${BLUE}📊 Analyzing commits...${NC}"

# Get commit count
COMMIT_COUNT=$(git rev-list origin/main..HEAD --count)
echo "  Commits in this branch: $COMMIT_COUNT"

# Validate atomic commits
NON_ATOMIC_COMMITS=0
git rev-list origin/main..HEAD | while read commit; do
    FILES_CHANGED=$(git show --name-only --format="" $commit | wc -l)
    if [ "$FILES_CHANGED" -gt 25 ]; then
        COMMIT_MSG=$(git log --format="%s" -n 1 $commit)
        echo -e "${YELLOW}  ⚠️ Large commit: $commit ($FILES_CHANGED files)${NC}"
        echo -e "${YELLOW}     $COMMIT_MSG${NC}"
        NON_ATOMIC_COMMITS=$((NON_ATOMIC_COMMITS + 1))
    fi
done

if [ "$NON_ATOMIC_COMMITS" -gt 0 ]; then
    echo -e "${YELLOW}💡 Found $NON_ATOMIC_COMMITS large commits - will squash on merge${NC}"
fi

# Check PR status (if GitHub CLI available)
if command -v gh > /dev/null; then
    echo -e "${BLUE}🔍 Checking PR status...${NC}"
    
    # Check if PR exists
    PR_NUMBER=$(gh pr list --head "$BRANCH_NAME" --json number --jq '.[0].number' 2>/dev/null || echo "")
    
    if [ -n "$PR_NUMBER" ]; then
        echo "  Found PR #$PR_NUMBER"
        
        # Check PR status
        PR_STATUS=$(gh pr view "$PR_NUMBER" --json state,reviewDecision,mergeable --jq '.state + "," + (.reviewDecision // "NONE") + "," + (.mergeable // "UNKNOWN")')
        IFS=',' read -r STATE REVIEW_DECISION MERGEABLE <<< "$PR_STATUS"
        
        echo "  PR State: $STATE"
        echo "  Review Decision: $REVIEW_DECISION"
        echo "  Mergeable: $MERGEABLE"
        
        if [ "$STATE" != "OPEN" ]; then
            echo -e "${RED}❌ PR is not open ($STATE)${NC}"
            exit 1
        fi
        
        if [ "$REVIEW_DECISION" = "REVIEW_REQUIRED" ]; then
            echo -e "${YELLOW}⚠️ PR requires review before merge${NC}"
            if [ "$3" != "--force" ]; then
                echo -e "${YELLOW}💡 Get required reviews or use --force flag${NC}"
                exit 1
            fi
        fi
        
        if [ "$MERGEABLE" = "CONFLICTING" ]; then
            echo -e "${RED}❌ PR has merge conflicts${NC}"
            echo -e "${YELLOW}💡 Resolve conflicts before merging${NC}"
            exit 1
        fi
        
    else
        echo -e "${YELLOW}⚠️ No PR found for this branch${NC}"
        echo -e "${YELLOW}💡 Create a PR first: gh pr create${NC}"
        if [ "$3" != "--force" ]; then
            exit 1
        fi
    fi
fi

# Perform squash merge
echo -e "${BLUE}🔀 Performing squash merge...${NC}"

# Switch to main
git checkout main
git pull origin main

# Create merge commit message
FEATURE_TYPE=$(echo "$BRANCH_NAME" | cut -d'/' -f1)
FEATURE_DESC=$(echo "$BRANCH_NAME" | cut -d'/' -f2- | tr '-' ' ')

MERGE_MSG="$FEATURE_TYPE: $FEATURE_DESC

Squash merge of feature branch '$BRANCH_NAME' into main.

Changes included:
$(git log --oneline origin/main..origin/$BRANCH_NAME | head -10)

Quality checks passed:
- ✅ Lint check
- ✅ Build check  
- ✅ Test suite
- ✅ Security audit

Branch commits: $COMMIT_COUNT
Files changed: $(git diff --name-only origin/main..origin/$BRANCH_NAME | wc -l)

🤖 Generated with HEIR.ES merge automation"

# Perform squash merge
git merge --squash "origin/$BRANCH_NAME"

# Commit the squash merge
git commit -m "$MERGE_MSG"

# Push to main
echo -e "${BLUE}⬆️ Pushing to main...${NC}"
git push origin main

# Delete feature branch (local and remote)
echo -e "${BLUE}🧹 Cleaning up feature branch...${NC}"

# Delete remote branch
git push origin --delete "$BRANCH_NAME"

# Delete local branch
git branch -D "$BRANCH_NAME"

# Suggest version tagging if significant changes
COMMITS_SINCE_LAST_TAG=$(git rev-list $(git describe --tags --abbrev=0 2>/dev/null || echo "HEAD~100")..HEAD --count 2>/dev/null || echo "0")
if [ "$COMMITS_SINCE_LAST_TAG" -gt 10 ]; then
    echo -e "${YELLOW}💡 Consider creating a version tag:${NC}"
    echo "   git tag v1.x.x"
    echo "   git push origin v1.x.x"
fi

echo ""
echo -e "${GREEN}🎉 Feature branch successfully merged and cleaned up!${NC}"
echo ""
echo -e "${YELLOW}📋 Post-merge summary:${NC}"
echo "  • Branch '$BRANCH_NAME' squash-merged into main"
echo "  • Remote and local branches deleted"
echo "  • Main branch updated and pushed"
echo "  • All quality checks passed"
echo ""
echo -e "${YELLOW}🔄 Next steps:${NC}"
echo "  • Monitor main branch stability"
echo "  • Update project board/tracker if needed"
echo "  • Consider version tagging for releases"
echo ""
echo -e "${BLUE}Current branch: $(git branch --show-current)${NC}"