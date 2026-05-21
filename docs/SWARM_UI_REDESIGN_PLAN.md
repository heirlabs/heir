# Swarm UI/UX Redesign Plan

## Problem Statement
The current swarm visualization shows 23+ agents as "little characters jumbled across the screen" in a flat 4-column grid. This is cluttered, hard to navigate, and doesn't provide a clear workflow for users seeking estate planning guidance.

## Goals
1. Organize agents logically so users can easily find the right specialist
2. Create a clear consultation workflow that leads to smart contract creation
3. Enable swarm agents to drive the Contract Builder to create estates
4. Maintain the pixel art aesthetic while improving usability

---

## Current State Analysis

### UI Structure
- **SwarmLawFirm.jsx**: Main container with 6-row grid layout
- **AgentOffice.jsx**: 70px tiles with pixel art avatars
- **SwarmChat.jsx**: Slide-out panel for chat
- **SwarmStatusBar.jsx**: Session/credits management

### Current Layout
```
Row A: Lead Wealth Advisor, Estate Attorney, Tax Specialist, Trust Officer
Row B: Wealth Manager, Portfolio Manager, Family Strategist, Business Planner
Row C: Philanthropy, Private Banker, Digital Assets, Cross-Border
Row D: Insurance, Real Estate, Secular Law, Christian Advisor
Row E: Islamic Scholar, Jewish Scholar, Hindu Advisor, Chinese Advisor
Row F: Japanese Advisor, African Customary, Indigenous Law
```

### Issues
1. **Visual Clutter**: 23 agents on screen at once
2. **No Clear Entry Point**: Users don't know where to start
3. **Category Confusion**: Section labels exist but don't help navigation
4. **No Workflow Guidance**: Users must manually figure out consultation flow
5. **No Builder Integration**: Chat doesn't connect to contract creation

---

## Proposed Solution: Tabbed Category View with Guided Workflow

### New Layout Structure

```
┌─────────────────────────────────────────────────────────────────┐
│ HEIR Wealth Advisory Swarm              [Session: Active] [💰5]  │
├─────────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │        🏛️ Welcome to HEIR Advisory Swarm                    │ │
│ │                                                             │ │
│ │  I'm the Lead Wealth Advisor. I'll coordinate your         │ │
│ │  consultation and connect you with our specialists.        │ │
│ │                                                             │ │
│ │  [START CONSULTATION]                                       │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│ ┌──────┬───────────┬───────────┬────────────┬────────────────┐ │
│ │ All  │ Core Team │ Specialty │ Faith/Law  │ Build Estate   │ │
│ └──────┴───────────┴───────────┴────────────┴────────────────┘ │
│                                                                 │
│ [Tab Content: Category-filtered agent grid or build wizard]     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Tab Categories

1. **All** (23 agents): Full grid view with search/filter
2. **Core Team** (8 agents): Essential advisors for most estates
   - Lead Wealth Advisor, Estate Attorney, Tax Specialist, Trust Officer
   - Wealth Manager, Portfolio Manager, Family Strategist, Business Planner
3. **Specialty** (6 agents): Specialized services
   - Philanthropy, Private Banker, Digital Assets, Cross-Border
   - Insurance, Real Estate
4. **Faith/Law** (9 agents): Cultural and religious specialists
   - Secular, Christian, Islamic, Jewish, Hindu, Chinese, Japanese
   - African Customary, Indigenous Law
5. **Build Estate**: Direct link to Contract Builder with swarm assistance

### Agent Card Redesign

Instead of cramped 70px tiles, use larger cards with more information:

```
┌────────────────────────────────┐
│  [Pixel Avatar]  👑            │
│                                │
│  Estate Planning Attorney      │
│  ─────────────────────────     │
│  Legal documents, trusts,      │
│  probate guidance              │
│                                │
│  ● Available  [CONSULT]        │
└────────────────────────────────┘
```

Card dimensions: 200px × 180px (responsive)

### Welcome Panel / Lead Advisor Flow

New users see a centered welcome panel with the Lead Advisor:
- Brief intro message
- "Start Consultation" button → Opens chat with Lead Advisor
- Lead Advisor uses delegation patterns to route to specialists
- After consultation, prompts to "Build Your Smart Contract Estate"

### Builder Integration

New "Build Estate" tab shows a wizard preview:
```
┌──────────────────────────────────────────────────────────────┐
│ BUILD YOUR SMART CONTRACT ESTATE                             │
│                                                              │
│ Based on your consultation, we recommend:                    │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐               │
│ │ 📜 Will    │ │ 🏛️ Trust   │ │ ⚡ Smart   │               │
│ │            │ │            │ │  Contract  │               │
│ └────────────┘ └────────────┘ └────────────┘               │
│                                                              │
│ Consultation Summary:                                        │
│ • Jurisdiction: USA - California                             │
│ • Framework: Secular (Common Law)                            │
│ • Assets: 3 tokens, 2 NFTs                                   │
│ • Beneficiaries: 2 (50% each)                               │
│                                                              │
│ [BUILD SMART CONTRACT] [GENERATE DOCUMENTS]                  │
└──────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Phase 1: Refactor SwarmLawFirm.jsx (UI Restructure)

**Changes:**
1. Add tab navigation state: `selectedTab: 'all' | 'core' | 'specialty' | 'faith' | 'build'`
2. Create `AgentCategory.jsx` component for tabbed views
3. Create `SwarmWelcome.jsx` component for intro panel
4. Update grid layout to support larger cards
5. Make agent grid responsive (2-4 columns based on viewport)

**Files to modify:**
- `src/components/swarm/SwarmLawFirm.jsx`

**Files to create:**
- `src/components/swarm/SwarmTabs.jsx`
- `src/components/swarm/SwarmWelcome.jsx`
- `src/components/swarm/SwarmBuildPanel.jsx`

### Phase 2: Redesign AgentOffice.jsx (Larger Cards)

**Changes:**
1. Increase card size to 200x180px
2. Add role description below name
3. Add prominent "Consult" button
4. Improve status indicator visibility
5. Add hover animation polish

**Files to modify:**
- `src/components/swarm/AgentOffice.jsx`

### Phase 3: Add Builder Integration Tools

**Backend changes:**
Add new tool handlers to `swarmToolExecutor.js`:
- `swarm_create_estate_draft`: Creates a new ContractBuilder draft from consultation
- `swarm_update_beneficiaries`: Updates draft beneficiaries
- `swarm_set_inheritance_rules`: Sets inheritance template
- `swarm_configure_switch`: Configures dead man's switch
- `swarm_launch_builder`: Opens ContractBuilder with pre-filled data

**Frontend changes:**
- Add `useSwarmBuilder.js` hook for builder state management
- Update `SwarmChat.jsx` to detect builder tool calls
- Create `SwarmBuildPanel.jsx` for draft preview and launch

**Files to modify:**
- `server/services/swarmToolExecutor.js`
- `src/components/swarm/SwarmChat.jsx`

**Files to create:**
- `src/components/swarm/useSwarmBuilder.js`
- `src/components/swarm/SwarmBuildPanel.jsx`

### Phase 4: Update Agent System Prompts

**Changes:**
Update agent prompts to:
1. Naturally guide users toward estate creation
2. Use builder tools to capture requirements
3. Provide summaries suitable for contract generation

**Files to modify:**
- `server/routes/swarm.js` (getAgentSystemPrompt function)

---

## Agent Categories Definition

```javascript
const AGENT_CATEGORIES = {
  core: [
    'lead_wealth_advisor',
    'estate_attorney',
    'tax_specialist',
    'trust_officer',
    'wealth_manager',
    'portfolio_manager',
    'family_wealth_strategist',
    'business_succession_planner'
  ],
  specialty: [
    'philanthropy_advisor',
    'private_banker',
    'digital_assets_specialist',
    'cross_border_specialist',
    'insurance_specialist',
    'real_estate_specialist'
  ],
  faith: [
    'secular_advisor',
    'christian_advisor',
    'islamic_scholar',
    'jewish_scholar',
    'hindu_advisor',
    'chinese_advisor',
    'japanese_advisor',
    'african_customary_advisor',
    'indigenous_advisor'
  ]
};
```

---

## New Tool Specifications

### swarm_create_estate_draft
Creates a new estate planning draft from consultation data.

```javascript
{
  tool: 'swarm_create_estate_draft',
  params: {
    jurisdiction: 'usa-ca',
    framework: 'secular',
    assets: [],
    beneficiaries: [],
    inheritanceTemplate: { type: 'perCapita' }
  }
}
```

### swarm_update_beneficiaries
Adds or updates beneficiaries in the current draft.

```javascript
{
  tool: 'swarm_update_beneficiaries',
  params: {
    action: 'add' | 'update' | 'remove',
    beneficiary: {
      name: 'string',
      relationship: 'string',
      percentage: number
    }
  }
}
```

### swarm_launch_builder
Opens the Contract Builder with the current draft.

```javascript
{
  tool: 'swarm_launch_builder',
  params: {
    draftId: 'string',
    step: 1-7 // Optional: which step to open
  }
}
```

---

## Responsive Design Considerations

### Desktop (>1200px)
- 4 agent cards per row
- Chat panel fixed at 400px width
- Full welcome panel

### Tablet (768-1200px)
- 3 agent cards per row
- Chat panel as overlay modal
- Compact welcome panel

### Mobile (<768px)
- 2 agent cards per row
- Full-screen chat modal
- Stacked tab navigation

---

## Success Metrics

1. **User can find relevant agent in <10 seconds** (vs current ~30s scanning)
2. **Clear path from consultation to contract creation**
3. **Reduced cognitive load** (4-9 agents visible at once vs 23)
4. **Draft can be created entirely from swarm conversation**
5. **Mobile usability significantly improved**

---

## Implementation Order

1. ✅ Fix agent rendering bug (completed)
2. Create SwarmTabs.jsx component
3. Create SwarmWelcome.jsx component
4. Refactor SwarmLawFirm.jsx with tabs
5. Redesign AgentOffice.jsx cards
6. Add builder tools to swarmToolExecutor.js
7. Create SwarmBuildPanel.jsx
8. Update agent system prompts
9. Test complete workflow
10. Deploy and verify in production

---

## Estimated Scope

- **New files**: 4
- **Modified files**: 5
- **New tools to implement**: 5
- **Responsive breakpoints**: 3
