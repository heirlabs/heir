import React, { useState } from 'react';
import { Copy, Check, Download, FileText } from 'lucide-react';

const ContractPreview = ({ contractCode, language = 'solidity' }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(contractCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadContract = () => {
    const extension = language === 'solidity' ? 'sol' : 'rs';
    const filename = `InheritanceContract.${extension}`;
    const blob = new Blob([contractCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="contract-preview-container">
      <div className="preview-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '1rem',
        padding: '0.5rem',
        borderBottom: '1px solid var(--color-border)'
      }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={18} /> Contract Source
        </h3>
        <div className="actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={copyToClipboard}
            className="btn-icon"
            title="Copy Code"
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: '4px',
              padding: '0.25rem 0.5rem',
              color: 'inherit',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.8rem'
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={downloadContract}
            className="btn-icon"
            title="Download File"
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: '4px',
              padding: '0.25rem 0.5rem',
              color: 'inherit',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.8rem'
            }}
          >
            <Download size={14} />
            Download
          </button>
        </div>
      </div>
      
      <div className="code-viewer" style={{
        background: 'var(--color-bg-secondary)',
        padding: '1rem',
        borderRadius: '4px',
        overflowX: 'auto',
        maxHeight: '400px',
        border: '1px solid var(--color-border)',
        fontFamily: 'monospace',
        fontSize: '0.9rem',
        lineHeight: '1.5'
      }}>
        <pre style={{ margin: 0 }}>{contractCode}</pre>
      </div>
    </div>
  );
};

export default ContractPreview;

