import React, { useState, useEffect } from 'react';
import { X, Archive, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const TrashBin = ({ onClose, onRestore }) => {
  const [trashItems, setTrashItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [permanentDeleting, setPermanentDeleting] = useState(false);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  
  useEffect(() => {
    loadTrashItems();
  }, []);
  
  const loadTrashItems = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/folders`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Failed to load trash');
      }
      
      const data = await response.json();
      setTrashItems(data.trash || []);
    } catch (err) {
      setError(err.message || 'Failed to load trash items');
    } finally {
      setLoading(false);
    }
  };
  
  const handleRestore = async () => {
    if (selectedItems.size === 0) return;
    
    setRestoring(true);
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/estates/bulk-restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({
          itemIds: Array.from(selectedItems)
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to restore items');
      }
      
      const result = await response.json();
      
      // Remove restored items from trash
      setTrashItems(prev => prev.filter(item => !selectedItems.has(item.id)));
      setSelectedItems(new Set());
      
      // Notify parent to refresh main data
      if (onRestore) {
        await onRestore();
      }
      
    } catch (err) {
      setError(err.message || 'Failed to restore items');
    } finally {
      setRestoring(false);
    }
  };
  
  const handlePermanentDelete = async () => {
    if (selectedItems.size === 0) return;
    
    setPermanentDeleting(true);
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
          draftIds: Array.from(selectedItems),
          permanent: true
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to permanently delete items');
      }
      
      // Remove permanently deleted items from trash
      setTrashItems(prev => prev.filter(item => !selectedItems.has(item.id)));
      setSelectedItems(new Set());
      
    } catch (err) {
      setError(err.message || 'Failed to permanently delete items');
    } finally {
      setPermanentDeleting(false);
    }
  };
  
  const handleEmptyTrash = async () => {
    setPermanentDeleting(true);
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/folders/trash/empty`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Failed to empty trash');
      }
      
      setTrashItems([]);
      setSelectedItems(new Set());
      setShowEmptyConfirm(false);
      
    } catch (err) {
      setError(err.message || 'Failed to empty trash');
    } finally {
      setPermanentDeleting(false);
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
  
  const getDaysInTrash = (deletedAt) => {
    if (!deletedAt) return 0;
    const deleted = new Date(deletedAt);
    const now = new Date();
    const diffTime = Math.abs(now - deleted);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };
  
  const isExpiringSoon = (deletedAt) => {
    const days = getDaysInTrash(deletedAt);
    return days >= 25; // Warn when 5 days or less remain
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '16px',
        width: '800px',
        maxWidth: '90%',
        height: '600px',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Archive size={24} color="var(--color-text)" />
            <h2 style={{
              fontSize: '20px',
              fontWeight: '600',
              margin: 0,
              color: 'var(--color-text)'
            }}>
              Trash ({trashItems.length} items)
            </h2>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {trashItems.length > 0 && (
              <button
                onClick={() => setShowEmptyConfirm(true)}
                disabled={permanentDeleting}
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'var(--color-error-bg)',
                  color: 'var(--color-error)',
                  border: '1px solid var(--color-error)',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: permanentDeleting ? 'not-allowed' : 'pointer',
                  opacity: permanentDeleting ? 0.6 : 1
                }}
              >
                Empty Trash
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px',
                color: 'var(--color-text-subtle)'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>
        
        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
          {error && (
            <div style={{
              padding: '12px',
              backgroundColor: 'var(--color-error-bg)',
              border: '1px solid var(--color-error)',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              gap: '8px',
              alignItems: 'flex-start'
            }}>
              <AlertTriangle size={16} color="var(--color-error)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontSize: '14px', color: 'var(--color-error)' }}>{error}</span>
            </div>
          )}
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px' }}>
              <Archive size={48} color="var(--color-text-subtle)" style={{ marginBottom: '16px' }} />
              <p style={{ color: 'var(--color-text-subtle)' }}>Loading trash...</p>
            </div>
          ) : trashItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px' }}>
              <Archive size={64} color="var(--color-text-subtle)" style={{ marginBottom: '16px' }} />
              <h3 style={{ color: 'var(--color-text)', marginBottom: '8px' }}>Trash is empty</h3>
              <p style={{ color: 'var(--color-text-subtle)' }}>
                Deleted items will appear here and be automatically removed after 30 days.
              </p>
            </div>
          ) : (
            <>
              {/* Selection Controls */}
              {selectedItems.size > 0 && (
                <div style={{
                  padding: '12px 16px',
                  backgroundColor: 'var(--color-accent-bg)',
                  border: '1px solid var(--color-accent)',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: 'var(--color-accent)'
                  }}>
                    {selectedItems.size} item(s) selected
                  </span>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={handleRestore}
                      disabled={restoring}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: 'var(--color-success)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '500',
                        cursor: restoring ? 'not-allowed' : 'pointer',
                        opacity: restoring ? 0.6 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <RotateCcw size={14} />
                      {restoring ? 'Restoring...' : 'Restore'}
                    </button>
                    
                    <button
                      onClick={handlePermanentDelete}
                      disabled={permanentDeleting}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: 'var(--color-error)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '500',
                        cursor: permanentDeleting ? 'not-allowed' : 'pointer',
                        opacity: permanentDeleting ? 0.6 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Trash2 size={14} />
                      {permanentDeleting ? 'Deleting...' : 'Delete Forever'}
                    </button>
                  </div>
                </div>
              )}
              
              {/* Trash Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {trashItems.map(item => {
                  const isSelected = selectedItems.has(item.id);
                  const daysInTrash = getDaysInTrash(item.deletedAt);
                  const expiringSoon = isExpiringSoon(item.deletedAt);
                  
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedItems(prev => {
                          const newSet = new Set(prev);
                          if (newSet.has(item.id)) {
                            newSet.delete(item.id);
                          } else {
                            newSet.add(item.id);
                          }
                          return newSet;
                        });
                      }}
                      style={{
                        padding: '16px',
                        backgroundColor: isSelected ? 'var(--color-accent-bg)' : 'var(--color-bg)',
                        border: `1px solid ${isSelected ? 'var(--color-accent)' : 'var(--color-border)'}`,
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // Handled by parent click
                        style={{ width: '18px', height: '18px' }}
                      />
                      
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: '14px',
                          fontWeight: '500',
                          color: 'var(--color-text)',
                          marginBottom: '4px'
                        }}>
                          {item.name || 'Untitled'}
                          {expiringSoon && (
                            <span style={{
                              marginLeft: '8px',
                              padding: '2px 6px',
                              backgroundColor: 'var(--color-warning)',
                              color: 'white',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '600'
                            }}>
                              Expires in {30 - daysInTrash} days
                            </span>
                          )}
                        </div>
                        <div style={{
                          fontSize: '12px',
                          color: 'var(--color-text-subtle)'
                        }}>
                          Deleted {formatDate(item.deletedAt)} • {daysInTrash} days ago
                        </div>
                      </div>
                      
                      <div style={{
                        fontSize: '12px',
                        color: 'var(--color-text-subtle)',
                        textAlign: 'right'
                      }}>
                        {item.type === 'folder' ? 'Folder' : 'Draft'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* Empty Trash Confirmation */}
      {showEmptyConfirm && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '24px',
            width: '400px',
            maxWidth: '90%'
          }}>
            <div style={{
              textAlign: 'center',
              marginBottom: '20px'
            }}>
              <AlertTriangle size={48} color="var(--color-error)" style={{ marginBottom: '16px' }} />
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: 'var(--color-text)',
                marginBottom: '8px'
              }}>
                Empty Trash?
              </h3>
              <p style={{
                fontSize: '14px',
                color: 'var(--color-text-subtle)',
                lineHeight: '1.5'
              }}>
                This will permanently delete all {trashItems.length} item(s) in the trash. 
                This action cannot be undone.
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowEmptyConfirm(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEmptyTrash}
                disabled={permanentDeleting}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: 'var(--color-error)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: permanentDeleting ? 'not-allowed' : 'pointer',
                  opacity: permanentDeleting ? 0.6 : 1
                }}
              >
                {permanentDeleting ? 'Emptying...' : 'Empty Trash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrashBin;