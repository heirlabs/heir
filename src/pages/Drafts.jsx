import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, FileText, Calendar, ArrowRight, Trash2, Edit3, Shield, Clock, User, ChevronRight } from 'lucide-react';
import { VaultService } from '../services/vault';
import useErrorHandler from '../hooks/useErrorHandler';
import Toast from '../components/common/Toast';
import BackToDashboard from '../components/common/BackToDashboard';

export default function Drafts({ onBackToDashboard }) {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [draftToDelete, setDraftToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notification, handleError, hideNotification } = useErrorHandler();

  useEffect(() => {
    checkAuthAndLoadDrafts();
  }, []);

  const checkAuthAndLoadDrafts = async () => {
    setIsLoading(true);
    try {
      // Check if user is logged in
      const user = VaultService.user;
      if (!user) {
        navigate('/');
        return;
      }

      // Load drafts - this works with just user authentication
      await loadDrafts();
    } catch (error) {
      await handleError(error, { 
        context: { action: 'checkAuthAndLoadDrafts' },
        silent: false 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadDrafts = async () => {
    try {
      // Get all draft contracts - works with user session
      const draftList = await VaultService.getDraftContracts();
      setDrafts(draftList || []);
    } catch (error) {
      await handleError(error, { 
        context: { action: 'loadDrafts' },
        silent: false 
      });
    }
  };

  const handleOpenDraft = (draft) => {
    // Navigate to builder with the draft data
    if (draft.type === 'founder') {
      navigate('/founder/builder', {
        state: { 
          loadedData: draft,
          isDraft: true 
        }
      });
    } else {
      navigate('/builder', {
        state: { 
          loadedData: draft,
          isDraft: true 
        }
      });
    }
  };

  const handleDeleteDraft = async (draftId) => {
    if (!draftId) {
      console.error('No draftId provided to handleDeleteDraft');
      return;
    }
    
    setIsDeleting(true);
    try {
      const result = await VaultService.deleteDraft(draftId);
      
      // Remove from local state
      setDrafts(prevDrafts => prevDrafts.filter(d => d.id !== draftId));
      setShowDeleteConfirm(false);
      setDraftToDelete(null);
    } catch (error) {
      console.error('Delete draft error:', error);
      await handleError(error, { 
        context: { action: 'deleteDraft', draftId },
        silent: false 
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown date';
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDraftTypeLabel = (type) => {
    switch (type) {
      case 'founder':
        return 'Founder Estate';
      case 'contract':
      default:
        return 'Estate Plan';
    }
  };

  const getDraftStatusColor = (draft) => {
    if (draft.metadata?.autoSaved) {
      return 'var(--color-warning)'; // Orange for auto-saved
    }
    if (draft.metadata?.currentStep > 0) {
      return 'var(--color-success)'; // Green for in-progress
    }
    return 'var(--color-chart-blue)'; // Blue for new
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--color-text)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Shield size={48} color="var(--color-accent)" style={{ marginBottom: '1rem' }} />
          <p>Loading your drafts...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
      padding: '2rem'
    }}>
      {notification && (
        <Toast
          message={notification.message}
          type={notification.type}
          onClose={hideNotification}
        />
      )}

      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '3rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <BackToDashboard 
              onBackToDashboard={onBackToDashboard} 
              fallbackNavigate={navigate}
              section="drafts"
            />
            <h1 style={{
              fontSize: '2.5rem',
              fontFamily: "'Playfair Display', Georgia, serif",
              margin: 0,
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <FolderOpen size={36} color="var(--color-accent)" />
              My Drafts
            </h1>
            <p style={{
              color: 'var(--color-text-subtle)',
              marginTop: '0.5rem',
              fontSize: '1.1rem'
            }}>
              Continue working on your saved estate plans
            </p>
          </div>
          <button
            onClick={() => navigate('/estate/new', { state: { returnTo: '/dashboard?section=drafts' } })}
            style={{
              background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
              border: 'none',
              color: 'var(--color-text)',
              padding: '0.8rem 1.5rem',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            Create New Plan <ArrowRight size={18} />
          </button>
        </div>

        {/* Drafts Grid */}
        {drafts.length === 0 ? (
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-surface-strong)',
            borderRadius: '16px',
            padding: '4rem 2rem',
            textAlign: 'center'
          }}>
            <FolderOpen size={64} color="var(--color-text-subtle)" style={{ marginBottom: '1.5rem' }} />
            <h2 style={{ color: 'var(--color-text)', marginBottom: '1rem' }}>No drafts yet</h2>
            <p style={{ color: 'var(--color-text-subtle)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto' }}>
              Start creating your estate plan and we'll automatically save your progress as you work.
            </p>
            <button
              onClick={() => navigate('/estate/new', { state: { returnTo: '/dashboard?section=drafts' } })}
              style={{
                background: 'var(--color-accent)',
                color: 'var(--color-text)',
                border: 'none',
                padding: '0.8rem 1.5rem',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                marginTop: '2rem'
              }}
            >
              Create Your First Plan
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
            gap: '1.5rem'
          }}>
            {drafts.map(draft => (
              <div
                key={draft.id}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.borderColor = 'var(--color-accent)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = 'var(--color-surface-strong)';
                }}
                onClick={() => handleOpenDraft(draft)}
              >
                {/* Draft Type Badge */}
                <div style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: getDraftStatusColor(draft) + '20',
                  color: getDraftStatusColor(draft),
                  padding: '0.3rem 0.8rem',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  border: `1px solid ${getDraftStatusColor(draft)}40`
                }}>
                  {getDraftTypeLabel(draft.type)}
                </div>

                {/* Draft Title */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                  <FileText size={24} color="var(--color-accent)" />
                  <div style={{ flex: 1 }}>
                    <h3 style={{
                      fontSize: '1.2rem',
                      margin: '0 0 0.5rem 0',
                      color: 'var(--color-text)'
                    }}>
                      {draft.name || 'Untitled Draft'}
                    </h3>
                    {draft.description && (
                      <p style={{
                        fontSize: '0.9rem',
                        color: 'var(--color-text-subtle)',
                        margin: 0
                      }}>
                        {draft.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Draft Metadata */}
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  marginTop: '1.5rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--color-border)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--color-text-subtle)' }}>
                    <Calendar size={14} />
                    Last saved: {formatDate(draft.metadata?.timestamp)}
                  </div>
                  {draft.metadata?.currentStep !== undefined && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--color-text-subtle)' }}>
                      <Clock size={14} />
                      Step {draft.metadata.currentStep + 1} of 7
                    </div>
                  )}
                  {draft.metadata?.autoSaved && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.85rem',
                      color: 'var(--color-warning)'
                    }}>
                      <Shield size={14} />
                      Auto-saved
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '1.5rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--color-border)'
                }}>
                  <button
                    style={{
                      background: 'var(--color-chart-blue-bg)',
                      border: '1px solid var(--color-chart-blue-border)',
                      color: 'var(--color-chart-blue)',
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenDraft(draft);
                    }}
                  >
                    <Edit3 size={14} /> Continue Editing
                  </button>
                  <button
                    style={{
                      background: 'var(--color-error-bg)',
                      border: 'none',
                      color: 'var(--color-error)',
                      padding: '0.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDraftToDelete(draft);
                      setShowDeleteConfirm(true);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && draftToDelete && (
        <div 
          onClick={(e) => {
            // Close modal if clicking on backdrop
            if (e.target === e.currentTarget && !isDeleting) {
              setShowDeleteConfirm(false);
              setDraftToDelete(null);
            }
          }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}>
          <div style={{
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '2rem',
            maxWidth: '400px',
            width: '90%'
          }}>
            <h3 style={{ color: 'var(--color-text)', marginBottom: '1rem' }}>Delete Draft?</h3>
            <p style={{ color: 'var(--color-text-subtle)', marginBottom: '2rem' }}>
              Are you sure you want to delete "{draftToDelete.name || 'Untitled Draft'}"? 
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowDeleteConfirm(false);
                  setDraftToDelete(null);
                }}
                disabled={isDeleting}
                type="button"
                style={{
                  flex: 1,
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border-strong)',
                  color: 'var(--color-text)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontWeight: '500',
                  opacity: isDeleting ? 0.6 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (draftToDelete?.id) {
                    await handleDeleteDraft(draftToDelete.id);
                  }
                }}
                disabled={isDeleting}
                type="button"
                style={{
                  flex: 1,
                  background: isDeleting ? 'var(--color-surface)' : 'var(--color-error)',
                  border: 'none',
                  color: 'var(--color-text)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontWeight: '500',
                  opacity: isDeleting ? 0.6 : 1
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}