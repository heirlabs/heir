#!/bin/bash
# Version Management and Tagging Script for HEIR.ES
# Automates semantic versioning and milestone tagging

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_version() {
    echo -e "${PURPLE}🏷️  $1${NC}"
}

# Function to get current version from package.json
get_current_version() {
    node -p "require('./package.json').version"
}

# Function to increment version
increment_version() {
    local version=$1
    local part=$2
    
    local major minor patch
    IFS='.' read -r major minor patch <<< "$version"
    
    # Remove any pre-release identifiers
    patch=$(echo "$patch" | cut -d'-' -f1)
    
    case $part in
        "major")
            major=$((major + 1))
            minor=0
            patch=0
            ;;
        "minor")
            minor=$((minor + 1))
            patch=0
            ;;
        "patch")
            patch=$((patch + 1))
            ;;
        *)
            echo "Invalid version part: $part" >&2
            exit 1
            ;;
    esac
    
    echo "$major.$minor.$patch"
}

# Function to analyze recent commits for version bump suggestion
analyze_commits_for_version() {
    local last_tag=$(git describe --tags --abbrev=0 2>/dev/null || echo "v0.0.0")
    local commits_since_tag=$(git log --oneline ${last_tag}..HEAD --format="%s" 2>/dev/null || git log --oneline --format="%s")
    
    local has_breaking=false
    local has_feature=false
    local has_fix=false
    
    while read -r commit; do
        if echo "$commit" | grep -qE "^(feat|fix|docs|style|refactor|perf|test|chore|ci|build)!:"; then
            has_breaking=true
        elif echo "$commit" | grep -qE "BREAKING CHANGE:"; then
            has_breaking=true
        elif echo "$commit" | grep -qE "^feat(\(.+\))?:"; then
            has_feature=true
        elif echo "$commit" | grep -qE "^fix(\(.+\))?:"; then
            has_fix=true
        fi
    done <<< "$commits_since_tag"
    
    if [ "$has_breaking" = true ]; then
        echo "major"
    elif [ "$has_feature" = true ]; then
        echo "minor"
    elif [ "$has_fix" = true ]; then
        echo "patch"
    else
        echo "none"
    fi
}

# Function to generate changelog
generate_changelog() {
    local last_tag=$1
    local new_version=$2
    
    echo "## Version $new_version ($(date '+%Y-%m-%d'))"
    echo ""
    
    # Features
    local features=$(git log --oneline ${last_tag}..HEAD --grep="^feat" --format="- %s")
    if [ ! -z "$features" ]; then
        echo "### ✨ New Features"
        echo "$features"
        echo ""
    fi
    
    # Bug Fixes
    local fixes=$(git log --oneline ${last_tag}..HEAD --grep="^fix" --format="- %s")
    if [ ! -z "$fixes" ]; then
        echo "### 🐛 Bug Fixes"  
        echo "$fixes"
        echo ""
    fi
    
    # Performance
    local perf=$(git log --oneline ${last_tag}..HEAD --grep="^perf" --format="- %s")
    if [ ! -z "$perf" ]; then
        echo "### 🚀 Performance Improvements"
        echo "$perf"
        echo ""
    fi
    
    # Breaking Changes
    local breaking=$(git log --oneline ${last_tag}..HEAD --grep="BREAKING CHANGE" --format="- %s")
    if [ ! -z "$breaking" ]; then
        echo "### ⚠️ BREAKING CHANGES"
        echo "$breaking"
        echo ""
    fi
}

# Main script
echo -e "${BLUE}🏷️  HEIR.ES Version Management${NC}"
echo "==============================="
echo ""

# Check if we're on main branch
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" != "main" ]; then
    print_error "Version tagging should only be done from main branch"
    print_info "Current branch: $CURRENT_BRANCH"
    exit 1
fi

# Ensure we're up to date with origin
print_info "Updating main branch..."
git pull origin main

# Get current version
CURRENT_VERSION=$(get_current_version)
print_version "Current version: v$CURRENT_VERSION"

# Get last tag
LAST_TAG=$(git describe --tags --abbrev=0 2>/dev/null || echo "v0.0.0")
print_info "Last tag: $LAST_TAG"

# Analyze commits since last tag
SUGGESTED_BUMP=$(analyze_commits_for_version)
print_info "Suggested version bump: $SUGGESTED_BUMP"

# Count commits since last tag
COMMITS_COUNT=$(git log --oneline ${LAST_TAG}..HEAD 2>/dev/null | wc -l || git log --oneline | wc -l)
print_info "Commits since last tag: $COMMITS_COUNT"

if [ $COMMITS_COUNT -eq 0 ]; then
    print_status "No new commits since last tag. Nothing to release."
    exit 0
fi

# Show recent commits
echo ""
echo "📝 Recent commits since $LAST_TAG:"
git log --oneline ${LAST_TAG}..HEAD --format="  • %h %s" | head -10
if [ $COMMITS_COUNT -gt 10 ]; then
    echo "  ... and $((COMMITS_COUNT - 10)) more"
fi
echo ""

# Get user input for version bump
if [ "$1" = "auto" ]; then
    VERSION_BUMP=$SUGGESTED_BUMP
    if [ "$VERSION_BUMP" = "none" ]; then
        print_warning "No significant changes detected. Using patch bump."
        VERSION_BUMP="patch"
    fi
else
    echo "Select version bump type:"
    echo "1) Patch (bug fixes, small changes)"
    echo "2) Minor (new features, non-breaking changes)" 
    echo "3) Major (breaking changes)"
    echo "4) Auto (based on commit analysis: $SUGGESTED_BUMP)"
    echo "5) Exit"
    
    read -p "Enter choice (1-5): " choice
    
    case $choice in
        1) VERSION_BUMP="patch";;
        2) VERSION_BUMP="minor";;
        3) VERSION_BUMP="major";;
        4) VERSION_BUMP=$SUGGESTED_BUMP
           if [ "$VERSION_BUMP" = "none" ]; then
               VERSION_BUMP="patch"
           fi;;
        5) exit 0;;
        *) print_error "Invalid choice"; exit 1;;
    esac
fi

# Calculate new version
NEW_VERSION=$(increment_version "$CURRENT_VERSION" "$VERSION_BUMP")
print_version "New version will be: v$NEW_VERSION"

# Ask for confirmation
echo ""
read -p "Create version tag v$NEW_VERSION? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    print_info "Version tagging cancelled"
    exit 0
fi

# Update package.json version
print_info "Updating package.json version..."
npm version $NEW_VERSION --no-git-tag-version
print_status "Updated package.json to v$NEW_VERSION"

# Generate changelog entry
CHANGELOG_ENTRY=$(generate_changelog "$LAST_TAG" "$NEW_VERSION")

# Update CHANGELOG.md
if [ -f CHANGELOG.md ]; then
    # Prepend new changelog entry
    echo -e "$CHANGELOG_ENTRY\n" | cat - CHANGELOG.md > temp_changelog && mv temp_changelog CHANGELOG.md
else
    # Create new CHANGELOG.md
    echo "# Changelog" > CHANGELOG.md
    echo "" >> CHANGELOG.md
    echo "$CHANGELOG_ENTRY" >> CHANGELOG.md
fi

print_status "Updated CHANGELOG.md"

# Commit version bump
git add package.json CHANGELOG.md
git commit -m "chore: bump version to v$NEW_VERSION

$CHANGELOG_ENTRY"

# Create git tag
print_info "Creating git tag..."
git tag -a "v$NEW_VERSION" -m "Release v$NEW_VERSION

$CHANGELOG_ENTRY"

print_status "Created tag: v$NEW_VERSION"

# Push changes
print_info "Pushing changes..."
git push origin main
git push origin "v$NEW_VERSION"

print_status "Pushed version v$NEW_VERSION to origin"

# Show final status
echo ""
print_version "🎉 Successfully created release v$NEW_VERSION!"
echo ""
echo "📋 Summary:"
echo "  • Version: $CURRENT_VERSION → $NEW_VERSION"
echo "  • Type: $VERSION_BUMP release"
echo "  • Commits: $COMMITS_COUNT new commits"
echo "  • Tag: v$NEW_VERSION created and pushed"
echo ""
echo "🎯 Next steps:"
echo "  • Create GitHub release: gh release create v$NEW_VERSION"
echo "  • Deploy to production if needed"
echo "  • Announce release to stakeholders"