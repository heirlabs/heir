import React, { useState, useEffect } from 'react';
import { 
  Folder, FolderPlus, MoreVertical, Edit2, Trash2, 
  ChevronRight, ChevronDown, Plus, FileText, Box, X
} from 'lucide-react';

/**
 * FolderManager - Organizes estates into folders on the Dashboard
 */
function FolderManager({ 
  estates = [], 
  deployedContracts = [],
  folders = [],
  onFoldersChange,
  onEstateClick,
  onContractClick,
  onNewEstate
}) {
  const [localFolders, setLocalFolders] = useState(folders);
  const [expandedFolders, setExpandedFolders] = useState({});
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolder, setEditingFolder] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);

  // Initialize folders from localStorage or props
  useEffect(() => {
    const savedFolders = localStorage.getItem('heir_estate_folders');
    if (savedFolders) {
      try {
        const parsed = JSON.parse(savedFolders);
        setLocalFolders(parsed);
        // Expand all folders by default
        const expanded = {};
        parsed.forEach(f => { expanded[f.id] = true; });
        setExpandedFolders(expanded);
      } catch (e) {
        console.error('Failed to parse folders:', e);
      }
    }
  }, []);

  // Combine estates and contracts with folder assignments
  const allItems = [
    ...estates.map(e => ({ 
      ...e, 
      itemType: 'draft',
      id: e.id || e._id,
      name: e.name || 'Unnamed Draft'
    })),
    ...deployedContracts.map(c => ({ 
      ...c, 
      itemType: 'deployed',
      id: c._id || c.contractAddress,
      name: c.name || `Contract ${c.contractAddress?.slice(0, 8)}...`
    }))
  ];

  // Get items in a specific folder
  const getItemsInFolder = (folderId) => {
    return allItems.filter(item => item.folderId === folderId);
  };

  // Get items not in any folder
  const getUnfiledItems = () => {
    const folderIds = localFolders.map(f => f.id);
    return allItems.filter(item => !item.folderId || !folderIds.includes(item.folderId));
  };

  const saveFolders = (newFolders) => {
    setLocalFolders(newFolders);
    localStorage.setItem('heir_estate_folders', JSON.stringify(newFolders));
    onFoldersChange?.(newFolders);
  };

  const createFolder = () => {
    if (!newFolderName.trim()) return;
    
    const newFolder = {
      id: `folder_${Date.now()}`,
      name: newFolderName.trim(),
      color: getRandomColor(),
      createdAt: new Date().toISOString()
    };

    const updated = [...localFolders, newFolder];
    saveFolders(updated);
    setExpandedFolders(prev => ({ ...prev, [newFolder.id]: true }));
    setNewFolderName('');
    setShowNewFolderModal(false);
  };

  const renameFolder = (folderId, newName) => {
    const updated = localFolders.map(f => 
      f.id === folderId ? { ...f, name: newName } : f
    );
    saveFolders(updated);
    setEditingFolder(null);
  };

  const deleteFolder = (folderId) => {
    if (!window.confirm('Delete this folder? Items inside will be moved to "Unfiled".')) return;
    const updated = localFolders.filter(f => f.id !== folderId);
    saveFolders(updated);
  };

  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const moveItemToFolder = (itemId, folderId) => {
    // This would need backend integration to persist
    // For now, we store in localStorage
    const assignments = JSON.parse(localStorage.getItem('heir_folder_assignments') || '{}');
    assignments[itemId] = folderId;
    localStorage.setItem('heir_folder_assignments', JSON.stringify(assignments));
    // Force re-render
    setLocalFolders([...localFolders]);
  };

  const getRandomColor = () => {
    const colors = ['#cfb53b', '#4caf50', '#2196f3', '#9c27b0', '#ff9800', '#e91e63'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const EstateItem = ({ item, inFolder = false }) => {
    const isDeployed = item.itemType === 'deployed';
    
    return (
      <div
        onClick={() => isDeployed ? onContractClick?.(item) : onEstateClick?.(item)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: inFolder ? '0.6rem 0.75rem' : '0.85rem 1rem',
          marginLeft: inFolder ? '1.5rem' : 0,
          background: isDeployed ? 'rgba(76, 175, 80, 0.05)' : 'var(--color-surface)',
          border: `1px solid ${isDeployed ? 'rgba(76, 175, 80, 0.2)' : 'var(--color-surface)'}`,
          borderRadius: '10px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          marginBottom: '0.5rem'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateX(4px)';
          e.currentTarget.style.borderColor = isDeployed ? 'rgba(76, 175, 80, 0.4)' : 'rgba(207, 181, 59, 0.3)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateX(0)';
          e.currentTarget.style.borderColor = isDeployed ? 'rgba(76, 175, 80, 0.2)' : 'var(--color-surface)';
        }}
      >
        <div style={{
          background: isDeployed ? 'rgba(76, 175, 80, 0.15)' : 'rgba(207, 181, 59, 0.1)',
          padding: '0.4rem',
          borderRadius: '6px'
        }}>
          {isDeployed ? <Box size={16} color="#4caf50" /> : <FileText size={16} color="#cfb53b" />}
        </div>
        
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ 
            margin: 0, 
            fontWeight: '500', 
            fontSize: '0.95rem',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {item.name}
          </p>
          <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.5 }}>
            {isDeployed ? item.network || 'Deployed' : 'Draft'}
          </p>
        </div>

        <span style={{
          fontSize: '0.7rem',
          padding: '0.2rem 0.5rem',
          borderRadius: '10px',
          background: isDeployed ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 152, 0, 0.2)',
          color: isDeployed ? '#4caf50' : '#ff9800'
        }}>
          {isDeployed ? 'LIVE' : 'DRAFT'}
        </span>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '1.5rem' 
      }}>
        <h3 style={{ 
          fontSize: '1.5rem', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem',
          margin: 0
        }}>
          <Folder color="#cfb53b" /> My Estates
        </h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setShowNewFolderModal(true)}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem'
            }}
          >
            <FolderPlus size={16} /> New Folder
          </button>
          <button
            onClick={onNewEstate}
            style={{
              background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
              border: 'none',
              color: 'black',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: '600',
              fontSize: '0.85rem'
            }}
          >
            <Plus size={16} /> New Estate
          </button>
        </div>
      </div>

      {/* Folders */}
      {localFolders.map(folder => (
        <div key={folder.id} style={{ marginBottom: '1rem' }}>
          {/* Folder Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              background: 'var(--color-surface)',
              borderRadius: '10px',
              cursor: 'pointer',
              border: '1px solid var(--color-border)'
            }}
          >
            <button
              onClick={() => toggleFolder(folder.id)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--color-text)',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {expandedFolders[folder.id] 
                ? <ChevronDown size={18} color="var(--color-text-muted)" />
                : <ChevronRight size={18} color="var(--color-text-muted)" />
              }
            </button>
            
            <Folder size={18} color={folder.color || '#cfb53b'} fill={folder.color || '#cfb53b'} fillOpacity={0.2} />
            
            {editingFolder === folder.id ? (
              <input
                type="text"
                defaultValue={folder.name}
                autoFocus
                onBlur={(e) => renameFolder(folder.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') renameFolder(folder.id, e.target.value);
                  if (e.key === 'Escape') setEditingFolder(null);
                }}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '4px',
                  padding: '0.25rem 0.5rem',
                  color: 'var(--color-text)',
                  fontSize: '0.95rem',
                  flex: 1
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span 
                style={{ flex: 1, fontWeight: '500', cursor: 'pointer' }}
                onClick={() => toggleFolder(folder.id)}
              >
                {folder.name}
              </span>
            )}
            
            <span style={{ 
              fontSize: '0.8rem', 
              opacity: 0.5,
              marginRight: '0.5rem'
            }}>
              {getItemsInFolder(folder.id).length} items
            </span>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setContextMenu(contextMenu === folder.id ? null : folder.id);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '0.25rem',
                cursor: 'pointer',
                color: 'var(--color-text-muted)',
                borderRadius: '4px'
              }}
            >
              <MoreVertical size={16} />
            </button>

            {/* Context Menu */}
            {contextMenu === folder.id && (
              <div
                style={{
                  position: 'absolute',
                  right: '1rem',
                  marginTop: '2.5rem',
                  background: '#2a2a3e',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  padding: '0.5rem',
                  zIndex: 100,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setEditingFolder(folder.id);
                    setContextMenu(null);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%',
                    padding: '0.5rem 0.75rem',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    fontSize: '0.9rem'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-border)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <Edit2 size={14} /> Rename
                </button>
                <button
                  onClick={() => {
                    deleteFolder(folder.id);
                    setContextMenu(null);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%',
                    padding: '0.5rem 0.75rem',
                    background: 'transparent',
                    border: 'none',
                    color: '#ff6b6b',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    fontSize: '0.9rem'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 107, 107, 0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
          </div>

          {/* Folder Contents */}
          {expandedFolders[folder.id] && (
            <div style={{ marginTop: '0.5rem' }}>
              {getItemsInFolder(folder.id).length === 0 ? (
                <p style={{ 
                  marginLeft: '2.5rem', 
                  opacity: 0.4, 
                  fontSize: '0.85rem',
                  fontStyle: 'italic'
                }}>
                  No estates in this folder
                </p>
              ) : (
                getItemsInFolder(folder.id).map(item => (
                  <EstateItem key={item.id} item={item} inFolder />
                ))
              )}
            </div>
          )}
        </div>
      ))}

      {/* Unfiled Items */}
      {getUnfiledItems().length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h4 style={{ 
            fontSize: '1rem', 
            opacity: 0.6, 
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <FileText size={16} /> Unfiled Estates ({getUnfiledItems().length})
          </h4>
          {getUnfiledItems().map(item => (
            <EstateItem key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {allItems.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '3rem',
          background: 'var(--color-surface)',
          borderRadius: '16px',
          border: '1px dashed var(--color-border)'
        }}>
          <Folder size={48} color="var(--color-text-subtle)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ marginBottom: '0.5rem' }}>No Estates Yet</h3>
          <p style={{ opacity: 0.6, marginBottom: '1.5rem' }}>
            Create your first estate plan to get started with inheritance planning.
          </p>
          <button
            onClick={onNewEstate}
            style={{
              background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
              border: 'none',
              color: 'black',
              padding: '0.75rem 1.5rem',
              borderRadius: '25px',
              cursor: 'pointer',
              fontWeight: 'bold',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Plus size={18} /> Create Estate
          </button>
        </div>
      )}

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}
        onClick={() => setShowNewFolderModal(false)}
        >
          <div
            style={{
              background: '#1a1a2e',
              borderRadius: '16px',
              padding: '2rem',
              width: '90%',
              maxWidth: '400px',
              border: '1px solid var(--color-border)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FolderPlus color="#cfb53b" /> New Folder
              </h3>
              <button
                onClick={() => setShowNewFolderModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') createFolder();
                if (e.key === 'Escape') setShowNewFolderModal(false);
              }}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text)',
                fontSize: '1rem',
                marginBottom: '1.5rem'
              }}
            />

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowNewFolderModal(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                  padding: '0.5rem 1rem',
                  borderRadius: '20px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={createFolder}
                disabled={!newFolderName.trim()}
                style={{
                  background: newFolderName.trim() 
                    ? 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)'
                    : 'var(--color-surface)',
                  border: 'none',
                  color: newFolderName.trim() ? 'black' : 'var(--color-text-subtle)',
                  padding: '0.5rem 1rem',
                  borderRadius: '20px',
                  cursor: newFolderName.trim() ? 'pointer' : 'not-allowed',
                  fontWeight: '600'
                }}
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Click outside to close context menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 99
          }}
          onClick={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}

export default FolderManager;

