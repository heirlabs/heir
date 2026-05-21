/**
 * VipCopilot Page
 * 
 * AI Copilot chat interface for VIP Professionals.
 * Includes voice input support and document context.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Send,
  Mic,
  MicOff,
  ChevronLeft,
  Loader2,
  Bot,
  User,
  AlertCircle,
  Info,
  FileText,
  Trash2,
  Copy,
  Check
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function VipCopilot() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [context, setContext] = useState({ jurisdiction: '', clientType: '' });
  const [showContext, setShowContext] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copied, setCopied] = useState(null);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    // Add welcome message
    setMessages([{
      role: 'assistant',
      content: `Welcome to the VIP Copilot! I'm here to help you with document drafting, research, and client workflow assistance.

**Important Reminders:**
- All outputs require your professional review before client delivery
- I am a decision-support tool only, not a replacement for your expertise
- Specify jurisdiction and context for better results

How can I assist you today?`,
      timestamp: new Date()
    }]);

    // Setup speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError('Voice input not supported in this browser');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API.VIP}/copilot/chat`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify({
          message: userMessage.content,
          sessionId,
          context: context.jurisdiction || context.clientType ? context : undefined
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to get response');
      }

      const data = await response.json();
      
      if (data.sessionId) {
        setSessionId(data.sessionId);
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(data.timestamp)
      }]);
    } catch (err) {
      console.error('Copilot error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: 'Chat cleared. How can I help you?',
      timestamp: new Date()
    }]);
    setSessionId(null);
  };

  const copyMessage = (content) => {
    navigator.clipboard.writeText(content);
    setCopied(content);
    setTimeout(() => setCopied(null), 2000);
  };

  const suggestedPrompts = [
    'Draft a basic will template for a single person',
    'What documents are needed for estate planning?',
    'Create a checklist for trust administration',
    'Summarize the key provisions of a revocable trust'
  ];

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <button onClick={() => navigate('/vip')} style={styles.backButton}>
            <ChevronLeft size={20} />
            Back to VIP
          </button>
          <div style={styles.headerRow}>
            <div style={styles.headerContent}>
              <div style={styles.headerIcon}>
                <MessageSquare size={24} color={GOLD} />
              </div>
              <div>
                <h1 style={styles.title}>VIP Copilot</h1>
                <p style={styles.subtitle}>AI-powered decision support</p>
              </div>
            </div>
            <div style={styles.headerActions}>
              <button 
                onClick={() => setShowContext(!showContext)} 
                style={styles.contextButton}
                title="Set context"
              >
                <Info size={18} />
              </button>
              <button 
                onClick={clearChat} 
                style={styles.clearButton}
                title="Clear chat"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        </header>

        {/* Context Panel */}
        <AnimatePresence>
          {showContext && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={styles.contextPanel}
            >
              <div style={styles.contextFields}>
                <div style={styles.contextField}>
                  <label style={styles.contextLabel}>Jurisdiction</label>
                  <input
                    type="text"
                    value={context.jurisdiction}
                    onChange={(e) => setContext(prev => ({ ...prev, jurisdiction: e.target.value }))}
                    placeholder="e.g., California, UK, Singapore"
                    style={styles.contextInput}
                  />
                </div>
                <div style={styles.contextField}>
                  <label style={styles.contextLabel}>Client Type</label>
                  <input
                    type="text"
                    value={context.clientType}
                    onChange={(e) => setContext(prev => ({ ...prev, clientType: e.target.value }))}
                    placeholder="e.g., Individual, Business owner"
                    style={styles.contextInput}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Disclaimer */}
        <div style={styles.disclaimer}>
          <AlertCircle size={16} />
          <span>
            Decision-support tool only. All outputs require professional review before client delivery.
          </span>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={styles.dismissButton}>×</button>
          </div>
        )}

        {/* Messages */}
        <div style={styles.messagesContainer}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                ...styles.message,
                ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage)
              }}
            >
              <div style={styles.messageHeader}>
                <div style={{
                  ...styles.messageIcon,
                  background: msg.role === 'user' 
                    ? 'rgba(207, 181, 59, 0.15)' 
                    : 'var(--color-surface)'
                }}>
                  {msg.role === 'user' ? (
                    <User size={16} color={GOLD} />
                  ) : (
                    <Bot size={16} />
                  )}
                </div>
                <span style={styles.messageRole}>
                  {msg.role === 'user' ? 'You' : 'VIP Copilot'}
                </span>
                {msg.role === 'assistant' && (
                  <button 
                    onClick={() => copyMessage(msg.content)}
                    style={styles.copyButton}
                    title="Copy response"
                  >
                    {copied === msg.content ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
              <div style={styles.messageContent}>
                {msg.content.split('\n').map((line, i) => {
                  if (line.startsWith('**') && line.endsWith('**')) {
                    return <p key={i} style={styles.boldText}>{line.replace(/\*\*/g, '')}</p>;
                  }
                  if (line.startsWith('- ')) {
                    return <p key={i} style={styles.listItem}>• {line.slice(2)}</p>;
                  }
                  return line && <p key={i} style={styles.paragraph}>{line}</p>;
                })}
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={styles.loadingMessage}
            >
              <Loader2 size={20} style={styles.messageSpinner} />
              <span>Thinking...</span>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions (when empty) */}
        {messages.length <= 1 && (
          <div style={styles.suggestions}>
            <p style={styles.suggestionsLabel}>Try asking:</p>
            <div style={styles.suggestionsList}>
              {suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => setInput(prompt)}
                  style={styles.suggestionButton}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div style={styles.inputArea}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask for help with document drafting, research, or client workflows..."
            style={styles.input}
            rows={1}
          />
          <div style={styles.inputActions}>
            <button
              onClick={toggleListening}
              style={{
                ...styles.voiceButton,
                background: isListening ? 'rgba(239, 68, 68, 0.15)' : 'var(--color-surface)',
                borderColor: isListening ? 'rgba(239, 68, 68, 0.3)' : 'var(--color-border)',
                color: isListening ? '#ef4444' : 'var(--color-text-muted)',
              }}
              title={isListening ? 'Stop listening' : 'Voice input'}
            >
              {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              style={{
                ...styles.sendButton,
                opacity: !input.trim() || loading ? 0.5 : 1,
              }}
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    maxWidth: '900px',
    margin: '0 auto',
    width: '100%',
    padding: 'clamp(1rem, 4vw, 2rem)',
  },
  header: {
    marginBottom: '1rem',
  },
  backButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginBottom: '12px',
    padding: '8px 0',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  headerIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: 'rgba(207, 181, 59, 0.12)',
    border: '1px solid rgba(207, 181, 59, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    margin: 0,
    fontSize: '1.4rem',
    fontWeight: 700,
  },
  subtitle: {
    margin: '2px 0 0',
    opacity: 0.7,
    fontSize: '0.9rem',
  },
  headerActions: {
    display: 'flex',
    gap: '8px',
  },
  contextButton: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    background: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: '#ef4444',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextPanel: {
    background: 'rgba(207, 181, 59, 0.06)',
    border: '1px solid rgba(207, 181, 59, 0.15)',
    borderRadius: '14px',
    padding: '16px',
    marginBottom: '1rem',
    overflow: 'hidden',
  },
  contextFields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  },
  contextField: {},
  contextLabel: {
    display: 'block',
    fontSize: '0.8rem',
    opacity: 0.7,
    marginBottom: '6px',
  },
  contextInput: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
  },
  disclaimer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    background: 'rgba(234, 179, 8, 0.08)',
    border: '1px solid rgba(234, 179, 8, 0.2)',
    borderRadius: '10px',
    fontSize: '0.85rem',
    color: 'rgba(234, 179, 8, 0.9)',
    marginBottom: '1rem',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '12px',
    marginBottom: '1rem',
    color: '#ef4444',
  },
  dismissButton: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0 4px',
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    marginBottom: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: '300px',
  },
  message: {
    padding: '16px',
    borderRadius: '14px',
    maxWidth: '85%',
  },
  userMessage: {
    background: 'rgba(207, 181, 59, 0.08)',
    border: '1px solid rgba(207, 181, 59, 0.15)',
    marginLeft: 'auto',
  },
  assistantMessage: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    marginRight: 'auto',
  },
  messageHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  messageIcon: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageRole: {
    fontSize: '0.85rem',
    fontWeight: 600,
    opacity: 0.8,
  },
  copyButton: {
    marginLeft: 'auto',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageContent: {},
  paragraph: {
    margin: '0 0 8px',
    lineHeight: 1.6,
    fontSize: '0.95rem',
  },
  boldText: {
    margin: '0 0 8px',
    fontWeight: 600,
    fontSize: '0.95rem',
  },
  listItem: {
    margin: '0 0 4px',
    paddingLeft: '8px',
    fontSize: '0.95rem',
    lineHeight: 1.5,
  },
  loadingMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '14px',
    maxWidth: '200px',
    color: 'var(--color-text-muted)',
  },
  messageSpinner: {
    animation: 'spin 1s linear infinite',
  },
  suggestions: {
    marginBottom: '1rem',
  },
  suggestionsLabel: {
    margin: '0 0 10px',
    fontSize: '0.85rem',
    opacity: 0.6,
  },
  suggestionsList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  suggestionButton: {
    padding: '10px 14px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    textAlign: 'left',
  },
  inputArea: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '12px 16px',
  },
  input: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text)',
    fontSize: '1rem',
    resize: 'none',
    outline: 'none',
    minHeight: '24px',
    maxHeight: '120px',
    lineHeight: 1.5,
  },
  inputActions: {
    display: 'flex',
    gap: '8px',
  },
  voiceButton: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    border: '1px solid',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
  sendButton: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: `linear-gradient(135deg, ${GOLD}, #e0c84a)`,
    border: 'none',
    color: '#0a0a0a',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
};
