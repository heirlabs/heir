import { ethers } from 'ethers';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('StablecoinVaultService');

function fail(message, statusCode = 400, extra = {}) {
  const err = new Error(message);
  err.statusCode = statusCode;
  Object.assign(err, extra);
  return err;
}

/** Network name -> env var name. Resolved lazily so test setup can configure. */
const NETWORK_RPC_ENV = {
  ethereum: 'EVM_RPC_URL_ETHEREUM',
  sepolia: 'EVM_RPC_URL_SEPOLIA',
  polygon: 'EVM_RPC_URL_POLYGON',
  amoy: 'EVM_RPC_URL_AMOY',
  base: 'EVM_RPC_URL_BASE',
  'base-sepolia': 'EVM_RPC_URL_BASE_SEPOLIA',
  arbitrum: 'EVM_RPC_URL_ARBITRUM',
  'arbitrum-sepolia': 'EVM_RPC_URL_ARBITRUM_SEPOLIA',
  optimism: 'EVM_RPC_URL_OPTIMISM'
};

function rpcUrlFor(network) {
  const envName = NETWORK_RPC_ENV[network];
  return envName ? process.env[envName] : null;
}

const NETWORK_CHAIN_IDS = {
  ethereum: 1,
  sepolia: 11155111,
  polygon: 137,
  amoy: 80002,
  base: 8453,
  'base-sepolia': 84532,
  arbitrum: 42161,
  'arbitrum-sepolia': 421614,
  optimism: 10
};

/**
 * Allow-list of known stablecoin contracts per network. Plans must use a contract
 * from this list to prevent wrong-token deposits being credited to a vault.
 */
const STABLECOIN_REGISTRY = {
  ethereum: {
    USDC: { address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6 },
    USDT: { address: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6 },
    DAI: { address: '0x6b175474e89094c44da98b954eedeac495271d0f', decimals: 18 },
    PYUSD: { address: '0x6c3ea9036406852006290770bedfcaba0e23a0e8', decimals: 6 }
  },
  sepolia: {
    USDC: { address: '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238', decimals: 6 }
  },
  polygon: {
    USDC: { address: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359', decimals: 6 },
    USDT: { address: '0xc2132d05d31c914a87c6611c10748aeb04b58e8f', decimals: 6 },
    DAI: { address: '0x8f3cf7ad23cd3cadbd9735aff958023239c6a063', decimals: 18 }
  },
  base: {
    USDC: { address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', decimals: 6 }
  },
  'base-sepolia': {
    USDC: { address: '0x036cbd53842c5426634e7929541ec2318f3dcf7e', decimals: 6 }
  },
  arbitrum: {
    USDC: { address: '0xaf88d065e77c8cc2239327c5edb3a432268e5831', decimals: 6 },
    USDT: { address: '0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9', decimals: 6 }
  },
  optimism: {
    USDC: { address: '0x0b2c639c533813f4aa9d7837caf62653d097ff85', decimals: 6 }
  }
};

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function transfer(address to, uint256 amount) returns (bool)'
];

const ERC20_TRANSFER_TOPIC = ethers.id('Transfer(address,address,uint256)');
const ERC20_INTERFACE = new ethers.Interface(ERC20_ABI);

class StablecoinVaultService {
  constructor() {
    // Map<network, { url, provider }> — keyed by network and tagged with the URL
    // that built it so we can detect env-var rotations and rebuild instead of
    // serving a stale provider for the rest of the process lifetime.
    this.providers = new Map();
  }

  isNetworkSupported(network) {
    return Boolean(rpcUrlFor(network));
  }

  getProvider(network) {
    const rpcUrl = rpcUrlFor(network);
    if (!rpcUrl) throw fail(`No RPC configured for network ${network}`, 503);
    const cached = this.providers.get(network);
    if (cached && cached.url === rpcUrl) return cached.provider;
    if (cached) {
      logger.info('RPC URL changed; rebuilding provider', { network });
      // Best effort: ethers v6 providers expose `destroy()` (returns a Promise).
      try {
        cached.provider.destroy?.();
      } catch (error) {
        logger.warn('Failed to destroy stale provider', { network, error: error.message });
      }
    }
    const chainId = NETWORK_CHAIN_IDS[network];
    const provider = chainId
      ? new ethers.JsonRpcProvider(rpcUrl, chainId)
      : new ethers.JsonRpcProvider(rpcUrl);
    this.providers.set(network, { url: rpcUrl, provider });
    return provider;
  }

  /** Test/operator hook: clear cached providers (e.g. after rotating credentials). */
  resetProviders() {
    for (const [, entry] of this.providers) {
      try {
        entry.provider.destroy?.();
      } catch {
        // ignore
      }
    }
    this.providers.clear();
  }

  /**
   * Validate that a stablecoin (network + symbol + address) is in the allow-list.
   * Throws on any mismatch. Returns the canonical entry.
   */
  resolveStablecoin(network, symbol, providedAddress) {
    const networkRegistry = STABLECOIN_REGISTRY[network];
    if (!networkRegistry) throw fail(`Network ${network} has no registered stablecoins`, 400);
    const entry = networkRegistry[symbol];
    if (!entry) throw fail(`Stablecoin ${symbol} is not registered on ${network}`, 400);
    if (providedAddress && providedAddress.toLowerCase() !== entry.address) {
      throw fail(`Provided ${symbol} address does not match canonical address on ${network}`, 400);
    }
    return { ...entry, symbol, network };
  }

  listSupportedAssets() {
    const assets = [];
    for (const [network, coins] of Object.entries(STABLECOIN_REGISTRY)) {
      const rpcConfigured = Boolean(rpcUrlFor(network));
      for (const [symbol, info] of Object.entries(coins)) {
        assets.push({
          network,
          symbol,
          address: info.address,
          decimals: info.decimals,
          chainId: NETWORK_CHAIN_IDS[network],
          rpcConfigured
        });
      }
    }
    return assets;
  }

  /**
   * Read the on-chain stablecoin balance held by a vault address.
   * USD equivalent assumes a 1:1 stablecoin peg (label preserved in the field name).
   */
  async readVaultBalance({ network, vaultAddress, stablecoinAddress, decimals }) {
    if (!ethers.isAddress(vaultAddress)) throw fail('Invalid vault address', 400);
    const provider = this.getProvider(network);
    const erc20 = new ethers.Contract(stablecoinAddress, ERC20_ABI, provider);
    const balanceRaw = await erc20.balanceOf(vaultAddress);
    const formatted = ethers.formatUnits(balanceRaw, decimals);
    return {
      network,
      vaultAddress: vaultAddress.toLowerCase(),
      stablecoinAddress: stablecoinAddress.toLowerCase(),
      balanceRaw: balanceRaw.toString(),
      balanceFormatted: formatted,
      balanceUsdAssumingPeg: Number(formatted),
      readAt: new Date().toISOString()
    };
  }

  /**
   * Verify that a tx is a stablecoin transfer to the expected vault. Throws when the
   * tx is missing, reverted, under-confirmed, sent to the wrong address, or moves the
   * wrong token.
   */
  async verifyContribution({
    network,
    txHash,
    expectedToVaultAddress,
    expectedStablecoinAddress,
    decimals,
    expectedFromAddress = null,
    minConfirmations = 1
  }) {
    if (!txHash) throw fail('txHash required', 400);
    if (!ethers.isAddress(expectedToVaultAddress)) throw fail('Invalid vault address', 400);

    const provider = this.getProvider(network);
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) throw fail('Transaction not found or not yet mined', 404);
    if (receipt.status !== 1) throw fail('Transaction reverted on-chain', 400);

    const currentBlock = await provider.getBlockNumber();
    const confirmations = currentBlock - receipt.blockNumber + 1;
    if (confirmations < minConfirmations) {
      throw fail(
        `Transaction has ${confirmations} confirmations, need at least ${minConfirmations}`,
        409,
        { confirmations }
      );
    }

    const stablecoinLower = expectedStablecoinAddress.toLowerCase();
    const vaultLower = expectedToVaultAddress.toLowerCase();
    const vaultPadded = ethers.zeroPadValue(vaultLower, 32).toLowerCase();
    const transferLogs = receipt.logs.filter(
      (log) =>
        log.address.toLowerCase() === stablecoinLower &&
        log.topics[0] === ERC20_TRANSFER_TOPIC &&
        log.topics[2]?.toLowerCase() === vaultPadded
    );
    if (transferLogs.length === 0) {
      throw fail(
        'Transaction does not contain a stablecoin transfer to the vault address',
        400
      );
    }

    let totalAmount = 0n;
    let firstFromAddress = null;
    for (const log of transferLogs) {
      totalAmount += BigInt(log.data);
      if (!firstFromAddress) {
        firstFromAddress = ethers.getAddress('0x' + log.topics[1].slice(26));
      }
    }

    if (
      expectedFromAddress &&
      firstFromAddress &&
      firstFromAddress.toLowerCase() !== expectedFromAddress.toLowerCase()
    ) {
      throw fail('Transaction sender does not match expected from address', 400);
    }

    const formatted = ethers.formatUnits(totalAmount, decimals);
    return {
      txHash,
      network,
      blockNumber: receipt.blockNumber,
      confirmations,
      fromAddress: firstFromAddress ? firstFromAddress.toLowerCase() : null,
      toVaultAddress: vaultLower,
      stablecoinAddress: stablecoinLower,
      amountRaw: totalAmount.toString(),
      amountFormatted: formatted,
      amountUsdAssumingPeg: Number(formatted),
      verifiedAt: new Date().toISOString()
    };
  }

  /**
   * Build an unsigned ERC20 transfer the vault owner can submit from their EOA or
   * multisig. HEIR never holds the vault key.
   */
  prepareWithdrawalTransaction({
    network,
    vaultAddress,
    stablecoinAddress,
    destinationAddress,
    amountRaw
  }) {
    if (!ethers.isAddress(vaultAddress)) throw fail('Invalid vault address', 400);
    if (!ethers.isAddress(destinationAddress)) throw fail('Invalid destination address', 400);

    const amountBig = parseRawAmount(amountRaw);
    if (amountBig <= 0n) throw fail('amountRaw must be positive', 400);

    return {
      network,
      chainId: NETWORK_CHAIN_IDS[network] || null,
      from: vaultAddress.toLowerCase(),
      to: stablecoinAddress.toLowerCase(),
      value: '0x0',
      data: ERC20_INTERFACE.encodeFunctionData('transfer', [destinationAddress, amountBig]),
      preparedAt: new Date().toISOString(),
      requiresSignerWithControl: true,
      note:
        'This is an unsigned transaction. Submit it from the vault address (EOA or multisig). HEIR never holds the vault private key.'
    };
  }

  /**
   * Estimate gas for the prepared withdrawal. Returns null when the chain call fails
   * (gas estimation is best-effort; callers must not block on this).
   */
  async estimateWithdrawalGas({ network, preparedTx }) {
    try {
      const provider = this.getProvider(network);
      const [estimate, feeData] = await Promise.all([
        provider.estimateGas({
          from: preparedTx.from,
          to: preparedTx.to,
          data: preparedTx.data,
          value: '0x0'
        }),
        provider.getFeeData()
      ]);
      const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || 0n;
      const totalWei = estimate * gasPrice;
      return {
        gasUnits: estimate.toString(),
        gasPriceWei: gasPrice.toString(),
        totalWei: totalWei.toString(),
        totalEth: ethers.formatEther(totalWei)
      };
    } catch (error) {
      logger.warn('Withdrawal gas estimate failed', { error: error.message });
      return null;
    }
  }

  usdToRawAssumingPeg(amountUsd, decimals) {
    if (!Number.isFinite(amountUsd) || amountUsd < 0) {
      throw fail('amountUsd must be a non-negative finite number', 400);
    }
    return ethers.parseUnits(amountUsd.toFixed(decimals), decimals).toString();
  }

  rawToUsdAssumingPeg(amountRaw, decimals) {
    return Number(ethers.formatUnits(BigInt(amountRaw), decimals));
  }
}

function parseRawAmount(value) {
  try {
    return BigInt(value);
  } catch {
    throw fail('amountRaw must be a base units integer string', 400);
  }
}

const stablecoinVaultService = new StablecoinVaultService();
export default stablecoinVaultService;
export { STABLECOIN_REGISTRY, NETWORK_CHAIN_IDS };
