import { ethers } from 'ethers';

class GasOracle {
  constructor() {
    // RPC URLs from environment or defaults
    this.rpcs = {
      mainnet: process.env.ETHEREUM_RPC_URL || 'https://eth.llamarpc.com',
      sepolia: process.env.SEPOLIA_RPC_URL || 'https://rpc.sepolia.org',
      polygon: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
      arbitrum: process.env.ARBITRUM_RPC_URL || 'https://arb1.arbitrum.io/rpc',
      'jeju-localnet': process.env.JEJU_LOCALNET_RPC_URL || 'http://127.0.0.1:6546',
      'jeju-testnet': process.env.JEJU_TESTNET_RPC_URL || 'https://testnet-rpc.jejunetwork.org',
      'jeju-mainnet': process.env.JEJU_MAINNET_RPC_URL || 'https://rpc.jejunetwork.org',
      localhost: process.env.LOCALHOST_RPC_URL || 'http://127.0.0.1:8545'
    };
  }

  getProvider(network) {
    const url = this.rpcs[network] || this.rpcs.sepolia; // Default to Sepolia
    return new ethers.JsonRpcProvider(url);
  }

  getCurrency(network) {
    if (network === 'polygon') return 'MATIC';
    if (network.startsWith('jeju')) return 'JEJU';
    return 'ETH'; // Default for Ethereum-based networks
  }

  getChainId(network) {
    const chainIds = {
      mainnet: 1,
      sepolia: 11155111,
      polygon: 137,
      arbitrum: 42161,
      localhost: 31337,
      'jeju-localnet': 31337,
      'jeju-testnet': 420690,
      'jeju-mainnet': 420691
    };
    return chainIds[network] || 11155111; // Default to Sepolia
  }

  getNetworkInfo(network) {
    return {
      name: network,
      chainId: this.getChainId(network),
      rpcUrl: this.rpcs[network] || this.rpcs.sepolia,
      currency: this.getCurrency(network)
    };
  }

  async getGasPrice(network = 'sepolia') {
    try {
      const provider = this.getProvider(network);
      const feeData = await provider.getFeeData();
      
      // Convert to Gwei for easier display
      const gasPrice = feeData.gasPrice ? ethers.formatUnits(feeData.gasPrice, 'gwei') : '0';
      const maxFeePerGas = feeData.maxFeePerGas ? ethers.formatUnits(feeData.maxFeePerGas, 'gwei') : gasPrice;
      const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas ? ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei') : '1.5';

      return {
        standard: parseFloat(gasPrice),
        fast: parseFloat(maxFeePerGas),
        priority: parseFloat(maxPriorityFeePerGas),
        network
      };
    } catch (error) {
      console.warn(`Gas price fetch failed for ${network}, using fallback:`, error.message);
      return { 
        standard: 20, 
        fast: 30, 
        priority: 1.5, 
        network, 
        error: true,
        isEstimate: true,
        currency: this.getCurrency(network)
      };
    }
  }

  async estimateDeploymentCost(bytecode, network = 'sepolia') {
    try {
      const provider = this.getProvider(network);
      const feeData = await provider.getFeeData();
      const gasPrice = feeData.gasPrice || 10n; 

      // Create a dummy deploy transaction
      // We don't have the constructor args here, so this is still an estimate
      const deployTx = {
        data: bytecode.startsWith('0x') ? bytecode : '0x' + bytecode
      };

      let deployGasLimit;
      try {
        // Try real estimation (might fail if bytecode is invalid or no funds, but worth a try)
        deployGasLimit = await provider.estimateGas(deployTx);
      } catch (e) {
        // Fallback heuristic if estimation fails (e.g. invalid bytecode, no args)
        // 21000 (base) + 32000 (create) + 200 * length (code deposit) + execution buffer
        const size = BigInt(bytecode.length / 2);
        deployGasLimit = 53000n + (size * 200n) + 150000n; 
      }

      const estimatedCostWei = deployGasLimit * gasPrice;
      const estimatedCostEth = ethers.formatEther(estimatedCostWei);

      return {
        gasLimit: deployGasLimit.toString(),
        gasPrice: ethers.formatUnits(gasPrice, 'gwei'),
        estimatedCostEth,
        currency: this.getCurrency(network)
      };
    } catch (error) {
      console.error('Gas estimation failed:', error);
      return {
        gasLimit: '3000000',
        gasPrice: '20',
        estimatedCostEth: '0.05',
        currency: this.getCurrency(network),
        error: true,
        isEstimate: true
      };
    }
  }
}

export default new GasOracle();
