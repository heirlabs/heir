import React from 'react';

/**
 * SwarmTabs - Tab navigation for categorizing swarm agents
 */
const SwarmTabs = ({ activeTab, onTabChange, agentCounts, hasSession }) => {
  const tabs = [
    { id: 'interview', label: 'Interview', icon: '👑', count: null, highlight: !hasSession },
    { id: 'orchestration', label: 'Consultation', icon: '🔄', count: null },
    { id: 'core', label: 'Core Team', icon: '⭐', count: agentCounts?.core || 8 },
    { id: 'specialty', label: 'Specialty', icon: '🎯', count: agentCounts?.specialty || 6 },
    { id: 'faith', label: 'Faith & Law', icon: '📜', count: agentCounts?.faith || 9 },
    { id: 'all', label: 'All Advisors', icon: '👥', count: agentCounts?.all || 23 },
    { id: 'build', label: 'Build Estate', icon: '⚡', count: null },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.tabList} className="swarm-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className="swarm-tab-button"
            style={{
              ...styles.tab,
              ...(activeTab === tab.id ? styles.activeTab : {}),
              ...(tab.id === 'build' ? styles.buildTab : {}),
              ...(tab.id === 'orchestration' ? styles.orchestrationTab : {}),
              ...(tab.highlight && activeTab !== tab.id ? styles.highlightTab : {})
            }}
          >
            <span style={styles.tabIcon}>{tab.icon}</span>
            <span style={styles.tabLabel}>{tab.label}</span>
            {tab.count !== null && (
              <span style={styles.tabCount}>{tab.count}</span>
            )}
          </button>
        ))}
      </div>
      <style>{`
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 5px rgba(99,102,241,0.3); }
          50% { box-shadow: 0 0 15px rgba(99,102,241,0.6); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    padding: '0 20px',
    borderBottom: '2px solid var(--color-border)',
  },
  tabList: {
    display: 'flex',
    gap: 4,
    overflowX: 'auto',
    paddingBottom: 12,
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '10px 16px',
    background: 'var(--color-surface)',
    border: '2px solid transparent',
    borderRadius: 8,
    color: 'var(--color-text-muted)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 9,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
  },
  activeTab: {
    background: 'rgba(79, 70, 229, 0.3)',
    borderColor: '#4F46E5',
    color: 'var(--color-text)',
  },
  buildTab: {
    background: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(234,88,12,0.2))',
    borderColor: 'rgba(245,158,11,0.5)',
  },
  orchestrationTab: {
    background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(22,163,74,0.2))',
    borderColor: 'rgba(34,197,94,0.4)',
  },
  highlightTab: {
    background: 'linear-gradient(135deg, rgba(79,70,229,0.3), rgba(99,102,241,0.2))',
    borderColor: 'rgba(99,102,241,0.5)',
    animation: 'pulse-glow 2s ease-in-out infinite',
  },
  tabIcon: {
    fontSize: 14,
  },
  tabLabel: {
    letterSpacing: '0.5px',
  },
  tabCount: {
    background: 'var(--color-surface)',
    padding: '2px 6px',
    borderRadius: 4,
    fontSize: 8,
  },
};

export default SwarmTabs;
