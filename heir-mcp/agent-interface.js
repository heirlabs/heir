/**
 * HEIR AI Agent Interface
 * High-level functions for AI agents to interact with the estate builder
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class HeirAgentInterface {
  constructor() {
    this.sessionData = new Map();
    this.wizardSteps = [
      'blockchain_selection',
      'asset_input',
      'inheritance_template',
      'estate_interview',
      'beneficiary_management',
      'dead_mans_switch',
      'review_generate'
    ];
  }

  /**
   * Start a new estate planning session
   */
  async startSession(sessionId, initialData = {}) {
    const session = {
      id: sessionId,
      startTime: new Date(),
      currentStep: 0,
      formData: {
        blockchain: initialData.blockchain || 'evm',
        evmChain: initialData.evmChain || 'polygon',
        jurisdiction: initialData.jurisdiction || null,
        mode: initialData.mode || 'secular',
        ownerAddress: initialData.ownerAddress || '',
        assets: [],
        beneficiaries: [],
        inheritanceTemplate: null,
        deadMansSwitch: null,
        chatHistory: [],
        estateInterview: {},
        ownership: { mode: 'single', signers: [], threshold: 1 }
      },
      validationErrors: {},
      completedSteps: [],
      aiContext: {
        userIntent: null,
        complexity: 'simple',
        recommendations: [],
        risks: []
      }
    };

    this.sessionData.set(sessionId, session);
    return {
      success: true,
      sessionId,
      currentStep: this.wizardSteps[0],
      message: 'Estate planning session started'
    };
  }

  /**
   * Get current session state
   */
  getSession(sessionId) {
    return this.sessionData.get(sessionId);
  }

  /**
   * Update session with new data
   */
  updateSession(sessionId, updates) {
    const session = this.sessionData.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Deep merge updates with existing formData
    session.formData = this.deepMerge(session.formData, updates);
    session.lastUpdate = new Date();

    return {
      success: true,
      formData: session.formData
    };
  }

  /**
   * Process blockchain selection
   */
  async selectBlockchain(sessionId, { blockchain, chain, ownerAddress }) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate blockchain selection
    const supportedChains = {
      evm: ['ethereum', 'polygon', 'arbitrum', 'optimism', 'base'],
      solana: ['solana-mainnet', 'solana-devnet'],
      ton: ['ton-mainnet']
    };

    if (!supportedChains[blockchain]) {
      throw new Error(`Unsupported blockchain: ${blockchain}`);
    }

    if (blockchain === 'evm' && !supportedChains.evm.includes(chain)) {
      throw new Error(`Unsupported EVM chain: ${chain}`);
    }

    // Update session
    this.updateSession(sessionId, {
      blockchain,
      evmChain: blockchain === 'evm' ? chain : undefined,
      ownerAddress: ownerAddress || ''
    });

    session.completedSteps.push('blockchain_selection');
    session.currentStep++;

    return {
      success: true,
      nextStep: this.wizardSteps[session.currentStep],
      message: `Selected ${blockchain} ${chain ? `(${chain})` : ''}`,
      gasEstimate: this.estimateGasForChain(blockchain, chain)
    };
  }

  /**
   * Add assets to the estate
   */
  async addAssets(sessionId, assets) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate assets
    const validatedAssets = [];
    for (const asset of assets) {
      const validated = this.validateAsset(asset);
      if (validated.valid) {
        validatedAssets.push(validated.asset);
      } else {
        throw new Error(`Invalid asset: ${validated.error}`);
      }
    }

    // Update session
    this.updateSession(sessionId, {
      assets: [...session.formData.assets, ...validatedAssets]
    });

    if (!session.completedSteps.includes('asset_input')) {
      session.completedSteps.push('asset_input');
      session.currentStep++;
    }

    return {
      success: true,
      totalAssets: session.formData.assets.length,
      totalValue: this.calculateTotalValue(session.formData.assets),
      nextStep: this.wizardSteps[session.currentStep]
    };
  }

  /**
   * Set inheritance template/framework
   */
  async setInheritanceTemplate(sessionId, template) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate template
    const validTemplates = [
      'perCapita', 'perStirpes', 'islamic', 'hindu', 'jewish',
      'forcedHeirship', 'customDistribution', 'multiReligion'
    ];

    if (!validTemplates.includes(template.type)) {
      throw new Error(`Invalid template type: ${template.type}`);
    }

    // Special handling for Islamic templates
    if (template.type === 'islamic' && !template.madhab) {
      throw new Error('Islamic template requires madhab specification');
    }

    // Update session
    this.updateSession(sessionId, {
      inheritanceTemplate: template
    });

    if (!session.completedSteps.includes('inheritance_template')) {
      session.completedSteps.push('inheritance_template');
      session.currentStep++;
    }

    return {
      success: true,
      template: template.type,
      message: `Inheritance template set to ${template.type}`,
      nextStep: this.wizardSteps[session.currentStep]
    };
  }

  /**
   * Conduct estate interview
   */
  async conductInterview(sessionId, question, answer) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Add to chat history
    session.formData.chatHistory.push({
      timestamp: new Date(),
      question,
      answer
    });

    // Extract key information from answer
    const extracted = this.extractInterviewInfo(question, answer);
    session.formData.estateInterview = {
      ...session.formData.estateInterview,
      ...extracted
    };

    // Determine if interview is complete
    const requiredQuestions = [
      'family_structure',
      'asset_types',
      'distribution_wishes',
      'special_circumstances'
    ];

    const answeredQuestions = Object.keys(session.formData.estateInterview);
    const isComplete = requiredQuestions.every(q => answeredQuestions.includes(q));

    if (isComplete && !session.completedSteps.includes('estate_interview')) {
      session.completedSteps.push('estate_interview');
      session.currentStep++;
    }

    return {
      success: true,
      interviewProgress: answeredQuestions.length / requiredQuestions.length,
      isComplete,
      extractedInfo: extracted,
      nextStep: isComplete ? this.wizardSteps[session.currentStep] : 'estate_interview',
      nextQuestion: isComplete ? null : this.getNextInterviewQuestion(session)
    };
  }

  /**
   * Add beneficiaries
   */
  async addBeneficiaries(sessionId, beneficiaries) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate beneficiaries
    const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new Error(`Beneficiary percentages must sum to 100%, got ${totalPercentage}%`);
    }

    // Apply inheritance template rules if set
    if (session.formData.inheritanceTemplate) {
      beneficiaries = this.applyInheritanceRules(
        beneficiaries,
        session.formData.inheritanceTemplate,
        session.formData.jurisdiction
      );
    }

    // Update session
    this.updateSession(sessionId, {
      beneficiaries
    });

    if (!session.completedSteps.includes('beneficiary_management')) {
      session.completedSteps.push('beneficiary_management');
      session.currentStep++;
    }

    return {
      success: true,
      beneficiaryCount: beneficiaries.length,
      distribution: beneficiaries.map(b => ({
        name: b.name,
        percentage: b.percentage,
        relationship: b.relationship
      })),
      nextStep: this.wizardSteps[session.currentStep]
    };
  }

  /**
   * Configure Dead Man's Switch
   */
  async configureDeadMansSwitch(sessionId, config) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate configuration
    const validTypes = ['timeout', 'oracle', 'multisig', 'hybrid'];
    if (!validTypes.includes(config.type)) {
      throw new Error(`Invalid dead man's switch type: ${config.type}`);
    }

    if (config.checkInInterval < 30 || config.checkInInterval > 365) {
      throw new Error('Check-in interval must be between 30 and 365 days');
    }

    if (config.gracePeriod < 7 || config.gracePeriod > 90) {
      throw new Error('Grace period must be between 7 and 90 days');
    }

    // Update session
    this.updateSession(sessionId, {
      deadMansSwitch: config
    });

    if (!session.completedSteps.includes('dead_mans_switch')) {
      session.completedSteps.push('dead_mans_switch');
      session.currentStep++;
    }

    return {
      success: true,
      configuration: config,
      estimatedActivation: new Date(Date.now() + config.checkInInterval * 24 * 60 * 60 * 1000),
      nextStep: this.wizardSteps[session.currentStep]
    };
  }

  /**
   * Generate final contract
   */
  async generateContract(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    // Validate all required data is present
    const validation = this.validateCompletePlan(session.formData);
    if (!validation.valid) {
      throw new Error(`Plan validation failed: ${validation.errors.join(', ')}`);
    }

    // Generate contract parameters
    const contractParams = {
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      blockchain: session.formData.blockchain,
      chain: session.formData.evmChain || session.formData.blockchain,
      owner: session.formData.ownerAddress,
      beneficiaries: session.formData.beneficiaries,
      assets: session.formData.assets,
      inheritanceTemplate: session.formData.inheritanceTemplate,
      deadMansSwitch: session.formData.deadMansSwitch,
      jurisdiction: session.formData.jurisdiction,
      metadata: {
        sessionId,
        createdBy: 'AI Agent',
        complexity: this.calculateComplexity(session.formData)
      }
    };

    // Generate actual contract code (mock for now)
    const contractCode = this.generateContractCode(contractParams);

    // Calculate deployment costs
    const deploymentCost = this.calculateDeploymentCost(contractParams);

    // Risk assessment
    const risks = this.assessRisks(session.formData);

    session.completedSteps.push('review_generate');

    return {
      success: true,
      contractParams,
      contractCode,
      deploymentCost,
      risks,
      recommendations: this.generateFinalRecommendations(session.formData),
      nextSteps: [
        'Review contract with legal counsel',
        'Fund deployment wallet',
        'Deploy contract',
        'Distribute access keys to beneficiaries'
      ]
    };
  }

  /**
   * Get AI recommendations for current state
   */
  async getRecommendations(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const recommendations = [];
    const formData = session.formData;

    // Blockchain recommendations
    if (!formData.blockchain) {
      recommendations.push({
        type: 'blockchain',
        priority: 'high',
        message: 'Consider Polygon for low-cost deployment or Ethereum for maximum security'
      });
    }

    // Asset recommendations
    if (formData.assets.length === 0) {
      recommendations.push({
        type: 'assets',
        priority: 'high',
        message: 'Add your digital assets to ensure they are included in the inheritance'
      });
    }

    // Template recommendations
    if (!formData.inheritanceTemplate && formData.jurisdiction) {
      const jurisdiction = this.loadJurisdictionData(formData.jurisdiction);
      if (jurisdiction?.forcedHeirship?.applies) {
        recommendations.push({
          type: 'template',
          priority: 'high',
          message: `${formData.jurisdiction} has forced heirship rules. Consider using the appropriate legal framework.`
        });
      }
    }

    // Tax recommendations
    const estateValue = this.calculateTotalValue(formData.assets);
    if (estateValue > 5000000) {
      recommendations.push({
        type: 'tax',
        priority: 'medium',
        message: 'Consider tax optimization strategies for estates over $5M'
      });
    }

    // Beneficiary recommendations
    if (formData.beneficiaries.some(b => !b.address)) {
      recommendations.push({
        type: 'beneficiary',
        priority: 'high',
        message: 'Ensure all beneficiaries have valid wallet addresses'
      });
    }

    return {
      recommendations,
      currentStep: this.wizardSteps[session.currentStep],
      completionPercentage: (session.completedSteps.length / this.wizardSteps.length) * 100,
      missingRequirements: this.getMissingRequirements(formData)
    };
  }

  /**
   * Save session for later resumption
   */
  async saveSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const savePath = path.join(__dirname, 'sessions', `${sessionId}.json`);
    
    // Ensure sessions directory exists
    const sessionsDir = path.join(__dirname, 'sessions');
    if (!fs.existsSync(sessionsDir)) {
      fs.mkdirSync(sessionsDir, { recursive: true });
    }

    // Save session data
    fs.writeFileSync(savePath, JSON.stringify(session, null, 2));

    return {
      success: true,
      sessionId,
      savedAt: new Date(),
      resumeToken: Buffer.from(sessionId).toString('base64')
    };
  }

  /**
   * Resume a saved session
   */
  async resumeSession(resumeToken) {
    const sessionId = Buffer.from(resumeToken, 'base64').toString();
    const savePath = path.join(__dirname, 'sessions', `${sessionId}.json`);

    if (!fs.existsSync(savePath)) {
      throw new Error('Session not found');
    }

    const sessionData = JSON.parse(fs.readFileSync(savePath, 'utf-8'));
    this.sessionData.set(sessionId, sessionData);

    return {
      success: true,
      sessionId,
      currentStep: this.wizardSteps[sessionData.currentStep],
      formData: sessionData.formData,
      completedSteps: sessionData.completedSteps
    };
  }

  // Helper methods
  deepMerge(target, source) {
    const output = Object.assign({}, target);
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target))
            Object.assign(output, { [key]: source[key] });
          else
            output[key] = this.deepMerge(target[key], source[key]);
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    return output;
  }

  isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
  }

  validateAsset(asset) {
    if (!asset.type || !['native', 'token', 'nft'].includes(asset.type)) {
      return { valid: false, error: 'Invalid asset type' };
    }

    if (asset.type === 'token' && !asset.address) {
      return { valid: false, error: 'Token assets require contract address' };
    }

    if (asset.type === 'nft' && (!asset.address || !asset.tokenId)) {
      return { valid: false, error: 'NFT assets require contract address and token ID' };
    }

    return {
      valid: true,
      asset: {
        ...asset,
        id: `${asset.type}_${asset.address || 'native'}_${Date.now()}`,
        addedAt: new Date()
      }
    };
  }

  calculateTotalValue(assets) {
    return assets.reduce((sum, asset) => {
      const value = parseFloat(asset.value || asset.amount || 0);
      return sum + (isNaN(value) ? 0 : value);
    }, 0);
  }

  estimateGasForChain(blockchain, chain) {
    const estimates = {
      ethereum: { deployment: '$150-300', transaction: '$5-20' },
      polygon: { deployment: '$0.05-0.20', transaction: '$0.01-0.05' },
      arbitrum: { deployment: '$2-10', transaction: '$0.10-0.50' },
      optimism: { deployment: '$2-10', transaction: '$0.10-0.50' },
      base: { deployment: '$1-5', transaction: '$0.05-0.20' },
      solana: { deployment: '$0.01-0.10', transaction: '$0.001-0.01' }
    };

    const chainKey = chain || blockchain;
    return estimates[chainKey] || estimates.ethereum;
  }

  extractInterviewInfo(question, answer) {
    const extracted = {};

    // Simple keyword extraction (would be more sophisticated with NLP)
    if (question.toLowerCase().includes('family')) {
      extracted.family_structure = answer;
    }
    if (question.toLowerCase().includes('asset')) {
      extracted.asset_types = answer;
    }
    if (question.toLowerCase().includes('distribution') || question.toLowerCase().includes('wish')) {
      extracted.distribution_wishes = answer;
    }
    if (question.toLowerCase().includes('special') || question.toLowerCase().includes('circumstance')) {
      extracted.special_circumstances = answer;
    }

    return extracted;
  }

  getNextInterviewQuestion(session) {
    const answered = Object.keys(session.formData.estateInterview);
    
    const questions = {
      family_structure: 'Can you describe your family structure? (spouse, children, dependents)',
      asset_types: 'What types of assets do you want to include? (crypto, NFTs, traditional)',
      distribution_wishes: 'How would you like your assets distributed?',
      special_circumstances: 'Are there any special circumstances to consider? (minors, special needs, charities)'
    };

    for (const [key, question] of Object.entries(questions)) {
      if (!answered.includes(key)) {
        return question;
      }
    }

    return null;
  }

  applyInheritanceRules(beneficiaries, template, jurisdiction) {
    // This would apply actual legal rules based on template and jurisdiction
    // For now, just return the beneficiaries as-is
    return beneficiaries;
  }

  validateCompletePlan(formData) {
    const errors = [];

    if (!formData.blockchain) errors.push('Blockchain not selected');
    if (!formData.ownerAddress) errors.push('Owner address not set');
    if (formData.assets.length === 0) errors.push('No assets added');
    if (formData.beneficiaries.length === 0) errors.push('No beneficiaries added');
    if (!formData.deadMansSwitch) errors.push('Dead man\'s switch not configured');

    const totalPercentage = formData.beneficiaries.reduce((sum, b) => sum + b.percentage, 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      errors.push(`Beneficiary percentages sum to ${totalPercentage}%, must be 100%`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  calculateComplexity(formData) {
    let score = 0;

    // Asset complexity
    score += formData.assets.length * 2;
    if (formData.assets.some(a => a.type === 'nft')) score += 5;

    // Beneficiary complexity
    score += formData.beneficiaries.length * 3;
    if (formData.beneficiaries.length > 5) score += 10;

    // Template complexity
    if (formData.inheritanceTemplate?.type === 'islamic') score += 15;
    if (formData.inheritanceTemplate?.type === 'multiReligion') score += 20;

    // Cross-border complexity
    if (formData.beneficiaries.some(b => b.jurisdiction !== formData.jurisdiction)) score += 15;

    if (score < 20) return 'simple';
    if (score < 50) return 'moderate';
    return 'complex';
  }

  generateContractCode(params) {
    // This would generate actual contract code
    // For now, return a template
    return `// HEIR Inheritance Vault Contract
// Generated: ${params.timestamp}
// Chain: ${params.chain}
// Owner: ${params.owner}

pragma solidity ^0.8.0;

contract HeirVault {
    // Contract implementation
}`;
  }

  calculateDeploymentCost(params) {
    const baseCosts = {
      ethereum: 0.05,
      polygon: 0.0001,
      arbitrum: 0.001,
      optimism: 0.001,
      base: 0.0005,
      solana: 0.00001
    };

    const baseCost = baseCosts[params.chain] || 0.05;
    const beneficiaryCost = params.beneficiaries.length * 0.0001;
    const totalETH = baseCost + beneficiaryCost;
    const totalUSD = totalETH * 3000; // Rough ETH price

    return {
      estimatedGas: 500000 + (params.beneficiaries.length * 50000),
      costInETH: totalETH,
      costInUSD: totalUSD.toFixed(2)
    };
  }

  assessRisks(formData) {
    const risks = [];

    if (!formData.deadMansSwitch?.multiSignature) {
      risks.push({
        type: 'single_point_failure',
        severity: 'medium',
        description: 'Consider multi-signature for death verification'
      });
    }

    if (formData.beneficiaries.some(b => !b.kycVerified)) {
      risks.push({
        type: 'kyc',
        severity: 'low',
        description: 'Some beneficiaries not KYC verified'
      });
    }

    if (formData.assets.some(a => a.type === 'nft' && !a.verified)) {
      risks.push({
        type: 'asset_verification',
        severity: 'medium',
        description: 'Some NFTs not verified for authenticity'
      });
    }

    return risks;
  }

  generateFinalRecommendations(formData) {
    const recommendations = [];

    // Legal review
    recommendations.push('Have contract reviewed by estate planning attorney familiar with digital assets');

    // Security
    if (this.calculateTotalValue(formData.assets) > 100000) {
      recommendations.push('Consider hardware wallet for high-value estate');
    }

    // Backup
    recommendations.push('Create secure backup of contract details and access information');

    // Communication
    recommendations.push('Inform beneficiaries about the inheritance plan');

    // Maintenance
    recommendations.push('Set calendar reminder for dead man\'s switch check-ins');

    return recommendations;
  }

  getMissingRequirements(formData) {
    const missing = [];

    if (!formData.blockchain) missing.push('Select blockchain');
    if (!formData.ownerAddress) missing.push('Set owner address');
    if (formData.assets.length === 0) missing.push('Add assets');
    if (formData.beneficiaries.length === 0) missing.push('Add beneficiaries');
    if (!formData.inheritanceTemplate) missing.push('Choose inheritance template');
    if (!formData.deadMansSwitch) missing.push('Configure dead man\'s switch');

    return missing;
  }

  loadJurisdictionData(code) {
    try {
      const dataPath = path.join(__dirname, '../heir-skill/data/jurisdictions', `${code}.json`);
      if (fs.existsSync(dataPath)) {
        return JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
      }
    } catch (error) {
      console.error(`Error loading jurisdiction ${code}:`, error);
    }
    return null;
  }
}

export default HeirAgentInterface;