import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Send, User, Mail, Plus, Trash2, CheckCircle, 
  Clock, AlertCircle, ArrowLeft, RefreshCw 
} from 'lucide-react';
import { OpenSignService } from '../../services/opensign';
import { LegalDocumentsService } from '../../services/legalDocuments';
import { rateLimitedApiCall, pollingRateLimiter } from '../../utils/rateLimit';

const SIGNER_ROLES = [
  { value: 'testator', label: 'Testator (You)' },
  { value: 'witness', label: 'Witness' },
  { value: 'notary', label: 'Notary' },
  { value: 'executor', label: 'Executor' },
  { value: 'beneficiary', label: 'Beneficiary' }
];

function SignatureFlow({ document: docProp, onComplete, onCancel }) {
  const navigate = useNavigate();
  const { documentId } = useParams();
  
  const [document, setDocument] = useState(docProp || null);
  const [signers, setSigners] = useState([
    { id: 1, email: '', name: '', role: 'testator' }
  ]);
  const [isLoading, setIsLoading] = useState(!docProp);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [status, setStatus] = useState(null);

  const loadDocument = async () => {
    setIsLoading(true);
    try {
      const doc = await LegalDocumentsService.getDocument(documentId);
      setDocument(doc);
      
      // Pre-fill signers if document already has them
      if (doc.signers?.length > 0) {
        setSigners(doc.signers.map((s, i) => ({ 
          id: i + 1, 
          email: s.email, 
          name: s.name, 
          role: s.role,
          status: s.status,
          signedAt: s.signedAt
        })));
      }
    } catch (err) {
      setError(err.message || 'Failed to load document');
    } finally {
      setIsLoading(false);
    }
  };

  const loadStatus = useCallback(async () => {
    const cacheKey = `signature-status-${documentId}`;
    
    try {
      await rateLimitedApiCall(
        cacheKey,
        async () => {
          const statusData = await OpenSignService.getSignatureStatus(documentId);
          setStatus(statusData);
          
          // Update signers with latest status
          if (statusData.signers) {
            setSigners(prev => prev.map(signer => {
              const updatedSigner = statusData.signers.find(s => s.email === signer.email);
              return updatedSigner ? { ...signer, ...updatedSigner } : signer;
            }));
          }

          // Check if all signed
          if (statusData.status === 'signed') {
            setDocument(prev => ({ ...prev, status: 'signed' }));
            setSuccess(true);
          }
        },
        pollingRateLimiter
      );
    } catch (err) {
      // If rate limited, silently skip
      if (!err.message?.includes('Rate limited')) {
        console.error('Failed to load status:', err);
      }
    }
  }, [documentId]);

  // Load document if not provided as prop
  useEffect(() => {
    if (!docProp && documentId) {
      loadDocument();
    }
  }, [documentId, docProp]);

  // Poll for status if document is pending signature
  useEffect(() => {
    let interval;
    if (document?.status === 'pending_signature') {
      loadStatus();
      interval = setInterval(loadStatus, 120000); // Poll every 2 minutes (reduced from 30s to prevent rate limiting)
    }
    return () => clearInterval(interval);
  }, [document?.status, loadStatus]);

  const addSigner = () => {
    setSigners(prev => [
      ...prev,
      { id: Date.now(), email: '', name: '', role: 'witness' }
    ]);
  };

  const updateSigner = (id, field, value) => {
    setSigners(prev => prev.map(s => 
      s.id === id ? { ...s, [field]: value } : s
    ));
  };

  const removeSigner = (id) => {
    if (signers.length <= 1) return;
    setSigners(prev => prev.filter(s => s.id !== id));
  };

  const validateSigners = () => {
    for (const signer of signers) {
      if (!signer.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signer.email)) {
        setError('Please enter a valid email for all signers');
        return false;
      }
      if (!signer.name.trim()) {
        setError('Please enter a name for all signers');
        return false;
      }
    }
    setError(null);
    return true;
  };

  const handleSendForSignature = async () => {
    if (!validateSigners()) return;

    setIsSending(true);
    setError(null);

    try {
      const result = await OpenSignService.createSignatureRequest(
        documentId || document.id,
        signers.map(s => ({
          email: s.email,
          name: s.name,
          role: s.role
        }))
      );

      setSuccess(true);
      setDocument(prev => ({ ...prev, status: 'pending_signature' }));

      // Notify parent
      onComplete?.({ ...document, status: 'pending_signature' });
    } catch (err) {
      setError(err.message || 'Failed to send document for signature');
    } finally {
      setIsSending(false);
    }
  };

  const handleResend = async (signerEmail) => {
    try {
      await OpenSignService.resendSignatureRequest(documentId, signerEmail);
      alert(`Reminder sent to ${signerEmail}`);
    } catch (err) {
      setError(err.message || 'Failed to resend signature request');
    }
  };

  const handleCancel = async () => {
    if (document?.status === 'pending_signature') {
      if (!window.confirm('Are you sure you want to cancel this signature request?')) {
        return;
      }
      try {
        await OpenSignService.cancelSignatureRequest(documentId);
      } catch (err) {
        console.error('Failed to cancel:', err);
      }
    }
    onCancel?.();
    navigate('/legal-documents');
  };

  const inputStyle = {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none'
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <RefreshCw size={32} color="#cfb53b" style={{ animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Success state - either explicitly set via polling or document was already signed
  if (document?.status === 'signed') {
    return (
      <div style={{
        background: 'rgba(76, 175, 80, 0.1)',
        border: '1px solid rgba(76, 175, 80, 0.3)',
        borderRadius: '16px',
        padding: '3rem',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(76, 175, 80, 0.2)',
          width: 'fit-content',
          padding: '1.5rem',
          borderRadius: '50%',
          margin: '0 auto 1.5rem'
        }}>
          <CheckCircle size={48} color="#4caf50" />
        </div>
        <h2 style={{ color: '#4caf50', marginBottom: '0.5rem' }}>Document Signed!</h2>
        <p style={{ opacity: 0.7, marginBottom: '2rem' }}>
          All parties have signed the document. You can now download the signed copy.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <button
            onClick={() => navigate('/legal-documents')}
            style={{
              background: '#4caf50',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '25px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Back to Documents
          </button>
        </div>
      </div>
    );
  }

  // Pending signature status view
  if (document?.status === 'pending_signature') {
    return (
      <div>
        <div style={{
          background: 'rgba(255, 152, 0, 0.1)',
          border: '1px solid rgba(255, 152, 0, 0.3)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <Clock size={24} color="#ff9800" />
            <h3 style={{ margin: 0, color: '#ff9800' }}>Awaiting Signatures</h3>
          </div>
          <p style={{ opacity: 0.7, margin: 0 }}>
            This document has been sent for signature. Signers will receive an email with instructions.
          </p>
        </div>

        <h3 style={{ marginBottom: '1rem' }}>Signature Status</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {signers.map(signer => (
            <div 
              key={signer.id}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '10px',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  background: signer.status === 'signed' 
                    ? 'rgba(76, 175, 80, 0.2)' 
                    : 'rgba(255, 152, 0, 0.2)',
                  padding: '0.5rem',
                  borderRadius: '8px'
                }}>
                  {signer.status === 'signed' 
                    ? <CheckCircle size={18} color="#4caf50" />
                    : <Clock size={18} color="#ff9800" />
                  }
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '500' }}>{signer.name}</p>
                  <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.6 }}>
                    {signer.email} • {SIGNER_ROLES.find(r => r.value === signer.role)?.label || signer.role}
                  </p>
                </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {signer.status === 'signed' ? (
                  <span style={{ 
                    color: '#4caf50', 
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}>
                    <CheckCircle size={14} /> Signed
                  </span>
                ) : (
                  <button
                    onClick={() => handleResend(signer.email)}
                    style={{
                      background: 'rgba(255, 152, 0, 0.1)',
                      border: '1px solid rgba(255, 152, 0, 0.3)',
                      borderRadius: '6px',
                      padding: '0.4rem 0.75rem',
                      color: '#ff9800',
                      cursor: 'pointer',
                      fontSize: '0.8rem'
                    }}
                  >
                    Resend
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div style={{ 
          marginTop: '2rem', 
          display: 'flex', 
          gap: '1rem',
          justifyContent: 'center'
        }}>
          <button
            onClick={loadStatus}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '0.6rem 1rem',
              color: 'var(--color-text)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <RefreshCw size={16} /> Refresh Status
          </button>
          <button
            onClick={handleCancel}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255, 107, 107, 0.3)',
              borderRadius: '20px',
              padding: '0.6rem 1rem',
              color: '#ff6b6b',
              cursor: 'pointer'
            }}
          >
            Cancel Request
          </button>
        </div>
      </div>
    );
  }

  // Send for signature form
  return (
    <div>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        marginBottom: '1.5rem'
      }}>
        <button
          onClick={handleCancel}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: 0
          }}
        >
          <ArrowLeft size={20} /> Back
        </button>
      </div>

      <div style={{
        background: 'rgba(207, 181, 59, 0.05)',
        border: '1px solid rgba(207, 181, 59, 0.2)',
        borderRadius: '12px',
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <Send size={20} color="#cfb53b" />
          <h3 style={{ margin: 0 }}>Send for E-Signature</h3>
        </div>
        <p style={{ opacity: 0.7, margin: 0, fontSize: '0.9rem' }}>
          Add the people who need to sign this document. Each signer will receive an email with a secure link to sign electronically.
        </p>
      </div>

      {error && (
        <div style={{
          background: 'rgba(255, 107, 107, 0.1)',
          border: '1px solid rgba(255, 107, 107, 0.3)',
          borderRadius: '8px',
          padding: '0.75rem 1rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={18} color="#ff6b6b" />
          <span style={{ color: '#ff6b6b', fontSize: '0.9rem' }}>{error}</span>
        </div>
      )}

      <div style={{ marginBottom: '1.5rem' }}>
        <h4 style={{ marginBottom: '1rem' }}>Signers</h4>
        
        {signers.map((signer, index) => (
          <div 
            key={signer.id}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              padding: '1rem',
              marginBottom: '0.75rem'
            }}
          >
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '0.75rem'
            }}>
              <span style={{ fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={16} color="#cfb53b" /> Signer {index + 1}
              </span>
              {signers.length > 1 && (
                <button
                  onClick={() => removeSigner(signer.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(255, 107, 107, 0.7)',
                    cursor: 'pointer',
                    padding: '0.25rem'
                  }}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
              gap: '0.75rem' 
            }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', opacity: 0.6, marginBottom: '0.35rem' }}>
                  Name *
                </label>
                <input
                  type="text"
                  value={signer.name}
                  onChange={(e) => updateSigner(signer.id, 'name', e.target.value)}
                  placeholder="Full Name"
                  style={inputStyle}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', opacity: 0.6, marginBottom: '0.35rem' }}>
                  Email *
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail 
                    size={16} 
                    style={{ 
                      position: 'absolute', 
                      left: '0.75rem', 
                      top: '50%', 
                      transform: 'translateY(-50%)',
                      color: 'var(--color-text-subtle)'
                    }} 
                  />
                  <input
                    type="email"
                    value={signer.email}
                    onChange={(e) => updateSigner(signer.id, 'email', e.target.value)}
                    placeholder="email@example.com"
                    style={{ ...inputStyle, paddingLeft: '2.25rem' }}
                  />
                </div>
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', opacity: 0.6, marginBottom: '0.35rem' }}>
                  Role
                </label>
                <select
                  value={signer.role}
                  onChange={(e) => updateSigner(signer.id, 'role', e.target.value)}
                  style={inputStyle}
                >
                  {SIGNER_ROLES.map(role => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
        
        <button
          onClick={addSigner}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            background: 'transparent',
            border: '1px dashed var(--color-border)',
            borderRadius: '8px',
            padding: '0.75rem',
            color: 'var(--color-text-muted)',
            cursor: 'pointer',
            width: '100%',
            marginTop: '0.5rem'
          }}
        >
          <Plus size={18} /> Add Another Signer
        </button>
      </div>

      <div style={{ 
        display: 'flex', 
        gap: '1rem',
        justifyContent: 'flex-end',
        paddingTop: '1rem',
        borderTop: '1px solid var(--color-border)'
      }}>
        <button
          onClick={handleCancel}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border)',
            borderRadius: '25px',
            padding: '0.75rem 1.5rem',
            color: 'var(--color-text)',
            cursor: 'pointer'
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleSendForSignature}
          disabled={isSending}
          style={{
            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: 'black',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: '25px',
            fontWeight: 'bold',
            cursor: isSending ? 'not-allowed' : 'pointer',
            opacity: isSending ? 0.7 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Send size={18} /> {isSending ? 'Sending...' : 'Send for Signature'}
        </button>
      </div>
    </div>
  );
}

export default SignatureFlow;

