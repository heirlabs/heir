/**
 * ActuarialChat Component
 * 
 * Conversational interface for interacting with the MORBID Actuarial AI.
 * Allows users to ask questions about life expectancy, estate planning,
 * and actuarial concepts.
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Loader2, 
  Bot, 
  User, 
  Sparkles,
  X,
  Trash2,
  Info,
  RefreshCw
} from 'lucide-react';
import { API } from '../../config';

const ActuarialChat = ({ profileId = null, onClose, isModal = false }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFilingModal, setShowFilingModal] = useState(false);
  const [filingLoading, setFilingLoading] = useState(false);
  const [filingError, setFilingError] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [filingForm, setFilingForm] = useState({
    policyholderFirstName: '',
    policyholderLastName: '',
    insurerName: '',
    policyType: 'term',
    coverageAmount: '',
    beneficiaryName: '',
    beneficiaryRelationship: '',
    beneficiaryPercent: '',
    state: '',
    consentGiven: false
  });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load chat history if profile exists
  useEffect(() => {
    if (profileId) {
      loadChatHistory();
    } else {
      // Add welcome message
      setMessages([{
        role: 'assistant',
        content: 'Hello! I\'m your actuarial AI assistant. I can help you with life expectancy calculations, estate planning questions, and risk assessments. How can I assist you today?',
        timestamp: new Date()
      }]);
    }
  }, [profileId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const updateIsMobile = () => setIsMobile(window.innerWidth < 700);
    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);
    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  // Dev bypass headers
  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadChatHistory = async () => {
    try {
      const response = await fetch(`${API.URL}/api/actuarial/chat/history/${profileId}`, {
        credentials: 'include',
        headers: getHeaders()
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages);
        } else {
          // Add welcome message if no history
          setMessages([{
            role: 'assistant',
            content: 'Hello! I can help you understand your actuarial profile and answer questions about life expectancy and estate planning.',
            timestamp: new Date()
          }]);
        }
      }
    } catch (err) {
      console.error('Error loading chat history:', err);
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
      const response = await fetch(`${API.URL}/api/actuarial/chat`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          profileId,
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        source: data.source
      }]);
    } catch (err) {
      console.error('Chat error:', err);
      setError('Failed to get response. Please try again.');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = async () => {
    if (!profileId) {
      setMessages([{
        role: 'assistant',
        content: 'Chat history cleared. How can I help you?',
        timestamp: new Date()
      }]);
      return;
    }

    try {
      await fetch(`${API.URL}/api/actuarial/chat/history/${profileId}`, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include'
      });
      setMessages([{
        role: 'assistant',
        content: 'Chat history cleared. How can I help you?',
        timestamp: new Date()
      }]);
    } catch (err) {
      console.error('Error clearing history:', err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const shouldOfferFiling = () => {
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (!lastUserMessage?.content) return false;
    const content = lastUserMessage.content.toLowerCase();
    return content.includes('insurance') || content.includes('policy') || content.includes('filing');
  };

  const handleCreateFilingDraft = async () => {
    setFilingError(null);
    if (!filingForm.insurerName || !filingForm.coverageAmount || !filingForm.beneficiaryName || !filingForm.state || !filingForm.consentGiven) {
      setFilingError('Please fill the required fields and consent.');
      return;
    }

    setFilingLoading(true);
    try {
      const policyholder =
        filingForm.policyholderFirstName || filingForm.policyholderLastName
          ? {
              firstName: filingForm.policyholderFirstName,
              lastName: filingForm.policyholderLastName
            }
          : undefined;

      const response = await fetch(`${API.URL}/api/actuarial/filings`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          profileId,
          jurisdiction: {
            country: 'usa',
            state: filingForm.state
          },
          filingData: {
            policyholder,
            insurer: { name: filingForm.insurerName },
            policyType: filingForm.policyType,
            coverageAmount: Number(filingForm.coverageAmount),
            beneficiaries: [{
              name: filingForm.beneficiaryName,
              relationship: filingForm.beneficiaryRelationship || undefined,
              percentage: filingForm.beneficiaryPercent ? Number(filingForm.beneficiaryPercent) : undefined
            }],
            consentGiven: true,
            consentTimestamp: new Date().toISOString()
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create filing draft');
      }

      const data = await response.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Filing draft created. Filing ID: ${data.filing?.id || 'unknown'}. You can review it in the filings section.`,
        timestamp: new Date()
      }]);
      setShowFilingModal(false);
    } catch (err) {
      console.error('Error creating filing draft:', err);
      setFilingError('Failed to create filing draft. Please try again.');
    } finally {
      setFilingLoading(false);
    }
  };

  // Suggested questions
  const suggestedQuestions = [
    'What factors affect life expectancy?',
    'How does smoking impact my estimate?',
    'What insurance coverage do I need?',
    'When should I update my estate plan?'
  ];

  const ChatContent = () => (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.botIcon}>
            <Bot size={20} />
          </div>
          <div>
            <h3 style={styles.headerTitle}>Actuarial AI Assistant</h3>
            <div style={styles.poweredBy}>
              <Sparkles size={12} />
              <span>Powered by MORBID AI</span>
            </div>
          </div>
        </div>
        <div style={styles.headerActions}>
          <button onClick={clearHistory} style={styles.iconButton} title="Clear history">
            <Trash2 size={18} />
          </button>
          {isModal && (
            <button onClick={onClose} style={styles.iconButton} title="Close">
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div style={styles.messagesContainer}>
        <AnimatePresence>
          {messages.map((msg, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{
                ...styles.messageWrapper,
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              {msg.role === 'assistant' && (
                <div style={styles.avatarBot}>
                  <Bot size={16} />
                </div>
              )}
              <div style={{
                ...styles.message,
                ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage)
              }}>
                <p style={styles.messageContent}>{msg.content}</p>
                {msg.source && (
                  <span style={styles.sourceTag}>
                    {msg.source === 'morbid_api' ? 'MORBID AI' : 
                     msg.source === 'huggingface' ? 'HuggingFace' : 'Local'}
                  </span>
                )}
              </div>
              {msg.role === 'user' && (
                <div style={styles.avatarUser}>
                  <User size={16} />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading indicator */}
        {loading && (
          <div style={styles.loadingWrapper}>
            <div style={styles.avatarBot}>
              <Bot size={16} />
            </div>
            <div style={styles.loadingBubble}>
              <Loader2 size={16} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div style={styles.errorMessage}>
            <Info size={16} />
            <span>{error}</span>
            <button onClick={() => setError(null)} style={styles.dismissError}>
              <X size={14} />
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested questions (show when chat is empty or just welcome) */}
      {messages.length <= 1 && (
        <div style={styles.suggestedSection}>
          <span style={styles.suggestedLabel}>Try asking:</span>
          <div style={styles.suggestedList}>
            {suggestedQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => {
                  setInput(q);
                  inputRef.current?.focus();
                }}
                style={styles.suggestedButton}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {shouldOfferFiling() && (
        <div style={styles.filingPrompt}>
          <div>
            <strong>Start a life insurance policy filing?</strong>
            <p style={styles.filingPromptText}>I can draft a filing using your inputs and actuarial context.</p>
          </div>
          <button onClick={() => setShowFilingModal(true)} style={styles.filingButton}>
            Create Filing Draft
          </button>
        </div>
      )}

      {/* Input */}
      <div style={styles.inputContainer}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask about life expectancy, estate planning, or actuarial concepts..."
          style={styles.input}
          rows={1}
          disabled={loading}
        />
        <button
          onClick={sendMessage}
          disabled={!input.trim() || loading}
          style={{
            ...styles.sendButton,
            opacity: !input.trim() || loading ? 0.5 : 1
          }}
        >
          {loading ? <Loader2 size={18} /> : <Send size={18} />}
        </button>
      </div>

      {/* Disclaimer */}
      <div style={styles.disclaimer}>
        <Info size={12} />
        <span>AI responses are for informational purposes only. Consult professionals for advice.</span>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={styles.modalOverlay}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={styles.modal}
        >
          <ChatContent />
          <AnimatePresence>
            {showFilingModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={styles.filingModalOverlay}
                onClick={(e) => e.target === e.currentTarget && setShowFilingModal(false)}
              >
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  style={styles.filingModal}
                >
                  <h3 style={styles.filingTitle}>Life Insurance Policy Filing</h3>
                  <div style={{
                    ...styles.filingGrid,
                    gridTemplateColumns: isMobile ? '1fr' : styles.filingGrid.gridTemplateColumns
                  }}>
                    <input
                      style={styles.filingInput}
                      placeholder="Policyholder first name"
                      value={filingForm.policyholderFirstName}
                      onChange={(e) => setFilingForm({ ...filingForm, policyholderFirstName: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="Policyholder last name"
                      value={filingForm.policyholderLastName}
                      onChange={(e) => setFilingForm({ ...filingForm, policyholderLastName: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="Insurer name *"
                      value={filingForm.insurerName}
                      onChange={(e) => setFilingForm({ ...filingForm, insurerName: e.target.value })}
                    />
                    <select
                      style={styles.filingInput}
                      value={filingForm.policyType}
                      onChange={(e) => setFilingForm({ ...filingForm, policyType: e.target.value })}
                    >
                      <option value="term">Term</option>
                      <option value="whole">Whole</option>
                      <option value="universal">Universal</option>
                      <option value="variable">Variable</option>
                      <option value="group">Group</option>
                    </select>
                    <input
                      style={styles.filingInput}
                      placeholder="Coverage amount (USD) *"
                      type="number"
                      value={filingForm.coverageAmount}
                      onChange={(e) => setFilingForm({ ...filingForm, coverageAmount: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="Beneficiary name *"
                      value={filingForm.beneficiaryName}
                      onChange={(e) => setFilingForm({ ...filingForm, beneficiaryName: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="Beneficiary relationship"
                      value={filingForm.beneficiaryRelationship}
                      onChange={(e) => setFilingForm({ ...filingForm, beneficiaryRelationship: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="Beneficiary %"
                      type="number"
                      value={filingForm.beneficiaryPercent}
                      onChange={(e) => setFilingForm({ ...filingForm, beneficiaryPercent: e.target.value })}
                    />
                    <input
                      style={styles.filingInput}
                      placeholder="State (e.g., CA) *"
                      value={filingForm.state}
                      onChange={(e) => setFilingForm({ ...filingForm, state: e.target.value.toUpperCase() })}
                      maxLength={2}
                    />
                  </div>
                  <label style={styles.filingConsent}>
                    <input
                      type="checkbox"
                      checked={filingForm.consentGiven}
                      onChange={(e) => setFilingForm({ ...filingForm, consentGiven: e.target.checked })}
                    />
                    <span>I consent to creating this filing draft</span>
                  </label>
                  {filingError && <div style={styles.filingError}>{filingError}</div>}
                  <div style={styles.filingActions}>
                    <button onClick={() => setShowFilingModal(false)} style={styles.filingCancel}>
                      Cancel
                    </button>
                    <button onClick={handleCreateFilingDraft} style={styles.filingSubmit} disabled={filingLoading}>
                      {filingLoading ? 'Creating...' : 'Create Draft'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    );
  }

  return <ChatContent />;
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--color-bg)',
    borderRadius: '16px',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid var(--color-border)',
    background: 'rgba(99, 102, 241, 0.05)'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  botIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff'
  },
  headerTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: 'var(--color-text)',
    margin: 0
  },
  poweredBy: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    color: '#a78bfa'
  },
  headerActions: {
    display: 'flex',
    gap: '8px'
  },
  iconButton: {
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '8px',
    padding: '8px',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  messageWrapper: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px'
  },
  avatarBot: {
    width: '32px',
    height: '32px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    flexShrink: 0
  },
  avatarUser: {
    width: '32px',
    height: '32px',
    borderRadius: '10px',
    background: 'rgba(99, 102, 241, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#6366f1',
    flexShrink: 0
  },
  message: {
    maxWidth: '75%',
    padding: '12px 16px',
    borderRadius: '16px',
    position: 'relative'
  },
  userMessage: {
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    borderBottomRightRadius: '4px',
    color: '#fff'
  },
  assistantMessage: {
    background: 'var(--color-surface)',
    borderBottomLeftRadius: '4px',
    color: 'var(--color-text)'
  },
  messageContent: {
    fontSize: '14px',
    lineHeight: 1.5,
    color: 'inherit',
    margin: 0,
    whiteSpace: 'pre-wrap'
  },
  sourceTag: {
    display: 'inline-block',
    marginTop: '8px',
    fontSize: '10px',
    color: 'var(--color-text-muted)',
    background: 'var(--color-surface)',
    padding: '2px 6px',
    borderRadius: '4px'
  },
  loadingWrapper: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px'
  },
  loadingBubble: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    color: 'var(--color-text-muted)',
    fontSize: '14px'
  },
  errorMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#f87171',
    fontSize: '13px'
  },
  dismissError: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    color: '#f87171',
    cursor: 'pointer',
    padding: '2px'
  },
  suggestedSection: {
    padding: '0 20px 16px'
  },
  suggestedLabel: {
    fontSize: '12px',
    color: 'var(--color-text-muted)',
    display: 'block',
    marginBottom: '10px'
  },
  suggestedList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  suggestedButton: {
    padding: '8px 14px',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '20px',
    color: '#818cf8',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  filingPrompt: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '12px 16px',
    margin: '0 20px 16px',
    background: 'rgba(99, 102, 241, 0.08)',
    border: '1px solid rgba(99, 102, 241, 0.25)',
    borderRadius: '12px',
    color: 'var(--color-text)'
  },
  filingPromptText: {
    margin: '4px 0 0 0',
    fontSize: '12px',
    color: 'var(--color-text-muted)'
  },
  filingButton: {
    padding: '8px 14px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '12px',
    cursor: 'pointer'
  },
  inputContainer: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    padding: '16px 20px',
    borderTop: '1px solid var(--color-border)'
  },
  input: {
    flex: 1,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '12px 16px',
    color: 'var(--color-text)',
    fontSize: '14px',
    resize: 'none',
    outline: 'none',
    minHeight: '48px',
    maxHeight: '120px',
    fontFamily: 'inherit'
  },
  sendButton: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 0.2s'
  },
  disclaimer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '10px 20px',
    background: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    fontSize: '11px'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modal: {
    width: '100%',
    maxWidth: '600px',
    height: '80vh',
    maxHeight: '700px',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
  },
  filingModalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1200,
    padding: '20px'
  },
  filingModal: {
    width: '100%',
    maxWidth: '520px',
    background: 'var(--color-bg-secondary)',
    borderRadius: '16px',
    padding: '20px',
    border: '1px solid rgba(99, 102, 241, 0.3)'
  },
  filingTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    color: 'var(--color-text)'
  },
  filingGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px'
  },
  filingInput: {
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    fontSize: '13px'
  },
  filingConsent: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '12px',
    fontSize: '12px',
    color: 'var(--color-text-muted)'
  },
  filingError: {
    marginTop: '10px',
    color: '#f87171',
    fontSize: '12px'
  },
  filingActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '16px'
  },
  filingCancel: {
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '8px 12px',
    color: 'var(--color-text)',
    cursor: 'pointer'
  },
  filingSubmit: {
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '10px',
    padding: '8px 12px',
    color: '#fff',
    cursor: 'pointer'
  }
};

// Add spin animation
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .spin {
    animation: spin 1s linear infinite;
  }
`;
document.head.appendChild(styleSheet);

export default ActuarialChat;

