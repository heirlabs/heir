import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Book, Code, GitBranch, Zap, Shield, Users, FileText, Database, Cog, ChevronRight, Search, Copy, Check } from 'lucide-react';

export default function Docs() {
  const [selectedSection, setSelectedSection] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedStates, setCopiedStates] = useState({});

  const copyToClipboard = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStates(prev => ({ ...prev, [id]: true }));
      setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [id]: false }));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const sections = {
    overview: {
      id: 'overview',
      title: 'Overview',
      icon: Book,
      content: (
        <div>
          <h1>HEIR MCP Tools Documentation</h1>
          <p className="lead">
            Comprehensive Model Context Protocol (MCP) tools for AI-driven estate planning, 
            legal document generation, and multi-blockchain smart contract deployment.
          </p>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Shield size={24} />
              </div>
              <h3>Legal Compliance</h3>
              <p>255+ jurisdictions with automated legal framework analysis and compliance checking.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Code size={24} />
              </div>
              <h3>Smart Contracts</h3>
              <p>Multi-blockchain smart contract generation for Ethereum, Solana, TON, and more.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Users size={24} />
              </div>
              <h3>AI Agents</h3>
              <p>Specialized AI agents for legal research, document drafting, and workflow orchestration.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Database size={24} />
              </div>
              <h3>Data Security</h3>
              <p>End-to-end encryption, secure document vault, and privacy-first architecture.</p>
            </div>
          </div>

          <h2>Quick Start</h2>

          <h3>Option 1: Remote Server (easiest)</h3>
          <p>Connect to the hosted MCP server with no local install required.</p>
          <div className="code-block">
            <div className="code-header">
              <span>JSON — mcp.json</span>
              <button
                onClick={() => copyToClipboard(`{
  "mcpServers": {
    "heir": {
      "url": "https://mcp.heir.es"
    }
  }
}`, 'quickstart-remote')}
                className={`copy-btn ${copiedStates['quickstart-remote'] ? 'copied' : ''}`}
              >
                {copiedStates['quickstart-remote'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`{
  "mcpServers": {
    "heir": {
      "url": "https://mcp.heir.es"
    }
  }
}`}</code></pre>
          </div>

          <h3>Option 2: Local via npx</h3>
          <p>Run the MCP server locally using npx.</p>
          <div className="code-block">
            <div className="code-header">
              <span>JSON — mcp.json</span>
              <button
                onClick={() => copyToClipboard(`{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "your_api_key_here"
      }
    }
  }
}`, 'quickstart-local')}
                className={`copy-btn ${copiedStates['quickstart-local'] ? 'copied' : ''}`}
              >
                {copiedStates['quickstart-local'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "your_api_key_here"
      }
    }
  }
}`}</code></pre>
          </div>

          <h3>Option 3: Claude Code CLI</h3>
          <div className="code-block">
            <div className="code-header">
              <span>Bash</span>
              <button
                onClick={() => copyToClipboard('claude mcp add heir -- npx -y @morbidcorp/heir --tools=all', 'quickstart-claude')}
                className={`copy-btn ${copiedStates['quickstart-claude'] ? 'copied' : ''}`}
              >
                {copiedStates['quickstart-claude'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`claude mcp add heir -- npx -y @morbidcorp/heir --tools=all`}</code></pre>
          </div>
        </div>
      )
    },
    'mcp-tools': {
      id: 'mcp-tools',
      title: 'MCP Tools',
      icon: Cog,
      content: (
        <div>
          <h1>MCP Tools Reference</h1>
          <p className="lead">
            Complete reference for all 100+ MCP tools available in the HEIR platform.
          </p>

          <div className="tool-categories">
            <div className="category">
              <h2><FileText size={20} /> Legal & Compliance Tools</h2>
              <div className="tool-list">
                <div className="tool-item">
                  <strong>heir_analyze_jurisdiction</strong>
                  <p>Analyze legal framework for any of 255+ supported jurisdictions</p>
                </div>
                <div className="tool-item">
                  <strong>heir_calculate_inheritance</strong>
                  <p>Calculate inheritance distribution based on jurisdiction laws</p>
                </div>
                <div className="tool-item">
                  <strong>heir_validate_legal_document</strong>
                  <p>Validate legal documents against jurisdiction requirements</p>
                </div>
                <div className="tool-item">
                  <strong>heir_generate_legal_template</strong>
                  <p>Generate jurisdiction-specific legal document templates</p>
                </div>
              </div>
            </div>

            <div className="category">
              <h2><Code size={20} /> Smart Contract Tools</h2>
              <div className="tool-list">
                <div className="tool-item">
                  <strong>heir_generate_contract</strong>
                  <p>Generate smart contracts for multiple blockchain platforms</p>
                </div>
                <div className="tool-item">
                  <strong>heir_estimate_gas</strong>
                  <p>Estimate deployment and execution costs</p>
                </div>
                <div className="tool-item">
                  <strong>heir_audit_contract</strong>
                  <p>Perform automated security audit of generated contracts</p>
                </div>
                <div className="tool-item">
                  <strong>heir_deploy_contract</strong>
                  <p>Deploy contracts to mainnet or testnet</p>
                </div>
              </div>
            </div>

            <div className="category">
              <h2><Database size={20} /> Document & Vault Tools</h2>
              <div className="tool-list">
                <div className="tool-item">
                  <strong>heir_encrypt_document</strong>
                  <p>Encrypt and store documents in secure vault</p>
                </div>
                <div className="tool-item">
                  <strong>heir_generate_keypair</strong>
                  <p>Generate cryptographic key pairs for document access</p>
                </div>
                <div className="tool-item">
                  <strong>heir_create_access_policy</strong>
                  <p>Create time-locked access policies for beneficiaries</p>
                </div>
                <div className="tool-item">
                  <strong>heir_backup_vault</strong>
                  <p>Create secure backups of document vault</p>
                </div>
              </div>
            </div>

            <div className="category">
              <h2><Users size={20} /> Actuarial & Analytics Tools</h2>
              <div className="tool-list">
                <div className="tool-item">
                  <strong>heir_calculate_life_expectancy</strong>
                  <p>AI-powered life expectancy modeling</p>
                </div>
                <div className="tool-item">
                  <strong>heir_analyze_risk_profile</strong>
                  <p>Comprehensive risk assessment and profiling</p>
                </div>
                <div className="tool-item">
                  <strong>heir_project_asset_growth</strong>
                  <p>Long-term asset growth projections</p>
                </div>
                <div className="tool-item">
                  <strong>heir_optimize_tax_strategy</strong>
                  <p>Tax-optimized estate planning strategies</p>
                </div>
              </div>
            </div>
          </div>

          <h2>MCP Configuration Example</h2>
          <div className="code-block">
            <div className="code-header">
              <span>JSON</span>
              <button 
                onClick={() => copyToClipboard(`{
  "tool": "heir_generate_contract",
  "input": {
    "blockchain": "evm",
    "network": "ethereum", 
    "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "beneficiaries": [{
      "name": "Alice Smith",
      "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
      "percentage": 100
    }],
    "assets": [{
      "type": "native",
      "amount": "1.5"
    }],
    "deadMansSwitch": {
      "lockupPeriod": 365,
      "gracePeriod": 30
    }
  }
}`, 'mcp-example')}
                className={`copy-btn ${copiedStates['mcp-example'] ? 'copied' : ''}`}
              >
                {copiedStates['mcp-example'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`{
  "tool": "heir_generate_contract",
  "input": {
    "blockchain": "evm",
    "network": "ethereum", 
    "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
    "beneficiaries": [{
      "name": "Alice Smith",
      "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
      "percentage": 100
    }],
    "assets": [{
      "type": "native",
      "amount": "1.5"
    }],
    "deadMansSwitch": {
      "lockupPeriod": 365,
      "gracePeriod": 30
    }
  }
}`}</code></pre>
          </div>
        </div>
      )
    },
    'ai-agents': {
      id: 'ai-agents',
      title: 'AI Agents',
      icon: Zap,
      content: (
        <div>
          <h1>AI Agent Orchestration</h1>
          <p className="lead">
            The HEIR Legal Swarm uses specialized AI agents to handle complex estate planning workflows.
          </p>

          <div className="agent-grid">
            <div className="agent-card">
              <div className="agent-icon">🏛️</div>
              <h3>Legal Research Agent</h3>
              <p>Analyzes jurisdiction laws, precedents, and regulatory requirements across 255+ jurisdictions.</p>
              <div className="agent-capabilities">
                <span>Legal Analysis</span>
                <span>Precedent Research</span>
                <span>Compliance Checking</span>
              </div>
            </div>

            <div className="agent-card">
              <div className="agent-icon">📝</div>
              <h3>Document Drafting Agent</h3>
              <p>Generates jurisdiction-compliant legal documents, wills, trusts, and contracts.</p>
              <div className="agent-capabilities">
                <span>Document Generation</span>
                <span>Template Management</span>
                <span>Legal Validation</span>
              </div>
            </div>

            <div className="agent-card">
              <div className="agent-icon">⛓️</div>
              <h3>Smart Contract Agent</h3>
              <p>Creates, audits, and deploys smart contracts across multiple blockchain platforms.</p>
              <div className="agent-capabilities">
                <span>Multi-chain Support</span>
                <span>Security Auditing</span>
                <span>Gas Optimization</span>
              </div>
            </div>

            <div className="agent-card">
              <div className="agent-icon">🔍</div>
              <h3>Due Diligence Agent</h3>
              <p>Performs comprehensive asset discovery, valuation, and risk assessment.</p>
              <div className="agent-capabilities">
                <span>Asset Discovery</span>
                <span>Risk Assessment</span>
                <span>Valuation Analysis</span>
              </div>
            </div>

            <div className="agent-card">
              <div className="agent-icon">📊</div>
              <h3>Actuarial Agent</h3>
              <p>Provides AI-powered life expectancy modeling and financial projections.</p>
              <div className="agent-capabilities">
                <span>Life Expectancy</span>
                <span>Financial Modeling</span>
                <span>Risk Profiling</span>
              </div>
            </div>

            <div className="agent-card">
              <div className="agent-icon">✅</div>
              <h3>Review Agent</h3>
              <p>Final compliance review and quality assurance for all generated documents.</p>
              <div className="agent-capabilities">
                <span>Quality Assurance</span>
                <span>Final Review</span>
                <span>Compliance Check</span>
              </div>
            </div>
          </div>

          <h2>Workflow Example</h2>
          <div className="code-block">
            <div className="code-header">
              <span>Workflow</span>
              <button 
                onClick={() => copyToClipboard(`// Legal Swarm Estate Planning Workflow
// 1. Legal Research Agent - jurisdiction analysis
// 2. Due Diligence Agent - asset discovery and valuation  
// 3. Actuarial Agent - life expectancy and risk modeling
// 4. Document Drafting Agent - generate legal documents
// 5. Smart Contract Agent - create blockchain infrastructure
// 6. Review Agent - final compliance check`, 'workflow-example')}
                className={`copy-btn ${copiedStates['workflow-example'] ? 'copied' : ''}`}
              >
                {copiedStates['workflow-example'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`// Legal Swarm Estate Planning Workflow
// 1. Legal Research Agent - jurisdiction analysis
// 2. Due Diligence Agent - asset discovery and valuation  
// 3. Actuarial Agent - life expectancy and risk modeling
// 4. Document Drafting Agent - generate legal documents
// 5. Smart Contract Agent - create blockchain infrastructure
// 6. Review Agent - final compliance check`}</code></pre>
          </div>

          <h2>Claude Desktop Integration</h2>
          <p>Add to your <code>claude_desktop_config.json</code>:</p>
          <div className="code-block">
            <div className="code-header">
              <span>JSON — claude_desktop_config.json</span>
              <button
                onClick={() => copyToClipboard(`{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "your_api_key_here"
      }
    }
  }
}`, 'claude-config')}
                className={`copy-btn ${copiedStates['claude-config'] ? 'copied' : ''}`}
              >
                {copiedStates['claude-config'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "your_api_key_here"
      }
    }
  }
}`}</code></pre>
          </div>
          <p>Or use the remote server (no local install):</p>
          <div className="code-block">
            <div className="code-header">
              <span>JSON — Remote</span>
              <button
                onClick={() => copyToClipboard(`{
  "mcpServers": {
    "heir": {
      "url": "https://mcp.heir.es"
    }
  }
}`, 'claude-config-remote')}
                className={`copy-btn ${copiedStates['claude-config-remote'] ? 'copied' : ''}`}
              >
                {copiedStates['claude-config-remote'] ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre><code>{`{
  "mcpServers": {
    "heir": {
      "url": "https://mcp.heir.es"
    }
  }
}`}</code></pre>
          </div>
        </div>
      )
    },
    'api-reference': {
      id: 'api-reference',
      title: 'API Reference',
      icon: GitBranch,
      content: (
        <div>
          <h1>API Reference</h1>
          <p className="lead">
            Complete REST API reference for direct integration with HEIR services.
          </p>

          <div className="api-section">
            <h2>Authentication</h2>
            <p>All API requests require authentication using an API key in the Authorization header.</p>
            <div className="code-block">
              <div className="code-header">
                <span>Headers</span>
                <button 
                  onClick={() => copyToClipboard('Authorization: Bearer your_api_key_here', 'auth-header')}
                  className={`copy-btn ${copiedStates['auth-header'] ? 'copied' : ''}`}
                >
                  {copiedStates['auth-header'] ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
              <pre><code>Authorization: Bearer your_api_key_here</code></pre>
            </div>
          </div>

          <div className="api-section">
            <h2>Generate Smart Contract</h2>
            <div className="endpoint">
              <span className="method post">POST</span>
              <span className="path">/api/generate</span>
            </div>
            <p>Generate a smart contract based on estate planning requirements.</p>
            
            <h3>Request Body</h3>
            <div className="code-block">
              <div className="code-header">
                <span>JSON</span>
                <button 
                  onClick={() => copyToClipboard(`{
  "blockchain": "evm",
  "network": "ethereum",
  "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
  "beneficiaries": [{
    "name": "Alice Smith",
    "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
    "percentage": 100
  }],
  "assets": [{
    "type": "native",
    "amount": "1.5"
  }],
  "deadMansSwitch": {
    "lockupPeriod": 365,
    "gracePeriod": 30
  }
}`, 'generate-request')}
                  className={`copy-btn ${copiedStates['generate-request'] ? 'copied' : ''}`}
                >
                  {copiedStates['generate-request'] ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
              <pre><code>{`{
  "blockchain": "evm",
  "network": "ethereum",
  "ownerAddress": "0x742d35Cc6634C0532925a3b8D2b9abcCDCc78EbC",
  "beneficiaries": [{
    "name": "Alice Smith",
    "address": "0x8ba1f109551bD432803012645Hac136c52F010c1",
    "percentage": 100
  }],
  "assets": [{
    "type": "native",
    "amount": "1.5"
  }],
  "deadMansSwitch": {
    "lockupPeriod": 365,
    "gracePeriod": 30
  }
}`}</code></pre>
            </div>

            <h3>Response</h3>
            <div className="code-block">
              <div className="code-header">
                <span>JSON</span>
                <button 
                  onClick={() => copyToClipboard(`{
  "success": true,
  "contractCode": "pragma solidity ^0.8.19;...",
  "contractAddress": "0x...",
  "gasEstimate": {
    "deployment": "2,450,000",
    "costInUSD": "45.20"
  },
  "auditReport": {
    "score": 95,
    "issues": []
  }
}`, 'success-response')}
                  className={`copy-btn ${copiedStates['success-response'] ? 'copied' : ''}`}
                >
                  {copiedStates['success-response'] ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
              <pre><code>{`{
  "success": true,
  "contractCode": "pragma solidity ^0.8.19;...",
  "contractAddress": "0x...",
  "gasEstimate": {
    "deployment": "2,450,000",
    "costInUSD": "45.20"
  },
  "auditReport": {
    "score": 95,
    "issues": []
  }
}`}</code></pre>
            </div>
          </div>

          <div className="api-section">
            <h2>Additional Endpoints</h2>
            <div className="endpoint-list">
              <div className="endpoint-item">
                <div className="endpoint">
                  <span className="method get">GET</span>
                  <span className="path">/api/jurisdictions</span>
                </div>
                <p>List all supported jurisdictions and their legal frameworks</p>
              </div>
              <div className="endpoint-item">
                <div className="endpoint">
                  <span className="method post">POST</span>
                  <span className="path">/api/estimate-gas</span>
                </div>
                <p>Estimate gas costs for contract deployment</p>
              </div>
              <div className="endpoint-item">
                <div className="endpoint">
                  <span className="method post">POST</span>
                  <span className="path">/api/audit</span>
                </div>
                <p>Perform security audit on smart contract code</p>
              </div>
              <div className="endpoint-item">
                <div className="endpoint">
                  <span className="method get">GET</span>
                  <span className="path">/api/vault/:address</span>
                </div>
                <p>Retrieve vault information and access policies</p>
              </div>
            </div>
          </div>
        </div>
      )
    }
  };

  const filteredSections = Object.values(sections).filter(section => 
    section.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    section.content.props.children.some?.(child => 
      typeof child === 'string' && child.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  return (
    <div className="docs-container">
      <div className="docs-sidebar">
        <div className="docs-header">
          <Link to="/" className="logo-link">
            <h2>HEIR</h2>
          </Link>
          <p>MCP Documentation</p>
        </div>
        
        <div className="search-container">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search docs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <nav className="docs-nav">
          {Object.values(sections).map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => setSelectedSection(section.id)}
                className={`sidebar-item ${selectedSection === section.id ? 'active' : ''}`}
              >
                <Icon size={16} />
                <span>{section.title}</span>
                <ChevronRight size={14} className="chevron" />
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="external-links">
            <a href="https://github.com/heir-labs" target="_blank" rel="noopener noreferrer">
              <GitBranch size={16} />
              GitHub
            </a>
            <Link to="/community">
              <Users size={16} />
              Community
            </Link>
          </div>
        </div>
      </div>

      <main className="docs-content">
        <div className="content-wrapper">
          {sections[selectedSection]?.content}
        </div>
      </main>

      <style jsx>{`
        .docs-container {
          display: flex;
          min-height: 100vh;
          background: var(--color-bg);
          color: var(--color-text);
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .docs-sidebar {
          width: 280px;
          background: var(--color-surface);
          border-right: 1px solid rgba(207, 181, 59, 0.2);
          backdrop-filter: blur(20px);
          display: flex;
          flex-direction: column;
          position: fixed;
          height: 100vh;
          overflow-y: auto;
        }

        .docs-header {
          padding: 24px;
          border-bottom: 1px solid rgba(207, 181, 59, 0.2);
        }

        .logo-link {
          text-decoration: none;
          color: inherit;
        }

        .docs-header h2 {
          margin: 0 0 8px 0;
          color: #cfb53b;
          font-size: 1.5rem;
          font-weight: 700;
        }

        .docs-header p {
          margin: 0;
          opacity: 0.7;
          font-size: 0.9rem;
        }

        .search-container {
          position: relative;
          padding: 0 24px 24px 24px;
        }

        .search-container svg {
          position: absolute;
          left: 36px;
          top: 50%;
          transform: translateY(-50%);
          opacity: 0.5;
        }

        .search-input {
          width: 100%;
          padding: 12px 16px 12px 40px;
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.3);
          border-radius: 8px;
          color: var(--color-text);
          font-size: 14px;
        }

        .search-input:focus {
          outline: none;
          border-color: #cfb53b;
          box-shadow: 0 0 0 2px rgba(207, 181, 59, 0.2);
        }

        .docs-nav {
          flex: 1;
          padding: 0 24px;
        }

        .sidebar-item {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px 16px;
          margin-bottom: 4px;
          background: none;
          border: none;
          border-radius: 8px;
          color: var(--color-text);
          text-align: left;
          cursor: pointer;
          transition: all 0.2s;
        }

        .sidebar-item:hover {
          background: rgba(207, 181, 59, 0.1);
        }

        .sidebar-item.active {
          background: rgba(207, 181, 59, 0.2);
          color: #cfb53b;
        }

        .sidebar-item .chevron {
          margin-left: auto;
          opacity: 0.5;
          transition: transform 0.2s;
        }

        .sidebar-item.active .chevron {
          transform: rotate(90deg);
        }

        .sidebar-footer {
          padding: 24px;
          border-top: 1px solid rgba(207, 181, 59, 0.2);
        }

        .external-links {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .external-links a {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--color-text-muted);
          text-decoration: none;
          font-size: 14px;
          transition: color 0.2s;
        }

        .external-links a:hover {
          color: #cfb53b;
        }

        .docs-content {
          flex: 1;
          margin-left: 280px;
          padding: 0;
        }

        .content-wrapper {
          max-width: 800px;
          margin: 0 auto;
          padding: 48px 32px;
          line-height: 1.6;
        }

        .content-wrapper h1 {
          font-size: 2.5rem;
          font-weight: 700;
          color: #cfb53b;
          margin: 0 0 16px 0;
        }

        .content-wrapper h2 {
          font-size: 1.8rem;
          font-weight: 600;
          color: var(--color-text);
          margin: 48px 0 24px 0;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(207, 181, 59, 0.2);
        }

        .content-wrapper h3 {
          font-size: 1.4rem;
          font-weight: 600;
          color: var(--color-text);
          margin: 32px 0 16px 0;
        }

        .lead {
          font-size: 1.2rem;
          color: var(--color-text-muted);
          margin-bottom: 48px;
        }

        .feature-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 24px;
          margin: 32px 0;
        }

        .feature-card {
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.2);
          border-radius: 12px;
          padding: 24px;
          transition: transform 0.2s, border-color 0.2s;
        }

        .feature-card:hover {
          transform: translateY(-2px);
          border-color: rgba(207, 181, 59, 0.4);
        }

        .feature-icon {
          width: 48px;
          height: 48px;
          background: rgba(207, 181, 59, 0.2);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }

        .feature-card h3 {
          font-size: 1.2rem;
          font-weight: 600;
          margin: 0 0 12px 0;
          color: #cfb53b;
        }

        .feature-card p {
          margin: 0;
          color: var(--color-text-muted);
          font-size: 0.95rem;
        }

        .code-block {
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.2);
          border-radius: 8px;
          overflow: hidden;
          margin: 24px 0;
        }

        .code-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: var(--color-bg-secondary);
          border-bottom: 1px solid rgba(207, 181, 59, 0.2);
          font-size: 14px;
          font-weight: 500;
        }

        .copy-btn {
          background: rgba(207, 181, 59, 0.2);
          border: 1px solid rgba(207, 181, 59, 0.3);
          border-radius: 6px;
          padding: 6px 10px;
          color: #cfb53b;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
        }

        .copy-btn:hover {
          background: rgba(207, 181, 59, 0.3);
          border-color: rgba(207, 181, 59, 0.5);
        }

        .copy-btn.copied {
          background: rgba(34, 197, 94, 0.2);
          border-color: rgba(34, 197, 94, 0.3);
          color: #22c55e;
        }

        .code-block pre {
          margin: 0;
          padding: 20px;
          overflow-x: auto;
          background: none;
        }

        .code-block code {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 14px;
          line-height: 1.5;
          color: var(--color-text);
        }

        .tool-categories {
          display: flex;
          flex-direction: column;
          gap: 32px;
        }

        .category h2 {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 1.4rem;
          margin-bottom: 16px;
          color: #cfb53b;
        }

        .tool-list {
          display: grid;
          gap: 12px;
        }

        .tool-item {
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.1);
          border-radius: 8px;
          padding: 16px;
        }

        .tool-item strong {
          color: #cfb53b;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.95rem;
        }

        .tool-item p {
          margin: 8px 0 0 0;
          color: var(--color-text-muted);
          font-size: 0.9rem;
        }

        .agent-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 24px;
          margin: 32px 0;
        }

        .agent-card {
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.2);
          border-radius: 12px;
          padding: 24px;
          transition: transform 0.2s, border-color 0.2s;
        }

        .agent-card:hover {
          transform: translateY(-2px);
          border-color: rgba(207, 181, 59, 0.4);
        }

        .agent-icon {
          font-size: 2rem;
          margin-bottom: 16px;
        }

        .agent-card h3 {
          font-size: 1.3rem;
          font-weight: 600;
          margin: 0 0 12px 0;
          color: #cfb53b;
        }

        .agent-card p {
          margin: 0 0 16px 0;
          color: var(--color-text-muted);
          font-size: 0.95rem;
          line-height: 1.5;
        }

        .agent-capabilities {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .agent-capabilities span {
          background: rgba(207, 181, 59, 0.2);
          color: #cfb53b;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .api-section {
          margin-bottom: 48px;
        }

        .endpoint {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 16px 0;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }

        .method {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .method.post {
          background: rgba(34, 197, 94, 0.2);
          color: #22c55e;
        }

        .method.get {
          background: rgba(59, 130, 246, 0.2);
          color: #3b82f6;
        }

        .path {
          color: #cfb53b;
          font-weight: 500;
        }

        .endpoint-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .endpoint-item {
          background: var(--color-surface);
          border: 1px solid rgba(207, 181, 59, 0.1);
          border-radius: 8px;
          padding: 16px;
        }

        .endpoint-item p {
          margin: 8px 0 0 0;
          color: var(--color-text-muted);
          font-size: 0.9rem;
        }

        @media (max-width: 768px) {
          .docs-sidebar {
            width: 100%;
            position: relative;
            height: auto;
          }

          .docs-content {
            margin-left: 0;
          }

          .content-wrapper {
            padding: 24px 20px;
          }

          .feature-grid {
            grid-template-columns: 1fr;
          }

          .agent-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}