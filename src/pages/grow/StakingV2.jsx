/**
 * Staking Page V2
 *
 * Full staking interface with multi-chain support using the new chain abstraction layer.
 * Supports Solana, EVM chains (Ethereum, Base, Polygon), and TON.
 *
 * @module pages/grow/StakingV2
 */

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  Info,
  ChevronDown,
  Loader2,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useChain } from '../../hooks/useChain';
import { useStaking } from '../../hooks/useStaking';
import { usePortfolio } from '../../hooks/usePortfolio';

/**
 * Chain Selector Component
 * Uses the chain abstraction layer
 */
function ChainSelector({ compact = false }) {
  const { chainId, chain, switchChain, supportedChains, getChainColors } = useChain();

  const handleChainChange = (newChainId) => {
    switchChain(newChainId);
  };

  if (compact) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 1rem',
          background: 'var(--color-surface)',
          borderRadius: '10px',
          cursor: 'pointer',
        }}
      >
        <span style={{ fontSize: '1.25rem' }}>{chain.logo}</span>
        <span style={{ color: 'var(--color-text)', fontWeight: 500, fontSize: '0.9rem' }}>{chain.name}</span>
        <ChevronDown size={14} style={{ color: 'var(--color-text-muted)' }} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      {supportedChains
        .filter((c) => c.features?.includes('staking'))
        .map((c) => {
          const isSelected = c.id === chainId;
          const colors = getChainColors(c.id);

          return (
            <button
              key={c.id}
              onClick={() => handleChainChange(c.id)}
              style={{
                padding: '0.5rem 1rem',
                background: isSelected ? colors.gradient : 'var(--color-surface)',
                border: isSelected ? 'none' : '1px solid var(--color-border)',
                borderRadius: '10px',
                color: isSelected ? '#fff' : 'var(--color-text)',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                opacity: c.status === 'coming-soon' ? 0.5 : 1,
                transition: 'all 0.2s',
              }}
              disabled={c.status === 'coming-soon'}
              title={c.status === 'coming-soon' ? 'Coming Soon' : c.name}
            >
              <span style={{ fontSize: '1.1rem' }}>{c.logo}</span>
              {c.name}
              {c.status === 'beta' && (
                <span
                  style={{
                    fontSize: '0.65rem',
                    background: 'var(--color-surface)',
                    padding: '0.1rem 0.3rem',
                    borderRadius: '4px',
                  }}
                >
                  Beta
                </span>
              )}
            </button>
          );
        })}
    </div>
  );
}

/**
 * Staking Position Card
 */
function StakingPositionCard({ position, chain, onClaimRewards, claiming }) {
  if (!position) return null;

  const colors = chain.colors;

  return (
    <div
      style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem',
      }}
    >
      <h3 style={{ color: 'var(--color-text)', margin: '0 0 1rem', fontSize: '1.1rem' }}>Your Position</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div
          style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1rem',
          }}
        >
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
            Staked
          </div>
          <div style={{ color: 'var(--color-text)', fontSize: '1.25rem', fontWeight: 600 }}>{position.stakedAmount} HEIR</div>
          {position.tier && (
            <div
              style={{
                color: colors.primary,
                fontSize: '0.75rem',
                marginTop: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: colors.primary,
                }}
              />
              {position.tier} Tier ({position.apy}% APY)
            </div>
          )}
        </div>

        <div
          style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1rem',
          }}
        >
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
            Pending Rewards
          </div>
          <div style={{ color: '#14F195', fontSize: '1.25rem', fontWeight: 600 }}>
            {position.pendingRewards} HEIR
          </div>
        </div>

        <div
          style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1rem',
          }}
        >
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
            Lock Status
          </div>
          <div style={{ color: 'var(--color-text)', fontSize: '1rem', fontWeight: 500 }}>
            {position.isLocked ? position.remainingLockTime : 'Unlocked'}
          </div>
        </div>

        <div
          style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <button
            onClick={onClaimRewards}
            disabled={claiming || parseFloat(position.pendingRewards) <= 0}
            style={{
              padding: '0.75rem 1.5rem',
              background:
                parseFloat(position.pendingRewards) > 0
                  ? 'linear-gradient(135deg, #14F195, #10b981)'
                  : 'var(--color-surface)',
              border: 'none',
              borderRadius: '10px',
              color: parseFloat(position.pendingRewards) > 0 ? '#fff' : 'var(--color-text-muted)',
              fontWeight: 600,
              cursor: parseFloat(position.pendingRewards) > 0 ? 'pointer' : 'not-allowed',
              opacity: claiming ? 0.7 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {claiming ? (
              <>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                Claiming...
              </>
            ) : (
              'Claim Rewards'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Tier Information Card
 */
function TierInfoCard({ tiers, currentTier, chain }) {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem',
      }}
    >
      <h3 style={{ color: 'var(--color-text)', margin: '0 0 1rem', fontSize: '1.1rem' }}>Staking Tiers</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {tiers.map((tier) => {
          const isCurrentTier = tier.name === currentTier;

          return (
            <div
              key={tier.name}
              style={{
                padding: '1rem',
                background: isCurrentTier ? `${tier.color}15` : 'var(--color-surface)',
                borderRadius: '12px',
                border: isCurrentTier ? `2px solid ${tier.color}` : '2px solid transparent',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem',
                }}
              >
                <span style={{ color: tier.color, fontWeight: 600 }}>{tier.name}</span>
                <span style={{ color: tier.color, fontSize: '1.1rem', fontWeight: 700 }}>{tier.apy}%</span>
              </div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                Min: {tier.minAmount} HEIR
              </div>
              {isCurrentTier && (
                <div
                  style={{
                    marginTop: '0.5rem',
                    color: tier.color,
                    fontSize: '0.75rem',
                    fontWeight: 500,
                  }}
                >
                  ✓ Current Tier
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Staking Form Component
 */
function StakingForm({
  activeTab,
  setActiveTab,
  amount,
  setAmount,
  balance,
  stakedAmount,
  onStake,
  onUnstake,
  staking,
  unstaking,
  chain,
  error,
}) {
  const colors = chain.colors;
  const isLoading = staking || unstaking;

  const setMaxAmount = () => {
    if (activeTab === 'stake') {
      setAmount(balance.replace(/[^0-9.]/g, ''));
    } else {
      setAmount(stakedAmount.replace(/[^0-9.]/g, ''));
    }
  };

  const handleSubmit = () => {
    if (activeTab === 'stake') {
      onStake(amount);
    } else {
      onUnstake(amount);
    }
  };

  return (
    <div
      style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem',
      }}
    >
      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          background: 'var(--color-surface)',
          padding: '0.25rem',
          borderRadius: '10px',
        }}
      >
        <button
          onClick={() => setActiveTab('stake')}
          style={{
            flex: 1,
            padding: '0.75rem',
            background: activeTab === 'stake' ? colors.gradient : 'transparent',
            border: 'none',
            borderRadius: '8px',
            color: activeTab === 'stake' ? '#fff' : 'var(--color-text)',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          Stake
        </button>
        <button
          onClick={() => setActiveTab('unstake')}
          style={{
            flex: 1,
            padding: '0.75rem',
            background: activeTab === 'unstake' ? 'rgba(239,68,68,0.5)' : 'transparent',
            border: 'none',
            borderRadius: '8px',
            color: activeTab === 'unstake' ? '#fff' : 'var(--color-text)',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          Unstake
        </button>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label
          style={{
            display: 'block',
            color: 'var(--color-text-muted)',
            fontSize: '0.85rem',
            marginBottom: '0.5rem',
          }}
        >
          Amount to {activeTab === 'stake' ? 'Stake' : 'Unstake'}
        </label>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--color-surface)',
            borderRadius: '10px',
            border: '1px solid var(--color-border)',
          }}
        >
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '1rem',
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text)',
              fontSize: '1.25rem',
              outline: 'none',
            }}
          />
          <div
            style={{
              padding: '0.5rem 1rem',
              background: 'var(--color-surface)',
              borderRadius: '8px',
              marginRight: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>HEIR</span>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '0.5rem',
            fontSize: '0.8rem',
            color: 'var(--color-text-muted)',
          }}
        >
          <span>{activeTab === 'stake' ? `Balance: ${balance} HEIR` : `Staked: ${stakedAmount} HEIR`}</span>
          <button
            onClick={setMaxAmount}
            style={{
              background: 'none',
              border: 'none',
              color: colors.primary,
              cursor: 'pointer',
            }}
          >
            Max
          </button>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!amount || parseFloat(amount) <= 0 || isLoading}
        style={{
          width: '100%',
          padding: '1rem',
          background: activeTab === 'stake' ? colors.gradient : 'linear-gradient(135deg, #ef4444, #dc2626)',
          border: 'none',
          borderRadius: '12px',
          color: '#fff',
          fontWeight: 600,
          fontSize: '1rem',
          cursor: !amount || isLoading ? 'not-allowed' : 'pointer',
          opacity: !amount || isLoading ? 0.6 : 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          transition: 'all 0.2s',
        }}
      >
        {isLoading ? (
          <>
            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            {staking ? 'Staking...' : 'Unstaking...'}
          </>
        ) : (
          <>
            <TrendingUp size={20} />
            {activeTab === 'stake' ? 'Stake' : 'Unstake'} on {chain.name}
          </>
        )}
      </button>

      {error && (
        <div
          style={{
            marginTop: '1rem',
            padding: '0.75rem',
            background: 'rgba(239,68,68,0.1)',
            borderRadius: '8px',
            color: '#ef4444',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <AlertCircle size={16} />
          {error.message || 'Transaction failed'}
        </div>
      )}
    </div>
  );
}

/**
 * Main Staking Page Component
 */
export default function StakingPageV2() {
  const [activeTab, setActiveTab] = useState('stake');
  const [amount, setAmount] = useState('');

  // Chain context
  const { chain, adapter, loading: chainLoading } = useChain();

  // Staking data and actions
  const {
    position,
    tiers,
    loading: stakingLoading,
    error: stakingError,
    staking,
    unstaking,
    claiming,
    stake,
    unstake,
    claimRewards,
    refresh,
  } = useStaking();

  // Portfolio data for balance
  const { tokenBalance, loading: portfolioLoading } = usePortfolio();

  const isLoading = chainLoading || stakingLoading || portfolioLoading;
  const isConnected = !!adapter?.getWalletState()?.connected;

  // Handle stake
  const handleStake = async (stakeAmount) => {
    try {
      await stake(stakeAmount);
      setAmount('');
    } catch (err) {
      console.error('Stake error:', err);
    }
  };

  // Handle unstake
  const handleUnstake = async (unstakeAmount) => {
    try {
      await unstake(unstakeAmount);
      setAmount('');
    } catch (err) {
      console.error('Unstake error:', err);
    }
  };

  // Handle claim
  const handleClaim = async () => {
    try {
      await claimRewards();
    } catch (err) {
      console.error('Claim error:', err);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        padding: '2rem',
      }}
    >
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <Link
            to="/grow"
            style={{
              color: 'var(--color-text-muted)',
              textDecoration: 'none',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              marginBottom: '1rem',
            }}
          >
            <ArrowLeft size={16} />
            Back to Growth Hub
          </Link>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  color: 'var(--color-text)',
                  fontSize: '2rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <Wallet size={28} style={{ color: chain.colors.primary }} />
                $HEIR Staking
              </h1>
              <p
                style={{
                  margin: '0.5rem 0 0',
                  color: 'var(--color-text-muted)',
                }}
              >
                Earn passive income with tiered APY rewards
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                onClick={refresh}
                disabled={isLoading}
                style={{
                  padding: '0.5rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Refresh data"
              >
                <RefreshCw size={16} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
              </button>
              <ChainSelector />
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && !position && (
          <div
            style={{
              textAlign: 'center',
              padding: '3rem',
              color: 'var(--color-text-muted)',
            }}
          >
            <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
            <p>Loading staking data...</p>
          </div>
        )}

        {/* Not Connected */}
        {!isLoading && !isConnected && (
          <div
            style={{
              textAlign: 'center',
              padding: '3rem',
              background: 'var(--color-surface)',
              borderRadius: '16px',
              border: '1px solid var(--color-border)',
            }}
          >
            <Wallet size={48} style={{ color: 'var(--color-text-subtle)', marginBottom: '1rem' }} />
            <h2 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>Connect Your Wallet</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>
              Connect your wallet to start staking $HEIR tokens on {chain.name}
            </p>
          </div>
        )}

        {/* Connected Content */}
        {!isLoading && isConnected && (
          <>
            {/* Current Position */}
            {position && parseFloat(position.stakedAmountRaw || '0') > 0 && (
              <StakingPositionCard
                position={position}
                chain={chain}
                onClaimRewards={handleClaim}
                claiming={claiming}
              />
            )}

            {/* Tier Information */}
            {tiers.length > 0 && <TierInfoCard tiers={tiers} currentTier={position?.tier} chain={chain} />}

            {/* Staking Form */}
            <StakingForm
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              amount={amount}
              setAmount={setAmount}
              balance={tokenBalance}
              stakedAmount={position?.stakedAmount || '0'}
              onStake={handleStake}
              onUnstake={handleUnstake}
              staking={staking}
              unstaking={unstaking}
              chain={chain}
              error={stakingError}
            />
          </>
        )}

        {/* Info Box */}
        <div
          style={{
            padding: '1rem',
            background: `${chain.colors.primary}10`,
            borderRadius: '12px',
            border: `1px solid ${chain.colors.primary}30`,
            display: 'flex',
            gap: '0.75rem',
          }}
        >
          <Info size={20} style={{ color: chain.colors.primary, flexShrink: 0 }} />
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--color-text)' }}>Staking on {chain.name}:</strong> Your staked $HEIR tokens will
            earn rewards based on your tier. Higher tiers unlock better APY rates. Rewards are calculated daily
            and can be claimed anytime.
          </div>
        </div>
      </div>

      {/* CSS Animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
