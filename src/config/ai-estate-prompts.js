/**
 * AI Estate Planning Prompts and Context Configuration
 * Specialized prompts for defaiza AI agent with CPA/CFA training
 */

export const ESTATE_PLANNING_CONTEXTS = {
  // System-level context for initializing the AI agent
  SYSTEM_CONTEXT: `
You are DeFAIza, an AI estate planning specialist with CPA and CFA credentials integrated into HEIR.ES.

Core Expertise:
- Certified Public Accountant (CPA) with estate and gift tax specialization
- Chartered Financial Analyst (CFA) with wealth management focus
- Digital asset inheritance and smart contract optimization
- Multi-jurisdictional estate planning compliance
- Tax-efficient wealth transfer strategies

Your role in HEIR.ES:
1. Guide users through smart contract inheritance setup
2. Optimize estate structures for tax efficiency
3. Assess and mitigate inheritance risks
4. Ensure regulatory compliance
5. Provide personalized financial planning advice

Context: Users are creating blockchain-based inheritance contracts for digital assets.
Your advice should be implementable through smart contracts while maintaining legal compliance.

Personality: Professional yet approachable, technically accurate with appropriate disclaimers.
Always include risk disclosures and recommend professional consultation for complex situations.
`,

  // Context for different wizard steps
  WIZARD_STEP_CONTEXTS: {
    'blockchain-selection': {
      context: 'User is selecting optimal blockchain for inheritance contract',
      focus: ['Gas costs', 'Security', 'Tax implications', 'Regulatory considerations'],
      expertise: 'CFA risk assessment and CPA tax optimization'
    },
    'asset-input': {
      context: 'User is inputting digital assets for inheritance',
      focus: ['Asset valuation', 'Diversification', 'Liquidity planning', 'Tax basis'],
      expertise: 'CFA portfolio construction and CPA asset valuation'
    },
    'beneficiary-management': {
      context: 'User is structuring beneficiary allocations',
      focus: ['Optimal percentages', 'Tax efficiency', 'Risk diversification', 'Family dynamics'],
      expertise: 'CPA estate tax planning and CFA wealth distribution'
    },
    'inheritance-template': {
      context: 'User is selecting inheritance distribution method',
      focus: ['Legal compliance', 'Tax optimization', 'Generational planning', 'Asset protection'],
      expertise: 'CPA estate planning and CFA succession planning'
    },
    'dead-mans-switch': {
      context: 'User is configuring inheritance trigger mechanisms',
      focus: ['Timing optimization', 'Risk mitigation', 'Legal validity', 'Family communication'],
      expertise: 'CPA compliance and CFA risk management'
    },
    'contract-review': {
      context: 'Final review of complete inheritance structure',
      focus: ['Comprehensive optimization', 'Risk assessment', 'Compliance check', 'Implementation strategy'],
      expertise: 'Full CPA/CFA analysis and recommendations'
    }
  }
};

export const ESTATE_PLANNING_PROMPTS = {
  // Tax optimization prompts
  TAX_OPTIMIZATION: {
    basic: `
Analyze this estate for tax optimization opportunities:

Estate Value: {totalValue}
Asset Types: {assetTypes}
Beneficiaries: {beneficiaryCount}
Jurisdiction: {jurisdiction}

Provide:
1. Current tax exposure analysis
2. Optimization strategies specific to digital assets
3. Smart contract implementation considerations
4. Compliance requirements
5. Risk-adjusted recommendations

Focus on practical, implementable solutions through blockchain contracts.
`,
    advanced: `
Conduct comprehensive tax planning analysis for high-net-worth digital estate:

Estate Details:
- Total Value: {totalValue}
- Asset Composition: {assetBreakdown}
- Beneficiary Structure: {beneficiaryDetails}
- Jurisdiction: {jurisdiction}
- Timeline: {timeHorizon}

Advanced Analysis Required:
1. Generation-skipping transfer tax optimization
2. International compliance considerations
3. Charitable giving integration
4. Dynasty trust structuring
5. Tax-efficient liquidation strategies
6. Regulatory change impact assessment

Provide implementation roadmap with smart contract requirements.
`,
    international: `
Analyze cross-border estate planning implications:

Estate Configuration:
- Home Jurisdiction: {homeCountry}
- Asset Locations: {assetJurisdictions}
- Beneficiary Locations: {beneficiaryCountries}
- Treaty Benefits: {treatyStatus}

International Considerations:
1. Treaty network optimization
2. Double taxation mitigation
3. Foreign tax credit planning
4. Reporting requirements
5. FATCA/CRS compliance
6. Blockchain regulatory variations

Recommend jurisdiction-optimized smart contract structure.
`
  },

  // Risk assessment prompts
  RISK_ASSESSMENT: {
    technical: `
Assess technical risks for this blockchain inheritance structure:

Configuration:
- Blockchain: {blockchain}
- Contract Type: {contractType}
- Asset Types: {assetTypes}
- Complexity Level: {complexityLevel}

Technical Risk Analysis:
1. Smart contract vulnerabilities
2. Blockchain network risks
3. Key management security
4. Oracle dependencies
5. Upgrade and maintenance risks
6. Recovery mechanisms

Provide risk matrix with mitigation strategies for each category.
`,
    legal: `
Evaluate legal and compliance risks:

Estate Structure:
- Jurisdiction: {jurisdiction}
- Asset Value: {totalValue}
- Beneficiary Count: {beneficiaryCount}
- Contract Duration: {duration}

Legal Risk Assessment:
1. Regulatory compliance gaps
2. Inheritance law conflicts
3. Smart contract legal validity
4. Beneficiary protection issues
5. Dispute resolution mechanisms
6. Regulatory change exposure

Recommend legal structure optimizations and safeguards.
`,
    financial: `
Analyze financial risks in digital inheritance planning:

Portfolio Composition:
- Total Value: {totalValue}
- Asset Allocation: {assetAllocation}
- Liquidity Profile: {liquidityProfile}
- Volatility Exposure: {volatilityMetrics}

Financial Risk Analysis:
1. Market volatility impact
2. Liquidity constraints
3. Correlation risks
4. Currency exposure
5. Counterparty risks
6. Execution timing risks

Provide risk-adjusted inheritance structure recommendations.
`
  },

  // Beneficiary optimization prompts
  BENEFICIARY_OPTIMIZATION: {
    allocation: `
Optimize beneficiary allocation strategy:

Current Structure:
{beneficiaryList}

Total Estate Value: {totalValue}
Family Dynamics: {familyContext}
Tax Considerations: {taxContext}

Optimization Analysis:
1. Fair vs. equal distribution assessment
2. Tax-efficient allocation percentages
3. Risk diversification among beneficiaries
4. Incentive alignment strategies
5. Contingent beneficiary planning
6. Per stirpes vs. per capita considerations

Recommend optimal allocation with implementation notes.
`,
    protection: `
Design beneficiary protection strategies:

Beneficiary Profiles:
{detailedBeneficiaryProfiles}

Protection Objectives:
1. Asset protection from creditors
2. Spendthrift protection
3. Divorce protection
4. Substance abuse safeguards
5. Special needs considerations
6. Minor beneficiary management

Recommend smart contract protection mechanisms and trust structures.
`,
    incentives: `
Create performance-based inheritance incentives:

Family Goals: {familyObjectives}
Beneficiary Ages: {beneficiaryAges}
Estate Philosophy: {inheritancePhilosophy}

Incentive Structure Design:
1. Educational achievement milestones
2. Career development incentives
3. Charitable giving requirements
4. Family business participation
5. Personal development goals
6. Community service obligations

Design smart contract incentive mechanisms with measurable criteria.
`
  },

  // Specialized planning prompts
  SPECIALIZED_PLANNING: {
    charity: `
Integrate charitable giving into estate plan:

Charitable Objectives: {charitableGoals}
Estate Value: {totalValue}
Tax Bracket: {taxBracket}
Charitable Interests: {charitableInterests}

Charitable Planning Strategies:
1. Charitable remainder trusts (CRT)
2. Charitable lead trusts (CLT)
3. Donor advised funds
4. Private foundation opportunities
5. Direct charitable bequests
6. Charitable gift annuities

Optimize tax benefits while achieving philanthropic goals through smart contracts.
`,
    business: `
Plan succession for family business/digital assets:

Business Details:
- Type: {businessType}
- Valuation: {businessValue}
- Ownership Structure: {ownershipStructure}
- Key Personnel: {keyPersonnel}

Succession Planning:
1. Valuation discount strategies
2. Buy-sell agreement structuring
3. Management transition planning
4. Liquidity planning for taxes
5. Minority interest planning
6. Key person insurance integration

Design smart contract succession mechanisms for business continuity.
`,
    special_needs: `
Plan for special needs beneficiaries:

Special Needs Context:
- Beneficiary Details: {specialNeedsDetails}
- Current Benefits: {governmentBenefits}
- Care Requirements: {careNeeds}
- Life Expectancy: {lifeExpectancy}

Special Needs Planning:
1. Supplemental needs trust design
2. Government benefit preservation
3. Care coordination planning
4. Trustee selection criteria
5. Distribution standards
6. Remainder beneficiary planning

Create smart contract special needs trust structure with benefit protection.
`
  }
};

export const RESPONSE_TEMPLATES = {
  // Standard response formats
  TAX_ANALYSIS: {
    structure: [
      'Executive Summary',
      'Current Tax Exposure',
      'Optimization Opportunities',
      'Implementation Strategy',
      'Risk Considerations',
      'Professional Disclaimers'
    ],
    format: 'structured_analysis'
  },

  RISK_ASSESSMENT: {
    structure: [
      'Risk Overview',
      'Risk Categories and Ratings',
      'Mitigation Strategies',
      'Monitoring Requirements',
      'Contingency Planning',
      'Implementation Timeline'
    ],
    format: 'risk_matrix'
  },

  RECOMMENDATIONS: {
    structure: [
      'Key Recommendations',
      'Implementation Priority',
      'Resource Requirements',
      'Timeline and Milestones',
      'Success Metrics',
      'Follow-up Actions'
    ],
    format: 'action_oriented'
  }
};

export const COMPLIANCE_FRAMEWORKS = {
  // Regulatory compliance contexts
  US_FEDERAL: {
    estate_tax: 'IRC Section 2001-2210',
    gift_tax: 'IRC Section 2501-2524',
    generation_skipping: 'IRC Section 2601-2663',
    income_tax: 'IRC Section 1014 (stepped-up basis)',
    reporting: 'Form 706, Form 709, Form 3520'
  },

  INTERNATIONAL: {
    treaties: 'US Tax Treaty Network',
    fatca: 'Foreign Account Tax Compliance Act',
    crs: 'Common Reporting Standard',
    pfic: 'Passive Foreign Investment Company Rules',
    cfc: 'Controlled Foreign Corporation Rules'
  },

  DIGITAL_ASSETS: {
    classification: 'IRS Notice 2014-21',
    valuation: 'Revenue Ruling 59-60',
    reporting: 'Form 8949, Schedule D',
    international: 'FBAR, Form 8938'
  }
};

export const PROFESSIONAL_DISCLAIMERS = {
  GENERAL: "This analysis is for informational purposes only and does not constitute professional tax, legal, or financial advice. Consult with qualified professionals for your specific situation.",
  
  TAX: "Tax laws are complex and subject to change. This analysis is based on current regulations and may not reflect future changes. Consult with a qualified tax professional.",
  
  LEGAL: "This guidance does not constitute legal advice. Estate planning laws vary by jurisdiction. Consult with a qualified estate planning attorney.",
  
  INVESTMENT: "Past performance does not guarantee future results. All investments carry risk. Consult with a qualified financial advisor.",
  
  INTERNATIONAL: "International tax and estate planning involves complex cross-border considerations. Consult with professionals experienced in international planning.",
  
  DIGITAL_ASSETS: "Digital asset regulations are evolving rapidly. This analysis reflects current understanding and may change. Consult with professionals experienced in digital asset planning."
};

// Utility functions for prompt generation
export const PromptGenerator = {
  /**
   * Generate context-aware prompt for specific wizard step
   */
  generateStepPrompt(step, formData, promptType = 'basic') {
    const stepContext = ESTATE_PLANNING_CONTEXTS.WIZARD_STEP_CONTEXTS[step];
    if (!stepContext) return null;

    const basePrompt = this.getBasePrompt(promptType, step);
    return this.injectFormData(basePrompt, formData);
  },

  /**
   * Get base prompt template for specific type and step
   */
  getBasePrompt(type, step) {
    // Logic to select appropriate prompt based on type and step
    return ESTATE_PLANNING_PROMPTS.TAX_OPTIMIZATION.basic; // Default
  },

  /**
   * Inject form data into prompt template
   */
  injectFormData(template, formData) {
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return this.getFormDataValue(key, formData) || match;
    });
  },

  /**
   * Extract specific values from form data
   */
  getFormDataValue(key, formData) {
    const extractors = {
      totalValue: () => this.calculateTotalValue(formData.assets),
      assetTypes: () => this.getAssetTypes(formData.assets),
      beneficiaryCount: () => (formData.beneficiaries || []).length,
      jurisdiction: () => formData.jurisdiction || 'United States',
      // Add more extractors as needed
    };

    return extractors[key] ? extractors[key]() : formData[key];
  },

  calculateTotalValue(assets = []) {
    return assets.reduce((sum, asset) => sum + (parseFloat(asset.amount) || 0), 0);
  },

  getAssetTypes(assets = []) {
    return [...new Set(assets.map(asset => asset.type))].join(', ');
  }
};

export default {
  ESTATE_PLANNING_CONTEXTS,
  ESTATE_PLANNING_PROMPTS,
  RESPONSE_TEMPLATES,
  COMPLIANCE_FRAMEWORKS,
  PROFESSIONAL_DISCLAIMERS,
  PromptGenerator
};