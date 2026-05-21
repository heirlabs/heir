import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Send, Building2, Check, Loader, AlertCircle,
  Clock, ChevronDown, ChevronUp, Plus, Trash2, DollarSign
} from 'lucide-react';
import recoveryService from '../../services/recovery';

const INSTITUTION_TYPES = [
  { id: 'bank', name: 'Bank/Credit Union', icon: '🏦' },
  { id: 'insurance', name: 'Insurance Company', icon: '🛡️' },
  { id: 'brokerage', name: 'Brokerage/Investment', icon: '📈' },
  { id: 'retirement', name: 'Retirement Account', icon: '💼' },
  { id: 'government', name: 'Government Agency', icon: '🏛️' },
  { id: 'other', name: 'Other', icon: '🏢' }
];

const NOTIFICATION_METHODS = [
  { id: 'email', name: 'Email', description: 'Send notification via email' },
  { id: 'mail', name: 'Certified Mail', description: 'Generate letter for certified mail' },
  { id: 'portal', name: 'Online Portal', description: 'Guidance for online submission' }
];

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
  section: {
    marginBottom: '1.5rem'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '500',
    color: 'var(--color-text)',
    marginBottom: '1rem'
  },
  institutionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  institutionCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    overflow: 'hidden'
  },
  institutionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    cursor: 'pointer'
  },
  institutionInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  institutionIcon: {
    fontSize: '1.5rem'
  },
  institutionName: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  institutionType: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  statusBadge: {
    padding: '0.35rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '500'
  },
  institutionExpanded: {
    borderTop: '1px solid var(--color-border)',
    padding: '1.25rem',
    background: 'var(--color-surface)'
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
  select: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    cursor: 'pointer'
  },
  methodGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '0.75rem',
    marginTop: '0.5rem'
  },
  methodCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  methodCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b'
  },
  methodName: {
    fontSize: '0.9rem',
    fontWeight: '500',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  methodDesc: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  addButton: {
    background: 'var(--color-surface)',
    border: '1px dashed var(--color-border)',
    borderRadius: '12px',
    padding: '1rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.9rem'
  },
  actionBar: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '1rem'
  },
  primaryButton: {
    flex: 1,
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.75rem',
    color: '#000',
    fontSize: '0.9rem',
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
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  summaryCard: {
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginTop: '1.5rem'
  },
  summaryTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#cfb53b',
    marginBottom: '1rem'
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '1rem'
  },
  summaryItem: {
    textAlign: 'center'
  },
  summaryValue: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--color-text)'
  },
  summaryLabel: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  sendAllButton: {
    width: '100%',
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
    gap: '0.5rem',
    marginTop: '1.5rem'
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
  },
  success: {
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginTop: '1rem',
    color: '#22c55e',
    fontSize: '0.9rem'
  }
};

function InstitutionNotifier({ caseId, caseData, claims = [], creditsAvailable = 0, onNotificationSent }) {
  const [institutions, setInstitutions] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const creditCostPerNotification = 2;
  const totalCost = institutions.filter(i => !i.sent).length * creditCostPerNotification;
  const hasEnoughCredits = creditsAvailable >= totalCost;

  const addInstitution = useCallback(() => {
    const newInstitution = {
      id: Date.now().toString(),
      name: '',
      type: 'bank',
      contactEmail: '',
      contactPhone: '',
      method: 'email',
      sent: false
    };
    setInstitutions(prev => [...prev, newInstitution]);
    setExpandedId(newInstitution.id);
  }, []);

  const updateInstitution = useCallback((id, field, value) => {
    setInstitutions(prev => prev.map(inst =>
      inst.id === id ? { ...inst, [field]: value } : inst
    ));
  }, []);

  const removeInstitution = useCallback((id) => {
    setInstitutions(prev => prev.filter(inst => inst.id !== id));
    if (expandedId === id) setExpandedId(null);
  }, [expandedId]);

  const sendNotification = async (institution) => {
    if (creditsAvailable < creditCostPerNotification) {
      setError('Insufficient credits for notification');
      return;
    }

    setSendingId(institution.id);
    setError(null);

    try {
      await recoveryService.sendNotification(caseId, {
        institutionName: institution.name,
        institutionType: institution.type,
        contactEmail: institution.contactEmail,
        method: institution.method
      });

      setInstitutions(prev => prev.map(inst =>
        inst.id === institution.id ? { ...inst, sent: true, sentAt: new Date() } : inst
      ));

      setSuccessMessage(`Notification sent to ${institution.name}`);
      setTimeout(() => setSuccessMessage(null), 3000);

      if (onNotificationSent) {
        onNotificationSent(institution);
      }
    } catch (err) {
      setError(err.message || 'Failed to send notification');
    } finally {
      setSendingId(null);
    }
  };

  const sendAllNotifications = async () => {
    const pending = institutions.filter(i => !i.sent);
    if (pending.length === 0) return;

    setIsSending(true);
    setError(null);

    for (const institution of pending) {
      await sendNotification(institution);
    }

    setIsSending(false);
  };

  const getTypeInfo = (typeId) => {
    return INSTITUTION_TYPES.find(t => t.id === typeId) || INSTITUTION_TYPES[5];
  };

  const pendingCount = institutions.filter(i => !i.sent).length;
  const sentCount = institutions.filter(i => i.sent).length;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Mail size={24} color="#cfb53b" />
        <div>
          <h2 style={styles.title}>Institution Notifier</h2>
          <p style={styles.subtitle}>Notify financial institutions of the death and initiate claims</p>
        </div>
      </div>

      {/* Institution List */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Institutions to Notify</h3>
        <div style={styles.institutionList}>
          <AnimatePresence>
            {institutions.map((institution) => {
              const typeInfo = getTypeInfo(institution.type);
              const isExpanded = expandedId === institution.id;

              return (
                <motion.div
                  key={institution.id}
                  style={styles.institutionCard}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <div
                    style={styles.institutionHeader}
                    onClick={() => setExpandedId(isExpanded ? null : institution.id)}
                  >
                    <div style={styles.institutionInfo}>
                      <span style={styles.institutionIcon}>{typeInfo.icon}</span>
                      <div>
                        <div style={styles.institutionName}>
                          {institution.name || 'New Institution'}
                        </div>
                        <div style={styles.institutionType}>{typeInfo.name}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {institution.sent ? (
                        <span style={{
                          ...styles.statusBadge,
                          background: 'rgba(34, 197, 94, 0.1)',
                          color: '#22c55e'
                        }}>
                          <Check size={12} style={{ marginRight: '0.25rem', display: 'inline' }} />
                          Sent
                        </span>
                      ) : (
                        <span style={{
                          ...styles.statusBadge,
                          background: 'rgba(245, 158, 11, 0.1)',
                          color: '#f59e0b'
                        }}>
                          <Clock size={12} style={{ marginRight: '0.25rem', display: 'inline' }} />
                          Pending
                        </span>
                      )}
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        style={styles.institutionExpanded}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                      >
                        <div style={styles.formGrid}>
                          <div style={styles.formGroup}>
                            <label style={styles.label}>Institution Name *</label>
                            <input
                              type="text"
                              style={styles.input}
                              value={institution.name}
                              onChange={(e) => updateInstitution(institution.id, 'name', e.target.value)}
                              placeholder="e.g., Chase Bank"
                            />
                          </div>
                          <div style={styles.formGroup}>
                            <label style={styles.label}>Type</label>
                            <select
                              style={styles.select}
                              value={institution.type}
                              onChange={(e) => updateInstitution(institution.id, 'type', e.target.value)}
                            >
                              {INSTITUTION_TYPES.map(type => (
                                <option key={type.id} value={type.id}>{type.name}</option>
                              ))}
                            </select>
                          </div>
                          <div style={styles.formGroup}>
                            <label style={styles.label}>Contact Email</label>
                            <input
                              type="email"
                              style={styles.input}
                              value={institution.contactEmail}
                              onChange={(e) => updateInstitution(institution.id, 'contactEmail', e.target.value)}
                              placeholder="claims@institution.com"
                            />
                          </div>
                          <div style={styles.formGroup}>
                            <label style={styles.label}>Contact Phone</label>
                            <input
                              type="tel"
                              style={styles.input}
                              value={institution.contactPhone}
                              onChange={(e) => updateInstitution(institution.id, 'contactPhone', e.target.value)}
                              placeholder="(555) 123-4567"
                            />
                          </div>
                        </div>

                        <div style={{ ...styles.formGroup, marginTop: '1rem' }}>
                          <label style={styles.label}>Notification Method</label>
                          <div style={styles.methodGrid}>
                            {NOTIFICATION_METHODS.map(method => (
                              <motion.div
                                key={method.id}
                                style={{
                                  ...styles.methodCard,
                                  ...(institution.method === method.id ? styles.methodCardSelected : {})
                                }}
                                whileHover={{ scale: 1.02 }}
                                onClick={() => updateInstitution(institution.id, 'method', method.id)}
                              >
                                <div style={styles.methodName}>{method.name}</div>
                                <div style={styles.methodDesc}>{method.description}</div>
                              </motion.div>
                            ))}
                          </div>
                        </div>

                        <div style={styles.actionBar}>
                          <motion.button
                            style={{ ...styles.secondaryButton, color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                            whileHover={{ background: 'rgba(239, 68, 68, 0.1)' }}
                            onClick={() => removeInstitution(institution.id)}
                          >
                            <Trash2 size={16} />
                            Remove
                          </motion.button>
                          {!institution.sent && (
                            <motion.button
                              style={{
                                ...styles.primaryButton,
                                opacity: creditsAvailable >= creditCostPerNotification ? 1 : 0.5
                              }}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => sendNotification(institution)}
                              disabled={sendingId === institution.id || creditsAvailable < creditCostPerNotification}
                            >
                              {sendingId === institution.id ? (
                                <>
                                  <Loader size={16} className="animate-spin" />
                                  Sending...
                                </>
                              ) : (
                                <>
                                  <Send size={16} />
                                  Send ({creditCostPerNotification} credits)
                                </>
                              )}
                            </motion.button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>

          <motion.div
            style={styles.addButton}
            whileHover={{ background: 'var(--color-surface)', borderColor: 'var(--color-border-strong)' }}
            onClick={addInstitution}
          >
            <Plus size={20} />
            Add Institution
          </motion.div>
        </div>
      </div>

      {/* Summary */}
      {institutions.length > 0 && (
        <div style={styles.summaryCard}>
          <div style={styles.summaryTitle}>Notification Summary</div>
          <div style={styles.summaryGrid}>
            <div style={styles.summaryItem}>
              <div style={styles.summaryValue}>{institutions.length}</div>
              <div style={styles.summaryLabel}>Total</div>
            </div>
            <div style={styles.summaryItem}>
              <div style={{ ...styles.summaryValue, color: '#f59e0b' }}>{pendingCount}</div>
              <div style={styles.summaryLabel}>Pending</div>
            </div>
            <div style={styles.summaryItem}>
              <div style={{ ...styles.summaryValue, color: '#22c55e' }}>{sentCount}</div>
              <div style={styles.summaryLabel}>Sent</div>
            </div>
            <div style={styles.summaryItem}>
              <div style={{ ...styles.summaryValue, color: '#cfb53b' }}>{totalCost}</div>
              <div style={styles.summaryLabel}>Credits</div>
            </div>
          </div>
        </div>
      )}

      {/* Send All Button */}
      {pendingCount > 0 && (
        <motion.button
          style={{
            ...styles.sendAllButton,
            opacity: hasEnoughCredits ? 1 : 0.5
          }}
          whileHover={hasEnoughCredits ? { scale: 1.02 } : {}}
          whileTap={hasEnoughCredits ? { scale: 0.98 } : {}}
          onClick={sendAllNotifications}
          disabled={isSending || !hasEnoughCredits}
        >
          {isSending ? (
            <>
              <Loader size={20} className="animate-spin" />
              Sending Notifications...
            </>
          ) : (
            <>
              <Send size={20} />
              Send All Notifications ({totalCost} credits)
            </>
          )}
        </motion.button>
      )}

      {/* Messages */}
      {error && (
        <div style={styles.error}>
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {successMessage && (
        <motion.div
          style={styles.success}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Check size={20} />
          {successMessage}
        </motion.div>
      )}
    </div>
  );
}

export default InstitutionNotifier;
