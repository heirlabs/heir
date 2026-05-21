/**
 * HEIR Founder Tax Advisory MCP Service
 * Provides AI agents with comprehensive tax advisory and planning capabilities
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class FounderTaxMCP {
  constructor() {
    this.server = new Server(
      {
        name: 'heir-founder-tax',
        version: '2.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  setupHandlers() {
    // List available tax advisory tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Entity Structure Tools
        {
          name: 'tax_analyze_entity_structure',
          description: 'Analyze and recommend optimal entity structure for tax efficiency',
          inputSchema: {
            type: 'object',
            properties: {
              businessType: { 
                type: 'string',
                enum: ['startup', 'small_business', 'enterprise', 'holding_company', 'investment_firm']
              },
              jurisdiction: { type: 'string' },
              founders: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    citizenship: { type: 'string' },
                    residency: { type: 'string' },
                    ownershipPercentage: { type: 'number' }
                  }
                }
              },
              revenue: { type: 'number' },
              investmentStage: {
                type: 'string',
                enum: ['pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'growth', 'pe', 'public']
              },
              internationalOperations: { type: 'boolean' },
              intellectualProperty: { type: 'boolean' },
              employeeCount: { type: 'number' }
            },
            required: ['businessType', 'jurisdiction', 'founders']
          }
        },

        // 83(b) Election Tools
        {
          name: 'tax_prepare_83b_election',
          description: 'Prepare 83(b) election for early exercise of stock options',
          inputSchema: {
            type: 'object',
            properties: {
              taxpayer: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ssn: { type: 'string' },
                  address: { type: 'string' }
                }
              },
              company: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ein: { type: 'string' },
                  address: { type: 'string' }
                }
              },
              stockDetails: {
                type: 'object',
                properties: {
                  numberOfShares: { type: 'number' },
                  dateOfPurchase: { type: 'string', format: 'date' },
                  purchasePrice: { type: 'number' },
                  fairMarketValue: { type: 'number' },
                  vestingSchedule: {
                    type: 'object',
                    properties: {
                      cliffMonths: { type: 'number' },
                      vestingMonths: { type: 'number' },
                      startDate: { type: 'string', format: 'date' }
                    }
                  }
                }
              },
              restrictions: { type: 'array', items: { type: 'string' } }
            },
            required: ['taxpayer', 'company', 'stockDetails']
          }
        },

        // R&D Tax Credit Tools
        {
          name: 'tax_calculate_rd_credit',
          description: 'Calculate R&D tax credits and prepare documentation',
          inputSchema: {
            type: 'object',
            properties: {
              company: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ein: { type: 'string' },
                  taxYear: { type: 'number' }
                }
              },
              qualifiedExpenses: {
                type: 'object',
                properties: {
                  wages: { type: 'number' },
                  supplies: { type: 'number' },
                  contractResearch: { type: 'number' },
                  cloudComputing: { type: 'number' }
                }
              },
              projects: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    technologicalUncertainty: { type: 'string' },
                    experimentationProcess: { type: 'string' },
                    hoursSpent: { type: 'number' },
                    cost: { type: 'number' }
                  }
                }
              },
              method: {
                type: 'string',
                enum: ['regular', 'alternative_simplified', 'startup']
              }
            },
            required: ['company', 'qualifiedExpenses', 'projects']
          }
        },

        // QSBS (Qualified Small Business Stock) Tools
        {
          name: 'tax_analyze_qsbs',
          description: 'Analyze Qualified Small Business Stock eligibility and benefits',
          inputSchema: {
            type: 'object',
            properties: {
              company: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  incorporationDate: { type: 'string', format: 'date' },
                  state: { type: 'string' },
                  grossAssets: { type: 'number' },
                  businessType: { type: 'string' }
                }
              },
              shareholder: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  acquisitionDate: { type: 'string', format: 'date' },
                  acquisitionMethod: {
                    type: 'string',
                    enum: ['original_issue', 'conversion', 'option_exercise', 'secondary']
                  },
                  shareCount: { type: 'number' },
                  investment: { type: 'number' }
                }
              },
              saleDetails: {
                type: 'object',
                properties: {
                  proposedSaleDate: { type: 'string', format: 'date' },
                  estimatedSalePrice: { type: 'number' },
                  holdingPeriod: { type: 'number' }
                }
              }
            },
            required: ['company', 'shareholder']
          }
        },

        // International Tax Tools
        {
          name: 'tax_international_planning',
          description: 'International tax planning for cross-border operations',
          inputSchema: {
            type: 'object',
            properties: {
              parentCompany: {
                type: 'object',
                properties: {
                  jurisdiction: { type: 'string' },
                  revenue: { type: 'number' },
                  entityType: { type: 'string' }
                }
              },
              foreignOperations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    country: { type: 'string' },
                    operationType: {
                      type: 'string',
                      enum: ['subsidiary', 'branch', 'representative_office', 'permanent_establishment']
                    },
                    revenue: { type: 'number' },
                    employees: { type: 'number' },
                    activities: { type: 'array', items: { type: 'string' } }
                  }
                }
              },
              transactions: {
                type: 'object',
                properties: {
                  intercompanyServices: { type: 'boolean' },
                  intellectualPropertyLicensing: { type: 'boolean' },
                  management: { type: 'boolean' },
                  loans: { type: 'boolean' }
                }
              },
              objectives: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['minimize_tax', 'repatriate_profits', 'protect_ip', 'expand_operations']
                }
              }
            },
            required: ['parentCompany', 'foreignOperations']
          }
        },

        // Stock Option Planning Tools
        {
          name: 'tax_stock_option_planning',
          description: 'Comprehensive stock option tax planning and optimization',
          inputSchema: {
            type: 'object',
            properties: {
              employee: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  state: { type: 'string' },
                  taxBracket: { type: 'number' },
                  amtSubject: { type: 'boolean' }
                }
              },
              options: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    grantDate: { type: 'string', format: 'date' },
                    type: { type: 'string', enum: ['ISO', 'NSO', 'RSU', 'RSA'] },
                    quantity: { type: 'number' },
                    strikePrice: { type: 'number' },
                    currentFMV: { type: 'number' },
                    vestingSchedule: { type: 'object' },
                    expirationDate: { type: 'string', format: 'date' }
                  }
                }
              },
              scenarios: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    exerciseDate: { type: 'string', format: 'date' },
                    saleDate: { type: 'string', format: 'date' },
                    projectedPrice: { type: 'number' }
                  }
                }
              }
            },
            required: ['employee', 'options']
          }
        },

        // Exit Strategy Tax Planning
        {
          name: 'tax_exit_strategy',
          description: 'Tax-optimized exit strategy planning for founders',
          inputSchema: {
            type: 'object',
            properties: {
              exitType: {
                type: 'string',
                enum: ['acquisition', 'ipo', 'merger', 'asset_sale', 'stock_sale', 'aquihire']
              },
              company: {
                type: 'object',
                properties: {
                  valuation: { type: 'number' },
                  revenue: { type: 'number' },
                  assets: { type: 'number' },
                  liabilities: { type: 'number' },
                  entityType: { type: 'string' },
                  jurisdiction: { type: 'string' }
                }
              },
              stakeholders: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    type: { type: 'string', enum: ['founder', 'investor', 'employee'] },
                    ownership: { type: 'number' },
                    basis: { type: 'number' },
                    holdingPeriod: { type: 'number' }
                  }
                }
              },
              dealStructure: {
                type: 'object',
                properties: {
                  cashComponent: { type: 'number' },
                  stockComponent: { type: 'number' },
                  earnout: { type: 'number' },
                  escrow: { type: 'number' },
                  indemnification: { type: 'number' }
                }
              },
              timeline: { type: 'string', format: 'date' }
            },
            required: ['exitType', 'company', 'stakeholders']
          }
        },

        // Crypto Tax Tools
        {
          name: 'tax_crypto_planning',
          description: 'Cryptocurrency and digital asset tax planning',
          inputSchema: {
            type: 'object',
            properties: {
              taxpayer: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  entityType: { type: 'string', enum: ['individual', 'corporation', 'partnership', 'trust'] },
                  jurisdiction: { type: 'string' }
                }
              },
              activities: {
                type: 'object',
                properties: {
                  trading: { type: 'boolean' },
                  mining: { type: 'boolean' },
                  staking: { type: 'boolean' },
                  defi: { type: 'boolean' },
                  nftSales: { type: 'boolean' },
                  airdrops: { type: 'boolean' }
                }
              },
              transactions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    date: { type: 'string', format: 'date' },
                    type: { 
                      type: 'string',
                      enum: ['buy', 'sell', 'trade', 'mining_income', 'staking_reward', 'airdrop', 'fork']
                    },
                    asset: { type: 'string' },
                    quantity: { type: 'number' },
                    value: { type: 'number' },
                    basis: { type: 'number' }
                  }
                }
              },
              holdings: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    asset: { type: 'string' },
                    quantity: { type: 'number' },
                    basis: { type: 'number' },
                    acquisitionDate: { type: 'string', format: 'date' }
                  }
                }
              }
            },
            required: ['taxpayer', 'activities']
          }
        },

        // Transfer Pricing Tools
        {
          name: 'tax_transfer_pricing',
          description: 'Transfer pricing analysis and documentation',
          inputSchema: {
            type: 'object',
            properties: {
              parentEntity: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  jurisdiction: { type: 'string' },
                  revenue: { type: 'number' }
                }
              },
              relatedParties: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    jurisdiction: { type: 'string' },
                    relationship: { type: 'string' },
                    functions: { type: 'array', items: { type: 'string' } }
                  }
                }
              },
              transactions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      enum: ['services', 'ip_license', 'goods', 'loans', 'cost_sharing']
                    },
                    from: { type: 'string' },
                    to: { type: 'string' },
                    amount: { type: 'number' },
                    frequency: { type: 'string' }
                  }
                }
              },
              method: {
                type: 'string',
                enum: ['CUP', 'resale_price', 'cost_plus', 'TNMM', 'profit_split']
              }
            },
            required: ['parentEntity', 'relatedParties', 'transactions']
          }
        },

        // Tax Compliance Calendar
        {
          name: 'tax_compliance_calendar',
          description: 'Generate comprehensive tax compliance calendar with deadlines',
          inputSchema: {
            type: 'object',
            properties: {
              entity: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  type: { type: 'string', enum: ['corporation', 'llc', 'partnership', 's_corp'] },
                  taxYear: { type: 'string', enum: ['calendar', 'fiscal'] },
                  fiscalYearEnd: { type: 'string' }
                }
              },
              jurisdictions: {
                type: 'array',
                items: { type: 'string' }
              },
              filings: {
                type: 'object',
                properties: {
                  federal: { type: 'boolean' },
                  state: { type: 'boolean' },
                  local: { type: 'boolean' },
                  international: { type: 'boolean' },
                  payroll: { type: 'boolean' },
                  sales: { type: 'boolean' },
                  property: { type: 'boolean' }
                }
              },
              estimatedPayments: { type: 'boolean' },
              extensions: { type: 'boolean' }
            },
            required: ['entity', 'jurisdictions', 'filings']
          }
        },

        // Tax Optimization Strategies
        {
          name: 'tax_optimization_strategies',
          description: 'Comprehensive tax optimization strategies for businesses',
          inputSchema: {
            type: 'object',
            properties: {
              business: {
                type: 'object',
                properties: {
                  industry: { type: 'string' },
                  revenue: { type: 'number' },
                  profitability: { type: 'number' },
                  entityType: { type: 'string' },
                  age: { type: 'number' }
                }
              },
              currentTaxSituation: {
                type: 'object',
                properties: {
                  effectiveRate: { type: 'number' },
                  totalTaxLiability: { type: 'number' },
                  carryforwards: { type: 'object' },
                  credits: { type: 'array', items: { type: 'string' } }
                }
              },
              goals: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['reduce_current_tax', 'defer_tax', 'permanent_savings', 'cash_flow', 'exit_planning']
                }
              },
              constraints: {
                type: 'array',
                items: { type: 'string' }
              },
              timeHorizon: {
                type: 'string',
                enum: ['immediate', '1_year', '3_years', '5_years', 'long_term']
              }
            },
            required: ['business', 'currentTaxSituation', 'goals']
          }
        },

        // State & Local Tax (SALT) Tools
        {
          name: 'tax_salt_analysis',
          description: 'State and local tax analysis and planning',
          inputSchema: {
            type: 'object',
            properties: {
              business: {
                type: 'object',
                properties: {
                  headquarters: { type: 'string' },
                  operatingStates: { type: 'array', items: { type: 'string' } },
                  revenue: { type: 'number' },
                  employeesByState: { type: 'object' },
                  propertyByState: { type: 'object' }
                }
              },
              nexus: {
                type: 'object',
                properties: {
                  physicalPresence: { type: 'array', items: { type: 'string' } },
                  economicNexus: { type: 'array', items: { type: 'string' } },
                  affiliateNexus: { type: 'array', items: { type: 'string' } }
                }
              },
              apportionment: {
                type: 'object',
                properties: {
                  salesByState: { type: 'object' },
                  method: { type: 'string', enum: ['three_factor', 'single_sales', 'custom'] }
                }
              },
              credits: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    state: { type: 'string' },
                    type: { type: 'string' },
                    amount: { type: 'number' }
                  }
                }
              }
            },
            required: ['business', 'nexus']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'tax_analyze_entity_structure':
            return { content: [{ type: 'text', text: JSON.stringify(await this.analyzeEntityStructure(args), null, 2) }] };
          
          case 'tax_prepare_83b_election':
            return { content: [{ type: 'text', text: JSON.stringify(await this.prepare83bElection(args), null, 2) }] };
          
          case 'tax_calculate_rd_credit':
            return { content: [{ type: 'text', text: JSON.stringify(await this.calculateRDCredit(args), null, 2) }] };
          
          case 'tax_analyze_qsbs':
            return { content: [{ type: 'text', text: JSON.stringify(await this.analyzeQSBS(args), null, 2) }] };
          
          case 'tax_international_planning':
            return { content: [{ type: 'text', text: JSON.stringify(await this.internationalPlanning(args), null, 2) }] };
          
          case 'tax_stock_option_planning':
            return { content: [{ type: 'text', text: JSON.stringify(await this.stockOptionPlanning(args), null, 2) }] };
          
          case 'tax_exit_strategy':
            return { content: [{ type: 'text', text: JSON.stringify(await this.exitStrategyPlanning(args), null, 2) }] };
          
          case 'tax_crypto_planning':
            return { content: [{ type: 'text', text: JSON.stringify(await this.cryptoTaxPlanning(args), null, 2) }] };
          
          case 'tax_transfer_pricing':
            return { content: [{ type: 'text', text: JSON.stringify(await this.transferPricingAnalysis(args), null, 2) }] };
          
          case 'tax_compliance_calendar':
            return { content: [{ type: 'text', text: JSON.stringify(this.generateComplianceCalendar(args), null, 2) }] };
          
          case 'tax_optimization_strategies':
            return { content: [{ type: 'text', text: JSON.stringify(await this.optimizationStrategies(args), null, 2) }] };
          
          case 'tax_salt_analysis':
            return { content: [{ type: 'text', text: JSON.stringify(await this.saltAnalysis(args), null, 2) }] };

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message }, null, 2)
          }]
        };
      }
    });
  }

  // Tool implementations
  async analyzeEntityStructure(args) {
    const { businessType, jurisdiction, founders, revenue, investmentStage, internationalOperations, intellectualProperty, employeeCount } = args;
    
    const analysis = {
      currentStructure: this.assessCurrentStructure(args),
      recommendations: [],
      taxImplications: {},
      comparisonMatrix: {}
    };

    // Analyze entity options
    const entityOptions = this.getEntityOptions(jurisdiction);
    
    for (const entity of entityOptions) {
      const assessment = this.assessEntity(entity, args);
      analysis.comparisonMatrix[entity] = assessment;
      
      if (assessment.score > 80) {
        analysis.recommendations.push({
          entity,
          score: assessment.score,
          benefits: assessment.benefits,
          drawbacks: assessment.drawbacks
        });
      }
    }

    // Sort recommendations by score
    analysis.recommendations.sort((a, b) => b.score - a.score);

    // Calculate tax implications
    analysis.taxImplications = {
      federalRate: this.getFederalTaxRate(analysis.recommendations[0]?.entity, revenue),
      stateRate: this.getStateTaxRate(jurisdiction, analysis.recommendations[0]?.entity),
      passThrough: this.isPassThrough(analysis.recommendations[0]?.entity),
      doubleTexation: this.hasDoubleTaxation(analysis.recommendations[0]?.entity),
      internationalConsiderations: internationalOperations ? this.getInternationalConsiderations(analysis.recommendations[0]?.entity) : null
    };

    // Special considerations
    if (intellectualProperty) {
      analysis.ipConsiderations = this.getIPStructureRecommendations(args);
    }

    if (investmentStage && ['seed', 'series_a', 'series_b'].includes(investmentStage)) {
      analysis.investorConsiderations = this.getInvestorPreferences(investmentStage);
    }

    return {
      success: true,
      analysis,
      optimalStructure: analysis.recommendations[0],
      implementationSteps: this.getImplementationSteps(analysis.recommendations[0]?.entity),
      estimatedCost: this.estimateFormationCost(analysis.recommendations[0]?.entity, jurisdiction),
      timeline: this.getFormationTimeline(analysis.recommendations[0]?.entity)
    };
  }

  async prepare83bElection(args) {
    const { taxpayer, company, stockDetails, restrictions } = args;
    
    const taxableIncome = (stockDetails.fairMarketValue - stockDetails.purchasePrice) * stockDetails.numberOfShares;
    const filingDeadline = this.calculate83bDeadline(stockDetails.dateOfPurchase);
    
    const electionDocument = {
      documentType: '83(b) Election',
      taxpayerInfo: taxpayer,
      companyInfo: company,
      stockInfo: {
        ...stockDetails,
        taxableIncome,
        ordinaryIncomeRecognized: taxableIncome
      },
      electionStatement: this.generate83bStatement(taxpayer, company, stockDetails),
      filingInstructions: {
        irsAddress: this.getIRSServiceCenter(taxpayer.address),
        deadline: filingDeadline,
        copies: [
          'Original to IRS within 30 days',
          'Copy to company',
          'Copy with tax return',
          'Copy for personal records'
        ]
      },
      taxConsequences: {
        immediate: {
          ordinaryIncome: taxableIncome,
          estimatedTax: taxableIncome * 0.37, // Assuming top bracket
          paymentDue: this.getEstimatedTaxDeadline()
        },
        future: {
          capitalGainsOnSale: true,
          holdingPeriodStart: stockDetails.dateOfPurchase,
          qsbsPotential: this.checkQSBSEligibility(company, stockDetails)
        }
      },
      risks: [
        'Tax paid on unvested shares',
        'No refund if shares forfeited',
        'Immediate tax liability'
      ],
      benefits: [
        'Start capital gains holding period',
        'Lock in low valuation',
        'Potential QSBS qualification',
        'Avoid future ordinary income'
      ]
    };

    return {
      success: true,
      election: electionDocument,
      deadline: filingDeadline,
      taxDue: taxableIncome * 0.37,
      nextSteps: [
        'File with IRS within 30 days',
        'Pay estimated taxes',
        'Provide copy to company',
        'Keep proof of mailing'
      ]
    };
  }

  async calculateRDCredit(args) {
    const { company, qualifiedExpenses, projects, method = 'regular' } = args;
    
    const calculation = {
      method,
      taxYear: company.taxYear,
      qualifiedResearchExpenses: 0,
      creditAmount: 0,
      documentation: []
    };

    // Calculate QREs
    const qres = {
      wages: qualifiedExpenses.wages * 0.65, // Only direct supervision and support
      supplies: qualifiedExpenses.supplies,
      contractResearch: qualifiedExpenses.contractResearch * 0.65,
      cloudComputing: qualifiedExpenses.cloudComputing * 0.75 // If qualifying
    };

    calculation.qualifiedResearchExpenses = Object.values(qres).reduce((a, b) => a + b, 0);

    // Calculate credit based on method
    switch (method) {
      case 'regular':
        const baseAmount = calculation.qualifiedResearchExpenses * 0.5; // Simplified
        calculation.creditAmount = Math.max(0, (calculation.qualifiedResearchExpenses - baseAmount) * 0.2);
        break;
      
      case 'alternative_simplified':
        const averageQRE = calculation.qualifiedResearchExpenses * 0.5; // Prior 3 years average
        calculation.creditAmount = (calculation.qualifiedResearchExpenses - averageQRE) * 0.14;
        break;
      
      case 'startup':
        calculation.creditAmount = Math.min(500000, calculation.qualifiedResearchExpenses * 0.2);
        calculation.payrollTaxOffset = Math.min(500000, calculation.creditAmount);
        break;
    }

    // Project documentation
    calculation.documentation = projects.map(project => ({
      projectName: project.name,
      qualifyingActivities: this.assessQualifyingActivities(project),
      fourPartTest: {
        technicalUncertainty: !!project.technologicalUncertainty,
        experimentation: !!project.experimentationProcess,
        technicalNature: true,
        qualifiedPurpose: true
      },
      allocatedExpenses: project.cost,
      supportingDocumentation: [
        'Technical specifications',
        'Project plans',
        'Testing records',
        'Time tracking'
      ]
    }));

    return {
      success: true,
      calculation,
      estimatedCredit: calculation.creditAmount,
      documentationRequired: this.getRDDocumentationChecklist(),
      auditDefenseStrategy: this.getRDAuditStrategy(),
      form6765Required: true,
      stateCredits: this.getStateRDCredits(company)
    };
  }

  async analyzeQSBS(args) {
    const { company, shareholder, saleDetails } = args;
    
    const analysis = {
      eligibility: {
        company: {},
        shareholder: {},
        overall: false
      },
      benefits: {},
      risks: [],
      optimization: []
    };

    // Company eligibility
    analysis.eligibility.company = {
      domesticCCorp: company.state ? true : false,
      grossAssetsTest: company.grossAssets <= 50000000,
      activeBusinessTest: this.checkActiveBusinessRequirement(company.businessType),
      qualifiedBusinessTest: this.isQualifiedBusiness(company.businessType),
      aggregateAssetsTest: true, // Assuming met
      originalIssue: shareholder.acquisitionMethod === 'original_issue'
    };

    // Shareholder eligibility
    analysis.eligibility.shareholder = {
      fiveYearHolding: saleDetails ? 
        this.calculateHoldingPeriod(shareholder.acquisitionDate, saleDetails.proposedSaleDate) >= 5 : 
        false,
      originalIssuance: shareholder.acquisitionMethod === 'original_issue' || shareholder.acquisitionMethod === 'option_exercise',
      nonCorporation: true // Assuming individual
    };

    // Overall eligibility
    analysis.eligibility.overall = Object.values(analysis.eligibility.company).every(v => v) &&
                                  Object.values(analysis.eligibility.shareholder).every(v => v);

    if (analysis.eligibility.overall) {
      const gain = saleDetails ? (saleDetails.estimatedSalePrice - shareholder.investment) : 0;
      
      analysis.benefits = {
        section1202Exclusion: {
          percentage: this.getQSBSExclusionPercentage(shareholder.acquisitionDate),
          maxExclusion: Math.max(10000000, 10 * shareholder.investment),
          estimatedExclusion: Math.min(gain * (analysis.benefits.section1202Exclusion?.percentage || 100) / 100, 
                                       analysis.benefits.section1202Exclusion?.maxExclusion || 10000000)
        },
        federalTaxSavings: 0,
        stateTaxSavings: 0, // Varies by state
        section1045Rollover: true
      };

      analysis.benefits.federalTaxSavings = analysis.benefits.section1202Exclusion.estimatedExclusion * 0.238; // 23.8% capital gains + NIIT
    }

    // Risks
    if (company.grossAssets > 40000000) {
      analysis.risks.push('Close to $50M gross assets limit');
    }
    if (shareholder.acquisitionMethod === 'secondary') {
      analysis.risks.push('Secondary purchase not eligible');
    }

    // Optimization strategies
    analysis.optimization = [
      'Consider gifting to family/trusts to multiply exclusion',
      'Stack with qualified opportunity zones',
      'Plan exit timing for maximum benefit',
      'Document QSBS status annually'
    ];

    return {
      success: true,
      analysis,
      eligible: analysis.eligibility.overall,
      potentialTaxSavings: analysis.benefits.federalTaxSavings,
      documentation: this.getQSBSDocumentation(),
      planning: this.getQSBSPlanningStrategies(analysis)
    };
  }

  async internationalPlanning(args) {
    const { parentCompany, foreignOperations, transactions, objectives } = args;
    
    const plan = {
      currentStructure: this.analyzeCurrentInternationalStructure(args),
      recommendations: [],
      taxEfficiency: {},
      compliance: {},
      risks: []
    };

    // Analyze each foreign operation
    for (const operation of foreignOperations) {
      const analysis = {
        country: operation.country,
        currentTax: this.calculateCurrentTax(operation),
        optimizedStructure: this.recommendStructure(operation, parentCompany),
        savings: 0
      };
      
      analysis.savings = analysis.currentTax - this.calculateOptimizedTax(analysis.optimizedStructure);
      plan.recommendations.push(analysis);
    }

    // Transfer pricing considerations
    if (transactions.intellectualPropertyLicensing) {
      plan.transferPricing = {
        recommended: 'Cost-plus or comparable uncontrolled price',
        documentation: 'Transfer pricing study required',
        armslengthRange: this.calculateArmslengthRange(transactions)
      };
    }

    // BEPS considerations
    plan.bepsCompliance = {
      substanceRequirements: this.getBEPSSubstanceRequirements(foreignOperations),
      reportingObligations: ['Country-by-country reporting', 'Master file', 'Local file'],
      pillar2Impact: parentCompany.revenue > 750000000 ? this.calculatePillar2Impact(args) : null
    };

    // Tax efficiency metrics
    plan.taxEfficiency = {
      currentETR: this.calculateEffectiveTaxRate(args),
      optimizedETR: this.calculateOptimizedETR(plan.recommendations),
      annualSavings: plan.recommendations.reduce((sum, r) => sum + r.savings, 0),
      implementationCost: this.estimateImplementationCost(plan.recommendations)
    };

    return {
      success: true,
      plan,
      prioritizedActions: this.prioritizeInternationalActions(plan),
      timeline: this.getInternationalImplementationTimeline(plan),
      warnings: this.getInternationalTaxWarnings(args)
    };
  }

  async stockOptionPlanning(args) {
    const { employee, options, scenarios } = args;
    
    const analysis = {
      currentPosition: {},
      scenarios: [],
      optimalStrategy: {},
      taxProjections: {}
    };

    // Analyze current position
    analysis.currentPosition = {
      vestedOptions: options.filter(o => this.isVested(o)),
      unvestedOptions: options.filter(o => !this.isVested(o)),
      inTheMoney: options.filter(o => o.currentFMV > o.strikePrice),
      underwaterOptions: options.filter(o => o.currentFMV <= o.strikePrice),
      totalValue: options.reduce((sum, o) => sum + ((o.currentFMV - o.strikePrice) * o.quantity), 0)
    };

    // Analyze each scenario
    for (const scenario of scenarios || []) {
      const scenarioAnalysis = {
        ...scenario,
        regularTax: 0,
        amtTax: 0,
        capitalGains: 0,
        totalTax: 0,
        netProceeds: 0
      };

      // Calculate taxes for scenario
      const exerciseTax = this.calculateExerciseTax(options, scenario, employee);
      const saleTax = this.calculateSaleTax(options, scenario, employee);
      
      scenarioAnalysis.regularTax = exerciseTax.regular + saleTax.regular;
      scenarioAnalysis.amtTax = exerciseTax.amt;
      scenarioAnalysis.capitalGains = saleTax.capitalGains;
      scenarioAnalysis.totalTax = scenarioAnalysis.regularTax + scenarioAnalysis.amtTax + scenarioAnalysis.capitalGains;
      scenarioAnalysis.netProceeds = (scenario.projectedPrice * this.getTotalShares(options)) - scenarioAnalysis.totalTax;
      
      analysis.scenarios.push(scenarioAnalysis);
    }

    // Determine optimal strategy
    analysis.optimalStrategy = this.determineOptimalOptionStrategy(analysis, employee);

    // Tax projections
    analysis.taxProjections = {
      currentYear: this.projectCurrentYearTax(options, employee),
      fiveYear: this.projectFiveYearTax(options, employee),
      amtExposure: this.calculateAMTExposure(options, employee),
      '83bOpportunity': this.analyze83bOpportunity(options, employee)
    };

    return {
      success: true,
      analysis,
      recommendations: this.generateOptionRecommendations(analysis, employee),
      actionItems: this.getOptionActionItems(analysis),
      warnings: this.getOptionWarnings(options, employee)
    };
  }

  async exitStrategyPlanning(args) {
    const { exitType, company, stakeholders, dealStructure, timeline } = args;
    
    const strategy = {
      exitType,
      taxAnalysis: {},
      stakeholderImpact: [],
      optimization: {},
      structure: {}
    };

    // Analyze tax implications by exit type
    switch (exitType) {
      case 'stock_sale':
        strategy.taxAnalysis = {
          treatment: 'Capital gains',
          corporateLevel: 'None',
          shareholderLevel: 'Capital gains on sale',
          effectiveRate: 0.238, // Federal cap gains + NIIT
          qsbsPotential: this.checkQSBSForExit(stakeholders)
        };
        break;
      
      case 'asset_sale':
        strategy.taxAnalysis = {
          treatment: 'Mixed ordinary and capital',
          corporateLevel: 'Corporate tax on gain',
          shareholderLevel: 'Tax on distribution',
          effectiveRate: 0.496, // Double taxation
          allocation: this.recommendAssetAllocation(company)
        };
        break;
      
      case 'merger':
        strategy.taxAnalysis = {
          treatment: 'Depends on structure',
          taxFree: this.checkTaxFreeMerger(dealStructure),
          continuity: 'Required for tax-free',
          effectiveRate: this.checkTaxFreeMerger(dealStructure) ? 0 : 0.238
        };
        break;
    }

    // Stakeholder impact
    for (const stakeholder of stakeholders) {
      const impact = {
        name: stakeholder.name,
        type: stakeholder.type,
        proceeds: dealStructure ? this.calculateProceeds(stakeholder, dealStructure, company.valuation) : 0,
        taxLiability: 0,
        netProceeds: 0
      };
      
      impact.taxLiability = this.calculateStakeholderTax(stakeholder, impact.proceeds, exitType);
      impact.netProceeds = impact.proceeds - impact.taxLiability;
      
      strategy.stakeholderImpact.push(impact);
    }

    // Optimization strategies
    strategy.optimization = {
      installmentSale: this.analyzeInstallmentSale(dealStructure),
      earnoutTreatment: this.analyzeEarnout(dealStructure),
      escrowPlanning: this.planEscrow(dealStructure),
      representationInsurance: this.recommendRepInsurance(dealStructure)
    };

    // Deal structure recommendations
    strategy.structure = {
      recommended: this.recommendDealStructure(args),
      taxEfficiency: this.calculateStructureEfficiency(strategy.recommended),
      implementationSteps: this.getExitImplementationSteps(exitType, timeline),
      documentation: this.getExitDocumentation(exitType)
    };

    return {
      success: true,
      strategy,
      projectedNetProceeds: strategy.stakeholderImpact.reduce((sum, s) => sum + s.netProceeds, 0),
      taxSavingsOpportunities: this.identifyExitTaxSavings(strategy),
      timeline: this.createExitTimeline(timeline, exitType),
      criticalDates: this.getExitCriticalDates(timeline, exitType)
    };
  }

  async cryptoTaxPlanning(args) {
    const { taxpayer, activities, transactions, holdings } = args;
    
    const planning = {
      currentYear: {
        income: 0,
        gains: 0,
        losses: 0,
        netTaxable: 0
      },
      strategies: [],
      compliance: {},
      optimization: []
    };

    // Analyze transactions
    if (transactions) {
      for (const tx of transactions) {
        switch (tx.type) {
          case 'sell':
          case 'trade':
            const gain = (tx.value - tx.basis) || 0;
            if (gain > 0) {
              planning.currentYear.gains += gain;
            } else {
              planning.currentYear.losses += Math.abs(gain);
            }
            break;
          
          case 'mining_income':
          case 'staking_reward':
          case 'airdrop':
            planning.currentYear.income += tx.value;
            break;
        }
      }
    }

    planning.currentYear.netTaxable = planning.currentYear.income + 
                                       Math.max(planning.currentYear.gains - planning.currentYear.losses, -3000);

    // Activity-specific planning
    if (activities.mining) {
      planning.strategies.push({
        strategy: 'Mining business treatment',
        benefits: 'Deduct equipment and electricity as business expenses',
        requirements: 'Maintain records, operate as business',
        taxSavings: planning.currentYear.income * 0.15 // Estimate
      });
    }

    if (activities.staking) {
      planning.strategies.push({
        strategy: 'Staking tax deferral',
        benefits: 'Potentially defer tax until sale (pending legislation)',
        requirements: 'Track basis at receipt',
        considerations: 'Current treatment: taxable at receipt'
      });
    }

    if (activities.defi) {
      planning.strategies.push({
        strategy: 'DeFi transaction tracking',
        benefits: 'Proper categorization can minimize tax',
        requirements: 'Track all swaps, LP positions, yield farming',
        tools: ['Koinly', 'TaxBit', 'CoinTracker']
      });
    }

    // Tax loss harvesting opportunities
    if (holdings) {
      const losses = holdings.filter(h => {
        const currentPrice = 0; // Would fetch current price
        return (currentPrice * h.quantity) < h.basis;
      });
      
      if (losses.length > 0) {
        planning.optimization.push({
          strategy: 'Tax loss harvesting',
          potentialLosses: losses.reduce((sum, l) => sum + (l.basis - 0), 0),
          washSaleWarning: 'Avoid repurchasing within 30 days',
          implementation: 'Sell underwater positions before year-end'
        });
      }
    }

    // Compliance requirements
    planning.compliance = {
      form8949: transactions?.length > 0,
      scheduleC: activities.mining || activities.trading,
      scheduleD: planning.currentYear.gains > 0 || planning.currentYear.losses > 0,
      form1099s: this.getCryptoForm1099Requirements(activities),
      foreignReporting: this.checkForeignCryptoReporting(taxpayer, holdings)
    };

    return {
      success: true,
      planning,
      estimatedTax: planning.currentYear.netTaxable * this.getEffectiveRate(taxpayer),
      quarterlyPayments: this.calculateCryptoQuarterly(planning.currentYear),
      recordkeeping: this.getCryptoRecordkeepingRequirements(),
      auditRisk: this.assessCryptoAuditRisk(activities, planning.currentYear)
    };
  }

  async transferPricingAnalysis(args) {
    const { parentEntity, relatedParties, transactions, method } = args;
    
    const analysis = {
      method: method || this.selectBestMethod(transactions),
      benchmarkAnalysis: {},
      documentation: {},
      compliance: {},
      adjustments: []
    };

    // Benchmark analysis
    analysis.benchmarkAnalysis = this.performBenchmarkAnalysis(transactions, analysis.method);

    // Analyze each transaction
    for (const transaction of transactions) {
      const txAnalysis = {
        type: transaction.type,
        currentPrice: transaction.amount,
        armslengthRange: this.getArmslengthRange(transaction, analysis.method),
        adjustment: 0,
        documentation: []
      };

      // Check if adjustment needed
      if (transaction.amount < txAnalysis.armslengthRange.min ||
          transaction.amount > txAnalysis.armslengthRange.max) {
        txAnalysis.adjustment = txAnalysis.armslengthRange.median - transaction.amount;
        analysis.adjustments.push(txAnalysis);
      }

      // Documentation requirements
      txAnalysis.documentation = this.getTPDocumentation(transaction.type);
    }

    // Compliance requirements
    analysis.compliance = {
      contemporaneousDocumentation: parentEntity.revenue > 10000000,
      countryByCountryReporting: parentEntity.revenue > 750000000,
      masterFile: parentEntity.revenue > 50000000,
      localFiles: relatedParties.map(rp => ({
        jurisdiction: rp.jurisdiction,
        required: this.checkLocalFileRequirement(rp.jurisdiction, parentEntity.revenue)
      })),
      apa: this.recommendAPA(transactions, parentEntity)
    };

    // Documentation package
    analysis.documentation = {
      executiveSummary: true,
      organizationalStructure: true,
      functionalAnalysis: true,
      economicAnalysis: true,
      industryAnalysis: true,
      intercompanyAgreements: true,
      financialData: true,
      benchmarkingStudy: true
    };

    return {
      success: true,
      analysis,
      totalAdjustment: analysis.adjustments.reduce((sum, a) => sum + a.adjustment, 0),
      complianceStatus: this.assessTPCompliance(analysis),
      recommendations: this.generateTPRecommendations(analysis),
      implementationPlan: this.createTPImplementationPlan(analysis)
    };
  }

  generateComplianceCalendar(args) {
    const { entity, jurisdictions, filings, estimatedPayments, extensions } = args;
    
    const calendar = {
      entity: entity.name,
      taxYear: entity.taxYear === 'fiscal' ? entity.fiscalYearEnd : 'December 31',
      deadlines: [],
      recurringObligations: []
    };

    // Federal deadlines
    if (filings.federal) {
      const federalDeadlines = this.getFederalDeadlines(entity.type, entity.taxYear, extensions);
      calendar.deadlines.push(...federalDeadlines);
    }

    // State deadlines
    if (filings.state) {
      for (const jurisdiction of jurisdictions) {
        const stateDeadlines = this.getStateDeadlines(jurisdiction, entity.type, entity.taxYear);
        calendar.deadlines.push(...stateDeadlines);
      }
    }

    // Estimated payments
    if (estimatedPayments) {
      calendar.deadlines.push(...this.getEstimatedPaymentDates(entity));
    }

    // Payroll taxes
    if (filings.payroll) {
      calendar.recurringObligations.push({
        type: 'Payroll deposits',
        frequency: 'Semi-weekly or monthly',
        forms: ['941', '940', 'State payroll'],
        deadlines: this.getPayrollDeadlines()
      });
    }

    // Sales tax
    if (filings.sales) {
      calendar.recurringObligations.push({
        type: 'Sales tax',
        frequency: 'Monthly or quarterly',
        jurisdictions: jurisdictions,
        deadlines: this.getSalesTaxDeadlines(jurisdictions)
      });
    }

    // Sort by date
    calendar.deadlines.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Add reminders
    calendar.reminders = calendar.deadlines.map(d => ({
      deadline: d.date,
      reminder: this.calculateReminderDate(d.date, d.type),
      action: d.description
    }));

    return {
      success: true,
      calendar,
      exportFormats: ['ICS', 'Google Calendar', 'Outlook'],
      integrations: ['QuickBooks', 'Xero', 'TaxJar'],
      alerts: this.setupComplianceAlerts(calendar)
    };
  }

  async optimizationStrategies(args) {
    const { business, currentTaxSituation, goals, constraints, timeHorizon } = args;
    
    const strategies = {
      immediate: [],
      shortTerm: [],
      longTerm: [],
      estimatedSavings: 0
    };

    // Immediate strategies
    if (goals.includes('reduce_current_tax')) {
      strategies.immediate.push({
        strategy: 'Section 179 expensing',
        description: 'Immediate deduction for equipment purchases',
        savings: Math.min(1160000, business.profitability * 0.1),
        requirements: 'Purchase qualifying property'
      });

      strategies.immediate.push({
        strategy: 'Retirement plan contributions',
        description: 'Deductible contributions to 401(k) or SEP-IRA',
        savings: business.profitability * 0.15,
        deadline: 'Before year-end or extension'
      });
    }

    // Short-term strategies (1-3 years)
    if (goals.includes('defer_tax')) {
      strategies.shortTerm.push({
        strategy: 'Cash to accrual accounting',
        description: 'Defer income recognition',
        savings: business.revenue * 0.05,
        implementation: '3-6 months'
      });

      strategies.shortTerm.push({
        strategy: 'Cost segregation study',
        description: 'Accelerate depreciation on real estate',
        savings: business.profitability * 0.08,
        roi: '3:1 typical'
      });
    }

    // Long-term strategies
    if (goals.includes('permanent_savings') || goals.includes('exit_planning')) {
      strategies.longTerm.push({
        strategy: 'Opportunity Zone investment',
        description: 'Defer and reduce capital gains',
        savings: business.profitability * 0.1,
        holdingPeriod: '10 years for maximum benefit'
      });

      strategies.longTerm.push({
        strategy: 'Charitable remainder trust',
        description: 'Income stream plus charitable deduction',
        savings: business.profitability * 0.2,
        benefits: ['Income tax deduction', 'Estate tax reduction', 'Income stream']
      });
    }

    // Calculate total estimated savings
    strategies.estimatedSavings = [...strategies.immediate, ...strategies.shortTerm, ...strategies.longTerm]
      .reduce((sum, s) => sum + (s.savings || 0), 0);

    // Priority matrix
    const priorityMatrix = this.createPriorityMatrix(strategies, goals, constraints);

    return {
      success: true,
      strategies,
      prioritizedActions: priorityMatrix,
      estimatedAnnualSavings: strategies.estimatedSavings,
      implementationRoadmap: this.createTaxRoadmap(strategies, timeHorizon),
      roi: strategies.estimatedSavings / this.estimateImplementationCost(strategies)
    };
  }

  async saltAnalysis(args) {
    const { business, nexus, apportionment, credits } = args;
    
    const analysis = {
      nexusAnalysis: {},
      apportionmentFactors: {},
      taxLiability: {},
      credits: {},
      optimization: []
    };

    // Nexus analysis
    analysis.nexusAnalysis = {
      physical: nexus.physicalPresence,
      economic: this.analyzeEconomicNexus(business, nexus),
      affiliate: nexus.affiliateNexus,
      marketplaceFacilitator: this.checkMarketplaceFacilitator(business),
      totalStates: new Set([...nexus.physicalPresence, ...nexus.economicNexus, ...nexus.affiliateNexus]).size
    };

    // Apportionment analysis
    for (const state of analysis.nexusAnalysis.totalStates) {
      const stateApportionment = this.calculateStateApportionment(state, apportionment, business);
      analysis.apportionmentFactors[state] = stateApportionment;
      
      // Calculate tax liability
      analysis.taxLiability[state] = {
        apportionedIncome: business.revenue * stateApportionment.factor,
        taxRate: this.getStateTaxRate(state, business.entityType),
        estimatedTax: business.revenue * stateApportionment.factor * this.getStateTaxRate(state, business.entityType)
      };
    }

    // Credits analysis
    analysis.credits = {
      available: credits || [],
      additional: this.identifyAdditionalCredits(business, analysis.nexusAnalysis),
      totalValue: (credits || []).reduce((sum, c) => sum + c.amount, 0)
    };

    // Optimization opportunities
    analysis.optimization = [
      {
        strategy: 'Entity restructuring',
        description: 'Create separate entities for different states',
        potentialSavings: Object.values(analysis.taxLiability).reduce((sum, t) => sum + t.estimatedTax * 0.1, 0)
      },
      {
        strategy: 'Apportionment planning',
        description: 'Optimize sales sourcing and throwback rules',
        potentialSavings: Object.values(analysis.taxLiability).reduce((sum, t) => sum + t.estimatedTax * 0.05, 0)
      },
      {
        strategy: 'Credit optimization',
        description: 'Maximize available state credits',
        potentialSavings: analysis.credits.totalValue * 1.5
      }
    ];

    // Compliance requirements
    analysis.compliance = {
      registrations: analysis.nexusAnalysis.totalStates,
      filings: this.getStateFilingRequirements(analysis.nexusAnalysis),
      combinedReporting: this.checkCombinedReporting(analysis.nexusAnalysis),
      publicLaw86_272: this.checkPL86272Protection(business, nexus)
    };

    return {
      success: true,
      analysis,
      totalStateTax: Object.values(analysis.taxLiability).reduce((sum, t) => sum + t.estimatedTax, 0),
      effectiveStateRate: Object.values(analysis.taxLiability).reduce((sum, t) => sum + t.estimatedTax, 0) / business.revenue,
      recommendations: this.generateSALTRecommendations(analysis),
      complianceChecklist: this.createSALTComplianceChecklist(analysis)
    };
  }

  // Helper methods
  assessCurrentStructure(args) {
    return {
      entity: 'LLC', // Placeholder
      pros: ['Flexibility', 'Pass-through taxation'],
      cons: ['Self-employment tax', 'Limited investment options']
    };
  }

  getEntityOptions(jurisdiction) {
    const options = ['LLC', 'C-Corp', 'S-Corp'];
    if (jurisdiction === 'delaware') {
      options.push('Delaware C-Corp', 'Delaware LLC');
    }
    return options;
  }

  assessEntity(entity, args) {
    const scores = {
      'C-Corp': args.investmentStage ? 90 : 60,
      'LLC': args.revenue < 1000000 ? 80 : 70,
      'S-Corp': args.founders.length === 1 ? 85 : 65
    };
    
    return {
      score: scores[entity] || 50,
      benefits: this.getEntityBenefits(entity),
      drawbacks: this.getEntityDrawbacks(entity)
    };
  }

  getEntityBenefits(entity) {
    const benefits = {
      'C-Corp': ['Unlimited investors', 'Stock options', 'QSBS eligible'],
      'LLC': ['Flexibility', 'Pass-through taxation', 'Asset protection'],
      'S-Corp': ['Pass-through', 'Payroll tax savings', 'Asset protection']
    };
    return benefits[entity] || [];
  }

  getEntityDrawbacks(entity) {
    const drawbacks = {
      'C-Corp': ['Double taxation', 'Complexity', 'Compliance costs'],
      'LLC': ['Self-employment tax', 'Limited investment', 'State taxes'],
      'S-Corp': ['Restrictions', 'Payroll requirements', 'Limited investors']
    };
    return drawbacks[entity] || [];
  }

  getFederalTaxRate(entity, revenue) {
    if (entity === 'C-Corp') return 0.21;
    return 0.37; // Top individual rate for pass-through
  }

  getStateTaxRate(jurisdiction, entity) {
    const rates = {
      'california': entity === 'C-Corp' ? 0.084 : 0.133,
      'texas': 0,
      'new-york': entity === 'C-Corp' ? 0.075 : 0.109
    };
    return rates[jurisdiction] || 0.05;
  }

  isPassThrough(entity) {
    return ['LLC', 'S-Corp', 'Partnership'].includes(entity);
  }

  hasDoubleTaxation(entity) {
    return entity === 'C-Corp';
  }

  getInternationalConsiderations(entity) {
    return {
      cfc: entity === 'C-Corp',
      gilti: entity === 'C-Corp',
      fdii: entity === 'C-Corp',
      treatyAccess: entity === 'C-Corp'
    };
  }

  getIPStructureRecommendations(args) {
    return {
      recommended: 'IP Holding Company',
      jurisdiction: 'Delaware or Nevada',
      benefits: ['Asset protection', 'Licensing income', 'Lower tax rates'],
      structure: 'Parent-subsidiary with IP licensing'
    };
  }

  getInvestorPreferences(stage) {
    const preferences = {
      'seed': 'SAFE or Convertible Note',
      'series_a': 'C-Corp with preferred stock',
      'series_b': 'Delaware C-Corp required'
    };
    return preferences[stage];
  }

  getImplementationSteps(entity) {
    return [
      'Choose jurisdiction',
      'File formation documents',
      'Obtain EIN',
      'Draft operating agreement',
      'Issue ownership',
      'Set up bank accounts',
      'Register for state taxes'
    ];
  }

  estimateFormationCost(entity, jurisdiction) {
    const costs = {
      'C-Corp': 5000,
      'LLC': 3000,
      'S-Corp': 4000
    };
    return costs[entity] || 2000;
  }

  getFormationTimeline(entity) {
    return {
      formation: '1-3 days',
      ein: '1 day',
      bankAccount: '1 week',
      fullSetup: '2-4 weeks'
    };
  }

  calculate83bDeadline(purchaseDate) {
    const deadline = new Date(purchaseDate);
    deadline.setDate(deadline.getDate() + 30);
    return deadline.toISOString().split('T')[0];
  }

  generate83bStatement(taxpayer, company, stockDetails) {
    return `The undersigned taxpayer elects to include in gross income under section 83(b) the excess of fair market value over purchase price.`;
  }

  getIRSServiceCenter(address) {
    // Simplified - would use actual IRS service center lookup
    return 'Department of the Treasury, Internal Revenue Service Center, Ogden, UT 84201';
  }

  getEstimatedTaxDeadline() {
    const now = new Date();
    const quarter = Math.floor(now.getMonth() / 3);
    const deadlines = ['04-15', '06-15', '09-15', '01-15'];
    return deadlines[quarter];
  }

  checkQSBSEligibility(company, stockDetails) {
    return company.ein && stockDetails.numberOfShares > 0;
  }

  assessQualifyingActivities(project) {
    return {
      qualified: true,
      percentage: 80,
      documentation: 'Required'
    };
  }

  getRDDocumentationChecklist() {
    return [
      'Technical project documentation',
      'Time tracking records',
      'Expense allocation',
      'Contracts and invoices',
      'Patent applications',
      'Design documents',
      'Test results'
    ];
  }

  getRDAuditStrategy() {
    return {
      documentation: 'Contemporaneous documentation critical',
      nexusStudy: 'Prepare technical nexus study',
      interviews: 'Prepare key personnel for interviews',
      defense: 'Engage R&D tax specialist'
    };
  }

  getStateRDCredits(company) {
    return [
      { state: 'California', rate: 0.15, carryforward: 'Indefinite' },
      { state: 'Massachusetts', rate: 0.10, refundable: true }
    ];
  }

  checkActiveBusinessRequirement(businessType) {
    const excluded = ['finance', 'insurance', 'farming', 'hospitality'];
    return !excluded.includes(businessType.toLowerCase());
  }

  isQualifiedBusiness(businessType) {
    return this.checkActiveBusinessRequirement(businessType);
  }

  calculateHoldingPeriod(acquisitionDate, saleDate) {
    const years = (new Date(saleDate) - new Date(acquisitionDate)) / (365 * 24 * 60 * 60 * 1000);
    return years;
  }

  getQSBSExclusionPercentage(acquisitionDate) {
    const date = new Date(acquisitionDate);
    if (date < new Date('1993-08-11')) return 50;
    if (date < new Date('1998-01-01')) return 75;
    return 100;
  }

  getQSBSDocumentation() {
    return [
      'Stock purchase agreements',
      'Company gross assets certification',
      '409A valuations',
      'Active business documentation',
      'Annual QSBS attestation'
    ];
  }

  getQSBSPlanningStrategies(analysis) {
    return [
      'Gift to family members to multiply exclusion',
      'Create QSBS trusts',
      'Consider 1045 rollover if selling early',
      'Document status annually'
    ];
  }

  analyzeCurrentInternationalStructure(args) {
    return {
      structure: 'Direct ownership',
      efficiency: 0.7,
      risks: ['PE risk', 'Transfer pricing', 'Withholding tax']
    };
  }

  calculateCurrentTax(operation) {
    return operation.revenue * 0.25; // Simplified
  }

  recommendStructure(operation, parentCompany) {
    return {
      type: operation.revenue > 1000000 ? 'subsidiary' : 'branch',
      benefits: ['Limited liability', 'Local incentives'],
      implementation: '2-3 months'
    };
  }

  calculateOptimizedTax(structure) {
    return structure.type === 'subsidiary' ? 0.15 : 0.20; // Simplified
  }

  calculateArmslengthRange(transactions) {
    return {
      min: 0.05,
      median: 0.075,
      max: 0.10
    };
  }

  getBEPSSubstanceRequirements(operations) {
    return operations.map(op => ({
      country: op.country,
      requirements: ['Local director', 'Office space', 'Local employees'],
      met: op.employees > 0
    }));
  }

  calculatePillar2Impact(args) {
    return {
      minimumRate: 0.15,
      topUp: 0.05,
      additionalTax: args.parentCompany.revenue * 0.005
    };
  }

  calculateEffectiveTaxRate(args) {
    return 0.18; // Simplified
  }

  calculateOptimizedETR(recommendations) {
    return 0.12; // Simplified
  }

  estimateImplementationCost(items) {
    if (Array.isArray(items)) {
      return items.length * 50000;
    }
    return 100000; // Default
  }

  prioritizeInternationalActions(plan) {
    return plan.recommendations
      .sort((a, b) => b.savings - a.savings)
      .slice(0, 5);
  }

  getInternationalImplementationTimeline(plan) {
    return {
      phase1: '0-3 months: Planning',
      phase2: '3-6 months: Structure setup',
      phase3: '6-12 months: Implementation',
      phase4: '12+ months: Optimization'
    };
  }

  getInternationalTaxWarnings(args) {
    const warnings = [];
    if (args.parentCompany.revenue > 750000000) {
      warnings.push('Subject to CbC reporting');
    }
    if (args.foreignOperations.length > 5) {
      warnings.push('Complex compliance requirements');
    }
    return warnings;
  }

  isVested(option) {
    // Simplified vesting check
    return new Date() > new Date(option.grantDate);
  }

  calculateExerciseTax(options, scenario, employee) {
    return {
      regular: 0,
      amt: 0
    };
  }

  calculateSaleTax(options, scenario, employee) {
    return {
      regular: 0,
      capitalGains: 0
    };
  }

  getTotalShares(options) {
    return options.reduce((sum, o) => sum + o.quantity, 0);
  }

  determineOptimalOptionStrategy(analysis, employee) {
    return {
      strategy: 'Early exercise for QSBS',
      timing: 'Before next funding round',
      taxImpact: 'Minimize AMT'
    };
  }

  projectCurrentYearTax(options, employee) {
    return 0; // Simplified
  }

  projectFiveYearTax(options, employee) {
    return 0; // Simplified
  }

  calculateAMTExposure(options, employee) {
    return 0; // Simplified
  }

  analyze83bOpportunity(options, employee) {
    return {
      eligible: true,
      deadline: '30 days from grant',
      savings: 100000
    };
  }

  generateOptionRecommendations(analysis, employee) {
    return [
      'Consider early exercise for long-term capital gains',
      'File 83(b) election if exercising unvested options',
      'Monitor AMT exposure',
      'Plan for QSBS qualification'
    ];
  }

  getOptionActionItems(analysis) {
    return [
      'Calculate AMT impact',
      'Review vesting schedule',
      'Determine exercise timing',
      'Plan for tax payments'
    ];
  }

  getOptionWarnings(options, employee) {
    const warnings = [];
    if (employee.amtSubject) {
      warnings.push('High AMT risk');
    }
    return warnings;
  }

  checkTaxFreeMerger(dealStructure) {
    return dealStructure?.stockComponent > dealStructure?.cashComponent;
  }

  calculateProceeds(stakeholder, dealStructure, valuation) {
    return valuation * (stakeholder.ownership / 100);
  }

  calculateStakeholderTax(stakeholder, proceeds, exitType) {
    const rate = exitType === 'stock_sale' ? 0.238 : 0.37;
    return proceeds * rate;
  }

  analyzeInstallmentSale(dealStructure) {
    return {
      available: dealStructure?.earnout > 0,
      benefits: 'Defer gain recognition',
      risks: 'Buyer credit risk'
    };
  }

  analyzeEarnout(dealStructure) {
    return {
      amount: dealStructure?.earnout,
      treatment: 'Capital gain if properly structured',
      documentation: 'Clear metrics required'
    };
  }

  planEscrow(dealStructure) {
    return {
      amount: dealStructure?.escrow,
      duration: '12-24 months typical',
      taxTiming: 'At release'
    };
  }

  recommendRepInsurance(dealStructure) {
    return {
      recommended: dealStructure?.indemnification > 1000000,
      coverage: dealStructure?.indemnification * 0.9,
      cost: dealStructure?.indemnification * 0.03
    };
  }

  recommendDealStructure(args) {
    return {
      structure: args.exitType,
      optimization: 'Maximize stock component',
      earnout: 'Performance-based',
      escrow: '10-15% typical'
    };
  }

  calculateStructureEfficiency(structure) {
    return 0.85; // Simplified
  }

  getExitImplementationSteps(exitType, timeline) {
    return [
      'Due diligence preparation',
      'Valuation analysis',
      'Negotiate terms',
      'Documentation',
      'Regulatory approvals',
      'Closing'
    ];
  }

  getExitDocumentation(exitType) {
    return [
      'Purchase agreement',
      'Disclosure schedules',
      'Employment agreements',
      'Non-compete agreements',
      'Escrow agreement'
    ];
  }

  identifyExitTaxSavings(strategy) {
    return [
      'QSBS exclusion',
      'Installment sale treatment',
      'Tax-deferred rollover',
      'Charitable planning'
    ];
  }

  createExitTimeline(timeline, exitType) {
    return {
      preparation: '3-6 months',
      marketing: '2-3 months',
      dueDiligence: '2-3 months',
      closing: '1-2 months',
      total: '8-14 months'
    };
  }

  getExitCriticalDates(timeline, exitType) {
    return [
      'LOI deadline',
      'Due diligence cutoff',
      'Financing commitment',
      'Regulatory approval',
      'Closing date'
    ];
  }

  getEffectiveRate(taxpayer) {
    return taxpayer.entityType === 'corporation' ? 0.21 : 0.37;
  }

  calculateCryptoQuarterly(currentYear) {
    return currentYear.netTaxable * 0.25 / 4;
  }

  getCryptoRecordkeepingRequirements() {
    return [
      'Transaction date and time',
      'Asset type and quantity',
      'USD value at transaction',
      'Counterparty information',
      'Wallet addresses',
      'Transaction hashes'
    ];
  }

  assessCryptoAuditRisk(activities, currentYear) {
    let risk = 'Low';
    if (currentYear.income > 100000) risk = 'Medium';
    if (activities.defi || activities.mining) risk = 'High';
    return risk;
  }

  getCryptoForm1099Requirements(activities) {
    const forms = [];
    if (activities.trading) forms.push('1099-B from exchanges');
    if (activities.mining) forms.push('1099-NEC for mining income');
    if (activities.staking) forms.push('1099-MISC for staking rewards');
    return forms;
  }

  checkForeignCryptoReporting(taxpayer, holdings) {
    return {
      fbar: holdings?.some(h => h.exchange?.includes('foreign')),
      form8938: false, // Simplified
      fatca: false
    };
  }

  selectBestMethod(transactions) {
    if (transactions.some(t => t.type === 'goods')) return 'CUP';
    if (transactions.some(t => t.type === 'services')) return 'cost_plus';
    return 'TNMM';
  }

  performBenchmarkAnalysis(transactions, method) {
    return {
      method,
      comparables: 10,
      range: { min: 5, median: 7.5, max: 10 },
      reliability: 'High'
    };
  }

  getArmslengthRange(transaction, method) {
    return {
      min: transaction.amount * 0.8,
      median: transaction.amount,
      max: transaction.amount * 1.2
    };
  }

  getTPDocumentation(type) {
    const docs = {
      'services': ['Service agreement', 'Cost allocation', 'Benchmarking'],
      'ip_license': ['License agreement', 'Valuation', 'Royalty study'],
      'goods': ['Sales agreement', 'Pricing policy', 'Comparables'],
      'loans': ['Loan agreement', 'Interest rate study', 'Credit analysis']
    };
    return docs[type] || [];
  }

  checkLocalFileRequirement(jurisdiction, revenue) {
    const thresholds = {
      'us': 50000000,
      'uk': 50000000,
      'germany': 50000000
    };
    return revenue > (thresholds[jurisdiction] || 10000000);
  }

  recommendAPA(transactions, parentEntity) {
    return transactions.reduce((sum, t) => sum + t.amount, 0) > 100000000;
  }

  assessTPCompliance(analysis) {
    return {
      status: analysis.adjustments.length === 0 ? 'Compliant' : 'Adjustment needed',
      risk: analysis.adjustments.length > 2 ? 'High' : 'Low'
    };
  }

  generateTPRecommendations(analysis) {
    return [
      'Update intercompany agreements',
      'Prepare contemporaneous documentation',
      'Consider APA for certainty',
      'Implement transfer pricing policy'
    ];
  }

  createTPImplementationPlan(analysis) {
    return {
      immediate: 'Adjust pricing to arm\'s length',
      shortTerm: 'Prepare documentation',
      longTerm: 'Implement global TP policy'
    };
  }

  getFederalDeadlines(entityType, taxYear, extensions) {
    const deadlines = [];
    const baseDate = taxYear === 'calendar' ? '03-15' : 'Month 3, Day 15';
    
    deadlines.push({
      date: extensions ? '09-15' : baseDate,
      type: 'Federal income tax',
      form: entityType === 'corporation' ? '1120' : '1065',
      description: `File ${entityType} federal return`
    });
    
    return deadlines;
  }

  getStateDeadlines(jurisdiction, entityType, taxYear) {
    return [{
      date: '04-15',
      type: 'State income tax',
      form: 'State return',
      description: `File ${jurisdiction} state return`
    }];
  }

  getEstimatedPaymentDates(entity) {
    return [
      { date: '04-15', type: 'Q1 Estimated', description: 'First quarter payment' },
      { date: '06-15', type: 'Q2 Estimated', description: 'Second quarter payment' },
      { date: '09-15', type: 'Q3 Estimated', description: 'Third quarter payment' },
      { date: '01-15', type: 'Q4 Estimated', description: 'Fourth quarter payment' }
    ];
  }

  getPayrollDeadlines() {
    return [
      { frequency: 'Semi-weekly', deadline: 'Wednesday/Friday' },
      { frequency: 'Monthly', deadline: '15th of following month' }
    ];
  }

  getSalesTaxDeadlines(jurisdictions) {
    return jurisdictions.map(j => ({
      jurisdiction: j,
      frequency: 'Monthly',
      deadline: '20th of following month'
    }));
  }

  calculateReminderDate(deadline, type) {
    const date = new Date(deadline);
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  }

  setupComplianceAlerts(calendar) {
    return {
      email: true,
      sms: false,
      push: true,
      frequency: '30, 14, 7, 1 days before'
    };
  }

  createPriorityMatrix(strategies, goals, constraints) {
    const prioritized = [];
    
    [...strategies.immediate, ...strategies.shortTerm, ...strategies.longTerm].forEach(strategy => {
      const score = this.scoreStrategy(strategy, goals, constraints);
      prioritized.push({ ...strategy, score });
    });
    
    return prioritized.sort((a, b) => b.score - a.score);
  }

  scoreStrategy(strategy, goals, constraints) {
    let score = 50;
    if (strategy.savings > 100000) score += 20;
    if (strategy.implementation === 'Immediate') score += 15;
    return score;
  }

  createTaxRoadmap(strategies, timeHorizon) {
    return {
      month1: strategies.immediate.slice(0, 2),
      quarter1: strategies.immediate,
      year1: [...strategies.immediate, ...strategies.shortTerm.slice(0, 2)],
      year3: [...strategies.immediate, ...strategies.shortTerm],
      year5: [...strategies.immediate, ...strategies.shortTerm, ...strategies.longTerm]
    };
  }

  analyzeEconomicNexus(business, nexus) {
    const states = [];
    // Check each state's economic nexus threshold
    if (business.revenue > 500000) states.push('california');
    if (business.revenue > 100000) states.push('texas');
    return states;
  }

  checkMarketplaceFacilitator(business) {
    return false; // Simplified
  }

  calculateStateApportionment(state, apportionment, business) {
    return {
      sales: 0.33,
      payroll: 0.33,
      property: 0.34,
      factor: 0.33
    };
  }

  identifyAdditionalCredits(business, nexusAnalysis) {
    return [
      { type: 'R&D', states: ['CA', 'MA'], value: 100000 },
      { type: 'Jobs', states: ['TX', 'NY'], value: 50000 }
    ];
  }

  getStateFilingRequirements(nexusAnalysis) {
    return {
      returns: nexusAnalysis.totalStates,
      frequency: 'Annual',
      combined: false
    };
  }

  checkCombinedReporting(nexusAnalysis) {
    return nexusAnalysis.totalStates > 5;
  }

  checkPL86272Protection(business, nexus) {
    return nexus.physicalPresence.length === 0 && business.activities === 'solicitation';
  }

  generateSALTRecommendations(analysis) {
    return [
      'Review nexus footprint',
      'Optimize apportionment',
      'Claim available credits',
      'Consider entity restructuring'
    ];
  }

  createSALTComplianceChecklist(analysis) {
    return {
      registrations: analysis.nexusAnalysis.totalStates,
      filings: analysis.nexusAnalysis.totalStates,
      payments: 'Quarterly estimates',
      nexusReview: 'Annual'
    };
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Founder Tax MCP Server started');
  }
}

// Export for use in swarm
export default FounderTaxMCP;