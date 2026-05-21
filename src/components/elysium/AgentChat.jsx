import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, User, Bot } from 'lucide-react';
import { API } from '../../config';
import './styles.css';

const AgentChat = ({ onProfileComplete }) => {
  const MotionDiv = motion.div;
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Welcome. I am the Elysium Architect. I am here to guide you in designing a farewell that honors your life and spirit. To begin, may I ask: when you think of the journey after life, what images or feelings come to mind?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API.URL}/api/elysium`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [...messages, userMsg],
          userContext: {
            timestamp: new Date().toISOString(),
            sessionId: sessionStorage.getItem('elysium-session') || generateSessionId()
          }
        })
      });

      if (!response.ok) {
        throw new Error(`API responded with status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      let aiContent = data.message.content;

      // Check for ACTION block
      const actionRegex = /\|\|\|ACTION:(.*?)\|\|\|/s;
      const match = aiContent.match(actionRegex);

      if (match) {
        const actionJson = match[1];
        try {
          const action = JSON.parse(actionJson);
          if (action.type === 'COMPLETE_PROFILE') {
            // Remove the action block from display
            aiContent = aiContent.replace(actionRegex, '').trim();
            onProfileComplete(action.profile);
          }
        } catch (e) {
          console.error("Failed to parse action JSON", e);
        }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: aiContent }]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage = error.message.includes('VENICE_API_KEY') 
        ? "The Architect's connection to the eternal archives is not configured. Please ensure Venice AI is properly set up."
        : "I apologize, I seem to be having trouble connecting to the archives. Please try again.";
      setMessages(prev => [...prev, { role: 'assistant', content: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Generate a unique session ID for tracking conversation context
  const generateSessionId = () => {
    const id = `elysium-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('elysium-session', id);
    return id;
  };

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      background: 'transparent',
      display: 'flex',
      flexDirection: 'column'
    }}>

      <div className="elysium-scrollbar" style={{
        flex: 1,
        overflowY: 'auto',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem'
      }} ref={scrollRef}>
        {messages.map((msg, i) => (
          <MotionDiv
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: 'flex',
              gap: '0.75rem',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row'
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              background: msg.role === 'user' ? 'var(--color-surface)' : 'rgba(16, 185, 129, 0.2)'
            }}>
              {msg.role === 'user' ? <User size={14} style={{ color: 'var(--color-text)' }} /> : <Bot size={14} color="#10b981" />}
            </div>
            <div style={{
              padding: '0.75rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              lineHeight: '1.5',
              maxWidth: '80%',
              background: msg.role === 'user' ? 'var(--color-bg-secondary)' : 'var(--color-surface)',
              color: msg.role === 'user' ? 'var(--color-text)' : 'var(--color-text)',
              border: msg.role === 'user' ? 'none' : '1px solid var(--color-border)'
            }}>
              {msg.content}
            </div>
          </MotionDiv>
        ))}
        {isLoading && (
          <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem' }}>
             <div style={{
               width: '8px',
               height: '8px',
               background: 'rgba(16, 185, 129, 0.5)',
               borderRadius: '50%',
               animation: 'bounce 1.4s infinite'
             }} />
             <div style={{
               width: '8px',
               height: '8px',
               background: 'rgba(16, 185, 129, 0.5)',
               borderRadius: '50%',
               animation: 'bounce 1.4s infinite 0.2s'
             }} />
             <div style={{
               width: '8px',
               height: '8px',
               background: 'rgba(16, 185, 129, 0.5)',
               borderRadius: '50%',
               animation: 'bounce 1.4s infinite 0.4s'
             }} />
          </div>
        )}
      </div>

      <div style={{
        padding: '1rem',
        background: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)'
      }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Type your response..."
            style={{
              width: '100%',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '24px',
              padding: '0.75rem 3rem 0.75rem 1rem',
              color: 'var(--color-text)',
              fontSize: '0.875rem',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = '#10b981'}
            onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
          />
          <button 
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            style={{
              position: 'absolute',
              right: '0.5rem',
              top: '50%',
              transform: 'translateY(-50%)',
              padding: '0.5rem',
              borderRadius: '50%',
              background: isLoading || !input.trim() ? 'var(--color-surface)' : 'var(--color-surface-strong)',
              color: 'var(--color-text)',
              border: 'none',
              cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !input.trim() ? 0.5 : 1,
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => {
              if (!isLoading && input.trim()) {
                e.target.style.background = 'rgba(16, 185, 129, 0.2)';
              }
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--color-surface)';
            }}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AgentChat;

