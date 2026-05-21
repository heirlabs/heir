import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { API } from '../config';
import MCPConnectionTester from '../components/byoa/MCPConnectionTester';
import AgentCapabilityViewer from '../components/byoa/AgentCapabilityViewer';
import CustomAgentCard from '../components/byoa/CustomAgentCard';
import BYOAOnboarding from '../components/byoa/BYOAOnboarding';
import './BYOAManager.css';

/**
 * BYOA Manager - Complete interface for managing custom AI agents via MCP
 */
const BYOAManager = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  
  // State management
  const [agents, setAgents] = useState([]);
  const [publicAgents, setPublicAgents] = useState([]);
  const [activeTab, setActiveTab] = useState('my-agents');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [platformTools, setPlatformTools] = useState([]);
  const [platformResources, setPlatformResources] = useState([]);
  
  // Registration form state
  const [registrationForm, setRegistrationForm] = useState({
    name: '',
    description: '',
    category: 'custom',
    mcpConfig: {
      type: 'http',
      endpoint: '',
      authentication: {
        type: 'none'
      },
      environment: {}
    },
    rateLimits: {
      requestsPerMinute: 60,
      requestsPerHour: 1000,
      requestsPerDay: 10000
    },
    metadata: {
      icon: '',
      color: '#6366f1',
      tags: [],
      website: '',
      documentation: ''
    }
  });

  // Load data on mount
  useEffect(() => {
    if (isAuthenticated) {
      loadMyAgents();
      loadStatistics();
    }
    loadPublicAgents();
    loadPlatformCapabilities();
  }, [isAuthenticated]);

  // API calls
  const loadMyAgents = async () => {
    setLoading(true);
    const response = await fetch(`${API.URL}/api/byoa/agents`, {
      credentials: 'include'
    });
    const data = await response.json();
    if (data.success) {
      setAgents(data.data.agents);
    } else {
      setError('Failed to load agents');
    }
    setLoading(false);
  };

  const loadPublicAgents = async () => {
    const response = await fetch(`${API.URL}/api/byoa/public-agents`);
    const data = await response.json();
    if (data.success) {
      setPublicAgents(data.data.agents);
    }
  };

  const loadStatistics = async () => {
    const response = await fetch(`${API.URL}/api/byoa/statistics`, {
      credentials: 'include'
    });
    const data = await response.json();
    if (data.success) {
      setStatistics(data.data);
    }
  };

  const loadPlatformCapabilities = async () => {
    const [toolsRes, resourcesRes] = await Promise.all([
      fetch(`${API.URL}/api/byoa/platform/tools`),
      fetch(`${API.URL}/api/byoa/platform/resources`)
    ]);
    
    const toolsData = await toolsRes.json();
    const resourcesData = await resourcesRes.json();
    
    if (toolsData.success) setPlatformTools(toolsData.data.tools);
    if (resourcesData.success) setPlatformResources(resourcesData.data.resources);
  };

  const registerAgent = async () => {
    setLoading(true);
    setError(null);
    
    const response = await fetch(`${API.URL}/api/byoa/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(registrationForm)
    });

    const data = await response.json();
    
    if (data.success) {
      // Show verification instructions
      alert(`Agent registered! Verification token: ${data.data.verificationToken}\n\n${data.data.verificationInstructions.instructions}`);
      
      // Reload agents
      await loadMyAgents();
      setShowRegistration(false);
      resetRegistrationForm();
    } else {
      setError(data.error || 'Registration failed');
    }
    
    setLoading(false);
  };

  const testAgentConnection = async (agentId) => {
    setLoading(true);
    
    const response = await fetch(`${API.URL}/api/byoa/agents/${agentId}/test`, {
      method: 'POST',
      credentials: 'include'
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert(`Connection test ${data.data.connected ? 'successful' : 'failed'}`);
    } else {
      setError('Connection test failed');
    }
    
    setLoading(false);
  };

  const verifyAgent = async (agentId, token) => {
    const response = await fetch(`${API.URL}/api/byoa/agents/${agentId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ verificationToken: token })
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert('Agent verified successfully!');
      await loadMyAgents();
    } else {
      setError('Verification failed: ' + data.error);
    }
  };

  const deleteAgent = async (agentId) => {
    if (!confirm('Are you sure you want to delete this agent?')) return;
    
    const response = await fetch(`${API.URL}/api/byoa/agents/${agentId}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    
    const data = await response.json();
    
    if (data.success) {
      await loadMyAgents();
      setSelectedAgent(null);
    } else {
      setError('Failed to delete agent');
    }
  };

  const executeTool = async (agentId, toolName, params) => {
    const response = await fetch(`${API.URL}/api/byoa/agents/${agentId}/tools/${toolName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params)
    });
    
    const data = await response.json();
    return data;
  };

  const resetRegistrationForm = () => {
    setRegistrationForm({
      name: '',
      description: '',
      category: 'custom',
      mcpConfig: {
        type: 'http',
        endpoint: '',
        authentication: { type: 'none' },
        environment: {}
      },
      rateLimits: {
        requestsPerMinute: 60,
        requestsPerHour: 1000,
        requestsPerDay: 10000
      },
      metadata: {
        icon: '',
        color: '#6366f1',
        tags: [],
        website: '',
        documentation: ''
      }
    });
  };

  const updateFormField = (path, value) => {
    setRegistrationForm(prev => {
      const newForm = { ...prev };
      const keys = path.split('.');
      let current = newForm;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return newForm;
    });
  };

  const renderRegistrationForm = () => (
    <div className="byoa-registration-modal">
      <div className="modal-content">
        <h2>Register New Agent</h2>
        
        <div className="form-section">
          <h3>Basic Information</h3>
          <input
            type="text"
            placeholder="Agent Name"
            value={registrationForm.name}
            onChange={(e) => updateFormField('name', e.target.value)}
            className="form-input"
          />
          <textarea
            placeholder="Description"
            value={registrationForm.description}
            onChange={(e) => updateFormField('description', e.target.value)}
            className="form-textarea"
          />
          <select
            value={registrationForm.category}
            onChange={(e) => updateFormField('category', e.target.value)}
            className="form-select"
          >
            <option value="custom">Custom</option>
            <option value="legal">Legal</option>
            <option value="tax">Tax</option>
            <option value="financial">Financial</option>
            <option value="technical">Technical</option>
            <option value="general">General</option>
          </select>
        </div>

        <div className="form-section">
          <h3>MCP Configuration</h3>
          <select
            value={registrationForm.mcpConfig.type}
            onChange={(e) => updateFormField('mcpConfig.type', e.target.value)}
            className="form-select"
          >
            <option value="http">HTTP</option>
            <option value="websocket">WebSocket</option>
            <option value="stdio">Stdio (Local Process)</option>
          </select>
          
          <input
            type="text"
            placeholder={
              registrationForm.mcpConfig.type === 'stdio' 
                ? 'Command (e.g., node agent.js)' 
                : 'Endpoint URL'
            }
            value={registrationForm.mcpConfig.endpoint}
            onChange={(e) => updateFormField('mcpConfig.endpoint', e.target.value)}
            className="form-input"
          />

          <div className="auth-section">
            <label>Authentication Type:</label>
            <select
              value={registrationForm.mcpConfig.authentication.type}
              onChange={(e) => updateFormField('mcpConfig.authentication.type', e.target.value)}
              className="form-select"
            >
              <option value="none">None</option>
              <option value="apiKey">API Key</option>
              <option value="oauth2">OAuth 2.0</option>
              <option value="basic">Basic Auth</option>
            </select>

            {registrationForm.mcpConfig.authentication.type === 'apiKey' && (
              <input
                type="password"
                placeholder="API Key"
                value={registrationForm.mcpConfig.authentication.apiKey || ''}
                onChange={(e) => updateFormField('mcpConfig.authentication.apiKey', e.target.value)}
                className="form-input"
              />
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Rate Limits</h3>
          <div className="rate-limit-grid">
            <div>
              <label>Per Minute:</label>
              <input
                type="number"
                value={registrationForm.rateLimits.requestsPerMinute}
                onChange={(e) => updateFormField('rateLimits.requestsPerMinute', parseInt(e.target.value))}
                className="form-input-small"
              />
            </div>
            <div>
              <label>Per Hour:</label>
              <input
                type="number"
                value={registrationForm.rateLimits.requestsPerHour}
                onChange={(e) => updateFormField('rateLimits.requestsPerHour', parseInt(e.target.value))}
                className="form-input-small"
              />
            </div>
            <div>
              <label>Per Day:</label>
              <input
                type="number"
                value={registrationForm.rateLimits.requestsPerDay}
                onChange={(e) => updateFormField('rateLimits.requestsPerDay', parseInt(e.target.value))}
                className="form-input-small"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Metadata (Optional)</h3>
          <input
            type="text"
            placeholder="Icon URL"
            value={registrationForm.metadata.icon}
            onChange={(e) => updateFormField('metadata.icon', e.target.value)}
            className="form-input"
          />
          <div className="color-picker-row">
            <label>Theme Color:</label>
            <input
              type="color"
              value={registrationForm.metadata.color}
              onChange={(e) => updateFormField('metadata.color', e.target.value)}
              className="color-picker"
            />
          </div>
          <input
            type="text"
            placeholder="Website"
            value={registrationForm.metadata.website}
            onChange={(e) => updateFormField('metadata.website', e.target.value)}
            className="form-input"
          />
          <input
            type="text"
            placeholder="Documentation URL"
            value={registrationForm.metadata.documentation}
            onChange={(e) => updateFormField('metadata.documentation', e.target.value)}
            className="form-input"
          />
        </div>

        <div className="form-actions">
          <button onClick={() => setShowRegistration(false)} className="btn-cancel">
            Cancel
          </button>
          <button onClick={registerAgent} disabled={loading || !registrationForm.name || !registrationForm.mcpConfig.endpoint} className="btn-primary">
            {loading ? 'Registering...' : 'Register Agent'}
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}
      </div>
    </div>
  );

  const renderAgentDetails = () => {
    if (!selectedAgent) return null;

    return (
      <div className="agent-details-panel">
        <div className="details-header">
          <h2>{selectedAgent.name}</h2>
          <div className="agent-status">
            <span className={`status-badge ${selectedAgent.status}`}>
              {selectedAgent.status}
            </span>
            {selectedAgent.isVerified && (
              <span className="verified-badge">✓ Verified</span>
            )}
          </div>
        </div>

        <div className="details-section">
          <h3>Description</h3>
          <p>{selectedAgent.description || 'No description provided'}</p>
        </div>

        <div className="details-section">
          <h3>Configuration</h3>
          <div className="config-info">
            <div className="info-row">
              <span className="label">Type:</span>
              <span className="value">{selectedAgent.mcpConfig?.type}</span>
            </div>
            <div className="info-row">
              <span className="label">Endpoint:</span>
              <span className="value">{selectedAgent.mcpConfig?.endpoint}</span>
            </div>
            <div className="info-row">
              <span className="label">Tools:</span>
              <span className="value">{selectedAgent.toolsCount || 0}</span>
            </div>
            <div className="info-row">
              <span className="label">Resources:</span>
              <span className="value">{selectedAgent.resourcesCount || 0}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Usage Statistics</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{selectedAgent.usage?.totalRequests || 0}</div>
              <div className="stat-label">Total Requests</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{selectedAgent.usage?.totalErrors || 0}</div>
              <div className="stat-label">Errors</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {selectedAgent.usage?.totalRequests > 0 
                  ? ((1 - selectedAgent.usage.totalErrors / selectedAgent.usage.totalRequests) * 100).toFixed(1)
                  : 100}%
              </div>
              <div className="stat-label">Success Rate</div>
            </div>
          </div>
        </div>

        <AgentCapabilityViewer agent={selectedAgent} />

        <div className="details-actions">
          <button onClick={() => testAgentConnection(selectedAgent.agentId)} className="btn-secondary">
            Test Connection
          </button>
          {!selectedAgent.isVerified && (
            <button 
              onClick={() => {
                const token = prompt('Enter verification token:');
                if (token) verifyAgent(selectedAgent.agentId, token);
              }} 
              className="btn-secondary"
            >
              Verify Agent
            </button>
          )}
          <button onClick={() => deleteAgent(selectedAgent.agentId)} className="btn-danger">
            Delete Agent
          </button>
        </div>
      </div>
    );
  };

  const renderPlatformCapabilities = () => (
    <div className="platform-capabilities">
      <h2>Platform Capabilities Available to Your Agents</h2>
      
      <div className="capabilities-section">
        <h3>Available Tools ({platformTools.length})</h3>
        <div className="tools-grid">
          {platformTools.map(tool => (
            <div key={tool.name} className="tool-card">
              <h4>{tool.name}</h4>
              <p>{tool.description}</p>
              <div className="tool-schema">
                {tool.inputSchema && (
                  <details>
                    <summary>Input Schema</summary>
                    <pre>{JSON.stringify(tool.inputSchema, null, 2)}</pre>
                  </details>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="capabilities-section">
        <h3>Available Resources ({platformResources.length})</h3>
        <div className="resources-list">
          {platformResources.map(resource => (
            <div key={resource.uri} className="resource-item">
              <div className="resource-uri">{resource.uri}</div>
              <div className="resource-name">{resource.name}</div>
              <div className="resource-description">{resource.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="byoa-manager">
      <header className="byoa-header">
        <button onClick={() => navigate('/dashboard')} className="back-button">
          ← Back to Dashboard
        </button>
        <h1>Bring Your Own Agent</h1>
        <div className="header-actions">
          <button onClick={() => setShowOnboarding(true)} className="btn-help">
            ? How it Works
          </button>
          <button onClick={() => navigate('/swarm/builder')} className="btn-secondary">
            Swarm Builder
          </button>
        </div>
      </header>

      {statistics && (
        <div className="overview-stats">
          <div className="stat-card primary">
            <div className="stat-value">{statistics.totalAgents}</div>
            <div className="stat-label">Total Agents</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{statistics.activeAgents}</div>
            <div className="stat-label">Active</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{statistics.totalRequests.toLocaleString()}</div>
            <div className="stat-label">Total Requests</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{statistics.totalErrors}</div>
            <div className="stat-label">Errors</div>
          </div>
        </div>
      )}

      <div className="byoa-tabs">
        <button 
          className={`tab ${activeTab === 'my-agents' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-agents')}
        >
          My Agents ({agents.length})
        </button>
        <button 
          className={`tab ${activeTab === 'public' ? 'active' : ''}`}
          onClick={() => setActiveTab('public')}
        >
          Public Agents ({publicAgents.length})
        </button>
        <button 
          className={`tab ${activeTab === 'platform' ? 'active' : ''}`}
          onClick={() => setActiveTab('platform')}
        >
          Platform Capabilities
        </button>
      </div>

      <div className="byoa-content">
        {activeTab === 'my-agents' && (
          <div className="agents-section">
            <div className="section-header">
              <h2>Your Custom Agents</h2>
              <button onClick={() => setShowRegistration(true)} className="btn-primary">
                + Register New Agent
              </button>
            </div>

            {loading && <div className="loading">Loading agents...</div>}
            
            {!loading && agents.length === 0 && (
              <div className="empty-state">
                <h3>No agents registered yet</h3>
                <p>Register your first custom AI agent to get started</p>
                <button onClick={() => setShowRegistration(true)} className="btn-primary">
                  Register Agent
                </button>
              </div>
            )}

            <div className="agents-grid">
              {agents.map(agent => (
                <CustomAgentCard
                  key={agent.agentId}
                  agent={agent}
                  onSelect={() => setSelectedAgent(agent)}
                  onTest={() => testAgentConnection(agent.agentId)}
                  selected={selectedAgent?.agentId === agent.agentId}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'public' && (
          <div className="agents-section">
            <h2>Public Agents Available for Use</h2>
            <div className="agents-grid">
              {publicAgents.map(agent => (
                <CustomAgentCard
                  key={agent.agentId}
                  agent={agent}
                  onSelect={() => setSelectedAgent(agent)}
                  isPublic={true}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'platform' && renderPlatformCapabilities()}
      </div>

      {selectedAgent && renderAgentDetails()}

      {showRegistration && renderRegistrationForm()}

      {showOnboarding && (
        <BYOAOnboarding onClose={() => setShowOnboarding(false)} />
      )}

      <MCPConnectionTester />
    </div>
  );
};

export default BYOAManager;