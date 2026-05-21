import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API } from '../../config.js';

/**
 * Interview sections based on comprehensive estate planning intake
 */
const INTERVIEW_SECTIONS = [
  {
    id: 'background_preferences',
    title: 'Background & Preferences',
    icon: '🌐',
    questions: [
      'What country or region do you primarily reside in?',
      'Do you have any religious or cultural traditions that should guide your inheritance planning? (For example: Islamic/Sharia, Jewish/Halacha, Hindu, Christian, Chinese traditional, or secular/modern approach)',
      'Are there any specific inheritance customs from your family or community we should consider?',
      'Do you have assets or beneficiaries in multiple countries?'
    ]
  },
  {
    id: 'family_dynamics',
    title: 'Family & Relationships',
    icon: '👨‍👩‍👧‍👦',
    questions: [
      'Tell me about your family - spouse, children, their ages?',
      'Are there children from prior relationships?',
      'How do you expect family members to get along after your passing?',
      'Are there any family tensions or strained relationships I should know about?'
    ]
  },
  {
    id: 'values_legacy',
    title: 'Values & Legacy Goals',
    icon: '💎',
    questions: [
      'What are your most important values you want to pass on?',
      'What is your greatest fear about your family\'s future?',
      'Do you want to leave anything to charity?',
      'Would you prefer public or private recognition for charitable gifts?'
    ]
  },
  {
    id: 'specific_concerns',
    title: 'Specific Concerns',
    icon: '⚠️',
    questions: [
      'Are any beneficiaries struggling with addiction, debt, or financial issues?',
      'Should any inheritance be managed or protected through a trust?',
      'Do you want to favor one child over another? If so, how would you justify that decision?',
      'Are there any special needs beneficiaries requiring trust protection?'
    ]
  },
  {
    id: 'health_incapacity',
    title: 'Health & Incapacity',
    icon: '🏥',
    questions: [
      'Who should manage your finances if you become incapacitated?',
      'Who should make healthcare decisions for you?',
      'Do you have existing power of attorney or healthcare directives?',
      'Any specific medical treatment preferences we should know about?'
    ]
  },
  {
    id: 'assets_overview',
    title: 'Assets Overview',
    icon: '💰',
    questions: [
      'What types of assets do you own? (real estate, crypto, stocks, business interests)',
      'Do you have any digital assets like cryptocurrency or NFTs?',
      'Are there any assets you specifically want to go to certain people?',
      'Do you have life insurance policies? If so, who are the beneficiaries?'
    ]
  },
  {
    id: 'blockchain_setup',
    title: 'Blockchain & Wallet Setup',
    icon: '⛓️',
    questions: [
      'Which blockchain network are your digital assets on? (Ethereum, Polygon, Base, Avalanche, Solana, or multiple)',
      'What is your primary wallet address that holds these assets? (You can connect your wallet or paste the address)',
      'For each beneficiary you mentioned, do you have their wallet addresses? Please list them with names. (e.g., "Sarah - 0x1234...", "Ahmed - 0x5678...")',
      'Would you like us to generate new wallets for beneficiaries who don\'t have one yet?'
    ]
  }
];

/**
 * LeadAdvisorInterview - Guided interview with Lead Wealth Advisor
 *
 * Conducts comprehensive estate planning intake through conversational flow
 */
const LeadAdvisorInterview = ({
  session,
  onComplete,
  onSaveProgress,
  savedProgress,
  userContext,
  onReset,
  isMobile = false,
}) => {
  const [currentSection, setCurrentSection] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [answers, setAnswers] = useState(savedProgress?.answers || {});
  const [interviewComplete, setInterviewComplete] = useState(false);
  const scrollRef = useRef(null);

  // Initialize with welcome message
  useEffect(() => {
    if (messages.length === 0) {
      const welcomeMessage = {
        role: 'assistant',
        content: `Welcome! I'm the Lead Wealth Advisor, and I'll be guiding you through our estate planning consultation today.

I'd like to ask you some questions to understand your situation, family dynamics, and goals. This will help me and our team of specialists provide you with the best guidance.

Let's start with understanding your family.

**${INTERVIEW_SECTIONS[0].questions[0]}**`,
        timestamp: new Date(),
        section: INTERVIEW_SECTIONS[0].id,
        questionIndex: 0
      };
      setMessages([welcomeMessage]);
    }
  }, []);

  // Restore from saved progress
  useEffect(() => {
    if (savedProgress && messages.length === 0) {
      const sectionIdx = INTERVIEW_SECTIONS.findIndex(s => s.id === savedProgress.currentSection);
      if (sectionIdx >= 0) {
        setCurrentSection(sectionIdx);
        // Reconstruct messages from answers
        const reconstructedMessages = [];
        Object.entries(savedProgress.answers || {}).forEach(([key, value]) => {
          const [sectionId, qIdx] = key.split('_q');
          const section = INTERVIEW_SECTIONS.find(s => s.id === sectionId);
          if (section && value) {
            reconstructedMessages.push({
              role: 'user',
              content: value,
              timestamp: new Date()
            });
          }
        });
        if (reconstructedMessages.length > 0) {
          setMessages(prev => [...prev, ...reconstructedMessages]);
        }
      }
    }
  }, [savedProgress]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-save progress
  useEffect(() => {
    if (onSaveProgress && Object.keys(answers).length > 0) {
      onSaveProgress({
        currentSection: INTERVIEW_SECTIONS[currentSection].id,
        completedSections: INTERVIEW_SECTIONS.slice(0, currentSection).map(s => s.id),
        answers,
        savedAt: new Date().toISOString()
      });
    }
  }, [answers, currentSection, onSaveProgress]);

  const handleSendMessage = useCallback(async () => {
    if (!input.trim()) return;

    const userMessage = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    // Save the answer
    const answerKey = `${INTERVIEW_SECTIONS[currentSection].id}_q${currentQuestion}`;
    setAnswers(prev => ({
      ...prev,
      [answerKey]: input.trim()
    }));

    setInput('');
    setIsLoading(true);

    // Determine next question or section
    const section = INTERVIEW_SECTIONS[currentSection];
    const isLastQuestion = currentQuestion >= section.questions.length - 1;
    const isLastSection = currentSection >= INTERVIEW_SECTIONS.length - 1;

    // Simulate AI acknowledgment and next question
    setTimeout(() => {
      let nextMessage;

      if (isLastQuestion && isLastSection) {
        // Extract all answers including the final one
        const allAnswers = { ...answers, [answerKey]: input.trim() };

        // Extract insights from interview answers
        const insights = extractInterviewInsights(allAnswers);
        const summary = generateSummary(allAnswers);

        // Build specialist recommendations message
        const specialistList = insights.recommendedSpecialists
          .filter(s => !['estate_attorney', 'tax_specialist'].includes(s))
          .slice(0, 3)
          .map(s => {
            const names = {
              islamic_scholar: 'Islamic Finance Scholar - for Sharia-compliant inheritance',
              jewish_scholar: 'Jewish Law Scholar - for Halacha inheritance',
              hindu_advisor: 'Hindu Law Advisor - for Hindu succession law',
              christian_advisor: 'Christian Stewardship Advisor - for faith-based planning',
              digital_assets_specialist: 'Digital Assets Specialist - for cryptocurrency planning',
              business_succession_planner: 'Business Succession Planner - for business transitions',
              cross_border_specialist: 'Cross-Border Specialist - for international assets',
              real_estate_specialist: 'Real Estate Specialist - for property planning',
              trust_officer: 'Trust Officer - for trust structures',
              family_wealth_strategist: 'Family Wealth Strategist - for family dynamics',
              philanthropy_advisor: 'Philanthropy Advisor - for charitable giving'
            };
            return `- **${names[s] || s}**`;
          });

        // Interview complete
        nextMessage = {
          role: 'assistant',
          content: `Thank you for sharing all of this information with me. I now have a comprehensive understanding of your situation.

**Here's what I've learned:**
${summary}

${insights.detectedFramework ? `**Detected Framework:** ${insights.detectedFramework.charAt(0).toUpperCase() + insights.detectedFramework.slice(1)} inheritance traditions` : ''}

Based on your responses, I'll now consult with our specialist team to build your personalized estate plan. The advisors I'll be bringing in include:
${specialistList.join('\n')}
- **Estate Planning Attorney** - for legal document structure
- **Tax Specialist** - for tax optimization strategies

**Click "Continue" to watch our advisory team analyze your situation in real-time.**`,
          timestamp: new Date(),
          isComplete: true
        };
        setInterviewComplete(true);
        if (onComplete) {
          onComplete({
            answers: allAnswers,
            summary: summary,
            insights: insights
          });
        }
      } else if (isLastQuestion) {
        // Move to next section
        const nextSection = INTERVIEW_SECTIONS[currentSection + 1];
        nextMessage = {
          role: 'assistant',
          content: `Great, thank you for that insight.

Now let's talk about **${nextSection.title}** ${nextSection.icon}

**${nextSection.questions[0]}**`,
          timestamp: new Date(),
          section: nextSection.id,
          questionIndex: 0
        };
        setCurrentSection(prev => prev + 1);
        setCurrentQuestion(0);
      } else {
        // Next question in current section
        const acknowledgments = [
          'I understand.',
          'Thank you for sharing that.',
          'That\'s helpful to know.',
          'I appreciate you being open about this.',
          'Got it.',
        ];
        const ack = acknowledgments[Math.floor(Math.random() * acknowledgments.length)];

        nextMessage = {
          role: 'assistant',
          content: `${ack}

**${section.questions[currentQuestion + 1]}**`,
          timestamp: new Date(),
          section: section.id,
          questionIndex: currentQuestion + 1
        };
        setCurrentQuestion(prev => prev + 1);
      }

      setMessages(prev => [...prev, nextMessage]);
      setIsLoading(false);
    }, 800);

  }, [input, currentSection, currentQuestion, answers, onComplete]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSkipQuestion = useCallback(() => {
    const section = INTERVIEW_SECTIONS[currentSection];
    const isLastQuestion = currentQuestion >= section.questions.length - 1;
    const isLastSection = currentSection >= INTERVIEW_SECTIONS.length - 1;

    const skipMessage = {
      role: 'user',
      content: '(Skipped)',
      timestamp: new Date(),
      isSkipped: true
    };
    setMessages(prev => [...prev, skipMessage]);

    if (isLastQuestion && isLastSection) {
      setInterviewComplete(true);
      if (onComplete) {
        onComplete({ answers, summary: generateSummary(answers) });
      }
    } else if (isLastQuestion) {
      setCurrentSection(prev => prev + 1);
      setCurrentQuestion(0);
      const nextSection = INTERVIEW_SECTIONS[currentSection + 1];
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `No problem, let's move on.

**${nextSection.title}** ${nextSection.icon}

**${nextSection.questions[0]}**`,
        timestamp: new Date()
      }]);
    } else {
      setCurrentQuestion(prev => prev + 1);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `**${section.questions[currentQuestion + 1]}**`,
        timestamp: new Date()
      }]);
    }
  }, [currentSection, currentQuestion, answers, onComplete]);

  // Progress calculation
  const totalQuestions = INTERVIEW_SECTIONS.reduce((sum, s) => sum + s.questions.length, 0);
  const answeredQuestions = Object.keys(answers).length;
  const progressPercent = Math.round((answeredQuestions / totalQuestions) * 100);

  return (
    <div style={styles.container}>
      {/* Header with Progress */}
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <div style={styles.advisorInfo}>
            <div style={styles.advisorIcon}>👑</div>
            <div>
              <div style={styles.advisorName}>Lead Wealth Advisor</div>
              <div style={styles.advisorRole}>Estate Planning Interview</div>
            </div>
          </div>
          <div style={styles.headerActions}>
            {/* Reset button - shown when interview is complete or has progress */}
            {(interviewComplete || progressPercent > 0) && (
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to restart the interview? All answers will be cleared.')) {
                    // Reset local state
                    setInterviewComplete(false);
                    setCurrentSection(0);
                    setCurrentQuestion(0);
                    setAnswers({});
                    setInput('');
                    // Reset messages to initial welcome
                    setMessages([{
                      role: 'assistant',
                      content: `Welcome! I'm the Lead Wealth Advisor, and I'll be guiding you through our estate planning consultation today.

I'd like to ask you some questions to understand your situation, family dynamics, and goals. This will help me and our team of specialists provide you with the best guidance.

Let's start with understanding your background.

**${INTERVIEW_SECTIONS[0].questions[0]}**`,
                      timestamp: new Date(),
                      section: INTERVIEW_SECTIONS[0].id,
                      questionIndex: 0
                    }]);
                    // Notify parent to clear context
                    if (onReset) onReset();
                  }
                }}
                style={styles.resetButton}
              >
                RESTART
              </button>
            )}
            <div style={styles.progressBadge}>
              {progressPercent}% Complete
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div style={styles.progressContainer}>
          <div style={{ ...styles.progressBar, width: `${progressPercent}%` }} />
        </div>

        {/* Section Indicators */}
        <div style={styles.sectionIndicators}>
          {INTERVIEW_SECTIONS.map((section, idx) => (
            <div
              key={section.id}
              style={{
                ...styles.sectionDot,
                background: idx < currentSection
                  ? '#22c55e'
                  : idx === currentSection
                    ? '#4F46E5'
                    : 'var(--color-border)',
              }}
              title={section.title}
            >
              {section.icon}
            </div>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={styles.messages}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              ...styles.message,
              ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage),
              ...(msg.isSkipped ? styles.skippedMessage : {})
            }}
          >
            <div style={styles.messageContent}>{msg.content}</div>
          </div>
        ))}

        {isLoading && (
          <div style={styles.loadingIndicator}>
            <div style={styles.typingDot} />
            <div style={{ ...styles.typingDot, animationDelay: '0.2s' }} />
            <div style={{ ...styles.typingDot, animationDelay: '0.4s' }} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div style={styles.inputArea}>
        {interviewComplete ? (
          <div style={styles.completeMessage}>
            Interview complete! Proceed to specialists or Build Estate tab.
          </div>
        ) : (
          <>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your response..."
              disabled={isLoading}
              style={styles.input}
              rows={2}
            />
            <div style={styles.inputActions}>
              <button
                onClick={handleSkipQuestion}
                style={styles.skipButton}
                disabled={isLoading}
              >
                SKIP
              </button>
              <button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading}
                style={{
                  ...styles.sendButton,
                  opacity: !input.trim() || isLoading ? 0.5 : 1
                }}
              >
                SEND
              </button>
            </div>
          </>
        )}
      </div>

      {/* Typing animation */}
      <style>{`
        @keyframes typing {
          0%, 100% { opacity: 0.3; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
};

/**
 * Extract framework and detected needs from interview answers
 * Analyzes all answers to identify religious/cultural preferences,
 * asset types, and special concerns that should guide advisor selection
 */
function extractInterviewInsights(answers) {
  const insights = {
    detectedFramework: null,
    detectedJurisdiction: null,
    hasDigitalAssets: false,
    hasBusinessAssets: false,
    hasInternationalAssets: false,
    hasRealEstate: false,
    hasSpecialNeeds: false,
    hasFamilyTensions: false,
    hasCharity: false,
    hasMinors: false,
    recommendedSpecialists: [],
    // Blockchain/wallet data for builder
    blockchain: null,
    network: null,
    ownerAddress: null,
    beneficiaryAddresses: [],
    generateWallets: false
  };

  // Combine all answers into single searchable text
  const allText = Object.values(answers).filter(v => v && typeof v === 'string').join(' ').toLowerCase();

  // Detect religious/cultural framework from explicit mentions
  // Check background_preferences section first (most reliable)
  const religionAnswer = answers['background_preferences_q1'] || '';
  const religionText = religionAnswer.toLowerCase();

  if (religionText.match(/muslim|islamic|sharia|islam|faraid|quran|sunni|shia|hanafi|maliki|shafi|hanbali/)) {
    insights.detectedFramework = 'islamic';
    insights.recommendedSpecialists.push('islamic_scholar');
  } else if (religionText.match(/jewish|jew|halacha|halakha|torah|yerusha|bechor|orthodox|conservative|reform/)) {
    insights.detectedFramework = 'jewish';
    insights.recommendedSpecialists.push('jewish_scholar');
  } else if (religionText.match(/hindu|hinduism|mitakshara|dayabhaga|huf|vedic/)) {
    insights.detectedFramework = 'hindu';
    insights.recommendedSpecialists.push('hindu_advisor');
  } else if (religionText.match(/christian|catholic|protestant|baptist|methodist|lutheran|biblical|stewardship/)) {
    insights.detectedFramework = 'christian';
    insights.recommendedSpecialists.push('christian_advisor');
  } else if (religionText.match(/chinese|confucian|filial|ancestral|traditional chinese/)) {
    insights.detectedFramework = 'chinese';
    insights.recommendedSpecialists.push('chinese_advisor');
  } else if (religionText.match(/japanese|shinto|buddhist japan/)) {
    insights.detectedFramework = 'japanese';
    insights.recommendedSpecialists.push('japanese_advisor');
  } else if (religionText.match(/african|ubuntu|customary/)) {
    insights.detectedFramework = 'african-customary';
    insights.recommendedSpecialists.push('african_customary_advisor');
  } else if (religionText.match(/indigenous|tribal|native/)) {
    insights.detectedFramework = 'indigenous';
    insights.recommendedSpecialists.push('indigenous_advisor');
  } else if (religionText.match(/secular|modern|no religio|non-religio|atheist|agnostic/)) {
    insights.detectedFramework = 'secular';
    insights.recommendedSpecialists.push('secular_advisor');
  }

  // Fallback: scan all text for framework keywords if not detected from religion question
  if (!insights.detectedFramework) {
    if (allText.match(/muslim|islamic|sharia|faraid|quran/)) {
      insights.detectedFramework = 'islamic';
      insights.recommendedSpecialists.push('islamic_scholar');
    } else if (allText.match(/jewish|halacha|torah|yerusha|bechor/)) {
      insights.detectedFramework = 'jewish';
      insights.recommendedSpecialists.push('jewish_scholar');
    } else if (allText.match(/hindu|mitakshara|dayabhaga|huf/)) {
      insights.detectedFramework = 'hindu';
      insights.recommendedSpecialists.push('hindu_advisor');
    } else if (allText.match(/christian|biblical|stewardship|tithe/)) {
      insights.detectedFramework = 'christian';
      insights.recommendedSpecialists.push('christian_advisor');
    }
  }

  // Detect jurisdiction from background section
  const jurisdictionAnswer = answers['background_preferences_q0'] || '';
  if (jurisdictionAnswer) {
    insights.detectedJurisdiction = jurisdictionAnswer;
  }

  // Detect international assets from background section
  const internationalAnswer = answers['background_preferences_q3'] || '';
  if (internationalAnswer.toLowerCase().match(/yes|multiple|abroad|overseas|foreign|international/)) {
    insights.hasInternationalAssets = true;
    insights.recommendedSpecialists.push('cross_border_specialist');
  }

  // Detect asset types from assets_overview section and all text
  if (allText.match(/crypto|bitcoin|btc|ethereum|eth|nft|digital asset|blockchain|wallet|defi|token/)) {
    insights.hasDigitalAssets = true;
    insights.recommendedSpecialists.push('digital_assets_specialist');
  }

  if (allText.match(/business|company|startup|llc|corporation|partner|founder|equity|shares|stock option/)) {
    insights.hasBusinessAssets = true;
    insights.recommendedSpecialists.push('business_succession_planner');
  }

  if (allText.match(/real estate|property|properties|house|home|land|rental|apartment|condo/)) {
    insights.hasRealEstate = true;
    insights.recommendedSpecialists.push('real_estate_specialist');
  }

  if (allText.match(/international|abroad|overseas|multiple countr|foreign|offshore/)) {
    insights.hasInternationalAssets = true;
    if (!insights.recommendedSpecialists.includes('cross_border_specialist')) {
      insights.recommendedSpecialists.push('cross_border_specialist');
    }
  }

  // Detect special concerns
  if (allText.match(/special needs|disabled|disability|incapacit|mental|care|guardian/)) {
    insights.hasSpecialNeeds = true;
    insights.recommendedSpecialists.push('trust_officer');
  }

  if (allText.match(/tension|conflict|estranged|difficult|strained|fight|dispute|disagree/)) {
    insights.hasFamilyTensions = true;
    insights.recommendedSpecialists.push('family_wealth_strategist');
  }

  if (allText.match(/charit|donation|foundation|philanthrop|give back|non-?profit|cause/)) {
    insights.hasCharity = true;
    insights.recommendedSpecialists.push('philanthropy_advisor');
  }

  if (allText.match(/minor|child|kid|young|under 18|teenager|infant|baby/)) {
    insights.hasMinors = true;
    if (!insights.recommendedSpecialists.includes('trust_officer')) {
      insights.recommendedSpecialists.push('trust_officer');
    }
  }

  // Always include estate_attorney and tax_specialist for comprehensive planning
  if (!insights.recommendedSpecialists.includes('estate_attorney')) {
    insights.recommendedSpecialists.push('estate_attorney');
  }
  if (!insights.recommendedSpecialists.includes('tax_specialist')) {
    insights.recommendedSpecialists.push('tax_specialist');
  }

  // Remove duplicates and maintain order
  insights.recommendedSpecialists = [...new Set(insights.recommendedSpecialists)];

  // Parse blockchain setup section
  const blockchainAnswer = (answers['blockchain_setup_q0'] || '').toLowerCase();
  const ownerWalletAnswer = answers['blockchain_setup_q1'] || '';
  const beneficiaryWalletsAnswer = answers['blockchain_setup_q2'] || '';
  const generateWalletsAnswer = (answers['blockchain_setup_q3'] || '').toLowerCase();

  // Detect blockchain type and network
  if (blockchainAnswer) {
    if (blockchainAnswer.match(/solana|sol/i)) {
      insights.blockchain = 'solana';
      insights.network = 'solana';
    } else if (blockchainAnswer.match(/polygon|matic/i)) {
      insights.blockchain = 'evm';
      insights.network = 'polygon';
    } else if (blockchainAnswer.match(/base/i)) {
      insights.blockchain = 'evm';
      insights.network = 'base';
    } else if (blockchainAnswer.match(/avalanche|avax/i)) {
      insights.blockchain = 'evm';
      insights.network = 'avalanche';
    } else if (blockchainAnswer.match(/ethereum|eth/i)) {
      insights.blockchain = 'evm';
      insights.network = 'ethereum';
    } else if (blockchainAnswer.match(/multiple|several|different/i)) {
      // Default to Ethereum if multiple
      insights.blockchain = 'evm';
      insights.network = 'ethereum';
    }
  }

  // Extract owner wallet address
  const evmAddressRegex = /0x[a-fA-F0-9]{40}/g;
  const solanaAddressRegex = /[1-9A-HJ-NP-Za-km-z]{32,44}/g;

  if (ownerWalletAnswer) {
    const evmMatch = ownerWalletAnswer.match(evmAddressRegex);
    const solMatch = ownerWalletAnswer.match(solanaAddressRegex);

    if (evmMatch && evmMatch[0]) {
      insights.ownerAddress = evmMatch[0];
      if (!insights.blockchain) insights.blockchain = 'evm';
    } else if (solMatch && solMatch[0] && insights.blockchain === 'solana') {
      insights.ownerAddress = solMatch[0];
    }
  }

  // Extract beneficiary wallet addresses
  if (beneficiaryWalletsAnswer) {
    // Try to parse "Name - 0x..." format
    const lines = beneficiaryWalletsAnswer.split(/[\n,;]+/);
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Match patterns like "Sarah - 0x1234..." or "Ahmed: 0x5678..."
      const match = trimmed.match(/^([^-:]+)[-:]\s*(0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})/);
      if (match) {
        insights.beneficiaryAddresses.push({
          name: match[1].trim(),
          address: match[2].trim()
        });
      } else {
        // Just extract any address and associate with generic name
        const evmMatch = trimmed.match(evmAddressRegex);
        const solMatch = trimmed.match(solanaAddressRegex);
        if (evmMatch) {
          // Try to extract name before the address
          const namePart = trimmed.split(evmMatch[0])[0].replace(/[-:,]/g, '').trim();
          insights.beneficiaryAddresses.push({
            name: namePart || `Beneficiary ${insights.beneficiaryAddresses.length + 1}`,
            address: evmMatch[0]
          });
        } else if (solMatch && insights.blockchain === 'solana') {
          const namePart = trimmed.split(solMatch[0])[0].replace(/[-:,]/g, '').trim();
          insights.beneficiaryAddresses.push({
            name: namePart || `Beneficiary ${insights.beneficiaryAddresses.length + 1}`,
            address: solMatch[0]
          });
        }
      }
    });
  }

  // Check if user wants wallet generation
  insights.generateWallets = generateWalletsAnswer.match(/yes|yeah|sure|please|ok|generate/i) !== null;

  return insights;
}

/**
 * Generate a comprehensive summary from collected answers
 */
function generateSummary(answers, lastAnswer, lastKey) {
  const allAnswers = lastAnswer && lastKey
    ? { ...answers, [lastKey]: lastAnswer }
    : answers;

  const lines = [];

  // Helper to get first non-empty answer from a section
  const getFirstAnswer = (prefix) => {
    const sectionAnswers = Object.entries(allAnswers)
      .filter(([k, v]) => k.startsWith(prefix) && v && v.trim())
      .map(([, v]) => v);
    return sectionAnswers[0] || null;
  };

  // Helper to truncate with ellipsis
  const truncate = (text, maxLen = 150) => {
    if (!text) return '';
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen).trim() + '...';
  };

  // Background & Preferences
  const jurisdiction = getFirstAnswer('background_preferences_q0');
  const religion = getFirstAnswer('background_preferences_q1');
  if (jurisdiction || religion) {
    let bgLine = '**Background**: ';
    if (jurisdiction) bgLine += `Located in ${truncate(jurisdiction, 50)}. `;
    if (religion) bgLine += `${truncate(religion, 100)}`;
    lines.push(bgLine.trim());
  }

  // Family
  const familyAnswer = getFirstAnswer('family_dynamics');
  if (familyAnswer) {
    lines.push(`**Family**: ${truncate(familyAnswer)}`);
  }

  // Values
  const valuesAnswer = getFirstAnswer('values_legacy');
  if (valuesAnswer) {
    lines.push(`**Values**: ${truncate(valuesAnswer)}`);
  }

  // Concerns
  const concernAnswer = getFirstAnswer('specific_concerns');
  if (concernAnswer) {
    lines.push(`**Concerns**: ${truncate(concernAnswer)}`);
  }

  // Health
  const healthAnswer = getFirstAnswer('health_incapacity');
  if (healthAnswer) {
    lines.push(`**Health Planning**: ${truncate(healthAnswer)}`);
  }

  // Assets
  const assetAnswer = getFirstAnswer('assets_overview');
  if (assetAnswer) {
    lines.push(`**Assets**: ${truncate(assetAnswer)}`);
  }

  return lines.join('\n') || 'Interview data collected.';
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    maxHeight: '100%',
    background: 'var(--color-bg)',
    fontFamily: '"Press Start 2P", monospace',
  },
  header: {
    padding: 16,
    borderBottom: '2px solid var(--color-border)',
    background: 'rgba(79, 70, 229, 0.1)',
  },
  headerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  advisorInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  advisorIcon: {
    fontSize: 24,
  },
  advisorName: {
    fontSize: 10,
    color: 'var(--color-text)',
  },
  advisorRole: {
    fontSize: 8,
    color: 'var(--color-text-muted)',
    marginTop: 2,
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  resetButton: {
    padding: '4px 10px',
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid rgba(239, 68, 68, 0.5)',
    borderRadius: 4,
    color: '#ef4444',
    fontSize: 7,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  progressBadge: {
    padding: '4px 10px',
    background: 'rgba(79, 70, 229, 0.3)',
    borderRadius: 4,
    color: '#a5b4fc',
    fontSize: 8,
  },
  progressContainer: {
    height: 4,
    background: 'var(--color-surface)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    background: 'linear-gradient(90deg, #4F46E5, #6366F1)',
    transition: 'width 0.3s ease',
  },
  sectionIndicators: {
    display: 'flex',
    gap: 8,
    justifyContent: 'center',
  },
  sectionDot: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    transition: 'all 0.3s ease',
  },
  messages: {
    flex: 1,
    padding: 16,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  message: {
    maxWidth: '90%',
    padding: '12px 16px',
    borderRadius: 8,
    fontSize: 10,
    lineHeight: 1.6,
  },
  userMessage: {
    alignSelf: 'flex-end',
    background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
    color: '#fff',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)',
  },
  skippedMessage: {
    opacity: 0.5,
    fontStyle: 'italic',
  },
  messageContent: {
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
  },
  loadingIndicator: {
    display: 'flex',
    gap: 4,
    padding: 12,
    alignSelf: 'flex-start',
  },
  typingDot: {
    width: 8,
    height: 8,
    background: 'var(--color-text-muted)',
    borderRadius: '50%',
    animation: 'typing 1s ease-in-out infinite',
  },
  inputArea: {
    padding: 16,
    borderTop: '2px solid var(--color-border)',
    background: 'var(--color-bg)',
  },
  input: {
    width: '100%',
    padding: '12px 14px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 8,
    color: 'var(--color-text)',
    fontSize: 10,
    fontFamily: '"Press Start 2P", monospace',
    resize: 'none',
    outline: 'none',
    marginBottom: 10,
  },
  inputActions: {
    display: 'flex',
    gap: 10,
    justifyContent: 'flex-end',
  },
  skipButton: {
    padding: '10px 16px',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: 4,
    color: 'var(--color-text-muted)',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
  },
  sendButton: {
    padding: '10px 20px',
    background: 'linear-gradient(180deg, #4F46E5, #4338CA)',
    border: 'none',
    borderRadius: 4,
    color: '#fff',
    fontSize: 8,
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  completeMessage: {
    textAlign: 'center',
    color: '#22c55e',
    fontSize: 10,
    padding: 16,
  },
};

export default LeadAdvisorInterview;
