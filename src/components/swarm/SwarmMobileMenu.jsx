import React, { useState, useEffect, useRef } from 'react';

/**
 * SwarmMobileMenu - Slide-out menu for mobile
 *
 * Features:
 * - Full-height slide from right
 * - Agent list view (not grid)
 * - Filter by category
 * - Navigation to flow steps
 * - Touch-friendly 44px tap targets
 */
const SwarmMobileMenu = ({
  agents = [],
  onClose,
  onAgentSelect,
  recommendedSpecialists = [],
  currentStep,
  onStepChange,
}) => {
  const [filter, setFilter] = useState('all'); // 'all' | 'core' | 'specialty' | 'faith'
  const menuRef = useRef(null);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Close on overlay click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Agent category definitions
  const AGENT_CATEGORIES = {
    core: [
      'lead_wealth_advisor', 'estate_attorney', 'tax_specialist', 'trust_officer',
      'wealth_manager', 'portfolio_manager', 'family_wealth_strategist', 'business_succession_planner'
    ],
    specialty: [
      'philanthropy_advisor', 'private_banker', 'digital_assets_specialist',
      'cross_border_specialist', 'insurance_specialist', 'real_estate_specialist'
    ],
    faith: [
      'secular_advisor', 'christian_advisor', 'islamic_scholar', 'jewish_scholar',
      'hindu_advisor', 'chinese_advisor', 'japanese_advisor', 'african_customary_advisor', 'indigenous_advisor'
    ]
  };

  // Filter agents
  const filteredAgents = filter === 'all'
    ? agents
    : agents.filter(a => AGENT_CATEGORIES[filter]?.includes(a.id));

  // Get agent emoji based on role
  const getAgentEmoji = (agentId) => {
    const emojiMap = {
      lead_wealth_advisor: '👑',
      estate_attorney: '📜',
      tax_specialist: '💰',
      trust_officer: '🏦',
      wealth_manager: '💎',
      portfolio_manager: '📊',
      family_wealth_strategist: '👨‍👩‍👧‍👦',
      business_succession_planner: '🏢',
      philanthropy_advisor: '🤝',
      private_banker: '🏛️',
      digital_assets_specialist: '🔗',
      cross_border_specialist: '🌍',
      insurance_specialist: '🛡️',
      real_estate_specialist: '🏠',
      secular_advisor: '⚖️',
      christian_advisor: '✝️',
      islamic_scholar: '☪️',
      jewish_scholar: '✡️',
      hindu_advisor: '🕉️',
      chinese_advisor: '🐉',
      japanese_advisor: '⛩️',
      african_customary_advisor: '🌍',
      indigenous_advisor: '🪶',
    };
    return emojiMap[agentId] || '👤';
  };

  // Get agent description
  const getAgentDescription = (agentId) => {
    const descriptions = {
      lead_wealth_advisor: 'Coordinates your consultation',
      estate_attorney: 'Wills, trusts, probate',
      tax_specialist: 'Tax optimization strategies',
      trust_officer: 'Trust administration',
      wealth_manager: 'Wealth preservation',
      portfolio_manager: 'Investment allocation',
      family_wealth_strategist: 'Multi-gen transfer',
      business_succession_planner: 'Business transitions',
      philanthropy_advisor: 'Charitable giving',
      private_banker: 'Banking solutions',
      digital_assets_specialist: 'Crypto & NFT planning',
      cross_border_specialist: 'International estates',
      insurance_specialist: 'Life insurance & ILITs',
      real_estate_specialist: 'Property succession',
      secular_advisor: 'Civil law inheritance',
      christian_advisor: 'Biblical stewardship',
      islamic_scholar: 'Sharia-compliant planning',
      jewish_scholar: 'Halacha inheritance',
      hindu_advisor: 'Hindu succession law',
      chinese_advisor: 'Chinese traditions',
      japanese_advisor: 'Japanese civil code',
      african_customary_advisor: 'Ubuntu & customary law',
      indigenous_advisor: 'Tribal customs',
    };
    return descriptions[agentId] || '';
  };

  return (
    <div style={styles.overlay} onClick={handleOverlayClick}>
      <div ref={menuRef} style={styles.menu}>
        {/* Header */}
        <div style={styles.header}>
          <button onClick={onClose} style={styles.backButton}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back</span>
          </button>
        </div>

        {/* Navigation Steps */}
        <div style={styles.navSection}>
          <div style={styles.sectionTitle}>NAVIGATION</div>
          <div style={styles.navButtons}>
            {[
              { id: 'interview', label: 'Interview', icon: '1' },
              { id: 'consultation', label: 'Consultation', icon: '2' },
              { id: 'build', label: 'Build', icon: '3' },
            ].map(step => (
              <button
                key={step.id}
                onClick={() => onStepChange?.(step.id)}
                style={{
                  ...styles.navButton,
                  ...(currentStep === step.id ? styles.navButtonActive : {}),
                }}
              >
                <span style={styles.navIcon}>{step.icon}</span>
                <span>{step.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter */}
        <div style={styles.filterSection}>
          <div style={styles.sectionTitle}>BROWSE ADVISORS</div>
          <div style={styles.filterButtons}>
            {[
              { id: 'all', label: 'All' },
              { id: 'core', label: 'Core' },
              { id: 'specialty', label: 'Specialty' },
              { id: 'faith', label: 'Faith' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                style={{
                  ...styles.filterButton,
                  ...(filter === f.id ? styles.filterButtonActive : {}),
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Agent List */}
        <div style={styles.agentList}>
          {filteredAgents.map(agent => {
            const isRecommended = recommendedSpecialists.includes(agent.id);
            return (
              <div
                key={agent.id}
                onClick={() => onAgentSelect?.(agent)}
                style={{
                  ...styles.agentItem,
                  ...(isRecommended ? styles.agentItemRecommended : {}),
                }}
              >
                <div style={{ ...styles.agentAvatar, background: agent.color }}>
                  {getAgentEmoji(agent.id)}
                </div>
                <div style={styles.agentInfo}>
                  <div style={styles.agentName}>
                    {agent.name}
                    {isRecommended && (
                      <span style={styles.recommendedBadge}>REC</span>
                    )}
                  </div>
                  <div style={styles.agentDescription}>
                    {getAgentDescription(agent.id)}
                  </div>
                </div>
                <button style={styles.chatButton}>CHAT</button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <div style={styles.agentCount}>
            {filteredAgents.length} advisor{filteredAgents.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.7)',
    zIndex: 1000,
    backdropFilter: 'blur(4px)',
  },
  menu: {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    width: '85%',
    maxWidth: 360,
    background: 'var(--color-bg)',
    display: 'flex',
    flexDirection: 'column',
    animation: 'slideInRight 0.3s ease',
  },
  header: {
    padding: '16px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  backButton: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'none',
    border: 'none',
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
    cursor: 'pointer',
    padding: '8px 0',
  },
  navSection: {
    padding: '16px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  sectionTitle: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 8,
    color: 'var(--color-text-subtle)',
    marginBottom: 12,
    letterSpacing: 1,
  },
  navButtons: {
    display: 'flex',
    gap: 8,
  },
  navButton: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: '12px 8px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    color: 'var(--color-text-muted)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 8,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  navButtonActive: {
    background: 'rgba(79,70,229,0.3)',
    borderColor: '#4F46E5',
    color: 'var(--color-text)',
  },
  navIcon: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  filterSection: {
    padding: '16px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  filterButtons: {
    display: 'flex',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    padding: '10px 8px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 6,
    color: 'var(--color-text-muted)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 7,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  filterButtonActive: {
    background: 'rgba(79,70,229,0.3)',
    borderColor: '#4F46E5',
    color: 'var(--color-text)',
  },
  agentList: {
    flex: 1,
    overflow: 'auto',
    padding: '8px 16px',
    WebkitOverflowScrolling: 'touch',
  },
  agentItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 10,
    marginBottom: 8,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  agentItemRecommended: {
    background: 'rgba(34,197,94,0.1)',
    borderColor: 'rgba(34,197,94,0.3)',
  },
  agentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 22,
    flexShrink: 0,
  },
  agentInfo: {
    flex: 1,
    minWidth: 0,
  },
  agentName: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 9,
    color: 'var(--color-text)',
    marginBottom: 4,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  recommendedBadge: {
    background: '#22c55e',
    color: '#fff',
    fontSize: 6,
    padding: '2px 4px',
    borderRadius: 3,
  },
  agentDescription: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 7,
    color: 'var(--color-text-muted)',
    lineHeight: 1.4,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  chatButton: {
    padding: '10px 14px',
    background: 'rgba(79,70,229,0.3)',
    border: '1px solid #4F46E5',
    borderRadius: 6,
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 7,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  },
  footer: {
    padding: '12px 16px',
    borderTop: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  agentCount: {
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 8,
    color: 'var(--color-text-subtle)',
    textAlign: 'center',
  },
};

// Add keyframe animation
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes slideInRight {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }
`;
if (typeof document !== 'undefined' && !document.querySelector('[data-swarm-menu-styles]')) {
  styleSheet.setAttribute('data-swarm-menu-styles', 'true');
  document.head.appendChild(styleSheet);
}

export default SwarmMobileMenu;
