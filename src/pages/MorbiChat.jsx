/**
 * Agentic chat UI for Morbi (H200 OpenAI-compatible API at morbi.heir.es).
 * Three-column layout: left nav + thread list, center chat, right skills/context panel.
 * Uses backend proxy for per-user memory, per-thread conversations, and token-based credits.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, AlertTriangle, Loader2, Plus, MessageSquare, BarChart3, FileText, Layers, X, Menu, Zap, TrendingUp, Clock, CreditCard, Trash2 } from 'lucide-react';
import { Facehash } from 'facehash';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SEO from '../components/SEO';
import { useAuth } from '../hooks/useAuth';
import { normalizeMorbiBaseUrl } from '../utils/morbiUrl';
import monitoring from '../services/monitoring';
import { API } from '../config';

const DEFAULT_MORBI_URL = 'https://morbi.heir.es';
const MAX_ATTACHMENTS = 5;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const THREAD_STORAGE_KEY = 'morbi_active_thread';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return new Date(dateStr).toLocaleDateString();
}

export default function MorbiChat() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth({ redirect: false });
  const baseUrl = useMemo(
    () => normalizeMorbiBaseUrl(import.meta.env.VITE_MORBI_URL || DEFAULT_MORBI_URL),
    []
  );

  const userFirstName = currentUser?.profile?.firstName?.trim();
  const userLastName = currentUser?.profile?.lastName?.trim();
  const userEmailHandle = currentUser?.email?.includes('@') ? currentUser.email.split('@')[0] : null;
  const greetingName = userFirstName || userLastName || userEmailHandle || 'there';
  const userFullName = (userFirstName || userLastName) ? `${userFirstName || ''} ${userLastName || ''}`.trim() : '';
  const facehashSeed = userFullName || currentUser?.email || 'You';

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modelId, setModelId] = useState('');
  const [modelList, setModelList] = useState([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [attachmentError, setAttachmentError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [credits, setCredits] = useState(null);
  const [creditsLoading, setCreditsLoading] = useState(true);
  const [usageData, setUsageData] = useState(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(() => {
    try { return sessionStorage.getItem(THREAD_STORAGE_KEY) || 'default'; } catch { return 'default'; }
  });
  const [threadsLoading, setThreadsLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const apiBase = API.URL || '';

  useEffect(() => {
    try { sessionStorage.setItem(THREAD_STORAGE_KEY, activeThreadId); } catch { /* noop */ }
  }, [activeThreadId]);

  const loadCredits = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/api/morbi/wallet`, { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        setCredits(json.data);
      }
    } catch (e) {
      console.error('[MorbiChat] loadCredits failed:', e?.message);
    } finally {
      setCreditsLoading(false);
    }
  }, [apiBase]);

  const loadUsageData = useCallback(async () => {
    try {
      setUsageLoading(true);
      const res = await fetch(`${apiBase}/api/morbi/usage?limit=30`, { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setUsageData(json.data);
        }
      }
    } catch (e) {
      console.error('[MorbiChat] loadUsageData failed:', e?.message);
    } finally {
      setUsageLoading(false);
    }
  }, [apiBase]);

  const loadThreads = useCallback(async () => {
    try {
      setThreadsLoading(true);
      const res = await fetch(`${apiBase}/api/morbi/threads`, { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        setThreads(json.data || []);
      }
    } catch (e) {
      console.error('[MorbiChat] loadThreads failed:', e?.message);
    } finally {
      setThreadsLoading(false);
    }
  }, [apiBase]);

  const loadMemory = useCallback(async (threadId) => {
    const tid = threadId || activeThreadId;
    try {
      const res = await fetch(`${apiBase}/api/morbi/memory?threadId=${encodeURIComponent(tid)}`, { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        const msgs = json.data?.messages || [];
        setMessages(msgs.map((m) => ({ role: m.role, content: m.content })));
      } else {
        setMessages([]);
      }
    } catch (e) {
      console.error('[MorbiChat] loadMemory failed:', e?.message);
      setMessages([]);
    }
  }, [apiBase, activeThreadId]);

  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const loadModels = useCallback(async () => {
    if (!apiBase) return;
    setModelsLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/morbi/models`, { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      const list = data?.data || [];
      const first = list[0]?.id || 'default';
      setModelId(first);
      setModelList(list);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(e?.message || 'Failed to load models');
      setError(err.message);
      console.error('[MorbiChat] loadModels failed:', err.message, err);
      try {
        monitoring?.captureError?.(err, { source: 'MorbiChat', endpoint: 'loadModels', apiBase });
      } catch (_) { /* monitoring must not break UI */ }
    } finally {
      setModelsLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    loadModels();
    loadMemory(activeThreadId);
    loadCredits();
    loadThreads();
  }, [loadModels, loadCredits, loadThreads]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeTab === 'usage') {
      loadUsageData();
    }
  }, [activeTab, loadUsageData]);

  const switchThread = useCallback((threadId) => {
    if (threadId === activeThreadId) return;
    setActiveThreadId(threadId);
    setMessages([]);
    setError(null);
    setActiveTab('chat');
    loadMemory(threadId);
    setSidebarOpen(false);
  }, [activeThreadId, loadMemory]);

  const createThread = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/api/morbi/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({})
      });
      if (res.ok) {
        const json = await res.json();
        const newThread = json.data;
        setThreads((prev) => [newThread, ...prev]);
        setActiveThreadId(newThread.id);
        setMessages([]);
        setError(null);
        setActiveTab('chat');
        setSidebarOpen(false);
      }
    } catch (e) {
      console.error('[MorbiChat] createThread failed:', e?.message);
    }
  }, [apiBase]);

  const deleteThread = useCallback(async (threadId) => {
    try {
      const res = await fetch(`${apiBase}/api/morbi/threads/${encodeURIComponent(threadId)}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setThreads((prev) => prev.filter((t) => t.id !== threadId));
        if (activeThreadId === threadId) {
          setActiveThreadId('default');
          setMessages([]);
          loadMemory('default');
        }
      }
    } catch (e) {
      console.error('[MorbiChat] deleteThread failed:', e?.message);
    }
  }, [apiBase, activeThreadId, loadMemory]);

  const handleFileSelect = useCallback((e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    setAttachmentError(null);
    if (files.length === 0) return;
    if (pendingAttachments.length + files.length > MAX_ATTACHMENTS) {
      setAttachmentError(`Maximum ${MAX_ATTACHMENTS} images.`);
      return;
    }
    const validTypes = new Set(ACCEPTED_IMAGE_TYPES);
    Promise.all(
      files.map(async (file) => {
        if (!validTypes.has(file.type)) {
          throw new Error(`${file.name}: unsupported type. Use JPEG, PNG, GIF, or WebP.`);
        }
        if (file.size > MAX_IMAGE_SIZE_BYTES) {
          throw new Error(`${file.name}: over 5MB.`);
        }
        return readFileAsDataUrl(file);
      })
    ).then((urls) => {
      setPendingAttachments((prev) => prev.slice(0, MAX_ATTACHMENTS - urls.length).concat(urls));
    }).catch((err) => {
      setAttachmentError(err?.message || 'Failed to add image.');
    });
  }, [pendingAttachments.length]);

  const removeAttachment = useCallback((index) => {
    setPendingAttachments((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError(null);
  }, []);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if ((!text && pendingAttachments.length === 0) || loading || !apiBase) return;

    const hasAttachments = pendingAttachments.length > 0;
    const userContent = hasAttachments
      ? [
          { type: 'text', text: text || '(image attached)' },
          ...pendingAttachments.map((url) => ({ type: 'image_url', image_url: { url } }))
        ]
      : text;
    setMessages((prev) => [...prev, { role: 'user', content: hasAttachments ? [{ type: 'text', text: text || '(image attached)' }, ...pendingAttachments.map((url) => ({ type: 'image_url', url }))] : text }]);
    setInput('');
    setPendingAttachments([]);
    setAttachmentError(null);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${apiBase}/api/morbi/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          model: modelId || 'default',
          messages: [{ role: 'user', content: userContent }],
          max_tokens: 4096,
          temperature: 0.7,
          threadId: activeThreadId
        })
      });

      const data = await res.json();

      if (!res.ok) {
        const rawErr = data?.error;
        const errMsg = typeof rawErr === 'string' ? rawErr : rawErr?.message || `${res.status} ${res.statusText}`;
        setError(errMsg);
        if (res.status === 429 && data?.throttled) {
          setMessages((prev) => [...prev, {
            role: 'assistant',
            content: `You've reached your ${credits?.plan === 'free' ? 'daily' : 'monthly'} token limit. ${data?.nextReset ? `Resets ${new Date(data.nextReset).toLocaleDateString()}.` : ''} Upgrade for more tokens.`
          }]);
        } else {
          setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${errMsg}` }]);
        }
        loadCredits();
        return;
      }

      const content = data?.data?.content ?? '';
      const toolsUsed = data?.data?.toolsUsed;
      setMessages((prev) => [...prev, { role: 'assistant', content, toolsUsed }]);
      if (data?.data?.credits) {
        setCredits((c) => c ? {
          ...c,
          tokensRemaining: data.data.credits.tokensRemaining,
          bonusTokens: data.data.credits.bonusTokens ?? c.bonusTokens,
          totalAvailable: data.data.credits.totalAvailable ?? c.totalAvailable,
          throttled: data.data.credits.throttled
        } : c);
      }

      setThreads((prev) => {
        const existing = prev.find((t) => t.id === activeThreadId);
        if (existing) {
          const updated = prev.map((t) => t.id === activeThreadId
            ? { ...t, messageCount: (t.messageCount || 0) + 2, title: t.title || (typeof text === 'string' ? text.slice(0, 80) : ''), updatedAt: new Date().toISOString() }
            : t
          );
          return updated.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        }
        return [{ id: activeThreadId, title: typeof text === 'string' ? text.slice(0, 80) : 'New chat', messageCount: 2, updatedAt: new Date().toISOString() }, ...prev];
      });

      loadCredits();
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      setError(err.message);
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
      console.error('[MorbiChat] sendMessage failed:', err.message, err);
      monitoring?.captureError?.(err, { source: 'MorbiChat', endpoint: 'chat', apiBase });
    } finally {
      setLoading(false);
    }
  }, [apiBase, input, loading, modelId, pendingAttachments, credits?.plan, loadCredits, activeThreadId]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const suggestedPrompts = useMemo(() => [
    'What is the inheritance tax in France?',
    'Calculate Islamic inheritance for 2 sons and 1 daughter',
    'Compare common law vs civil law inheritance',
    'Estimate gas for deploying a contract on Polygon'
  ], []);

  const showPromptBlock = messages.length === 0 && !loading;
  const activeThread = threads.find((t) => t.id === activeThreadId);

  return (
    <div className="morbi-chat">
      <SEO
        title="Morbi Chat | HEIR"
        description="Chat with Morbi (H200) — agentic frontend for the HEIR inference endpoint."
        path="/morbi"
      />

      {/* Mobile header */}
      <div className="morbi-chat__mobile-header">
        <div className="morbi-chat__mobile-header-left">
          <button type="button" className="morbi-chat__mobile-menu-btn" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
            <Menu size={22} />
          </button>
          <span className="morbi-chat__mobile-title">{activeThread?.title || 'Morbi'}</span>
        </div>
        <button
          type="button"
          className="morbi-chat__mobile-menu-btn"
          aria-label="New thread"
          onClick={createThread}
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Mobile overlay */}
      <div
        className={`morbi-chat__mobile-overlay ${sidebarOpen ? 'morbi-chat__mobile-overlay--visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      {/* Left sidebar */}
      <aside className={`morbi-chat__sidebar ${sidebarOpen ? 'morbi-chat__sidebar--open' : ''}`}>
        <div className="morbi-chat__sidebar-credits">
          <div className="morbi-chat__sidebar-credits-header">
            <Zap size={16} style={{ color: '#10b981' }} />
            <span>Credits</span>
          </div>
          {creditsLoading ? (
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Loading...</p>
          ) : credits ? (
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.25rem' }}>
                {credits.throttled ? (
                  <span style={{ color: '#ef4444' }}>Throttled</span>
                ) : (
                  <span>{credits.credits?.toLocaleString() || 0} tokens</span>
                )}
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {credits.plan || 'Free'} plan
                {credits.limit > 0 && ` \u2022 ${Math.round((credits.used || 0) / credits.limit * 100)}% used`}
              </p>
            </div>
          ) : (
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>No data</p>
          )}
        </div>
        
        <nav className="morbi-chat__sidebar-nav">
          <button type="button" onClick={createThread}>
            <Plus size={18} />
            New Thread
          </button>
          <button type="button" onClick={() => { setActiveTab('usage'); setSidebarOpen(false); }}>
            <BarChart3 size={18} />
            Usage
          </button>
          <button type="button" onClick={() => { navigate('/morbi/billing'); setSidebarOpen(false); }}>
            <CreditCard size={18} />
            Billing & Upgrade
          </button>
          <button type="button" onClick={() => { navigate('/status-h200'); setSidebarOpen(false); }}>
            <FileText size={18} />
            Status
          </button>
          <button type="button" onClick={() => { navigate('/'); setSidebarOpen(false); }}>
            <Layers size={18} />
            Home
          </button>
        </nav>

        <div className="morbi-chat__recents">
          <div className="morbi-chat__recents-title">Threads</div>
          <div className="morbi-chat__recents-list">
            {threadsLoading && threads.length === 0 ? (
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', padding: '0.5rem 0.75rem' }}>Loading...</p>
            ) : threads.length === 0 ? (
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', padding: '0.5rem 0.75rem' }}>No threads yet</p>
            ) : (
              threads.map((thread) => (
                <div
                  key={thread.id}
                  className={`morbi-chat__thread-item ${thread.id === activeThreadId ? 'morbi-chat__thread-item--active' : ''}`}
                >
                  <button
                    type="button"
                    className="morbi-chat__thread-btn"
                    title={thread.title || 'Untitled thread'}
                    onClick={() => switchThread(thread.id)}
                  >
                    <MessageSquare size={14} style={{ flexShrink: 0 }} />
                    <span className="morbi-chat__thread-title">{thread.title || 'New chat'}</span>
                    <span className="morbi-chat__thread-time">{formatRelativeTime(thread.updatedAt)}</span>
                  </button>
                  {thread.id !== 'default' && (
                    <button
                      type="button"
                      className="morbi-chat__thread-delete"
                      aria-label={`Delete thread: ${thread.title || 'Untitled'}`}
                      onClick={(e) => { e.stopPropagation(); deleteThread(thread.id); }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {threads.length > 0 && (
          <div className="morbi-chat__recents" style={{ borderTop: 'none', paddingTop: 0 }}>
            <div className="morbi-chat__recents-title">Suggested prompts</div>
            <div className="morbi-chat__recents-list">
              {suggestedPrompts.map((label, i) => (
                <button
                  key={i}
                  type="button"
                  className="morbi-chat__recents-item"
                  title={label}
                  onClick={() => { setInput(label); setSidebarOpen(false); setActiveTab('chat'); }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Center: tabs + prompt or messages + input */}
      <main className="morbi-chat__center">
        <div className="morbi-chat__tabs">
          <button
            type="button"
            className={`morbi-chat__tab ${activeTab === 'chat' ? 'morbi-chat__tab--active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            {activeThread?.title ? activeThread.title.slice(0, 30) : 'Chat'}
          </button>
          <button
            type="button"
            className={`morbi-chat__tab ${activeTab === 'usage' ? 'morbi-chat__tab--active' : ''}`}
            onClick={() => setActiveTab('usage')}
          >
            Usage
          </button>
          {currentUser && (
            <div className="morbi-chat__user-chip" title={userFullName || currentUser.email || 'You'}>
              <div className="morbi-chat__user-avatar" aria-hidden>
                <Facehash
                  name={facehashSeed}
                  size={28}
                  colors={['#cfb53b', '#b8942d', '#8b6914', '#d4a843', '#e8c84a']}
                  variant="gradient"
                  interactive={false}
                  showInitial
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="morbi-chat__error" role="alert">
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'chat' && showPromptBlock && (
          <div className="morbi-chat__prompt-block">
            <div className="morbi-chat__prompt-avatars" aria-hidden>
              <div className="morbi-chat__prompt-avatar">
                <Facehash
                  name={facehashSeed}
                  size={56}
                  colors={['#cfb53b', '#b8942d', '#8b6914', '#d4a843', '#e8c84a']}
                  variant="gradient"
                  interactive={false}
                  showInitial
                />
              </div>
              <div className="morbi-chat__prompt-bot">
                <Bot size={32} className="morbi-chat__prompt-icon" />
              </div>
            </div>
            <p className="morbi-chat__prompt-text">Hi {greetingName}, what can I help with today?</p>
            <p className="morbi-chat__panel-desc" style={{ marginTop: '0.5rem' }}>
              Model: {modelsLoading ? '\u2026' : (modelId || 'default')} \u00b7 {baseUrl}
            </p>
          </div>
        )}

        {activeTab === 'chat' && !showPromptBlock && (
          <div className="morbi-chat__messages">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`morbi-chat__message ${msg.role === 'user' ? 'morbi-chat__message--user' : ''}`}
              >
                <div className="morbi-chat__message-label">{msg.role === 'user' ? 'You' : 'Morbi'}</div>
                <div className="morbi-chat__message-body">
                  {typeof msg.content === 'string'
                    ? msg.role === 'assistant'
                      ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      : msg.content
                    : Array.isArray(msg.content)
                      ? msg.content.map((part, j) => {
                          if (part.type === 'text' && part.text) {
                            return msg.role === 'assistant'
                              ? <ReactMarkdown key={j} remarkPlugins={[remarkGfm]}>{part.text}</ReactMarkdown>
                              : <span key={j}>{part.text}</span>;
                          }
                          const src = part.url || part.image_url?.url;
                          if (src) return <span key={j} className="morbi-chat__msg-img-wrap"><img src={src} alt="Attachment" className="morbi-chat__msg-img" /></span>;
                          return null;
                        })
                      : String(msg.content)}
                  {msg.role === 'assistant' && msg.toolsUsed?.length > 0 && (
                    <div className="morbi-chat__tools-used" title="HEIR platform tools used">
                      <Zap size={12} />
                      <span>Used: {msg.toolsUsed.join(', ').replace(/_/g, ' ')}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.85rem', opacity: 0.8 }}>
                <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} />
                <span>Morbi is thinking\u2026</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {activeTab === 'usage' && (
          <div className="morbi-chat__usage">
            {usageLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}>
                <Loader2 size={24} style={{ animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
                <p style={{ marginTop: '1rem', color: 'var(--dev-text-muted)' }}>Loading usage data...</p>
              </div>
            ) : usageData ? (
              <div style={{ padding: '1.5rem' }}>
                <div className="morbi-chat__usage-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                  <div className="morbi-chat__usage-stat">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <Zap size={18} style={{ color: '#10b981' }} />
                      <span style={{ fontSize: '0.875rem', color: 'var(--dev-text-muted)' }}>Tokens Today</span>
                    </div>
                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {usageData.summary?.tokensUsedToday?.toLocaleString() || 0}
                    </p>
                  </div>
                  
                  <div className="morbi-chat__usage-stat">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <TrendingUp size={18} style={{ color: '#3b82f6' }} />
                      <span style={{ fontSize: '0.875rem', color: 'var(--dev-text-muted)' }}>This Month</span>
                    </div>
                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {usageData.summary?.tokensUsedThisMonth?.toLocaleString() || 0}
                    </p>
                  </div>
                  
                  <div className="morbi-chat__usage-stat">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <BarChart3 size={18} style={{ color: '#a855f7' }} />
                      <span style={{ fontSize: '0.875rem', color: 'var(--dev-text-muted)' }}>Last 7 Days</span>
                    </div>
                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {usageData.summary?.last7dTokens?.toLocaleString() || 0}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--dev-text-muted)' }}>
                      {usageData.summary?.last7dRequests || 0} requests
                    </p>
                  </div>
                  
                  <div className="morbi-chat__usage-stat">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <Clock size={18} style={{ color: '#f59e0b' }} />
                      <span style={{ fontSize: '0.875rem', color: 'var(--dev-text-muted)' }}>All Time</span>
                    </div>
                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {usageData.summary?.totalTokensUsed?.toLocaleString() || 0}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--dev-text-muted)' }}>
                      {usageData.summary?.totalRequests || 0} requests
                    </p>
                  </div>
                </div>

                {usageData.wallet && (
                  <div style={{ marginBottom: '2rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: '0.5rem', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: '500' }}>
                        {usageData.wallet.plan === 'free' ? 'Daily Usage' : 'Monthly Usage'}
                      </span>
                      <span style={{ fontSize: '0.75rem', padding: '0.125rem 0.5rem', borderRadius: '9999px', background: 'var(--dev-accent-bg)', color: 'var(--dev-accent)' }}>
                        {usageData.wallet.plan} plan
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <span style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>
                        {(usageData.wallet.plan === 'free' ? usageData.summary?.tokensUsedToday : usageData.summary?.tokensUsedThisMonth)?.toLocaleString() || 0}
                      </span>
                      <span style={{ color: 'var(--dev-text-muted)' }}>
                        / {usageData.wallet.limit ? usageData.wallet.limit.toLocaleString() : '\u221E'} tokens
                      </span>
                    </div>
                    {usageData.wallet.limit > 0 && (
                      <>
                        <div style={{ width: '100%', height: '0.5rem', borderRadius: '9999px', background: 'var(--dev-card-border)', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(100, ((usageData.wallet.plan === 'free' ? usageData.summary?.tokensUsedToday : usageData.summary?.tokensUsedThisMonth) || 0) / usageData.wallet.limit * 100)}%`,
                              height: '100%',
                              background: 'linear-gradient(90deg, #10b981, #14b8a6)',
                              transition: 'width 0.5s ease'
                            }}
                          />
                        </div>
                        <p style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--dev-text-muted)' }}>
                          {Math.round(((usageData.wallet.plan === 'free' ? usageData.summary?.tokensUsedToday : usageData.summary?.tokensUsedThisMonth) || 0) / usageData.wallet.limit * 100)}% used
                        </p>
                      </>
                    )}
                  </div>
                )}

                {usageData.dailyUsage && usageData.dailyUsage.length > 0 && (
                  <div style={{ padding: '1rem', background: 'var(--color-surface)', borderRadius: '0.5rem', border: '1px solid var(--color-border)' }}>
                    <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: '500' }}>Daily Token Usage</h3>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '150px' }}>
                      {usageData.dailyUsage.slice(-30).map((day) => {
                        const maxTokens = Math.max(...usageData.dailyUsage.map(d => d.tokens), 1);
                        const height = Math.max(2, (day.tokens / maxTokens) * 120);
                        return (
                          <div
                            key={day.date}
                            title={`${day.date}: ${day.tokens.toLocaleString()} tokens`}
                            style={{
                              flex: 1,
                              height: `${height}px`,
                              background: 'linear-gradient(180deg, #10b981, #14b8a6)',
                              borderRadius: '2px 2px 0 0',
                              cursor: 'pointer',
                              transition: 'opacity 0.2s',
                              minWidth: '2px'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: '0.5rem', border: '1px solid var(--color-border)' }}>
                  <p style={{ fontSize: '0.875rem', color: 'var(--dev-text-muted)', marginBottom: '0.5rem' }}>
                    Need detailed analytics or admin views?
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/status-h200')}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'var(--color-primary)',
                      color: 'white',
                      borderRadius: '0.375rem',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.875rem'
                    }}
                  >
                    View Full Platform Status →
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center' }}>
                <p>No usage data available</p>
              </div>
            )}
          </div>
        )}

        {attachmentError && activeTab === 'chat' && (
          <div className="morbi-chat__error" role="alert" style={{ margin: '0 1.5rem 0.5rem' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>{attachmentError}</span>
          </div>
        )}
        {activeTab === 'chat' && <div className="morbi-chat__input-row">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            className="morbi-chat__file-input"
            aria-hidden
            onChange={handleFileSelect}
          />
          <div className="morbi-chat__input-group">
            <div className="morbi-chat__input-wrap">
              <button
                type="button"
                className="morbi-chat__input-add"
                aria-label="Add image attachment"
                title="Add image (JPEG, PNG, GIF, WebP, max 5MB)"
                disabled={pendingAttachments.length >= MAX_ATTACHMENTS}
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus size={18} />
              </button>
              <textarea
                ref={textareaRef}
                className="morbi-chat__input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Reply..."
                rows={1}
                disabled={loading}
                aria-label="Message"
              />
              <select
                className="morbi-chat__model-select"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                aria-label="Model"
              >
                {modelList.length === 0 && <option value="">{modelsLoading ? '\u2026' : 'default'}</option>}
                {modelList.map((m) => (
                  <option key={m.id} value={m.id}>{m.id}</option>
                ))}
              </select>
            </div>
            {pendingAttachments.length > 0 && (
              <div className="morbi-chat__attachments">
                {pendingAttachments.map((url, idx) => (
                  <span key={idx} className="morbi-chat__attachment-preview">
                    <img src={url} alt="" />
                    <button type="button" aria-label="Remove attachment" onClick={() => removeAttachment(idx)} className="morbi-chat__attachment-remove">
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="morbi-chat__send"
            onClick={sendMessage}
            disabled={loading || (!input.trim() && pendingAttachments.length === 0)}
            aria-label="Send"
          >
            <Send size={20} />
          </button>
        </div>}
      </main>

      {/* Right panel: skills & context */}
      <aside className="morbi-chat__panel">
        <div className="morbi-chat__panel-section">
          <div className="morbi-chat__panel-title">Credits</div>
          {creditsLoading ? (
            <p className="morbi-chat__panel-desc">Loading\u2026</p>
          ) : credits ? (
            <>
              <p className="morbi-chat__panel-desc">
                <Zap size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {credits.throttled && !(credits.bonusTokens > 0) ? (
                  <span className="morbi-chat__credits-throttled">Throttled</span>
                ) : (
                  <span>{(credits.tokensRemaining ?? 0).toLocaleString()} tokens left</span>
                )}
                {credits.plan && (
                  <span className="morbi-chat__credits-plan"> \u00b7 {credits.plan}</span>
                )}
              </p>
              {(credits.bonusTokens > 0) && (
                <p className="morbi-chat__panel-desc" style={{ fontSize: '0.75rem', color: 'var(--dev-accent, #10b981)' }}>
                  + {credits.bonusTokens.toLocaleString()} bonus
                </p>
              )}
              {credits.nextReset && (
                <p className="morbi-chat__panel-desc" style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                  Resets {new Date(credits.nextReset).toLocaleDateString()}
                </p>
              )}
              {(credits.plan === 'free' || credits.throttled) && (
                <button
                  type="button"
                  className="morbi-chat__upgrade-link"
                  onClick={() => {
                    fetch(`${apiBase}/api/morbi/checkout`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      credentials: 'include',
                      body: JSON.stringify({ plan: 'pro' })
                    })
                      .then((r) => r.json())
                      .then((d) => { if (d.data?.checkoutUrl) window.location.href = d.data.checkoutUrl; else if (d.error) setError(d.error); });
                  }}
                >
                  Upgrade to Pro ($19/mo)
                </button>
              )}
              <button
                type="button"
                className="morbi-chat__upgrade-link"
                style={{ marginTop: 4, fontSize: '0.75rem', opacity: 0.85 }}
                onClick={() => navigate('/morbi/billing#credits')}
              >
                Buy Tokens
              </button>
            </>
          ) : (
            <p className="morbi-chat__panel-desc">\u2014</p>
          )}
        </div>
        <div className="morbi-chat__panel-section">
          <div className="morbi-chat__panel-title">Thread</div>
          <div className="morbi-chat__progress-dots">
            {[0, 1, 2, 3].map((i) => {
              const pairCount = Math.floor(messages.length / 2);
              const done = i < pairCount;
              const active = i === pairCount && messages.length > 0;
              return (
                <span
                  key={i}
                  className={`morbi-chat__progress-dot ${done ? 'morbi-chat__progress-dot--done' : ''} ${active ? 'morbi-chat__progress-dot--active' : ''}`}
                />
              );
            })}
          </div>
          <p className="morbi-chat__panel-desc">{activeThread?.title || 'Default thread'} ({Math.floor(messages.length / 2)} pairs)</p>
        </div>
        <div className="morbi-chat__panel-section">
          <div className="morbi-chat__panel-title">Skills & instructions</div>
          <ul className="morbi-chat__panel-list">
            <li><FileText size={14} /> OpenAI-compatible chat</li>
            <li><Zap size={14} /> HEIR platform tools (jurisdiction, calculations, contracts)</li>
            <li><FileText size={14} /> Estate & actuarial reasoning</li>
            <li>
              <a href={baseUrl ? `${baseUrl}/docs` : '#'} target="_blank" rel="noopener noreferrer">API docs / OpenAPI</a>
            </li>
          </ul>
        </div>
        <div className="morbi-chat__panel-section">
          <div className="morbi-chat__panel-title">Context</div>
          <p className="morbi-chat__panel-desc">Track tools and referenced files used in this task.</p>
          <ul className="morbi-chat__panel-list">
            <li>Endpoint: {baseUrl}</li>
            <li>Model: {modelId || '\u2014'}</li>
            <li>Thread: {activeThreadId}</li>
            <li>Messages: {messages.length}</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
