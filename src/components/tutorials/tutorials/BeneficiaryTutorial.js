export default {
  id: 'beneficiary-management',
  name: 'Beneficiary Management',
  description: 'Learn how to add and configure your inheritance beneficiaries',
  defaultDuration: 10000,
  steps: [
    {
      id: 'beneficiary-overview',
      text: "Beneficiaries are the people who will inherit your digital assets. You can specify exactly who gets what, in what proportions, and under what conditions.",
      duration: 10000,
      target: '.beneficiary-management-container',
      action: 'highlight',
      tooltip: "Define who will inherit your digital assets"
    },
    {
      id: 'add-beneficiary',
      text: "Click 'Add Beneficiary' to start adding people to your inheritance plan. You'll need their wallet address - this is where their inherited assets will be sent.",
      duration: 10000,
      target: '.add-beneficiary-button',
      action: 'pulse',
      tooltip: "Start adding your beneficiaries here"
    },
    {
      id: 'beneficiary-details',
      text: "For each beneficiary, provide their name (for your reference), their wallet address (for receiving assets), and their relationship to you (spouse, child, friend, etc.).",
      duration: 12000,
      target: '.beneficiary-form',
      action: 'highlight',
      tooltip: "Enter beneficiary information carefully"
    },
    {
      id: 'wallet-addresses',
      text: "Wallet addresses are crucial - make sure they're correct! If you don't have someone's wallet address yet, you can help them create one or generate one for them.",
      duration: 11000,
      target: '.beneficiary-address-input',
      action: 'highlight',
      tooltip: "Double-check wallet addresses - they can't be changed after deployment"
    },
    {
      id: 'inheritance-percentages',
      text: "Assign inheritance percentages to each beneficiary. The total should add up to 100%. You can split assets evenly or assign custom percentages based on your wishes.",
      duration: 12000,
      target: '.beneficiary-percentage-input',
      action: 'highlight',
      tooltip: "Percentages determine how assets are divided"
    },
    {
      id: 'conditional-inheritance',
      text: "You can add conditions to inheritance - like age requirements, vesting periods, or specific triggers. These advanced features help protect beneficiaries and your assets.",
      duration: 12000,
      target: '.beneficiary-conditions',
      action: 'highlight',
      tooltip: "Add conditions to protect beneficiaries and assets"
    },
    {
      id: 'backup-beneficiaries',
      text: "Consider adding backup beneficiaries in case primary ones can't receive assets. This ensures your digital wealth doesn't get stuck if someone loses access to their wallet.",
      duration: 11000,
      target: '.backup-beneficiary-section',
      action: 'highlight',
      tooltip: "Backup beneficiaries prevent assets from being lost"
    },
    {
      id: 'beneficiary-verification',
      text: "We'll verify beneficiary addresses are valid and properly formatted. Invalid addresses could result in permanent loss of assets, so verification is crucial.",
      duration: 11000,
      target: '.beneficiary-verification',
      action: 'highlight',
      tooltip: "Address verification prevents permanent asset loss"
    },
    {
      id: 'beneficiary-management',
      text: "You can add, remove, or modify beneficiaries before deploying your contract. After deployment, changes require creating a new contract version or using upgrade mechanisms.",
      duration: 12000,
      target: '.beneficiary-list',
      action: 'highlight',
      tooltip: "Manage your beneficiaries before finalizing the contract"
    },
    {
      id: 'beneficiary-complete',
      text: "Excellent! Your beneficiaries are configured. Next, we'll set up the dead man's switch - the mechanism that determines when your inheritance should be activated.",
      duration: 10000,
      target: '.beneficiary-next-button',
      action: 'pulse',
      tooltip: "Continue to dead man's switch configuration"
    }
  ]
};