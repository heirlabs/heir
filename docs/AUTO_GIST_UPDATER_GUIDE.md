# Automatic Gist Updater Guide

A reusable system for automatically updating a GitHub Gist with project progress reports. Perfect for tracking development milestones, commit activity, and project status.

## Overview

This system automatically generates and updates a GitHub Gist with project progress information. It runs on a schedule (every 30 minutes by default) and tracks:
- Commit counts and recent commits
- Uncommitted changes
- Project statistics
- Custom progress metrics

## Prerequisites

- GitHub CLI (`gh`) installed and authenticated
- Bash shell
- macOS (for LaunchAgent) or Linux (for cron)

## Quick Setup

### 1. Create the Update Script

Create `scripts/update-progress-gist.sh` in your project:

```bash
#!/bin/bash
# Auto-update Project Progress Report Gist
# Update GIST_ID and customize REPORT_FILE content below

set -e

# ===== CONFIGURATION =====
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GIST_ID="YOUR_GIST_ID_HERE"  # Replace with your gist ID
REPORT_FILE="/tmp/PROJECT_Progress_Report.md"
PROJECT_NAME="Your Project Name"  # Customize this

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

# ===== GENERATE REPORT =====
cat > "$REPORT_FILE" << EOF
# $PROJECT_NAME - Progress Report

**Period:** $TWO_WEEKS_AGO to $TODAY  
**Total Commits:** $COMMIT_COUNT  
**Latest Commit:** \`$LATEST_COMMIT\`  
**Uncommitted Changes:** $MODIFIED_COUNT files  
**Last Updated:** $(date "+%Y-%m-%d %H:%M:%S %Z")

---

## 📊 Statistics

| Metric | Value |
|--------|-------|
| Commits (2 weeks) | $COMMIT_COUNT |
| Uncommitted Changes | $MODIFIED_COUNT files |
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
    gh gist edit "$GIST_ID" -f "PROGRESS_REPORT.md" "$REPORT_FILE" 2>/dev/null
    echo "[$(date)] Gist updated successfully"
else
    echo "[$(date)] ERROR: gh CLI not found. Install GitHub CLI: https://cli.github.com/"
    exit 1
fi

# Cleanup
rm -f "$REPORT_FILE"
```

### 2. Make Script Executable

```bash
chmod +x scripts/update-progress-gist.sh
```

### 3. Create Initial Gist

```bash
# Create a secret gist
gh gist create scripts/update-progress-gist.sh --desc "Project Progress Report" --filename "PROGRESS_REPORT.md"

# Copy the GIST_ID from the output URL
# Example: https://gist.github.com/username/abc123def456
# GIST_ID = abc123def456
```

### 4. Update Script with GIST_ID

Edit `scripts/update-progress-gist.sh` and replace `YOUR_GIST_ID_HERE` with your actual GIST_ID.

### 5. Test the Script

```bash
./scripts/update-progress-gist.sh
```

You should see: `[timestamp] Gist updated successfully`

## Scheduling Options

### Option A: macOS LaunchAgent (Recommended for macOS)

Create `~/Library/LaunchAgents/com.yourproject.progress-gist.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.yourproject.progress-gist</string>
    
    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>/path/to/your/project/scripts/update-progress-gist.sh</string>
    </array>
    
    <key>StartInterval</key>
    <integer>1800</integer>
    
    <key>RunAtLoad</key>
    <true/>
    
    <key>StandardOutPath</key>
    <string>/tmp/progress-gist.log</string>
    
    <key>StandardErrorPath</key>
    <string>/tmp/progress-gist-error.log</string>
    
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin</string>
    </dict>
</dict>
</plist>
```

**Load the agent:**
```bash
launchctl load ~/Library/LaunchAgents/com.yourproject.progress-gist.plist
```

**Schedule Options:**
- `StartInterval`: Seconds between runs (1800 = 30 minutes)
- `RunAtLoad`: Run immediately when loaded

### Option B: Linux/Unix Cron

```bash
# Edit crontab
crontab -e

# Add this line (runs every 30 minutes):
*/30 * * * * /path/to/your/project/scripts/update-progress-gist.sh >> /tmp/progress-gist.log 2>&1
```

**Cron Schedule Examples:**
- `*/30 * * * *` - Every 30 minutes
- `0 * * * *` - Every hour
- `0 9 * * *` - Daily at 9 AM
- `0 9 * * 1` - Every Monday at 9 AM

## Customization

### Custom Report Sections

Edit the script's report generation section to add custom metrics:

```bash
# Add custom metrics
BRANCH_NAME=$(git rev-parse --abbrev-ref HEAD)
AUTHORS=$(git log --since="2 weeks ago" --format="%an" | sort -u | wc -l | tr -d ' ')

cat >> "$REPORT_FILE" << EOF
## 👥 Contributors

- **Active Authors:** $AUTHORS
- **Current Branch:** $BRANCH_NAME
EOF
```

### Multiple Gists

To update multiple gists, duplicate the update section:

```bash
# Update main progress gist
gh gist edit "$GIST_ID" -f "PROGRESS_REPORT.md" "$REPORT_FILE"

# Update separate metrics gist
METRICS_FILE="/tmp/metrics.md"
# ... generate metrics ...
gh gist edit "$METRICS_GIST_ID" -f "METRICS.md" "$METRICS_FILE"
```

### Custom Time Ranges

Change the time range by modifying the date calculation:

```bash
# Last week
ONE_WEEK_AGO=$(date -v-7d +%Y-%m-%d 2>/dev/null || date -d "7 days ago" +%Y-%m-%d)
COMMIT_COUNT=$(git log --oneline --since="1 week ago" --no-merges | wc -l | tr -d ' ')

# Last month
ONE_MONTH_AGO=$(date -v-1m +%Y-%m-%d 2>/dev/null || date -d "1 month ago" +%Y-%m-%d)
COMMIT_COUNT=$(git log --oneline --since="1 month ago" --no-merges | wc -l | tr -d ' ')
```

### Rich Formatting

Add markdown formatting for better readability:

```bash
cat >> "$REPORT_FILE" << EOF
## 🎯 Milestones

### Milestone 1.0
\`\`\`
████████████████████░░░░░ 90%
\`\`\`

### Milestone 2.0
\`\`\`
██████░░░░░░░░░░░░░░░░░░░ 25%
\`\`\`
EOF
```

## Management Commands

### macOS LaunchAgent

```bash
# Load (start)
launchctl load ~/Library/LaunchAgents/com.yourproject.progress-gist.plist

# Unload (stop)
launchctl unload ~/Library/LaunchAgents/com.yourproject.progress-gist.plist

# Check status
launchctl list | grep yourproject

# View logs
tail -f /tmp/progress-gist.log
tail -f /tmp/progress-gist-error.log
```

### Cron

```bash
# View current crontab
crontab -l

# Edit crontab
crontab -e

# Remove all jobs
crontab -r
```

### Manual Execution

```bash
# Run script manually
./scripts/update-progress-gist.sh

# Run with debug output
bash -x scripts/update-progress-gist.sh
```

## Troubleshooting

### GitHub CLI Not Found

```bash
# Install GitHub CLI
# macOS
brew install gh

# Linux
# See: https://cli.github.com/manual/installation
```

### Authentication Issues

```bash
# Authenticate GitHub CLI
gh auth login

# Check authentication status
gh auth status
```

### Gist Update Fails

1. **Check GIST_ID is correct:**
   ```bash
   gh gist view YOUR_GIST_ID --files
   ```

2. **Verify file name matches:**
   ```bash
   # The filename in the script must match the gist filename
   gh gist edit "$GIST_ID" -f "PROGRESS_REPORT.md" "$REPORT_FILE"
   ```

3. **Check permissions:**
   ```bash
   # Ensure script is executable
   ls -l scripts/update-progress-gist.sh
   chmod +x scripts/update-progress-gist.sh
   ```

### Script Not Running on Schedule

**macOS LaunchAgent:**
```bash
# Check if loaded
launchctl list | grep yourproject

# Reload if needed
launchctl unload ~/Library/LaunchAgents/com.yourproject.progress-gist.plist
launchctl load ~/Library/LaunchAgents/com.yourproject.progress-gist.plist

# Check logs for errors
cat /tmp/progress-gist-error.log
```

**Cron:**
```bash
# Verify cron is running
ps aux | grep cron

# Check cron logs (location varies by system)
# macOS: /var/log/system.log
# Linux: /var/log/cron or journalctl -u cron
```

### Path Issues

If the script can't find files, use absolute paths:

```bash
# Instead of relative paths
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"
```

## Advanced Features

### Git Branch Tracking

```bash
# Track commits per branch
BRANCHES=$(git branch -r | wc -l | tr -d ' ')
cat >> "$REPORT_FILE" << EOF
- **Active Branches:** $BRANCHES
EOF
```

### File Change Statistics

```bash
# Count files changed
FILES_CHANGED=$(git diff --name-only HEAD~7 HEAD 2>/dev/null | wc -l | tr -d ' ')
LINES_ADDED=$(git diff --shortstat HEAD~7 HEAD 2>/dev/null | awk '{print $4}' || echo "0")
LINES_DELETED=$(git diff --shortstat HEAD~7 HEAD 2>/dev/null | awk '{print $6}' || echo "0")

cat >> "$REPORT_FILE" << EOF
- **Files Changed:** $FILES_CHANGED
- **Lines Added:** $LINES_ADDED
- **Lines Deleted:** $LINES_DELETED
EOF
```

### Integration with CI/CD

Add to GitHub Actions workflow:

```yaml
name: Update Progress Gist

on:
  push:
    branches: [main]
  schedule:
    - cron: '*/30 * * * *'  # Every 30 minutes

jobs:
  update-gist:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: |
          gh auth login --with-token <<< "${{ secrets.GITHUB_TOKEN }}"
          ./scripts/update-progress-gist.sh
```

## Security Considerations

1. **Gist Visibility:**
   - Use secret gists for private information
   - Public gists are visible to everyone

2. **Credentials:**
   - Never commit API keys or tokens
   - Use environment variables for sensitive data

3. **Script Permissions:**
   - Keep script executable permissions minimal
   - Review script before running

## Example Use Cases

### 1. Development Progress Tracking
Track commits, features, and milestones automatically.

### 2. Team Dashboard
Share project status with stakeholders via gist link.

### 3. Release Notes
Auto-generate release notes from commit history.

### 4. Project Health Monitoring
Track code activity and identify stale projects.

## License

This guide and script are provided as-is. Feel free to modify and adapt for your projects.

## Contributing

Found a bug or have an improvement? Feel free to:
1. Fork the script
2. Make your changes
3. Share back with the community

---

**Last Updated:** 2026-01-21  
**Version:** 1.0
