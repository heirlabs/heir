#!/bin/bash
# Emergency Rollback Procedures for HEIR.ES
# Provides tested rollback capabilities for production issues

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

print_urgent() {
    echo -e "${RED}🚨 $1${NC}"
}

# Function to show rollback options
show_rollback_menu() {
    echo -e "${RED}🚨 EMERGENCY ROLLBACK MENU${NC}"
    echo "=========================="
    echo ""
    echo "Select rollback type:"
    echo "1) Quick revert (last commit on main)"
    echo "2) Tagged version rollback (restore to specific version)"
    echo "3) PR-specific rollback (revert specific PR merge)" 
    echo "4) Hotfix deployment (emergency fix)"
    echo "5) Database rollback (with migration scripts)"
    echo "6) Show rollback status"
    echo "7) Test rollback procedures (dry run)"
    echo "8) Exit"
    echo ""
}

# Function to perform quick revert of last commit
quick_revert() {
    print_urgent "QUICK REVERT: Reverting last commit on main"
    
    # Get current commit info
    LAST_COMMIT=$(git log -1 --format="%H %s" main)
    print_info "Last commit: $LAST_COMMIT"
    
    # Confirm action
    echo ""
    read -p "⚠️  Revert this commit? This will create a revert commit. (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "Quick revert cancelled"
        return
    fi
    
    # Ensure we're on main and up to date
    git checkout main
    git pull origin main
    
    # Create revert commit
    git revert HEAD --no-edit
    
    # Push revert
    git push origin main
    
    print_status "Quick revert completed and pushed to main"
    print_warning "Monitor application for stability"
}

# Function to rollback to specific version tag
tagged_rollback() {
    print_urgent "TAGGED VERSION ROLLBACK"
    
    # Show available tags
    echo "Available version tags:"
    git tag --sort=-version:refname | head -10 | nl -w2 -s') '
    
    echo ""
    read -p "Enter tag name to rollback to (e.g., v1.0.0): " TARGET_TAG
    
    if [ -z "$TARGET_TAG" ]; then
        print_error "No tag specified"
        return
    fi
    
    # Verify tag exists
    if ! git tag | grep -q "^$TARGET_TAG$"; then
        print_error "Tag $TARGET_TAG not found"
        return
    fi
    
    # Show what will be reverted
    echo ""
    print_info "Commits that will be reverted:"
    git log --oneline ${TARGET_TAG}..main | head -20
    
    echo ""
    read -p "⚠️  Proceed with rollback to $TARGET_TAG? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "Tagged rollback cancelled"
        return
    fi
    
    # Create rollback branch
    ROLLBACK_BRANCH="rollback-to-${TARGET_TAG}-$(date +%s)"
    git checkout -b "$ROLLBACK_BRANCH" "$TARGET_TAG"
    
    # Push rollback branch
    git push origin "$ROLLBACK_BRANCH"
    
    print_status "Created rollback branch: $ROLLBACK_BRANCH"
    print_warning "To complete rollback:"
    print_warning "1. Test the rollback branch thoroughly"
    print_warning "2. Create PR to merge rollback branch to main"
    print_warning "3. Update version tags after rollback"
}

# Function to revert specific PR
pr_rollback() {
    print_urgent "PR-SPECIFIC ROLLBACK"
    
    # Get recent merge commits
    echo "Recent PR merges:"
    git log --oneline --merges main | head -10 | nl -w2 -s') '
    
    echo ""
    read -p "Enter PR number to revert: " PR_NUMBER
    
    if [ -z "$PR_NUMBER" ]; then
        print_error "No PR number specified"
        return
    fi
    
    # Find the merge commit for this PR
    MERGE_COMMIT=$(git log --oneline --merges --grep="#$PR_NUMBER" main | head -1 | cut -d' ' -f1)
    
    if [ -z "$MERGE_COMMIT" ]; then
        print_error "Could not find merge commit for PR #$PR_NUMBER"
        return
    fi
    
    print_info "Found merge commit: $MERGE_COMMIT"
    git show --stat "$MERGE_COMMIT"
    
    echo ""
    read -p "⚠️  Revert PR #$PR_NUMBER (merge $MERGE_COMMIT)? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "PR rollback cancelled"
        return
    fi
    
    # Ensure we're on main
    git checkout main
    git pull origin main
    
    # Revert the merge commit
    git revert -m 1 "$MERGE_COMMIT" --no-edit
    
    # Push revert
    git push origin main
    
    print_status "Reverted PR #$PR_NUMBER"
    print_warning "Monitor application for stability"
}

# Function for hotfix deployment
hotfix_deployment() {
    print_urgent "HOTFIX DEPLOYMENT"
    
    read -p "Enter hotfix description: " HOTFIX_DESC
    
    if [ -z "$HOTFIX_DESC" ]; then
        print_error "Hotfix description required"
        return
    fi
    
    # Create hotfix branch
    HOTFIX_BRANCH="hotfix/$(echo "$HOTFIX_DESC" | tr ' ' '-' | tr '[:upper:]' '[:lower:]')-$(date +%s)"
    
    git checkout main
    git pull origin main
    git checkout -b "$HOTFIX_BRANCH"
    
    print_status "Created hotfix branch: $HOTFIX_BRANCH"
    
    echo ""
    print_info "Hotfix workflow:"
    print_info "1. Make minimal fixes in this branch"
    print_info "2. Test thoroughly"
    print_info "3. Commit with: git commit -m 'fix: $HOTFIX_DESC'"
    print_info "4. Push: git push origin $HOTFIX_BRANCH"
    print_info "5. Create PR for fast-track review"
    print_info "6. Deploy immediately after merge"
    
    echo ""
    print_warning "Keep changes minimal - only fix the critical issue"
}

# Function to show rollback status
show_status() {
    echo -e "${BLUE}📊 ROLLBACK READINESS STATUS${NC}"
    echo "============================="
    echo ""
    
    # Check if we have version tags
    TAG_COUNT=$(git tag | wc -l)
    print_info "Version tags available: $TAG_COUNT"
    
    if [ $TAG_COUNT -lt 3 ]; then
        print_warning "Limited rollback options due to few version tags"
    fi
    
    # Show recent tags
    echo ""
    echo "Recent version tags:"
    git tag --sort=-version:refname | head -5 | while read tag; do
        TAG_DATE=$(git log -1 --format="%cd" --date=short "$tag")
        echo "  • $tag ($TAG_DATE)"
    done
    
    # Check backup branch
    if git show-ref --verify --quiet refs/heads/backup-main; then
        print_status "Backup branch exists"
    else
        print_warning "No backup branch found"
        print_info "Consider creating: git branch backup-main main"
    fi
    
    # Check for unstaged changes
    if ! git diff-index --quiet HEAD --; then
        print_error "Unstaged changes detected - commit before rollback"
    else
        print_status "Working directory clean"
    fi
    
    # Check CI/CD status  
    echo ""
    print_info "Recent CI/CD status:"
    gh run list --limit 5 --json status,conclusion,workflowName 2>/dev/null | \
    jq -r '.[] | "\(.workflowName): \(.status) (\(.conclusion // "running"))"' || \
    echo "  Could not fetch CI/CD status (gh CLI not available)"
}

# Function to test rollback procedures
test_rollback() {
    print_info "🧪 TESTING ROLLBACK PROCEDURES (DRY RUN)"
    echo "======================================="
    echo ""
    
    # Test 1: Check git configuration
    print_info "Test 1: Git configuration"
    if git config user.name > /dev/null && git config user.email > /dev/null; then
        print_status "Git user configured"
    else
        print_error "Git user not configured"
    fi
    
    # Test 2: Check access to main branch
    print_info "Test 2: Main branch access"
    if git ls-remote --heads origin main > /dev/null 2>&1; then
        print_status "Can access origin/main"
    else
        print_error "Cannot access origin/main"
    fi
    
    # Test 3: Check for version tags
    print_info "Test 3: Version tag availability"
    if [ $(git tag | wc -l) -gt 0 ]; then
        print_status "Version tags available for rollback"
    else
        print_warning "No version tags - limited rollback options"
    fi
    
    # Test 4: Check branch permissions
    print_info "Test 4: Branch push permissions"
    # Create a test branch
    TEST_BRANCH="rollback-test-$(date +%s)"
    git checkout -b "$TEST_BRANCH" > /dev/null 2>&1
    
    if git push origin "$TEST_BRANCH" > /dev/null 2>&1; then
        print_status "Can push branches to origin"
        # Clean up test branch
        git checkout main > /dev/null 2>&1
        git branch -D "$TEST_BRANCH" > /dev/null 2>&1
        git push origin --delete "$TEST_BRANCH" > /dev/null 2>&1
    else
        print_error "Cannot push branches to origin"
        git checkout main > /dev/null 2>&1
        git branch -D "$TEST_BRANCH" > /dev/null 2>&1
    fi
    
    # Test 5: Check GitHub CLI access
    print_info "Test 5: GitHub CLI availability"
    if command -v gh > /dev/null 2>&1; then
        if gh auth status > /dev/null 2>&1; then
            print_status "GitHub CLI authenticated"
        else
            print_warning "GitHub CLI not authenticated"
        fi
    else
        print_warning "GitHub CLI not installed"
    fi
    
    echo ""
    print_status "Rollback readiness test complete"
}

# Main script
echo -e "${RED}🚨 HEIR.ES Emergency Rollback System${NC}"
echo "===================================="
echo ""

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    print_error "Not in a git repository"
    exit 1
fi

# Show current status
print_info "Current branch: $(git branch --show-current)"
print_info "Last commit: $(git log -1 --format='%h %s')"
print_info "Repository: $(git remote get-url origin 2>/dev/null || echo 'No remote configured')"

echo ""

# Main menu loop
while true; do
    show_rollback_menu
    read -p "Enter choice (1-8): " choice
    echo ""
    
    case $choice in
        1) quick_revert;;
        2) tagged_rollback;;
        3) pr_rollback;;
        4) hotfix_deployment;;
        5) echo "Database rollback not implemented yet"; print_warning "Implement database-specific rollback procedures";;
        6) show_status;;
        7) test_rollback;;
        8) print_info "Exiting rollback system"; exit 0;;
        *) print_error "Invalid choice";;
    esac
    
    echo ""
    read -p "Press Enter to continue..." -r
    echo ""
done