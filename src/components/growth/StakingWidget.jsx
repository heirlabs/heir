import React, { useState, useEffect } from 'react';
import { Wallet, TrendingUp, Clock, ArrowUpRight, RefreshCw, Info } from 'lucide-react';
import ChainSelector, { CHAINS } from './ChainSelector';

/**
 * StakingWidget - Embedded staking preview with multi-chain support
 * 
 * Displays:
 * - Current staking positions across Solana and Base
 * - Available staking tiers and APY rates
 * - Quick stake/unstake actions
 */

const STAKING_TIERS = {
  solana: [
    { name: 'Gold', minStake: '10M', maxStake: '99M', apy: 0.5, color: '#FFD700' },
    { name: 'Titanium', minStake: '100M', maxStake: '999M', apy: 0.75, color: '#C0C0C0' },
    { name: 'Infinite', minStake: '1B+', maxStake: 'Unlimited', apy: 1.0, color: '#9945FF' }
  ],
  base: [
    { name: 'Gold', minStake: '10M', maxStake: '99M', apy: 0.45, color: '#FFD700' },
    { name: 'Titanium', minStake: '100M', maxStake: '999M', apy: 0.65, color: '#C0C0C0' },
    { name: 'Infinite', minStake: '1B+', maxStake: 'Unlimited', apy: 0.85, color: '#0052FF' }
  ]
};

export default function StakingWidget({ 
  walletAddress,
  compact = false,
  onStake,
  onUnstake
}) {
  const [selectedChain, setSelectedChain] = useState('solana');
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTiers, setShowTiers] = useState(false);

  // Mock data - would come from DeFAI API
  useEffect(() => {
    const fetchPosition = async () => {
      setLoading(true);
      // Simulated API call
      await new Promise(r => setTimeout(r, 500));
      
      setPosition({
        solana: {
          staked: 150000000, // 150M HEIR
          tier: 'Titanium',
          apy: 0.75,
          rewards: 2847.52,
          lastClaim: new Date(Date.now() - 86400000 * 3).toISOString()
        },
        base: {
          staked: 0,
          tier: null,
          apy: 0,
          rewards: 0,
          lastClaim: null
        }
      });
      setLoading(false);
    };

    if (walletAddress) {
      fetchPosition();
    } else {
      setLoading(false);
    }
  }, [walletAddress, selectedChain]);

  const tiers = STAKING_TIERS[selectedChain];
  const currentPosition = position?.[selectedChain];
  const chain = CHAINS[selectedChain];

  if (loading) {
    return (
      <div style={{
        padding: compact ? '1rem' : '1.5rem',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: compact ? '100px' : '200px'
      }}>
        <RefreshCw size={24} style={{ color: 'var(--color-text-subtle)', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (compact) {
    return (
      <div style={{
        padding: '1rem',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Wallet size={18} style={{ color: chain.color }} />
            <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>Staking</span>
          </div>
          <ChainSelector selectedChain={selectedChain} onChainChange={setSelectedChain} compact />
        </div>

        {currentPosition?.staked > 0 ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Staked</div>
              <div style={{ color: 'var(--color-text)', fontSize: '1.25rem', fontWeight: 600 }}>
                {formatNumber(currentPosition.staked)} HEIR
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Rewards</div>
              <div style={{ color: '#14F195', fontSize: '1.1rem', fontWeight: 600 }}>
                +{formatNumber(currentPosition.rewards)} HEIR
              </div>
            </div>
          </div>
        ) : (
          <div style={{ 
            textAlign: 'center', 
            padding: '1rem',
            color: 'var(--color-text-muted)',
            fontSize: '0.9rem'
          }}>
            No active staking position on {chain.name}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: `linear-gradient(135deg, ${chain.color}08, transparent)`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: `${chain.color}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Wallet size={20} style={{ color: chain.color }} />
          </div>
          <div>
            <h3 style={{ margin: 0, color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 }}>
              $HEIR Staking
            </h3>
            <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
              Earn passive income on your holdings
            </p>
          </div>
        </div>
        <ChainSelector selectedChain={selectedChain} onChainChange={setSelectedChain} compact />
      </div>

      {/* Current Position */}
      {currentPosition?.staked > 0 && (
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--color-border)' }}>
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ 
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.25rem 0.75rem',
              background: getTierColor(currentPosition.tier) + '20',
              borderRadius: '6px',
              marginBottom: '0.5rem'
            }}>
              <span style={{ 
                color: getTierColor(currentPosition.tier),
                fontSize: '0.8rem',
                fontWeight: 600
              }}>
                {currentPosition.tier} Tier
              </span>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                {currentPosition.apy}% APY
              </span>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1rem'
          }}>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                Staked Amount
              </div>
              <div style={{ color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 }}>
                {formatNumber(currentPosition.staked)}
              </div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>HEIR</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                Pending Rewards
              </div>
              <div style={{ color: '#14F195', fontSize: '1.2rem', fontWeight: 600 }}>
                +{formatNumber(currentPosition.rewards)}
              </div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>HEIR</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                Last Claim
              </div>
              <div style={{ color: 'var(--color-text)', fontSize: '1rem', fontWeight: 500 }}>
                {formatTimeAgo(currentPosition.lastClaim)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              onClick={onUnstake}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '10px',
                color: 'var(--color-text)',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Unstake
            </button>
            <button
              onClick={() => {}}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: '#14F195',
                border: 'none',
                borderRadius: '10px',
                color: '#000',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Claim Rewards
            </button>
          </div>
        </div>
      )}

      {/* Staking Tiers */}
      <div style={{ padding: '1.5rem' }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '1rem'
        }}>
          <h4 style={{ margin: 0, color: 'var(--color-text)', fontSize: '0.95rem' }}>
            Staking Tiers
          </h4>
          <button
            onClick={() => setShowTiers(!showTiers)}
            style={{
              background: 'none',
              border: 'none',
              color: chain.color,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}
          >
            <Info size={14} />
            {showTiers ? 'Hide' : 'Details'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {tiers.map((tier, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                background: currentPosition?.tier === tier.name ? `${tier.color}15` : 'var(--color-surface)',
                borderRadius: '10px',
                border: currentPosition?.tier === tier.name ? `1px solid ${tier.color}40` : '1px solid transparent'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: tier.color
                }} />
                <div>
                  <div style={{ color: 'var(--color-text)', fontWeight: 500 }}>{tier.name}</div>
                  {showTiers && (
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                      {tier.minStake} - {tier.maxStake} HEIR
                    </div>
                  )}
                </div>
              </div>
              <div style={{ 
                color: tier.color, 
                fontWeight: 600,
                fontSize: '1.1rem'
              }}>
                {tier.apy}%
              </div>
            </div>
          ))}
        </div>

        {!currentPosition?.staked && (
          <button
            onClick={onStake}
            style={{
              width: '100%',
              marginTop: '1rem',
              padding: '1rem',
              background: chain.gradient,
              border: 'none',
              borderRadius: '12px',
              color: 'var(--color-text)',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <TrendingUp size={20} />
            Start Staking on {chain.name}
          </button>
        )}
      </div>
    </div>
  );
}

// Helper functions
function formatNumber(num) {
  if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toFixed(2);
}

function formatTimeAgo(dateString) {
  if (!dateString) return 'Never';
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

function getTierColor(tier) {
  const colors = {
    'Gold': '#FFD700',
    'Titanium': '#C0C0C0',
    'Infinite': '#9945FF'
  };
  return colors[tier] || '#fff';
}
