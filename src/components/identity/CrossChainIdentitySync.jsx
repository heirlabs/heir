import React, { useState, useCallback } from 'react';
import { Globe, CheckCircle, XCircle, Loader, RefreshCw, ArrowRightLeft, Clock } from 'lucide-react';
import { identityBridge, CHAIN_CONFIG, SYNC_STATUS } from '../../services/identity/identity-bridge';

const STATUS_DISPLAY = {
  [SYNC_STATUS.pending]: { color: '#9ca3af', label: 'Not Synced', icon: Clock },
  [SYNC_STATUS.syncing]: { color: '#6366f1', label: 'Syncing...', icon: Loader },
  [SYNC_STATUS.synced]: { color: '#10b981', label: 'Synced', icon: CheckCircle },
  [SYNC_STATUS.failed]: { color: '#ef4444', label: 'Failed', icon: XCircle },
  [SYNC_STATUS.stale]: { color: '#f59e0b', label: 'Stale', icon: Clock },
};

const CHAIN_ICONS = {
  1: '/assets/chains/ethereum.svg',
  137: '/assets/chains/polygon.svg',
  8453: '/assets/chains/base.svg',
  42161: '/assets/chains/arbitrum.svg',
};

const CrossChainIdentitySync = ({ identity, syncStatus, onRefresh }) => {
  const [syncing, setSyncing] = useState({});
  const [error, setError] = useState(null);

  const handleSync = useCallback(async (chainId) => {
    setSyncing(prev => ({ ...prev, [chainId]: true }));
    setError(null);

    await identityBridge.syncIdentity(
      {
        address: identity.address,
        displayName: identity?.displayName,
        verificationLevel: identity?.verificationLevel,
        credentials: identity?.credentials || [],
      },
      chainId
    );

    setSyncing(prev => ({ ...prev, [chainId]: false }));
    onRefresh?.();
  }, [identity, onRefresh]);

  const handleSyncAll = useCallback(async () => {
    setError(null);
    const chains = Object.keys(CHAIN_CONFIG).map(Number);

    for (const chainId of chains) {
      setSyncing(prev => ({ ...prev, [chainId]: true }));
      try {
        await identityBridge.syncIdentity(
          {
            address: identity.address,
            displayName: identity?.displayName,
            verificationLevel: identity?.verificationLevel,
            credentials: identity?.credentials || [],
          },
          chainId
        );
      } catch (err) {
        setError(`Failed to sync to ${CHAIN_CONFIG[chainId].name}: ${err.message}`);
      } finally {
        setSyncing(prev => ({ ...prev, [chainId]: false }));
      }
    }

    onRefresh?.();
  }, [identity, onRefresh]);

  const chains = syncStatus?.chains || {};

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h3 style={{ color: '#f3f4f6', fontSize: '1.1rem', margin: '0 0 4px 0' }}>Cross-Chain Sync</h3>
          <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: 0 }}>
            Synchronize your identity across multiple blockchains.
          </p>
        </div>
        <button
          onClick={handleSyncAll}
          disabled={Object.values(syncing).some(Boolean)}
          style={{
            padding: '0.5rem 1rem', borderRadius: '10px',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            background: 'rgba(99, 102, 241, 0.1)',
            color: '#a5b4fc', fontSize: '0.8rem', fontWeight: 500,
            cursor: Object.values(syncing).some(Boolean) ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '6px',
          }}
        >
          <ArrowRightLeft size={14} /> Sync All
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: '0.75rem 1rem', borderRadius: '10px',
          background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
          marginBottom: '1rem', fontSize: '0.85rem', color: '#fca5a5',
        }}>
          {error}
        </div>
      )}

      {/* Chain cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {Object.entries(CHAIN_CONFIG).map(([chainIdStr, config]) => {
          const chainId = parseInt(chainIdStr, 10);
          const chainStatus = chains[chainId] || { status: SYNC_STATUS.pending };
          const statusDisplay = STATUS_DISPLAY[chainStatus.status] || STATUS_DISPLAY[SYNC_STATUS.pending];
          const StatusIcon = statusDisplay.icon;
          const isSyncing = syncing[chainId];

          return (
            <div
              key={chainId}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '1rem 1.25rem', borderRadius: '12px',
                background: 'rgba(17, 24, 39, 0.4)',
                border: `1px solid ${chainStatus.status === SYNC_STATUS.synced ? 'rgba(16, 185, 129, 0.2)' : 'rgba(107, 114, 128, 0.2)'}`,
                transition: 'all 0.15s ease',
              }}
            >
              {/* Chain info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  background: 'rgba(107, 114, 128, 0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  overflow: 'hidden',
                }}>
                  {CHAIN_ICONS[chainId] ? (
                    <img
                      src={CHAIN_ICONS[chainId]}
                      alt={config.name}
                      style={{ width: '24px', height: '24px' }}
                      onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = `<span style="color:#9ca3af;font-size:0.8rem;font-weight:600">${config.name[0]}</span>`; }}
                    />
                  ) : (
                    <Globe size={18} color="#9ca3af" />
                  )}
                </div>
                <div>
                  <div style={{ color: '#f3f4f6', fontSize: '0.9rem', fontWeight: 500 }}>{config.name}</div>
                  <div style={{ color: '#6b7280', fontSize: '0.7rem', marginTop: '2px' }}>
                    Chain ID: {chainId}
                  </div>
                </div>
              </div>

              {/* Status and actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {/* Status badge */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '4px',
                  padding: '4px 10px', borderRadius: '999px',
                  fontSize: '0.7rem', fontWeight: 600,
                  background: `${statusDisplay.color}15`,
                  color: statusDisplay.color,
                }}>
                  <StatusIcon
                    size={12}
                    style={chainStatus.status === SYNC_STATUS.syncing || isSyncing ? { animation: 'spin 1s linear infinite' } : undefined}
                  />
                  {isSyncing ? 'Syncing...' : statusDisplay.label}
                </div>

                {/* Last synced */}
                {chainStatus.lastSynced && (
                  <div style={{ color: '#4b5563', fontSize: '0.65rem' }}>
                    {new Date(chainStatus.lastSynced).toLocaleDateString()}
                  </div>
                )}

                {/* Sync button */}
                <button
                  onClick={() => handleSync(chainId)}
                  disabled={isSyncing}
                  style={{
                    padding: '6px 12px', borderRadius: '8px',
                    border: `1px solid ${isSyncing ? 'rgba(107, 114, 128, 0.2)' : 'rgba(99, 102, 241, 0.3)'}`,
                    background: isSyncing ? 'rgba(107, 114, 128, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                    color: isSyncing ? '#6b7280' : '#a5b4fc',
                    fontSize: '0.75rem', fontWeight: 500,
                    cursor: isSyncing ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '4px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {isSyncing ? (
                    <Loader size={12} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <RefreshCw size={12} />
                  )}
                  Sync
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Linked identities */}
      {syncStatus?.linkedIdentities && syncStatus.linkedIdentities.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h4 style={{ color: '#d1d5db', fontSize: '0.9rem', marginBottom: '0.75rem' }}>Linked Identities</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {syncStatus.linkedIdentities.map((linked, i) => (
              <div
                key={i}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.75rem 1rem', borderRadius: '10px',
                  background: 'rgba(17, 24, 39, 0.3)',
                  border: '1px solid rgba(107, 114, 128, 0.15)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: '#10b981',
                  }} />
                  <span style={{ color: '#d1d5db', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                    {linked.address ? `${linked.address.slice(0, 6)}...${linked.address.slice(-4)}` : 'Unknown'}
                  </span>
                </div>
                <span style={{ color: '#6b7280', fontSize: '0.75rem' }}>
                  {CHAIN_CONFIG[linked.chainId]?.name || `Chain ${linked.chainId}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CrossChainIdentitySync;
