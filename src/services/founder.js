// Founder Estate Planning Service
// Provides calculations, recommendations, and document generation for founder estate planning
import { API } from '../config';

export const FounderService = {
  // Generate smart contracts for selected trust strategies
  async generateTrustContracts(formData, selectedStrategies) {
    try {
      const contracts = [];
      
      for (const strategy of selectedStrategies) {
        const response = await fetch(`${API.URL}/api/generate-trust`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            formData,
            trustType: strategy,
            network: formData.blockchain || 'ethereum'
          }),
        });
        
        if (!response.ok) {
          throw new Error(`Failed to generate ${strategy} contract`);
        }
        
        const result = await response.json();
        contracts.push({
          type: strategy,
          code: result.contractCode,
          deploymentCost: result.estimatedGas,
          abi: result.abi,
          bytecode: result.bytecode
        });
      }
      
      return contracts;
    } catch (error) {
      console.error('Error generating trust contracts:', error);
      throw error;
    }
  },

  // Deploy trust contract to blockchain
  async deployTrustContract(contractData, walletAddress, network) {
    try {
      const response = await fetch(`${API.URL}/api/deploy-trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contractData,
          deployerAddress: walletAddress,
          network
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to deploy trust contract');
      }
      
      const result = await response.json();
      return {
        contractAddress: result.contractAddress,
        transactionHash: result.transactionHash,
        blockNumber: result.blockNumber,
        gasUsed: result.gasUsed
      };
    } catch (error) {
      console.error('Error deploying trust contract:', error);
      throw error;
    }
  },

  // Monitor trust contract status
  async monitorTrustContract(contractAddress, network) {
    try {
      const response = await fetch(`${API.URL}/api/trust-status/${contractAddress}?network=${network}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch trust status');
      }
      
      const status = await response.json();
      return {
        vestingProgress: status.vestingProgress,
        qsbsStatus: status.qsbsStatus,
        distributions: status.distributions,
        loanStatus: status.loanStatus,
        beneficiaries: status.beneficiaries,
        totalValue: status.totalValue
      };
    } catch (error) {
      console.error('Error monitoring trust contract:', error);
      throw error;
    }
  },

  // Store deployed trust in vault
  async storeTrustInVault(contractAddress, trustData, pin) {
    try {
      const { VaultService } = await import('./vault');
      
      const trustRecord = {
        type: 'founder-trust',
        contractAddress,
        trustType: trustData.trustType,
        network: trustData.network,
        deploymentDate: new Date().toISOString(),
        founderName: trustData.founderName,
        companyName: trustData.companyName,
        estimatedSavings: trustData.estimatedSavings,
        metadata: {
          beneficiaries: trustData.beneficiaries,
          vestingSchedule: trustData.vestingSchedule,
          qsbsEligible: trustData.qsbsEligible
        }
      };
      
      await VaultService.storeContract(pin, trustRecord);
      return true;
    } catch (error) {
      console.error('Error storing trust in vault:', error);
      throw error;
    }
  },

  // Retrieve deployed trusts from vault
  async getDeployedTrusts(pin) {
    try {
      const { VaultService } = await import('./vault');
      
      const contracts = await VaultService.getContracts(pin);
      return contracts.filter(contract => contract.type === 'founder-trust');
    } catch (error) {
      console.error('Error retrieving trusts from vault:', error);
      throw error;
    }
  },
  // Calculate QSBS eligibility and benefits
  checkQSBSEligibility(formData) {
    const eligibility = {
      isEligible: true,
      reasons: [],
      benefits: {
        exemptionAmount: 0,
        potentialSavings: 0
      },
      requirements: [],
      timeline: {}
    };

    // Check C-Corp requirement
    if (formData.corporationType !== 'c-corp') {
      eligibility.isEligible = false;
      eligibility.reasons.push('Company must be a C-Corporation');
    }

    // Check incorporation date (must be after 1993)
    const incDate = new Date(formData.incorporationDate);
    if (incDate < new Date('1993-08-10')) {
      eligibility.isEligible = false;
      eligibility.reasons.push('Stock must be acquired after August 10, 1993');
    }

    // Check 5-year holding period
    if (formData.stockGrantDate) {
      const grantDate = new Date(formData.stockGrantDate);
      const fiveYearsFromGrant = new Date(grantDate);
      fiveYearsFromGrant.setFullYear(fiveYearsFromGrant.getFullYear() + 5);
      
      eligibility.timeline.holdingPeriodMet = fiveYearsFromGrant;
      eligibility.timeline.daysRemaining = Math.ceil((fiveYearsFromGrant - new Date()) / (1000 * 60 * 60 * 24));
      
      if (eligibility.timeline.daysRemaining > 0) {
        eligibility.requirements.push(`Must hold stock until ${fiveYearsFromGrant.toLocaleDateString()} (${eligibility.timeline.daysRemaining} days remaining)`);
      }
    }

    // Calculate benefits (2025 OBBBA increased from $10M to $15M)
    if (eligibility.isEligible) {
      const exemptionAmount = 15000000; // $15M per person
      const exitValue = parseFloat(formData.projectedExitValuation || formData.currentValuation || 0);
      const ownershipPercent = parseFloat(formData.equityPercentage || 0) / 100;
      const founderExitValue = exitValue * ownershipPercent;
      
      eligibility.benefits.exemptionAmount = Math.min(founderExitValue, exemptionAmount);
      eligibility.benefits.potentialSavings = eligibility.benefits.exemptionAmount * 0.238; // Federal capital gains + NIIT
      
      // Trust stacking opportunity
      if (formData.maritalStatus === 'married') {
        eligibility.benefits.stackingOpportunity = exemptionAmount * 2; // Spouse can also claim
        eligibility.recommendations = ['Consider QSBS trust stacking with spouse for up to $30M exemption'];
      }
    }

    // 83(b) election check
    if (formData.has83bElection === false && formData.stockGrantDate) {
      const grantDate = new Date(formData.stockGrantDate);
      const deadlineDate = new Date(grantDate);
      deadlineDate.setDate(deadlineDate.getDate() + 30);
      
      const daysUntilDeadline = Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24));
      
      if (daysUntilDeadline > 0) {
        eligibility.requirements.push(`⚠️ URGENT: File 83(b) election by ${deadlineDate.toLocaleDateString()} (${daysUntilDeadline} days remaining)`);
        eligibility.timeline.election83bDeadline = deadlineDate;
      } else {
        eligibility.reasons.push('83(b) election deadline missed - may impact QSBS holding period calculation');
      }
    }

    return eligibility;
  },

  // Calculate optimal trust strategies based on company stage and valuation
  recommendTrustStrategies(formData) {
    const strategies = [];
    const currentValuation = parseFloat(formData.currentValuation || 0);
    const projectedExit = parseFloat(formData.projectedExitValuation || currentValuation * 10);
    const ownershipPercent = parseFloat(formData.equityPercentage || 0) / 100;
    
    // Early-stage (Pre-Seed/Seed) - Best time for IGT
    if (['pre-seed', 'seed'].includes(formData.companyStage)) {
      strategies.push({
        type: 'IGT',
        name: 'Irrevocable Grantor Trust',
        priority: 'HIGH',
        timing: 'IMMEDIATE',
        description: 'Transfer founder equity at low valuation to remove future appreciation from estate',
        benefits: [
          'Remove future appreciation from taxable estate',
          'Grantor pays income tax, further reducing estate',
          'No gift tax if structured as sale',
          'Maintain control through managing member interests'
        ],
        estimatedSavings: (projectedExit * ownershipPercent - currentValuation * ownershipPercent) * 0.4,
        requirements: [
          'Form LLC to hold equity',
          'Get 409A valuation for discount',
          'Seed gift of 5-10% of trust value',
          'Promissory note for remaining value'
        ],
        cost: 12000,
        complexity: 'Medium',
        urgency: 'Critical window - valuations are low'
      });

      // Add GRAT for high-growth scenarios
      if (projectedExit > currentValuation * 20) {
        strategies.push({
          type: 'GRAT',
          name: 'Grantor Retained Annuity Trust',
          priority: 'HIGH',
          timing: '1-2 YEARS',
          description: 'Transfer appreciation above hurdle rate to heirs tax-free',
          benefits: [
            'Zero gift tax if structured properly',
            'Transfer excess growth tax-free',
            'Can create rolling GRATs',
            'Minimal downside risk'
          ],
          estimatedSavings: (projectedExit * ownershipPercent * 0.3) * 0.4, // Assume 30% transferred
          requirements: [
            'Low AFR environment is beneficial',
            'Need consistent valuation growth',
            '2-year minimum term'
          ],
          cost: 8000,
          complexity: 'Low',
          urgency: 'Optimal before major funding round'
        });
      }
    }

    // Mid-stage (Series A/B) - Still good opportunities
    if (['series-a', 'series-b'].includes(formData.companyStage)) {
      strategies.push({
        type: 'SLAT',
        name: 'Spousal Lifetime Access Trust',
        priority: formData.maritalStatus === 'married' ? 'HIGH' : 'N/A',
        timing: 'NEXT 6 MONTHS',
        description: 'Remove assets from estate while maintaining indirect access through spouse',
        benefits: [
          'Estate tax reduction',
          'Spouse can access trust income/principal',
          'Asset protection from creditors',
          'Generation-skipping benefits'
        ],
        estimatedSavings: Math.min(currentValuation * ownershipPercent, 13990000) * 0.4,
        requirements: [
          'Must be married',
          'Trust must be irrevocable',
          'Consider reciprocal trust doctrine'
        ],
        cost: 15000,
        complexity: 'Medium',
        urgency: 'Before next valuation increase'
      });

      // CRT for partial liquidity
      strategies.push({
        type: 'CRT',
        name: 'Charitable Remainder Trust',
        priority: 'MEDIUM',
        timing: '6-12 MONTHS',
        description: 'Defer capital gains, get income stream, and support charity',
        benefits: [
          'Immediate tax deduction',
          'Defer/spread capital gains',
          'Income stream for life',
          'Charitable legacy'
        ],
        estimatedSavings: currentValuation * ownershipPercent * 0.1 * 0.37, // 10% to CRT
        requirements: [
          'Partial charitable intent',
          'Need for income diversification',
          'Minimum $100k contribution'
        ],
        cost: 10000,
        complexity: 'Medium',
        urgency: 'Consider before liquidity event'
      });
    }

    // Late-stage (Growth/Pre-Exit)
    if (['growth', 'pre-exit'].includes(formData.companyStage)) {
      strategies.push({
        type: 'BDIT',
        name: 'Beneficiary Defective Inheritor\'s Trust',
        priority: 'HIGH',
        timing: 'IMMEDIATE',
        description: 'Retain control while removing assets from estate',
        benefits: [
          'You can be trustee and beneficiary',
          'Assets outside taxable estate',
          'Maintain control and access',
          'Creditor protection'
        ],
        estimatedSavings: currentValuation * ownershipPercent * 0.4,
        requirements: [
          'Third party creates trust',
          'Small seed gift required',
          'Sale of assets to trust',
          'Complex but powerful'
        ],
        cost: 25000,
        complexity: 'High',
        urgency: 'Last chance for major tax savings'
      });
    }

    // Always recommend these basics
    strategies.push({
      type: 'BASIC',
      name: 'Essential Estate Planning Documents',
      priority: 'CRITICAL',
      timing: 'IMMEDIATE',
      description: 'Fundamental documents every founder needs',
      benefits: [
        'Avoid probate',
        'Ensure business continuity',
        'Protect family',
        'Healthcare directives'
      ],
      estimatedSavings: 0, // Protective, not tax savings
      requirements: [
        'Revocable living trust',
        'Pour-over will',
        'Durable power of attorney',
        'Healthcare directives',
        'HIPAA authorization'
      ],
      cost: 5000,
      complexity: 'Low',
      urgency: 'Should already have these'
    });

    // Sort by priority and timing
    return strategies.sort((a, b) => {
      const priorityOrder = { 'CRITICAL': 0, 'HIGH': 1, 'MEDIUM': 2, 'LOW': 3, 'N/A': 4 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  },

  // Calculate timing windows and urgent actions
  calculateTimingWindows(formData) {
    const windows = [];
    const today = new Date();

    // 83(b) election window
    if (formData.stockGrantDate && !formData.has83bElection) {
      const grantDate = new Date(formData.stockGrantDate);
      const deadline = new Date(grantDate);
      deadline.setDate(deadline.getDate() + 30);
      
      if (deadline > today) {
        windows.push({
          type: '83B_ELECTION',
          urgency: 'CRITICAL',
          deadline: deadline,
          daysRemaining: Math.ceil((deadline - today) / (1000 * 60 * 60 * 24)),
          action: 'File 83(b) election with IRS',
          consequence: 'Missing this deadline could cost millions in unnecessary taxes',
          cost: 500,
          documents: ['83(b) election form', 'Cover letter to IRS', 'Proof of mailing']
        });
      }
    }

    // Pre-funding round window
    if (formData.companyStage === 'seed' && !formData.hasRaisedFunding) {
      windows.push({
        type: 'PRE_FUNDING',
        urgency: 'HIGH',
        deadline: new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000), // 90 days estimate
        daysRemaining: 90,
        action: 'Implement trust strategies before Series A',
        consequence: 'Series A will increase valuation, making transfers more expensive',
        cost: 15000,
        documents: ['Trust agreements', 'LLC formation', 'Transfer documents']
      });
    }

    // QSBS holding period
    if (formData.qsbsEligible && formData.stockGrantDate) {
      const grantDate = new Date(formData.stockGrantDate);
      const qsbsDate = new Date(grantDate);
      qsbsDate.setFullYear(qsbsDate.getFullYear() + 5);
      
      if (qsbsDate > today) {
        windows.push({
          type: 'QSBS_HOLDING',
          urgency: 'MEDIUM',
          deadline: qsbsDate,
          daysRemaining: Math.ceil((qsbsDate - today) / (1000 * 60 * 60 * 24)),
          action: 'Maintain QSBS eligibility',
          consequence: 'Selling before 5 years loses $15M capital gains exclusion',
          cost: 0,
          documents: ['QSBS qualification memo', 'Holding period tracker']
        });
      }
    }

    // Down round opportunity
    if (formData.lastRoundValuation && formData.currentValuation) {
      if (parseFloat(formData.currentValuation) < parseFloat(formData.lastRoundValuation)) {
        windows.push({
          type: 'DOWN_ROUND',
          urgency: 'HIGH',
          deadline: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days estimate
          daysRemaining: 30,
          action: 'Transfer equity at reduced valuation',
          consequence: 'Valuations may recover, losing discount opportunity',
          cost: 10000,
          documents: ['Updated 409A valuation', 'Transfer agreements']
        });
      }
    }

    // Annual gift tax exclusion
    const yearEnd = new Date(today.getFullYear(), 11, 31);
    const daysToYearEnd = Math.ceil((yearEnd - today) / (1000 * 60 * 60 * 24));
    
    if (daysToYearEnd < 60) {
      windows.push({
        type: 'ANNUAL_GIFT',
        urgency: 'MEDIUM',
        deadline: yearEnd,
        daysRemaining: daysToYearEnd,
        action: 'Use $19,000 annual gift exclusion per person',
        consequence: 'Unused annual exclusions are lost forever',
        cost: 1000,
        documents: ['Gift tax returns', 'Transfer documentation']
      });
    }

    // Sort by urgency and days remaining
    return windows.sort((a, b) => {
      const urgencyOrder = { 'CRITICAL': 0, 'HIGH': 1, 'MEDIUM': 2, 'LOW': 3 };
      if (urgencyOrder[a.urgency] !== urgencyOrder[b.urgency]) {
        return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
      }
      return a.daysRemaining - b.daysRemaining;
    });
  },

  // Generate comprehensive estate plan
  async generateEstatePlan(formData) {
    const qsbsEligibility = this.checkQSBSEligibility(formData);
    const trustStrategies = this.recommendTrustStrategies(formData);
    const timingWindows = this.calculateTimingWindows(formData);

    // Calculate total potential tax savings
    const totalSavings = trustStrategies.reduce((sum, strategy) => sum + strategy.estimatedSavings, 0) +
                        (qsbsEligibility.isEligible ? qsbsEligibility.benefits.potentialSavings : 0);

    // Generate implementation timeline
    const timeline = this.generateImplementationTimeline(formData, trustStrategies, timingWindows);

    // Generate document checklist
    const documents = this.generateDocumentChecklist(formData, trustStrategies);

    return {
      recommendations: {
        qsbsStatus: qsbsEligibility,
        trustStrategies,
        timingWindows,
        totalEstimatedSavings: totalSavings,
        implementationCost: trustStrategies.reduce((sum, s) => sum + s.cost, 0),
        roi: totalSavings / trustStrategies.reduce((sum, s) => sum + s.cost, 1)
      },
      timeline,
      documents,
      nextSteps: this.generateNextSteps(formData, timingWindows, trustStrategies)
    };
  },

  // Generate implementation timeline
  generateImplementationTimeline(formData, strategies, windows) {
    const timeline = [];
    const today = new Date();

    // Add urgent windows first
    windows.filter(w => w.urgency === 'CRITICAL').forEach(window => {
      timeline.push({
        date: window.deadline,
        action: window.action,
        priority: 'CRITICAL',
        cost: window.cost,
        milestone: window.type
      });
    });

    // Add strategy implementations
    strategies.forEach(strategy => {
      let implementDate = new Date(today);
      
      switch (strategy.timing) {
        case 'IMMEDIATE':
          implementDate.setDate(implementDate.getDate() + 7);
          break;
        case 'NEXT 6 MONTHS':
          implementDate.setMonth(implementDate.getMonth() + 3);
          break;
        case '6-12 MONTHS':
          implementDate.setMonth(implementDate.getMonth() + 9);
          break;
        case '1-2 YEARS':
          implementDate.setFullYear(implementDate.getFullYear() + 1);
          break;
      }

      timeline.push({
        date: implementDate,
        action: `Implement ${strategy.name}`,
        priority: strategy.priority,
        cost: strategy.cost,
        milestone: strategy.type
      });
    });

    // Sort by date
    return timeline.sort((a, b) => a.date - b.date);
  },

  // Generate document checklist
  generateDocumentChecklist(formData, strategies) {
    const documents = [];

    // Basic documents everyone needs
    documents.push({
      category: 'Essential',
      items: [
        { name: 'Revocable Living Trust', required: true, status: 'pending' },
        { name: 'Pour-Over Will', required: true, status: 'pending' },
        { name: 'Financial Power of Attorney', required: true, status: 'pending' },
        { name: 'Healthcare Directive', required: true, status: 'pending' },
        { name: 'HIPAA Authorization', required: true, status: 'pending' }
      ]
    });

    // Company documents
    documents.push({
      category: 'Company',
      items: [
        { name: 'Stock Purchase Agreement', required: true, status: formData.stockGrantDate ? 'complete' : 'pending' },
        { name: '83(b) Election', required: true, status: formData.has83bElection ? 'complete' : 'pending' },
        { name: 'Stockholder Agreement', required: true, status: 'pending' },
        { name: 'Buy-Sell Agreement', required: false, status: 'pending' },
        { name: '409A Valuation', required: formData.has409A, status: formData.has409A ? 'complete' : 'pending' }
      ]
    });

    // Strategy-specific documents
    strategies.forEach(strategy => {
      if (strategy.type !== 'BASIC') {
        const strategyDocs = {
          category: strategy.name,
          items: []
        };

        switch (strategy.type) {
          case 'IGT':
            strategyDocs.items = [
              { name: 'Irrevocable Trust Agreement', required: true, status: 'pending' },
              { name: 'LLC Operating Agreement', required: true, status: 'pending' },
              { name: 'Promissory Note', required: true, status: 'pending' },
              { name: 'Assignment of Interest', required: true, status: 'pending' }
            ];
            break;
          case 'GRAT':
            strategyDocs.items = [
              { name: 'GRAT Agreement', required: true, status: 'pending' },
              { name: 'Annuity Payment Schedule', required: true, status: 'pending' },
              { name: 'Valuation Report', required: true, status: 'pending' }
            ];
            break;
          case 'SLAT':
            strategyDocs.items = [
              { name: 'SLAT Agreement', required: true, status: 'pending' },
              { name: 'Spousal Consent', required: true, status: 'pending' },
              { name: 'Gift Tax Return (709)', required: true, status: 'pending' }
            ];
            break;
          case 'BDIT':
            strategyDocs.items = [
              { name: 'Trust Agreement', required: true, status: 'pending' },
              { name: 'Third-Party Grantor Agreement', required: true, status: 'pending' },
              { name: 'Sale Agreement', required: true, status: 'pending' },
              { name: 'Promissory Note', required: true, status: 'pending' }
            ];
            break;
        }

        if (strategyDocs.items.length > 0) {
          documents.push(strategyDocs);
        }
      }
    });

    return documents;
  },

  // Generate prioritized next steps
  generateNextSteps(formData, windows, strategies) {
    const steps = [];

    // Critical time-sensitive actions
    windows.filter(w => w.urgency === 'CRITICAL').forEach(window => {
      steps.push({
        priority: 1,
        timeframe: `${window.daysRemaining} days`,
        action: window.action,
        responsible: 'You + Attorney',
        status: 'urgent'
      });
    });

    // High priority strategies
    strategies.filter(s => s.priority === 'HIGH' && s.timing === 'IMMEDIATE').forEach(strategy => {
      steps.push({
        priority: 2,
        timeframe: '1-2 weeks',
        action: `Begin ${strategy.name} implementation`,
        responsible: 'Estate Attorney',
        status: 'recommended'
      });
    });

    // Professional team assembly
    if (!formData.hasAdvisors) {
      steps.push({
        priority: 3,
        timeframe: '1 week',
        action: 'Assemble advisory team (estate attorney, CPA, financial advisor)',
        responsible: 'You',
        status: 'recommended'
      });
    }

    // Valuation needs
    if (!formData.has409A && ['series-a', 'series-b'].includes(formData.companyStage)) {
      steps.push({
        priority: 4,
        timeframe: '2-3 weeks',
        action: 'Obtain 409A valuation for accurate transfer pricing',
        responsible: 'CFO/Finance',
        status: 'recommended'
      });
    }

    return steps.slice(0, 10); // Return top 10 next steps
  },

  // Validate user inputs
  validateFounderData(formData) {
    const errors = [];

    if (!formData.companyName) errors.push('Company name is required');
    if (!formData.companyStage) errors.push('Company stage is required');
    if (!formData.equityPercentage || formData.equityPercentage <= 0 || formData.equityPercentage > 100) {
      errors.push('Valid equity percentage is required (1-100)');
    }
    if (!formData.currentValuation || formData.currentValuation <= 0) {
      errors.push('Current valuation is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};