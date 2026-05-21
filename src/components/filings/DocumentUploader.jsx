import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, Image, File, X, Check, AlertCircle,
  Download, Eye, Trash2, Plus, Info, Sparkles
} from 'lucide-react';

// Document types by filing category
const DOCUMENT_TYPES = {
  business_formation: [
    { id: 'articles', name: 'Articles of Organization/Incorporation', required: false },
    { id: 'operating_agreement', name: 'Operating Agreement', required: false },
    { id: 'bylaws', name: 'Corporate Bylaws', required: false },
    { id: 'registered_agent_consent', name: 'Registered Agent Consent', required: false },
    { id: 'organizer_consent', name: 'Organizer/Incorporator Consent', required: false }
  ],
  deed_recording: [
    { id: 'deed', name: 'Deed Document', required: true },
    { id: 'notarized_signatures', name: 'Notarized Signature Page', required: true },
    { id: 'transfer_declaration', name: 'Transfer Tax Declaration', required: false },
    { id: 'title_report', name: 'Title Report', required: false }
  ],
  annual_report: [
    { id: 'financial_statement', name: 'Financial Statement', required: false },
    { id: 'prior_report', name: 'Prior Annual Report', required: false }
  ],
  insurance_policy_filing: [
    { id: 'policy_document', name: 'Insurance Policy', required: true },
    { id: 'beneficiary_designation', name: 'Beneficiary Designation Form', required: false }
  ]
};

// Accepted file types
const ACCEPTED_TYPES = {
  'application/pdf': { ext: '.pdf', icon: FileText },
  'image/jpeg': { ext: '.jpg', icon: Image },
  'image/png': { ext: '.png', icon: Image },
  'application/msword': { ext: '.doc', icon: FileText },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: '.docx', icon: FileText }
};

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

function DocumentUploader({ category, filingType, documents, onChange, errors }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const fileInputRef = useRef(null);

  const documentTypes = DOCUMENT_TYPES[category] || [];

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateFile = (file) => {
    if (!ACCEPTED_TYPES[file.type]) {
      return 'Invalid file type. Please upload PDF, Word, or image files.';
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File too large. Maximum size is 25MB.';
    }
    return null;
  };

  const processFile = async (file, docType = 'other') => {
    const error = validateFile(file);
    if (error) {
      setUploadError(error);
      return null;
    }

    // Create document object
    const doc = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: docType,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      // In production, this would be a URL from file upload service
      url: URL.createObjectURL(file),
      file: file // Keep reference for actual upload
    };

    return doc;
  };

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    setIsDragging(false);
    setUploadError(null);

    const files = Array.from(e.dataTransfer.files);
    const newDocs = [];

    for (const file of files) {
      const doc = await processFile(file);
      if (doc) newDocs.push(doc);
    }

    if (newDocs.length > 0) {
      onChange([...documents, ...newDocs]);
    }
  }, [documents, onChange]);

  const handleFileSelect = useCallback(async (e) => {
    setUploadError(null);
    const files = Array.from(e.target.files);
    const newDocs = [];

    for (const file of files) {
      const doc = await processFile(file);
      if (doc) newDocs.push(doc);
    }

    if (newDocs.length > 0) {
      onChange([...documents, ...newDocs]);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [documents, onChange]);

  const handleRemoveDocument = (docId) => {
    onChange(documents.filter(d => d.id !== docId));
  };

  const handleTypeChange = (docId, newType) => {
    onChange(documents.map(d => d.id === docId ? { ...d, type: newType } : d));
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mimeType) => {
    const Icon = ACCEPTED_TYPES[mimeType]?.icon || File;
    return Icon;
  };

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem'
    },
    infoBox: {
      background: 'rgba(59, 130, 246, 0.1)',
      border: '1px solid rgba(59, 130, 246, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      gap: '0.75rem'
    },
    dropzone: {
      border: '2px dashed',
      borderColor: isDragging ? '#cfb53b' : 'var(--color-border)',
      borderRadius: '16px',
      padding: '3rem 2rem',
      textAlign: 'center',
      background: isDragging ? 'rgba(207, 181, 59, 0.05)' : 'var(--color-surface)',
      transition: 'all 0.2s ease',
      cursor: 'pointer'
    },
    dropzoneIcon: {
      width: '64px',
      height: '64px',
      borderRadius: '16px',
      background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.2) 0%, rgba(207, 181, 59, 0.1) 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto 1rem'
    },
    dropzoneTitle: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.5rem'
    },
    dropzoneText: {
      fontSize: '0.9rem',
      color: 'var(--color-text-muted)',
      marginBottom: '1rem'
    },
    browseButton: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      padding: '0.5rem 1rem',
      color: '#cfb53b',
      fontSize: '0.9rem',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    acceptedTypes: {
      fontSize: '0.75rem',
      color: 'var(--color-text-subtle)',
      marginTop: '1rem'
    },
    documentsList: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem'
    },
    documentCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    documentIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '10px',
      background: 'rgba(207, 181, 59, 0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    documentInfo: {
      flex: 1,
      minWidth: 0
    },
    documentName: {
      fontSize: '0.95rem',
      fontWeight: '500',
      color: 'var(--color-text)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    documentMeta: {
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)',
      marginTop: '0.25rem'
    },
    typeSelect: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      padding: '0.5rem 0.75rem',
      color: 'var(--color-text)',
      fontSize: '0.85rem',
      outline: 'none',
      cursor: 'pointer',
      minWidth: '180px'
    },
    documentActions: {
      display: 'flex',
      gap: '0.5rem'
    },
    actionButton: {
      background: 'var(--color-surface)',
      border: 'none',
      borderRadius: '8px',
      padding: '0.5rem',
      cursor: 'pointer',
      color: 'var(--color-text-muted)',
      transition: 'all 0.2s ease'
    },
    errorBanner: {
      background: 'rgba(239, 68, 68, 0.1)',
      border: '1px solid rgba(239, 68, 68, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    requiredDocs: {
      marginTop: '1.5rem'
    },
    requiredTitle: {
      fontSize: '0.9rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.75rem'
    },
    requiredList: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '0.5rem'
    },
    requiredChip: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '100px',
      padding: '0.375rem 0.75rem',
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem'
    },
    requiredChipUploaded: {
      background: 'rgba(34, 197, 94, 0.1)',
      borderColor: 'rgba(34, 197, 94, 0.3)',
      color: '#86efac'
    }
  };

  return (
    <div style={styles.container}>
      {/* Info Box */}
      <div style={styles.infoBox}>
        <Info size={20} color="#3b82f6" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
          Upload any supporting documents for your filing. Some documents may be generated automatically
          based on your form inputs. Accepted formats: PDF, Word documents, and images.
        </div>
      </div>

      {/* Upload Error */}
      {uploadError && (
        <motion.div 
          style={styles.errorBanner}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <AlertCircle size={20} color="#ef4444" />
          <span style={{ color: '#fca5a5', flex: 1 }}>{uploadError}</span>
          <button
            style={{ ...styles.actionButton, color: '#fca5a5' }}
            onClick={() => setUploadError(null)}
          >
            <X size={16} />
          </button>
        </motion.div>
      )}

      {/* Dropzone */}
      <div
        style={styles.dropzone}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div style={styles.dropzoneIcon}>
          <Upload size={28} color="#cfb53b" />
        </div>
        <div style={styles.dropzoneTitle}>
          {isDragging ? 'Drop files here' : 'Drag and drop files here'}
        </div>
        <div style={styles.dropzoneText}>
          or click to browse
        </div>
        <button 
          type="button"
          style={styles.browseButton}
          onClick={(e) => {
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
        >
          Browse Files
        </button>
        <div style={styles.acceptedTypes}>
          Accepted: PDF, DOC, DOCX, JPG, PNG • Max 25MB per file
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
      </div>

      {/* Required Documents Checklist */}
      {documentTypes.length > 0 && (
        <div style={styles.requiredDocs}>
          <div style={styles.requiredTitle}>
            {documentTypes.some(d => d.required) ? 'Required & Optional Documents' : 'Optional Documents'}
          </div>
          <div style={styles.requiredList}>
            {documentTypes.map(docType => {
              const isUploaded = documents.some(d => d.type === docType.id);
              return (
                <div 
                  key={docType.id}
                  style={{
                    ...styles.requiredChip,
                    ...(isUploaded ? styles.requiredChipUploaded : {})
                  }}
                >
                  {isUploaded ? <Check size={14} /> : (docType.required ? <AlertCircle size={14} /> : <Plus size={14} />)}
                  {docType.name}
                  {docType.required && !isUploaded && <span style={{ color: '#ef4444' }}>*</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Uploaded Documents List */}
      {documents.length > 0 && (
        <div style={styles.documentsList}>
          <div style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.5rem' }}>
            Uploaded Documents ({documents.length})
          </div>
          <AnimatePresence>
            {documents.map((doc) => {
              const FileIcon = getFileIcon(doc.mimeType);
              return (
                <motion.div
                  key={doc.id}
                  style={styles.documentCard}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <div style={styles.documentIcon}>
                    <FileIcon size={24} color="#cfb53b" />
                  </div>
                  
                  <div style={styles.documentInfo}>
                    <div style={styles.documentName}>{doc.filename}</div>
                    <div style={styles.documentMeta}>
                      {formatFileSize(doc.size)} • Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </div>
                  </div>

                  <select
                    style={styles.typeSelect}
                    value={doc.type}
                    onChange={(e) => handleTypeChange(doc.id, e.target.value)}
                  >
                    <option value="other">Other Document</option>
                    {documentTypes.map(dt => (
                      <option key={dt.id} value={dt.id}>{dt.name}</option>
                    ))}
                  </select>

                  <div style={styles.documentActions}>
                    {doc.url && (
                      <button
                        style={styles.actionButton}
                        onClick={() => window.open(doc.url, '_blank')}
                        title="Preview"
                      >
                        <Eye size={18} />
                      </button>
                    )}
                    <button
                      style={{ ...styles.actionButton, color: '#ef4444' }}
                      onClick={() => handleRemoveDocument(doc.id)}
                      title="Remove"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Generate Documents CTA */}
      <motion.div
        style={{
          background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
          border: '1px solid rgba(207, 181, 59, 0.2)',
          borderRadius: '16px',
          padding: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          marginTop: '1rem'
        }}
        whileHover={{ borderColor: 'rgba(207, 181, 59, 0.4)' }}
      >
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <Sparkles size={24} color="#0a0a0a" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.25rem' }}>
            Auto-Generate Documents
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            We can generate standard formation documents based on your filing details. Documents will be created after you complete this form.
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default DocumentUploader;
