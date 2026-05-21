import React, { useState, useEffect } from 'react';
import { Clock, Shield, AlertTriangle, Settings, RefreshCw, ExternalLink } from 'lucide-react';
import { formatDuration, getTimeRemaining, getVaultStatus, truncateAddress, HEIRLOOM_CONTRACTS } from '../../services/contracts/heirloomContracts';

/**
 * Card component for displaying an owned legacy vault
 * Shows vault status, timer, beneficiary, and quick actions
 */
const LegacyVaultCard = ({ vault, onClick, onCheckIn }) => {
  const [timeRemaining, setTimeRemaining] = useState(
    vault.endTimestamp ? getTimeRemaining(vault.endTimestamp) : null
  );

  // Update countdown every second
  useEffect(() => {
    if (!vault.endTimestamp || vault.claimed) return;

    const interval = setInterval(() => {
      setTimeRemaining(getTimeRemaining(vault.endTimestamp));
    }, 1000);

    return () => clearInterval(interval);
  }, [vault.endTimestamp, vault.claimed]);

  const status = getVaultStatus(vault);

  const statusConfig = {
    unconfigured: {
      color: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.1)',
      borderColor: 'rgba(245, 158, 11, 0.3)',
      label: 'Not Configured',
      icon: Settings,
    },
    active: {
      color: '#10b981',
      bgColor: 'rgba(16, 185, 129, 0.1)',
      borderColor: 'rgba(16, 185, 129, 0.3)',
      label: 'Active',
      icon: Shield,
    },
    expired: {
      color: '#ef4444',
      bgColor: 'rgba(239, 68, 68, 0.1)',
      borderColor: 'rgba(239, 68, 68, 0.3)',
      label: 'Expired',
      icon: AlertTriangle,
    },
    claimed: {
      color: '#6b7280',
      bgColor: 'rgba(107, 114, 128, 0.1)',
      borderColor: 'rgba(107, 114, 128, 0.3)',
      label: 'Claimed',
      icon: Shield,
    },
  };

  const config = statusConfig[status];
  const StatusIcon = config.icon;

  const handleCheckIn = (e) => {
    e.stopPropagation();
    if (onCheckIn && status === 'active') {
      onCheckIn(vault);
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
            Legacy Vault #{vault.tokenId}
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
          href={`${HEIRLOOM_CONTRACTS.blockExplorer}/token/${HEIRLOOM_CONTRACTS.sentienceModule1}?a=${vault.tokenId}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ color: 'var(--color-text-muted)', padding: '0.25rem' }}
        >
          <ExternalLink size={16} />
        </a>
      </div>

      {/* Timer (if configured) */}
      {vault.isConfigured && !vault.claimed && (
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
            <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>Time Remaining</div>
            <div style={{ fontSize: '1.1rem', fontWeight: '600', color: config.color }}>
              {timeRemaining !== null ? formatDuration(timeRemaining) : 'N/A'}
            </div>
          </div>
        </div>
      )}

      {/* Beneficiary */}
      {vault.isConfigured && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.7rem', opacity: 0.7, marginBottom: '0.25rem' }}>Beneficiary</div>
          <div style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {truncateAddress(vault.beneficiary)}
          </div>
        </div>
      )}

      {/* TBA Address */}
      {vault.tbaAddress && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.7rem', opacity: 0.7, marginBottom: '0.25rem' }}>Token Bound Account</div>
          <div style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {truncateAddress(vault.tbaAddress)}
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        {status === 'unconfigured' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClick && onClick(vault);
            }}
            style={{
              flex: 1,
              padding: '0.5rem 1rem',
              background: config.color,
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            Configure
          </button>
        )}

        {status === 'active' && (
          <button
            onClick={handleCheckIn}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              background: config.color,
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            <RefreshCw size={14} />
            Check In
          </button>
        )}

        {status === 'expired' && (
          <div style={{
            flex: 1,
            textAlign: 'center',
            padding: '0.5rem',
            color: config.color,
            fontSize: '0.85rem',
          }}>
            Beneficiary can claim
          </div>
        )}
      </div>
    </div>
  );
};

export default LegacyVaultCard;
