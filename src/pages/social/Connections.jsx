import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, UserPlus, UserCheck, UserX, 
  MessageCircle, Search, Filter, Check, X,
  ChevronRight, Clock
} from 'lucide-react';
import { API } from '../../config';

function Connections() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('connections');
  const [connections, setConnections] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [connectionsRes, pendingRes] = await Promise.all([
        fetch(`${API.URL}/api/social/connections`, { credentials: 'include' }),
        fetch(`${API.URL}/api/social/connections/pending`, { credentials: 'include' })
      ]);
      
      const connectionsData = await connectionsRes.json();
      const pendingData = await pendingRes.json();
      
      setConnections(connectionsData.connections || []);
      setPendingRequests(pendingData.requests || []);
    } catch (err) {
      console.error('Error fetching connections:', err);
    } finally {
      setLoading(false);
    }
  };

  const acceptRequest = async (connectionId) => {
    try {
      const response = await fetch(`${API.URL}/api/social/connections/${connectionId}/accept`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Error accepting request:', err);
    }
  };

  const rejectRequest = async (connectionId) => {
    try {
      const response = await fetch(`${API.URL}/api/social/connections/${connectionId}/reject`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (response.ok) {
        setPendingRequests(prev => prev.filter(r => r.connectionId !== connectionId));
      }
    } catch (err) {
      console.error('Error rejecting request:', err);
    }
  };

  const removeConnection = async (connectionId) => {
    if (!confirm('Remove this connection?')) return;
    
    try {
      const response = await fetch(`${API.URL}/api/social/connections/${connectionId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      
      if (response.ok) {
        setConnections(prev => prev.filter(c => c.connectionId !== connectionId));
      }
    } catch (err) {
      console.error('Error removing connection:', err);
    }
  };

  const filteredConnections = connections.filter(c => 
    c.socialProfile?.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.socialProfile?.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <Link to="/community" style={styles.backLink}>← Community</Link>
        <h1 style={styles.title}>Connections</h1>
      </header>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button 
          style={{
            ...styles.tab,
            ...(activeTab === 'connections' && styles.tabActive)
          }}
          onClick={() => setActiveTab('connections')}
        >
          <Users size={18} />
          Connections
          <span style={styles.tabCount}>{connections.length}</span>
        </button>
        <button 
          style={{
            ...styles.tab,
            ...(activeTab === 'pending' && styles.tabActive)
          }}
          onClick={() => setActiveTab('pending')}
        >
          <Clock size={18} />
          Pending
          {pendingRequests.length > 0 && (
            <span style={styles.tabBadge}>{pendingRequests.length}</span>
          )}
        </button>
      </div>

      {/* Search (for connections) */}
      {activeTab === 'connections' && (
        <div style={styles.searchContainer}>
          <Search size={18} color="#888" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search connections..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
        </div>
      ) : activeTab === 'connections' ? (
        <div style={styles.list}>
          {filteredConnections.length === 0 ? (
            <div style={styles.emptyState}>
              <Users size={48} color="#888" />
              <h3>No connections yet</h3>
              <p>Start connecting with other members</p>
              <button 
                style={styles.discoverButton}
                onClick={() => navigate('/community/discover')}
              >
                <Search size={18} />
                Discover Members
              </button>
            </div>
          ) : (
            filteredConnections.map(connection => (
              <div key={connection.connectionId} style={styles.connectionCard}>
                <Link 
                  to={`/community/profile/${connection.socialProfile?.handle}`}
                  style={styles.connectionInfo}
                >
                  {connection.socialProfile?.avatar ? (
                    <img 
                      src={connection.socialProfile.avatar} 
                      alt="" 
                      style={styles.avatar} 
                    />
                  ) : (
                    <div style={styles.avatarPlaceholder}>
                      {connection.socialProfile?.displayName?.charAt(0) || '?'}
                    </div>
                  )}
                  <div style={styles.connectionDetails}>
                    <h3 style={styles.connectionName}>
                      {connection.socialProfile?.displayName || 'Unknown'}
                    </h3>
                    <p style={styles.connectionHandle}>
                      @{connection.socialProfile?.handle || 'unknown'}
                    </p>
                  </div>
                </Link>
                <div style={styles.connectionActions}>
                  <button 
                    style={styles.actionButton}
                    onClick={() => navigate(`/community/messages/${connection.user._id}`)}
                    title="Message"
                  >
                    <MessageCircle size={18} />
                  </button>
                  <button 
                    style={styles.actionButtonDanger}
                    onClick={() => removeConnection(connection.connectionId)}
                    title="Remove"
                  >
                    <UserX size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div style={styles.list}>
          {pendingRequests.length === 0 ? (
            <div style={styles.emptyState}>
              <UserPlus size={48} color="#888" />
              <h3>No pending requests</h3>
              <p>Connection requests will appear here</p>
            </div>
          ) : (
            pendingRequests.map(request => (
              <div key={request.connectionId} style={styles.requestCard}>
                <Link 
                  to={`/community/profile/${request.socialProfile?.handle}`}
                  style={styles.requestInfo}
                >
                  {request.socialProfile?.avatar ? (
                    <img 
                      src={request.socialProfile.avatar} 
                      alt="" 
                      style={styles.avatar} 
                    />
                  ) : (
                    <div style={styles.avatarPlaceholder}>
                      {request.socialProfile?.displayName?.charAt(0) || '?'}
                    </div>
                  )}
                  <div style={styles.requestDetails}>
                    <h3 style={styles.connectionName}>
                      {request.socialProfile?.displayName || 'Unknown'}
                    </h3>
                    <p style={styles.connectionHandle}>
                      @{request.socialProfile?.handle || 'unknown'}
                    </p>
                    {request.message && (
                      <p style={styles.requestMessage}>"{request.message}"</p>
                    )}
                    <p style={styles.requestTime}>
                      {new Date(request.requestedAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
                <div style={styles.requestActions}>
                  <button 
                    style={styles.acceptButton}
                    onClick={() => acceptRequest(request.connectionId)}
                  >
                    <Check size={18} />
                    Accept
                  </button>
                  <button 
                    style={styles.rejectButton}
                    onClick={() => rejectRequest(request.connectionId)}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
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
    gap: '8px'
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
  tabs: {
    display: 'flex',
    gap: '8px',
    padding: '0 20px',
    marginBottom: '16px'
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'var(--color-surface)',
    border: '1px solid transparent',
    borderRadius: '10px',
    color: '#888',
    fontSize: '0.9rem',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  tabActive: {
    background: 'rgba(207, 181, 59, 0.15)',
    borderColor: 'rgba(207, 181, 59, 0.3)',
    color: '#cfb53b'
  },
  tabCount: {
    fontSize: '0.8rem',
    opacity: 0.7
  },
  tabBadge: {
    background: '#ea4335',
    color: 'var(--color-text)',
    fontSize: '0.75rem',
    fontWeight: '600',
    borderRadius: '10px',
    padding: '2px 8px'
  },
  searchContainer: {
    position: 'relative',
    padding: '0 20px',
    marginBottom: '16px'
  },
  searchIcon: {
    position: 'absolute',
    left: '36px',
    top: '50%',
    transform: 'translateY(-50%)'
  },
  searchInput: {
    width: '100%',
    padding: '12px 12px 12px 44px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box'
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
  list: {
    padding: '0 20px 20px'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#888'
  },
  discoverButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '16px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '12px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  connectionCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    marginBottom: '12px',
    border: '1px solid var(--color-border)'
  },
  connectionInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    flex: 1
  },
  avatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  avatarPlaceholder: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    fontWeight: '600',
    color: '#000'
  },
  connectionDetails: {
    flex: 1
  },
  connectionName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0
  },
  connectionHandle: {
    fontSize: '0.85rem',
    color: '#888',
    margin: '2px 0 0 0'
  },
  connectionActions: {
    display: 'flex',
    gap: '8px'
  },
  actionButton: {
    padding: '10px',
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '10px',
    color: 'var(--color-text)',
    cursor: 'pointer'
  },
  actionButtonDanger: {
    padding: '10px',
    background: 'rgba(234, 67, 53, 0.1)',
    border: 'none',
    borderRadius: '10px',
    color: '#ea4335',
    cursor: 'pointer'
  },
  requestCard: {
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    marginBottom: '12px',
    border: '1px solid var(--color-border)'
  },
  requestInfo: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    marginBottom: '12px'
  },
  requestDetails: {
    flex: 1
  },
  requestMessage: {
    fontSize: '0.9rem',
    color: '#aaa',
    margin: '8px 0 0 0',
    fontStyle: 'italic'
  },
  requestTime: {
    fontSize: '0.8rem',
    color: '#666',
    margin: '4px 0 0 0'
  },
  requestActions: {
    display: 'flex',
    gap: '8px'
  },
  acceptButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flex: 1,
    padding: '10px 16px',
    background: 'linear-gradient(135deg, #34a853 0%, #2d9249 100%)',
    border: 'none',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: '500',
    cursor: 'pointer',
    justifyContent: 'center'
  },
  rejectButton: {
    padding: '10px 16px',
    background: 'rgba(234, 67, 53, 0.1)',
    border: '1px solid rgba(234, 67, 53, 0.3)',
    borderRadius: '10px',
    color: '#ea4335',
    cursor: 'pointer'
  }
};

export default Connections;

