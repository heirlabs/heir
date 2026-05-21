import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Download, Eye, ChevronRight, Check, Loader,
  AlertCircle, Building2, User, Calendar, DollarSign
} from 'lucide-react';
import recoveryService from '../../services/recovery';

const DOCUMENT_TYPES = [
  {
    id: 'claim_form',
    name: 'Claim Form',
    description: 'Standard asset claim form',
    category: 'claim',
    fields: ['deceasedInfo', 'claimantInfo', 'assetInfo']
  },
  {
    id: 'small_estate_affidavit',
    name: 'Small Estate Affidavit',
    description: 'For estates under the threshold',
    category: 'affidavit',
    fields: ['deceasedInfo', 'claimantInfo', 'estateValue', 'heirs']
  },
  {
    id: 'death_notification_letter',
    name: 'Death Notification Letter',
    description: 'Notify institutions of death',
    category: 'notification',
    fields: ['deceasedInfo', 'institution', 'accountInfo']
  },
  {
    id: 'beneficiary_claim_letter',
    name: 'Beneficiary Claim Letter',
    description: 'Formal claim as beneficiary',
    category: 'claim',
    fields: ['deceasedInfo', 'claimantInfo', 'relationship', 'assetInfo']
  },
  {
    id: 'executor_authorization',
    name: 'Executor Authorization',
    description: 'Proof of executor authority',
    category: 'authorization',
    fields: ['deceasedInfo', 'executorInfo', 'courtInfo']
  },
  {
    id: 'account_inquiry_letter',
    name: 'Account Inquiry Letter',
    description: 'Request account information',
    category: 'inquiry',
    fields: ['deceasedInfo', 'institution', 'claimantInfo']
  }
];

const CATEGORY_CONFIG = {
  claim: { color: '#22c55e', label: 'Claim' },
  affidavit: { color: '#3b82f6', label: 'Affidavit' },
  notification: { color: '#f59e0b', label: 'Notification' },
  authorization: { color: '#8b5cf6', label: 'Authorization' },
  inquiry: { color: '#06b6d4', label: 'Inquiry' }
};

const styles = {
  container: {
    padding: '1.5rem'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginTop: '0.25rem'
  },
  documentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  documentCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  documentCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b'
  },
  documentHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '0.75rem'
  },
  documentIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoryBadge: {
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.7rem',
    fontWeight: '500',
    textTransform: 'uppercase'
  },
  documentName: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  documentDesc: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  formSection: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: 'var(--color-text-muted)'
  },
  input: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none'
  },
  textarea: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    minHeight: '100px',
    resize: 'vertical'
  },
  buttonRow: {
    display: 'flex',
    gap: '1rem',
    marginTop: '1.5rem'
  },
  primaryButton: {
    flex: 1,
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '1rem',
    color: '#000',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  secondaryButton: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  previewContainer: {
    background: 'white',
    borderRadius: '8px',
    padding: '2rem',
    marginTop: '1.5rem',
    color: '#1a1a1a'
  },
  previewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid #e5e7eb'
  },
  previewTitle: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#1a1a1a'
  },
  previewSection: {
    marginBottom: '1.5rem'
  },
  previewSectionTitle: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '0.75rem'
  },
  previewText: {
    fontSize: '0.9rem',
    color: '#374151',
    lineHeight: 1.6
  },
  costInfo: {
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginTop: '1rem',
    color: '#ef4444',
    fontSize: '0.9rem'
  }
};

function DocumentGenerator({ caseId, caseData, claimData, creditsAvailable = 0, onDocumentGenerated }) {
  const [selectedType, setSelectedType] = useState(null);
  const [formData, setFormData] = useState({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState(null);
  const [error, setError] = useState(null);

  const creditCost = 3;
  const hasEnoughCredits = creditsAvailable >= creditCost;

  const handleTypeSelect = useCallback((type) => {
    setSelectedType(type);
    setShowPreview(false);
    setGeneratedDocument(null);
    setError(null);

    // Pre-fill form with case/claim data
    const prefillData = {
      deceasedFirstName: caseData?.deceased?.firstName || '',
      deceasedLastName: caseData?.deceased?.lastName || '',
      deceasedDOD: caseData?.deceased?.dateOfDeath ? new Date(caseData.deceased.dateOfDeath).toISOString().split('T')[0] : '',
      deceasedAddress: caseData?.deceased?.lastKnownAddress ?
        `${caseData.deceased.lastKnownAddress.street || ''}, ${caseData.deceased.lastKnownAddress.city || ''}, ${caseData.deceased.lastKnownAddress.state || ''} ${caseData.deceased.lastKnownAddress.zipCode || ''}`.trim() : '',
      institutionName: claimData?.institutionName || '',
      accountNumber: claimData?.accountInfo?.accountNumber || '',
      estimatedValue: claimData?.estimatedValue || '',
      relationship: caseData?.relationship || '',
      caseNumber: caseData?.caseNumber || '',
      jurisdiction: caseData?.jurisdiction?.state || ''
    };

    setFormData(prefillData);
  }, [caseData, claimData]);

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleGenerate = async () => {
    if (!hasEnoughCredits) {
      setError('Insufficient credits for document generation');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await recoveryService.generateDocument(caseId, {
        type: selectedType.id,
        data: formData,
        claimId: claimData?._id
      });

      setGeneratedDocument(response);
      setShowPreview(true);
      if (onDocumentGenerated) {
        onDocumentGenerated(response);
      }
    } catch (err) {
      setError(err.message || 'Failed to generate document');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (generatedDocument?.downloadUrl) {
      window.open(generatedDocument.downloadUrl, '_blank');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <FileText size={24} color="#cfb53b" />
        <div>
          <h2 style={styles.title}>Document Generator</h2>
          <p style={styles.subtitle}>Generate claim forms, affidavits, and notification letters</p>
        </div>
      </div>

      {/* Document Type Selection */}
      {!selectedType && (
        <div style={styles.documentGrid}>
          {DOCUMENT_TYPES.map((docType) => {
            const category = CATEGORY_CONFIG[docType.category];
            return (
              <motion.div
                key={docType.id}
                style={styles.documentCard}
                whileHover={{ scale: 1.02, borderColor: 'rgba(207, 181, 59, 0.5)' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleTypeSelect(docType)}
              >
                <div style={styles.documentHeader}>
                  <div style={{ ...styles.documentIcon, background: `${category.color}20` }}>
                    <FileText size={20} color={category.color} />
                  </div>
                  <span style={{
                    ...styles.categoryBadge,
                    background: `${category.color}20`,
                    color: category.color
                  }}>
                    {category.label}
                  </span>
                </div>
                <div style={styles.documentName}>{docType.name}</div>
                <div style={styles.documentDesc}>{docType.description}</div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Form */}
      {selectedType && !showPreview && (
        <motion.div
          style={styles.formSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={styles.sectionTitle}>
            <FileText size={18} color="#cfb53b" />
            {selectedType.name}
          </div>

          <div style={styles.formGrid}>
            {/* Deceased Info */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Deceased First Name</label>
              <input
                type="text"
                style={styles.input}
                value={formData.deceasedFirstName || ''}
                onChange={(e) => handleInputChange('deceasedFirstName', e.target.value)}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Deceased Last Name</label>
              <input
                type="text"
                style={styles.input}
                value={formData.deceasedLastName || ''}
                onChange={(e) => handleInputChange('deceasedLastName', e.target.value)}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Date of Death</label>
              <input
                type="date"
                style={styles.input}
                value={formData.deceasedDOD || ''}
                onChange={(e) => handleInputChange('deceasedDOD', e.target.value)}
              />
            </div>
            <div style={{ ...styles.formGroup, gridColumn: 'span 2' }}>
              <label style={styles.label}>Last Known Address</label>
              <input
                type="text"
                style={styles.input}
                value={formData.deceasedAddress || ''}
                onChange={(e) => handleInputChange('deceasedAddress', e.target.value)}
              />
            </div>

            {/* Institution Info */}
            {selectedType.fields.includes('institution') && (
              <>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Institution Name</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={formData.institutionName || ''}
                    onChange={(e) => handleInputChange('institutionName', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Account Number (if known)</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={formData.accountNumber || ''}
                    onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                  />
                </div>
              </>
            )}

            {/* Asset Info */}
            {selectedType.fields.includes('assetInfo') && (
              <div style={styles.formGroup}>
                <label style={styles.label}>Estimated Value</label>
                <input
                  type="text"
                  style={styles.input}
                  value={formData.estimatedValue || ''}
                  onChange={(e) => handleInputChange('estimatedValue', e.target.value)}
                  placeholder="$0.00"
                />
              </div>
            )}

            {/* Claimant Info */}
            {selectedType.fields.includes('claimantInfo') && (
              <>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Your Full Name</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={formData.claimantName || ''}
                    onChange={(e) => handleInputChange('claimantName', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Relationship to Deceased</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={formData.relationship || ''}
                    onChange={(e) => handleInputChange('relationship', e.target.value)}
                  />
                </div>
              </>
            )}

            {/* Additional Notes */}
            <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
              <label style={styles.label}>Additional Notes (Optional)</label>
              <textarea
                style={styles.textarea}
                value={formData.notes || ''}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any additional information to include..."
              />
            </div>
          </div>

          {/* Cost Info */}
          <div style={styles.costInfo}>
            <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)' }}>
              Document Generation Cost
            </span>
            <span style={{ fontSize: '0.95rem', fontWeight: '600', color: '#cfb53b' }}>
              <DollarSign size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />
              {creditCost} credits
            </span>
          </div>

          {error && (
            <div style={styles.error}>
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          <div style={styles.buttonRow}>
            <motion.button
              style={styles.secondaryButton}
              whileHover={{ background: 'var(--color-border)' }}
              onClick={() => setSelectedType(null)}
            >
              Back
            </motion.button>
            <motion.button
              style={{
                ...styles.primaryButton,
                opacity: hasEnoughCredits ? 1 : 0.5
              }}
              whileHover={hasEnoughCredits ? { scale: 1.02 } : {}}
              whileTap={hasEnoughCredits ? { scale: 0.98 } : {}}
              onClick={handleGenerate}
              disabled={isGenerating || !hasEnoughCredits}
            >
              {isGenerating ? (
                <>
                  <Loader size={20} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText size={20} />
                  Generate Document
                </>
              )}
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* Preview */}
      {showPreview && generatedDocument && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={styles.previewContainer}>
            <div style={styles.previewHeader}>
              <div style={styles.previewTitle}>{selectedType.name}</div>
              <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                Generated {new Date().toLocaleDateString()}
              </span>
            </div>

            <div style={styles.previewSection}>
              <div style={styles.previewSectionTitle}>Deceased Information</div>
              <div style={styles.previewText}>
                <strong>{formData.deceasedFirstName} {formData.deceasedLastName}</strong><br />
                Date of Death: {formData.deceasedDOD}<br />
                Address: {formData.deceasedAddress}
              </div>
            </div>

            {formData.institutionName && (
              <div style={styles.previewSection}>
                <div style={styles.previewSectionTitle}>Institution</div>
                <div style={styles.previewText}>
                  {formData.institutionName}<br />
                  {formData.accountNumber && `Account: ${formData.accountNumber}`}
                </div>
              </div>
            )}

            {formData.claimantName && (
              <div style={styles.previewSection}>
                <div style={styles.previewSectionTitle}>Claimant</div>
                <div style={styles.previewText}>
                  {formData.claimantName}<br />
                  Relationship: {formData.relationship}
                </div>
              </div>
            )}
          </div>

          <div style={styles.buttonRow}>
            <motion.button
              style={styles.secondaryButton}
              whileHover={{ background: 'var(--color-border)' }}
              onClick={() => {
                setShowPreview(false);
                setSelectedType(null);
                setGeneratedDocument(null);
              }}
            >
              Create Another
            </motion.button>
            <motion.button
              style={styles.primaryButton}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleDownload}
            >
              <Download size={20} />
              Download PDF
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default DocumentGenerator;
