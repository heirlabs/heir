import express from 'express';
import path from 'path';
import fs from 'fs/promises';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';
import { logAudit } from '../middleware/auditLogger.js';
import { uploadMiddleware, saveFile, deleteFile } from '../utils/fileUpload.js';
import { generalLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
const logger = createLogger('FileUpload');

// Apply rate limiting to all file upload endpoints
router.use(generalLimiter);

/**
 * POST /api/files/upload/profile-photo
 * Upload professional profile photo
 */
router.post('/upload/profile-photo', verifyAuth, uploadMiddleware.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const fileInfo = await saveFile(req.file, req.user._id, 'images');
    
    // Log the upload
    await logAudit({
      entityType: 'file',
      entityId: fileInfo.filename,
      action: 'profile_photo_upload',
      metadata: { 
        originalName: fileInfo.originalName,
        size: fileInfo.size 
      },
      severity: 'low'
    }, req);

    res.json({
      success: true,
      file: {
        url: fileInfo.url,
        filename: fileInfo.filename,
        originalName: fileInfo.originalName,
        size: fileInfo.size
      }
    });
  } catch (error) {
    logger.error('Failed to upload profile photo', { error: error.message });
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

/**
 * POST /api/files/upload/license
 * Upload professional license document
 */
router.post('/upload/license', verifyAuth, uploadMiddleware.single('license'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const fileInfo = await saveFile(req.file, req.user._id, 'licenses');
    
    // Log the upload
    await logAudit({
      entityType: 'file',
      entityId: fileInfo.filename,
      action: 'license_upload',
      metadata: { 
        originalName: fileInfo.originalName,
        size: fileInfo.size 
      },
      severity: 'medium'
    }, req);

    res.json({
      success: true,
      file: {
        url: fileInfo.url,
        filename: fileInfo.filename,
        originalName: fileInfo.originalName,
        size: fileInfo.size
      }
    });
  } catch (error) {
    logger.error('Failed to upload license', { error: error.message });
    res.status(500).json({ error: 'Failed to upload license document' });
  }
});

/**
 * POST /api/files/upload/document
 * Upload general document (W-9, contracts, etc.)
 */
router.post('/upload/document', verifyAuth, uploadMiddleware.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { category = 'document' } = req.body;
    const fileInfo = await saveFile(req.file, req.user._id, category);
    
    // Log the upload
    await logAudit({
      entityType: 'file',
      entityId: fileInfo.filename,
      action: 'document_upload',
      metadata: { 
        originalName: fileInfo.originalName,
        size: fileInfo.size,
        category 
      },
      severity: 'low'
    }, req);

    res.json({
      success: true,
      file: {
        url: fileInfo.url,
        filename: fileInfo.filename,
        originalName: fileInfo.originalName,
        size: fileInfo.size,
        category
      }
    });
  } catch (error) {
    logger.error('Failed to upload document', { error: error.message });
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

/**
 * GET /api/files/:category/:filename
 * Serve uploaded files with proper security
 */
router.get('/:category/:filename', verifyAuth, async (req, res) => {
  try {
    const { category, filename } = req.params;
    
    // Validate category
    const allowedCategories = ['images', 'documents', 'licenses'];
    if (!allowedCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid file category' });
    }
    
    // Security: Only allow access to files uploaded by the authenticated user
    // Extract user ID from filename (format: userId_timestamp_random.ext)
    const fileUserId = filename.split('_')[0];
    if (fileUserId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const filePath = path.join(process.cwd(), `uploads/${category}`, filename);
    
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Get file stats for proper headers
    const stats = await fs.stat(filePath);
    const extension = path.extname(filename).toLowerCase();
    
    // Set appropriate content type
    const contentTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.txt': 'text/plain'
    };
    
    const contentType = contentTypes[extension] || 'application/octet-stream';
    
    // Set security headers
    res.set({
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    
    // For images, allow inline display; for documents, force download
    if (category === 'images') {
      res.set('Content-Disposition', 'inline');
    } else {
      res.set('Content-Disposition', `attachment; filename="${filename}"`);
    }
    
    // Stream the file
    const fileStream = await fs.readFile(filePath);
    res.send(fileStream);
    
  } catch (error) {
    logger.error('Failed to serve file', { error: error.message });
    res.status(500).json({ error: 'Failed to serve file' });
  }
});

/**
 * DELETE /api/files/:category/:filename
 * Delete uploaded file
 */
router.delete('/:category/:filename', verifyAuth, async (req, res) => {
  try {
    const { category, filename } = req.params;
    
    // Security: Only allow deletion of files uploaded by the authenticated user
    const fileUserId = filename.split('_')[0];
    if (fileUserId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const filePath = path.join(process.cwd(), `uploads/${category}`, filename);
    await deleteFile(filePath);
    
    // Log the deletion
    await logAudit({
      entityType: 'file',
      entityId: filename,
      action: 'file_delete',
      metadata: { category },
      severity: 'medium'
    }, req);
    
    res.json({ success: true, message: 'File deleted successfully' });
    
  } catch (error) {
    logger.error('Failed to delete file', { error: error.message });
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

/**
 * GET /api/files/user-files
 * Get list of files uploaded by the authenticated user
 */
router.get('/user-files', verifyAuth, async (req, res) => {
  try {
    const { category } = req.query;
    const userId = req.user._id.toString();
    const userFiles = [];
    
    const categories = category ? [category] : ['images', 'documents', 'licenses'];
    
    for (const cat of categories) {
      try {
        const uploadDir = path.join(process.cwd(), `uploads/${cat}`);
        const files = await fs.readdir(uploadDir);
        
        // Filter files belonging to this user
        const userFilesInCategory = files.filter(filename => 
          filename.startsWith(`${userId}_`)
        );
        
        for (const filename of userFilesInCategory) {
          const filePath = path.join(uploadDir, filename);
          const stats = await fs.stat(filePath);
          
          userFiles.push({
            filename,
            originalName: filename.split('_').slice(2).join('_').replace(/\.[^/.]+$/, ''),
            category: cat,
            size: stats.size,
            uploadedAt: stats.birthtime,
            url: `/api/files/${cat}/${filename}`
          });
        }
      } catch (error) {
        // Directory might not exist yet
        logger.debug(`Upload directory ${cat} not found:`, error.message);
      }
    }
    
    // Sort by upload date (newest first)
    userFiles.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    
    res.json({
      success: true,
      files: userFiles,
      total: userFiles.length
    });
    
  } catch (error) {
    logger.error('Failed to list user files', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve file list' });
  }
});

export default router;