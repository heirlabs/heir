import React, { useState, useEffect } from 'react';
import { X, Plus, Loader2, CheckCircle, ExternalLink } from 'lucide-react';
import { useAppKitAccount } from '@reown/appkit/react';
import {
  useMintSentienceNFT,
  useMintCost,
  useTotalSupply,
  useMaxSupply,
  HEIRLOOM_CONTRACTS,
} from '../../services/contracts/heirloomContracts';
import { formatEther } from 'viem';

/**
 * Modal for minting a new SentienceModule1 NFT
 * This creates a new legacy vault that can then be configured
 */
const MintLegacyVaultModal = ({ onClose, onSuccess }) => {
  const { address } = useAppKitAccount();
  const [notification, setNotification] = useState(null);

  // Contract reads
  const { data: mintCost } = useMintCost();
  const { data: totalSupply } = useTotalSupply();
  const { data: maxSupply } = useMaxSupply();

  // Mint hook
  const { mint, hash, isPending, isConfirming, isSuccess, error } = useMintSentienceNFT();

  const isProcessing = isPending || isConfirming;
  const isSoldOut = maxSupply && totalSupply && Number(totalSupply) >= Number(maxSupply);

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
        message: 'NFT minted successfully! Your new vault is ready to configure.',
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
      let message = 'Mint failed';
      if (error.message.includes('User rejected')) {
        message = 'Transaction rejected by user';
      } else if (error.message.includes('insufficient funds')) {
        message = 'Insufficient funds for transaction';
      } else {
        message = error.message.split('\n')[0];
      }
      setNotification({ type: 'error', message });
    }
  }, [error]);

  const handleMint = () => {
    if (!address) return;
    // Pass mintCost as ETH value - contract requires payment
    mint(address, mintCost || 0n);
  };

  const formatCost = (cost) => {
    if (!cost) return '0';
    return parseFloat(formatEther(cost)).toFixed(4);
  };

  const remainingSupply = maxSupply && totalSupply ? Number(maxSupply) - Number(totalSupply) : null;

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
          border: '1px solid rgba(139, 92, 246, 0.3)',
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
          background: 'rgba(139, 92, 246, 0.1)',
        }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', margin: 0, marginBottom: '0.25rem' }}>
              Create Legacy Vault
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.7 }}>
              Mint a SentienceModule NFT
            </p>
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
            {notification.type === 'success' && <CheckCircle size={18} />}
            {notification.message}
          </div>
        )}

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {/* Info */}
          <div style={{
            padding: '1rem',
            background: 'var(--color-surface)',
            borderRadius: '12px',
            marginBottom: '1.5rem',
          }}>
            <p style={{ margin: 0, marginBottom: '1rem', fontSize: '0.9rem', lineHeight: '1.6' }}>
              A Legacy Vault is an ERC721 NFT with a Token Bound Account (ERC6551) that holds your digital assets.
              You can set a beneficiary who will inherit the contents if you don't check in within your specified time period.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Mint Cost</div>
                <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>
                  {formatCost(mintCost)} ETH
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>Remaining Supply</div>
                <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>
                  {remainingSupply !== null ? `${remainingSupply.toLocaleString()} / ${Number(maxSupply).toLocaleString()}` : 'Loading...'}
                </div>
              </div>
            </div>
          </div>

          {/* Contract Info */}
          <div style={{
            padding: '1rem',
            background: 'var(--color-surface)',
            borderRadius: '12px',
            marginBottom: '1.5rem',
          }}>
            <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.5rem' }}>Contract Address</div>
            <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {HEIRLOOM_CONTRACTS.sentienceModule1}
              <a
                href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${HEIRLOOM_CONTRACTS.sentienceModule1}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#8b5cf6' }}
              >
                <ExternalLink size={14} />
              </a>
            </div>
          </div>

          {/* Mint Button */}
          <button
            onClick={handleMint}
            disabled={isProcessing || !address || isSuccess || isSoldOut}
            style={{
              width: '100%',
              padding: '1rem',
              background: isSoldOut ? '#6b7280' : isProcessing ? '#4b5563' : isSuccess ? '#10b981' : '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '600',
              fontSize: '1rem',
              cursor: isProcessing || !address || isSuccess || isSoldOut ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            {isProcessing && <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />}
            {isSuccess && <CheckCircle size={18} />}
            {isSoldOut ? 'Sold Out' :
             isPending ? 'Confirm in Wallet...' :
             isConfirming ? 'Minting...' :
             isSuccess ? 'Minted!' :
             <><Plus size={18} /> Mint Legacy Vault</>}
          </button>

          {/* Transaction Hash */}
          {hash && (
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <a
                href={`${HEIRLOOM_CONTRACTS.blockExplorer}/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: '#8b5cf6',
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

export default MintLegacyVaultModal;
