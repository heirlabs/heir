/**
 * MCP Server Wrapper
 * Exposes HEIR.ES platform capabilities as MCP tools and resources
 */
import { EventEmitter } from 'events';
import { createLogger } from '../utils/logger.js';
import { generateSolidityContract } from '../generators/solidity.js';
import { generateSolanaContract } from '../generators/solana.js';
import { getMCPResourceProvider } from './mcpResourceProvider.js';

const logger = createLogger('MCPServerWrapper');

/**
 * MCP Server implementation that exposes platform capabilities
 */
export class MCPServerWrapper extends EventEmitter {
  constructor() {
    super();
    this.tools = this.initializeTools();
    this.resources = this.initializeResources();
    this.resourceProvider = getMCPResourceProvider();
    this.capabilities = {
      tools: true,
      resources: true,
      sampling: false, // We don't provide sampling
      tasks: true
    };
  }

  /**
   * Initialize available tools
   */
  initializeTools() {
    return [
      {
        name: 'heir.generateContract',
        description: 'Generate a smart contract for inheritance planning',
        inputSchema: {
          type: 'object',
          properties: {
            blockchain: {
              type: 'string',
              enum: ['evm', 'solana'],
              description: 'Blockchain type'
            },
            network: {
              type: 'string',
              enum: ['ethereum', 'polygon', 'base', 'avalanche', 'solana'],
              description: 'Specific network'
            },
            ownerAddress: {
              type: 'string',
              description: 'Contract owner wallet address'
            },
            beneficiaries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  address: { type: 'string' },
                  percentage: { type: 'number' }
                }
              }
            },
            assets: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['native', 'token', 'nft'] },
                  address: { type: 'string' },
                  amount: { type: 'string' },
                  symbol: { type: 'string' }
                }
              }
            },
            inheritanceTemplate: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['perCapita', 'perStirpes', 'forcedHeirship', 'islamic', 'custom']
                },
                parameters: { type: 'object' }
              }
            },
            deadMansSwitch: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['timeout', 'oracle'] },
                lockupPeriod: { type: 'number' },
                gracePeriod: { type: 'number' }
              }
            }
          },
          required: ['blockchain', 'network', 'ownerAddress', 'beneficiaries']
        }
      },
      {
        name: 'heir.calculateInheritance',
        description: 'Calculate inheritance distribution based on legal template',
        inputSchema: {
          type: 'object',
          properties: {
            template: {
              type: 'string',
              enum: ['perCapita', 'perStirpes', 'forcedHeirship', 'islamic', 'custom'],
              description: 'Legal template type'
            },
            estate: {
              type: 'object',
              properties: {
                totalValue: { type: 'number' },
                assets: { type: 'array' }
              }
            },
            beneficiaries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  relationship: { type: 'string' },
                  customShare: { type: 'number' }
                }
              }
            },
            jurisdiction: {
              type: 'string',
              description: 'Legal jurisdiction'
            }
          },
          required: ['template', 'estate', 'beneficiaries']
        }
      },
      {
        name: 'heir.validateAssets',
        description: 'Validate cryptocurrency assets on blockchain',
        inputSchema: {
          type: 'object',
          properties: {
            network: {
              type: 'string',
              enum: ['ethereum', 'polygon', 'base', 'avalanche', 'solana']
            },
            assets: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['native', 'token', 'nft'] },
                  address: { type: 'string' },
                  owner: { type: 'string' }
                }
              }
            }
          },
          required: ['network', 'assets']
        }
      },
      {
        name: 'heir.queryVault',
        description: 'Query deployed vault contract status',
        inputSchema: {
          type: 'object',
          properties: {
            vaultAddress: {
              type: 'string',
              description: 'Vault contract address'
            },
            network: {
              type: 'string',
              enum: ['ethereum', 'polygon', 'base', 'avalanche', 'solana']
            }
          },
          required: ['vaultAddress', 'network']
        }
      },
      {
        name: 'heir.createSwarmConfiguration',
        description: 'Create a custom swarm configuration',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            selectedAgents: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  role: { type: 'string' }
                }
              }
            },
            layout: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['grid', 'circle', 'hierarchy', 'compact'] },
                columns: { type: 'number' }
              }
            },
            branding: {
              type: 'object',
              properties: {
                firmName: { type: 'string' },
                primaryColor: { type: 'string' },
                welcomeMessage: { type: 'string' }
              }
            }
          },
          required: ['name', 'selectedAgents']
        }
      }
    ];
  }

  /**
   * Initialize available resources
   */
  initializeResources() {
    return [
      {
        uri: 'heir://templates/legal',
        name: 'Legal Templates',
        description: 'Available legal inheritance templates with detailed examples',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://templates/contracts',
        name: 'Contract Templates',
        description: 'Smart contract templates for different blockchains',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://jurisdictions',
        name: 'Jurisdiction Data',
        description: 'Legal jurisdiction information and requirements',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://agents/available',
        name: 'Available Agents',
        description: 'List of available AI agents for swarms',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://networks/supported',
        name: 'Supported Networks',
        description: 'Supported blockchain networks and their configurations',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://documentation/quickstart',
        name: 'Quick Start Guide',
        description: 'Getting started with BYOA integration',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://documentation/api',
        name: 'API Reference',
        description: 'Complete MCP API documentation',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://examples/nodejs-mcp-server',
        name: 'Node.js Example',
        description: 'Example MCP server implementation in Node.js',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://examples/python-mcp-server',
        name: 'Python Example',
        description: 'Example MCP server implementation in Python',
        mimeType: 'application/json'
      },
      {
        uri: 'heir://examples/integration-example',
        name: 'Integration Example',
        description: 'Example of using HEIR.ES platform tools',
        mimeType: 'application/json'
      }
    ];
  }

  /**
   * Handle tool execution
   */
  async executeTool(toolName, params) {
    logger.info(`Executing platform tool: ${toolName}`, params);
    
    try {
      switch (toolName) {
        case 'heir.generateContract':
          return await this.generateContract(params);
          
        case 'heir.calculateInheritance':
          return await this.calculateInheritance(params);
          
        case 'heir.validateAssets':
          return await this.validateAssets(params);
          
        case 'heir.queryVault':
          return await this.queryVault(params);
          
        case 'heir.createSwarmConfiguration':
          return await this.createSwarmConfiguration(params);
          
        default:
          throw new Error(`Unknown tool: ${toolName}`);
      }
    } catch (error) {
      logger.error(`Tool execution failed: ${toolName}`, error);
      throw error;
    }
  }

  /**
   * Handle resource retrieval
   */
  async getResource(resourceUri) {
    logger.info(`Getting platform resource: ${resourceUri}`);
    
    try {
      return await this.resourceProvider.getResource(resourceUri);
    } catch (error) {
      logger.error(`Resource retrieval failed: ${resourceUri}`, error);
      throw error;
    }
  }

  /**
   * Tool implementations
   */
  
  async generateContract(params) {
    try {
      let contractCode;
      
      // Use appropriate generator based on blockchain type
      if (params.blockchain === 'solana') {
        contractCode = await generateSolanaContract(params);
      } else {
        // Default to EVM (Solidity)
        contractCode = await generateSolidityContract(params);
      }
      
      return {
        success: true,
        contractCode,
        gasEstimate: this.estimateGas(params),
        deploymentCost: this.estimateDeploymentCost(params),
        warnings: this.validateContractParams(params)
      };
    } catch (error) {
      logger.error('Contract generation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async calculateInheritance(params) {
    try {
      // For now, provide a simple calculation
      // In production, this would integrate with the template system
      const totalValue = params.estate?.totalValue || 0;
      const beneficiaries = params.beneficiaries || [];
      
      const distribution = beneficiaries.map(beneficiary => ({
        name: beneficiary.name,
        relationship: beneficiary.relationship,
        share: beneficiary.customShare || (100 / beneficiaries.length),
        amount: totalValue * ((beneficiary.customShare || (100 / beneficiaries.length)) / 100)
      }));
      
      return {
        success: true,
        distribution,
        legalNotes: this.getLegalNotes(params.template, params.jurisdiction)
      };
    } catch (error) {
      logger.error('Inheritance calculation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async validateAssets(params) {
    try {
      const validationResults = [];
      
      // Simple validation for now
      // In production, this would check actual blockchain data
      for (const asset of params.assets) {
        // Basic validation rules
        let isValid = true;
        let validationMessage = 'Valid';
        
        // Check address format
        if (params.network === 'solana') {
          // Solana address validation (base58, 32-44 chars)
          isValid = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(asset.address);
          if (!isValid) validationMessage = 'Invalid Solana address format';
        } else {
          // EVM address validation (0x + 40 hex chars)
          isValid = /^0x[a-fA-F0-9]{40}$/.test(asset.address);
          if (!isValid) validationMessage = 'Invalid EVM address format';
        }
        
        validationResults.push({
          asset: asset.address,
          type: asset.type,
          valid: isValid,
          owner: asset.owner,
          message: validationMessage
        });
      }
      
      return {
        success: true,
        results: validationResults,
        allValid: validationResults.every(r => r.valid)
      };
    } catch (error) {
      logger.error('Asset validation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async queryVault(params) {
    try {
      // Mock vault data for now
      // In production, this would query actual blockchain
      const vaultData = {
        address: params.vaultAddress,
        network: params.network,
        owner: '0x' + '0'.repeat(40),
        beneficiaries: [],
        assets: [],
        isActive: true,
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString()
      };
      
      return {
        success: true,
        vault: vaultData,
        status: vaultData.isActive ? 'active' : 'inactive'
      };
    } catch (error) {
      logger.error('Vault query failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async createSwarmConfiguration(params) {
    // Check if we're in production and missing required dependencies
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction) {
      throw new Error('Swarm configuration not available in production - missing SwarmConfiguration model integration');
    }
    
    // Development mock response
    logger.warn('Using mock swarm configuration in development');
    return {
      success: true,
      swarmId: `swarm_${Date.now()}`,
      embedUrl: `https://api.heir.es/embed/swarm/${Date.now()}`,
      configuration: params
    };
  }

  /**
   * Helper methods
   */
  
  estimateGas(params) {
    // Simplified gas estimation
    const baseGas = 500000;
    const perBeneficiary = 50000;
    const perAsset = 30000;
    
    return baseGas + 
      (params.beneficiaries?.length || 0) * perBeneficiary +
      (params.assets?.length || 0) * perAsset;
  }

  estimateDeploymentCost(params) {
    const gasEstimate = this.estimateGas(params);
    const gasPrice = 30; // gwei
    const ethPrice = 3000; // USD
    
    const costInEth = (gasEstimate * gasPrice) / 1e9;
    const costInUsd = costInEth * ethPrice;
    
    return {
      eth: costInEth.toFixed(4),
      usd: costInUsd.toFixed(2)
    };
  }

  validateContractParams(params) {
    const warnings = [];
    
    if (!params.beneficiaries || params.beneficiaries.length === 0) {
      warnings.push('No beneficiaries specified');
    }
    
    const totalPercentage = params.beneficiaries?.reduce(
      (sum, b) => sum + (b.percentage || 0), 0
    );
    
    if (totalPercentage !== 100) {
      warnings.push(`Total beneficiary percentage is ${totalPercentage}%, should be 100%`);
    }
    
    if (!params.deadMansSwitch) {
      warnings.push('No dead mans switch configured');
    }
    
    return warnings;
  }

  getLegalNotes(template, jurisdiction) {
    const notes = [];
    
    if (template === 'forcedHeirship') {
      notes.push('Forced heirship rules apply - certain heirs cannot be disinherited');
    }
    
    if (template === 'islamic') {
      notes.push('Distribution follows Sharia law principles');
      notes.push('Male heirs receive double the share of female heirs in some cases');
    }
    
    if (jurisdiction === 'US') {
      notes.push('State-specific laws may apply');
      notes.push('Consider tax implications');
    }
    
    return notes;
  }
}

/**
 * Singleton instance
 */
let serverInstance = null;

export function getMCPServerWrapper() {
  if (!serverInstance) {
    serverInstance = new MCPServerWrapper();
  }
  return serverInstance;
}

export default MCPServerWrapper;