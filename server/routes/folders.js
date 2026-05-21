import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import auth from '../middleware/auth.js';
import { encrypt, decrypt } from '../utils/encryption.js';

const router = express.Router();

// In-memory storage for development (replace with database in production)
const folders = new Map();
const folderPermissions = new Map();
const trash = new Map();

// Default folders created for each user
const DEFAULT_FOLDERS = [
  { name: 'Personal', icon: '👤', color: '#4F46E5' },
  { name: 'Business', icon: '💼', color: '#059669' },
  { name: 'Archive', icon: '📦', color: '#6B7280' },
  { name: 'Shared with Me', icon: '👥', color: '#7C3AED', system: true }
];

// Initialize default folders for a user
const initializeUserFolders = (userId) => {
  const userFolders = [];
  
  DEFAULT_FOLDERS.forEach(folder => {
    const folderId = uuidv4();
    const folderData = {
      id: folderId,
      name: folder.name,
      icon: folder.icon,
      color: folder.color,
      parentId: null,
      userId: userId,
      system: folder.system || false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      draftCount: 0,
      sharedWith: []
    };
    
    folders.set(folderId, folderData);
    userFolders.push(folderData);
  });
  
  return userFolders;
};

// Get all folders for a user (including shared)
router.get('/folders', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's own folders
    const userFolders = Array.from(folders.values()).filter(
      folder => folder.userId === userId || folder.sharedWith.includes(userId)
    );
    
    // Initialize default folders if user has none
    if (userFolders.length === 0) {
      const newFolders = initializeUserFolders(userId);
      return res.json({ folders: newFolders });
    }
    
    // Build folder tree structure
    const folderTree = buildFolderTree(userFolders);
    
    res.json({ 
      folders: userFolders,
      tree: folderTree,
      trash: Array.from(trash.values()).filter(item => item.userId === userId)
    });
  } catch (error) {
    console.error('Error fetching folders:', error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

// Create a new folder
router.post('/folders', auth, async (req, res) => {
  try {
    const { name, parentId, icon, color } = req.body;
    const userId = req.user.id;
    
    // Validate parent folder exists and user has access
    if (parentId) {
      const parentFolder = folders.get(parentId);
      if (!parentFolder) {
        return res.status(404).json({ error: 'Parent folder not found' });
      }
      if (parentFolder.userId !== userId && !parentFolder.sharedWith.includes(userId)) {
        return res.status(403).json({ error: 'No access to parent folder' });
      }
    }
    
    // Check for duplicate names in same parent
    const duplicateName = Array.from(folders.values()).find(
      folder => folder.name === name && 
                folder.parentId === parentId && 
                (folder.userId === userId || folder.sharedWith.includes(userId))
    );
    
    if (duplicateName) {
      return res.status(400).json({ error: 'A folder with this name already exists in this location' });
    }
    
    const folderId = uuidv4();
    const folderData = {
      id: folderId,
      name,
      parentId: parentId || null,
      icon: icon || '📁',
      color: color || '#6B7280',
      userId,
      system: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      draftCount: 0,
      sharedWith: [],
      path: await buildFolderPath(parentId, name)
    };
    
    folders.set(folderId, folderData);
    
    res.status(201).json({ folder: folderData });
  } catch (error) {
    console.error('Error creating folder:', error);
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

// Rename a folder
router.put('/folders/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, color } = req.body;
    const userId = req.user.id;
    
    const folder = folders.get(id);
    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }
    
    // Check permissions
    if (folder.userId !== userId && !folder.sharedWith.find(s => s.userId === userId && s.permission === 'edit')) {
      return res.status(403).json({ error: 'No permission to edit this folder' });
    }
    
    // Don't allow renaming system folders
    if (folder.system) {
      return res.status(400).json({ error: 'Cannot rename system folders' });
    }
    
    // Update folder
    folder.name = name || folder.name;
    folder.icon = icon || folder.icon;
    folder.color = color || folder.color;
    folder.updatedAt = new Date().toISOString();
    folder.path = await buildFolderPath(folder.parentId, folder.name);
    
    folders.set(id, folder);
    
    res.json({ folder });
  } catch (error) {
    console.error('Error updating folder:', error);
    res.status(500).json({ error: 'Failed to update folder' });
  }
});

// Delete a folder (move to trash)
router.delete('/folders/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { permanent = false } = req.query;
    const userId = req.user.id;
    
    const folder = folders.get(id);
    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }
    
    // Check permissions
    if (folder.userId !== userId) {
      return res.status(403).json({ error: 'No permission to delete this folder' });
    }
    
    // Don't allow deleting system folders
    if (folder.system) {
      return res.status(400).json({ error: 'Cannot delete system folders' });
    }
    
    // Check if folder has children
    const children = Array.from(folders.values()).filter(f => f.parentId === id);
    if (children.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete folder with subfolders. Please delete or move subfolders first.' 
      });
    }
    
    if (permanent) {
      // Permanent delete
      folders.delete(id);
    } else {
      // Move to trash
      folder.deletedAt = new Date().toISOString();
      folder.inTrash = true;
      trash.set(id, folder);
      folders.delete(id);
    }
    
    res.json({ success: true, message: permanent ? 'Folder permanently deleted' : 'Folder moved to trash' });
  } catch (error) {
    console.error('Error deleting folder:', error);
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

// Share a folder with other users
router.post('/folders/:id/share', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { userIds, permission = 'view' } = req.body; // permission: 'view' | 'edit'
    const userId = req.user.id;
    
    const folder = folders.get(id);
    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }
    
    // Only owner can share
    if (folder.userId !== userId) {
      return res.status(403).json({ error: 'Only the folder owner can share it' });
    }
    
    // Add shared users
    userIds.forEach(shareUserId => {
      if (!folder.sharedWith.find(s => s.userId === shareUserId)) {
        folder.sharedWith.push({
          userId: shareUserId,
          permission,
          sharedAt: new Date().toISOString()
        });
      }
    });
    
    folder.updatedAt = new Date().toISOString();
    folders.set(id, folder);
    
    res.json({ folder });
  } catch (error) {
    console.error('Error sharing folder:', error);
    res.status(500).json({ error: 'Failed to share folder' });
  }
});

// Move folders (drag and drop)
router.post('/folders/:id/move', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { newParentId } = req.body;
    const userId = req.user.id;
    
    const folder = folders.get(id);
    if (!folder) {
      return res.status(404).json({ error: 'Folder not found' });
    }
    
    // Check permissions
    if (folder.userId !== userId && !folder.sharedWith.find(s => s.userId === userId && s.permission === 'edit')) {
      return res.status(403).json({ error: 'No permission to move this folder' });
    }
    
    // Validate new parent
    if (newParentId) {
      const newParent = folders.get(newParentId);
      if (!newParent) {
        return res.status(404).json({ error: 'New parent folder not found' });
      }
      
      // Prevent moving folder into itself or its descendants
      if (isDescendantOf(newParentId, id)) {
        return res.status(400).json({ error: 'Cannot move folder into itself or its subfolders' });
      }
    }
    
    folder.parentId = newParentId || null;
    folder.updatedAt = new Date().toISOString();
    folder.path = await buildFolderPath(folder.parentId, folder.name);
    
    folders.set(id, folder);
    
    res.json({ folder });
  } catch (error) {
    console.error('Error moving folder:', error);
    res.status(500).json({ error: 'Failed to move folder' });
  }
});

// Restore folder from trash
router.post('/folders/:id/restore', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const folder = trash.get(id);
    if (!folder) {
      return res.status(404).json({ error: 'Folder not found in trash' });
    }
    
    if (folder.userId !== userId) {
      return res.status(403).json({ error: 'No permission to restore this folder' });
    }
    
    // Restore folder
    delete folder.deletedAt;
    delete folder.inTrash;
    folder.updatedAt = new Date().toISOString();
    
    folders.set(id, folder);
    trash.delete(id);
    
    res.json({ folder });
  } catch (error) {
    console.error('Error restoring folder:', error);
    res.status(500).json({ error: 'Failed to restore folder' });
  }
});

// Empty trash (permanent delete)
router.delete('/folders/trash/empty', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's trash items
    const userTrash = Array.from(trash.values()).filter(item => item.userId === userId);
    
    // Delete each item permanently
    userTrash.forEach(item => {
      trash.delete(item.id);
    });
    
    res.json({ success: true, deletedCount: userTrash.length });
  } catch (error) {
    console.error('Error emptying trash:', error);
    res.status(500).json({ error: 'Failed to empty trash' });
  }
});

// Helper functions
function buildFolderTree(folders) {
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
  
  return tree;
}

async function buildFolderPath(parentId, name) {
  if (!parentId) return `/${name}`;
  
  const parent = folders.get(parentId);
  if (!parent) return `/${name}`;
  
  return `${parent.path}/${name}`;
}

function isDescendantOf(folderId, ancestorId) {
  const folder = folders.get(folderId);
  if (!folder) return false;
  if (folder.id === ancestorId) return true;
  if (!folder.parentId) return false;
  return isDescendantOf(folder.parentId, ancestorId);
}

export default router;
export { folders, trash, initializeUserFolders };