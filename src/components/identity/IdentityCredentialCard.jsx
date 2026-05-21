import React from 'react';
import { Shield, Award, AlertTriangle, CheckCircle, XCircle, Clock, ExternalLink } from 'lucide-react';

const CREDENTIAL_STYLES = {
  beneficiary: { color: '#10b981', bgColor: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)', icon: Shield },
  trustee: { color: '#6366f1', bgColor: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.3)', icon: Award },
  executor: { color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.3)', icon: Shield },
};

const VERIFICATION_BADGES = {
  basic: { label: 'Basic', color: '#9ca3af' },
  enhanced: { label: 'Enhanced', color: '#6366f1' },
  full: { label: 'Fully Verified', color: '#10b981' },
};

const CHAIN_NAMES = {
  1: 'Ethereum',
  137: 'Polygon',
  8453: 'Base',
  42161: 'Arbitrum',
};

const CHAIN_EXPLORERS = {
  1: 'https://etherscan.io/token',
  137: 'https://polygonscan.com/token',
  8453: 'https://basescan.org/token',
  42161: 'https://arbiscan.io/token',
};

function truncateAddress(address) {
  if (!address) return 'Unknown';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDate(isoString) {
  if (!isoString) return 'N/A';
  return new Date(isoString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

const IdentityCredentialCard = ({ credential, onRevoke, onAttest, onViewDetails, compact = false }) => {
  const style = CREDENTIAL_STYLES[credential.credentialType] || CREDENTIAL_STYLES.beneficiary;
  const verificationBadge = VERIFICATION_BADGES[credential.verificationLevel] || VERIFICATION_BADGES.basic;
  const CredentialIcon = style.icon;
  const chainName = CHAIN_NAMES[credential.chainId] || `Chain ${credential.chainId}`;
  const isRevoked = credential.isRevoked;

  return (
    <div
      style={{
        background: isRevoked ? 'rgba(107, 114, 128, 0.1)' : style.bgColor,
        border: `1px solid ${isRevoked ? 'rgba(107, 114, 128, 0.3)' : style.borderColor}`,
        borderRadius: '16px',
        padding: compact ? '1rem' : '1.5rem',
        opacity: isRevoked ? 0.7 : 1,
        transition: 'all 0.2s ease',
        cursor: onViewDetails ? 'pointer' : 'default',
      }}
      onClick={() => onViewDetails?.(credential)}
      onMouseEnter={(e) => { if (onViewDetails) e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={(e) => { if (onViewDetails) e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: compact ? '0.75rem' : '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: compact ? '36px' : '44px',
            height: compact ? '36px' : '44px',
            borderRadius: '12px',
            background: isRevoked ? 'rgba(107, 114, 128, 0.2)' : `${style.color}22`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <CredentialIcon size={compact ? 18 : 22} color={isRevoked ? '#6b7280' : style.color} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: compact ? '0.9rem' : '1rem', color: '#f3f4f6', textTransform: 'capitalize' }}>
              {credential.credentialType} Credential
            </div>
            <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>
              Token #{credential.tokenId} · {chainName}
            </div>
          </div>
        </div>

        {/* Status indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 10px',
          borderRadius: '999px',
          fontSize: '0.7rem',
          fontWeight: 600,
          background: isRevoked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          color: isRevoked ? '#ef4444' : '#10b981',
        }}>
          {isRevoked ? <XCircle size={12} /> : <CheckCircle size={12} />}
          {isRevoked ? 'Revoked' : 'Valid'}
        </div>
      </div>

      {/* Details */}
      {!compact && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Holder</div>
            <div style={{ fontSize: '0.85rem', color: '#d1d5db', fontFamily: 'monospace' }}>{truncateAddress(credential.holder)}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Issuer</div>
            <div style={{ fontSize: '0.85rem', color: '#d1d5db', fontFamily: 'monospace' }}>{truncateAddress(credential.issuer)}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Issued</div>
            <div style={{ fontSize: '0.85rem', color: '#d1d5db', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} />
              {formatDate(credential.issuedAt)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Verification</div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 500,
              background: `${verificationBadge.color}22`,
              color: verificationBadge.color,
            }}>
              {verificationBadge.label}
            </div>
          </div>
        </div>
      )}

      {/* Attestation count */}
      {credential.attestationCount > 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '0.5rem 0.75rem',
          borderRadius: '8px',
          background: 'rgba(99, 102, 241, 0.08)',
          marginBottom: compact ? '0.5rem' : '1rem',
          fontSize: '0.8rem',
          color: '#a5b4fc',
        }}>
          <Award size={14} />
          {credential.attestationCount} attestation{credential.attestationCount !== 1 ? 's' : ''}
        </div>
      )}

      {/* Revocation info */}
      {isRevoked && credential.revokedAt && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '0.5rem 0.75rem',
          borderRadius: '8px',
          background: 'rgba(239, 68, 68, 0.08)',
          marginBottom: compact ? '0.5rem' : '1rem',
          fontSize: '0.8rem',
          color: '#fca5a5',
        }}>
          <AlertTriangle size={14} />
          Revoked on {formatDate(credential.revokedAt)}
        </div>
      )}

      {/* Actions */}
      {!compact && !isRevoked && (onRevoke || onAttest) && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          {onAttest && (
            <button
              onClick={(e) => { e.stopPropagation(); onAttest(credential); }}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '8px',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                background: 'rgba(99, 102, 241, 0.1)',
                color: '#a5b4fc',
                fontSize: '0.8rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Award size={14} /> Attest
            </button>
          )}
          {onRevoke && (
            <button
              onClick={(e) => { e.stopPropagation(); onRevoke(credential); }}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '8px',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#fca5a5',
                fontSize: '0.8rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <XCircle size={14} /> Revoke
            </button>
          )}
        </div>
      )}

      {/* Explorer link */}
      {credential.txHash && !compact && (
        <a
          href={`${CHAIN_EXPLORERS[credential.chainId] || '#'}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            marginTop: '0.75rem',
            fontSize: '0.75rem',
            color: '#6b7280',
            textDecoration: 'none',
          }}
        >
          View on {chainName} <ExternalLink size={12} />
        </a>
      )}
    </div>
  );
};

export default IdentityCredentialCard;
