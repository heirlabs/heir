/**
 * MCP Resource Provider Service
 * Provides detailed resource data for MCP-connected agents
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createLogger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logger = createLogger('MCPResourceProvider');

/**
 * Resource provider for MCP server
 */
export class MCPResourceProvider {
  constructor() {
    this.resourceCache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Get resource by URI
   */
  async getResource(uri) {
    logger.info(`Fetching resource: ${uri}`);

    // Check cache first
    const cached = this.getCachedResource(uri);
    if (cached) {
      return cached;
    }

    try {
      let resource;
      
      switch (true) {
        case uri.startsWith('heir://templates/legal'):
          resource = await this.getLegalTemplates(uri);
          break;
          
        case uri.startsWith('heir://templates/contracts'):
          resource = await this.getContractTemplates(uri);
          break;
          
        case uri.startsWith('heir://jurisdictions'):
          resource = await this.getJurisdictions(uri);
          break;
          
        case uri.startsWith('heir://agents'):
          resource = await this.getAgents(uri);
          break;
          
        case uri.startsWith('heir://networks'):
          resource = await this.getNetworks(uri);
          break;
          
        case uri.startsWith('heir://documentation'):
          resource = await this.getDocumentation(uri);
          break;
          
        case uri.startsWith('heir://examples'):
          resource = await this.getExamples(uri);
          break;
          
        default:
          throw new Error(`Unknown resource URI: ${uri}`);
      }
      
      // Cache the resource
      this.cacheResource(uri, resource);
      return resource;
      
    } catch (error) {
      logger.error(`Failed to fetch resource: ${uri}`, error);
      throw error;
    }
  }

  /**
   * Get legal templates resource
   */
  async getLegalTemplates(uri) {
    const templates = {
      perCapita: {
        id: 'perCapita',
        name: 'Per Capita',
        description: 'Equal distribution among beneficiaries at the same generational level',
        jurisdictions: ['US', 'UK', 'CA', 'AU'],
        rules: {
          distribution: 'equal',
          generationalLevels: true,
          representation: false
        },
        example: {
          estate: 1000000,
          beneficiaries: [
            { name: 'Child 1', share: 333333.33 },
            { name: 'Child 2', share: 333333.33 },
            { name: 'Child 3', share: 333333.33 }
          ]
        }
      },
      perStirpes: {
        id: 'perStirpes',
        name: 'Per Stirpes',
        description: 'Distribution by family branch with representation',
        jurisdictions: ['US', 'UK', 'CA', 'AU'],
        rules: {
          distribution: 'byBranch',
          generationalLevels: true,
          representation: true
        },
        example: {
          estate: 1000000,
          beneficiaries: [
            { name: 'Child 1', share: 333333.33 },
            { name: 'Child 2 (deceased)', share: 0 },
            { name: 'Grandchild 1 (from Child 2)', share: 166666.67 },
            { name: 'Grandchild 2 (from Child 2)', share: 166666.67 },
            { name: 'Child 3', share: 333333.33 }
          ]
        }
      },
      forcedHeirship: {
        id: 'forcedHeirship',
        name: 'Forced Heirship',
        description: 'Civil law mandatory inheritance portions',
        jurisdictions: ['FR', 'DE', 'ES', 'IT', 'JP', 'BR'],
        rules: {
          distribution: 'mandatory',
          reservedPortion: 0.5,
          freeQuota: 0.5,
          protectedHeirs: ['children', 'spouse']
        },
        example: {
          estate: 1000000,
          beneficiaries: [
            { name: 'Child 1', share: 250000, type: 'reserved' },
            { name: 'Child 2', share: 250000, type: 'reserved' },
            { name: 'Friend', share: 500000, type: 'free' }
          ]
        }
      },
      islamic: {
        id: 'islamic',
        name: 'Islamic Law (Sharia)',
        description: 'Distribution according to Islamic inheritance laws',
        jurisdictions: ['AE', 'SA', 'EG', 'ID', 'MY', 'PK'],
        rules: {
          distribution: 'quranic',
          maleShare: 2,
          femaleShare: 1,
          spouseShare: { male: 0.25, female: 0.125 },
          wasiyyah: 0.333 // Max 1/3 for non-heirs
        },
        example: {
          estate: 1000000,
          beneficiaries: [
            { name: 'Son', share: 444444.44, gender: 'male' },
            { name: 'Daughter', share: 222222.22, gender: 'female' },
            { name: 'Wife', share: 125000, role: 'spouse' },
            { name: 'Charity', share: 208333.33, type: 'wasiyyah' }
          ]
        }
      },
      custom: {
        id: 'custom',
        name: 'Custom Distribution',
        description: 'User-defined distribution percentages',
        jurisdictions: ['ALL'],
        rules: {
          distribution: 'userDefined',
          validation: 'totalEquals100',
          restrictions: 'jurisdictionDependent'
        }
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(templates, null, 2)
        }
      ]
    };
  }

  /**
   * Get contract templates resource
   */
  async getContractTemplates(uri) {
    const templates = {
      evm: {
        name: 'EVM Inheritance Vault',
        version: '2.0.0',
        blockchain: 'evm',
        networks: ['ethereum', 'polygon', 'base', 'avalanche'],
        features: [
          'Multi-asset support (ETH, ERC20, ERC721, ERC1155)',
          'Dead mans switch activation',
          'Oracle integration',
          'Emergency recovery',
          'Upgradeable proxy pattern',
          'Gas optimization'
        ],
        security: {
          audited: true,
          auditor: 'OpenZeppelin',
          auditDate: '2024-01-15',
          vulnerabilities: 'None'
        },
        gasEstimates: {
          deployment: '2,500,000',
          addBeneficiary: '50,000',
          depositAsset: '100,000',
          claimInheritance: '150,000'
        },
        contractSize: '24.5 KB'
      },
      solana: {
        name: 'Solana Inheritance Program',
        version: '1.0.0',
        blockchain: 'solana',
        networks: ['solana-mainnet', 'solana-devnet'],
        features: [
          'SPL token support',
          'NFT support (Metaplex)',
          'Time-locked activation',
          'Multi-signature support',
          'Program derived addresses (PDAs)',
          'Rent optimization'
        ],
        security: {
          audited: true,
          auditor: 'Sec3',
          auditDate: '2024-02-20',
          vulnerabilities: 'None'
        },
        costEstimates: {
          deployment: '5 SOL',
          accountCreation: '0.01 SOL',
          transaction: '0.00025 SOL'
        },
        programSize: '180 KB'
      },
      ton: {
        name: 'TON Inheritance Contract',
        version: '0.5.0',
        blockchain: 'ton',
        networks: ['ton-mainnet', 'ton-testnet'],
        features: [
          'Native TON support',
          'Jetton token support',
          'NFT support',
          'Sharded architecture',
          'Async message passing'
        ],
        security: {
          audited: false,
          status: 'Beta',
          warnings: ['Not audited', 'Use at own risk']
        }
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(templates, null, 2)
        }
      ]
    };
  }

  /**
   * Get jurisdictions resource
   */
  async getJurisdictions(uri) {
    const jurisdictions = {
      'united-states': {
        code: 'US',
        name: 'United States',
        legalSystem: 'common-law',
        states: {
          'california': {
            intestacyRules: 'community-property',
            probateRequired: true,
            smallEstateLimit: 184500
          },
          'new-york': {
            intestacyRules: 'common-law',
            probateRequired: true,
            smallEstateLimit: 50000
          },
          'texas': {
            intestacyRules: 'community-property',
            probateRequired: true,
            smallEstateLimit: 75000
          },
          'florida': {
            intestacyRules: 'common-law',
            homesteadProtection: true,
            probateRequired: true
          }
        },
        federalTaxes: {
          estateTaxExemption: 12920000,
          estateTaxRate: 0.4,
          giftTaxExemption: 17000
        }
      },
      'united-kingdom': {
        code: 'UK',
        name: 'United Kingdom',
        legalSystem: 'common-law',
        regions: {
          'england-wales': {
            intestacyRules: 'statutory-legacy',
            spouseAllowance: 322000,
            probateThreshold: 5000
          },
          'scotland': {
            intestacyRules: 'legal-rights',
            priorRights: true
          },
          'northern-ireland': {
            intestacyRules: 'similar-england',
            spouseAllowance: 250000
          }
        },
        inheritanceTax: {
          nilRateBand: 325000,
          residenceNilRateBand: 175000,
          taxRate: 0.4
        }
      },
      'france': {
        code: 'FR',
        name: 'France',
        legalSystem: 'civil-law',
        forcedHeirship: {
          enabled: true,
          reservedPortion: {
            '1child': 0.5,
            '2children': 0.667,
            '3+children': 0.75
          },
          protectedHeirs: ['children', 'descendants']
        },
        inheritanceTax: {
          spouseExemption: 'full',
          childAllowance: 100000,
          rates: {
            directLine: { min: 0.05, max: 0.45 },
            siblings: { min: 0.35, max: 0.45 },
            others: 0.6
          }
        }
      },
      'germany': {
        code: 'DE',
        name: 'Germany',
        legalSystem: 'civil-law',
        forcedHeirship: {
          enabled: true,
          compulsoryPortion: 0.5,
          protectedHeirs: ['children', 'spouse', 'parents']
        },
        inheritanceTax: {
          classes: {
            'I': { allowance: 500000, rates: { min: 0.07, max: 0.30 } },
            'II': { allowance: 20000, rates: { min: 0.15, max: 0.43 } },
            'III': { allowance: 20000, rates: { min: 0.30, max: 0.50 } }
          }
        }
      },
      'uae': {
        code: 'AE',
        name: 'United Arab Emirates',
        legalSystem: 'mixed',
        inheritance: {
          muslim: {
            law: 'sharia',
            distribution: 'quranic-shares'
          },
          nonMuslim: {
            law: 'home-country',
            willsRegistry: 'DIFC-ADGM'
          }
        },
        freeZones: {
          'DIFC': {
            willsRegistry: true,
            commonLaw: true
          },
          'ADGM': {
            willsRegistry: true,
            commonLaw: true
          }
        }
      },
      'japan': {
        code: 'JP',
        name: 'Japan',
        legalSystem: 'civil-law',
        forcedHeirship: {
          enabled: true,
          statutoryPortion: 0.5,
          protectedHeirs: ['children', 'spouse', 'parents']
        },
        inheritanceTax: {
          basicDeduction: 30000000,
          perHeirDeduction: 6000000,
          rates: { min: 0.10, max: 0.55 }
        }
      }
    };

    // Parse specific jurisdiction from URI if provided
    const parts = uri.split('/');
    const specificJurisdiction = parts[3]; // heir://jurisdictions/[specific]
    
    if (specificJurisdiction && jurisdictions[specificJurisdiction]) {
      return {
        contents: [
          {
            uri: uri,
            mimeType: 'application/json',
            text: JSON.stringify(jurisdictions[specificJurisdiction], null, 2)
          }
        ]
      };
    }

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(jurisdictions, null, 2)
        }
      ]
    };
  }

  /**
   * Get agents resource
   */
  async getAgents(uri) {
    const agents = {
      platform: [
        {
          id: 'estate-lawyer',
          name: 'Estate Planning Lawyer',
          expertise: 'Legal',
          capabilities: [
            'Draft wills and trusts',
            'Advise on probate',
            'Estate tax planning',
            'Asset protection strategies'
          ],
          languages: ['English', 'Spanish', 'French'],
          jurisdictions: ['US', 'UK', 'CA']
        },
        {
          id: 'tax-advisor',
          name: 'Tax Advisor',
          expertise: 'Taxation',
          capabilities: [
            'Estate tax optimization',
            'Gift tax strategies',
            'International tax planning',
            'Charitable giving'
          ],
          certifications: ['CPA', 'EA'],
          specializations: ['Cross-border', 'High net worth']
        },
        {
          id: 'financial-planner',
          name: 'Financial Planner',
          expertise: 'Finance',
          capabilities: [
            'Investment planning',
            'Retirement planning',
            'Risk management',
            'Wealth preservation'
          ],
          certifications: ['CFP', 'ChFC'],
          tools: ['Monte Carlo simulation', 'Tax projection']
        },
        {
          id: 'crypto-expert',
          name: 'Cryptocurrency Expert',
          expertise: 'Blockchain',
          capabilities: [
            'Digital asset valuation',
            'Wallet security',
            'DeFi strategies',
            'NFT management'
          ],
          blockchains: ['Ethereum', 'Solana', 'Bitcoin', 'Polygon'],
          protocols: ['Uniswap', 'Aave', 'OpenSea']
        },
        {
          id: 'trust-officer',
          name: 'Trust Officer',
          expertise: 'Trusts',
          capabilities: [
            'Trust administration',
            'Fiduciary duties',
            'Trust accounting',
            'Beneficiary relations'
          ],
          trustTypes: ['Revocable', 'Irrevocable', 'Charitable', 'Special needs']
        }
      ],
      custom: {
        integration: {
          protocol: 'MCP',
          version: '2025-11-25',
          connectionTypes: ['stdio', 'http', 'websocket']
        },
        requirements: {
          tools: ['Must expose via tools/list', 'Handle tools/call'],
          resources: ['Optional resource exposure'],
          authentication: ['API key', 'OAuth2', 'Basic auth'],
          rateLimit: '60 requests/minute default'
        },
        capabilities: {
          platformAccess: [
            'heir.generateContract',
            'heir.calculateInheritance',
            'heir.validateAssets',
            'heir.queryVault',
            'heir.createSwarmConfiguration'
          ],
          resources: [
            'heir://templates/*',
            'heir://jurisdictions/*',
            'heir://networks/*',
            'heir://agents/*'
          ]
        }
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(agents, null, 2)
        }
      ]
    };
  }

  /**
   * Get networks resource
   */
  async getNetworks(uri) {
    const networks = {
      evm: [
        {
          id: 'ethereum',
          name: 'Ethereum',
          chainId: 1,
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: [
            'https://eth-mainnet.g.alchemy.com/v2/{ALCHEMY_KEY}',
            'https://mainnet.infura.io/v3/{INFURA_KEY}'
          ],
          blockExplorers: ['https://etherscan.io'],
          gasEstimates: { slow: 20, standard: 30, fast: 40 },
          contracts: {
            vault: '0x...',
            factory: '0x...'
          }
        },
        {
          id: 'polygon',
          name: 'Polygon',
          chainId: 137,
          nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
          rpcUrls: [
            'https://polygon-mainnet.g.alchemy.com/v2/{ALCHEMY_KEY}',
            'https://polygon-rpc.com'
          ],
          blockExplorers: ['https://polygonscan.com'],
          gasEstimates: { slow: 30, standard: 35, fast: 40 },
          contracts: {
            vault: '0x...',
            factory: '0x...'
          }
        },
        {
          id: 'base',
          name: 'Base',
          chainId: 8453,
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: [
            'https://base-mainnet.g.alchemy.com/v2/{ALCHEMY_KEY}',
            'https://mainnet.base.org'
          ],
          blockExplorers: ['https://basescan.org'],
          layer: 2,
          parentChain: 'ethereum'
        },
        {
          id: 'avalanche',
          name: 'Avalanche C-Chain',
          chainId: 43114,
          nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
          rpcUrls: [
            'https://api.avax.network/ext/bc/C/rpc',
            'https://avalanche-mainnet.infura.io/v3/{INFURA_KEY}'
          ],
          blockExplorers: ['https://snowtrace.io']
        }
      ],
      solana: {
        mainnet: {
          name: 'Solana Mainnet',
          cluster: 'mainnet-beta',
          rpcUrls: [
            'https://api.mainnet-beta.solana.com',
            'https://solana-api.projectserum.com'
          ],
          wsUrls: [
            'wss://api.mainnet-beta.solana.com'
          ],
          blockExplorers: ['https://explorer.solana.com'],
          programs: {
            inheritance: '11111111111111111111111111111111',
            tokenProgram: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
            metaplex: 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s'
          }
        },
        devnet: {
          name: 'Solana Devnet',
          cluster: 'devnet',
          rpcUrls: ['https://api.devnet.solana.com'],
          wsUrls: ['wss://api.devnet.solana.com'],
          faucets: ['https://faucet.solana.com'],
          blockExplorers: ['https://explorer.solana.com?cluster=devnet']
        }
      },
      ton: {
        mainnet: {
          name: 'TON Mainnet',
          network: 'mainnet',
          rpcUrls: ['https://toncenter.com/api/v2'],
          blockExplorers: ['https://tonscan.org'],
          workchain: 0
        },
        testnet: {
          name: 'TON Testnet',
          network: 'testnet',
          rpcUrls: ['https://testnet.toncenter.com/api/v2'],
          blockExplorers: ['https://testnet.tonscan.org'],
          faucets: ['https://faucet.ton.org']
        }
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(networks, null, 2)
        }
      ]
    };
  }

  /**
   * Get documentation resource
   */
  async getDocumentation(uri) {
    const docs = {
      quickstart: {
        title: 'BYOA Quick Start Guide',
        sections: [
          {
            title: 'Prerequisites',
            content: [
              'MCP-compatible server implementation',
              'Public HTTPS endpoint or WebSocket server',
              'Valid authentication credentials'
            ]
          },
          {
            title: 'Registration',
            steps: [
              'Navigate to BYOA Manager',
              'Click "Register New Agent"',
              'Fill in agent details and MCP configuration',
              'Test connection',
              'Submit registration'
            ]
          },
          {
            title: 'Verification',
            content: 'Complete ownership verification within 24 hours'
          }
        ]
      },
      api: {
        title: 'MCP API Reference',
        version: '2025-11-25',
        methods: {
          'initialize': {
            description: 'Establish connection and exchange capabilities',
            request: {
              jsonrpc: '2.0',
              method: 'initialize',
              params: {
                protocolVersion: '2025-11-25',
                capabilities: {}
              }
            }
          },
          'tools/list': {
            description: 'List available tools',
            response: {
              tools: [
                {
                  name: 'string',
                  description: 'string',
                  inputSchema: {}
                }
              ]
            }
          },
          'tools/call': {
            description: 'Execute a tool',
            request: {
              jsonrpc: '2.0',
              method: 'tools/call',
              params: {
                name: 'tool-name',
                arguments: {}
              }
            }
          }
        }
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(docs, null, 2)
        }
      ]
    };
  }

  /**
   * Get examples resource
   */
  async getExamples(uri) {
    const examples = {
      'nodejs-mcp-server': {
        language: 'javascript',
        framework: 'Node.js',
        dependencies: ['@modelcontextprotocol/sdk', 'express'],
        code: `
import { MCPServer } from '@modelcontextprotocol/sdk';
import express from 'express';

const server = new MCPServer({
  name: 'estate-analyzer',
  version: '1.0.0'
});

// Define a tool
server.setRequestHandler('tools/list', async () => ({
  tools: [{
    name: 'analyze_estate',
    description: 'Analyze estate composition',
    inputSchema: {
      type: 'object',
      properties: {
        assets: { type: 'array' }
      }
    }
  }]
}));

// Handle tool execution
server.setRequestHandler('tools/call', async (request) => {
  if (request.params.name === 'analyze_estate') {
    const assets = request.params.arguments.assets;
    // Analyze assets...
    return {
      totalValue: assets.reduce((sum, a) => sum + a.value, 0),
      recommendations: ['Diversify portfolio', 'Consider trusts']
    };
  }
});

// Start server
const app = express();
app.use(express.json());
app.post('/mcp', server.handleRequest.bind(server));
app.listen(3000);
        `.trim()
      },
      'python-mcp-server': {
        language: 'python',
        framework: 'Python',
        dependencies: ['mcp', 'fastapi'],
        code: `
from mcp import MCPServer, tool, resource
from fastapi import FastAPI
import uvicorn

server = MCPServer()
app = FastAPI()

@server.tool()
async def analyze_estate(assets: list) -> dict:
    """Analyze estate composition and provide recommendations"""
    total_value = sum(asset.get('value', 0) for asset in assets)
    
    return {
        'totalValue': total_value,
        'recommendations': [
            'Diversify portfolio',
            'Consider trusts',
            'Review beneficiary designations'
        ]
    }

@server.resource("estate://analysis/current")
async def get_current_analysis():
    """Get current estate analysis"""
    return {
        'timestamp': '2024-03-20T10:00:00Z',
        'status': 'healthy',
        'metrics': {
            'diversity': 0.75,
            'taxEfficiency': 0.82
        }
    }

@app.post("/mcp")
async def handle_mcp(request: dict):
    return await server.handle_request(request)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=3000)
        `.trim()
      },
      'integration-example': {
        title: 'Using HEIR.ES Platform Tools',
        language: 'javascript',
        code: `
// Example: Custom agent using HEIR.ES platform tools

// 1. Generate an inheritance contract
const contractResult = await mcp.call('heir.generateContract', {
  blockchain: 'evm',
  network: 'polygon',
  ownerAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb7',
  beneficiaries: [
    {
      name: 'Alice Smith',
      address: '0x5B38Da6a701c568545dCfcB03FcB875f56beddC4',
      percentage: 50
    },
    {
      name: 'Bob Smith',
      address: '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2',
      percentage: 50
    }
  ],
  assets: [
    {
      type: 'native',
      amount: '10000000000000000000', // 10 ETH
      symbol: 'MATIC'
    }
  ],
  inheritanceTemplate: {
    type: 'perCapita'
  },
  deadMansSwitch: {
    type: 'timeout',
    lockupPeriod: 365, // days
    gracePeriod: 30 // days
  }
});

console.log('Contract generated:', contractResult.contractCode);
console.log('Deployment cost:', contractResult.deploymentCost);

// 2. Calculate inheritance distribution
const distribution = await mcp.call('heir.calculateInheritance', {
  template: 'forcedHeirship',
  estate: {
    totalValue: 1000000,
    assets: [
      { type: 'real-estate', value: 500000 },
      { type: 'investments', value: 300000 },
      { type: 'crypto', value: 200000 }
    ]
  },
  beneficiaries: [
    { name: 'Spouse', relationship: 'spouse' },
    { name: 'Child 1', relationship: 'child' },
    { name: 'Child 2', relationship: 'child' }
  ],
  jurisdiction: 'FR'
});

console.log('Distribution:', distribution);

// 3. Create a swarm configuration
const swarm = await mcp.call('heir.createSwarmConfiguration', {
  name: 'Estate Planning Team',
  description: 'Comprehensive estate planning swarm',
  selectedAgents: [
    { id: 'estate-lawyer', role: 'lead' },
    { id: 'tax-advisor', role: 'specialist' },
    { id: 'custom-analyzer', role: 'analyst' }
  ],
  layout: {
    type: 'hierarchy',
    columns: 3
  },
  branding: {
    firmName: 'Smith & Associates',
    primaryColor: '#6366f1'
  }
});

console.log('Swarm created:', swarm.swarmId);
console.log('Embed URL:', swarm.embedUrl);
        `.trim()
      }
    };

    return {
      contents: [
        {
          uri: uri,
          mimeType: 'application/json',
          text: JSON.stringify(examples, null, 2)
        }
      ]
    };
  }

  /**
   * Cache management
   */
  getCachedResource(uri) {
    const cached = this.resourceCache.get(uri);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      logger.info(`Returning cached resource: ${uri}`);
      return cached.data;
    }
    return null;
  }

  cacheResource(uri, data) {
    this.resourceCache.set(uri, {
      data,
      timestamp: Date.now()
    });
  }

  clearCache() {
    this.resourceCache.clear();
  }
}

// Singleton instance
let instance = null;

export function getMCPResourceProvider() {
  if (!instance) {
    instance = new MCPResourceProvider();
  }
  return instance;
}

export default MCPResourceProvider;