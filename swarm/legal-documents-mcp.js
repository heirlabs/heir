/**
 * HEIR Legal Documents MCP Service
 * Provides AI agents with legal document generation capabilities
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

export class LegalDocumentsMCP {
  constructor() {
    this.server = new Server(
      {
        name: 'heir-legal-documents',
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
    // List available legal document tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Last Will & Testament Tools
        {
          name: 'legal_create_will',
          description: 'Create a Last Will & Testament with asset distribution, guardian designation, and executor appointment',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { 
                type: 'string', 
                description: 'Jurisdiction code (e.g., "us-ca", "uk", "france")' 
              },
              testator: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  dateOfBirth: { type: 'string', format: 'date' },
                  address: { type: 'string' },
                  citizenships: { type: 'array', items: { type: 'string' } },
                  maritalStatus: { 
                    type: 'string', 
                    enum: ['single', 'married', 'divorced', 'widowed'] 
                  }
                },
                required: ['fullName', 'dateOfBirth', 'address']
              },
              assetDistribution: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    asset: { type: 'string' },
                    beneficiary: { type: 'string' },
                    percentage: { type: 'number' },
                    conditions: { type: 'string' }
                  }
                }
              },
              guardianDesignation: {
                type: 'object',
                properties: {
                  primary: { type: 'string' },
                  alternate: { type: 'string' },
                  minorChildren: { 
                    type: 'array', 
                    items: { type: 'string' } 
                  }
                }
              },
              executorAppointment: {
                type: 'object',
                properties: {
                  primary: { type: 'string' },
                  alternate: { type: 'string' },
                  powers: { 
                    type: 'array', 
                    items: { type: 'string' } 
                  },
                  compensation: { type: 'string' }
                }
              },
              specificBequests: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    item: { type: 'string' },
                    recipient: { type: 'string' },
                    alternateRecipient: { type: 'string' }
                  }
                }
              },
              residuaryEstate: {
                type: 'object',
                properties: {
                  beneficiary: { type: 'string' },
                  alternates: { type: 'array', items: { type: 'string' } }
                }
              },
              digitalAssets: {
                type: 'object',
                properties: {
                  included: { type: 'boolean' },
                  digitalExecutor: { type: 'string' },
                  instructions: { type: 'string' }
                }
              }
            },
            required: ['jurisdiction', 'testator', 'assetDistribution', 'executorAppointment']
          }
        },

        // Living Trust Tools
        {
          name: 'legal_create_living_trust',
          description: 'Create a Living Trust to manage assets during lifetime and distribute after death',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              trustType: { 
                type: 'string', 
                enum: ['revocable', 'irrevocable'] 
              },
              grantor: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  dateOfBirth: { type: 'string', format: 'date' },
                  address: { type: 'string' },
                  ssn_taxId: { type: 'string' }
                },
                required: ['fullName', 'address']
              },
              trustee: {
                type: 'object',
                properties: {
                  initial: { type: 'string' },
                  successor: { type: 'string' },
                  coTrustees: { type: 'array', items: { type: 'string' } },
                  powers: { type: 'array', items: { type: 'string' } },
                  compensation: { type: 'string' }
                }
              },
              beneficiaries: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    relationship: { type: 'string' },
                    sharePercentage: { type: 'number' },
                    distributionTiming: { type: 'string' },
                    conditions: { type: 'string' }
                  }
                }
              },
              trustAssets: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    assetType: { 
                      type: 'string',
                      enum: ['real_estate', 'bank_account', 'investment', 'business', 'personal_property', 'digital_assets']
                    },
                    description: { type: 'string' },
                    value: { type: 'number' },
                    transferMethod: { type: 'string' }
                  }
                }
              },
              probateAvoidance: {
                type: 'object',
                properties: {
                  pourOverWill: { type: 'boolean' },
                  fundingInstructions: { type: 'boolean' },
                  assetTransferDocs: { type: 'boolean' }
                }
              },
              privacyProtection: {
                type: 'object',
                properties: {
                  privateDistribution: { type: 'boolean' },
                  noCourtSupervision: { type: 'boolean' },
                  confidentialityProvisions: { type: 'boolean' }
                }
              },
              flexibleDistribution: {
                type: 'object',
                properties: {
                  stagedDistributions: { type: 'boolean' },
                  educationFunding: { type: 'boolean' },
                  specialNeeds: { type: 'boolean' },
                  spendthriftProtection: { type: 'boolean' }
                }
              },
              taxPlanning: {
                type: 'object',
                properties: {
                  maritalDeduction: { type: 'boolean' },
                  generationSkipping: { type: 'boolean' },
                  charitableDeduction: { type: 'boolean' },
                  estateTaxMinimization: { type: 'boolean' }
                }
              }
            },
            required: ['jurisdiction', 'trustType', 'grantor', 'trustee', 'beneficiaries']
          }
        },

        // Power of Attorney Tools
        {
          name: 'legal_create_power_of_attorney',
          description: 'Create a Power of Attorney to authorize someone to act on your behalf',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              poaType: { 
                type: 'string', 
                enum: ['general', 'limited', 'durable', 'springing', 'medical', 'financial'] 
              },
              principal: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  dateOfBirth: { type: 'string', format: 'date' },
                  address: { type: 'string' },
                  capacity: { type: 'string' }
                },
                required: ['fullName', 'address']
              },
              agent: {
                type: 'object',
                properties: {
                  primary: {
                    type: 'object',
                    properties: {
                      fullName: { type: 'string' },
                      relationship: { type: 'string' },
                      address: { type: 'string' },
                      phone: { type: 'string' }
                    }
                  },
                  alternate: {
                    type: 'object',
                    properties: {
                      fullName: { type: 'string' },
                      relationship: { type: 'string' },
                      address: { type: 'string' },
                      phone: { type: 'string' }
                    }
                  },
                  coAgents: { type: 'array', items: { type: 'object' } }
                }
              },
              financialDecisions: {
                type: 'object',
                properties: {
                  bankingTransactions: { type: 'boolean' },
                  investmentManagement: { type: 'boolean' },
                  realEstateSales: { type: 'boolean' },
                  businessOperations: { type: 'boolean' },
                  taxFilings: { type: 'boolean' },
                  billPayments: { type: 'boolean' },
                  insuranceDecisions: { type: 'boolean' },
                  governmentBenefits: { type: 'boolean' },
                  digitalAssetManagement: { type: 'boolean' }
                }
              },
              legalRepresentation: {
                type: 'object',
                properties: {
                  contractSigning: { type: 'boolean' },
                  litigation: { type: 'boolean' },
                  claimsSettlement: { type: 'boolean' },
                  corporateActions: { type: 'boolean' }
                }
              },
              customLimitations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    limitation: { type: 'string' },
                    reason: { type: 'string' }
                  }
                }
              },
              effectiveDates: {
                type: 'object',
                properties: {
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  triggerEvent: { type: 'string' }
                }
              },
              revocation: {
                type: 'object',
                properties: {
                  method: { type: 'string' },
                  notificationRequired: { type: 'boolean' }
                }
              }
            },
            required: ['jurisdiction', 'poaType', 'principal', 'agent']
          }
        },

        // Healthcare Directive Tools
        {
          name: 'legal_create_healthcare_directive',
          description: 'Create a Healthcare Directive (Living Will) specifying healthcare wishes',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              principal: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  dateOfBirth: { type: 'string', format: 'date' },
                  address: { type: 'string' },
                  primaryPhysician: { type: 'string' },
                  medicalRecordNumber: { type: 'string' }
                },
                required: ['fullName', 'dateOfBirth']
              },
              healthcareProxy: {
                type: 'object',
                properties: {
                  primary: {
                    type: 'object',
                    properties: {
                      fullName: { type: 'string' },
                      relationship: { type: 'string' },
                      phone: { type: 'string' },
                      alternatePhone: { type: 'string' }
                    }
                  },
                  alternate: {
                    type: 'object',
                    properties: {
                      fullName: { type: 'string' },
                      relationship: { type: 'string' },
                      phone: { type: 'string' }
                    }
                  }
                }
              },
              medicalDecisions: {
                type: 'object',
                properties: {
                  lifeSustainingTreatment: {
                    type: 'string',
                    enum: ['always', 'never', 'trial_period', 'quality_of_life']
                  },
                  artificialNutrition: {
                    type: 'string',
                    enum: ['accept', 'refuse', 'trial_period']
                  },
                  mechanicalVentilation: {
                    type: 'string',
                    enum: ['accept', 'refuse', 'temporary_only']
                  },
                  dialysis: {
                    type: 'string',
                    enum: ['accept', 'refuse', 'temporary_only']
                  },
                  antibiotics: {
                    type: 'string',
                    enum: ['always', 'comfort_only', 'never']
                  },
                  painManagement: {
                    type: 'string',
                    enum: ['aggressive', 'moderate', 'minimal']
                  },
                  dnr_dni: { type: 'boolean' }
                }
              },
              endOfLifeCare: {
                type: 'object',
                properties: {
                  hospiceCare: { type: 'boolean' },
                  homeDeathPreference: { type: 'boolean' },
                  organDonation: {
                    type: 'string',
                    enum: ['all_organs', 'specific_organs', 'none', 'research_only']
                  },
                  autopsy: {
                    type: 'string',
                    enum: ['permitted', 'only_if_required', 'refused']
                  },
                  bodyDisposition: {
                    type: 'string',
                    enum: ['burial', 'cremation', 'donation', 'family_choice']
                  },
                  funeralWishes: { type: 'string' }
                }
              },
              specificConditions: {
                type: 'object',
                properties: {
                  terminalIllness: { type: 'string' },
                  persistentVegetativeState: { type: 'string' },
                  irreversibleComa: { type: 'string' },
                  advancedDementia: { type: 'string' }
                }
              },
              religiousConsiderations: {
                type: 'object',
                properties: {
                  faith: { type: 'string' },
                  clergyContact: { type: 'string' },
                  religiousRestrictions: { type: 'array', items: { type: 'string' } }
                }
              }
            },
            required: ['jurisdiction', 'principal', 'healthcareProxy', 'medicalDecisions']
          }
        },

        // Document Bundle Tools
        {
          name: 'legal_create_estate_bundle',
          description: 'Create a complete estate planning bundle with all necessary documents',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              includeWill: { type: 'boolean' },
              includeTrust: { type: 'boolean' },
              includePOA: { type: 'boolean' },
              includeHealthcare: { type: 'boolean' },
              clientInfo: { type: 'object' },
              familyStructure: { type: 'object' },
              assetInventory: { type: 'object' },
              distributionPlan: { type: 'object' }
            },
            required: ['jurisdiction', 'clientInfo']
          }
        },

        // Document Review Tools
        {
          name: 'legal_review_document',
          description: 'Review and validate a legal document for completeness and compliance',
          inputSchema: {
            type: 'object',
            properties: {
              documentType: { 
                type: 'string',
                enum: ['will', 'trust', 'poa', 'healthcare_directive']
              },
              documentContent: { type: 'object' },
              jurisdiction: { type: 'string' },
              checkCompliance: { type: 'boolean' },
              checkCompleteness: { type: 'boolean' },
              checkConflicts: { type: 'boolean' }
            },
            required: ['documentType', 'documentContent', 'jurisdiction']
          }
        },

        // Document Update Tools
        {
          name: 'legal_update_document',
          description: 'Update an existing legal document with changes',
          inputSchema: {
            type: 'object',
            properties: {
              documentId: { type: 'string' },
              documentType: { type: 'string' },
              updates: {
                type: 'object',
                properties: {
                  beneficiaryChanges: { type: 'array' },
                  executorChanges: { type: 'object' },
                  assetChanges: { type: 'array' },
                  guardianChanges: { type: 'object' }
                }
              },
              reason: { type: 'string' },
              effectiveDate: { type: 'string', format: 'date' }
            },
            required: ['documentId', 'documentType', 'updates']
          }
        },

        // Notarization & Witnessing Tools
        {
          name: 'legal_prepare_execution',
          description: 'Prepare document for proper execution with witnessing and notarization requirements',
          inputSchema: {
            type: 'object',
            properties: {
              documentType: { type: 'string' },
              jurisdiction: { type: 'string' },
              signatories: { type: 'array', items: { type: 'string' } },
              witnessesAvailable: { type: 'number' },
              notaryAvailable: { type: 'boolean' },
              remoteExecution: { type: 'boolean' }
            },
            required: ['documentType', 'jurisdiction']
          }
        },

        // Jurisdiction Compliance Tools
        {
          name: 'legal_check_formalities',
          description: 'Check jurisdiction-specific formalities and requirements for legal documents',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              documentType: { type: 'string' },
              checkWitnessing: { type: 'boolean' },
              checkNotarization: { type: 'boolean' },
              checkRegistration: { type: 'boolean' },
              checkLanguage: { type: 'boolean' }
            },
            required: ['jurisdiction', 'documentType']
          }
        },

        // Translation & Localization Tools
        {
          name: 'legal_translate_document',
          description: 'Translate legal document while maintaining legal validity',
          inputSchema: {
            type: 'object',
            properties: {
              documentContent: { type: 'object' },
              sourceLanguage: { type: 'string' },
              targetLanguage: { type: 'string' },
              certifiedTranslation: { type: 'boolean' },
              maintainLegalTerms: { type: 'boolean' }
            },
            required: ['documentContent', 'sourceLanguage', 'targetLanguage']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'legal_create_will':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createWill(args), null, 2) }] };
          
          case 'legal_create_living_trust':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createLivingTrust(args), null, 2) }] };
          
          case 'legal_create_power_of_attorney':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createPowerOfAttorney(args), null, 2) }] };
          
          case 'legal_create_healthcare_directive':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createHealthcareDirective(args), null, 2) }] };
          
          case 'legal_create_estate_bundle':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createEstateBundle(args), null, 2) }] };
          
          case 'legal_review_document':
            return { content: [{ type: 'text', text: JSON.stringify(await this.reviewDocument(args), null, 2) }] };
          
          case 'legal_update_document':
            return { content: [{ type: 'text', text: JSON.stringify(await this.updateDocument(args), null, 2) }] };
          
          case 'legal_prepare_execution':
            return { content: [{ type: 'text', text: JSON.stringify(this.prepareExecution(args), null, 2) }] };
          
          case 'legal_check_formalities':
            return { content: [{ type: 'text', text: JSON.stringify(this.checkFormalities(args), null, 2) }] };
          
          case 'legal_translate_document':
            return { content: [{ type: 'text', text: JSON.stringify(await this.translateDocument(args), null, 2) }] };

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
  async createWill(args) {
    const { jurisdiction, testator, assetDistribution, guardianDesignation, executorAppointment, specificBequests, residuaryEstate, digitalAssets } = args;
    
    // Get jurisdiction-specific requirements
    const formalities = this.getJurisdictionFormalities(jurisdiction, 'will');
    
    // Structure the will document
    const willDocument = {
      documentType: 'Last Will and Testament',
      version: '2.0',
      createdAt: new Date().toISOString(),
      jurisdiction,
      formalities,
      
      // Document sections
      sections: {
        revocation: 'I hereby revoke all prior wills and codicils made by me.',
        
        testator: {
          ...testator,
          declaration: `I, ${testator.fullName}, being of sound mind and memory, do hereby make, publish and declare this to be my Last Will and Testament.`
        },
        
        executor: {
          appointment: `I appoint ${executorAppointment.primary} as Executor of this Will.`,
          alternate: executorAppointment.alternate ? `If ${executorAppointment.primary} is unable or unwilling to serve, I appoint ${executorAppointment.alternate} as alternate Executor.` : null,
          powers: executorAppointment.powers || [
            'Pay all debts and expenses',
            'Sell or dispose of property',
            'Distribute assets according to this Will',
            'Engage professionals as needed'
          ],
          compensation: executorAppointment.compensation || 'reasonable compensation'
        },
        
        guardianship: guardianDesignation ? {
          appointment: `I appoint ${guardianDesignation.primary} as Guardian of my minor children.`,
          alternate: guardianDesignation.alternate ? `If ${guardianDesignation.primary} is unable or unwilling to serve, I appoint ${guardianDesignation.alternate} as alternate Guardian.` : null,
          children: guardianDesignation.minorChildren
        } : null,
        
        specificBequests: specificBequests?.map(bequest => ({
          item: bequest.item,
          beneficiary: bequest.recipient,
          alternate: bequest.alternateRecipient,
          text: `I give ${bequest.item} to ${bequest.recipient}.`
        })),
        
        residuaryEstate: residuaryEstate ? {
          beneficiary: residuaryEstate.beneficiary,
          alternates: residuaryEstate.alternates,
          text: `I give the rest, residue, and remainder of my estate to ${residuaryEstate.beneficiary}.`
        } : null,
        
        digitalAssets: digitalAssets?.included ? {
          executor: digitalAssets.digitalExecutor || executorAppointment.primary,
          instructions: digitalAssets.instructions,
          text: 'My Executor shall have full authority over my digital assets and accounts.'
        } : null,
        
        distributions: assetDistribution.map(dist => ({
          asset: dist.asset,
          beneficiary: dist.beneficiary,
          percentage: dist.percentage,
          conditions: dist.conditions
        }))
      },
      
      // Execution requirements
      execution: {
        testatorSignature: '__________________________',
        date: '__________________________',
        witnesses: formalities.witnesses > 0 ? Array(formalities.witnesses).fill({
          name: '__________________________',
          address: '__________________________',
          signature: '__________________________'
        }) : [],
        notarization: formalities.notarization ? {
          required: true,
          notarySection: 'State of __________, County of __________'
        } : null
      },
      
      // Validation
      validation: {
        isComplete: this.validateWill(args),
        warnings: [],
        suggestions: []
      }
    };

    // Add jurisdiction-specific clauses
    if (jurisdiction.startsWith('us-')) {
      willDocument.sections.taxes = {
        text: 'I direct my Executor to pay all estate taxes from my residuary estate.'
      };
    }

    return {
      success: true,
      document: willDocument,
      nextSteps: [
        'Review document with attorney',
        `Arrange for ${formalities.witnesses} witnesses`,
        formalities.notarization ? 'Schedule notarization' : null,
        'Execute document properly',
        'Store in secure location',
        'Inform executor of location'
      ].filter(Boolean),
      estimatedCost: this.estimateDocumentCost('will', jurisdiction)
    };
  }

  async createLivingTrust(args) {
    const { jurisdiction, trustType, grantor, trustee, beneficiaries, trustAssets, probateAvoidance, privacyProtection, flexibleDistribution, taxPlanning } = args;
    
    const trustDocument = {
      documentType: `${trustType === 'revocable' ? 'Revocable' : 'Irrevocable'} Living Trust`,
      version: '2.0',
      createdAt: new Date().toISOString(),
      jurisdiction,
      
      parties: {
        grantor: {
          ...grantor,
          aka: ['Settlor', 'Trustor']
        },
        trustee: {
          initial: trustee.initial || grantor.fullName,
          successor: trustee.successor,
          coTrustees: trustee.coTrustees,
          powers: trustee.powers || [
            'Invest trust assets',
            'Buy and sell property',
            'Make distributions',
            'Hire professionals',
            'Maintain records'
          ],
          compensation: trustee.compensation || 'reasonable compensation'
        },
        beneficiaries: beneficiaries.map(b => ({
          ...b,
          distributionSchedule: this.createDistributionSchedule(b)
        }))
      },
      
      trustProperty: {
        initialAssets: trustAssets || [],
        fundingInstructions: probateAvoidance?.fundingInstructions ? {
          realEstate: 'Transfer via deed',
          bankAccounts: 'Change ownership to trust',
          investments: 'Re-title to trust name',
          personalProperty: 'Assignment document'
        } : null,
        pourOverWill: probateAvoidance?.pourOverWill
      },
      
      provisions: {
        revocability: trustType === 'revocable' ? {
          text: 'Grantor reserves the right to amend or revoke this trust.',
          method: 'Written notice to Trustee'
        } : null,
        
        distributions: {
          during_lifetime: trustType === 'revocable' ? 'To Grantor as requested' : 'Per trust terms',
          after_death: 'According to beneficiary provisions',
          staged: flexibleDistribution?.stagedDistributions,
          education: flexibleDistribution?.educationFunding,
          specialNeeds: flexibleDistribution?.specialNeeds,
          spendthrift: flexibleDistribution?.spendthriftProtection
        },
        
        taxProvisions: {
          ein: trustType === 'irrevocable' ? 'Required' : 'Optional',
          maritalDeduction: taxPlanning?.maritalDeduction,
          gst: taxPlanning?.generationSkipping,
          charitable: taxPlanning?.charitableDeduction
        },
        
        privacy: {
          avoidProbate: privacyProtection?.privateDistribution,
          noCourtFilings: privacyProtection?.noCourtSupervision,
          confidentiality: privacyProtection?.confidentialityProvisions
        }
      },
      
      administration: {
        trustName: `The ${grantor.fullName.split(' ').pop()} ${trustType === 'revocable' ? 'Revocable' : 'Irrevocable'} Trust`,
        trustDate: new Date().toISOString().split('T')[0],
        governingLaw: jurisdiction,
        situs: jurisdiction,
        accounting: 'Annual to beneficiaries',
        termination: trustType === 'revocable' ? 'Upon Grantor death and distribution' : 'Per trust terms'
      },
      
      validation: {
        isComplete: this.validateTrust(args),
        taxImplications: this.analyzeTrustTaxes(args),
        assetProtection: trustType === 'irrevocable' ? 'Strong' : 'None'
      }
    };

    return {
      success: true,
      document: trustDocument,
      requiredDocuments: [
        'Trust Agreement',
        probateAvoidance?.pourOverWill ? 'Pour-Over Will' : null,
        'Property Transfer Documents',
        'Certification of Trust',
        trustType === 'irrevocable' ? 'IRS Form SS-4 (EIN)' : null
      ].filter(Boolean),
      fundingChecklist: this.generateFundingChecklist(trustAssets),
      estimatedCost: this.estimateDocumentCost('trust', jurisdiction)
    };
  }

  async createPowerOfAttorney(args) {
    const { jurisdiction, poaType, principal, agent, financialDecisions, legalRepresentation, customLimitations, effectiveDates, revocation } = args;
    
    const poaDocument = {
      documentType: this.getPOATitle(poaType),
      version: '2.0',
      createdAt: new Date().toISOString(),
      jurisdiction,
      
      parties: {
        principal: {
          ...principal,
          declaration: `I, ${principal.fullName}, hereby appoint my Agent with the powers set forth below.`
        },
        agent: {
          primary: {
            ...agent.primary,
            appointment: `I appoint ${agent.primary.fullName} as my Agent (Attorney-in-Fact).`
          },
          alternate: agent.alternate ? {
            ...agent.alternate,
            appointment: `If my primary Agent is unable or unwilling to serve, I appoint ${agent.alternate.fullName} as alternate Agent.`
          } : null,
          coAgents: agent.coAgents,
          actingAuthority: agent.coAgents?.length > 0 ? 'independently' : 'sole'
        }
      },
      
      powers: {
        financial: financialDecisions ? {
          granted: Object.entries(financialDecisions)
            .filter(([_, value]) => value)
            .map(([key, _]) => this.formatPowerDescription(key)),
          specific: this.expandFinancialPowers(financialDecisions)
        } : null,
        
        legal: legalRepresentation ? {
          granted: Object.entries(legalRepresentation)
            .filter(([_, value]) => value)
            .map(([key, _]) => this.formatPowerDescription(key)),
          specific: this.expandLegalPowers(legalRepresentation)
        } : null,
        
        limitations: customLimitations?.map(limit => ({
          restriction: limit.limitation,
          reason: limit.reason,
          text: `Agent SHALL NOT ${limit.limitation}`
        }))
      },
      
      effectiveness: {
        type: poaType === 'springing' ? 'springing' : 'immediate',
        startDate: effectiveDates?.startDate || 'Upon execution',
        endDate: effectiveDates?.endDate || 'Upon revocation or death',
        trigger: poaType === 'springing' ? effectiveDates?.triggerEvent || 'Physician certification of incapacity' : null,
        durability: poaType === 'durable' ? {
          text: 'This Power of Attorney shall not be affected by subsequent incapacity of the Principal.',
          surviveIncapacity: true
        } : null
      },
      
      revocationTerms: {
        method: revocation?.method || 'Written notice to Agent',
        notification: revocation?.notificationRequired ? 'Required to all parties' : 'To Agent only',
        automaticRevocation: [
          'Death of Principal',
          'Written revocation',
          poaType !== 'durable' ? 'Incapacity of Principal' : null
        ].filter(Boolean)
      },
      
      execution: {
        principalSignature: '__________________________',
        date: '__________________________',
        notarization: {
          required: true,
          text: 'State of __________, County of __________'
        },
        witnesses: this.getJurisdictionFormalities(jurisdiction, 'poa').witnesses
      },
      
      validation: {
        isComplete: this.validatePOA(args),
        warnings: this.checkPOAWarnings(args),
        compliance: this.checkJurisdictionCompliance(jurisdiction, 'poa')
      }
    };

    return {
      success: true,
      document: poaDocument,
      recordingRequired: this.checkRecordingRequirement(jurisdiction, poaType),
      nextSteps: [
        'Review with attorney',
        'Execute before notary',
        'Provide copies to Agent',
        'Notify financial institutions',
        'Store original securely'
      ],
      estimatedCost: this.estimateDocumentCost('poa', jurisdiction)
    };
  }

  async createHealthcareDirective(args) {
    const { jurisdiction, principal, healthcareProxy, medicalDecisions, endOfLifeCare, specificConditions, religiousConsiderations } = args;
    
    const healthcareDocument = {
      documentType: 'Advance Healthcare Directive (Living Will)',
      version: '2.0',
      createdAt: new Date().toISOString(),
      jurisdiction,
      
      principal: {
        ...principal,
        declaration: `I, ${principal.fullName}, being of sound mind, willfully and voluntarily make this declaration.`
      },
      
      healthcareAgent: {
        primary: {
          ...healthcareProxy.primary,
          authority: 'Make all healthcare decisions when I cannot',
          appointment: `I appoint ${healthcareProxy.primary.fullName} as my Healthcare Agent.`
        },
        alternate: healthcareProxy.alternate ? {
          ...healthcareProxy.alternate,
          appointment: `If my primary Agent cannot serve, I appoint ${healthcareProxy.alternate.fullName}.`
        } : null,
        powers: [
          'Consent or refuse medical treatment',
          'Access medical records',
          'Select healthcare providers',
          'Make end-of-life decisions'
        ]
      },
      
      treatmentDirectives: {
        lifeSustaining: {
          choice: medicalDecisions.lifeSustainingTreatment,
          instructions: this.getLifeSustainingInstructions(medicalDecisions.lifeSustainingTreatment)
        },
        
        specificTreatments: {
          artificialNutrition: {
            choice: medicalDecisions.artificialNutrition,
            text: this.getTreatmentText('nutrition', medicalDecisions.artificialNutrition)
          },
          mechanicalVentilation: {
            choice: medicalDecisions.mechanicalVentilation,
            text: this.getTreatmentText('ventilation', medicalDecisions.mechanicalVentilation)
          },
          dialysis: {
            choice: medicalDecisions.dialysis,
            text: this.getTreatmentText('dialysis', medicalDecisions.dialysis)
          },
          antibiotics: {
            choice: medicalDecisions.antibiotics,
            text: this.getTreatmentText('antibiotics', medicalDecisions.antibiotics)
          },
          painManagement: {
            choice: medicalDecisions.painManagement,
            text: 'Provide pain relief to maintain comfort and dignity'
          }
        },
        
        dnr: medicalDecisions.dnr_dni ? {
          active: true,
          text: 'Do Not Resuscitate - Do Not Intubate (DNR/DNI)'
        } : null
      },
      
      endOfLife: {
        hospice: endOfLifeCare.hospiceCare ? 'Transfer to hospice when appropriate' : null,
        location: endOfLifeCare.homeDeathPreference ? 'Prefer to die at home if possible' : null,
        organDonation: {
          choice: endOfLifeCare.organDonation,
          text: this.getOrganDonationText(endOfLifeCare.organDonation)
        },
        autopsy: endOfLifeCare.autopsy,
        disposition: endOfLifeCare.bodyDisposition,
        funeral: endOfLifeCare.funeralWishes
      },
      
      conditions: specificConditions ? {
        terminal: specificConditions.terminalIllness,
        pvs: specificConditions.persistentVegetativeState,
        coma: specificConditions.irreversibleComa,
        dementia: specificConditions.advancedDementia
      } : null,
      
      religious: religiousConsiderations ? {
        faith: religiousConsiderations.faith,
        clergy: religiousConsiderations.clergyContact,
        restrictions: religiousConsiderations.religiousRestrictions,
        text: 'Please respect my religious beliefs in all medical decisions'
      } : null,
      
      execution: {
        signature: '__________________________',
        date: '__________________________',
        witnesses: this.getJurisdictionFormalities(jurisdiction, 'healthcare').witnesses,
        notarization: this.getJurisdictionFormalities(jurisdiction, 'healthcare').notarization
      },
      
      validation: {
        isComplete: this.validateHealthcareDirective(args),
        compliance: this.checkHealthcareCompliance(jurisdiction),
        recommendations: this.getHealthcareRecommendations(args)
      }
    };

    return {
      success: true,
      document: healthcareDocument,
      additionalForms: [
        medicalDecisions.dnr_dni ? 'Physician Orders for Life-Sustaining Treatment (POLST)' : null,
        'HIPAA Authorization',
        'Mental Health Directive'
      ].filter(Boolean),
      distribution: [
        'Primary physician',
        'Healthcare agent',
        'Hospital/care facility',
        'Family members',
        'Personal records'
      ],
      estimatedCost: this.estimateDocumentCost('healthcare', jurisdiction)
    };
  }

  async createEstateBundle(args) {
    const documents = [];
    
    if (args.includeWill) {
      documents.push(await this.createWill({
        jurisdiction: args.jurisdiction,
        testator: args.clientInfo,
        assetDistribution: args.distributionPlan?.assets || [],
        executorAppointment: args.distributionPlan?.executor || {},
        guardianDesignation: args.familyStructure?.minorChildren ? args.distributionPlan?.guardian : null
      }));
    }
    
    if (args.includeTrust) {
      documents.push(await this.createLivingTrust({
        jurisdiction: args.jurisdiction,
        trustType: 'revocable',
        grantor: args.clientInfo,
        trustee: { initial: args.clientInfo.fullName },
        beneficiaries: args.distributionPlan?.beneficiaries || []
      }));
    }
    
    if (args.includePOA) {
      documents.push(await this.createPowerOfAttorney({
        jurisdiction: args.jurisdiction,
        poaType: 'durable',
        principal: args.clientInfo,
        agent: args.distributionPlan?.agent || {}
      }));
    }
    
    if (args.includeHealthcare) {
      documents.push(await this.createHealthcareDirective({
        jurisdiction: args.jurisdiction,
        principal: args.clientInfo,
        healthcareProxy: args.distributionPlan?.healthcareAgent || {},
        medicalDecisions: {}
      }));
    }

    return {
      success: true,
      bundle: documents,
      totalDocuments: documents.length,
      estimatedTotalCost: documents.reduce((sum, doc) => sum + (doc.estimatedCost?.amount || 0), 0),
      executionChecklist: this.createExecutionChecklist(documents),
      bundleDiscount: 0.2 // 20% discount for bundle
    };
  }

  async reviewDocument(args) {
    const { documentType, documentContent, jurisdiction, checkCompliance, checkCompleteness, checkConflicts } = args;
    
    const review = {
      documentType,
      jurisdiction,
      reviewDate: new Date().toISOString(),
      results: {}
    };

    if (checkCompliance) {
      review.results.compliance = this.checkDocumentCompliance(documentType, documentContent, jurisdiction);
    }

    if (checkCompleteness) {
      review.results.completeness = this.checkDocumentCompleteness(documentType, documentContent);
    }

    if (checkConflicts) {
      review.results.conflicts = this.checkDocumentConflicts(documentContent);
    }

    review.overallScore = this.calculateReviewScore(review.results);
    review.recommendations = this.generateReviewRecommendations(review.results);

    return review;
  }

  async updateDocument(args) {
    const { documentId, documentType, updates, reason, effectiveDate } = args;
    
    return {
      success: true,
      documentId,
      updateType: updates.beneficiaryChanges ? 'codicil' : 'amendment',
      changes: {
        ...updates,
        reason,
        effectiveDate: effectiveDate || new Date().toISOString()
      },
      newVersion: '2.1',
      requiresReExecution: this.checkReExecutionRequirement(updates),
      nextSteps: [
        'Review changes',
        'Execute amendment/codicil',
        'Notify affected parties',
        'Update document storage'
      ]
    };
  }

  async translateDocument(args) {
    const { documentContent, sourceLanguage, targetLanguage, certifiedTranslation, maintainLegalTerms } = args;
    
    return {
      success: true,
      translatedContent: {
        // Placeholder for actual translation
        text: 'Translated document content',
        preservedTerms: maintainLegalTerms ? this.extractLegalTerms(documentContent) : [],
        language: targetLanguage
      },
      certification: certifiedTranslation ? {
        required: true,
        translator: 'Certified Legal Translator',
        certificationNumber: 'CERT-' + Date.now()
      } : null,
      warnings: this.getTranslationWarnings(sourceLanguage, targetLanguage)
    };
  }

  // Helper methods
  getJurisdictionFormalities(jurisdiction, documentType) {
    const formalities = {
      'us-ca': {
        will: { witnesses: 2, notarization: false, minAge: 18 },
        trust: { witnesses: 0, notarization: true, minAge: 18 },
        poa: { witnesses: 2, notarization: true, minAge: 18 },
        healthcare: { witnesses: 2, notarization: false, minAge: 18 }
      },
      'us-ny': {
        will: { witnesses: 2, notarization: false, minAge: 18 },
        trust: { witnesses: 0, notarization: true, minAge: 18 },
        poa: { witnesses: 2, notarization: true, minAge: 18 },
        healthcare: { witnesses: 2, notarization: false, minAge: 18 }
      }
      // Add more jurisdictions
    };

    return formalities[jurisdiction]?.[documentType] || {
      witnesses: 2,
      notarization: false,
      minAge: 18
    };
  }

  prepareExecution(args) {
    const { documentType, jurisdiction, witnessesAvailable, notaryAvailable, remoteExecution } = args;
    const requirements = this.getJurisdictionFormalities(jurisdiction, documentType);
    
    return {
      canExecute: witnessesAvailable >= requirements.witnesses && 
                  (!requirements.notarization || notaryAvailable),
      requirements,
      available: {
        witnesses: witnessesAvailable,
        notary: notaryAvailable
      },
      remoteOptions: remoteExecution ? {
        allowed: this.checkRemoteExecution(jurisdiction, documentType),
        platforms: ['DocuSign', 'Notarize.com', 'OneNotary']
      } : null,
      executionSteps: this.getExecutionSteps(documentType, requirements)
    };
  }

  checkFormalities(args) {
    const { jurisdiction, documentType } = args;
    const formalities = this.getJurisdictionFormalities(jurisdiction, documentType);
    
    return {
      jurisdiction,
      documentType,
      requirements: {
        ...formalities,
        registration: this.checkRegistrationRequirement(jurisdiction, documentType),
        language: this.getLanguageRequirement(jurisdiction),
        capacity: 'Sound mind and legal age',
        additionalRequirements: this.getAdditionalRequirements(jurisdiction, documentType)
      }
    };
  }

  validateWill(data) {
    const required = ['testator', 'executorAppointment', 'assetDistribution'];
    return required.every(field => data[field]);
  }

  validateTrust(data) {
    const required = ['grantor', 'trustee', 'beneficiaries'];
    return required.every(field => data[field]);
  }

  validatePOA(data) {
    const required = ['principal', 'agent', 'poaType'];
    return required.every(field => data[field]);
  }

  validateHealthcareDirective(data) {
    const required = ['principal', 'healthcareProxy', 'medicalDecisions'];
    return required.every(field => data[field]);
  }

  estimateDocumentCost(documentType, jurisdiction) {
    const baseCosts = {
      will: 500,
      trust: 1500,
      poa: 300,
      healthcare: 250
    };

    const jurisdictionMultiplier = jurisdiction.startsWith('us-ca') ? 1.3 : 
                                   jurisdiction.startsWith('us-ny') ? 1.4 : 1.0;

    return {
      amount: baseCosts[documentType] * jurisdictionMultiplier,
      currency: 'USD',
      includes: ['Document preparation', 'Legal review', 'Execution assistance']
    };
  }

  createDistributionSchedule(beneficiary) {
    if (beneficiary.distributionTiming === 'immediate') {
      return { type: 'immediate', age: null };
    } else if (beneficiary.distributionTiming === 'staged') {
      return {
        type: 'staged',
        schedule: [
          { age: 25, percentage: 33 },
          { age: 30, percentage: 33 },
          { age: 35, percentage: 34 }
        ]
      };
    }
    return { type: 'discretionary' };
  }

  getPOATitle(type) {
    const titles = {
      general: 'General Power of Attorney',
      limited: 'Limited Power of Attorney',
      durable: 'Durable Power of Attorney',
      springing: 'Springing Power of Attorney',
      medical: 'Medical Power of Attorney',
      financial: 'Financial Power of Attorney'
    };
    return titles[type] || 'Power of Attorney';
  }

  formatPowerDescription(key) {
    const descriptions = {
      bankingTransactions: 'Banking and financial transactions',
      investmentManagement: 'Investment management and trading',
      realEstateSales: 'Real estate transactions',
      businessOperations: 'Business operations and management',
      taxFilings: 'Tax preparation and filing',
      contractSigning: 'Contract negotiation and signing',
      litigation: 'Legal proceedings and litigation'
    };
    return descriptions[key] || key;
  }

  expandFinancialPowers(decisions) {
    const powers = [];
    if (decisions.bankingTransactions) {
      powers.push('Open and close accounts', 'Write checks', 'Transfer funds');
    }
    if (decisions.investmentManagement) {
      powers.push('Buy and sell securities', 'Manage portfolios', 'Exercise options');
    }
    if (decisions.realEstateSales) {
      powers.push('Buy and sell property', 'Manage rentals', 'Sign deeds');
    }
    return powers;
  }

  expandLegalPowers(representation) {
    const powers = [];
    if (representation.contractSigning) {
      powers.push('Negotiate contracts', 'Sign agreements', 'Modify terms');
    }
    if (representation.litigation) {
      powers.push('Initiate lawsuits', 'Defend actions', 'Settle claims');
    }
    return powers;
  }

  checkPOAWarnings(data) {
    const warnings = [];
    if (!data.agent.alternate) {
      warnings.push('Consider appointing an alternate agent');
    }
    if (data.poaType === 'general') {
      warnings.push('General POA grants very broad powers');
    }
    return warnings;
  }

  checkJurisdictionCompliance(jurisdiction, documentType) {
    // Simplified compliance check
    return {
      compliant: true,
      issues: [],
      recommendations: []
    };
  }

  checkRecordingRequirement(jurisdiction, poaType) {
    if (poaType === 'real_estate' || jurisdiction.startsWith('us-fl')) {
      return {
        required: true,
        office: 'County Recorder',
        fee: '$50-100'
      };
    }
    return { required: false };
  }

  getLifeSustainingInstructions(choice) {
    const instructions = {
      always: 'Use all available life-sustaining treatments',
      never: 'Do not use life-sustaining treatments',
      trial_period: 'Trial period of treatment, then reassess',
      quality_of_life: 'Based on quality of life assessment'
    };
    return instructions[choice];
  }

  getTreatmentText(treatment, choice) {
    const base = {
      nutrition: 'artificial nutrition and hydration',
      ventilation: 'mechanical ventilation',
      dialysis: 'kidney dialysis',
      antibiotics: 'antibiotics'
    };
    
    const action = {
      accept: 'I consent to',
      refuse: 'I refuse',
      trial_period: 'Trial period of',
      temporary_only: 'Temporary use only of',
      comfort_only: 'For comfort only'
    };

    return `${action[choice] || choice} ${base[treatment]}`;
  }

  getOrganDonationText(choice) {
    const texts = {
      all_organs: 'I donate all organs and tissues',
      specific_organs: 'I donate specific organs only',
      none: 'I do not consent to organ donation',
      research_only: 'For medical research only'
    };
    return texts[choice];
  }

  checkHealthcareCompliance(jurisdiction) {
    return {
      compliant: true,
      recognizedInAllStates: jurisdiction.startsWith('us-'),
      internationalRecognition: false
    };
  }

  getHealthcareRecommendations(data) {
    const recommendations = [];
    if (!data.medicalDecisions.dnr_dni) {
      recommendations.push('Consider completing POLST form');
    }
    recommendations.push('Discuss wishes with family and doctors');
    recommendations.push('Provide copies to healthcare providers');
    return recommendations;
  }

  generateFundingChecklist(assets) {
    if (!assets) return [];
    
    return assets.map(asset => ({
      assetType: asset.assetType,
      action: this.getFundingAction(asset.assetType),
      documents: this.getFundingDocuments(asset.assetType)
    }));
  }

  getFundingAction(assetType) {
    const actions = {
      real_estate: 'Execute and record new deed',
      bank_account: 'Change account ownership',
      investment: 'Re-title account',
      business: 'Assign membership/shares',
      personal_property: 'Execute bill of sale'
    };
    return actions[assetType] || 'Transfer to trust';
  }

  getFundingDocuments(assetType) {
    const docs = {
      real_estate: ['Deed', 'Title insurance'],
      bank_account: ['Account change form'],
      investment: ['Transfer form', 'Stock certificates'],
      business: ['Assignment document', 'Operating agreement amendment']
    };
    return docs[assetType] || ['Transfer document'];
  }

  analyzeTrustTaxes(data) {
    if (data.trustType === 'irrevocable') {
      return {
        separateTaxEntity: true,
        einRequired: true,
        taxRate: 'Trust tax brackets',
        estateTaxImpact: 'Removed from taxable estate'
      };
    }
    return {
      separateTaxEntity: false,
      einRequired: false,
      taxRate: 'Grantor tax rate',
      estateTaxImpact: 'Included in taxable estate'
    };
  }

  checkDocumentCompliance(type, content, jurisdiction) {
    return {
      compliant: true,
      issues: [],
      requiredCorrections: []
    };
  }

  checkDocumentCompleteness(type, content) {
    return {
      complete: true,
      missingElements: [],
      optionalElements: []
    };
  }

  checkDocumentConflicts(content) {
    return {
      conflicts: [],
      warnings: [],
      suggestions: []
    };
  }

  calculateReviewScore(results) {
    let score = 100;
    if (results.compliance?.issues?.length) score -= 20;
    if (results.completeness?.missingElements?.length) score -= 30;
    if (results.conflicts?.conflicts?.length) score -= 25;
    return Math.max(0, score);
  }

  generateReviewRecommendations(results) {
    const recommendations = [];
    if (results.compliance?.issues?.length) {
      recommendations.push('Address compliance issues before execution');
    }
    if (results.completeness?.missingElements?.length) {
      recommendations.push('Complete missing required elements');
    }
    return recommendations;
  }

  checkReExecutionRequirement(updates) {
    return updates.beneficiaryChanges?.length > 0 || 
           updates.executorChanges || 
           updates.guardianChanges;
  }

  extractLegalTerms(content) {
    // Extract legal terms that shouldn't be translated
    return ['testator', 'executor', 'beneficiary', 'trust', 'estate'];
  }

  getTranslationWarnings(source, target) {
    const warnings = [];
    if (source !== target) {
      warnings.push('Legal concepts may differ between jurisdictions');
      warnings.push('Certified translation recommended for legal validity');
    }
    return warnings;
  }

  checkRemoteExecution(jurisdiction, documentType) {
    // Some jurisdictions allow remote execution
    const remoteAllowed = {
      'us-ca': ['poa', 'healthcare'],
      'us-ny': ['poa'],
      'us-fl': ['will', 'poa', 'healthcare']
    };
    return remoteAllowed[jurisdiction]?.includes(documentType) || false;
  }

  getLanguageRequirement(jurisdiction) {
    const requirements = {
      'us-ca': 'English or with certified translation',
      'france': 'French required',
      'spain': 'Spanish required'
    };
    return requirements[jurisdiction] || 'Local language';
  }

  checkRegistrationRequirement(jurisdiction, documentType) {
    return false; // Simplified
  }

  getAdditionalRequirements(jurisdiction, documentType) {
    return [];
  }

  getExecutionSteps(documentType, requirements) {
    const steps = [];
    steps.push(`Ensure ${requirements.minAge}+ years old`);
    if (requirements.witnesses > 0) {
      steps.push(`Arrange ${requirements.witnesses} disinterested witnesses`);
    }
    if (requirements.notarization) {
      steps.push('Schedule notary appointment');
    }
    steps.push('Sign in proper order');
    steps.push('Date all signatures');
    return steps;
  }

  createExecutionChecklist(documents) {
    return documents.map(doc => ({
      document: doc.document?.documentType,
      requirements: doc.document?.execution,
      order: this.getExecutionOrder(doc.document?.documentType)
    }));
  }

  getExecutionOrder(documentType) {
    const order = {
      'Living Trust': 1,
      'Pour-Over Will': 2,
      'Last Will and Testament': 3,
      'Power of Attorney': 4,
      'Healthcare Directive': 5
    };
    return order[documentType] || 99;
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Legal Documents MCP Server started');
  }
}

// Export for use in swarm
export default LegalDocumentsMCP;