#!/bin/bash
# Auto-update HEIR.ES Progress Report Gist
# Cron: */30 * * * * /Users/futjr/heir/site/scripts/update-progress-gist.sh

set -e

REPO_DIR="/Users/futjr/heir/site"
GIST_ID="2a91494c58b3fff27e88e10b3f4454d4"
REPORT_FILE="/tmp/HEIR_ES_Progress_Report.md"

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

# Generate the report
cat > "$REPORT_FILE" << 'HEADER'
# HEIR.ES - 2-Week Progress Report

HEADER

cat >> "$REPORT_FILE" << EOF
**Period:** $TWO_WEEKS_AGO to $TODAY  
**Total Commits:** $COMMIT_COUNT  
**Latest Commit:** \`$LATEST_COMMIT\`  
**Uncommitted Changes:** $MODIFIED_COUNT files  
**Last Updated:** $(date "+%Y-%m-%d %H:%M:%S %Z")

---

## ✅ Completed

### Authentication & User System
- [x] Logto authentication infrastructure with dual-auth middleware and feature flags
- [x] Custom Logto BYOUI sign-in page with branded CSS
- [x] X (Twitter) OAuth authentication integration
- [x] Apple Sign-In implementation and redirect URI fixes
- [x] Google OAuth callback handling with referral flow support
- [x] User migration script from legacy to Logto
- [x] 100 points signup bonus for new users
- [x] Profile button and sign-in redirect fixes

### Early Access & Waitlist System
- [x] Early Access landing page with animated rotating text hero
- [x] VIP early access waitlist flow at \`/vip\` and \`/early-vip\`
- [x] WalletConnect login option for early access pages
- [x] Referral dashboard with visitor vs owner views
- [x] Username claim/check endpoints
- [x] Referral stats hidden for non-authenticated users
- [x] Admin dashboard at \`/early-admin\` for configured admin email domain

### Wealth Advisor Swarm (AI Agents)
- [x] 15 specialized AI wealth advisor characters
- [x] Pixel art law firm visualization (\`SwarmLawFirm.jsx\`)
- [x] Real-time WebSocket swarm communication with graceful degradation
- [x] Swarm credits system with Stripe integration
- [x] SwarmChat component for multi-agent conversations
- [x] Onboarding guide at \`/resources/swarm-onboarding\`

### DeFAI Platform Integration \`[MILESTONE 2.0]\`
- [x] Growth components: \`ChainSelector\`, \`WealthGrowthCard\`, \`StakingWidget\`, \`AIAgentStatus\`
- [x] \`/grow\` routes: Workspace, Portfolio, Staking, Agent pages
- [x] \`defai-bridge.js\` server route for multi-chain bridging
- [x] Dashboard integration with WealthGrowthCard
- [x] DeFAI service integration layer

### Solidity Contracts (Base EVM)
- [x] \`HeirStaking.sol\` - ported from Solana defai_staking
- [x] \`HeirEstate.sol\` - ported from Solana defai_estate
- [x] \`MockHeirToken.sol\` - for testnet development
- [x] Hardhat configuration for Base Sepolia/Mainnet

### Stripe Payments
- [x] Complete Stripe setup with corrected API keys
- [x] Timer Reset Credits: \$4.99 / \$22.99 / \$44.99
- [x] Subscription plans: Basic / Family / Estate
- [x] Apple Pay / Google Pay integration
- [x] Webhook handlers for payment events
- [x] Premium username payment flow

### Heir Skill Knowledge Base
- [x] 10 complete legal framework documents (Islamic, Jewish, Hindu, Common Law, etc.)
- [x] 200+ jurisdiction JSON files
- [x] Calculation scripts: Islamic Faraid, Civil Law Legitime, etc.
- [x] Professional resources and complex scenario guides

### iOS & Mobile
- [x] Universal links with \`apple-app-site-association\`
- [x] iOS magic link deep link scheme (\`heir://\`)
- [x] iOS waitlist and referral system
- [x] Memoir family tree supercharge

### Android
- [x] UI/UX overhaul with premium design system
- [x] CI/CD pipeline with Play Store publishing
- [x] Logto integration

### Security & Infrastructure
- [x] 18 security vulnerabilities addressed
- [x] CSRF protection improvements
- [x] Rate limiter and Buffer polyfill fixes

---

## 🔄 In Progress

### DeFAI Integration (Phases 3-5)
- [ ] Port \`HeirSwap.sol\` (token-to-NFT exchange)
- [ ] \`HeirTokenBridge.sol\` (Wormhole integration)
- [ ] Deploy to Base Sepolia testnet
- [ ] Backend contract integration
- [ ] Multi-chain estate verification

### AI Agents
- [ ] Extend \`plugin-heir\` with DeFAI trading actions
- [ ] DEFAIza trading capabilities integration

### Heir Skill Expansion
- [ ] Additional jurisdiction data files
- [ ] Actuarial resources
- [ ] USA state-specific rules

### MCP Server
- [ ] MCP routes implementation
- [ ] Heir MCP integration

---

## 📋 Planned TODO

### DeFAI - Remaining Phases
| Phase | Task | Status |
|-------|------|--------|
| 3 | Deploy HeirSwap.sol | Pending |
| 3 | Deploy HeirTokenBridge.sol | Pending |
| 4 | Backend integration | Pending |
| 5 | AI agent DeFAI extension | Pending |

### ElizaOS Integration
- [ ] Deploy ElizaOS on Railway
- [ ] Beneficiary extraction actions
- [ ] EstateInterviewEliza component
- [ ] Staged rollout (10% → 100%)

### Midnight Blockchain
- [ ] Vault migration service
- [ ] ZK verifier contracts

---

## 📊 Statistics

| Metric | Value |
|--------|-------|
| Commits (2 weeks) | $COMMIT_COUNT |
| Uncommitted Changes | $MODIFIED_COUNT files |
| Milestone 1.0 | 90% |
| Milestone 2.0 | 25% |

---

## 📝 Recent Commits

\`\`\`
EOF

# Add recent commits
git log --oneline --since="2 weeks ago" --no-merges -20 >> "$REPORT_FILE" 2>/dev/null || echo "Unable to fetch commits"

cat >> "$REPORT_FILE" << 'EOF'
```

---

*Auto-generated progress report. Updates every 30 minutes.*  
*Repository: heir/site*
EOF

# Update the gist
if command -v gh &> /dev/null; then
    gh gist edit "$GIST_ID" -f "PROGRESS_REPORT_JAN_2026.md" "$REPORT_FILE" 2>/dev/null
    echo "[$(date)] Gist updated successfully"
else
    echo "[$(date)] ERROR: gh CLI not found"
    exit 1
fi

# Cleanup
rm -f "$REPORT_FILE"
