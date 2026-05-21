import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';

const AVAILABLE_EVENTS = [
  { id: 'contract.generated', name: 'Contract Generated', description: 'When a new contract is generated' },
  { id: 'contract.deployed', name: 'Contract Deployed', description: 'When a contract is deployed on-chain' },
  { id: 'contract.compiled', name: 'Contract Compiled', description: 'When contract compilation completes' },
  { id: 'verification.complete', name: 'Verification Complete', description: 'When beneficiary verification completes' },
  { id: 'deadman.warning', name: 'Dead Man Switch Warning', description: '7 days before switch triggers' },
  { id: 'deadman.triggered', name: 'Dead Man Switch Triggered', description: 'When the switch is triggered' },
];

/**
 * WebhookModal - Create or Edit Webhook
 * @param {boolean} isOpen
 * @param {function} onClose
 * @param {function} onSave - Callback with saved webhook data
 * @param {object} initialData - If provided, edit mode
 */
export default function WebhookModal({ isOpen, onClose, onSave, initialData = null }) {
  const isEditing = !!initialData;
  const MotionDiv = motion.div;
  
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    events: [],
    secret: '',
    status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          name: initialData.name || '',
          url: initialData.url || '',
          events: initialData.events || [],
          secret: '', // Don't show existing secret, only allow setting new one if API supports rotation here, but typically we don't edit secret here.
          status: initialData.status || 'active'
        });
      } else {
        setFormData({
          name: '',
          url: '',
          events: [],
          secret: '',
          status: 'active'
        });
      }
      setError(null);
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = isEditing ? `/api/v1/webhooks/subscriptions/${initialData._id}` : '/api/v1/webhooks/subscriptions';
      const method = isEditing ? 'PATCH' : 'POST';
      
      const payload = {
        name: formData.name,
        url: formData.url,
        events: formData.events,
      };

      if (!isEditing && formData.secret) {
        payload.secret = formData.secret; // Only on create if API supports custom secret
      }
      
      if (isEditing) {
          payload.status = formData.status;
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (data.success) {
        onSave(data.data);
        onClose();
      } else {
        setError(data.error?.message || `Failed to ${isEditing ? 'update' : 'create'} webhook`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleEvent = (eventId) => {
    setFormData(prev => ({
      ...prev,
      events: prev.events.includes(eventId)
        ? prev.events.filter(e => e !== eventId)
        : [...prev.events, eventId]
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="dev-modal-overlay open" onClick={onClose}>
          <MotionDiv
            className="dev-modal max-w-lg"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="dev-modal-title">{isEditing ? 'Edit Webhook' : 'Create Webhook'}</h2>
              <button onClick={onClose} className="dev-modal-close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div className="dev-input-group">
                  <label className="dev-input-label">Name</label>
                  <input
                    type="text"
                    className="dev-input"
                    placeholder="e.g., Production Notifications"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="dev-input-group">
                  <label className="dev-input-label">Endpoint URL</label>
                  <input
                    type="url"
                    className="dev-input"
                    placeholder="https://your-app.com/webhooks/heir"
                    value={formData.url}
                    onChange={e => setFormData({ ...formData, url: e.target.value })}
                    required
                  />
                </div>

                <div className="dev-input-group">
                  <label className="dev-input-label">Events to Subscribe</label>
                  <div className="space-y-2 mt-2">
                    {AVAILABLE_EVENTS.map(event => (
                      <label
                        key={event.id}
                        className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all"
                        style={{
                          borderColor: formData.events.includes(event.id) ? 'var(--dev-accent)' : 'var(--dev-card-border)',
                          background: formData.events.includes(event.id) ? 'var(--dev-accent-bg)' : 'transparent'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.events.includes(event.id)}
                          onChange={() => toggleEvent(event.id)}
                          className="mt-1 rounded dev-checkbox"
                        />
                        <div>
                          <span className="font-medium">{event.name}</span>
                          <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>{event.description}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {!isEditing && (
                  <div className="dev-input-group">
                    <label className="dev-input-label">Secret (Optional)</label>
                    <input
                      type="text"
                      className="dev-input"
                      placeholder="Used to sign webhook payloads"
                      value={formData.secret}
                      onChange={e => setFormData({ ...formData, secret: e.target.value })}
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--dev-text-muted)' }}>
                      Leave empty to auto-generate a secret
                    </p>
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
                      <option value="paused">Paused</option>
                    </select>
                  </div>
                )}

                {error && (
                  <div className="dev-alert dev-alert-error">
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="dev-btn dev-btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || formData.events.length === 0}
                  className="dev-btn dev-btn-primary"
                >
                  {saving ? 'Saving...' : (isEditing ? 'Save Changes' : 'Create Webhook')}
                </button>
              </div>
            </form>
          </MotionDiv>
        </div>
      )}
    </AnimatePresence>
  );
}
