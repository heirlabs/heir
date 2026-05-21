import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
  Send, ArrowLeft, MoreVertical, Phone, Video,
  Image, Paperclip, Smile, Check, CheckCheck,
  Search, Plus
} from 'lucide-react';
import { API } from '../../config';

function Messages() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (userId) {
      loadConversation(userId);
    }
  }, [userId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await fetch(`${API.URL}/api/messages/conversations`, {
        credentials: 'include'
      });
      const data = await response.json();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadConversation = async (otherUserId) => {
    try {
      // Get or create conversation
      const convResponse = await fetch(`${API.URL}/api/messages/conversation/${otherUserId}`, {
        credentials: 'include'
      });
      const convData = await convResponse.json();
      
      if (!convResponse.ok) {
        alert(convData.error || 'Cannot start conversation');
        navigate('/community/messages');
        return;
      }
      
      setActiveConversation(convData.conversation);
      
      // Load messages
      const msgResponse = await fetch(`${API.URL}/api/messages/${convData.conversation.conversationId}`, {
        credentials: 'include'
      });
      const msgData = await msgResponse.json();
      setMessages(msgData.messages || []);
    } catch (err) {
      console.error('Error loading conversation:', err);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;
    
    setSending(true);
    try {
      const response = await fetch(`${API.URL}/api/messages/${activeConversation.conversationId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ content: newMessage.trim() })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        fetchConversations(); // Update conversation list
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  // Conversation list view
  if (!userId) {
    return (
      <div style={styles.container}>
        <header style={styles.header}>
          <Link to="/community" style={styles.backLink}>← Community</Link>
          <h1 style={styles.title}>Messages</h1>
        </header>

        {loading ? (
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
          </div>
        ) : conversations.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>💬</div>
            <h3>No messages yet</h3>
            <p>Start a conversation with your connections</p>
            <Link to="/community/connections" style={styles.connectionsLink}>
              View Connections
            </Link>
          </div>
        ) : (
          <div style={styles.conversationList}>
            {conversations.map(conv => (
              <Link 
                key={conv._id}
                to={`/community/messages/${conv.otherUser._id}`}
                style={styles.conversationItem}
              >
                {conv.otherUser.socialProfile?.avatar ? (
                  <img 
                    src={conv.otherUser.socialProfile.avatar} 
                    alt="" 
                    style={styles.convAvatar} 
                  />
                ) : (
                  <div style={styles.convAvatarPlaceholder}>
                    {conv.otherUser.socialProfile?.displayName?.charAt(0) || '?'}
                  </div>
                )}
                <div style={styles.convInfo}>
                  <div style={styles.convHeader}>
                    <h3 style={styles.convName}>
                      {conv.otherUser.socialProfile?.displayName || 'Unknown'}
                    </h3>
                    {conv.lastMessage?.sentAt && (
                      <span style={styles.convTime}>
                        {formatTime(conv.lastMessage.sentAt)}
                      </span>
                    )}
                  </div>
                  <p style={{
                    ...styles.convPreview,
                    fontWeight: conv.unreadCount > 0 ? '600' : '400'
                  }}>
                    {conv.lastMessage?.content || 'No messages yet'}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <span style={styles.unreadBadge}>{conv.unreadCount}</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Chat view
  return (
    <div style={styles.chatContainer}>
      {/* Chat Header */}
      <header style={styles.chatHeader}>
        <button 
          style={styles.backButton}
          onClick={() => navigate('/community/messages')}
        >
          <ArrowLeft size={24} />
        </button>
        {activeConversation && (
          <Link 
            to={`/community/profile/${activeConversation.otherUser?.socialProfile?.handle}`}
            style={styles.chatHeaderInfo}
          >
            {activeConversation.otherUser?.socialProfile?.avatar ? (
              <img 
                src={activeConversation.otherUser.socialProfile.avatar} 
                alt="" 
                style={styles.chatAvatar} 
              />
            ) : (
              <div style={styles.chatAvatarPlaceholder}>
                {activeConversation.otherUser?.socialProfile?.displayName?.charAt(0) || '?'}
              </div>
            )}
            <div>
              <h2 style={styles.chatName}>
                {activeConversation.otherUser?.socialProfile?.displayName || 'Unknown'}
              </h2>
              <p style={styles.chatHandle}>
                @{activeConversation.otherUser?.socialProfile?.handle || 'unknown'}
              </p>
            </div>
          </Link>
        )}
      </header>

      {/* Messages */}
      <div style={styles.messagesContainer}>
        {messages.map((msg, index) => {
          const isOwn = msg.sender._id !== userId;
          const showAvatar = index === 0 || 
            messages[index - 1]?.sender._id !== msg.sender._id;
          
          return (
            <div 
              key={msg._id}
              style={{
                ...styles.messageRow,
                justifyContent: isOwn ? 'flex-end' : 'flex-start'
              }}
            >
              {!isOwn && showAvatar && (
                <div style={styles.msgAvatarPlaceholder}>
                  {msg.sender.profile?.firstName?.charAt(0) || '?'}
                </div>
              )}
              <div style={{
                ...styles.messageBubble,
                ...(isOwn ? styles.ownMessage : styles.otherMessage),
                marginLeft: !isOwn && !showAvatar ? '40px' : 0
              }}>
                <p style={styles.messageText}>{msg.content}</p>
                <div style={styles.messageFooter}>
                  <span style={styles.messageTime}>
                    {formatTime(msg.createdAt)}
                  </span>
                  {isOwn && (
                    msg.readAt ? (
                      <CheckCheck size={14} color="#34a853" />
                    ) : (
                      <Check size={14} color="#888" />
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={sendMessage} style={styles.inputContainer}>
        <div style={styles.inputWrapper}>
          <input
            type="text"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            style={styles.messageInput}
          />
          <button 
            type="submit"
            style={{
              ...styles.sendButton,
              opacity: newMessage.trim() && !sending ? 1 : 0.5
            }}
            disabled={!newMessage.trim() || sending}
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}

function formatTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  if (diff < 604800000) return date.toLocaleDateString('en-US', { weekday: 'short' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)'
  },
  header: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    borderBottom: '1px solid var(--color-border)'
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: 0
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '60px 0'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid rgba(207, 181, 59, 0.3)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#888'
  },
  emptyIcon: {
    fontSize: '3rem',
    marginBottom: '16px'
  },
  connectionsLink: {
    display: 'inline-block',
    marginTop: '16px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    borderRadius: '12px',
    color: '#000',
    textDecoration: 'none',
    fontWeight: '600'
  },
  conversationList: {
    padding: '0'
  },
  conversationItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px 20px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    borderBottom: '1px solid var(--color-border)',
    transition: 'background 0.2s'
  },
  convAvatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  convAvatarPlaceholder: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    fontWeight: '600',
    color: '#000'
  },
  convInfo: {
    flex: 1,
    minWidth: 0
  },
  convHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px'
  },
  convName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0
  },
  convTime: {
    fontSize: '0.75rem',
    color: '#888'
  },
  convPreview: {
    fontSize: '0.9rem',
    color: '#888',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  unreadBadge: {
    background: '#cfb53b',
    color: '#000',
    fontSize: '0.75rem',
    fontWeight: '600',
    borderRadius: '10px',
    padding: '2px 8px',
    minWidth: '20px',
    textAlign: 'center'
  },
  // Chat view styles
  chatContainer: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--color-bg)'
  },
  chatHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid var(--color-border)'
  },
  backButton: {
    background: 'none',
    border: 'none',
    color: 'var(--color-text)',
    cursor: 'pointer',
    padding: '8px'
  },
  chatHeaderInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    flex: 1
  },
  chatAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  chatAvatarPlaceholder: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1rem',
    fontWeight: '600',
    color: '#000'
  },
  chatName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0,
    color: 'var(--color-text)'
  },
  chatHandle: {
    fontSize: '0.8rem',
    color: '#888',
    margin: 0
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  messageRow: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '8px'
  },
  msgAvatarPlaceholder: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.8rem',
    color: 'var(--color-text)',
    flexShrink: 0
  },
  messageBubble: {
    maxWidth: '75%',
    padding: '10px 14px',
    borderRadius: '16px'
  },
  ownMessage: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    borderBottomRightRadius: '4px'
  },
  otherMessage: {
    background: 'var(--color-surface)',
    borderBottomLeftRadius: '4px'
  },
  messageText: {
    margin: 0,
    fontSize: '0.95rem',
    lineHeight: 1.4,
    color: 'var(--color-text)'
  },
  messageFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '4px',
    marginTop: '4px'
  },
  messageTime: {
    fontSize: '0.7rem',
    opacity: 0.7,
    color: 'var(--color-text)'
  },
  inputContainer: {
    padding: '12px 16px',
    background: 'var(--color-surface)',
    backdropFilter: 'blur(10px)',
    borderTop: '1px solid var(--color-border)'
  },
  inputWrapper: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },
  messageInput: {
    flex: 1,
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '24px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none'
  },
  sendButton: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    color: '#000',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 0.2s'
  }
};

export default Messages;

