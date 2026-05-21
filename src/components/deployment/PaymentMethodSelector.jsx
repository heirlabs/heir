import React from 'react';
import { Wallet, CreditCard } from 'lucide-react';

// Get native currency symbol for each blockchain
const getCurrencySymbol = (blockchain) => {
  switch (blockchain) {
    case 'solana': return 'SOL';
    case 'ton': return 'TON';
    case 'evm':
    default: return 'ETH';
  }
};

const PaymentMethodSelector = ({ gasEstimate, gasEstimateUSD, onSelect, blockchain = 'evm' }) => {
  const platformFee = 5.00; // Flat fee for gasless service
  const stripeFee = 0.30 + ((gasEstimateUSD || 0) * 0.029);
  const totalStripe = (gasEstimateUSD || 0) + platformFee + stripeFee;
  const currencySymbol = getCurrencySymbol(blockchain);

  return (
    <div className="payment-method-selector">
      <h4 style={{ marginBottom: '1rem' }}>Select Payment Method</h4>
      
      <div className="payment-options" style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
        {/* Option 1: Wallet */}
        <div 
          className="payment-option"
          onClick={() => onSelect('wallet')}
          style={{
            padding: '1rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            transition: 'all 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#cfb53b'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border)'}
        >
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ padding: '0.5rem', background: 'rgba(33, 150, 243, 0.1)', borderRadius: '50%' }}>
              <Wallet size={24} color="#2196f3" />
            </div>
            <div>
              <div style={{ fontWeight: 'bold' }}>Pay with Wallet</div>
              <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>You sign the transaction</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold' }}>~{gasEstimate} {currencySymbol}</div>
            <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>Self-Custody</div>
          </div>
        </div>

        {/* Option 2: Stripe */}
        <div 
          className="payment-option"
          onClick={() => onSelect('stripe')}
          style={{
            padding: '1rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            transition: 'all 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#cfb53b'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border)'}
        >
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ padding: '0.5rem', background: 'rgba(76, 175, 80, 0.1)', borderRadius: '50%' }}>
              <CreditCard size={24} color="#4caf50" />
            </div>
            <div>
              <div style={{ fontWeight: 'bold' }}>Pay with Card</div>
              <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>We handle gas & deployment</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold' }}>${totalStripe.toFixed(2)}</div>
            <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>USD (Includes Fee)</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodSelector;
