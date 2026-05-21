import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, Printer, RefreshCcw, X } from 'lucide-react';

const HEADLINES = [
  {
    icon: ShieldCheck,
    title: 'Stored securely on HEIR servers',
    body: 'Your drafts, photos, and answers are saved on our servers so you can save and resume, get reminders, and pull in your estate data later. Storage uses TLS in transit and encryption at rest.'
  },
  {
    icon: Printer,
    title: 'Shared with our print partner at order time',
    body: 'When you place an order, the final book contents are shared with our print and shipping vendor (Lulu) so the book can be produced and mailed to you.'
  },
  {
    icon: AlertTriangle,
    title: 'Never type secrets you would not want printed',
    body: 'Do not enter passwords, seed phrases, PINs, full account numbers, or anything else that would be dangerous if it ended up in a printed book or in our staff support tools.'
  },
  {
    icon: RefreshCcw,
    title: 'You stay in control',
    body: 'You can delete a draft, reset answers, or skip any section at any time. AI-generated images are opt-in — you can review every image before it ends up in your book.'
  }
];

const BookPrivacyModal = ({ open, onAcknowledge, onDecline, version }) => {
  const [aiImageryOptIn, setAiImageryOptIn] = useState(false);
  const [estateImportConsent, setEstateImportConsent] = useState(false);
  if (!open) return null;

  return (
    <div style={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="bookPrivacyTitle">
      <div style={styles.modal}>
        <button type="button" onClick={onDecline} style={styles.closeBtn} aria-label="Cancel">
          <X size={18} />
        </button>

        <h2 id="bookPrivacyTitle" style={styles.title}>How your memoir book is stored</h2>
        <p style={styles.subtitle}>
          A quick explanation before you start. Tap each item to expand.
        </p>

        <div style={styles.list}>
          {HEADLINES.map(({ icon: Icon, title, body }, idx) => (
            <div key={title} style={{ ...styles.row, borderTop: idx === 0 ? 'none' : '1px solid rgba(84,84,88,0.25)' }}>
              <div style={styles.rowIcon}>
                <Icon size={18} color="#cfb53b" />
              </div>
              <div>
                <p style={styles.rowTitle}>{title}</p>
                <p style={styles.rowBody}>{body}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={styles.consents}>
          <label style={styles.consentRow}>
            <input
              type="checkbox"
              checked={aiImageryOptIn}
              onChange={e => setAiImageryOptIn(e.target.checked)}
              style={styles.checkbox}
            />
            <span style={styles.consentText}>
              I'm okay with using AI to generate cover art and section illustrations from short prompts I write. I can review and remove any AI image before ordering.
            </span>
          </label>
          <label style={styles.consentRow}>
            <input
              type="checkbox"
              checked={estateImportConsent}
              onChange={e => setEstateImportConsent(e.target.checked)}
              style={styles.checkbox}
            />
            <span style={styles.consentText}>
              When I'm logged in, you can offer to import data from my HEIR estate, family tree, and legal documents into this book. I'll review every import before it's printed.
            </span>
          </label>
        </div>

        <div style={styles.actions}>
          <button type="button" onClick={onDecline} style={styles.cancelBtn}>Maybe later</button>
          <button
            type="button"
            onClick={() => onAcknowledge({ version, aiImageryOptIn, estateImportConsent })}
            style={styles.primaryBtn}
          >
            I understand — start my book
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(8px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
  },
  modal: {
    width: '100%', maxWidth: 540, background: 'rgba(28,28,30,0.98)', borderRadius: 18,
    border: '1px solid rgba(207,181,59,0.25)', padding: '1.75rem', color: '#fff',
    position: 'relative', maxHeight: '90vh', overflowY: 'auto'
  },
  closeBtn: {
    position: 'absolute', top: 12, right: 12, background: 'none', border: 'none',
    color: 'rgba(235,235,245,0.55)', cursor: 'pointer', padding: 4
  },
  title: { fontSize: '1.35rem', fontWeight: 700, margin: '0 0 0.4rem' },
  subtitle: { fontSize: '0.9rem', color: 'rgba(235,235,245,0.65)', margin: '0 0 1.25rem', lineHeight: 1.5 },
  list: { display: 'flex', flexDirection: 'column', marginBottom: '1.25rem' },
  row: { display: 'flex', gap: '0.85rem', padding: '0.9rem 0' },
  rowIcon: {
    width: 32, height: 32, borderRadius: 9, background: 'rgba(207,181,59,0.12)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
  },
  rowTitle: { margin: '0 0 0.2rem', fontWeight: 600, fontSize: '0.95rem' },
  rowBody: { margin: 0, fontSize: '0.85rem', color: 'rgba(235,235,245,0.7)', lineHeight: 1.55 },
  consents: { display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.25rem' },
  consentRow: { display: 'flex', alignItems: 'flex-start', gap: '0.6rem', cursor: 'pointer' },
  checkbox: { marginTop: 4, accentColor: '#cfb53b', flexShrink: 0 },
  consentText: { fontSize: '0.85rem', color: 'rgba(235,235,245,0.75)', lineHeight: 1.5 },
  actions: { display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', flexWrap: 'wrap' },
  cancelBtn: {
    background: 'rgba(120,120,128,0.18)', border: '1px solid rgba(84,84,88,0.45)',
    color: '#fff', padding: '0.6rem 1.1rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.9rem'
  },
  primaryBtn: {
    background: 'linear-gradient(135deg, #b29345, #cfb53b)', border: 'none',
    color: '#000', padding: '0.6rem 1.25rem', borderRadius: 10, cursor: 'pointer',
    fontSize: '0.9rem', fontWeight: 600
  }
};

export default BookPrivacyModal;
