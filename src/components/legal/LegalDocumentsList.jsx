import React, { useState } from 'react';
import { FileText, Shield, Users, Heart, Clock, CheckCircle, Send, Eye, Download, Trash2, Link2, MoreVertical, Calendar, Tag, Lock } from 'lucide-react';
import { LIFE_STAGE_DOCUMENTS, DOCUMENT_CATEGORIES } from '../../data/lifeStageDocuments';

const DOCUMENT_ICONS = {
  will: FileText,
  trust: Shield,
  poa: Users,
  healthcare_directive: Heart
};

const DOCUMENT_COLORS = {
  will: '#cfb53b',
  trust: '#4caf50',
  poa: '#2196f3',
  healthcare_directive: '#e91e63'
};

const STATUS_CONFIG = {
  draft: { label: 'Draft', color: '#666', bgColor: 'rgba(102, 102, 102, 0.2)' },
  pending_signature: { label: 'Pending Signature', color: '#ff9800', bgColor: 'rgba(255, 152, 0, 0.2)' },
  signed: { label: 'Signed', color: '#4caf50', bgColor: 'rgba(76, 175, 80, 0.2)' },
  filed: { label: 'Filed', color: '#2196f3', bgColor: 'rgba(33, 150, 243, 0.2)' }
};

function LegalDocumentsList({ 
  documents = [], 
  onView, 
  onEdit, 
  onDelete, 
  onSign, 
  onDownload, 
  onLink,
  isLoading = false 
}) {
  const [menuOpen, setMenuOpen] = useState(null);

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) return 'N/A';
    return parsed.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDocumentTypeName = (type) => {
    const names = {
      will: 'Last Will & Testament',
      trust: 'Living Trust',
      poa: 'Power of Attorney',
      healthcare_directive: 'Healthcare Directive'
    };
    return names[type] || type;
  };

  const getDocumentMetadata = (type) => {
    // Find the document in our life stage documents data
    const docEntry = Object.values(LIFE_STAGE_DOCUMENTS).find(doc => doc.type === type);
    return docEntry || null;
  };

  const getCategoryInfo = (categoryKey) => {
    return DOCUMENT_CATEGORIES[categoryKey] || null;
  };

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem',
        color: 'var(--color-text-muted)'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid rgba(207, 181, 59, 0.3)',
          borderTopColor: '#cfb53b',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div style={{
        background: 'var(--color-surface)',
        border: '1px dashed var(--color-border)',
        borderRadius: '16px',
        padding: '3rem',
        textAlign: 'center'
      }}>
        <FileText size={48} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
        <h3 style={{ marginBottom: '0.5rem', color: 'var(--color-text)' }}>No Legal Documents Yet</h3>
        <p style={{ opacity: 0.5, color: 'var(--color-text)' }}>
          Create your first legal document to get started
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {documents.map((doc) => {
        const Icon = DOCUMENT_ICONS[doc.type] || FileText;
        const color = DOCUMENT_COLORS[doc.type] || '#cfb53b';
        const status = STATUS_CONFIG[doc.status] || STATUS_CONFIG.draft;
        const metadata = getDocumentMetadata(doc.type);
        const categoryInfo = metadata ? getCategoryInfo(metadata.category) : null;
        
        return (
          <div
            key={doc.id}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.25rem',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-surface-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-surface)';
            }}
          >
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              justifyContent: 'space-between',
              gap: '1rem'
            }}>
              {/* Left: Icon and Info */}
              <div style={{ display: 'flex', gap: '1rem', flex: 1 }}>
                <div style={{
                  background: `${color}20`,
                  padding: '0.75rem',
                  borderRadius: '10px',
                  flexShrink: 0
                }}>
                  <Icon size={20} color={color} />
                </div>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h4 style={{ 
                    fontSize: '1rem', 
                    marginBottom: '0.25rem',
                    color: 'var(--color-text)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {doc.name || getDocumentTypeName(doc.type)}
                  </h4>
                  
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                    marginBottom: '0.5rem'
                  }}>
                    <span style={{
                      background: status.bgColor,
                      color: status.color,
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}>
                      {doc.status === 'signed' && <CheckCircle size={12} />}
                      {doc.status === 'pending_signature' && <Clock size={12} />}
                      {status.label}
                    </span>

                    {categoryInfo && (
                      <span style={{
                        background: `${categoryInfo.color}20`,
                        color: categoryInfo.color,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <Tag size={10} />
                        {categoryInfo.label}
                      </span>
                    )}

                    {doc.isEncrypted && (
                      <span style={{
                        background: 'rgba(76, 175, 80, 0.15)',
                        color: '#4caf50',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <Shield size={10} />
                        Encrypted
                      </span>
                    )}

                    {doc.midnightCommitment && (
                      <span 
                        title={`Midnight commitment: ${doc.midnightCommitment.substring(0, 16)}...`}
                        style={{
                          background: 'rgba(103, 58, 183, 0.15)',
                          color: '#9c7cf4',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <Lock size={10} />
                        Midnight
                      </span>
                    )}

                    {metadata?.priority === 'high' && (
                      <span style={{
                        background: 'rgba(255, 152, 0, 0.2)',
                        color: '#ff9800',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '500'
                      }}>
                        High Priority
                      </span>
                    )}
                    
                    <span style={{ 
                      fontSize: '0.8rem', 
                      opacity: 0.5,
                      color: 'var(--color-text)'
                    }}>
                      Created {formatDate(doc.createdAt)}
                    </span>
                    
                    {doc.linkedContracts?.length > 0 && (
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '0.75rem',
                        color: '#4caf50'
                      }}>
                        <Link2 size={12} />
                        {doc.linkedContracts.length} contract{doc.linkedContracts.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Enhanced metadata display */}
                  {metadata && (
                    <div style={{
                      fontSize: '0.8rem',
                      opacity: 0.7,
                      color: 'var(--color-text)',
                      lineHeight: '1.4',
                      marginBottom: '0.5rem'
                    }}>
                      {metadata.description}
                    </div>
                  )}

                  {metadata?.renewalPeriod && metadata.renewalPeriod !== 'permanent' && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.75rem',
                      color: '#ffc107',
                      fontWeight: '500'
                    }}>
                      <Calendar size={10} />
                      Renewal: {metadata.renewalPeriod}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Right: Actions */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                flexShrink: 0
              }}>
                {/* View Button */}
                <button
                  onClick={() => onView?.(doc)}
                  style={{
                    background: 'var(--color-surface)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.5rem',
                    cursor: 'pointer',
                    color: 'var(--color-text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--color-surface-hover)';
                    e.currentTarget.style.color = 'var(--color-text)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'var(--color-surface)';
                    e.currentTarget.style.color = 'var(--color-text-muted)';
                  }}
                  title="View"
                >
                  <Eye size={16} />
                </button>
                
                {/* Download Button (if signed) */}
                {(doc.status === 'signed' || doc.status === 'filed') && (
                  <button
                    onClick={() => onDownload?.(doc)}
                    style={{
                      background: 'var(--color-surface)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      cursor: 'pointer',
                      color: 'var(--color-text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(76, 175, 80, 0.1)';
                      e.currentTarget.style.color = '#4caf50';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--color-surface)';
                      e.currentTarget.style.color = 'var(--color-text-muted)';
                    }}
                    title="Download"
                  >
                    <Download size={16} />
                  </button>
                )}
                
                {/* Sign Button (if draft) */}
                {doc.status === 'draft' && (
                  <button
                    onClick={() => onSign?.(doc)}
                    style={{
                      background: 'rgba(207, 181, 59, 0.1)',
                      border: '1px solid rgba(207, 181, 59, 0.3)',
                      borderRadius: '8px',
                      padding: '0.4rem 0.75rem',
                      cursor: 'pointer',
                      color: '#cfb53b',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      fontWeight: '500',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(207, 181, 59, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(207, 181, 59, 0.1)';
                    }}
                  >
                    <Send size={14} /> Sign
                  </button>
                )}
                
                {/* More Actions Menu */}
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setMenuOpen(menuOpen === doc.id ? null : doc.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      cursor: 'pointer',
                      color: 'var(--color-text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <MoreVertical size={16} />
                  </button>
                  
                  {menuOpen === doc.id && (
                    <>
                      <div 
                        style={{ 
                          position: 'fixed', 
                          inset: 0, 
                          zIndex: 100 
                        }} 
                        onClick={() => setMenuOpen(null)}
                      />
                      <div style={{
                        position: 'absolute',
                        right: 0,
                        top: '100%',
                        marginTop: '0.5rem',
                        background: 'var(--color-bg)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        padding: '0.5rem',
                        minWidth: '150px',
                        zIndex: 101,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                      }}>
                        {doc.status === 'draft' && (
                          <button
                            onClick={() => { onEdit?.(doc); setMenuOpen(null); }}
                            style={{
                              width: '100%',
                              background: 'transparent',
                              border: 'none',
                              padding: '0.5rem 0.75rem',
                              color: 'var(--color-text)',
                              textAlign: 'left',
                              cursor: 'pointer',
                              borderRadius: '6px',
                              fontSize: '0.85rem'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                          >
                            Edit Document
                          </button>
                        )}
                        
                        {doc.status !== 'signed' && doc.status !== 'filed' && (
                          <button
                            onClick={() => { onLink?.(doc); setMenuOpen(null); }}
                            style={{
                              width: '100%',
                              background: 'transparent',
                              border: 'none',
                              padding: '0.5rem 0.75rem',
                              color: 'var(--color-text)',
                              textAlign: 'left',
                              cursor: 'pointer',
                              borderRadius: '6px',
                              fontSize: '0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                          >
                            <Link2 size={14} /> Link to Contract
                          </button>
                        )}
                        
                        {doc.status === 'draft' && (
                          <button
                            onClick={() => { onDelete?.(doc); setMenuOpen(null); }}
                            style={{
                              width: '100%',
                              background: 'transparent',
                              border: 'none',
                              padding: '0.5rem 0.75rem',
                              color: '#ff6b6b',
                              textAlign: 'left',
                              cursor: 'pointer',
                              borderRadius: '6px',
                              fontSize: '0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 107, 107, 0.1)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default LegalDocumentsList;

