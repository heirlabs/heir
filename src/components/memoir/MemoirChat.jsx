import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const MemoirChat = ({ agentName }) => {
  const displayName = agentName || 'Your Memoir';
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello, I am ${displayName}. How would you like to reflect today?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Update greeting if agentName changes
  useEffect(() => {
    if (agentName && messages.length === 1 && messages[0].role === 'assistant') {
      setMessages([{
        role: 'assistant',
        content: `Hello, I am ${agentName}. How would you like to reflect today?`,
      }]);
    }
  }, [agentName]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const userMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setSending(true);
    setError('');
    try {
      const csrfHeaders = await CsrfService.getHeaders(true);
      const headers = {
        'Content-Type': 'application/json',
        ...csrfHeaders,
      };
      const response = await fetch(`${API.URL}/api/memoir/chat`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ message: userMessage.content }),
      });
      const data = await response.json();
      if (!response.ok) {
        // If CSRF error, try to refresh token and retry once
        if (response.status === 403 && data.code === 'CSRF_VALIDATION_FAILED') {
          await CsrfService.initialize();
          const retryHeaders = await CsrfService.getHeaders(true);
          const retryResponse = await fetch(`${API.URL}/api/memoir/chat`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', ...retryHeaders },
            body: JSON.stringify({ message: userMessage.content }),
          });
          const retryData = await retryResponse.json();
          if (!retryResponse.ok) {
            throw new Error(retryData.error || 'Failed to send message');
          }
          const retryReply =
            retryData?.response?.message?.content ||
            'I have received your message and will reflect on it.';
          setMessages((prev) => [...prev, { role: 'assistant', content: retryReply }]);
          return;
        }
        throw new Error(data.error || 'Failed to send message');
      }
      const reply =
        data?.response?.message?.content ||
        'I have received your message and will reflect on it.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Sparkles size={18} />
        <h3 style={styles.title}>Chat with {displayName}</h3>
      </div>
      <div style={styles.chatBody}>
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            style={{
              ...styles.message,
              ...(message.role === 'user' ? styles.userMessage : styles.agentMessage),
            }}
          >
            {message.content}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {error && <p style={styles.error}>{error}</p>}
      <div style={styles.inputRow}>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Share a thought..."
          style={styles.input}
        />
        <button type="button" onClick={sendMessage} disabled={sending} style={styles.send}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1.25rem',
    color: 'var(--color-text)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  title: {
    margin: 0,
  },
  chatBody: {
    maxHeight: '260px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  message: {
    padding: '0.6rem 0.75rem',
    borderRadius: '10px',
    fontSize: '0.9rem',
    lineHeight: 1.4,
  },
  userMessage: {
    alignSelf: 'flex-end',
    background: 'rgba(207,181,59,0.25)',
    color: 'var(--color-text)',
  },
  agentMessage: {
    alignSelf: 'flex-start',
    background: 'var(--color-surface)',
  },
  inputRow: {
    display: 'flex',
    gap: '0.5rem',
  },
  input: {
    flex: 1,
    minHeight: '48px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    padding: '0.5rem 0.75rem',
    resize: 'vertical',
  },
  send: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)',
    border: 'none',
    borderRadius: '10px',
    padding: '0.6rem',
    color: '#0a0a0a',
    cursor: 'pointer',
  },
  error: {
    color: '#ff6b6b',
    margin: 0,
  },
};

export default MemoirChat;
