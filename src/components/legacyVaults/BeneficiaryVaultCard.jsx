import React, { useState, useEffect } from 'react';
import { Clock, Gift, CheckCircle, ExternalLink } from 'lucide-react';
import { formatDuration, getTimeRemaining, truncateAddress, HEIRLOOM_CONTRACTS } from '../../services/contracts/heirloomContracts';

/**
 * Card component for displaying a vault where the user is the beneficiary
 * Shows countdown until claimable or claim button if ready
 */
const BeneficiaryVaultCard = ({ vault, onClick, onClaim }) => {
  const [timeRemaining, setTimeRemaining] = useState(getTimeRemaining(vault.endTimestamp));

  // Update countdown every second
  useEffect(() => {
    if (vault.claimed || vault.isClaimable) return;

    const interval = setInterval(() => {
      setTimeRemaining(getTimeRemaining(vault.endTimestamp));
    }, 1000);

    return () => clearInterval(interval);
  }, [vault.endTimestamp, vault.claimed, vault.isClaimable]);

  const getStatusConfig = () => {
    if (vault.claimed) {
      return {
        color: '#6b7280',
        bgColor: 'rgba(107, 114, 128, 0.1)',
        borderColor: 'rgba(107, 114, 128, 0.3)',
        label: 'Claimed',
        icon: CheckCircle,
      };
    }
    if (vault.isClaimable) {
      return {
        color: '#10b981',
        bgColor: 'rgba(16, 185, 129, 0.1)',
        borderColor: 'rgba(16, 185, 129, 0.3)',
        label: 'Ready to Claim',
        icon: Gift,
      };
    }
    return {
      color: '#8b5cf6',
      bgColor: 'rgba(139, 92, 246, 0.1)',
      borderColor: 'rgba(139, 92, 246, 0.3)',
      label: 'Pending',
      icon: Clock,
    };
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;

  const handleClaim = (e) => {
    e.stopPropagation();
    if (onClaim && vault.isClaimable) {
      onClaim(vault);
    }
  };

  return (
    <div
      onClick={() => onClick && onClick(vault)}
      style={{
        background: config.bgColor,
        border: `1px solid ${config.borderColor}`,
        borderRadius: '16px',
        padding: '1.5rem',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = `0 8px 24px ${config.borderColor}`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>
            Inheritance #{vault.moduleId}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <StatusIcon size={16} style={{ color: config.color }} />
            <span style={{
              fontSize: '0.8rem',
              fontWeight: '600',
              color: config.color,
              background: `${config.color}20`,
              padding: '0.25rem 0.5rem',
              borderRadius: '4px',
            }}>
              {config.label}
            </span>
          </div>
        </div>

        <a
          href={`${HEIRLOOM_CONTRACTS.blockExplorer}/address/${vault.descendantModule}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ color: 'var(--color-text-muted)', padding: '0.25rem' }}
        >
          <ExternalLink size={16} />
        </a>
      </div>

      {/* Timer */}
      {!vault.claimed && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '1rem',
          padding: '0.75rem',
          background: 'var(--color-surface)',
          borderRadius: '8px',
        }}>
          <Clock size={18} style={{ color: config.color }} />
          <div>
            <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>
              {vault.isClaimable ? 'Status' : 'Time Until Claimable'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: '600', color: config.color }}>
              {vault.isClaimable ? 'Ready to Claim' : formatDuration(timeRemaining)}
            </div>
          </div>
        </div>
      )}

      {/* From Address (Descendant Module) */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.7rem', opacity: 0.7, marginBottom: '0.25rem' }}>From Vault</div>
        <div style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
          {truncateAddress(vault.descendantModule)}
        </div>
      </div>

      {/* Claim Button */}
      {vault.isClaimable && !vault.claimed && (
        <button
          onClick={handleClaim}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            background: config.color,
            color: '#000',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '600',
            cursor: 'pointer',
            fontSize: '0.9rem',
            marginTop: '1rem',
          }}
        >
          <Gift size={16} />
          Claim Inheritance
        </button>
      )}

      {/* Claimed indicator */}
      {vault.claimed && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          padding: '0.5rem',
          color: config.color,
          fontSize: '0.85rem',
          marginTop: '1rem',
        }}>
          <CheckCircle size={14} />
          Already Claimed
        </div>
      )}
    </div>
  );
};

export default BeneficiaryVaultCard;
