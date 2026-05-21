import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileText, X, AlertCircle, Check, Loader } from 'lucide-react';
import { LegalDocumentsService } from '../../services/legalDocuments';
import EstateSelector from './EstateSelector';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ACCEPTED_TYPES = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg, .jpeg',
  'image/png': '.png',
  'image/webp': '.webp'
};
const ACCEPTED_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.webp';

function DocumentUpload({ documentType, documentName, onUploadComplete, onCancel }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [customName, setCustomName] = useState('');
  const [estateId, setEstateId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const validateFile = useCallback((f) => {
    if (!f) return 'No file selected';
    if (f.size > MAX_FILE_SIZE) return `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`;
    if (!Object.keys(ACCEPTED_TYPES).includes(f.type)) {
      return 'Unsupported file type. Please upload a PDF or image (JPEG, PNG, WebP)';
    }
    return null;
  }, []);

  const handleFileSelect = useCallback((f) => {
    setError(null);
    const validationError = validateFile(f);
    if (validationError) {
      setError(validationError);
      return;
    }

    setFile(f);

    // Generate preview for images
    if (f.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(f);
    } else {
      setPreview(null);
    }
  }, [validateFile]);

  const handleInputChange = useCallback((e) => {
    const selected = e.target.files?.[0];
    if (selected) handleFileSelect(selected);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFileSelect(dropped);
  }, [handleFileSelect]);

  const handleRemoveFile = useCallback(() => {
    setFile(null);
    setPreview(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    const result = await LegalDocumentsService.uploadDocument(
      file,
      {
        type: documentType,
        name: customName || documentName || file.name,
        estateId: estateId || undefined
      },
      (progress) => setUploadProgress(progress)
    ).catch((err) => {
      setError(err.message || 'Upload failed');
      setIsUploading(false);
      setUploadProgress(0);
      return null;
    });

    if (!result) return;

    setUploadProgress(100);

    // Brief delay to show completion
    await new Promise(r => setTimeout(r, 500));

    setIsUploading(false);
    onUploadComplete?.(result);
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      padding: '2rem',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <h2 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Upload size={22} color="#cfb53b" />
        Upload {documentName || 'Document'}
      </h2>
      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Upload a scan or photo of your {(documentName || 'document').toLowerCase()}.
        Files are encrypted before storage.
      </p>

      {/* Document Name */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label style={{
          display: 'block',
          fontSize: '0.85rem',
          fontWeight: '500',
          color: 'var(--color-text-muted)',
          marginBottom: '0.4rem'
        }}>
          Document Name (optional)
        </label>
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={documentName || 'e.g. John\'s Birth Certificate'}
          style={{
            width: '100%',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            color: 'var(--color-text)',
            fontSize: '0.95rem',
            outline: 'none',
            boxSizing: 'border-box'
          }}
        />
      </div>

      {/* Estate Selector */}
      <div style={{ marginBottom: '1.25rem' }}>
        <EstateSelector
          selectedEstate={estateId}
          onEstateChange={(id) => setEstateId(id)}
          label="Link to Estate (optional)"
          compact
        />
      </div>

      {/* Drop Zone */}
      {!file ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragOver ? '#cfb53b' : 'var(--color-border)'}`,
            borderRadius: '12px',
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            cursor: 'pointer',
            background: isDragOver ? 'rgba(207, 181, 59, 0.05)' : 'var(--color-bg)',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'rgba(207, 181, 59, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem'
          }}>
            <Upload size={24} color="#cfb53b" />
          </div>
          <p style={{ fontWeight: '500', marginBottom: '0.5rem', color: 'var(--color-text)' }}>
            {isDragOver ? 'Drop file here' : 'Drag & drop your file here'}
          </p>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
            or click to browse
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
            PDF, JPEG, PNG, or WebP &middot; Max {MAX_FILE_SIZE / 1024 / 1024}MB
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={handleInputChange}
            style={{ display: 'none' }}
          />
        </div>
      ) : (
        <div style={{
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '1rem',
          background: 'var(--color-bg)',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Preview or icon */}
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  border: '1px solid var(--color-border)'
                }}
              />
            ) : (
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '8px',
                background: 'rgba(207, 181, 59, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <FileText size={28} color="#cfb53b" />
              </div>
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontWeight: '500',
                fontSize: '0.95rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--color-text)'
              }}>
                {file.name}
              </p>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {formatFileSize(file.size)} &middot; {file.type.split('/')[1]?.toUpperCase()}
              </p>
            </div>

            {!isUploading && (
              <button
                onClick={handleRemoveFile}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.5rem',
                  color: 'var(--color-text-muted)'
                }}
                aria-label="Remove file"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Upload Progress */}
          {isUploading && (
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{
                width: '100%',
                height: '6px',
                background: 'var(--color-border)',
                borderRadius: '3px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${uploadProgress}%`,
                  height: '100%',
                  background: uploadProgress === 100
                    ? '#4caf50'
                    : 'linear-gradient(90deg, #cfb53b 0%, #a08c2c 100%)',
                  borderRadius: '3px',
                  transition: 'width 0.3s ease'
                }} />
              </div>
              <p style={{
                fontSize: '0.8rem',
                color: 'var(--color-text-muted)',
                marginTop: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}>
                {uploadProgress === 100 ? (
                  <><Check size={14} color="#4caf50" /> Upload complete</>
                ) : (
                  <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Encrypting and uploading...</>
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          background: 'rgba(255, 107, 107, 0.1)',
          border: '1px solid rgba(255, 107, 107, 0.3)',
          borderRadius: '8px',
          padding: '0.75rem 1rem',
          marginTop: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.9rem',
          color: '#ff6b6b'
        }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '0.75rem',
        marginTop: '1.5rem'
      }}>
        <button
          onClick={onCancel}
          disabled={isUploading}
          style={{
            flex: 1,
            background: 'transparent',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            padding: '0.75rem',
            color: 'var(--color-text-muted)',
            cursor: isUploading ? 'not-allowed' : 'pointer',
            fontSize: '0.95rem'
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleUpload}
          disabled={!file || isUploading}
          style={{
            flex: 1,
            background: file && !isUploading
              ? 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)'
              : 'var(--color-surface)',
            border: 'none',
            borderRadius: '12px',
            padding: '0.75rem',
            color: file && !isUploading ? 'black' : 'var(--color-text-subtle)',
            cursor: file && !isUploading ? 'pointer' : 'not-allowed',
            fontWeight: 'bold',
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          {isUploading ? (
            <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> Uploading...</>
          ) : (
            <><Upload size={16} /> Upload & Encrypt</>
          )}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default DocumentUpload;
