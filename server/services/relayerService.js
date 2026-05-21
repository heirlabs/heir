import { ethers } from 'ethers';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('Relayer');

// ABI for the resetTimer function - adjust based on your actual contract
const HEIR_CONTRACT_ABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      }
    ],
    "name": "resetTimer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "resetTimer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "checkIn",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "lastCheckIn",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

class RelayerService {
  constructor() {
    this.provider = null;
    this.wallet = null;
    this.initialized = false;
    this.transactionQueue = [];
    this.processing = false;
  }

  /**
   * Initialize the relayer with network configuration
   */
  async initialize() {
    try {
      // Check for required environment variables
      if (!process.env.RELAYER_PRIVATE_KEY) {
        // Silently skip if relayer is not configured (optional service)
        return false;
      }

      if (!process.env.RPC_URL) {
        logger.warn('RPC_URL not set - relayer service disabled');
        return false;
      }

      // Initialize provider (supports multiple networks)
      this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
      
      // Initialize wallet with the relayer's private key
      this.wallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY, this.provider);
      
      // Check relayer balance
      const balance = await this.wallet.provider.getBalance(this.wallet.address);
      const balanceInEth = ethers.formatEther(balance);
      
      logger.info('Relayer initialized', {
        address: this.wallet.address,
        network: (await this.provider.getNetwork()).name,
        chainId: (await this.provider.getNetwork()).chainId.toString(),
        balance: `${balanceInEth} ETH`
      });

      // Warn if balance is low
      if (parseFloat(balanceInEth) < 0.01) {
        logger.warn('Relayer balance is low!', { balance: balanceInEth });
      }

      this.initialized = true;
      
      // Start processing queue
      this.startQueueProcessor();
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize relayer', error);
      this.initialized = false;
      return false;
    }
  }

  /**
   * Reset the timer for a specific contract
   * @param {string} contractAddress - The Heir contract address
   * @param {string} ownerAddress - The owner's address (optional, depends on contract)
   * @param {Object} metadata - Additional metadata for logging
   */
  async resetTimer(contractAddress, ownerAddress, metadata = {}) {
    if (!this.initialized) {
      logger.error('Relayer not initialized');
      throw new Error('Relayer service not available');
    }

    // Add to queue for processing
    const transaction = {
      id: Date.now().toString(),
      type: 'RESET_TIMER',
      contractAddress,
      ownerAddress,
      metadata,
      status: 'pending',
      createdAt: new Date(),
      retryCount: 0
    };

    this.transactionQueue.push(transaction);
    logger.info('Transaction added to queue', { 
      id: transaction.id, 
      contractAddress,
      queueLength: this.transactionQueue.length 
    });

    // Process queue if not already processing
    if (!this.processing) {
      this.processQueue();
    }

    return transaction.id;
  }

  /**
   * Process the transaction queue
   */
  async processQueue() {
    if (this.processing || this.transactionQueue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.transactionQueue.length > 0) {
      const tx = this.transactionQueue.shift();
      
      try {
        await this.executeTransaction(tx);
        tx.status = 'completed';
        logger.info('Transaction completed', { id: tx.id });
      } catch (error) {
        logger.error('Transaction failed', { id: tx.id, error: error.message });
        tx.status = 'failed';
        tx.error = error.message;
        
        // Retry logic
        if (tx.retryCount < 3) {
          tx.retryCount++;
          tx.status = 'pending';
          // Add back to queue for retry
          this.transactionQueue.push(tx);
          logger.info('Transaction queued for retry', { 
            id: tx.id, 
            retryCount: tx.retryCount 
          });
        }
      }

      // Add delay between transactions to avoid rate limiting
      await this.delay(2000);
    }

    this.processing = false;
  }

  /**
   * Execute a single transaction
   */
  async executeTransaction(tx) {
    const contract = new ethers.Contract(
      tx.contractAddress,
      HEIR_CONTRACT_ABI,
      this.wallet
    );

    logger.info('Executing transaction', { 
      id: tx.id, 
      contractAddress: tx.contractAddress 
    });

    let txResponse;
    
    try {
      // Check if contract has resetTimer with owner parameter
      // Try to call with owner address first
      if (tx.ownerAddress) {
        try {
          // Estimate gas first
          const gasEstimate = await contract.resetTimer.estimateGas(tx.ownerAddress);
          
          txResponse = await contract.resetTimer(tx.ownerAddress, {
            gasLimit: gasEstimate * 120n / 100n // Add 20% buffer
          });
        } catch (e) {
          // If that fails, try without owner parameter
          logger.debug('Trying resetTimer without owner parameter');
          const gasEstimate = await contract.resetTimer.estimateGas();
          txResponse = await contract.resetTimer({
            gasLimit: gasEstimate * 120n / 100n
          });
        }
      } else {
        // Call resetTimer without parameters
        const gasEstimate = await contract.resetTimer.estimateGas();
        txResponse = await contract.resetTimer({
          gasLimit: gasEstimate * 120n / 100n
        });
      }

      logger.info('Transaction sent', { 
        id: tx.id, 
        hash: txResponse.hash 
      });

      // Wait for confirmation
      const receipt = await txResponse.wait();
      
      logger.info('Transaction confirmed', { 
        id: tx.id, 
        hash: receipt.hash, 
        gasUsed: receipt.gasUsed.toString(),
        blockNumber: receipt.blockNumber
      });

      return receipt;
    } catch (error) {
      logger.error('Transaction execution failed', { 
        id: tx.id, 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Start the queue processor (runs periodically)
   */
  startQueueProcessor() {
    setInterval(() => {
      if (this.transactionQueue.length > 0 && !this.processing) {
        this.processQueue();
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Get the status of a transaction
   */
  getTransactionStatus(txId) {
    const tx = this.transactionQueue.find(t => t.id === txId);
    return tx ? tx.status : 'unknown';
  }

  /**
   * Get relayer status
   */
  async getStatus() {
    if (!this.initialized) {
      return {
        initialized: false,
        message: 'Relayer not initialized'
      };
    }

    try {
      const balance = await this.wallet.provider.getBalance(this.wallet.address);
      const network = await this.provider.getNetwork();
      
      return {
        initialized: true,
        address: this.wallet.address,
        network: network.name,
        chainId: network.chainId.toString(),
        balance: ethers.formatEther(balance),
        queueLength: this.transactionQueue.length,
        processing: this.processing
      };
    } catch (error) {
      return {
        initialized: this.initialized,
        error: error.message
      };
    }
  }

  /**
   * Estimate gas cost for a reset timer transaction
   */
  async estimateGasCost(contractAddress, ownerAddress) {
    if (!this.initialized) {
      throw new Error('Relayer not initialized');
    }

    try {
      const contract = new ethers.Contract(
        contractAddress,
        HEIR_CONTRACT_ABI,
        this.provider
      );

      let gasEstimate;
      if (ownerAddress) {
        try {
          gasEstimate = await contract.resetTimer.estimateGas(ownerAddress);
        } catch {
          gasEstimate = await contract.resetTimer.estimateGas();
        }
      } else {
        gasEstimate = await contract.resetTimer.estimateGas();
      }

      const gasPrice = await this.provider.getFeeData();
      const estimatedCost = gasEstimate * gasPrice.gasPrice;

      return {
        gasLimit: gasEstimate.toString(),
        gasPrice: ethers.formatUnits(gasPrice.gasPrice, 'gwei'),
        estimatedCost: ethers.formatEther(estimatedCost),
        maxFeePerGas: gasPrice.maxFeePerGas ? ethers.formatUnits(gasPrice.maxFeePerGas, 'gwei') : null,
        maxPriorityFeePerGas: gasPrice.maxPriorityFeePerGas ? ethers.formatUnits(gasPrice.maxPriorityFeePerGas, 'gwei') : null
      };
    } catch (error) {
      logger.error('Failed to estimate gas', error);
      throw error;
    }
  }

  /**
   * Helper to delay execution
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
const relayerService = new RelayerService();

// Initialize on startup
relayerService.initialize().catch(error => {
  logger.error('Failed to initialize relayer on startup', error);
});

export default relayerService;