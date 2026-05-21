import React, { useState } from 'react';
import { X, Folder } from 'lucide-react';

const FOLDER_COLORS = [
  { name: 'Gray', value: '#6B7280' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Green', value: '#10B981' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Yellow', value: '#F59E0B' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Indigo', value: '#6366F1' }
];

const FOLDER_ICONS = ['📁', '📂', '🗂️', '📋', '📑', '📄', '📃', '🗃️', '🗄️', '📊', '📈', '📉', '💼', '🏠', '🏢', '🏦', '🏥', '🎓', '⚖️', '🛡️'];

const CreateFolderModal = ({ parentFolder, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(FOLDER_COLORS[0].value);
  const [icon, setIcon] = useState('📁');
  const [error, setError] = useState('');
  
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('Folder name is required');
      return;
    }
    
    if (name.length > 50) {
      setError('Folder name must be less than 50 characters');
      return;
    }
    
    onCreate({
      name: name.trim(),
      color,
      icon
    });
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
        borderRadius: '12px',
        width: '480px',
        maxWidth: '90%',
        padding: '24px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px'
        }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: '600',
            margin: 0,
            color: 'var(--color-text)'
          }}>
            Create New Folder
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
        
        {parentFolder && (
          <div style={{
            padding: '12px',
            backgroundColor: 'var(--color-surface-hover)',
            borderRadius: '8px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Folder size={16} color={parentFolder.color} />
            <span style={{ fontSize: '14px', color: 'var(--color-text-subtle)' }}>
              Creating folder in: <strong>{parentFolder.name}</strong>
            </span>
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          {/* Folder Name */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: 'var(--color-text)',
              marginBottom: '8px'
            }}>
              Folder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Enter folder name"
              autoFocus
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: `1px solid ${error ? 'var(--color-error)' : 'var(--color-border)'}`,
                borderRadius: '8px',
                backgroundColor: 'var(--color-bg)',
                color: 'var(--color-text)',
                outline: 'none'
              }}
            />
            {error && (
              <p style={{
                marginTop: '4px',
                fontSize: '13px',
                color: 'var(--color-error)',
                margin: '4px 0 0 0'
              }}>
                {error}
              </p>
            )}
          </div>
          
          {/* Icon Selection */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: 'var(--color-text)',
              marginBottom: '8px'
            }}>
              Icon
            </label>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(10, 1fr)',
              gap: '8px'
            }}>
              {FOLDER_ICONS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  style={{
                    padding: '8px',
                    fontSize: '20px',
                    backgroundColor: icon === emoji ? 'var(--color-accent-bg)' : 'var(--color-bg)',
                    border: `1px solid ${icon === emoji ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          
          {/* Color Selection */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: 'var(--color-text)',
              marginBottom: '8px'
            }}>
              Color
            </label>
            <div style={{
              display: 'flex',
              gap: '8px'
            }}>
              {FOLDER_COLORS.map(colorOption => (
                <button
                  key={colorOption.value}
                  type="button"
                  onClick={() => setColor(colorOption.value)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: colorOption.value,
                    border: color === colorOption.value ? '3px solid var(--color-accent)' : '3px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                  title={colorOption.name}
                />
              ))}
            </div>
          </div>
          
          {/* Preview */}
          <div style={{
            padding: '16px',
            backgroundColor: 'var(--color-bg)',
            borderRadius: '8px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span style={{ fontSize: '24px' }}>{icon}</span>
            <span style={{
              fontSize: '16px',
              fontWeight: '500',
              color: color || 'var(--color-text)'
            }}>
              {name || 'New Folder'}
            </span>
          </div>
          
          {/* Actions */}
          <div style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '500',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '500',
                backgroundColor: 'var(--color-accent)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Create Folder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateFolderModal;