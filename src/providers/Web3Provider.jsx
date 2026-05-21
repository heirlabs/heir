import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { SolanaAdapter } from '@reown/appkit-adapter-solana'
import { mainnet, arbitrum, base, optimism, polygon, bsc, solana, solanaDevnet } from '@reown/appkit/networks'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import React from 'react'

// 1. Get projectId at https://cloud.reown.com
const projectId = import.meta.env.VITE_PROJECT_ID
if (!projectId) {
  throw new Error('VITE_PROJECT_ID is not set')
}

// 2. Set up adapters
const queryClient = new QueryClient()

const wagmiAdapter = new WagmiAdapter({
  networks: [mainnet, arbitrum, base, optimism, polygon, bsc],
  projectId
})

const solanaAdapter = new SolanaAdapter({
  wallets: [] // Uses default wallets (Phantom, Solflare, etc)
})

// 3. Create AppKit
createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  networks: [mainnet, arbitrum, base, optimism, polygon, bsc, solana, solanaDevnet],
  metadata: {
    name: 'Heir',
    description: 'Intelligent Inheritance Protocol',
    url: 'https://www.heir.es',
    icons: ['https://avatars.githubusercontent.com/u/179229932']
  },
  projectId,
  features: {
    analytics: true,
    email: true,
    socials: ['google', 'x', 'github', 'discord', 'apple', 'facebook', 'farcaster']
  }
})

export function Web3Provider({ children }) {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}

