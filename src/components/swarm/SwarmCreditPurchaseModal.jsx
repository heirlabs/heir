import React, { useState, useEffect, useCallback } from 'react';

/**
 * Credit pack options matching backend CREDIT_PACKS
 */
const CREDIT_PACKS = [
  {
    id: 'STARTER',
    name: 'Starter Pack',
    credits: 100,
    price: 9.99,
    description: 'Perfect for trying out the swarm',
    popular: false
  },
  {
    id: 'STANDARD',
    name: 'Standard Pack',
    credits: 350,
    price: 29.99,
    description: 'Best value for regular users',
    popular: true,
    savings: '15% savings'
  },
  {
    id: 'PRO',
    name: 'Pro Pack',
    credits: 1000,
    price: 79.99,
    description: 'For power users and professionals',
    popular: false,
    savings: '20% savings'
  },
  {
    id: 'UNLIMITED_MONTHLY',
    name: 'Unlimited Monthly',
    credits: -1,
    price: 199.99,
    description: 'Unlimited consultations for a month',
    popular: false,
    isSubscription: true
  }
];

/**
 * SwarmCreditPurchaseModal - Inline modal for purchasing credits
 */
const SwarmCreditPurchaseModal = ({ isOpen, onClose, currentBalance = 0, onPurchaseComplete }) => {
  const [selectedPack, setSelectedPack] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedPack(null);
      setError(null);
    }
  }, [isOpen]);

  const handlePurchase = useCallback(async () => {
    if (!selectedPack) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/swarm/credits/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          packType: selectedPack.id
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create checkout session');
      }

      // Redirect to Stripe checkout
      if (data.data?.checkoutUrl) {
        window.location.href = data.data.checkoutUrl;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, [selectedPack]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerTitle}>
            <span style={styles.coinIcon}>🪙</span>
            <span>Purchase Credits</span>
          </div>
          <button style={styles.closeButton} onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Current Balance */}
        <div style={styles.balanceSection}>
          <span style={styles.balanceLabel}>Current Balance:</span>
          <span style={styles.balanceValue}>
            {currentBalance === -1 ? 'UNLIMITED' : `${currentBalance} credits`}
          </span>
        </div>

        {/* Credit Packs */}
        <div style={styles.packsGrid}>
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              style={{
                ...styles.packCard,
                ...(selectedPack?.id === pack.id ? styles.packCardSelected : {}),
                ...(pack.popular ? styles.packCardPopular : {})
              }}
              onClick={() => setSelectedPack(pack)}
            >
              {pack.popular && (
                <div style={styles.popularBadge}>POPULAR</div>
              )}
              <div style={styles.packName}>{pack.name}</div>
              <div style={styles.packCredits}>
                {pack.credits === -1 ? (
                  <span style={styles.unlimited}>UNLIMITED</span>
                ) : (
                  <>
                    <span style={styles.creditAmount}>{pack.credits}</span>
                    <span style={styles.creditLabel}>credits</span>
                  </>
                )}
              </div>
              <div style={styles.packPrice}>
                ${pack.price.toFixed(2)}
                {pack.isSubscription && <span style={styles.perMonth}>/mo</span>}
              </div>
              {pack.savings && (
                <div style={styles.savingsBadge}>{pack.savings}</div>
              )}
              <div style={styles.packDescription}>{pack.description}</div>
              {pack.credits > 0 && (
                <div style={styles.pricePerCredit}>
                  ${(pack.price / pack.credits).toFixed(3)}/credit
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Error Display */}
        {error && (
          <div style={styles.errorMessage}>
            {error}
          </div>
        )}

        {/* Purchase Button */}
        <div style={styles.footer}>
          <button
            style={{
              ...styles.purchaseButton,
              ...((!selectedPack || loading) ? styles.purchaseButtonDisabled : {})
            }}
            onClick={handlePurchase}
            disabled={!selectedPack || loading}
          >
            {loading ? (
              <>
                <span style={styles.spinner} />
                Processing...
              </>
            ) : selectedPack ? (
              `Purchase ${selectedPack.name} - $${selectedPack.price.toFixed(2)}`
            ) : (
              'Select a Pack'
            )}
          </button>
          <div style={styles.secureNote}>
            <span style={styles.lockIcon}>🔒</span>
            Secure payment via Stripe
          </div>
        </div>

        {/* Credit Usage Info */}
        <div style={styles.usageInfo}>
          <div style={styles.usageTitle}>How credits work:</div>
          <div style={styles.usageList}>
            <div style={styles.usageItem}>
              <span style={styles.usageCost}>1</span>
              <span>Credit per message to agents</span>
            </div>
            <div style={styles.usageItem}>
              <span style={styles.usageCost}>2</span>
              <span>Credits per delegation between agents</span>
            </div>
            <div style={styles.usageItem}>
              <span style={styles.usageCost}>5</span>
              <span>Credits for document generation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pixel art font */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)',
  },
  modal: {
    background: '#1a1a2e',
    borderRadius: 8,
    border: '3px solid var(--color-border)',
    width: '90%',
    maxWidth: 600,
    maxHeight: '90vh',
    overflow: 'auto',
    fontFamily: '"Press Start 2P", monospace',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '2px solid var(--color-border)',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    color: '#f59e0b',
    fontSize: 12,
  },
  coinIcon: {
    fontSize: 20,
  },
  closeButton: {
    width: 32,
    height: 32,
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 20px',
    background: 'var(--color-surface)',
  },
  balanceLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 9,
  },
  balanceValue: {
    color: '#10b981',
    fontSize: 10,
  },
  packsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
    padding: 20,
  },
  packCard: {
    position: 'relative',
    padding: 16,
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  packCardSelected: {
    border: '2px solid #4F46E5',
    background: 'rgba(79, 70, 229, 0.1)',
    boxShadow: '0 0 20px rgba(79, 70, 229, 0.3)',
  },
  packCardPopular: {
    border: '2px solid #f59e0b',
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    right: 8,
    background: '#f59e0b',
    color: '#000',
    padding: '3px 8px',
    borderRadius: 4,
    fontSize: 7,
    fontWeight: 'bold',
  },
  packName: {
    color: 'var(--color-text)',
    fontSize: 9,
    marginBottom: 8,
  },
  packCredits: {
    marginBottom: 8,
  },
  creditAmount: {
    color: '#10b981',
    fontSize: 18,
    marginRight: 4,
  },
  creditLabel: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  unlimited: {
    color: '#f59e0b',
    fontSize: 12,
  },
  packPrice: {
    color: 'var(--color-text)',
    fontSize: 14,
    marginBottom: 4,
  },
  perMonth: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  savingsBadge: {
    display: 'inline-block',
    background: 'rgba(16, 185, 129, 0.2)',
    color: '#10b981',
    padding: '2px 6px',
    borderRadius: 4,
    fontSize: 7,
    marginBottom: 8,
  },
  packDescription: {
    color: 'var(--color-text-muted)',
    fontSize: 7,
    lineHeight: 1.4,
  },
  pricePerCredit: {
    color: 'var(--color-text-subtle)',
    fontSize: 7,
    marginTop: 8,
  },
  errorMessage: {
    margin: '0 20px 12px',
    padding: 12,
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid rgba(239, 68, 68, 0.5)',
    borderRadius: 4,
    color: '#ef4444',
    fontSize: 9,
    textAlign: 'center',
  },
  footer: {
    padding: '16px 20px',
    borderTop: '2px solid var(--color-border)',
  },
  purchaseButton: {
    width: '100%',
    padding: '14px 20px',
    background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
    border: 'none',
    borderRadius: 6,
    color: '#fff',
    fontSize: 10,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'all 0.2s ease',
  },
  purchaseButtonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  spinner: {
    width: 14,
    height: 14,
    border: '2px solid var(--color-border)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  secureNote: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  lockIcon: {
    fontSize: 12,
  },
  usageInfo: {
    padding: '16px 20px',
    borderTop: '2px solid var(--color-border)',
    background: 'var(--color-surface)',
  },
  usageTitle: {
    color: 'var(--color-text-muted)',
    fontSize: 8,
    marginBottom: 12,
  },
  usageList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  usageItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    color: 'var(--color-text-muted)',
    fontSize: 8,
  },
  usageCost: {
    width: 24,
    height: 24,
    background: 'rgba(79, 70, 229, 0.2)',
    border: '1px solid rgba(79, 70, 229, 0.5)',
    borderRadius: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#4F46E5',
    fontSize: 10,
  },
};

export default SwarmCreditPurchaseModal;
