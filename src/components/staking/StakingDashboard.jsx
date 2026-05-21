import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, TrendingUp, RefreshCw, ArrowUpRight, ArrowDownRight, Clock, Shield } from 'lucide-react';
import ChainSelector, { CHAINS } from '../growth/ChainSelector';
import TierSelector from './TierSelector';

const TIER_DISPLAY = {
  bronze: { name: 'Bronze', color: '#CD7F32', apy: '3%' },
  silver: { name: 'Silver', color: '#C0C0C0', apy: '5%' },
  gold: { name: 'Gold', color: '#FFD700', apy: '8%' },
};

function formatCurrency(value) {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

function formatToken(value) {
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toFixed(2);
}

function daysUntil(timestamp) {
  const now = Math.floor(Date.now() / 1000);
  const diff = timestamp - now;
  if (diff <= 0) return 'Unlocked';
  const days = Math.ceil(diff / 86400);
  return `${days} day${days !== 1 ? 's' : ''}`;
}

export default function StakingDashboard({
  stakingPool,
  walletAddress,
  estateId,
  onStake,
  onUnstake,
  onClaim,
  onCompound,
}) {
  const [selectedChain, setSelectedChain] = useState('solana');
  const [positions, setPositions] = useState([]);
  const [rewardsData, setRewardsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  const loadData = useCallback(async () => {
    if (!stakingPool) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const activePositions = stakingPool.getActivePositions(estateId);
    setPositions(activePositions);

    if (walletAddress) {
      const rewards = stakingPool.getRewardsAccrued(walletAddress);
      setRewardsData(rewards);
    }

    setLoading(false);
  }, [stakingPool, walletAddress, estateId, refreshKey]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => setRefreshKey(k => k + 1), 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const totalStaked = positions.reduce((sum, p) => sum + p.amount, 0);
  const totalRewards = rewardsData?.totalAccrued || 0;
  const totalClaimed = rewardsData?.totalClaimed || 0;
  const chain = CHAINS[selectedChain];

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <RefreshCw size={24} style={{ color: 'var(--color-text-subtle)', animation: 'spin 1s linear infinite' }} />
        <span style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Loading staking data...</span>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: `${chain?.color || '#9945FF'}20` }}>
            <Wallet size={22} style={{ color: chain?.color || '#9945FF' }} />
          </div>
          <div>
            <h2 style={styles.title}>Staking Dashboard</h2>
            <p style={styles.subtitle}>Manage your estate staking positions</p>
          </div>
        </div>
        <div style={styles.headerRight}>
          <ChainSelector selectedChain={selectedChain} onChainChange={setSelectedChain} compact />
          <button onClick={() => setRefreshKey(k => k + 1)} style={styles.refreshButton}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Staked</div>
          <div style={styles.statValue}>{formatToken(totalStaked)}</div>
          <div style={styles.statUnit}>HEIR</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Pending Rewards</div>
          <div style={{ ...styles.statValue, color: '#14F195' }}>+{formatToken(totalRewards)}</div>
          <div style={styles.statUnit}>HEIR</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Claimed</div>
          <div style={styles.statValue}>{formatToken(totalClaimed)}</div>
          <div style={styles.statUnit}>HEIR</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Active Positions</div>
          <div style={styles.statValue}>{positions.length}</div>
          <div style={styles.statUnit}>positions</div>
        </div>
      </div>

      <div style={styles.tabBar}>
        {['overview', 'positions', 'tiers'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              ...styles.tab,
              ...(activeTab === tab ? styles.tabActive : {}),
              borderColor: activeTab === tab ? (chain?.color || '#9945FF') : 'transparent',
              color: activeTab === tab ? 'var(--color-text)' : 'var(--color-text-muted)',
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div style={styles.section}>
          {positions.length === 0 ? (
            <div style={styles.emptyState}>
              <Shield size={48} style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }} />
              <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', margin: 0 }}>
                No active staking positions
              </p>
              <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem', margin: '0.5rem 0 1.5rem' }}>
                Stake your HEIR tokens to earn yield on your estate
              </p>
              <button onClick={onStake} style={{ ...styles.primaryButton, background: chain?.gradient || '#9945FF' }}>
                <TrendingUp size={18} />
                Start Staking
              </button>
            </div>
          ) : (
            <>
              {positions.map(pos => (
                <div key={pos.id} style={styles.positionCard}>
                  <div style={styles.positionHeader}>
                    <div style={styles.positionTier}>
                      <span
                        style={{
                          ...styles.tierBadge,
                          background: `${TIER_DISPLAY[pos.tier]?.color || '#666'}20`,
                          color: TIER_DISPLAY[pos.tier]?.color || '#666',
                        }}
                      >
                        {TIER_DISPLAY[pos.tier]?.name || pos.tier} Tier
                      </span>
                      <span style={styles.apyLabel}>{TIER_DISPLAY[pos.tier]?.apy || '0%'} APY</span>
                    </div>
                    <span style={styles.chainBadge}>{pos.chain === 'solana' ? '◎ Solana' : '🔵 Base'}</span>
                  </div>

                  <div style={styles.positionStats}>
                    <div>
                      <div style={styles.posStatLabel}>Staked</div>
                      <div style={styles.posStatValue}>{formatToken(pos.amount)} HEIR</div>
                    </div>
                    <div>
                      <div style={styles.posStatLabel}>Rewards</div>
                      <div style={{ ...styles.posStatValue, color: '#14F195' }}>
                        +{formatToken(pos.pendingRewards || 0)} HEIR
                      </div>
                    </div>
                    <div>
                      <div style={styles.posStatLabel}>Lockup</div>
                      <div style={styles.posStatValue}>{daysUntil(pos.lockupEnd)}</div>
                    </div>
                  </div>

                  <div style={styles.positionActions}>
                    <button onClick={() => onClaim?.(pos)} style={styles.claimButton}>
                      <ArrowDownRight size={16} />
                      Claim
                    </button>
                    <button onClick={() => onCompound?.(pos)} style={styles.compoundButton}>
                      <RefreshCw size={16} />
                      Compound
                    </button>
                    <button onClick={() => onUnstake?.(pos)} style={styles.unstakeButton}>
                      <ArrowUpRight size={16} />
                      Unstake
                    </button>
                  </div>
                </div>
              ))}

              <button onClick={onStake} style={{ ...styles.addPositionButton, borderColor: chain?.color || '#9945FF', color: chain?.color || '#9945FF' }}>
                + Add New Position
              </button>
            </>
          )}
        </div>
      )}

      {activeTab === 'positions' && (
        <div style={styles.section}>
          {positions.length === 0 ? (
            <p style={styles.noData}>No positions to display</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Chain</th>
                  <th style={styles.th}>Tier</th>
                  <th style={styles.th}>Amount</th>
                  <th style={styles.th}>APY</th>
                  <th style={styles.th}>Rewards</th>
                  <th style={styles.th}>Lockup</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {positions.map(pos => (
                  <tr key={pos.id}>
                    <td style={styles.td}>{pos.chain === 'solana' ? '◎' : '🔵'} {pos.chain}</td>
                    <td style={styles.td}>
                      <span style={{ color: TIER_DISPLAY[pos.tier]?.color || '#666' }}>
                        {TIER_DISPLAY[pos.tier]?.name || pos.tier}
                      </span>
                    </td>
                    <td style={styles.td}>{formatToken(pos.amount)}</td>
                    <td style={styles.td}>{TIER_DISPLAY[pos.tier]?.apy || '—'}</td>
                    <td style={{ ...styles.td, color: '#14F195' }}>+{formatToken(pos.pendingRewards || 0)}</td>
                    <td style={styles.td}>{daysUntil(pos.lockupEnd)}</td>
                    <td style={styles.td}>
                      <span style={styles.statusActive}>Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'tiers' && (
        <div style={styles.section}>
          <TierSelector onSelectTier={onStake} selectedChain={selectedChain} />
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
    overflow: 'hidden',
  },
  loadingContainer: {
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
  },
  header: {
    padding: '1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  iconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  refreshButton: {
    background: 'none',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem',
    cursor: 'pointer',
    color: 'var(--color-text-muted)',
    display: 'flex',
    alignItems: 'center',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1px',
    background: 'var(--color-border)',
  },
  statCard: {
    padding: '1.25rem',
    background: 'var(--color-surface)',
    textAlign: 'center',
  },
  statLabel: { color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
  statValue: { color: 'var(--color-text)', fontSize: '1.5rem', fontWeight: 700 },
  statUnit: { color: 'var(--color-text-subtle)', fontSize: '0.75rem', marginTop: '0.25rem' },
  tabBar: {
    display: 'flex',
    padding: '0 1.5rem',
    gap: '0.5rem',
    borderBottom: '1px solid var(--color-border)',
  },
  tab: {
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    padding: '1rem 1.25rem',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 500,
    transition: 'all 0.2s',
  },
  tabActive: { fontWeight: 600 },
  section: { padding: '1.5rem' },
  emptyState: {
    textAlign: 'center',
    padding: '3rem 1rem',
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.875rem 2rem',
    border: 'none',
    borderRadius: '12px',
    color: '#fff',
    fontWeight: 600,
    fontSize: '1rem',
    cursor: 'pointer',
  },
  positionCard: {
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginBottom: '1rem',
  },
  positionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  positionTier: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  tierBadge: {
    padding: '0.25rem 0.75rem',
    borderRadius: '6px',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  apyLabel: { color: 'var(--color-text-muted)', fontSize: '0.8rem' },
  chainBadge: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  positionStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
    marginBottom: '1.25rem',
  },
  posStatLabel: { color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' },
  posStatValue: { color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 },
  positionActions: { display: 'flex', gap: '0.75rem' },
  claimButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.625rem',
    background: '#14F19520',
    border: '1px solid #14F19540',
    borderRadius: '10px',
    color: '#14F195',
    fontWeight: 500,
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  compoundButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.625rem',
    background: '#9945FF20',
    border: '1px solid #9945FF40',
    borderRadius: '10px',
    color: '#9945FF',
    fontWeight: 500,
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  unstakeButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.625rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontWeight: 500,
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  addPositionButton: {
    width: '100%',
    padding: '1rem',
    background: 'transparent',
    border: '1px dashed',
    borderRadius: '12px',
    fontWeight: 500,
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  noData: { color: 'var(--color-text-muted)', textAlign: 'center', padding: '2rem' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '0.75rem 1rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid var(--color-border)',
  },
  td: {
    padding: '0.875rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    borderBottom: '1px solid var(--color-border)',
  },
  statusActive: {
    padding: '0.2rem 0.6rem',
    background: '#14F19520',
    color: '#14F195',
    borderRadius: '4px',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
};
