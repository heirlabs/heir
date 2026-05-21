import React, { useState } from 'react';
import './AgentCapabilityViewer.css';

/**
 * AgentCapabilityViewer - Display and interact with agent tools and resources
 */
const AgentCapabilityViewer = ({ agent }) => {
  const [activeTab, setActiveTab] = useState('tools');
  const [selectedTool, setSelectedTool] = useState(null);
  const [toolParams, setToolParams] = useState({});
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);

  const executeTool = async () => {
    setExecuting(true);
    setExecutionResult(null);
    
    const response = await fetch(`/api/byoa/agents/${agent.agentId}/tools/${selectedTool.name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(toolParams)
    });
    
    const result = await response.json();
    setExecutionResult(result);
    setExecuting(false);
  };

  const renderToolInput = (param, schema) => {
    const paramSchema = schema.properties?.[param];
    if (!paramSchema) return null;

    const value = toolParams[param] || '';
    const updateParam = (val) => {
      setToolParams(prev => ({ ...prev, [param]: val }));
    };

    switch (paramSchema.type) {
      case 'string':
        if (paramSchema.enum) {
          return (
            <select 
              value={value} 
              onChange={(e) => updateParam(e.target.value)}
              className="param-select"
            >
              <option value="">Select {param}</option>
              {paramSchema.enum.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          );
        }
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => updateParam(e.target.value)}
            placeholder={paramSchema.description || param}
            className="param-input"
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => updateParam(parseFloat(e.target.value))}
            placeholder={paramSchema.description || param}
            min={paramSchema.minimum}
            max={paramSchema.maximum}
            className="param-input"
          />
        );

      case 'boolean':
        return (
          <label className="param-checkbox">
            <input
              type="checkbox"
              checked={value || false}
              onChange={(e) => updateParam(e.target.checked)}
            />
            <span>{paramSchema.description || param}</span>
          </label>
        );

      case 'object':
        return (
          <textarea
            value={typeof value === 'object' ? JSON.stringify(value, null, 2) : value}
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                updateParam(JSON.parse(val));
              }
            }}
            placeholder={`JSON object for ${param}`}
            className="param-textarea"
            rows={4}
          />
        );

      case 'array':
        return (
          <textarea
            value={Array.isArray(value) ? JSON.stringify(value, null, 2) : value}
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                updateParam(JSON.parse(val));
              }
            }}
            placeholder={`JSON array for ${param}`}
            className="param-textarea"
            rows={4}
          />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => updateParam(e.target.value)}
            placeholder={param}
            className="param-input"
          />
        );
    }
  };

  const renderTools = () => {
    if (!agent.mcpConfig?.tools || agent.mcpConfig.tools.length === 0) {
      return <div className="empty-state">No tools available</div>;
    }

    return (
      <div className="tools-container">
        <div className="tools-list">
          {agent.mcpConfig.tools.map(tool => (
            <div 
              key={tool.name}
              className={`tool-item ${selectedTool?.name === tool.name ? 'selected' : ''}`}
              onClick={() => {
                setSelectedTool(tool);
                setToolParams({});
                setExecutionResult(null);
              }}
            >
              <div className="tool-name">{tool.name}</div>
              <div className="tool-description">{tool.description}</div>
              {tool.requiresAuth && <span className="auth-badge">🔒 Auth Required</span>}
              {tool.rateLimit && (
                <div className="rate-limit-info">
                  Rate limit: {tool.rateLimit.requestsPerMinute}/min
                </div>
              )}
            </div>
          ))}
        </div>

        {selectedTool && (
          <div className="tool-details">
            <h3>{selectedTool.name}</h3>
            <p>{selectedTool.description}</p>

            {selectedTool.inputSchema && (
              <div className="tool-parameters">
                <h4>Parameters</h4>
                {selectedTool.inputSchema.required && (
                  <div className="required-params">
                    Required: {selectedTool.inputSchema.required.join(', ')}
                  </div>
                )}
                
                {Object.keys(selectedTool.inputSchema.properties || {}).map(param => (
                  <div key={param} className="param-field">
                    <label className={selectedTool.inputSchema.required?.includes(param) ? 'required' : ''}>
                      {param}
                      {selectedTool.inputSchema.required?.includes(param) && ' *'}
                    </label>
                    {renderToolInput(param, selectedTool.inputSchema)}
                  </div>
                ))}

                <button 
                  onClick={executeTool}
                  disabled={executing || !agent.isVerified || agent.status !== 'active'}
                  className="btn-execute"
                >
                  {executing ? 'Executing...' : 'Execute Tool'}
                </button>

                {!agent.isVerified && (
                  <div className="warning-message">Agent must be verified to execute tools</div>
                )}
                {agent.status !== 'active' && (
                  <div className="warning-message">Agent must be active to execute tools</div>
                )}
              </div>
            )}

            {executionResult && (
              <div className={`execution-result ${executionResult.success ? 'success' : 'error'}`}>
                <h4>Execution Result</h4>
                <pre>{JSON.stringify(executionResult, null, 2)}</pre>
                {executionResult.executionTime && (
                  <div className="execution-time">
                    Execution time: {executionResult.executionTime}ms
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderResources = () => {
    if (!agent.mcpConfig?.resources || agent.mcpConfig.resources.length === 0) {
      return <div className="empty-state">No resources available</div>;
    }

    return (
      <div className="resources-container">
        {agent.mcpConfig.resources.map(resource => (
          <div key={resource.uri} className="resource-item">
            <div className="resource-header">
              <div className="resource-uri">{resource.uri}</div>
              <div className="resource-mime">{resource.mimeType}</div>
            </div>
            <div className="resource-name">{resource.name}</div>
            <div className="resource-description">{resource.description}</div>
            {resource.cacheDuration && (
              <div className="cache-info">
                Cache duration: {resource.cacheDuration}s
              </div>
            )}
            <button 
              onClick={async () => {
                const response = await fetch(`/api/byoa/agents/${agent.agentId}/resources/${encodeURIComponent(resource.uri)}`, {
                  credentials: 'include'
                });
                const data = await response.json();
                console.log('Resource data:', data);
                alert(`Resource fetched! Check console for data.`);
              }}
              className="btn-fetch-resource"
              disabled={!agent.isVerified || agent.status !== 'active'}
            >
              Fetch Resource
            </button>
          </div>
        ))}
      </div>
    );
  };

  const renderCapabilities = () => {
    const caps = agent.mcpConfig?.capabilities || {};
    
    return (
      <div className="capabilities-overview">
        <h3>MCP Capabilities</h3>
        <div className="capability-grid">
          <div className={`capability-card ${caps.tools ? 'enabled' : 'disabled'}`}>
            <span className="capability-icon">🛠️</span>
            <span className="capability-name">Tools</span>
            <span className="capability-status">{caps.tools ? '✓' : '✗'}</span>
          </div>
          <div className={`capability-card ${caps.resources ? 'enabled' : 'disabled'}`}>
            <span className="capability-icon">📚</span>
            <span className="capability-name">Resources</span>
            <span className="capability-status">{caps.resources ? '✓' : '✗'}</span>
          </div>
          <div className={`capability-card ${caps.sampling ? 'enabled' : 'disabled'}`}>
            <span className="capability-icon">💬</span>
            <span className="capability-name">Sampling</span>
            <span className="capability-status">{caps.sampling ? '✓' : '✗'}</span>
          </div>
          <div className={`capability-card ${caps.tasks ? 'enabled' : 'disabled'}`}>
            <span className="capability-icon">📋</span>
            <span className="capability-name">Tasks</span>
            <span className="capability-status">{caps.tasks ? '✓' : '✗'}</span>
          </div>
        </div>

        <div className="connection-info">
          <h4>Connection Details</h4>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Type:</span>
              <span className="info-value">{agent.mcpConfig?.type}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Endpoint:</span>
              <span className="info-value">{agent.mcpConfig?.endpoint}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Auth Type:</span>
              <span className="info-value">{agent.mcpConfig?.authentication?.type || 'none'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Timeout:</span>
              <span className="info-value">{agent.mcpConfig?.connectionSettings?.timeout || 30000}ms</span>
            </div>
            <div className="info-item">
              <span className="info-label">Max Retries:</span>
              <span className="info-value">{agent.mcpConfig?.connectionSettings?.maxRetries || 3}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Keep Alive:</span>
              <span className="info-value">{agent.mcpConfig?.connectionSettings?.keepAlive ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>

        {agent.swarmIntegration && (
          <div className="swarm-integration-info">
            <h4>Swarm Integration</h4>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Available for Swarms:</span>
                <span className="info-value">{agent.swarmIntegration.availableForSwarms ? 'Yes' : 'No'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Delegation Capable:</span>
                <span className="info-value">{agent.swarmIntegration.delegationCapable ? 'Yes' : 'No'}</span>
              </div>
              {agent.swarmIntegration.swarmCategories && (
                <div className="info-item full-width">
                  <span className="info-label">Categories:</span>
                  <span className="info-value">{agent.swarmIntegration.swarmCategories.join(', ')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="capability-viewer">
      <div className="viewer-tabs">
        <button 
          className={`tab ${activeTab === 'tools' ? 'active' : ''}`}
          onClick={() => setActiveTab('tools')}
        >
          Tools ({agent.mcpConfig?.tools?.length || 0})
        </button>
        <button 
          className={`tab ${activeTab === 'resources' ? 'active' : ''}`}
          onClick={() => setActiveTab('resources')}
        >
          Resources ({agent.mcpConfig?.resources?.length || 0})
        </button>
        <button 
          className={`tab ${activeTab === 'capabilities' ? 'active' : ''}`}
          onClick={() => setActiveTab('capabilities')}
        >
          Capabilities
        </button>
      </div>

      <div className="viewer-content">
        {activeTab === 'tools' && renderTools()}
        {activeTab === 'resources' && renderResources()}
        {activeTab === 'capabilities' && renderCapabilities()}
      </div>
    </div>
  );
};

export default AgentCapabilityViewer;