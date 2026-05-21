export default {
  id: 'dashboard',
  name: 'Dashboard Overview',
  description: 'Learn how to navigate your digital legacy command center',
  defaultDuration: 8000,
  steps: [
    {
      id: 'welcome',
      text: "Welcome to your digital legacy command center! I'm your AI assistant, and I'll guide you through securing your inheritance for your beneficiaries.",
      duration: 8000,
      target: '.dashboard-header',
      action: 'highlight',
      tooltip: "This is your main dashboard where you'll manage your digital estate"
    },
    {
      id: 'overview',
      text: 'These cards show your estate overview. You can see your total estate value, active smart contracts, draft plans, and your overall legacy completion progress.',
      duration: 9000,
      target: '.dashboard-overview-stats',
      action: 'highlight',
      tooltip: "Key metrics about your estate planning progress"
    },
    {
      id: 'quick-actions',
      text: 'The Quick Actions bar gives you one-click access to the most common tasks. Create new plans, view drafts, write your memoir, and perform weekly check-ins.',
      duration: 9000,
      target: '.dashboard-quick-actions',
      action: 'highlight',
      tooltip: "Quick access to your most important actions"
    },
    {
      id: 'new-plan',
      text: "Ready to create your first inheritance plan? Click the 'New Plan' button to start our guided wizard. I'll walk you through every step.",
      duration: 8000,
      target: '.dashboard-new-plan-button',
      action: 'pulse',
      tooltip: "Start here to create your first inheritance plan"
    },
    {
      id: 'wallet',
      text: 'Connect and link your crypto wallets here. This allows us to track your digital assets and ensure they are properly included in your inheritance planning.',
      duration: 9000,
      target: '.dashboard-wallet-section',
      action: 'highlight',
      tooltip: "Manage your connected wallets and digital assets"
    },
    {
      id: 'contracts',
      text: 'View and manage your deployed smart contracts here. These are your active inheritance plans on the blockchain, automatically executing according to your wishes.',
      duration: 9000,
      target: '.dashboard-contracts-section',
      action: 'highlight',
      tooltip: "Your active smart contracts on the blockchain"
    },
    {
      id: 'drafts',
      text: 'Access your saved estate plan drafts here. You can continue working on unfinished plans or review your progress at any time.',
      duration: 8000,
      target: '.dashboard-drafts-section',
      action: 'highlight',
      tooltip: "Your saved and work-in-progress plans"
    },
    {
      id: 'conclusion',
      text: "That's the overview! When you're ready, click 'New Plan' to start securing your digital legacy. I'll be here to help every step of the way.",
      duration: 9000,
      target: '.dashboard-new-plan-button',
      action: 'pulse',
      tooltip: "Ready to get started? Click here!"
    }
  ]
};