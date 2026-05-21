import React, { useState } from 'react';

/**
 * AgentOffice - Agent card component for the swarm visualization
 *
 * Redesigned with larger cards and more information
 */
const AgentOffice = ({
  agent,
  onClick,
  isSelected = false,
  isFocused = false,
  otherAgentFocused = false,
  isRecommended = false, // Highlight agents recommended by interview insights
  size = 'normal', // 'compact' | 'normal' | 'large'
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const { id, name, role, color, status = 'available' } = agent;

  // Size configurations
  const sizeConfig = {
    compact: { width: 70, height: 70, fontSize: 8, showDescription: false },
    normal: { width: 160, height: 140, fontSize: 9, showDescription: true },
    large: { width: 200, height: 180, fontSize: 10, showDescription: true },
    list: { width: '100%', height: 'auto', fontSize: 10, showDescription: true },
  };

  const config = sizeConfig[size];

  // Get agent description
  const description = getAgentDescription(id);

  // Status colors
  const statusColors = {
    available: '#22c55e',
    active: '#eab308',
    busy: '#ef4444',
    offline: '#6b7280'
  };

  const statusLabels = {
    available: 'Available',
    active: 'In Session',
    busy: 'Busy',
    offline: 'Offline'
  };

  const isOrchestrator = role === 'orchestrator';

  // Build dynamic class names for CSS targeting
  const classNames = [
    'swarm-agent-card',
    isFocused ? 'focused' : '',
    otherAgentFocused ? 'dimmed' : '',
    isRecommended ? 'recommended' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      onClick={() => onClick(agent)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        width: config.width,
        position: 'relative',
        cursor: otherAgentFocused ? 'default' : 'pointer',
        transition: 'all 0.3s ease',
        transform: isFocused
          ? 'scale(1.1)'
          : otherAgentFocused
            ? 'scale(0.95)'
            : isHovered
              ? 'translateY(-4px)'
              : 'translateY(0)',
        zIndex: isFocused ? 100 : isHovered || isSelected ? 10 : 1,
        opacity: otherAgentFocused ? 0.4 : 1,
        filter: otherAgentFocused ? 'grayscale(50%)' : 'none',
        pointerEvents: otherAgentFocused ? 'none' : 'auto',
      }}
    >
      {/* Recommended badge - shown when agent is recommended by interview insights */}
      {isRecommended && (
        <div style={{
          position: 'absolute',
          top: -8,
          right: -8,
          padding: '3px 6px',
          background: 'linear-gradient(135deg, #22c55e, #16a34a)',
          color: '#fff',
          fontSize: 6,
          fontFamily: '"Press Start 2P", monospace',
          borderRadius: 4,
          zIndex: 10,
          border: '2px solid #15803d',
          boxShadow: '0 2px 8px rgba(34,197,94,0.5)',
        }}>
          RECOMMENDED
        </div>
      )}

      {/* Card background */}
      <div style={{
        background: isFocused
          ? `linear-gradient(135deg, ${color}40, ${color}20)`
          : isSelected
            ? `linear-gradient(135deg, ${color}30, ${color}10)`
            : isRecommended
              ? 'rgba(34,197,94,0.1)'
              : isHovered
                ? 'var(--color-surface-strong)'
                : 'var(--color-surface)',
        border: isFocused
          ? `3px solid ${color}`
          : isSelected
            ? `2px solid ${color}`
            : isRecommended
              ? '2px solid rgba(34,197,94,0.5)'
              : isHovered
                ? '2px solid var(--color-border)'
                : '2px solid var(--color-border)',
        borderRadius: 8,
        padding: size === 'compact' ? 8 : 16,
        height: config.height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        boxShadow: isFocused
          ? `0 0 30px ${color}60`
          : isSelected
            ? `0 0 20px ${color}40`
            : isRecommended
              ? '0 0 20px rgba(34,197,94,0.3)'
              : isHovered
                ? '0 8px 16px rgba(0,0,0,0.3)'
                : '0 4px 8px rgba(0,0,0,0.2)',
      }}>
        {/* Orchestrator crown */}
        {isOrchestrator && (
          <div style={{
            position: 'absolute',
            top: 8,
            right: 8,
            fontSize: size === 'compact' ? 12 : 16,
          }}>
            👑
          </div>
        )}

        {/* Status indicator */}
        <div style={{
          position: 'absolute',
          top: 8,
          left: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
        }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: statusColors[status] || statusColors.offline,
            boxShadow: status === 'active' ? `0 0 8px ${statusColors.active}` : 'none',
            animation: status === 'active' ? 'pulse 1.5s infinite' : 'none',
          }} />
          {size !== 'compact' && (
            <span style={{
              fontSize: 7,
              color: 'var(--color-text-muted)',
              fontFamily: '"Press Start 2P", monospace',
            }}>
              {statusLabels[status]}
            </span>
          )}
        </div>

        {/* Agent avatar */}
        <div style={{
          marginTop: size === 'compact' ? 8 : 16,
          marginBottom: size === 'compact' ? 4 : 12,
        }}>
          {/* Head */}
          <div style={{
            width: size === 'compact' ? 20 : 28,
            height: size === 'compact' ? 20 : 28,
            background: '#FFD5B5',
            borderRadius: '50%',
            margin: '0 auto 3px',
            position: 'relative',
            border: '2px solid rgba(0,0,0,0.1)',
          }}>
            {/* Eyes */}
            <div style={{
              position: 'absolute',
              top: '35%',
              left: '22%',
              width: size === 'compact' ? 3 : 4,
              height: size === 'compact' ? 3 : 4,
              background: '#333',
              borderRadius: '50%',
            }} />
            <div style={{
              position: 'absolute',
              top: '35%',
              right: '22%',
              width: size === 'compact' ? 3 : 4,
              height: size === 'compact' ? 3 : 4,
              background: '#333',
              borderRadius: '50%',
            }} />
            {/* Smile */}
            <div style={{
              position: 'absolute',
              bottom: '25%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: size === 'compact' ? 6 : 8,
              height: size === 'compact' ? 3 : 4,
              borderBottom: '2px solid #333',
              borderRadius: '0 0 4px 4px',
            }} />
          </div>
          {/* Body */}
          <div style={{
            width: size === 'compact' ? 24 : 36,
            height: size === 'compact' ? 20 : 28,
            background: color,
            borderRadius: '6px 6px 0 0',
            margin: '0 auto',
            border: '2px solid rgba(0,0,0,0.1)',
          }} />
        </div>

        {/* Name */}
        <div style={{
          fontSize: config.fontSize,
          color: 'var(--color-text)',
          fontFamily: '"Press Start 2P", monospace',
          textAlign: 'center',
          lineHeight: 1.3,
          marginBottom: config.showDescription ? 8 : 0,
        }}>
          {size === 'compact' ? getShortName(name) : name}
        </div>

        {/* Description */}
        {config.showDescription && description && (
          <div style={{
            fontSize: 8,
            color: 'var(--color-text-muted)',
            fontFamily: '"Press Start 2P", monospace',
            textAlign: 'center',
            lineHeight: 1.4,
            flex: 1,
          }}>
            {description}
          </div>
        )}

        {/* Consult button */}
        {size !== 'compact' && (
          <button
            style={{
              marginTop: 'auto',
              padding: '6px 12px',
              background: isHovered || isSelected
                ? `linear-gradient(180deg, ${color}, ${color}cc)`
                : 'var(--color-surface)',
              border: `2px solid ${isHovered || isSelected ? color : 'var(--color-border)'}`,
              borderRadius: 4,
              color: isHovered || isSelected ? '#fff' : 'var(--color-text)',
              fontSize: 8,
              fontFamily: '"Press Start 2P", monospace',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            CONSULT
          </button>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

/**
 * Get shortened name for compact display
 */
function getShortName(fullName) {
  const nameMap = {
    'Lead Wealth Advisor': 'LEAD',
    'Estate Planning Attorney': 'ESTATE',
    'Tax Specialist': 'TAX',
    'Trust Officer': 'TRUST',
    'Wealth Manager': 'WEALTH',
    'Portfolio Manager': 'PORTFOLIO',
    'Family Wealth Strategist': 'FAMILY',
    'Business Succession Planner': 'BUSINESS',
    'Philanthropy Advisor': 'CHARITY',
    'Private Banker': 'BANKING',
    'Islamic Finance Scholar': 'ISLAMIC',
    'Digital Assets Specialist': 'DIGITAL',
    'Insurance Specialist': 'INSURANCE',
    'Real Estate Specialist': 'PROPERTY',
    'Cross-Border Specialist': 'GLOBAL',
    'Jewish Law Scholar': 'JEWISH',
    'Hindu Law Advisor': 'HINDU',
    'Christian Stewardship Advisor': 'CHRISTIAN',
    'Chinese Tradition Advisor': 'CHINESE',
    'Japanese Law Advisor': 'JAPANESE',
    'African Customary Advisor': 'AFRICAN',
    'Indigenous Law Advisor': 'INDIGENOUS',
    'Secular Law Advisor': 'SECULAR',
  };

  return nameMap[fullName] || fullName.split(' ')[0].toUpperCase();
}

/**
 * Get brief description for agent role
 */
function getAgentDescription(agentId) {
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
}

export default AgentOffice;
