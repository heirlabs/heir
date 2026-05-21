import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase, Plus, Search, Filter, MoreVertical, Clock,
  CheckCircle, Archive, AlertCircle, User, Calendar, DollarSign,
  ChevronRight, Trash2, Edit2
} from 'lucide-react';

const STATUS_CONFIG = {
  active: { label: 'Active', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)' },
  on_hold: { label: 'On Hold', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
  completed: { label: 'Completed', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' },
  archived: { label: 'Archived', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' }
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
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  newCaseButton: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.75rem 1.25rem',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  searchRow: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  searchInput: {
    flex: 1,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    paddingLeft: '2.5rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    position: 'relative'
  },
  searchWrapper: {
    flex: 1,
    position: 'relative'
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--color-text-subtle)'
  },
  filterButton: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  filterChips: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem',
    flexWrap: 'wrap'
  },
  filterChip: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    padding: '0.4rem 0.75rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    cursor: 'pointer'
  },
  filterChipActive: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b',
    color: '#cfb53b'
  },
  casesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  caseCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  caseIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'rgba(207, 181, 59, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  caseInfo: {
    flex: 1,
    minWidth: 0
  },
  caseName: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  caseNumber: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    marginBottom: '0.5rem'
  },
  caseMeta: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  caseStats: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '0.5rem'
  },
  statBadge: {
    padding: '0.35rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '500'
  },
  caseValue: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#cfb53b'
  },
  claimCount: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  menuButton: {
    background: 'transparent',
    border: 'none',
    padding: '0.5rem',
    cursor: 'pointer',
    borderRadius: '6px'
  },
  emptyState: {
    textAlign: 'center',
    padding: '4rem 2rem'
  },
  emptyIcon: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem'
  },
  emptyTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.5rem'
  },
  emptyText: {
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1.5rem'
  },
  dropdown: {
    position: 'absolute',
    right: 0,
    top: '100%',
    background: 'var(--color-bg-secondary)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem',
    minWidth: '150px',
    zIndex: 10
  },
  dropdownItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '6px',
    fontSize: '0.85rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    transition: 'background 0.2s'
  }
};

function CaseManager({ cases = [], onCaseSelect, onCreateCase, onDeleteCase }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);

  const filteredCases = cases.filter(caseItem => {
    const matchesSearch = searchQuery === '' ||
      `${caseItem.deceased?.firstName} ${caseItem.deceased?.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      caseItem.caseNumber?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || caseItem.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getTotalValue = (caseItem) => {
    if (!caseItem.claims || caseItem.claims.length === 0) return 0;
    return caseItem.claims.reduce((sum, claim) => sum + (claim.estimatedValue || 0), 0);
  };

  const handleCaseClick = (caseItem) => {
    if (onCaseSelect) {
      onCaseSelect(caseItem);
    } else {
      navigate(`/recovery/case/${caseItem._id}`);
    }
  };

  const handleCreateClick = () => {
    if (onCreateCase) {
      onCreateCase();
    } else {
      navigate('/recovery/new');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <Briefcase size={24} color="#cfb53b" />
          <h2 style={styles.title}>Recovery Cases</h2>
        </div>
        <motion.button
          style={styles.newCaseButton}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleCreateClick}
        >
          <Plus size={18} />
          New Case
        </motion.button>
      </div>

      {/* Search and Filter */}
      <div style={styles.searchRow}>
        <div style={styles.searchWrapper}>
          <Search size={18} style={styles.searchIcon} />
          <input
            type="text"
            style={styles.searchInput}
            placeholder="Search cases..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <motion.button
          style={styles.filterButton}
          whileHover={{ background: 'var(--color-surface)' }}
        >
          <Filter size={18} />
          Filter
        </motion.button>
      </div>

      {/* Status Filter Chips */}
      <div style={styles.filterChips}>
        <motion.button
          style={{
            ...styles.filterChip,
            ...(statusFilter === 'all' ? styles.filterChipActive : {})
          }}
          whileHover={{ scale: 1.02 }}
          onClick={() => setStatusFilter('all')}
        >
          All ({cases.length})
        </motion.button>
        {Object.entries(STATUS_CONFIG).map(([key, config]) => {
          const count = cases.filter(c => c.status === key).length;
          return (
            <motion.button
              key={key}
              style={{
                ...styles.filterChip,
                ...(statusFilter === key ? {
                  ...styles.filterChipActive,
                  borderColor: config.color,
                  color: config.color
                } : {})
              }}
              whileHover={{ scale: 1.02 }}
              onClick={() => setStatusFilter(key)}
            >
              {config.label} ({count})
            </motion.button>
          );
        })}
      </div>

      {/* Cases List */}
      <div style={styles.casesList}>
        <AnimatePresence>
          {filteredCases.map((caseItem, index) => {
            const status = STATUS_CONFIG[caseItem.status] || STATUS_CONFIG.active;
            const totalValue = getTotalValue(caseItem);

            return (
              <motion.div
                key={caseItem._id}
                style={styles.caseCard}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{
                  borderColor: 'rgba(207, 181, 59, 0.3)',
                  background: 'var(--color-surface)'
                }}
                onClick={() => handleCaseClick(caseItem)}
              >
                <div style={styles.caseIcon}>
                  <Briefcase size={24} color="#cfb53b" />
                </div>

                <div style={styles.caseInfo}>
                  <div style={styles.caseName}>
                    {caseItem.deceased?.firstName} {caseItem.deceased?.lastName}
                  </div>
                  <div style={styles.caseNumber}>
                    {caseItem.caseNumber || 'No case number'}
                  </div>
                  <div style={styles.caseMeta}>
                    <div style={styles.metaItem}>
                      <User size={14} />
                      {caseItem.relationship || 'Unknown'}
                    </div>
                    <div style={styles.metaItem}>
                      <Calendar size={14} />
                      {formatDate(caseItem.createdAt)}
                    </div>
                    {caseItem.jurisdiction?.state && (
                      <div style={styles.metaItem}>
                        {caseItem.jurisdiction.state}
                      </div>
                    )}
                  </div>
                </div>

                <div style={styles.caseStats}>
                  <span style={{
                    ...styles.statBadge,
                    background: status.bg,
                    color: status.color
                  }}>
                    {status.label}
                  </span>
                  {totalValue > 0 && (
                    <div style={styles.caseValue}>
                      ${totalValue.toLocaleString()}
                    </div>
                  )}
                  <div style={styles.claimCount}>
                    {caseItem.claims?.length || 0} claims
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <motion.button
                    style={styles.menuButton}
                    whileHover={{ background: 'var(--color-border)' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === caseItem._id ? null : caseItem._id);
                    }}
                  >
                    <MoreVertical size={20} color="var(--color-text-muted)" />
                  </motion.button>

                  <AnimatePresence>
                    {openMenuId === caseItem._id && (
                      <motion.div
                        style={styles.dropdown}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          style={styles.dropdownItem}
                          onClick={() => {
                            handleCaseClick(caseItem);
                            setOpenMenuId(null);
                          }}
                        >
                          <Edit2 size={14} />
                          View Details
                        </div>
                        <div
                          style={styles.dropdownItem}
                          onClick={() => {
                            setOpenMenuId(null);
                          }}
                        >
                          <Archive size={14} />
                          Archive
                        </div>
                        <div
                          style={{ ...styles.dropdownItem, color: '#ef4444' }}
                          onClick={() => {
                            if (onDeleteCase) onDeleteCase(caseItem._id);
                            setOpenMenuId(null);
                          }}
                        >
                          <Trash2 size={14} />
                          Delete
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <ChevronRight size={20} color="var(--color-text-subtle)" />
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Empty State */}
        {filteredCases.length === 0 && (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>
              <Briefcase size={40} color="var(--color-text-subtle)" />
            </div>
            <div style={styles.emptyTitle}>
              {searchQuery || statusFilter !== 'all' ? 'No cases found' : 'No recovery cases yet'}
            </div>
            <div style={styles.emptyText}>
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Start by creating a new recovery case to begin discovering assets'}
            </div>
            {!searchQuery && statusFilter === 'all' && (
              <motion.button
                style={styles.newCaseButton}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCreateClick}
              >
                <Plus size={18} />
                Create Your First Case
              </motion.button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CaseManager;
