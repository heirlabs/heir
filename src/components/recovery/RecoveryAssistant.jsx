import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Send, Loader, User, Bot, Sparkles,
  Lightbulb, HelpCircle, ArrowRight, DollarSign
} from 'lucide-react';
import recoveryService from '../../services/recovery';

const SUGGESTED_PROMPTS = [
  {
    icon: HelpCircle,
    text: 'What steps should I take first?',
    category: 'getting_started'
  },
  {
    icon: Lightbulb,
    text: 'How do I file an unclaimed property claim?',
    category: 'unclaimed_property'
  },
  {
    icon: Lightbulb,
    text: 'What documents do I need for insurance claims?',
    category: 'documentation'
  },
  {
    icon: Lightbulb,
    text: 'How long does the recovery process take?',
    category: 'timeline'
  }
];

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: '500px',
    maxHeight: '700px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1.25rem',
    borderBottom: '1px solid var(--color-border)'
  },
  headerIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  headerSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  creditsInfo: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.75rem',
    borderRadius: '12px',
    background: 'rgba(207, 181, 59, 0.1)',
    fontSize: '0.8rem',
    color: '#cfb53b'
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  messageWrapper: {
    display: 'flex',
    gap: '0.75rem',
    maxWidth: '85%'
  },
  messageWrapperUser: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse'
  },
  messageWrapperAssistant: {
    alignSelf: 'flex-start'
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  avatarUser: {
    background: 'rgba(59, 130, 246, 0.2)'
  },
  avatarAssistant: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)'
  },
  messageBubble: {
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    fontSize: '0.9rem',
    lineHeight: 1.5
  },
  messageBubbleUser: {
    background: 'rgba(59, 130, 246, 0.2)',
    color: 'var(--color-text)',
    borderBottomRightRadius: '4px'
  },
  messageBubbleAssistant: {
    background: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    borderBottomLeftRadius: '4px'
  },
  typingIndicator: {
    display: 'flex',
    gap: '0.25rem',
    padding: '0.5rem'
  },
  typingDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--color-surface-strong)'
  },
  suggestionsContainer: {
    padding: '1rem 1.25rem',
    borderTop: '1px solid var(--color-border)'
  },
  suggestionsTitle: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.75rem'
  },
  suggestionsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  suggestionChip: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    transition: 'all 0.2s ease'
  },
  inputContainer: {
    display: 'flex',
    gap: '0.75rem',
    padding: '1rem 1.25rem',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-surface)'
  },
  input: {
    flex: 1,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    resize: 'none'
  },
  sendButton: {
    width: '44px',
    height: '44px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendButtonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed'
  },
  welcomeMessage: {
    textAlign: 'center',
    padding: '2rem'
  },
  welcomeIcon: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.2) 0%, rgba(184, 134, 11, 0.1) 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  welcomeTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.5rem'
  },
  welcomeText: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    maxWidth: '300px',
    margin: '0 auto'
  },
  actionLink: {
    color: '#cfb53b',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    marginTop: '0.5rem'
  }
};

function RecoveryAssistant({ caseId, caseData, creditsAvailable = 0, onAction }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const creditCost = 1;
  const hasEnoughCredits = creditsAvailable >= creditCost;

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendMessage = async (text) => {
    if (!text.trim() || !hasEnoughCredits) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: text
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await recoveryService.chatWithAssistant(caseId, {
        message: text,
        context: {
          caseData,
          previousMessages: messages.slice(-10)
        }
      });

      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.message,
        suggestions: response.suggestions,
        actions: response.actions
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: 'I apologize, but I encountered an error. Please try again or rephrase your question.',
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleSuggestionClick = (prompt) => {
    sendMessage(prompt.text);
  };

  const handleActionClick = (action) => {
    if (onAction) {
      onAction(action);
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>
          <Bot size={20} color="#000" />
        </div>
        <div>
          <div style={styles.headerTitle}>Recovery Assistant</div>
          <div style={styles.headerSubtitle}>AI-powered guidance for asset recovery</div>
        </div>
        <div style={styles.creditsInfo}>
          <DollarSign size={14} />
          {creditsAvailable} credits
        </div>
      </div>

      {/* Messages */}
      <div style={styles.messagesContainer}>
        {messages.length === 0 && (
          <div style={styles.welcomeMessage}>
            <div style={styles.welcomeIcon}>
              <Sparkles size={32} color="#cfb53b" />
            </div>
            <div style={styles.welcomeTitle}>How can I help you today?</div>
            <div style={styles.welcomeText}>
              I can guide you through the asset recovery process, answer questions about claims,
              and help you understand your options.
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              style={{
                ...styles.messageWrapper,
                ...(message.role === 'user' ? styles.messageWrapperUser : styles.messageWrapperAssistant)
              }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div style={{
                ...styles.avatar,
                ...(message.role === 'user' ? styles.avatarUser : styles.avatarAssistant)
              }}>
                {message.role === 'user' ? (
                  <User size={16} color="#3b82f6" />
                ) : (
                  <Bot size={16} color="#000" />
                )}
              </div>
              <div>
                <div style={{
                  ...styles.messageBubble,
                  ...(message.role === 'user' ? styles.messageBubbleUser : styles.messageBubbleAssistant),
                  ...(message.isError ? { borderColor: 'rgba(239, 68, 68, 0.3)' } : {})
                }}>
                  {message.content}
                </div>

                {/* Action Links */}
                {message.actions && message.actions.length > 0 && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {message.actions.map((action, idx) => (
                      <motion.span
                        key={idx}
                        style={styles.actionLink}
                        whileHover={{ opacity: 0.8 }}
                        onClick={() => handleActionClick(action)}
                      >
                        {action.label}
                        <ArrowRight size={14} />
                      </motion.span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing Indicator */}
        {isLoading && (
          <motion.div
            style={{ ...styles.messageWrapper, ...styles.messageWrapperAssistant }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div style={{ ...styles.avatar, ...styles.avatarAssistant }}>
              <Bot size={16} color="#000" />
            </div>
            <div style={{ ...styles.messageBubble, ...styles.messageBubbleAssistant }}>
              <div style={styles.typingIndicator}>
                <motion.div
                  style={styles.typingDot}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                />
                <motion.div
                  style={styles.typingDot}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                />
                <motion.div
                  style={styles.typingDot}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length === 0 && (
        <div style={styles.suggestionsContainer}>
          <div style={styles.suggestionsTitle}>Suggested Questions</div>
          <div style={styles.suggestionsGrid}>
            {SUGGESTED_PROMPTS.map((prompt, idx) => {
              const Icon = prompt.icon;
              return (
                <motion.button
                  key={idx}
                  style={styles.suggestionChip}
                  whileHover={{ background: 'var(--color-border)', borderColor: 'rgba(207, 181, 59, 0.3)' }}
                  onClick={() => handleSuggestionClick(prompt)}
                >
                  <Icon size={14} />
                  {prompt.text}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Input */}
      <div style={styles.inputContainer}>
        <textarea
          ref={inputRef}
          style={styles.input}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={hasEnoughCredits ? "Ask me anything about asset recovery..." : "Insufficient credits"}
          disabled={!hasEnoughCredits}
          rows={1}
        />
        <motion.button
          style={{
            ...styles.sendButton,
            ...(!inputValue.trim() || isLoading || !hasEnoughCredits ? styles.sendButtonDisabled : {})
          }}
          whileHover={inputValue.trim() && !isLoading && hasEnoughCredits ? { scale: 1.05 } : {}}
          whileTap={inputValue.trim() && !isLoading && hasEnoughCredits ? { scale: 0.95 } : {}}
          onClick={() => sendMessage(inputValue)}
          disabled={!inputValue.trim() || isLoading || !hasEnoughCredits}
        >
          {isLoading ? (
            <Loader size={20} color="#000" className="animate-spin" />
          ) : (
            <Send size={20} color="#000" />
          )}
        </motion.button>
      </div>
    </div>
  );
}

export default RecoveryAssistant;
