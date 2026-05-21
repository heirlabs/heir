export default {
  id: 'asset-input',
  name: 'Asset Management',
  description: 'Learn how to add and manage your digital assets for inheritance',
  defaultDuration: 10000,
  steps: [
    {
      id: 'asset-overview',
      text: "This is where you specify which digital assets to include in your inheritance. Be thorough - only assets you add here will be passed to your beneficiaries.",
      duration: 10000,
      target: '.asset-input-container',
      action: 'highlight',
      tooltip: "Add all digital assets you want to include in your inheritance"
    },
    {
      id: 'asset-types',
      text: "You can add three types of assets: Native coins (like ETH, BTC), Tokens (like USDC, LINK), and NFTs (unique digital collectibles). Each type has different requirements.",
      duration: 12000,
      target: '.asset-type-selector',
      action: 'highlight',
      tooltip: "Choose from coins, tokens, or NFTs"
    },
    {
      id: 'native-coins',
      text: "Native coins are the main currency of each blockchain - like Ethereum (ETH) or Bitcoin (BTC). Simply specify the amount you want to include in your inheritance.",
      duration: 11000,
      target: '.native-coin-input',
      action: 'highlight',
      tooltip: "Add native blockchain currencies"
    },
    {
      id: 'token-contracts',
      text: "For tokens, you'll need the contract address - this identifies the specific token. Popular tokens like USDC and USDT are pre-loaded for convenience.",
      duration: 11000,
      target: '.token-contract-input',
      action: 'highlight',
      tooltip: "Use contract addresses to specify tokens"
    },
    {
      id: 'nft-assets',
      text: "NFTs require both a contract address and token ID. You can also specify entire collections or specific pieces. Each NFT is unique and individually transferable.",
      duration: 12000,
      target: '.nft-input-section',
      action: 'highlight',
      tooltip: "Add individual NFTs or entire collections"
    },
    {
      id: 'asset-validation',
      text: "We'll automatically validate your assets and show current values when possible. Make sure all addresses are correct - blockchain transactions are irreversible.",
      duration: 11000,
      target: '.asset-validation-display',
      action: 'highlight',
      tooltip: "Asset validation ensures accuracy before deployment"
    },
    {
      id: 'percentage-allocation',
      text: "For each asset, specify what percentage goes to your inheritance contract. You might want to keep some assets accessible while including others in inheritance.",
      duration: 12000,
      target: '.asset-percentage-input',
      action: 'highlight',
      tooltip: "Choose how much of each asset to include"
    },
    {
      id: 'multi-chain-assets',
      text: "If you have assets on multiple blockchains, you'll need separate contracts for each chain. Each blockchain operates independently.",
      duration: 10000,
      target: '.multi-chain-info',
      action: 'highlight',
      tooltip: "Each blockchain requires its own inheritance contract"
    },
    {
      id: 'asset-review',
      text: "Review your asset list carefully. You can add, remove, or modify assets anytime before deploying your contract. Once deployed, changes require a new contract version.",
      duration: 11000,
      target: '.asset-review-list',
      action: 'highlight',
      tooltip: "Double-check your asset list before proceeding"
    },
    {
      id: 'next-step',
      text: "Perfect! Your assets are configured. Next, we'll set up how these assets should be distributed among your beneficiaries according to your chosen inheritance rules.",
      duration: 10000,
      target: '.asset-next-button',
      action: 'pulse',
      tooltip: "Continue to inheritance rules and beneficiary setup"
    }
  ]
};