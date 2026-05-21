import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Clock, CheckCircle, AlertCircle, XCircle,
  ChevronRight, Calendar, Building2, DollarSign, Edit2,
  MessageSquare, Upload, MoreVertical
} from 'lucide-react';

const STATUS_CONFIG = {
  discovered: {
    label: 'Discovered',
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.1)',
    icon: FileText
  },
  notification_sent: {
    label: 'Notified',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.1)',
    icon: Clock
  },
  pending_response: {
    label: 'Awaiting Response',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.1)',
    icon: Clock
  },
  documentation_required: {
    label: 'Docs Required',
    color: '#f97316',
    bg: 'rgba(249, 115, 22, 0.1)',
    icon: Upload
  },
  under_review: {
    label: 'Under Review',
    color: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.1)',
    icon: Clock
  },
  approved: {
    label: 'Approved',
    color: '#22c55e',
    bg: 'rgba(34, 197, 94, 0.1)',
    icon: CheckCircle
  },
  payment_pending: {
    label: 'Payment Pending',
    color: '#84cc16',
    bg: 'rgba(132, 204, 22, 0.1)',
    icon: DollarSign
  },
  received: {
    label: 'Received',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.1)',
    icon: CheckCircle
  },
  denied: {
    label: 'Denied',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.1)',
    icon: XCircle
  },
  appealing: {
    label: 'Appealing',
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.1)',
    icon: AlertCircle
  }
};

const ASSET_TYPE_LABELS = {
  bank_account: 'Bank Account',
  life_insurance: 'Life Insurance',
  retirement_account: 'Retirement Account',
  unclaimed_property: 'Unclaimed Property',
  cryptocurrency: 'Cryptocurrency',
  real_estate: 'Real Estate',
  vehicle: 'Vehicle',
  safe_deposit_box: 'Safe Deposit Box',
  stocks_bonds: 'Stocks/Bonds',
  other: 'Other'
};

const styles = {
  container: {
    padding: '1.5rem'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  filterRow: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    flexWrap: 'wrap'
  },
  filterChip: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    padding: '0.5rem 1rem',
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  filterChipActive: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b',
    color: '#cfb53b'
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  summaryCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1rem'
  },
  summaryLabel: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  summaryValue: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--color-text)',
    marginTop: '0.25rem'
  },
  claimsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  claimCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    overflow: 'hidden',
    transition: 'all 0.2s ease'
  },
  claimHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    cursor: 'pointer'
  },
  claimInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  claimIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  claimTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  claimSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    marginTop: '0.25rem'
  },
  claimRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  claimValue: {
    textAlign: 'right'
  },
  claimAmount: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#22c55e'
  },
  statusBadge: {
    padding: '0.35rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },
  claimExpanded: {
    borderTop: '1px solid var(--color-border)',
    padding: '1rem 1.25rem',
    background: 'var(--color-surface)'
  },
  timeline: {
    position: 'relative',
    paddingLeft: '1.5rem'
  },
  timelineLine: {
    position: 'absolute',
    left: '5px',
    top: '0',
    bottom: '0',
    width: '2px',
    background: 'var(--color-surface-hover)'
  },
  timelineItem: {
    position: 'relative',
    paddingBottom: '1rem',
    paddingLeft: '1rem'
  },
  timelineDot: {
    position: 'absolute',
    left: '-1.5rem',
    top: '2px',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    border: '2px solid',
    background: 'var(--color-bg)'
  },
  timelineDate: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)'
  },
  timelineText: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginTop: '0.25rem'
  },
  deadlines: {
    background: 'rgba(245, 158, 11, 0.1)',
    border: '1px solid rgba(245, 158, 11, 0.3)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    marginTop: '1rem'
  },
  deadlineTitle: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#f59e0b',
    marginBottom: '0.5rem'
  },
  deadlineItem: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.25rem 0'
  },
  actionBar: {
    display: 'flex',
    gap: '0.5rem',
    marginTop: '1rem'
  },
  actionButton: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '6px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.8rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--color-text-muted)'
  }
};

function ClaimTracker({ claims = [], onClaimSelect, onStatusUpdate }) {
  const [expandedClaim, setExpandedClaim] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredClaims = claims.filter(claim =>
    statusFilter === 'all' || claim.status === statusFilter
  );

  const summary = {
    total: claims.length,
    pending: claims.filter(c => ['discovered', 'notification_sent', 'pending_response', 'documentation_required', 'under_review'].includes(c.status)).length,
    approved: claims.filter(c => ['approved', 'payment_pending', 'received'].includes(c.status)).length,
    totalValue: claims.reduce((sum, c) => sum + (c.estimatedValue || 0), 0),
    recoveredValue: claims.filter(c => c.status === 'received').reduce((sum, c) => sum + (c.actualValue || c.estimatedValue || 0), 0)
  };

  const toggleExpand = useCallback((claimId) => {
    setExpandedClaim(prev => prev === claimId ? null : claimId);
  }, []);

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysUntil = (date) => {
    if (!date) return null;
    const days = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
    return days;
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Claim Tracker</h2>
      </div>

      {/* Summary Cards */}
      <div style={styles.summaryGrid}>
        <div style={styles.summaryCard}>
          <div style={styles.summaryLabel}>Total Claims</div>
          <div style={styles.summaryValue}>{summary.total}</div>
        </div>
        <div style={styles.summaryCard}>
          <div style={styles.summaryLabel}>In Progress</div>
          <div style={styles.summaryValue}>{summary.pending}</div>
        </div>
        <div style={styles.summaryCard}>
          <div style={styles.summaryLabel}>Approved</div>
          <div style={{ ...styles.summaryValue, color: '#22c55e' }}>{summary.approved}</div>
        </div>
        <div style={styles.summaryCard}>
          <div style={styles.summaryLabel}>Est. Value</div>
          <div style={{ ...styles.summaryValue, color: '#cfb53b' }}>
            ${summary.totalValue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={styles.filterRow}>
        <motion.button
          style={{
            ...styles.filterChip,
            ...(statusFilter === 'all' ? styles.filterChipActive : {})
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setStatusFilter('all')}
        >
          All ({claims.length})
        </motion.button>
        {Object.entries(STATUS_CONFIG).map(([key, config]) => {
          const count = claims.filter(c => c.status === key).length;
          if (count === 0) return null;
          return (
            <motion.button
              key={key}
              style={{
                ...styles.filterChip,
                ...(statusFilter === key ? { ...styles.filterChipActive, borderColor: config.color, color: config.color } : {})
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setStatusFilter(key)}
            >
              {config.label} ({count})
            </motion.button>
          );
        })}
      </div>

      {/* Claims List */}
      <div style={styles.claimsList}>
        <AnimatePresence>
          {filteredClaims.map((claim) => {
            const status = STATUS_CONFIG[claim.status] || STATUS_CONFIG.discovered;
            const StatusIcon = status.icon;
            const isExpanded = expandedClaim === claim._id;
            const upcomingDeadlines = claim.deadlines?.filter(d => !d.completed && getDaysUntil(d.date) > 0 && getDaysUntil(d.date) <= 30) || [];

            return (
              <motion.div
                key={claim._id}
                style={{
                  ...styles.claimCard,
                  borderColor: isExpanded ? 'rgba(207, 181, 59, 0.3)' : 'var(--color-border)'
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div
                  style={styles.claimHeader}
                  onClick={() => toggleExpand(claim._id)}
                >
                  <div style={styles.claimInfo}>
                    <div style={{ ...styles.claimIcon, background: status.bg }}>
                      <Building2 size={20} color={status.color} />
                    </div>
                    <div>
                      <div style={styles.claimTitle}>
                        {claim.institutionName || ASSET_TYPE_LABELS[claim.assetType] || 'Unknown Asset'}
                      </div>
                      <div style={styles.claimSubtitle}>
                        {ASSET_TYPE_LABELS[claim.assetType]} • {claim.referenceNumber || 'No ref'}
                      </div>
                    </div>
                  </div>

                  <div style={styles.claimRight}>
                    <div style={styles.claimValue}>
                      {claim.estimatedValue > 0 && (
                        <div style={styles.claimAmount}>
                          ${claim.estimatedValue.toLocaleString()}
                        </div>
                      )}
                    </div>
                    <div style={{ ...styles.statusBadge, background: status.bg, color: status.color }}>
                      <StatusIcon size={12} />
                      {status.label}
                    </div>
                    <ChevronRight
                      size={20}
                      color="var(--color-text-subtle)"
                      style={{
                        transform: isExpanded ? 'rotate(90deg)' : 'rotate(0)',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      style={styles.claimExpanded}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                    >
                      {/* Timeline */}
                      {claim.notificationHistory && claim.notificationHistory.length > 0 && (
                        <div style={styles.timeline}>
                          <div style={styles.timelineLine} />
                          {claim.notificationHistory.slice().reverse().map((event, idx) => (
                            <div key={idx} style={styles.timelineItem}>
                              <div style={{
                                ...styles.timelineDot,
                                borderColor: idx === 0 ? '#cfb53b' : 'rgba(255,255,255,0.3)'
                              }} />
                              <div style={styles.timelineDate}>{formatDate(event.date)}</div>
                              <div style={styles.timelineText}>
                                {event.method === 'email' ? 'Email sent' :
                                 event.method === 'mail' ? 'Letter mailed' :
                                 event.method === 'portal' ? 'Submitted via portal' : 'Action taken'}
                                {event.response && ` - ${event.response}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Upcoming Deadlines */}
                      {upcomingDeadlines.length > 0 && (
                        <div style={styles.deadlines}>
                          <div style={styles.deadlineTitle}>
                            <Calendar size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '0.25rem' }} />
                            Upcoming Deadlines
                          </div>
                          {upcomingDeadlines.map((deadline, idx) => (
                            <div key={idx} style={styles.deadlineItem}>
                              <Clock size={12} />
                              {deadline.type}: {formatDate(deadline.date)}
                              ({getDaysUntil(deadline.date)} days)
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div style={styles.actionBar}>
                        <motion.button
                          style={styles.actionButton}
                          whileHover={{ background: 'var(--color-surface-hover)' }}
                          onClick={() => onClaimSelect?.(claim)}
                        >
                          <Edit2 size={14} />
                          Edit
                        </motion.button>
                        <motion.button
                          style={styles.actionButton}
                          whileHover={{ background: 'var(--color-surface-hover)' }}
                        >
                          <MessageSquare size={14} />
                          Add Note
                        </motion.button>
                        <motion.button
                          style={styles.actionButton}
                          whileHover={{ background: 'var(--color-surface-hover)' }}
                        >
                          <Upload size={14} />
                          Upload Doc
                        </motion.button>
                        <motion.button
                          style={styles.actionButton}
                          whileHover={{ background: 'var(--color-surface-hover)' }}
                        >
                          <MoreVertical size={14} />
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredClaims.length === 0 && (
          <div style={styles.emptyState}>
            <FileText size={48} color="var(--color-text-subtle)" style={{ margin: '0 auto 1rem' }} />
            <p>No claims found</p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Start by searching for assets or adding claims manually
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClaimTracker;
