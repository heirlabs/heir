#!/bin/bash

# Emergency Rollback Script
# Provides tested rollback procedures for production emergencies

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${RED}🚨 HEIR.ES EMERGENCY ROLLBACK SYSTEM 🚨${NC}"
echo ""

# Function to log rollback actions
log_action() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" >> rollback.log
    echo -e "$1"
}

# Function to create rollback branch
create_rollback_branch() {
    local target_commit="$1"
    local incident_id="$2"
    local rollback_branch="emergency-rollback-$incident_id-$(date +%Y%m%d-%H%M%S)"
    
    log_action "${BLUE}🔧 Creating rollback branch: $rollback_branch${NC}"
    
    # Create rollback branch from target commit
    git checkout -b "$rollback_branch" "$target_commit"
    
    # Push rollback branch
    git push -u origin "$rollback_branch"
    
    echo "$rollback_branch"
}

# Function to validate rollback target
validate_rollback_target() {
    local commit="$1"
    
    log_action "${BLUE}🔍 Validating rollback target: $commit${NC}"
    
    # Check if commit exists
    if ! git cat-file -e "$commit^{commit}" 2>/dev/null; then
        log_action "${RED}❌ Invalid commit: $commit${NC}"
        exit 1
    fi
    
    # Show commit details
    log_action "${BLUE}📋 Rollback target details:${NC}"
    git show --stat --format="  Commit: %H%n  Author: %an%n  Date: %ad%n  Message: %s" "$commit"
    
    # Check if target is in main branch history
    if ! git merge-base --is-ancestor "$commit" HEAD; then
        log_action "${YELLOW}⚠️ WARNING: Target commit is not in current branch history${NC}"
        read -p "Continue anyway? [y/N]: " confirm
        if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
}

# Function to test rollback candidate
test_rollback_candidate() {
    local test_branch="$1"
    
    log_action "${BLUE}🧪 Testing rollback candidate: $test_branch${NC}"
    
    # Switch to test branch
    git checkout "$test_branch"
    
    # Install dependencies
    log_action "${BLUE}📦 Installing dependencies...${NC}"
    if ! npm ci; then
        log_action "${RED}❌ Dependency installation failed${NC}"
        return 1
    fi
    
    # Run critical tests
    log_action "${BLUE}🔍 Running critical stability checks...${NC}"
    
    # Lint check
    if ! npm run lint --silent; then
        log_action "${RED}❌ Lint check failed on rollback candidate${NC}"
        return 1
    fi
    
    # Build check
    if ! npm run build --silent; then
        log_action "${RED}❌ Build check failed on rollback candidate${NC}"
        return 1
    fi
    
    # Test check (allow some failures for emergency rollbacks)
    if ! npm test --silent; then
        log_action "${YELLOW}⚠️ Some tests failed on rollback candidate${NC}"
        log_action "${YELLOW}💡 This may be acceptable for emergency rollback${NC}"
        read -p "Continue despite test failures? [y/N]: " confirm
        if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
            return 1
        fi
    fi
    
    log_action "${GREEN}✅ Rollback candidate passed basic stability tests${NC}"
    return 0
}

# Function to execute rollback
execute_rollback() {
    local rollback_branch="$1"
    local incident_id="$2"
    local bypass_protection="$3"
    
    log_action "${RED}🚨 EXECUTING EMERGENCY ROLLBACK${NC}"
    log_action "${RED}Incident ID: $incident_id${NC}"
    log_action "${RED}Rollback branch: $rollback_branch${NC}"
    
    # Final confirmation
    echo ""
    echo -e "${RED}⚠️  FINAL CONFIRMATION REQUIRED ⚠️${NC}"
    echo -e "${RED}This will force-update the main branch to rollback state${NC}"
    echo -e "${RED}All commits after the rollback point will need to be re-applied${NC}"
    echo ""
    read -p "Type 'EMERGENCY ROLLBACK' to confirm: " confirmation
    
    if [ "$confirmation" != "EMERGENCY ROLLBACK" ]; then
        log_action "${YELLOW}❌ Rollback cancelled - confirmation not provided${NC}"
        exit 1
    fi
    
    # Execute rollback
    log_action "${RED}🔄 Executing rollback to main branch...${NC}"
    
    # Checkout main and reset to rollback branch
    git checkout main
    git reset --hard "$rollback_branch"
    
    # Force push (bypass protection if flag set)
    if [ "$bypass_protection" = "true" ]; then
        log_action "${RED}⚠️ Bypassing branch protection for emergency rollback${NC}"
        git push --force-with-lease origin main
    else
        log_action "${RED}🔒 Pushing rollback (may fail due to branch protection)${NC}"
        if ! git push origin main; then
            log_action "${RED}❌ Push failed - branch protection active${NC}"
            log_action "${YELLOW}💡 Use admin privileges or --bypass-protection flag${NC}"
            log_action "${YELLOW}💡 Or create hotfix PR from rollback branch${NC}"
            exit 1
        fi
    fi
    
    log_action "${GREEN}✅ Emergency rollback completed${NC}"
    
    # Create incident tracking issue
    create_post_rollback_issue "$incident_id" "$rollback_branch"
}

# Function to create post-rollback tracking
create_post_rollback_issue() {
    local incident_id="$1"
    local rollback_branch="$2"
    
    log_action "${BLUE}📝 Creating post-rollback tracking issue${NC}"
    
    local issue_body="# Emergency Rollback - Incident $incident_id

## Rollback Details
- **Executed**: $(date '+%Y-%m-%d %H:%M:%S')
- **Rollback Branch**: $rollback_branch
- **Operator**: $(git config user.name)
- **Commit**: $(git rev-parse HEAD)

## Required Follow-up Actions
- [ ] Root cause analysis of the incident
- [ ] Identify which commits were rolled back
- [ ] Plan for re-applying rolled-back changes (if applicable)
- [ ] Update monitoring/alerting to prevent recurrence
- [ ] Post-incident review meeting
- [ ] Update rollback procedures based on learnings

## Rolled Back Changes
$(git log --oneline $rollback_branch..HEAD~1 2>/dev/null || echo 'No commits rolled back')

## Next Steps
1. **Immediate**: Monitor system stability after rollback
2. **Short-term**: Analyze root cause and plan fixes
3. **Long-term**: Implement preventive measures

This issue tracks the emergency rollback and required follow-up actions."

    # Create GitHub issue if CLI available
    if command -v gh > /dev/null; then
        if gh issue create --title "Emergency Rollback - Incident $incident_id" --body "$issue_body" --label "incident,rollback,critical"; then
            log_action "${GREEN}✅ Created tracking issue${NC}"
        else
            log_action "${YELLOW}⚠️ Could not create GitHub issue automatically${NC}"
        fi
    fi
    
    # Save issue content locally
    echo "$issue_body" > "incident-$incident_id-rollback.md"
    log_action "${BLUE}📄 Saved incident details to incident-$incident_id-rollback.md${NC}"
}

# Main rollback workflow
main() {
    # Check if we're in git repository
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        echo -e "${RED}❌ Not in a git repository${NC}"
        exit 1
    fi
    
    # Initialize log
    log_action "${BLUE}🚨 Emergency rollback initiated${NC}"
    
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --target)
                TARGET_COMMIT="$2"
                shift 2
                ;;
            --incident)
                INCIDENT_ID="$2"
                shift 2
                ;;
            --bypass-protection)
                BYPASS_PROTECTION="true"
                shift
                ;;
            --test-only)
                TEST_ONLY="true"
                shift
                ;;
            --list-recent)
                echo -e "${BLUE}📋 Recent commits (potential rollback targets):${NC}"
                git log --oneline -20
                exit 0
                ;;
            --help)
                cat << EOF
Emergency Rollback Script - Usage:

./emergency-rollback.sh [OPTIONS]

OPTIONS:
  --target COMMIT         Target commit to rollback to (required)
  --incident ID          Incident identifier for tracking
  --bypass-protection    Bypass branch protection (requires admin)
  --test-only           Only test rollback candidate, don't execute
  --list-recent         Show recent commits as rollback targets
  --help               Show this help message

EXAMPLES:
  # Show recent commits
  ./emergency-rollback.sh --list-recent
  
  # Test rollback to specific commit
  ./emergency-rollback.sh --target abc123 --incident INC-001 --test-only
  
  # Execute emergency rollback
  ./emergency-rollback.sh --target abc123 --incident INC-001
  
  # Emergency rollback with admin bypass
  ./emergency-rollback.sh --target abc123 --incident INC-001 --bypass-protection

EMERGENCY PROCEDURE:
1. Identify stable commit to rollback to
2. Test rollback candidate (--test-only)
3. Execute rollback with incident tracking
4. Monitor system stability
5. Follow up with root cause analysis

EOF
                exit 0
                ;;
            *)
                log_action "${RED}❌ Unknown option: $1${NC}"
                echo "Use --help for usage information"
                exit 1
                ;;
        esac
    done
    
    # Require target commit
    if [ -z "$TARGET_COMMIT" ]; then
        log_action "${RED}❌ Target commit required${NC}"
        echo "Use --target COMMIT to specify rollback target"
        echo "Use --list-recent to see available targets"
        echo "Use --help for full usage information"
        exit 1
    fi
    
    # Generate incident ID if not provided
    if [ -z "$INCIDENT_ID" ]; then
        INCIDENT_ID="AUTO-$(date +%Y%m%d-%H%M%S)"
        log_action "${YELLOW}💡 Generated incident ID: $INCIDENT_ID${NC}"
    fi
    
    # Validate rollback target
    validate_rollback_target "$TARGET_COMMIT"
    
    # Create rollback branch
    ROLLBACK_BRANCH=$(create_rollback_branch "$TARGET_COMMIT" "$INCIDENT_ID")
    
    # Test rollback candidate
    if ! test_rollback_candidate "$ROLLBACK_BRANCH"; then
        log_action "${RED}❌ Rollback candidate failed tests${NC}"
        log_action "${YELLOW}💡 Consider different rollback target or accept risks${NC}"
        exit 1
    fi
    
    # If test-only mode, exit here
    if [ "$TEST_ONLY" = "true" ]; then
        log_action "${GREEN}✅ Rollback candidate testing completed${NC}"
        log_action "${BLUE}💡 Use same command without --test-only to execute${NC}"
        exit 0
    fi
    
    # Execute rollback
    execute_rollback "$ROLLBACK_BRANCH" "$INCIDENT_ID" "$BYPASS_PROTECTION"
    
    log_action "${GREEN}🎉 Emergency rollback procedure completed${NC}"
    log_action "${YELLOW}📋 Review incident-$INCIDENT_ID-rollback.md for follow-up actions${NC}"
}

# Run main function with all arguments
main "$@"