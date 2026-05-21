export default {
  id: 'drafts',
  name: 'Draft Management',
  description: 'Learn how to manage and work with your estate plan drafts',
  defaultDuration: 9000,
  steps: [
    {
      id: 'drafts-overview',
      text: "Your drafts section contains all your work-in-progress estate plans. You can save incomplete plans, make multiple versions, and come back to finish them anytime.",
      duration: 11000,
      target: '.drafts-container',
      action: 'highlight',
      tooltip: "Manage your work-in-progress estate plans"
    },
    {
      id: 'draft-list',
      text: "Each draft shows its creation date, completion percentage, and last modified time. This helps you track your progress and find the most recent version of your work.",
      duration: 10000,
      target: '.draft-list',
      action: 'highlight',
      tooltip: "Track progress and find your latest drafts"
    },
    {
      id: 'draft-status',
      text: "Draft status indicators show completion levels: 'Started' means basic info is saved, 'In Progress' shows significant work done, 'Ready to Deploy' means everything is complete.",
      duration: 11000,
      target: '.draft-status-indicators',
      action: 'highlight',
      tooltip: "Visual indicators show completion status"
    },
    {
      id: 'resume-draft',
      text: "Click 'Continue' to resume working on any draft. You'll return to exactly where you left off, with all your previous work preserved and ready for editing.",
      duration: 10000,
      target: '.resume-draft-button',
      action: 'pulse',
      tooltip: "Resume work exactly where you left off"
    },
    {
      id: 'duplicate-draft',
      text: "Duplicate drafts to create variations of your plans. Try different beneficiary arrangements, asset allocations, or inheritance rules to see what works best for you.",
      duration: 11000,
      target: '.duplicate-draft-option',
      action: 'highlight',
      tooltip: "Create variations to compare different approaches"
    },
    {
      id: 'draft-sharing',
      text: "Share drafts with advisors, family members, or legal professionals for review and feedback. You control who sees what and can revoke access anytime.",
      duration: 11000,
      target: '.draft-sharing-options',
      action: 'highlight',
      tooltip: "Get professional or family input on your plans"
    },
    {
      id: 'draft-versions',
      text: "Keep multiple versions of your plans as you refine them. Version history lets you see changes over time and revert to previous versions if needed.",
      duration: 10000,
      target: '.draft-version-history',
      action: 'highlight',
      tooltip: "Track changes and maintain version history"
    },
    {
      id: 'draft-templates',
      text: "Convert finished drafts into templates for future use. If you have multiple wallets or want to help family members, templates speed up the process.",
      duration: 11000,
      target: '.draft-template-options',
      action: 'highlight',
      tooltip: "Create reusable templates from your completed plans"
    },
    {
      id: 'draft-export',
      text: "Export drafts for offline review or backup. You can generate PDFs for legal review or JSON files for technical analysis and record keeping.",
      duration: 10000,
      target: '.draft-export-options',
      action: 'highlight',
      tooltip: "Export drafts for offline review and backup"
    },
    {
      id: 'auto-save',
      text: "Auto-save protects your work every few seconds as you type. You'll never lose progress due to browser crashes, internet issues, or accidental navigation away.",
      duration: 10000,
      target: '.auto-save-indicator',
      action: 'highlight',
      tooltip: "Your work is automatically saved as you go"
    },
    {
      id: 'drafts-complete',
      text: "Your drafts are safe, organized, and ready to work with. Take your time perfecting your estate plans - good inheritance planning is worth the careful thought!",
      duration: 10000,
      target: '.drafts-actions',
      action: 'pulse',
      tooltip: "Your estate plans are safely saved and ready for work"
    }
  ]
};