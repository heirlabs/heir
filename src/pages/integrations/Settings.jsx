import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { API } from '../../config';
import { getIntegrationsAuthHeaders } from '../../services/integrations';
import { 
  ArrowLeft, Settings as SettingsIcon, RefreshCw, Unlink, 
  CheckCircle, AlertCircle, Clock, Loader2, ExternalLink,
  Play, Pause, Trash2
} from 'lucide-react';

/**
 * Integration Settings
 * Manage connected integrations and sync settings
 */
export default function IntegrationsSettings() {
  const navigate = useNavigate();
  const { provider } = useParams();
  const [connections, setConnections] = useState([]);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);

  useEffect(() => {
    loadConnections();
  }, []);

  useEffect(() => {
    if (provider && connections.length > 0) {
      const conn = connections.find(c => c.pluginSlug === provider);
      if (conn) {
        loadConnectionDetails(conn.connectionId);
      }
    }
  }, [provider, connections]);

  const loadConnections = async () => {
    try {
      setLoading(true);
      const res = await fetch(API.PLUGINS_USER_INSTALLED, {
        credentials: 'include',
        headers: getIntegrationsAuthHeaders()
      });
      const data = await res.json();
      
      if (data.success) {
        setConnections(data.data || []);
      }
    } catch (err) {
      console.error('Failed to load connections:', err);
      setError('Failed to load connections');
    } finally {
      setLoading(false);
    }
  };

  const loadConnectionDetails = async (connectionId) => {
    try {
      const res = await fetch(`${API.PLUGINS}/user/connections/${connectionId}`, {
        credentials: 'include',
        headers: getIntegrationsAuthHeaders()
      });
      const data = await res.json();
      
      if (data.success) {
        setSelectedConnection(data.data);
      }
    } catch (err) {
      console.error('Failed to load connection details:', err);
    }
  };

  const handleConnect = async (pluginSlug) => {
    try {
      const res = await fetch(`${API.INTEGRATIONS}/${pluginSlug}/oauth/start`, {
        credentials: 'include',
        headers: getIntegrationsAuthHeaders()
      });
      const data = await res.json();
      
      if (data.success && data.data.authorizationUrl) {
        // Open OAuth flow in new window
        window.open(data.data.authorizationUrl, '_blank', 'width=600,height=700');
      } else {
        setError(data.error?.message || 'Failed to start connection');
      }
    } catch (err) {
      console.error('Connect failed:', err);
      setError('Failed to start connection');
    }
  };

  const handleDisconnect = async (pluginSlug) => {
    if (!confirm('Are you sure you want to disconnect this integration?')) return;
    
    try {
      setDisconnecting(pluginSlug);
      
      const res = await fetch(`${API.INTEGRATIONS}/${pluginSlug}/disconnect`, {
        method: 'POST',
        credentials: 'include',
        headers: getIntegrationsAuthHeaders()
      });
      const data = await res.json();
      
      if (data.success) {
        await loadConnections();
        if (selectedConnection?.pluginSlug === pluginSlug) {
          setSelectedConnection(null);
        }
      } else {
        setError(data.error?.message || 'Failed to disconnect');
      }
    } catch (err) {
      console.error('Disconnect failed:', err);
      setError('Failed to disconnect integration');
    } finally {
      setDisconnecting(null);
    }
  };

  const handleSync = async (pluginSlug) => {
    try {
      setSyncing(pluginSlug);
      
      const res = await fetch(`${API.INTEGRATIONS}/${pluginSlug}/sync`, {
        method: 'POST',
        credentials: 'include',
        headers: getIntegrationsAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          syncType: 'incremental'
        })
      });
      const data = await res.json();
      
      if (data.success) {
        // Refresh connection status
        await loadConnections();
      } else {
        setError(data.error?.message || 'Failed to start sync');
      }
    } catch (err) {
      console.error('Sync failed:', err);
      setError('Failed to start sync');
    } finally {
      setSyncing(null);
    }
  };

  const handleUninstall = async (pluginSlug) => {
    if (!confirm('Are you sure you want to uninstall this integration? This will disconnect and remove all settings.')) return;
    
    try {
      const res = await fetch(`${API.PLUGINS}/${pluginSlug}/uninstall`, {
        method: 'POST',
        credentials: 'include',
        headers: getIntegrationsAuthHeaders()
      });
      const data = await res.json();
      
      if (data.success) {
        await loadConnections();
        if (selectedConnection?.pluginSlug === pluginSlug) {
          setSelectedConnection(null);
        }
        navigate('/integrations/settings');
      } else {
        setError(data.error?.message || 'Failed to uninstall');
      }
    } catch (err) {
      console.error('Uninstall failed:', err);
      setError('Failed to uninstall integration');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      connected: { bg: 'bg-green-500/20', text: 'text-green-400', icon: CheckCircle },
      disconnected: { bg: 'bg-gray-500/20', text: 'text-gray-400', icon: Unlink },
      error: { bg: 'bg-red-500/20', text: 'text-red-400', icon: AlertCircle },
      pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: Clock },
      requires_reauth: { bg: 'bg-orange-500/20', text: 'text-orange-400', icon: AlertCircle }
    };
    const style = styles[status] || styles.disconnected;
    const Icon = style.icon;
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs ${style.bg} ${style.text}`}>
        <Icon className="w-3 h-3" />
        {status?.replace(/_/g, ' ')}
      </span>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      {/* Header */}
      <div className="backdrop-blur-xl" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--glass-surface)' }}>
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/integrations/marketplace')}
              className="p-2 rounded-lg transition-colors hover:opacity-70"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold">Connected Integrations</h1>
              <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
                Manage your connected apps and sync settings
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-red-300">{error}</span>
            <button onClick={() => setError(null)} className="ml-auto" style={{ color: 'var(--color-text-muted)' }}>×</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#cfb53b]" />
          </div>
        ) : connections.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
              <SettingsIcon className="w-8 h-8" style={{ color: 'var(--color-text-subtle)' }} />
            </div>
            <h3 className="text-lg font-medium mb-2">No Integrations Installed</h3>
            <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
              Browse the marketplace to install your first integration
            </p>
            <button
              onClick={() => navigate('/integrations/marketplace')}
              className="px-6 py-3 bg-[#cfb53b] hover:bg-[#d4be4f] text-black rounded-lg font-medium transition-colors"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Connections List */}
            <div className="lg:col-span-1">
              <div className="rounded-xl overflow-hidden" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <div className="p-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <h3 className="font-medium">Installed Integrations</h3>
                </div>
                <div style={{ borderColor: 'var(--color-border)' }} className="divide-y">
                  {connections.map(conn => (
                    <button
                      key={conn.connectionId}
                      onClick={() => {
                        navigate(`/integrations/settings/${conn.pluginSlug}`);
                        loadConnectionDetails(conn.connectionId);
                      }}
                      className="w-full p-4 text-left transition-colors"
                      style={{
                        background: selectedConnection?.connectionId === conn.connectionId ? 'var(--color-surface)' : 'transparent'
                      }}
                    >
                      <div className="flex items-center gap-3">
                        {conn.plugin?.icons?.small ? (
                          <img src={conn.plugin.icons.small} alt="" className="w-10 h-10 rounded-lg" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#cfb53b]/20 flex items-center justify-center">
                            {conn.plugin?.name?.charAt(0) || '?'}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{conn.plugin?.name || conn.pluginSlug}</p>
                          <div className="mt-1">{getStatusBadge(conn.status)}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Connection Details */}
            <div className="lg:col-span-2">
              {selectedConnection ? (
                <ConnectionDetails
                  connection={selectedConnection}
                  onConnect={() => handleConnect(selectedConnection.pluginSlug)}
                  onDisconnect={() => handleDisconnect(selectedConnection.pluginSlug)}
                  onSync={() => handleSync(selectedConnection.pluginSlug)}
                  onUninstall={() => handleUninstall(selectedConnection.pluginSlug)}
                  syncing={syncing === selectedConnection.pluginSlug}
                  disconnecting={disconnecting === selectedConnection.pluginSlug}
                  getStatusBadge={getStatusBadge}
                />
              ) : (
                <div className="rounded-xl p-8 text-center" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <p style={{ color: 'var(--color-text-muted)' }}>Select an integration to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ConnectionDetails({ 
  connection, 
  onConnect, 
  onDisconnect, 
  onSync, 
  onUninstall,
  syncing,
  disconnecting,
  getStatusBadge 
}) {
  const isConnected = connection.status === 'connected';
  const needsReauth = connection.status === 'requires_reauth';

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-xl p-6" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            {connection.plugin?.icons?.large ? (
              <img src={connection.plugin.icons.large} alt="" className="w-16 h-16 rounded-xl" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#cfb53b]/20 flex items-center justify-center text-2xl">
                {connection.plugin?.name?.charAt(0)}
              </div>
            )}
            <div>
              <h2 className="text-xl font-semibold">{connection.plugin?.name}</h2>
              <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>{connection.plugin?.shortDescription}</p>
              <div className="mt-2">{getStatusBadge(connection.status)}</div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          {isConnected ? (
            <>
              <button
                onClick={onSync}
                disabled={syncing}
                className="flex items-center gap-2 px-4 py-2 bg-[#cfb53b] hover:bg-[#d4be4f] text-black rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {syncing ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                onClick={onDisconnect}
                disabled={disconnecting}
                className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
              >
                <Unlink className="w-4 h-4" />
                Disconnect
              </button>
            </>
          ) : (
            <button
              onClick={onConnect}
              className="flex items-center gap-2 px-4 py-2 bg-[#cfb53b] hover:bg-[#d4be4f] text-black rounded-lg font-medium transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              {needsReauth ? 'Reconnect' : 'Connect'}
            </button>
          )}
        </div>

        {/* Error Display */}
        {connection.error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-sm text-red-300">{connection.error.message}</p>
          </div>
        )}
      </div>

      {/* Sync Status */}
      {isConnected && (
        <div className="rounded-xl p-6" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <h3 className="font-medium mb-4">Sync Status</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Last Sync</p>
              <p className="font-medium">
                {connection.syncState?.lastSyncAt 
                  ? new Date(connection.syncState.lastSyncAt).toLocaleString()
                  : 'Never'}
              </p>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Status</p>
              <p className="font-medium capitalize">{connection.syncState?.status || 'Idle'}</p>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Records Synced</p>
              <p className="font-medium">{connection.syncState?.stats?.totalRecordsSynced || 0}</p>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Errors</p>
              <p className="font-medium">{connection.syncState?.stats?.errors || 0}</p>
            </div>
          </div>
        </div>
      )}

      {/* Capabilities */}
      {connection.capabilities?.length > 0 && (
        <div className="rounded-xl p-6" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <h3 className="font-medium mb-4">Capabilities</h3>
          <div className="flex flex-wrap gap-2">
            {connection.capabilities.map(cap => (
              <span 
                key={cap}
                className="px-3 py-1.5 rounded-full text-sm"
                style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}
              >
                {cap.replace(/_/g, ' ').replace(':', ' • ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Danger Zone */}
      <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6">
        <h3 className="font-medium text-red-400 mb-2">Danger Zone</h3>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Uninstalling will remove this integration and all its data.
        </p>
        <button
          onClick={onUninstall}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Uninstall Integration
        </button>
      </div>
    </div>
  );
}
