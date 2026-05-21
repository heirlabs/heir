import React, { useState, useEffect } from 'react';
import { API } from '../../config';
import './CustomAgentSelector.css';

/**
 * CustomAgentSelector - Enhanced agent selector for SwarmBuilder with custom agent support
 */
const CustomAgentSelector = ({ selectedAgents, onAgentSelect, onAgentRemove }) => {
  const [availableAgents, setAvailableAgents] = useState({
    platform: [],
    custom: [],
    public: []
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('platform');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    setLoading(true);
    
    // Load platform agents
    const platformResponse = await fetch(`${API.URL}/api/swarm/agents`);
    const platformData = await platformResponse.json();
    
    // Load custom agents
    const customResponse = await fetch(`${API.URL}/api/byoa/agents`, {
      credentials: 'include'
    });
    const customData = await customResponse.json();
    
    // Load public custom agents
    const publicResponse = await fetch(`${API.URL}/api/byoa/public-agents`);
    const publicData = await publicResponse.json();
    
    setAvailableAgents({
      platform: platformData.success ? platformData.data.agents : [],
      custom: customData.success ? customData.data.agents.filter(a => a.swarmIntegration?.availableForSwarms) : [],
      public: publicData.success ? publicData.data.agents.filter(a => a.swarmIntegration?.availableForSwarms) : []
    });
    
    setLoading(false);
  };

  const getAgentsByTab = () => {
    let agents = [];
    
    switch (activeTab) {
      case 'platform':
        agents = availableAgents.platform.map(a => ({ ...a, source: 'platform' }));
        break;
      case 'custom':
        agents = availableAgents.custom.map(a => ({ ...a, source: 'custom' }));
        break;
      case 'public':
        agents = availableAgents.public.map(a => ({ ...a, source: 'public' }));
        break;
      case 'all':
        agents = [
          ...availableAgents.platform.map(a => ({ ...a, source: 'platform' })),
          ...availableAgents.custom.map(a => ({ ...a, source: 'custom' })),
          ...availableAgents.public.map(a => ({ ...a, source: 'public' }))
        ];
        break;
    }
    
    // Apply filters
    if (searchQuery) {
      agents = agents.filter(a => 
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterCategory !== 'all') {
      agents = agents.filter(a => a.category === filterCategory || a.expertise === filterCategory);
    }
    
    return agents;
  };

  const isAgentSelected = (agent) => {
    return selectedAgents.some(selected => 
      (agent.id && selected.id === agent.id) || 
      (agent.agentId && selected.agentId === agent.agentId)
    );
  };

  const handleAgentToggle = (agent) => {
    if (isAgentSelected(agent)) {
      onAgentRemove(agent.id || agent.agentId);
    } else {
      onAgentSelect(agent);
    }
  };

  const getAgentIcon = (agent) => {
    if (agent.metadata?.icon) return agent.metadata.icon;
    if (agent.icon) return agent.icon;
    
    // Default icons by category
    const categoryIcons = {
      legal: '⚖️',
      tax: '📊',
      financial: '💰',
      technical: '💻',
      estate: '🏛️',
      custom: '🤖'
    };
    
    return categoryIcons[agent.category] || categoryIcons[agent.expertise] || '👤';
  };

  const getSourceBadge = (source) => {
    const badges = {
      platform: { text: 'Platform', color: '#6366f1' },
      custom: { text: 'Custom', color: '#10b981' },
      public: { text: 'Public', color: '#f59e0b' }
    };
    
    return badges[source] || badges.platform;
  };

  const renderAgentCard = (agent) => {
    const isSelected = isAgentSelected(agent);
    const badge = getSourceBadge(agent.source);
    
    return (
      <div 
        key={agent.id || agent.agentId}
        className={`agent-selector-card ${isSelected ? 'selected' : ''} ${agent.source}`}
        onClick={() => handleAgentToggle(agent)}
      >
        <div className="agent-card-header">
          <div className="agent-icon">
            {typeof getAgentIcon(agent) === 'string' && getAgentIcon(agent).startsWith('http') ? (
              <img src={getAgentIcon(agent)} alt={agent.name} />
            ) : (
              <span className="icon-emoji">{getAgentIcon(agent)}</span>
            )}
          </div>
          <div className="agent-info">
            <h4>{agent.name}</h4>
            <span className="source-badge" style={{ backgroundColor: badge.color }}>
              {badge.text}
            </span>
          </div>
          {isSelected && <span className="selected-indicator">✓</span>}
        </div>
        
        <p className="agent-description">
          {agent.description || agent.bio || 'No description available'}
        </p>
        
        <div className="agent-meta">
          {agent.role && <span className="meta-tag">{agent.role}</span>}
          {agent.category && <span className="meta-tag">{agent.category}</span>}
          {agent.expertise && <span className="meta-tag">{agent.expertise}</span>}
        </div>
        
        {agent.source === 'custom' && (
          <div className="agent-capabilities-mini">
            {agent.toolsCount > 0 && <span>🛠️ {agent.toolsCount}</span>}
            {agent.resourcesCount > 0 && <span>📚 {agent.resourcesCount}</span>}
            {agent.capabilities?.sampling && <span>💬</span>}
            {agent.isVerified && <span className="verified">✓</span>}
          </div>
        )}
        
        {agent.status && agent.status !== 'active' && (
          <div className="agent-warning">
            Status: {agent.status}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="custom-agent-selector">
      <div className="selector-header">
        <h3>Select Agents for Your Swarm</h3>
        <div className="selected-count">
          {selectedAgents.length} agents selected
        </div>
      </div>
      
      <div className="selector-controls">
        <input
          type="text"
          placeholder="Search agents..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        
        <select 
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Categories</option>
          <option value="legal">Legal</option>
          <option value="tax">Tax</option>
          <option value="financial">Financial</option>
          <option value="estate">Estate Planning</option>
          <option value="technical">Technical</option>
          <option value="custom">Custom</option>
        </select>
      </div>
      
      <div className="selector-tabs">
        <button 
          className={`tab ${activeTab === 'platform' ? 'active' : ''}`}
          onClick={() => setActiveTab('platform')}
        >
          Platform ({availableAgents.platform.length})
        </button>
        <button 
          className={`tab ${activeTab === 'custom' ? 'active' : ''}`}
          onClick={() => setActiveTab('custom')}
        >
          My Custom ({availableAgents.custom.length})
        </button>
        <button 
          className={`tab ${activeTab === 'public' ? 'active' : ''}`}
          onClick={() => setActiveTab('public')}
        >
          Community ({availableAgents.public.length})
        </button>
        <button 
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Agents
        </button>
      </div>
      
      {loading ? (
        <div className="loading-state">Loading agents...</div>
      ) : (
        <div className="agents-grid">
          {getAgentsByTab().map(renderAgentCard)}
        </div>
      )}
      
      {getAgentsByTab().length === 0 && !loading && (
        <div className="empty-state">
          <p>No agents found matching your criteria</p>
        </div>
      )}
      
      <div className="selector-footer">
        <div className="legend">
          <span className="legend-item platform">Platform agents</span>
          <span className="legend-item custom">Your custom agents</span>
          <span className="legend-item public">Community agents</span>
        </div>
        
        <div className="compatibility-note">
          Note: Only verified and active custom agents can be added to swarms
        </div>
      </div>
    </div>
  );
};

export default CustomAgentSelector;