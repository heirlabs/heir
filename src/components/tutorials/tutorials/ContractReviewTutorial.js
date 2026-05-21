export default {
  id: 'contract-review',
  name: 'Contract Review',
  description: 'Review and deploy your inheritance smart contract',
  defaultDuration: 12000,
  steps: [
    {
      id: 'review-overview',
      text: "This is your final review before creating your inheritance smart contract. Take your time to verify all details - blockchain transactions are permanent and irreversible.",
      duration: 13000,
      target: '.contract-review-container',
      action: 'highlight',
      tooltip: "Final review before deploying your contract"
    },
    {
      id: 'contract-summary',
      text: "Review your contract summary: blockchain, assets, beneficiaries, inheritance rules, and activation triggers. Ensure everything matches your intentions exactly.",
      duration: 13000,
      target: '.contract-summary',
      action: 'highlight',
      tooltip: "Verify all contract parameters are correct"
    },
    {
      id: 'generated-code',
      text: "Here's the actual smart contract code that will run on the blockchain. You can review it or have a developer audit it. The code is based on audited, secure templates.",
      duration: 13000,
      target: '.generated-contract-code',
      action: 'highlight',
      tooltip: "The actual smart contract code for your inheritance"
    },
    {
      id: 'gas-estimation',
      text: "Gas estimation shows the cost to deploy your contract. Prices vary with network congestion. You can wait for lower fees or choose a different blockchain for cheaper deployment.",
      duration: 13000,
      target: '.gas-estimation',
      action: 'highlight',
      tooltip: "Deployment cost estimation and optimization"
    },
    {
      id: 'security-audit',
      text: "Our security analysis checks for common vulnerabilities and best practices. Green means your contract follows security standards and is ready for deployment.",
      duration: 12000,
      target: '.security-audit-results',
      action: 'highlight',
      tooltip: "Automated security analysis of your contract"
    },
    {
      id: 'deployment-options',
      text: "Choose deployment options: immediate deployment sends your contract to the blockchain now, while 'Save as Draft' lets you deploy later or make changes first.",
      duration: 13000,
      target: '.deployment-options',
      action: 'highlight',
      tooltip: "Deploy now or save for later deployment"
    },
    {
      id: 'backup-recovery',
      text: "Download your contract backup - this includes all settings and can restore your contract if needed. Store this file securely, separate from your regular files.",
      duration: 12000,
      target: '.backup-download',
      action: 'highlight',
      tooltip: "Backup file for contract recovery and auditing"
    },
    {
      id: 'legal-disclaimer',
      text: "Review legal disclaimers about smart contracts, inheritance law, and platform limitations. While contracts execute automatically, local laws may still apply.",
      duration: 13000,
      target: '.legal-disclaimer',
      action: 'highlight',
      tooltip: "Important legal information about smart contracts"
    },
    {
      id: 'final-confirmation',
      text: "Final confirmation requires typing 'DEPLOY' to prevent accidental deployment. This extra step ensures you're ready to commit to your inheritance plan.",
      duration: 12000,
      target: '.final-confirmation-input',
      action: 'highlight',
      tooltip: "Type DEPLOY to confirm you're ready"
    },
    {
      id: 'post-deployment',
      text: "After deployment, your contract is live on the blockchain! You'll get a contract address, transaction hash, and can start your check-in schedule immediately.",
      duration: 12000,
      target: '.post-deployment-info',
      action: 'highlight',
      tooltip: "Your contract will be active immediately after deployment"
    },
    {
      id: 'review-complete',
      text: "Perfect! You've reviewed all aspects of your inheritance contract. You're ready to deploy and secure your digital legacy. Congratulations on taking this important step!",
      duration: 12000,
      target: '.deploy-button',
      action: 'pulse',
      tooltip: "Deploy your inheritance contract to the blockchain!"
    }
  ]
};