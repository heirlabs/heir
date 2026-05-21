import React, { useState, useEffect } from 'react';
import { Wallet, Check, AlertCircle, Trophy, Link2, Users, Coins, Clock, Crown, Zap } from 'lucide-react';
import { API } from '../config';
import { DEFAI_CONFIG, getUserTier, calculateTokenAllocation, calculateVestedAmount } from '../config/defai.config';
import { 
  getSolanaProvider, 
  connectWallet, 
  signMessage, 
  encodeSignature,
  retryWithBackoff,
  formatErrorMessage 
} from '../utils/walletHelpers';

const DefaiMigrationTab = ({ token, isProfileOwner = false }) => {
  // Migration status
  const [status, setStatus] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Token migration state
  const [heirPoints, setHeirPoints] = useState(0);
  const [migrationPoints, setMigrationPoints] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [claimableTokens, setClaimableTokens] = useState(0);
  const [userTier, setUserTier] = useState(null);
  const [migrationStartDate] = useState(new Date('2026-02-01')); // Migration start date
  const [activeTab, setActiveTab] = useState('migration'); // 'migration' or 'tokens'

  // Wallet linking flow
  const [walletAddress, setWalletAddress] = useState('');
  const [eligibility, setEligibility] = useState(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [linkingWallet, setLinkingWallet] = useState(false);
  const [signingMessage, setSigningMessage] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, [token]);

  // Calculate combined totals when points change
  useEffect(() => {
    const combined = heirPoints + migrationPoints;
    setTotalPoints(combined);
    
    if (combined > 0) {
      // Calculate tier based on total combined points
      const tier = getUserTier(combined);
      setUserTier(tier);
      
      // Calculate total token allocation including tier multiplier
      const totalAllocation = calculateTokenAllocation(combined, true);
      setTotalTokens(totalAllocation);
      
      // Calculate claimable amount based on vesting
      const claimable = calculateVestedAmount(totalAllocation, migrationStartDate);
      setClaimableTokens(claimable);
    } else {
      setUserTier(null);
      setTotalTokens(0);
      setClaimableTokens(0);
    }
  }, [heirPoints, migrationPoints, migrationStartDate]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch leaderboard (public endpoint)
      const leaderboardRes = await fetch(`${API.URL}/api/defai-migration/leaderboard`);
      if (leaderboardRes.ok) {
        const leaderboardData = await leaderboardRes.json();
        setLeaderboard(leaderboardData?.leaderboard || []);
      }

      // Fetch user status if authenticated
      if (token) {
        const statusRes = await fetch(`${API.URL}/api/defai-migration/status`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setStatus(statusData);
          
          // Extract migration points from linked wallets
          const migrationPts = statusData.totalMigrationPoints || 0;
          setMigrationPoints(migrationPts);
        } else if (statusRes.status === 401) {
          // Token expired or invalid - clear status
          setStatus(null);
          setMigrationPoints(0);
        }

        // Fetch HEIR points for token allocation calculation
        try {
          const pointsRes = await fetch(`${API.URL}/api/waitlist/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (pointsRes.ok) {
            const pointsData = await pointsRes.json();
            const heirPts = pointsData.entry?.points || 0;
            setHeirPoints(heirPts);
          }
        } catch (pointsErr) {
          console.log('Points fetch optional:', pointsErr);
          setHeirPoints(0);
        }
      }
    } catch (err) {
      console.error('Failed to fetch DEFAI migration data:', err);
      // Don't show error for initial load failures - just show empty state
    } finally {
      setLoading(false);
    }
  };

  // Check wallet eligibility
  const handleCheckEligibility = async () => {
    if (!walletAddress.trim()) return;

    setCheckingEligibility(true);
    setEligibility(null);
    setError(null);

    try {
      const res = await fetch(`${API.URL}/api/defai-migration/check/${walletAddress.trim()}`);
      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else {
        setEligibility(data);
        if (data.alreadyClaimed) {
          setError('This wallet has already been linked to another account');
        }
      }
    } catch (err) {
      setError('Failed to check eligibility');
    } finally {
      setCheckingEligibility(false);
    }
  };

  // Connect and sign with Phantom/Solflare
  const handleConnectAndSign = async () => {
    if (!eligibility?.eligible || !token) {
      setError(!eligibility?.eligible ? 'Wallet not eligible' : 'Please sign in first');
      return;
    }

    setLinkingWallet(true);
    setError(null);

    try {
      // Ensure user has a Solana wallet available before making server calls
      if (!getSolanaProvider()) {
        throw new Error('Solana wallet not found. Please install Phantom or Solflare extension.');
      }

      // Step 1: Get nonce from server
      const nonceData = await retryWithBackoff(async () => {
        const res = await fetch(`${API.URL}/api/defai-migration/nonce`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ walletAddress: walletAddress.trim() })
        });
        
        if (res.status === 401) {
          throw new Error('Session expired. Please sign in again.');
        }
        
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to generate signing message');
        }
        
        return data;
      }, 3, 'Nonce generation');

      setSigningMessage(nonceData);

      // Step 2: Connect wallet and verify address
      await connectWallet();
      
      // Step 3: Sign the message
      const signature = await signMessage(nonceData.message, walletAddress.trim());
      
      // Step 4: Encode signature
      const signatureBase58 = await encodeSignature(signature);

      // Step 5: Submit to server
      const linkData = await retryWithBackoff(async () => {
        const res = await fetch(`${API.URL}/api/defai-migration/link`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            walletAddress: walletAddress.trim(),
            signature: signatureBase58,
            message: nonceData.message,
            timestamp: nonceData.timestamp
          })
        });
        
        if (res.status === 401) {
          throw new Error('Session expired. Please sign in again.');
        }
        
        if (res.status === 409) {
          const errorData = await res.json();
          throw new Error(errorData.error || 'This wallet has already been linked');
        }
        
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to link wallet');
        }
        
        return data;
      }, 3, 'Wallet linking');

      // Success!
      setSuccess({
        pointsAwarded: linkData.pointsAwarded,
        totalMigrationPoints: linkData.totalMigrationPoints
      });
      
      // Clear form
      setWalletAddress('');
      setEligibility(null);
      setSigningMessage(null);

      // Refresh data
      await fetchData();

      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
      
    } catch (err) {
      console.error('Wallet linking failed:', err);
      setError(formatErrorMessage(err));
      setSigningMessage(null);
    } finally {
      setLinkingWallet(false);
    }
  };

  // Format large numbers
  const formatPoints = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num?.toLocaleString() || '0';
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}></div>
      </div>
    );
  }

  // Format numbers for display
  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num?.toLocaleString() || '0';
  };

  // Calculate vesting progress
  const vestingProgress = claimableTokens > 0 ? (claimableTokens / totalTokens) * 100 : 0;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>
          <Coins size={20} color="#cfb53b" />
        </div>
        <div>
          <h3 style={styles.title}>DEFAI Token Migration</h3>
          <p style={styles.subtitle}>Claim your DEFAI tokens based on HEIR points and wallet history</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={styles.tabNav}>
        <button
          onClick={() => setActiveTab('tokens')}
          style={{
            ...styles.tab,
            ...(activeTab === 'tokens' ? styles.tabActive : {})
          }}
        >
          <Coins size={16} />
          Token Allocation
        </button>
        <button
          onClick={() => setActiveTab('migration')}
          style={{
            ...styles.tab,
            ...(activeTab === 'migration' ? styles.tabActive : {})
          }}
        >
          <Wallet size={16} />
          Wallet Migration
        </button>
      </div>

      {/* Token Allocation Tab */}
      {activeTab === 'tokens' && isProfileOwner && (
        <div style={styles.tabContent}>
          {/* Points & Tier Overview */}
          <div style={styles.overviewGrid}>
            <div style={styles.overviewCard}>
              <div style={styles.overviewIcon}>
                <Zap size={20} color="#cfb53b" />
              </div>
              <div>
                <div style={styles.overviewLabel}>HEIR Points</div>
                <div style={styles.overviewValue}>{formatNumber(heirPoints)}</div>
                <div style={styles.pointsSubtext}>Estate planning activities</div>
              </div>
            </div>

            <div style={styles.overviewCard}>
              <div style={styles.overviewIcon}>
                <Wallet size={20} color="#22c55e" />
              </div>
              <div>
                <div style={styles.overviewLabel}>Migration Points</div>
                <div style={styles.overviewValue}>{formatNumber(migrationPoints)}</div>
                <div style={styles.pointsSubtext}>From {status?.linkedWallets?.length || 0} linked wallets</div>
              </div>
            </div>

            <div style={styles.overviewCard}>
              <div style={styles.overviewIcon}>
                <Trophy size={20} color="#8b5cf6" />
              </div>
              <div>
                <div style={styles.overviewLabel}>Total Points</div>
                <div style={styles.overviewValue}>{formatNumber(totalPoints)}</div>
                <div style={styles.pointsSubtext}>Combined for allocation</div>
              </div>
            </div>
            
            {userTier && (
              <div style={styles.overviewCard}>
                <div style={styles.overviewIcon}>
                  <Crown size={20} color={userTier.name === 'LEGEND' ? '#9333ea' : userTier.name === 'GRANDMASTER' ? '#dc2626' : '#cfb53b'} />
                </div>
                <div>
                  <div style={styles.overviewLabel}>Tier</div>
                  <div style={{
                    ...styles.overviewValue,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    {userTier.badge} {userTier.name}
                  </div>
                  <div style={styles.multiplierBadge}>
                    {userTier.multiplier}x multiplier
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Token Allocation */}
          <div style={styles.tokenCard}>
            <div style={styles.tokenCardHeader}>
              <h4 style={styles.tokenCardTitle}>Your DEFAI Token Allocation</h4>
            </div>

            <div style={styles.tokenStats}>
              <div style={styles.tokenStat}>
                <div style={styles.tokenStatLabel}>Total Allocated</div>
                <div style={styles.tokenStatValue}>{formatNumber(totalTokens)} DEFAI</div>
              </div>
              <div style={styles.tokenStat}>
                <div style={styles.tokenStatLabel}>Available to Claim</div>
                <div style={styles.tokenStatValueHighlight}>{formatNumber(claimableTokens)} DEFAI</div>
              </div>
              <div style={styles.tokenStat}>
                <div style={styles.tokenStatLabel}>Locked (Vesting)</div>
                <div style={styles.tokenStatValue}>{formatNumber(totalTokens - claimableTokens)} DEFAI</div>
              </div>
            </div>

            {/* Vesting Progress */}
            <div style={styles.vestingSection}>
              <div style={styles.vestingHeader}>
                <Clock size={16} color="#cfb53b" />
                <span style={styles.vestingTitle}>Vesting Progress</span>
              </div>
              <div style={styles.progressBar}>
                <div 
                  style={{
                    ...styles.progressFill,
                    width: `${Math.min(vestingProgress, 100)}%`
                  }}
                />
              </div>
              <div style={styles.vestingDetails}>
                <span>{Math.round(vestingProgress)}% unlocked</span>
                <span>{DEFAI_CONFIG.VESTING.VESTING_MONTHS - Math.floor(vestingProgress / 100 * DEFAI_CONFIG.VESTING.VESTING_MONTHS)} months remaining</span>
              </div>
            </div>

            {/* Claim Button */}
            {claimableTokens > 0 && (
              <button 
                style={styles.claimButton}
                onClick={async () => {
                  try {
                    const res = await fetch(`${API.URL}/api/defai-migration/claim`, {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const data = await res.json();
                    if (res.ok) {
                      alert(`Successfully claimed ${data.claimedAmount.toLocaleString()} DEFAI!\nTransaction: ${data.txHash}`);
                      fetchData(); // Refresh data
                    } else {
                      alert(data.error || 'Claim failed');
                    }
                  } catch (e) {
                    console.error('Claim error:', e);
                    alert('Failed to process claim. Please try again.');
                  }
                }}
              >
                <Coins size={18} />
                Claim {formatNumber(claimableTokens)} DEFAI
              </button>
            )}

            {claimableTokens === 0 && totalTokens > 0 && (
              <div style={styles.noClaimMessage}>
                <Clock size={16} />
                <span>All tokens are currently in vesting period. Check back later!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wallet Migration Tab */}
      {activeTab === 'migration' && (
        <div style={styles.tabContent}>
          {/* User's Migration Status */}
      {isProfileOwner && status && (
        <div style={styles.statusCard}>
          <div style={styles.statusHeader}>
            <span style={styles.statusLabel}>Your Migration Points</span>
            <span style={styles.statusPoints}>
              {formatPoints(status.totalMigrationPoints)}
            </span>
          </div>

          {/* Linked Wallets */}
          {status.linkedWallets?.length > 0 && (
            <div style={styles.linkedWallets}>
              <div style={styles.linkedWalletsLabel}>
                Linked Wallets ({status.linkedWallets.length}/{status.maxWallets})
              </div>
              {status.linkedWallets.map((wallet, idx) => (
                <div key={idx} style={styles.linkedWallet}>
                  <span style={styles.walletAddress}>
                    {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                  </span>
                  <span style={styles.walletPoints}>
                    +{formatPoints(wallet.pointsAwarded)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Link More Prompt */}
          {status.canLinkMore && (
            <div style={styles.linkMorePrompt}>
              <Link2 size={14} />
              <span>You can link {status.maxWallets - (status.linkedWallets?.length || 0)} more wallets</span>
            </div>
          )}
        </div>
      )}

      {/* Wallet Linking UI - Show for authenticated profile owners */}
      {isProfileOwner && token && (
        <div style={styles.linkSection}>
          {/* Success Message */}
          {success && (
            <div style={styles.successBanner}>
              <Check size={18} color="#22c55e" />
              <div>
                <div style={styles.successTitle}>Wallet Linked!</div>
                <div style={styles.successPoints}>+{formatPoints(success.pointsAwarded)} migration points</div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div style={styles.errorBanner}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Wallet Input */}
          <div style={styles.inputGroup}>
            <label style={styles.inputLabel}>Solana Wallet Address</label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => {
                setWalletAddress(e.target.value);
                setEligibility(null);
                setError(null);
              }}
              placeholder="Enter your Solana wallet address..."
              style={styles.input}
            />
          </div>

          {/* Check Eligibility Button */}
          {!eligibility && (
            <button
              onClick={handleCheckEligibility}
              disabled={!walletAddress.trim() || checkingEligibility}
              style={{
                ...styles.button,
                ...styles.buttonSecondary,
                opacity: !walletAddress.trim() || checkingEligibility ? 0.5 : 1
              }}
            >
              {checkingEligibility ? (
                <>
                  <div style={styles.spinner}></div>
                  Checking...
                </>
              ) : (
                'Check Eligibility'
              )}
            </button>
          )}

          {/* Eligibility Result */}
          {eligibility && !eligibility.alreadyClaimed && (
            <div style={styles.eligibilityCard}>
              {eligibility.eligible ? (
                <>
                  <div style={styles.eligibilityHeader}>
                    <Check size={20} color="#22c55e" />
                    <span style={styles.eligibleText}>Eligible for Migration!</span>
                  </div>
                  <div style={styles.eligibilityDetails}>
                    {eligibility.march31Data && (
                      <div style={styles.snapshotRow}>
                        <span>March 31 Snapshot</span>
                        <span>{formatPoints(eligibility.march31Data.quantity)} tokens</span>
                      </div>
                    )}
                    {eligibility.may20Data && (
                      <div style={styles.snapshotRow}>
                        <span>May 20 Snapshot</span>
                        <span>{formatPoints(eligibility.may20Data.quantity)} tokens</span>
                      </div>
                    )}
                    <div style={styles.totalRow}>
                      <span>Total Points</span>
                      <span style={styles.totalPoints}>{formatPoints(eligibility.potentialPoints)}</span>
                    </div>
                  </div>
                  <button
                    onClick={handleConnectAndSign}
                    disabled={linkingWallet}
                    style={{
                      ...styles.button,
                      ...styles.buttonPrimary,
                      opacity: linkingWallet ? 0.7 : 1
                    }}
                  >
                    {linkingWallet ? (
                      <>
                        <div style={styles.spinner}></div>
                        {signingMessage ? 'Sign in Wallet...' : 'Preparing...'}
                      </>
                    ) : (
                      <>
                        <Wallet size={18} />
                        Connect & Sign to Claim
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div style={styles.notEligible}>
                  <AlertCircle size={20} color="#ef4444" />
                  <span>This wallet was not found in the DEFAI holder snapshots</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Wallet Linking Help - For users who can't see the form */}
      {!isProfileOwner && (
        <div style={styles.helpSection}>
          <div style={styles.helpIcon}>
            <Wallet size={18} color="#cfb53b" />
          </div>
          <div>
            <h4 style={styles.helpTitle}>Want to link your wallets?</h4>
            <p style={styles.helpText}>
              Go to your own profile to link Solana wallets and claim migration points.
            </p>
          </div>
        </div>
      )}

      {isProfileOwner && !token && (
        <div style={styles.helpSection}>
          <div style={styles.helpIcon}>
            <Lock size={18} color="#cfb53b" />
          </div>
          <div>
            <h4 style={styles.helpTitle}>Login Required</h4>
            <p style={styles.helpText}>
              Please log in to link your Solana wallets and claim migration points.
            </p>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div style={styles.leaderboardSection}>
        <div style={styles.leaderboardHeader}>
          <Trophy size={18} color="#cfb53b" />
          <h4 style={styles.leaderboardTitle}>Migration Leaderboard</h4>
        </div>

        {leaderboard.length === 0 ? (
          <div style={styles.emptyLeaderboard}>
            <Users size={24} style={{ opacity: 0.5 }} />
            <p>No migrations yet. Be the first!</p>
          </div>
        ) : (
          <div style={styles.leaderboardList}>
            {leaderboard.slice(0, 10).map((entry, idx) => (
              <div key={idx} style={styles.leaderboardRow}>
                <div style={styles.leaderboardRank}>
                  <span style={{
                    ...styles.rankBadge,
                    background: idx === 0 ? '#cfb53b' : 'var(--color-surface)',
                    color: idx === 0 ? '#000' : 'var(--color-text-muted)'
                  }}>
                    {idx + 1}
                  </span>
                </div>
                <div style={styles.leaderboardUser}>
                  <span style={styles.leaderboardUsername}>@{entry.username}</span>
                  <span style={styles.leaderboardWallets}>{entry.walletCount} wallet{entry.walletCount !== 1 ? 's' : ''}</span>
                </div>
                <div style={styles.leaderboardPoints}>
                  <span style={styles.leaderboardPointsValue}>{formatPoints(entry.totalMigrationPoints)}</span>
                  <span style={styles.leaderboardPointsLabel}>pts</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

        {/* Info Footer */}
        <div style={styles.infoFooter}>
          <p style={styles.infoText}>
            Link your Solana wallet that held DEFAI tokens to claim your migration points.
            Points are calculated from the March 31 and May 20 holder snapshots.
          </p>
        </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.5rem',
    minHeight: '300px'
  },
  tabNav: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    background: 'var(--color-surface)',
    padding: '0.25rem',
    borderRadius: '8px'
  },
  tab: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    background: 'transparent',
    border: 'none',
    borderRadius: '6px',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  tabActive: {
    background: 'rgba(207,181,59,0.15)',
    color: '#cfb53b',
    fontWeight: 600
  },
  tabContent: {
    marginBottom: '1.5rem'
  },
  overviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  overviewCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px'
  },
  overviewIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    background: 'rgba(207,181,59,0.15)',
    borderRadius: '10px'
  },
  overviewLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    marginBottom: '0.25rem'
  },
  overviewValue: {
    color: 'var(--color-text)',
    fontSize: '1.2rem',
    fontWeight: 700
  },
  pointsSubtext: {
    color: 'var(--color-text-subtle)',
    fontSize: '0.7rem',
    marginTop: '0.25rem'
  },
  multiplierBadge: {
    display: 'inline-block',
    padding: '0.15rem 0.5rem',
    background: 'rgba(207,181,59,0.2)',
    color: '#cfb53b',
    fontSize: '0.7rem',
    fontWeight: 600,
    borderRadius: '12px',
    marginTop: '0.25rem'
  },
  tokenCard: {
    background: 'linear-gradient(135deg, rgba(207,181,59,0.1) 0%, rgba(207,181,59,0.05) 100%)',
    border: '1px solid rgba(207,181,59,0.25)',
    borderRadius: '12px',
    padding: '1.5rem'
  },
  tokenCardHeader: {
    marginBottom: '1.5rem'
  },
  tokenCardTitle: {
    margin: 0,
    color: 'var(--color-text)',
    fontSize: '1.1rem',
    fontWeight: 600
  },
  tokenStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  tokenStat: {
    textAlign: 'center',
    padding: '1rem',
    background: 'rgba(0,0,0,0.2)',
    borderRadius: '8px'
  },
  tokenStatLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    marginBottom: '0.5rem'
  },
  tokenStatValue: {
    color: 'var(--color-text)',
    fontSize: '1.1rem',
    fontWeight: 700
  },
  tokenStatValueHighlight: {
    color: '#cfb53b',
    fontSize: '1.1rem',
    fontWeight: 700
  },
  vestingSection: {
    marginBottom: '1.5rem'
  },
  vestingHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem'
  },
  vestingTitle: {
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: 600
  },
  progressBar: {
    height: '8px',
    background: 'var(--color-surface)',
    borderRadius: '4px',
    overflow: 'hidden',
    marginBottom: '0.5rem'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b, #e6c547)',
    borderRadius: '4px',
    transition: 'width 0.3s ease'
  },
  vestingDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  claimButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '1rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '1rem',
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  noClaimMessage: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '1rem',
    background: 'rgba(251,191,36,0.1)',
    border: '1px solid rgba(251,191,36,0.2)',
    borderRadius: '8px',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem'
  },
  helpSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem',
    marginBottom: '1rem',
    background: 'rgba(207,181,59,0.1)',
    border: '1px solid rgba(207,181,59,0.2)',
    borderRadius: '8px'
  },
  helpIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    background: 'rgba(207,181,59,0.15)',
    borderRadius: '8px'
  },
  helpTitle: {
    margin: '0 0 0.25rem 0',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: 600
  },
  helpText: {
    margin: 0,
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    lineHeight: 1.4
  },
  loadingPulse: {
    height: '200px',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    animation: 'pulse 1.5s infinite'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  headerIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    background: 'rgba(207,181,59,0.15)',
    borderRadius: '10px'
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  subtitle: {
    margin: 0,
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  statusCard: {
    background: 'linear-gradient(135deg, rgba(207,181,59,0.15) 0%, rgba(207,181,59,0.05) 100%)',
    border: '1px solid rgba(207,181,59,0.25)',
    borderRadius: '10px',
    padding: '1rem',
    marginBottom: '1rem'
  },
  statusHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem'
  },
  statusLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  statusPoints: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#cfb53b'
  },
  linkedWallets: {
    borderTop: '1px solid var(--color-border)',
    paddingTop: '0.75rem'
  },
  linkedWalletsLabel: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)',
    marginBottom: '0.5rem'
  },
  linkedWallet: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.5rem 0',
    borderBottom: '1px solid var(--color-border)'
  },
  walletAddress: {
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  walletPoints: {
    color: '#22c55e',
    fontSize: '0.85rem',
    fontWeight: 600
  },
  linkMorePrompt: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.75rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  linkSection: {
    marginBottom: '1.5rem'
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.875rem',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    marginBottom: '1rem'
  },
  successTitle: {
    color: '#22c55e',
    fontWeight: 600,
    fontSize: '0.9rem'
  },
  successPoints: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '0.85rem',
    marginBottom: '1rem'
  },
  inputGroup: {
    marginBottom: '1rem'
  },
  inputLabel: {
    display: 'block',
    marginBottom: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontFamily: 'monospace',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box'
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.875rem 1rem',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  buttonPrimary: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    color: '#000'
  },
  buttonSecondary: {
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)'
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid rgba(0,0,0,0.2)',
    borderTopColor: 'currentColor',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
  },
  eligibilityCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '1rem',
    marginTop: '1rem'
  },
  eligibilityHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  eligibleText: {
    color: '#22c55e',
    fontWeight: 600
  },
  eligibilityDetails: {
    marginBottom: '1rem'
  },
  snapshotRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.5rem 0',
    borderBottom: '1px solid var(--color-border)',
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.75rem 0 0',
    fontSize: '0.9rem',
    fontWeight: 600
  },
  totalPoints: {
    color: '#cfb53b',
    fontSize: '1.1rem'
  },
  notEligible: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem'
  },
  leaderboardSection: {
    marginTop: '1.5rem',
    paddingTop: '1.5rem',
    borderTop: '1px solid var(--color-border)'
  },
  leaderboardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  leaderboardTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  emptyLeaderboard: {
    textAlign: 'center',
    padding: '2rem',
    color: 'var(--color-text-subtle)'
  },
  leaderboardList: {
    background: 'var(--color-surface)',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  leaderboardRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid var(--color-border)'
  },
  leaderboardRank: {
    width: '40px'
  },
  rankBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    fontSize: '0.8rem',
    fontWeight: 700
  },
  leaderboardUser: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column'
  },
  leaderboardUsername: {
    fontWeight: 600,
    color: 'var(--color-text)',
    fontSize: '0.9rem'
  },
  leaderboardWallets: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)'
  },
  leaderboardPoints: {
    textAlign: 'right'
  },
  leaderboardPointsValue: {
    fontWeight: 700,
    color: 'var(--color-text)',
    fontSize: '1rem'
  },
  leaderboardPointsLabel: {
    fontSize: '0.7rem',
    color: 'var(--color-text-subtle)',
    marginLeft: '0.25rem'
  },
  infoFooter: {
    marginTop: '1.5rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    borderRadius: '8px'
  },
  infoText: {
    margin: 0,
    fontSize: '0.8rem',
    color: 'var(--color-text-subtle)',
    lineHeight: 1.5
  }
};

export default DefaiMigrationTab;
