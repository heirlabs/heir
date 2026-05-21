import React, { useState, useEffect } from 'react';

/**
 * ExportPanel - Generate embedding code and manage swarm deployment
 * Provides iframe code, SDK integration, and deployment options
 */
const ExportPanel = ({ swarmConfig, onSave }) => {
  const [embedCode, setEmbedCode] = useState('');
  const [sdkCode, setSDKCode] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [activeTab, setActiveTab] = useState('iframe');
  const [embedOptions, setEmbedOptions] = useState({
    width: '100%',
    height: '600px',
    theme: 'auto',
    allowedDomains: '',
    showBranding: true
  });
  const [copied, setCopied] = useState(false);

  // Generate embed code when options change
  useEffect(() => {
    if (swarmConfig?.id) {
      generateEmbedCode();
    }
  }, [swarmConfig, embedOptions]);

  const generateEmbedCode = () => {
    if (!swarmConfig?.id) return;

    const baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://api.heir.es' 
      : 'http://localhost:3001';

    const params = new URLSearchParams({
      theme: embedOptions.theme,
      branding: embedOptions.showBranding ? 'true' : 'false'
    });

    const iframeUrl = `${baseUrl}/api/embed/swarm/${swarmConfig.id}?${params.toString()}`;
    setPreviewUrl(iframeUrl);

    // Generate iframe code
    const iframeCode = `<!-- HEIR AI Swarm Embed -->
<iframe 
  src="${iframeUrl}"
  width="${embedOptions.width}" 
  height="${embedOptions.height}"
  frameborder="0"
  allow="clipboard-write"
  style="border: 1px solid #e5e7eb; border-radius: 8px;"
  title="${swarmConfig.branding?.firmName || 'AI Advisory'} Swarm"
>
</iframe>`;

    setEmbedCode(iframeCode);

    // Generate SDK code
    const sdkCodeTemplate = `<!-- Include HEIR SDK -->
<script src="${baseUrl}/api/embed/sdk.js"></script>

<script>
  // Initialize HEIR Swarm
  const swarm = new HeirSwarm({
    container: '#swarm-container',
    swarmId: '${swarmConfig.id}',
    theme: '${embedOptions.theme}',
    onReady: () => {
      console.log('Swarm is ready');
    },
    onConsultationComplete: (result) => {
      console.log('Consultation completed:', result);
      // Handle consultation results
    },
    onError: (error) => {
      console.error('Swarm error:', error);
    }
  });
  
  // Optional: Pre-populate client data
  swarm.setClientData({
    name: 'Client Name',
    jurisdiction: 'us-ca',
    // Add any known client information
  });
</script>

<!-- Swarm Container -->
<div id="swarm-container" style="width: 100%; height: ${embedOptions.height};"></div>`;

    setSDKCode(sdkCodeTemplate);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const downloadConfig = () => {
    const configData = {
      ...swarmConfig,
      embedOptions,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(configData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swarm-config-${swarmConfig.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderEmbedOptions = () => (
    <div style={styles.embedOptions}>
      <h3 style={styles.optionsTitle}>Embed Settings</h3>
      
      <div style={styles.optionRow}>
        <label style={styles.optionLabel}>Width</label>
        <select
          value={embedOptions.width}
          onChange={(e) => setEmbedOptions(prev => ({ ...prev, width: e.target.value }))}
          style={styles.select}
        >
          <option value="100%">Responsive (100%)</option>
          <option value="800px">Fixed (800px)</option>
          <option value="600px">Compact (600px)</option>
          <option value="400px">Mobile (400px)</option>
        </select>
      </div>

      <div style={styles.optionRow}>
        <label style={styles.optionLabel}>Height</label>
        <select
          value={embedOptions.height}
          onChange={(e) => setEmbedOptions(prev => ({ ...prev, height: e.target.value }))}
          style={styles.select}
        >
          <option value="600px">Standard (600px)</option>
          <option value="800px">Tall (800px)</option>
          <option value="500px">Compact (500px)</option>
          <option value="400px">Short (400px)</option>
        </select>
      </div>

      <div style={styles.optionRow}>
        <label style={styles.optionLabel}>Theme</label>
        <select
          value={embedOptions.theme}
          onChange={(e) => setEmbedOptions(prev => ({ ...prev, theme: e.target.value }))}
          style={styles.select}
        >
          <option value="auto">Auto (matches website)</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>

      <div style={styles.optionRow}>
        <label style={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={embedOptions.showBranding}
            onChange={(e) => setEmbedOptions(prev => ({ ...prev, showBranding: e.target.checked }))}
          />
          Show "Powered by HEIR" branding
        </label>
      </div>

      <div style={styles.optionRow}>
        <label style={styles.optionLabel}>
          Allowed Domains
          <span style={styles.optionHint}>(leave blank for all domains)</span>
        </label>
        <textarea
          value={embedOptions.allowedDomains}
          onChange={(e) => setEmbedOptions(prev => ({ ...prev, allowedDomains: e.target.value }))}
          placeholder="example.com&#10;yourfirm.com&#10;*.yourfirm.com"
          style={styles.textarea}
          rows={3}
        />
      </div>
    </div>
  );

  const renderCodeBlock = (code, language = 'html') => (
    <div style={styles.codeBlock}>
      <div style={styles.codeHeader}>
        <span style={styles.codeLanguage}>{language.toUpperCase()}</span>
        <button
          onClick={() => copyToClipboard(code)}
          style={styles.copyButton}
        >
          {copied ? '✓ Copied!' : '📋 Copy'}
        </button>
      </div>
      <pre style={styles.code}>
        <code>{code}</code>
      </pre>
    </div>
  );

  const renderSwarmSummary = () => (
    <div style={styles.summary}>
      <h3 style={styles.summaryTitle}>Swarm Summary</h3>
      <div style={styles.summaryGrid}>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Name:</span>
          <span style={styles.summaryValue}>{swarmConfig.name}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Agents:</span>
          <span style={styles.summaryValue}>{swarmConfig.selectedAgents?.length || 0}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Lead Agent:</span>
          <span style={styles.summaryValue}>
            {swarmConfig.leadAgent?.name || 'Not set'}
          </span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Layout:</span>
          <span style={styles.summaryValue}>
            {swarmConfig.layout?.type || 'Grid'} - {swarmConfig.layout?.theme || 'Professional'}
          </span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Firm:</span>
          <span style={styles.summaryValue}>
            {swarmConfig.branding?.firmName || 'Not specified'}
          </span>
        </div>
      </div>
      
      <div style={styles.summaryActions}>
        <button onClick={onSave} style={styles.primaryButton}>
          Save Configuration
        </button>
        <button onClick={downloadConfig} style={styles.secondaryButton}>
          Download Config
        </button>
      </div>
    </div>
  );

  if (!swarmConfig?.selectedAgents || swarmConfig.selectedAgents.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>🚫</div>
          <h3 style={styles.emptyTitle}>No Agents Selected</h3>
          <p style={styles.emptyDescription}>
            Please select at least one AI advisor in the previous steps to generate embedding code.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Export & Embed</h2>
        <p style={styles.description}>
          Your swarm is ready! Use the code below to embed your custom AI advisory team 
          into your website. Choose between simple iframe embedding or advanced SDK integration.
        </p>
      </div>

      <div style={styles.content}>
        {/* Left Panel - Export Options and Code */}
        <div style={styles.exportPanel}>
          {/* Tab Navigation */}
          <div style={styles.tabs}>
            <button
              onClick={() => setActiveTab('iframe')}
              style={{
                ...styles.tab,
                ...(activeTab === 'iframe' ? styles.tabActive : {})
              }}
            >
              <span style={styles.tabIcon}>🖼️</span>
              Iframe Embed
            </button>
            <button
              onClick={() => setActiveTab('sdk')}
              style={{
                ...styles.tab,
                ...(activeTab === 'sdk' ? styles.tabActive : {})
              }}
            >
              <span style={styles.tabIcon}>⚙️</span>
              JavaScript SDK
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              style={{
                ...styles.tab,
                ...(activeTab === 'preview' ? styles.tabActive : {})
              }}
            >
              <span style={styles.tabIcon}>👁️</span>
              Live Preview
            </button>
          </div>

          {/* Tab Content */}
          <div style={styles.tabContent}>
            {activeTab === 'iframe' && (
              <div>
                <h3 style={styles.tabTitle}>Simple Iframe Embedding</h3>
                <p style={styles.tabDescription}>
                  Copy and paste this HTML code into your website where you want the swarm to appear.
                </p>
                {renderCodeBlock(embedCode, 'html')}
                <div style={styles.embedInstructions}>
                  <h4 style={styles.instructionsTitle}>Implementation Steps:</h4>
                  <ol style={styles.instructionsList}>
                    <li>Copy the iframe code above</li>
                    <li>Paste it into your website's HTML</li>
                    <li>Adjust width and height as needed</li>
                    <li>Test the integration on your staging site</li>
                  </ol>
                </div>
              </div>
            )}

            {activeTab === 'sdk' && (
              <div>
                <h3 style={styles.tabTitle}>Advanced SDK Integration</h3>
                <p style={styles.tabDescription}>
                  Use the JavaScript SDK for advanced integration with custom event handling and data exchange.
                </p>
                {renderCodeBlock(sdkCode, 'javascript')}
                <div style={styles.embedInstructions}>
                  <h4 style={styles.instructionsTitle}>SDK Features:</h4>
                  <ul style={styles.featuresList}>
                    <li>Pre-populate client information</li>
                    <li>Handle consultation completion events</li>
                    <li>Customize appearance programmatically</li>
                    <li>Integrate with your CRM systems</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'preview' && (
              <div>
                <h3 style={styles.tabTitle}>Live Preview</h3>
                <p style={styles.tabDescription}>
                  Preview how your swarm will appear to clients on your website.
                </p>
                <div style={styles.previewContainer}>
                  {previewUrl ? (
                    <iframe
                      src={previewUrl}
                      width="100%"
                      height="500px"
                      frameBorder="0"
                      style={styles.previewFrame}
                      title="Swarm Preview"
                    />
                  ) : (
                    <div style={styles.previewPlaceholder}>
                      <div style={styles.placeholderIcon}>🔄</div>
                      <p>Generating preview...</p>
                    </div>
                  )}
                </div>
                <div style={styles.previewInfo}>
                  <p><strong>Preview URL:</strong> {previewUrl}</p>
                  <button
                    onClick={() => window.open(previewUrl, '_blank')}
                    style={styles.secondaryButton}
                  >
                    Open in New Tab
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Options and Summary */}
        <div style={styles.rightPanel}>
          {renderEmbedOptions()}
          {renderSwarmSummary()}
          
          {/* Professional Support */}
          <div style={styles.supportSection}>
            <h3 style={styles.supportTitle}>Need Help?</h3>
            <p style={styles.supportDescription}>
              Our technical team can help you integrate your swarm perfectly into your website.
            </p>
            <div style={styles.supportActions}>
              <button style={styles.primaryButton}>
                📞 Schedule Integration Call
              </button>
              <button style={styles.secondaryButton}>
                📚 View Documentation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    width: '100%',
    height: '100%'
  },
  header: {
    marginBottom: '2rem'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: 'var(--color-text)'
  },
  description: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    lineHeight: 1.6,
    margin: 0
  },
  content: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '2rem'
  },
  exportPanel: {
    display: 'flex',
    flexDirection: 'column'
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem'
  },
  tabs: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    borderBottom: '1px solid var(--color-border)'
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  tabActive: {
    color: 'var(--color-accent)',
    borderBottomColor: 'var(--color-accent)'
  },
  tabIcon: {
    fontSize: '1rem'
  },
  tabContent: {
    flex: 1
  },
  tabTitle: {
    fontSize: '1.125rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: 'var(--color-text)'
  },
  tabDescription: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1.5rem',
    lineHeight: 1.5
  },
  codeBlock: {
    background: '#0f0f23',
    borderRadius: '0.5rem',
    overflow: 'hidden',
    border: '1px solid var(--color-border)',
    marginBottom: '1.5rem'
  },
  codeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    background: 'rgba(255, 255, 255, 0.05)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
  },
  codeLanguage: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    fontWeight: '600'
  },
  copyButton: {
    padding: '0.25rem 0.75rem',
    background: 'rgba(99, 102, 241, 0.2)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '0.25rem',
    color: '#a5b4fc',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  code: {
    padding: '1rem',
    margin: 0,
    fontSize: '0.8rem',
    lineHeight: 1.5,
    color: '#e5e7eb',
    background: 'none',
    overflow: 'auto',
    whiteSpace: 'pre-wrap'
  },
  embedInstructions: {
    background: 'var(--color-surface)',
    padding: '1rem',
    borderRadius: '0.5rem',
    border: '1px solid var(--color-border)'
  },
  instructionsTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
    color: 'var(--color-text)'
  },
  instructionsList: {
    margin: 0,
    paddingLeft: '1.5rem',
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5
  },
  featuresList: {
    margin: 0,
    paddingLeft: '1.5rem',
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5
  },
  previewContainer: {
    border: '2px solid var(--color-border)',
    borderRadius: '0.5rem',
    overflow: 'hidden',
    marginBottom: '1rem'
  },
  previewFrame: {
    display: 'block',
    border: 'none',
    background: 'white'
  },
  previewPlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '500px',
    color: 'var(--color-text-muted)'
  },
  placeholderIcon: {
    fontSize: '3rem',
    marginBottom: '1rem',
    animation: 'spin 2s linear infinite'
  },
  previewInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  embedOptions: {
    background: 'var(--color-surface)',
    padding: '1.5rem',
    borderRadius: '0.5rem',
    border: '1px solid var(--color-border)'
  },
  optionsTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '1rem',
    color: 'var(--color-text)'
  },
  optionRow: {
    marginBottom: '1rem'
  },
  optionLabel: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: 'var(--color-text)',
    marginBottom: '0.5rem'
  },
  optionHint: {
    fontSize: '0.75rem',
    fontWeight: '400',
    color: 'var(--color-text-muted)',
    marginLeft: '0.5rem'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer'
  },
  select: {
    width: '100%',
    padding: '0.5rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem'
  },
  textarea: {
    width: '100%',
    padding: '0.5rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem',
    resize: 'vertical',
    minHeight: '60px'
  },
  summary: {
    background: 'var(--color-surface)',
    padding: '1.5rem',
    borderRadius: '0.5rem',
    border: '1px solid var(--color-border)'
  },
  summaryTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '1rem',
    color: 'var(--color-text)'
  },
  summaryGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  summaryItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryLabel: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  },
  summaryValue: {
    fontSize: '0.875rem',
    color: 'var(--color-text)',
    fontWeight: '600'
  },
  summaryActions: {
    display: 'flex',
    gap: '0.5rem'
  },
  supportSection: {
    background: 'rgba(99, 102, 241, 0.1)',
    padding: '1.5rem',
    borderRadius: '0.5rem',
    border: '1px solid rgba(99, 102, 241, 0.2)'
  },
  supportTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: 'var(--color-text)'
  },
  supportDescription: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1rem',
    lineHeight: 1.5
  },
  supportActions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  primaryButton: {
    padding: '0.75rem 1rem',
    background: 'var(--color-accent)',
    border: 'none',
    borderRadius: '0.5rem',
    color: 'white',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s',
    textAlign: 'center'
  },
  secondaryButton: {
    padding: '0.75rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s',
    textAlign: 'center'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '400px',
    textAlign: 'center'
  },
  emptyIcon: {
    fontSize: '4rem',
    marginBottom: '1rem',
    opacity: 0.5
  },
  emptyTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: 'var(--color-text)'
  },
  emptyDescription: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    maxWidth: '400px',
    lineHeight: 1.5
  }
};

export default ExportPanel;