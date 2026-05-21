import { TonClient, WalletContractV4, internal, fromNano, toNano } from '@ton/ton';
import { Address, Cell, beginCell, Dictionary } from '@ton/core';
import { mnemonicNew, mnemonicToPrivateKey } from '@ton/crypto';
import fetch from 'node-fetch';
import { generateTONContract } from '../generators/ton.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('TONService');

/**
 * TON Blockchain Service for Digital Inheritance Contracts
 * 
 * Handles deployment, interaction, and management of digital inheritance
 * smart contracts on the TON blockchain (testnet and mainnet)
 */

export class TONService {
  constructor() {
    this.testnetClient = new TonClient({
      endpoint: process.env.TON_CENTER_TESTNET || 'https://testnet.toncenter.com/api/v2/jsonRPC',
      apiKey: process.env.TON_CENTER_API_KEY_TESTNET
    });
    
    this.mainnetClient = new TonClient({
      endpoint: process.env.TON_CENTER_MAINNET || 'https://toncenter.com/api/v2/jsonRPC', 
      apiKey: process.env.TON_CENTER_API_KEY_MAINNET
    });
  }

  getClient(network = 'testnet') {
    return network === 'mainnet' ? this.mainnetClient : this.testnetClient;
  }

  /**
   * Generate a new TON digital inheritance contract
   */
  async generateContract(contractData) {
    try {
      const contract = generateTONContract(contractData);
      
      // Add TON-specific metadata
      contract.tonMetadata = {
        network: contractData.conditions?.network || 'testnet',
        workchain: 0, // Basic workchain
        deploymentCost: contract.contracts[0].estimatedGas,
        contractVersion: '1.0.0'
      };

      return contract;
    } catch (error) {
      console.error('Error generating TON contract:', error);
      throw new Error(`Failed to generate TON contract: ${error.message}`);
    }
  }

  /**
   * Deploy contract to TON blockchain
   */
  async deployContract(contractData, deployerMnemonic, network = 'testnet') {
    try {
      const client = this.getClient(network);
      const contract = await this.generateContract(contractData);
      
      // Create deployer wallet
      const keyPair = await mnemonicToPrivateKey(deployerMnemonic.split(' '));
      const deployerAddress = await this.createWalletAddress(keyPair.publicKey);
      
      console.log(`Deploying TON contract to ${network}...`);
      console.log(`Deployer address: ${deployerAddress.toString()}`);

      // Check deployer balance
      const balance = await this.getBalance(deployerAddress, network);
      const requiredBalance = BigInt(Math.ceil(contract.contracts[0].estimatedGas.deployment * 1e9)); // Convert TON to nanotons
      
      if (balance < requiredBalance) {
        throw new Error(`Insufficient balance. Required: ${contract.contracts[0].estimatedGas.deployment} TON, Available: ${Number(balance) / 1e9} TON`);
      }

      // Prepare contract code and initial data
      const contractCode = await this.compileFUNCCode(contract.contracts[0].code, network);
      const initialData = this.prepareInitialData(contractData);
      
      // Calculate contract address
      const contractAddress = this.calculateContractAddress(contractCode, initialData);
      
      // Create deployment message
      const deploymentBody = beginCell()
        .storeUint(1, 32) // op code for initialization
        .storeUint(0, 64) // query_id
        .endCell();

      // Deploy contract
      const deploymentResult = await this.sendTransaction({
        client,
        keyPair,
        to: contractAddress,
        value: requiredBalance,
        body: deploymentBody,
        init: {
          code: contractCode,
          data: initialData
        }
      });

      // Wait for deployment confirmation
      // Pass contract address instead of transaction hash
      const confirmed = await this.waitForTransaction(client, contractAddress);
      if (!confirmed) {
        logger.warn('Transaction confirmation timeout, but deployment may have succeeded', {
          contractAddress: contractAddress.toString()
        });
      }

      const explorerUrl = network === 'mainnet' 
        ? `https://tonscan.org/address/${contractAddress.toString()}`
        : `https://testnet.tonscan.org/address/${contractAddress.toString()}`;

      return {
        success: true,
        contractAddress: contractAddress.toString(),
        transactionHash: deploymentResult.hash,
        deployerAddress: deployerAddress.toString(),
        network,
        explorerUrl,
        estimatedGas: contract.contracts[0].estimatedGas,
        blockchainData: {
          blockchain: 'TON',
          network,
          contractAddress: contractAddress.toString(),
          deploymentTransaction: deploymentResult.hash,
          deployedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('TON contract deployment failed:', error);
      throw new Error(`Deployment failed: ${error.message}`);
    }
  }

  /**
   * Send proof of life transaction
   */
  async sendProofOfLife(contractAddress, ownerMnemonic, network = 'testnet') {
    try {
      const client = this.getClient(network);
      const keyPair = await mnemonicToPrivateKey(ownerMnemonic.split(' '));
      
      const body = beginCell()
        .storeUint(2, 32) // op code for proof of life
        .storeUint(0, 64) // query_id
        .endCell();

      const result = await this.sendTransaction({
        client,
        keyPair,
        to: Address.parse(contractAddress),
        value: BigInt(0.01 * 1e9), // 0.01 TON
        body
      });

      const confirmed = await this.waitForTransaction(client, Address.parse(contractAddress));
      if (!confirmed) {
        logger.warn('Transaction confirmation timeout', { contractAddress });
      }

      return {
        success: true,
        transactionHash: result.hash,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Proof of life failed:', error);
      throw new Error(`Proof of life failed: ${error.message}`);
    }
  }

  /**
   * Claim inheritance
   */
  async claimInheritance(contractAddress, beneficiaryMnemonic, network = 'testnet') {
    try {
      const client = this.getClient(network);
      const keyPair = await mnemonicToPrivateKey(beneficiaryMnemonic.split(' '));
      
      const body = beginCell()
        .storeUint(3, 32) // op code for claim inheritance
        .storeUint(0, 64) // query_id
        .endCell();

      const result = await this.sendTransaction({
        client,
        keyPair,
        to: Address.parse(contractAddress),
        value: BigInt(0.02 * 1e9), // 0.02 TON
        body
      });

      const confirmed = await this.waitForTransaction(client, Address.parse(contractAddress));
      if (!confirmed) {
        logger.warn('Transaction confirmation timeout', { contractAddress });
      }

      return {
        success: true,
        transactionHash: result.hash,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Inheritance claim failed:', error);
      throw new Error(`Inheritance claim failed: ${error.message}`);
    }
  }

  /**
   * Get contract state
   */
  async getContractState(contractAddress, network = 'testnet') {
    try {
      const client = this.getClient(network);
      const address = Address.parse(contractAddress);

      const [owner, lastProofOfLife, timelockPeriod, isClaimable, balance] = await Promise.all([
        this.callGetMethod(client, address, 'get_owner'),
        this.callGetMethod(client, address, 'get_last_proof_of_life'),
        this.callGetMethod(client, address, 'get_timelock_period'),
        this.callGetMethod(client, address, 'is_inheritance_claimable'),
        this.getBalance(address, network)
      ]);

      return {
        owner: owner.toString(),
        lastProofOfLife: Number(lastProofOfLife),
        timelockPeriod: Number(timelockPeriod),
        isClaimable: Boolean(isClaimable),
        balance: Number(balance) / 1e9, // Convert to TON
        network,
        contractAddress
      };
    } catch (error) {
      console.error('Error getting contract state:', error);
      throw new Error(`Failed to get contract state: ${error.message}`);
    }
  }

  /**
   * Get beneficiary information
   */
  async getBeneficiaryShare(contractAddress, beneficiaryAddress, network = 'testnet') {
    try {
      const client = this.getClient(network);
      const contractAddr = Address.parse(contractAddress);
      const beneficiaryAddr = Address.parse(beneficiaryAddress);

      const share = await this.callGetMethod(
        client, 
        contractAddr, 
        'get_beneficiary_share',
        [beneficiaryAddr]
      );

      return {
        beneficiaryAddress,
        share: Number(share) / 100, // Convert basis points to percentage
        isEligible: Number(share) > 0
      };
    } catch (error) {
      console.error('Error getting beneficiary share:', error);
      throw new Error(`Failed to get beneficiary share: ${error.message}`);
    }
  }

  /**
   * Generate new wallet mnemonic
   */
  async generateWallet() {
    try {
      const mnemonic = await mnemonicNew();
      const keyPair = await mnemonicToPrivateKey(mnemonic);
      const address = await this.createWalletAddress(keyPair.publicKey);

      return {
        mnemonic: mnemonic.join(' '),
        address: address.toString(),
        publicKey: keyPair.publicKey.toString('hex'),
        network: 'both' // Works on both testnet and mainnet
      };
    } catch (error) {
      console.error('Error generating wallet:', error);
      throw new Error(`Failed to generate wallet: ${error.message}`);
    }
  }

  // Helper methods

  async createWalletAddress(publicKey) {
    // Create proper TON wallet address using WalletContractV4
    const workchain = 0; // Basic workchain
    const wallet = WalletContractV4.create({ workchain, publicKey });
    return wallet.address;
  }

  async compileFUNCCode(funcSource, network = 'testnet') {
    // FUNC compilation requires the TON FUNC compiler binary or external service
    // Since we can't compile FUNC directly in Node.js, we need to:
    // 1. Use the deployment script which handles compilation via external tools
    // 2. Accept pre-compiled contract code (base64 or Cell)
    // 3. Use an external compilation service API
    
    // Check if funcSource is already compiled (base64 string or Cell)
    if (funcSource instanceof Cell) {
      logger.info('Using pre-compiled contract code (Cell)');
      return funcSource;
    }
    
    // Check if it's a base64 encoded compiled code
    if (typeof funcSource === 'string' && funcSource.length > 0 && !funcSource.includes('#include')) {
      try {
        // Try to parse as base64 Cell
        const cell = Cell.fromBase64(funcSource);
        logger.info('Using pre-compiled contract code (base64)');
        return cell;
      } catch (e) {
        // Not base64, continue
      }
    }
    
    // FUNC source code provided - compile via chain-compiler service
    const compilerUrl = (process.env.COMPILER_SERVICE_URL || '').replace(/\/+$/, '');
    const compilerSecret = process.env.COMPILER_SERVICE_SECRET || '';

    if (!compilerUrl || !compilerSecret) {
      throw new Error(
        'FUNC compilation requires compiler service. ' +
        'Set COMPILER_SERVICE_URL and COMPILER_SERVICE_SECRET, or provide pre-compiled base64 Cell.'
      );
    }

    logger.info('Compiling TON FunC via compiler service', { network });

    const res = await fetch(`${compilerUrl}/compile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-secret': compilerSecret,
      },
      body: JSON.stringify({
        chain: 'ton',
        network: network === 'mainnet' ? 'mainnet' : 'testnet',
        code: funcSource,
      }),
    });

    let data;
    try {
      data = await res.json();
    } catch (parseError) {
      if (res.ok) {
        throw new Error('TON compiler response was not valid JSON');
      }
      data = {};
    }
    if (!res.ok || !data.success) {
      throw new Error(data?.error || data?.message || `Compiler service error (${res.status})`);
    }

    const compiledBase64 = data.compiledCodeBase64;
    if (!compiledBase64) {
      throw new Error('Compiler service did not return compiledCodeBase64');
    }

    try {
      const cell = Cell.fromBoc(Buffer.from(compiledBase64, 'base64'))[0];
      logger.info('TON FunC compilation successful');
      return cell;
    } catch (err) {
      throw new Error(`Failed to parse compiled TON cell: ${err.message}`);
    }
  }

  prepareInitialData(contractData) {
    // Create initial data cell based on contract data
    // TON dictionaries use 256-bit keys (slice hash)
    
    // Create beneficiaries dictionary (key: address hash (Buffer 32), value: share (Cell))
    // Dictionary key type: 256-bit (slice hash) -> Buffer(32)
    const beneficiariesDict = Dictionary.empty(Dictionary.Keys.Buffer(32), Dictionary.Values.Cell());
    contractData.beneficiaries.forEach((beneficiary) => {
      const beneficiaryAddr = Address.parse(beneficiary.address);
      const share = Math.floor((beneficiary.percentage || 0) * 100); // Convert to basis points (0-10000)
      
      // Create beneficiary address slice for hashing
      const addrCell = beginCell()
        .storeAddress(beneficiaryAddr)
        .endCell();
      
      // Store beneficiary data: share (16 bits = basis points, max 10000 = 100%)
      const beneficiaryCell = beginCell()
        .storeUint(share, 16) // Share in basis points
        .endCell();
      
      // Use address hash as key (267-bit key as per TON standard for address hashes)
      // Note: We use the cell hash as the key for the dictionary
      const addrHash = addrCell.hash();
      beneficiariesDict.set(addrHash, beneficiaryCell);
    });

    // Create assets dictionary (key: asset identifier hash (Buffer 32), value: asset data (Cell))
    const assetsDict = Dictionary.empty(Dictionary.Keys.Buffer(32), Dictionary.Values.Cell());
    contractData.assets.forEach((asset) => {
      const assetIdentifier = asset.identifier || asset.contractAddress || asset.tokenId || asset.name || '';
      const assetValue = asset.value || asset.amount || 0;
      
      // Create identifier slice for hashing
      const identifierBytes = Buffer.from(assetIdentifier);
      const identifierCell = beginCell();
      // Store identifier as slice (up to 1023 bits)
      for (let i = 0; i < Math.min(identifierBytes.length, 127); i++) {
        identifierCell.storeUint(identifierBytes[i], 8);
      }
      // Use identifier hash as key
      const identifierHash = identifierCell.endCell().hash();
      
      // Store asset data: type (slice), value (coins)
      const assetType = asset.type || 'native';
      const assetTypeBytes = Buffer.from(assetType);
      const assetCell = beginCell();
      // Store asset type as slice
      for (let i = 0; i < Math.min(assetTypeBytes.length, 127); i++) {
        assetCell.storeUint(assetTypeBytes[i], 8);
      }
      assetCell.storeCoins(BigInt(Math.floor(assetValue * 1e9))); // Value in nanotons
      
      assetsDict.set(identifierHash, assetCell.endCell());
    });

    // Create initial data cell matching the contract's storage structure
    // Structure: owner_address:MsgAddressInt last_proof_of_life:int timelock_period:int 
    //            is_activated:int beneficiaries:dict assets:dict
    
    // Convert dictionaries to cells for storage
    const beneficiariesCell = beginCell().storeDictDirect(beneficiariesDict).endCell();
    const assetsCell = beginCell().storeDictDirect(assetsDict).endCell();

    return beginCell()
      .storeAddress(Address.parse(contractData.ownerAddress))
      .storeUint(0, 32) // last_proof_of_life (timestamp)
      .storeUint(contractData.conditions?.timelock || 31536000, 32) // timelock_period (seconds)
      .storeUint(0, 1) // is_activated (boolean)
      .storeRef(beneficiariesCell) // Store dictionary as reference
      .storeRef(assetsCell) // Store dictionary as reference
      .endCell();
  }

  calculateContractAddress(code, data, workchain = 0) {
    // Create StateInit cell according to TON specification
    // StateInit structure:
    // split_depth:uint5, special:Maybe TickTock, code:Maybe ^Cell, data:Maybe ^Cell, library:Maybe ^Cell
    const stateInit = beginCell()
      .storeUint(0, 5) // split_depth (5 bits, 0 = no split)
      .storeUint(0, 2) // special (2 bits: 0 = no special, 1 = tick, 2 = tock, 3 = ticktock)
      .storeBit(1) // code exists
      .storeRef(code) // code cell reference
      .storeBit(1) // data exists
      .storeRef(data) // data cell reference
      .storeBit(0) // library doesn't exist
      .endCell();

    // Calculate address from StateInit hash
    const hash = stateInit.hash();
    return new Address(workchain, hash);
  }

  async sendTransaction({ client, keyPair, to, value, body, init }) {
    try {
      // Create wallet contract from keypair
      const workchain = 0;
      const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
      const walletContract = client.open(wallet);
      const walletSender = walletContract.sender(keyPair.secretKey);

      logger.info('Sending TON transaction', {
        to: to.toString(),
        value: fromNano(value),
        hasInit: !!init
      });

      // Send transaction
      const result = await walletSender.send({
        to,
        value,
        body,
        init
      });

      logger.info('TON transaction sent', {
        hash: result.toString()
      });

      return {
        hash: result.toString(),
        success: true
      };
    } catch (error) {
      logger.error('TON transaction failed', { error: error.message });
      throw new Error(`TON transaction sending failed: ${error.message}`);
    }
  }

  async waitForTransaction(client, contractAddress, maxAttempts = 30) {
    // Wait for transaction confirmation by checking contract state
    // Note: TON doesn't have direct transaction hash lookup
    // We check if the contract exists and is active instead
    const address = contractAddress instanceof Address ? contractAddress : Address.parse(contractAddress);
    let attempts = 0;
    
    logger.info('Waiting for transaction confirmation', {
      address: address.toString(),
      maxAttempts
    });
    
    while (attempts < maxAttempts) {
      try {
        // Check if contract exists by trying to get its balance or state
        const balance = await client.getBalance(address);
        
        // If contract has balance or exists, transaction likely succeeded
        // For deployment, we check if contract is active by calling a get method
        try {
          // Try to call a get method to verify contract is deployed
          await client.runMethod(address, 'get_owner');
          logger.info('Contract confirmed active', {
            address: address.toString(),
            attempts,
            balance: fromNano(balance)
          });
          return true;
        } catch (methodError) {
          // Contract might not be fully initialized yet
          if (attempts < 5) {
            // Wait a bit longer for initial deployment
            await new Promise(resolve => setTimeout(resolve, 3000));
            attempts++;
            continue;
          }
          
          // After 5 attempts, if we still can't call methods, check balance
          // If balance > 0, contract exists but might not be initialized
          if (balance > BigInt(0)) {
            logger.info('Contract exists but not fully initialized', {
              address: address.toString(),
              attempts,
              balance: fromNano(balance)
            });
            return true; // Contract exists, assume deployment succeeded
          }
        }
        
        // Wait before next attempt
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;
      } catch (error) {
        logger.warn('Transaction wait error', {
          error: error.message,
          attempts,
          address: address.toString()
        });
        
        // If it's a network error, wait and retry
        if (attempts < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        attempts++;
      }
    }
    
    logger.warn('Transaction wait timeout', {
      address: address.toString(),
      maxAttempts
    });
    return false;
  }

  async callGetMethod(client, address, method, args = []) {
    try {
      logger.debug('Calling TON get method', { address: address.toString(), method, args });
      
      // Call get method on contract
      const result = await client.callGetMethod(address, method, args);
      
      // Parse result based on method return type
      if (method === 'get_owner') {
        return result.stack.readAddress();
      } else if (method === 'get_last_proof_of_life' || method === 'get_timelock_period') {
        return result.stack.readBigNumber();
      } else if (method === 'is_inheritance_claimable') {
        return result.stack.readBoolean();
      } else if (method === 'get_beneficiary_share') {
        return result.stack.readBigNumber();
      } else {
        // Return first stack item as BigInt
        return result.stack.readBigNumber();
      }
    } catch (error) {
      logger.error('TON callGetMethod failed', {
        address: address.toString(),
        method,
        error: error.message
      });
      // Don't return mock data - throw error instead
      // This ensures callers know the method call failed
      throw new Error(`Failed to call get method '${method}' on contract ${address.toString()}: ${error.message}`);
    }
  }

  async getBalance(address, network = 'testnet') {
    try {
      const client = this.getClient(network);
      
      // Get balance using TON client
      const balance = await client.getBalance(address);
      
      logger.debug('TON balance retrieved', {
        address: address.toString(),
        balance: fromNano(balance),
        network
      });
      
      return balance;
    } catch (error) {
      logger.error('TON balance check failed', {
        address: address.toString(),
        network,
        error: error.message
      });
      // Return 0 if balance check fails (contract might not exist)
      return BigInt(0);
    }
  }

  /**
   * Validate TON address
   */
  isValidAddress(address) {
    try {
      Address.parse(address);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Format TON amount
   */
  formatTON(nanotons) {
    return (Number(nanotons) / 1e9).toFixed(2) + ' TON';
  }

  /**
   * Get network info
   */
  getNetworkInfo(network = 'testnet') {
    if (network === 'mainnet') {
      return {
        name: 'TON Mainnet',
        chainId: -239,
        rpcUrl: process.env.TON_CENTER_MAINNET || 'https://toncenter.com/api/v2/jsonRPC',
        explorerUrl: 'https://tonscan.org',
        currency: 'TON'
      };
    } else {
      return {
        name: 'TON Testnet',
        chainId: -3,
        rpcUrl: process.env.TON_CENTER_TESTNET || 'https://testnet.toncenter.com/api/v2/jsonRPC',
        explorerUrl: 'https://testnet.tonscan.org',
        currency: 'TON'
      };
    }
  }
}

export default TONService;