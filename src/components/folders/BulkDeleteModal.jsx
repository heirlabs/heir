import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

const BulkDeleteModal = ({ count, onConfirm, onClose }) => {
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
        width: '440px',
        maxWidth: '90%',
        padding: '32px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Icon */}
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-error-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px'
        }}>
          <AlertTriangle size={28} color="var(--color-error)" />
        </div>
        
        {/* Title */}
        <h2 style={{
          fontSize: '24px',
          fontWeight: '600',
          color: 'var(--color-text)',
          textAlign: 'center',
          margin: '0 0 12px'
        }}>
          Delete {count} Draft{count !== 1 ? 's' : ''}?
        </h2>
        
        {/* Message */}
        <p style={{
          fontSize: '15px',
          color: 'var(--color-text-subtle)',
          textAlign: 'center',
          lineHeight: '1.6',
          margin: '0 0 32px'
        }}>
          Selected draft{count !== 1 ? 's' : ''} will be moved to trash where {count !== 1 ? 'they' : 'it'} can be restored for 30 days before permanent deletion.
        </p>
        
        {/* Actions */}
        <div style={{
          display: 'flex',
          gap: '12px'
        }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '12px 24px',
              fontSize: '15px',
              fontWeight: '500',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text)',
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            style={{
              flex: 1,
              padding: '12px 24px',
              fontSize: '15px',
              fontWeight: '500',
              backgroundColor: 'var(--color-error)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <Trash2 size={18} />
            Move to Trash
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkDeleteModal;