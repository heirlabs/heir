import { motion } from 'framer-motion';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

const buildMockActivities = () => {
  const now = Date.now();
  return [
    { id: 1, method: 'POST', endpoint: '/v1/contracts/generate', statusCode: 200, responseTime: 1243, timestamp: new Date(now - 60000) },
    { id: 2, method: 'GET', endpoint: '/v1/contracts/templates', statusCode: 200, responseTime: 45, timestamp: new Date(now - 120000) },
    { id: 3, method: 'POST', endpoint: '/v1/contracts/compile', statusCode: 200, responseTime: 892, timestamp: new Date(now - 300000) },
    { id: 4, method: 'POST', endpoint: '/v1/webhooks/subscriptions', statusCode: 201, responseTime: 156, timestamp: new Date(now - 600000) },
    { id: 5, method: 'GET', endpoint: '/v1/jurisdictions', statusCode: 200, responseTime: 32, timestamp: new Date(now - 900000) },
    { id: 6, method: 'POST', endpoint: '/v1/contracts/generate', statusCode: 400, responseTime: 89, timestamp: new Date(now - 1200000) },
    { id: 7, method: 'DELETE', endpoint: '/v1/api-keys/abc123', statusCode: 200, responseTime: 67, timestamp: new Date(now - 1800000) },
    { id: 8, method: 'GET', endpoint: '/v1/user/profile', statusCode: 401, responseTime: 12, timestamp: new Date(now - 2400000) },
  ];
};

const MOCK_ACTIVITIES = buildMockActivities();

/**
 * ActivityFeed - Recent API calls display
 * @param {array} activities - Array of activity objects
 * @param {number} limit - Max items to show
 * @param {function} onViewAll - Callback to view all activities
 */
export default function ActivityFeed({
  activities = [],
  limit = 10,
  onViewAll,
  loading = false
}) {
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getStatusIcon = (statusCode) => {
    if (statusCode >= 200 && statusCode < 300) {
      return <CheckCircle size={16} style={{ color: 'var(--dev-success)' }} />;
    } else if (statusCode >= 400 && statusCode < 500) {
      return <AlertTriangle size={16} style={{ color: 'var(--dev-warning)' }} />;
    } else {
      return <XCircle size={16} style={{ color: 'var(--dev-error)' }} />;
    }
  };

  // REAL DATA ONLY - NO MORE MOCK DATA
  const limitedActivities = activities.slice(0, limit);

  if (loading) {
    return (
      <div className="dev-card">
        <div className="dev-card-header">
          <div className="dev-skeleton h-6 w-32" />
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="dev-skeleton h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      className="dev-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
    >
      <div className="dev-card-header">
        <h3 className="dev-card-title">Recent Activity</h3>
        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-sm"
            style={{ color: 'var(--dev-accent-hover)' }}
          >
            View all
          </button>
        )}
      </div>

      {limitedActivities.length === 0 ? (
        <div className="text-center py-8" style={{ color: 'var(--dev-text-muted)' }}>
          <p>No recent activity</p>
          <p className="text-sm mt-1">API requests will appear here</p>
        </div>
      ) : (
        <div className="space-y-1">
          {limitedActivities.map((activity, index) => (
            <motion.div
              key={activity.id || index}
              className="dev-activity-item"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
            >
              {/* Method badge */}
              <span className={`dev-activity-method ${activity.method?.toLowerCase()}`}>
                {activity.method}
              </span>

              {/* Endpoint */}
              <span className="dev-activity-endpoint truncate" title={activity.endpoint}>
                {activity.endpoint}
              </span>

              {/* Status */}
              <span className={`dev-activity-status ${
                activity.statusCode >= 200 && activity.statusCode < 300 ? 'success' : 'error'
              }`}>
                {getStatusIcon(activity.statusCode)}
                <span className="ml-1 hidden sm:inline">{activity.statusCode}</span>
              </span>

              {/* Response time */}
              <span className="text-xs min-w-[50px] text-right hidden md:block" style={{ color: 'var(--dev-text-muted)' }}>
                {activity.responseTime}ms
              </span>

              {/* Timestamp */}
              <span className="dev-activity-time">
                {formatTime(activity.timestamp)}
              </span>
            </motion.div>
          ))}
        </div>
      )}

      {displayActivities.length > limit && (
        <div className="mt-4 pt-4 text-center" style={{ borderTop: '1px solid var(--dev-card-border)' }}>
          <button
            onClick={onViewAll}
            className="text-sm"
            style={{ color: 'var(--dev-accent-hover)' }}
          >
            View {displayActivities.length - limit} more requests
          </button>
        </div>
      )}
    </motion.div>
  );
}

/**
 * ActivityItem - Single activity row (exported for standalone use)
 */
export function ActivityItem({ activity }) {
  const getMethodStyle = (method) => {
    const styles = {
      GET: { background: 'rgba(34, 197, 94, 0.15)', color: 'var(--dev-success)' },
      POST: { background: 'rgba(59, 130, 246, 0.15)', color: 'var(--dev-accent)' },
      PUT: { background: 'rgba(234, 179, 8, 0.15)', color: 'var(--dev-warning)' },
      PATCH: { background: 'rgba(249, 115, 22, 0.15)', color: 'var(--dev-warning)' },
      DELETE: { background: 'rgba(239, 68, 68, 0.15)', color: 'var(--dev-error)' },
    };
    return styles[method?.toUpperCase()] || { background: 'rgba(113, 113, 122, 0.15)', color: 'var(--dev-text-muted)' };
  };

  return (
    <div className="flex items-center gap-3 py-2">
      <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold" style={getMethodStyle(activity.method)}>
        {activity.method}
      </span>
      <span className="flex-1 font-mono text-sm truncate" style={{ color: 'var(--dev-text-secondary)' }}>
        {activity.endpoint}
      </span>
      <span className="text-sm" style={{
        color: activity.statusCode >= 200 && activity.statusCode < 300
          ? 'var(--dev-success)'
          : 'var(--dev-error)'
      }}>
        {activity.statusCode}
      </span>
      <span className="text-xs" style={{ color: 'var(--dev-text-muted)' }}>{activity.responseTime}ms</span>
    </div>
  );
}

