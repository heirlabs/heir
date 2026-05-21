export default {
  id: 'wallet-connection',
  name: 'Wallet Connection',
  description: 'Learn how to connect and manage your crypto wallets',
  defaultDuration: 9000,
  steps: [
    {
      id: 'wallet-overview',
      text: "Connecting your wallet is the first step to managing your digital assets. Your wallet holds your cryptocurrencies, tokens, and NFTs that can be included in your inheritance plan.",
      duration: 10000,
      target: '.wallet-connect-section',
      action: 'highlight',
      tooltip: "Connect your wallet to access your digital assets"
    },
    {
      id: 'connect-button',
      text: "Click the 'Connect Wallet' button to start. You'll see a list of supported wallets including MetaMask, WalletConnect, Coinbase Wallet, and many others.",
      duration: 9000,
      target: '.connect-wallet-button',
      action: 'pulse',
      tooltip: "Click here to connect your wallet"
    },
    {
      id: 'wallet-selection',
      text: "Choose your preferred wallet from the list. If you don't have a wallet yet, MetaMask is a great starting point - it's secure, widely supported, and easy to use.",
      duration: 10000,
      target: '.wallet-selection-modal',
      action: 'highlight',
      tooltip: "Select your wallet type"
    },
    {
      id: 'network-selection',
      text: "Select the network you want to use. Ethereum mainnet is most common, but we also support Polygon, Base, Avalanche, and Solana for lower fees and faster transactions.",
      duration: 11000,
      target: '.network-selection',
      action: 'highlight',
      tooltip: "Choose your blockchain network"
    },
    {
      id: 'wallet-permissions',
      text: "Your wallet will ask for permission to connect to HEIR. This is normal and secure - we only read your wallet address and balance, never your private keys or sensitive information.",
      duration: 11000,
      target: '.wallet-permissions-info',
      action: 'highlight',
      tooltip: "Wallet connection permissions are safe and standard"
    },
    {
      id: 'multiple-wallets',
      text: "You can connect multiple wallets to track all your digital assets in one place. Each wallet can hold different types of assets across various blockchains.",
      duration: 10000,
      target: '.multiple-wallets-section',
      action: 'highlight',
      tooltip: "Manage multiple wallets from one dashboard"
    },
    {
      id: 'wallet-security',
      text: "Your wallet connection is secure. We never store your private keys - they remain safely in your wallet. You can disconnect anytime from your wallet's settings.",
      duration: 10000,
      target: '.wallet-security-info',
      action: 'highlight',
      tooltip: "Your private keys always stay secure in your wallet"
    },
    {
      id: 'wallet-connected',
      text: "Once connected, you'll see your wallet address, balance, and assets. This information helps us create accurate inheritance plans that include all your digital wealth.",
      duration: 10000,
      target: '.connected-wallet-display',
      action: 'highlight',
      tooltip: "Your connected wallet information and assets"
    },
    {
      id: 'next-steps',
      text: "Great! With your wallet connected, you can now create inheritance plans that include your actual digital assets. Ready to build your first contract?",
      duration: 9000,
      target: '.wallet-next-steps',
      action: 'pulse',
      tooltip: "Ready to create your inheritance plan!"
    }
  ]
};