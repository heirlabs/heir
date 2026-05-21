import React from 'react';
import { Globe, ArrowRight } from 'lucide-react';

/**
 * ChainSelector - Toggle between Solana and Base networks for growth features
 * 
 * Supports:
 * - Solana: Production DeFAI features (audited contracts)
 * - Base: EVM growth features (bridged $HEIR token)
 */
const CHAINS = {
  solana: {
    id: 'solana',
    name: 'Solana',
    symbol: 'SOL',
    logo: '◎',
    color: '#9945FF',
    gradient: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)',
    status: 'production',
    features: ['Native $HEIR', 'DeFAI Staking', 'AI Trading', 'Estate pNFTs']
  },
  base: {
    id: 'base',
    name: 'Base',
    symbol: 'ETH',
    logo: '🔵',
    color: '#0052FF',
    gradient: 'linear-gradient(135deg, #0052FF 0%, #00D4FF 100%)',
    status: 'beta',
    features: ['Bridged $HEIR', 'EVM Staking', 'AI Trading (Soon)', 'Estate NFTs']
  }
};

export default function ChainSelector({ 
  selectedChain = 'solana', 
  onChainChange, 
  compact = false,
  showFeatures = false 
}) {
  const chain = CHAINS[selectedChain];
  const otherChain = selectedChain === 'solana' ? CHAINS.base : CHAINS.solana;

  if (compact) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 1rem',
        background: 'var(--color-surface)',
        borderRadius: '9999px',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      }}
      onClick={() => onChainChange?.(otherChain.id)}
      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
      >
        <span style={{ fontSize: '1.2rem' }}>{chain.logo}</span>
        <span style={{ 
          color: 'var(--color-text)', 
          fontWeight: 500,
          fontSize: '0.9rem'
        }}>
          {chain.name}
        </span>
        <Globe size={14} style={{ opacity: 0.5 }} />
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      width: '100%'
    }}>
      {/* Chain Toggle */}
      <div style={{
        display: 'flex',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        padding: '4px',
        gap: '4px'
      }}>
        {Object.values(CHAINS).map((c) => (
          <button
            key={c.id}
            onClick={() => onChainChange?.(c.id)}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              background: selectedChain === c.id ? c.gradient : 'transparent',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              color: selectedChain === c.id ? 'var(--color-text)' : 'var(--color-text-muted)',
              fontWeight: selectedChain === c.id ? 600 : 400
            }}
          >
            <span style={{ fontSize: '1.2rem' }}>{c.logo}</span>
            <span>{c.name}</span>
            {c.status === 'beta' && (
              <span style={{
                fontSize: '0.65rem',
                padding: '2px 6px',
                background: 'var(--color-surface)',
                borderRadius: '4px',
                textTransform: 'uppercase'
              }}>
                Beta
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Feature List */}
      {showFeatures && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '0.5rem',
          padding: '1rem',
          background: 'var(--color-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-border)'
        }}>
          {chain.features.map((feature, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                color: 'var(--color-text)'
              }}
            >
              <div style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: chain.color
              }} />
              {feature}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { CHAINS };
