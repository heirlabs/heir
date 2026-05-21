#!/bin/bash
# Install Git Hooks for HEIR.ES Quality Standards

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Installing HEIR.ES Git Hooks...${NC}"

# Ensure .git/hooks directory exists
mkdir -p .git/hooks

# Copy hooks
cp .githooks/pre-commit .git/hooks/pre-commit
cp .githooks/commit-msg .git/hooks/commit-msg

# Make executable
chmod +x .git/hooks/pre-commit
chmod +x .git/hooks/commit-msg

# Set git message template
git config commit.template .gitmessage

echo -e "${GREEN}✅ Git hooks installed successfully!${NC}"
echo ""
echo "Hooks installed:"
echo "  📋 pre-commit   - Quality checks (tests, lint, build, file count)"
echo "  💬 commit-msg   - Message format validation"
echo ""
echo "Git configuration:"
echo "  📝 commit.template set to .gitmessage"
echo ""
echo "Next commit will automatically:"
echo "  • Check that tests pass"
echo "  • Validate lint/build"  
echo "  • Enforce file count limits"
echo "  • Validate commit message format"
echo "  • Prevent direct commits to main"
echo ""
echo -e "${YELLOW}To test the hooks:${NC}"
echo "  git add -A"
echo "  git commit -m 'feat(test): verify hooks work properly'"
echo ""