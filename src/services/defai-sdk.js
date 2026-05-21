/**
 * DEFAI SDK Integration Service for HEIR.ES
 * Provides inheritance contract elements for the DEFAI ecosystem
 */

import { DefaiElement, createElementSDK, SDK_EVENTS } from '../../external/defai/element-sdk/sdk/lib/index.js';
import { vault } from './vault';

let sdkInstance = null;

function getSDK() {
  if (!sdkInstance) {
    const apiUrl = typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
      ? import.meta.env.VITE_API_URL
      : null;
    sdkInstance = createElementSDK({ apiUrl });
  }
  return sdkInstance;
}

/**
 * HEIR.ES Inheritance Contract Element
 * Integrates our inheritance smart contract system with DEFAI Elements
 */
export class HeirInheritanceElement extends DefaiElement {
  constructor() {
    super();
    
    this.metadata = {
      id: 'heir-inheritance-contract',
      name: 'HEIR Inheritance Contract Builder',
      version: '1.0.0',
      author: 'HEIR.ES Team',
      description: 'Create secure inheritance smart contracts for digital assets without writing code',
      category: 'DEFAI',
      tags: ['inheritance', 'smart-contracts', 'defi', 'legal', 'estate-planning'],
      icon: '/assets/icons/heir-logo.svg',
      screenshots: [
        '/assets/screenshots/heir-builder.png',
        '/assets/screenshots/heir-dashboard.png'
      ],
      minSize: { width: 400, height: 300 },
      maxSize: { width: 1200, height: 800 },
      defaultSize: { width: 800, height: 600 },
      tierRequired: 'bronze',
      price: 500
    };

    this.permissions = {
      network: true,
      storage: true,
      notifications: true,
      clipboard: false,
      canReceiveFrom: ['*'],
      canSendTo: ['*'],
      portfolio: true,
      transactions: true,
      aiChat: false,
      wallet: true,
      maxMemory: 100,
      maxCpu: 10
    };
    
    this.setState({
      currentStep: 'blockchain-selection',
      contractData: null,
      deployedContract: null,
      isDeploying: false,
      formData: {
        blockchain: null,
        network: null,
        ownerAddress: null,
        assets: [],
        beneficiaries: [],
        inheritanceTemplate: null,
        deadMansSwitch: null
      }
    });
  }

  async onMount(context) {
    try {
      await super.onMount(context);
      
      if (context?.api?.getPortfolio) {
        try {
          const portfolio = await context.api.getPortfolio();
          this.setState({ portfolio });
        } catch (portfolioError) {
          console.warn('Portfolio loading failed, continuing without portfolio data:', portfolioError.message);
          this.setState({ portfolio: { assets: [] } }); // Fallback empty portfolio
        }
      } else {
        console.warn('Portfolio API not available');
        this.setState({ portfolio: { assets: [] } });
      }
      
      this.emitToOthers('heir-element-mounted', {
        elementId: this.metadata.id,
        capabilities: ['contract-generation', 'inheritance-planning', 'gas-estimation', 'contract-verification']
      });
    } catch (error) {
      console.error('Critical error during element mounting:', error);
      this.showError(`Failed to initialize HEIR element: ${error.message}`);
      throw error; // Re-throw critical mounting errors
    }
  }

  async onUnmount() {
    try {
      if (this.permissions.storage) {
        try {
          await this.saveData('last-session', this.getState());
        } catch (saveError) {
          console.warn('Failed to save session data during unmount:', saveError.message);
          // Don't block unmounting for save failures
        }
      }
      
      this.emitToOthers('heir-element-unmounted', {
        elementId: this.metadata.id
      });

      await super.onUnmount();
    } catch (error) {
      console.error('Error during element unmounting:', error);
      // Continue with unmount even if there are errors
      await super.onUnmount();
    }
  }

  async onResize(size) {
    this.setState({ 
      containerSize: size,
      compactMode: size.width < 600 
    });
    
    // Emit lifecycle event for resize
    this.emit('lifecycle', { event: 'resize', size });
  }

  async onSettingsChange(settings) {
    this.setState({ settings });
  }

  async generateInheritanceContract(formData) {
    this.setState({ isDeploying: true });

    const sdk = getSDK();
    const contractData = await sdk.generateContract(formData);
    
    this.setState({ 
      contractData,
      isDeploying: false 
    });
    
    this.emitToOthers('inheritance-contract-generated', {
      contractAddress: contractData.metadata?.address || null,
      owner: formData.ownerAddress,
      beneficiaries: formData.beneficiaries.length,
      blockchain: contractData.metadata?.blockchain
    });
    
    if (this.currentContext) {
      this.currentContext.api.sendNotification({
        title: 'Contract Generated!',
        message: 'Your inheritance contract has been successfully generated',
        type: 'success',
        actions: [
          { label: 'View Contract', action: 'view-contract' },
          { label: 'Deploy Now', action: 'deploy-contract' }
        ]
      });
    }
    
    return contractData;
  }

  validateFormData(formData) {
    const errors = [];
    
    if (!formData.blockchain || !['evm', 'solana'].includes(formData.blockchain)) {
      errors.push('Invalid blockchain selection');
    }
    
    if (!formData.network) {
      errors.push('Network selection required');
    }
    
    if (!formData.ownerAddress || !this.validateAddress(formData.ownerAddress, formData.blockchain)) {
      errors.push('Invalid owner address');
    }
    
    if (!formData.assets || formData.assets.length === 0) {
      errors.push('At least one asset required');
    }
    
    if (!formData.beneficiaries || formData.beneficiaries.length === 0) {
      errors.push('At least one beneficiary required');
    }
    
    if (formData.beneficiaries) {
      const beneficiaryValidation = this.validateBeneficiaries(formData.beneficiaries);
      if (!beneficiaryValidation.isValid) {
        errors.push(...beneficiaryValidation.errors);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  validateBeneficiaries(beneficiaries) {
    const errors = [];
    let totalPercentage = 0;
    
    for (const beneficiary of beneficiaries) {
      if (!beneficiary.name || beneficiary.name.trim().length === 0) {
        errors.push('Beneficiary name required');
      }
      
      if (!beneficiary.address || !this.validateAddress(beneficiary.address, 'auto')) {
        errors.push(`Invalid address for beneficiary ${beneficiary.name || 'unnamed'}`);
      }
      
      if (!beneficiary.percentage || beneficiary.percentage <= 0) {
        errors.push(`Invalid percentage for beneficiary ${beneficiary.name || 'unnamed'}`);
      }
      
      totalPercentage += beneficiary.percentage || 0;
    }
    
    if (Math.abs(totalPercentage - 100) > 0.01) {
      errors.push('Beneficiary percentages must total 100%');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  validateAddress(address, blockchain) {
    if (!address || typeof address !== 'string') return false;
    
    if (blockchain === 'evm' || (blockchain === 'auto' && address.startsWith('0x'))) {
      // Basic EVM address validation
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    }
    
    if (blockchain === 'solana' || (blockchain === 'auto' && !address.startsWith('0x'))) {
      // Basic Solana address validation (base58, ~44 characters)
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    }
    
    return false;
  }

  async generateContract(formData) {
    const validation = this.validateFormData(formData);
    if (!validation || !validation.isValid) {
      const errors = validation?.errors || ['Unknown validation error'];
      throw new Error(`Form validation failed: ${errors.join(', ')}`);
    }
    
    return await this._withRetry(async () => {
      // Call the actual HEIR.ES contract generation API instead of non-existent DEFAI API
      const apiUrl = import.meta.env?.VITE_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/contracts/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(`API request failed (${response.status}): ${error.error || response.statusText}`);
      }
      
      return await response.json();
    }, 'Contract generation', 3);
  }

  async _withRetry(operation, operationName, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        // Don't retry validation errors or client errors
        if (this._isNonRetryableError(error)) {
          throw error;
        }
        
        if (attempt === maxRetries) {
          console.error(`${operationName} failed after ${maxRetries} attempts:`, error);
          throw new Error(`${operationName} failed after ${maxRetries} attempts: ${error.message}`);
        }
        
        const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
        const jitter = Math.random() * 500; // Add jitter to prevent thundering herd
        const totalDelay = delay + jitter;
        
        console.warn(`${operationName} attempt ${attempt} failed, retrying in ${Math.round(totalDelay)}ms:`, error.message);
        await new Promise(resolve => setTimeout(resolve, totalDelay));
      }
    }
    
    throw lastError;
  }

  _isNonRetryableError(error) {
    // Don't retry validation errors, authentication errors, or client errors
    if (error.message.includes('validation') || 
        error.message.includes('invalid') ||
        error.message.includes('unauthorized') ||
        error.message.includes('forbidden') ||
        error.status >= 400 && error.status < 500) {
      return true;
    }
    
    // Retry network errors, timeouts, and server errors
    return false;
  }

  async deployContract(contractData, network, options = {}) {
    this.setState({ isDeploying: true });

    try {
      if (!contractData?.code) {
        throw new Error('No contract code provided for deployment');
      }

      const sdk = getSDK();
      const deployResult = await sdk.deployContract(contractData.code, {
        network,
        ...options,
      });
      
      if (!deployResult?.address) {
        throw new Error('Deployment failed: No contract address returned');
      }
      
      this.setState({ 
        deployedContract: deployResult,
        isDeploying: false 
      });
      
      try {
        await this.saveData('deployed-contracts', {
          ...await this.loadData('deployed-contracts') || {},
          [deployResult.address]: {
            ...deployResult,
            timestamp: Date.now(),
            network
          }
        });
      } catch (saveError) {
        console.warn('Failed to save deployed contract data:', saveError.message);
        // Continue with deployment success even if save fails
      }
      
      this.emitToOthers('inheritance-contract-deployed', {
        contractAddress: deployResult.address,
        network,
        chainId: deployResult.chainId,
        gasUsed: deployResult.gasUsed
      });
      
      this.showSuccess(`Contract successfully deployed to ${network}`, {
        contractAddress: deployResult.address
      });
      
      return deployResult;
    } catch (error) {
      this.setState({ isDeploying: false });
      this.showError(`Contract deployment failed: ${error.message}`);
      throw error;
    }
  }

  async verifyContract(address, chainId, options = {}) {
    const sdk = getSDK();
    return sdk.verifyContract(address, chainId, options);
  }

  async estimateGas(config) {
    const sdk = getSDK();
    return sdk.estimateGas(config);
  }

  async getDeployedContracts() {
    const contracts = await this.loadData('deployed-contracts') || {};
    return Object.values(contracts);
  }

  async monitorContract(contractAddress) {
    const events = await vault.getContractEvents(contractAddress);
    
    events.forEach(event => {
      this.emitToOthers('contract-event', {
        contractAddress,
        event: event.type,
        data: event.data
      });
    });
    
    return events;
  }

  setupMessageHandlers() {
    this.onFromOthers('portfolio-updated', (data) => {
      this.setState({ portfolio: data.portfolio });
    });
    
    this.onFromOthers('price-update', (data) => {
      this.updateAssetPrices(data.prices);
    });
    
    this.onFromOthers('wallet-changed', (data) => {
      this.handleWalletChange(data.address);
    });
  }

  updateAssetPrices(prices) {
    const formData = this.getState().formData;
    const updatedAssets = formData.assets.map(asset => ({
      ...asset,
      currentPrice: prices[asset.symbol],
      usdValue: asset.amount * (prices[asset.symbol] || 0)
    }));
    
    this.setState({ 
      formData: { ...formData, assets: updatedAssets }
    });
  }

  async handleWalletChange(newAddress) {
    const formData = this.getState().formData;
    this.setState({
      formData: { ...formData, ownerAddress: newAddress }
    });
    
    try {
      const portfolio = await this.currentContext?.api.getPortfolio();
      this.setState({ portfolio });
    } catch (error) {
      console.error('Failed to reload portfolio:', error);
    }
  }

  showError(message) {
    if (this.currentContext) {
      this.currentContext.api.sendNotification({
        title: 'Error',
        message,
        type: 'error',
        duration: 5000
      });
    }
  }


  async exportContractData(format = 'json') {
    const state = this.getState();
    const exportData = {
      metadata: this.metadata,
      contractData: state.contractData,
      deployedContract: state.deployedContract,
      formData: state.formData,
      timestamp: Date.now()
    };
    
    switch (format) {
      case 'json':
        return JSON.stringify(exportData, null, 2);
      case 'csv':
        return this.convertToCSV(exportData);
      default:
        return exportData;
    }
  }

  convertToCSV(data) {
    if (!data.formData?.beneficiaries) return '';
    
    const headers = ['Name', 'Address', 'Percentage', 'Relationship'];
    const rows = data.formData.beneficiaries.map(b => [
      b.name,
      b.address,
      b.percentage + '%',
      b.relationship || ''
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}

/**
 * Factory function to create HEIR inheritance elements
 */
export function createHeirElement() {
  return new HeirInheritanceElement();
}

/**
 * Get the singleton SDK instance for direct SDK operations
 */
export function getElementSDK() {
  return getSDK();
}

/**
 * Integration utility functions
 */
export const DefaiIntegration = {
  getSDK() {
    return getSDK();
  },

  async initialize(options = {}) {
    console.log('Initializing DEFAI SDK integration for HEIR.ES');
    if (options.apiUrl) {
      // Override the SDK instance with provided API URL
      sdkInstance = createElementSDK(options);
    } else {
      getSDK();
    }
    this.registerElementTypes();
    this.setupEventListeners();
    return true;
  },

  registerElementTypes() {
    window.DefaiElements = window.DefaiElements || {};
    window.DefaiElements['heir-inheritance-contract'] = HeirInheritanceElement;
  },

  setupEventListeners() {
    window.addEventListener('defai-workspace-ready', () => {
      console.log('DEFAI workspace ready, HEIR elements available');
    });
  },

  createElementManifest() {
    const element = new HeirInheritanceElement();
    
    return {
      manifest: {
        metadata: element.metadata,
        permissions: element.permissions,
        dependencies: {
          '@solana/web3.js': '^1.x',
          'ethers': '^6.x',
          'react': '>=18.0.0'
        },
        build: {
          entry: 'src/index.jsx',
          output: 'dist/heir-inheritance-element.js',
          framework: 'react'
        }
      }
    };
  }
};

export { SDK_EVENTS };
