import React, { useState } from 'react';
import { Shield, TrendingUp, Clock, AlertCircle, CheckCircle, Star } from 'lucide-react';

const TIERS = [
  {
    id: 'bronze',
    name: 'Bronze',
    color: '#CD7F32',
    icon: Shield,
    minStake: 1000,
    maxStake: 9999,
    apyPercent: 3,
    lockupDays: 30,
    earlyPenalty: 5,
    features: [
      'Basic yield generation',
      '30-day lockup period',
      'Monthly reward claims',
      'Standard support',
    ],
    recommended: false,
  },
  {
    id: 'silver',
    name: 'Silver',
    color: '#C0C0C0',
    icon: TrendingUp,
    minStake: 10000,
    maxStake: 99999,
    apyPercent: 5,
    lockupDays: 60,
    earlyPenalty: 3,
    features: [
      'Enhanced yield generation',
      '60-day lockup period',
      'Bi-weekly reward claims',
      'Priority support',
      'Auto-compound option',
    ],
    recommended: true,
  },
  {
    id: 'gold',
    name: 'Gold',
    color: '#FFD700',
    icon: Star,
    minStake: 100000,
    maxStake: null,
    apyPercent: 8,
    lockupDays: 90,
    earlyPenalty: 2,
    features: [
      'Maximum yield generation',
      '90-day lockup period',
      'Daily reward claims',
      'Dedicated support',
      'Auto-compound option',
      'Governance voting rights',
      'Early access to features',
    ],
    recommended: false,
  },
];

function formatStake(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(0)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(0)}K`;
  return value.toString();
}

function calculateProjection(amount, apyPercent, months) {
  const monthlyRate = apyPercent / 100 / 12;
  return amount * Math.pow(1 + monthlyRate, months) - amount;
}

export default function TierSelector({ onSelectTier, selectedChain, currentBalance }) {
  const [selectedTier, setSelectedTier] = useState(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [showProjection, setShowProjection] = useState(false);

  const handleSelect = (tier) => {
    setSelectedTier(tier.id);
    if (!stakeAmount) {
      setStakeAmount(tier.minStake.toString());
    }
    setShowProjection(true);
  };

  const handleStake = () => {
    if (!selectedTier || !stakeAmount) return;
    const amount = parseFloat(stakeAmount);
    const tier = TIERS.find(t => t.id === selectedTier);
    if (!tier) return;

    if (amount < tier.minStake) return;
    if (tier.maxStake && amount > tier.maxStake) return;

    onSelectTier?.({
      tier: selectedTier,
      amount,
      chain: selectedChain || 'evm',
    });
  };

  const amountNum = parseFloat(stakeAmount) || 0;
  const activeTier = TIERS.find(t => t.id === selectedTier);
  const isValidAmount = activeTier && amountNum >= activeTier.minStake && (!activeTier.maxStake || amountNum <= activeTier.maxStake);

  return (
    <div style={styles.container}>
      <div style={styles.sectionTitle}>Select Staking Tier</div>

      <div style={styles.tierGrid}>
        {TIERS.map((tier) => {
          const IconComponent = tier.icon;
          const isSelected = selectedTier === tier.id;

          return (
            <div
              key={tier.id}
              onClick={() => handleSelect(tier)}
              style={{
                ...styles.tierCard,
                borderColor: isSelected ? tier.color : 'var(--color-border)',
                background: isSelected ? `${tier.color}08` : 'transparent',
                boxShadow: isSelected ? `0 0 20px ${tier.color}15` : 'none',
              }}
            >
              {tier.recommended && (
                <div style={styles.recommendedTag}>Recommended</div>
              )}

              <div style={{ ...styles.tierIcon, background: `${tier.color}20` }}>
                <IconComponent size={24} style={{ color: tier.color }} />
              </div>

              <h3 style={{ ...styles.tierName, color: tier.color }}>{tier.name}</h3>

              <div style={styles.apyDisplay}>
                <span style={styles.apyValue}>{tier.apyPercent}%</span>
                <span style={styles.apyLabel}>APY</span>
              </div>

              <div style={styles.tierDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Min Stake</span>
                  <span style={styles.detailValue}>{formatStake(tier.minStake)} HEIR</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Max Stake</span>
                  <span style={styles.detailValue}>
                    {tier.maxStake ? `${formatStake(tier.maxStake)} HEIR` : 'Unlimited'}
                  </span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Lockup</span>
                  <span style={styles.detailValue}>{tier.lockupDays} days</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Early Unstake Fee</span>
                  <span style={styles.detailValue}>{tier.earlyPenalty}%</span>
                </div>
              </div>

              <div style={styles.featureList}>
                {tier.features.map((feature, idx) => (
                  <div key={idx} style={styles.featureItem}>
                    <CheckCircle size={14} style={{ color: tier.color, flexShrink: 0 }} />
                    <span style={styles.featureText}>{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={(e) => { e.stopPropagation(); handleSelect(tier); }}
                style={{
                  ...styles.selectButton,
                  background: isSelected ? tier.color : 'transparent',
                  color: isSelected ? '#000' : tier.color,
                  borderColor: tier.color,
                }}
              >
                {isSelected ? 'Selected' : 'Select'}
              </button>
            </div>
          );
        })}
      </div>

      {showProjection && activeTier && (
        <div style={styles.projectionPanel}>
          <h4 style={styles.projectionTitle}>
            Stake Calculator - {activeTier.name} Tier
          </h4>

          <div style={styles.inputGroup}>
            <label style={styles.inputLabel}>Stake Amount (HEIR)</label>
            <input
              type="number"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              min={activeTier.minStake}
              max={activeTier.maxStake || undefined}
              style={styles.input}
              placeholder={`Min: ${formatStake(activeTier.minStake)}`}
            />
            {!isValidAmount && amountNum > 0 && (
              <div style={styles.inputError}>
                <AlertCircle size={14} />
                {amountNum < activeTier.minStake
                  ? `Minimum stake: ${formatStake(activeTier.minStake)} HEIR`
                  : `Maximum stake: ${formatStake(activeTier.maxStake)} HEIR`}
              </div>
            )}
          </div>

          {isValidAmount && (
            <div style={styles.projectionGrid}>
              <div style={styles.projectionCard}>
                <div style={styles.projCardLabel}>3 Month Yield</div>
                <div style={{ ...styles.projCardValue, color: '#14F195' }}>
                  +{formatStake(Math.round(calculateProjection(amountNum, activeTier.apyPercent, 3)))} HEIR
                </div>
              </div>
              <div style={styles.projectionCard}>
                <div style={styles.projCardLabel}>6 Month Yield</div>
                <div style={{ ...styles.projCardValue, color: '#14F195' }}>
                  +{formatStake(Math.round(calculateProjection(amountNum, activeTier.apyPercent, 6)))} HEIR
                </div>
              </div>
              <div style={styles.projectionCard}>
                <div style={styles.projCardLabel}>12 Month Yield</div>
                <div style={{ ...styles.projCardValue, color: '#14F195' }}>
                  +{formatStake(Math.round(calculateProjection(amountNum, activeTier.apyPercent, 12)))} HEIR
                </div>
              </div>
              <div style={styles.projectionCard}>
                <div style={styles.projCardLabel}>Daily Reward</div>
                <div style={styles.projCardValue}>
                  ~{((amountNum * activeTier.apyPercent / 100) / 365).toFixed(2)} HEIR
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleStake}
            disabled={!isValidAmount}
            style={{
              ...styles.stakeButton,
              opacity: isValidAmount ? 1 : 0.5,
              cursor: isValidAmount ? 'pointer' : 'not-allowed',
            }}
          >
            <TrendingUp size={18} />
            Stake {isValidAmount ? `${formatStake(amountNum)} HEIR` : ''} at {activeTier.apyPercent}% APY
          </button>
        </div>
      )}

      <div style={styles.comparisonTable}>
        <h4 style={styles.projectionTitle}>Tier Comparison</h4>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Feature</th>
              {TIERS.map(t => (
                <th key={t.id} style={{ ...styles.th, color: t.color }}>{t.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={styles.td}>APY</td>
              {TIERS.map(t => <td key={t.id} style={{ ...styles.td, fontWeight: 700, color: '#14F195' }}>{t.apyPercent}%</td>)}
            </tr>
            <tr>
              <td style={styles.td}>Min Stake</td>
              {TIERS.map(t => <td key={t.id} style={styles.td}>{formatStake(t.minStake)}</td>)}
            </tr>
            <tr>
              <td style={styles.td}>Lockup</td>
              {TIERS.map(t => <td key={t.id} style={styles.td}>{t.lockupDays}d</td>)}
            </tr>
            <tr>
              <td style={styles.td}>Early Fee</td>
              {TIERS.map(t => <td key={t.id} style={styles.td}>{t.earlyPenalty}%</td>)}
            </tr>
            <tr>
              <td style={styles.td}>Auto-Compound</td>
              {TIERS.map(t => (
                <td key={t.id} style={styles.td}>
                  {t.id === 'bronze' ? '—' : <CheckCircle size={14} style={{ color: '#14F195' }} />}
                </td>
              ))}
            </tr>
            <tr>
              <td style={styles.td}>Governance</td>
              {TIERS.map(t => (
                <td key={t.id} style={styles.td}>
                  {t.id === 'gold' ? <CheckCircle size={14} style={{ color: '#14F195' }} /> : '—'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  container: {},
  sectionTitle: {
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600,
    marginBottom: '1.25rem',
  },
  tierGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  tierCard: {
    border: '1px solid',
    borderRadius: '16px',
    padding: '1.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  recommendedTag: {
    position: 'absolute',
    top: '-10px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '0.2rem 0.75rem',
    background: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)',
    color: '#fff',
    borderRadius: '4px',
    fontSize: '0.7rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  tierIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  tierName: { margin: '0 0 0.5rem', fontSize: '1.2rem', fontWeight: 700 },
  apyDisplay: { display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '1.25rem' },
  apyValue: { fontSize: '2rem', fontWeight: 800, color: 'var(--color-text)' },
  apyLabel: { fontSize: '0.85rem', color: 'var(--color-text-muted)' },
  tierDetails: { width: '100%', marginBottom: '1rem' },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.4rem 0',
    borderBottom: '1px solid var(--color-border)',
  },
  detailLabel: { color: 'var(--color-text-muted)', fontSize: '0.8rem' },
  detailValue: { color: 'var(--color-text)', fontSize: '0.8rem', fontWeight: 500 },
  featureList: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '1.25rem',
    textAlign: 'left',
  },
  featureItem: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  featureText: { color: 'var(--color-text)', fontSize: '0.8rem' },
  selectButton: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid',
    borderRadius: '10px',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  projectionPanel: {
    padding: '1.5rem',
    background: 'rgba(153, 69, 255, 0.05)',
    borderRadius: '16px',
    border: '1px solid rgba(153, 69, 255, 0.15)',
    marginBottom: '1.5rem',
  },
  projectionTitle: {
    margin: '0 0 1.25rem',
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600,
  },
  inputGroup: { marginBottom: '1.25rem' },
  inputLabel: {
    display: 'block',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    marginBottom: '0.5rem',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputError: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: '#FF6B6B',
    fontSize: '0.8rem',
    marginTop: '0.5rem',
  },
  projectionGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '0.75rem',
    marginBottom: '1.25rem',
  },
  projectionCard: {
    padding: '1rem',
    background: 'var(--color-surface)',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    textAlign: 'center',
  },
  projCardLabel: { color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' },
  projCardValue: { color: 'var(--color-text)', fontSize: '1rem', fontWeight: 700 },
  stakeButton: {
    width: '100%',
    padding: '1rem',
    background: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)',
    border: 'none',
    borderRadius: '12px',
    color: '#fff',
    fontWeight: 600,
    fontSize: '1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  comparisonTable: {
    padding: '1.5rem',
    background: 'rgba(0, 0, 0, 0.1)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'center',
    padding: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    fontWeight: 600,
    borderBottom: '1px solid var(--color-border)',
  },
  td: {
    textAlign: 'center',
    padding: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    borderBottom: '1px solid var(--color-border)',
  },
};
