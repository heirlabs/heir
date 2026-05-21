export function formatUsd(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '$0.00';
  return `$${Number(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  })}`;
}

export function shortAddr(addr) {
  if (!addr) return '—';
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export const STATUS_COLORS = {
  draft: { bg: 'rgba(170,170,170,0.15)', fg: '#aaa' },
  pending_kyc: { bg: 'rgba(255,165,0,0.15)', fg: '#ffa500' },
  pending_vault: { bg: 'rgba(255,165,0,0.15)', fg: '#ffa500' },
  active: { bg: 'rgba(76,175,80,0.18)', fg: '#4caf50' },
  paused: { bg: 'rgba(207,181,59,0.18)', fg: '#cfb53b' },
  matured: { bg: 'rgba(98,168,229,0.18)', fg: '#62a8e5' },
  closed: { bg: 'rgba(120,120,120,0.18)', fg: '#888' }
};

export const STATUS_LABELS = {
  draft: 'Draft',
  pending_kyc: 'Awaiting KYC approval',
  pending_vault: 'Awaiting vault attachment',
  active: 'Active',
  paused: 'Paused',
  matured: 'Matured',
  closed: 'Closed'
};

export const APPROVAL_STATUS_COLORS = {
  pending: { bg: 'rgba(255,165,0,0.15)', fg: '#ffa500' },
  approved: { bg: 'rgba(76,175,80,0.15)', fg: '#4caf50' },
  rejected: { bg: 'rgba(255,107,107,0.15)', fg: '#ff6b6b' },
  expired: { bg: 'rgba(255,107,107,0.15)', fg: '#ff6b6b' },
  consumed: { bg: 'rgba(120,120,120,0.15)', fg: '#888' }
};

export const panelStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 16,
  padding: '1.25rem'
};

export const errorBannerStyle = {
  background: 'rgba(255,107,107,0.1)',
  border: '1px solid rgba(255,107,107,0.3)',
  borderRadius: 10,
  padding: '0.75rem 1rem',
  color: '#ff6b6b',
  display: 'flex',
  alignItems: 'center',
  gap: 8
};

export const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  background: 'var(--color-bg)',
  border: '1px solid var(--color-border)',
  borderRadius: 10,
  color: 'var(--color-text)',
  fontSize: 14
};

export const primaryButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
  color: '#000',
  border: 'none',
  padding: '0.55rem 1.1rem',
  borderRadius: 999,
  fontWeight: 700,
  cursor: 'pointer'
};

export const ghostButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text)',
  padding: '0.4rem 0.85rem',
  borderRadius: 999,
  cursor: 'pointer',
  fontSize: 13
};
