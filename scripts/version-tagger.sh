#!/bin/bash

# Semantic Version Tagger Script
# Automates version tagging with semantic versioning

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🏷️ HEIR.ES Semantic Version Tagger${NC}"
echo ""

# Function to get next version
get_next_version() {
    local current_version="$1"
    local bump_type="$2"
    
    # Extract version parts
    local version_regex="^v?([0-9]+)\.([0-9]+)\.([0-9]+)(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$"
    
    if [[ $current_version =~ $version_regex ]]; then
        local major="${BASH_REMATCH[1]}"
        local minor="${BASH_REMATCH[2]}"
        local patch="${BASH_REMATCH[3]}"
        local prerelease="${BASH_REMATCH[4]}"
        local build="${BASH_REMATCH[5]}"
    else
        echo -e "${RED}❌ Invalid version format: $current_version${NC}"
        exit 1
    fi
    
    case $bump_type in
        "major")
            major=$((major + 1))
            minor=0
            patch=0
            prerelease=""
            build=""
            ;;
        "minor")
            minor=$((minor + 1))
            patch=0
            prerelease=""
            build=""
            ;;
        "patch")
            patch=$((patch + 1))
            prerelease=""
            build=""
            ;;
        "prerelease")
            if [ -n "$prerelease" ]; then
                # Increment existing prerelease
                local pre_num=$(echo "$prerelease" | grep -oE '[0-9]+$' || echo "0")
                local pre_base=$(echo "$prerelease" | sed 's/[0-9]*$//')
                prerelease="$pre_base$((pre_num + 1))"
            else
                # Add new prerelease
                patch=$((patch + 1))
                prerelease="-alpha.1"
            fi
            build=""
            ;;
        *)
            echo -e "${RED}❌ Invalid bump type: $bump_type${NC}"
            exit 1
            ;;
    esac
    
    echo "v$major.$minor.$patch$prerelease$build"
}

# Function to analyze commits for version bump suggestion
analyze_commits_for_version() {
    local last_tag="$1"
    local commits_since
    
    if [ -n "$last_tag" ]; then
        commits_since=$(git rev-list "$last_tag"..HEAD)
    else
        commits_since=$(git rev-list HEAD)
    fi
    
    local has_breaking=false
    local has_feat=false
    local has_fix=false
    
    echo "$commits_since" | while read -r commit; do
        if [ -n "$commit" ]; then
            local msg=$(git log --format=%s -n 1 "$commit")
            
            # Check for breaking changes
            if echo "$msg" | grep -qE "(BREAKING CHANGE|!:)"; then
                has_breaking=true
            fi
            
            # Check for features
            if echo "$msg" | grep -qE "^feat(\(.+\))?:"; then
                has_feat=true
            fi
            
            # Check for fixes
            if echo "$msg" | grep -qE "^fix(\(.+\))?:"; then
                has_fix=true
            fi
        fi
    done
    
    # Suggest version bump
    if [ "$has_breaking" = true ]; then
        echo "major"
    elif [ "$has_feat" = true ]; then
        echo "minor"
    elif [ "$has_fix" = true ]; then
        echo "patch"
    else
        echo "patch"  # Default to patch for other changes
    fi
}

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    echo -e "${RED}❌ Not in a git repository${NC}"
    exit 1
fi

# Check if we're on main branch
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" != "main" ]; then
    echo -e "${RED}❌ Version tags should only be created from main branch${NC}"
    echo -e "${YELLOW}💡 Switch to main first: git checkout main${NC}"
    exit 1
fi

# Ensure we have the latest main
echo -e "${BLUE}🔄 Fetching latest changes...${NC}"
git fetch origin
git pull origin main

# Get current version
CURRENT_TAG=$(git describe --tags --abbrev=0 2>/dev/null || echo "")
if [ -z "$CURRENT_TAG" ]; then
    CURRENT_VERSION="v0.0.0"
    echo -e "${YELLOW}⚠️ No existing tags found. Starting from v0.0.0${NC}"
else
    CURRENT_VERSION="$CURRENT_TAG"
    echo -e "${BLUE}📋 Current version: $CURRENT_VERSION${NC}"
fi

# Count commits since last tag
if [ -n "$CURRENT_TAG" ]; then
    COMMITS_SINCE=$(git rev-list "$CURRENT_TAG"..HEAD --count)
else
    COMMITS_SINCE=$(git rev-list HEAD --count)
fi

echo "Commits since last tag: $COMMITS_SINCE"

if [ "$COMMITS_SINCE" -eq 0 ]; then
    echo -e "${YELLOW}⚠️ No new commits since last tag${NC}"
    echo -e "${YELLOW}💡 Nothing to tag${NC}"
    exit 0
fi

# Analyze commits for suggested version bump
SUGGESTED_BUMP=$(analyze_commits_for_version "$CURRENT_TAG")
SUGGESTED_VERSION=$(get_next_version "$CURRENT_VERSION" "$SUGGESTED_BUMP")

echo -e "${BLUE}🔍 Commit analysis suggests: $SUGGESTED_BUMP bump${NC}"
echo -e "${BLUE}💡 Suggested version: $SUGGESTED_VERSION${NC}"

# Get bump type from arguments or prompt
if [ $# -eq 0 ]; then
    echo ""
    echo -e "${YELLOW}Select version bump type:${NC}"
    echo "  1) patch   - Bug fixes and small changes"
    echo "  2) minor   - New features (backward compatible)"
    echo "  3) major   - Breaking changes"
    echo "  4) prerelease - Alpha/beta release"
    echo "  5) custom  - Specify exact version"
    echo "  6) analyze - Show detailed commit analysis"
    echo ""
    read -p "Enter choice [1-6] (suggested: $SUGGESTED_BUMP): " choice
    
    case $choice in
        "1"|"patch"|"") BUMP_TYPE="patch" ;;
        "2"|"minor") BUMP_TYPE="minor" ;;
        "3"|"major") BUMP_TYPE="major" ;;
        "4"|"prerelease") BUMP_TYPE="prerelease" ;;
        "5"|"custom")
            read -p "Enter version (e.g., v1.2.3): " CUSTOM_VERSION
            if [[ ! $CUSTOM_VERSION =~ ^v?[0-9]+\.[0-9]+\.[0-9]+ ]]; then
                echo -e "${RED}❌ Invalid version format${NC}"
                exit 1
            fi
            NEW_VERSION="$CUSTOM_VERSION"
            ;;
        "6"|"analyze")
            echo -e "${BLUE}📊 Detailed commit analysis:${NC}"
            echo ""
            git log --oneline "$CURRENT_TAG"..HEAD | head -20
            echo ""
            echo -e "${YELLOW}Commit type breakdown:${NC}"
            FEAT_COUNT=$(git log --oneline "$CURRENT_TAG"..HEAD | grep -cE "^[a-f0-9]+ feat(\(.+\))?:" || echo "0")
            FIX_COUNT=$(git log --oneline "$CURRENT_TAG"..HEAD | grep -cE "^[a-f0-9]+ fix(\(.+\))?:" || echo "0")
            BREAKING_COUNT=$(git log "$CURRENT_TAG"..HEAD | grep -cE "(BREAKING CHANGE|!:)" || echo "0")
            echo "  Features: $FEAT_COUNT"
            echo "  Fixes: $FIX_COUNT" 
            echo "  Breaking: $BREAKING_COUNT"
            echo ""
            echo -e "${BLUE}Recommended: $SUGGESTED_BUMP → $SUGGESTED_VERSION${NC}"
            exit 0
            ;;
        *)
            echo -e "${RED}❌ Invalid choice${NC}"
            exit 1
            ;;
    esac
else
    BUMP_TYPE="$1"
fi

# Calculate new version if not custom
if [ -z "$NEW_VERSION" ]; then
    NEW_VERSION=$(get_next_version "$CURRENT_VERSION" "$BUMP_TYPE")
fi

echo ""
echo -e "${BLUE}🎯 Version bump: $CURRENT_VERSION → $NEW_VERSION${NC}"

# Validate main branch is stable
echo -e "${BLUE}🔍 Validating main branch stability...${NC}"

# Ensure dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm ci
fi

# Run quality checks
echo "  Running lint check..."
if ! npm run lint --silent; then
    echo -e "${RED}❌ Lint check failed${NC}"
    echo -e "${YELLOW}💡 Fix lint errors before tagging${NC}"
    exit 1
fi

echo "  Running build check..."
if ! npm run build --silent; then
    echo -e "${RED}❌ Build check failed${NC}"
    echo -e "${YELLOW}💡 Fix build errors before tagging${NC}"
    exit 1
fi

echo "  Running test suite..."
if ! npm test --silent; then
    echo -e "${RED}❌ Test check failed${NC}"
    echo -e "${YELLOW}💡 Fix test failures before tagging${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Main branch is stable${NC}"

# Generate changelog for tag
CHANGELOG_FILE="CHANGELOG.md"
TEMP_CHANGELOG=$(mktemp)

# Generate release notes
echo "# Release Notes - $NEW_VERSION" > "$TEMP_CHANGELOG"
echo "" >> "$TEMP_CHANGELOG"
echo "## Changes" >> "$TEMP_CHANGELOG"

if [ -n "$CURRENT_TAG" ]; then
    git log --pretty=format:"- %s" "$CURRENT_TAG"..HEAD >> "$TEMP_CHANGELOG"
else
    git log --pretty=format:"- %s" HEAD~10..HEAD >> "$TEMP_CHANGELOG"
fi

echo "" >> "$TEMP_CHANGELOG"
echo "" >> "$TEMP_CHANGELOG"
echo "## Statistics" >> "$TEMP_CHANGELOG"
echo "- Commits: $COMMITS_SINCE" >> "$TEMP_CHANGELOG"

if [ -n "$CURRENT_TAG" ]; then
    FILES_CHANGED=$(git diff --name-only "$CURRENT_TAG"..HEAD | wc -l)
    INSERTIONS=$(git diff --shortstat "$CURRENT_TAG"..HEAD | grep -oE '[0-9]+ insertion' | grep -oE '[0-9]+' || echo "0")
    DELETIONS=$(git diff --shortstat "$CURRENT_TAG"..HEAD | grep -oE '[0-9]+ deletion' | grep -oE '[0-9]+' || echo "0")
    
    echo "- Files changed: $FILES_CHANGED" >> "$TEMP_CHANGELOG"
    echo "- Insertions: $INSERTIONS" >> "$TEMP_CHANGELOG"
    echo "- Deletions: $DELETIONS" >> "$TEMP_CHANGELOG"
fi

echo "" >> "$TEMP_CHANGELOG"
echo "Generated: $(date '+%Y-%m-%d %H:%M:%S')" >> "$TEMP_CHANGELOG"

# Create annotated tag
echo -e "${BLUE}🏷️ Creating annotated tag: $NEW_VERSION${NC}"
git tag -a "$NEW_VERSION" -F "$TEMP_CHANGELOG"

# Push tag
echo -e "${BLUE}⬆️ Pushing tag to origin...${NC}"
git push origin "$NEW_VERSION"

# Update package.json version (if exists)
if [ -f "package.json" ]; then
    echo -e "${BLUE}📦 Updating package.json version...${NC}"
    # Remove 'v' prefix for package.json
    PACKAGE_VERSION=$(echo "$NEW_VERSION" | sed 's/^v//')
    npm version "$PACKAGE_VERSION" --no-git-tag-version --allow-same-version
    
    # Commit version update
    git add package.json package-lock.json 2>/dev/null || git add package.json
    git commit -m "chore: bump version to $NEW_VERSION"
    git push origin main
fi

# Clean up temp file
rm "$TEMP_CHANGELOG"

echo ""
echo -e "${GREEN}🎉 Version $NEW_VERSION tagged successfully!${NC}"
echo ""
echo -e "${YELLOW}📋 Tag summary:${NC}"
echo "  • Version: $NEW_VERSION"
echo "  • Commits included: $COMMITS_SINCE"
echo "  • Tag type: Annotated with changelog"
echo "  • Repository: Updated and pushed"
echo ""
echo -e "${YELLOW}🔄 Next steps:${NC}"
echo "  • Monitor for any issues after tagging"
echo "  • Consider creating GitHub release from tag"
echo "  • Update documentation if needed"
echo "  • Communicate release to team/users"
echo ""
echo -e "${BLUE}Latest tags:${NC}"
git tag --sort=-version:refname | head -5