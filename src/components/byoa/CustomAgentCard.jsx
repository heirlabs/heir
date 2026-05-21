import React from 'react';
import './CustomAgentCard.css';

/**
 * CustomAgentCard - Display card for custom AI agents with full details
 */
const CustomAgentCard = ({ agent, onSelect, onTest, selected, isPublic }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#10b981';
      case 'pending': return '#f59e0b';
      case 'inactive': return '#6b7280';
      case 'suspended': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getHealthIndicator = (health) => {
    if (!health || !health.status) return '⚪';
    switch (health.status) {
      case 'healthy': return '🟢';
      case 'degraded': return '🟡';
      case 'unhealthy': return '🔴';
      default: return '⚪';
    }
  };

  const formatNumber = (num) => {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getConnectionTypeIcon = (type) => {
    switch (type) {
      case 'http': return '🌐';
      case 'websocket': return '🔌';
      case 'stdio': return '💻';
      default: return '📡';
    }
  };

  return (
    <div 
      className={`agent-card ${selected ? 'selected' : ''} ${isPublic ? 'public' : ''}`}
      onClick={() => onSelect && onSelect(agent)}
      style={{ borderColor: agent.metadata?.color || '#6366f1' }}
    >
      <div className="agent-card-header">
        <div className="agent-icon-wrapper">
          {agent.metadata?.icon ? (
            <img src={agent.metadata.icon} alt={agent.name} className="agent-icon" />
          ) : (
            <div className="agent-icon-placeholder" style={{ backgroundColor: agent.metadata?.color || '#6366f1' }}>
              {agent.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        
        <div className="agent-header-info">
          <h3 className="agent-name">{agent.name}</h3>
          <div className="agent-badges">
            <span className="status-badge" style={{ backgroundColor: getStatusColor(agent.status) }}>
              {agent.status}
            </span>
            {agent.isVerified && <span className="verified-badge">✓</span>}
            {isPublic && <span className="public-badge">Public</span>}
            <span className="connection-type-badge">
              {getConnectionTypeIcon(agent.mcpConfig?.type)} {agent.mcpConfig?.type}
            </span>
          </div>
        </div>

        <div className="agent-health">
          {getHealthIndicator(agent.health)}
        </div>
      </div>

      <div className="agent-card-body">
        <p className="agent-description">
          {agent.description || 'No description provided'}
        </p>

        <div className="agent-capabilities">
          <div className="capability-item">
            <span className="capability-icon">🛠️</span>
            <span className="capability-count">{agent.toolsCount || 0}</span>
            <span className="capability-label">Tools</span>
          </div>
          <div className="capability-item">
            <span className="capability-icon">📚</span>
            <span className="capability-count">{agent.resourcesCount || 0}</span>
            <span className="capability-label">Resources</span>
          </div>
          {agent.capabilities?.sampling && (
            <div className="capability-item">
              <span className="capability-icon">💬</span>
              <span className="capability-label">Sampling</span>
            </div>
          )}
          {agent.capabilities?.tasks && (
            <div className="capability-item">
              <span className="capability-icon">📋</span>
              <span className="capability-label">Tasks</span>
            </div>
          )}
        </div>

        <div className="agent-stats">
          <div className="stat-row">
            <span className="stat-label">Requests:</span>
            <span className="stat-value">{formatNumber(agent.usage?.totalRequests)}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Success Rate:</span>
            <span className="stat-value">
              {agent.usage?.totalRequests > 0 
                ? Math.round((1 - (agent.usage.totalErrors || 0) / agent.usage.totalRequests) * 100)
                : 100}%
            </span>
          </div>
          {agent.health?.averageLatency && (
            <div className="stat-row">
              <span className="stat-label">Avg Latency:</span>
              <span className="stat-value">{Math.round(agent.health.averageLatency)}ms</span>
            </div>
          )}
        </div>

        {agent.metadata?.tags && agent.metadata.tags.length > 0 && (
          <div className="agent-tags">
            {agent.metadata.tags.map(tag => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        )}
      </div>

      <div className="agent-card-footer">
        {agent.lastUsedAt && (
          <div className="last-used">
            Last used: {new Date(agent.lastUsedAt).toLocaleDateString()}
          </div>
        )}
        
        {!isPublic && (
          <div className="agent-actions">
            {onTest && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onTest(agent);
                }} 
                className="btn-test"
              >
                Test
              </button>
            )}
          </div>
        )}
      </div>

      {agent.swarmIntegration?.availableForSwarms && (
        <div className="swarm-indicator" title="Available for use in swarms">
          🐝
        </div>
      )}
    </div>
  );
};

export default CustomAgentCard;