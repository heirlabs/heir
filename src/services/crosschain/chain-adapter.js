import { createPublicClient, http, formatEther, formatUnits, parseEther } from 'viem';
import { mainnet, polygon, base, arbitrum, optimism, avalanche, bsc } from 'viem/chains';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';

const CHAIN_CONFIGS = {
  1: {
    name: 'Ethereum',
    chainId: 1,
    type: 'evm',
    viemChain: mainnet,
    rpcUrl: import.meta.env.VITE_ETH_RPC_URL || 'https://eth.llamarpc.com',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorer: 'https://etherscan.io',
    avgBlockTime: 12000,
    confirmations: 12,
    icon: '/assets/chains/ethereum.svg',
    color: '#627EEA',
  },
  137: {
    name: 'Polygon',
    chainId: 137,
    type: 'evm',
    viemChain: polygon,
    rpcUrl: import.meta.env.VITE_POLYGON_RPC_URL || 'https://polygon-rpc.com',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    blockExplorer: 'https://polygonscan.com',
    avgBlockTime: 2000,
    confirmations: 30,
    icon: '/assets/chains/polygon.svg',
    color: '#8247E5',
  },
  8453: {
    name: 'Base',
    chainId: 8453,
    type: 'evm',
    viemChain: base,
    rpcUrl: import.meta.env.VITE_BASE_RPC_URL || 'https://mainnet.base.org',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorer: 'https://basescan.org',
    avgBlockTime: 2000,
    confirmations: 10,
    icon: '/assets/chains/base.svg',
    color: '#0052FF',
  },
  42161: {
    name: 'Arbitrum',
    chainId: 42161,
    type: 'evm',
    viemChain: arbitrum,
    rpcUrl: import.meta.env.VITE_ARBITRUM_RPC_URL || 'https://arb1.arbitrum.io/rpc',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorer: 'https://arbiscan.io',
    avgBlockTime: 250,
    confirmations: 20,
    icon: '/assets/chains/arbitrum.svg',
    color: '#28A0F0',
  },
  10: {
    name: 'Optimism',
    chainId: 10,
    type: 'evm',
    viemChain: optimism,
    rpcUrl: import.meta.env.VITE_OPTIMISM_RPC_URL || 'https://mainnet.optimism.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorer: 'https://optimistic.etherscan.io',
    avgBlockTime: 2000,
    confirmations: 10,
    icon: '/assets/chains/optimism.svg',
    color: '#FF0420',
  },
  43114: {
    name: 'Avalanche',
    chainId: 43114,
    type: 'evm',
    viemChain: avalanche,
    rpcUrl: import.meta.env.VITE_AVALANCHE_RPC_URL || 'https://api.avax.network/ext/bc/C/rpc',
    nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
    blockExplorer: 'https://snowtrace.io',
    avgBlockTime: 2000,
    confirmations: 12,
    icon: '/assets/chains/avalanche.svg',
    color: '#E84142',
  },
  56: {
    name: 'BNB Chain',
    chainId: 56,
    type: 'evm',
    viemChain: bsc,
    rpcUrl: import.meta.env.VITE_BSC_RPC_URL || 'https://bsc-dataseed.binance.org',
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    blockExplorer: 'https://bscscan.com',
    avgBlockTime: 3000,
    confirmations: 15,
    icon: '/assets/chains/bsc.svg',
    color: '#F3BA2F',
  },
  solana: {
    name: 'Solana',
    chainId: 'solana',
    type: 'solana',
    rpcUrl: import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    nativeCurrency: { name: 'SOL', symbol: 'SOL', decimals: 9 },
    blockExplorer: 'https://solscan.io',
    avgBlockTime: 400,
    confirmations: 32,
    icon: '/assets/chains/solana.svg',
    color: '#9945FF',
  },
};

const ERC20_BALANCE_ABI = [{
  name: 'balanceOf',
  type: 'function',
  stateMutability: 'view',
  inputs: [{ name: 'account', type: 'address' }],
  outputs: [{ name: '', type: 'uint256' }],
}];

const ERC721_BALANCE_ABI = [{
  name: 'balanceOf',
  type: 'function',
  stateMutability: 'view',
  inputs: [{ name: 'owner', type: 'address' }],
  outputs: [{ name: '', type: 'uint256' }],
}];

export class ChainAdapter {
  constructor() {
    this.evmClients = new Map();
    this.solanaConnections = new Map();
    this.healthCache = new Map();
    this.healthCacheTTL = 30000;
  }

  getChainConfig(chainId) {
    const config = CHAIN_CONFIGS[chainId];
    if (!config) {
      throw new Error(`Unsupported chain: ${chainId}`);
    }
    return config;
  }

  getAllChains() {
    return Object.values(CHAIN_CONFIGS);
  }

  getEVMChains() {
    return Object.values(CHAIN_CONFIGS).filter(c => c.type === 'evm');
  }

  getSolanaChains() {
    return Object.values(CHAIN_CONFIGS).filter(c => c.type === 'solana');
  }

  _getEvmClient(chainId) {
    if (this.evmClients.has(chainId)) {
      return this.evmClients.get(chainId);
    }
    const config = this.getChainConfig(chainId);
    if (config.type !== 'evm') {
      throw new Error(`Chain ${chainId} is not an EVM chain`);
    }
    const client = createPublicClient({
      chain: config.viemChain,
      transport: http(config.rpcUrl),
    });
    this.evmClients.set(chainId, client);
    return client;
  }

  _getSolanaConnection(chainId) {
    const key = String(chainId);
    if (this.solanaConnections.has(key)) {
      return this.solanaConnections.get(key);
    }
    const config = this.getChainConfig(chainId);
    if (config.type !== 'solana') {
      throw new Error(`Chain ${chainId} is not a Solana chain`);
    }
    const connection = new Connection(config.rpcUrl, 'confirmed');
    this.solanaConnections.set(key, connection);
    return connection;
  }

  async getBalance(address, chainId) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const balance = await client.getBalance({ address });
      return {
        raw: balance.toString(),
        formatted: formatEther(balance),
        symbol: config.nativeCurrency.symbol,
        decimals: config.nativeCurrency.decimals,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const pubkey = new PublicKey(address);
    const balance = await connection.getBalance(pubkey);
    return {
      raw: balance.toString(),
      formatted: (balance / LAMPORTS_PER_SOL).toFixed(9),
      symbol: config.nativeCurrency.symbol,
      decimals: config.nativeCurrency.decimals,
    };
  }

  async getTokenBalance(address, tokenAddress, chainId, decimals = 18) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const balance = await client.readContract({
        address: tokenAddress,
        abi: ERC20_BALANCE_ABI,
        functionName: 'balanceOf',
        args: [address],
      });
      return {
        raw: balance.toString(),
        formatted: formatUnits(balance, decimals),
        decimals,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const ownerPubkey = new PublicKey(address);
    const mintPubkey = new PublicKey(tokenAddress);
    const tokenAccounts = await connection.getTokenAccountsByOwner(ownerPubkey, { mint: mintPubkey });
    if (tokenAccounts.value.length === 0) {
      return { raw: '0', formatted: '0', decimals };
    }
    const accountInfo = await connection.getTokenAccountBalance(tokenAccounts.value[0].pubkey);
    return {
      raw: accountInfo.value.amount,
      formatted: accountInfo.value.uiAmountString || '0',
      decimals: accountInfo.value.decimals,
    };
  }

  async getAssets(address, chainId) {
    const config = this.getChainConfig(chainId);
    const assets = [];

    const nativeBalance = await this.getBalance(address, chainId);
    assets.push({
      type: 'native',
      symbol: config.nativeCurrency.symbol,
      name: config.nativeCurrency.name,
      balance: nativeBalance.formatted,
      rawBalance: nativeBalance.raw,
      decimals: config.nativeCurrency.decimals,
      chainId,
      chainName: config.name,
      address: null,
    });

    if (config.type === 'solana') {
      const connection = this._getSolanaConnection(chainId);
      const pubkey = new PublicKey(address);
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(pubkey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      });
      for (const { account } of tokenAccounts.value) {
        const info = account.data.parsed.info;
        if (Number(info.tokenAmount.uiAmount) > 0) {
          assets.push({
            type: 'token',
            symbol: info.mint.slice(0, 6),
            name: `SPL Token`,
            balance: info.tokenAmount.uiAmountString,
            rawBalance: info.tokenAmount.amount,
            decimals: info.tokenAmount.decimals,
            chainId,
            chainName: config.name,
            address: info.mint,
          });
        }
      }
    }

    return assets;
  }

  async sendTransaction(tx, chainId) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const hash = await client.sendRawTransaction({ serializedTransaction: tx.serialized });
      return {
        hash,
        chainId,
        chainName: config.name,
        explorerUrl: `${config.blockExplorer}/tx/${hash}`,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const signature = await connection.sendRawTransaction(tx.serialized, {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    });
    return {
      hash: signature,
      chainId,
      chainName: config.name,
      explorerUrl: `${config.blockExplorer}/tx/${signature}`,
    };
  }

  async estimateGas(tx, chainId) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const gasEstimate = await client.estimateGas({
        account: tx.from,
        to: tx.to,
        value: tx.value ? parseEther(tx.value.toString()) : undefined,
        data: tx.data,
      });
      const gasPrice = await client.getGasPrice();
      const totalCost = gasEstimate * gasPrice;
      return {
        gasLimit: gasEstimate.toString(),
        gasPrice: gasPrice.toString(),
        totalCost: totalCost.toString(),
        totalCostFormatted: formatEther(totalCost),
        symbol: config.nativeCurrency.symbol,
        chainId,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const recentBlockhash = await connection.getLatestBlockhash();
    const feeCalculator = await connection.getFeeForMessage(
      new Transaction({ recentBlockhash: recentBlockhash.blockhash, feePayer: new PublicKey(tx.from) }).compileMessage(),
    );
    const fee = feeCalculator.value || 5000;
    return {
      gasLimit: '1',
      gasPrice: fee.toString(),
      totalCost: fee.toString(),
      totalCostFormatted: (fee / LAMPORTS_PER_SOL).toFixed(9),
      symbol: 'SOL',
      chainId,
    };
  }

  async waitForConfirmation(txHash, chainId, confirmations) {
    const config = this.getChainConfig(chainId);
    const requiredConfirmations = confirmations || config.confirmations;

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const receipt = await client.waitForTransactionReceipt({
        hash: txHash,
        confirmations: requiredConfirmations,
      });
      return {
        confirmed: receipt.status === 'success',
        blockNumber: receipt.blockNumber.toString(),
        gasUsed: receipt.gasUsed.toString(),
        status: receipt.status,
        chainId,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const result = await connection.confirmTransaction(txHash, 'finalized');
    return {
      confirmed: !result.value.err,
      blockNumber: null,
      gasUsed: null,
      status: result.value.err ? 'reverted' : 'success',
      chainId,
    };
  }

  async getBlockNumber(chainId) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const blockNumber = await client.getBlockNumber();
      return { blockNumber: blockNumber.toString(), chainId };
    }

    const connection = this._getSolanaConnection(chainId);
    const slot = await connection.getSlot();
    return { blockNumber: slot.toString(), chainId };
  }

  async getGasPrice(chainId) {
    const config = this.getChainConfig(chainId);

    if (config.type === 'evm') {
      const client = this._getEvmClient(chainId);
      const gasPrice = await client.getGasPrice();
      return {
        wei: gasPrice.toString(),
        gwei: (Number(gasPrice) / 1e9).toFixed(4),
        symbol: config.nativeCurrency.symbol,
        chainId,
      };
    }

    const connection = this._getSolanaConnection(chainId);
    const recentFees = await connection.getRecentPrioritizationFees();
    const avgFee = recentFees.length > 0
      ? recentFees.reduce((sum, f) => sum + f.prioritizationFee, 0) / recentFees.length
      : 5000;
    return {
      wei: null,
      gwei: null,
      lamports: Math.round(avgFee).toString(),
      symbol: 'SOL',
      chainId,
    };
  }

  async getChainHealth(chainId) {
    const cacheKey = String(chainId);
    const cached = this.healthCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.healthCacheTTL) {
      return cached.data;
    }

    const config = this.getChainConfig(chainId);
    const startTime = Date.now();

    let status = 'offline';
    let latency = -1;
    let blockNumber = null;

    try {
      const result = await Promise.race([
        this.getBlockNumber(chainId),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
      ]);
      latency = Date.now() - startTime;
      blockNumber = result.blockNumber;
      status = latency < 2000 ? 'online' : 'degraded';
    } catch {
      status = 'offline';
      latency = -1;
    }

    const health = {
      chainId,
      name: config.name,
      status,
      latency,
      blockNumber,
      timestamp: Date.now(),
    };

    this.healthCache.set(cacheKey, { data: health, timestamp: Date.now() });
    return health;
  }

  async getAllChainHealth() {
    const chains = this.getAllChains();
    const results = await Promise.allSettled(
      chains.map(c => this.getChainHealth(c.chainId)),
    );
    return results.map((r, i) => {
      if (r.status === 'fulfilled') return r.value;
      return {
        chainId: chains[i].chainId,
        name: chains[i].name,
        status: 'offline',
        latency: -1,
        blockNumber: null,
        timestamp: Date.now(),
      };
    });
  }
}

export const chainAdapter = new ChainAdapter();
export { CHAIN_CONFIGS };
