import React, { useState } from 'react';
import { ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';

const BookPrivacyFooter = ({ compact }) => {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ ...styles.footer, padding: compact ? '0.4rem 0.75rem' : '0.6rem 1rem' }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={styles.toggle}>
        <ShieldCheck size={13} color="#cfb53b" />
        <span>Stored securely on HEIR. Never type passwords or seed phrases.</span>
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>
      {open && (
        <p style={styles.body}>
          Your draft saves to HEIR's servers (TLS in transit, encryption at rest) so you can resume,
          receive reminders, and pull in your estate data. When you order a printed book, we share
          the final contents with our print partner. AI image generation is opt-in and reviewable.
          Avoid entering passwords, seed phrases, or anything you wouldn't want printed in a book.
        </p>
      )}
    </div>
  );
};

const styles = {
  footer: {
    background: 'rgba(10,10,12,0.85)',
    borderTop: '1px solid rgba(84,84,88,0.25)',
    color: 'rgba(235,235,245,0.65)',
    fontSize: '0.72rem',
    lineHeight: 1.5,
    textAlign: 'left'
  },
  toggle: {
    background: 'none', border: 'none', color: 'inherit', cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: '0.4rem', width: '100%',
    fontSize: '0.72rem', padding: 0
  },
  body: { margin: '0.5rem 0 0', color: 'rgba(235,235,245,0.55)' }
};

export default BookPrivacyFooter;
