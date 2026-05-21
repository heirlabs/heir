import React, { useState, useCallback, useEffect } from 'react';
import { 
  ChevronRight, ChevronDown, Folder, FolderOpen, FolderPlus, 
  MoreVertical, Edit2, Trash2, Share2, Download, Upload,
  Archive, Briefcase, User, Users
} from 'lucide-react';
import { useDrop } from 'react-dnd';
import CreateFolderModal from './CreateFolderModal';
import RenameFolderModal from './RenameFolderModal';
import ShareFolderModal from './ShareFolderModal';

// Get icon for folder
const getFolderIcon = (folder, isOpen) => {
  if (folder.icon) {
    return <span style={{ fontSize: '18px' }}>{folder.icon}</span>;
  }
  
  // System folder icons
  if (folder.name === 'Personal') return <User size={18} />;
  if (folder.name === 'Business') return <Briefcase size={18} />;
  if (folder.name === 'Archive') return <Archive size={18} />;
  if (folder.name === 'Shared with Me') return <Users size={18} />;
  
  return isOpen ? <FolderOpen size={18} /> : <Folder size={18} />;
};

// Recursive folder node component
const FolderNode = ({ 
  folder, 
  level = 0, 
  currentFolderId, 
  onSelectFolder, 
  onDeleteFolder,
  onRenameFolder,
  onShareFolder,
  onMoveFolder,
  expandedFolders,
  toggleExpanded,
  draggingDrafts
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const isExpanded = expandedFolders.has(folder.id);
  const isSelected = currentFolderId === folder.id;
  const hasChildren = folder.children && folder.children.length > 0;
  
  // Setup drag and drop
  const [{ isOver, canDrop }, drop] = useDrop({
    accept: ['draft', 'folder'],
    canDrop: (item) => {
      // Can't drop folder into itself or its descendants
      if (item.type === 'folder' && (item.id === folder.id || item.descendantIds?.includes(folder.id))) {
        return false;
      }
      // Can't drop into same folder
      if (item.type === 'draft' && item.folderId === folder.id) {
        return false;
      }
      return true;
    },
    drop: (item) => {
      if (item.type === 'draft') {
        onMoveFolder(item.draftIds || [item.id], folder.id);
      } else if (item.type === 'folder') {
        onMoveFolder([item.id], folder.id, 'folder');
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop()
    })
  });
  
  const handleContextMenu = (e) => {
    e.preventDefault();
    if (!folder.system) {
      setMenuPosition({ x: e.clientX, y: e.clientY });
      setShowMenu(true);
    }
  };
  
  const handleMenuAction = (action) => {
    setShowMenu(false);
    switch (action) {
      case 'rename':
        onRenameFolder(folder);
        break;
      case 'delete':
        onDeleteFolder(folder.id);
        break;
      case 'share':
        onShareFolder(folder);
        break;
    }
  };
  
  const dropHighlight = isOver && canDrop ? {
    backgroundColor: 'var(--color-accent-bg)',
    borderColor: 'var(--color-accent)',
    borderWidth: '2px'
  } : {};
  
  return (
    <div ref={drop}>
      <div
        className="folder-node"
        style={{
          paddingLeft: `${level * 20 + 8}px`,
          backgroundColor: isSelected ? 'var(--color-accent-bg)' : 'transparent',
          borderRadius: '8px',
          margin: '2px 0',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          height: '36px',
          transition: 'all 0.2s ease',
          ...dropHighlight
        }}
        onClick={() => onSelectFolder(folder.id)}
        onContextMenu={handleContextMenu}
      >
        {hasChildren && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              toggleExpanded(folder.id);
            }}
            style={{
              padding: '4px',
              marginRight: '4px',
              cursor: 'pointer'
            }}
          >
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </div>
        )}
        
        {!hasChildren && <div style={{ width: '24px' }} />}
        
        <div style={{ 
          color: folder.color || 'var(--color-text)',
          marginRight: '8px',
          display: 'flex',
          alignItems: 'center'
        }}>
          {getFolderIcon(folder, isExpanded)}
        </div>
        
        <span style={{
          flex: 1,
          fontSize: '14px',
          fontWeight: isSelected ? '600' : '400',
          color: isSelected ? 'var(--color-accent)' : 'var(--color-text)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {folder.name}
          {folder.draftCount > 0 && (
            <span style={{
              marginLeft: '8px',
              fontSize: '12px',
              color: 'var(--color-text-subtle)',
              fontWeight: '400'
            }}>
              ({folder.draftCount})
            </span>
          )}
        </span>
        
        {draggingDrafts > 0 && isOver && canDrop && (
          <span style={{
            padding: '2px 6px',
            backgroundColor: 'var(--color-accent)',
            color: 'white',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: '600'
          }}>
            +{draggingDrafts}
          </span>
        )}
        
        {!folder.system && (
          <div
            className="folder-menu-trigger"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            style={{
              padding: '4px',
              opacity: showMenu ? 1 : 0,
              transition: 'opacity 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
            onMouseLeave={(e) => !showMenu && (e.currentTarget.style.opacity = 0)}
          >
            <MoreVertical size={16} />
          </div>
        )}
      </div>
      
      {showMenu && (
        <>
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 998
            }}
            onClick={() => setShowMenu(false)}
          />
          <div
            className="folder-context-menu"
            style={{
              position: 'fixed',
              top: `${menuPosition.y}px`,
              left: `${menuPosition.x}px`,
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '4px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              zIndex: 999,
              minWidth: '150px'
            }}
          >
            <div
              className="menu-item"
              onClick={() => handleMenuAction('rename')}
              style={{
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Edit2 size={14} />
              <span style={{ fontSize: '14px' }}>Rename</span>
            </div>
            <div
              className="menu-item"
              onClick={() => handleMenuAction('share')}
              style={{
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Share2 size={14} />
              <span style={{ fontSize: '14px' }}>Share</span>
            </div>
            <div
              className="menu-item"
              onClick={() => handleMenuAction('delete')}
              style={{
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                borderRadius: '4px',
                color: 'var(--color-error)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-error-bg)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Trash2 size={14} />
              <span style={{ fontSize: '14px' }}>Delete</span>
            </div>
          </div>
        </>
      )}
      
      {isExpanded && hasChildren && (
        <div>
          {folder.children.map(child => (
            <FolderNode
              key={child.id}
              folder={child}
              level={level + 1}
              currentFolderId={currentFolderId}
              onSelectFolder={onSelectFolder}
              onDeleteFolder={onDeleteFolder}
              onRenameFolder={onRenameFolder}
              onShareFolder={onShareFolder}
              onMoveFolder={onMoveFolder}
              expandedFolders={expandedFolders}
              toggleExpanded={toggleExpanded}
              draggingDrafts={draggingDrafts}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const FolderTree = ({ 
  folders, 
  currentFolderId, 
  onSelectFolder,
  onCreateFolder,
  onDeleteFolder,
  onRenameFolder,
  onShareFolder,
  onMoveFolder,
  draggingDrafts = 0
}) => {
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  
  // Build tree structure from flat folder list
  const buildTree = useCallback(() => {
    const tree = [];
    const folderMap = new Map();
    
    // First pass: create map
    folders.forEach(folder => {
      folderMap.set(folder.id, { ...folder, children: [] });
    });
    
    // Second pass: build tree
    folderMap.forEach(folder => {
      if (folder.parentId) {
        const parent = folderMap.get(folder.parentId);
        if (parent) {
          parent.children.push(folder);
        }
      } else {
        tree.push(folder);
      }
    });
    
    // Sort children alphabetically
    const sortChildren = (node) => {
      if (node.children) {
        node.children.sort((a, b) => {
          // System folders first
          if (a.system && !b.system) return -1;
          if (!a.system && b.system) return 1;
          return a.name.localeCompare(b.name);
        });
        node.children.forEach(sortChildren);
      }
    };
    
    tree.forEach(sortChildren);
    
    return tree;
  }, [folders]);
  
  const folderTree = buildTree();
  
  const toggleExpanded = (folderId) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };
  
  const handleRenameFolder = (folder) => {
    setSelectedFolder(folder);
    setShowRenameModal(true);
  };
  
  const handleShareFolder = (folder) => {
    setSelectedFolder(folder);
    setShowShareModal(true);
  };
  
  // Auto-expand path to current folder
  useEffect(() => {
    if (currentFolderId) {
      const expandPath = (folderId) => {
        const folder = folders.find(f => f.id === folderId);
        if (folder && folder.parentId) {
          setExpandedFolders(prev => new Set([...prev, folder.parentId]));
          expandPath(folder.parentId);
        }
      };
      expandPath(currentFolderId);
    }
  }, [currentFolderId, folders]);
  
  return (
    <div style={{
      width: '280px',
      height: '100%',
      backgroundColor: 'var(--color-surface)',
      borderRight: '1px solid var(--color-border)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '600',
          margin: 0,
          color: 'var(--color-text)'
        }}>
          Folders
        </h3>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-accent)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            borderRadius: '4px'
          }}
          title="Create new folder"
        >
          <FolderPlus size={20} />
        </button>
      </div>
      
      {/* All Drafts */}
      <div
        onClick={() => onSelectFolder(null)}
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          backgroundColor: currentFolderId === null ? 'var(--color-accent-bg)' : 'transparent',
          borderBottom: '1px solid var(--color-border)'
        }}
      >
        <Folder size={18} color="var(--color-accent)" />
        <span style={{
          fontSize: '14px',
          fontWeight: currentFolderId === null ? '600' : '400',
          color: currentFolderId === null ? 'var(--color-accent)' : 'var(--color-text)'
        }}>
          All Drafts
        </span>
      </div>
      
      {/* Folder tree */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '8px'
      }}>
        {folderTree.map(folder => (
          <FolderNode
            key={folder.id}
            folder={folder}
            currentFolderId={currentFolderId}
            onSelectFolder={onSelectFolder}
            onDeleteFolder={onDeleteFolder}
            onRenameFolder={handleRenameFolder}
            onShareFolder={handleShareFolder}
            onMoveFolder={onMoveFolder}
            expandedFolders={expandedFolders}
            toggleExpanded={toggleExpanded}
            draggingDrafts={draggingDrafts}
          />
        ))}
      </div>
      
      {/* Import/Export */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid var(--color-border)',
        display: 'flex',
        gap: '8px'
      }}>
        <button
          style={{
            flex: 1,
            padding: '8px',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            color: 'var(--color-text)',
            fontSize: '13px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px'
          }}
          title="Import .heir file"
        >
          <Upload size={14} />
          Import
        </button>
        <button
          style={{
            flex: 1,
            padding: '8px',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            color: 'var(--color-text)',
            fontSize: '13px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px'
          }}
          title="Export to .heir file"
        >
          <Download size={14} />
          Export
        </button>
      </div>
      
      {/* Modals */}
      {showCreateModal && (
        <CreateFolderModal
          parentFolder={folders.find(f => f.id === currentFolderId)}
          onClose={() => setShowCreateModal(false)}
          onCreate={(folderData) => {
            onCreateFolder({ ...folderData, parentId: currentFolderId });
            setShowCreateModal(false);
          }}
        />
      )}
      
      {showRenameModal && selectedFolder && (
        <RenameFolderModal
          folder={selectedFolder}
          onClose={() => {
            setShowRenameModal(false);
            setSelectedFolder(null);
          }}
          onRename={(newName) => {
            onRenameFolder(selectedFolder.id, newName);
            setShowRenameModal(false);
            setSelectedFolder(null);
          }}
        />
      )}
      
      {showShareModal && selectedFolder && (
        <ShareFolderModal
          folder={selectedFolder}
          onClose={() => {
            setShowShareModal(false);
            setSelectedFolder(null);
          }}
          onShare={(shareData) => {
            onShareFolder(selectedFolder.id, shareData);
            setShowShareModal(false);
            setSelectedFolder(null);
          }}
        />
      )}
    </div>
  );
};

export default FolderTree;