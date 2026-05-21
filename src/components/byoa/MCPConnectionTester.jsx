import React, { useState } from 'react';
import './MCPConnectionTester.css';

/**
 * MCPConnectionTester - Test MCP connections before registering agents
 */
const MCPConnectionTester = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [testConfig, setTestConfig] = useState({
    type: 'http',
    endpoint: '',
    authentication: {
      type: 'none'
    }
  });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testSteps, setTestSteps] = useState([]);

  const runConnectionTest = async () => {
    setTesting(true);
    setTestResult(null);
    setTestSteps([]);

    const steps = [];
    
    // Step 1: Validate endpoint format
    steps.push({ step: 'Validating endpoint format', status: 'running' });
    setTestSteps([...steps]);

    await new Promise(resolve => setTimeout(resolve, 500));

    if (!validateEndpoint(testConfig.type, testConfig.endpoint)) {
      steps[0].status = 'failed';
      steps[0].error = 'Invalid endpoint format or unsafe URL';
      setTestSteps([...steps]);
      setTesting(false);
      setTestResult({ success: false, error: 'Invalid endpoint' });
      return;
    }

    steps[0].status = 'success';
    setTestSteps([...steps]);

    // Step 2: Test connection
    steps.push({ step: 'Testing connection', status: 'running' });
    setTestSteps([...steps]);

    const response = await fetch('/api/byoa/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ mcpConfig: testConfig })
    });

    const data = await response.json();

    if (!data.success) {
      steps[1].status = 'failed';
      steps[1].error = data.error || 'Connection failed';
      setTestSteps([...steps]);
      setTestResult({ success: false, error: data.error });
      setTesting(false);
      return;
    }

    steps[1].status = 'success';
    setTestSteps([...steps]);

    // Step 3: Check capabilities
    steps.push({ step: 'Checking capabilities', status: 'running' });
    setTestSteps([...steps]);

    await new Promise(resolve => setTimeout(resolve, 500));

    const result = data.data;
    
    if (!result.compatible) {
      steps[2].status = 'failed';
      steps[2].error = 'Agent not compatible with MCP protocol';
      setTestSteps([...steps]);
      setTestResult({ success: false, error: 'Not MCP compatible' });
    } else {
      steps[2].status = 'success';
      setTestSteps([...steps]);

      // Step 4: Inventory tools and resources
      steps.push({ 
        step: `Found ${result.tools?.length || 0} tools and ${result.resources?.length || 0} resources`, 
        status: 'success' 
      });
      setTestSteps([...steps]);

      setTestResult({
        success: true,
        ...result
      });
    }

    setTesting(false);
  };

  const validateEndpoint = (type, endpoint) => {
    if (!endpoint) return false;

    switch (type) {
      case 'http':
      case 'websocket':
        if (!endpoint.match(/^(https?|wss?):\/\/.+/)) return false;
        if (endpoint.includes('localhost') || endpoint.includes('127.0.0.1')) {
          return false; // Block localhost
        }
        return true;
      case 'stdio':
        {
          const allowedCommands = ['node', 'python', 'python3', 'deno', 'bun'];
          const [command] = endpoint.split(' ');
          return allowedCommands.includes(command) || allowedCommands.includes(command.split('/').pop());
        }
      default:
        return false;
    }
  };

  const renderTestForm = () => (
    <div className="test-form">
      <div className="form-group">
        <label>Connection Type</label>
        <select 
          value={testConfig.type}
          onChange={(e) => setTestConfig({ ...testConfig, type: e.target.value })}
          className="form-select"
        >
          <option value="http">HTTP</option>
          <option value="websocket">WebSocket</option>
          <option value="stdio">Stdio (Local Process)</option>
        </select>
      </div>

      <div className="form-group">
        <label>Endpoint</label>
        <input
          type="text"
          value={testConfig.endpoint}
          onChange={(e) => setTestConfig({ ...testConfig, endpoint: e.target.value })}
          placeholder={
            testConfig.type === 'stdio' 
              ? 'e.g., node agent.js' 
              : 'e.g., https://api.example.com/mcp'
          }
          className="form-input"
        />
      </div>

      <div className="form-group">
        <label>Authentication</label>
        <select 
          value={testConfig.authentication.type}
          onChange={(e) => setTestConfig({ 
            ...testConfig, 
            authentication: { type: e.target.value }
          })}
          className="form-select"
        >
          <option value="none">None</option>
          <option value="apiKey">API Key</option>
          <option value="oauth2">OAuth 2.0</option>
          <option value="basic">Basic Auth</option>
        </select>
      </div>

      {testConfig.authentication.type === 'apiKey' && (
        <div className="form-group">
          <label>API Key</label>
          <input
            type="password"
            value={testConfig.authentication.apiKey || ''}
            onChange={(e) => setTestConfig({
              ...testConfig,
              authentication: { ...testConfig.authentication, apiKey: e.target.value }
            })}
            placeholder="Enter API key"
            className="form-input"
          />
        </div>
      )}

      {testConfig.authentication.type === 'oauth2' && (
        <>
          <div className="form-group">
            <label>Client ID</label>
            <input
              type="text"
              value={testConfig.authentication.clientId || ''}
              onChange={(e) => setTestConfig({
                ...testConfig,
                authentication: { ...testConfig.authentication, clientId: e.target.value }
              })}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label>Client Secret</label>
            <input
              type="password"
              value={testConfig.authentication.clientSecret || ''}
              onChange={(e) => setTestConfig({
                ...testConfig,
                authentication: { ...testConfig.authentication, clientSecret: e.target.value }
              })}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label>Token URL</label>
            <input
              type="text"
              value={testConfig.authentication.tokenUrl || ''}
              onChange={(e) => setTestConfig({
                ...testConfig,
                authentication: { ...testConfig.authentication, tokenUrl: e.target.value }
              })}
              className="form-input"
            />
          </div>
        </>
      )}

      {testConfig.authentication.type === 'basic' && (
        <>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              value={testConfig.authentication.username || ''}
              onChange={(e) => setTestConfig({
                ...testConfig,
                authentication: { ...testConfig.authentication, username: e.target.value }
              })}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={testConfig.authentication.password || ''}
              onChange={(e) => setTestConfig({
                ...testConfig,
                authentication: { ...testConfig.authentication, password: e.target.value }
              })}
              className="form-input"
            />
          </div>
        </>
      )}

      <button 
        onClick={runConnectionTest}
        disabled={testing || !testConfig.endpoint}
        className="btn-test-connection"
      >
        {testing ? 'Testing...' : 'Test Connection'}
      </button>
    </div>
  );

  const renderTestSteps = () => (
    <div className="test-steps">
      {testSteps.map((step, idx) => (
        <div key={idx} className={`test-step ${step.status}`}>
          <span className="step-icon">
            {step.status === 'running' && '⏳'}
            {step.status === 'success' && '✓'}
            {step.status === 'failed' && '✗'}
          </span>
          <span className="step-text">{step.step}</span>
          {step.error && <span className="step-error">{step.error}</span>}
        </div>
      ))}
    </div>
  );

  const renderTestResult = () => {
    if (!testResult) return null;

    return (
      <div className={`test-result ${testResult.success ? 'success' : 'failure'}`}>
        <h3>{testResult.success ? '✓ Connection Successful' : '✗ Connection Failed'}</h3>
        
        {testResult.success && (
          <>
            <div className="result-details">
              <h4>Capabilities</h4>
              <div className="capabilities-list">
                <div className={testResult.capabilities?.tools ? 'enabled' : 'disabled'}>
                  Tools: {testResult.capabilities?.tools ? 'Yes' : 'No'}
                </div>
                <div className={testResult.capabilities?.resources ? 'enabled' : 'disabled'}>
                  Resources: {testResult.capabilities?.resources ? 'Yes' : 'No'}
                </div>
                <div className={testResult.capabilities?.sampling ? 'enabled' : 'disabled'}>
                  Sampling: {testResult.capabilities?.sampling ? 'Yes' : 'No'}
                </div>
                <div className={testResult.capabilities?.tasks ? 'enabled' : 'disabled'}>
                  Tasks: {testResult.capabilities?.tasks ? 'Yes' : 'No'}
                </div>
              </div>
            </div>

            {testResult.tools && testResult.tools.length > 0 && (
              <div className="result-details">
                <h4>Available Tools ({testResult.tools.length})</h4>
                <ul className="tools-list">
                  {testResult.tools.slice(0, 5).map(tool => (
                    <li key={tool.name}>
                      <strong>{tool.name}</strong> - {tool.description}
                    </li>
                  ))}
                  {testResult.tools.length > 5 && (
                    <li>... and {testResult.tools.length - 5} more</li>
                  )}
                </ul>
              </div>
            )}

            {testResult.resources && testResult.resources.length > 0 && (
              <div className="result-details">
                <h4>Available Resources ({testResult.resources.length})</h4>
                <ul className="resources-list">
                  {testResult.resources.slice(0, 5).map(resource => (
                    <li key={resource.uri}>
                      <strong>{resource.uri}</strong> - {resource.name}
                    </li>
                  ))}
                  {testResult.resources.length > 5 && (
                    <li>... and {testResult.resources.length - 5} more</li>
                  )}
                </ul>
              </div>
            )}

            <div className="success-message">
              ✓ This agent is compatible with the HEIR.ES platform and ready to be registered!
            </div>
          </>
        )}

        {!testResult.success && (
          <div className="error-details">
            <p>{testResult.error}</p>
            <div className="troubleshooting">
              <h4>Troubleshooting Tips:</h4>
              <ul>
                <li>Ensure your MCP server is running and accessible</li>
                <li>Check that the endpoint URL is correct and uses HTTPS in production</li>
                <li>Verify authentication credentials are correct</li>
                <li>Ensure your server implements the MCP protocol correctly</li>
                <li>Check firewall and network settings</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="btn-open-tester">
        Test MCP Connection
      </button>

      {isOpen && (
        <div className="mcp-tester-modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2>MCP Connection Tester</h2>
              <button onClick={() => setIsOpen(false)} className="btn-close">✕</button>
            </div>

            <div className="modal-body">
              <p className="description">
                Test your MCP server connection before registering it as a custom agent.
                This will verify that your server is reachable and implements the MCP protocol correctly.
              </p>

              {renderTestForm()}
              {testSteps.length > 0 && renderTestSteps()}
              {renderTestResult()}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MCPConnectionTester;