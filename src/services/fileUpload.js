import { API } from '../config.js';
import { getAuthHeaders } from './auth-headers.js';

const API_URL = API.URL;

// File upload configuration
const ENDPOINTS = {
  'profile-photo': 'photo',
  'license': 'license',
  'document': 'document'
};

/**
 * Upload a file to the server
 * @param {File} file - The file to upload
 * @param {string} endpoint - The upload endpoint ('profile-photo', 'license', 'document')
 * @param {object} additionalData - Additional form data to send
 * @returns {Promise<object>} Upload result
 */
export async function uploadFile(file, endpoint, additionalData = {}) {
  if (!file) throw new Error('No file provided');
  if (!ENDPOINTS[endpoint]) throw new Error(`Invalid endpoint: ${endpoint}`);

  const formData = new FormData();
  formData.append(ENDPOINTS[endpoint], file);
  
  // Add additional data
  Object.entries(additionalData).forEach(([key, value]) => {
    formData.append(key, value);
  });

  try {
    const response = await fetch(`${API_URL}/api/files/upload/${endpoint}`, {
      method: 'POST',
      headers: getAuthHeaders(), // FormData sets Content-Type automatically
      body: formData
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || `Upload failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('File upload failed:', { endpoint, fileName: file.name, error: error.message });
    throw error;
  }
}

/**
 * Upload profile photo
 * @param {File} file - The image file
 * @returns {Promise<object>} Upload result
 */
export async function uploadProfilePhoto(file) {
  return uploadFile(file, 'profile-photo');
}

/**
 * Upload license document
 * @param {File} file - The license document
 * @returns {Promise<object>} Upload result
 */
export async function uploadLicense(file) {
  return uploadFile(file, 'license');
}

/**
 * Upload general document
 * @param {File} file - The document file
 * @param {string} category - Document category
 * @returns {Promise<object>} Upload result
 */
export async function uploadDocument(file, category = 'document') {
  return uploadFile(file, 'document', { category });
}

/**
 * Get user's uploaded files
 * @param {string} category - Optional category filter
 * @returns {Promise<object>} List of files
 */
export async function getUserFiles(category = null) {
  try {
    const url = category 
      ? `${API_URL}/api/files/user-files?category=${category}`
      : `${API_URL}/api/files/user-files`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || `Failed to get files with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Failed to get user files:', error);
    throw error;
  }
}

/**
 * Delete a file
 * @param {string} category - File category
 * @param {string} filename - File name
 * @returns {Promise<object>} Delete result
 */
export async function deleteFile(category, filename) {
  try {
    const response = await fetch(`${API_URL}/api/files/${category}/${filename}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || `Delete failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('File deletion failed:', error);
    throw error;
  }
}

/**
 * Get file URL for display/download
 * @param {string} category - File category
 * @param {string} filename - File name
 * @returns {string} File URL
 */
export function getFileUrl(category, filename) {
  return `${API_URL}/api/files/${category}/${filename}`;
}

// File validation configuration
const FILE_VALIDATION = {
  image: {
    maxSize: 5 * 1024 * 1024, // 5MB
    types: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  },
  document: {
    maxSize: 10 * 1024 * 1024, // 10MB
    types: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
  },
  license: {
    maxSize: 5 * 1024 * 1024, // 5MB
    types: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']
  }
};

/**
 * Validate file before upload
 * @param {File} file - File to validate
 * @param {string} type - Expected file type ('image', 'document', 'license')
 * @returns {boolean} Whether file is valid
 */
export function validateFile(file, type = 'document') {
  if (!file) throw new Error('No file provided');
  
  const config = FILE_VALIDATION[type];
  if (!config) throw new Error(`Invalid validation type: ${type}`);

  if (file.size > config.maxSize) {
    const maxMB = Math.round(config.maxSize / (1024 * 1024));
    throw new Error(`File too large. Maximum size: ${maxMB}MB`);
  }

  if (!config.types.includes(file.type)) {
    throw new Error(`Invalid file type. Allowed: ${config.types.join(', ')}`);
  }

  return true;
}

/**
 * Upload file with progress tracking
 * @param {File} file - The file to upload
 * @param {string} endpoint - Upload endpoint
 * @param {Function} onProgress - Progress callback (percent)
 * @param {object} additionalData - Additional form data
 * @returns {Promise<object>} Upload result
 */
export function uploadFileWithProgress(file, endpoint, onProgress, additionalData = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    
    // Add file based on endpoint
    if (endpoint === 'profile-photo') {
      formData.append('photo', file);
    } else if (endpoint === 'license') {
      formData.append('license', file);
    } else {
      formData.append('document', file);
    }

    // Add additional data
    Object.keys(additionalData).forEach(key => {
      formData.append(key, additionalData[key]);
    });

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const percentComplete = (event.loaded / event.total) * 100;
        if (onProgress) {
          onProgress(percentComplete);
        }
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result);
        } catch (error) {
          reject(new Error('Invalid response format'));
        }
      } else {
        try {
          const error = JSON.parse(xhr.responseText);
          reject(new Error(error.error || `Upload failed with status ${xhr.status}`));
        } catch (e) {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.open('POST', `${API_URL}/api/files/upload/${endpoint}`);
    
    // Set auth headers
    const authHeaders = getAuthHeaders();
    Object.keys(authHeaders).forEach(key => {
      xhr.setRequestHeader(key, authHeaders[key]);
    });

    xhr.send(formData);
  });
}