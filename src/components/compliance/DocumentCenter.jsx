import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Download, Eye, GitCompare, Globe, Plus,
  CheckCircle, Clock, AlertCircle, Search, ChevronDown
} from 'lucide-react';
import DocumentGeneratorAI, { DOCUMENT_TYPES, SUPPORTED_LANGUAGES } from '../../services/compliance/document-generator';

const generator = new DocumentGeneratorAI();

const DOC_TYPE_ICONS = {
  will: '📜', trust: '🏛️', power_of_attorney: '⚖️', healthcare_directive: '🏥',
  tax_return: '📊', compliance_report: '📋', beneficiary_designation: '👥', digital_asset_list: '💎'
};

function DocumentTypeCard({ type, config, onGenerate, exists }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, borderColor: 'rgba(207,181,59,0.5)' }}
      whileTap={{ scale: 0.98 }}
      style={{
        background: 'var(--color-surface)',
        border: `1px solid ${exists ? 'rgba(34,197,94,0.3)' : 'var(--color-border)'}`,
        borderRadius: '12px', padding: '1.25rem',
        cursor: 'pointer', position: 'relative'
      }}
      onClick={() => onGenerate(type)}
    >
      {exists && (
        <CheckCircle size={16} color="#22c55e" style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }} />
      )}
      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
        {DOC_TYPE_ICONS[type] || '📄'}
      </div>
      <div style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.25rem' }}>
        {config.label}
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
        {config.sections.length} sections
      </div>
      <div style={{
        marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem',
        fontSize: '0.8rem', color: '#cfb53b'
      }}>
        <Plus size={14} /> {exists ? 'Regenerate' : 'Generate'}
      </div>
    </motion.div>
  );
}

function GeneratedDocumentRow({ document, onPreview, onDownload, onCompare, selected, onSelect }) {
  const statusColors = { draft: '#eab308', final: '#22c55e', archived: '#6b7280' };
  const statusColor = statusColors[document.status] || '#6b7280';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        display: 'flex', alignItems: 'center', gap: '1rem',
        padding: '0.875rem 1rem', borderRadius: '10px',
        background: selected ? 'rgba(207,181,59,0.05)' : 'var(--color-surface)',
        border: `1px solid ${selected ? 'rgba(207,181,59,0.3)' : 'var(--color-border)'}`,
        marginBottom: '0.5rem', cursor: 'pointer'
      }}
      onClick={() => onSelect?.(document.id)}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={() => onSelect?.(document.id)}
        onClick={(e) => e.stopPropagation()}
        style={{ accentColor: '#cfb53b' }}
      />

      <span style={{ fontSize: '1.25rem' }}>{DOC_TYPE_ICONS[document.type] || '📄'}</span>

      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.9rem', fontWeight: '500', color: 'var(--color-text)' }}>
          {document.typeLabel}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', gap: '0.75rem' }}>
          <span>v{document.version}</span>
          <span>{new Date(document.createdAt).toLocaleDateString()}</span>
          <span>{document.jurisdiction || 'No jurisdiction'}</span>
        </div>
      </div>

      <span style={{
        fontSize: '0.7rem', fontWeight: '600', padding: '0.125rem 0.5rem',
        borderRadius: '100px', border: `1px solid ${statusColor}`,
        color: statusColor, textTransform: 'capitalize'
      }}>
        {document.status}
      </span>

      <div style={{ display: 'flex', gap: '0.25rem' }}>
        <button
          onClick={(e) => { e.stopPropagation(); onPreview(document); }}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '0.375rem', borderRadius: '6px', color: 'var(--color-text-muted)'
          }}
          title="Preview"
        >
          <Eye size={16} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDownload(document); }}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '0.375rem', borderRadius: '6px', color: 'var(--color-text-muted)'
          }}
          title="Download"
        >
          <Download size={16} />
        </button>
      </div>
    </motion.div>
  );
}

function DocumentPreview({ document, onClose }) {
  if (!document) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px', padding: '1.5rem',
        maxHeight: '70vh', overflow: 'auto'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--color-text)' }}>
          {document.typeLabel}
        </h3>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-text-muted)', fontSize: '0.85rem'
          }}
        >
          Close
        </button>
      </div>
      <pre style={{
        fontSize: '0.8rem', lineHeight: '1.6', color: 'var(--color-text)',
        whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        fontFamily: '"Times New Roman", Times, serif',
        background: 'rgba(255,255,255,0.02)', padding: '1rem',
        borderRadius: '8px', border: '1px solid var(--color-border)'
      }}>
        {document.content}
      </pre>
    </motion.div>
  );
}

export default function DocumentCenter({ estate, existingDocuments = [] }) {
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState(new Set());
  const [previewDoc, setPreviewDoc] = useState(null);
  const [jurisdiction, setJurisdiction] = useState(estate?.state || estate?.jurisdiction || 'CA');
  const [searchQuery, setSearchQuery] = useState('');
  const [showJurisdictionDropdown, setShowJurisdictionDropdown] = useState(false);
  const [compareResult, setCompareResult] = useState(null);

  const existingTypes = new Set(existingDocuments.map(d => d.type));

  const filteredDocuments = useMemo(() => {
    if (!searchQuery) return documents;
    const q = searchQuery.toLowerCase();
    return documents.filter(d =>
      d.typeLabel.toLowerCase().includes(q) ||
      (d.jurisdiction || '').toLowerCase().includes(q)
    );
  }, [documents, searchQuery]);

  const handleGenerate = (type) => {
    const params = {
      testator: estate?.owner ? { name: estate.owner.name || 'Estate Owner' } : { name: 'Estate Owner' },
      trustor: estate?.owner ? { name: estate.owner.name || 'Estate Owner' } : { name: 'Estate Owner' },
      principal: estate?.owner ? { name: estate.owner.name || 'Estate Owner' } : { name: 'Estate Owner' },
      executor: estate?.executor || { name: '[Executor Name]' },
      trustee: estate?.trustee || { name: '[Trustee Name]' },
      beneficiaries: estate?.beneficiaries || [],
      assets: estate?.assets || [],
      state: jurisdiction,
      jurisdiction
    };

    const doc = generator.generateDocument(type, params, jurisdiction);
    setDocuments(prev => [doc, ...prev]);
    setPreviewDoc(doc);
  };

  const handleDownload = (document) => {
    const blob = new Blob([document.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${document.type}-${document.jurisdiction || 'general'}-v${document.version}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCompare = () => {
    const ids = Array.from(selectedDocs);
    if (ids.length !== 2) return;
    const docA = documents.find(d => d.id === ids[0]);
    const docB = documents.find(d => d.id === ids[1]);
    if (docA && docB) {
      const result = generator.compareVersions(docA, docB);
      setCompareResult(result);
    }
  };

  const toggleSelect = (id) => {
    setSelectedDocs(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const jurisdictionOptions = [
    { code: 'CA', label: 'California' }, { code: 'NY', label: 'New York' },
    { code: 'TX', label: 'Texas' }, { code: 'FL', label: 'Florida' },
    { code: 'IL', label: 'Illinois' }, { code: 'WA', label: 'Washington' },
    { code: 'MA', label: 'Massachusetts' }, { code: 'DE', label: 'Delaware' },
    { code: 'UK', label: 'United Kingdom' }, { code: 'FR', label: 'France' },
    { code: 'DE', label: 'Germany' }, { code: 'SG', label: 'Singapore' }
  ];

  const styles = {
    container: { maxWidth: '1200px', margin: '0 auto', padding: '1.5rem' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' },
    title: {
      fontSize: '1.3rem', fontWeight: '700', color: 'var(--color-text)',
      display: 'flex', alignItems: 'center', gap: '0.75rem'
    },
    jurisdictionSelector: {
      position: 'relative', display: 'inline-block'
    },
    jurisdictionBtn: {
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer',
      color: 'var(--color-text)', fontSize: '0.85rem'
    },
    dropdown: {
      position: 'absolute', top: '100%', right: 0, marginTop: '0.25rem',
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '12px', padding: '0.5rem', zIndex: 100,
      minWidth: '200px', maxHeight: '300px', overflow: 'auto',
      boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
    },
    dropdownItem: (active) => ({
      padding: '0.5rem 0.75rem', borderRadius: '6px', cursor: 'pointer',
      background: active ? 'rgba(207,181,59,0.1)' : 'transparent',
      color: active ? '#cfb53b' : 'var(--color-text)',
      fontSize: '0.85rem', marginBottom: '0.125rem'
    }),
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '2rem' },
    section: { marginBottom: '2rem' },
    sectionTitle: {
      fontSize: '1.05rem', fontWeight: '600', color: 'var(--color-text)',
      marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
    },
    searchRow: {
      display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem'
    },
    searchInput: {
      flex: 1, background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '8px', padding: '0.625rem 1rem 0.625rem 2.5rem',
      color: 'var(--color-text)', fontSize: '0.85rem', outline: 'none',
      position: 'relative'
    },
    compareBtn: {
      display: 'flex', alignItems: 'center', gap: '0.375rem',
      background: selectedDocs.size === 2 ? 'rgba(207,181,59,0.1)' : 'transparent',
      border: `1px solid ${selectedDocs.size === 2 ? 'rgba(207,181,59,0.3)' : 'var(--color-border)'}`,
      borderRadius: '8px', padding: '0.5rem 1rem', cursor: selectedDocs.size === 2 ? 'pointer' : 'default',
      color: selectedDocs.size === 2 ? '#cfb53b' : 'var(--color-text-subtle)',
      fontSize: '0.85rem', opacity: selectedDocs.size === 2 ? 1 : 0.5
    },
    twoCol: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' },
    card: {
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '16px', padding: '1.5rem'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>
          <FileText size={24} color="#cfb53b" />
          Document Center
        </h2>
        <div style={styles.jurisdictionSelector}>
          <button
            style={styles.jurisdictionBtn}
            onClick={() => setShowJurisdictionDropdown(!showJurisdictionDropdown)}
          >
            <Globe size={16} color="#cfb53b" />
            {jurisdictionOptions.find(j => j.code === jurisdiction)?.label || jurisdiction}
            <ChevronDown size={14} />
          </button>
          {showJurisdictionDropdown && (
            <div style={styles.dropdown}>
              {jurisdictionOptions.map(j => (
                <div
                  key={j.code + j.label}
                  style={styles.dropdownItem(jurisdiction === j.code)}
                  onClick={() => { setJurisdiction(j.code); setShowJurisdictionDropdown(false); }}
                >
                  {j.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Generate Documents</h3>
        <div style={styles.grid}>
          {Object.entries(DOCUMENT_TYPES).map(([type, config]) => (
            <DocumentTypeCard
              key={type}
              type={type}
              config={config}
              exists={existingTypes.has(type)}
              onGenerate={handleGenerate}
            />
          ))}
        </div>
      </div>

      {documents.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>Generated Documents ({documents.length})</h3>

          <div style={styles.searchRow}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-subtle)' }} />
              <input
                type="text"
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={styles.searchInput}
              />
            </div>
            <button style={styles.compareBtn} onClick={handleCompare} disabled={selectedDocs.size !== 2}>
              <GitCompare size={16} /> Compare
            </button>
          </div>

          <div style={previewDoc ? styles.twoCol : {}}>
            <div>
              {filteredDocuments.map(doc => (
                <GeneratedDocumentRow
                  key={doc.id}
                  document={doc}
                  selected={selectedDocs.has(doc.id)}
                  onSelect={toggleSelect}
                  onPreview={setPreviewDoc}
                  onDownload={handleDownload}
                  onCompare={() => {}}
                />
              ))}
            </div>

            <AnimatePresence>
              {previewDoc && (
                <DocumentPreview
                  document={previewDoc}
                  onClose={() => setPreviewDoc(null)}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      <AnimatePresence>
        {compareResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            style={{ ...styles.card, marginTop: '1.5rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={styles.sectionTitle}>
                <GitCompare size={18} color="#cfb53b" />
                Version Comparison
              </h3>
              <button
                onClick={() => setCompareResult(null)}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
              >
                Close
              </button>
            </div>

            <div style={{ fontSize: '0.9rem', color: 'var(--color-text)', marginBottom: '1rem' }}>
              {compareResult.summary}
            </div>

            {compareResult.differences.length > 0 && (
              <div>
                {compareResult.differences.map((diff, i) => {
                  const sigColors = { major: '#ef4444', high: '#f97316', medium: '#eab308', minor: '#22c55e' };
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)'
                    }}>
                      <span style={{
                        fontSize: '0.7rem', padding: '0.125rem 0.5rem', borderRadius: '100px',
                        background: `${sigColors[diff.significance]}15`,
                        color: sigColors[diff.significance], fontWeight: '600'
                      }}>
                        {diff.significance}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--color-text)' }}>{diff.field}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {diff.change || `${diff.oldValue} → ${diff.newValue}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
