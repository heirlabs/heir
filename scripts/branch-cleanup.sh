#!/bin/bash
# Branch Cleanup Script for HEIR.ES
# Manages stale feature branches and enforces cleanup policies

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'  
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

echo -e "${BLUE}🧹 HEIR.ES Branch Cleanup Tool${NC}"
echo "=================================="
echo ""

# Get current branch
CURRENT_BRANCH=$(git branch --show-current)
print_info "Current branch: $CURRENT_BRANCH"

# Switch to main and update
echo "🔄 Updating main branch..."
git checkout main
git pull origin main
print_status "Main branch updated"

# Get list of merged branches
echo ""
echo "🔍 Identifying merged branches..."
MERGED_BRANCHES=$(git branch --merged main | grep -v "main\|master" | grep -E "feature/|fix/|hotfix/" | xargs)

if [ -z "$MERGED_BRANCHES" ]; then
    print_status "No merged feature branches to clean up"
else
    echo "Merged branches found:"
    for branch in $MERGED_BRANCHES; do
        echo "  • $branch"
    done
    
    echo ""
    read -p "Delete these merged branches? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        for branch in $MERGED_BRANCHES; do
            git branch -d "$branch"
            print_status "Deleted local branch: $branch"
        done
    else
        print_info "Skipped local branch deletion"
    fi
fi

# Check for stale remote branches
echo ""
echo "🔍 Checking remote branches..."
git remote prune origin

# Get remote branches that are older than 30 days
STALE_REMOTE_BRANCHES=$(git for-each-ref --format='%(refname:short) %(committerdate)' refs/remotes/origin | \
    grep -E "origin/(feature/|fix/|hotfix/)" | \
    while read branch date; do
        # Convert date to seconds since epoch
        branch_epoch=$(date -d "$date" +%s 2>/dev/null || date -j -f "%Y-%m-%d %H:%M:%S %z" "$date" +%s 2>/dev/null || echo 0)
        current_epoch=$(date +%s)
        days_old=$(( (current_epoch - branch_epoch) / 86400 ))
        
        if [ $days_old -gt 30 ]; then
            echo "$branch ($days_old days old)"
        fi
    done)

if [ -z "$STALE_REMOTE_BRANCHES" ]; then
    print_status "No stale remote branches (>30 days) found"
else
    print_warning "Stale remote branches found (>30 days old):"
    echo "$STALE_REMOTE_BRANCHES"
    echo ""
    print_warning "Consider archiving or deleting these branches:"
    echo "  gh pr close <pr-number>  # Close related PRs"
    echo "  git push origin --delete <branch-name>  # Delete remote branch"
fi

# Check for branches that are far behind main
echo ""
echo "🔍 Checking branches behind main..."
OUTDATED_BRANCHES=$(git for-each-ref --format='%(refname:short)' refs/remotes/origin | \
    grep -E "origin/(feature/|fix/|hotfix/)" | \
    while read branch; do
        behind_count=$(git log --oneline $branch..main 2>/dev/null | wc -l)
        if [ $behind_count -gt 50 ]; then
            echo "$branch ($behind_count commits behind)"
        fi
    done)

if [ -z "$OUTDATED_BRANCHES" ]; then
    print_status "No significantly outdated branches found"
else
    print_error "Branches significantly behind main (>50 commits):"
    echo "$OUTDATED_BRANCHES"
    echo ""
    print_error "These branches need rebasing or should be closed:"
    echo "  git checkout <branch-name>"
    echo "  git rebase main"
    echo "  git push --force-with-lease origin <branch-name>"
fi

# Check current feature branches
echo ""
echo "🔍 Current feature branches status:"
git for-each-ref --format='%(refname:short) %(committerdate:relative) %(authorname)' refs/remotes/origin | \
    grep -E "origin/(feature/|fix/|hotfix/)" | \
    head -10 | \
    while read branch date author; do
        echo "  • $(echo $branch | sed 's/origin\///') - $date ($author)"
    done

echo ""
echo "📊 Branch Statistics:"
TOTAL_REMOTE=$(git for-each-ref --format='%(refname:short)' refs/remotes/origin | wc -l)
FEATURE_BRANCHES=$(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -E "origin/(feature/|fix/|hotfix/)" | wc -l)
print_info "Total remote branches: $TOTAL_REMOTE"
print_info "Feature branches: $FEATURE_BRANCHES"

# Recommendations
echo ""
echo "💡 Recommendations:"
if [ $FEATURE_BRANCHES -gt 10 ]; then
    print_warning "High number of feature branches ($FEATURE_BRANCHES) - consider cleanup"
fi

if [ ! -z "$OUTDATED_BRANCHES" ]; then
    print_error "Some branches are significantly behind main - needs attention"
fi

if [ ! -z "$STALE_REMOTE_BRANCHES" ]; then
    print_warning "Stale branches exist - consider archiving completed work"
fi

# Return to original branch
if [ "$CURRENT_BRANCH" != "main" ] && git show-ref --verify --quiet refs/heads/$CURRENT_BRANCH; then
    git checkout "$CURRENT_BRANCH"
    print_info "Returned to: $CURRENT_BRANCH"
fi

echo ""
print_status "Branch cleanup analysis complete!"
echo ""
echo "🎯 Best Practices:"
echo "  • Delete feature branches immediately after merge"
echo "  • Rebase long-running branches weekly"
echo "  • Close stale PRs that are no longer needed"
echo "  • Use descriptive branch names: feature/issue-123-description"