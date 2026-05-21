import React, { useState } from 'react';
import { Box, Plus, RefreshCw, AlertCircle, Wallet } from 'lucide-react';
import { useAppKitAccount, useAppKitNetwork, useAppKit } from '@reown/appkit/react';
import useLegacyVaults from '../../hooks/useLegacyVaults';
import { HEIRLOOM_CHAIN_ID } from '../../services/contracts/heirloomContracts';
import LegacyVaultCard from './LegacyVaultCard';
import BeneficiaryVaultCard from './BeneficiaryVaultCard';
import LegacyVaultModal from './LegacyVaultModal';
import MintLegacyVaultModal from './MintLegacyVaultModal';
import ClaimVaultModal from './ClaimVaultModal';

/**
 * Main section component for Legacy Vaults in the Dashboard
 * Displays owned vaults and beneficiary vaults with management capabilities
 */
const LegacyVaultSection = () => {
  const { isConnected } = useAppKitAccount();
  const { caipNetwork } = useAppKitNetwork();
  const { open } = useAppKit();

  const {
    ownedVaults,
    beneficiaryVaults,
    isLoading,
    isError,
    error,
    refetch,
    isCorrectNetwork,
  } = useLegacyVaults();

  const [activeTab, setActiveTab] = useState('owned');
  const [selectedVault, setSelectedVault] = useState(null);
  const [selectedBeneficiaryVault, setSelectedBeneficiaryVault] = useState(null);
  const [showMintModal, setShowMintModal] = useState(false);

  // Get current chain ID - can be CAIP-2 format "eip155:8453" or just a number
  const currentChainId = (() => {
    if (!caipNetwork?.id) return null;
    if (typeof caipNetwork.id === 'number') return caipNetwork.id;
    if (typeof caipNetwork.id === 'string' && caipNetwork.id.includes(':')) {
      return parseInt(caipNetwork.id.split(':')[1]);
    }
    return parseInt(caipNetwork.id);
  })();

  const handleVaultClick = (vault) => {
    setSelectedVault(vault);
  };

  const handleBeneficiaryVaultClick = (vault) => {
    if (vault.isClaimable) {
      setSelectedBeneficiaryVault(vault);
    }
  };

  const handleCheckIn = (vault) => {
    setSelectedVault(vault);
  };

  const handleClaim = (vault) => {
    setSelectedBeneficiaryVault(vault);
  };

  const handleSuccess = () => {
    refetch();
  };

  const handleSwitchNetwork = () => {
    open({ view: 'Networks' });
  };

  // Not connected state
  if (!isConnected) {
    return (
      <div style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Box size={24} style={{ color: '#8b5cf6' }} />
          <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Legacy Vaults</h2>
        </div>

        <div style={{
          padding: '3rem',
          background: 'rgba(139, 92, 246, 0.05)',
          border: '1px solid rgba(139, 92, 246, 0.2)',
          borderRadius: '16px',
          textAlign: 'center',
        }}>
          <Wallet size={48} style={{ color: '#8b5cf6', marginBottom: '1rem' }} />
          <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Connect Wallet</h3>
          <p style={{ margin: 0, opacity: 0.7, marginBottom: '1.5rem' }}>
            Connect your wallet to view and manage your legacy vaults
          </p>
          <button
            onClick={() => open()}
            style={{
              padding: '0.75rem 2rem',
              background: '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  // Wrong network state
  if (!isCorrectNetwork) {
    return (
      <div style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Box size={24} style={{ color: '#8b5cf6' }} />
          <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Legacy Vaults</h2>
        </div>

        <div style={{
          padding: '3rem',
          background: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          borderRadius: '16px',
          textAlign: 'center',
        }}>
          <AlertCircle size={48} style={{ color: '#f59e0b', marginBottom: '1rem' }} />
          <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Wrong Network</h3>
          <p style={{ margin: 0, opacity: 0.7, marginBottom: '1.5rem' }}>
            Legacy Vaults are only available on Base network.
            {currentChainId && ` You're currently on chain ${currentChainId}.`}
          </p>
          <button
            onClick={handleSwitchNetwork}
            style={{
              padding: '0.75rem 2rem',
              background: '#f59e0b',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Switch to Base
          </button>
        </div>
      </div>
    );
  }

  // Error state
  if (isError && !isLoading) {
    return (
      <div style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Box size={24} style={{ color: '#8b5cf6' }} />
          <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Legacy Vaults</h2>
        </div>

        <div style={{
          padding: '3rem',
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '16px',
          textAlign: 'center',
        }}>
          <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '1rem' }} />
          <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Error Loading Vaults</h3>
          <p style={{ margin: 0, opacity: 0.7, marginBottom: '1.5rem' }}>
            {error?.message || 'Failed to load vault data. Please try again.'}
          </p>
          <button
            onClick={() => refetch()}
            style={{
              padding: '0.75rem 2rem',
              background: '#ef4444',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const hasVaults = ownedVaults.length > 0 || beneficiaryVaults.length > 0;

  return (
    <div style={{ marginBottom: '3rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Box size={24} style={{ color: '#8b5cf6' }} />
          <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Legacy Vaults</h2>
          {isLoading && (
            <RefreshCw size={16} style={{ color: '#8b5cf6', animation: 'spin 1s linear infinite' }} />
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            style={{
              padding: '0.5rem 1rem',
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
              border: 'none',
              borderRadius: '8px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              opacity: isLoading ? 0.5 : 1,
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            onClick={() => setShowMintModal(true)}
            style={{
              padding: '0.5rem 1rem',
              background: '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Plus size={14} />
            Create Vault
          </button>
        </div>
      </div>

      {/* Tabs */}
      {hasVaults && (
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          background: 'var(--color-surface)',
          padding: '0.25rem',
          borderRadius: '8px',
          width: 'fit-content',
        }}>
          <button
            onClick={() => setActiveTab('owned')}
            style={{
              padding: '0.5rem 1rem',
              background: activeTab === 'owned' ? '#8b5cf6' : 'transparent',
              color: activeTab === 'owned' ? 'white' : '#9ca3af',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '0.9rem',
            }}
          >
            My Vaults ({ownedVaults.length})
          </button>
          <button
            onClick={() => setActiveTab('beneficiary')}
            style={{
              padding: '0.5rem 1rem',
              background: activeTab === 'beneficiary' ? '#8b5cf6' : 'transparent',
              color: activeTab === 'beneficiary' ? 'white' : '#9ca3af',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '0.9rem',
            }}
          >
            Beneficiary ({beneficiaryVaults.length})
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && !hasVaults && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1.5rem',
        }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                height: '200px',
                background: 'rgba(139, 92, 246, 0.05)',
                border: '1px solid rgba(139, 92, 246, 0.1)',
                borderRadius: '16px',
                animation: 'pulse 2s ease-in-out infinite',
              }}
            />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !hasVaults && (
        <div style={{
          padding: '3rem',
          background: 'rgba(139, 92, 246, 0.05)',
          border: '1px solid rgba(139, 92, 246, 0.2)',
          borderRadius: '16px',
          textAlign: 'center',
        }}>
          <Box size={48} style={{ color: '#8b5cf6', marginBottom: '1rem' }} />
          <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>No Legacy Vaults Yet</h3>
          <p style={{ margin: 0, opacity: 0.7, marginBottom: '1.5rem' }}>
            Create your first legacy vault to set up digital inheritance for your assets.
          </p>
          <button
            onClick={() => setShowMintModal(true)}
            style={{
              padding: '0.75rem 2rem',
              background: '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Plus size={16} />
            Create Your First Vault
          </button>
        </div>
      )}

      {/* Owned Vaults Grid */}
      {hasVaults && activeTab === 'owned' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1.5rem',
        }}>
          {ownedVaults.map((vault) => (
            <LegacyVaultCard
              key={`${vault.tokenContract}-${vault.tokenId}`}
              vault={vault}
              onClick={handleVaultClick}
              onCheckIn={handleCheckIn}
            />
          ))}
        </div>
      )}

      {/* Beneficiary Vaults Grid */}
      {hasVaults && activeTab === 'beneficiary' && (
        <>
          {beneficiaryVaults.length > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}>
              {beneficiaryVaults.map((vault) => (
                <BeneficiaryVaultCard
                  key={vault.id}
                  vault={vault}
                  onClick={handleBeneficiaryVaultClick}
                  onClaim={handleClaim}
                />
              ))}
            </div>
          ) : (
            <div style={{
              padding: '2rem',
              background: 'rgba(139, 92, 246, 0.05)',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              borderRadius: '16px',
              textAlign: 'center',
            }}>
              <p style={{ margin: 0, opacity: 0.7 }}>
                You haven't been designated as a beneficiary for any vaults yet.
              </p>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {selectedVault && (
        <LegacyVaultModal
          vault={selectedVault}
          onClose={() => setSelectedVault(null)}
          onSuccess={handleSuccess}
        />
      )}

      {selectedBeneficiaryVault && (
        <ClaimVaultModal
          vault={selectedBeneficiaryVault}
          onClose={() => setSelectedBeneficiaryVault(null)}
          onSuccess={handleSuccess}
        />
      )}

      {showMintModal && (
        <MintLegacyVaultModal
          onClose={() => setShowMintModal(false)}
          onSuccess={handleSuccess}
        />
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default LegacyVaultSection;
