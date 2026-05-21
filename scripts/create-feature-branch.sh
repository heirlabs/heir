#!/bin/bash

# Create Feature Branch Script
# Ensures proper feature branch creation from latest main with validation

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 HEIR.ES Feature Branch Creator${NC}"
echo ""

# Check if branch name provided
if [ $# -eq 0 ]; then
    echo -e "${RED}❌ Error: Branch name required${NC}"
    echo ""
    echo -e "${YELLOW}Usage:${NC}"
    echo "  ./scripts/create-feature-branch.sh <branch-name>"
    echo ""
    echo -e "${YELLOW}Examples:${NC}"
    echo "  ./scripts/create-feature-branch.sh feat/user-dashboard"
    echo "  ./scripts/create-feature-branch.sh fix/login-timeout"
    echo "  ./scripts/create-feature-branch.sh chore/update-dependencies"
    echo ""
    exit 1
fi

BRANCH_NAME="$1"

# Validate branch name format
if ! echo "$BRANCH_NAME" | grep -qE '^(feat|fix|chore|docs|style|refactor|perf|test|ci|build)/[a-z0-9-]+$'; then
    echo -e "${RED}❌ Invalid branch name format${NC}"
    echo ""
    echo -e "${YELLOW}Required format:${NC}"
    echo "  type/description-with-hyphens"
    echo ""
    echo -e "${YELLOW}Valid types:${NC}"
    echo "  feat, fix, chore, docs, style, refactor, perf, test, ci, build"
    echo ""
    echo -e "${YELLOW}Examples:${NC}"
    echo "  feat/user-profile-page"
    echo "  fix/api-timeout-handling"
    echo "  chore/update-eslint-config"
    echo ""
    exit 1
fi

# Check if branch already exists
if git show-ref --verify --quiet refs/heads/"$BRANCH_NAME"; then
    echo -e "${RED}❌ Branch '$BRANCH_NAME' already exists locally${NC}"
    exit 1
fi

if git ls-remote --heads origin "$BRANCH_NAME" | grep -q "$BRANCH_NAME"; then
    echo -e "${RED}❌ Branch '$BRANCH_NAME' already exists on origin${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Pre-flight checks...${NC}"

# Ensure we're in the project root
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Must run from project root directory${NC}"
    exit 1
fi

# Ensure git repo is clean
if ! git diff-index --quiet HEAD --; then
    echo -e "${RED}❌ Working directory has uncommitted changes${NC}"
    echo -e "${YELLOW}💡 Commit or stash changes before creating feature branch${NC}"
    git status --short
    exit 1
fi

# Fetch latest from origin
echo -e "${BLUE}🔄 Fetching latest changes from origin...${NC}"
git fetch origin

# Switch to main branch
echo -e "${BLUE}🔀 Switching to main branch...${NC}"
git checkout main

# Pull latest main
echo -e "${BLUE}⬇️ Pulling latest main...${NC}"
git pull origin main

# Verify main branch is stable
echo -e "${BLUE}🔍 Verifying main branch stability...${NC}"

# Check if we can run basic commands
if ! npm --version > /dev/null 2>&1; then
    echo -e "${RED}❌ npm not available${NC}"
    exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules" ]; then
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    npm ci
fi

# Run critical checks
echo -e "${BLUE}🧪 Running stability checks...${NC}"

echo "  Checking lint..."
if ! npm run lint --silent; then
    echo -e "${RED}❌ Main branch has lint errors${NC}"
    echo -e "${YELLOW}💡 Fix lint errors on main before creating feature branch${NC}"
    exit 1
fi

echo "  Checking build..."
if ! npm run build --silent; then
    echo -e "${RED}❌ Main branch build is broken${NC}"
    echo -e "${YELLOW}💡 Fix build errors on main before creating feature branch${NC}"
    exit 1
fi

echo "  Checking tests..."
if ! npm test --silent; then
    echo -e "${RED}❌ Main branch has test failures${NC}"
    echo -e "${YELLOW}💡 Fix test failures on main before creating feature branch${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Main branch stability verified${NC}"

# Create feature branch
echo -e "${BLUE}🌟 Creating feature branch: $BRANCH_NAME${NC}"
git checkout -b "$BRANCH_NAME"

# Set upstream
echo -e "${BLUE}🔗 Setting upstream to origin/$BRANCH_NAME${NC}"
git push -u origin "$BRANCH_NAME"

# Create initial empty commit to establish branch
echo -e "${BLUE}📝 Creating initial commit...${NC}"
git commit --allow-empty -m "$(cat <<EOF
feat: initialize $BRANCH_NAME branch

Initialize feature branch from latest main for development.
This empty commit establishes the branch in the remote repository
and provides a clean starting point for feature development.

Branch created from: $(git rev-parse main | head -c 8)
EOF
)"

git push origin "$BRANCH_NAME"

echo ""
echo -e "${GREEN}🎉 Feature branch created successfully!${NC}"
echo ""
echo -e "${YELLOW}📋 Next steps:${NC}"
echo "  1. Start developing your feature with atomic commits"
echo "  2. Push frequently to keep origin updated: git push"
echo "  3. Ensure tests pass before each push: npm test"
echo "  4. When ready, create PR to main with detailed description"
echo ""
echo -e "${YELLOW}📖 Development guidelines:${NC}"
echo "  • Make atomic commits (single concern per commit)"
echo "  • Write clear commit messages using conventional format"
echo "  • Add tests for new functionality"  
echo "  • Keep commits small (≤25 files, ≤1000 lines)"
echo "  • Run 'npm run commit:check' to validate commits"
echo ""
echo -e "${YELLOW}🔄 Branch management:${NC}"
echo "  • Rebase on main regularly: git rebase main"
echo "  • Push after rebasing: git push --force-with-lease"
echo "  • Delete branch after merge: automated via GitHub"
echo ""
echo -e "${BLUE}Current branch: $(git branch --show-current)${NC}"
echo -e "${BLUE}Branch status: Ready for development${NC}"