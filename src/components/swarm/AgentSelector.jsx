import React, { useState, useMemo } from 'react';

/**
 * AgentSelector - Interface for selecting and configuring agents for a custom swarm
 * Features drag-and-drop, filtering, and categorization
 */
const AgentSelector = ({ 
  availableAgents = [], 
  selectedAgents = [], 
  leadAgent = null,
  onAgentSelect = () => {},
  onLeadAgentSelect = () => {}
}) => {
  const safeAvailableAgents = Array.isArray(availableAgents) ? availableAgents : [];
  const safeSelectedAgents = Array.isArray(selectedAgents) ? selectedAgents : [];
  const hasInvalidAgentData = !Array.isArray(availableAgents) || !Array.isArray(selectedAgents);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [draggedAgent, setDraggedAgent] = useState(null);

  const { categorizedAgents, categories } = useMemo(() => {
    const categorized = {
      all: safeAvailableAgents,
      wealth: [],
      accounting: [],
      legal: [],
      faith: [],
      specialty: []
    };

    safeAvailableAgents.forEach(agent => {
      if (agent.office?.startsWith('ACC-')) {
        categorized.accounting.push(agent);
      } else if (agent.office?.startsWith('LAW-')) {
        categorized.legal.push(agent);
      } else if (agent.role === 'faith_specialist') {
        categorized.faith.push(agent);
      } else if (['philanthropy_advisor', 'private_banker', 'digital_assets_specialist', 'cross_border_specialist', 'insurance_specialist', 'real_estate_specialist'].includes(agent.id)) {
        categorized.specialty.push(agent);
      } else {
        categorized.wealth.push(agent);
      }
    });

    const categoriesWithCounts = {
      all: { label: 'All Agents', count: safeAvailableAgents.length },
      wealth: { label: 'Wealth & Estate', count: categorized.wealth.length },
      accounting: { label: 'Accounting & CPA/CFA', count: categorized.accounting.length },
      legal: { label: 'Legal & Bar Exam', count: categorized.legal.length },
      faith: { label: 'Faith & Cultural', count: categorized.faith.length },
      specialty: { label: 'Specialized Services', count: categorized.specialty.length }
    };

    return { categorizedAgents: categorized, categories: categoriesWithCounts };
  }, [safeAvailableAgents]);

  // Filter agents based on search and category
  const filteredAgents = useMemo(() => {
    let agents = categorizedAgents[activeCategory] || [];
    
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      agents = agents.filter(agent => 
        agent.name?.toLowerCase().includes(term) ||
        agent.role?.toLowerCase().includes(term)
      );
    }

    return agents;
  }, [categorizedAgents, activeCategory, searchTerm]);

  if (hasInvalidAgentData) {
    console.error('AgentSelector: Invalid prop types - agents must be arrays');
    return <div>Error: Invalid agent data</div>;
  }

  const handleAgentToggle = (agent) => {
    const isSelected = safeSelectedAgents.find(a => a.id === agent.id);
    
    if (isSelected) {
      // Remove agent
      const newSelected = safeSelectedAgents.filter(a => a.id !== agent.id);
      onAgentSelect(newSelected);
      
      // If this was the lead agent, clear it
      if (leadAgent?.id === agent.id) {
        onLeadAgentSelect(null);
      }
    } else {
      // Add agent
      onAgentSelect([...safeSelectedAgents, agent]);
    }
  };

  const handleSetLeadAgent = (agent) => {
    // Ensure the agent is selected first
    if (!safeSelectedAgents.find(a => a.id === agent.id)) {
      onAgentSelect([...safeSelectedAgents, agent]);
    }
    onLeadAgentSelect(agent);
  };

  // Drag and drop handlers
  const handleDragStart = (e, agent) => {
    setDraggedAgent(agent);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'copy';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDrop = (e, zone) => {
    e.preventDefault();
    
    if (draggedAgent) {
      if (zone === 'selected') {
        handleAgentToggle(draggedAgent);
      } else if (zone === 'lead') {
        handleSetLeadAgent(draggedAgent);
      }
    }
    
    setDraggedAgent(null);
  };

  const applyTemplate = (templateId) => {
    const templates = {
      'estate-planning': {
        agents: ['lead_wealth_advisor', 'estate_attorney', 'tax_specialist', 'trust_officer'],
        lead: 'lead_wealth_advisor'
      },
      'tax-advisory': {
        agents: ['tax_specialist', 'trust_officer', 'business_succession_planner', 'portfolio_manager'],
        lead: 'tax_specialist'
      },
      'business-succession': {
        agents: ['business_succession_planner', 'estate_attorney', 'tax_specialist', 'family_wealth_strategist'],
        lead: 'business_succession_planner'
      }
    };

    const template = templates[templateId];
    if (template) {
      const templateAgents = safeAvailableAgents.filter(agent => 
        template.agents.includes(agent.id)
      );
      const templateLead = safeAvailableAgents.find(agent => 
        agent.id === template.lead
      );

      if (templateAgents.length > 0) {
        onAgentSelect(templateAgents);
        if (templateLead) {
          onLeadAgentSelect(templateLead);
        }
      }
    }
  };

  const effectiveLeadAgent = safeSelectedAgents.find(a => a.id === leadAgent?.id) ? leadAgent : null;

  const renderAgentCard = (agent, isSelected = false, isLead = false, showActions = true) => (
    <div
      key={agent.id}
      style={{
        ...styles.agentCard,
        ...(isSelected ? styles.agentCardSelected : {}),
        ...(isLead ? styles.agentCardLead : {})
      }}
      draggable={showActions}
      onDragStart={(e) => handleDragStart(e, agent)}
    >
      <div style={styles.agentIcon} data-color={agent.color}>
        {getAgentIcon(agent)}
      </div>
      <div style={styles.agentInfo}>
        <h4 style={styles.agentName}>{agent.name}</h4>
        <p style={styles.agentRole}>{formatRole(agent.role)}</p>
        <p style={styles.agentOffice}>Office: {agent.office}</p>
      </div>
      {showActions && (
        <div style={styles.agentActions}>
          {isLead ? (
            <span style={styles.leadBadge}>Lead</span>
          ) : isSelected ? (
            <>
              <button
                onClick={() => handleSetLeadAgent(agent)}
                style={styles.leadButton}
                title="Set as lead agent"
              >
                ⭐
              </button>
              <button
                onClick={() => handleAgentToggle(agent)}
                style={styles.removeButton}
                title="Remove from swarm"
              >
                ✕
              </button>
            </>
          ) : (
            <button
              onClick={() => handleAgentToggle(agent)}
              style={styles.addButton}
              title="Add to swarm"
            >
              +
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Select Your AI Advisors</h2>
        <p style={styles.description}>
          Choose from {availableAgents.length} professional AI agents across wealth management, 
          accounting, legal, and specialized advisory services. Drag agents to add them to your swarm.
        </p>
      </div>

      <div style={styles.content}>
        {/* Left Panel - Available Agents */}
        <div style={styles.leftPanel}>
          <div style={styles.searchSection}>
            <input
              type="search"
              role="searchbox"
              placeholder="Search agents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          <div style={styles.categories}>
            {Object.entries(categories).map(([key, category]) => (
              <button
                key={key}
                onClick={() => setActiveCategory(key)}
                style={{
                  ...styles.categoryButton,
                  ...(activeCategory === key ? styles.categoryButtonActive : {})
                }}
              >
                {category.label}
                <span style={styles.categoryCount}>{category.count}</span>
              </button>
            ))}
          </div>

          <div style={styles.agentsList}>
            {filteredAgents.map(agent => renderAgentCard(
              agent,
              safeSelectedAgents.find(a => a.id === agent.id),
              effectiveLeadAgent?.id === agent.id
            ))}
          </div>
        </div>

        {/* Right Panel - Selected Swarm */}
        <div style={styles.rightPanel}>
          <div style={styles.swarmSection}>
            <h3 style={styles.sectionTitle}>Your Swarm ({safeSelectedAgents.length})</h3>
            <div
              style={styles.dropZone}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'selected')}
            >
              {safeSelectedAgents.length > 0 ? (
                <>
                  {safeSelectedAgents.map(agent => renderAgentCard(
                    agent,
                    true,
                    effectiveLeadAgent?.id === agent.id,
                    true
                  ))}
                </>
              ) : (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>👥</div>
                  <p>Drag agents here to build your swarm</p>
                </div>
              )}
            </div>
          </div>

          <div style={styles.leadSection}>
            <h3 style={styles.sectionTitle}>Lead Agent</h3>
            <div
              style={styles.leadDropZone}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'lead')}
            >
              {effectiveLeadAgent ? (
                <div key={effectiveLeadAgent.id} style={{
                  ...styles.agentCard,
                  ...styles.agentCardSelected,
                  ...styles.agentCardLead
                }}>
                  <div style={styles.agentIcon} data-color={effectiveLeadAgent.color}>
                    {getAgentIcon(effectiveLeadAgent)}
                  </div>
                  <div style={styles.agentInfo}>
                    <h4 style={styles.agentName}>{effectiveLeadAgent.name}</h4>
                    <p style={styles.agentRole}>{formatRole(effectiveLeadAgent.role)}</p>
                    <p style={styles.agentOffice}>Office: {effectiveLeadAgent.office}</p>
                  </div>
                  <div style={styles.agentActions}>
                    <span style={styles.leadBadge}>Lead</span>
                    <button
                      onClick={() => onLeadAgentSelect(null)}
                      style={styles.removeButton}
                      title="Remove as lead agent"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>⭐</div>
                  <p>Drag an agent here to set as lead orchestrator</p>
                </div>
              )}
            </div>
          </div>

          {/* Professional Templates */}
          <div style={styles.templatesSection}>
            <h3 style={styles.sectionTitle}>Quick Templates</h3>
            <div style={styles.templates}>
              <button 
                style={styles.templateButton}
                onClick={() => applyTemplate('estate-planning')}
              >
                Estate Planning Essentials
              </button>
              <button 
                style={styles.templateButton}
                onClick={() => applyTemplate('tax-advisory')}
              >
                Tax Advisory Suite
              </button>
              <button 
                style={styles.templateButton}
                onClick={() => applyTemplate('business-succession')}
              >
                Business Succession
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

};

// Helper functions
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
    'insurance_specialist': '🛡️'
  };
  return icons[agent.id] || '👤';
};

const formatRole = (role) => {
  const roleLabels = {
    'orchestrator': 'Lead Orchestrator',
    'specialist': 'Specialist',
    'faith_specialist': 'Faith & Cultural Specialist',
    'accounting_orchestrator': 'Accounting Lead',
    'cpa_specialist': 'CPA Specialist',
    'cfa_specialist': 'CFA Specialist',
    'bar_specialist': 'Legal Specialist'
  };
  return roleLabels[role] || role;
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
    gap: '2rem',
    minHeight: '600px',
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden'
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    minWidth: 0,
    overflow: 'hidden'
  },
  searchSection: {
    marginBottom: '1rem'
  },
  searchInput: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    fontSize: '0.875rem'
  },
  categories: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    marginBottom: '1rem'
  },
  categoryButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '1rem',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  categoryButtonActive: {
    background: 'var(--color-accent)',
    color: 'white',
    borderColor: 'var(--color-accent)'
  },
  categoryCount: {
    background: 'rgba(255, 255, 255, 0.2)',
    borderRadius: '0.75rem',
    padding: '0.125rem 0.5rem',
    fontSize: '0.625rem'
  },
  agentsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
    gap: '1rem',
    maxHeight: '500px',
    overflowY: 'auto',
    padding: '0.5rem'
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem'
  },
  swarmSection: {
    flex: 1
  },
  leadSection: {
    minHeight: '120px'
  },
  templatesSection: {
    marginTop: 'auto'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
    color: 'var(--color-text)'
  },
  dropZone: {
    border: '2px dashed var(--color-border)',
    borderRadius: '0.5rem',
    padding: '1rem',
    minHeight: '200px',
    background: 'var(--color-bg)',
    transition: 'all 0.2s'
  },
  leadDropZone: {
    border: '2px dashed var(--color-accent)',
    borderRadius: '0.5rem',
    padding: '1rem',
    minHeight: '100px',
    background: 'rgba(99, 102, 241, 0.05)',
    transition: 'all 0.2s'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    textAlign: 'center',
    color: 'var(--color-text-muted)'
  },
  emptyIcon: {
    fontSize: '2rem',
    marginBottom: '0.5rem'
  },
  agentCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    cursor: 'grab',
    transition: 'all 0.2s',
    ':hover': {
      transform: 'translateY(-2px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
    }
  },
  agentCardSelected: {
    borderColor: 'var(--color-accent)',
    background: 'rgba(99, 102, 241, 0.1)'
  },
  agentCardLead: {
    borderColor: '#fbbf24',
    background: 'rgba(251, 191, 36, 0.1)'
  },
  agentIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'var(--color-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    flexShrink: 0
  },
  agentInfo: {
    flex: 1,
    minWidth: 0
  },
  agentName: {
    fontSize: '0.875rem',
    fontWeight: '600',
    margin: 0,
    marginBottom: '0.25rem',
    color: 'var(--color-text)'
  },
  agentRole: {
    fontSize: '0.75rem',
    margin: 0,
    marginBottom: '0.125rem',
    color: 'var(--color-text-muted)'
  },
  agentOffice: {
    fontSize: '0.625rem',
    margin: 0,
    color: 'var(--color-text-muted)',
    opacity: 0.7
  },
  agentActions: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center'
  },
  addButton: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: 'var(--color-accent)',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  removeButton: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  leadButton: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: '#fbbf24',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  leadBadge: {
    padding: '0.25rem 0.5rem',
    background: '#fbbf24',
    color: 'white',
    borderRadius: '0.25rem',
    fontSize: '0.625rem',
    fontWeight: '600'
  },
  templates: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  templateButton: {
    padding: '0.5rem 0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.25rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    textAlign: 'left',
    transition: 'all 0.2s'
  }
};

export default AgentSelector;