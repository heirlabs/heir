import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Users, X, Circle } from 'lucide-react';
import { API } from '../../config';
import { VaultService } from '../../services/vault';

function QuickChatWidget() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socialProfile, setSocialProfile] = useState(null);

  useEffect(() => {
    // Check if user is logged in
    const user = VaultService.user;
    if (user) {
      initializeSocialProfile();
      fetchActiveUsers();
      fetchUnreadMessages();
    }
  }, []);

  const initializeSocialProfile = async () => {
    try {
      // Check if user has a social profile
      const response = await fetch(`${API.URL}/api/social/profile`, {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.needsSetup) {
        // Auto-create social profile for existing users
        const user = VaultService.user;
        const setupResponse = await fetch(`${API.URL}/api/social/profile/quick-setup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            displayName: user.profile?.firstName || 'Anonymous',
            handle: user.email?.split('@')[0] || `user${Date.now()}`,
            bio: 'HEIR member'
          })
        });
        
        if (setupResponse.ok) {
          const profile = await setupResponse.json();
          setSocialProfile(profile);
        }
      } else {
        setSocialProfile(data.profile);
      }
    } catch (err) {
      console.error('Error setting up social profile:', err);
    }
  };

  const fetchActiveUsers = async () => {
    try {
      const response = await fetch(`${API.URL}/api/social/users/active`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setActiveUsers(data.users || []);
      }
    } catch (err) {
      console.error('Error fetching active users:', err);
    }
  };

  const fetchUnreadMessages = async () => {
    try {
      const response = await fetch(`${API.URL}/api/messages/unread/count`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  };

  const startChat = (userId) => {
    navigate(`/community/messages/${userId}`);
    setIsOpen(false);
  };

  // Don't render if user is not logged in
  const user = VaultService.user;
  if (!user) return null;

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(207, 181, 59, 0.3)',
          zIndex: 999,
          transition: 'transform 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
        }}
      >
        <MessageCircle size={28} color="#000" />
        {unreadCount > 0 && (
          <div style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            background: '#ff4444',
            color: 'white',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: 'bold'
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </div>
        )}
      </button>

      {/* Chat Widget */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          bottom: '90px',
          right: '20px',
          width: '350px',
          height: '450px',
          background: 'var(--color-bg)',
          borderRadius: '16px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
          border: '1px solid var(--color-border)',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '16px',
            borderBottom: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <h3 style={{
              margin: 0,
              color: '#cfb53b',
              fontSize: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Users size={20} />
              Community Chat
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#888',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Active Users List */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px'
          }}>
            <p style={{
              color: '#888',
              fontSize: '14px',
              marginBottom: '16px'
            }}>
              Active members ({activeUsers.length})
            </p>

            {activeUsers.length === 0 ? (
              <div style={{
                textAlign: 'center',
                color: '#666',
                padding: '40px 20px'
              }}>
                <Users size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
                <p>No active members at the moment</p>
                <button
                  onClick={() => {
                    navigate('/community');
                    setIsOpen(false);
                  }}
                  style={{
                    marginTop: '16px',
                    background: 'rgba(207, 181, 59, 0.2)',
                    border: '1px solid rgba(207, 181, 59, 0.3)',
                    color: '#cfb53b',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  Browse Community
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {activeUsers.map(user => (
                  <div
                    key={user._id}
                    onClick={() => startChat(user._id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      background: 'var(--color-surface)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'background 0.2s ease',
                      border: '1px solid var(--color-border)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(207, 181, 59, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--color-surface)';
                    }}
                  >
                    {/* Avatar */}
                    <div style={{ position: 'relative' }}>
                      {user.socialProfile?.avatar ? (
                        <img
                          src={user.socialProfile.avatar}
                          alt=""
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#000',
                          fontWeight: 'bold'
                        }}>
                          {user.socialProfile?.displayName?.charAt(0) || '?'}
                        </div>
                      )}
                      {/* Online indicator */}
                      <Circle
                        size={10}
                        fill="#4caf50"
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          right: 0,
                          border: '2px solid #1a1a2e'
                        }}
                      />
                    </div>

                    {/* User info */}
                    <div style={{ flex: 1 }}>
                      <div style={{
                        color: 'var(--color-text)',
                        fontWeight: '500',
                        fontSize: '14px'
                      }}>
                        {user.socialProfile?.displayName || 'Anonymous'}
                      </div>
                      <div style={{
                        color: '#888',
                        fontSize: '12px'
                      }}>
                        @{user.socialProfile?.handle || 'user'}
                      </div>
                    </div>

                    {/* Chat icon */}
                    <MessageCircle size={16} color="#cfb53b" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{
            padding: '12px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'center'
          }}>
            <button
              onClick={() => {
                navigate('/community/messages');
                setIsOpen(false);
              }}
              style={{
                background: 'transparent',
                border: '1px solid rgba(207, 181, 59, 0.3)',
                color: '#cfb53b',
                padding: '8px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'background 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(207, 181, 59, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              View All Messages
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default QuickChatWidget;