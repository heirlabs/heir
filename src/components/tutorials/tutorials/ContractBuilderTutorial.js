export default {
  id: 'contract-builder',
  name: 'Contract Builder Wizard',
  description: 'Complete walkthrough of creating your inheritance smart contract',
  defaultDuration: 10000,
  steps: [
    {
      id: 'wizard-welcome',
      text: "Welcome to the Contract Builder! This wizard will guide you through creating a secure smart contract for your digital inheritance. We'll go step by step to ensure everything is set up correctly.",
      duration: 10000,
      target: '.contract-builder-header',
      action: 'highlight',
      tooltip: "The Contract Builder creates secure inheritance smart contracts"
    },
    {
      id: 'blockchain-step',
      text: "First, choose your blockchain. Ethereum is the most secure and widely supported, while other chains may offer lower fees. Your choice affects where your contract will live and operate.",
      duration: 12000,
      target: '.blockchain-selection-step',
      action: 'highlight',
      tooltip: "Step 1: Choose where your contract will be deployed"
    },
    {
      id: 'assets-step',
      text: "Next, add your digital assets. You can include cryptocurrency, tokens, NFTs, and other blockchain assets. Be thorough - only assets you specify here will be included in your inheritance.",
      duration: 12000,
      target: '.asset-input-step',
      action: 'highlight',
      tooltip: "Step 2: Specify which assets to include in your inheritance"
    },
    {
      id: 'inheritance-rules',
      text: "Now set your inheritance rules. Choose from common law, civil law, Islamic law, or create custom rules. These determine how your assets are distributed among beneficiaries.",
      duration: 12000,
      target: '.inheritance-template-step',
      action: 'highlight',
      tooltip: "Step 3: Set the legal framework for asset distribution"
    },
    {
      id: 'estate-interview',
      text: "The estate interview helps our AI understand your specific situation and family dynamics. This ensures your contract reflects your personal wishes and circumstances.",
      duration: 11000,
      target: '.estate-interview-step',
      action: 'highlight',
      tooltip: "Step 4: Personalize your plan with family context"
    },
    {
      id: 'beneficiaries',
      text: "Add your beneficiaries - the people who will inherit your assets. You can specify percentages, relationships, and special conditions for each person.",
      duration: 11000,
      target: '.beneficiary-management-step',
      action: 'highlight',
      tooltip: "Step 5: Define who inherits your digital assets"
    },
    {
      id: 'dead-mans-switch',
      text: "Set up your dead man's switch - this determines how the system knows when to activate inheritance. You can choose timeout periods, verification methods, or oracle-based triggers.",
      duration: 12000,
      target: '.dead-mans-switch-step',
      action: 'highlight',
      tooltip: "Step 6: Configure inheritance activation triggers"
    },
    {
      id: 'review-generate',
      text: "Finally, review all your settings and generate your smart contract. You'll see the actual code, gas estimates, and have the option to deploy immediately or save as a draft.",
      duration: 12000,
      target: '.review-generate-step',
      action: 'highlight',
      tooltip: "Step 7: Review and create your inheritance contract"
    },
    {
      id: 'navigation-help',
      text: "Use the step navigation at the bottom to move between sections. Your progress is automatically saved, so you can return anytime to continue where you left off.",
      duration: 10000,
      target: '.wizard-navigation',
      action: 'highlight',
      tooltip: "Navigation controls and progress tracking"
    },
    {
      id: 'completion',
      text: "You're ready to create your inheritance contract! Take your time with each step - this is an important document that protects your digital legacy.",
      duration: 9000,
      target: '.wizard-container',
      action: 'highlight',
      tooltip: "Ready to secure your digital legacy!"
    }
  ]
};