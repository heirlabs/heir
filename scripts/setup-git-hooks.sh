#!/bin/bash

# Setup Git Hooks for Commit Quality Enforcement
# This script configures local git hooks to validate commits before they're created

set -e

echo "🔧 Setting up Git hooks for commit quality enforcement..."

# Set global git message template
git config commit.template .gitmessage
echo "✅ Git commit template configured"

# Create hooks directory if it doesn't exist
mkdir -p .git/hooks

# Create commit message validation hook
cat > .git/hooks/commit-msg << 'EOF'
#!/bin/bash

# Commit message validation hook
# Validates commit message format and content quality

COMMIT_REGEX='^(feat|fix|docs|style|refactor|perf|test|chore|ci|build)(\(.+\))?(!)?: .{1,50}'

if ! grep -qE "$COMMIT_REGEX" "$1"; then
    echo ""
    echo "❌ Invalid commit message format!"
    echo ""
    echo "📋 Required format:"
    echo "   type(scope): description"
    echo ""
    echo "📝 Valid types:"
    echo "   feat, fix, docs, style, refactor, perf, test, chore, ci, build"
    echo ""
    echo "💡 Examples:"
    echo "   feat(staking): add DEFAI yield generation"
    echo "   fix(auth): resolve login timeout issues"
    echo "   docs(api): update estate endpoint documentation"
    echo "   feat!: change authentication API (breaking change)"
    echo ""
    echo "📖 See .gitmessage for detailed guidelines"
    exit 1
fi

# Check message length
MESSAGE_LENGTH=$(head -n1 "$1" | wc -c)
if [ $MESSAGE_LENGTH -gt 72 ]; then
    echo ""
    echo "❌ Commit message too long: $MESSAGE_LENGTH characters (max 72)"
    echo "💡 Keep subject line concise and under 72 characters"
    exit 1
fi

# Check for proper capitalization (lowercase start)
if grep -q '^[A-Z].*: [A-Z]' "$1"; then
    echo ""
    echo "❌ Subject should not be capitalized"
    echo "💡 Use: 'add feature' not 'Add feature'"
    exit 1
fi

# Check for trailing period
if grep -q '^.*: .*\.$' "$1"; then
    echo ""
    echo "❌ Subject should not end with a period"
    echo "💡 Remove the trailing period from the subject line"
    exit 1
fi

echo "✅ Commit message format valid"
EOF

# Create pre-commit validation hook
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash

# Pre-commit hook for code quality validation
# Runs before commit is created to validate changes

echo "🔍 Running pre-commit validations..."

# Check for large commits (file count)
FILES_STAGED=$(git diff --cached --name-only | wc -l)
if [ $FILES_STAGED -gt 25 ]; then
    echo ""
    echo "❌ Too many files staged: $FILES_STAGED (max 25)"
    echo "💡 Split large changes into multiple atomic commits"
    echo "💡 Focus on a single concern per commit"
    exit 1
fi

# Check for sensitive information in staged files
echo "🔐 Scanning for sensitive information..."
if git diff --cached | grep -iE "(api_key|secret_key|password|private_key|access_token).*[=:]\s*['\"][^'\"]{8,}"; then
    echo ""
    echo "❌ Potential sensitive information detected!"
    echo "💡 Use environment variables instead of hardcoded secrets"
    echo "💡 Check .env.template for examples"
    exit 1
fi

# Check for Stripe keys
if git diff --cached | grep -E "(sk_live_|sk_test_|rk_live_|rk_test_)"; then
    echo ""
    echo "❌ Stripe API key detected in staged changes!"
    echo "💡 Use environment variables for API keys"
    exit 1
fi

# Run linting if available
if command -v npm > /dev/null && [ -f "package.json" ]; then
    if npm run lint --silent; then
        echo "✅ Linting passed"
    else
        echo ""
        echo "❌ Linting failed"
        echo "💡 Fix linting errors before committing"
        exit 1
    fi
fi

# Check for TODO/FIXME in staged changes that should be addressed
TODO_COUNT=$(git diff --cached | grep -c "TODO\|FIXME" || true)
if [ $TODO_COUNT -gt 0 ]; then
    echo ""
    echo "⚠️  Warning: $TODO_COUNT TODO/FIXME comments in staged changes"
    echo "💡 Consider addressing these before committing"
fi

echo "✅ Pre-commit validations passed"
EOF

# Make hooks executable
chmod +x .git/hooks/commit-msg
chmod +x .git/hooks/pre-commit

echo ""
echo "🎉 Git hooks setup complete!"
echo ""
echo "📋 Configured hooks:"
echo "   • commit-msg: Validates commit message format"
echo "   • pre-commit: Validates code quality and security"
echo ""
echo "💡 To test the setup:"
echo "   git commit --allow-empty -m 'test: validate hook setup'"
echo ""
echo "🔧 To bypass hooks (emergency only):"
echo "   git commit --no-verify"
echo ""
echo "📖 For commit guidelines, see:"
echo "   .gitmessage - Commit message template"
echo "   .github/COMMIT_GUIDELINES.md - Detailed guidelines"