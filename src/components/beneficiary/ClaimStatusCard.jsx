import React, { useState, useEffect, useCallback } from 'react';
import { Clock, CheckCircle, AlertTriangle, Gift, Coins, Image, ExternalLink } from 'lucide-react';
import { ethers } from 'ethers';
import { rateLimitedApiCall, pollingRateLimiter } from '../../utils/rateLimit';

const STATUS_CONFIG = {
  pending: {
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
    label: 'Pending',
    icon: Clock,
    description: 'Owner is still active'
  },
  grace: {
    color: '#f97316',
    bgColor: 'rgba(249, 115, 22, 0.1)',
    borderColor: 'rgba(249, 115, 22, 0.3)',
    label: 'Grace Period',
    icon: AlertTriangle,
    description: 'Inactivity detected, waiting for grace period'
  },
  claimable: {
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
    label: 'Claimable',
    icon: Gift,
    description: 'Ready to claim your inheritance'
  },
  claimed: {
    color: '#6b7280',
    bgColor: 'rgba(107, 114, 128, 0.1)',
    borderColor: 'rgba(107, 114, 128, 0.3)',
    label: 'Claimed',
    icon: CheckCircle,
    description: 'You have claimed this inheritance'
  }
};

const NETWORK_EXPLORERS = {
  ethereum: 'https://etherscan.io',
  polygon: 'https://polygonscan.com',
  base: 'https://basescan.org',
  avalanche: 'https://snowtrace.io',
  sepolia: 'https://sepolia.etherscan.io'
};

function ClaimCountdown({ targetTime }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = Date.now();
      const difference = targetTime - now;

      if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60)
      };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [targetTime]);

  const TimeBox = ({ value, label }) => (
    <div style={styles.timeBox}>
      <div style={styles.timeValue}>{String(value).padStart(2, '0')}</div>
      <div style={styles.timeLabel}>{label}</div>
    </div>
  );

  return (
    <div style={styles.countdownContainer}>
      <div style={styles.countdownLabel}>Claimable in:</div>
      <div style={styles.countdownBoxes}>
        <TimeBox value={timeLeft.days} label="days" />
        <TimeBox value={timeLeft.hours} label="hrs" />
        <TimeBox value={timeLeft.minutes} label="min" />
        <TimeBox value={timeLeft.seconds} label="sec" />
      </div>
    </div>
  );
}

function AssetsList({ assets }) {
  if (!assets || (assets.eth === '0' && (!assets.tokens || assets.tokens.length === 0) && (!assets.nfts || assets.nfts.length === 0))) {
    return null;
  }

  return (
    <div style={styles.assetsList}>
      <div style={styles.assetsTitle}>Assets:</div>
      {assets.eth && assets.eth !== '0' && (
        <div style={styles.assetRow}>
          <Coins size={16} color="#cfb53b" />
          <span>{parseFloat(assets.eth).toFixed(4)} ETH</span>
          {assets.ethUsd && <span style={styles.usdValue}>(${assets.ethUsd.toLocaleString()})</span>}
        </div>
      )}
      {assets.tokens && assets.tokens.map((token, idx) => (
        <div key={idx} style={styles.assetRow}>
          <Coins size={16} color="#8b5cf6" />
          <span>{parseFloat(token.amount).toFixed(4)} {token.symbol}</span>
          {token.usdValue && <span style={styles.usdValue}>(${token.usdValue.toLocaleString()})</span>}
        </div>
      ))}
      {assets.nfts && assets.nfts.length > 0 && (
        <div style={styles.assetRow}>
          <Image size={16} color="#ec4899" />
          <span>{assets.nfts.length} NFT{assets.nfts.length > 1 ? 's' : ''}</span>
        </div>
      )}
    </div>
  );
}

// Default claim fee in ETH (contract default is 0.001 ETH)
const DEFAULT_CLAIM_FEE = '0.001';

export default function ClaimStatusCard({
  contract,
  estateId: propEstateId,
  claimStatus: externalClaimStatus,
  onClaim,
  onClaimSuccess
}) {
  const [status, setStatus] = useState('pending');
  const [claimData, setClaimData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [claimFee, setClaimFee] = useState(DEFAULT_CLAIM_FEE);

  // Fallback ABI for common functions across generated contracts
  // The real ABI should come from contract.abi (stored when contract was deployed)
  const FALLBACK_ABI = [
    // These functions are present in all generated single-owner contracts
    "function claim() external",
    "function claimToken(address tokenAddress) external",
    "function isClaimable() external view returns (bool)",
    "function timeUntilClaimable() external view returns (uint256)",
    "function lastActivity() external view returns (uint256)",
    "function lockupPeriod() external view returns (uint256)",
    "function beneficiaryShares(address) external view returns (uint256)"
  ];

  // Use stored ABI from contract if available, otherwise use fallback
  const contractAbi = contract?.abi || FALLBACK_ABI;

  const fetchClaimStatus = useCallback(async () => {
    if (!contract?.contractAddress || !window.ethereum) {
      setLoading(false);
      return;
    }

    const cacheKey = `claim-status-${contract.contractAddress}`;
    
    try {
      await rateLimitedApiCall(
        cacheKey,
        async () => {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      const contractInstance = new ethers.Contract(
        contract.contractAddress,
        contractAbi,
        provider
      );

      // Get contract balance for display
      const balance = await provider.getBalance(contract.contractAddress);
      const ethBalance = ethers.formatEther(balance);

      // Calculate status using available contract functions
      let calculatedStatus = 'pending';
      let timeUntilClaimable = null;
      let lastActiveTime = null;
      let sharePercent = null;

      // Try to check if claimable
      let isClaimableResult = false;
      try {
        isClaimableResult = await contractInstance.isClaimable();
      } catch (e) {
        console.log('isClaimable() not available:', e.message);
      }

      // Try to get time until claimable
      try {
        const timeLeft = await contractInstance.timeUntilClaimable();
        const timeLeftMs = Number(timeLeft) * 1000;
        if (timeLeftMs > 0) {
          timeUntilClaimable = Date.now() + timeLeftMs;
        }
      } catch (e) {
        console.log('timeUntilClaimable() not available:', e.message);
      }

      // Try to get last activity
      try {
        const lastActivity = await contractInstance.lastActivity();
        lastActiveTime = new Date(Number(lastActivity) * 1000);
      } catch (e) {
        console.log('lastActivity() not available:', e.message);
      }

      // Try to get beneficiary share
      try {
        const share = await contractInstance.beneficiaryShares(userAddress);
        // Shares are in basis points (10000 = 100%)
        sharePercent = Number(share) / 100;
      } catch (e) {
        console.log('beneficiaryShares() not available:', e.message);
        // Try to get from stored contract info
        const distribution = contract.contractInfo?.distribution || {};
        const storedShare = distribution[userAddress.toLowerCase()];
        if (storedShare) {
          sharePercent = Number(storedShare);
        }
      }

      // Determine status
      if (isClaimableResult) {
        calculatedStatus = 'claimable';
      } else if (timeUntilClaimable && timeUntilClaimable > Date.now()) {
        // Check if we're in grace period vs pending
        // For now, show as pending - contract doesn't expose grace period separately
        calculatedStatus = 'pending';
      } else {
        calculatedStatus = 'pending';
      }

      // Check if user is a beneficiary (has a share > 0)
      const isBeneficiary = sharePercent && sharePercent > 0;
      if (!isBeneficiary) {
        console.log('User wallet not found as beneficiary in this contract');
      }

      setStatus(calculatedStatus);
      setClaimData({
        sharePercent,
        hasClaimed: false, // Contract doesn't track per-beneficiary claims in simple mode
        lastActive: lastActiveTime,
        timeUntilClaimable,
        isBeneficiary,
        assets: {
          eth: ethBalance,
          tokens: contract.contractInfo?.tokens || [],
          nfts: contract.contractInfo?.nfts || []
        }
      });
        },
        pollingRateLimiter
      );
    } catch (err) {
      console.error('Error fetching claim status:', err);
      
      // If rate limited, silently skip
      if (!err.message?.includes('Rate limited')) {
        // Fallback to basic status with error indication
        setStatus('pending');
        setError('Unable to fetch on-chain status. The contract may not be deployed yet.');
      }
    } finally {
      setLoading(false);
    }
  }, [contract, contractAbi]);

  useEffect(() => {
    fetchClaimStatus();
    // Poll every 2 minutes (reduced from 30s to prevent rate limiting)
    const interval = setInterval(fetchClaimStatus, 120000);
    return () => clearInterval(interval);
  }, [fetchClaimStatus]);

  const handleClaim = async () => {
    if (!window.ethereum || !contract?.contractAddress) return;

    setClaiming(true);
    setError(null);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contractInstance = new ethers.Contract(
        contract.contractAddress,
        contractAbi,
        signer
      );

      // Check if claimable first
      try {
        const isClaimable = await contractInstance.isClaimable();
        if (!isClaimable) {
          throw new Error('Inheritance is not yet claimable. The lockup period has not expired.');
        }
      } catch (checkErr) {
        // If isClaimable() doesn't exist, try to proceed anyway
        console.log('isClaimable check failed, attempting claim:', checkErr.message);
      }

      // Call claim() - the standard function in generated contracts
      // Generated contracts use claim() for ETH, claimToken(address) for tokens
      const tx = await contractInstance.claim();
      setTxHash(tx.hash);

      await tx.wait();

      setStatus('claimed');
      if (onClaimSuccess) {
        // Pass the actual assets data we fetched, not stale stored data
        onClaimSuccess(contract, tx.hash, claimData?.assets);
      }
    } catch (err) {
      console.error('Claim failed:', err);
      // Parse common error messages
      let errorMessage = err.reason || err.message || 'Claim failed';
      if (errorMessage.includes('Not claimable yet')) {
        errorMessage = 'Inheritance is not yet claimable. The lockup period has not expired.';
      } else if (errorMessage.includes('Not a beneficiary')) {
        errorMessage = 'You are not listed as a beneficiary for this estate.';
      } else if (errorMessage.includes('No share')) {
        errorMessage = 'You have no share allocated in this contract.';
      } else if (errorMessage.includes('Already claimed') || errorMessage.includes('already claimed')) {
        errorMessage = 'You have already claimed your share of this inheritance.';
      } else if (errorMessage.includes('user rejected')) {
        errorMessage = 'Transaction was rejected in wallet.';
      }
      setError(errorMessage);
    } finally {
      setClaiming(false);
    }
  };

  const statusConfig = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const StatusIcon = statusConfig.icon;
  const explorer = NETWORK_EXPLORERS[contract?.network?.toLowerCase()] || NETWORK_EXPLORERS.ethereum;

  // Use external claim status if provided (for backwards compatibility)
  const isProcessing = claiming || externalClaimStatus === 'processing';
  const isSuccess = status === 'claimed' || externalClaimStatus === 'success';

  if (loading) {
    return (
      <div style={styles.card}>
        <div style={styles.loadingState}>Loading claim status...</div>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      {/* Status Badge */}
      <div style={styles.header}>
        <div
          style={{
            ...styles.statusBadge,
            backgroundColor: statusConfig.bgColor,
            borderColor: statusConfig.borderColor,
            color: statusConfig.color
          }}
        >
          <StatusIcon size={16} />
          <span>{statusConfig.label}</span>
        </div>
        <span style={styles.contractId}>
          Estate #{contract._id?.slice(-6) || contract.contractAddress?.slice(-6)}
        </span>
      </div>

      {/* Share Info */}
      {claimData?.sharePercent && (
        <div style={styles.shareInfo}>
          <div style={styles.shareLabel}>Your Share:</div>
          <div style={styles.shareValue}>{claimData.sharePercent}%</div>
        </div>
      )}

      {/* Assets List */}
      <AssetsList assets={claimData?.assets} />

      {/* Contract Address */}
      <div style={styles.contractInfo}>
        <a
          href={`${explorer}/address/${contract.contractAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.contractLink}
        >
          <span style={styles.contractAddress}>
            {contract.contractAddress?.slice(0, 10)}...{contract.contractAddress?.slice(-8)}
          </span>
          <ExternalLink size={14} />
        </a>
        <span style={styles.network}>{contract.network}</span>
      </div>

      {/* Countdown (for pending/grace) */}
      {(status === 'pending' || status === 'grace') && claimData?.timeUntilClaimable && (
        <ClaimCountdown targetTime={claimData.timeUntilClaimable} />
      )}

      {/* Last Activity */}
      {claimData?.lastActive && status !== 'claimed' && (
        <div style={styles.lastActivity}>
          Owner last active: {claimData.lastActive.toLocaleDateString()}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div style={styles.errorMessage}>
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* Transaction Hash */}
      {txHash && (
        <div style={styles.txInfo}>
          <a
            href={`${explorer}/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            style={styles.txLink}
          >
            View transaction <ExternalLink size={12} />
          </a>
        </div>
      )}

      {/* Claim Fee Notice */}
      {status === 'claimable' && !isSuccess && (
        <div style={styles.feeNotice}>
          Claim fee: {claimFee} ETH (covers gas + platform fee)
        </div>
      )}

      {/* Action Buttons */}
      <div style={styles.actions}>
        {status === 'claimable' && !isSuccess && (
          <button
            onClick={onClaim || handleClaim}
            disabled={isProcessing}
            style={styles.primaryButton}
          >
            {isProcessing ? 'Processing...' : (
              <>
                <Gift size={18} />
                Claim Inheritance
              </>
            )}
          </button>
        )}

        {isSuccess && (
          <button disabled style={styles.successButton}>
            <CheckCircle size={18} />
            Claimed
          </button>
        )}

        {(status === 'pending' || status === 'grace') && (
          <div style={styles.waitingMessage}>
            {statusConfig.description}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  loadingState: {
    textAlign: 'center',
    padding: '2rem',
    opacity: 0.6
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.375rem 0.75rem',
    borderRadius: '20px',
    border: '1px solid',
    fontSize: '0.875rem',
    fontWeight: '600'
  },
  contractId: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)'
  },
  shareInfo: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '0.5rem'
  },
  shareLabel: {
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)'
  },
  shareValue: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#cfb53b'
  },
  assetsList: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1rem'
  },
  assetsTitle: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginBottom: '0.75rem'
  },
  assetRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.375rem 0',
    fontSize: '0.95rem'
  },
  usdValue: {
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  contractInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.85rem'
  },
  contractLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    color: 'var(--color-text-muted)',
    textDecoration: 'none',
    transition: 'color 0.2s'
  },
  contractAddress: {
    fontFamily: 'monospace'
  },
  network: {
    textTransform: 'capitalize',
    color: 'var(--color-text-muted)'
  },
  countdownContainer: {
    background: 'rgba(249, 115, 22, 0.1)',
    border: '1px solid rgba(249, 115, 22, 0.2)',
    borderRadius: '12px',
    padding: '1rem',
    textAlign: 'center'
  },
  countdownLabel: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginBottom: '0.75rem'
  },
  countdownBoxes: {
    display: 'flex',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  timeBox: {
    background: 'var(--color-surface)',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    minWidth: '50px',
    textAlign: 'center'
  },
  timeValue: {
    fontSize: '1.25rem',
    fontWeight: '700',
    fontFamily: 'monospace'
  },
  timeLabel: {
    fontSize: '0.7rem',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase'
  },
  lastActivity: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  errorMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: '#ef4444',
    fontSize: '0.9rem'
  },
  txInfo: {
    textAlign: 'center'
  },
  txLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.375rem',
    color: '#cfb53b',
    fontSize: '0.85rem',
    textDecoration: 'none'
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginTop: '0.5rem'
  },
  primaryButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.875rem 1.5rem',
    background: '#cfb53b',
    color: '#000',
    border: 'none',
    borderRadius: '25px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  successButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.875rem 1.5rem',
    background: '#10b981',
    color: '#000',
    border: 'none',
    borderRadius: '25px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'default'
  },
  waitingMessage: {
    textAlign: 'center',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)'
  },
  feeNotice: {
    textAlign: 'center',
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    padding: '0.5rem',
    background: 'rgba(207, 181, 59, 0.1)',
    borderRadius: '8px',
    border: '1px solid rgba(207, 181, 59, 0.2)'
  }
};
