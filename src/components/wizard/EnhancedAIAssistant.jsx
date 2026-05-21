import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Bot, 
  Send, 
  X, 
  Sparkles, 
  AlertCircle, 
  CheckCircle, 
  TrendingUp,
  Shield,
  Users,
  Calculator,
  FileText,
  Lightbulb
} from 'lucide-react';
import aiEstatePlanner from '../../services/ai-estate-planner';

const EnhancedAIAssistant = ({ formData, currentStep, onSuggestion, onFormUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [analysisType, setAnalysisType] = useState('step-guidance');
  const [showQuickActions, setShowQuickActions] = useState(true);
  const messagesEndRef = useRef(null);

  // Analysis types for specialized AI guidance
  const analysisTypes = {
    'step-guidance': { icon: Lightbulb, label: 'Step Guidance', color: 'blue' },
    'tax-optimization': { icon: Calculator, label: 'Tax Optimization', color: 'green' },
    'risk-assessment': { icon: Shield, label: 'Risk Assessment', color: 'red' },
    'beneficiary-optimization': { icon: Users, label: 'Beneficiary Strategy', color: 'purple' },
    'estate-insights': { icon: TrendingUp, label: 'Estate Insights', color: 'orange' }
  };

  useEffect(() => {
    initializeAI();
    
    return () => {
      aiEstatePlanner.removeAllListeners();
    };
  }, []);

  useEffect(() => {
    // Generate contextual welcome message when opened
    if (isOpen && messages.length === 0 && isConnected) {
      generateWelcomeMessage();
    }
  }, [isOpen, isConnected, currentStep]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeAI = async () => {
    try {
      const result = await aiEstatePlanner.initialize();
      
      if (result.success) {
        setIsConnected(true);
        
        // Set up event listeners
        aiEstatePlanner.on('response', handleAIResponse);
        aiEstatePlanner.on('error', handleAIError);
        aiEstatePlanner.on('connected', () => setIsConnected(true));
        aiEstatePlanner.on('disconnected', () => setIsConnected(false));
      }
    } catch (error) {
      console.error('Failed to initialize AI Estate Planner:', error);
      handleAIError(error);
    }
  };

  const generateWelcomeMessage = async () => {
    const stepContext = getStepContext(currentStep);
    const welcomeMessage = `
👋 Hello! I'm DeFAIza, your AI estate planning advisor with CPA and CFA credentials.

**Current Step**: ${stepContext.title}

I'm here to help you with:
• ${stepContext.focus.join('\n• ')}

**Your Estate Snapshot:**
- Total Assets: $${formatCurrency(calculateTotalValue(formData.assets || []))}
- Beneficiaries: ${(formData.beneficiaries || []).length}
- Template: ${formData.inheritanceTemplate?.type || 'Not selected'}

What would you like guidance on?
    `;

    addMessage('assistant', welcomeMessage.trim());
    
    // Generate contextual quick actions
    generateQuickActions();
  };

  const generateQuickActions = () => {
    const actions = getContextualQuickActions(currentStep, formData);
    // Store quick actions for display
    setShowQuickActions(actions.length > 0);
  };

  const getStepContext = (step) => {
    const contexts = {
      'blockchain-selection': {
        title: 'Blockchain Selection',
        focus: ['Gas cost optimization', 'Security considerations', 'Tax implications', 'Regulatory compliance']
      },
      'asset-input': {
        title: 'Asset Configuration',
        focus: ['Asset valuation', 'Portfolio diversification', 'Liquidity planning', 'Tax basis optimization']
      },
      'beneficiary-management': {
        title: 'Beneficiary Planning',
        focus: ['Optimal allocation percentages', 'Tax-efficient distributions', 'Family dynamics', 'Contingency planning']
      },
      'inheritance-template': {
        title: 'Inheritance Structure',
        focus: ['Legal compliance', 'Tax optimization', 'Generational planning', 'Asset protection']
      },
      'dead-mans-switch': {
        title: 'Trigger Configuration',
        focus: ['Optimal timing', 'Risk mitigation', 'Legal validity', 'Family communication']
      },
      'contract-review': {
        title: 'Final Review',
        focus: ['Comprehensive optimization', 'Risk assessment', 'Implementation strategy', 'Compliance verification']
      }
    };

    return contexts[step] || {
      title: 'Estate Planning',
      focus: ['General estate planning guidance']
    };
  };

  const getContextualQuickActions = (step, data) => {
    const actions = [];
    
    switch (step) {
      case 'blockchain-selection':
        actions.push(
          { label: 'Compare blockchain costs', action: 'analyze-blockchain-costs' },
          { label: 'Tax implications by chain', action: 'blockchain-tax-analysis' }
        );
        break;
      case 'asset-input':
        if ((data.assets || []).length > 0) {
          actions.push(
            { label: 'Optimize asset allocation', action: 'optimize-assets' },
            { label: 'Assess portfolio risk', action: 'assess-asset-risk' }
          );
        }
        break;
      case 'beneficiary-management':
        if ((data.beneficiaries || []).length > 0) {
          actions.push(
            { label: 'Optimize allocations', action: 'optimize-beneficiaries' },
            { label: 'Tax-efficient distributions', action: 'beneficiary-tax-strategy' }
          );
        }
        break;
    }

    return actions;
  };

  const handleAIResponse = (response) => {
    setIsTyping(false);
    addMessage('assistant', response.message);
    
    // Check if response contains actionable suggestions
    if (response.suggestions && onSuggestion) {
      response.suggestions.forEach(suggestion => {
        onSuggestion(suggestion);
      });
    }
  };

  const handleAIError = (error) => {
    setIsTyping(false);
    addMessage('system', `AI Assistant Error: ${error.message || 'Connection failed'}`, 'error');
  };

  const addMessage = (role, content, type = 'normal') => {
    const newMessage = {
      id: Date.now() + Math.random(),
      role,
      content,
      type,
      timestamp: new Date().toISOString(),
      analysisType: role === 'user' ? analysisType : null
    };

    setMessages(prev => [...prev, newMessage]);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !isConnected) return;

    const userMessage = input.trim();
    setInput('');
    addMessage('user', userMessage);
    setIsTyping(true);

    try {
      let response;
      
      switch (analysisType) {
        case 'tax-optimization':
          response = await aiEstatePlanner.analyzeTaxOptimization(formData);
          break;
        case 'risk-assessment':
          response = await aiEstatePlanner.assessInheritanceRisks(formData);
          break;
        case 'beneficiary-optimization':
          response = await aiEstatePlanner.optimizeBeneficiaryStructure(formData);
          break;
        case 'estate-insights':
          response = await aiEstatePlanner.generateEstatePlanningInsights(formData);
          break;
        default:
          response = await aiEstatePlanner.getStepRecommendations(currentStep, formData);
      }

      if (!response.success) {
        throw new Error(response.error);
      }
    } catch (error) {
      handleAIError(error);
    }
  };

  const handleQuickAction = async (action) => {
    setIsTyping(true);
    
    const actionPrompts = {
      'analyze-blockchain-costs': 'Compare gas costs and efficiency across different blockchain options for my inheritance contract.',
      'blockchain-tax-analysis': 'Analyze the tax implications of choosing different blockchains for my estate.',
      'optimize-assets': 'Review my current asset allocation and suggest optimizations.',
      'assess-asset-risk': 'Assess the risk profile of my asset portfolio.',
      'optimize-beneficiaries': 'Analyze my beneficiary allocation and suggest improvements.',
      'beneficiary-tax-strategy': 'Recommend tax-efficient distribution strategies for my beneficiaries.'
    };

    const prompt = actionPrompts[action] || action;
    addMessage('user', prompt);
    
    try {
      await aiEstatePlanner.sendMessage(prompt, 'quick-action');
    } catch (error) {
      handleAIError(error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const calculateTotalValue = (assets) => {
    return assets.reduce((sum, asset) => sum + (parseFloat(asset.amount) || 0), 0);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const renderMessage = (message) => {
    const isUser = message.role === 'user';
    const isSystem = message.role === 'system';
    const isError = message.type === 'error';

    return (
      <motion.div
        key={message.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div
          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
            isUser
              ? 'bg-blue-500 text-white'
              : isSystem
              ? `bg-${isError ? 'red' : 'gray'}-100 text-${isError ? 'red' : 'gray'}-800 border border-${isError ? 'red' : 'gray'}-200`
              : 'bg-gray-100 text-gray-800 border border-gray-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {!isUser && !isSystem && (
              <Bot className="w-4 h-4 mt-1 flex-shrink-0 text-blue-500" />
            )}
            {isSystem && (
              <AlertCircle className={`w-4 h-4 mt-1 flex-shrink-0 ${isError ? 'text-red-500' : 'text-gray-500'}`} />
            )}
            <div className="text-sm whitespace-pre-wrap">{message.content}</div>
          </div>
          {message.analysisType && (
            <div className="text-xs opacity-75 mt-1">
              Analysis: {analysisTypes[message.analysisType]?.label}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  const renderQuickActions = () => {
    const actions = getContextualQuickActions(currentStep, formData);
    
    if (!showQuickActions || actions.length === 0) return null;

    return (
      <div className="p-3 border-t border-gray-200">
        <div className="text-xs text-gray-600 mb-2">Quick Actions:</div>
        <div className="flex flex-wrap gap-2">
          {actions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleQuickAction(action.action)}
              className="px-3 py-1 text-xs bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* AI Assistant Toggle Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center z-50"
      >
        <Bot className="w-6 h-6" />
        {isConnected && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
            <CheckCircle className="w-3 h-3 text-white" />
          </div>
        )}
      </motion.button>

      {/* AI Assistant Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 400 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 400 }}
            className="fixed top-0 right-0 w-96 h-full bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Bot className="w-6 h-6 text-blue-600" />
                  <div>
                    <h3 className="font-semibold text-gray-900">DeFAIza AI</h3>
                    <p className="text-xs text-gray-600">CPA/CFA Estate Advisor</p>
                  </div>
                </div>
                {isConnected && (
                  <div className="flex items-center gap-1 text-xs text-green-600">
                    <CheckCircle className="w-3 h-3" />
                    Connected
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Analysis Type Selector */}
            <div className="p-3 border-b border-gray-200 bg-gray-50">
              <div className="text-xs text-gray-600 mb-2">Analysis Type:</div>
              <div className="grid grid-cols-2 gap-1">
                {Object.entries(analysisTypes).map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => setAnalysisType(key)}
                      className={`flex items-center gap-2 px-2 py-1 text-xs rounded transition-colors ${
                        analysisType === key
                          ? `bg-${config.color}-100 text-${config.color}-700 border border-${config.color}-200`
                          : 'bg-white text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">AI Estate Advisor ready to help</p>
                  <p className="text-xs">Ask anything about estate planning!</p>
                </div>
              )}
              {messages.map(renderMessage)}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-2 rounded-lg max-w-xs">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-blue-500" />
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {renderQuickActions()}

            {/* Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={`Ask about ${analysisTypes[analysisType]?.label.toLowerCase()}...`}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  disabled={!isConnected}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || !isConnected}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                🤖 AI responses are for guidance only. Consult professionals for personalized advice.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default EnhancedAIAssistant;