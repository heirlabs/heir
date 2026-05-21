import React, { useState, useCallback, useMemo } from 'react';
import AgentOffice from './AgentOffice';
import SwarmStatusBar from './SwarmStatusBar';
import SwarmChat from './SwarmChat';
import SwarmCreditPurchaseModal from './SwarmCreditPurchaseModal';
import SwarmTabs from './SwarmTabs';
import SwarmWelcome from './SwarmWelcome';
import SwarmBuildPanel from './SwarmBuildPanel';
import SwarmMobileChat from './SwarmMobileChat';
import LeadAdvisorInterview from './LeadAdvisorInterview';
import SwarmOrchestration from './SwarmOrchestration';
import SwarmMobileFlow from './SwarmMobileFlow';
import { useSwarmState } from './useSwarmState';
import { useMobileDetect } from '../../hooks/useMobileDetect';
import './swarm-mobile.css';

/**
 * Agent category definitions
 */
const AGENT_CATEGORIES = {
  core: [
    'lead_wealth_advisor',
    'estate_attorney',
    'tax_specialist',
    'trust_officer',
    'wealth_manager',
    'portfolio_manager',
    'family_wealth_strategist',
    'business_succession_planner'
  ],
  specialty: [
    'philanthropy_advisor',
    'private_banker',
    'digital_assets_specialist',
    'cross_border_specialist',
    'insurance_specialist',
    'real_estate_specialist'
  ],
  faith: [
    'secular_advisor',
    'christian_advisor',
    'islamic_scholar',
    'jewish_scholar',
    'hindu_advisor',
    'chinese_advisor',
    'japanese_advisor',
    'african_customary_advisor',
    'indigenous_advisor'
  ]
};

/**
 * Extract consultation summary for pre-filling the builder
 * Parses orchestration messages and interview data to build formData
 */
function extractConsultationSummary(userContext) {
  if (!userContext) return null;

  const summary = {
    jurisdiction: userContext.jurisdiction || 'global',
    mode: userContext.legalFramework || 'secular',
    beneficiaries: [],
    assets: [],
  };

  // Extract beneficiaries from interview answers
  const answers = userContext.interviewAnswers || {};
  const insights = userContext.interviewInsights || {};

  // Parse family dynamics for beneficiaries
  const familyAnswer = answers['family_dynamics_q0'] || '';
  if (familyAnswer) {
    // Extract spouse mentions
    const spouseMatch = familyAnswer.match(/(?:wife|husband|spouse)\s+(\w+)/i);
    if (spouseMatch) {
      summary.beneficiaries.push({
        id: Date.now(),
        name: spouseMatch[1],
        relationship: 'spouse',
        percentage: null, // Let template calculate
        address: null, // Will be filled from blockchain_setup
      });
    }

    // Extract children mentions
    const childrenMatch = familyAnswer.match(/(?:daughter|son|child)\s+(\w+)/gi);
    if (childrenMatch) {
      childrenMatch.forEach((match, idx) => {
        const name = match.split(/\s+/)[1];
        summary.beneficiaries.push({
          id: Date.now() + idx + 1,
          name: name || `Child ${idx + 1}`,
          relationship: match.toLowerCase().includes('daughter') ? 'daughter' : 'son',
          percentage: null,
          address: null,
        });
      });
    }
  }

  // Merge beneficiary addresses from blockchain setup
  if (insights.beneficiaryAddresses?.length > 0) {
    insights.beneficiaryAddresses.forEach(({ name, address }) => {
      // Try to find matching beneficiary by name
      const existingIdx = summary.beneficiaries.findIndex(
        b => b.name.toLowerCase() === name.toLowerCase()
      );
      if (existingIdx >= 0) {
        summary.beneficiaries[existingIdx].address = address;
      } else {
        // Add as new beneficiary if not found
        summary.beneficiaries.push({
          id: Date.now() + summary.beneficiaries.length,
          name: name,
          relationship: 'other',
          percentage: null,
          address: address,
        });
      }
    });
  }

  // Set blockchain/network from insights
  if (insights.blockchain) {
    summary.blockchain = insights.blockchain;
  }
  if (insights.network) {
    summary.network = insights.network;
  }
  if (insights.ownerAddress) {
    summary.ownerAddress = insights.ownerAddress;
  }

  // Flag for wallet generation
  summary.generateWallets = insights.generateWallets || false;

  // Set inheritance template based on detected framework
  if (insights.detectedFramework) {
    const templateMap = {
      'islamic': { type: 'islamic-mirth', name: 'Islamic Inheritance (Faraid)' },
      'jewish': { type: 'jewish', name: 'Jewish Inheritance (Yerusha)' },
      'hindu': { type: 'hindu', name: 'Hindu Succession Law' },
      'christian': { type: 'common-law', name: 'Common Law (Christian)' },
      'chinese': { type: 'chinese', name: 'Chinese Traditional' },
      'japanese': { type: 'japanese', name: 'Japanese Civil Code' },
      'african-customary': { type: 'african', name: 'African Customary Law' },
      'indigenous': { type: 'indigenous', name: 'Indigenous Law' },
      'secular': { type: 'common-law', name: 'Common Law (Secular)' },
    };
    summary.inheritanceTemplate = templateMap[insights.detectedFramework] || { type: 'common-law', name: 'Common Law' };
  }

  // Add flags from insights
  summary.hasDigitalAssets = insights.hasDigitalAssets || false;
  summary.hasBusinessAssets = insights.hasBusinessAssets || false;
  summary.hasInternationalAssets = insights.hasInternationalAssets || false;
  summary.hasRealEstate = insights.hasRealEstate || false;
  summary.hasSpecialNeeds = insights.hasSpecialNeeds || false;
  summary.hasFamilyTensions = insights.hasFamilyTensions || false;
  summary.hasCharity = insights.hasCharity || false;
  summary.hasMinors = insights.hasMinors || false;

  // Store the full interview summary for reference
  summary.interviewSummary = userContext.interviewSummary || '';
  summary.consultedAgents = userContext.orchestrationResult?.consultedAgents || [];

  return summary;
}

/**
 * SwarmLawFirm - Main visualization of the wealth advisor swarm
 *
 * Redesigned with tabbed categories for better navigation
 */
const SwarmLawFirm = ({ onSelectAgent }) => {
  const {
    agents,
    session,
    credits,
    loading,
    error,
    userContext,
    updateUserContext,
    startSession,
    endSession,
    selectAgent,
    refreshCredits
  } = useSwarmState();

  const { isMobile, isTablet } = useMobileDetect();

  const [selectedAgent, setSelectedAgent] = useState(null);
  const [focusedAgent, setFocusedAgent] = useState(null); // Agent being actively chatted with
  const [showChat, setShowChat] = useState(false);
  const [mobileChatState, setMobileChatState] = useState('collapsed'); // 'collapsed' | 'half' | 'expanded'
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [activeTab, setActiveTab] = useState('interview'); // Default to interview
  const [interviewProgress, setInterviewProgress] = useState(() => {
    // Restore from localStorage
    const saved = localStorage.getItem('swarm_interview_progress');
    return saved ? JSON.parse(saved) : null;
  });

  // Orchestration mode state
  const [recommendedSpecialists, setRecommendedSpecialists] = useState([]);
  const [orchestrationMode, setOrchestrationMode] = useState(false);

  // Compute agent counts for tabs
  const agentCounts = useMemo(() => ({
    core: AGENT_CATEGORIES.core.length,
    specialty: AGENT_CATEGORIES.specialty.length,
    faith: AGENT_CATEGORIES.faith.length,
    all: agents.length
  }), [agents.length]);

  // Filter agents by category
  const filteredAgents = useMemo(() => {
    if (activeTab === 'all') return agents;
    if (activeTab === 'core') return agents.filter(a => AGENT_CATEGORIES.core.includes(a.id));
    if (activeTab === 'specialty') return agents.filter(a => AGENT_CATEGORIES.specialty.includes(a.id));
    if (activeTab === 'faith') return agents.filter(a => AGENT_CATEGORIES.faith.includes(a.id));
    return [];
  }, [agents, activeTab]);

  const handleAgentClick = useCallback((agent) => {
    setSelectedAgent(agent);
    setFocusedAgent(agent); // Set focused agent for highlighting
    selectAgent(agent.id);

    if (onSelectAgent) {
      onSelectAgent(agent);
    }

    setShowChat(true);
    // On mobile, expand chat when agent is clicked
    if (isMobile) {
      setMobileChatState('half');
    }
  }, [selectAgent, onSelectAgent, isMobile]);

  const handleStartSession = useCallback(async () => {
    try {
      await startSession('General wealth planning consultation');
      // Don't change tabs - let the user continue from where they are
      // If they're on interview, they stay on interview
      // If they completed interview, handleInterviewComplete will navigate to orchestration
    } catch (err) {
      console.error('Failed to start session:', err);
    }
  }, [startSession]);

  const handleEndSession = useCallback(async () => {
    try {
      await endSession();
      setSelectedAgent(null);
      setShowChat(false);
    } catch (err) {
      console.error('Failed to end session:', err);
    }
  }, [endSession]);

  const handleCloseChat = useCallback(() => {
    setShowChat(false);
    setSelectedAgent(null);
    setFocusedAgent(null); // Clear focused agent
    if (isMobile) {
      setMobileChatState('collapsed');
    }
  }, [isMobile]);

  const handlePurchaseCredits = useCallback(() => {
    setShowCreditModal(true);
  }, []);

  const handleCloseCreditModal = useCallback(() => {
    setShowCreditModal(false);
  }, []);

  const handlePurchaseComplete = useCallback(() => {
    setShowCreditModal(false);
    if (refreshCredits) {
      refreshCredits();
    }
  }, [refreshCredits]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    // Close chat when switching to interview, build, or orchestration tabs
    if (tab === 'interview' || tab === 'build' || tab === 'orchestration') {
      setShowChat(false);
      setSelectedAgent(null);
      setFocusedAgent(null);
    }
  }, []);

  // Handle interview completion
  const handleInterviewComplete = useCallback((data) => {
    console.log('Interview completed:', data);

    // Extract insights from interview
    const { answers, summary, insights } = data;

    // Build updated context with interview data
    const newContext = {
      ...userContext,
      interviewAnswers: answers,
      interviewSummary: summary,
      interviewInsights: insights,
    };

    // ALWAYS update legalFramework when interview detects one (override any stale value)
    if (insights?.detectedFramework) {
      newContext.legalFramework = insights.detectedFramework;
      console.log('Setting legal framework from interview:', insights.detectedFramework);
    }

    // Auto-set jurisdiction if detected from interview
    if (insights?.detectedJurisdiction && !userContext.jurisdiction) {
      newContext.jurisdiction = insights.detectedJurisdiction;
    }

    // Update user context with all interview data
    updateUserContext(newContext);

    // Store recommended specialists for highlighting in agent grid
    if (insights?.recommendedSpecialists) {
      setRecommendedSpecialists(insights.recommendedSpecialists);
      console.log('Recommended specialists:', insights.recommendedSpecialists);
    }

    // Enter orchestration mode - lead advisor will auto-consult specialists
    setOrchestrationMode(true);

    // Navigate to orchestration view where lead advisor consults specialists
    setActiveTab('orchestration');
  }, [userContext, updateUserContext]);

  // Handle saving interview progress
  const handleSaveInterviewProgress = useCallback((progress) => {
    setInterviewProgress(progress);
    localStorage.setItem('swarm_interview_progress', JSON.stringify(progress));
  }, []);

  // Handle interview reset - allows user to restart interview from scratch
  const handleInterviewReset = useCallback(() => {
    setInterviewProgress(null);
    setRecommendedSpecialists([]);
    setOrchestrationMode(false);
    updateUserContext({
      jurisdiction: '',
      legalFramework: '',
      culturalTradition: '',
      interviewAnswers: null,
      interviewSummary: null,
      interviewInsights: null,
      orchestrationResult: null,
    });
    localStorage.removeItem('swarm_interview_progress');
    localStorage.removeItem('swarm_user_context');
    console.log('Interview reset - all context cleared');
  }, [updateUserContext]);

  // Memoized step change handler for mobile flow
  const handleMobileStepChange = useCallback((step) => {
    const tabMap = {
      interview: 'interview',
      consultation: 'orchestration',
      build: 'build'
    };
    setActiveTab(tabMap[step] || step);
  }, []);

  // Memoized current step for mobile flow
  const currentMobileStep = useMemo(() => {
    if (activeTab === 'interview') return 'interview';
    if (activeTab === 'orchestration') return 'consultation';
    if (activeTab === 'build') return 'build';
    return 'interview';
  }, [activeTab]);

  // Memoized consultation summary for mobile flow
  const memoizedConsultationSummary = useMemo(() => {
    return extractConsultationSummary(userContext);
  }, [userContext]);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loadingText}>LOADING ADVISORY SWARM...</div>
        <div style={styles.loadingBar}>
          <div style={styles.loadingBarFill} />
        </div>
      </div>
    );
  }

  const hasCredits = credits?.balance > 0 || credits?.unlimited || credits?.testMode;

  return (
    <div style={styles.container} className="swarm-container">
      {/* Mobile Flow View - shown on mobile via CSS */}
      <SwarmMobileFlow
        currentStep={currentMobileStep}
        session={session}
        userContext={userContext}
        agents={agents}
        onStepChange={handleMobileStepChange}
        onInterviewComplete={handleInterviewComplete}
        onSaveProgress={handleSaveInterviewProgress}
        savedProgress={interviewProgress}
        onReset={handleInterviewReset}
        onAgentSelect={handleAgentClick}
        recommendedSpecialists={recommendedSpecialists}
        consultationSummary={memoizedConsultationSummary}
        updateUserContext={updateUserContext}
        startSession={startSession}
      />

      {/* Desktop Layout - hidden on mobile via CSS */}
      <div className="swarm-desktop-layout">
        {/* Status Bar */}
        <div className="swarm-header">
          <SwarmStatusBar
            credits={credits}
            session={session}
            onStartSession={handleStartSession}
            onEndSession={handleEndSession}
            onPurchaseCredits={handlePurchaseCredits}
            userContext={userContext}
            onContextChange={updateUserContext}
          />
        </div>

        {/* Tab Navigation */}
        <div className="swarm-tabs">
          <SwarmTabs
            activeTab={activeTab}
            onTabChange={handleTabChange}
            agentCounts={agentCounts}
            hasSession={!!session?.sessionId}
          />
        </div>

        {/* Main Content Area */}
        <div style={styles.mainWrapper} className="swarm-main">
          <div style={styles.contentArea} className="swarm-content">
            {/* Lead Advisor Interview */}
            {activeTab === 'interview' && (
              <LeadAdvisorInterview
                session={session}
                onComplete={handleInterviewComplete}
                onSaveProgress={handleSaveInterviewProgress}
                savedProgress={interviewProgress}
                userContext={userContext}
                onReset={handleInterviewReset}
              />
            )}

            {/* Orchestration View - Lead advisor consulting specialists */}
            {activeTab === 'orchestration' && (
              <SwarmOrchestration
                session={session}
                userContext={userContext}
                recommendedSpecialists={recommendedSpecialists}
                onComplete={(result) => {
                  console.log('Orchestration complete:', result);
                  // Store orchestration result in context
                  updateUserContext({
                    ...userContext,
                    orchestrationResult: result
                  });
                  // Exit orchestration mode
                  setOrchestrationMode(false);
                  // Navigate to build estate
                  setActiveTab('build');
                }}
                onSelectAgent={(agentId) => {
                  // Allow user to click into a specific agent from orchestration
                  const agent = agents.find(a => a.id === agentId);
                  if (agent) {
                    handleAgentClick(agent);
                    setActiveTab('core');
                  }
                }}
              />
            )}

            {/* Build Panel */}
            {activeTab === 'build' && (
              <SwarmBuildPanel
                session={session}
                userContext={userContext}
                consultationSummary={extractConsultationSummary(userContext)}
              />
            )}

            {/* Agent Grid */}
            {(activeTab === 'all' || activeTab === 'core' || activeTab === 'specialty' || activeTab === 'faith') && (
              <div style={styles.agentGridWrapper}>
                {/* Category Header */}
                <div style={styles.categoryHeader}>
                  <h2 style={styles.categoryTitle}>
                    {activeTab === 'all' && 'All Advisors'}
                    {activeTab === 'core' && 'Core Advisory Team'}
                    {activeTab === 'specialty' && 'Specialty Services'}
                    {activeTab === 'faith' && 'Faith & Cultural Advisors'}
                  </h2>
                  <p style={styles.categoryDescription}>
                    {activeTab === 'all' && `${agents.length} advisors available to assist you`}
                    {activeTab === 'core' && 'Essential advisors for comprehensive estate planning'}
                    {activeTab === 'specialty' && 'Specialized expertise for unique needs'}
                    {activeTab === 'faith' && 'Cultural and religious inheritance specialists'}
                  </p>
                </div>

                {/* Agent Grid */}
                <div style={styles.agentGrid} className="swarm-agent-grid">
                  {filteredAgents.map((agent) => (
                    <AgentOffice
                      key={agent.id}
                      agent={agent}
                      onClick={handleAgentClick}
                      isSelected={selectedAgent?.id === agent.id}
                      isFocused={focusedAgent?.id === agent.id}
                      otherAgentFocused={focusedAgent !== null && focusedAgent?.id !== agent.id}
                      isRecommended={recommendedSpecialists.includes(agent.id)}
                      size={isMobile ? 'compact' : (activeTab === 'all' ? 'compact' : 'normal')}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Chat Panel (slides in when agent selected) */}
          {!isMobile && showChat && selectedAgent && (
            <div style={styles.chatPanel} className="swarm-chat-desktop">
              <SwarmChat
                agent={selectedAgent}
                session={session}
                onClose={handleCloseChat}
                onDelegation={(targetAgentId) => {
                  const targetAgent = agents.find(a => a.id === targetAgentId);
                  if (targetAgent) {
                    handleAgentClick(targetAgent);
                  }
                }}
                onCreditsUpdate={(newBalance) => {
                  console.log('Credits updated:', newBalance);
                }}
                userContext={userContext}
              />
            </div>
          )}
        </div>

        {/* Mobile Chat Bottom Sheet (desktop layout only - mobile uses SwarmMobileFlow) */}
        {isMobile && (
          <SwarmMobileChat
            agent={selectedAgent}
            session={session}
            onClose={handleCloseChat}
            chatState={mobileChatState}
            onChatStateChange={setMobileChatState}
            onDelegation={(targetAgentId) => {
              const targetAgent = agents.find(a => a.id === targetAgentId);
              if (targetAgent) {
                handleAgentClick(targetAgent);
              }
            }}
            onCreditsUpdate={(newBalance) => {
              console.log('Credits updated:', newBalance);
            }}
            userContext={userContext}
          />
        )}
      </div>{/* End swarm-desktop-layout */}

      {/* Error display */}
      {error && (
        <div style={styles.errorBanner}>
          {error}
        </div>
      )}

      {/* Credit Purchase Modal */}
      <SwarmCreditPurchaseModal
        isOpen={showCreditModal}
        onClose={handleCloseCreditModal}
        currentBalance={credits?.balance || 0}
        onPurchaseComplete={handlePurchaseComplete}
      />

      {/* Pixel art font */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

        @keyframes loadingAnimation {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    maxHeight: '100%',
    overflow: 'hidden',
    background: 'var(--color-bg)',
    fontFamily: '"Press Start 2P", monospace',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    background: 'var(--color-bg)',
  },
  loadingText: {
    color: '#f59e0b',
    fontFamily: '"Press Start 2P", monospace',
    fontSize: 14,
    marginBottom: 20,
  },
  loadingBar: {
    width: 200,
    height: 16,
    background: 'var(--color-surface)',
    border: '3px solid var(--color-border)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  loadingBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
    animation: 'loadingAnimation 1.5s ease-in-out infinite',
  },
  mainWrapper: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minHeight: 0,
  },
  contentArea: {
    flex: 1,
    overflow: 'auto',
    position: 'relative',
  },
  agentGridWrapper: {
    padding: 24,
  },
  categoryHeader: {
    marginBottom: 24,
    textAlign: 'center',
  },
  categoryTitle: {
    fontSize: 14,
    color: 'var(--color-text)',
    margin: '0 0 8px 0',
    fontFamily: '"Press Start 2P", monospace',
  },
  categoryDescription: {
    fontSize: 10,
    color: 'var(--color-text-muted)',
    margin: 0,
    fontFamily: '"Press Start 2P", monospace',
  },
  agentGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'center',
  },
  chatPanel: {
    width: 400,
    minWidth: 400,
    maxWidth: 400,
    background: 'var(--color-bg)',
    borderLeft: '3px solid var(--color-border)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  errorBanner: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '8px 16px',
    background: 'rgba(239,68,68,0.9)',
    borderRadius: 4,
    color: '#fff',
    fontSize: 10,
    zIndex: 100,
  },
};

export default SwarmLawFirm;
