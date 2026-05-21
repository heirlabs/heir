import React, { useState } from 'react';
import { X, Users, Eye, Edit2, Mail, Plus, Trash2 } from 'lucide-react';

const ShareFolderModal = ({ folder, onClose, onShare }) => {
  const [emails, setEmails] = useState(['']);
  const [permission, setPermission] = useState('view');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  const addEmailField = () => {
    setEmails([...emails, '']);
  };
  
  const removeEmailField = (index) => {
    setEmails(emails.filter((_, i) => i !== index));
  };
  
  const updateEmail = (index, value) => {
    const newEmails = [...emails];
    newEmails[index] = value;
    setEmails(newEmails);
    setError('');
  };
  
  const validateEmails = () => {
    const validEmails = emails.filter(email => email.trim());
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    for (const email of validEmails) {
      if (!emailRegex.test(email)) {
        setError(`Invalid email address: ${email}`);
        return false;
      }
    }
    
    if (validEmails.length === 0) {
      setError('Please enter at least one email address');
      return false;
    }
    
    return validEmails;
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    
    const validEmails = validateEmails();
    if (!validEmails) return;
    
    onShare({
      emails: validEmails,
      permission,
      message: message.trim()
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
        width: '520px',
        maxWidth: '90%',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 24px 0 24px',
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
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Users size={20} />
              Share "{folder.name}"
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
        </div>
        
        {/* Content */}
        <form onSubmit={handleSubmit} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
            {/* Email Inputs */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: 'var(--color-text)',
                marginBottom: '8px'
              }}>
                Share with (email addresses)
              </label>
              <div style={{ space: '8px' }}>
                {emails.map((email, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    gap: '8px',
                    marginBottom: '8px'
                  }}>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => updateEmail(index, e.target.value)}
                      placeholder="Enter email address"
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        fontSize: '14px',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        backgroundColor: 'var(--color-bg)',
                        color: 'var(--color-text)',
                        outline: 'none'
                      }}
                    />
                    {emails.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEmailField(index)}
                        style={{
                          padding: '8px',
                          backgroundColor: 'var(--color-error-bg)',
                          color: 'var(--color-error)',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addEmailField}
                style={{
                  marginTop: '8px',
                  padding: '8px 12px',
                  fontSize: '13px',
                  color: 'var(--color-accent)',
                  backgroundColor: 'var(--color-accent-bg)',
                  border: '1px solid var(--color-accent)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Plus size={14} />
                Add another email
              </button>
              {error && (
                <p style={{
                  marginTop: '8px',
                  fontSize: '13px',
                  color: 'var(--color-error)'
                }}>
                  {error}
                </p>
              )}
            </div>
            
            {/* Permission Level */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: 'var(--color-text)',
                marginBottom: '8px'
              }}>
                Permission Level
              </label>
              <div style={{ display: 'flex', gap: '12px' }}>
                <label style={{
                  flex: 1,
                  padding: '12px',
                  border: `2px solid ${permission === 'view' ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  borderRadius: '8px',
                  backgroundColor: permission === 'view' ? 'var(--color-accent-bg)' : 'var(--color-bg)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <input
                    type="radio"
                    name="permission"
                    value="view"
                    checked={permission === 'view'}
                    onChange={(e) => setPermission(e.target.value)}
                    style={{ display: 'none' }}
                  />
                  <Eye size={16} color={permission === 'view' ? 'var(--color-accent)' : 'var(--color-text-subtle)'} />
                  <div>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: permission === 'view' ? 'var(--color-accent)' : 'var(--color-text)'
                    }}>
                      View Only
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--color-text-subtle)',
                      marginTop: '2px'
                    }}>
                      Can view drafts in folder
                    </div>
                  </div>
                </label>
                
                <label style={{
                  flex: 1,
                  padding: '12px',
                  border: `2px solid ${permission === 'edit' ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  borderRadius: '8px',
                  backgroundColor: permission === 'edit' ? 'var(--color-accent-bg)' : 'var(--color-bg)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <input
                    type="radio"
                    name="permission"
                    value="edit"
                    checked={permission === 'edit'}
                    onChange={(e) => setPermission(e.target.value)}
                    style={{ display: 'none' }}
                  />
                  <Edit2 size={16} color={permission === 'edit' ? 'var(--color-accent)' : 'var(--color-text-subtle)'} />
                  <div>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: permission === 'edit' ? 'var(--color-accent)' : 'var(--color-text)'
                    }}>
                      Can Edit
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--color-text-subtle)',
                      marginTop: '2px'
                    }}>
                      Can add, edit, move drafts
                    </div>
                  </div>
                </label>
              </div>
            </div>
            
            {/* Message */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: 'var(--color-text)',
                marginBottom: '8px'
              }}>
                Message (optional)
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a message to include with the invitation"
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '14px',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text)',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>
            
            {/* Info Box */}
            <div style={{
              padding: '12px',
              backgroundColor: 'var(--color-info-bg)',
              borderRadius: '8px',
              border: '1px solid var(--color-info-border)',
              display: 'flex',
              gap: '8px'
            }}>
              <Mail size={16} color="var(--color-info)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '13px', color: 'var(--color-text-subtle)' }}>
                Recipients will receive an email invitation to access this folder.
                They'll need to create or sign in to their HEIR account to view the shared content.
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div style={{
            padding: '24px',
            borderTop: '1px solid var(--color-border)',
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
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Users size={16} />
              Share Folder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShareFolderModal;