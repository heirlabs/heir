import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Wallet, TrendingUp, Info, ChevronDown, Loader2, CheckCircle } from 'lucide-react';
import { useAppKitAccount } from '@reown/appkit/react';
import { ChainSelector, StakingWidget, CHAINS } from '../../components/growth';
import { VaultService } from '../../services/vault';
import {
  useStakePosition,
  usePendingRewards,
  usePoolStats,
  useTokenBalance,
  useTokenAllowance,
  useStake,
  useUnstake,
  useClaimRewards,
  useApproveToken,
  formatTokenAmount,
  parseTokenAmount,
  getTierName,
  isBaseAvailable,
  BASE_SEPOLIA_CONTRACTS
} from '../../services/contracts';

/**
 * Staking Page
 * Full staking interface with multi-chain support
 * Now integrated with Base contracts via Wagmi
 */
export default function StakingPage() {
  const [selectedChain, setSelectedChain] = useState('solana');
  const [stakeAmount, setStakeAmount] = useState('');
  const [activeTab, setActiveTab] = useState('stake'); // 'stake' or 'unstake'
  const user = VaultService.user;
  const chain = CHAINS[selectedChain];
  
  // Wallet connection
  const { address, isConnected } = useAppKitAccount();
  
  // Determine if we're on Base
  const isBase = selectedChain === 'base';
  const chainId = isBase ? 84532 : undefined; // Base Sepolia
  const contractsDeployed = isBase && isBaseAvailable(true);
  
  // Contract reads (only when Base is selected)
  const { data: stakePosition, isLoading: positionLoading, refetch: refetchPosition } = 
    useStakePosition(address, chainId);
  const { data: pendingRewards, refetch: refetchRewards } = 
    usePendingRewards(address, chainId);
  const { data: poolStats } = usePoolStats(chainId);
  const { data: tokenBalance, refetch: refetchBalance } = 
    useTokenBalance(address, chainId);
  const { data: allowance, refetch: refetchAllowance } = 
    useTokenAllowance(address, chainId);
  
  // Contract writes
  const { stake, isPending: staking, isConfirming: confirmingStake, isSuccess: stakeSuccess, error: stakeError } = 
    useStake();
  const { unstake, isPending: unstaking, isConfirming: confirmingUnstake, isSuccess: unstakeSuccess } = 
    useUnstake();
  const { claim, isPending: claiming, isConfirming: confirmingClaim, isSuccess: claimSuccess } = 
    useClaimRewards();
  const { approve, isPending: approving, isConfirming: confirmingApprove, isSuccess: approveSuccess } = 
    useApproveToken();

  // Computed values
  const formattedBalance = useMemo(() => {
    if (!isBase || !tokenBalance) return '0';
    return formatTokenAmount(tokenBalance);
  }, [isBase, tokenBalance]);
  
  const formattedStaked = useMemo(() => {
    if (!isBase || !stakePosition) return '0';
    return formatTokenAmount(stakePosition.amount);
  }, [isBase, stakePosition]);
  
  const formattedRewards = useMemo(() => {
    if (!isBase || !pendingRewards) return '0';
    return formatTokenAmount(pendingRewards);
  }, [isBase, pendingRewards]);
  
  const currentTier = useMemo(() => {
    if (!isBase || !stakePosition) return null;
    return getTierName(stakePosition.tier);
  }, [isBase, stakePosition]);
  
  const needsApproval = useMemo(() => {
    if (!isBase || !stakeAmount || !allowance) return false;
    const stakeAmountBigInt = parseTokenAmount(stakeAmount);
    return allowance < stakeAmountBigInt;
  }, [isBase, stakeAmount, allowance]);
  
  // Action handlers
  const handleStake = async () => {
    if (!stakeAmount || !isBase) return;
    
    try {
      if (needsApproval) {
        await approve(stakeAmount, chainId);
        await refetchAllowance();
      }
      await stake(stakeAmount, chainId);
      setStakeAmount('');
      refetchPosition();
      refetchBalance();
    } catch (err) {
      console.error('Stake error:', err);
    }
  };
  
  const handleUnstake = async () => {
    if (!stakeAmount || !isBase) return;
    
    try {
      await unstake(stakeAmount, chainId);
      setStakeAmount('');
      refetchPosition();
      refetchBalance();
    } catch (err) {
      console.error('Unstake error:', err);
    }
  };
  
  const handleClaimRewards = async () => {
    if (!isBase || !pendingRewards || pendingRewards === BigInt(0)) return;
    
    try {
      await claim(chainId);
      refetchRewards();
      refetchBalance();
    } catch (err) {
      console.error('Claim error:', err);
    }
  };
  
  const setMaxAmount = () => {
    if (activeTab === 'stake' && tokenBalance) {
      setStakeAmount(formatTokenAmount(tokenBalance));
    } else if (activeTab === 'unstake' && stakePosition) {
      setStakeAmount(formatTokenAmount(stakePosition.amount));
    }
  };
  
  // Loading states
  const isLoading = staking || unstaking || claiming || approving;
  const isConfirming = confirmingStake || confirmingUnstake || confirmingClaim || confirmingApprove;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      padding: '2rem'
    }}>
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
              marginBottom: '1rem'
            }}
          >
            <ArrowLeft size={16} />
            Back to Growth Hub
          </Link>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <h1 style={{ 
                margin: 0, 
                color: 'var(--color-text)', 
                fontSize: '2rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <Wallet size={28} style={{ color: '#14F195' }} />
                $HEIR Staking
              </h1>
              <p style={{ 
                margin: '0.5rem 0 0', 
                color: 'var(--color-text-muted)'
              }}>
                Earn passive income with tiered APY rewards
              </p>
            </div>
            
            <ChainSelector 
              selectedChain={selectedChain}
              onChainChange={setSelectedChain}
            />
          </div>
        </div>

        {/* Current Position (Base only, when connected) */}
        {isBase && isConnected && contractsDeployed && (
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '16px',
            border: '1px solid var(--color-border)',
            padding: '1.5rem',
            marginBottom: '2rem'
          }}>
            <h3 style={{ color: 'var(--color-text)', margin: '0 0 1rem', fontSize: '1.1rem' }}>
              Your Position
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              <div style={{
                background: 'var(--color-surface)',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  Staked
                </div>
                <div style={{ color: 'var(--color-text)', fontSize: '1.25rem', fontWeight: 600 }}>
                  {formattedStaked} HEIR
                </div>
                {currentTier && (
                  <div style={{ 
                    color: chain.color, 
                    fontSize: '0.75rem', 
                    marginTop: '0.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}>
                    <span style={{ 
                      width: '6px', 
                      height: '6px', 
                      borderRadius: '50%', 
                      background: chain.color 
                    }} />
                    {currentTier} Tier
                  </div>
                )}
              </div>
              
              <div style={{
                background: 'var(--color-surface)',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  Pending Rewards
                </div>
                <div style={{ color: '#14F195', fontSize: '1.25rem', fontWeight: 600 }}>
                  {formattedRewards} HEIR
                </div>
              </div>
              
              <div style={{
                background: 'var(--color-surface)',
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <button
                  onClick={handleClaimRewards}
                  disabled={claiming || confirmingClaim || !pendingRewards || pendingRewards === BigInt(0)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: pendingRewards && pendingRewards > BigInt(0) 
                      ? 'linear-gradient(135deg, #14F195, #10b981)' 
                      : 'var(--color-surface)',
                    border: 'none',
                    borderRadius: '10px',
                    color: 'var(--color-text)',
                    fontWeight: 600,
                    cursor: pendingRewards && pendingRewards > BigInt(0) ? 'pointer' : 'not-allowed',
                    opacity: claiming || confirmingClaim ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {(claiming || confirmingClaim) ? (
                    <>
                      <Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                      Claiming...
                    </>
                  ) : claimSuccess ? (
                    <>
                      <CheckCircle size={16} />
                      Claimed!
                    </>
                  ) : (
                    'Claim Rewards'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Contract Not Deployed Notice */}
        {isBase && !contractsDeployed && (
          <div style={{
            padding: '1.5rem',
            background: 'rgba(251,191,36,0.1)',
            borderRadius: '12px',
            border: '1px solid rgba(251,191,36,0.2)',
            marginBottom: '2rem',
            textAlign: 'center'
          }}>
            <div style={{ color: '#fbbf24', fontWeight: 600, marginBottom: '0.5rem' }}>
              Base Contracts Coming Soon
            </div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              The $HEIR staking contracts on Base are being deployed. 
              Check back soon or try Solana staking.
            </div>
          </div>
        )}

        {/* Staking Widget (shows mock data for overview) */}
        <div style={{ marginBottom: '2rem' }}>
          <StakingWidget 
            walletAddress={address || user?.wallets?.[0]?.address}
            onStake={() => setActiveTab('stake')}
            onUnstake={() => setActiveTab('unstake')}
          />
        </div>

        {/* Staking Form */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '16px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          {/* Tabs */}
          <div style={{ 
            display: 'flex', 
            gap: '0.5rem', 
            marginBottom: '1.5rem',
            background: 'var(--color-surface)',
            padding: '0.25rem',
            borderRadius: '10px'
          }}>
            <button
              onClick={() => setActiveTab('stake')}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: activeTab === 'stake' ? chain.gradient : 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: 'var(--color-text)',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s'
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
                color: 'var(--color-text)',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Unstake
            </button>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'block', 
              color: 'var(--color-text-muted)', 
              fontSize: '0.85rem',
              marginBottom: '0.5rem'
            }}>
              Amount to {activeTab === 'stake' ? 'Stake' : 'Unstake'}
            </label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--color-surface)',
              borderRadius: '10px',
              border: '1px solid var(--color-border)'
            }}>
              <input
                type="number"
                value={stakeAmount}
                onChange={(e) => setStakeAmount(e.target.value)}
                placeholder="0.00"
                disabled={isLoading || isConfirming}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text)',
                  fontSize: '1.25rem',
                  outline: 'none'
                }}
              />
              <div style={{
                padding: '0.5rem 1rem',
                background: 'var(--color-surface)',
                borderRadius: '8px',
                marginRight: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>HEIR</span>
                <ChevronDown size={16} style={{ color: 'var(--color-text-muted)' }} />
              </div>
            </div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              marginTop: '0.5rem',
              fontSize: '0.8rem',
              color: 'var(--color-text-muted)'
            }}>
              <span>
                {activeTab === 'stake' 
                  ? `Balance: ${isBase ? formattedBalance : '0'} HEIR`
                  : `Staked: ${isBase ? formattedStaked : '0'} HEIR`
                }
              </span>
              <button 
                onClick={setMaxAmount}
                disabled={!isBase || !contractsDeployed}
                style={{
                  background: 'none',
                  border: 'none',
                  color: chain.color,
                  cursor: isBase && contractsDeployed ? 'pointer' : 'not-allowed'
                }}
              >
                Max
              </button>
            </div>
          </div>

          {/* Approval notice */}
          {needsApproval && activeTab === 'stake' && (
            <div style={{
              padding: '0.75rem',
              background: 'rgba(251,191,36,0.1)',
              borderRadius: '8px',
              marginBottom: '1rem',
              fontSize: '0.85rem',
              color: 'var(--color-text-muted)'
            }}>
              You'll need to approve HEIR spending first.
            </div>
          )}

          <button
            onClick={activeTab === 'stake' ? handleStake : handleUnstake}
            disabled={
              !stakeAmount || 
              parseFloat(stakeAmount) <= 0 || 
              isLoading || 
              isConfirming ||
              (isBase && !contractsDeployed) ||
              (!isBase) // Disable for non-Base chains (Solana coming soon)
            }
            style={{
              width: '100%',
              padding: '1rem',
              background: activeTab === 'stake' ? chain.gradient : 'linear-gradient(135deg, #ef4444, #dc2626)',
              border: 'none',
              borderRadius: '12px',
              color: 'var(--color-text)',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: (!stakeAmount || isLoading || isConfirming) ? 'not-allowed' : 'pointer',
              opacity: (!stakeAmount || isLoading || isConfirming) ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s'
            }}
          >
            {(isLoading || isConfirming) ? (
              <>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                {approving ? 'Approving...' : 
                 confirmingApprove ? 'Confirming Approval...' :
                 staking ? 'Staking...' : 
                 confirmingStake ? 'Confirming...' :
                 unstaking ? 'Unstaking...' :
                 confirmingUnstake ? 'Confirming...' :
                 'Processing...'}
              </>
            ) : (stakeSuccess || unstakeSuccess) ? (
              <>
                <CheckCircle size={20} />
                Success!
              </>
            ) : (
              <>
                <TrendingUp size={20} />
                {needsApproval ? 'Approve & ' : ''}{activeTab === 'stake' ? 'Stake' : 'Unstake'} on {chain.name}
              </>
            )}
          </button>
          
          {stakeError && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              background: 'rgba(239,68,68,0.1)',
              borderRadius: '8px',
              color: '#ef4444',
              fontSize: '0.85rem'
            }}>
              Error: {stakeError.message || 'Transaction failed'}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div style={{
          padding: '1rem',
          background: 'rgba(20,241,149,0.05)',
          borderRadius: '12px',
          border: '1px solid rgba(20,241,149,0.1)',
          display: 'flex',
          gap: '0.75rem'
        }}>
          <Info size={20} style={{ color: '#14F195', flexShrink: 0 }} />
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--color-text)' }}>Staking on {chain.name}:</strong> Your staked $HEIR tokens will earn rewards based on your tier. 
            Higher tiers unlock better APY rates. Rewards are calculated daily and can be claimed anytime.
          </div>
        </div>
      </div>
    </div>
  );
}
