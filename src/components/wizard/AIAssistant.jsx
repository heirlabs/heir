import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Bot, Send, X, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import openClawService from '../../services/openclaw';

const AIAssistant = ({ formData, currentStep, onSuggestion }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Initialize OpenClaw connection
    const checkConnection = () => {
      setIsConnected(openClawService.isConnected());
    };

    // Check initial connection
    checkConnection();

    // Listen for connection events
    openClawService.on('connected', () => {
      setIsConnected(true);
      addSystemMessage('AI Estate Planning Assistant connected');
    });

    openClawService.on('disconnected', () => {
      setIsConnected(false);
      addSystemMessage('AI Assistant disconnected. Attempting to reconnect...');
    });

    openClawService.on('agent_response', (response) => {
      handleAgentResponse(response);
    });

    // Generate contextual suggestions based on current step
    generateStepSuggestions();

    return () => {
      openClawService.removeAllListeners();
    };
  }, [currentStep, formData]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const addSystemMessage = (content) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      type: 'system',
      content,
      timestamp: new Date()
    }]);
  };

  const handleAgentResponse = (response) => {
    setIsTyping(false);
    setMessages(prev => [...prev, {
      id: Date.now(),
      type: 'assistant',
      content: response.message,
      data: response.data,
      timestamp: new Date()
    }]);

    // Process any actionable suggestions
    if (response.suggestions) {
      setSuggestions(response.suggestions);
    }
  };

  const generateStepSuggestions = () => {
    const stepSuggestions = {
      blockchain: [
        'Which blockchain is best for my needs?',
        'Compare gas fees across networks',
        'What is the most secure option?'
      ],
      assets: [
        'How do I add NFTs to my estate?',
        'What about DeFi positions?',
        'How are assets valued?'
      ],
      beneficiaries: [
        'How should I distribute my assets?',
        'What is per stirpes distribution?',
        'Can I add conditional inheritance?'
      ],
      template: [
        'Which template fits my jurisdiction?',
        'Explain forced heirship',
        'What is Islamic inheritance law?'
      ],
      deadMansSwitch: [
        'How does the dead man\'s switch work?',
        'What is an oracle-based trigger?',
        'Recommended inactivity period?'
      ],
      review: [
        'Review my estate plan',
        'Check for compliance issues',
        'Estimate total costs'
      ]
    };

    setSuggestions(stepSuggestions[currentStep] || []);
  };

  const sendMessage = async (message = input) => {
    if (!message.trim() || !isConnected) return;

    // Add user message
    setMessages(prev => [...prev, {
      id: Date.now(),
      type: 'user',
      content: message,
      timestamp: new Date()
    }]);

    setInput('');
    setIsTyping(true);

    try {
      // Send message with context
      await openClawService.sendMessage(message, {
        currentStep,
        formData,
        action: determineAction(message)
      });
    } catch (error) {
      console.error('Error sending message:', error);
      addSystemMessage('Failed to send message. Please try again.');
      setIsTyping(false);
    }
  };

  const determineAction = (message) => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('distribute') || lowerMessage.includes('distribution')) {
      return 'distribution_calculation';
    }
    if (lowerMessage.includes('tax')) {
      return 'tax_optimization';
    }
    if (lowerMessage.includes('compliance') || lowerMessage.includes('legal')) {
      return 'compliance_check';
    }
    if (lowerMessage.includes('risk')) {
      return 'risk_assessment';
    }
    if (lowerMessage.includes('explain')) {
      return 'legal_explanation';
    }
    
    return 'general_assistance';
  };

  const applySuggestion = (suggestion) => {
    if (onSuggestion && suggestion.data) {
      onSuggestion(suggestion.data);
      addSystemMessage(`Applied suggestion: ${suggestion.label}`);
    }
  };

  const quickActions = [
    {
      label: 'Analyze Estate',
      icon: Sparkles,
      action: async () => {
        setIsTyping(true);
        const analysis = await openClawService.analyzeEstate(formData);
        handleAgentResponse(analysis);
      }
    },
    {
      label: 'Check Compliance',
      icon: CheckCircle,
      action: async () => {
        setIsTyping(true);
        const compliance = await openClawService.checkCompliance(
          formData,
          formData.jurisdiction || 'united-states'
        );
        handleAgentResponse(compliance);
      }
    },
    {
      label: 'Assess Risks',
      icon: AlertCircle,
      action: async () => {
        setIsTyping(true);
        const risks = await openClawService.assessEstateRisks(formData);
        handleAgentResponse(risks);
      }
    }
  ];

  return (
    <>
      {/* Floating AI Assistant Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-300"
        style={{ backdropFilter: 'blur(10px)' }}
      >
        <div className="relative">
          <Bot className="w-6 h-6" />
          {isConnected && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
          )}
        </div>
      </motion.button>

      {/* AI Assistant Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-50 w-96 h-[600px] backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden"
            style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Bot className="w-8 h-8 text-white" />
                  <span className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full ${
                    isConnected ? 'bg-green-400' : 'bg-red-400'
                  } animate-pulse`} />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Estate Planning AI</h3>
                  <p className="text-white/80 text-xs">
                    {isConnected ? 'Online' : 'Connecting...'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions */}
            <div className="p-3 flex gap-2" style={{ borderBottom: '1px solid var(--color-border)' }}>
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.action}
                  disabled={!isConnected || isTyping}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors disabled:opacity-50"
                  style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}
                >
                  <action.icon className="w-3 h-3" />
                  {action.label}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 h-[380px]">
              {messages.length === 0 && (
                <div className="text-center mt-8" style={{ color: 'var(--color-text-subtle)' }}>
                  <Bot className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Hi! I'm your AI estate planning assistant.</p>
                  <p className="text-xs mt-2">Ask me anything about inheritance planning.</p>
                </div>
              )}

              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-2 ${
                      message.type === 'user'
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : message.type === 'system'
                        ? 'bg-yellow-900/50 text-yellow-300 text-xs italic'
                        : ''
                    }`}
                    style={message.type === 'assistant' ? { background: 'var(--color-surface)', color: 'var(--color-text-muted)' } : undefined}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    {message.data && (
                      <div className="mt-2 pt-2" style={{ borderTop: '1px solid var(--color-border)' }}>
                        <pre className="text-xs opacity-80">
                          {JSON.stringify(message.data, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="rounded-xl px-4 py-2" style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>
                    <div className="flex space-x-1">
                      <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--color-text-subtle)' }} />
                      <span className="w-2 h-2 rounded-full animate-bounce delay-100" style={{ background: 'var(--color-text-subtle)' }} />
                      <span className="w-2 h-2 rounded-full animate-bounce delay-200" style={{ background: 'var(--color-text-subtle)' }} />
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {suggestions.length > 0 && (
              <div className="px-4 pb-2">
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        if (typeof suggestion === 'string') {
                          sendMessage(suggestion);
                        } else {
                          applySuggestion(suggestion);
                        }
                      }}
                      className="text-xs px-3 py-1 rounded-full transition-colors"
                      style={{ background: 'var(--color-surface)', color: 'var(--color-text-subtle)' }}
                    >
                      {typeof suggestion === 'string' ? suggestion : suggestion.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-4" style={{ borderTop: '1px solid var(--color-border)' }}>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder={isConnected ? "Ask about estate planning..." : "Connecting..."}
                  disabled={!isConnected || isTyping}
                  className="flex-1 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600 disabled:opacity-50"
                  style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={!isConnected || isTyping || !input.trim()}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIAssistant;