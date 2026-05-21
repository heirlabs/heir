/**
 * ClientCRM Component
 * 
 * Allows advisors to invite clients, track their estate planning progress,
 * and securely share documents.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserPlus,
  Users,
  Mail,
  Phone,
  Search,
  Filter,
  ChevronRight,
  Check,
  Clock,
  FileText,
  Share2,
  MoreVertical,
  X,
  Send,
  AlertCircle,
  CheckCircle,
  Loader2,
  Eye,
  Download,
  Lock,
  Crown
} from 'lucide-react';
import { API } from '../../config';

const GOLD = '#cfb53b';

export default function ClientCRM({ subscription }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  const hasClientCrm = subscription?.limits?.clientCrm;
  const invitesRemaining = subscription?.limits?.clientInvites === -1 
    ? 'Unlimited' 
    : Math.max(0, (subscription?.limits?.clientInvites || 0) - (subscription?.usage?.clientInvitesUsed || 0));

  useEffect(() => {
    if (hasClientCrm) {
      loadClients();
    }
  }, [hasClientCrm]);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadClients = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API.URL}/api/advisors/me/clients`, {
        credentials: 'include',
        headers: getHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to load clients');
      }

      const data = await response.json();
      setClients(data.clients || []);
    } catch (err) {
      console.error('Failed to load clients:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch = !searchQuery || 
      client.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || client.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  if (!hasClientCrm) {
    return (
      <div style={styles.lockedContainer}>
        <div style={styles.lockedContent}>
          <div style={styles.lockedIcon}>
            <Lock size={48} color="#666" />
          </div>
          <h2 style={styles.lockedTitle}>Client CRM</h2>
          <p style={styles.lockedText}>
            Upgrade to Pro to access client management tools, including client invitations, 
            document sharing, and progress tracking.
          </p>
          <div style={styles.lockedFeatures}>
            <div style={styles.lockedFeature}>
              <Check size={16} color={GOLD} />
              <span>Invite unlimited clients</span>
            </div>
            <div style={styles.lockedFeature}>
              <Check size={16} color={GOLD} />
              <span>Track estate planning progress</span>
            </div>
            <div style={styles.lockedFeature}>
              <Check size={16} color={GOLD} />
              <span>Secure document sharing</span>
            </div>
            <div style={styles.lockedFeature}>
              <Check size={16} color={GOLD} />
              <span>White-label PDF exports</span>
            </div>
          </div>
          <button style={styles.upgradeButton}>
            <Crown size={18} />
            Upgrade to Pro
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <h2 style={styles.title}>
            <Users size={24} />
            Client Management
          </h2>
          <p style={styles.subtitle}>
            {clients.length} clients • {invitesRemaining} invites remaining
          </p>
        </div>
        <button 
          onClick={() => setShowInviteModal(true)}
          style={styles.inviteButton}
        >
          <UserPlus size={18} />
          Invite Client
        </button>
      </div>

      {/* Search & Filter */}
      <div style={styles.searchSection}>
        <div style={styles.searchInput}>
          <Search size={18} color="#888" />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchField}
          />
        </div>
        <div style={styles.filterDropdown}>
          <Filter size={16} />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={styles.filterSelect}
          >
            <option value="all">All Status</option>
            <option value="invited">Invited</option>
            <option value="active">Active</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Client List */}
      {loading ? (
        <div style={styles.loadingState}>
          <Loader2 size={32} style={styles.spinner} />
          <p>Loading clients...</p>
        </div>
      ) : error ? (
        <div style={styles.errorState}>
          <AlertCircle size={32} color="#ef4444" />
          <p>{error}</p>
          <button onClick={loadClients} style={styles.retryButton}>
            Retry
          </button>
        </div>
      ) : filteredClients.length === 0 ? (
        <div style={styles.emptyState}>
          <Users size={48} color="#555" />
          <h3 style={styles.emptyTitle}>
            {clients.length === 0 ? 'No Clients Yet' : 'No Results Found'}
          </h3>
          <p style={styles.emptyText}>
            {clients.length === 0 
              ? 'Invite your first client to get started'
              : 'Try adjusting your search or filters'
            }
          </p>
          {clients.length === 0 && (
            <button 
              onClick={() => setShowInviteModal(true)}
              style={styles.emptyButton}
            >
              <UserPlus size={18} />
              Invite Your First Client
            </button>
          )}
        </div>
      ) : (
        <div style={styles.clientList}>
          {filteredClients.map((client) => (
            <ClientCard
              key={client._id}
              client={client}
              onShare={() => {
                setSelectedClient(client);
                setShowShareModal(true);
              }}
              onView={() => {
                // Navigate to client detail view
              }}
            />
          ))}
        </div>
      )}

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <InviteModal
            onClose={() => setShowInviteModal(false)}
            onInvite={loadClients}
            invitesRemaining={invitesRemaining}
          />
        )}
      </AnimatePresence>

      {/* Share Document Modal */}
      <AnimatePresence>
        {showShareModal && selectedClient && (
          <ShareDocumentModal
            client={selectedClient}
            onClose={() => {
              setShowShareModal(false);
              setSelectedClient(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ClientCard({ client, onShare, onView }) {
  const statusColors = {
    invited: { bg: 'rgba(251, 188, 4, 0.15)', color: '#fbbc04' },
    active: { bg: 'rgba(66, 133, 244, 0.15)', color: '#4285f4' },
    in_progress: { bg: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' },
    completed: { bg: 'rgba(34, 197, 94, 0.15)', color: '#22c55e' }
  };

  const status = statusColors[client.status] || statusColors.invited;
  const initials = client.name 
    ? client.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={styles.clientCard}
    >
      <div style={styles.clientAvatar}>
        {initials}
      </div>
      <div style={styles.clientInfo}>
        <h4 style={styles.clientName}>{client.name || 'Unnamed Client'}</h4>
        <p style={styles.clientEmail}>{client.email}</p>
        <div style={styles.clientMeta}>
          <span style={{ ...styles.statusBadge, background: status.bg, color: status.color }}>
            {client.status?.replace('_', ' ') || 'Invited'}
          </span>
          {client.lastActivity && (
            <span style={styles.lastActivity}>
              <Clock size={12} />
              {new Date(client.lastActivity).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
      <div style={styles.clientProgress}>
        <div style={styles.progressLabel}>
          Progress: {client.planProgress || 0}%
        </div>
        <div style={styles.progressBar}>
          <div 
            style={{ 
              ...styles.progressFill, 
              width: `${client.planProgress || 0}%` 
            }} 
          />
        </div>
      </div>
      <div style={styles.clientActions}>
        <button onClick={onShare} style={styles.actionButton} title="Share Document">
          <Share2 size={16} />
        </button>
        <button onClick={onView} style={styles.actionButton} title="View Details">
          <Eye size={16} />
        </button>
      </div>
    </motion.div>
  );
}

function InviteModal({ onClose, onInvite, invitesRemaining }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setSending(true);
    setError(null);

    try {
      const response = await fetch(`${API.URL}/api/advisors/me/clients/invite`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify({ email, name, message })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send invitation');
      }

      setSuccess(true);
      setTimeout(() => {
        onInvite();
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={styles.modalOverlay}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>
            <UserPlus size={20} />
            Invite Client
          </h3>
          <button onClick={onClose} style={styles.modalClose}>
            <X size={20} />
          </button>
        </div>

        {success ? (
          <div style={styles.successState}>
            <CheckCircle size={48} color="#22c55e" />
            <h4 style={styles.successTitle}>Invitation Sent!</h4>
            <p style={styles.successText}>
              Your client will receive an email invitation to join HEIR.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={styles.modalBody}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Client Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Client Name (Optional)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Personal Message (Optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a personal note to your invitation..."
                  style={styles.textarea}
                  rows={3}
                />
              </div>

              {error && (
                <div style={styles.errorBanner}>
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div style={styles.inviteInfo}>
                <span>Invites remaining: </span>
                <strong style={{ color: GOLD }}>{invitesRemaining}</strong>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button type="button" onClick={onClose} style={styles.cancelButton}>
                Cancel
              </button>
              <button 
                type="submit" 
                style={styles.submitButton}
                disabled={sending || !email}
              >
                {sending ? (
                  <Loader2 size={16} style={styles.spinner} />
                ) : (
                  <Send size={16} />
                )}
                {sending ? 'Sending...' : 'Send Invitation'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}

function ShareDocumentModal({ client, onClose }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const loadDocuments = async () => {
    try {
      const response = await fetch(`${API.URL}/api/legal-documents`, {
        credentials: 'include',
        headers: getHeaders()
      });
      
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleDocument = (docId) => {
    setSelectedDocs(prev => 
      prev.includes(docId) 
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const handleShare = async () => {
    if (selectedDocs.length === 0) return;

    setSharing(true);
    try {
      await fetch(`${API.URL}/api/advisors/me/clients/${client._id}/share`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify({ documentIds: selectedDocs })
      });
      onClose();
    } catch (err) {
      console.error('Failed to share documents:', err);
    } finally {
      setSharing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={styles.modalOverlay}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>
            <Share2 size={20} />
            Share Documents with {client.name || client.email}
          </h3>
          <button onClick={onClose} style={styles.modalClose}>
            <X size={20} />
          </button>
        </div>

        <div style={styles.modalBody}>
          {loading ? (
            <div style={styles.loadingState}>
              <Loader2 size={24} style={styles.spinner} />
              <p>Loading documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <div style={styles.emptyDocs}>
              <FileText size={32} color="#666" />
              <p>No documents available to share</p>
            </div>
          ) : (
            <div style={styles.documentList}>
              {documents.map((doc) => (
                <button
                  key={doc._id}
                  onClick={() => toggleDocument(doc._id)}
                  style={{
                    ...styles.documentItem,
                    ...(selectedDocs.includes(doc._id) && styles.documentItemSelected)
                  }}
                >
                  <FileText size={18} />
                  <div style={styles.documentInfo}>
                    <span style={styles.documentName}>{doc.title}</span>
                    <span style={styles.documentType}>{doc.type}</span>
                  </div>
                  {selectedDocs.includes(doc._id) && (
                    <CheckCircle size={18} color={GOLD} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={styles.modalFooter}>
          <button onClick={onClose} style={styles.cancelButton}>
            Cancel
          </button>
          <button 
            onClick={handleShare}
            style={styles.submitButton}
            disabled={sharing || selectedDocs.length === 0}
          >
            {sharing ? (
              <Loader2 size={16} style={styles.spinner} />
            ) : (
              <Share2 size={16} />
            )}
            Share {selectedDocs.length > 0 ? `(${selectedDocs.length})` : ''}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

const styles = {
  container: {
    padding: '0',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '24px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    margin: 0,
    fontSize: '1.25rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  subtitle: {
    margin: 0,
    fontSize: '0.9rem',
    color: '#888',
  },
  inviteButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    borderRadius: '12px',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    border: 'none',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  searchSection: {
    display: 'flex',
    gap: '12px',
    marginBottom: '20px',
  },
  searchInput: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
  },
  searchField: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
  },
  filterDropdown: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: '#888',
  },
  filterSelect: {
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    cursor: 'pointer',
  },
  clientList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  clientCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
  },
  clientAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1rem',
    fontWeight: 600,
    color: '#000',
    flexShrink: 0,
  },
  clientInfo: {
    flex: 1,
    minWidth: 0,
  },
  clientName: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  clientEmail: {
    margin: '2px 0 8px',
    fontSize: '0.85rem',
    color: '#888',
  },
  clientMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  statusBadge: {
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 500,
    textTransform: 'capitalize',
  },
  lastActivity: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.8rem',
    color: '#888',
  },
  clientProgress: {
    width: '120px',
    flexShrink: 0,
  },
  progressLabel: {
    fontSize: '0.75rem',
    color: '#888',
    marginBottom: '6px',
  },
  progressBar: {
    height: '6px',
    background: 'var(--color-surface)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: `linear-gradient(90deg, ${GOLD}, #b8942d)`,
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  clientActions: {
    display: 'flex',
    gap: '8px',
  },
  actionButton: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: '#888',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    color: '#888',
  },
  errorState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    color: '#ef4444',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
  },
  emptyTitle: {
    margin: '16px 0 8px',
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  emptyText: {
    margin: '0 0 20px',
    fontSize: '0.9rem',
    color: '#888',
  },
  emptyButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    borderRadius: '12px',
    background: `rgba(207, 181, 59, 0.12)`,
    border: `1px solid rgba(207, 181, 59, 0.25)`,
    color: GOLD,
    fontSize: '0.9rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
  retryButton: {
    marginTop: '12px',
    padding: '10px 20px',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    cursor: 'pointer',
  },
  // Locked state
  lockedContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '400px',
  },
  lockedContent: {
    textAlign: 'center',
    maxWidth: '400px',
    padding: '40px',
  },
  lockedIcon: {
    marginBottom: '20px',
  },
  lockedTitle: {
    margin: '0 0 12px',
    fontSize: '1.5rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  lockedText: {
    margin: '0 0 24px',
    fontSize: '0.95rem',
    color: '#888',
    lineHeight: 1.6,
  },
  lockedFeatures: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '24px',
  },
  lockedFeature: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    justifyContent: 'center',
    fontSize: '0.9rem',
    color: '#aaa',
  },
  upgradeButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 28px',
    borderRadius: '12px',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    border: 'none',
    color: '#000',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  // Modal styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 1000,
  },
  modal: {
    width: '100%',
    maxWidth: '480px',
    background: '#1a1a2e',
    borderRadius: '20px',
    border: '1px solid var(--color-border)',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid var(--color-border)',
  },
  modalTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  modalClose: {
    background: 'transparent',
    border: 'none',
    color: '#888',
    cursor: 'pointer',
    padding: '4px',
  },
  modalBody: {
    padding: '24px',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    padding: '20px 24px',
    borderTop: '1px solid var(--color-border)',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#aaa',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    resize: 'vertical',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '10px',
    color: '#ef4444',
    fontSize: '0.9rem',
    marginBottom: '16px',
  },
  inviteInfo: {
    fontSize: '0.85rem',
    color: '#888',
    textAlign: 'center',
  },
  cancelButton: {
    padding: '12px 20px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  submitButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: `linear-gradient(135deg, ${GOLD} 0%, #b8942d 100%)`,
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  successState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  successTitle: {
    margin: '16px 0 8px',
    fontSize: '1.2rem',
    fontWeight: 600,
    color: 'var(--color-text)',
  },
  successText: {
    margin: 0,
    fontSize: '0.95rem',
    color: '#888',
  },
  // Document sharing
  documentList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '300px',
    overflowY: 'auto',
  },
  documentItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%',
    color: 'var(--color-text)',
  },
  documentItemSelected: {
    background: `rgba(207, 181, 59, 0.1)`,
    borderColor: `rgba(207, 181, 59, 0.3)`,
  },
  documentInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  documentName: {
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  documentType: {
    fontSize: '0.8rem',
    color: '#888',
    textTransform: 'capitalize',
  },
  emptyDocs: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 20px',
    color: '#888',
  },
};

export { ClientCRM };
