import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Shield, Activity, CheckCircle, AlertTriangle, Clock, Users, Zap } from 'lucide-react';
import { API } from '../../config';

export default function RealTimeVaultStatus({ vaults, onVaultUpdate }) {
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [realTimeData, setRealTimeData] = useState({});
  const [lastUpdate, setLastUpdate] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const isConnectingRef = useRef(false);
  const subscribedVaultsRef = useRef(new Set()); // Track which vaults we've subscribed to
  const isMountedRef = useRef(true);

  // WebSocket connection management
  useEffect(() => {
    isMountedRef.current = true;
    
    // Only connect if not already connected or connecting
    if (!wsRef.current && !isConnectingRef.current) {
      connectWebSocket();
    }
    
    return () => {
      isMountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      isConnectingRef.current = false;
      subscribedVaultsRef.current.clear();
    };
  }, []);

  const connectWebSocket = useCallback(() => {
    // Prevent multiple simultaneous connection attempts
    if (isConnectingRef.current || wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      isConnectingRef.current = true;

      // Use secure WebSocket in production, regular in development
      // Use API URL host instead of window.location.host for cross-domain backend
      const apiUrl = new URL(API.URL);
      const wsProtocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${apiUrl.host}/api/ws/vault-status`;
      
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        if (!isMountedRef.current) return;
        
        console.log('WebSocket connected');
        isConnectingRef.current = false;
        setConnectionStatus('connected');
        
        // Subscribe to vault updates for each vault (only if not already subscribed)
        vaults.forEach(vault => {
          if (!subscribedVaultsRef.current.has(vault.id) && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
              type: 'subscribe',
              vaultId: vault.id
            }));
            subscribedVaultsRef.current.add(vault.id);
          }
        });
      };

      wsRef.current.onmessage = (event) => {
        if (!isMountedRef.current) return;
        
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onclose = () => {
        if (!isMountedRef.current) return;
        
        console.log('WebSocket disconnected');
        isConnectingRef.current = false;
        subscribedVaultsRef.current.clear(); // Clear subscriptions on disconnect
        setConnectionStatus('disconnected');
        
        // Attempt to reconnect after 5 seconds
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        reconnectTimeoutRef.current = setTimeout(() => {
          if (isMountedRef.current && (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED)) {
            connectWebSocket();
          }
        }, 5000);
      };

      wsRef.current.onerror = (error) => {
        if (!isMountedRef.current) return;
        
        console.error('WebSocket error:', error);
        isConnectingRef.current = false;
        setConnectionStatus('error');
      };

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      isConnectingRef.current = false;
      if (isMountedRef.current) {
        setConnectionStatus('error');
      }
    }
  }, [vaults]);

  // Track processed message IDs to prevent duplicates
  const processedMessagesRef = useRef(new Set());
  const MAX_PROCESSED_MESSAGES = 100; // Limit to prevent memory leak

  const handleWebSocketMessage = useCallback((data) => {
    if (!isMountedRef.current) return;
    
    // Generate a unique ID for this message to prevent duplicate processing
    const messageId = data.messageId || `${data.type}-${data.vaultId}-${data.timestamp || Date.now()}`;
    
    // Skip if we've already processed this message
    if (processedMessagesRef.current.has(messageId)) {
      return;
    }
    
    // Add to processed messages and trim if needed
    processedMessagesRef.current.add(messageId);
    if (processedMessagesRef.current.size > MAX_PROCESSED_MESSAGES) {
      const arr = Array.from(processedMessagesRef.current);
      processedMessagesRef.current = new Set(arr.slice(-MAX_PROCESSED_MESSAGES / 2));
    }
    
    setLastUpdate(new Date());
    
    switch (data.type) {
      case 'vault_status_update':
        setRealTimeData(prev => ({
          ...prev,
          [data.vaultId]: {
            ...prev[data.vaultId],
            status: data.status,
            lastActivity: data.lastActivity,
            beneficiaryCount: data.beneficiaryCount,
            assetValue: data.assetValue
          }
        }));
        
        // Notify parent component of vault update
        if (onVaultUpdate) {
          onVaultUpdate(data.vaultId, data);
        }
        break;

      case 'beneficiary_claim':
        setRealTimeData(prev => ({
          ...prev,
          [data.vaultId]: {
            ...prev[data.vaultId],
            recentClaim: {
              beneficiary: data.beneficiary,
              amount: data.amount,
              timestamp: data.timestamp
            }
          }
        }));
        break;

      case 'activity_update':
        setRealTimeData(prev => ({
          ...prev,
          [data.vaultId]: {
            ...prev[data.vaultId],
            activities: [
              ...(prev[data.vaultId]?.activities || []).slice(0, 4), // Keep last 5
              {
                type: data.activityType,
                description: data.description,
                timestamp: data.timestamp,
                severity: data.severity
              }
            ].slice(-5)
          }
        }));
        break;
    }
  }, [onVaultUpdate]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="status-icon active" />;
      case 'inactive':
        return <Clock className="status-icon inactive" />;
      case 'warning':
        return <AlertTriangle className="status-icon warning" />;
      case 'draft':
        return <CheckCircle className="status-icon draft" style={{ color: '#10b981' }} />;
      default:
        return <Shield className="status-icon unknown" />;
    }
  };

  const getConnectionIndicator = () => {
    const indicators = {
      connected: { icon: <Zap size={14} />, text: 'Live', className: 'connected' },
      disconnected: { icon: <Clock size={14} />, text: 'Offline', className: 'disconnected' },
      error: { icon: <AlertTriangle size={14} />, text: 'Error', className: 'error' }
    };

    const indicator = indicators[connectionStatus] || indicators.disconnected;

    return (
      <div className={`connection-indicator ${indicator.className}`}>
        {indicator.icon}
        <span>{indicator.text}</span>
        {lastUpdate && (
          <span className="last-update">
            Updated {new Date(lastUpdate).toLocaleTimeString()}
          </span>
        )}
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.title}>
          <Activity size={20} />
          Real-Time Status
        </div>
        {getConnectionIndicator()}
      </div>

      <div style={styles.vaultGrid}>
        {vaults.map(vault => {
          const realtimeData = realTimeData[vault.id] || {};
          
          // Check if this is a draft (no deployed contract) - drafts shouldn't show real-time financial data
          // A vault is a draft if: no contractAddress AND status is 'draft' or undefined
          const isDraft = !vault.contractAddress && (realtimeData.status === 'draft' || !realtimeData.status || realtimeData.status === 'active');
          
          // For drafts, ignore mock realtime data that doesn't make sense
          const showRealTimeValues = !isDraft && realtimeData.assetValue != null;
          
          return (
            <div key={vault.id} style={styles.vaultCard}>
              <div style={styles.vaultHeader}>
                <div style={styles.vaultName}>
                  {getStatusIcon(isDraft ? 'draft' : (realtimeData.status || vault.status || 'draft'))}
                  <span>{vault.name || `Vault ${vault.id.slice(0, 6)}`}</span>
                </div>
                <div style={{
                  ...styles.vaultValue,
                  color: showRealTimeValues ? '#10b981' : '#6b7280'
                }}>
                  {showRealTimeValues
                    ? `$${realtimeData.assetValue || vault.totalValue}`
                    : 'Draft'
                  }
                </div>
              </div>

              <div style={styles.vaultStats}>
                <div style={styles.stat}>
                  <Users size={16} />
                  <span>
                    {showRealTimeValues
                      ? `${realtimeData.beneficiaryCount || vault.beneficiaryCount || 0} beneficiaries`
                      : 'Configure in builder'
                    }
                  </span>
                </div>
                <div style={styles.stat}>
                  <Clock size={16} />
                  <span>
                    Last activity: {
                      vault.lastUpdated 
                        ? new Date(vault.lastUpdated).toLocaleDateString()
                        : 'N/A'
                    }
                  </span>
                </div>
              </div>

              {/* Only show claims/activities for deployed contracts, not drafts */}
              {showRealTimeValues && (
                <>
                  {realtimeData.recentClaim && (
                    <div style={styles.recentClaim}>
                      <div style={styles.claimAlert}>
                        <AlertTriangle size={16} />
                        <span>Recent Claim</span>
                      </div>
                      <div style={styles.claimDetails}>
                        {realtimeData.recentClaim.beneficiary} claimed ${realtimeData.recentClaim.amount}
                      </div>
                    </div>
                  )}

                  {realtimeData.activities && realtimeData.activities.length > 0 && (
                    <div style={styles.activityFeed}>
                      <div style={styles.activityTitle}>Recent Activity</div>
                      {realtimeData.activities.map((activity, index) => (
                        <div 
                          key={index} 
                          style={{
                            ...styles.activityItem,
                            ...styles[`severity${activity.severity || 'info'}`]
                          }}
                        >
                          <div style={styles.activityText}>{activity.description}</div>
                          <div style={styles.activityTime}>
                            {new Date(activity.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {vaults.length === 0 && (
        <div style={styles.emptyState}>
          <Shield size={48} style={{ opacity: 0.3 }} />
          <p>No vaults to monitor</p>
          <p style={{ opacity: 0.7, fontSize: '14px' }}>Create a vault to see real-time status updates</p>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '24px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '18px',
    fontWeight: '600',
    color: '#1a1a2e'
  },
  vaultGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '16px'
  },
  vaultCard: {
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '16px',
    backgroundColor: '#f9fafb'
  },
  vaultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px'
  },
  vaultName: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: '500'
  },
  vaultValue: {
    fontWeight: '600',
    color: '#10b981',
    fontSize: '16px'
  },
  vaultStats: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '12px'
  },
  stat: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '14px',
    color: '#6b7280'
  },
  recentClaim: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    padding: '8px',
    marginBottom: '12px'
  },
  claimAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#dc2626'
  },
  claimDetails: {
    fontSize: '13px',
    color: '#991b1b',
    marginTop: '4px'
  },
  activityFeed: {
    borderTop: '1px solid #e5e7eb',
    paddingTop: '12px'
  },
  activityTitle: {
    fontSize: '14px',
    fontWeight: '500',
    marginBottom: '8px',
    color: '#374151'
  },
  activityItem: {
    padding: '6px 8px',
    borderRadius: '4px',
    fontSize: '13px',
    marginBottom: '4px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  activityText: {
    flex: 1
  },
  activityTime: {
    opacity: 0.7,
    fontSize: '11px'
  },
  severityinfo: {
    backgroundColor: '#eff6ff',
    color: '#1d4ed8'
  },
  severitywarning: {
    backgroundColor: '#fffbeb',
    color: '#d97706'
  },
  severityerror: {
    backgroundColor: '#fef2f2',
    color: '#dc2626'
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#6b7280'
  },
  // Status icon styles
  'status-icon': {
    width: '16px',
    height: '16px'
  },
  // Connection indicator styles
  connectionIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '12px',
    border: '1px solid'
  },
  connected: {
    backgroundColor: '#d1fae5',
    borderColor: '#10b981',
    color: '#065f46'
  },
  disconnected: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    color: '#374151'
  },
  error: {
    backgroundColor: '#fef2f2',
    borderColor: '#f87171',
    color: '#dc2626'
  },
  lastUpdate: {
    marginLeft: '8px',
    opacity: 0.7
  }
};

// Add CSS for status icons
const statusIconStyles = `
  .status-icon.active {
    color: #10b981;
  }
  .status-icon.inactive {
    color: #f59e0b;
  }
  .status-icon.warning {
    color: #ef4444;
  }
  .status-icon.draft {
    color: #10b981;
  }
  .status-icon.unknown {
    color: #6b7280;
  }
`;

if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = statusIconStyles;
  if (!document.head.querySelector('[data-realtime-vault-status]')) {
    styleSheet.setAttribute('data-realtime-vault-status', 'true');
    document.head.appendChild(styleSheet);
  }
}