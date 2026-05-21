import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * SwarmBuildPanel - Panel for building smart contract estate from consultation
 */
const SwarmBuildPanel = ({ session, userContext, consultationSummary, isMobile = false }) => {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState('smart_contract');

  const estateTypes = [
    {
      id: 'smart_contract',
      name: 'Smart Contract',
      icon: '⚡',
      description: 'On-chain inheritance with dead mans switch',
      recommended: true,
    },
    {
      id: 'will',
      name: 'Digital Will',
      icon: '📜',
      description: 'Traditional will with digital asset inventory',
      recommended: false,
    },
    {
      id: 'trust',
      name: 'Living Trust',
      icon: '🏛️',
      description: 'Revocable trust with smart contract integration',
      recommended: false,
    },
  ];

  const handleLaunchBuilder = useCallback(() => {
    // Build comprehensive formData from consultation summary
    const formData = {
      // Basic info
      jurisdiction: consultationSummary?.jurisdiction || userContext?.jurisdiction || 'global',
      mode: consultationSummary?.mode || userContext?.legalFramework || 'secular',

      // Blockchain setup from interview
      blockchain: consultationSummary?.blockchain || 'evm',
      network: consultationSummary?.network || 'ethereum',
      ownerAddress: consultationSummary?.ownerAddress || '',

      // Beneficiaries from interview (with addresses if collected)
      beneficiaries: (consultationSummary?.beneficiaries || []).map((b, idx) => ({
        id: b.id || idx,
        name: b.name,
        address: b.address || '',
        relationship: b.relationship,
        percentage: b.percentage || 0,
      })),

      // Inheritance template based on detected framework
      inheritanceTemplate: consultationSummary?.inheritanceTemplate || null,

      // Assets placeholder - would need more interview questions to fill
      assets: consultationSummary?.assets || [],

      // Dead man's switch defaults
      deadMansSwitch: {
        type: 'timeout',
        lockupPeriod: 365, // 1 year default
        gracePeriod: 30,   // 30 day grace period
      },

      // Flag for generating wallets
      generateWallets: consultationSummary?.generateWallets || false,

      // Pass through flags for builder to show relevant sections
      hasDigitalAssets: consultationSummary?.hasDigitalAssets,
      hasBusinessAssets: consultationSummary?.hasBusinessAssets,
      hasInternationalAssets: consultationSummary?.hasInternationalAssets,
      hasRealEstate: consultationSummary?.hasRealEstate,
    };

    // Navigate to contract builder with consultation data
    navigate('/builder', {
      state: {
        fromSwarm: true,
        sessionId: session?.sessionId,
        userContext: userContext,
        formData: formData,
      },
    });
  }, [navigate, session, userContext, consultationSummary]);

  const handleGenerateDocuments = useCallback(() => {
    // This will trigger document generation through the swarm
    console.log('Generate documents from consultation');
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <h2 style={styles.title}>Build Your Estate Plan</h2>
        <p style={styles.subtitle}>
          Transform your consultation into a secure inheritance plan
        </p>

        {/* Consultation Summary */}
        {session?.sessionId && (
          <div style={styles.summary}>
            <h3 style={styles.summaryTitle}>Consultation Summary</h3>
            <div style={styles.summaryGrid}>
              <div style={styles.summaryItem}>
                <span style={styles.summaryLabel}>Jurisdiction</span>
                <span style={styles.summaryValue}>
                  {userContext?.jurisdiction || 'Not specified'}
                </span>
              </div>
              <div style={styles.summaryItem}>
                <span style={styles.summaryLabel}>Framework</span>
                <span style={styles.summaryValue}>
                  {userContext?.legalFramework?.charAt(0).toUpperCase() + userContext?.legalFramework?.slice(1) || 'Secular'}
                </span>
              </div>
              <div style={styles.summaryItem}>
                <span style={styles.summaryLabel}>Session</span>
                <span style={styles.summaryValue}>Active</span>
              </div>
            </div>

            {/* Blockchain/Wallet Info */}
            {(consultationSummary?.blockchain || consultationSummary?.ownerAddress) && (
              <div style={styles.blockchainSection}>
                <h4 style={styles.insightsTitle}>Blockchain Setup</h4>
                <div style={styles.blockchainGrid}>
                  {consultationSummary?.network && (
                    <div style={styles.summaryItem}>
                      <span style={styles.summaryLabel}>Network</span>
                      <span style={styles.summaryValue}>
                        {consultationSummary.network.charAt(0).toUpperCase() + consultationSummary.network.slice(1)}
                      </span>
                    </div>
                  )}
                  {consultationSummary?.ownerAddress && (
                    <div style={styles.summaryItem}>
                      <span style={styles.summaryLabel}>Owner Wallet</span>
                      <span style={styles.addressValue}>
                        {consultationSummary.ownerAddress.slice(0, 6)}...{consultationSummary.ownerAddress.slice(-4)}
                      </span>
                    </div>
                  )}
                  {consultationSummary?.beneficiaries?.filter(b => b.address).length > 0 && (
                    <div style={styles.summaryItem}>
                      <span style={styles.summaryLabel}>Wallets Collected</span>
                      <span style={styles.summaryValue}>
                        {consultationSummary.beneficiaries.filter(b => b.address).length} of {consultationSummary.beneficiaries.length}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Additional insights from consultation */}
            {consultationSummary && (
              <div style={styles.insightsSection}>
                <h4 style={styles.insightsTitle}>Detected Needs</h4>
                <div style={styles.insightsTags}>
                  {consultationSummary.hasDigitalAssets && (
                    <span style={styles.insightTag}>Digital Assets</span>
                  )}
                  {consultationSummary.hasBusinessAssets && (
                    <span style={styles.insightTag}>Business Assets</span>
                  )}
                  {consultationSummary.hasInternationalAssets && (
                    <span style={styles.insightTag}>International</span>
                  )}
                  {consultationSummary.hasRealEstate && (
                    <span style={styles.insightTag}>Real Estate</span>
                  )}
                  {consultationSummary.hasSpecialNeeds && (
                    <span style={styles.insightTag}>Special Needs Trust</span>
                  )}
                  {consultationSummary.hasMinors && (
                    <span style={styles.insightTag}>Minor Beneficiaries</span>
                  )}
                  {consultationSummary.hasCharity && (
                    <span style={styles.insightTag}>Charitable Giving</span>
                  )}
                </div>

                {consultationSummary.beneficiaries?.length > 0 && (
                  <div style={styles.beneficiaryPreview}>
                    <h4 style={styles.insightsTitle}>Beneficiaries Identified</h4>
                    <div style={styles.beneficiaryList}>
                      {consultationSummary.beneficiaries.map((b, idx) => (
                        <span key={idx} style={styles.beneficiaryTag}>
                          {b.name} ({b.relationship})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {consultationSummary.consultedAgents?.length > 0 && (
                  <div style={styles.agentsConsulted}>
                    <h4 style={styles.insightsTitle}>Specialists Consulted</h4>
                    <span style={styles.agentCount}>
                      {consultationSummary.consultedAgents.length} specialists provided input
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Estate Type Selection */}
        <div style={styles.typeSection}>
          <h3 style={styles.sectionTitle}>Select Estate Type</h3>
          <div style={styles.typeGrid}>
            {estateTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => setSelectedType(type.id)}
                style={{
                  ...styles.typeCard,
                  ...(selectedType === type.id ? styles.typeCardSelected : {}),
                }}
              >
                {type.recommended && (
                  <span style={styles.recommendedBadge}>Recommended</span>
                )}
                <span style={styles.typeIcon}>{type.icon}</span>
                <span style={styles.typeName}>{type.name}</span>
                <span style={styles.typeDescription}>{type.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={styles.actions}>
          <button
            onClick={handleLaunchBuilder}
            style={styles.primaryButton}
          >
            <span style={styles.buttonIcon}>⚡</span>
            BUILD SMART CONTRACT
          </button>
          <button
            onClick={handleGenerateDocuments}
            style={styles.secondaryButton}
          >
            <span style={styles.buttonIcon}>📄</span>
            GENERATE DOCUMENTS
          </button>
        </div>

        {/* Info Section */}
        <div style={styles.infoSection}>
          <h4 style={styles.infoTitle}>What happens next?</h4>
          <ul style={styles.infoList}>
            <li>Your consultation data will pre-fill the contract builder</li>
            <li>Review and customize your beneficiaries and assets</li>
            <li>Configure your dead mans switch settings</li>
            <li>Generate and deploy your smart contract</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: 40,
    overflowY: 'auto',
    height: '100%',
  },
  content: {
    maxWidth: 800,
    margin: '0 auto',
  },
  title: {
    fontSize: 16,
    color: 'var(--color-text)',
    margin: '0 0 8px 0',
    fontFamily: '"Press Start 2P", monospace',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: '0 0 32px 0',
    fontFamily: '"Press Start 2P", monospace',
    textAlign: 'center',
  },
  summary: {
    background: 'rgba(79, 70, 229, 0.1)',
    border: '2px solid rgba(79, 70, 229, 0.3)',
    borderRadius: 8,
    padding: 20,
    marginBottom: 32,
  },
  summaryTitle: {
    fontSize: 10,
    color: '#6366F1',
    margin: '0 0 16px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    fontFamily: '"Press Start 2P", monospace',
  },
  summaryValue: {
    fontSize: 11,
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
  },
  typeSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: '0 0 16px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  typeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  typeCard: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    padding: 20,
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontFamily: '"Press Start 2P", monospace',
  },
  typeCardSelected: {
    background: 'rgba(79, 70, 229, 0.2)',
    borderColor: '#4F46E5',
    boxShadow: '0 0 20px rgba(79, 70, 229, 0.3)',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -10,
    right: -10,
    padding: '4px 8px',
    background: '#f59e0b',
    borderRadius: 4,
    color: '#000',
    fontSize: 7,
    fontWeight: 'bold',
  },
  typeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  typeName: {
    fontSize: 10,
    color: 'var(--color-text)',
    textAlign: 'center',
  },
  typeDescription: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    textAlign: 'center',
    lineHeight: 1.4,
  },
  actions: {
    display: 'flex',
    gap: 16,
    justifyContent: 'center',
    marginBottom: 32,
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 28px',
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: '3px solid #6366F1',
    borderRadius: 8,
    color: '#fff',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 0 #312E81',
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 28px',
    background: 'var(--color-surface)',
    border: '3px solid var(--color-border)',
    borderRadius: 8,
    color: 'var(--color-text)',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 10,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  buttonIcon: {
    fontSize: 14,
  },
  infoSection: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    padding: 20,
  },
  infoTitle: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: '0 0 12px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  infoList: {
    margin: 0,
    padding: '0 0 0 20px',
    fontSize: 11,
    color: 'var(--color-text-muted)',
    lineHeight: 1.8,
    fontFamily: 'system-ui, sans-serif',
  },
  insightsSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTop: '1px solid rgba(79, 70, 229, 0.2)',
  },
  insightsTitle: {
    fontSize: 9,
    color: 'var(--color-text-muted)',
    margin: '0 0 10px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  insightsTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  insightTag: {
    padding: '6px 10px',
    background: 'rgba(79, 70, 229, 0.2)',
    border: '1px solid rgba(79, 70, 229, 0.4)',
    borderRadius: 4,
    color: '#a5b4fc',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
  },
  beneficiaryPreview: {
    marginTop: 16,
  },
  beneficiaryList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  beneficiaryTag: {
    padding: '6px 10px',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: 4,
    color: '#86efac',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
  },
  agentsConsulted: {
    marginTop: 16,
  },
  agentCount: {
    fontSize: 9,
    color: 'var(--color-text-muted)',
    fontFamily: 'system-ui, sans-serif',
  },
  blockchainSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTop: '1px solid rgba(79, 70, 229, 0.2)',
  },
  blockchainGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  addressValue: {
    fontSize: 10,
    color: '#22c55e',
    fontFamily: 'monospace',
  },
};

export default SwarmBuildPanel;
