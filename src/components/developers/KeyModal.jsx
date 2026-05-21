import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clipboard, Check, AlertTriangle, Info } from 'lucide-react';

/**
 * KeyModal - API Key creation and editing
 * @param {boolean} isOpen - Modal visibility
 * @param {function} onClose - Close callback
 * @param {function} onSave - Save callback (create or update)
 * @param {string} currentPlan - User's current subscription plan
 * @param {number} existingKeyCount - Number of existing keys
 * @param {object} initialData - Data for editing (if null, creates new)
 */
export default function KeyModal({
  isOpen,
  onClose,
  onSave,
  currentPlan = 'free',
  existingKeyCount = 0,
  initialData = null
}) {
  const isEditing = !!initialData;
  const MotionDiv = motion.div;
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    scopes: ['contracts:read'],
    expiresIn: null,
    ipWhitelist: '',
    description: '',
    status: 'active'
  });
  const [createdKey, setCreatedKey] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          name: initialData.name || '',
          scopes: initialData.scopes || ['contracts:read'],
          expiresIn: null, // Can't easily change expiration of existing key logic without rotation usually, but let's assume we don't edit it or just show it
          ipWhitelist: initialData.metadata?.ipWhitelist ? initialData.metadata.ipWhitelist.join(', ') : '',
          description: initialData.metadata?.description || '',
          status: initialData.status || 'active'
        });
      } else {
        setFormData({
          name: '',
          scopes: ['contracts:read'],
          expiresIn: null,
          ipWhitelist: '',
          description: '',
          status: 'active'
        });
      }
      setStep(1);
      setError(null);
      setCreatedKey(null);
    }
  }, [isOpen, initialData]);

  const availableScopes = [
    { id: 'contracts:read', label: 'Contracts (Read)', description: 'View contract templates' },
    { id: 'contracts', label: 'Contracts (Full)', description: 'Generate and compile contracts' },
    { id: 'vaults:read', label: 'Vaults (Read)', description: 'View vault information' },
    { id: 'legal:read', label: 'Legal (Read)', description: 'View legal templates' },
    { id: 'webhooks', label: 'Webhooks', description: 'Manage webhook subscriptions', minPlan: 'developer' },
    { id: 'embed', label: 'Embed', description: 'Use embeddable wizard', minPlan: 'partner' },
  ];

  const planLimits = {
    free: { keys: 1, scopes: ['contracts:read', 'contracts'] },
    developer: { keys: 5, scopes: ['contracts:read', 'contracts', 'vaults:read', 'legal:read', 'webhooks'] },
    partner: { keys: -1, scopes: 'all' },
    enterprise: { keys: -1, scopes: 'all' },
  };

  const limits = planLimits[currentPlan] || planLimits.free;
  const canCreateMore = isEditing || limits.keys === -1 || existingKeyCount < limits.keys;

  const isScopeAvailable = (scopeId) => {
    const scope = availableScopes.find(s => s.id === scopeId);
    if (!scope?.minPlan) return true;
    
    const planOrder = ['free', 'developer', 'partner', 'enterprise'];
    const currentIndex = planOrder.indexOf(currentPlan);
    const requiredIndex = planOrder.indexOf(scope.minPlan);
    return currentIndex >= requiredIndex;
  };

  const handleScopeToggle = (scopeId) => {
    if (!isScopeAvailable(scopeId)) return;
    
    setFormData(prev => ({
      ...prev,
      scopes: prev.scopes.includes(scopeId)
        ? prev.scopes.filter(s => s !== scopeId)
        : [...prev.scopes, scopeId]
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const url = isEditing ? `/api/v1/api-keys/${initialData.id}` : '/api/v1/api-keys';
      const method = isEditing ? 'PATCH' : 'POST';
      
      const payload = {
        name: formData.name,
        scopes: formData.scopes,
        ipWhitelist: formData.ipWhitelist 
          ? formData.ipWhitelist.split(',').map(ip => ip.trim()).filter(Boolean)
          : [],
        description: formData.description
      };

      if (!isEditing) {
        payload.expiresIn = formData.expiresIn ? parseInt(formData.expiresIn) : null;
      } else {
        payload.status = formData.status;
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        if (isEditing) {
          onSave?.(result.data);
          onClose?.();
        } else {
          setCreatedKey(result.data.key);
          setStep(3);
          onSave?.(result.data);
        }
      } else {
        setError(result.error?.message || `Failed to ${isEditing ? 'update' : 'create'} API key`);
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(createdKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className={`dev-modal-overlay ${isOpen ? 'open' : ''}`} onClick={onClose}>
          <MotionDiv 
            className="dev-modal max-w-lg"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
          >
            {/* Header */}
            <div className="dev-modal-header">
              <h2 className="dev-modal-title">
                {step === 3 ? 'API Key Created!' : (isEditing ? 'Edit API Key' : 'Create API Key')}
              </h2>
              <button onClick={onClose} className="dev-modal-close">
                <X size={20} />
              </button>
            </div>

            {/* Step indicator (Only for creation) */}
            {!isEditing && step < 3 && (
              <div className="flex gap-2 mb-6">
                {[1, 2].map((s) => (
                  <div
                    key={s}
                    className="flex-1 h-1 rounded-full"
                    style={{ background: s <= step ? 'var(--dev-accent)' : 'var(--dev-card-border)' }}
                  />
                ))}
              </div>
            )}

            {/* Step 1: Name & Basic Info */}
            {step === 1 && (
              <div className="space-y-4">
                {!canCreateMore && !isEditing && (
                  <div className="dev-alert dev-alert-warning">
                    <AlertTriangle size={20} style={{ color: 'var(--dev-warning)' }} className="flex-shrink-0" />
                    <div>
                      <p className="font-medium">Key limit reached</p>
                      <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
                        Upgrade your plan to create more API keys.
                      </p>
                    </div>
                  </div>
                )}

                <div className="dev-input-group">
                  <label className="dev-input-label">Key Name *</label>
                  <input
                    type="text"
                    className="dev-input"
                    placeholder="e.g., Production API Key"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    disabled={!canCreateMore}
                  />
                </div>

                <div className="dev-input-group">
                  <label className="dev-input-label">Description (Optional)</label>
                  <input
                    type="text"
                    className="dev-input"
                    placeholder="What is this key used for?"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    disabled={!canCreateMore}
                  />
                </div>

                {!isEditing && (
                  <div className="dev-input-group">
                    <label className="dev-input-label">Expiration (Optional)</label>
                    <select
                      className="dev-select"
                      value={formData.expiresIn || ''}
                      onChange={(e) => setFormData({ ...formData, expiresIn: e.target.value || null })}
                      disabled={!canCreateMore}
                    >
                      <option value="">Never expires</option>
                      <option value="30">30 days</option>
                      <option value="90">90 days</option>
                      <option value="180">180 days</option>
                      <option value="365">1 year</option>
                    </select>
                  </div>
                )}

                {isEditing && (
                   <div className="dev-input-group">
                    <label className="dev-input-label">Status</label>
                    <select
                      className="dev-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={onClose} className="dev-btn dev-btn-ghost">
                    Cancel
                  </button>
                  <button 
                    onClick={() => setStep(2)}
                    disabled={!formData.name || !canCreateMore}
                    className="dev-btn dev-btn-primary"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Scopes & Permissions */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="dev-input-group">
                  <label className="dev-input-label">Permissions</label>
                  <div className="space-y-2">
                    {availableScopes.map((scope) => {
                      const available = isScopeAvailable(scope.id);
                      const selected = formData.scopes.includes(scope.id);
                      
                      return (
                        <label
                          key={scope.id}
                          className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                            !available ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                          style={{
                            borderColor: selected ? 'var(--dev-accent)' : 'var(--dev-card-border)',
                            background: selected ? 'var(--dev-accent-bg)' : 'transparent'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => handleScopeToggle(scope.id)}
                            disabled={!available}
                            className="mt-1 rounded dev-checkbox"
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{scope.label}</span>
                              {scope.minPlan && (
                                <span className={`dev-badge ${
                                  scope.minPlan === 'partner' ? 'dev-badge-partner' : 'dev-badge-developer'
                                }`}>
                                  {scope.minPlan}+
                                </span>
                              )}
                            </div>
                            <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>{scope.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="dev-input-group">
                  <label className="dev-input-label">IP Whitelist (Optional)</label>
                  <input
                    type="text"
                    className="dev-input"
                    placeholder="e.g., 192.168.1.1, 10.0.0.0/24"
                    value={formData.ipWhitelist}
                    onChange={(e) => setFormData({ ...formData, ipWhitelist: e.target.value })}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--dev-text-muted)' }}>
                    Comma-separated IP addresses or CIDR ranges. Leave empty to allow all.
                  </p>
                </div>

                {error && (
                  <div className="dev-alert dev-alert-error">
                    <X size={20} style={{ color: 'var(--dev-error)' }} className="flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex justify-between gap-3 mt-6">
                  <button onClick={() => setStep(1)} className="dev-btn dev-btn-ghost">
                    Back
                  </button>
                  <button 
                    onClick={handleSubmit}
                    disabled={formData.scopes.length === 0 || loading}
                    className="dev-btn dev-btn-primary"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        {isEditing ? 'Saving...' : 'Creating...'}
                      </>
                    ) : (
                      isEditing ? 'Save Changes' : 'Create Key'
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Key Created (Creation only) */}
            {step === 3 && createdKey && !isEditing && (
              <div className="space-y-4">
                <div className="dev-alert dev-alert-warning">
                  <AlertTriangle size={20} style={{ color: 'var(--dev-warning)' }} className="flex-shrink-0" />
                  <div>
                    <p className="font-medium">Save your API key!</p>
                    <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
                      This key will only be shown once. Copy it now.
                    </p>
                  </div>
                </div>

                <div className="dev-code-block relative">
                  <code className="block text-sm break-all pr-12" style={{ color: 'var(--dev-success)' }}>
                    {createdKey}
                  </code>
                  <button
                    onClick={handleCopy}
                    className="dev-code-copy"
                  >
                    {copied ? (
                      <Check size={16} style={{ color: 'var(--dev-success)' }} />
                    ) : (
                      <Clipboard size={16} />
                    )}
                  </button>
                </div>

                <div className="flex justify-end mt-6">
                  <button onClick={onClose} className="dev-btn dev-btn-primary">
                    Done
                  </button>
                </div>
              </div>
            )}
          </MotionDiv>
        </div>
      )}
    </AnimatePresence>
  );
}
