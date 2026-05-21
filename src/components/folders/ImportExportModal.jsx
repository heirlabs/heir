import React, { useState, useRef } from 'react';
import { X, Upload, Download, FileText, AlertCircle } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const ImportExportModal = ({ folders, drafts, onClose, onImport }) => {
  const [activeTab, setActiveTab] = useState('export');
  const [selectedFolders, setSelectedFolders] = useState(new Set());
  const [includeDrafts, setIncludeDrafts] = useState(true);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  
  const handleExport = async () => {
    setExporting(true);
    setError('');
    
    try {
      const response = await fetch(`${API.URL}/api/export/heir`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          folderIds: selectedFolders.size > 0 ? Array.from(selectedFolders) : null,
          includeDrafts
        })
      });
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      const heirData = await response.json();
      
      // Create and download the .heir file
      const blob = new Blob([JSON.stringify(heirData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `heir-backup-${Date.now()}.heir`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to export data');
    } finally {
      setExporting(false);
    }
  };
  
  const handleImport = async (file) => {
    setImporting(true);
    setError('');
    
    try {
      const text = await file.text();
      const heirData = JSON.parse(text);
      
      // Validate file format
      if (!heirData.version || !heirData.folders || !heirData.drafts) {
        throw new Error('Invalid .heir file format');
      }
      
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/import/heir`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({
          heirData,
          mergeStrategy: 'merge'
        })
      });
      
      if (!response.ok) {
        throw new Error('Import failed');
      }
      
      const result = await response.json();
      
      // Refresh the page data
      if (onImport) {
        await onImport();
      }
      
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to import file');
    } finally {
      setImporting(false);
    }
  };
  
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.name.endsWith('.heir')) {
      handleImport(file);
    } else {
      setError('Please select a valid .heir file');
    }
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
        width: '600px',
        maxWidth: '90%',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 24px 0',
          borderBottom: '1px solid var(--color-border)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <h2 style={{
              fontSize: '20px',
              fontWeight: '600',
              margin: 0,
              color: 'var(--color-text)'
            }}>
              Import / Export Data
            </h2>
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
          
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '24px' }}>
            <button
              onClick={() => setActiveTab('export')}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '12px 0',
                fontSize: '14px',
                fontWeight: '500',
                color: activeTab === 'export' ? 'var(--color-accent)' : 'var(--color-text-subtle)',
                borderBottom: activeTab === 'export' ? '2px solid var(--color-accent)' : '2px solid transparent',
                cursor: 'pointer'
              }}
            >
              Export
            </button>
            <button
              onClick={() => setActiveTab('import')}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '12px 0',
                fontSize: '14px',
                fontWeight: '500',
                color: activeTab === 'import' ? 'var(--color-accent)' : 'var(--color-text-subtle)',
                borderBottom: activeTab === 'import' ? '2px solid var(--color-accent)' : '2px solid transparent',
                cursor: 'pointer'
              }}
            >
              Import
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
              <AlertCircle size={16} color="var(--color-error)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontSize: '14px', color: 'var(--color-error)' }}>{error}</span>
            </div>
          )}
          
          {activeTab === 'export' ? (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: '500',
                  color: 'var(--color-text)',
                  marginBottom: '8px'
                }}>
                  Export your drafts and folders
                </h3>
                <p style={{
                  fontSize: '14px',
                  color: 'var(--color-text-subtle)',
                  lineHeight: '1.5'
                }}>
                  Create a backup of your estate planning drafts and folder structure. 
                  The exported .heir file can be imported later or shared with others.
                </p>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}>
                  <input
                    type="checkbox"
                    checked={includeDrafts}
                    onChange={(e) => setIncludeDrafts(e.target.checked)}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <span style={{ fontSize: '14px', color: 'var(--color-text)' }}>
                    Include draft contents
                  </span>
                </label>
              </div>
              
              <div style={{
                padding: '16px',
                backgroundColor: 'var(--color-info-bg)',
                borderRadius: '8px',
                border: '1px solid var(--color-info-border)',
                marginBottom: '24px'
              }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <FileText size={16} color="var(--color-info)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontSize: '13px', color: 'var(--color-text-subtle)' }}>
                    <strong>What gets exported:</strong>
                    <ul style={{ margin: '4px 0 0 0', paddingLeft: '20px' }}>
                      <li>All folders and their structure</li>
                      {includeDrafts && <li>Draft contents and metadata</li>}
                      <li>Folder colors and icons</li>
                      <li>Creation and modification dates</li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <button
                onClick={handleExport}
                disabled={exporting}
                style={{
                  width: '100%',
                  padding: '12px',
                  backgroundColor: 'var(--color-accent)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: exporting ? 'not-allowed' : 'pointer',
                  opacity: exporting ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Download size={16} />
                {exporting ? 'Exporting...' : 'Export to .heir file'}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: '500',
                  color: 'var(--color-text)',
                  marginBottom: '8px'
                }}>
                  Import from .heir file
                </h3>
                <p style={{
                  fontSize: '14px',
                  color: 'var(--color-text-subtle)',
                  lineHeight: '1.5'
                }}>
                  Restore your drafts and folders from a previously exported .heir file. 
                  Existing folders with the same name will be merged.
                </p>
              </div>
              
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.style.borderColor = 'var(--color-accent)';
                }}
                onDragLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-border)';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.currentTarget.style.borderColor = 'var(--color-border)';
                  const file = e.dataTransfer.files[0];
                  if (file && file.name.endsWith('.heir')) {
                    handleImport(file);
                  } else {
                    setError('Please drop a valid .heir file');
                  }
                }}
                style={{
                  padding: '48px',
                  border: '2px dashed var(--color-border)',
                  borderRadius: '12px',
                  backgroundColor: 'var(--color-bg)',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s'
                }}
              >
                <Upload size={48} color="var(--color-text-subtle)" style={{ marginBottom: '16px' }} />
                <p style={{
                  fontSize: '16px',
                  fontWeight: '500',
                  color: 'var(--color-text)',
                  marginBottom: '8px'
                }}>
                  {importing ? 'Importing...' : 'Click to browse or drag and drop'}
                </p>
                <p style={{
                  fontSize: '14px',
                  color: 'var(--color-text-subtle)'
                }}>
                  Select a .heir file to import
                </p>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept=".heir"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportExportModal;