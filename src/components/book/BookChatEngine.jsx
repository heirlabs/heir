import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Send, BookOpen, ChevronRight, ShoppingBag, ArrowLeft, Camera, Plus, Trash2, Check, Save, SkipForward, Printer, Sparkles, Loader2 } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';
import BookPrivacyFooter from './BookPrivacyFooter';
import BookSaveForLater from './BookSaveForLater';
import EstateImportPanel from './EstateImportPanel';
import { estimateRemainingMinutes } from '../../utils/memoirBook';

const PART_LABELS = {
  1: 'About Me',
  2: 'My Stories',
  3: 'Letters to My Loved Ones',
  4: 'Final Wishes',
  5: 'Estate & Legal',
  6: 'Reflections & Closing',
};

const BookChatEngine = ({
  session, steps, updateSession, updateNestedSession,
  markStepSkipped, markStepBlankPrint, onOpenSaveForLater, onComplete, flushPendingSaves
}) => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showSkipMenu, setShowSkipMenu] = useState(false);
  const [showInlineSave, setShowInlineSave] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const activeSteps = useMemo(() => {
    if (!steps?.length) return [];
    return steps.filter(step => {
      if (!step.condition) return true;
      switch (step.condition) {
        case 'hasPartner': return session?.hasPartner === true;
        case 'hasChildren': return session?.hasChildren === true;
        case 'hasGrandchildren': return session?.hasGrandchildren === true;
        case 'finalWishesIncluded': return session?.finalWishesIncluded === true;
        case 'estateIncluded': return session?.estateIncluded === true;
        default: return true;
      }
    });
  }, [steps, session?.hasPartner, session?.hasChildren, session?.hasGrandchildren, session?.finalWishesIncluded, session?.estateIncluded]);

  const currentStep = activeSteps[currentStepIndex];

  const completedStepIds = useMemo(() => {
    if (!session?.completedSteps || !activeSteps.length) return new Set();
    return new Set(
      (session.completedSteps || []).map(idx => activeSteps[idx - 1]?.id).filter(Boolean)
    );
  }, [session?.completedSteps, activeSteps]);

  const progressPercent = activeSteps.length > 0
    ? Math.round(((currentStepIndex + 1) / activeSteps.length) * 100)
    : 0;

  useEffect(() => {
    if (session?.currentStep && session.currentStep > 1 && activeSteps.length > 0) {
      const idx = Math.min(session.currentStep - 1, activeSteps.length - 1);
      setCurrentStepIndex(idx);
    }
  }, [activeSteps.length]);

  useEffect(() => {
    if (!activeSteps.length || !currentStep) return;
    const greeting = buildGreetingForStep(currentStep, session);
    if (messages.length === 0) {
      setMessages([{ role: 'assistant', content: greeting, timestamp: new Date() }]);
    }
  }, [activeSteps.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  function buildGreetingForStep(step, sess) {
    const name = sess?.personalInfo?.fullName;
    if (!step) return "Hello! I'm **Legacy**, your personal memoir guide. Let's create a beautiful book of your life story together.";

    if (step.type === 'welcome') {
      return name
        ? `Welcome back, ${name}! I'm **Legacy**, your memoir guide. Your story is taking shape beautifully. Let's continue where we left off.`
        : "Hello! I'm **Legacy**, your personal memoir guide. I'm here to help you create a beautiful printed book of your life story — through conversation.\n\nLet's begin! Click **Continue** below to get started.";
    }
    if (step.type === 'interlude') {
      return `**${step.title}**\n\n${step.message || step.subtitle}`;
    }
    if (step.type === 'story' || step.type === 'letter' || step.type === 'text') {
      return `**${step.title}**\n\n${step.primary || step.subtitle}`;
    }
    return `**${step.title}**\n\n${step.subtitle || ''}`;
  }

  const goToStep = useCallback((index) => {
    if (index < 0 || index >= activeSteps.length) return;
    setCurrentStepIndex(index);
    updateSession({ currentStep: index + 1 });
    const step = activeSteps[index];
    const greeting = buildGreetingForStep(step, session);
    setMessages([{ role: 'assistant', content: greeting, timestamp: new Date() }]);
    setInput('');
    setShowSidebar(false);
  }, [activeSteps, session, updateSession]);

  const goNext = useCallback(() => {
    const completedSteps = [...new Set([...(session?.completedSteps || []), currentStepIndex + 1])];
    updateSession({ completedSteps });

    if (currentStepIndex < activeSteps.length - 1) {
      goToStep(currentStepIndex + 1);
    } else if (typeof onComplete === 'function') {
      onComplete();
    }
  }, [currentStepIndex, activeSteps.length, session?.completedSteps, updateSession, goToStep, onComplete]);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isLoading || !session?.sessionId) return;

    const userMessage = { role: 'user', content: input.trim(), timestamp: new Date() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const chatHistory = updatedMessages.slice(-20).map(m => ({ role: m.role, content: m.content }));

    const res = await fetch(API.MEMOIR_BOOK_CHAT, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        sessionId: session.sessionId,
        message: userMessage.content,
        chatHistory,
        currentStepId: currentStep?.id
      })
    }).catch(() => null);

    if (res && res.ok) {
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message.content,
        timestamp: new Date()
      }]);
      if (data.topicComplete) {
        goNext();
      }
    } else if (res) {
      const err = await res.json().catch(() => ({}));
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: err.error || 'Something went wrong. Please try again.',
        timestamp: new Date(),
        isError: true
      }]);
    } else {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Connection error. Please check your internet and try again.',
        timestamp: new Date(),
        isError: true
      }]);
    }

    setIsLoading(false);
    inputRef.current?.focus();
  }, [input, isLoading, messages, session?.sessionId, currentStep, goNext]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleExit = async () => {
    if (typeof flushPendingSaves === 'function') {
      await flushPendingSaves();
    }
    navigate('/dashboard?section=memoir');
  };

  const handleSkip = useCallback((mode) => {
    if (!currentStep) return;
    if (mode === 'blank_print') {
      markStepBlankPrint?.(currentStep.id, currentStep.category);
    } else {
      markStepSkipped?.(currentStep.id);
    }
    setShowSkipMenu(false);
    if (currentStepIndex < activeSteps.length - 1) {
      goToStep(currentStepIndex + 1);
    }
  }, [currentStep, currentStepIndex, activeSteps.length, goToStep, markStepBlankPrint, markStepSkipped]);

  const estimatedMinutes = useMemo(() => estimateRemainingMinutes(session, activeSteps), [session, activeSteps]);
  const skippable = currentStep && !['welcome', 'interlude', 'checkout'].includes(currentStep.type);
  const canHaveBlank = skippable && Boolean(currentStep?.category);

  const renderMarkdown = (text) => {
    if (!text) return '';
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>');
  };

  const isConversationalStep = currentStep && ['story', 'letter', 'text', 'reflections'].includes(currentStep.type);
  const isStructuredStep = currentStep && ['info', 'photo', 'branch', 'cover', 'checkout', 'timeline', 'final-wishes', 'estate'].includes(currentStep.type);
  const showTextInput = isConversationalStep;

  const sidebarSteps = useMemo(() => {
    const groups = {};
    activeSteps.forEach((step, idx) => {
      const partKey = step.part || 0;
      if (!groups[partKey]) groups[partKey] = [];
      groups[partKey].push({ ...step, _idx: idx });
    });
    return groups;
  }, [activeSteps]);

  if (showCheckout) {
    return (
      <div style={styles.page}>
        <div style={styles.topBar}>
          <button type="button" onClick={() => setShowCheckout(false)} style={styles.iconBtn}>
            <ArrowLeft size={20} />
          </button>
          <span style={styles.topTitleText}>Order Your Book</span>
          <div style={{ width: 36 }} />
        </div>
        <div style={styles.checkoutContainer}>
          <CheckoutInline session={session} updateSession={updateSession} updateNestedSession={updateNestedSession} />
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.progressContainer}>
        <div style={{ ...styles.progressBar, width: `${progressPercent}%` }} />
      </div>

      <div style={styles.topBar}>
        <button type="button" onClick={handleExit} style={styles.iconBtn} aria-label="Save and exit">
          <X size={20} />
        </button>
        <button type="button" onClick={() => setShowSidebar(!showSidebar)} style={styles.topTitleBtn}>
          <BookOpen size={16} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180, whiteSpace: 'nowrap' }}>
            {currentStep?.title || 'Your Story'}
          </span>
          <span style={styles.progressChip}>{currentStepIndex + 1}/{activeSteps.length}</span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          {estimatedMinutes > 0 && (
            <span style={styles.timeChip} title="Approximate remaining time">~{estimatedMinutes}m</span>
          )}
          <button type="button" onClick={() => (onOpenSaveForLater ? onOpenSaveForLater() : setShowInlineSave(true))} style={styles.iconBtn} aria-label="Save for later">
            <Save size={18} />
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            style={styles.iconBtn}
            aria-label="Preview book"
            title="Live preview"
          >
            <Sparkles size={18} />
          </button>
          {completedStepIds.size >= 5 || session?.bookMode === 'blank_workbook' ? (
            <button type="button" onClick={() => setShowCheckout(true)} style={styles.orderBtn} aria-label="Open order screen">
              <ShoppingBag size={16} />
            </button>
          ) : <div style={{ width: 24 }} />}
        </div>
      </div>

      {showSidebar && (
        <>
          <div style={styles.sidebarOverlay} onClick={() => setShowSidebar(false)} />
          <div style={styles.sidebar}>
            <h3 style={styles.sidebarTitle}>Your Book Chapters</h3>
            {Object.entries(sidebarSteps).map(([partKey, stepsInPart]) => (
              <div key={partKey}>
                {partKey !== '0' && PART_LABELS[partKey] && (
                  <div style={styles.partLabel}>Part {partKey}: {PART_LABELS[partKey]}</div>
                )}
                {stepsInPart.map(step => {
                  const isDone = completedStepIds.has(step.id);
                  const isCurrent = step._idx === currentStepIndex;
                  if (step.type === 'interlude') return null;
                  return (
                    <button key={step.id} type="button" onClick={() => goToStep(step._idx)}
                      style={{
                        ...styles.topicItem,
                        background: isCurrent ? 'rgba(207,181,59,0.12)' : 'transparent',
                        borderLeft: isCurrent ? '3px solid #cfb53b' : '3px solid transparent'
                      }}>
                      <span style={{
                        ...styles.topicDot,
                        background: isDone ? '#cfb53b' : isCurrent ? 'rgba(207,181,59,0.4)' : 'rgba(120,120,128,0.3)'
                      }}>
                        {isDone && <Check size={12} color="#000" />}
                      </span>
                      <span style={{ color: isDone ? 'rgba(235,235,245,0.45)' : '#fff', fontSize: '0.85rem', flex: 1 }}>
                        {step.title}
                      </span>
                      {isCurrent && <ChevronRight size={14} color="#cfb53b" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}

      <div ref={scrollRef} style={styles.messagesContainer}>
        {currentStep && (currentStep.type === 'welcome' || currentStep.type === 'interlude') ? (
          <div style={styles.heroContainer}>
            <div style={styles.heroAvatar}>L</div>
            <h2 style={styles.heroTitle}>{currentStep.title}</h2>
            <div style={styles.heroText} dangerouslySetInnerHTML={{ __html: renderMarkdown(
              currentStep.type === 'welcome'
                ? (session?.personalInfo?.fullName
                    ? `Welcome back, **${session.personalInfo.fullName}**! I'm Legacy, your memoir guide. Your story is taking shape beautifully.`
                    : "I'm **Legacy**, your personal memoir guide. I'm here to help you create a beautiful printed book of your life story — through conversation.\n\nClick **Continue** below to get started.")
                : (currentStep.message || currentStep.subtitle || '')
            ) }} />
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div key={i} style={{
                ...styles.messageBubble,
                ...(msg.role === 'user' ? styles.userBubble : styles.assistantBubble),
                ...(msg.isError ? styles.errorBubble : {})
              }}>
                {msg.role === 'assistant' && (
                  <div style={styles.avatarRow}>
                    <div style={styles.avatar}>L</div>
                    <span style={styles.avatarName}>Legacy</span>
                  </div>
                )}
                <div style={styles.messageText} dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
              </div>
            ))}

            {currentStep && isStructuredStep && (
              <div style={{ ...styles.messageBubble, ...styles.assistantBubble, maxWidth: '100%' }}>
                <InlineStepCard step={currentStep} session={session} updateSession={updateSession}
                  updateNestedSession={updateNestedSession} onComplete={goNext} />
              </div>
            )}

            {currentStep && currentStep.type === 'story' && currentStep.secondary?.length > 0 && (
              <div style={styles.secondaryPromptsCard}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'rgba(207,181,59,0.7)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Additional prompts to consider
                </div>
                {currentStep.secondary.map((sp, i) => (
                  <div key={i} style={{ fontSize: '0.95rem', color: 'rgba(235,235,245,0.6)', padding: '0.5rem 0', borderBottom: i < currentStep.secondary.length - 1 ? '1px solid rgba(84,84,88,0.2)' : 'none' }}>
                    {sp.prompt}
                  </div>
                ))}
              </div>
            )}

            {isLoading && (
              <div style={{ ...styles.messageBubble, ...styles.assistantBubble }}>
                <div style={styles.avatarRow}>
                  <div style={styles.avatar}>L</div>
                  <span style={styles.avatarName}>Legacy</span>
                </div>
                <div style={styles.typingIndicator}>
                  <span style={styles.typingDot} />
                  <span style={{ ...styles.typingDot, animationDelay: '0.15s' }} />
                  <span style={{ ...styles.typingDot, animationDelay: '0.3s' }} />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div style={styles.bottomBar}>
        {showTextInput && (
          <div style={styles.inputWrapper}>
            <textarea ref={inputRef} style={styles.input} value={input}
              onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
              placeholder="Share your story..." rows={2} disabled={isLoading} />
            <button type="button" onClick={sendMessage} disabled={!input.trim() || isLoading}
              style={{ ...styles.sendBtn, opacity: (!input.trim() || isLoading) ? 0.3 : 1 }}>
              <Send size={20} />
            </button>
          </div>
        )}
        <div style={styles.navRow}>
          <button type="button" onClick={() => goToStep(currentStepIndex - 1)}
            disabled={currentStepIndex === 0}
            style={{ ...styles.navBtn, opacity: currentStepIndex === 0 ? 0.3 : 1 }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', position: 'relative' }}>
            {skippable && (
              <button type="button" onClick={() => setShowSkipMenu(prev => !prev)} style={styles.skipBtn} aria-label="Skip section">
                <SkipForward size={14} /> Skip
              </button>
            )}
            {showSkipMenu && (
              <div style={styles.skipMenu} role="menu">
                <button type="button" style={styles.skipMenuItem} onClick={() => handleSkip('skipped')}>
                  <SkipForward size={14} />
                  <div>
                    <p style={styles.skipMenuLabel}>Skip & omit</p>
                    <p style={styles.skipMenuHint}>Section won't appear in the book.</p>
                  </div>
                </button>
                {canHaveBlank && (
                  <button type="button" style={styles.skipMenuItem} onClick={() => handleSkip('blank_print')}>
                    <Printer size={14} />
                    <div>
                      <p style={styles.skipMenuLabel}>Print as blank pages</p>
                      <p style={styles.skipMenuHint}>Include the heading and lined pages.</p>
                    </div>
                  </button>
                )}
              </div>
            )}
            <button type="button" onClick={goNext} style={styles.navBtnPrimary}>
              {currentStepIndex === activeSteps.length - 1 ? 'Finish' : 'Continue'} <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <BookPrivacyFooter compact />

      {showInlineSave && (
        <div style={styles.saveOverlay} role="dialog" aria-modal="true">
          <div style={{ width: '100%', maxWidth: 480 }}>
            <BookSaveForLater
              session={session}
              updateSession={updateSession}
              onClose={() => setShowInlineSave(false)}
            />
          </div>
        </div>
      )}

      {showPreview && (
        <BookPreviewOverlay session={session} onClose={() => setShowPreview(false)} />
      )}

      <style>{`
        @keyframes pulse { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
};

const InlineStepCard = ({ step, session, updateSession, updateNestedSession, onComplete }) => {
  if (step.type === 'info') return <PersonalInfoCard step={step} session={session} updateNestedSession={updateNestedSession} />;
  if (step.type === 'photo' || step.type === 'cover-media') {
    return <CoverMediaCard step={step} session={session} updateSession={updateSession} updateNestedSession={updateNestedSession} />;
  }
  if (step.type === 'branch') return <BranchCard step={step} session={session} updateSession={updateSession} onComplete={onComplete} />;
  if (step.type === 'timeline') return <TimelineCard step={step} session={session} updateNestedSession={updateNestedSession} />;
  if (step.type === 'cover') return <CoverCard step={step} session={session} updateNestedSession={updateNestedSession} />;
  if (step.type === 'checkout') return <CheckoutInline session={session} updateSession={updateSession} updateNestedSession={updateNestedSession} />;
  if (step.type === 'final-wishes') return <FinalWishesCard step={step} session={session} updateNestedSession={updateNestedSession} />;
  if (step.type === 'estate') return <EstateCard step={step} session={session} updateNestedSession={updateNestedSession} />;
  if (step.type === 'preview') return <PreviewCard session={session} />;
  return null;
};

const BookPreviewOverlay = ({ session, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const fetchPreview = async () => {
      if (!session?.sessionId) {
        setError('Save your draft first — the preview needs a server-backed session.');
        setLoading(false);
        return;
      }
      const headers = await CsrfService.getHeaders().catch(() => ({}));
      const response = await fetch(API.MEMOIR_BOOK_PREVIEW, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ sessionId: session.sessionId })
      }).catch(() => null);
      if (cancelled) return;
      if (response?.ok) {
        const data = await response.json();
        setPreviewUrl(data.previewUrl);
        setPageCount(data.pageCount || 0);
      } else {
        const errBody = response ? await response.json().catch(() => ({})) : {};
        setError(errBody.error || 'Preview unavailable right now. Try again in a moment.');
      }
      setLoading(false);
    };
    fetchPreview();
    return () => { cancelled = true; };
  }, [session?.sessionId]);

  return (
    <div style={previewOverlayStyles.overlay} role="dialog" aria-modal="true">
      <div style={previewOverlayStyles.panel}>
        <div style={previewOverlayStyles.header}>
          <h3 style={previewOverlayStyles.title}>Live preview</h3>
          <button type="button" onClick={onClose} style={previewOverlayStyles.closeBtn}><X size={18} /></button>
        </div>
        {loading && (
          <div style={previewOverlayStyles.loading}>
            <Loader2 size={28} className="spin" />
            <p style={previewOverlayStyles.loadingText}>Building your preview from current answers…</p>
          </div>
        )}
        {!loading && error && (
          <div style={previewOverlayStyles.errorBox}>{error}</div>
        )}
        {!loading && previewUrl && (
          <>
            <iframe
              title="Book preview"
              src={previewUrl}
              style={previewOverlayStyles.iframe}
            />
            <p style={previewOverlayStyles.note}>
              Preview is watermarked. {pageCount > 0 && <>This preview is {pageCount} pages.</>} Final printed book is full-color, full-quality.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

const PreviewCard = ({ session }) => {
  const [opened, setOpened] = useState(false);
  if (!opened) {
    return (
      <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
        <p style={cardS.label}>Preview your book</p>
        <p style={{ fontSize: '0.85rem', color: 'rgba(235,235,245,0.6)', marginBottom: '1rem' }}>
          Generate a watermarked PDF preview of how your book will look so far.
        </p>
        <button type="button" onClick={() => setOpened(true)} style={cardS.goldButton}>
          Generate preview
        </button>
      </div>
    );
  }
  return <BookPreviewOverlay session={session} onClose={() => setOpened(false)} />;
};

const previewOverlayStyles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 980,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
  },
  panel: {
    width: '100%', maxWidth: 820, height: '90vh', background: 'rgba(20,20,22,0.98)',
    borderRadius: 16, border: '1px solid rgba(84,84,88,0.45)', display: 'flex',
    flexDirection: 'column', overflow: 'hidden'
  },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1.1rem', borderBottom: '1px solid rgba(84,84,88,0.35)' },
  title: { margin: 0, color: '#fff', fontSize: '1rem' },
  closeBtn: { background: 'none', border: 'none', color: 'rgba(235,235,245,0.65)', cursor: 'pointer' },
  iframe: { width: '100%', flex: 1, border: 'none', background: '#fff' },
  loading: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', gap: '0.75rem' },
  loadingText: { fontSize: '0.85rem', color: 'rgba(235,235,245,0.65)', margin: 0 },
  errorBox: {
    margin: '1rem', padding: '1rem', borderRadius: 10, background: 'rgba(248,113,113,0.12)',
    border: '1px solid rgba(248,113,113,0.35)', color: '#fecaca', fontSize: '0.85rem'
  },
  note: { fontSize: '0.75rem', color: 'rgba(235,235,245,0.55)', padding: '0.6rem 1rem', margin: 0, borderTop: '1px solid rgba(84,84,88,0.3)' }
};

const PersonalInfoCard = ({ step, session, updateNestedSession }) => {
  const info = session?.personalInfo || {};
  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {step.fields?.map(field => (
          <div key={field.key}>
            <label style={cardS.fieldLabel}>{field.label}{field.required && ' *'}</label>
            <input type={field.type === 'date' ? 'date' : 'text'} style={cardS.input}
              value={info[field.key] || ''}
              onChange={e => updateNestedSession(`personalInfo.${field.key}`, e.target.value)}
              placeholder={field.label} />
          </div>
        ))}
      </div>
      <div style={{ marginTop: '1rem' }}>
        <p style={cardS.fieldLabel}>A few quick questions to personalize your book:</p>
        {[
          { key: 'hasPartner', label: 'Do you have a spouse or partner?' },
          { key: 'hasChildren', label: 'Do you have children?' },
          { key: 'hasGrandchildren', label: 'Do you have grandchildren?' }
        ].map(q => (
          <div key={q.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0' }}>
            <span style={{ fontSize: '0.85rem' }}>{q.label}</span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[true, false].map(val => (
                <button key={String(val)} type="button"
                  onClick={() => updateNestedSession(q.key, val)}
                  style={{
                    padding: '0.3rem 0.7rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.8rem',
                    background: session?.[q.key] === val ? 'rgba(207,181,59,0.25)' : 'rgba(120,120,128,0.2)',
                    color: session?.[q.key] === val ? '#cfb53b' : 'rgba(235,235,245,0.60)'
                  }}>
                  {val ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const CoverMediaCard = ({ step, session, updateSession, updateNestedSession }) => {
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [aiPrompt, setAiPrompt] = useState(session?.personalInfo?.coverPhotoAiPrompt || '');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState(null);
  const coverPhotoUrl = session?.personalInfo?.coverPhotoUrl;
  const focalX = session?.personalInfo?.coverPhotoFocalX ?? 0.5;
  const focalY = session?.personalInfo?.coverPhotoFocalY ?? 0.5;
  const fitMode = session?.personalInfo?.coverPhotoFitMode || 'cover';
  const aiOptIn = session?.privacyAck?.aiImageryOptIn;

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setUploadError('Photo must be under 10MB.'); return; }
    setUploading(true); setUploadError(null);

    const formData = new FormData();
    formData.append('photo', file);
    formData.append('target', 'coverPhoto');
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    delete headers['Content-Type'];

    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}/photo`, {
      method: 'POST', credentials: 'include', headers, body: formData
    }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      updateSession({
        personalInfo: {
          ...session.personalInfo,
          coverPhotoUrl: data.photo.url,
          coverPhotoIpfsHash: data.photo.ipfsHash,
          coverPhotoSource: 'upload',
          coverPhotoFocalX: 0.5,
          coverPhotoFocalY: 0.5,
          coverPhotoFitMode: 'cover'
        }
      });
    } else {
      const err = response ? await response.json().catch(() => ({})) : {};
      setUploadError(err.error || 'Photo upload failed. Please try again.');
    }
    setUploading(false);
  };

  const handleGenerateAI = async () => {
    if (!aiOptIn) {
      setAiError('Turn on AI imagery in the privacy notice (top right shield) before generating.');
      return;
    }
    if (!aiPrompt.trim()) { setAiError('Tell us what you want on your cover.'); return; }
    setAiBusy(true); setAiError(null);
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.URL}/api/memoir-book/session/${session.sessionId}/cover/generate-ai`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ prompt: aiPrompt.trim() })
    }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      updateSession({
        personalInfo: {
          ...session.personalInfo,
          coverPhotoUrl: data.photo.url,
          coverPhotoIpfsHash: data.photo.ipfsHash,
          coverPhotoSource: 'ai_generated',
          coverPhotoAiPrompt: aiPrompt.trim(),
          coverPhotoFitMode: 'cover'
        }
      });
    } else {
      const err = response ? await response.json().catch(() => ({})) : {};
      setAiError(err.error || 'Could not generate an AI cover right now.');
    }
    setAiBusy(false);
  };

  const handleRemove = () => {
    updateSession({
      personalInfo: {
        ...session.personalInfo,
        coverPhotoUrl: '',
        coverPhotoIpfsHash: '',
        coverPhotoSource: '',
        coverPhotoAiPrompt: ''
      }
    });
  };

  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      <p style={{ fontSize: '0.85rem', color: 'rgba(235,235,245,0.55)', marginBottom: '0.75rem' }}>{step.subtitle}</p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <button type="button" onClick={() => setMode('upload')}
          style={{ ...cardS.toggleBtn, ...(mode === 'upload' ? cardS.toggleBtnActive : {}) }}>
          Upload photo
        </button>
        <button type="button" onClick={() => setMode('ai')}
          style={{ ...cardS.toggleBtn, ...(mode === 'ai' ? cardS.toggleBtnActive : {}) }}>
          Generate with AI
        </button>
      </div>

      {coverPhotoUrl && (
        <div style={cardS.coverFramePreview}>
          <img
            src={coverPhotoUrl}
            alt="Cover preview"
            style={{
              width: '100%', height: '100%',
              objectFit: fitMode,
              objectPosition: `${focalX * 100}% ${focalY * 100}%`,
              borderRadius: 10
            }}
          />
        </div>
      )}

      {mode === 'upload' && (
        <>
          <div onClick={() => fileInputRef.current?.click()} style={{ ...cardS.uploadArea, cursor: 'pointer' }}>
            {!coverPhotoUrl && (
              <>
                <Camera size={28} color="rgba(235,235,245,0.35)" />
                <p style={{ fontSize: '0.8rem', color: 'rgba(235,235,245,0.45)', marginTop: '0.5rem' }}>
                  {uploading ? 'Uploading…' : 'Click to upload (JPEG/PNG, up to 10MB)'}
                </p>
              </>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
          </div>
          {uploadError && <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.4rem' }}>{uploadError}</p>}
        </>
      )}

      {mode === 'ai' && (
        <div style={cardS.aiBox}>
          {!aiOptIn && (
            <p style={cardS.aiNotice}>
              AI cover generation is opt-in. Open the privacy notice in the top bar and enable AI imagery first.
            </p>
          )}
          <label style={cardS.fieldLabel}>What would you like on your cover?</label>
          <textarea
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="A warm sunset over the family farm, watercolor style, soft golden light"
            rows={3}
            style={{ ...cardS.input, minHeight: 88, resize: 'vertical', fontFamily: 'inherit' }}
          />
          <button type="button" onClick={handleGenerateAI} disabled={aiBusy || !aiOptIn}
            style={{ ...cardS.goldButton, marginTop: '0.75rem', opacity: (aiBusy || !aiOptIn) ? 0.6 : 1 }}>
            {aiBusy ? 'Generating…' : 'Generate cover with AI'}
          </button>
          {aiError && <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.4rem' }}>{aiError}</p>}
        </div>
      )}

      {coverPhotoUrl && (
        <div style={cardS.adjustBox}>
          <label style={cardS.fieldLabel}>Fit</label>
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.6rem' }}>
            {['cover', 'contain', 'fill'].map(fit => (
              <button key={fit} type="button"
                onClick={() => updateNestedSession('personalInfo.coverPhotoFitMode', fit)}
                style={{ ...cardS.toggleBtn, ...(fitMode === fit ? cardS.toggleBtnActive : {}) }}>
                {fit === 'cover' ? 'Crop to fill' : fit === 'contain' ? 'Show all' : 'Stretch'}
              </button>
            ))}
          </div>
          <label style={cardS.fieldLabel}>Focal point</label>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'rgba(235,235,245,0.55)' }}>Left</span>
            <input type="range" min="0" max="1" step="0.05" value={focalX}
              onChange={e => updateNestedSession('personalInfo.coverPhotoFocalX', parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: '#cfb53b' }} />
            <span style={{ fontSize: '0.75rem', color: 'rgba(235,235,245,0.55)' }}>Right</span>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'rgba(235,235,245,0.55)' }}>Top</span>
            <input type="range" min="0" max="1" step="0.05" value={focalY}
              onChange={e => updateNestedSession('personalInfo.coverPhotoFocalY', parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: '#cfb53b' }} />
            <span style={{ fontSize: '0.75rem', color: 'rgba(235,235,245,0.55)' }}>Bottom</span>
          </div>
          <button type="button" onClick={handleRemove} style={cardS.removeBtn}>
            Remove cover image
          </button>
        </div>
      )}
    </div>
  );
};

const BranchCard = ({ step, session, updateSession, onComplete }) => {
  const currentValue = session?.[step.branchKey];
  const handleChoice = (value) => {
    updateSession({ [step.branchKey]: value });
    setTimeout(onComplete, 300);
  };
  return (
    <div style={{ textAlign: 'center', padding: '1rem 0' }}>
      <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>{step.message || step.subtitle}</p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
        <button type="button" onClick={() => handleChoice(true)} style={{
          ...cardS.choiceBtn, border: currentValue === true ? '2px solid #cfb53b' : '1px solid rgba(84,84,88,0.35)',
          background: currentValue === true ? 'rgba(207,181,59,0.1)' : 'rgba(120,120,128,0.15)'
        }}>Yes, include this</button>
        <button type="button" onClick={() => handleChoice(false)} style={{
          ...cardS.choiceBtn, border: currentValue === false ? '2px solid rgba(235,235,245,0.4)' : '1px solid rgba(84,84,88,0.35)'
        }}>Skip this section</button>
      </div>
    </div>
  );
};

const TimelineCard = ({ step, session, updateNestedSession }) => {
  const timeline = session?.personalInfo?.timeline || [];
  const [year, setYear] = useState('');
  const [event, setEvent] = useState('');
  const addEntry = () => {
    if (!year || !event) return;
    const yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) return;
    updateNestedSession('personalInfo.timeline', [...timeline, { year: yearNum, event, category: 'milestone' }]);
    setYear(''); setEvent('');
  };
  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      {timeline.map((entry, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0', borderBottom: '1px solid rgba(84,84,88,0.2)' }}>
          <div><span style={{ color: '#cfb53b', fontWeight: 600, marginRight: '0.5rem' }}>{entry.year}</span>{entry.event}</div>
          <button type="button" onClick={() => updateNestedSession('personalInfo.timeline', timeline.filter((_, j) => j !== i))}
            style={{ background: 'none', border: 'none', color: 'rgba(235,235,245,0.35)', cursor: 'pointer' }}><Trash2 size={14} /></button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
        <input type="number" style={{ ...cardS.input, width: 80, flex: '0 0 80px' }} value={year}
          onChange={e => setYear(e.target.value)} placeholder="Year" min={1900} max={2100} />
        <input style={{ ...cardS.input, flex: 1 }} value={event}
          onChange={e => setEvent(e.target.value)} placeholder={step.placeholder || 'What happened?'}
          onKeyDown={e => e.key === 'Enter' && addEntry()} />
        <button type="button" onClick={addEntry} style={cardS.addBtn}><Plus size={14} /> Add</button>
      </div>
    </div>
  );
};

const CoverCard = ({ step, session, updateNestedSession }) => {
  const design = session?.coverDesign || {};
  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      {step.colorThemes && (
        <>
          <label style={cardS.fieldLabel}>Color Theme</label>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            {step.colorThemes.map(theme => (
              <button key={theme.id} type="button" onClick={() => updateNestedSession('coverDesign.colorTheme', theme.id)}
                style={{
                  width: 48, height: 48, borderRadius: 10, cursor: 'pointer',
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  border: design.colorTheme === theme.id ? '3px solid #fff' : '2px solid transparent',
                  display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0.2rem'
                }}>
                <span style={{ fontSize: '0.55rem', color: theme.text, fontWeight: 600 }}>{theme.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div style={{ marginBottom: '0.75rem' }}>
        <label style={cardS.fieldLabel}>Book Title</label>
        <input type="text" style={cardS.input} value={design.titleText || ''}
          onChange={e => updateNestedSession('coverDesign.titleText', e.target.value)} placeholder="My Life, My Legacy" />
      </div>
      <div style={{ marginBottom: '0.75rem' }}>
        <label style={cardS.fieldLabel}>Subtitle</label>
        <input type="text" style={cardS.input} value={design.subtitleText || ''}
          onChange={e => updateNestedSession('coverDesign.subtitleText', e.target.value)} placeholder="A Memoir & Estate Preparation Guide" />
      </div>
      <div>
        <label style={cardS.fieldLabel}>Author Name</label>
        <input type="text" style={cardS.input} value={design.authorDisplayName || ''}
          onChange={e => updateNestedSession('coverDesign.authorDisplayName', e.target.value)}
          placeholder={session?.personalInfo?.fullName || 'Your name'} />
      </div>
    </div>
  );
};

const FinalWishesCard = ({ step, session, updateNestedSession }) => {
  const wishes = session?.finalWishes || {};
  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      {step.sections?.map((section, si) => (
        <div key={si} style={{ marginBottom: '1.25rem' }}>
          <p style={{ fontSize: '0.9rem', color: '#cfb53b', margin: '0 0 0.5rem', fontWeight: 600 }}>{section.title}</p>
          {section.fields.map(field => (
            <div key={field.key} style={{ marginBottom: '0.5rem' }}>
              <label style={cardS.fieldLabel}>{field.label}</label>
              {field.type === 'select' ? (
                <select style={cardS.input} value={wishes[field.key] || ''}
                  onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)}>
                  <option value="">Select...</option>
                  {field.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea style={{ ...cardS.input, minHeight: 60, resize: 'vertical', fontFamily: 'inherit' }}
                  value={wishes[field.key] || ''} onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)} />
              ) : (
                <input type="text" style={cardS.input} value={wishes[field.key] || ''}
                  onChange={e => updateNestedSession(`finalWishes.${field.key}`, e.target.value)} placeholder={field.label} />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

const EstateCard = ({ step, session, updateNestedSession }) => {
  const estate = session?.estate || {};
  const [expandedSection, setExpandedSection] = useState(0);
  const handleImported = (result) => {
    if (result?.session?.estate) {
      updateNestedSession('estate', result.session.estate);
    }
  };
  return (
    <div>
      <p style={cardS.label}>{step.title}</p>
      <EstateImportPanel session={session} onImported={handleImported} />
      {step.sections?.map((section, si) => (
        <div key={si} style={{ marginBottom: '0.5rem' }}>
          <button type="button" onClick={() => setExpandedSection(expandedSection === si ? -1 : si)}
            style={{ ...cardS.sectionBtn, border: expandedSection === si ? '1px solid rgba(207,181,59,0.35)' : '1px solid rgba(84,84,88,0.35)' }}>
            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{section.title}</span>
          </button>
          {expandedSection === si && (
            <div style={{ padding: '0.75rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {section.fields.map(field => (
                <div key={field.key}>
                  <label style={cardS.fieldLabel}>{field.label}</label>
                  {field.type === 'boolean' ? (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {[true, false].map(val => (
                        <button key={String(val)} type="button" onClick={() => updateNestedSession(`estate.${field.key}`, val)}
                          style={{
                            padding: '0.3rem 0.7rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.8rem',
                            background: estate[field.key] === val ? 'rgba(207,181,59,0.25)' : 'rgba(120,120,128,0.2)',
                            color: estate[field.key] === val ? '#cfb53b' : 'rgba(235,235,245,0.60)'
                          }}>{val ? 'Yes' : 'No'}</button>
                      ))}
                    </div>
                  ) : field.type === 'textarea' ? (
                    <textarea style={{ ...cardS.input, minHeight: 60, resize: 'vertical', fontFamily: 'inherit' }}
                      value={estate[field.key] || ''} onChange={e => updateNestedSession(`estate.${field.key}`, e.target.value)} />
                  ) : (
                    <input type="text" style={cardS.input} value={estate[field.key] || ''}
                      onChange={e => updateNestedSession(`estate.${field.key}`, e.target.value)} placeholder={field.label} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const CheckoutInline = ({ session, updateSession, updateNestedSession }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const options = session?.productOptions || {};
  const address = session?.shippingAddress || {};
  const initialCopies = Array.isArray(options.copies) && options.copies.length > 0
    ? options.copies
    : (() => {
        const arr = [];
        const softQ = options.softcoverQuantity || (options.bookType === 'softcover' ? (options.quantity || 1) : 0);
        const hardQ = options.hardcoverQuantity || (options.bookType === 'hardcover' ? (options.quantity || 1) : 0);
        for (let i = 0; i < softQ; i++) arr.push({ bookType: 'softcover', personalization: {} });
        for (let i = 0; i < hardQ; i++) arr.push({ bookType: 'hardcover', personalization: {} });
        if (arr.length === 0) arr.push({ bookType: 'softcover', personalization: {} });
        return arr;
      })();
  const copies = initialCopies;

  const softCount = copies.filter(c => c.bookType === 'softcover').length;
  const hardCount = copies.filter(c => c.bookType === 'hardcover').length;
  const total = copies.length;
  const softUnit = total > 1 ? 2999 : 3999;
  const hardUnit = total > 1 ? 4499 : 5999;
  const shippingMap = { MAIL: 599, PRIORITY_MAIL: 899, GROUND: 899, EXPEDITED: 1499, EXPRESS: 2499 };
  const shippingCost = shippingMap[options.shippingLevel || 'MAIL'] || 599;
  const subtotal = softCount * softUnit + hardCount * hardUnit;
  const grand = subtotal + shippingCost;
  const fmt = (c) => `$${(c / 100).toFixed(2)}`;

  const writeCopies = (next) => {
    updateNestedSession('productOptions.copies', next);
    updateNestedSession('productOptions.softcoverQuantity', next.filter(c => c.bookType === 'softcover').length);
    updateNestedSession('productOptions.hardcoverQuantity', next.filter(c => c.bookType === 'hardcover').length);
    updateNestedSession('productOptions.quantity', next.length);
  };
  const setBookType = (i, t) => writeCopies(copies.map((c, idx) => idx === i ? { ...c, bookType: t } : c));
  const setPersonalization = (i, field, value) => writeCopies(copies.map((c, idx) => idx === i ? { ...c, personalization: { ...(c.personalization || {}), [field]: value } } : c));
  const addCopy = (t) => copies.length < 25 && writeCopies([...copies, { bookType: t, personalization: {} }]);
  const removeCopy = (i) => copies.length > 1 && writeCopies(copies.filter((_, idx) => idx !== i));

  const handleCheckout = async () => {
    const errs = [];
    if (!session?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(session.email)) errs.push('Valid email required');
    if (!address.name) errs.push('Recipient name required');
    if (!address.street1) errs.push('Street address required');
    if (!address.city) errs.push('City required');
    if (!address.postalCode) errs.push('Postal code required');
    if (!address.countryCode) errs.push('Country required');
    if (errs.length) { setError(errs.join('. ') + '.'); return; }
    setLoading(true); setError(null);
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const res = await fetch(API.MEMOIR_BOOK_CHECKOUT, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ sessionId: session.sessionId, email: session.email, copies, shippingLevel: options.shippingLevel || 'MAIL', shippingAddress: address })
    });
    if (res.ok) { window.location.href = (await res.json()).checkoutUrl; }
    else { setError((await res.json().catch(() => ({}))).error || 'Failed to create checkout session.'); setLoading(false); }
  };

  return (
    <div style={{ padding: '1rem 0', maxWidth: 560 }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <label style={cardS.fieldLabel}>Email address</label>
        <input type="email" style={cardS.input} value={session?.email || ''}
          onChange={e => updateSession({ email: e.target.value })} placeholder="you@email.com" />
      </div>

      <label style={cardS.fieldLabel}>Your order ({total} {total === 1 ? 'copy' : 'copies'})</label>
      <p style={{ fontSize: '0.78rem', color: 'rgba(235,235,245,0.55)', margin: '0 0 0.5rem' }}>
        Mix softcover and hardcover, and personalize each copy for gifting.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.75rem' }}>
        {copies.map((copy, idx) => (
          <div key={idx} style={{ background: 'rgba(120,120,128,0.1)', borderRadius: 10, padding: '0.7rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <strong style={{ fontSize: '0.85rem' }}>Copy #{idx + 1}</strong>
              {copies.length > 1 && (
                <button type="button" onClick={() => removeCopy(idx)} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.75rem' }}>Remove</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.4rem' }}>
              {['softcover', 'hardcover'].map(t => (
                <button key={t} type="button" onClick={() => setBookType(idx, t)}
                  style={{
                    flex: 1, padding: '0.4rem', borderRadius: 8, fontSize: '0.8rem',
                    background: copy.bookType === t ? 'rgba(207,181,59,0.2)' : 'transparent',
                    border: copy.bookType === t ? '1px solid #cfb53b' : '1px solid rgba(84,84,88,0.35)',
                    color: 'inherit', cursor: 'pointer'
                  }}>
                  {t === 'softcover' ? `Softcover · ${fmt(softUnit)}` : `Hardcover · ${fmt(hardUnit)}`}
                </button>
              ))}
            </div>
            <input
              style={{ ...cardS.input, marginBottom: '0.3rem' }}
              value={copy.personalization?.recipientName || ''}
              onChange={e => setPersonalization(idx, 'recipientName', e.target.value)}
              placeholder="Recipient name (optional)"
              maxLength={80}
            />
            <textarea
              style={{ ...cardS.input, minHeight: '3rem', resize: 'vertical', fontFamily: 'inherit' }}
              value={copy.personalization?.dedicationText || ''}
              onChange={e => setPersonalization(idx, 'dedicationText', e.target.value)}
              placeholder="Custom dedication for this copy (optional)"
              maxLength={600}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem' }}>
        <button type="button" onClick={() => addCopy('softcover')} style={{ ...cardS.addBtn, flex: 1, justifyContent: 'center' }}>+ Softcover</button>
        <button type="button" onClick={() => addCopy('hardcover')} style={{ ...cardS.addBtn, flex: 1, justifyContent: 'center' }}>+ Hardcover</button>
      </div>

      <label style={cardS.fieldLabel}>Shipping address</label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <input style={cardS.input} value={address.name || ''} onChange={e => updateNestedSession('shippingAddress.name', e.target.value)} placeholder="Full name" />
        <input style={cardS.input} value={address.street1 || ''} onChange={e => updateNestedSession('shippingAddress.street1', e.target.value)} placeholder="Street address" />
        <input style={cardS.input} value={address.street2 || ''} onChange={e => updateNestedSession('shippingAddress.street2', e.target.value)} placeholder="Apt, suite (optional)" />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input style={{ ...cardS.input, flex: 1 }} value={address.city || ''} onChange={e => updateNestedSession('shippingAddress.city', e.target.value)} placeholder="City" />
          <input style={{ ...cardS.input, width: 80 }} value={address.stateProvince || ''} onChange={e => updateNestedSession('shippingAddress.stateProvince', e.target.value)} placeholder="State" />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input style={{ ...cardS.input, flex: 1 }} value={address.postalCode || ''} onChange={e => updateNestedSession('shippingAddress.postalCode', e.target.value)} placeholder="ZIP code" />
          <input style={{ ...cardS.input, flex: 1 }} value={address.countryCode || 'US'} onChange={e => updateNestedSession('shippingAddress.countryCode', e.target.value)} placeholder="Country" />
        </div>
        <input style={cardS.input} value={address.phone || ''} onChange={e => updateNestedSession('shippingAddress.phone', e.target.value)} placeholder="Phone (for shipping)" />
      </div>
      <label style={cardS.fieldLabel}>Shipping speed</label>
      <select style={{ ...cardS.input, marginBottom: '1.25rem' }} value={options.shippingLevel || 'MAIL'}
        onChange={e => updateNestedSession('productOptions.shippingLevel', e.target.value)}>
        <option value="MAIL">Standard Mail — 7-14 business days</option>
        <option value="PRIORITY_MAIL">Priority Mail — 4-7 business days</option>
        <option value="GROUND">Ground — 4-7 business days</option>
        <option value="EXPEDITED">Expedited — 3-5 business days</option>
        <option value="EXPRESS">Express — 1-3 business days</option>
      </select>
      <div style={{ background: 'rgba(120,120,128,0.1)', borderRadius: 12, padding: '1rem', marginBottom: '1rem' }}>
        {softCount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.9rem' }}><span>Softcover ({softCount}x)</span><span>{fmt(softCount * softUnit)}</span></div>}
        {hardCount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.9rem' }}><span>Hardcover ({hardCount}x)</span><span>{fmt(hardCount * hardUnit)}</span></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem', fontSize: '0.9rem', color: 'rgba(235,235,245,0.5)' }}><span>Shipping</span><span>{fmt(shippingCost)}</span></div>
        <div style={{ height: 1, background: 'rgba(84,84,88,0.3)', margin: '0.4rem 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.05rem' }}><span>Total</span><span style={{ color: '#cfb53b' }}>{fmt(grand)}</span></div>
      </div>
      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</p>}
      <button type="button" onClick={handleCheckout} disabled={loading}
        style={{ ...cardS.goldButton, opacity: loading ? 0.6 : 1 }}>
        {loading ? 'Redirecting to checkout...' : 'Proceed to Payment'}
      </button>
    </div>
  );
};

const cardS = {
  label: { fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.75rem' },
  fieldLabel: { display: 'block', fontSize: '0.8rem', color: 'rgba(235,235,245,0.55)', marginBottom: '0.3rem' },
  input: {
    width: '100%', background: 'rgba(120,120,128,0.15)', border: '1px solid rgba(84,84,88,0.45)',
    borderRadius: 8, padding: '0.6rem 0.75rem', color: '#fff', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box'
  },
  uploadArea: {
    background: 'rgba(120,120,128,0.1)', borderRadius: 12, border: '2px dashed rgba(84,84,88,0.4)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    minHeight: 180, overflow: 'hidden'
  },
  coverFramePreview: {
    width: '100%', aspectRatio: '8.5 / 11', maxHeight: 360,
    background: '#1a1a1a', borderRadius: 12, overflow: 'hidden',
    border: '1px solid rgba(84,84,88,0.35)', marginBottom: '0.75rem'
  },
  toggleBtn: {
    background: 'rgba(120,120,128,0.18)', border: '1px solid rgba(84,84,88,0.4)',
    color: 'rgba(235,235,245,0.7)', padding: '0.5rem 0.85rem', borderRadius: 10,
    cursor: 'pointer', fontSize: '0.85rem', flex: 1
  },
  toggleBtnActive: {
    background: 'rgba(207,181,59,0.18)', border: '1px solid rgba(207,181,59,0.45)',
    color: '#cfb53b'
  },
  aiBox: { padding: '0.5rem 0', display: 'flex', flexDirection: 'column' },
  aiNotice: {
    fontSize: '0.8rem', color: '#fcd34d', background: 'rgba(252,211,77,0.08)',
    border: '1px solid rgba(252,211,77,0.25)', padding: '0.55rem 0.7rem', borderRadius: 8,
    margin: '0 0 0.6rem'
  },
  adjustBox: { marginTop: '0.85rem', padding: '0.75rem', background: 'rgba(120,120,128,0.08)', borderRadius: 10, border: '1px solid rgba(84,84,88,0.25)' },
  removeBtn: {
    background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.35)',
    color: '#fecaca', padding: '0.5rem 0.85rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.8rem'
  },
  choiceBtn: {
    padding: '0.9rem 1.5rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600,
    background: 'rgba(120,120,128,0.15)', color: '#fff', minWidth: 120
  },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(120,120,128,0.2)',
    border: '1px solid rgba(84,84,88,0.4)', color: '#fff', padding: '0.5rem 0.75rem',
    borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', flexShrink: 0
  },
  sectionBtn: {
    width: '100%', background: 'rgba(120,120,128,0.1)', borderRadius: 10, padding: '0.75rem',
    cursor: 'pointer', textAlign: 'left', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
  },
  editionBtn: {
    background: 'rgba(120,120,128,0.1)', borderRadius: 12, padding: '1rem', flex: 1,
    cursor: 'pointer', textAlign: 'center', color: '#fff'
  },
  goldButton: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none', color: '#000',
    padding: '0.75rem 2rem', borderRadius: 10, cursor: 'pointer', fontSize: '1rem', fontWeight: 600, width: '100%'
  }
};

const styles = {
  page: { height: '100vh', background: '#000', color: '#fff', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' },
  progressContainer: { position: 'fixed', top: 0, left: 0, right: 0, height: 3, background: 'rgba(120,120,128,0.20)', zIndex: 100 },
  progressBar: { height: '100%', background: 'linear-gradient(90deg, #b29345, #cfb53b)', transition: 'width 0.6s ease', borderRadius: '0 2px 2px 0' },
  topBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.25rem', paddingTop: 'calc(0.75rem + 3px)', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(84,84,88,0.25)', zIndex: 99, flexShrink: 0 },
  iconBtn: { background: 'none', border: 'none', color: 'rgba(235,235,245,0.60)', cursor: 'pointer', padding: '0.5rem', display: 'flex' },
  topTitleBtn: { display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1rem', fontWeight: 500, padding: '0.3rem 0.6rem', borderRadius: 8 },
  topTitleText: { fontSize: '1rem', fontWeight: 600 },
  progressChip: { fontSize: '0.75rem', background: 'rgba(207,181,59,0.2)', color: '#cfb53b', padding: '0.2rem 0.6rem', borderRadius: 10, fontWeight: 600 },
  orderBtn: { background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none', color: '#000', padding: '0.5rem', borderRadius: 8, cursor: 'pointer', display: 'flex' },
  sidebarOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, backdropFilter: 'blur(4px)' },
  sidebar: { position: 'fixed', top: 0, left: 0, bottom: 0, width: 300, background: 'rgba(28,28,30,0.98)', backdropFilter: 'blur(20px)', zIndex: 201, padding: '1.5rem 0', overflowY: 'auto', borderRight: '1px solid rgba(84,84,88,0.3)' },
  sidebarTitle: { fontSize: '0.9rem', fontWeight: 600, color: 'rgba(235,235,245,0.45)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 1.25rem', marginBottom: '1rem' },
  partLabel: { fontSize: '0.75rem', fontWeight: 700, color: 'rgba(207,181,59,0.6)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0.75rem 1.25rem 0.25rem', marginTop: '0.5rem' },
  topicItem: { display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0.6rem 1.25rem', fontSize: '0.95rem', textAlign: 'left', transition: 'background 0.15s' },
  topicDot: { width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 700, color: '#000' },
  messagesContainer: { flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', scrollBehavior: 'smooth', maxWidth: 720, margin: '0 auto', width: '100%', boxSizing: 'border-box' },
  heroContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, textAlign: 'center', padding: '2rem 1rem', maxWidth: 520, margin: '0 auto' },
  heroAvatar: { width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, #b29345, #cfb53b)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' },
  heroTitle: { fontSize: '1.6rem', fontWeight: 700, margin: '0 0 1rem', lineHeight: 1.3 },
  heroText: { fontSize: '1.1rem', lineHeight: 1.7, color: 'rgba(235,235,245,0.75)' },
  messageBubble: { maxWidth: '85%', borderRadius: 18, padding: '1rem 1.25rem', fontSize: '1.05rem', lineHeight: 1.65, wordBreak: 'break-word' },
  userBubble: { alignSelf: 'flex-end', background: 'linear-gradient(135deg, #b29345, #cfb53b)', color: '#000', borderBottomRightRadius: 6 },
  assistantBubble: { alignSelf: 'flex-start', background: 'rgba(120,120,128,0.18)', color: '#fff', borderBottomLeftRadius: 6 },
  errorBubble: { background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.25)' },
  avatarRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' },
  avatar: { width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #b29345, #cfb53b)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700, flexShrink: 0 },
  avatarName: { fontSize: '0.85rem', fontWeight: 600, color: '#cfb53b' },
  messageText: { fontSize: '1.05rem', lineHeight: 1.7 },
  secondaryPromptsCard: { alignSelf: 'flex-start', maxWidth: '85%', background: 'rgba(207,181,59,0.06)', border: '1px solid rgba(207,181,59,0.15)', borderRadius: 16, padding: '1rem 1.25rem' },
  typingIndicator: { display: 'flex', gap: '0.35rem', padding: '0.3rem 0' },
  typingDot: { width: 8, height: 8, borderRadius: '50%', background: 'rgba(207,181,59,0.6)', animation: 'pulse 1.2s infinite ease-in-out' },
  bottomBar: { padding: '0.75rem 1.25rem', paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', borderTop: '1px solid rgba(84,84,88,0.25)', flexShrink: 0 },
  inputWrapper: { display: 'flex', alignItems: 'flex-end', gap: '0.75rem', background: 'rgba(120,120,128,0.15)', border: '1px solid rgba(84,84,88,0.4)', borderRadius: 22, padding: '0.5rem 0.6rem 0.5rem 1.25rem', maxWidth: 720, margin: '0 auto 0.75rem' },
  input: { flex: 1, background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: '1.05rem', resize: 'none', padding: '0.4rem 0', lineHeight: 1.5, maxHeight: 150, fontFamily: 'inherit' },
  sendBtn: { background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none', color: '#000', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, transition: 'opacity 0.2s' },
  navRow: { display: 'flex', justifyContent: 'space-between', maxWidth: 720, margin: '0 auto' },
  navBtn: { display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(120,120,128,0.2)', border: '1px solid rgba(84,84,88,0.5)', color: '#fff', padding: '0.6rem 1.25rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.95rem' },
  navBtnPrimary: { display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none', color: '#000', padding: '0.6rem 1.5rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.95rem', fontWeight: 600 },
  skipBtn: {
    display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(120,120,128,0.18)',
    border: '1px solid rgba(84,84,88,0.5)', color: 'rgba(235,235,245,0.85)',
    padding: '0.55rem 0.85rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.85rem'
  },
  skipMenu: {
    position: 'absolute', bottom: 'calc(100% + 8px)', right: 0, minWidth: 240,
    background: 'rgba(28,28,30,0.98)', border: '1px solid rgba(84,84,88,0.45)',
    borderRadius: 12, padding: '0.4rem', boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
    display: 'flex', flexDirection: 'column', gap: '0.25rem', zIndex: 200
  },
  skipMenuItem: {
    display: 'flex', alignItems: 'flex-start', gap: '0.55rem',
    background: 'transparent', border: 'none', color: '#fff', textAlign: 'left',
    padding: '0.55rem 0.65rem', borderRadius: 8, cursor: 'pointer'
  },
  skipMenuLabel: { margin: 0, fontSize: '0.85rem', fontWeight: 600 },
  skipMenuHint: { margin: '0.15rem 0 0', fontSize: '0.75rem', color: 'rgba(235,235,245,0.6)' },
  timeChip: {
    fontSize: '0.7rem', color: '#cfb53b', background: 'rgba(207,181,59,0.12)',
    border: '1px solid rgba(207,181,59,0.25)', padding: '0.15rem 0.45rem', borderRadius: 12,
    fontWeight: 500
  },
  saveOverlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 950,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
  },
  checkoutContainer: { flex: 1, overflowY: 'auto', paddingTop: '0.5rem' }
};

export default BookChatEngine;
