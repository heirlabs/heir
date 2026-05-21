import { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Trash2, Pencil, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

/**
 * WebhookRow - Display a webhook subscription
 * @param {object} webhook - Webhook data
 * @param {function} onTest - Test webhook callback
 * @param {function} onEdit - Edit webhook callback
 * @param {function} onDelete - Delete webhook callback
 */
export default function WebhookRow({
  webhook,
  onTest,
  onEdit,
  onDelete,
  loading = false
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const {
    _id,
    name,
    url,
    events = [],
    status = 'active',
    stats = {},
    lastDeliveryAt,
    lastDeliveryStatus
  } = webhook || {};

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    
    try {
      const result = await onTest?.(_id);
      setTestResult(result?.delivered ? 'success' : 'error');
    } catch {
      setTestResult('error');
    } finally {
      setTesting(false);
      setTimeout(() => setTestResult(null), 3000);
    }
  };

  const formatTime = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const statusIcons = {
    active: <CheckCircle size={16} style={{ color: 'var(--dev-success)' }} />,
    paused: <Clock size={16} style={{ color: 'var(--dev-warning)' }} />,
    disabled: <XCircle size={16} style={{ color: 'var(--dev-error)' }} />,
    failing: <AlertTriangle size={16} style={{ color: 'var(--dev-error)' }} />
  };

  const statusColors = {
    active: 'dev-badge-success',
    paused: 'dev-badge-warning',
    disabled: 'dev-badge-error',
    failing: 'dev-badge-error'
  };

  if (loading) {
    return (
      <tr>
        <td><div className="dev-skeleton h-4 w-32" /></td>
        <td><div className="dev-skeleton h-4 w-48" /></td>
        <td><div className="dev-skeleton h-4 w-24" /></td>
        <td><div className="dev-skeleton h-4 w-16" /></td>
        <td><div className="dev-skeleton h-4 w-20" /></td>
        <td><div className="dev-skeleton h-4 w-32" /></td>
      </tr>
    );
  }

  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="group"
    >
      <td className="py-4">
        <div>
          <p className="font-medium" style={{ color: 'var(--color-text)' }}>{name || 'Unnamed Webhook'}</p>
          <p className="text-xs truncate max-w-[200px]" style={{ color: 'var(--dev-text-muted)' }} title={url}>
            {url}
          </p>
        </div>
      </td>
      
      <td>
        <div className="flex flex-wrap gap-1 max-w-[200px]">
          {events.slice(0, 2).map((event, i) => (
            <span key={i} className="text-xs px-2 py-0.5 rounded dev-scope-badge">
              {event}
            </span>
          ))}
          {events.length > 2 && (
            <span className="text-xs px-2 py-0.5 rounded dev-scope-badge">
              +{events.length - 2}
            </span>
          )}
        </div>
      </td>

      <td>
        <span className={`dev-badge ${statusColors[status]}`}>
          {statusIcons[status]}
          <span className="ml-1">{status}</span>
        </span>
      </td>

      <td style={{ color: 'var(--dev-text-secondary)' }}>
        {stats.totalDeliveries?.toLocaleString() || 0}
      </td>

      <td className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
        {lastDeliveryAt ? (
          <div>
            <p>{formatTime(lastDeliveryAt)}</p>
            <p className="text-xs" style={{
              color: lastDeliveryStatus >= 200 && lastDeliveryStatus < 300
                ? 'var(--dev-success)'
                : 'var(--dev-error)'
            }}>
              Status: {lastDeliveryStatus}
            </p>
          </div>
        ) : (
          'Never'
        )}
      </td>

      <td>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleTest}
            disabled={testing || status === 'disabled'}
            className="dev-btn dev-btn-ghost dev-btn-sm"
            title="Send test webhook"
          >
            {testing ? (
              <span className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--dev-card-border)', borderTopColor: 'transparent' }} />
            ) : testResult === 'success' ? (
              <CheckCircle size={16} style={{ color: 'var(--dev-success)' }} />
            ) : testResult === 'error' ? (
              <XCircle size={16} style={{ color: 'var(--dev-error)' }} />
            ) : (
              <Play size={16} />
            )}
          </button>

          <button
            onClick={() => onEdit?.(_id)}
            className="dev-btn dev-btn-ghost dev-btn-sm"
            title="Edit webhook"
          >
            <Pencil size={16} />
          </button>

          <button
            onClick={() => onDelete?.(_id)}
            className="dev-btn dev-btn-ghost dev-btn-sm"
            style={{ color: 'var(--dev-error)' }}
            title="Delete webhook"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </motion.tr>
  );
}

/**
 * WebhookTable - Table of webhooks
 */
export function WebhookTable({ webhooks = [], onTest, onEdit, onDelete, loading }) {
  return (
    <div className="overflow-x-auto">
      <table className="dev-table">
        <thead>
          <tr>
            <th>Webhook</th>
            <th>Events</th>
            <th>Status</th>
            <th>Deliveries</th>
            <th>Last Delivery</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <WebhookRow key={i} loading />
            ))
          ) : webhooks.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8" style={{ color: 'var(--dev-text-muted)' }}>
                No webhooks configured yet
              </td>
            </tr>
          ) : (
            webhooks.map((webhook) => (
              <WebhookRow
                key={webhook._id}
                webhook={webhook}
                onTest={onTest}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

