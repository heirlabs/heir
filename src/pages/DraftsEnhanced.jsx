import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FolderOpen, FileText, Calendar, ArrowRight, Trash2, Edit3, Shield, Clock, User, 
  ChevronRight, Check, CheckSquare, Square, Download, Upload, FolderPlus,
  MoreHorizontal, Move, Archive, AlertCircle, X
} from 'lucide-react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { VaultService } from '../services/vault';
import { CsrfService } from '../services/csrf';
import useErrorHandler from '../hooks/useErrorHandler';
import Toast from '../components/common/Toast';
import BackToDashboard from '../components/common/BackToDashboard';
import FolderTree from '../components/folders/FolderTree';
import BulkDeleteModal from '../components/folders/BulkDeleteModal';
import ImportExportModal from '../components/folders/ImportExportModal';
import TrashBin from '../components/folders/TrashBin';
import { API } from '../config';

// DraftCard component with checkbox
const DraftCard = ({ 
  draft, 
  isSelected, 
  onSelect, 
  onOpen, 
  onDelete,
  isSelectionMode,
  isDragging
}) => {
  const [showMenu, setShowMenu] = useState(false);
  
  const handleCardClick = (e) => {
    if (isSelectionMode) {
      e.preventDefault();
      onSelect(draft.id);
    } else {
      onOpen(draft);
    }
  };
  
  const handleCheckboxClick = (e) => {
    e.stopPropagation();
    onSelect(draft.id);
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
      return 'var(--color-warning)';
    }
    if (draft.metadata?.currentStep > 0) {
      return 'var(--color-success)';
    }
    return 'var(--color-chart-blue)';
  };
  
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: `2px solid ${isSelected ? 'var(--color-accent)' : 'var(--color-border)'}`,
        borderRadius: '16px',
        padding: '1.5rem',
        cursor: isSelectionMode ? 'pointer' : 'default',
        transition: 'all 0.3s ease',
        position: 'relative',
        opacity: isDragging ? 0.5 : 1,
        transform: isSelected ? 'scale(0.98)' : 'scale(1)'
      }}
      onClick={handleCardClick}
      onMouseEnter={(e) => {
        if (!isSelectionMode) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.borderColor = 'var(--color-accent)';
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelectionMode && !isSelected) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.borderColor = 'var(--color-border)';
        }
      }}
    >
      {/* Selection Checkbox */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          display: isSelectionMode || isSelected ? 'block' : 'none'
        }}
      >
        <button
          onClick={handleCheckboxClick}
          style={{
            background: isSelected ? 'var(--color-accent)' : 'var(--color-surface)',
            border: `2px solid ${isSelected ? 'var(--color-accent)' : 'var(--color-border)'}`,
            borderRadius: '6px',
            width: '24px',
            height: '24px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 0
          }}
        >
          {isSelected && <Check size={16} color="white" />}
        </button>
      </div>
      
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
      
      {/* Draft Content */}
      <div style={{ 
        paddingLeft: isSelectionMode || isSelected ? '36px' : '0',
        paddingTop: '2rem'
      }}>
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
        
        {/* Actions (when not in selection mode) */}
        {!isSelectionMode && (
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
                onOpen(draft);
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
                onDelete(draft);
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Selection Toolbar
const SelectionToolbar = ({ 
  selectedCount, 
  onDeleteSelected, 
  onMoveSelected,
  onDeselectAll,
  onSelectAll,
  totalCount
}) => {
  if (selectedCount === 0) return null;
  
  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '12px 20px',
      boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
      display: 'flex',
      alignItems: 'center',
      gap: '20px',
      zIndex: 100
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: 'var(--color-text)',
        fontWeight: '500'
      }}>
        <CheckSquare size={20} color="var(--color-accent)" />
        {selectedCount} selected
      </div>
      
      <div style={{
        width: '1px',
        height: '24px',
        background: 'var(--color-border)'
      }} />
      
      <button
        onClick={onMoveSelected}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          background: 'transparent',
          border: 'none',
          color: 'var(--color-text)',
          cursor: 'pointer',
          borderRadius: '6px',
          fontSize: '14px'
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
      >
        <Move size={16} />
        Move
      </button>
      
      <button
        onClick={onDeleteSelected}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          background: 'transparent',
          border: 'none',
          color: 'var(--color-error)',
          cursor: 'pointer',
          borderRadius: '6px',
          fontSize: '14px'
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-error-bg)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
      >
        <Trash2 size={16} />
        Delete
      </button>
      
      <div style={{
        width: '1px',
        height: '24px',
        background: 'var(--color-border)'
      }} />
      
      {selectedCount < totalCount && (
        <button
          onClick={onSelectAll}
          style={{
            padding: '6px 12px',
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-subtle)',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          Select all ({totalCount})
        </button>
      )}
      
      <button
        onClick={onDeselectAll}
        style={{
          padding: '4px',
          background: 'transparent',
          border: 'none',
          color: 'var(--color-text-subtle)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        <X size={18} />
      </button>
    </div>
  );
};

// Main Enhanced Drafts Component
export default function DraftsEnhanced({ onBackToDashboard }) {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState([]);
  const [folders, setFolders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [selectedDraftIds, setSelectedDraftIds] = useState(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [showImportExport, setShowImportExport] = useState(false);
  const [draggedDraftCount, setDraggedDraftCount] = useState(0);
  const { notification, handleError, hideNotification } = useErrorHandler();
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    setIsLoading(true);
    try {
      // Check if user is logged in
      const user = VaultService.user;
      if (!user) {
        navigate('/');
        return;
      }
      
      // Load drafts and folders in parallel
      const [draftList, folderResponse] = await Promise.all([
        VaultService.getDraftContracts(),
        fetch(`${API.URL}/api/folders`, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        }).then(res => res.json())
      ]);
      
      setDrafts(draftList || []);
      setFolders(folderResponse.folders || []);
      
    } catch (error) {
      await handleError(error, { 
        context: { action: 'loadData' },
        silent: false 
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSelectDraft = useCallback((draftId) => {
    setSelectedDraftIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(draftId)) {
        newSet.delete(draftId);
      } else {
        newSet.add(draftId);
      }
      
      // Exit selection mode if no items selected
      if (newSet.size === 0) {
        setIsSelectionMode(false);
      } else {
        setIsSelectionMode(true);
      }
      
      return newSet;
    });
  }, []);
  
  const handleSelectAll = useCallback(() => {
    const filteredDrafts = getFilteredDrafts();
    setSelectedDraftIds(new Set(filteredDrafts.map(d => d.id)));
    setIsSelectionMode(true);
  }, [currentFolderId, drafts]);
  
  const handleDeselectAll = useCallback(() => {
    setSelectedDraftIds(new Set());
    setIsSelectionMode(false);
  }, []);
  
  const handleBulkDelete = async () => {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/estates/bulk-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({
          draftIds: Array.from(selectedDraftIds),
          permanent: false // Move to trash
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete drafts');
      }
      
      const result = await response.json();
      
      // Remove deleted drafts from local state
      setDrafts(prev => prev.filter(d => !selectedDraftIds.has(d.id)));
      setSelectedDraftIds(new Set());
      setIsSelectionMode(false);
      setShowDeleteConfirm(false);
      
      // Show success message
      // You can add a toast notification here
      
    } catch (error) {
      await handleError(error, {
        context: { action: 'bulkDelete' },
        silent: false
      });
    }
  };
  
  const handleBulkMove = async (targetFolderId) => {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/estates/bulk-move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({
          draftIds: Array.from(selectedDraftIds),
          targetFolderId
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to move drafts');
      }
      
      // Update drafts with new folder
      setDrafts(prev => prev.map(draft => {
        if (selectedDraftIds.has(draft.id)) {
          return { ...draft, folderId: targetFolderId };
        }
        return draft;
      }));
      
      setSelectedDraftIds(new Set());
      setIsSelectionMode(false);
      
    } catch (error) {
      await handleError(error, {
        context: { action: 'bulkMove' },
        silent: false
      });
    }
  };
  
  const handleOpenDraft = (draft) => {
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
  
  const handleDeleteDraft = async (draft) => {
    // Use single delete for individual drafts
    try {
      await VaultService.deleteDraft(draft.id);
      setDrafts(prev => prev.filter(d => d.id !== draft.id));
    } catch (error) {
      await handleError(error, {
        context: { action: 'deleteDraft' },
        silent: false
      });
    }
  };
  
  const handleCreateFolder = async (folderData) => {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/folders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify(folderData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to create folder');
      }
      
      const { folder } = await response.json();
      setFolders(prev => [...prev, folder]);
      
    } catch (error) {
      await handleError(error, {
        context: { action: 'createFolder' },
        silent: false
      });
    }
  };
  
  const getFilteredDrafts = useCallback(() => {
    if (!currentFolderId) {
      return drafts; // Show all drafts
    }
    return drafts.filter(draft => draft.folderId === currentFolderId);
  }, [drafts, currentFolderId]);
  
  const filteredDrafts = getFilteredDrafts();
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + A to select all
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !e.shiftKey) {
        e.preventDefault();
        handleSelectAll();
      }
      
      // Escape to deselect all
      if (e.key === 'Escape' && selectedDraftIds.size > 0) {
        handleDeselectAll();
      }
      
      // Delete key to delete selected
      if (e.key === 'Delete' && selectedDraftIds.size > 0) {
        setShowDeleteConfirm(true);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDraftIds, handleSelectAll, handleDeselectAll]);
  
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
    <DndProvider backend={HTML5Backend}>
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
        display: 'flex'
      }}>
        {notification && (
          <Toast
            message={notification.message}
            type={notification.type}
            onClose={hideNotification}
          />
        )}
        
        {/* Folder Tree Sidebar */}
        <FolderTree
          folders={folders}
          currentFolderId={currentFolderId}
          onSelectFolder={setCurrentFolderId}
          onCreateFolder={handleCreateFolder}
          onDeleteFolder={async (folderId) => {
            // Implement folder deletion
          }}
          onRenameFolder={async (folderId, newName) => {
            // Implement folder renaming
          }}
          onShareFolder={async (folderId, shareData) => {
            // Implement folder sharing
          }}
          onMoveFolder={handleBulkMove}
          draggingDrafts={draggedDraftCount}
        />
        
        {/* Main Content Area */}
        <div style={{ flex: 1, padding: '2rem' }}>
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
                {currentFolderId ? folders.find(f => f.id === currentFolderId)?.name : 'All Drafts'}
              </h1>
              <p style={{
                color: 'var(--color-text-subtle)',
                marginTop: '0.5rem',
                fontSize: '1.1rem'
              }}>
                {filteredDrafts.length} draft{filteredDrafts.length !== 1 ? 's' : ''} in this folder
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowTrash(true)}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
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
                <Archive size={18} />
                Trash
              </button>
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
          </div>
          
          {/* Selection Controls */}
          {filteredDrafts.length > 0 && (
            <div style={{
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}>
              <button
                onClick={() => {
                  if (isSelectionMode) {
                    handleDeselectAll();
                  } else {
                    setIsSelectionMode(true);
                  }
                }}
                style={{
                  padding: '8px 16px',
                  background: isSelectionMode ? 'var(--color-accent-bg)' : 'transparent',
                  border: `1px solid ${isSelectionMode ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  borderRadius: '8px',
                  color: isSelectionMode ? 'var(--color-accent)' : 'var(--color-text)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {isSelectionMode ? <CheckSquare size={16} /> : <Square size={16} />}
                {isSelectionMode ? 'Exit Selection' : 'Select Items'}
              </button>
              
              {isSelectionMode && (
                <span style={{
                  fontSize: '14px',
                  color: 'var(--color-text-subtle)'
                }}>
                  Click drafts to select or use Ctrl/Cmd+A to select all
                </span>
              )}
            </div>
          )}
          
          {/* Drafts Grid */}
          {filteredDrafts.length === 0 ? (
            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-surface-strong)',
              borderRadius: '16px',
              padding: '4rem 2rem',
              textAlign: 'center'
            }}>
              <FolderOpen size={64} color="var(--color-text-subtle)" style={{ marginBottom: '1.5rem' }} />
              <h2 style={{ color: 'var(--color-text)', marginBottom: '1rem' }}>
                {currentFolderId ? 'This folder is empty' : 'No drafts yet'}
              </h2>
              <p style={{ color: 'var(--color-text-subtle)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto' }}>
                {currentFolderId 
                  ? 'Move drafts here or create new ones in this folder.'
                  : 'Start creating your estate plan and we\'ll automatically save your progress as you work.'}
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
              {filteredDrafts.map(draft => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  isSelected={selectedDraftIds.has(draft.id)}
                  onSelect={handleSelectDraft}
                  onOpen={handleOpenDraft}
                  onDelete={handleDeleteDraft}
                  isSelectionMode={isSelectionMode}
                  isDragging={false}
                />
              ))}
            </div>
          )}
        </div>
        
        {/* Selection Toolbar */}
        <SelectionToolbar
          selectedCount={selectedDraftIds.size}
          totalCount={filteredDrafts.length}
          onDeleteSelected={() => setShowDeleteConfirm(true)}
          onMoveSelected={() => {
            // Show folder selection modal
          }}
          onDeselectAll={handleDeselectAll}
          onSelectAll={handleSelectAll}
        />
        
        {/* Bulk Delete Confirmation Modal */}
        {showDeleteConfirm && selectedDraftIds.size > 0 && (
          <BulkDeleteModal
            count={selectedDraftIds.size}
            onConfirm={handleBulkDelete}
            onClose={() => setShowDeleteConfirm(false)}
          />
        )}
        
        {/* Trash Bin Modal */}
        {showTrash && (
          <TrashBin
            onClose={() => setShowTrash(false)}
            onRestore={loadData}
          />
        )}
        
        {/* Import/Export Modal */}
        {showImportExport && (
          <ImportExportModal
            folders={folders}
            drafts={drafts}
            onClose={() => setShowImportExport(false)}
            onImport={loadData}
          />
        )}
      </div>
    </DndProvider>
  );
}