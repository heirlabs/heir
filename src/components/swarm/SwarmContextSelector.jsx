import React, { useState } from 'react';

/**
 * Legal frameworks available for selection
 */
const LEGAL_FRAMEWORKS = [
  { id: 'common-law', name: 'Common Law', description: 'US, UK, Australia, Canada', icon: '⚖️' },
  { id: 'civil-law', name: 'Civil Law', description: 'Europe, Latin America', icon: '📜' },
  { id: 'islamic', name: 'Islamic (Sharia)', description: 'Faraid inheritance', icon: '☪️' },
  { id: 'jewish', name: 'Jewish (Halacha)', description: 'Biblical succession', icon: '✡️' },
  { id: 'hindu', name: 'Hindu', description: 'Mitakshara/Dayabhaga', icon: '🕉️' },
  { id: 'christian', name: 'Christian', description: 'Stewardship principles', icon: '✝️' },
  { id: 'chinese', name: 'Chinese Traditional', description: 'Filial piety customs', icon: '🏮' },
  { id: 'japanese', name: 'Japanese', description: 'Koseki system', icon: '🎌' },
  { id: 'african-customary', name: 'African Customary', description: 'Ubuntu traditions', icon: '🌍' },
  { id: 'indigenous', name: 'Indigenous', description: 'Tribal customs', icon: '🪶' },
  { id: 'secular', name: 'Secular/Modern', description: 'Civil law only', icon: '📋' },
];

/**
 * Common jurisdictions grouped by region
 */
const JURISDICTIONS = {
  'North America': ['United States', 'Canada', 'Mexico'],
  'Europe': ['United Kingdom', 'Germany', 'France', 'Spain', 'Italy', 'Netherlands', 'Switzerland'],
  'Middle East': ['Saudi Arabia', 'UAE', 'Qatar', 'Kuwait', 'Israel', 'Turkey'],
  'Asia Pacific': ['India', 'China', 'Japan', 'Singapore', 'Australia', 'Malaysia', 'Indonesia'],
  'Africa': ['South Africa', 'Nigeria', 'Kenya', 'Egypt', 'Morocco'],
  'Latin America': ['Brazil', 'Argentina', 'Colombia', 'Chile', 'Peru'],
};

/**
 * SwarmContextSelector - Dropdown for selecting jurisdiction and legal/cultural framework
 */
const SwarmContextSelector = ({ userContext, onContextChange, compact = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const handleFrameworkChange = (frameworkId) => {
    onContextChange({ legalFramework: frameworkId });
  };
  
  const handleJurisdictionChange = (jurisdiction) => {
    onContextChange({ jurisdiction });
  };

  const selectedFramework = LEGAL_FRAMEWORKS.find(f => f.id === userContext?.legalFramework);
  
  if (compact) {
    return (
      <div style={styles.compactContainer}>
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          style={styles.compactButton}
        >
          {selectedFramework ? (
            <span>{selectedFramework.icon} {selectedFramework.name}</span>
          ) : (
            <span>🌐 Select Framework</span>
          )}
          <span style={styles.chevron}>{isExpanded ? '▲' : '▼'}</span>
        </button>
        
        {isExpanded && (
          <div style={styles.dropdown}>
            <div style={styles.dropdownSection}>
              <div style={styles.dropdownLabel}>LEGAL FRAMEWORK</div>
              {LEGAL_FRAMEWORKS.map(framework => (
                <button
                  key={framework.id}
                  onClick={() => {
                    handleFrameworkChange(framework.id);
                    setIsExpanded(false);
                  }}
                  style={{
                    ...styles.dropdownItem,
                    ...(userContext?.legalFramework === framework.id ? styles.dropdownItemActive : {})
                  }}
                >
                  <span style={styles.frameworkIcon}>{framework.icon}</span>
                  <div style={styles.frameworkInfo}>
                    <div style={styles.frameworkName}>{framework.name}</div>
                    <div style={styles.frameworkDesc}>{framework.description}</div>
                  </div>
                </button>
              ))}
            </div>
            
            <div style={styles.dropdownDivider} />
            
            <div style={styles.dropdownSection}>
              <div style={styles.dropdownLabel}>JURISDICTION</div>
              <select 
                value={userContext?.jurisdiction || ''}
                onChange={(e) => handleJurisdictionChange(e.target.value)}
                style={styles.jurisdictionSelect}
              >
                <option value="">Select Country...</option>
                {Object.entries(JURISDICTIONS).map(([region, countries]) => (
                  <optgroup key={region} label={region}>
                    {countries.map(country => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full expanded view
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerIcon}>🌐</span>
        <span style={styles.headerText}>Your Context</span>
      </div>
      
      <div style={styles.section}>
        <div style={styles.label}>LEGAL FRAMEWORK</div>
        <div style={styles.frameworkGrid}>
          {LEGAL_FRAMEWORKS.map(framework => (
            <button
              key={framework.id}
              onClick={() => handleFrameworkChange(framework.id)}
              style={{
                ...styles.frameworkButton,
                ...(userContext?.legalFramework === framework.id ? styles.frameworkButtonActive : {})
              }}
              title={framework.description}
            >
              <span style={styles.frameworkButtonIcon}>{framework.icon}</span>
              <span style={styles.frameworkButtonName}>{framework.name}</span>
            </button>
          ))}
        </div>
      </div>
      
      <div style={styles.section}>
        <div style={styles.label}>JURISDICTION</div>
        <select 
          value={userContext?.jurisdiction || ''}
          onChange={(e) => handleJurisdictionChange(e.target.value)}
          style={styles.select}
        >
          <option value="">Select Country...</option>
          {Object.entries(JURISDICTIONS).map(([region, countries]) => (
            <optgroup key={region} label={region}>
              {countries.map(country => (
                <option key={country} value={country}>{country}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      
      {(userContext?.legalFramework || userContext?.jurisdiction) && (
        <div style={styles.summary}>
          <div style={styles.summaryLabel}>ACTIVE CONTEXT</div>
          <div style={styles.summaryContent}>
            {selectedFramework && (
              <span style={styles.summaryBadge}>
                {selectedFramework.icon} {selectedFramework.name}
              </span>
            )}
            {userContext?.jurisdiction && (
              <span style={styles.summaryBadge}>
                📍 {userContext.jurisdiction}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  // Full container styles
  container: {
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 8,
    padding: 16,
    fontFamily: '"Press Start 2P", monospace',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  headerIcon: {
    fontSize: 16,
  },
  headerText: {
    fontSize: 10,
    color: 'var(--color-text)',
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 16,
  },
  label: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginBottom: 8,
    letterSpacing: '0.5px',
  },
  frameworkGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 8,
  },
  frameworkButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: '10px 8px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  frameworkButtonActive: {
    background: 'rgba(79,70,229,0.3)',
    borderColor: '#4F46E5',
  },
  frameworkButtonIcon: {
    fontSize: 16,
  },
  frameworkButtonName: {
    fontSize: 7,
    color: 'var(--color-text)',
    textAlign: 'center',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 9,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
  summary: {
    marginTop: 16,
    padding: 12,
    background: 'rgba(79,70,229,0.1)',
    borderRadius: 4,
    border: '1px solid rgba(79,70,229,0.3)',
  },
  summaryLabel: {
    fontSize: 7,
    color: 'var(--color-text-muted)',
    marginBottom: 8,
  },
  summaryContent: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  summaryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 8px',
    background: 'var(--color-surface)',
    borderRadius: 4,
    fontSize: 8,
    color: 'var(--color-text)',
  },
  
  // Compact container styles
  compactContainer: {
    position: 'relative',
  },
  compactButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    minWidth: 160,
  },
  chevron: {
    fontSize: 8,
    opacity: 0.6,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    background: '#1e1e2e',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    zIndex: 100,
    maxHeight: 400,
    overflowY: 'auto',
    minWidth: 280,
  },
  dropdownSection: {
    padding: 8,
  },
  dropdownLabel: {
    fontSize: 7,
    color: 'var(--color-text-muted)',
    marginBottom: 8,
    padding: '0 8px',
  },
  dropdownItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    padding: '8px 12px',
    background: 'transparent',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
    textAlign: 'left',
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    transition: 'background 0.2s',
  },
  dropdownItemActive: {
    background: 'rgba(79,70,229,0.3)',
  },
  frameworkIcon: {
    fontSize: 14,
  },
  frameworkInfo: {
    flex: 1,
  },
  frameworkName: {
    fontSize: 8,
    color: 'var(--color-text)',
  },
  frameworkDesc: {
    fontSize: 7,
    color: 'var(--color-text-muted)',
    marginTop: 2,
  },
  dropdownDivider: {
    height: 1,
    background: 'var(--color-surface)',
    margin: '8px 0',
  },
  jurisdictionSelect: {
    width: '100%',
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text)',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
};

export default SwarmContextSelector;
