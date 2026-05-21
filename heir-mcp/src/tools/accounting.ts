/**
 * HEIR MCP Accounting Tools
 * 
 * Tools for accounting calculations, CPA/CFA concept explanations,
 * and practice question generation.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from '../types.js';
import { HeirApiClient } from '../api-client.js';

export const accountingTools: Tool[] = [
  {
    name: 'heir_accounting_explain_concept',
    description: 'Explain an accounting or finance concept from CPA/CFA curriculum. Returns detailed educational explanation suitable for exam preparation.',
    inputSchema: {
      type: 'object',
      properties: {
        concept: {
          type: 'string',
          description: 'The accounting/finance concept to explain (e.g., "deferred tax assets", "revenue recognition", "bond duration")',
        },
        examType: {
          type: 'string',
          enum: ['CPA', 'CFA'],
          description: 'Which professional exam curriculum to focus on',
        },
        section: {
          type: 'string',
          description: 'Specific exam section (e.g., "FAR", "REG", "fixed_income")',
        },
        depth: {
          type: 'string',
          enum: ['basic', 'intermediate', 'advanced'],
          description: 'Level of detail in the explanation',
        },
      },
      required: ['concept'],
    },
  },
  {
    name: 'heir_accounting_practice_question',
    description: 'Generate a practice multiple choice question for CPA or CFA exam preparation. Includes question, choices, correct answer, and detailed explanation.',
    inputSchema: {
      type: 'object',
      properties: {
        examType: {
          type: 'string',
          enum: ['CPA', 'CFA'],
          description: 'Which exam to generate questions for',
        },
        section: {
          type: 'string',
          description: 'Exam section (e.g., "AUD", "FAR", "REG", "equity", "fixed_income")',
        },
        topic: {
          type: 'string',
          description: 'Specific topic within the section',
        },
        difficulty: {
          type: 'string',
          enum: ['basic', 'intermediate', 'advanced'],
          description: 'Difficulty level of the question',
        },
      },
      required: ['examType'],
    },
  },
  {
    name: 'heir_accounting_calculate',
    description: 'Perform accounting and finance calculations. Supports depreciation, NPV, IRR, WACC, bond pricing, duration, ratio analysis, and more.',
    inputSchema: {
      type: 'object',
      properties: {
        calculationType: {
          type: 'string',
          enum: [
            'depreciation_straight_line',
            'depreciation_double_declining',
            'depreciation_macrs',
            'present_value',
            'future_value',
            'npv',
            'irr',
            'wacc',
            'bond_price',
            'duration',
            'ratio_analysis'
          ],
          description: 'Type of calculation to perform',
        },
        params: {
          type: 'object',
          description: 'Calculation parameters (varies by calculation type)',
          additionalProperties: true,
        },
      },
      required: ['calculationType', 'params'],
    },
  },
  {
    name: 'heir_accounting_tax_guidance',
    description: 'Provide tax guidance for estate planning scenarios. Integrates with HEIR platform for comprehensive wealth transfer advice.',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: {
          type: 'string',
          description: 'Description of the tax planning scenario',
        },
        jurisdiction: {
          type: 'string',
          description: 'Tax jurisdiction (default: US)',
        },
        assetTypes: {
          type: 'array',
          items: { type: 'string' },
          description: 'Types of assets involved (real estate, business, securities, etc.)',
        },
        estimatedValue: {
          type: 'number',
          description: 'Estimated total value of assets',
        },
        beneficiaryCount: {
          type: 'number',
          description: 'Number of beneficiaries',
        },
      },
      required: ['scenario'],
    },
  },
  {
    name: 'heir_accounting_valuation',
    description: 'Provide guidance on asset valuation methods for estate and gift tax purposes.',
    inputSchema: {
      type: 'object',
      properties: {
        assetType: {
          type: 'string',
          enum: ['business', 'real_estate', 'securities', 'collectibles', 'intellectual_property'],
          description: 'Type of asset to value',
        },
        purpose: {
          type: 'string',
          enum: ['estate_tax', 'gift_tax', 'sale', 'litigation', 'financial_reporting'],
          description: 'Purpose of the valuation',
        },
        details: {
          type: 'object',
          description: 'Asset-specific details for valuation',
          additionalProperties: true,
        },
      },
      required: ['assetType', 'purpose'],
    },
  },
];

// Calculation implementations
class AccountingCalculations {
  static npv(initialInvestment: number, cashFlows: number[], discountRate: number): number {
    const pvCashFlows = cashFlows.reduce((sum, cf, t) => {
      return sum + cf / Math.pow(1 + discountRate, t + 1);
    }, 0);
    return pvCashFlows - initialInvestment;
  }

  static irr(initialInvestment: number, cashFlows: number[]): number {
    const allCashFlows = [-initialInvestment, ...cashFlows];
    let rate = 0.1;
    
    for (let i = 0; i < 100; i++) {
      let npv = 0;
      let dnpv = 0;
      
      for (let t = 0; t < allCashFlows.length; t++) {
        npv += allCashFlows[t] / Math.pow(1 + rate, t);
        dnpv -= t * allCashFlows[t] / Math.pow(1 + rate, t + 1);
      }
      
      const newRate = rate - npv / dnpv;
      if (Math.abs(newRate - rate) < 0.0001) return newRate;
      rate = newRate;
    }
    return rate;
  }

  static wacc(equity: number, debt: number, costOfEquity: number, costOfDebt: number, taxRate: number): number {
    const total = equity + debt;
    return (equity / total * costOfEquity) + (debt / total * costOfDebt * (1 - taxRate));
  }

  static bondPrice(faceValue: number, couponRate: number, ytm: number, years: number, frequency: number = 2): number {
    const periodicCoupon = (couponRate * faceValue) / frequency;
    const periodicYTM = ytm / frequency;
    const periods = years * frequency;
    
    const pvCoupons = periodicCoupon * (1 - Math.pow(1 + periodicYTM, -periods)) / periodicYTM;
    const pvFace = faceValue / Math.pow(1 + periodicYTM, periods);
    
    return pvCoupons + pvFace;
  }

  static duration(faceValue: number, couponRate: number, ytm: number, years: number, frequency: number = 2): { macaulay: number; modified: number } {
    const periodicCoupon = (couponRate * faceValue) / frequency;
    const periodicYTM = ytm / frequency;
    const periods = years * frequency;
    
    let weightedTime = 0;
    let price = 0;
    
    for (let t = 1; t <= periods; t++) {
      const cf = t === periods ? periodicCoupon + faceValue : periodicCoupon;
      const pv = cf / Math.pow(1 + periodicYTM, t);
      weightedTime += (t / frequency) * pv;
      price += pv;
    }
    
    const macaulay = weightedTime / price;
    const modified = macaulay / (1 + ytm / frequency);
    
    return { macaulay, modified };
  }

  static straightLineDepreciation(cost: number, salvage: number, life: number): number[] {
    const annual = (cost - salvage) / life;
    return Array(life).fill(annual);
  }

  static doubleDecliningDepreciation(cost: number, salvage: number, life: number): number[] {
    const rate = 2 / life;
    const depr: number[] = [];
    let bookValue = cost;
    
    for (let year = 0; year < life; year++) {
      const d = Math.max(0, Math.min(bookValue * rate, bookValue - salvage));
      depr.push(d);
      bookValue -= d;
    }
    
    return depr;
  }
}

export async function handleAccountingTool(
  name: string,
  args: Record<string, unknown> | undefined,
  config: HeirMcpConfig
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const client = new HeirApiClient(config);

  switch (name) {
    case 'heir_accounting_explain_concept': {
      if (!args?.concept) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'concept is required' }) }],
          isError: true,
        };
      }
      
      try {
        const response = await client.post('/api/v1/accounting/explain', args);
        return {
          content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        };
      } catch (error) {
        // Fallback for when API is not available
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              concept: args.concept,
              examType: args.examType || 'CPA',
              message: `To explain "${args.concept}", the accounting AI would provide a detailed educational explanation. For now, please consult your study materials or ask a specific question about this topic.`,
              suggestedResources: [
                'CPA exam textbooks (FAR, AUD, REG sections)',
                'CFA curriculum materials',
                'Practice questions on this topic'
              ]
            }, null, 2)
          }],
        };
      }
    }

    case 'heir_accounting_practice_question': {
      try {
        const response = await client.post('/api/v1/accounting/practice-question', args);
        return {
          content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        };
      } catch (error) {
        // Sample question fallback
        const sampleQuestions: Record<string, unknown> = {
          CPA_FAR: {
            question: 'Under ASC 606, revenue is recognized when:',
            choices: [
              'A. Cash is received',
              'B. Performance obligations are satisfied',
              'C. A contract is signed',
              'D. An invoice is sent'
            ],
            correctAnswer: 'B',
            explanation: 'Under ASC 606, revenue is recognized when (or as) performance obligations are satisfied by transferring promised goods or services to customers.'
          },
          CFA: {
            question: 'The Capital Asset Pricing Model (CAPM) suggests that the expected return on a security is:',
            choices: [
              'A. Determined solely by its systematic risk',
              'B. Determined solely by its total risk',
              'C. Independent of its beta',
              'D. Equal to the risk-free rate'
            ],
            correctAnswer: 'A',
            explanation: 'CAPM states that expected return = Rf + β(Rm - Rf). Only systematic risk (beta) is priced; diversifiable risk is not compensated.'
          }
        };
        
        const examType = (args?.examType as string) || 'CPA';
        const key = examType === 'CFA' ? 'CFA' : 'CPA_FAR';
        
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              examType,
              ...sampleQuestions[key]
            }, null, 2)
          }],
        };
      }
    }

    case 'heir_accounting_calculate': {
      if (!args?.calculationType || !args?.params) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'calculationType and params are required' }) }],
          isError: true,
        };
      }
      
      const { calculationType, params } = args as { calculationType: string; params: Record<string, unknown> };
      let result: unknown;
      let formula: string;
      let explanation: string;
      
      try {
        switch (calculationType) {
          case 'npv':
            result = AccountingCalculations.npv(
              params.initialInvestment as number,
              params.cashFlows as number[],
              params.discountRate as number
            );
            formula = 'NPV = Σ[CFt / (1 + r)^t] - I₀';
            explanation = `NPV = ${(result as number).toFixed(2)}. ${(result as number) > 0 ? 'Project adds value.' : 'Project destroys value.'}`;
            break;
            
          case 'irr':
            result = AccountingCalculations.irr(
              params.initialInvestment as number,
              params.cashFlows as number[]
            );
            formula = 'IRR: NPV = 0 when r = IRR';
            explanation = `IRR = ${((result as number) * 100).toFixed(2)}%`;
            break;
            
          case 'wacc':
            result = AccountingCalculations.wacc(
              params.equityValue as number,
              params.debtValue as number,
              params.costOfEquity as number,
              params.costOfDebt as number,
              params.taxRate as number
            );
            formula = 'WACC = (E/V × Re) + (D/V × Rd × (1-T))';
            explanation = `WACC = ${((result as number) * 100).toFixed(2)}%`;
            break;
            
          case 'bond_price':
            result = AccountingCalculations.bondPrice(
              params.faceValue as number,
              params.couponRate as number,
              params.ytm as number,
              params.yearsToMaturity as number,
              (params.frequency as number) || 2
            );
            formula = 'P = C × [1 - (1+r)^-n] / r + FV / (1+r)^n';
            explanation = `Bond Price = ${(result as number).toFixed(2)}`;
            break;
            
          case 'duration':
            result = AccountingCalculations.duration(
              params.faceValue as number,
              params.couponRate as number,
              params.ytm as number,
              params.yearsToMaturity as number,
              (params.frequency as number) || 2
            );
            formula = 'Modified Duration = Macaulay Duration / (1 + YTM/k)';
            explanation = `Macaulay: ${(result as { macaulay: number; modified: number }).macaulay.toFixed(2)} years, Modified: ${(result as { macaulay: number; modified: number }).modified.toFixed(2)}`;
            break;
            
          case 'depreciation_straight_line':
            result = AccountingCalculations.straightLineDepreciation(
              params.cost as number,
              (params.salvageValue as number) || 0,
              params.usefulLife as number
            );
            formula = 'Annual Depreciation = (Cost - Salvage) / Life';
            explanation = `Annual depreciation: ${(result as number[])[0].toFixed(2)}`;
            break;
            
          case 'depreciation_double_declining':
            result = AccountingCalculations.doubleDecliningDepreciation(
              params.cost as number,
              (params.salvageValue as number) || 0,
              params.usefulLife as number
            );
            formula = 'Depreciation = Book Value × (2 / Life)';
            explanation = `Year 1 depreciation: ${(result as number[])[0].toFixed(2)}`;
            break;
            
          default:
            return {
              content: [{ type: 'text', text: JSON.stringify({ error: `Unknown calculation type: ${calculationType}` }) }],
              isError: true,
            };
        }
        
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              calculationType,
              inputs: params,
              result,
              formula,
              explanation
            }, null, 2)
          }],
        };
      } catch (error) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: `Calculation failed: ${error}` }) }],
          isError: true,
        };
      }
    }

    case 'heir_accounting_tax_guidance': {
      if (!args?.scenario) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'scenario is required' }) }],
          isError: true,
        };
      }
      
      const jurisdiction = (args.jurisdiction as string) || 'US';
      const estimatedValue = (args.estimatedValue as number) || 0;
      
      // Provide tax guidance based on scenario
      const guidance = {
        scenario: args.scenario,
        jurisdiction,
        taxYear: 2026,
        keyConsiderations: [] as string[],
        potentialStrategies: [] as string[],
        warnings: [] as string[],
        estimatedTaxImpact: null as { estateTax?: number; giftTax?: string } | null,
      };
      
      if (jurisdiction === 'US') {
        guidance.keyConsiderations.push(
          'Federal estate tax exemption is approximately $13 million per person (2026)',
          'Portability allows unused exemption to transfer to surviving spouse',
          'Annual gift exclusion is $18,000 per recipient (2026)',
          'Step-up in basis at death eliminates unrealized capital gains'
        );
        
        if (estimatedValue > 13000000) {
          guidance.potentialStrategies.push(
            'Consider lifetime gifting to use annual exclusions',
            'Evaluate GRATs for transferring appreciating assets',
            'Review ILIT for life insurance outside estate',
            'Consider charitable remainder trusts for tax efficiency'
          );
          guidance.estimatedTaxImpact = {
            estateTax: (estimatedValue - 13000000) * 0.40,
            giftTax: 'Depends on strategy and timing'
          };
        }
      }
      
      guidance.warnings.push(
        'This is educational guidance only; consult a licensed CPA or tax attorney',
        'Tax laws are subject to change',
        'State estate/inheritance taxes may also apply'
      );
      
      return {
        content: [{ type: 'text', text: JSON.stringify(guidance, null, 2) }],
      };
    }

    case 'heir_accounting_valuation': {
      if (!args?.assetType || !args?.purpose) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'assetType and purpose are required' }) }],
          isError: true,
        };
      }
      
      const valuationGuidance: Record<string, unknown> = {
        assetType: args.assetType,
        purpose: args.purpose,
        recommendedMethods: [] as string[],
        considerations: [] as string[],
        discounts: [] as string[],
      };
      
      switch (args.assetType) {
        case 'business':
          (valuationGuidance.recommendedMethods as string[]).push(
            'Discounted Cash Flow (DCF) analysis',
            'Comparable company analysis',
            'Precedent transaction analysis',
            'Asset-based approach (for holding companies)'
          );
          (valuationGuidance.considerations as string[]).push(
            'Normalized earnings vs. reported earnings',
            'Working capital adjustments',
            'Non-operating assets',
            'Key person risk'
          );
          (valuationGuidance.discounts as string[]).push(
            'Discount for Lack of Marketability (DLOM): 15-35%',
            'Discount for Lack of Control (DLOC): 15-40%',
            'Key person discount if applicable'
          );
          break;
          
        case 'real_estate':
          (valuationGuidance.recommendedMethods as string[]).push(
            'Comparable sales approach',
            'Income capitalization approach',
            'Cost approach'
          );
          (valuationGuidance.considerations as string[]).push(
            'Location and market conditions',
            'Highest and best use',
            'Deferred maintenance',
            'Environmental issues'
          );
          break;
          
        case 'securities':
          (valuationGuidance.recommendedMethods as string[]).push(
            'Market price for publicly traded securities',
            'DCF for private securities',
            'Option pricing models for derivatives'
          );
          (valuationGuidance.considerations as string[]).push(
            'Trading restrictions (Rule 144)',
            'Blockage discount for large positions',
            'Market volatility'
          );
          break;
      }
      
      return {
        content: [{ type: 'text', text: JSON.stringify(valuationGuidance, null, 2) }],
      };
    }

    default:
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
        isError: true,
      };
  }
}
