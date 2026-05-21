import React, { useState, useMemo } from 'react';

/**
 * SwarmDesigner - Visual layout designer for custom swarms
 * Allows users to arrange agents and customize the appearance
 */
const SwarmDesigner = ({ 
  layout = {}, 
  selectedAgents = [], 
  onLayoutUpdate 
}) => {
  const [previewMode, setPreviewMode] = useState(false);

  const layoutOptions = {
    type: [
      { value: 'grid', label: 'Grid Layout', description: 'Classic office grid arrangement' },
      { value: 'circle', label: 'Circle Layout', description: 'Agents arranged in a circle' },
      { value: 'hierarchy', label: 'Hierarchy Layout', description: 'Tree structure with lead at top' },
      { value: 'compact', label: 'Compact Layout', description: 'Space-efficient arrangement' }
    ],
    theme: [
      { value: 'professional', label: 'Professional', description: 'Clean, business-focused design' },
      { value: 'modern', label: 'Modern', description: 'Contemporary with glassmorphism' },
      { value: 'minimal', label: 'Minimal', description: 'Simple, distraction-free interface' },
      { value: 'classic', label: 'Classic', description: 'Traditional office appearance' }
    ],
    columns: [
      { value: 2, label: '2 Columns' },
      { value: 3, label: '3 Columns' },
      { value: 4, label: '4 Columns' },
      { value: 5, label: '5 Columns' }
    ]
  };

  const updateLayout = (updates) => {
    const newLayout = { ...layout, ...updates };
    onLayoutUpdate(newLayout);
  };

  // Generate preview positions for agents
  const agentPositions = useMemo(() => {
    const positions = [];
    const columns = layout.columns || 4;
    const layoutType = layout.type || 'grid';
    
    selectedAgents.forEach((agent, index) => {
      let position = {};
      
      switch (layoutType) {
        case 'grid':
          position = {
            row: Math.floor(index / columns),
            col: index % columns,
            x: (index % columns) * 120 + 20,
            y: Math.floor(index / columns) * 120 + 20
          };
          break;
        
        case 'circle': {
          const angle = (index / selectedAgents.length) * 2 * Math.PI;
          const radius = Math.min(200, 50 + selectedAgents.length * 10);
          position = {
            x: Math.cos(angle) * radius + 250,
            y: Math.sin(angle) * radius + 200,
            angle
          };
          break;
        }
        
        case 'hierarchy': {
          const level = index === 0 ? 0 : Math.floor((index - 1) / 3) + 1;
          const posInLevel = index === 0 ? 0 : (index - 1) % 3;
          position = {
            level,
            x: posInLevel * 150 + 100,
            y: level * 120 + 50,
            isLead: index === 0
          };
          break;
        }
        
        case 'compact': {
          const compactCols = Math.min(columns, Math.ceil(Math.sqrt(selectedAgents.length)));
          position = {
            row: Math.floor(index / compactCols),
            col: index % compactCols,
            x: (index % compactCols) * 100 + 20,
            y: Math.floor(index / compactCols) * 100 + 20
          };
          break;
        }
      }
      
      positions.push({ ...agent, position });
    });
    
    return positions;
  }, [selectedAgents, layout]);

  const renderLayoutPreview = () => {
    const containerWidth = 500;
    const containerHeight = 400;
    
    return (
      <div style={{
        ...styles.preview,
        ...(layout.theme === 'modern' ? styles.previewModern : {}),
        ...(layout.theme === 'minimal' ? styles.previewMinimal : {}),
        ...(layout.theme === 'classic' ? styles.previewClassic : {})
      }}>
        <div style={styles.previewContainer}>
          {agentPositions.map((agent, index) => (
            <div
              key={agent.id}
              style={{
                ...styles.previewAgent,
                left: `${(agent.position.x / containerWidth) * 100}%`,
                top: `${(agent.position.y / containerHeight) * 100}%`,
                ...(agent.position.isLead ? styles.previewAgentLead : {})
              }}
              title={agent.name}
            >
              <div style={styles.previewAgentIcon}>
                {getAgentIcon(agent)}
              </div>
              {previewMode && (
                <div style={styles.previewAgentLabel}>
                  {agent.name.split(' ').slice(0, 2).join(' ')}
                </div>
              )}
            </div>
          ))}
          
          {selectedAgents.length === 0 && (
            <div style={styles.previewEmpty}>
              <div style={styles.previewEmptyIcon}>👥</div>
              <p>Select agents to see layout preview</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderLayoutOption = (optionType, options) => (
    <div style={styles.optionGroup}>
      <label style={styles.optionLabel}>
        {optionType.charAt(0).toUpperCase() + optionType.slice(1)}
      </label>
      <div style={styles.optionGrid}>
        {options.map(option => (
          <div
            key={option.value}
            style={{
              ...styles.optionCard,
              ...(layout[optionType] === option.value ? styles.optionCardActive : {})
            }}
            onClick={() => updateLayout({ [optionType]: option.value })}
          >
            <div style={styles.optionTitle}>{option.label}</div>
            {option.description && (
              <div style={styles.optionDescription}>{option.description}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Design Your Swarm Layout</h2>
        <p style={styles.description}>
          Customize how your AI advisors will be presented to clients. Choose a layout style 
          that matches your firm's aesthetic and professional needs.
        </p>
      </div>

      <div style={styles.content}>
        {/* Layout Options */}
        <div style={styles.optionsPanel}>
          {renderLayoutOption('type', layoutOptions.type)}
          {renderLayoutOption('theme', layoutOptions.theme)}
          
          {(layout.type === 'grid' || layout.type === 'compact') && (
            renderLayoutOption('columns', layoutOptions.columns)
          )}
          
          {/* Animation & Interaction Settings */}
          <div style={styles.optionGroup}>
            <label style={styles.optionLabel}>Interaction Settings</label>
            <div style={styles.checkboxGroup}>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={layout.showAnimation !== false}
                  onChange={(e) => updateLayout({ showAnimation: e.target.checked })}
                />
                Enable hover animations
              </label>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={layout.showAgentBios !== false}
                  onChange={(e) => updateLayout({ showAgentBios: e.target.checked })}
                />
                Show agent bio on hover
              </label>
              <label style={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={layout.compactMode === true}
                  onChange={(e) => updateLayout({ compactMode: e.target.checked })}
                />
                Compact mode (for mobile)
              </label>
            </div>
          </div>

          {/* Preview Controls */}
          <div style={styles.previewControls}>
            <button
              onClick={() => setPreviewMode(!previewMode)}
              style={{
                ...styles.previewButton,
                ...(previewMode ? styles.previewButtonActive : {})
              }}
            >
              {previewMode ? 'Hide Labels' : 'Show Labels'}
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div style={styles.previewPanel}>
          <div style={styles.previewHeader}>
            <h3 style={styles.previewTitle}>Live Preview</h3>
            <div style={styles.previewInfo}>
              {selectedAgents.length} agents • {layout.type || 'grid'} layout
            </div>
          </div>
          
          {renderLayoutPreview()}
          
          <div style={styles.previewFooter}>
            <div style={styles.previewStats}>
              <div style={styles.statItem}>
                <span style={styles.statLabel}>Layout:</span>
                <span style={styles.statValue}>
                  {layoutOptions.type.find(t => t.value === layout.type)?.label || 'Grid'}
                </span>
              </div>
              <div style={styles.statItem}>
                <span style={styles.statLabel}>Theme:</span>
                <span style={styles.statValue}>
                  {layoutOptions.theme.find(t => t.value === layout.theme)?.label || 'Professional'}
                </span>
              </div>
              {layout.columns && (
                <div style={styles.statItem}>
                  <span style={styles.statLabel}>Columns:</span>
                  <span style={styles.statValue}>{layout.columns}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Layout Templates */}
      <div style={styles.templatesSection}>
        <h3 style={styles.sectionTitle}>Quick Layouts</h3>
        <div style={styles.templates}>
          <button
            style={styles.templateButton}
            onClick={() => updateLayout({
              type: 'hierarchy',
              theme: 'professional',
              columns: 3,
              showAnimation: true,
              showAgentBios: true
            })}
          >
            <div style={styles.templateIcon}>🏢</div>
            <div>
              <div style={styles.templateName}>Corporate</div>
              <div style={styles.templateDesc}>Professional hierarchy</div>
            </div>
          </button>
          
          <button
            style={styles.templateButton}
            onClick={() => updateLayout({
              type: 'circle',
              theme: 'modern',
              showAnimation: true,
              showAgentBios: true
            })}
          >
            <div style={styles.templateIcon}>🎯</div>
            <div>
              <div style={styles.templateName}>Collaborative</div>
              <div style={styles.templateDesc}>Circular team layout</div>
            </div>
          </button>
          
          <button
            style={styles.templateButton}
            onClick={() => updateLayout({
              type: 'compact',
              theme: 'minimal',
              columns: 3,
              compactMode: true,
              showAnimation: false
            })}
          >
            <div style={styles.templateIcon}>📱</div>
            <div>
              <div style={styles.templateName}>Mobile-First</div>
              <div style={styles.templateDesc}>Optimized for small screens</div>
            </div>
          </button>
          
          <button
            style={styles.templateButton}
            onClick={() => updateLayout({
              type: 'grid',
              theme: 'classic',
              columns: 4,
              showAnimation: true,
              showAgentBios: true
            })}
          >
            <div style={styles.templateIcon}>🏛️</div>
            <div>
              <div style={styles.templateName}>Traditional</div>
              <div style={styles.templateDesc}>Classic law firm style</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

// Helper function to get agent icons
const getAgentIcon = (agent) => {
  const icons = {
    'lead_wealth_advisor': '👑',
    'estate_attorney': '⚖️',
    'tax_specialist': '📊',
    'trust_officer': '🏛️',
    'wealth_manager': '💼',
    'portfolio_manager': '📈',
    'islamic_scholar': '☪️',
    'jewish_scholar': '✡️',
    'christian_advisor': '✝️',
    'hindu_advisor': '🕉️',
    'digital_assets_specialist': '₿',
    'real_estate_specialist': '🏠',
    'insurance_specialist': '🛡️',
    'lead_accounting_advisor': '🧮',
    'contracts_specialist': '📋'
  };
  return icons[agent.id] || '👤';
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
    gridTemplateColumns: '1fr 1fr',
    gap: '2rem',
    marginBottom: '2rem'
  },
  optionsPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem'
  },
  previewPanel: {
    display: 'flex',
    flexDirection: 'column'
  },
  optionGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  optionLabel: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  optionGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '0.75rem'
  },
  optionCard: {
    padding: '1rem',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'center'
  },
  optionCardActive: {
    borderColor: 'var(--color-accent)',
    background: 'rgba(99, 102, 241, 0.1)'
  },
  optionTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    marginBottom: '0.25rem',
    color: 'var(--color-text)'
  },
  optionDescription: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)',
    lineHeight: 1.3
  },
  checkboxGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.875rem',
    color: 'var(--color-text)',
    cursor: 'pointer'
  },
  previewControls: {
    display: 'flex',
    gap: '0.5rem'
  },
  previewButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  previewButtonActive: {
    background: 'var(--color-accent)',
    color: 'white',
    borderColor: 'var(--color-accent)'
  },
  previewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  previewTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  previewInfo: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  preview: {
    position: 'relative',
    width: '100%',
    height: '300px',
    background: 'var(--color-bg)',
    border: '2px solid var(--color-border)',
    borderRadius: '0.5rem',
    overflow: 'hidden'
  },
  previewModern: {
    background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
    backdropFilter: 'blur(10px)'
  },
  previewMinimal: {
    background: 'white',
    border: '1px solid #e5e5e5'
  },
  previewClassic: {
    background: '#f8f9fa',
    border: '2px solid #d1d5db'
  },
  previewContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
    padding: '1rem'
  },
  previewAgent: {
    position: 'absolute',
    width: '48px',
    height: '48px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    transform: 'translate(-50%, -50%)',
    transition: 'all 0.3s ease'
  },
  previewAgentLead: {
    transform: 'translate(-50%, -50%) scale(1.2)',
    zIndex: 10
  },
  previewAgentIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
  },
  previewAgentLabel: {
    marginTop: '0.25rem',
    fontSize: '0.625rem',
    color: 'var(--color-text)',
    textAlign: 'center',
    background: 'var(--color-surface)',
    padding: '0.125rem 0.25rem',
    borderRadius: '0.25rem',
    whiteSpace: 'nowrap',
    border: '1px solid var(--color-border)'
  },
  previewEmpty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--color-text-muted)'
  },
  previewEmptyIcon: {
    fontSize: '3rem',
    marginBottom: '0.5rem',
    opacity: 0.5
  },
  previewFooter: {
    marginTop: '1rem',
    paddingTop: '1rem',
    borderTop: '1px solid var(--color-border)'
  },
  previewStats: {
    display: 'flex',
    gap: '1.5rem'
  },
  statItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  statLabel: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  },
  statValue: {
    fontSize: '0.75rem',
    color: 'var(--color-text)',
    fontWeight: '600'
  },
  templatesSection: {
    borderTop: '1px solid var(--color-border)',
    paddingTop: '2rem'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '1rem',
    color: 'var(--color-text)'
  },
  templates: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem'
  },
  templateButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left'
  },
  templateIcon: {
    fontSize: '1.5rem',
    flexShrink: 0
  },
  templateName: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  templateDesc: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  }
};

export default SwarmDesigner;