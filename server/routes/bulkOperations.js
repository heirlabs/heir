import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import auth from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';

const router = express.Router();

// Storage references (shared with main app)
let estatesStorage;
let foldersStorage;
let trashStorage;

// Initialize storage references
const initializeStorage = (estates, folders, trash) => {
  estatesStorage = estates;
  foldersStorage = folders;
  trashStorage = trash;
};

// Bulk delete drafts
router.post('/estates/bulk-delete', auth, doubleCsrfProtection, async (req, res) => {
  try {
    const { draftIds, permanent = false } = req.body;
    const userId = req.user.id;
    
    if (!draftIds || !Array.isArray(draftIds) || draftIds.length === 0) {
      return res.status(400).json({ error: 'No drafts selected for deletion' });
    }
    
    // Limit bulk operations to prevent abuse
    if (draftIds.length > 500) {
      return res.status(400).json({ error: 'Cannot delete more than 500 drafts at once' });
    }
    
    const results = {
      succeeded: [],
      failed: [],
      movedToTrash: [],
      permanentlyDeleted: []
    };
    
    // Process each draft
    for (const draftId of draftIds) {
      try {
        const draft = estatesStorage.get(draftId);
        
        if (!draft) {
          results.failed.push({ id: draftId, error: 'Draft not found' });
          continue;
        }
        
        // Check ownership
        if (draft.userId !== userId) {
          results.failed.push({ id: draftId, error: 'No permission to delete this draft' });
          continue;
        }
        
        if (permanent) {
          // Permanent delete
          estatesStorage.delete(draftId);
          results.permanentlyDeleted.push(draftId);
        } else {
          // Move to trash
          draft.deletedAt = new Date().toISOString();
          draft.inTrash = true;
          trashStorage.set(draftId, { ...draft, type: 'draft' });
          estatesStorage.delete(draftId);
          results.movedToTrash.push(draftId);
        }
        
        results.succeeded.push(draftId);
        
        // Update folder draft count if applicable
        if (draft.folderId && foldersStorage) {
          const folder = foldersStorage.get(draft.folderId);
          if (folder) {
            folder.draftCount = Math.max(0, (folder.draftCount || 0) - 1);
            folder.updatedAt = new Date().toISOString();
            foldersStorage.set(draft.folderId, folder);
          }
        }
      } catch (error) {
        console.error(`Error deleting draft ${draftId}:`, error);
        results.failed.push({ id: draftId, error: error.message });
      }
    }
    
    res.json({
      success: results.succeeded.length > 0,
      results,
      message: `${results.succeeded.length} draft(s) deleted successfully`
    });
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Failed to perform bulk delete operation' });
  }
});

// Bulk move drafts to folder
router.post('/estates/bulk-move', auth, doubleCsrfProtection, async (req, res) => {
  try {
    const { draftIds, targetFolderId } = req.body;
    const userId = req.user.id;
    
    if (!draftIds || !Array.isArray(draftIds) || draftIds.length === 0) {
      return res.status(400).json({ error: 'No drafts selected for moving' });
    }
    
    // Validate target folder if specified
    if (targetFolderId) {
      const targetFolder = foldersStorage.get(targetFolderId);
      if (!targetFolder) {
        return res.status(404).json({ error: 'Target folder not found' });
      }
      
      // Check access to target folder
      if (targetFolder.userId !== userId && 
          !targetFolder.sharedWith.find(s => s.userId === userId && s.permission === 'edit')) {
        return res.status(403).json({ error: 'No permission to move drafts to this folder' });
      }
    }
    
    const results = {
      succeeded: [],
      failed: []
    };
    
    // Track folder draft counts
    const folderCountUpdates = new Map();
    
    for (const draftId of draftIds) {
      try {
        const draft = estatesStorage.get(draftId);
        
        if (!draft) {
          results.failed.push({ id: draftId, error: 'Draft not found' });
          continue;
        }
        
        // Check ownership
        if (draft.userId !== userId) {
          results.failed.push({ id: draftId, error: 'No permission to move this draft' });
          continue;
        }
        
        // Update old folder count
        if (draft.folderId) {
          const count = folderCountUpdates.get(draft.folderId) || 0;
          folderCountUpdates.set(draft.folderId, count - 1);
        }
        
        // Update new folder count
        if (targetFolderId) {
          const count = folderCountUpdates.get(targetFolderId) || 0;
          folderCountUpdates.set(targetFolderId, count + 1);
        }
        
        // Move draft
        draft.folderId = targetFolderId || null;
        draft.updatedAt = new Date().toISOString();
        estatesStorage.set(draftId, draft);
        
        results.succeeded.push(draftId);
      } catch (error) {
        console.error(`Error moving draft ${draftId}:`, error);
        results.failed.push({ id: draftId, error: error.message });
      }
    }
    
    // Apply folder count updates
    folderCountUpdates.forEach((countDelta, folderId) => {
      const folder = foldersStorage.get(folderId);
      if (folder) {
        folder.draftCount = Math.max(0, (folder.draftCount || 0) + countDelta);
        folder.updatedAt = new Date().toISOString();
        foldersStorage.set(folderId, folder);
      }
    });
    
    res.json({
      success: results.succeeded.length > 0,
      results,
      message: `${results.succeeded.length} draft(s) moved successfully`
    });
  } catch (error) {
    console.error('Bulk move error:', error);
    res.status(500).json({ error: 'Failed to perform bulk move operation' });
  }
});

// Bulk restore from trash
router.post('/estates/bulk-restore', auth, doubleCsrfProtection, async (req, res) => {
  try {
    const { itemIds } = req.body;
    const userId = req.user.id;
    
    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return res.status(400).json({ error: 'No items selected for restoration' });
    }
    
    const results = {
      succeeded: [],
      failed: []
    };
    
    for (const itemId of itemIds) {
      try {
        const item = trashStorage.get(itemId);
        
        if (!item) {
          results.failed.push({ id: itemId, error: 'Item not found in trash' });
          continue;
        }
        
        // Check ownership
        if (item.userId !== userId) {
          results.failed.push({ id: itemId, error: 'No permission to restore this item' });
          continue;
        }
        
        // Restore item
        delete item.deletedAt;
        delete item.inTrash;
        item.updatedAt = new Date().toISOString();
        
        if (item.type === 'draft') {
          delete item.type;
          estatesStorage.set(itemId, item);
          
          // Update folder count
          if (item.folderId) {
            const folder = foldersStorage.get(item.folderId);
            if (folder) {
              folder.draftCount = (folder.draftCount || 0) + 1;
              folder.updatedAt = new Date().toISOString();
              foldersStorage.set(item.folderId, folder);
            }
          }
        } else if (item.type === 'folder') {
          delete item.type;
          foldersStorage.set(itemId, item);
        }
        
        trashStorage.delete(itemId);
        results.succeeded.push(itemId);
      } catch (error) {
        console.error(`Error restoring item ${itemId}:`, error);
        results.failed.push({ id: itemId, error: error.message });
      }
    }
    
    res.json({
      success: results.succeeded.length > 0,
      results,
      message: `${results.succeeded.length} item(s) restored successfully`
    });
  } catch (error) {
    console.error('Bulk restore error:', error);
    res.status(500).json({ error: 'Failed to perform bulk restore operation' });
  }
});

// Export drafts and folders to .heir file
router.post('/export/heir', auth, async (req, res) => {
  try {
    const { folderIds, includeDrafts = true } = req.body;
    const userId = req.user.id;
    
    // Collect folders to export
    const foldersToExport = [];
    const folderIdsToExport = new Set();
    
    if (folderIds && folderIds.length > 0) {
      // Export specific folders
      for (const folderId of folderIds) {
        const folder = foldersStorage.get(folderId);
        if (folder && (folder.userId === userId || folder.sharedWith.includes(userId))) {
          foldersToExport.push(folder);
          folderIdsToExport.add(folderId);
          
          // Include all descendant folders
          collectDescendantFolders(folderId, foldersToExport, folderIdsToExport);
        }
      }
    } else {
      // Export all user's folders
      Array.from(foldersStorage.values()).forEach(folder => {
        if (folder.userId === userId) {
          foldersToExport.push(folder);
          folderIdsToExport.add(folder.id);
        }
      });
    }
    
    // Collect drafts if requested
    const draftsToExport = [];
    if (includeDrafts) {
      Array.from(estatesStorage.values()).forEach(draft => {
        if (draft.userId === userId) {
          // Include draft if it's in root or in one of the exported folders
          if (!draft.folderId || folderIdsToExport.has(draft.folderId)) {
            draftsToExport.push(draft);
          }
        }
      });
    }
    
    // Create .heir file content
    const heirData = {
      version: '1.0',
      exported: new Date().toISOString(),
      exportedBy: userId,
      folders: foldersToExport.map(sanitizeFolder),
      drafts: draftsToExport.map(sanitizeDraft),
      metadata: {
        totalFolders: foldersToExport.length,
        totalDrafts: draftsToExport.length,
        exportFormat: 'heir',
        appVersion: '1.1.0'
      }
    };
    
    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="heir-export-${Date.now()}.heir"`);
    
    res.json(heirData);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// Import .heir file
router.post('/import/heir', auth, doubleCsrfProtection, async (req, res) => {
  try {
    const { heirData, mergeStrategy = 'merge' } = req.body; // merge | replace
    const userId = req.user.id;
    
    // Validate .heir file format
    if (!heirData || !heirData.version || !heirData.folders || !heirData.drafts) {
      return res.status(400).json({ error: 'Invalid .heir file format' });
    }
    
    if (heirData.version !== '1.0') {
      return res.status(400).json({ error: `Unsupported .heir version: ${heirData.version}` });
    }
    
    const results = {
      foldersImported: 0,
      draftsImported: 0,
      errors: []
    };
    
    // Map old IDs to new IDs
    const idMapping = new Map();
    
    // Import folders (maintain hierarchy)
    const sortedFolders = sortFoldersByHierarchy(heirData.folders);
    
    for (const folder of sortedFolders) {
      try {
        const newFolderId = uuidv4();
        idMapping.set(folder.id, newFolderId);
        
        const newFolder = {
          ...folder,
          id: newFolderId,
          userId: userId,
          parentId: folder.parentId ? idMapping.get(folder.parentId) : null,
          sharedWith: [], // Reset sharing on import
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // Check for naming conflicts
        const existingFolder = Array.from(foldersStorage.values()).find(
          f => f.userId === userId && 
               f.name === newFolder.name && 
               f.parentId === newFolder.parentId
        );
        
        if (existingFolder) {
          if (mergeStrategy === 'merge') {
            // Use existing folder
            idMapping.set(folder.id, existingFolder.id);
          } else {
            // Rename imported folder
            newFolder.name = `${newFolder.name} (Imported)`;
            foldersStorage.set(newFolderId, newFolder);
            results.foldersImported++;
          }
        } else {
          foldersStorage.set(newFolderId, newFolder);
          results.foldersImported++;
        }
      } catch (error) {
        console.error('Error importing folder:', error);
        results.errors.push({ type: 'folder', name: folder.name, error: error.message });
      }
    }
    
    // Import drafts
    for (const draft of heirData.drafts) {
      try {
        const newDraftId = uuidv4();
        
        const newDraft = {
          ...draft,
          id: newDraftId,
          userId: userId,
          folderId: draft.folderId ? idMapping.get(draft.folderId) : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        estatesStorage.set(newDraftId, newDraft);
        results.draftsImported++;
        
        // Update folder draft count
        if (newDraft.folderId) {
          const folder = foldersStorage.get(newDraft.folderId);
          if (folder) {
            folder.draftCount = (folder.draftCount || 0) + 1;
            foldersStorage.set(newDraft.folderId, folder);
          }
        }
      } catch (error) {
        console.error('Error importing draft:', error);
        results.errors.push({ type: 'draft', name: draft.name, error: error.message });
      }
    }
    
    res.json({
      success: true,
      results,
      message: `Imported ${results.foldersImported} folders and ${results.draftsImported} drafts`
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Failed to import .heir file' });
  }
});

// Helper functions
function collectDescendantFolders(parentId, foldersToExport, folderIdsToExport) {
  Array.from(foldersStorage.values()).forEach(folder => {
    if (folder.parentId === parentId) {
      foldersToExport.push(folder);
      folderIdsToExport.add(folder.id);
      collectDescendantFolders(folder.id, foldersToExport, folderIdsToExport);
    }
  });
}

function sanitizeFolder(folder) {
  const { userId, sharedWith, ...sanitized } = folder;
  return sanitized;
}

function sanitizeDraft(draft) {
  const { userId, ...sanitized } = draft;
  return sanitized;
}

function sortFoldersByHierarchy(folders) {
  const sorted = [];
  const remaining = [...folders];
  const addedIds = new Set();
  
  // First add root folders
  for (let i = remaining.length - 1; i >= 0; i--) {
    if (!remaining[i].parentId) {
      sorted.push(remaining[i]);
      addedIds.add(remaining[i].id);
      remaining.splice(i, 1);
    }
  }
  
  // Then add children level by level
  while (remaining.length > 0) {
    const toAdd = [];
    
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (addedIds.has(remaining[i].parentId)) {
        toAdd.push(remaining[i]);
        addedIds.add(remaining[i].id);
        remaining.splice(i, 1);
      }
    }
    
    if (toAdd.length === 0) {
      // Orphaned folders - add them as root
      remaining.forEach(f => {
        f.parentId = null;
        sorted.push(f);
      });
      break;
    }
    
    sorted.push(...toAdd);
  }
  
  return sorted;
}

export default router;
export { initializeStorage };