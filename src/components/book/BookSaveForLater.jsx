import React, { useState } from 'react';
import { Save, Mail, Loader2, Check, AlertCircle } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Inline "Save for later" panel that captures an email address,
 * persists it to the server-backed session, and confirms reminder enrollment.
 */
const BookSaveForLater = ({ session, updateSession, onClose, compact }) => {
  const [email, setEmail] = useState(session?.email || '');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const optedOut = Boolean(session?.reminders?.optedOut);

  const handleSubmit = async (event) => {
    event?.preventDefault?.();
    if (!session?.sessionId) {
      setError('Save unavailable — your draft is not connected to the server yet. Try again in a moment.');
      setStatus('error');
      return;
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      setError('Please enter a valid email address so we can email you the resume link.');
      setStatus('error');
      return;
    }
    setStatus('saving');
    setError(null);

    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const body = JSON.stringify({
      email: email.trim().toLowerCase(),
      reminders: { optedOut: false, suppressed: false }
    });

    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body
    }).catch(() => null);

    if (response?.ok) {
      updateSession({
        email: email.trim().toLowerCase(),
        reminders: { ...(session.reminders || {}), optedOut: false, suppressed: false }
      });
      setStatus('saved');
      return;
    }

    const errBody = response ? await response.json().catch(() => ({})) : {};
    setError(errBody.error || 'Could not save your draft. Please check your connection and try again.');
    setStatus('error');
  };

  const handleOptOut = async () => {
    if (!session?.sessionId) return;
    setStatus('saving');
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ reminders: { ...(session.reminders || {}), optedOut: true } })
    }).catch(() => null);

    if (response?.ok) {
      updateSession({ reminders: { ...(session.reminders || {}), optedOut: true } });
      setStatus('opted_out');
    } else {
      setError('Could not update your reminder settings. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div style={{ ...styles.container, padding: compact ? '1rem' : '1.25rem' }}>
      <div style={styles.headerRow}>
        <div style={styles.headerIcon}>
          <Save size={18} color="#cfb53b" />
        </div>
        <div style={{ flex: 1 }}>
          <p style={styles.title}>Save your draft for later</p>
          <p style={styles.subtitle}>
            We'll email you a private resume link. Your progress is always saved automatically, but reminders make it easier to come back.
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} style={styles.closeBtn} aria-label="Close save dialog">×</button>
        )}
      </div>

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.inputRow}>
          <Mail size={16} color="rgba(235,235,245,0.5)" style={{ position: 'absolute', left: 12, top: 13 }} />
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={styles.input}
            aria-label="Email address"
            autoComplete="email"
          />
        </div>
        <button
          type="submit"
          disabled={status === 'saving'}
          style={{ ...styles.primaryBtn, opacity: status === 'saving' ? 0.7 : 1 }}
        >
          {status === 'saving' ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
          {status === 'saving' ? 'Saving…' : 'Save & email me a resume link'}
        </button>
      </form>

      {status === 'saved' && (
        <div style={styles.success}>
          <Check size={16} color="#22c55e" />
          <span>Saved. We'll email <strong>{email}</strong> a resume link and gentle reminders. You can opt out anytime.</span>
        </div>
      )}

      {status === 'error' && error && (
        <div style={styles.errorBox}>
          <AlertCircle size={16} color="#f87171" />
          <span>{error}</span>
        </div>
      )}

      {!optedOut && (
        <button type="button" onClick={handleOptOut} style={styles.linkBtn}>
          Don't email me reminders for this book
        </button>
      )}
      {optedOut && status !== 'saved' && (
        <p style={styles.optedOutNote}>Reminder emails are currently turned off for this book.</p>
      )}

      <p style={styles.tinyNote}>
        We never sell your address. Resume links are tied to this draft only — keep them private.
      </p>
    </div>
  );
};

const styles = {
  container: {
    background: 'rgba(28,28,30,0.95)',
    border: '1px solid rgba(207,181,59,0.25)',
    borderRadius: 14,
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem'
  },
  headerRow: { display: 'flex', alignItems: 'flex-start', gap: '0.75rem' },
  headerIcon: {
    width: 32, height: 32, borderRadius: 8, background: 'rgba(207,181,59,0.12)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
  },
  closeBtn: {
    background: 'none', border: 'none', color: 'rgba(235,235,245,0.6)', cursor: 'pointer',
    fontSize: '1.5rem', padding: '0 0.25rem', lineHeight: 1
  },
  title: { margin: 0, fontWeight: 600, fontSize: '0.95rem' },
  subtitle: { margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'rgba(235,235,245,0.6)', lineHeight: 1.5 },
  form: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' },
  inputRow: { position: 'relative', flex: 1, minWidth: 220 },
  input: {
    width: '100%', background: 'rgba(120,120,128,0.18)', border: '1px solid rgba(84,84,88,0.45)',
    borderRadius: 10, padding: '0.6rem 0.75rem 0.6rem 2.1rem', color: '#fff',
    fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box'
  },
  primaryBtn: {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none',
    color: '#000', padding: '0.6rem 1rem', borderRadius: 10, cursor: 'pointer',
    fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap'
  },
  success: {
    background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
    color: '#bbf7d0', borderRadius: 10, padding: '0.6rem 0.75rem',
    display: 'flex', gap: '0.45rem', alignItems: 'flex-start', fontSize: '0.85rem', lineHeight: 1.5
  },
  errorBox: {
    background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.35)',
    color: '#fecaca', borderRadius: 10, padding: '0.6rem 0.75rem',
    display: 'flex', gap: '0.45rem', alignItems: 'flex-start', fontSize: '0.85rem', lineHeight: 1.5
  },
  linkBtn: {
    background: 'none', border: 'none', color: 'rgba(207,181,59,0.85)',
    cursor: 'pointer', fontSize: '0.8rem', textDecoration: 'underline',
    padding: 0, textAlign: 'left', alignSelf: 'flex-start'
  },
  optedOutNote: { margin: 0, fontSize: '0.8rem', color: 'rgba(235,235,245,0.55)' },
  tinyNote: { margin: 0, fontSize: '0.75rem', color: 'rgba(235,235,245,0.4)' }
};

export default BookSaveForLater;
