import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API } from '../../config.js';

/**
 * SwarmMobileChat - Bottom sheet chat interface for mobile devices
 *
 * Three states: collapsed (60px), half (50vh), expanded (85vh)
 */
const SwarmMobileChat = ({
  agent,
  session,
  onClose,
  chatState = 'collapsed', // 'collapsed' | 'half' | 'expanded'
  onChatStateChange,
  onDelegation,
  onCreditsUpdate,
  userContext
}) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const dragRef = useRef(null);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  // Initialize with agent greeting when agent changes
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
    if (scrollRef.current && chatState !== 'collapsed') {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatState]);

  // Handle drag to resize
  const handleDragStart = useCallback((e) => {
    const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
    startYRef.current = clientY;
    startHeightRef.current = chatState === 'collapsed' ? 60 : chatState === 'half' ? window.innerHeight * 0.5 : window.innerHeight * 0.85;

    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchmove', handleDragMove, { passive: false });
    document.addEventListener('touchend', handleDragEnd);
  }, [chatState]);

  const handleDragMove = useCallback((e) => {
    e.preventDefault();
    const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
    const delta = startYRef.current - clientY;
    const newHeight = startHeightRef.current + delta;
    const vh = window.innerHeight;

    // Snap to states based on height
    if (newHeight < vh * 0.2) {
      onChatStateChange?.('collapsed');
    } else if (newHeight < vh * 0.65) {
      onChatStateChange?.('half');
    } else {
      onChatStateChange?.('expanded');
    }
  }, [onChatStateChange]);

  const handleDragEnd = useCallback(() => {
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
    document.removeEventListener('touchmove', handleDragMove);
    document.removeEventListener('touchend', handleDragEnd);
  }, [handleDragMove]);

  // Toggle chat state on handle tap
  const handleTap = useCallback(() => {
    if (chatState === 'collapsed') {
      onChatStateChange?.('half');
    } else if (chatState === 'half') {
      onChatStateChange?.('expanded');
    } else {
      onChatStateChange?.('half');
    }
  }, [chatState, onChatStateChange]);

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
      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
      }
    }
    throw lastError;
  }, []);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || !session?.sessionId || !agent) return;

    const messageContent = input.trim();
    setInput('');
    setIsLoading(true);
    setError(null);

    // Expand chat when sending message
    if (chatState === 'collapsed') {
      onChatStateChange?.('half');
    }

    const userMessage = {
      role: 'user',
      content: messageContent,
      timestamp: new Date()
    };

    try {
      // Check credits first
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
          setInput(messageContent);
          throw new Error('Insufficient credits. Please purchase more to continue.');
        }
        throw new Error(creditError.error || 'Failed to process credits');
      }

      const creditData = await creditResponse.json();
      if (onCreditsUpdate) {
        onCreditsUpdate(creditData.data?.newBalance);
      }

      setMessages(prev => [...prev, userMessage]);

      // Send to chat API
      const response = await fetchWithRetry(`${API.URL}/api/swarm/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          messages: messages.map(m => ({ role: m.role, content: m.content })).concat([userMessage]),
          agentId: agent.id,
          agentName: agent.name,
          sessionId: session.sessionId,
          userContext: userContext || {}
        })
      });

      if (!response.ok) {
        throw new Error(`Chat API error: ${response.status}`);
      }

      const data = await response.json();
      let aiContent = data.data?.message || data.message?.content || data.response || 'I apologize, I encountered an issue processing your request.';

      // Strip tool invocation patterns from display
      const toolPattern = /\|\|TOOL:\w+(?:\|[^|]*)*\|\|/g;
      aiContent = aiContent.replace(toolPattern, '').trim();

      // Check for delegation
      const delegationMatch = aiContent.match(/\[DELEGATE:(\w+)\]/);
      if (delegationMatch && onDelegation) {
        const targetAgentId = delegationMatch[1];
        aiContent = aiContent.replace(/\[DELEGATE:\w+\]/g, '').trim();
        setTimeout(() => onDelegation(targetAgentId), 500);
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        agentId: data.data?.agentId || agent.id,
        agentName: data.data?.agentName || agent.name,
        content: aiContent,
        timestamp: new Date()
      }]);

    } catch (err) {
      console.error('Chat error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [input, messages, agent, session, chatState, onChatStateChange, onDelegation, onCreditsUpdate, fetchWithRetry, userContext]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Calculate height based on state
  const getHeight = () => {
    switch (chatState) {
      case 'collapsed': return 60;
      case 'half': return '50vh';
      case 'expanded': return '85vh';
      default: return 60;
    }
  };

  return (
    <div
      className={`swarm-chat-mobile ${chatState}`}
      style={{
        ...styles.container,
        height: getHeight(),
      }}
    >
      {/* Drag Handle */}
      <div
        ref={dragRef}
        style={styles.handleArea}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
        onClick={handleTap}
      >
        <div className="swarm-chat-handle" style={styles.handle} />

        {/* Collapsed Preview */}
        {chatState === 'collapsed' && agent && (
          <div style={styles.collapsedPreview}>
            <div style={{ ...styles.agentDot, background: agent.color }} />
            <span style={styles.collapsedText}>
              Chat with {agent.name.split(' ')[0]}
            </span>
          </div>
        )}
      </div>

      {/* Chat Content (hidden when collapsed) */}
      {chatState !== 'collapsed' && (
        <>
          {/* Header */}
          {agent && (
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
          )}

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
                    <span style={{ color: agent?.color }}>{msg.agentName}</span>
                  </div>
                )}
                <div style={styles.messageContent}>{msg.content}</div>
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

          {/* Error Banner */}
          {error && (
            <div style={styles.errorBanner}>
              {error}
              <button onClick={() => setError(null)} style={styles.errorDismiss}>✕</button>
            </div>
          )}

          {/* Input */}
          <div style={styles.inputArea}>
            {!session?.sessionId ? (
              <div style={styles.noSessionWarning}>
                Start a session to chat
              </div>
            ) : !agent ? (
              <div style={styles.noSessionWarning}>
                Select an advisor to chat
              </div>
            ) : (
              <>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Ask ${agent.name.split(' ')[0]}...`}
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
                  ↑
                </button>
              </>
            )}
          </div>
        </>
      )}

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
    lead_wealth_advisor: `Hello! I'm the Lead Wealth Advisor. What would you like to discuss?`,
    estate_attorney: `Welcome. I'm the Estate Planning Attorney. What legal questions do you have?`,
    tax_specialist: `Hello! I'm the Tax Specialist. What tax-related questions can I help clarify?`,
    trust_officer: `Good to meet you. I'm the Trust Officer. How can I assist you?`,
    wealth_manager: `Welcome! I'm the Wealth Manager. What aspect of wealth management would you like to explore?`,
    portfolio_manager: `Hello! I'm the Portfolio Manager. What investment questions are on your mind?`,
    family_wealth_strategist: `Hi! I'm the Family Wealth Strategist. What family wealth topics would you like to discuss?`,
    business_succession_planner: `Welcome! I'm the Business Succession Planner. Do you have a business you're planning to transfer?`,
    philanthropy_advisor: `Hello! I'm the Philanthropy Advisor. What philanthropic goals are you considering?`,
    private_banker: `Good day! I'm the Private Banker. How can I assist?`,
    islamic_scholar: `As-salamu alaykum. I'm the Islamic Finance Scholar. How may I guide you?`,
    digital_assets_specialist: `Hi! I'm the Digital Assets Specialist. What digital assets questions do you have?`,
    insurance_specialist: `Welcome! I'm the Insurance Specialist. What insurance topics interest you?`,
    real_estate_specialist: `Hello! I'm the Real Estate Specialist. What property questions can I address?`,
    cross_border_specialist: `Good day! I'm the Cross-Border Specialist. What international considerations do you have?`,
    jewish_scholar: `Shalom! I'm the Jewish Law Scholar. How may I assist you?`,
    hindu_advisor: `Namaste! I'm the Hindu Law Advisor. How can I help with your inheritance planning?`,
    christian_advisor: `Hello! I'm the Christian Stewardship Advisor. How may I serve you today?`,
    chinese_advisor: `您好! I'm the Chinese Tradition Advisor. How can I assist?`,
    japanese_advisor: `こんにちは! I'm the Japanese Law Advisor. How may I help you?`,
    african_customary_advisor: `Welcome! I'm the African Customary Law Advisor. How can I assist?`,
    indigenous_advisor: `Greetings! I'm the Indigenous Law Advisor. How may I help you?`,
    secular_advisor: `Hello! I'm the Secular Law Advisor. How can I assist with your estate planning?`,
  };

  return greetings[agent.id] || `Hello! I'm ${agent.name}. How can I help?`;
}

const styles = {
  container: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    background: '#1e1e2e',
    borderRadius: '16px 16px 0 0',
    boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.4)',
    zIndex: 100,
    transition: 'height 0.3s ease-out',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: '"Press Start 2P", monospace',
  },
  handleArea: {
    padding: '8px 16px',
    cursor: 'grab',
    touchAction: 'none',
  },
  handle: {
    width: 40,
    height: 4,
    background: 'var(--color-border)',
    borderRadius: 2,
    margin: '0 auto 8px',
  },
  collapsedPreview: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'center',
    paddingBottom: 4,
  },
  collapsedText: {
    fontSize: 9,
    color: 'var(--color-text)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    borderBottom: '2px solid var(--color-border)',
  },
  agentInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  agentDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
  },
  agentName: {
    fontSize: 9,
    color: 'var(--color-text)',
  },
  agentRole: {
    fontSize: 7,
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
    fontSize: 12,
  },
  messages: {
    flex: 1,
    padding: 12,
    overflowY: 'auto',
    WebkitOverflowScrolling: 'touch',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  message: {
    maxWidth: '85%',
    padding: '8px 12px',
    borderRadius: 8,
    fontSize: 9,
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
    fontSize: 7,
    marginBottom: 4,
    opacity: 0.7,
  },
  messageContent: {
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
  },
  loadingIndicator: {
    display: 'flex',
    gap: 4,
    padding: 8,
    alignSelf: 'flex-start',
  },
  typingDot: {
    width: 6,
    height: 6,
    background: 'var(--color-text-muted)',
    borderRadius: '50%',
    animation: 'typing 1s ease-in-out infinite',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 12px',
    background: 'rgba(239,68,68,0.2)',
    color: '#ef4444',
    fontSize: 8,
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
    padding: '8px 12px',
    paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
    borderTop: '2px solid var(--color-border)',
  },
  noSessionWarning: {
    flex: 1,
    textAlign: 'center',
    color: 'var(--color-text-muted)',
    fontSize: 8,
    padding: 8,
  },
  input: {
    flex: 1,
    padding: '10px 12px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 20,
    color: 'var(--color-text)',
    fontSize: 9,
    fontFamily: '"Press Start 2P", monospace',
    resize: 'none',
    outline: 'none',
  },
  sendButton: {
    width: 40,
    height: 40,
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: 'none',
    borderRadius: '50%',
    color: '#fff',
    fontSize: 16,
    cursor: 'pointer',
    transition: 'opacity 0.2s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};

export default SwarmMobileChat;
