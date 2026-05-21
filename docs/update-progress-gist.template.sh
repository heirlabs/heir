#!/bin/bash
# Auto-update Project Progress Report Gist
# Template script - customize for your project
#
# Setup:
# 1. Copy this file to scripts/update-progress-gist.sh
# 2. Update GIST_ID below
# 3. Customize PROJECT_NAME
# 4. Make executable: chmod +x scripts/update-progress-gist.sh
# 5. Test: ./scripts/update-progress-gist.sh

set -e

# ===== CONFIGURATION =====
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GIST_ID="YOUR_GIST_ID_HERE"  # Replace with your gist ID from: gh gist create
REPORT_FILE="/tmp/PROJECT_Progress_Report.md"
PROJECT_NAME="Your Project Name"  # Customize this
GIST_FILENAME="PROGRESS_REPORT.md"  # Filename in the gist

cd "$REPO_DIR"

# Fetch latest changes
git fetch origin --quiet 2>/dev/null || true

# Get date range
TODAY=$(date +%Y-%m-%d)
TWO_WEEKS_AGO=$(date -v-14d +%Y-%m-%d 2>/dev/null || date -d "14 days ago" +%Y-%m-%d)

# Count commits
COMMIT_COUNT=$(git log --oneline --since="2 weeks ago" --no-merges 2>/dev/null | wc -l | tr -d ' ')

# Get latest commit info
LATEST_COMMIT=$(git log -1 --format="%h - %s (%ar)" 2>/dev/null || echo "Unknown")

# Count modified files in working tree
MODIFIED_COUNT=$(git status --short 2>/dev/null | wc -l | tr -d ' ')

# Get current branch
BRANCH_NAME=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "unknown")

# ===== GENERATE REPORT =====
cat > "$REPORT_FILE" << EOF
# $PROJECT_NAME - Progress Report

**Period:** $TWO_WEEKS_AGO to $TODAY  
**Total Commits:** $COMMIT_COUNT  
**Latest Commit:** \`$LATEST_COMMIT\`  
**Uncommitted Changes:** $MODIFIED_COUNT files  
**Current Branch:** \`$BRANCH_NAME\`  
**Last Updated:** $(date "+%Y-%m-%d %H:%M:%S %Z")

---

## 📊 Statistics

| Metric | Value |
|--------|-------|
| Commits (2 weeks) | $COMMIT_COUNT |
| Uncommitted Changes | $MODIFIED_COUNT files |
| Current Branch | $BRANCH_NAME |
| Repository | $(basename "$REPO_DIR") |

---

## 📝 Recent Commits

\`\`\`
EOF

# Add recent commits
git log --oneline --since="2 weeks ago" --no-merges -20 >> "$REPORT_FILE" 2>/dev/null || echo "Unable to fetch commits"

cat >> "$REPORT_FILE" << EOF
\`\`\`

---

## ✅ Completed Features

<!-- Add your completed features here -->
- Feature 1
- Feature 2

## 🔄 In Progress

<!-- Add your in-progress items here -->
- Task 1
- Task 2

## 📋 Planned

<!-- Add your planned items here -->
- Future task 1
- Future task 2

---

*Auto-generated progress report. Updates every 30 minutes.*  
*Repository: $(basename "$REPO_DIR")*
EOF

# Update the gist
if command -v gh &> /dev/null; then
    if [ "$GIST_ID" = "YOUR_GIST_ID_HERE" ]; then
        echo "[$(date)] ERROR: Please set GIST_ID in the script"
        exit 1
    fi
    
    gh gist edit "$GIST_ID" -f "$GIST_FILENAME" "$REPORT_FILE" 2>/dev/null
    echo "[$(date)] Gist updated successfully"
else
    echo "[$(date)] ERROR: gh CLI not found. Install GitHub CLI: https://cli.github.com/"
    exit 1
fi

# Cleanup
rm -f "$REPORT_FILE"
