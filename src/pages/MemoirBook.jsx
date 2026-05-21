import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { API } from '../config';
import { CsrfService } from '../services/csrf';
import BookInterviewEngine from '../components/book/BookInterviewEngine';
import BookChatEngine from '../components/book/BookChatEngine';
import BookPrivacyModal from '../components/book/BookPrivacyModal';
import BookSaveForLater from '../components/book/BookSaveForLater';
import {
  SESSION_STORAGE_PREFIX,
  PRIVACY_ACK_VERSION,
  normalizeMemoirBookSessionMedia,
  buildMemoirSessionSyncPayload,
  isPrivacyAcknowledged
} from '../utils/memoirBook';

const SAVE_DEBOUNCE_MS = 1500;

const MemoirBook = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showSaveForLater, setShowSaveForLater] = useState(false);
  const useChat = searchParams.get('mode') !== 'classic';
  const initRef = useRef(false);
  const saveTimerRef = useRef(null);

  // Initialize or resume session
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const run = async () => {
      await CsrfService.initialize().catch(err => console.error('CSRF init failed:', err));
      await loadStepDefinitions();

      const resumeId = searchParams.get('resume') || searchParams.get('session');
      const blankMode = searchParams.get('mode') === 'blank' || searchParams.get('blank') === '1';
      const remindersOff = searchParams.get('reminders') === 'off';

      if (resumeId) {
        const resumed = await resumeSession(resumeId);
        if (resumed) {
          if (remindersOff) {
            const headers = await CsrfService.getHeaders().catch(() => ({}));
            await fetch(`${API.MEMOIR_BOOK_SESSION}/${resumeId}/reminders/opt-out`, {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', ...headers }
            }).catch(() => null);
          }
          setLoading(false);
          return;
        }
      }

      const existing = findMostRecentSession();
      if (existing) {
        const refreshed = await refreshFromServer(existing.sessionId);
        const finalSession = refreshed || existing;
        setSession(normalizeMemoirBookSessionMedia(finalSession));
        if (!isPrivacyAcknowledged(finalSession)) setShowPrivacy(true);
        setLoading(false);
        return;
      }

      let created;
      try {
        created = await createNewSession({ blankMode });
      } catch (err) {
        console.error('Falling back to a local-only memoir session:', err);
        created = createLocalFallbackSession({ blankMode });
      }
      if (created) {
        setSession(normalizeMemoirBookSessionMedia(created));
        if (!isPrivacyAcknowledged(created)) setShowPrivacy(true);
      }
      setLoading(false);
    };

    run().catch(err => {
      console.error('Memoir book init failed:', err);
      setError('We could not load the book interview. Please refresh the page or try again later.');
      setLoading(false);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadStepDefinitions = async () => {
    const response = await fetch(`${API.MEMOIR_BOOK_PROMPTS}`).catch(() => null);
    if (!response?.ok) {
      throw new Error('Step definitions unavailable');
    }
    const data = await response.json();
    setSteps(data.steps);
  };

  const persistToLocal = useCallback((data) => {
    if (!data?.sessionId) return;
    try {
      localStorage.setItem(`${SESSION_STORAGE_PREFIX}${data.sessionId}`, JSON.stringify(data));
    } catch (err) {
      console.warn('Local persist failed (storage may be full):', err);
    }
  }, []);

  const createLocalFallbackSession = useCallback(({ blankMode } = {}) => {
    const fallbackSession = normalizeMemoirBookSessionMedia({
      sessionId: uuidv4(),
      localOnly: true,
      currentStep: 1,
      completedSteps: [],
      skippedSteps: [],
      personalInfo: {},
      stories: {},
      letters: {},
      reflections: {},
      coverDesign: {},
      shippingAddress: {},
      productOptions: {},
      bookMode: blankMode ? 'blank_workbook' : 'guided',
      startedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    });
    persistToLocal(fallbackSession);
    return fallbackSession;
  }, [persistToLocal]);

  const resumeSession = async (sessionId) => {
    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${sessionId}`, { credentials: 'include' }).catch(() => null);
    if (response?.ok) {
      const data = await response.json();
      const normalized = normalizeMemoirBookSessionMedia(data.session);
      setSession(normalized);
      persistToLocal(normalized);
      if (!isPrivacyAcknowledged(normalized)) setShowPrivacy(true);
      return true;
    }

    const stored = localStorage.getItem(`${SESSION_STORAGE_PREFIX}${sessionId}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      const normalized = normalizeMemoirBookSessionMedia(parsed);
      setSession(normalized);
      if (!isPrivacyAcknowledged(normalized)) setShowPrivacy(true);
      return true;
    }
    return false;
  };

  const refreshFromServer = async (sessionId) => {
    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${sessionId}`, { credentials: 'include' }).catch(() => null);
    if (response?.ok) {
      const data = await response.json();
      return normalizeMemoirBookSessionMedia(data.session);
    }
    return null;
  };

  const findMostRecentSession = () => {
    let mostRecent = null;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(SESSION_STORAGE_PREFIX)) continue;
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (!data?.sessionId || data.completedAt) continue;
        if (!mostRecent || new Date(data.lastActiveAt || 0) > new Date(mostRecent.lastActiveAt || 0)) {
          mostRecent = data;
        }
      } catch (err) {
        console.warn(`Removing corrupted session from local storage: ${key}`, err);
        localStorage.removeItem(key);
      }
    }
    return mostRecent;
  };

  const fetchMemoirData = async () => {
    const result = { personalInfo: {}, stories: {}, hasPartner: null, hasChildren: null, hasGrandchildren: null };
    const [journalRes, familyRes] = await Promise.all([
      fetch(`${API.URL}/api/memoir/journal`, { credentials: 'include' }).catch(() => null),
      fetch(`${API.URL}/api/memoir/family-tree`, { credentials: 'include' }).catch(() => null),
    ]);

    if (journalRes?.ok) {
      const journalData = await journalRes.json();
      const entries = journalData.entries || [];
      const categoryMap = {
        childhood: ['childhood', 'growing up', 'young', 'school', 'kid'],
        education: ['education', 'college', 'university', 'school', 'learning', 'degree'],
        career: ['career', 'job', 'work', 'profession', 'business'],
        love: ['love', 'partner', 'spouse', 'marriage', 'relationship', 'dating'],
        family: ['family', 'parent', 'children', 'kid', 'son', 'daughter', 'mother', 'father'],
        friendships: ['friend', 'community', 'neighbor'],
        travels: ['travel', 'adventure', 'trip', 'vacation', 'journey'],
        challenges: ['challenge', 'difficult', 'overcome', 'struggle', 'hardship'],
        joys: ['joy', 'proud', 'achievement', 'happiest', 'celebration'],
        wisdom: ['wisdom', 'lesson', 'advice', 'learn'],
        favorites: ['favorite', 'love', 'enjoy', 'hobby'],
      };

      for (const [category, keywords] of Object.entries(categoryMap)) {
        const matching = entries.filter(e => {
          const text = `${e.prompt || ''} ${e.content || ''}`.toLowerCase();
          return keywords.some(kw => text.includes(kw));
        });
        if (matching.length > 0) {
          result.stories[category] = { primaryText: matching.map(e => e.content).join('\n\n') };
        }
      }
    }

    if (familyRes?.ok) {
      const familyData = await familyRes.json();
      const members = familyData.members || [];
      result.hasPartner = members.some(m =>
        ['spouse', 'partner', 'husband', 'wife'].includes((m.relationship || '').toLowerCase())
      );
      result.hasChildren = members.some(m =>
        ['son', 'daughter', 'child'].includes((m.relationship || '').toLowerCase())
      );
      result.hasGrandchildren = members.some(m =>
        ['grandson', 'granddaughter', 'grandchild'].includes((m.relationship || '').toLowerCase())
      );
      const self = members.find(m => (m.relationship || '').toLowerCase() === 'self');
      if (self?.name) result.personalInfo.fullName = self.name;
    }
    return result;
  };

  const createNewSession = async ({ blankMode } = {}) => {
    const shouldPrepopulate = searchParams.get('prepopulate') === 'true';
    let memoirData = {};
    if (shouldPrepopulate) {
      memoirData = await fetchMemoirData();
    }

    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const body = {
      prepopulate: shouldPrepopulate ? memoirData : undefined,
      bookMode: blankMode ? 'blank_workbook' : 'guided'
    };

    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const message = errBody.error || 'We could not create a new book draft. Please try again in a moment.';
      throw new Error(message);
    }

    const data = await response.json();
    let sessionData = data.session;
    if (memoirData.stories && Object.keys(memoirData.stories).length > 0) {
      sessionData.stories = { ...sessionData.stories, ...memoirData.stories };
    }
    if (memoirData.personalInfo?.fullName && !sessionData.personalInfo?.fullName) {
      sessionData.personalInfo = { ...sessionData.personalInfo, fullName: memoirData.personalInfo.fullName };
      sessionData.coverDesign = {
        ...sessionData.coverDesign,
        authorDisplayName: memoirData.personalInfo.fullName
      };
    }
    if (memoirData.hasPartner !== null) sessionData.hasPartner = memoirData.hasPartner;
    if (memoirData.hasChildren !== null) sessionData.hasChildren = memoirData.hasChildren;
    if (memoirData.hasGrandchildren !== null) sessionData.hasGrandchildren = memoirData.hasGrandchildren;

    persistToLocal(sessionData);
    return sessionData;
  };

  const persistToServer = useCallback(async (sessionId, updates) => {
    if (!sessionId) return null;
    const payload = buildMemoirSessionSyncPayload(updates);
    if (Object.keys(payload).length === 0) return null;
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${sessionId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(payload)
    }).catch(err => { console.error('Server sync failed:', err); return null; });
    return response;
  }, []);

  const ensureServerSession = useCallback(async (draftSession = session) => {
    if (!draftSession?.localOnly) {
      return draftSession;
    }

    const blankMode = draftSession.bookMode === 'blank_workbook';
    const created = await createNewSession({ blankMode });
    if (!created?.sessionId) {
      throw new Error('Unable to create a server memoir session');
    }

    const mergedSession = normalizeMemoirBookSessionMedia({
      ...draftSession,
      ...created,
      sessionId: created.sessionId,
      localOnly: false,
      lastActiveAt: new Date().toISOString()
    });

    await persistToServer(created.sessionId, mergedSession);
    localStorage.removeItem(`${SESSION_STORAGE_PREFIX}${draftSession.sessionId}`);
    persistToLocal(mergedSession);
    setSession(mergedSession);
    return mergedSession;
  }, [createNewSession, persistToLocal, persistToServer, session]);

  const scheduleServerSave = useCallback((sessionId, updates) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      persistToServer(sessionId, updates).then(res => {
        if (!res) return;
        if (!res.ok) console.warn(`Server save returned ${res.status}`);
        setSession(prev => prev ? { ...prev, lastSavedAt: new Date().toISOString() } : prev);
      });
    }, SAVE_DEBOUNCE_MS);
  }, [persistToServer]);

  const updateSession = useCallback((updates, options = {}) => {
    setSession(prev => {
      if (!prev) return prev;
      const next = { ...prev, ...updates, lastActiveAt: new Date().toISOString() };
      persistToLocal(next);
      if (options.skipServerSync !== true) {
        scheduleServerSave(next.sessionId, updates);
      }
      return next;
    });
  }, [persistToLocal, scheduleServerSave]);

  const updateNestedSession = useCallback((path, value) => {
    setSession(prev => {
      if (!prev) return prev;
      const next = structuredClone ? structuredClone(prev) : JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let obj = next;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!obj[parts[i]] || typeof obj[parts[i]] !== 'object') obj[parts[i]] = {};
        obj = obj[parts[i]];
      }
      obj[parts[parts.length - 1]] = value;
      next.lastActiveAt = new Date().toISOString();
      persistToLocal(next);

      const topKey = parts[0];
      scheduleServerSave(next.sessionId, { [topKey]: next[topKey] });
      return next;
    });
  }, [persistToLocal, scheduleServerSave]);

  const flushPendingSaves = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (session?.sessionId) {
      const payload = buildMemoirSessionSyncPayload(session);
      await persistToServer(session.sessionId, payload);
    }
  }, [persistToServer, session]);

  const markStepSkipped = useCallback((stepId) => {
    setSession(prev => {
      if (!prev) return prev;
      const skippedSteps = Array.from(new Set([...(prev.skippedSteps || []), stepId]));
      const next = { ...prev, skippedSteps, lastActiveAt: new Date().toISOString() };
      persistToLocal(next);
      scheduleServerSave(next.sessionId, { skippedSteps });
      return next;
    });
  }, [persistToLocal, scheduleServerSave]);

  const markStepBlankPrint = useCallback((stepId, category) => {
    if (!category) {
      markStepSkipped(stepId);
      return;
    }
    setSession(prev => {
      if (!prev) return prev;
      const next = structuredClone ? structuredClone(prev) : JSON.parse(JSON.stringify(prev));
      next.stories = next.stories || {};
      next.stories[category] = next.stories[category] || {};
      next.stories[category].sectionState = {
        status: 'blank_print',
        skippedReason: 'User chose to leave this section as a printable blank page.',
        lastUpdatedAt: new Date().toISOString()
      };
      next.lastActiveAt = new Date().toISOString();
      persistToLocal(next);
      scheduleServerSave(next.sessionId, { stories: next.stories });
      return next;
    });
  }, [markStepSkipped, persistToLocal, scheduleServerSave]);

  const handleAcknowledgePrivacy = useCallback(({ aiImageryOptIn, estateImportConsent }) => {
    const privacyAck = {
      acknowledgedAt: new Date().toISOString(),
      version: PRIVACY_ACK_VERSION,
      aiImageryOptIn,
      estateImportConsent
    };
    updateSession({ privacyAck });
    setShowPrivacy(false);
  }, [updateSession]);

  const handleComplete = useCallback(async () => {
    await flushPendingSaves();
    navigate(`/book/success?memoir_session=${session?.sessionId}`);
  }, [flushPendingSaves, navigate, session]);

  const openSaveForLater = useCallback(() => setShowSaveForLater(true), []);
  const closeSaveForLater = useCallback(() => setShowSaveForLater(false), []);

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner} />
        <p style={styles.loadingText}>Preparing your book…</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div style={styles.loading}>
        <p style={styles.errorText}>{error || 'Unable to start a new book draft right now.'}</p>
        <button type="button" style={styles.retryButton} onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      <BookPrivacyModal
        open={showPrivacy}
        version={PRIVACY_ACK_VERSION}
        onAcknowledge={handleAcknowledgePrivacy}
        onDecline={() => navigate('/dashboard?section=memoir')}
      />

      {showSaveForLater && (
        <div style={styles.saveOverlay} role="dialog" aria-modal="true">
          <div style={styles.saveModalWrap}>
            <BookSaveForLater session={session} updateSession={updateSession} onClose={closeSaveForLater} />
          </div>
        </div>
      )}

      {useChat ? (
        <BookChatEngine
          session={session}
          steps={steps}
          ensureServerSession={ensureServerSession}
          updateSession={updateSession}
          updateNestedSession={updateNestedSession}
          markStepSkipped={markStepSkipped}
          markStepBlankPrint={markStepBlankPrint}
          onOpenSaveForLater={openSaveForLater}
          onComplete={handleComplete}
          flushPendingSaves={flushPendingSaves}
        />
      ) : (
        <BookInterviewEngine
          session={session}
          steps={steps}
          ensureServerSession={ensureServerSession}
          updateSession={updateSession}
          updateNestedSession={updateNestedSession}
          markStepSkipped={markStepSkipped}
          markStepBlankPrint={markStepBlankPrint}
          onOpenSaveForLater={openSaveForLater}
          onComplete={handleComplete}
          flushPendingSaves={flushPendingSaves}
        />
      )}
    </>
  );
};

const styles = {
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#000',
    color: '#fff'
  },
  spinner: {
    width: 40,
    height: 40,
    border: '3px solid rgba(207,181,59,0.2)',
    borderTop: '3px solid #cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  loadingText: { marginTop: '1rem', opacity: 0.7, fontSize: '0.9rem' },
  errorText: { color: '#f87171', marginBottom: '1rem', maxWidth: 420, textAlign: 'center', padding: '0 1rem' },
  retryButton: {
    background: 'rgba(207,181,59,0.15)', border: '1px solid rgba(207,181,59,0.35)',
    color: '#cfb53b', padding: '0.6rem 1.5rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem'
  },
  saveOverlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 950
  },
  saveModalWrap: { width: '100%', maxWidth: 480 }
};

export default MemoirBook;
