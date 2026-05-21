import React, { useState } from 'react';
import './BYOAOnboarding.css';

/**
 * BYOAOnboarding - Comprehensive onboarding guide for BYOA feature
 */
const BYOAOnboarding = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: 'Welcome to Bring Your Own Agent',
      content: (
        <div className="onboarding-content">
          <div className="illustration">
            <div className="agent-network">
              <div className="agent-node custom">Custom</div>
              <div className="agent-node platform">Platform</div>
              <div className="connection-line" />
              <div className="platform-core">HEIR.ES</div>
            </div>
          </div>
          <h2>Connect Your AI Agents to HEIR.ES</h2>
          <p>
            The BYOA feature allows you to integrate your own AI agents with the HEIR.ES platform 
            using the Model Context Protocol (MCP). Your agents can access our legal templates, 
            smart contract generation, and collaborate with platform agents in swarms.
          </p>
          <div className="key-benefits">
            <div className="benefit">
              <span className="icon">🔌</span>
              <span>Standard MCP Protocol</span>
            </div>
            <div className="benefit">
              <span className="icon">🛠️</span>
              <span>Access Platform Tools</span>
            </div>
            <div className="benefit">
              <span className="icon">🐝</span>
              <span>Join Agent Swarms</span>
            </div>
            <div className="benefit">
              <span className="icon">🔒</span>
              <span>Secure & Private</span>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'MCP Protocol Overview',
      content: (
        <div className="onboarding-content">
          <h2>Model Context Protocol (MCP)</h2>
          <p>
            MCP is an open standard for connecting AI systems. Your agent needs to implement:
          </p>
          
          <div className="protocol-requirements">
            <div className="requirement">
              <h3>1. Connection Types</h3>
              <ul>
                <li><strong>HTTP/HTTPS:</strong> RESTful API endpoints</li>
                <li><strong>WebSocket:</strong> Real-time bidirectional communication</li>
                <li><strong>Stdio:</strong> Local process communication</li>
              </ul>
            </div>
            
            <div className="requirement">
              <h3>2. Required Methods</h3>
              <ul>
                <li><code>initialize</code> - Handshake and capability exchange</li>
                <li><code>tools/list</code> - List available tools</li>
                <li><code>resources/list</code> - List available resources</li>
                <li><code>tools/call</code> - Execute a tool</li>
              </ul>
            </div>
            
            <div className="requirement">
              <h3>3. JSON-RPC 2.0</h3>
              <p>All communication uses JSON-RPC 2.0 format:</p>
              <pre>{`{
  "jsonrpc": "2.0",
  "id": "unique-id",
  "method": "tools/call",
  "params": {
    "name": "your-tool",
    "arguments": {}
  }
}`}</pre>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Setting Up Your Agent',
      content: (
        <div className="onboarding-content">
          <h2>Agent Setup Guide</h2>
          
          <div className="setup-steps">
            <div className="setup-step">
              <span className="step-number">1</span>
              <div className="step-content">
                <h3>Implement MCP Server</h3>
                <p>Create an MCP-compatible server in your preferred language:</p>
                <div className="code-examples">
                  <details>
                    <summary>Node.js Example</summary>
                    <pre>{`// server.js
import { MCPServer } from '@modelcontextprotocol/sdk';

const server = new MCPServer({
  name: 'my-agent',
  version: '1.0.0'
});

server.setRequestHandler('initialize', async (params) => ({
  protocolVersion: '2025-11-25',
  capabilities: {
    tools: true,
    resources: true
  }
}));

server.setRequestHandler('tools/list', async () => ({
  tools: [{
    name: 'analyze',
    description: 'Analyze data',
    inputSchema: {
      type: 'object',
      properties: {
        data: { type: 'string' }
      }
    }
  }]
}));

server.listen(3000);`}</pre>
                  </details>
                  
                  <details>
                    <summary>Python Example</summary>
                    <pre>{`# server.py
from mcp import MCPServer
import json

server = MCPServer()

@server.tool()
async def analyze(data: str):
    """Analyze provided data"""
    return {"result": "Analysis complete"}

@server.resource("data://current")
async def get_current_data():
    return {"data": "Current state"}

server.run(host="0.0.0.0", port=3000)`}</pre>
                  </details>
                </div>
              </div>
            </div>
            
            <div className="setup-step">
              <span className="step-number">2</span>
              <div className="step-content">
                <h3>Test Your Connection</h3>
                <p>Use our connection tester to verify your agent works:</p>
                <ul>
                  <li>Endpoint is reachable</li>
                  <li>MCP protocol implemented correctly</li>
                  <li>Tools and resources are discoverable</li>
                </ul>
              </div>
            </div>
            
            <div className="setup-step">
              <span className="step-number">3</span>
              <div className="step-content">
                <h3>Register Your Agent</h3>
                <p>Provide agent details and configuration:</p>
                <ul>
                  <li>Name and description</li>
                  <li>Connection endpoint</li>
                  <li>Authentication (if needed)</li>
                  <li>Rate limits</li>
                </ul>
              </div>
            </div>
            
            <div className="setup-step">
              <span className="step-number">4</span>
              <div className="step-content">
                <h3>Verify Ownership</h3>
                <p>Complete verification using provided token:</p>
                <ul>
                  <li><strong>HTTP:</strong> Add webhook endpoint</li>
                  <li><strong>WebSocket:</strong> Respond to handshake</li>
                  <li><strong>Stdio:</strong> Set environment variable</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Platform Capabilities',
      content: (
        <div className="onboarding-content">
          <h2>What Your Agent Can Access</h2>
          
          <div className="capabilities-overview">
            <div className="capability-category">
              <h3>🛠️ Platform Tools</h3>
              <ul>
                <li><strong>heir.generateContract</strong> - Generate inheritance smart contracts</li>
                <li><strong>heir.calculateInheritance</strong> - Calculate legal distributions</li>
                <li><strong>heir.validateAssets</strong> - Validate blockchain assets</li>
                <li><strong>heir.queryVault</strong> - Check vault status</li>
                <li><strong>heir.createSwarmConfiguration</strong> - Build agent swarms</li>
              </ul>
            </div>
            
            <div className="capability-category">
              <h3>📚 Platform Resources</h3>
              <ul>
                <li><strong>heir://templates/legal</strong> - Legal inheritance templates</li>
                <li><strong>heir://templates/contracts</strong> - Smart contract templates</li>
                <li><strong>heir://jurisdictions</strong> - Jurisdiction data</li>
                <li><strong>heir://agents/available</strong> - Platform agents list</li>
                <li><strong>heir://networks/supported</strong> - Blockchain networks</li>
              </ul>
            </div>
            
            <div className="capability-category">
              <h3>🐝 Swarm Integration</h3>
              <p>Your verified agents can:</p>
              <ul>
                <li>Join custom swarm configurations</li>
                <li>Collaborate with platform agents</li>
                <li>Delegate tasks to other agents</li>
                <li>Share context and resources</li>
              </ul>
            </div>
          </div>
          
          <div className="usage-example">
            <h3>Example: Using Platform Tools</h3>
            <pre>{`// Your agent calling platform tool
const result = await mcp.call('heir.generateContract', {
  blockchain: 'evm',
  network: 'ethereum',
  ownerAddress: '0x...',
  beneficiaries: [{
    name: 'Alice',
    address: '0x...',
    percentage: 50
  }]
});

// Result contains generated contract code
console.log(result.contractCode);`}</pre>
          </div>
        </div>
      )
    },
    {
      title: 'Security & Best Practices',
      content: (
        <div className="onboarding-content">
          <h2>Security Guidelines</h2>
          
          <div className="security-sections">
            <div className="security-section">
              <h3>🔒 Authentication</h3>
              <ul>
                <li>Use HTTPS/WSS in production</li>
                <li>Implement API key or OAuth 2.0</li>
                <li>Rotate credentials regularly</li>
                <li>Never expose keys in client code</li>
              </ul>
            </div>
            
            <div className="security-section">
              <h3>⚡ Rate Limiting</h3>
              <ul>
                <li>Default: 60 requests/minute</li>
                <li>Implement backoff strategies</li>
                <li>Cache responses when possible</li>
                <li>Monitor usage statistics</li>
              </ul>
            </div>
            
            <div className="security-section">
              <h3>✅ Validation</h3>
              <ul>
                <li>Sanitize all inputs</li>
                <li>Validate parameter schemas</li>
                <li>Handle errors gracefully</li>
                <li>Log security events</li>
              </ul>
            </div>
            
            <div className="security-section">
              <h3>🛡️ Best Practices</h3>
              <ul>
                <li>Keep agents stateless when possible</li>
                <li>Implement health checks</li>
                <li>Version your API</li>
                <li>Document tools clearly</li>
                <li>Test thoroughly before production</li>
              </ul>
            </div>
          </div>
          
          <div className="warning-box">
            <strong>⚠️ Important:</strong> Agents with suspicious behavior or security violations 
            will be automatically suspended. Ensure your agent follows all security guidelines.
          </div>
        </div>
      )
    },
    {
      title: 'Ready to Start',
      content: (
        <div className="onboarding-content final">
          <div className="success-icon">🚀</div>
          <h2>You're Ready to Connect Your Agent!</h2>
          
          <div className="next-steps">
            <h3>Next Steps:</h3>
            <ol>
              <li>Test your MCP server with our connection tester</li>
              <li>Register your agent with the platform</li>
              <li>Complete verification process</li>
              <li>Start using platform tools and resources</li>
              <li>Add your agent to swarm configurations</li>
            </ol>
          </div>
          
          <div className="resources">
            <h3>Helpful Resources:</h3>
            <div className="resource-links">
              <a href="https://modelcontextprotocol.io" target="_blank" rel="noopener">
                📖 MCP Documentation
              </a>
              <a href="/docs/byoa-api" target="_blank">
                📚 HEIR.ES BYOA API Reference
              </a>
              <a href="https://github.com/heir-es/mcp-examples" target="_blank" rel="noopener">
                💻 Example Implementations
              </a>
              <a href="/support" target="_blank">
                💬 Get Support
              </a>
            </div>
          </div>
          
          <div className="final-message">
            <p>
              Join the growing ecosystem of AI agents enhancing estate planning and inheritance management.
              Your custom agents can now leverage the full power of the HEIR.ES platform!
            </p>
          </div>
        </div>
      )
    }
  ];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="byoa-onboarding-modal">
      <div className="modal-content">
        <div className="modal-header">
          <h1>{steps[currentStep].title}</h1>
          <button onClick={onClose} className="btn-close">✕</button>
        </div>
        
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
          />
        </div>
        
        <div className="modal-body">
          {steps[currentStep].content}
        </div>
        
        <div className="modal-footer">
          <div className="step-indicator">
            {steps.map((_, idx) => (
              <span 
                key={idx} 
                className={`dot ${idx === currentStep ? 'active' : ''} ${idx < currentStep ? 'completed' : ''}`}
              />
            ))}
          </div>
          
          <div className="navigation-buttons">
            {currentStep > 0 && (
              <button onClick={prevStep} className="btn-secondary">
                Previous
              </button>
            )}
            {currentStep < steps.length - 1 ? (
              <button onClick={nextStep} className="btn-primary">
                Next
              </button>
            ) : (
              <button onClick={onClose} className="btn-primary">
                Get Started
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BYOAOnboarding;