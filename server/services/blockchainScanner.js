import { ethers } from 'ethers';
import { Connection, PublicKey } from '@solana/web3.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('BlockchainScanner');

// Map network names to RPC URLs (env vars or defaults)
const RPC_URLS = {
  ethereum: process.env.EVM_RPC_URL_ETHEREUM || 'https://cloudflare-eth.com',
  polygon: process.env.EVM_RPC_URL_POLYGON || 'https://polygon-rpc.com',
  base: process.env.EVM_RPC_URL_BASE || 'https://mainnet.base.org',
  solana: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
};

class BlockchainScanner {
  constructor() {
    this.providers = {};
    // Initialize providers lazily
  }

  getEvmProvider(chain) {
    if (!this.providers[chain]) {
      if (!RPC_URLS[chain]) return null;
      this.providers[chain] = new ethers.JsonRpcProvider(RPC_URLS[chain]);
    }
    return this.providers[chain];
  }

  getSolanaConnection() {
    if (!this.providers.solana) {
      this.providers.solana = new Connection(RPC_URLS.solana, 'confirmed');
    }
    return this.providers.solana;
  }

  async scanAddress(address, chains = ['ethereum']) {
    const results = [];

    // Check if address is EVM-compatible (0x...)
    const isEvm = ethers.isAddress(address);
    // Check if address is Solana-compatible (base58)
    let isSolana = false;
    try {
      new PublicKey(address);
      isSolana = true;
    } catch (e) {
      // Not a solana address
    }

    // Scan EVM Chains
    if (isEvm) {
      for (const chain of chains) {
        if (chain === 'solana') continue;
        
        try {
          const provider = this.getEvmProvider(chain);
          if (!provider) continue;

          const balance = await provider.getBalance(address);
          if (balance > 0n) {
            results.push({
              type: 'wallet',
              walletAddress: address,
              chain,
              balance: parseFloat(ethers.formatEther(balance)),
              tokenSymbol: this.getNativeSymbol(chain),
              rawBalance: balance.toString()
            });
          }
        } catch (error) {
          logger.warn(`Failed to scan ${chain} for ${address}`, { error: error.message });
        }
      }
    }

    // Scan Solana
    if (isSolana && chains.includes('solana')) {
      try {
        const connection = this.getSolanaConnection();
        const pubkey = new PublicKey(address);
        const balance = await connection.getBalance(pubkey);
        
        if (balance > 0) {
          results.push({
            type: 'wallet',
            walletAddress: address,
            chain: 'solana',
            balance: balance / 1e9,
            tokenSymbol: 'SOL',
            rawBalance: balance.toString()
          });
        }
      } catch (error) {
        logger.warn(`Failed to scan solana for ${address}`, { error: error.message });
      }
    }

    return results;
  }

  getNativeSymbol(chain) {
    const symbols = {
      ethereum: 'ETH',
      polygon: 'MATIC',
      base: 'ETH',
      bsc: 'BNB',
      avalanche: 'AVAX'
    };
    return symbols[chain] || 'ETH';
  }
}

export default new BlockchainScanner();
