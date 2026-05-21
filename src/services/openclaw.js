import { EventEmitter } from 'events';

class OpenClawService extends EventEmitter {
  constructor() {
    super();
    this.gateway = null;
    this.connected = false;
    this.agentConfig = null;
    this.sessionId = null;
  }

  async initialize() {
    try {
      // Load agent configuration
      const response = await fetch('/openclaw/heir-agent.json');
      this.agentConfig = await response.json();
      
      // Connect to OpenClaw gateway
      await this.connectGateway();
      
      console.log('OpenClaw Estate Planning Assistant initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize OpenClaw:', error);
      return false;
    }
  }

  async connectGateway(port = 19001, host = null) {
    const gatewayHost = host || import.meta.env.VITE_OPENCLAW_HOST || '127.0.0.1';
    return new Promise((resolve, reject) => {
      try {
        this.gateway = new WebSocket(`ws://${gatewayHost}:${port}`);
        
        this.gateway.onopen = () => {
          this.connected = true;
          this.emit('connected');
          console.log('Connected to OpenClaw gateway');
          resolve();
        };
        
        this.gateway.onmessage = (event) => {
          this.handleMessage(JSON.parse(event.data));
        };
        
        this.gateway.onerror = (error) => {
          console.error('OpenClaw gateway error:', error);
          this.emit('error', error);
          reject(error);
        };
        
        this.gateway.onclose = () => {
          this.connected = false;
          this.emit('disconnected');
          console.log('Disconnected from OpenClaw gateway');
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  handleMessage(message) {
    switch (message.type) {
      case 'agent_response':
        this.emit('agent_response', message.data);
        break;
      case 'estate_analysis':
        this.emit('estate_analysis', message.data);
        break;
      case 'legal_recommendation':
        this.emit('legal_recommendation', message.data);
        break;
      case 'contract_validation':
        this.emit('contract_validation', message.data);
        break;
      default:
        this.emit('message', message);
    }
  }

  async sendMessage(content, context = {}) {
    if (!this.connected) {
      throw new Error('Not connected to OpenClaw gateway');
    }
    
    const message = {
      type: 'user_message',
      sessionId: this.sessionId || this.generateSessionId(),
      content,
      context: {
        ...context,
        platform: 'HEIR.ES',
        timestamp: new Date().toISOString()
      }
    };
    
    this.gateway.send(JSON.stringify(message));
  }

  generateSessionId() {
    this.sessionId = `heir-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    return this.sessionId;
  }

  // Estate Planning Specific Methods

  async analyzeEstate(estateData) {
    const analysis = await this.sendMessage('Analyze estate configuration', {
      action: 'estate_analysis',
      data: estateData
    });
    
    return analysis;
  }

  async recommendInheritanceStructure(params) {
    const { jurisdiction, assets, beneficiaries, familyStructure } = params;
    
    const recommendation = await this.sendMessage('Recommend inheritance structure', {
      action: 'legal_recommendation',
      jurisdiction,
      assets,
      beneficiaries,
      familyStructure
    });
    
    return recommendation;
  }

  async validateContractParameters(contractData) {
    const validation = await this.sendMessage('Validate smart contract parameters', {
      action: 'contract_validation',
      contractData
    });
    
    return validation;
  }

  async calculateDistribution(template, beneficiaries, assetValue) {
    const calculation = await this.sendMessage('Calculate inheritance distribution', {
      action: 'distribution_calculation',
      template,
      beneficiaries,
      assetValue
    });
    
    return calculation;
  }

  async explainLegalConcept(concept, jurisdiction) {
    const explanation = await this.sendMessage(`Explain ${concept}`, {
      action: 'legal_explanation',
      concept,
      jurisdiction
    });
    
    return explanation;
  }

  async suggestTaxOptimization(estateValue, jurisdiction, beneficiaries) {
    const suggestions = await this.sendMessage('Suggest tax optimization strategies', {
      action: 'tax_optimization',
      estateValue,
      jurisdiction,
      beneficiaries
    });
    
    return suggestions;
  }

  async generateEstateReport(estateData) {
    const report = await this.sendMessage('Generate comprehensive estate report', {
      action: 'report_generation',
      estateData
    });
    
    return report;
  }

  // Interview Flow Methods

  async startEstateInterview(userProfile) {
    const interview = await this.sendMessage('Start estate planning interview', {
      action: 'start_interview',
      userProfile
    });
    
    return interview;
  }

  async processInterviewResponse(questionId, response) {
    const nextStep = await this.sendMessage('Process interview response', {
      action: 'interview_response',
      questionId,
      response
    });
    
    return nextStep;
  }

  async completeInterview(responses) {
    const summary = await this.sendMessage('Complete estate interview', {
      action: 'complete_interview',
      responses
    });
    
    return summary;
  }

  // Beneficiary Support Methods

  async assistBeneficiary(beneficiaryAddress, inheritanceId) {
    const assistance = await this.sendMessage('Provide beneficiary assistance', {
      action: 'beneficiary_support',
      beneficiaryAddress,
      inheritanceId
    });
    
    return assistance;
  }

  async explainInheritanceProcess(beneficiaryProfile, contractDetails) {
    const explanation = await this.sendMessage('Explain inheritance process', {
      action: 'process_explanation',
      beneficiaryProfile,
      contractDetails
    });
    
    return explanation;
  }

  // Risk Assessment Methods

  async assessEstateRisks(estateConfiguration) {
    const risks = await this.sendMessage('Assess estate planning risks', {
      action: 'risk_assessment',
      estateConfiguration
    });
    
    return risks;
  }

  async suggestContingencies(risks) {
    const contingencies = await this.sendMessage('Suggest contingency plans', {
      action: 'contingency_planning',
      risks
    });
    
    return contingencies;
  }

  // Compliance Methods

  async checkCompliance(contractData, jurisdiction) {
    const compliance = await this.sendMessage('Check legal compliance', {
      action: 'compliance_check',
      contractData,
      jurisdiction
    });
    
    return compliance;
  }

  async generateComplianceReport(estateData, regulations) {
    const report = await this.sendMessage('Generate compliance report', {
      action: 'compliance_report',
      estateData,
      regulations
    });
    
    return report;
  }

  // Utility Methods

  disconnect() {
    if (this.gateway && this.connected) {
      this.gateway.close();
      this.connected = false;
    }
  }

  isConnected() {
    return this.connected;
  }

  getAgentConfig() {
    return this.agentConfig;
  }

  getSessionId() {
    return this.sessionId;
  }
}

// Create singleton instance
const openClawService = new OpenClawService();

// Auto-initialize when imported
if (typeof window !== 'undefined') {
  openClawService.initialize().catch(console.error);
}

export default openClawService;