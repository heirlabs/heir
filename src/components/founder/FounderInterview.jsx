import React, { useState, useEffect, useRef } from 'react';
import {
  MessageCircle, Send, Loader, CheckCircle, AlertCircle,
  Building, DollarSign, Users, Calendar, TrendingUp, Shield,
  Brain, Zap, Clock, FileText, Target, Info, Save, ChevronLeft
} from 'lucide-react';

const INTERVIEW_QUESTIONS = [
  {
    id: 'intro',
    question: "Hi! I'm your AI estate planning advisor. Let's optimize your founder equity for maximum tax efficiency. What's your name?",
    dataPoints: ['founderName'],
    icon: <Building size={20} />
  },
  {
    id: 'company',
    question: "What company did you found?",
    dataPoints: ['companyName'],
    icon: <Building size={20} />
  },
  {
    id: 'stage',
    question: "What stage is your company at? (Pre-seed, Seed, Series A/B, Growth, or approaching an exit?)",
    dataPoints: ['companyStage'],
    icon: <TrendingUp size={20} />
  },
  {
    id: 'equity',
    question: "What percentage of the company do you currently own?",
    dataPoints: ['equityPercentage'],
    icon: <Users size={20} />
  },
  {
    id: 'valuation',
    question: "What's your company's current valuation? (e.g., $5M, $50M)",
    dataPoints: ['currentValuation'],
    icon: <DollarSign size={20} />
  },
  {
    id: 'exit_valuation',
    question: "What do you think it could be worth at exit? (e.g., $100M, $1B)",
    dataPoints: ['projectedExitValuation'],
    icon: <DollarSign size={20} />
  },
  {
    id: 'funding',
    question: "Have you raised any funding rounds? (Yes/No)",
    dataPoints: ['hasRaisedFunding'],
    icon: <Target size={20} />
  },
  {
    id: 'qsbs',
    question: "When did you receive your founder shares? (e.g., 2020, January 2021)",
    dataPoints: ['stockGrantDate'],
    icon: <Shield size={20} />
  },
  {
    id: 'marital',
    question: "Are you married? (Yes/No/Divorced)",
    dataPoints: ['maritalStatus'],
    icon: <Users size={20} />
  },
  {
    id: 'children',
    question: "Do you have children? If so, how many?",
    dataPoints: ['hasChildren', 'numberOfChildren'],
    icon: <Users size={20} />
  },
  {
    id: 'goals',
    question: "What's most important to you: minimizing taxes, maintaining control, protecting assets, or all of the above?",
    dataPoints: ['taxOptimizationPriority', 'controlRetentionPriority', 'assetProtectionPriority'],
    icon: <Target size={20} />
  },
  {
    id: 'trusts',
    question: "Do you already have any trusts or estate planning in place? (Yes/No)",
    dataPoints: ['hasExistingTrusts'],
    icon: <FileText size={20} />
  }
];

const FounderInterview = ({ updateFormData, onSaveDraft, isSaving }) => {
  const [messages, setMessages] = useState(() => ([
    {
      type: 'assistant',
      content: INTERVIEW_QUESTIONS[0].question,
      timestamp: new Date(),
      icon: INTERVIEW_QUESTIONS[0].icon
    }
  ]));
  const [currentInput, setCurrentInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording] = useState(false);
  const [extractedData, setExtractedData] = useState({});
  const [showSummary, setShowSummary] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const messagesEndRef = useRef(null);
  const [isAIResponding, setIsAIResponding] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const extractDataFromResponse = (response, questionId) => {
    const extracted = {};
    const lowerResponse = response.toLowerCase().trim();
    const cleanResponse = response.trim();

    // Based on current question, extract the specific data point
    switch (questionId) {
      case 'intro': {
        // Extract founder name - be very lenient
        // First try patterns, then just use the whole response as the name
        const namePatterns = [
          /(?:I'm|I am|name is|this is|it's|im)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i,
          /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)$/,
        ];
        let foundName = null;
        for (const pattern of namePatterns) {
          const match = response.match(pattern);
          if (match) {
            foundName = match[1].trim();
            break;
          }
        }
        // Fallback: if response is short (likely just a name), use it directly
        if (!foundName && cleanResponse.length < 50 && !cleanResponse.includes(' is ')) {
          foundName = cleanResponse.replace(/^(hi|hello|hey|i'm|im|my name is)\s*/i, '').trim();
        }
        if (foundName) {
          extracted.founderName = foundName.charAt(0).toUpperCase() + foundName.slice(1);
        }
        break;
      }

      case 'company': {
        // Extract company name - use the response directly, cleaning common prefixes
        let companyName = cleanResponse
          .replace(/^(it's|its|it is|my company is|the company is|i founded|we are|called)\s*/i, '')
          .replace(/\s*(inc\.?|llc|corp\.?|ltd\.?)$/i, '')
          .trim();
        if (companyName) {
          extracted.companyName = companyName;
        }
        break;
      }

      case 'stage':
        // Extract company stage - more flexible matching
        if (lowerResponse.includes('pre-seed') || lowerResponse.includes('preseed') || lowerResponse.includes('pre seed')) {
          extracted.companyStage = 'pre-seed';
        } else if (lowerResponse.includes('seed') && !lowerResponse.includes('pre')) {
          extracted.companyStage = 'seed';
        } else if (lowerResponse.includes('series a') || lowerResponse.includes('a round')) {
          extracted.companyStage = 'series-a';
        } else if (lowerResponse.includes('series b') || lowerResponse.includes('b round')) {
          extracted.companyStage = 'series-b';
        } else if (lowerResponse.includes('series c') || lowerResponse.includes('growth')) {
          extracted.companyStage = 'growth';
        } else if (lowerResponse.includes('exit') || lowerResponse.includes('ipo') || lowerResponse.includes('acquisition') || lowerResponse.includes('pre-exit')) {
          extracted.companyStage = 'pre-exit';
        } else if (lowerResponse.includes('early')) {
          extracted.companyStage = 'pre-seed';
        }
        break;

      case 'equity': {
        // Extract equity percentage
        const equityPatterns = [
          /(\d+(?:\.\d+)?)\s*%/,
          /(\d+(?:\.\d+)?)\s*percent/i,
          /^(\d+(?:\.\d+)?)$/  // Just a number
        ];
        for (const pattern of equityPatterns) {
          const match = response.match(pattern);
          if (match) {
            extracted.equityPercentage = parseFloat(match[1]);
            break;
          }
        }
        break;
      }

      case 'valuation':
      case 'exit_valuation': {
        // Extract valuation - very flexible
        const valPatterns = [
          /\$?\s*(\d+(?:\.\d+)?)\s*([bmBM])(?:illion)?/,
          /\$?\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*([bmBM])(?:illion)?/,
          /(\d+(?:\.\d+)?)\s*million/i,
          /(\d+(?:\.\d+)?)\s*billion/i,
          /\$\s*(\d+(?:,\d{3})*)/  // Just dollar amount
        ];

        for (const pattern of valPatterns) {
          const match = response.match(pattern);
          if (match) {
            let value = parseFloat(match[1].replace(/,/g, ''));
            if (match[2]) {
              const multiplier = match[2].toLowerCase() === 'b' ? 1000000000 : 1000000;
              value = value * multiplier;
            } else if (lowerResponse.includes('billion')) {
              value = value * 1000000000;
            } else if (lowerResponse.includes('million') || value < 1000) {
              value = value * 1000000;
            }

            if (questionId === 'valuation') {
              extracted.currentValuation = value;
            } else {
              extracted.projectedExitValuation = value;
            }
            break;
          }
        }
        break;
      }

      case 'funding':
        // Extract funding status - yes/no
        if (lowerResponse.includes('yes') || lowerResponse.includes('raised') || lowerResponse.includes('have')) {
          extracted.hasRaisedFunding = true;
        } else if (lowerResponse.includes('no') || lowerResponse.includes('not') || lowerResponse.includes("haven't") || lowerResponse.includes("havent")) {
          extracted.hasRaisedFunding = false;
        }
        break;

      case 'qsbs': {
        // Extract stock grant date - flexible date parsing
        const datePatterns = [
          /(\d{4})/,  // Just a year
          /([A-Za-z]+)\s+(\d{4})/,  // Month Year
          /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,  // MM/DD/YYYY
          /(\d{1,2})-(\d{1,2})-(\d{2,4})/,  // MM-DD-YYYY
        ];

        // Also check for "opening", "founding", "incorporated", etc.
        if (lowerResponse.includes('opening') || lowerResponse.includes('founding') || lowerResponse.includes('incorporated') || lowerResponse.includes('started')) {
          extracted.stockGrantDate = 'at founding';
        }

        for (const pattern of datePatterns) {
          const match = response.match(pattern);
          if (match) {
            extracted.stockGrantDate = match[0];
            break;
          }
        }
        break;
      }

      case 'marital':
        // Extract marital status
        if (lowerResponse.includes('yes') || lowerResponse.includes('married')) {
          extracted.maritalStatus = 'married';
        } else if (lowerResponse.includes('divorced')) {
          extracted.maritalStatus = 'divorced';
        } else if (lowerResponse.includes('no') || lowerResponse.includes('single') || lowerResponse.includes('not married')) {
          extracted.maritalStatus = 'single';
        }
        break;

      case 'children': {
        // Extract children info
        const numMatch = response.match(/(\d+)/);
        if (numMatch) {
          extracted.hasChildren = true;
          extracted.numberOfChildren = parseInt(numMatch[1]);
        } else if (lowerResponse.includes('yes')) {
          extracted.hasChildren = true;
          extracted.numberOfChildren = 1; // Default to 1 if they say yes but no number
        } else if (lowerResponse.includes('no') || lowerResponse.includes("don't") || lowerResponse.includes("dont")) {
          extracted.hasChildren = false;
          extracted.numberOfChildren = 0;
        }
        break;
      }

      case 'goals':
        // Extract priorities
        if (lowerResponse.includes('all') || (lowerResponse.includes('tax') && lowerResponse.includes('control') && lowerResponse.includes('protect'))) {
          extracted.taxOptimizationPriority = 'high';
          extracted.controlRetentionPriority = 'high';
          extracted.assetProtectionPriority = 'high';
        } else {
          if (lowerResponse.includes('tax')) {
            extracted.taxOptimizationPriority = 'high';
          }
          if (lowerResponse.includes('control')) {
            extracted.controlRetentionPriority = 'high';
          }
          if (lowerResponse.includes('protect') || lowerResponse.includes('asset')) {
            extracted.assetProtectionPriority = 'high';
          }
        }
        break;

      case 'trusts':
        // Extract existing trusts
        if (lowerResponse.includes('yes') || lowerResponse.includes('have') || lowerResponse.includes('do')) {
          if (!lowerResponse.includes("don't") && !lowerResponse.includes("dont") && !lowerResponse.includes('not')) {
            extracted.hasExistingTrusts = true;
          } else {
            extracted.hasExistingTrusts = false;
          }
        } else if (lowerResponse.includes('no')) {
          extracted.hasExistingTrusts = false;
        }
        break;
    }

    return extracted;
  };

  const handleGoBack = () => {
    if (currentQuestion > 0 && !isProcessing) {
      // Go back one question
      const prevQuestion = currentQuestion - 1;
      setCurrentQuestion(prevQuestion);

      // Add a message indicating we're going back
      setMessages(prev => [...prev, {
        type: 'assistant',
        content: `No problem! Let's go back. ${INTERVIEW_QUESTIONS[prevQuestion].question}`,
        timestamp: new Date(),
        icon: INTERVIEW_QUESTIONS[prevQuestion].icon
      }]);
    }
  };

  const handleSendMessage = async () => {
    if (!currentInput.trim() || isProcessing) return;

    const userMessage = {
      type: 'user',
      content: currentInput,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setCurrentInput('');
    setIsProcessing(true);
    setIsAIResponding(true);

    // Extract data from user response using question ID
    const lastQuestion = INTERVIEW_QUESTIONS[currentQuestion];
    const extracted = extractDataFromResponse(currentInput, lastQuestion.id);
    
    // Update extracted data
    const newExtractedData = { ...extractedData, ...extracted };
    setExtractedData(newExtractedData);
    
    // Update form data in parent
    updateFormData(extracted);

    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate contextual response based on extracted data
    let aiResponse = '';
    if (extracted.companyName) {
      aiResponse += `Great! ${extracted.companyName} sounds interesting. `;
    }
    if (extracted.companyStage) {
      const stageComments = {
        'pre-seed': "Perfect timing for estate planning! At pre-seed, you can transfer equity at the lowest valuations.",
        'seed': "Excellent stage for planning. Seed stage still offers great opportunities for tax-efficient transfers.",
        'series-a': "Good timing! Series A means your company is gaining traction, but there's still room for strategic planning.",
        'series-b': "Series B companies have proven models. Let's make sure we optimize your equity structure.",
        'growth': "Growth stage means significant value creation ahead. Critical to plan now.",
        'pre-exit': "Pre-exit planning is crucial. We need to move quickly to optimize your tax situation."
      };
      aiResponse += stageComments[extracted.companyStage] + ' ';
    }
    if (extracted.equityPercentage) {
      aiResponse += `${extracted.equityPercentage}% ownership gives you significant planning opportunities. `;
    }
    if (extracted.currentValuation && extracted.projectedExitValuation) {
      const growthMultiple = extracted.projectedExitValuation / extracted.currentValuation;
      aiResponse += `A ${growthMultiple.toFixed(0)}x growth potential means we could save you millions in taxes with the right structure. `;
    }
    if (extracted.has83bElection === false) {
      aiResponse += "⚠️ URGENT: If you received your shares recently, you may still have time to file an 83(b) election! ";
    }

    // Move to next question (avoid asking the same question twice)
    const nextQuestionIndex = currentQuestion + 1;
    if (nextQuestionIndex >= INTERVIEW_QUESTIONS.length) {
      // Interview complete
      aiResponse += "I have all the information I need. Let me generate your personalized founder estate plan recommendations.";
      setMessages(prev => [...prev, {
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
        icon: <CheckCircle size={20} color="#4caf50" />
      }]);
      setShowSummary(true);
      setIsProcessing(false);
      setIsAIResponding(false);
      return;
    }
    
    setCurrentQuestion(nextQuestionIndex);

    // Add AI response with next question
    if (aiResponse) {
      setMessages(prev => [...prev, {
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
        icon: <CheckCircle size={20} color="#4caf50" />
      }]);
      
      // Add next question after a brief delay
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    const nextQuestion = INTERVIEW_QUESTIONS[nextQuestionIndex];
    setMessages(prev => [...prev, {
      type: 'assistant',
      content: nextQuestion.question,
      timestamp: new Date(),
      icon: nextQuestion.icon
    }]);

    setIsProcessing(false);
    setIsAIResponding(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: window.innerWidth < 768 ? 'column' : 'row',
      gap: '2rem',
      height: window.innerWidth < 768 ? 'auto' : '600px',
      minHeight: window.innerWidth < 768 ? '500px' : '600px'
    }}>
      {/* Chat Interface */}
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        flex: window.innerWidth < 768 ? 'none' : '1',
        minHeight: window.innerWidth < 768 ? '400px' : 'auto'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid var(--color-border)',
          background: 'var(--color-bg-secondary, rgba(0,0,0,0.3))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: isAIResponding ? '#ffa500' : '#4caf50',
              animation: isAIResponding ? 'pulse 1s infinite' : 'none'
            }} />
            <h3 style={{ margin: 0 }}>AI Estate Planning Advisor</h3>
            {isRecording && (
              <div style={{
                marginLeft: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: '#ff4444'
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#ff4444',
                  animation: 'pulse 1s infinite'
                }} />
                Recording Interview
              </div>
            )}
          </div>
          <p style={{ margin: '0.5rem 0 0 0', opacity: 0.6, fontSize: '0.85rem' }}>
            I'll help you optimize your founder equity for maximum tax efficiency
          </p>
        </div>

        {/* Messages */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {messages.map((message, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start',
                animation: 'fadeIn 0.3s ease-out'
              }}
            >
              {message.type === 'assistant' && (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(207, 181, 59, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {message.icon || <MessageCircle size={16} color="#cfb53b" />}
                </div>
              )}
              <div style={{
                flex: 1,
                background: message.type === 'user' 
                  ? 'rgba(207, 181, 59, 0.1)' 
                  : 'rgba(255,255,255,0.05)',
                padding: '1rem',
                borderRadius: '12px',
                marginLeft: message.type === 'user' ? 'auto' : 0,
                maxWidth: '80%',
                border: message.type === 'user'
                  ? '1px solid rgba(207, 181, 59, 0.2)'
                  : '1px solid var(--color-border)'
              }}>
                <p style={{ margin: 0, lineHeight: '1.6' }}>{message.content}</p>
                <span style={{ 
                  fontSize: '0.75rem', 
                  opacity: 0.5, 
                  marginTop: '0.5rem',
                  display: 'block'
                }}>
                  {formatTimestamp(message.timestamp)}
                </span>
              </div>
            </div>
          ))}
          {isAIResponding && (
            <div style={{
              display: 'flex',
              gap: '1rem',
              alignItems: 'center'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(207, 181, 59, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Brain size={16} color="#cfb53b" />
              </div>
              <div style={{
                display: 'flex',
                gap: '0.3rem',
                padding: '1rem',
                background: 'var(--color-surface)',
                borderRadius: '12px'
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#cfb53b',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0s'
                }} />
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#cfb53b',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.2s'
                }} />
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#cfb53b',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.4s'
                }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={{
          padding: '1.5rem',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-bg-secondary, rgba(0,0,0,0.3))'
        }}>
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'center',
            flexWrap: 'wrap'
          }}>
            {/* Back Button */}
            {currentQuestion > 0 && !showSummary && (
              <button
                onClick={handleGoBack}
                disabled={isProcessing}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-muted)',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '20px',
                  cursor: isProcessing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.85rem',
                  transition: 'all 0.2s',
                  opacity: isProcessing ? 0.5 : 1
                }}
              >
                <ChevronLeft size={14} />
                Back
              </button>
            )}
            {/* Save Draft Button */}
            {onSaveDraft && (
              <button
                onClick={onSaveDraft}
                disabled={isSaving}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(207, 181, 59, 0.3)',
                  color: '#cfb53b',
                  padding: '0.5rem 1rem',
                  borderRadius: '20px',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  transition: 'all 0.2s',
                  opacity: isSaving ? 0.6 : 1,
                  order: 2
                }}
              >
                <Save size={14} />
                {isSaving ? 'Saving...' : 'Save'}
              </button>
            )}
            <input
              type="text"
              value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your answer..."
              disabled={isProcessing || showSummary}
              style={{
                flex: 1,
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                color: 'var(--color-text)',
                fontSize: '0.95rem',
                outline: 'none'
              }}
            />
            <button
              onClick={handleSendMessage}
              disabled={!currentInput.trim() || isProcessing || showSummary}
              style={{
                background: currentInput.trim() && !isProcessing ? '#cfb53b' : 'var(--color-surface)',
                color: currentInput.trim() && !isProcessing ? 'black' : 'var(--color-text-subtle)',
                border: 'none',
                borderRadius: '12px',
                padding: '0.75rem',
                cursor: currentInput.trim() && !isProcessing ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s'
              }}
            >
              {isProcessing ? <Loader size={20} className="spin" /> : <Send size={20} />}
            </button>
          </div>
          {!showSummary && (
            <p style={{
              margin: '0.5rem 0 0 0',
              fontSize: '0.8rem',
              opacity: 0.5
            }}>
              Question {currentQuestion + 1} of {INTERVIEW_QUESTIONS.length}
            </p>
          )}
        </div>
      </div>

      {/* Extracted Data Panel */}
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        overflowY: 'auto',
        width: window.innerWidth < 768 ? '100%' : '300px',
        flexShrink: 0
      }}>
        <h4 style={{ marginTop: 0, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Brain size={18} color="#cfb53b" />
          Extracted Information
        </h4>
        
        {Object.keys(extractedData).length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {extractedData.founderName && (
              <DataPoint label="Founder" value={extractedData.founderName} icon={<Users size={14} />} />
            )}
            {extractedData.companyName && (
              <DataPoint label="Company" value={extractedData.companyName} icon={<Building size={14} />} />
            )}
            {extractedData.companyStage && (
              <DataPoint label="Stage" value={extractedData.companyStage} icon={<TrendingUp size={14} />} />
            )}
            {extractedData.equityPercentage && (
              <DataPoint label="Equity" value={`${extractedData.equityPercentage}%`} icon={<Target size={14} />} />
            )}
            {extractedData.currentValuation && (
              <DataPoint 
                label="Valuation" 
                value={`$${(extractedData.currentValuation / 1000000).toFixed(1)}M`} 
                icon={<DollarSign size={14} />} 
              />
            )}
            {extractedData.projectedExitValuation && (
              <DataPoint 
                label="Exit Target" 
                value={`$${(extractedData.projectedExitValuation / 1000000).toFixed(0)}M`} 
                icon={<Zap size={14} />} 
              />
            )}
            {extractedData.has83bElection !== undefined && (
              <DataPoint 
                label="83(b) Filed" 
                value={extractedData.has83bElection ? 'Yes' : 'No'} 
                icon={extractedData.has83bElection ? 
                  <CheckCircle size={14} color="#4caf50" /> : 
                  <AlertCircle size={14} color="#ff6b6b" />
                } 
              />
            )}
            {extractedData.maritalStatus && (
              <DataPoint label="Marital Status" value={extractedData.maritalStatus} icon={<Users size={14} />} />
            )}
            {extractedData.hasChildren !== undefined && (
              <DataPoint 
                label="Children" 
                value={extractedData.hasChildren ? `Yes (${extractedData.numberOfChildren || '?'})` : 'No'} 
                icon={<Users size={14} />} 
              />
            )}
          </div>
        ) : (
          <p style={{ opacity: 0.5, fontSize: '0.9rem', textAlign: 'center', marginTop: '2rem' }}>
            Information will appear here as you answer questions
          </p>
        )}

        {/* Manual Input Section */}
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          background: 'rgba(207, 181, 59, 0.05)',
          borderRadius: '12px',
          border: '1px solid rgba(207, 181, 59, 0.2)'
        }}>
          <h5 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={14} color="#cfb53b" />
            Quick Input
          </h5>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', opacity: 0.7, marginBottom: '0.25rem' }}>
                Current Valuation ($M)
              </label>
              <input
                type="number"
                placeholder="e.g. 10"
                value={extractedData.currentValuation ? (extractedData.currentValuation / 1000000) : ''}
                onChange={(e) => {
                  const value = parseFloat(e.target.value) * 1000000;
                  const newData = { currentValuation: value };
                  setExtractedData(prev => ({ ...prev, ...newData }));
                  updateFormData(newData);
                }}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  color: 'var(--color-text)',
                  fontSize: '0.85rem'
                }}
              />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', opacity: 0.7, marginBottom: '0.25rem' }}>
                Equity Percentage (%)
              </label>
              <input
                type="number"
                placeholder="e.g. 15"
                value={extractedData.equityPercentage || ''}
                onChange={(e) => {
                  const value = parseFloat(e.target.value);
                  const newData = { equityPercentage: value };
                  setExtractedData(prev => ({ ...prev, ...newData }));
                  updateFormData(newData);
                }}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  color: 'var(--color-text)',
                  fontSize: '0.85rem'
                }}
              />
            </div>
          </div>
        </div>

        {showSummary && (
          <div style={{
            marginTop: '2rem',
            padding: '1rem',
            background: 'rgba(76, 175, 80, 0.1)',
            borderRadius: '12px',
            border: '1px solid rgba(76, 175, 80, 0.3)'
          }}>
            <h5 style={{ margin: '0 0 0.5rem 0', color: '#4caf50' }}>
              ✓ Interview Complete
            </h5>
            <p style={{ fontSize: '0.85rem', opacity: 0.8, margin: 0 }}>
              Ready to generate your personalized estate plan
            </p>
          </div>
        )}
      </div>

      {/* Animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const DataPoint = ({ label, value, icon }) => (
  <div style={{
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    border: '1px solid var(--color-border)'
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      marginBottom: '0.25rem',
      opacity: 0.6,
      fontSize: '0.8rem'
    }}>
      {icon}
      {label}
    </div>
    <div style={{
      fontSize: '0.95rem',
      fontWeight: '500'
    }}>
      {value}
    </div>
  </div>
);

export default FounderInterview;