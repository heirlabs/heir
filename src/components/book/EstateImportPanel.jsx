import React, { useEffect, useMemo, useState } from 'react';
import { Download, X, AlertCircle } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const EstateImportPanel = ({ session, onImported }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [available, setAvailable] = useState(null);
  const [selectedLegal, setSelectedLegal] = useState(new Set());
  const [selectedLinks, setSelectedLinks] = useState(new Set());
  const [selectedFamily, setSelectedFamily] = useState(new Set());
  const [error, setError] = useState(null);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState(null);

  const consentGiven = session?.privacyAck?.estateImportConsent;

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    fetch(`${API.MEMOIR_BOOK_SESSION.replace('/session', '')}/imports/available`, {
      credentials: 'include'
    })
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          throw new Error(body.error || `Imports unavailable (${r.status})`);
        }
        return r.json();
      })
      .then((data) => setAvailable(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [open]);

  const totalAvailable = useMemo(() => {
    if (!available) return 0;
    return (available.legalDocuments?.length || 0)
      + (available.estateLinks?.length || 0)
      + (available.familyMembers?.length || 0);
  }, [available]);

  const totalSelected = selectedLegal.size + selectedLinks.size + selectedFamily.size;

  const toggle = (set, setFn, id) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id); else next.add(id);
    setFn(next);
  };

  const handleApply = async () => {
    if (totalSelected === 0) return;
    setImporting(true);
    setError(null);
    setSummary(null);
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.MEMOIR_BOOK_SESSION}/${session.sessionId}/imports/apply`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        legalDocumentIds: Array.from(selectedLegal),
        estateLinkIds: Array.from(selectedLinks),
        familyMemberIds: Array.from(selectedFamily)
      })
    });
    if (response.ok) {
      const data = await response.json();
      setSummary(data.summary);
      setSelectedLegal(new Set());
      setSelectedLinks(new Set());
      setSelectedFamily(new Set());
      onImported && onImported(data);
    } else {
      const body = await response.json().catch(() => ({}));
      setError(body.error || 'Import failed.');
    }
    setImporting(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={triggerStyles.button}
      >
        <Download size={16} />
        <span>Import from my estate records</span>
      </button>
    );
  }

  return (
    <div style={panelStyles.wrap}>
      <div style={panelStyles.header}>
        <h4 style={panelStyles.title}>Import estate &amp; legal data</h4>
        <button type="button" onClick={() => setOpen(false)} style={panelStyles.closeBtn}><X size={16} /></button>
      </div>

      {!consentGiven && (
        <div style={panelStyles.warning}>
          <AlertCircle size={16} />
          <span>Estate import consent is required. Re-open the privacy notice and enable "Allow estate imports" first.</span>
        </div>
      )}

      {loading && <p style={panelStyles.muted}>Loading your data…</p>}
      {error && <p style={panelStyles.error}>{error}</p>}

      {available && consentGiven && totalAvailable === 0 && (
        <p style={panelStyles.muted}>
          You don't have any estate or legal records to import yet. Build a will or estate link from the dashboard first.
        </p>
      )}

      {available && consentGiven && totalAvailable > 0 && (
        <>
          {available.legalDocuments?.length > 0 && (
            <div style={panelStyles.group}>
              <h5 style={panelStyles.groupTitle}>Legal documents</h5>
              {available.legalDocuments.map((doc) => (
                <label key={doc.id} style={panelStyles.row}>
                  <input
                    type="checkbox"
                    checked={selectedLegal.has(doc.id)}
                    onChange={() => toggle(selectedLegal, setSelectedLegal, doc.id)}
                  />
                  <span style={panelStyles.rowLabel}>{doc.name}</span>
                  <span style={panelStyles.rowMeta}>{doc.type} · {doc.status}</span>
                </label>
              ))}
            </div>
          )}

          {available.estateLinks?.length > 0 && (
            <div style={panelStyles.group}>
              <h5 style={panelStyles.groupTitle}>Estate contract links</h5>
              {available.estateLinks.map((link) => (
                <label key={link.id} style={panelStyles.row}>
                  <input
                    type="checkbox"
                    checked={selectedLinks.has(link.id)}
                    onChange={() => toggle(selectedLinks, setSelectedLinks, link.id)}
                  />
                  <span style={panelStyles.rowLabel}>{link.label}</span>
                  <span style={panelStyles.rowMeta}>{link.contractNetwork || 'chain'} · {link.linkType}</span>
                </label>
              ))}
            </div>
          )}

          {available.familyMembers?.length > 0 && (
            <div style={panelStyles.group}>
              <h5 style={panelStyles.groupTitle}>Family members</h5>
              {available.familyMembers.map((m) => (
                <label key={m.id} style={panelStyles.row}>
                  <input
                    type="checkbox"
                    checked={selectedFamily.has(m.id)}
                    onChange={() => toggle(selectedFamily, setSelectedFamily, m.id)}
                  />
                  <span style={panelStyles.rowLabel}>{m.name}</span>
                  <span style={panelStyles.rowMeta}>{m.relationship || m.role || ''}</span>
                </label>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleApply}
            disabled={importing || totalSelected === 0}
            style={{
              ...panelStyles.applyBtn,
              opacity: importing || totalSelected === 0 ? 0.55 : 1
            }}
          >
            {importing
              ? 'Importing…'
              : totalSelected === 0
                ? 'Select items to import'
                : `Import ${totalSelected} ${totalSelected === 1 ? 'record' : 'records'}`}
          </button>

          {summary && (
            <p style={panelStyles.success}>
              Imported {summary.legalDocuments || 0} legal · {summary.estateLinks || 0} links · {summary.familyMembers || 0} family
            </p>
          )}
        </>
      )}

      <p style={panelStyles.disclaimer}>
        Imported data is copied as a snapshot — it won't be live-coupled to your underlying records. You can edit anything before printing.
      </p>
    </div>
  );
};

const triggerStyles = {
  button: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 0.9rem',
    background: 'rgba(207,181,59,0.18)',
    border: '1px solid rgba(207,181,59,0.35)',
    color: '#cfb53b',
    borderRadius: 8,
    fontSize: '0.85rem',
    cursor: 'pointer'
  }
};

const panelStyles = {
  wrap: {
    border: '1px solid rgba(207,181,59,0.35)',
    borderRadius: 12,
    padding: '0.9rem 1rem',
    background: 'rgba(207,181,59,0.06)',
    marginBottom: '1rem'
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' },
  title: { margin: 0, fontSize: '0.95rem', color: '#cfb53b' },
  closeBtn: { background: 'transparent', border: 'none', color: '#cfb53b', cursor: 'pointer' },
  warning: { display: 'flex', gap: '0.4rem', alignItems: 'center', color: '#fbbf24', fontSize: '0.8rem', marginBottom: '0.5rem' },
  muted: { fontSize: '0.85rem', color: 'rgba(235,235,245,0.55)', margin: '0.4rem 0' },
  error: { fontSize: '0.85rem', color: '#f87171', margin: '0.4rem 0' },
  group: { marginBottom: '0.75rem' },
  groupTitle: { margin: '0.4rem 0', fontSize: '0.8rem', textTransform: 'uppercase', color: 'rgba(235,235,245,0.5)' },
  row: { display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0', fontSize: '0.85rem' },
  rowLabel: { flex: 1 },
  rowMeta: { color: 'rgba(235,235,245,0.45)', fontSize: '0.75rem' },
  applyBtn: {
    width: '100%',
    padding: '0.6rem 1rem',
    background: '#cfb53b',
    color: '#000',
    border: 'none',
    borderRadius: 8,
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.85rem',
    marginTop: '0.5rem'
  },
  success: { color: '#34d399', fontSize: '0.8rem', textAlign: 'center', marginTop: '0.4rem' },
  disclaimer: { fontSize: '0.7rem', color: 'rgba(235,235,245,0.45)', marginTop: '0.75rem' }
};

export default EstateImportPanel;
