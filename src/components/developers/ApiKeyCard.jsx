import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Clipboard, RefreshCw, Trash2, Shield, MoreVertical, Check } from 'lucide-react';

/**
 * ApiKeyCard - Display and manage an API key
 * @param {object} apiKey - API key object with name, keyPrefix, tier, status, scopes, usage
 * @param {function} onCopy - Callback when key is copied
 * @param {function} onRotate - Callback to rotate the key
 * @param {function} onRevoke - Callback to revoke the key
 * @param {function} onEdit - Callback to edit key settings
 */
export default function ApiKeyCard({
  apiKey,
  onCopy,
  onRotate,
  onRevoke,
  onEdit,
  loading = false
}) {
  const MotionDiv = motion.div;
  const [isRevealed, setIsRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const {
    name = 'API Key',
    keyPrefix = 'heir_pk_****',
    fullKey,
    tier = 'public',
    status = 'active',
    scopes = [],
    usage = { total: 0, currentMonth: 0 },
    lastUsedAt,
    createdAt
  } = apiKey || {};

  const handleCopy = async () => {
    const keyToCopy = fullKey || keyPrefix;
    await navigator.clipboard.writeText(keyToCopy);
    setCopied(true);
    onCopy?.(keyToCopy);
    setTimeout(() => setCopied(false), 2000);
  };

  const tierColors = {
    public: 'dev-badge-free',
    free: 'dev-badge-free',
    developer: 'dev-badge-developer',
    partner: 'dev-badge-partner',
    internal: 'dev-badge-enterprise',
    enterprise: 'dev-badge-enterprise',
  };

  const statusColors = {
    active: 'dev-badge-success',
    expired: 'dev-badge-warning',
    revoked: 'dev-badge-error',
  };

  const maskKey = (key) => {
    if (!key) return '••••••••••••••••••••';
    if (isRevealed) return key;
    const prefix = key.split('_').slice(0, 2).join('_');
    return `${prefix}_${'•'.repeat(16)}${key.slice(-4)}`;
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatRelativeTime = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const then = new Date(date);
    const diffMs = now - then;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(date);
  };

  if (loading) {
    return (
      <div className="dev-api-key-card">
        <div className="flex justify-between mb-4">
          <div className="dev-skeleton h-6 w-40" />
          <div className="flex gap-2">
            <div className="dev-skeleton h-6 w-16 rounded-full" />
            <div className="dev-skeleton h-6 w-16 rounded-full" />
          </div>
        </div>
        <div className="dev-skeleton h-12 w-full mb-4" />
        <div className="dev-skeleton h-4 w-64" />
      </div>
    );
  }

  return (
    <MotionDiv 
      className="dev-api-key-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="dev-api-key-header">
        <div>
          <h3 className="dev-api-key-name">{name}</h3>
          <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
            Created {formatDate(createdAt)}
          </p>
        </div>
        <div className="dev-api-key-badges">
          <span className={`dev-badge ${statusColors[status]}`}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
          <span className={`dev-badge ${tierColors[tier]}`}>
            {tier.charAt(0).toUpperCase() + tier.slice(1)}
          </span>
        </div>
      </div>

      {/* Key value */}
      <div className="dev-api-key-value">
        <code className="flex-1 truncate" style={{ color: 'var(--dev-text-primary)' }}>
          {maskKey(fullKey || keyPrefix)}
        </code>
        
        <div className="flex items-center gap-1">
          {fullKey && (
            <button 
              onClick={() => setIsRevealed(!isRevealed)}
              className="dev-btn-ghost p-2 rounded-md"
              title={isRevealed ? 'Hide key' : 'Reveal key'}
            >
              {isRevealed ? (
                <EyeOff size={16} />
              ) : (
                <Eye size={16} />
              )}
            </button>
          )}
          
          <button 
            onClick={handleCopy}
            className="dev-btn-ghost p-2 rounded-md"
            title="Copy to clipboard"
          >
            <AnimatePresence mode="wait">
              {copied ? (
                <MotionDiv
                  key="check"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                >
                  <Check size={16} style={{ color: 'var(--dev-success)' }} />
                </MotionDiv>
              ) : (
                <MotionDiv
                  key="copy"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                >
                  <Clipboard size={16} />
                </MotionDiv>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Scopes */}
      {scopes.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="text-xs" style={{ color: 'var(--dev-text-muted)' }}>Scopes:</span>
          {scopes.map((scope) => (
            <span
              key={scope}
              className="text-xs px-2 py-0.5 rounded dev-scope-badge"
            >
              {scope}
            </span>
          ))}
        </div>
      )}

      {/* Meta info & Actions */}
      <div className="dev-api-key-meta">
        <div className="flex items-center gap-4 text-sm">
          <span>
            <span style={{ color: 'var(--dev-text-muted)' }}>Requests:</span>{' '}
            <span className="font-medium" style={{ color: 'var(--dev-text-primary)' }}>
              {usage.currentMonth?.toLocaleString() || 0}
            </span>
            <span style={{ color: 'var(--dev-text-muted)' }}> this month</span>
          </span>
          <span style={{ color: 'var(--dev-text-muted)' }}>•</span>
          <span>
            <span style={{ color: 'var(--dev-text-muted)' }}>Last used:</span>{' '}
            <span style={{ color: 'var(--dev-text-primary)' }}>{formatRelativeTime(lastUsedAt)}</span>
          </span>
        </div>

        <div className="dev-api-key-actions relative">
          {status === 'active' && (
            <>
              <button 
                onClick={onRotate}
                className="dev-btn dev-btn-ghost dev-btn-sm"
                title="Rotate key"
              >
                <RefreshCw size={16} />
                <span className="hidden sm:inline">Rotate</span>
              </button>

              <button 
                onClick={onEdit}
                className="dev-btn dev-btn-ghost dev-btn-sm"
                title="IP Whitelist"
              >
                <Shield size={16} />
                <span className="hidden sm:inline">Whitelist</span>
              </button>
            </>
          )}

          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="dev-btn dev-btn-ghost dev-btn-sm"
            >
              <MoreVertical size={16} />
            </button>

            <AnimatePresence>
              {showMenu && (
                <MotionDiv
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute right-0 top-full mt-1 z-10 rounded-lg shadow-lg overflow-hidden min-w-[150px]"
                  style={{ background: 'var(--dev-card-bg)', border: '1px solid var(--dev-card-border)' }}
                >
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onEdit?.();
                    }}
                    className="dev-dropdown-item w-full px-4 py-2 text-left text-sm flex items-center gap-2"
                  >
                    <Shield size={16} />
                    Edit Settings
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onRotate?.();
                    }}
                    className="dev-dropdown-item w-full px-4 py-2 text-left text-sm flex items-center gap-2"
                  >
                    <RefreshCw size={16} />
                    Rotate Key
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onRevoke?.();
                    }}
                    className="dev-dropdown-item-danger w-full px-4 py-2 text-left text-sm flex items-center gap-2"
                  >
                    <Trash2 size={16} />
                    Revoke Key
                  </button>
                </MotionDiv>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionDiv>
  );
}

