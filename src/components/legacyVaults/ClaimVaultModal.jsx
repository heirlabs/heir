import React, { useState, useEffect } from 'react';
import { X, Gift, Loader2, CheckCircle, ExternalLink, AlertTriangle } from 'lucide-react';
import { useAppKitAccount } from '@reown/appkit/react';
import { useClaimModule, truncateAddress, HEIRLOOM_CONTRACTS } from '../../services/contracts/heirloomContracts';

/**
 * Modal for claiming a vault as beneficiary
 * Only available when the timer has expired
 */
const ClaimVaultModal = ({ vault, onClose, onSuccess }) => {
  const { address } = useAppKitAccount();
  const [notification, setNotification] = useState(null);

  // Claim hook
  const { claimModule, hash, isPending, isConfirming, isSuccess, error } = useClaimModule();

  const isProcessing = isPending || isConfirming;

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

  // Handle success
  useEffect(() => {
    if (isSuccess && hash) {
      setNotification({
        type: 'success',
        message: 'Vault claimed successfully! The NFT has been transferred to you.',
      });
      setTimeout(() => {
        onSuccess && onSuccess();
        onClose();
      }, 2000);
    }
  }, [isSuccess, hash, onSuccess, onClose]);

  // Handle error
  useEffect(() => {
    if (error) {
      let message = 'Claim failed';
      if (error.message.includes('User rejected')) {
        message = 'Transaction rejected by user';
      } else if (error.message.includes('timer')) {
        message = 'Timer has not expired yet';
      } else if (error.message.includes('claimed')) {
        message = 'This vault has already been claimed';
      } else if (error.message.includes('beneficiary')) {
        message = 'You are not the beneficiary of this vault';
      } else {
        message = error.message.split('\n')[0];
      }
      setNotification({ type: 'error', message });
    }
  }, [error]);

  const handleClaim = () => {
    if (!address || !vault.descendantModule) return;

    // Validate claim is still possible
    if (vault.claimed) {
      setNotification({ type: 'error', message: 'This vault has already been claimed.' });
      return;
    }

    if (!vault.isClaimable) {
      setNotification({ type: 'error', message: 'This vault is not yet claimable. The timer may not have expired.' });
      return;
    }

    // Verify user is the beneficiary
    if (vault.beneficiary && vault.beneficiary.toLowerCase() !== address.toLowerCase()) {
      setNotification({ type: 'error', message: 'You are not the beneficiary of this vault.' });
      return;
    }

    claimModule(vault.descendantModule, vault.moduleId);
  };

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
          maxWidth: '480px',
          background: 'var(--color-bg)',
          borderRadius: '16px',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.5rem',
          borderBottom: '1px solid var(--color-border)',
          background: 'rgba(16, 185, 129, 0.1)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Gift size={24} style={{ color: '#10b981' }} />
            <div>
              <h2 style={{ fontSize: '1.25rem', margin: 0, marginBottom: '0.25rem' }}>
                Claim Inheritance
              </h2>
              <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.7 }}>
                Vault #{vault.moduleId}
              </p>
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
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}>
            {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
            {notification.message}
          </div>
        )}

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {/* Warning */}
          <div style={{
            padding: '1rem',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '12px',
            marginBottom: '1.5rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <AlertTriangle size={20} style={{ color: '#f59e0b', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.85rem', lineHeight: '1.5', color: '#f59e0b' }}>
                You are about to claim this vault. This will transfer the SentienceModule NFT and all assets
                in its Token Bound Account to your wallet. This action cannot be undone.
              </div>
            </div>
          </div>

          {/* Vault Info */}
          <div style={{
            padding: '1rem',
            background: 'var(--color-surface)',
            borderRadius: '12px',
            marginBottom: '1.5rem',
          }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Vault Address</div>
              <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {truncateAddress(vault.descendantModule)}
                <a
                  href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${vault.descendantModule}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#10b981' }}
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Your Address</div>
              <div style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                {truncateAddress(address)}
              </div>
            </div>
          </div>

          {/* Claim Button */}
          <button
            onClick={handleClaim}
            disabled={isProcessing || !address || isSuccess || vault.claimed}
            style={{
              width: '100%',
              padding: '1rem',
              background: isProcessing ? '#4b5563' : isSuccess ? '#10b981' : '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '600',
              fontSize: '1rem',
              cursor: isProcessing || !address || isSuccess || vault.claimed ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            {isProcessing && <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />}
            {isSuccess && <CheckCircle size={18} />}
            {isPending ? 'Confirm in Wallet...' :
             isConfirming ? 'Claiming...' :
             isSuccess ? 'Claimed!' :
             vault.claimed ? 'Already Claimed' :
             <><Gift size={18} /> Claim Inheritance</>}
          </button>

          {/* Transaction Hash */}
          {hash && (
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <a
                href={`${HEIRLOOM_CONTRACTS.blockExplorer}/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: '#10b981',
                  fontSize: '0.85rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                View Transaction <ExternalLink size={12} />
              </a>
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

export default ClaimVaultModal;
