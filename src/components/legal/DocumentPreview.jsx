import React, { useState, useEffect, useCallback } from 'react';
import { Eye, Download, Maximize2, Minimize2, RefreshCw, AlertCircle } from 'lucide-react';
import { LegalDocumentsService } from '../../services/legalDocuments';

function DocumentPreview({ 
  documentId, 
  previewUrl: initialUrl, 
  onDownload 
}) {
  const [previewUrl, setPreviewUrl] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(!initialUrl);
  const [error, setError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const loadPreview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await LegalDocumentsService.getDocumentPreview(documentId);
      setPreviewUrl(result.previewUrl);
    } catch (err) {
      setError(err.message || 'Failed to load preview');
    } finally {
      setIsLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (!initialUrl && documentId) {
      loadPreview();
    }
  }, [documentId, initialUrl, loadPreview]);

  const handleDownload = async () => {
    if (onDownload) {
      await onDownload();
    } else if (previewUrl) {
      // Open in new tab for download
      window.open(previewUrl, '_blank');
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const containerStyle = isFullscreen ? {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.95)',
    zIndex: 1000,
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column'
  } : {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    overflow: 'hidden'
  };

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        borderBottom: '1px solid var(--color-border)',
        background: isFullscreen ? 'var(--color-surface)' : 'transparent'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Eye size={18} color="#cfb53b" />
          <span style={{ fontWeight: '500', color: 'var(--color-text)' }}>Document Preview</span>
        </div>
        
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={loadPreview}
            disabled={isLoading}
            style={{
              background: 'var(--color-surface)',
              border: 'none',
              borderRadius: '6px',
              padding: '0.4rem',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center'
            }}
            title="Refresh"
          >
            <RefreshCw size={16} style={{ 
              animation: isLoading ? 'spin 1s linear infinite' : 'none' 
            }} />
          </button>
          
          {previewUrl && (
            <button
              onClick={handleDownload}
              style={{
                background: 'var(--color-surface)',
                border: 'none',
                borderRadius: '6px',
                padding: '0.4rem',
                cursor: 'pointer',
                color: 'var(--color-text)',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Download"
            >
              <Download size={16} />
            </button>
          )}
          
          <button
            onClick={toggleFullscreen}
            style={{
              background: 'var(--color-surface)',
              border: 'none',
              borderRadius: '6px',
              padding: '0.4rem',
              cursor: 'pointer',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center'
            }}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ 
        flex: 1,
        minHeight: isFullscreen ? 'auto' : '500px',
        position: 'relative'
      }}>
        {isLoading && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.5)'
          }}>
            <div style={{ textAlign: 'center' }}>
              <RefreshCw 
                size={32} 
                color="#cfb53b" 
                style={{ animation: 'spin 1s linear infinite' }} 
              />
              <p style={{ marginTop: '1rem', color: 'var(--color-text)', opacity: 0.7 }}>
                Generating preview...
              </p>
            </div>
          </div>
        )}

        {error && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '2rem',
            textAlign: 'center'
          }}>
            <AlertCircle size={48} color="#ff6b6b" style={{ marginBottom: '1rem' }} />
            <p style={{ color: '#ff6b6b', marginBottom: '1rem' }}>{error}</p>
            <button
              onClick={loadPreview}
              style={{
                background: 'rgba(255, 107, 107, 0.1)',
                border: '1px solid rgba(255, 107, 107, 0.3)',
                borderRadius: '8px',
                padding: '0.5rem 1rem',
                color: '#ff6b6b',
                cursor: 'pointer'
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {previewUrl && !error && (
          <iframe
            src={previewUrl}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: 'white',
              minHeight: isFullscreen ? 'calc(100vh - 80px)' : '500px'
            }}
            title="Document Preview"
          />
        )}

        {!previewUrl && !isLoading && !error && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '2rem',
            textAlign: 'center'
          }}>
            <Eye size={48} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
            <p style={{ color: 'var(--color-text-muted)' }}>
              No preview available
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default DocumentPreview;

