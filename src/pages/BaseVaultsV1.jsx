import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Shield, ExternalLink, AlertCircle, RefreshCw, Wallet, Clock, ChevronRight, Eye, EyeOff, Settings, UserCheck, Timer, Coins } from 'lucide-react';
import { useAppKitAccount, useAppKit } from '@reown/appkit/react';
import { useReadContracts, useBalance } from 'wagmi';
import { formatUnits } from 'viem';
import { VaultService } from '../services/vault';
import {
  useModuleInformation,
  useResetModuleTimer,
  useSetModule,
  useClaimModule,
  formatDuration,
  getTimeRemaining,
  truncateAddress,
  HEIRLOOM_CONTRACTS,
} from '../services/contracts/heirloomContracts';
import { useLegacyVaults } from '../hooks/useLegacyVaults';

// Constants
const DESCENDANT_MODULE_ADDRESS = HEIRLOOM_CONTRACTS.sentienceModule1;
const DAY_SECONDS = 86400;
const BASE_CHAIN_ID = 8453;

// ERC20 ABI for balance reads
const ERC20_BALANCE_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
];

// Base mainnet token addresses — matching the original h3irs/frontend constants
const BASE_TOKENS = [
  { symbol: 'ETH', name: 'Ethereum', address: null, decimals: 18, icon: '⟠', isNative: true },
  { symbol: 'USDC', name: 'USD Coin', address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', decimals: 6, icon: '💵' },
  { symbol: 'USDT', name: 'Tether USD', address: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2', decimals: 6, icon: '💲' },
  { symbol: 'DAI', name: 'Dai', address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb', decimals: 18, icon: '◈' },
  { symbol: 'EURC', name: 'Euro Coin', address: '0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42', decimals: 6, icon: '€' },
  { symbol: 'USDbC', name: 'USD Base Coin', address: '0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA', decimals: 6, icon: '💵' },
  { symbol: 'WETH', name: 'Wrapped ETH', address: '0x4200000000000000000000000000000000000006', decimals: 18, icon: '⟠' },
  { symbol: 'HEIR', name: 'HEIR', address: '0x01e75e59eabf83c85360351a100d22e025a75bc2', decimals: 18, icon: '👑' },
  { symbol: 'cbBTC', name: 'Coinbase BTC', address: '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf', decimals: 8, icon: '₿' },
  { symbol: 'crvUSD', name: 'Curve USD', address: '0x417ac0e078398c154edfadd9ef675d30be60af93', decimals: 18, icon: '💲' },
  { symbol: 'DOLA', name: 'DOLA', address: '0x4621b7a9c75199271f773ebd9a499dbd165c3191', decimals: 18, icon: '💲' },
  { symbol: 'FRAX', name: 'Frax', address: '0x909DBdE1eBE906Af95660033e478D59EFe831fED', decimals: 18, icon: '💲' },
  { symbol: 'AERO', name: 'Aerodrome', address: '0x940181a94a35a4569e4529a3cdfb74e38fd98631', decimals: 18, icon: '✈' },
  { symbol: 'VIRTUAL', name: 'Virtual Protocol', address: '0x0b3e328455c4059eeb9e3f84b5543f74e24e7e1b', decimals: 18, icon: '🌐' },
];

const ERC20_TOKENS = BASE_TOKENS.filter(t => !t.isNative);

// ============================================================================
// Utility Components
// ============================================================================

const BackButton = ({ onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)',
      background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.95rem',
      padding: '0.5rem', marginBottom: '2rem', transition: 'color 0.2s ease'
    }}
    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-text)'}
    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
  >
    <ArrowLeft size={20} />
    <span>Back to Dashboard</span>
  </button>
);

const PageHeader = ({ onRefresh, isLoading }) => (
  <div style={{ marginBottom: '3rem' }}>
    <div style={{ 
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: '1rem'
    }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <div style={{ background: 'var(--color-chart-purple-bg)', padding: '0.75rem', borderRadius: '12px' }}>
            <Shield color="var(--color-chart-purple)" size={28} />
          </div>
          <h1 style={{ 
            fontSize: '2rem', fontWeight: '600', margin: 0,
            background: 'linear-gradient(135deg, var(--color-chart-purple) 0%, var(--color-accent) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
          }}>
            Base Vaults v1
          </h1>
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', margin: 0, maxWidth: '600px' }}>
          Your legacy Heirloom Protocol vaults on Base mainnet
        </p>
      </div>
      
      <button
        onClick={onRefresh}
        disabled={isLoading}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem',
          background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)',
          borderRadius: '12px', color: 'var(--color-text)', cursor: isLoading ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s ease', fontSize: '0.9rem', fontWeight: '500', opacity: isLoading ? 0.7 : 1
        }}
      >
        <RefreshCw size={16} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
        <span>Refresh</span>
      </button>
    </div>
  </div>
);

const WalletConnectSection = ({ onConnect }) => (
  <div style={{ maxWidth: '500px', margin: '0 auto' }}>
    <div style={{
      background: 'var(--glass-surface-strong)', backdropFilter: 'blur(var(--glass-blur-strong))',
      border: '1px solid var(--glass-border-strong)', borderRadius: '24px',
      padding: '3rem', boxShadow: 'var(--glass-shadow-lg)'
    }}>
      <div style={{ 
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        marginBottom: '1.5rem', justifyContent: 'center'
      }}>
        <div style={{ background: 'var(--color-accent-bg)', padding: '1rem', borderRadius: '50%' }}>
          <Wallet color="var(--color-accent)" size={24} />
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '600', margin: 0 }}>Connect Your Wallet</h2>
      </div>

      <p style={{ 
        color: 'var(--color-text-muted)', marginBottom: '2rem',
        textAlign: 'center', lineHeight: 1.6
      }}>
        Connect your Ethereum wallet on Base to access your legacy Heirloom Protocol vaults. 
        Use the same wallet you used to create your original v1 vaults.
      </p>

      <button
        onClick={onConnect}
        style={{
          width: '100%', background: 'var(--color-accent)', color: '#000',
          border: 'none', padding: '1rem 1.5rem', borderRadius: '16px', fontSize: '1rem',
          fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s ease',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        <Wallet size={18} />
        Connect Base Wallet
      </button>

      <div style={{
        marginTop: '2rem', padding: '1rem', background: 'var(--color-info-bg)',
        border: '1px solid var(--color-info)', borderRadius: '12px'
      }}>
        <p style={{ color: 'var(--color-info)', fontSize: '0.9rem', margin: 0, lineHeight: 1.5 }}>
          <strong>Supported Networks:</strong> Base mainnet. Make sure your wallet is connected 
          to the Base network to view your legacy vaults.
        </p>
      </div>
    </div>
  </div>
);

// ============================================================================
// Countdown Timer Component
// ============================================================================

const CountdownTimer = ({ endTimestamp }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [urgency, setUrgency] = useState('safe'); // safe, warning, critical, expired

  useEffect(() => {
    if (!endTimestamp || endTimestamp === 0) {
      setTimeLeft('Not configured');
      return;
    }

    const update = () => {
      const remaining = getTimeRemaining(Number(endTimestamp));
      const days = Math.floor(remaining / DAY_SECONDS);

      if (remaining <= 0) {
        setTimeLeft('Expired');
        setUrgency('expired');
      } else {
        setTimeLeft(formatDuration(remaining));
        if (days <= 7) setUrgency('critical');
        else if (days <= 30) setUrgency('warning');
        else setUrgency('safe');
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endTimestamp]);

  const urgencyColors = {
    safe: 'var(--color-success)',
    warning: 'var(--color-warning)',
    critical: 'var(--color-error)',
    expired: 'var(--color-error)',
  };

  const urgencyBg = {
    safe: 'var(--color-success-bg)',
    warning: 'var(--color-warning-bg)',
    critical: 'var(--color-error-bg)',
    expired: 'var(--color-error-bg)',
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem 1.25rem',
      background: urgencyBg[urgency], border: `1px solid ${urgencyColors[urgency]}`,
      borderRadius: '16px', transition: 'all 0.3s ease'
    }}>
      <Timer size={20} color={urgencyColors[urgency]} />
      <div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
          {urgency === 'expired' ? 'Estate Timer' : 'Time Remaining'}
        </div>
        <div style={{
          fontSize: '1.25rem', fontWeight: '700', color: urgencyColors[urgency],
          fontFamily: 'monospace', letterSpacing: '0.05em'
        }}>
          {timeLeft}
        </div>
        {urgency === 'expired' && (
          <div style={{ fontSize: '0.75rem', color: urgencyColors[urgency], marginTop: '0.25rem', fontWeight: '600' }}>
            ACTION REQUIRED - Check in immediately
          </div>
        )}
        {urgency === 'critical' && (
          <div style={{ fontSize: '0.75rem', color: urgencyColors[urgency], marginTop: '0.25rem' }}>
            Less than 7 days remaining
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Token Balances Component
// ============================================================================

const TokenBalances = ({ walletAddress, label = 'Wallet Token Balances' }) => {
  const [showAll, setShowAll] = useState(false);

  // Batch read all ERC20 balances
  const contracts = useMemo(() =>
    ERC20_TOKENS.map(token => ({
      address: token.address,
      abi: ERC20_BALANCE_ABI,
      functionName: 'balanceOf',
      args: [walletAddress],
      chainId: BASE_CHAIN_ID,
    })),
    [walletAddress]
  );

  const { data: tokenBalances, isLoading: tokensLoading, refetch: refetchTokens } = useReadContracts({
    contracts,
    query: {
      enabled: !!walletAddress,
      staleTime: 30000,
    },
  });

  // Native ETH balance
  const { data: ethBalance, isLoading: ethLoading } = useBalance({
    address: walletAddress,
    chainId: BASE_CHAIN_ID,
    query: { enabled: !!walletAddress },
  });

  // Parse all balances
  const balances = useMemo(() => {
    const result = [];

    // Add native ETH
    const ethToken = BASE_TOKENS.find(t => t.isNative);
    if (ethToken && ethBalance) {
      result.push({
        ...ethToken,
        balance: parseFloat(ethBalance.formatted),
        raw: ethBalance.value,
      });
    } else if (ethToken) {
      result.push({ ...ethToken, balance: 0, raw: 0n });
    }

    // Add ERC20 tokens
    ERC20_TOKENS.forEach((token, idx) => {
      let balance = 0;
      let raw = 0n;

      if (tokenBalances?.[idx]?.status === 'success' && tokenBalances[idx].result !== undefined) {
        try {
          raw = tokenBalances[idx].result;
          balance = Number(formatUnits(raw, token.decimals));
        } catch (err) {
          console.error(`Failed to parse balance for ${token.symbol}:`, err);
          balance = 0;
        }
      }

      result.push({ ...token, balance, raw });
    });

    return result;
  }, [tokenBalances, ethBalance]);

  const tokensWithBalance = balances.filter(t => t.balance > 0);
  const displayTokens = showAll ? balances : (tokensWithBalance.length > 0 ? tokensWithBalance : balances.slice(0, 6));
  const isLoading = tokensLoading || ethLoading;

  const formatBalance = (balance, decimals) => {
    if (balance === 0) return '0';
    if (balance < 0.000001) return '< 0.000001';
    if (decimals <= 6) return balance.toFixed(2);
    if (balance < 1) return balance.toFixed(6);
    if (balance < 1000) return balance.toFixed(4);
    return balance.toLocaleString('en-US', { maximumFractionDigits: 2 });
  };

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Coins size={16} color="var(--color-chart-purple)" />
          <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--color-text-muted)', margin: 0 }}>
            {label}
          </h4>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={() => refetchTokens()}
            style={{
              background: 'transparent', border: 'none', color: 'var(--color-text-muted)',
              cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center'
            }}
            title="Refresh balances"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => setShowAll(!showAll)}
            style={{
              background: 'transparent', border: 'none', color: 'var(--color-accent)',
              cursor: 'pointer', padding: '0.25rem', fontSize: '0.8rem', fontWeight: '500'
            }}
          >
            {showAll ? 'Show with balance' : `Show all (${BASE_TOKENS.length})`}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Loading token balances...
        </div>
      ) : (
        <div style={{
          display: 'grid', gap: '0.5rem',
          maxHeight: showAll ? '400px' : 'none', overflowY: showAll ? 'auto' : 'visible',
          paddingRight: showAll ? '0.5rem' : '0'
        }}>
          {displayTokens.map((token) => (
            <div
              key={token.symbol}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.6rem 0.75rem', background: token.balance > 0 ? 'var(--color-surface)' : 'transparent',
                borderRadius: '10px', transition: 'background 0.2s ease',
                border: token.balance > 0 ? '1px solid var(--color-border)' : '1px solid transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ fontSize: '1.1rem', width: '1.5rem', textAlign: 'center' }}>
                  {token.icon}
                </span>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text)' }}>
                    {token.symbol}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                    {token.name}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: '0.9rem', fontWeight: token.balance > 0 ? '600' : '400',
                  fontFamily: 'monospace',
                  color: token.balance > 0 ? 'var(--color-text)' : 'var(--color-text-muted)'
                }}>
                  {formatBalance(token.balance, token.decimals)}
                </div>
              </div>
            </div>
          ))}

          {tokensWithBalance.length === 0 && !showAll && (
            <div style={{
              padding: '1rem', textAlign: 'center', color: 'var(--color-text-muted)',
              fontSize: '0.85rem', lineHeight: 1.5
            }}>
              No token balances found for this address on Base.
              <br />
              <button
                onClick={() => setShowAll(true)}
                style={{
                  background: 'transparent', border: 'none', color: 'var(--color-accent)',
                  cursor: 'pointer', fontSize: '0.85rem', marginTop: '0.5rem', textDecoration: 'underline'
                }}
              >
                View all supported tokens
              </button>
            </div>
          )}
        </div>
      )}

      {tokensWithBalance.length > 0 && (
        <div style={{
          marginTop: '0.75rem', padding: '0.5rem 0.75rem', background: 'var(--color-surface)',
          borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {tokensWithBalance.length} token{tokensWithBalance.length !== 1 ? 's' : ''} with balance
          </span>
          <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-chart-purple)' }}>
            Base Mainnet
          </span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// TBA (Token Bound Account) Token Balances
// ============================================================================

/**
 * TBATokenBalances — displays token balances for a Token Bound Account.
 * The tbaAddress is resolved by the subgraph (via useLegacyVaults / getTBAAddress),
 * NOT computed locally. This ensures we use the real on-chain TBA address.
 */
const TBATokenBalances = ({ tbaAddress }) => {
  if (!tbaAddress || tbaAddress === '0x0000000000000000000000000000000000000000') {
    return null;
  }

  return (
    <div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        padding: '0.5rem 0.75rem', background: 'var(--color-chart-purple-bg)',
        borderRadius: '10px', marginTop: '1rem', marginBottom: '0.5rem'
      }}>
        <Shield size={14} color="var(--color-chart-purple)" />
        <span style={{ fontSize: '0.8rem', color: 'var(--color-chart-purple)', fontWeight: '500' }}>
          Vault Account (TBA): {truncateAddress(tbaAddress)}
        </span>
        <a
          href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${tbaAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--color-chart-purple)', display: 'flex', marginLeft: 'auto' }}
        >
          <ExternalLink size={12} />
        </a>
      </div>
      <TokenBalances walletAddress={tbaAddress} label="Vault Token Holdings" />
    </div>
  );
};

// ============================================================================
// Reset Timer (Check-In) Modal
// ============================================================================

const ResetTimerModal = ({ isOpen, onClose, moduleId, descendantModule, onSuccess }) => {
  const [days, setDays] = useState(30);
  const { resetTimer, isPending, isConfirming, isSuccess, error } = useResetModuleTimer();

  useEffect(() => {
    if (isSuccess) {
      onSuccess?.();
      onClose();
    }
  }, [isSuccess, onSuccess, onClose]);

  if (!isOpen) return null;

  const handleReset = () => {
    const timerSeconds = days * DAY_SECONDS;
    resetTimer(descendantModule, moduleId, timerSeconds);
  };

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      backdropFilter: 'blur(4px)'
    }} onClick={onClose}>
      <div style={{
        background: 'var(--color-bg)', border: '1px solid var(--color-border-strong)',
        borderRadius: '24px', padding: '2rem', maxWidth: '450px', width: '90%',
        boxShadow: 'var(--glass-shadow-lg)'
      }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '1rem' }}>
          Check In / Reset Timer
        </h3>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
          Reset your vault timer to prove you are still active. You can also change the check-in 
          duration for the next cycle.
        </p>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
            Check-In Duration (days)
          </label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            style={{
              width: '100%', padding: '0.75rem 1rem', background: 'var(--color-surface)',
              border: '1px solid var(--color-border-strong)', borderRadius: '12px',
              color: 'var(--color-text)', fontSize: '1rem', boxSizing: 'border-box'
            }}
          />
          <p style={{ fontSize: '0.8rem', color: 'var(--color-accent)', marginTop: '0.5rem' }}>
            End Date: {endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem', background: 'var(--color-error-bg)', border: '1px solid var(--color-error)',
            borderRadius: '12px', color: 'var(--color-error-text)', fontSize: '0.85rem', marginBottom: '1rem'
          }}>
            {error.message?.includes('User rejected') ? 'Transaction rejected by user' : 'Transaction failed. Please try again.'}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '0.75rem', background: 'var(--color-surface)',
            border: '1px solid var(--color-border-strong)', borderRadius: '12px',
            color: 'var(--color-text)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500'
          }}>
            Cancel
          </button>
          <button
            onClick={handleReset}
            disabled={isPending || isConfirming}
            style={{
              flex: 1, padding: '0.75rem', background: 'var(--color-success)',
              border: 'none', borderRadius: '12px', color: '#fff', cursor: (isPending || isConfirming) ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem', fontWeight: '600', opacity: (isPending || isConfirming) ? 0.7 : 1
            }}
          >
            {isPending ? 'Confirm in wallet...' : isConfirming ? 'Confirming...' : 'Check In'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Change Heir Modal
// ============================================================================

const ChangeHeirModal = ({ isOpen, onClose, moduleId, descendantModule, onSuccess }) => {
  const [heirAddress, setHeirAddress] = useState('');
  const [days, setDays] = useState(30);
  const { setModule, isPending, isConfirming, isSuccess, error } = useSetModule();

  useEffect(() => {
    if (isSuccess) {
      onSuccess?.();
      onClose();
    }
  }, [isSuccess, onSuccess, onClose]);

  if (!isOpen) return null;

  const isValidAddress = heirAddress.startsWith('0x') && heirAddress.length === 42;

  const handleSetHier = () => {
    if (!isValidAddress) return;
    const timerSeconds = days * DAY_SECONDS;
    setModule(descendantModule, moduleId, timerSeconds, heirAddress);
  };

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      backdropFilter: 'blur(4px)'
    }} onClick={onClose}>
      <div style={{
        background: 'var(--color-bg)', border: '1px solid var(--color-border-strong)',
        borderRadius: '24px', padding: '2rem', maxWidth: '450px', width: '90%',
        boxShadow: 'var(--glass-shadow-lg)'
      }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '1rem' }}>
          Set / Change Heir
        </h3>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
          Configure your heir's wallet address and the check-in timer. If the timer expires 
          without a check-in, your heir can claim the vault.
        </p>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
            Heir Wallet Address
          </label>
          <input
            type="text"
            value={heirAddress}
            onChange={(e) => setHeirAddress(e.target.value)}
            placeholder="0x..."
            style={{
              width: '100%', padding: '0.75rem 1rem', background: 'var(--color-surface)',
              border: `1px solid ${heirAddress && !isValidAddress ? 'var(--color-error)' : 'var(--color-border-strong)'}`,
              borderRadius: '12px', color: 'var(--color-text)', fontSize: '0.9rem',
              fontFamily: 'monospace', boxSizing: 'border-box'
            }}
          />
          {heirAddress && !isValidAddress && (
            <p style={{ fontSize: '0.8rem', color: 'var(--color-error)', marginTop: '0.25rem' }}>
              Invalid Ethereum address
            </p>
          )}
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
            Check-In Duration (days)
          </label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            style={{
              width: '100%', padding: '0.75rem 1rem', background: 'var(--color-surface)',
              border: '1px solid var(--color-border-strong)', borderRadius: '12px',
              color: 'var(--color-text)', fontSize: '1rem', boxSizing: 'border-box'
            }}
          />
          <p style={{ fontSize: '0.8rem', color: 'var(--color-accent)', marginTop: '0.5rem' }}>
            End Date: {endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem', background: 'var(--color-error-bg)', border: '1px solid var(--color-error)',
            borderRadius: '12px', color: 'var(--color-error-text)', fontSize: '0.85rem', marginBottom: '1rem'
          }}>
            {error.message?.includes('User rejected') ? 'Transaction rejected by user' : 'Transaction failed. Please try again.'}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '0.75rem', background: 'var(--color-surface)',
            border: '1px solid var(--color-border-strong)', borderRadius: '12px',
            color: 'var(--color-text)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500'
          }}>
            Cancel
          </button>
          <button
            onClick={handleSetHier}
            disabled={isPending || isConfirming || !isValidAddress}
            style={{
              flex: 1, padding: '0.75rem', background: isValidAddress ? 'var(--color-accent)' : 'var(--color-surface-strong)',
              border: 'none', borderRadius: '12px',
              color: isValidAddress ? '#000' : 'var(--color-text-muted)',
              cursor: (isPending || isConfirming || !isValidAddress) ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem', fontWeight: '600', opacity: (isPending || isConfirming) ? 0.7 : 1
            }}
          >
            {isPending ? 'Confirm in wallet...' : isConfirming ? 'Confirming...' : 'Set Heir'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Vault Module Card (reads on-chain data)
// ============================================================================

/**
 * VaultModuleCard — renders a single vault card with live on-chain data.
 *
 * @param {object} vault - Vault data from useLegacyVaults (ownedVaults or beneficiaryVaults)
 *   For owned vaults: { tokenId, tbaAddress, tokenContract, ... }
 *   For beneficiary vaults: { moduleId, descendantModule, beneficiary, endTimestamp, ... }
 * @param {string} address - Connected wallet address
 * @param {boolean} isOwner - Whether the connected wallet owns this vault's NFT
 * @param {function} onRefresh - Callback to refresh vault data
 */
const VaultModuleCard = ({ vault, address, isOwner, onRefresh }) => {
  const [showResetModal, setShowResetModal] = useState(false);
  const [showChangeHeirModal, setShowChangeHeirModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Normalize the moduleId — owned vaults use tokenId, beneficiary vaults use moduleId
  const moduleId = vault.tokenId || vault.moduleId;

  // Real TBA address from subgraph (only available for owned vaults)
  const tbaAddress = vault.tbaAddress || null;

  // Determine the correct descendant module contract:
  // - Owned vaults always use sentienceModule1 (the only module we query in the subgraph)
  // - Beneficiary vaults have a descendantModule field from the subgraph that may differ
  const descendantModule = vault.descendantModule || DESCENDANT_MODULE_ADDRESS;

  // Read LIVE on-chain module information (subgraph may lag behind)
  const { data: moduleInfo, refetch, isLoading, isError } = useModuleInformation(
    descendantModule,
    moduleId
  );

  // Claim hook for beneficiaries
  const { claimModule, isPending: isClaimPending, isConfirming: isClaimConfirming, isSuccess: claimSuccess, error: claimError } = useClaimModule();

  useEffect(() => {
    if (claimSuccess) {
      refetch();
    }
  }, [claimSuccess, refetch]);

  const heir = moduleInfo?.[0];
  const endTimestamp = moduleInfo?.[1] ? Number(moduleInfo[1]) : 0;
  const isConfigured = heir && heir !== '0x0000000000000000000000000000000000000000' && endTimestamp > 0;
  const isExpired = endTimestamp > 0 && getTimeRemaining(endTimestamp) <= 0;
  const isBeneficiary = heir?.toLowerCase() === address?.toLowerCase();
  const timeRemaining = endTimestamp > 0 ? getTimeRemaining(endTimestamp) : 0;
  const daysRemaining = Math.floor(timeRemaining / DAY_SECONDS);

  const getStatusInfo = () => {
    if (!isConfigured) return { color: 'var(--color-text-muted)', text: 'Not Configured', bg: 'var(--color-surface)' };
    if (isExpired) return { color: 'var(--color-error)', text: 'Expired - Claimable', bg: 'var(--color-error-bg)' };
    if (daysRemaining <= 7) return { color: 'var(--color-error)', text: 'Critical', bg: 'var(--color-error-bg)' };
    if (daysRemaining <= 30) return { color: 'var(--color-warning)', text: 'Check-in Soon', bg: 'var(--color-warning-bg)' };
    return { color: 'var(--color-success)', text: 'Active', bg: 'var(--color-success-bg)' };
  };

  const status = getStatusInfo();

  const handleRefresh = () => {
    refetch();
    onRefresh?.();
  };

  const handleClaim = () => {
    claimModule(descendantModule, moduleId);
  };

  return (
    <>
      <div style={{
        background: 'var(--glass-surface)', backdropFilter: 'blur(var(--glass-blur))',
        borderRadius: '20px', border: '1px solid var(--glass-border)', overflow: 'hidden',
        boxShadow: 'var(--glass-shadow-sm)', transition: 'all 0.2s ease'
      }}>
        {/* Card Header */}
        <div
          style={{ padding: '1.5rem', cursor: 'pointer', transition: 'background 0.2s ease' }}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', background: 'var(--color-chart-purple-bg)', borderRadius: '12px' }}>
                <Wallet color="var(--color-chart-purple)" size={24} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '600', margin: 0, color: 'var(--color-text)' }}>
                    Vault #{moduleId}
                  </h3>
                  <span style={{
                    padding: '0.25rem 0.5rem', background: 'var(--color-surface-strong)',
                    borderRadius: '6px', fontSize: '0.75rem', color: 'var(--color-text-muted)'
                  }}>
                    v1.0
                  </span>
                  <span style={{
                    padding: '0.25rem 0.5rem', background: 'var(--color-info-bg)',
                    color: 'var(--color-info)', borderRadius: '6px', fontSize: '0.75rem'
                  }}>
                    Base
                  </span>
                  <span style={{
                    padding: '0.25rem 0.5rem', background: status.bg,
                    color: status.color, borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600'
                  }}>
                    {status.text}
                  </span>
                </div>
                {isLoading && (
                  <p style={{ fontSize: '0.9rem', margin: 0, color: 'var(--color-text-muted)' }}>Loading on-chain data...</p>
                )}
                {isError && (
                  <p style={{ fontSize: '0.9rem', margin: 0, color: 'var(--color-error)' }}>Failed to load — click to retry</p>
                )}
                {isConfigured && !isLoading && (
                  <p style={{ fontSize: '0.9rem', margin: 0, color: status.color }}>
                    {isExpired ? 'Timer expired — ' : `${formatDuration(timeRemaining)} remaining — `}
                    Heir: {truncateAddress(heir)}
                  </p>
                )}
                {!isConfigured && !isLoading && !isError && (
                  <p style={{ fontSize: '0.9rem', margin: 0, color: 'var(--color-text-muted)' }}>
                    No heir configured yet — click to set up
                  </p>
                )}
              </div>
            </div>
            <ChevronRight
              color="var(--color-text-muted)" size={20}
              style={{ transition: 'transform 0.2s ease', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
            />
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid var(--color-border)' }}>
            {/* Countdown Timer */}
            {isConfigured && (
              <div style={{ marginTop: '1.5rem' }}>
                <CountdownTimer endTimestamp={endTimestamp} />
              </div>
            )}

            {/* Module Details */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2rem', marginTop: '1.5rem'
            }}>
              {/* Vault Info */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                  Vault Details
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <DetailRow label="Module ID" value={`#${moduleId}`} />
                  <DetailRow label="Module Contract" value={truncateAddress(descendantModule)} mono />
                  <DetailRow label="Heirloom Contract" value={truncateAddress(HEIRLOOM_CONTRACTS.heirloom)} mono />
                  <DetailRow label="Network" value="Base Mainnet" />
                  <DetailRow label="Status" value={status.text} color={status.color} />
                </div>
              </div>

              {/* Heir Info */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                  Heir Configuration
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <DetailRow 
                    label="Heir Address" 
                    value={isConfigured ? truncateAddress(heir) : 'Not set'} 
                    mono={isConfigured}
                    color={isConfigured ? 'var(--color-chart-purple)' : 'var(--color-text-muted)'}
                  />
                  {isConfigured && (
                    <>
                      <DetailRow
                        label="Timer Expiry"
                        value={new Date(endTimestamp * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      />
                      <DetailRow label="Time Remaining" value={isExpired ? 'Expired' : formatDuration(timeRemaining)} color={status.color} />
                    </>
                  )}
                  {isBeneficiary && (
                    <div style={{
                      padding: '0.75rem', background: 'var(--color-accent-bg)',
                      border: '1px solid var(--color-accent)', borderRadius: '12px', marginTop: '0.5rem'
                    }}>
                      <p style={{ color: 'var(--color-accent)', fontSize: '0.85rem', margin: 0, fontWeight: '600' }}>
                        You are the designated heir for this vault
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Token Bound Account Balances (real TBA address from subgraph) */}
            <TBATokenBalances tbaAddress={tbaAddress} />

            {/* Connected Wallet Balances */}
            <TokenBalances walletAddress={address} label="Connected Wallet Balances" />

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '2rem', flexWrap: 'wrap' }}>
              {/* Check-In / Reset Timer */}
              {isConfigured && !isExpired && isOwner && (
                <button
                  onClick={() => setShowResetModal(true)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem',
                    background: 'var(--color-success)', color: '#fff', border: 'none',
                    borderRadius: '12px', fontSize: '0.9rem', fontWeight: '600',
                    cursor: 'pointer', transition: 'all 0.2s ease'
                  }}
                >
                  <Clock size={16} />
                  <span>Check In</span>
                </button>
              )}

              {/* Set / Change Heir (owner only) */}
              {isOwner && (
                <button
                  onClick={() => setShowChangeHeirModal(true)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem',
                    background: isConfigured ? 'var(--color-surface-strong)' : 'var(--color-accent)',
                    color: isConfigured ? 'var(--color-text)' : '#000',
                    border: isConfigured ? '1px solid var(--color-border-strong)' : 'none',
                    borderRadius: '12px', fontSize: '0.9rem', fontWeight: isConfigured ? '500' : '600',
                    cursor: 'pointer', transition: 'all 0.2s ease'
                  }}
                >
                  <Settings size={16} />
                  <span>{isConfigured ? 'Change Heir' : 'Configure Heir'}</span>
                </button>
              )}

              {/* Claim (for beneficiaries when expired) */}
              {isExpired && isBeneficiary && (
                <button
                  onClick={handleClaim}
                  disabled={isClaimPending || isClaimConfirming}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem',
                    background: 'var(--color-chart-purple)', color: '#fff', border: 'none',
                    borderRadius: '12px', fontSize: '0.9rem', fontWeight: '600',
                    cursor: (isClaimPending || isClaimConfirming) ? 'not-allowed' : 'pointer',
                    opacity: (isClaimPending || isClaimConfirming) ? 0.7 : 1
                  }}
                >
                  <UserCheck size={16} />
                  <span>{isClaimPending ? 'Confirm in wallet...' : isClaimConfirming ? 'Claiming...' : 'Claim Vault'}</span>
                </button>
              )}

              {/* View on BaseScan */}
              <a
                href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${HEIRLOOM_CONTRACTS.heirloom}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem',
                  background: 'var(--color-surface-strong)', color: 'var(--color-text)',
                  border: '1px solid var(--color-border-strong)', borderRadius: '12px',
                  fontSize: '0.9rem', fontWeight: '500', textDecoration: 'none', cursor: 'pointer'
                }}
              >
                <ExternalLink size={16} />
                <span>BaseScan</span>
              </a>
            </div>

            {/* Claim Error */}
            {claimError && (
              <div style={{
                marginTop: '1rem', padding: '0.75rem', background: 'var(--color-error-bg)',
                border: '1px solid var(--color-error)', borderRadius: '12px',
                color: 'var(--color-error-text)', fontSize: '0.85rem'
              }}>
                {claimError.message?.includes('User rejected') ? 'Transaction rejected' : 'Claim failed. You may not be the designated beneficiary.'}
              </div>
            )}
          </div>
        )}
      </div>

      <ResetTimerModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        moduleId={moduleId}
        descendantModule={descendantModule}
        onSuccess={handleRefresh}
      />
      <ChangeHeirModal
        isOpen={showChangeHeirModal}
        onClose={() => setShowChangeHeirModal(false)}
        moduleId={moduleId}
        descendantModule={descendantModule}
        onSuccess={handleRefresh}
      />
    </>
  );
};

const DetailRow = ({ label, value, mono = false, color }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>{label}</span>
    <span style={{ 
      fontFamily: mono ? 'monospace' : 'inherit',
      fontSize: '0.9rem',
      color: color || 'var(--color-text)',
      fontWeight: color ? '600' : '400'
    }}>
      {value}
    </span>
  </div>
);

// ============================================================================
// Main Component
// ============================================================================

function BaseVaultsV1() {
  const navigate = useNavigate();
  const { address, isConnected } = useAppKitAccount();
  const { open } = useAppKit();
  
  // PIN unlock state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Real vault discovery via subgraph (returns actual token IDs and TBA addresses)
  const {
    ownedVaults,
    beneficiaryVaults,
    isLoading: isDiscovering,
    isError: isDiscoveryError,
    error: discoveryError,
    refetch: refetchVaults,
    invalidate: invalidateVaults,
    isCorrectNetwork,
  } = useLegacyVaults();

  // Session check
  useEffect(() => {
    if (!VaultService.user) navigate('/');
  }, [navigate]);

  const handleConnectWallet = useCallback(() => {
    open({ view: 'Connect' });
  }, [open]);

  const handlePinChange = useCallback((e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(value);
    setError('');
  }, []);

  const handlePinSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await VaultService.loadAllVaults(pin);
      if (result?.vaults !== undefined) {
        setIsUnlocked(true);
        setPin('');
        setShowPin(false);
      } else {
        setError('Invalid PIN. Please try again.');
      }
    } catch (err) {
      console.error('Failed to unlock vault:', err);
      setError('Invalid PIN or network error');
    } finally {
      setIsLoading(false);
    }
  }, [pin]);

  const handleRefresh = useCallback(() => {
    invalidateVaults();
  }, [invalidateVaults]);

  // Layout styles
  const pageStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
    color: 'var(--color-text)',
    fontFamily: 'var(--font-sans)',
    position: 'relative'
  };

  const containerStyle = {
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto'
  };

  // Step 1: Wallet not connected
  if (!isConnected) {
    return (
      <div style={pageStyle}>
        <div style={containerStyle}>
          <div style={{ marginBottom: '3rem' }}>
            <BackButton onClick={() => navigate('/estate')} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div style={{ background: 'var(--color-chart-purple-bg)', padding: '0.75rem', borderRadius: '12px' }}>
                <Shield color="var(--color-chart-purple)" size={28} />
              </div>
              <h1 style={{ 
                fontSize: '2rem', fontWeight: '600', margin: 0,
                background: 'linear-gradient(135deg, var(--color-chart-purple) 0%, var(--color-accent) 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
              }}>
                Base Vaults v1
              </h1>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', margin: 0, maxWidth: '600px' }}>
              Access your legacy Heirloom Protocol vaults deployed on Base mainnet
            </p>
          </div>
          <WalletConnectSection onConnect={handleConnectWallet} />
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Step 2: Wallet connected but vault not unlocked
  if (!isUnlocked) {
    return (
      <div style={pageStyle}>
        <div style={containerStyle}>
          <div style={{ marginBottom: '3rem' }}>
            <BackButton onClick={() => navigate('/estate')} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div style={{ background: 'var(--color-chart-purple-bg)', padding: '0.75rem', borderRadius: '12px' }}>
                <Shield color="var(--color-chart-purple)" size={28} />
              </div>
              <h1 style={{ 
                fontSize: '2rem', fontWeight: '600', margin: 0,
                background: 'linear-gradient(135deg, var(--color-chart-purple) 0%, var(--color-accent) 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
              }}>
                Base Vaults v1
              </h1>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', margin: 0, maxWidth: '600px' }}>
              Access your legacy Heirloom Protocol vaults deployed on Base mainnet
            </p>
          </div>

          {/* Connected wallet indicator */}
          <div style={{ maxWidth: '500px', margin: '0 auto 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem', background: 'var(--color-success-bg)',
              border: '1px solid var(--color-success)', borderRadius: '12px',
              fontSize: '0.85rem', color: 'var(--color-success)'
            }}>
              <Wallet size={14} />
              <span>Connected: {truncateAddress(address)}</span>
            </div>
          </div>

          <div style={{ maxWidth: '500px', margin: '0 auto' }}>
            <div style={{
              background: 'var(--glass-surface-strong)', backdropFilter: 'blur(var(--glass-blur-strong))',
              border: '1px solid var(--glass-border-strong)', borderRadius: '24px',
              padding: '3rem', boxShadow: 'var(--glass-shadow-lg)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', justifyContent: 'center' }}>
                <div style={{ background: 'var(--color-accent-bg)', padding: '1rem', borderRadius: '50%' }}>
                  <Lock color="var(--color-accent)" size={24} />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '600', margin: 0 }}>Vault Access Required</h2>
              </div>

              <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', textAlign: 'center', lineHeight: 1.6 }}>
                Enter your 4-digit PIN to access your Base Vaults v1. These are your original
                Heirloom Protocol vaults deployed on Base mainnet.
              </p>

              <form onSubmit={handlePinSubmit}>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.75rem', textAlign: 'center' }}>
                    Vault PIN
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={pin}
                      onChange={handlePinChange}
                      style={{
                        width: '100%', background: 'var(--color-surface)', border: '2px solid var(--color-border-strong)',
                        borderRadius: '16px', padding: '1.5rem 4rem 1.5rem 2rem', color: 'var(--color-text)',
                        textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5rem', outline: 'none',
                        fontFamily: 'monospace', boxSizing: 'border-box', transition: 'border-color 0.2s ease'
                      }}
                      placeholder="● ● ● ●"
                      maxLength={4}
                      autoComplete="off"
                      disabled={isLoading}
                      autoFocus
                      onFocus={(e) => e.target.style.borderColor = 'var(--color-accent)'}
                      onBlur={(e) => e.target.style.borderColor = 'var(--color-border-strong)'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      style={{
                        position: 'absolute', right: '1.2rem', top: '50%', transform: 'translateY(-50%)',
                        background: 'transparent', border: 'none', color: 'var(--color-text-muted)',
                        cursor: 'pointer', padding: '0.5rem'
                      }}
                    >
                      {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div style={{
                    marginBottom: '1.5rem', padding: '1rem', background: 'var(--color-error-bg)',
                    border: '1px solid var(--color-error)', borderRadius: '12px',
                    color: 'var(--color-error-text)', fontSize: '0.9rem', textAlign: 'center'
                  }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pin.length !== 4 || isLoading}
                  style={{
                    width: '100%',
                    background: pin.length === 4 && !isLoading ? 'var(--color-accent)' : 'var(--color-surface-strong)',
                    color: pin.length === 4 && !isLoading ? '#000' : 'var(--color-text-muted)',
                    border: 'none', padding: '1rem 1.5rem', borderRadius: '16px', fontSize: '1rem',
                    fontWeight: '600', cursor: pin.length === 4 && !isLoading ? 'pointer' : 'not-allowed',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {isLoading ? 'Verifying...' : 'Unlock Vaults'}
                </button>
              </form>

              <div style={{
                marginTop: '2rem', padding: '1rem', background: 'var(--color-info-bg)',
                border: '1px solid var(--color-info)', borderRadius: '12px'
              }}>
                <p style={{ color: 'var(--color-info)', fontSize: '0.9rem', margin: 0, lineHeight: 1.5 }}>
                  <strong>Note:</strong> This PIN is the same one you use for your main Heir vault.
                  If you haven't set up a PIN yet, please do so from your main dashboard first.
                </p>
              </div>
            </div>
          </div>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Step 3: Fully authenticated - show vaults with real on-chain data
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <BackButton onClick={() => navigate('/estate')} />
        <PageHeader onRefresh={handleRefresh} isLoading={isDiscovering} />

        {/* Connected wallet indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1rem', background: 'var(--color-success-bg)',
            border: '1px solid var(--color-success)', borderRadius: '12px',
            fontSize: '0.85rem', color: 'var(--color-success)'
          }}>
            <Wallet size={14} />
            <span>Connected: {truncateAddress(address)}</span>
          </div>
          <button
            onClick={() => open({ view: 'Account' })}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem', background: 'var(--color-surface)',
              border: '1px solid var(--color-border-strong)', borderRadius: '12px',
              fontSize: '0.85rem', color: 'var(--color-text-muted)', cursor: 'pointer'
            }}
          >
            Switch Wallet
          </button>
          {!isDiscovering && (
            <span style={{
              padding: '0.5rem 1rem', background: 'var(--color-chart-purple-bg)',
              border: '1px solid var(--color-chart-purple)', borderRadius: '12px',
              fontSize: '0.85rem', color: 'var(--color-chart-purple)', fontWeight: '600'
            }}>
              {ownedVaults.length} Owned{beneficiaryVaults.length > 0 ? ` · ${beneficiaryVaults.length} as Heir` : ''}
            </span>
          )}
          {!isCorrectNetwork && (
            <span style={{
              padding: '0.5rem 1rem', background: 'var(--color-warning-bg)',
              border: '1px solid var(--color-warning)', borderRadius: '12px',
              fontSize: '0.85rem', color: 'var(--color-warning)', fontWeight: '600'
            }}>
              Switch to Base network
            </span>
          )}
        </div>

        {/* Discovery errors */}
        {isDiscoveryError && (
          <div style={{
            marginBottom: '2rem', padding: '1rem', background: 'var(--color-error-bg)',
            border: '1px solid var(--color-error)', borderRadius: '12px', color: 'var(--color-error-text)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={20} />
              <span>{discoveryError?.message || 'Failed to load vault data. Please try again.'}</span>
            </div>
          </div>
        )}

        {error && (
          <div style={{
            marginBottom: '2rem', padding: '1rem', background: 'var(--color-error-bg)',
            border: '1px solid var(--color-error)', borderRadius: '12px', color: 'var(--color-error-text)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Loading state */}
        {isDiscovering && (
          <div style={{
            padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)',
            fontSize: '1rem'
          }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
            <p>Discovering your vaults from the subgraph...</p>
          </div>
        )}

        {/* Owned Vault Cards */}
        {!isDiscovering && ownedVaults.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Your Vaults ({ownedVaults.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {ownedVaults.map((vault) => (
                <VaultModuleCard
                  key={`owned-${vault.tokenId}`}
                  vault={vault}
                  address={address}
                  isOwner={true}
                  onRefresh={handleRefresh}
                />
              ))}
            </div>
          </div>
        )}

        {/* Beneficiary Vault Cards */}
        {!isDiscovering && beneficiaryVaults.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Vaults Where You Are Heir ({beneficiaryVaults.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {beneficiaryVaults.map((vault) => (
                <VaultModuleCard
                  key={`ben-${vault.moduleId}`}
                  vault={vault}
                  address={address}
                  isOwner={false}
                  onRefresh={handleRefresh}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!isDiscovering && ownedVaults.length === 0 && beneficiaryVaults.length === 0 && !isDiscoveryError && (
          <div style={{
            background: 'var(--glass-surface)', backdropFilter: 'blur(var(--glass-blur))',
            borderRadius: '24px', padding: '3rem', textAlign: 'center',
            border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow-md)'
          }}>
            <div style={{
              background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '50%',
              width: 'fit-content', margin: '0 auto 1.5rem'
            }}>
              <Shield color="var(--color-text-muted)" size={48} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--color-text)' }}>
              No Base Vaults v1 Found
            </h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
              No Sentience Module NFTs found for this wallet on Base mainnet.
            </p>
            <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.9rem', lineHeight: 1.4 }}>
              If you believe you should have vaults here, make sure you're connected with the correct wallet
              that holds your Heirloom Protocol NFTs.
            </p>
          </div>
        )}

        {/* Migration Info */}
        <div style={{
          marginTop: '3rem', padding: '1.5rem', background: 'var(--color-info-bg)',
          border: '1px solid var(--color-info)', borderRadius: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <AlertCircle color="var(--color-info)" size={20} style={{ marginTop: '0.125rem' }} />
            <div>
              <h3 style={{ fontWeight: '600', color: 'var(--color-info)', marginBottom: '0.75rem', fontSize: '1rem' }}>
                Migration to Heir v2
              </h3>
              <p style={{ color: 'var(--color-text)', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '0.75rem' }}>
                Base Vaults v1 are legacy contracts from the original Heirloom Protocol. 
                For enhanced features and multi-chain support, consider creating new vaults 
                using the latest Heir Protocol from your main dashboard.
              </p>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
                Your v1 vaults will continue to function independently and remain fully secure.
                Regular check-ins are still required to prevent beneficiary claims.
              </p>
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default BaseVaultsV1;
