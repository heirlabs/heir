import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, AlertTriangle, X, Key, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ApiKeyCard from '../../components/developers/ApiKeyCard';
import KeyModal from '../../components/developers/KeyModal';

export default function ApiKeys() {
  const [apiKeys, setApiKeys] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(null);
  const [error, setError] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const fetchApiKeys = useCallback(async () => {
    setError(null);
    try {
      const response = await fetch('/api/v1/api-keys', {
        credentials: 'include'
      });
      const result = await response.json();
      if (result.success) {
        setApiKeys(result.data);
      } else {
        setError(result.error?.message || 'Failed to load API keys');
      }
    } catch {
      setError('Unable to connect. Please check your connection.');
    }
  }, []);

  const fetchSubscription = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/billing/subscription', {
        credentials: 'include'
      });
      const result = await response.json();
      if (result.success) {
        setSubscription(result.data);
      }
    } catch {
      // Subscription fetch failure is non-critical — defaults will apply
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchApiKeys(), fetchSubscription()]);
      setLoading(false);
    };
    loadData();
  }, [fetchApiKeys, fetchSubscription]);

  const handleCreateKey = async () => {
    await fetchApiKeys();
  };

  const handleUpdateKey = async () => {
    await fetchApiKeys();
  };

  const handleCopyKey = async (key) => {
    await navigator.clipboard.writeText(key);
  };

  const handleRotateKey = async (keyId) => {
    setError(null);
    try {
      const response = await fetch(`/api/v1/api-keys/${keyId}/regenerate-webhook-secret`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      const result = await response.json();
      if (result.success) {
        await fetchApiKeys();
      } else {
        setError(result.error?.message || 'Failed to rotate key');
      }
    } catch {
      setError('Failed to rotate key. Please try again.');
    }
  };

  const handleRevokeKey = async (keyId) => {
    setRevoking(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/api-keys/${keyId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'User requested revocation' })
      });
      const result = await response.json();
      if (result.success) {
        setApiKeys(prev => prev.filter(k => (k._id || k.id) !== keyId));
        setShowRevokeConfirm(null);
      } else {
        setError(result.error?.message || 'Failed to revoke key');
      }
    } catch {
      setError('Failed to revoke key. Please try again.');
    }
    setRevoking(false);
  };

  const handleEditKey = (keyId) => {
    const keyToEdit = apiKeys.find(k => k.id === keyId || k._id === keyId);
    if (keyToEdit) {
      setEditingKey(keyToEdit);
      setShowKeyModal(true);
    }
  };

  const handleCloseModal = () => {
    setShowKeyModal(false);
    setEditingKey(null);
  };

  const keyLimit = subscription?.limits?.apiKeys || 1;
  const canCreateMore = keyLimit === -1 || apiKeys.length < keyLimit;
  const planName = subscription?.plan || 'free';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="dev-page-title">API Keys</h1>
          <p className="dev-page-subtitle">
            Manage your API keys for authentication
          </p>
        </div>
        <button
          onClick={() => setShowKeyModal(true)}
          disabled={!canCreateMore}
          className="dev-btn dev-btn-primary"
        >
          <Plus size={20} />
          Create New Key
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="dev-alert dev-alert-error mb-6">
          <X size={20} style={{ color: 'var(--dev-error)' }} className="flex-shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto"
            style={{ color: 'var(--dev-text-muted)' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Key limit warning */}
      {!canCreateMore && (
        <div className="dev-alert dev-alert-warning mb-6">
          <AlertTriangle size={20} style={{ color: 'var(--dev-warning)' }} className="flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium">API key limit reached</p>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              You've used all {keyLimit} API key{keyLimit !== 1 ? 's' : ''} available on the {planName} plan.
              Upgrade your plan or revoke unused keys to create more.
            </p>
          </div>
          <Link
            to="/developers/billing"
            className="dev-btn dev-btn-sm dev-btn-primary flex-shrink-0"
          >
            Upgrade <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      {/* Key count info */}
      {apiKeys.length > 0 && canCreateMore && (
        <div className="text-sm mb-4" style={{ color: 'var(--dev-text-muted)' }}>
          {apiKeys.length} of {keyLimit === -1 ? 'unlimited' : keyLimit} API key{keyLimit !== 1 ? 's' : ''} used
        </div>
      )}

      {/* API Keys List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <ApiKeyCard key={i} loading />
          ))}
        </div>
      ) : apiKeys.length === 0 ? (
        <div className="dev-card text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: 'var(--dev-accent-bg)' }}>
            <Key size={32} style={{ color: 'var(--dev-text-muted)' }} />
          </div>
          <h3 className="text-lg font-medium mb-2">No API keys yet</h3>
          <p className="mb-6" style={{ color: 'var(--dev-text-secondary)' }}>
            Create your first API key to start using the HEIR API
          </p>
          <button
            onClick={() => setShowKeyModal(true)}
            className="dev-btn dev-btn-primary"
          >
            Create Your First Key
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {apiKeys.map((apiKey) => (
            <ApiKeyCard
              key={apiKey._id || apiKey.id}
              apiKey={apiKey}
              onCopy={handleCopyKey}
              onRotate={() => handleRotateKey(apiKey._id || apiKey.id)}
              onRevoke={() => setShowRevokeConfirm(apiKey._id || apiKey.id)}
              onEdit={() => handleEditKey(apiKey._id || apiKey.id)}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Key Modal */}
      <KeyModal
        isOpen={showKeyModal}
        onClose={handleCloseModal}
        onSave={editingKey ? handleUpdateKey : handleCreateKey}
        currentPlan={planName}
        existingKeyCount={apiKeys.length}
        initialData={editingKey}
      />

      {/* Revoke Confirmation Modal */}
      {showRevokeConfirm && (
        <div className="dev-modal-overlay open">
          <div className="dev-modal max-w-md">
            <h2 className="dev-modal-title mb-4" style={{ color: 'var(--dev-error)' }}>Revoke API Key</h2>
            <p className="mb-6" style={{ color: 'var(--dev-text-secondary)' }}>
              Are you sure you want to revoke this API key? This action cannot be undone
              and any applications using this key will immediately lose access.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRevokeConfirm(null)}
                className="dev-btn dev-btn-ghost"
                disabled={revoking}
              >
                Cancel
              </button>
              <button
                onClick={() => handleRevokeKey(showRevokeConfirm)}
                className="dev-btn dev-btn-danger"
                disabled={revoking}
              >
                {revoking ? 'Revoking...' : 'Revoke Key'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
