import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, RefreshCw, Loader, Users, Link2, Award, Globe } from 'lucide-react';
import { useAccount } from 'wagmi';
import IdentityCredentialCard from './IdentityCredentialCard';
import IdentityVerificationFlow from './IdentityVerificationFlow';
import CrossChainIdentitySync from './CrossChainIdentitySync';
import ZKProofGenerator from './ZKProofGenerator';
import { identityRegistry } from '../../services/identity/identity-registry';
import { identityBridge, CHAIN_CONFIG } from '../../services/identity/identity-bridge';

const TABS = [
  { id: 'credentials', label: 'Credentials', icon: Shield },
  { id: 'attestations', label: 'Attestations', icon: Award },
  { id: 'cross-chain', label: 'Cross-Chain', icon: Globe },
  { id: 'proofs', label: 'ZK Proofs', icon: Link2 },
];

const IdentityDashboard = () => {
  const { address, isConnected } = useAccount();
  const [activeTab, setActiveTab] = useState('credentials');
  const [identity, setIdentity] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [attestations, setAttestations] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showVerificationFlow, setShowVerificationFlow] = useState(false);

  const loadData = useCallback(async () => {
    if (!address) return;

    const [identityData, attestationsData, syncData] = await Promise.allSettled([
      identityRegistry.lookupIdentity(address),
      identityRegistry.getAttestations(address),
      identityBridge.getSyncStatus({ address }),
    ]);

    if (identityData.status === 'fulfilled') setIdentity(identityData.value);
    if (attestationsData.status === 'fulfilled') setAttestations(attestationsData.value || []);
    if (syncData.status === 'fulfilled') setSyncStatus(syncData.value);

    if (identityData.value?.credentials) {
      setCredentials(identityData.value.credentials);
    }

    setLoading(false);
  }, [address]);

  useEffect(() => {
    if (isConnected && address) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [isConnected, address, loadData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    identityRegistry.clearCache();
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleCredentialMinted = useCallback(async (result) => {
    setShowVerificationFlow(false);
    setCredentials(prev => [...prev, {
      ...result,
      isRevoked: false,
      attestationCount: 0,
      issuedAt: result.issuedDate || new Date().toISOString(),
    }]);
    await loadData();
  }, [loadData]);

  if (!isConnected) {
    return (
      <div style={{ padding: '3rem 2rem', textAlign: 'center' }}>
        <div style={{
          width: '64px', height: '64px', borderRadius: '50%',
          background: 'rgba(99, 102, 241, 0.1)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem',
        }}>
          <Shield size={28} color="#6366f1" />
        </div>
        <h2 style={{ color: '#f3f4f6', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Decentralized Identity</h2>
        <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Connect your wallet to manage your identity credentials.</p>
      </div>
    );
  }

  if (showVerificationFlow) {
    return (
      <IdentityVerificationFlow
        onComplete={handleCredentialMinted}
        onCancel={() => setShowVerificationFlow(false)}
      />
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem', color: '#9ca3af', gap: '8px' }}>
        <Loader size={20} style={{ animation: 'spin 1s linear infinite' }} /> Loading identity data...
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ color: '#f3f4f6', fontSize: '1.5rem', margin: 0 }}>Identity Dashboard</h2>
          <p style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '4px' }}>
            {identity?.displayName || `${address.slice(0, 6)}...${address.slice(-4)}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            style={{
              padding: '0.5rem', borderRadius: '10px',
              border: '1px solid rgba(107, 114, 128, 0.3)', background: 'transparent',
              color: '#9ca3af', cursor: refreshing ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center',
            }}
          >
            <RefreshCw size={18} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          </button>
          <button
            onClick={() => setShowVerificationFlow(true)}
            style={{
              padding: '0.5rem 1rem', borderRadius: '10px', border: 'none',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: '#fff', fontSize: '0.85rem', fontWeight: 600,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
            }}
          >
            <Plus size={16} /> New Credential
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
        {[
          { icon: Shield, label: 'Credentials', value: credentials.length, color: '#6366f1' },
          { icon: Award, label: 'Attestations', value: attestations.length, color: '#10b981' },
          { icon: Globe, label: 'Chains', value: syncStatus ? Object.values(syncStatus.chains || {}).filter(c => c.status === 'synced').length : 0, color: '#f59e0b' },
          { icon: Users, label: 'Linked', value: syncStatus?.linkedIdentities?.length || 0, color: '#ec4899' },
        ].map(stat => {
          const StatIcon = stat.icon;
          return (
            <div key={stat.label} style={{
              background: `${stat.color}10`, border: `1px solid ${stat.color}30`,
              borderRadius: '12px', padding: '1rem', textAlign: 'center',
            }}>
              <StatIcon size={20} color={stat.color} style={{ marginBottom: '6px' }} />
              <div style={{ color: '#f3f4f6', fontSize: '1.25rem', fontWeight: 700 }}>{stat.value}</div>
              <div style={{ color: '#6b7280', fontSize: '0.7rem', marginTop: '2px' }}>{stat.label}</div>
            </div>
          );
        })}
      </div>

      {/* Tab navigation */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '1.5rem', borderBottom: '1px solid rgba(107, 114, 128, 0.2)', paddingBottom: '2px' }}>
        {TABS.map(tab => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.6rem 1rem', borderRadius: '8px 8px 0 0',
                border: 'none', cursor: 'pointer',
                background: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                borderBottom: isActive ? '2px solid #6366f1' : '2px solid transparent',
                color: isActive ? '#a5b4fc' : '#6b7280',
                fontSize: '0.8rem', fontWeight: 500,
                display: 'flex', alignItems: 'center', gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              <TabIcon size={14} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Credentials tab */}
      {activeTab === 'credentials' && (
        <div>
          {credentials.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <Shield size={32} color="#6b7280" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
              <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '1rem' }}>No credentials yet</p>
              <button
                onClick={() => setShowVerificationFlow(true)}
                style={{
                  padding: '0.6rem 1.25rem', borderRadius: '10px', border: 'none',
                  background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc',
                  fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer',
                }}
              >
                Get Your First Credential
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
              {credentials.map((cred, i) => (
                <IdentityCredentialCard
                  key={cred.tokenId || i}
                  credential={cred}
                  onAttest={(c) => console.log('Attest:', c)}
                  onRevoke={(c) => console.log('Revoke:', c)}
                  onViewDetails={(c) => console.log('View:', c)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Attestations tab */}
      {activeTab === 'attestations' && (
        <div>
          {attestations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <Award size={32} color="#6b7280" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
              <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>No attestations received yet</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {attestations.map((att, i) => (
                <div key={i} style={{
                  background: 'rgba(99, 102, 241, 0.06)', border: '1px solid rgba(99, 102, 241, 0.15)',
                  borderRadius: '12px', padding: '1rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ color: '#f3f4f6', fontSize: '0.9rem', fontWeight: 500 }}>{att.attestationType}</div>
                      <div style={{ color: '#6b7280', fontSize: '0.75rem', marginTop: '4px', fontFamily: 'monospace' }}>
                        By: {att.attester ? `${att.attester.slice(0, 6)}...${att.attester.slice(-4)}` : 'Unknown'}
                      </div>
                    </div>
                    <div style={{ color: '#6b7280', fontSize: '0.7rem' }}>
                      {att.timestamp ? new Date(att.timestamp).toLocaleDateString() : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Cross-Chain tab */}
      {activeTab === 'cross-chain' && (
        <CrossChainIdentitySync identity={identity || { address }} syncStatus={syncStatus} onRefresh={handleRefresh} />
      )}

      {/* ZK Proofs tab */}
      {activeTab === 'proofs' && (
        <ZKProofGenerator identity={identity || { address }} />
      )}
    </div>
  );
};

export default IdentityDashboard;
