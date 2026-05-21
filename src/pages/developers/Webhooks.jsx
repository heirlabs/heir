import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import WebhookModal from '../../components/developers/WebhookModal';
import { WebhookTable } from '../../components/developers/WebhookRow';

export default function Webhooks() {
  const [webhooks, setWebhooks] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState(null);
  const [error, setError] = useState(null);

  const fetchWebhooks = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/webhooks/subscriptions', {
        credentials: 'include'
      });
      const data = await response.json();
      if (response.ok && data.success !== false) {
        setWebhooks(data.data || []);
      } else {
        setError(data.error?.message || 'Failed to load webhooks');
      }
    } catch (err) {
      setError('Unable to connect. Please check your connection.');
    }
  }, []);

  const fetchSubscription = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/billing/subscription', {
        credentials: 'include'
      });
      const data = await response.json();
      if (response.ok && data.success !== false) {
        setSubscription(data.data || null);
      }
    } catch {
      // Subscription fetch failure is non-critical — defaults will apply
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchWebhooks(), fetchSubscription()]);
      setLoading(false);
    };
    loadData();
  }, [fetchWebhooks, fetchSubscription]);

  const handleSaveWebhook = (webhook) => {
    if (editingWebhook) {
      setWebhooks(prev => prev.map(w => w._id === webhook._id ? webhook : w));
    } else {
      setWebhooks(prev => [...prev, webhook]);
    }
    setShowWebhookModal(false);
    setEditingWebhook(null);
  };

  const handleTestWebhook = async (webhookId) => {
    try {
      const response = await fetch(`/api/v1/webhooks/subscriptions/${webhookId}/test`, {
        method: 'POST',
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.error?.message || 'Test failed');
      }
      return data.data;
    } catch (err) {
      setError(err.message || 'Failed to test webhook');
      throw err;
    }
  };

  const handleEditWebhook = (webhookId) => {
    const webhook = webhooks.find(w => w._id === webhookId);
    if (webhook) {
      setEditingWebhook(webhook);
      setShowWebhookModal(true);
    }
  };

  const handleDeleteWebhook = async (webhookId) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return;

    try {
      const response = await fetch(`/api/v1/webhooks/subscriptions/${webhookId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setWebhooks(prev => prev.filter(w => w._id !== webhookId));
      } else {
        const data = await response.json();
        setError(data.error?.message || 'Failed to delete webhook');
      }
    } catch {
      setError('Failed to delete webhook. Please try again.');
    }
  };

  const handleCloseModal = () => {
    setShowWebhookModal(false);
    setEditingWebhook(null);
  };

  const webhookLimit = subscription?.limits?.webhooks || 0;
  const canCreateMore = webhookLimit === -1 || webhooks.length < webhookLimit;
  const isWebhooksEnabled = webhookLimit !== 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="dev-page-title">Webhooks</h1>
          <p className="dev-page-subtitle">
            Receive real-time notifications when events happen
          </p>
        </div>
        <button
          onClick={() => setShowWebhookModal(true)}
          disabled={!isWebhooksEnabled || !canCreateMore}
          className="dev-btn dev-btn-primary"
        >
          <Plus size={20} />
          Create Webhook
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="dev-alert dev-alert-error mb-6">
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

      {/* Not available on free plan */}
      {!isWebhooksEnabled && (
        <div className="dev-card text-center py-12 mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: 'var(--dev-accent-bg)' }}>
            <span className="text-3xl">🔔</span>
          </div>
          <h3 className="text-lg font-medium mb-2">Webhooks require Developer plan or higher</h3>
          <p style={{ color: 'var(--dev-text-secondary)' }} className="mb-6">
            Upgrade your plan to receive real-time event notifications via webhooks.
          </p>
          <a href="/developers/billing" className="dev-btn dev-btn-primary">
            Upgrade Plan
          </a>
        </div>
      )}

      {/* Limit info */}
      {isWebhooksEnabled && (
        <div className="mb-6 text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
          {webhookLimit === -1 ? (
            <span>Unlimited webhooks available</span>
          ) : (
            <span>
              {webhooks.length} of {webhookLimit} webhooks used •
              <span className="ml-1" style={{ color: 'var(--dev-accent)' }}>
                {subscription?.plan?.charAt(0).toUpperCase() + subscription?.plan?.slice(1) || 'Free'} Plan
              </span>
            </span>
          )}
        </div>
      )}

      {/* Webhooks list */}
      {isWebhooksEnabled && (
        <div className="dev-card">
          {loading ? (
            <WebhookTable
              webhooks={[]}
              loading={true}
              onTest={handleTestWebhook}
              onEdit={handleEditWebhook}
              onDelete={handleDeleteWebhook}
            />
          ) : webhooks.length === 0 ? (
            <div className="text-center py-8">
              <p style={{ color: 'var(--dev-text-secondary)' }} className="mb-4">No webhooks configured yet</p>
              <button
                onClick={() => setShowWebhookModal(true)}
                className="dev-btn dev-btn-primary dev-btn-sm"
              >
                Create Your First Webhook
              </button>
            </div>
          ) : (
            <WebhookTable
              webhooks={webhooks}
              onTest={handleTestWebhook}
              onEdit={handleEditWebhook}
              onDelete={handleDeleteWebhook}
            />
          )}
        </div>
      )}

      {/* Webhook security info */}
      {isWebhooksEnabled && (
        <div className="dev-card mt-8">
          <h3 className="dev-card-title mb-4">Webhook Security</h3>
          <p className="text-sm mb-4" style={{ color: 'var(--dev-text-secondary)' }}>
            All webhook payloads are signed with HMAC-SHA256. Verify the signature to ensure
            the request came from HEIR:
          </p>
          <div className="dev-code-block">
            <pre className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>{`const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const timestamp = signature.split(',')[0].split('=')[1];
  const sig = signature.split(',')[1].split('=')[1];

  const signedPayload = timestamp + '.' + JSON.stringify(payload);
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex');

  return sig === expectedSig;
}`}</pre>
          </div>
        </div>
      )}

      {/* Webhook Modal */}
      <WebhookModal
        isOpen={showWebhookModal}
        onClose={handleCloseModal}
        onSave={handleSaveWebhook}
        initialData={editingWebhook}
      />
    </motion.div>
  );
}
