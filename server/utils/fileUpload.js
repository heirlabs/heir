import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { createLogger } from './logger.js';

const logger = createLogger('FileUpload');

// Ensure upload directories exist
const uploadDirs = {
  documents: 'uploads/documents',
  images: 'uploads/images',
  licenses: 'uploads/licenses',
  temp: 'uploads/temp'
};

// Create directories if they don't exist
async function ensureUploadDirs() {
  for (const [key, dir] of Object.entries(uploadDirs)) {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (error) {
      logger.warn(`Failed to create upload directory ${dir}:`, error.message);
    }
  }
}

// Initialize directories
ensureUploadDirs();

// File validation configuration
const FILE_CONFIG = {
  image: {
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
    maxSize: 5 * 1024 * 1024 // 5MB
  },
  document: {
    extensions: ['.pdf', '.doc', '.docx', '.txt'],
    maxSize: 10 * 1024 * 1024 // 10MB
  },
  license: {
    extensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    maxSize: 5 * 1024 * 1024 // 5MB
  }
};

// Generate unique filename
const generateUniqueFilename = (originalName, userId) => {
  const extension = path.extname(originalName);
  const timestamp = Date.now();
  const random = crypto.randomBytes(8).toString('hex');
  return `${userId}_${timestamp}_${random}${extension}`;
};

// Validate file type and size
const validateFile = (file, category) => {
  const config = FILE_CONFIG[category];
  if (!config) throw new Error(`Invalid category: ${category}`);
  
  const extension = path.extname(file.originalname).toLowerCase();
  
  if (!config.extensions.includes(extension)) {
    throw new Error(`Invalid file type. Allowed: ${config.extensions.join(', ')}`);
  }
  
  if (file.size > config.maxSize) {
    const maxMB = Math.round(config.maxSize / (1024 * 1024));
    throw new Error(`File too large. Maximum size: ${maxMB}MB`);
  }
  
  return true;
};

// Configure multer with validation
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(...Object.values(FILE_CONFIG).map(c => c.maxSize))
  },
  fileFilter: (req, file, cb) => {
    try {
      const category = req.body.category || 'document';
      validateFile(file, category);
      cb(null, true);
    } catch (error) {
      cb(error, false);
    }
  }
});

// File upload handler with better error handling
export async function saveFile(file, userId, category = 'document') {
  if (!file || !userId) {
    throw new Error('File and user ID are required');
  }
  
  try {
    validateFile(file, category);
    
    const filename = generateUniqueFilename(file.originalname, userId);
    const uploadDir = uploadDirs[category] || uploadDirs.documents;
    const filePath = path.join(uploadDir, filename);
    
    // Ensure directory exists
    await fs.mkdir(uploadDir, { recursive: true });
    
    // Save file atomically
    const tempPath = `${filePath}.tmp`;
    await fs.writeFile(tempPath, file.buffer);
    await fs.rename(tempPath, filePath);
    
    logger.info('File saved successfully', { filename, userId, category });
    
    return {
      filename,
      originalName: file.originalname,
      path: filePath,
      size: file.size,
      mimetype: file.mimetype,
      category,
      uploadedAt: new Date(),
      url: `/api/files/${category}/${filename}`
    };
  } catch (error) {
    logger.error('Failed to save file:', { error: error.message, userId, category });
    throw error;
  }
}

// Delete file
export async function deleteFile(filePath) {
  try {
    await fs.unlink(filePath);
    logger.info('File deleted:', filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      logger.error('Failed to delete file:', error.message);
      throw error;
    }
  }
}

// Get file metadata
export async function getFileInfo(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return {
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime
    };
  } catch (error) {
    logger.error('Failed to get file info:', error.message);
    throw error;
  }
}

// Clean up temporary files older than 24 hours
export async function cleanupTempFiles() {
  try {
    const tempDir = uploadDirs.temp;
    const files = await fs.readdir(tempDir);
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    for (const file of files) {
      const filePath = path.join(tempDir, file);
      const stats = await fs.stat(filePath);
      
      if (now - stats.birthtime.getTime() > maxAge) {
        await deleteFile(filePath);
        logger.info('Cleaned up temp file:', file);
      }
    }
  } catch (error) {
    logger.error('Failed to cleanup temp files:', error.message);
  }
}

// Multer middleware configurations
export const uploadMiddleware = {
  single: (fieldName) => upload.single(fieldName),
  multiple: (fieldName, maxCount = 5) => upload.array(fieldName, maxCount),
  fields: (fields) => upload.fields(fields)
};

// File type validators
export const validators = {
  isImage: (file) => allowedFileTypes.image.includes(path.extname(file.originalname).toLowerCase()),
  isDocument: (file) => allowedFileTypes.document.includes(path.extname(file.originalname).toLowerCase()),
  isLicense: (file) => allowedFileTypes.license.includes(path.extname(file.originalname).toLowerCase())
};

export default {
  saveFile,
  deleteFile,
  getFileInfo,
  cleanupTempFiles,
  uploadMiddleware,
  validators
};