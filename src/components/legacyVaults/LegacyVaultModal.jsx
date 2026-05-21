import React, { useState, useEffect } from 'react';
import { X, Clock, Shield, AlertTriangle, RefreshCw, ExternalLink, User, Settings, Loader2 } from 'lucide-react';
import { useAppKitAccount } from '@reown/appkit/react';
import {
  formatDuration,
  getTimeRemaining,
  getVaultStatus,
  useResetModuleTimer,
  useSetModule,
  useIsHeirloomApproved,
  useApproveHeirloom,
  HEIRLOOM_CONTRACTS,
} from '../../services/contracts/heirloomContracts';

/**
 * Modal for viewing and managing an owned legacy vault
 * Allows: viewing details, resetting timer, configuring beneficiary
 */
const LegacyVaultModal = ({ vault, onClose, onSuccess }) => {
  const { address } = useAppKitAccount();
  const [timeRemaining, setTimeRemaining] = useState(
    vault.endTimestamp ? getTimeRemaining(vault.endTimestamp) : null
  );
  const [activeTab, setActiveTab] = useState('details');
  const [beneficiaryAddress, setBeneficiaryAddress] = useState(vault.beneficiary || '');
  const [timerDays, setTimerDays] = useState(vault.moduleConfig?.timer ? Math.floor(Number(vault.moduleConfig.timer) / 86400) : 30);
  const [notification, setNotification] = useState(null);

  // Wagmi hooks
  const { data: isApproved, isLoading: isApprovedLoading, refetch: refetchApproval } = useIsHeirloomApproved(address);
  const { approve, isPending: isApproving, isConfirming: isApprovingConfirming, isSuccess: approveSuccess } = useApproveHeirloom();
  const { resetTimer, isPending: isResetting, isConfirming: isResetConfirming, isSuccess: resetSuccess, error: resetError } = useResetModuleTimer();
  const { setModule, isPending: isSettingModule, isConfirming: isSettingConfirming, isSuccess: setModuleSuccess, error: setModuleError } = useSetModule();

  const status = getVaultStatus(vault);
  const isProcessing = isApproving || isApprovingConfirming || isResetting || isResetConfirming || isSettingModule || isSettingConfirming;

  // Clear notification when modal opens
  useEffect(() => {
    setNotification(null);
  }, []);

  // Handle keyboard escape
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isProcessing, onClose]);

  // Update countdown
  useEffect(() => {
    if (!vault.endTimestamp || vault.claimed) return;
    const interval = setInterval(() => {
      setTimeRemaining(getTimeRemaining(vault.endTimestamp));
    }, 1000);
    return () => clearInterval(interval);
  }, [vault.endTimestamp, vault.claimed]);

  // Handle approval success
  useEffect(() => {
    if (approveSuccess) {
      refetchApproval();
      setNotification({ type: 'success', message: 'Approval granted! You can now configure your vault.' });
    }
  }, [approveSuccess, refetchApproval]);

  // Handle reset success
  useEffect(() => {
    if (resetSuccess) {
      setNotification({ type: 'success', message: 'Timer reset successfully!' });
      setTimeout(() => {
        onSuccess && onSuccess();
        onClose();
      }, 1500);
    }
  }, [resetSuccess, onSuccess, onClose]);

  // Handle setModule success
  useEffect(() => {
    if (setModuleSuccess) {
      setNotification({ type: 'success', message: 'Vault configured successfully!' });
      setTimeout(() => {
        onSuccess && onSuccess();
        onClose();
      }, 1500);
    }
  }, [setModuleSuccess, onSuccess, onClose]);

  // Handle errors
  useEffect(() => {
    if (resetError) {
      setNotification({ type: 'error', message: `Reset failed: ${resetError.message}` });
    }
    if (setModuleError) {
      setNotification({ type: 'error', message: `Configuration failed: ${setModuleError.message}` });
    }
  }, [resetError, setModuleError]);

  const handleResetTimer = async () => {
    if (!vault.tbaAddress) return;
    const timerSeconds = timerDays * 86400;
    resetTimer(vault.tbaAddress, vault.tokenId, timerSeconds);
  };

  const handleSetModule = async () => {
    if (!vault.tbaAddress || !beneficiaryAddress) return;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(beneficiaryAddress)) {
      setNotification({ type: 'error', message: 'Invalid beneficiary address format' });
      return;
    }

    // Validate beneficiary is not the current user (defeats purpose of inheritance)
    if (beneficiaryAddress.toLowerCase() === address?.toLowerCase()) {
      setNotification({ type: 'error', message: 'Beneficiary cannot be the same as your wallet address' });
      return;
    }

    // Validate beneficiary is not the zero address
    if (beneficiaryAddress === '0x0000000000000000000000000000000000000000') {
      setNotification({ type: 'error', message: 'Beneficiary cannot be the zero address' });
      return;
    }

    // Validate timer is reasonable (at least 1 day, max 10 years)
    if (timerDays < 1 || timerDays > 3650) {
      setNotification({ type: 'error', message: 'Timer must be between 1 day and 10 years' });
      return;
    }

    // Check if approved
    if (!isApproved) {
      approve();
      return;
    }

    const timerSeconds = timerDays * 86400;
    setModule(vault.tbaAddress, vault.tokenId, timerSeconds, beneficiaryAddress);
  };

  const statusConfig = {
    unconfigured: { color: '#f59e0b', label: 'Not Configured', icon: Settings },
    active: { color: '#10b981', label: 'Active', icon: Shield },
    expired: { color: '#ef4444', label: 'Expired', icon: AlertTriangle },
    claimed: { color: '#6b7280', label: 'Claimed', icon: Shield },
  };

  const config = statusConfig[status];
  const StatusIcon = config.icon;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        padding: '1rem',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--color-bg)',
          borderRadius: '16px',
          border: '1px solid var(--color-border)',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.5rem',
          borderBottom: '1px solid var(--color-border)',
        }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', margin: 0, marginBottom: '0.5rem' }}>
              Legacy Vault #{vault.tokenId}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <StatusIcon size={16} style={{ color: config.color }} />
              <span style={{ color: config.color, fontWeight: '600' }}>{config.label}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text)',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              padding: '0.5rem',
              opacity: isProcessing ? 0.5 : 1,
            }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Notification */}
        {notification && (
          <div style={{
            padding: '1rem 1.5rem',
            background: notification.type === 'error' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
            color: notification.type === 'error' ? '#ef4444' : '#10b981',
            borderBottom: '1px solid var(--color-border)',
          }}>
            {notification.message}
          </div>
        )}

        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--color-border)',
        }}>
          <button
            onClick={() => setActiveTab('details')}
            style={{
              flex: 1,
              padding: '1rem',
              background: activeTab === 'details' ? 'rgba(139, 92, 246, 0.2)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'details' ? '2px solid #8b5cf6' : '2px solid transparent',
              color: activeTab === 'details' ? '#8b5cf6' : '#9ca3af',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            style={{
              flex: 1,
              padding: '1rem',
              background: activeTab === 'manage' ? 'rgba(139, 92, 246, 0.2)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'manage' ? '2px solid #8b5cf6' : '2px solid transparent',
              color: activeTab === 'manage' ? '#8b5cf6' : '#9ca3af',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            Manage
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {activeTab === 'details' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Timer */}
              {vault.isConfigured && !vault.claimed && (
                <div style={{
                  padding: '1rem',
                  background: 'var(--color-surface)',
                  borderRadius: '12px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Clock size={18} style={{ color: config.color }} />
                    <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>Time Remaining</span>
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '600', color: config.color }}>
                    {timeRemaining !== null ? formatDuration(timeRemaining) : 'N/A'}
                  </div>
                </div>
              )}

              {/* Addresses */}
              <div style={{
                padding: '1rem',
                background: 'var(--color-surface)',
                borderRadius: '12px',
              }}>
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>NFT Contract</div>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {vault.tokenContract}
                    <a href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${vault.tokenContract}`} target="_blank" rel="noopener noreferrer" style={{ color: '#8b5cf6' }}>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>

                {vault.tbaAddress && (
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Token Bound Account</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {vault.tbaAddress}
                      <a href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${vault.tbaAddress}`} target="_blank" rel="noopener noreferrer" style={{ color: '#8b5cf6' }}>
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                )}

                {vault.beneficiary && (
                  <div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Beneficiary</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {vault.beneficiary}
                      <a href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${vault.beneficiary}`} target="_blank" rel="noopener noreferrer" style={{ color: '#8b5cf6' }}>
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'manage' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Configure / Update Vault */}
              <div style={{
                padding: '1rem',
                background: 'var(--color-surface)',
                borderRadius: '12px',
              }}>
                <h3 style={{ margin: 0, marginBottom: '1rem', fontSize: '1rem' }}>
                  {vault.isConfigured ? 'Update Configuration' : 'Configure Vault'}
                </h3>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                    <User size={14} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Beneficiary Address
                  </label>
                  <input
                    type="text"
                    value={beneficiaryAddress}
                    onChange={(e) => setBeneficiaryAddress(e.target.value)}
                    placeholder="0x..."
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      color: 'var(--color-text)',
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                    <Clock size={14} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Timer Duration (days)
                  </label>
                  <input
                    type="number"
                    value={timerDays}
                    onChange={(e) => setTimerDays(Math.max(1, parseInt(e.target.value) || 1))}
                    min="1"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      color: 'var(--color-text)',
                      fontSize: '0.9rem',
                    }}
                  />
                  <div style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '0.25rem' }}>
                    = {timerDays * 24} hours until beneficiary can claim if not reset
                  </div>
                </div>

                {!isApproved && !isApprovedLoading && vault.tbaAddress && (
                  <div style={{
                    padding: '0.75rem',
                    background: 'rgba(245, 158, 11, 0.2)',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    color: '#f59e0b',
                  }}>
                    You need to approve the Heirloom contract first
                  </div>
                )}

                <button
                  onClick={handleSetModule}
                  disabled={isProcessing || !beneficiaryAddress || !vault.tbaAddress || isApprovedLoading}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: isProcessing || isApprovedLoading ? '#4b5563' : '#8b5cf6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: isProcessing || !beneficiaryAddress || isApprovedLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  {(isProcessing || isApprovedLoading) && <Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />}
                  {isApprovedLoading ? 'Checking approval...' :
                   isApproving || isApprovingConfirming ? 'Approving...' :
                   isSettingModule || isSettingConfirming ? 'Configuring...' :
                   !isApproved ? 'Approve & Configure' : 'Save Configuration'}
                </button>
              </div>

              {/* Reset Timer (only if configured) */}
              {vault.isConfigured && !vault.claimed && (
                <div style={{
                  padding: '1rem',
                  background: 'var(--color-surface)',
                  borderRadius: '12px',
                }}>
                  <h3 style={{ margin: 0, marginBottom: '1rem', fontSize: '1rem' }}>
                    <RefreshCw size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Reset Timer (Check In)
                  </h3>

                  <p style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '1rem' }}>
                    Reset the timer to prove you're still active. The beneficiary can only claim if the timer expires.
                  </p>

                  <button
                    onClick={handleResetTimer}
                    disabled={isProcessing}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      background: isProcessing ? '#4b5563' : '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    {(isResetting || isResetConfirming) && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                    {isResetting || isResetConfirming ? 'Resetting...' : 'Reset Timer'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LegacyVaultModal;
