import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API } from '../../config.js';

/**
 * Agent display names mapping
 */
const AGENT_NAMES = {
  lead_wealth_advisor: 'Lead Wealth Advisor',
  estate_attorney: 'Estate Planning Attorney',
  tax_specialist: 'Tax Specialist',
  trust_officer: 'Trust Officer',
  wealth_manager: 'Wealth Manager',
  portfolio_manager: 'Portfolio Manager',
  family_wealth_strategist: 'Family Wealth Strategist',
  business_succession_planner: 'Business Succession Planner',
  philanthropy_advisor: 'Philanthropy Advisor',
  private_banker: 'Private Banker',
  digital_assets_specialist: 'Digital Assets Specialist',
  cross_border_specialist: 'Cross-Border Specialist',
  insurance_specialist: 'Insurance Specialist',
  real_estate_specialist: 'Real Estate Specialist',
  secular_advisor: 'Secular Law Advisor',
  christian_advisor: 'Christian Stewardship Advisor',
  islamic_scholar: 'Islamic Finance Scholar',
  jewish_scholar: 'Jewish Law Scholar',
  hindu_advisor: 'Hindu Law Advisor',
  chinese_advisor: 'Chinese Tradition Advisor',
  japanese_advisor: 'Japanese Law Advisor',
  african_customary_advisor: 'African Customary Advisor',
  indigenous_advisor: 'Indigenous Law Advisor',
};

/**
 * Agent colors mapping
 */
const AGENT_COLORS = {
  lead_wealth_advisor: '#4F46E5',
  estate_attorney: '#7C3AED',
  tax_specialist: '#2563EB',
  trust_officer: '#0891B2',
  islamic_scholar: '#9333EA',
  jewish_scholar: '#1E40AF',
  hindu_advisor: '#DC2626',
  christian_advisor: '#7C3AED',
  digital_assets_specialist: '#6366F1',
  business_succession_planner: '#EA580C',
  cross_border_specialist: '#EF4444',
  real_estate_specialist: '#F59E0B',
  family_wealth_strategist: '#CA8A04',
  philanthropy_advisor: '#DC2626',
};

/**
 * SwarmOrchestration - Shows multi-agent consultation in real-time
 *
 * After interview, lead advisor automatically consults relevant specialists
 * User observes the conversation between agents
 */
const SwarmOrchestration = ({
  session,
  userContext,
  recommendedSpecialists,
  onComplete,
  onSelectAgent,
  isMobile = false,
}) => {
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAgent, setCurrentAgent] = useState('lead_wealth_advisor');
  const [consultedAgents, setConsultedAgents] = useState([]);
  const [phase, setPhase] = useState('waiting'); // waiting, analyzing, consulting, summarizing, complete
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const hasStarted = useRef(false);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Start orchestration when component mounts and session is ready
  useEffect(() => {
    console.log('[Orchestration] Mount check:', {
      sessionId: session?.sessionId,
      hasInsights: !!userContext?.interviewInsights,
      detectedFramework: userContext?.interviewInsights?.detectedFramework,
      recommendedSpecialists: userContext?.interviewInsights?.recommendedSpecialists,
      hasStarted: hasStarted.current,
      phase
    });

    if (session?.sessionId && userContext?.interviewInsights && !hasStarted.current) {
      console.log('[Orchestration] Starting orchestration automatically');
      hasStarted.current = true;
      startOrchestration();
    }
  }, [session?.sessionId, userContext?.interviewInsights]);

  const startOrchestration = async () => {
    setIsProcessing(true);
    setPhase('analyzing');
    setError(null);

    // Add initial message showing we're starting
    setMessages([{
      role: 'system',
      content: 'Starting advisory consultation based on your interview responses...',
      timestamp: new Date(),
      isTransition: true,
    }]);

    // Step 1: Lead advisor analyzes the interview and provides initial assessment
    const analysisPrompt = buildAnalysisPrompt(userContext);
    const analysisResponse = await sendOrchestrationMessage('lead_wealth_advisor', analysisPrompt);

    if (analysisResponse) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        agentId: 'lead_wealth_advisor',
        agentName: AGENT_NAMES.lead_wealth_advisor,
        content: analysisResponse,
        timestamp: new Date(),
        phase: 'analyzing',
        color: AGENT_COLORS.lead_wealth_advisor,
      }]);
    }

    // Step 2: Consult each recommended specialist
    setPhase('consulting');
    const specialists = recommendedSpecialists || userContext.interviewInsights?.recommendedSpecialists || [];

    // Filter to unique specialists and limit to most important ones
    const uniqueSpecialists = [...new Set(specialists)]
      .filter(s => s !== 'lead_wealth_advisor')
      .slice(0, 5); // Limit to 5 specialists max

    for (const specialistId of uniqueSpecialists) {
      await consultSpecialist(specialistId);
      // Small delay between consultations for better UX
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Step 3: Lead advisor synthesizes all input and provides recommendation
    setPhase('summarizing');
    setCurrentAgent('lead_wealth_advisor');

    const summaryPrompt = buildSummaryPrompt(userContext, consultedAgents);
    const summaryResponse = await sendOrchestrationMessage('lead_wealth_advisor', summaryPrompt);

    if (summaryResponse) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        agentId: 'lead_wealth_advisor',
        agentName: AGENT_NAMES.lead_wealth_advisor,
        content: summaryResponse,
        timestamp: new Date(),
        phase: 'summarizing',
        color: AGENT_COLORS.lead_wealth_advisor,
        isSummary: true,
      }]);
    }

    setPhase('complete');
    setIsProcessing(false);
  };

  const consultSpecialist = async (specialistId) => {
    setCurrentAgent(specialistId);
    setConsultedAgents(prev => [...prev, specialistId]);

    // Add transition message
    setMessages(prev => [...prev, {
      role: 'system',
      content: `Consulting with ${AGENT_NAMES[specialistId] || specialistId}...`,
      timestamp: new Date(),
      isTransition: true,
    }]);

    const consultPrompt = buildConsultPrompt(specialistId, userContext);
    const response = await sendOrchestrationMessage(specialistId, consultPrompt);

    if (response) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        agentId: specialistId,
        agentName: AGENT_NAMES[specialistId] || specialistId,
        content: response,
        timestamp: new Date(),
        phase: 'consulting',
        color: AGENT_COLORS[specialistId] || '#6B7280',
      }]);
    }
  };

  const sendOrchestrationMessage = async (agentId, prompt, retryCount = 0) => {
    const MAX_RETRIES = 2;
    const TIMEOUT_MS = 45000; // 45 second timeout

    try {
      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const response = await fetch(`${API.URL}/api/swarm/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          agentId,
          sessionId: session?.sessionId,
          userContext: {
            ...userContext,
            orchestrationMode: true,
          },
        }),
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return data.data?.message || data.message || null;
      } else {
        console.error('Orchestration API error:', response.status);
        // Retry on 5xx server errors
        if (response.status >= 500 && retryCount < MAX_RETRIES) {
          console.log(`[Orchestration] Retrying ${agentId} (attempt ${retryCount + 2}/${MAX_RETRIES + 1})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1))); // Exponential backoff
          return sendOrchestrationMessage(agentId, prompt, retryCount + 1);
        }
        setError(`Failed to get response from ${AGENT_NAMES[agentId] || agentId}`);
      }
    } catch (err) {
      // Handle timeout
      if (err.name === 'AbortError') {
        console.error(`[Orchestration] Timeout for ${agentId}`);
        if (retryCount < MAX_RETRIES) {
          console.log(`[Orchestration] Retrying ${agentId} after timeout (attempt ${retryCount + 2}/${MAX_RETRIES + 1})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
          return sendOrchestrationMessage(agentId, prompt, retryCount + 1);
        }
        setError(`Timeout waiting for ${AGENT_NAMES[agentId] || agentId}`);
      } else {
        console.error('Orchestration error:', err);
        // Retry on network errors
        if (retryCount < MAX_RETRIES) {
          console.log(`[Orchestration] Retrying ${agentId} after error (attempt ${retryCount + 2}/${MAX_RETRIES + 1})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
          return sendOrchestrationMessage(agentId, prompt, retryCount + 1);
        }
        setError('Network error during consultation');
      }
    }
    return null;
  };

  const handleContinue = () => {
    if (onComplete) {
      onComplete({
        messages,
        consultedAgents,
        phase,
      });
    }
  };

  const handleAgentClick = (agentId) => {
    if (onSelectAgent) {
      onSelectAgent(agentId);
    }
  };

  // If no session, show a message to start one
  if (!session?.sessionId) {
    return (
      <div style={styles.container}>
        <div style={styles.noSessionMessage}>
          <div style={styles.noSessionIcon}>🔒</div>
          <div style={styles.noSessionTitle}>Session Required</div>
          <div style={styles.noSessionText}>
            Please start a session to begin the advisory consultation.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>👑</div>
        <div style={{ flex: 1 }}>
          <div style={styles.headerTitle}>Advisory Consultation</div>
          <div style={styles.headerSubtitle}>
            {phase === 'waiting' && 'Preparing consultation...'}
            {phase === 'analyzing' && 'Lead Advisor is analyzing your situation...'}
            {phase === 'consulting' && `Consulting with ${AGENT_NAMES[currentAgent] || 'specialists'}...`}
            {phase === 'summarizing' && 'Preparing your personalized recommendations...'}
            {phase === 'complete' && 'Consultation complete!'}
          </div>
        </div>
        {/* Manual start button - fallback if auto-start fails */}
        {phase === 'waiting' && !isProcessing && (
          <button
            onClick={() => {
              console.log('[Orchestration] Manual start triggered');
              hasStarted.current = true;
              startOrchestration();
            }}
            style={styles.startButton}
          >
            START CONSULTATION
          </button>
        )}
      </div>

      {/* Progress indicator */}
      <div style={styles.progress}>
        <div style={styles.progressStep}>
          <div style={{
            ...styles.progressDot,
            background: phase === 'analyzing' ? '#4F46E5' :
              (phase === 'consulting' || phase === 'summarizing' || phase === 'complete') ? '#22c55e' :
              'var(--color-border)'
          }} />
          <span>Analyze</span>
        </div>
        <div style={styles.progressLine} />
        <div style={styles.progressStep}>
          <div style={{
            ...styles.progressDot,
            background: phase === 'consulting' ? '#4F46E5' :
              (phase === 'summarizing' || phase === 'complete') ? '#22c55e' :
              'var(--color-border)'
          }} />
          <span>Consult</span>
        </div>
        <div style={styles.progressLine} />
        <div style={styles.progressStep}>
          <div style={{
            ...styles.progressDot,
            background: phase === 'summarizing' ? '#4F46E5' :
              phase === 'complete' ? '#22c55e' :
              'var(--color-border)'
          }} />
          <span>Recommend</span>
        </div>
      </div>

      {/* Consulted agents badges */}
      {consultedAgents.length > 0 && (
        <div style={styles.consultedBadges}>
          <span style={styles.consultedLabel}>Specialists consulted:</span>
          {consultedAgents.map(agentId => (
            <button
              key={agentId}
              style={{
                ...styles.consultedBadge,
                borderColor: AGENT_COLORS[agentId] || '#6B7280',
              }}
              onClick={() => handleAgentClick(agentId)}
            >
              {AGENT_NAMES[agentId] || agentId}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} style={styles.messages}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              ...styles.message,
              ...(msg.isTransition ? styles.transitionMessage : {}),
              ...(msg.agentId === 'lead_wealth_advisor' ? styles.leadMessage : styles.specialistMessage),
              ...(msg.isSummary ? styles.summaryMessage : {}),
            }}
          >
            {!msg.isTransition && (
              <div style={styles.messageHeader}>
                <span
                  style={{
                    ...styles.agentBadge,
                    color: msg.color || '#a5b4fc',
                  }}
                >
                  {msg.agentName}
                </span>
                {msg.phase && (
                  <span style={styles.phaseBadge}>
                    {msg.phase === 'analyzing' && '📊 Analysis'}
                    {msg.phase === 'consulting' && '💬 Input'}
                    {msg.phase === 'summarizing' && '✨ Recommendation'}
                  </span>
                )}
              </div>
            )}
            <div style={styles.messageContent}>{msg.content}</div>
            {!msg.isTransition && (
              <div style={styles.messageTime}>
                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
              </div>
            )}
          </div>
        ))}

        {isProcessing && (
          <div style={styles.loadingIndicator}>
            <div style={styles.typingDot} />
            <div style={{ ...styles.typingDot, animationDelay: '0.2s' }} />
            <div style={{ ...styles.typingDot, animationDelay: '0.4s' }} />
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div style={styles.errorBanner}>
          {error}
          <button onClick={() => setError(null)} style={styles.errorDismiss}>✕</button>
        </div>
      )}

      {/* Action button when complete */}
      {phase === 'complete' && (
        <div style={styles.completeActions}>
          <div style={styles.completeText}>
            Your advisory team has prepared personalized recommendations based on your interview.
          </div>
          <button style={styles.continueButton} onClick={handleContinue}>
            CONTINUE TO BUILD ESTATE
          </button>
        </div>
      )}

      {/* Typing animation styles */}
      <style>{`
        @keyframes orchestrationTyping {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
};

/**
 * Build the initial analysis prompt for lead advisor
 */
function buildAnalysisPrompt(userContext) {
  const insights = userContext.interviewInsights || {};
  const summary = userContext.interviewSummary || '';

  let prompt = `Based on the intake interview I just completed with this client, I need to provide an initial assessment and identify which specialists to consult.

Here's what I learned from the interview:
${summary}

`;

  if (insights.detectedFramework) {
    prompt += `The client follows ${insights.detectedFramework} traditions for inheritance planning.\n`;
  }

  if (insights.hasDigitalAssets) {
    prompt += `The client has digital assets (cryptocurrency, NFTs) that need specialized handling.\n`;
  }

  if (insights.hasBusinessAssets) {
    prompt += `The client has business interests that require succession planning.\n`;
  }

  if (insights.hasInternationalAssets) {
    prompt += `The client has assets or beneficiaries in multiple countries - cross-border planning is needed.\n`;
  }

  if (insights.hasSpecialNeeds) {
    prompt += `There are special needs beneficiaries that may require trust protection.\n`;
  }

  if (insights.hasFamilyTensions) {
    prompt += `There are family dynamics and tensions that need careful handling.\n`;
  }

  if (insights.hasCharity) {
    prompt += `The client is interested in charitable giving as part of their estate plan.\n`;
  }

  prompt += `
Please provide a brief initial assessment of this client's situation and what key considerations we should address. Keep your response focused and under 200 words.`;

  return prompt;
}

/**
 * Build consultation prompt for a specialist
 */
function buildConsultPrompt(specialistId, userContext) {
  const insights = userContext.interviewInsights || {};
  const summary = userContext.interviewSummary || '';

  let prompt = `The Lead Wealth Advisor has asked for your specialized input on this client's estate planning needs.

Client Summary:
${summary}

`;

  // Add relevant context based on specialist type
  if (specialistId === 'islamic_scholar' && insights.detectedFramework === 'islamic') {
    prompt += `The client has indicated they follow Islamic traditions and want Sharia-compliant inheritance planning (Faraid).`;
  } else if (specialistId === 'jewish_scholar' && insights.detectedFramework === 'jewish') {
    prompt += `The client follows Jewish traditions and may need Halacha-compliant planning.`;
  } else if (specialistId === 'hindu_advisor' && insights.detectedFramework === 'hindu') {
    prompt += `The client follows Hindu traditions and may need advice on Hindu succession law.`;
  } else if (specialistId === 'digital_assets_specialist' && insights.hasDigitalAssets) {
    prompt += `The client has digital assets (cryptocurrency, NFTs) requiring specialized custody and inheritance planning.`;
  } else if (specialistId === 'business_succession_planner' && insights.hasBusinessAssets) {
    prompt += `The client has business interests requiring succession planning.`;
  } else if (specialistId === 'cross_border_specialist' && insights.hasInternationalAssets) {
    prompt += `The client has international assets/beneficiaries requiring cross-border planning.`;
  } else if (specialistId === 'trust_officer' && (insights.hasSpecialNeeds || insights.hasMinors)) {
    prompt += `The client has special needs beneficiaries or minors who may need trust protection.`;
  } else if (specialistId === 'family_wealth_strategist' && insights.hasFamilyTensions) {
    prompt += `There are family dynamics and tensions that need careful handling.`;
  } else if (specialistId === 'philanthropy_advisor' && insights.hasCharity) {
    prompt += `The client is interested in charitable giving as part of their estate plan.`;
  }

  prompt += `

Please provide your specialized perspective and key recommendations for this client. Be concise and actionable - limit your response to 150 words.`;

  return prompt;
}

/**
 * Build summary prompt for lead advisor
 */
function buildSummaryPrompt(userContext, consultedAgents) {
  const insights = userContext.interviewInsights || {};

  let prompt = `Based on our team consultation with the following specialists: ${consultedAgents.map(a => AGENT_NAMES[a] || a).join(', ')}, please now synthesize all input and provide:

1. A brief summary of the recommended estate planning approach
2. The key documents/structures we recommend (will, trusts, etc.)
3. Important considerations specific to this client's situation
4. Suggested next steps

Keep your consolidated recommendation under 250 words. Be specific and actionable.`;

  return prompt;
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--color-bg)',
    fontFamily: '"Press Start 2P", monospace',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottom: '2px solid var(--color-border)',
    background: 'rgba(79, 70, 229, 0.1)',
  },
  headerIcon: {
    fontSize: 24,
  },
  headerTitle: {
    fontSize: 10,
    color: 'var(--color-text)',
  },
  headerSubtitle: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginTop: 4,
  },
  startButton: {
    padding: '8px 16px',
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: '2px solid #6366F1',
    borderRadius: 4,
    color: '#fff',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
  },
  progress: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderBottom: '2px solid var(--color-border)',
  },
  progressStep: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 8,
    color: 'var(--color-text-muted)',
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: '50%',
    transition: 'background 0.3s ease',
  },
  progressLine: {
    width: 40,
    height: 2,
    background: 'var(--color-border)',
  },
  consultedBadges: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    padding: '8px 16px',
    borderBottom: '1px solid var(--color-border)',
  },
  consultedLabel: {
    fontSize: 7,
    color: 'var(--color-text-subtle)',
    marginRight: 4,
  },
  consultedBadge: {
    padding: '4px 8px',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: 4,
    fontSize: 7,
    color: '#22c55e',
    cursor: 'pointer',
    fontFamily: '"Press Start 2P", monospace',
    transition: 'all 0.2s ease',
  },
  messages: {
    flex: 1,
    padding: 16,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  message: {
    padding: 12,
    borderRadius: 8,
    fontSize: 9,
    lineHeight: 1.6,
  },
  leadMessage: {
    background: 'rgba(79, 70, 229, 0.15)',
    border: '1px solid rgba(79, 70, 229, 0.3)',
  },
  specialistMessage: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    marginLeft: 20,
  },
  summaryMessage: {
    background: 'rgba(34, 197, 94, 0.1)',
    border: '2px solid rgba(34, 197, 94, 0.3)',
    marginLeft: 0,
  },
  transitionMessage: {
    background: 'transparent',
    border: 'none',
    textAlign: 'center',
    color: 'var(--color-text-subtle)',
    fontSize: 8,
    fontStyle: 'italic',
    padding: 8,
  },
  messageHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  agentBadge: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  phaseBadge: {
    fontSize: 7,
    color: 'var(--color-text-subtle)',
    marginLeft: 'auto',
  },
  messageContent: {
    color: 'var(--color-text)',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  messageTime: {
    fontSize: 7,
    opacity: 0.5,
    marginTop: 8,
    textAlign: 'right',
  },
  loadingIndicator: {
    display: 'flex',
    gap: 4,
    padding: 12,
    alignSelf: 'center',
  },
  typingDot: {
    width: 8,
    height: 8,
    background: 'var(--color-text-muted)',
    borderRadius: '50%',
    animation: 'orchestrationTyping 1s ease-in-out infinite',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    background: 'rgba(239,68,68,0.2)',
    borderTop: '1px solid rgba(239,68,68,0.3)',
    color: '#ef4444',
    fontSize: 8,
  },
  errorDismiss: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    cursor: 'pointer',
    padding: 4,
    fontFamily: '"Press Start 2P", monospace',
  },
  completeActions: {
    padding: 16,
    borderTop: '2px solid var(--color-border)',
    textAlign: 'center',
  },
  completeText: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginBottom: 12,
    lineHeight: 1.6,
  },
  continueButton: {
    padding: '12px 24px',
    background: 'linear-gradient(180deg, #22c55e, #16a34a)',
    border: '2px solid #15803d',
    borderRadius: 4,
    color: '#fff',
    fontSize: 10,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'transform 0.1s ease',
  },
  noSessionMessage: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: 24,
    textAlign: 'center',
  },
  noSessionIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  noSessionTitle: {
    fontSize: 12,
    color: 'var(--color-text)',
    marginBottom: 8,
  },
  noSessionText: {
    fontSize: 9,
    color: 'var(--color-text-muted)',
    lineHeight: 1.6,
  },
};

export default SwarmOrchestration;
