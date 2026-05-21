import React from 'react';
import { motion } from 'framer-motion';
import {
  Check, Edit2, Globe, FileText, Building2, Upload,
  CreditCard, AlertCircle, MapPin, User, DollarSign, Clock,
  Shield, Info
} from 'lucide-react';

// Country names mapping
const COUNTRY_NAMES = {
  usa: 'United States',
  gbr: 'United Kingdom',
  deu: 'Germany',
  fra: 'France',
  che: 'Switzerland',
  sgp: 'Singapore',
  are: 'United Arab Emirates',
  cym: 'Cayman Islands',
  vgb: 'British Virgin Islands',
  hkg: 'Hong Kong'
};

// US State names
const US_STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'District of Columbia'
};

function FilingReview({ filingData, categories, onEdit }) {
  const { country, state, county, category, filingType, data, documents, options, fees, paymentComplete } = filingData;

  // Get category name
  const categoryInfo = categories?.find(c => c.id === category);
  const filingTypeInfo = categoryInfo?.types?.find(t => t.id === filingType);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  // Get nested value from data object
  const getNestedValue = (path) => {
    if (!path) return '';
    return path.split('.').reduce((obj, key) => obj?.[key], data) ?? '';
  };

  // Format address
  const formatAddress = (addr) => {
    if (!addr) return 'Not provided';
    const parts = [
      addr.street1,
      addr.street2,
      addr.city,
      addr.state,
      addr.zip
    ].filter(Boolean);
    return parts.join(', ');
  };

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem'
    },
    header: {
      marginBottom: '0.5rem'
    },
    headerTitle: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.5rem'
    },
    headerSubtitle: {
      fontSize: '0.9rem',
      color: 'var(--color-text-muted)'
    },
    section: {
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    },
    sectionHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1rem 1.25rem',
      background: 'var(--color-surface)',
      borderBottom: '1px solid var(--color-border)'
    },
    sectionTitle: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      fontSize: '1rem',
      fontWeight: '600',
      color: 'var(--color-text)'
    },
    sectionIcon: {
      width: '32px',
      height: '32px',
      borderRadius: '8px',
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    editButton: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      padding: '0.375rem 0.75rem',
      color: '#cfb53b',
      fontSize: '0.8rem',
      fontWeight: '500',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      transition: 'all 0.2s ease'
    },
    sectionContent: {
      padding: '1.25rem'
    },
    row: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '0.75rem 0',
      borderBottom: '1px solid var(--color-border)'
    },
    rowLabel: {
      fontSize: '0.9rem',
      color: 'var(--color-text-muted)'
    },
    rowValue: {
      fontSize: '0.9rem',
      color: 'var(--color-text)',
      fontWeight: '500',
      textAlign: 'right',
      maxWidth: '60%'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: '1rem'
    },
    gridItem: {
      background: 'var(--color-surface)',
      borderRadius: '10px',
      padding: '1rem'
    },
    gridLabel: {
      fontSize: '0.75rem',
      color: 'var(--color-text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      marginBottom: '0.375rem'
    },
    gridValue: {
      fontSize: '0.95rem',
      color: 'var(--color-text)',
      fontWeight: '500'
    },
    documentList: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem'
    },
    documentItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      padding: '0.75rem',
      background: 'var(--color-surface)',
      borderRadius: '8px'
    },
    documentIcon: {
      width: '36px',
      height: '36px',
      borderRadius: '8px',
      background: 'rgba(207, 181, 59, 0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    checklistItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      padding: '0.75rem 0'
    },
    checkIcon: {
      width: '24px',
      height: '24px',
      borderRadius: '50%',
      background: 'rgba(34, 197, 94, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    warningBox: {
      background: 'rgba(245, 158, 11, 0.1)',
      border: '1px solid rgba(245, 158, 11, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      gap: '0.75rem'
    },
    successBox: {
      background: 'rgba(34, 197, 94, 0.1)',
      border: '1px solid rgba(34, 197, 94, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      gap: '0.75rem'
    },
    totalRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 0',
      marginTop: '0.5rem',
      borderTop: '1px solid var(--color-border)'
    },
    totalLabel: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)'
    },
    totalValue: {
      fontSize: '1.5rem',
      fontWeight: '700',
      color: '#cfb53b'
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.headerTitle}>Review Your Filing</h2>
        <p style={styles.headerSubtitle}>
          Please review all details before submitting. You can edit any section by clicking the Edit button.
        </p>
      </div>

      {/* Jurisdiction */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <Globe size={16} color="#0a0a0a" />
            </div>
            Jurisdiction
          </div>
          <button 
            style={styles.editButton}
            onClick={() => onEdit('jurisdiction')}
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
        <div style={styles.sectionContent}>
          <div style={styles.grid}>
            <div style={styles.gridItem}>
              <div style={styles.gridLabel}>Country</div>
              <div style={styles.gridValue}>{COUNTRY_NAMES[country] || country}</div>
            </div>
            {state && (
              <div style={styles.gridItem}>
                <div style={styles.gridLabel}>State/Region</div>
                <div style={styles.gridValue}>{US_STATE_NAMES[state] || state}</div>
              </div>
            )}
            {county && (
              <div style={styles.gridItem}>
                <div style={styles.gridLabel}>County</div>
                <div style={styles.gridValue}>{county}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filing Type */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <FileText size={16} color="#0a0a0a" />
            </div>
            Filing Type
          </div>
          <button 
            style={styles.editButton}
            onClick={() => onEdit('type')}
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
        <div style={styles.sectionContent}>
          <div style={styles.row}>
            <span style={styles.rowLabel}>Category</span>
            <span style={styles.rowValue}>{categoryInfo?.name || category}</span>
          </div>
          <div style={{ ...styles.row, borderBottom: 'none' }}>
            <span style={styles.rowLabel}>Type</span>
            <span style={styles.rowValue}>{filingTypeInfo?.name || filingType?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
          </div>
        </div>
      </div>

      {/* Filing Details */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <Building2 size={16} color="#0a0a0a" />
            </div>
            Filing Details
          </div>
          <button 
            style={styles.editButton}
            onClick={() => onEdit('details')}
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
        <div style={styles.sectionContent}>
          {/* Entity Name */}
          {data.entityName && (
            <div style={styles.row}>
              <span style={styles.rowLabel}>Entity Name</span>
              <span style={styles.rowValue}>{data.entityName}</span>
            </div>
          )}
          
          {/* Management Type */}
          {data.managementType && (
            <div style={styles.row}>
              <span style={styles.rowLabel}>Management Type</span>
              <span style={styles.rowValue}>{data.managementType?.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
            </div>
          )}

          {/* Organizer/Incorporator */}
          {(data.organizer || data.incorporator) && (
            <div style={styles.row}>
              <span style={styles.rowLabel}>{data.organizer ? 'Organizer' : 'Incorporator'}</span>
              <span style={styles.rowValue}>
                {data.organizer?.name?.firstName || data.incorporator?.name?.firstName}{' '}
                {data.organizer?.name?.lastName || data.incorporator?.name?.lastName}
              </span>
            </div>
          )}

          {/* Registered Agent */}
          {data.registeredAgent && (
            <>
              <div style={styles.row}>
                <span style={styles.rowLabel}>Registered Agent</span>
                <span style={styles.rowValue}>{data.registeredAgent.name}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.rowLabel}>Agent Address</span>
                <span style={styles.rowValue}>{formatAddress(data.registeredAgent.address)}</span>
              </div>
            </>
          )}

          {/* Grantor (for deeds) */}
          {data.grantor && (
            <div style={styles.row}>
              <span style={styles.rowLabel}>Grantor</span>
              <span style={styles.rowValue}>{data.grantor.name}</span>
            </div>
          )}

          {/* Grantee (for deeds) */}
          {data.grantee && (
            <div style={styles.row}>
              <span style={styles.rowLabel}>Grantee</span>
              <span style={styles.rowValue}>{data.grantee.name}</span>
            </div>
          )}

          {/* Purpose */}
          {data.purpose && (
            <div style={{ ...styles.row, borderBottom: 'none' }}>
              <span style={styles.rowLabel}>Purpose</span>
              <span style={{ ...styles.rowValue, maxWidth: '100%', textAlign: 'left', marginTop: '0.5rem' }}>
                {data.purpose}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Documents */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <Upload size={16} color="#0a0a0a" />
            </div>
            Documents ({documents?.length || 0})
          </div>
          <button 
            style={styles.editButton}
            onClick={() => onEdit('documents')}
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
        <div style={styles.sectionContent}>
          {documents && documents.length > 0 ? (
            <div style={styles.documentList}>
              {documents.map((doc, idx) => (
                <div key={idx} style={styles.documentItem}>
                  <div style={styles.documentIcon}>
                    <FileText size={18} color="#cfb53b" />
                  </div>
                  <div>
                    <div style={{ fontWeight: '500', color: 'var(--color-text)', fontSize: '0.9rem' }}>{doc.filename}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {doc.type !== 'other' ? doc.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Supporting Document'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              No documents uploaded. Documents will be generated based on your filing details.
            </div>
          )}
        </div>
      </div>

      {/* Payment Summary */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <CreditCard size={16} color="#0a0a0a" />
            </div>
            Payment
          </div>
          <button 
            style={styles.editButton}
            onClick={() => onEdit('payment')}
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
        <div style={styles.sectionContent}>
          <div style={styles.row}>
            <span style={styles.rowLabel}>State Filing Fee</span>
            <span style={styles.rowValue}>{formatCurrency(fees?.stateFee)}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.rowLabel}>Service Fee</span>
            <span style={styles.rowValue}>{formatCurrency(fees?.serviceFee)}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.rowLabel}>Processing</span>
            <span style={styles.rowValue}>{options?.priority?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Standard'}</span>
          </div>
          <div style={styles.totalRow}>
            <span style={styles.totalLabel}>Total</span>
            <span style={styles.totalValue}>{formatCurrency((fees?.stateFee || 0) + (fees?.serviceFee || 0))}</span>
          </div>
          
          {paymentComplete ? (
            <div style={styles.successBox}>
              <Check size={20} color="#22c55e" style={{ flexShrink: 0 }} />
              <span style={{ color: '#86efac', fontSize: '0.9rem' }}>
                Payment completed successfully
              </span>
            </div>
          ) : fees?.totalFee > 0 ? (
            <div style={styles.warningBox}>
              <AlertCircle size={20} color="#f59e0b" style={{ flexShrink: 0 }} />
              <span style={{ color: '#fcd34d', fontSize: '0.9rem' }}>
                Payment is required before submission
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Submission Checklist */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <div style={styles.sectionIcon}>
              <Shield size={16} color="#0a0a0a" />
            </div>
            Submission Checklist
          </div>
        </div>
        <div style={styles.sectionContent}>
          <div style={styles.checklistItem}>
            <div style={styles.checkIcon}>
              <Check size={14} color="#22c55e" />
            </div>
            <span style={{ color: 'var(--color-text)', fontSize: '0.9rem' }}>
              Jurisdiction and filing type selected
            </span>
          </div>
          <div style={styles.checklistItem}>
            <div style={styles.checkIcon}>
              <Check size={14} color="#22c55e" />
            </div>
            <span style={{ color: 'var(--color-text)', fontSize: '0.9rem' }}>
              Required information provided
            </span>
          </div>
          <div style={styles.checklistItem}>
            <div style={{
              ...styles.checkIcon,
              background: paymentComplete || (fees?.totalFee || 0) === 0 ? 'rgba(34, 197, 94, 0.2)' : 'rgba(245, 158, 11, 0.2)'
            }}>
              {paymentComplete || (fees?.totalFee || 0) === 0 ? (
                <Check size={14} color="#22c55e" />
              ) : (
                <Clock size={14} color="#f59e0b" />
              )}
            </div>
            <span style={{ color: 'var(--color-text)', fontSize: '0.9rem' }}>
              {paymentComplete ? 'Payment complete' : (fees?.totalFee || 0) === 0 ? 'No payment required' : 'Payment pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Final Notice */}
      <motion.div
        style={{
          background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
          border: '1px solid rgba(207, 181, 59, 0.2)',
          borderRadius: '16px',
          padding: '1.25rem',
          display: 'flex',
          gap: '1rem'
        }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Info size={24} color="#cfb53b" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.5rem' }}>
            Ready to Submit
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
            By clicking Submit Filing, you confirm that all information is accurate and authorize us to file 
            on your behalf. You will receive email updates on your filing status.
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default FilingReview;
