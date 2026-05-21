import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API } from '../../config.js';

/**
 * SwarmChat - Chat interface for communicating with swarm agents
 */
const SwarmChat = ({ 
  agent, 
  session, 
  onClose, 
  onDelegation,
  onCreditsUpdate,
  userContext 
}) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  // Initialize with agent greeting
  useEffect(() => {
    if (agent) {
      const greeting = getAgentGreeting(agent);
      setMessages([{
        role: 'assistant',
        agentId: agent.id,
        agentName: agent.name,
        content: greeting,
        timestamp: new Date()
      }]);
    }
  }, [agent]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Retry helper with exponential backoff
  const fetchWithRetry = useCallback(async (url, options, maxRetries = 3) => {
    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await fetch(url, options);
        if (response.ok || response.status < 500) {
          return response;
        }
        lastError = new Error(`Server error: ${response.status}`);
      } catch (err) {
        lastError = err;
      }
      // Wait before retry (exponential backoff)
      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
      }
    }
    throw lastError;
  }, []);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || !session?.sessionId) return;

    const messageContent = input.trim();
    setInput('');
    setIsLoading(true);
    setError(null);

    // Create message object but don't add to state until credit check passes
    const userMessage = {
      role: 'user',
      content: messageContent,
      timestamp: new Date()
    };

    try {
      // First, check credits before sending message
      const creditResponse = await fetchWithRetry(`${API.URL}/api/swarm/credits/deduct`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          operation: 'swarm_message',
          params: {
            agentId: agent.id,
            agentName: agent.name,
            sessionId: session.sessionId
          }
        })
      });

      if (!creditResponse.ok) {
        const creditError = await creditResponse.json();
        if (creditError.code === 'INSUFFICIENT_CREDITS') {
          setInput(messageContent); // Restore input so user doesn't lose their message
          throw new Error('Insufficient credits. Please purchase more to continue.');
        }
        throw new Error(creditError.error || 'Failed to process credits');
      }

      const creditData = await creditResponse.json();
      if (onCreditsUpdate) {
        onCreditsUpdate(creditData.data?.newBalance);
      }

      // Now add user message to state (after credit deduction succeeded)
      setMessages(prev => [...prev, userMessage]);

      // Send message to swarm chat API with FULL context enrichment including interview data
      const response = await fetchWithRetry(`${API.URL}/api/swarm/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          messages: messages.map(m => ({ role: m.role, content: m.content })).concat([userMessage]),
          agentId: agent.id,
          agentName: agent.name,
          sessionId: session.sessionId,
          // Pass full userContext including interview data
          userContext: {
            jurisdiction: userContext?.jurisdiction || '',
            legalFramework: userContext?.legalFramework || '',
            culturalTradition: userContext?.culturalTradition || '',
            // Include interview context for AI prompts
            interviewSummary: userContext?.interviewSummary || null,
            interviewInsights: userContext?.interviewInsights || null,
            // Optionally include full answers for deep context
            interviewAnswers: userContext?.interviewAnswers || null,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Chat API error: ${response.status}`);
      }

      const data = await response.json();
      let aiContent = data.data?.message || data.message?.content || data.response || 'I apologize, I encountered an issue processing your request.';

      // Strip tool invocation patterns from display (||TOOL:tool_name|param:value||)
      const toolPattern = /\|\|TOOL:\w+(?:\|[^|]*)*\|\|/g;
      aiContent = aiContent.replace(toolPattern, '').trim();

      // Check for delegation suggestions
      const delegationMatch = aiContent.match(/\[DELEGATE:(\w+)\]/);
      if (delegationMatch && onDelegation) {
        const targetAgentId = delegationMatch[1];
        aiContent = aiContent.replace(/\[DELEGATE:\w+\]/g, '').trim();

        // Notify parent of delegation
        setTimeout(() => onDelegation(targetAgentId), 500);
      }

      // Handle delegated responses
      const hasDelegation = data.data?.hasDelegation;
      const delegatedResponses = data.data?.delegatedResponses || [];
      const tools = data.data?.tools || [];

      setMessages(prev => [...prev, {
        role: 'assistant',
        agentId: data.data?.agentId || agent.id,
        agentName: data.data?.agentName || agent.name,
        content: aiContent,
        timestamp: new Date(),
        hasDelegation,
        delegatedResponses,
        tools
      }]);

    } catch (err) {
      console.error('Chat error:', err);
      setError(err.message);

      // Only add error message if we had added the user message
      if (messages.length > 0 && messages[messages.length - 1]?.role === 'user') {
        setMessages(prev => [...prev, {
          role: 'system',
          content: `Error: ${err.message}. Please try again.`,
          timestamp: new Date(),
          isError: true
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [input, messages, agent, session, onDelegation, onCreditsUpdate, fetchWithRetry, userContext]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!agent) return null;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.agentInfo}>
          <div style={{ ...styles.agentDot, background: agent.color }} />
          <div>
            <div style={styles.agentName}>{agent.name}</div>
            <div style={styles.agentRole}>
              {agent.role === 'orchestrator' ? 'Lead Coordinator' : 'Specialist'}
            </div>
          </div>
        </div>
        <button onClick={onClose} style={styles.closeButton}>✕</button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={styles.messages}>
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            style={{
              ...styles.message,
              ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage),
              ...(msg.isError ? styles.errorMessage : {})
            }}
          >
            {msg.role === 'assistant' && (
              <div style={styles.messageHeader}>
                <span style={{ color: agent.color }}>{msg.agentName}</span>
              </div>
            )}
            <div style={styles.messageContent}>{msg.content}</div>
            <div style={styles.messageTime}>
              {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div style={styles.loadingIndicator}>
            <div style={styles.typingDot} />
            <div style={{ ...styles.typingDot, animationDelay: '0.2s' }} />
            <div style={{ ...styles.typingDot, animationDelay: '0.4s' }} />
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div style={styles.errorBanner}>
          {error}
          <button 
            onClick={() => setError(null)} 
            style={styles.errorDismiss}
          >
            ✕
          </button>
        </div>
      )}

      {/* Input */}
      <div style={styles.inputArea}>
        {!session?.sessionId ? (
          <div style={styles.noSessionWarning}>
            Start a session to chat with {agent.name}
          </div>
        ) : (
          <>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${agent.name.split(' ')[0]} a question...`}
              disabled={isLoading}
              style={styles.input}
              rows={1}
            />
            <button 
              onClick={sendMessage}
              disabled={!input.trim() || isLoading}
              style={{
                ...styles.sendButton,
                opacity: !input.trim() || isLoading ? 0.5 : 1
              }}
            >
              SEND
            </button>
          </>
        )}
      </div>

      {/* Typing animation styles */}
      <style>{`
        @keyframes typing {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
};

/**
 * Get agent-specific greeting message
 */
function getAgentGreeting(agent) {
  const greetings = {
    lead_wealth_advisor: `Hello! I'm the Lead Wealth Advisor, and I'll be coordinating your wealth planning consultation today. I can help you navigate complex decisions by connecting you with our team of specialists. What would you like to discuss?`,
    estate_attorney: `Welcome. I'm the Estate Planning Attorney specialist. I can help explain legal concepts around wills, trusts, probate, and estate documents. What legal questions do you have about your estate plan?`,
    tax_specialist: `Hello! I'm the Tax Specialist. I focus on estate tax, gift tax, and capital gains planning strategies. What tax-related questions can I help clarify?`,
    trust_officer: `Good to meet you. I'm the Trust Officer specialist, focusing on trust administration, trustee duties, and beneficiary distributions. How can I assist you today?`,
    wealth_manager: `Welcome! I'm the Wealth Manager. I specialize in wealth preservation, liquidity strategy, and overall portfolio health. What aspect of wealth management would you like to explore?`,
    portfolio_manager: `Hello! I'm the Portfolio Manager. I can discuss investment allocation, risk management, and portfolio construction strategies. What investment questions are on your mind?`,
    family_wealth_strategist: `Hi there! I'm the Family Wealth Strategist. I focus on multi-generational wealth transfer, family governance, and preparing heirs. What family wealth topics would you like to discuss?`,
    business_succession_planner: `Welcome! I'm the Business Succession Planner. I specialize in business ownership transitions and succession planning. Do you have a business you're planning to transfer?`,
    philanthropy_advisor: `Hello! I'm the Philanthropy Advisor. I can help with charitable giving strategies, foundations, and donor-advised funds. What philanthropic goals are you considering?`,
    private_banker: `Good day! I'm the Private Banker specialist. I focus on banking, credit facilities, and liquidity solutions for high-net-worth clients. How can I assist?`,
    islamic_scholar: `As-salamu alaykum. I'm the Islamic Finance Scholar. I specialize in Sharia-compliant inheritance rules (Faraid) and Islamic finance principles. How may I guide you?`,
    digital_assets_specialist: `Hi! I'm the Digital Assets Specialist. I focus on cryptocurrency custody, NFT inheritance, and blockchain-based estate planning. What digital assets questions do you have?`,
    insurance_specialist: `Welcome! I'm the Insurance Specialist. I can explain how life insurance, ILITs, and annuities support estate liquidity planning. What insurance topics interest you?`,
    real_estate_specialist: `Hello! I'm the Real Estate Specialist. I focus on property titling strategies, 1031 exchanges, and real estate succession planning. What property questions can I address?`,
    cross_border_specialist: `Good day! I'm the Cross-Border Specialist. I help navigate international estate planning, tax treaties, and multi-jurisdictional succession. What international considerations do you have?`,
    // Faith/Cultural Advisors
    jewish_scholar: `Shalom! I'm the Jewish Law Scholar. I specialize in Halacha inheritance laws, including yerusha (inheritance), the bechor (firstborn) double portion, and how Jewish law integrates with civil law systems. How may I assist you?`,
    hindu_advisor: `Namaste! I'm the Hindu Law Advisor. I specialize in Hindu succession law, the Hindu Undivided Family (HUF) structure, and the Mitakshara and Dayabhaga schools. How can I help with your inheritance planning?`,
    christian_advisor: `Hello! I'm the Christian Stewardship Advisor. I help families integrate biblical principles of stewardship, generational blessing, and charitable giving into their estate plans. How may I serve you today?`,
    chinese_advisor: `您好 (Nǐ hǎo)! I'm the Chinese Tradition Advisor. I specialize in filial piety principles, ancestral property customs, and how traditional Chinese values integrate with modern succession law. How can I assist?`,
    japanese_advisor: `こんにちは (Konnichiwa)! I'm the Japanese Law Advisor. I specialize in the koseki (family register) system, iryūbun (statutory shares), and Japanese Civil Code succession. How may I help you today?`,
    african_customary_advisor: `Welcome! I'm the African Customary Law Advisor. I specialize in Ubuntu philosophy, communal property concepts, and how customary law integrates with modern statutory law across African nations. How can I assist?`,
    indigenous_advisor: `Greetings! I'm the Indigenous Law Advisor. I specialize in tribal customs, collective land rights, and how indigenous peoples' inheritance traditions intersect with state legal systems. How may I help you?`,
    secular_advisor: `Hello! I'm the Secular Law Advisor. I specialize in modern civil law inheritance without religious considerations, including testamentary freedom and equal treatment principles. How can I assist with your estate planning?`,
  };
  
  return greetings[agent.id] || `Hello! I'm ${agent.name}. How can I assist you today?`;
}

/**
 * Get agent-specific system prompt
 */
function getAgentSystemPrompt(agent) {
  return `You are ${agent.name}, a specialist in the HEIR Wealth Advisor Swarm. Your role is ${agent.role}. Provide helpful, educational guidance while always reminding users to consult licensed professionals for specific legal, tax, or investment advice. Be concise, professional, and ask clarifying questions when needed. If a question is outside your expertise, suggest delegation to another specialist using [DELEGATE:agent_id] format.`;
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--color-bg)',
    fontFamily: '"Press Start 2P", monospace',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottom: '2px solid var(--color-border)',
  },
  agentInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  agentDot: {
    width: 12,
    height: 12,
    borderRadius: '50%',
  },
  agentName: {
    fontSize: 10,
    color: 'var(--color-text)',
  },
  agentRole: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginTop: 2,
  },
  closeButton: {
    width: 28,
    height: 28,
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: 14,
  },
  messages: {
    flex: 1,
    padding: 16,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  message: {
    maxWidth: '85%',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 10,
    lineHeight: 1.5,
  },
  userMessage: {
    alignSelf: 'flex-end',
    background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
    color: '#fff',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)',
  },
  errorMessage: {
    background: 'rgba(239,68,68,0.2)',
    border: '1px solid rgba(239,68,68,0.5)',
    color: '#ef4444',
  },
  messageHeader: {
    fontSize: 8,
    marginBottom: 4,
    opacity: 0.7,
  },
  messageContent: {
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
    maxWidth: '100%',
  },
  messageTime: {
    fontSize: 7,
    opacity: 0.5,
    marginTop: 6,
    textAlign: 'right',
  },
  loadingIndicator: {
    display: 'flex',
    gap: 4,
    padding: 12,
    alignSelf: 'flex-start',
  },
  typingDot: {
    width: 8,
    height: 8,
    background: 'var(--color-text-muted)',
    borderRadius: '50%',
    animation: 'typing 1s ease-in-out infinite',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    background: 'rgba(239,68,68,0.2)',
    borderTop: '1px solid rgba(239,68,68,0.3)',
    color: '#ef4444',
    fontSize: 9,
  },
  errorDismiss: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    cursor: 'pointer',
    padding: 4,
  },
  inputArea: {
    display: 'flex',
    gap: 8,
    padding: 12,
    borderTop: '2px solid var(--color-border)',
  },
  noSessionWarning: {
    flex: 1,
    textAlign: 'center',
    color: 'var(--color-text-subtle)',
    fontSize: 9,
    padding: 12,
  },
  input: {
    flex: 1,
    padding: '10px 12px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 9,
    fontFamily: '"Press Start 2P", monospace',
    resize: 'none',
    outline: 'none',
  },
  sendButton: {
    padding: '10px 16px',
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: 'none',
    borderRadius: 4,
    color: '#fff',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
};

export default SwarmChat;
