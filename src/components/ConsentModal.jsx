import React, { useState } from 'react';
import { AlertTriangle, FileText, Shield, X } from 'lucide-react';
import { API } from '../config';

function ConsentModal({ isOpen, onClose, onAccept, userEmail }) {
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  if (!isOpen) return null;

  const handleAccept = async () => {
    if (!agreedToTerms || !agreedToPrivacy) {
      setShowWarning(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API.URL}/api/user/consent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          acceptedTerms: agreedToTerms,
          acceptedPrivacy: agreedToPrivacy
        })
      });

      if (response.ok) {
        onAccept();
      } else {
        console.error('Failed to update consent');
      }
    } catch (error) {
      console.error('Error updating consent:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecline = () => {
    setShowWarning(true);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)',
        border: '1px solid rgba(207, 181, 59, 0.3)',
        borderRadius: '20px',
        maxWidth: '600px',
        width: '100%',
        padding: '2rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        position: 'relative'
      }}>
        {/* Alpha Badge */}
        <div style={{
          position: 'absolute',
          top: '-12px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'linear-gradient(135deg, #cfb53b, #8b7914)',
          color: '#000',
          padding: '4px 20px',
          borderRadius: '20px',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          letterSpacing: '0.1em',
          textTransform: 'uppercase'
        }}>
          Alpha Release
        </div>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '60px',
            height: '60px',
            background: 'rgba(207, 181, 59, 0.2)',
            borderRadius: '50%',
            marginBottom: '1rem'
          }}>
            <Shield size={30} color="#cfb53b" />
          </div>
          <h2 style={{
            fontSize: '1.75rem',
            fontWeight: 'bold',
            marginBottom: '0.5rem',
            color: '#ffffff'
          }}>
            Welcome to Heir Alpha
          </h2>
          <p style={{
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: '0.95rem'
          }}>
            Before continuing, please review and accept our terms
          </p>
        </div>

        {/* Warning Box */}
        <div style={{
          background: 'rgba(255, 193, 7, 0.1)',
          border: '1px solid rgba(255, 193, 7, 0.3)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1.5rem',
          display: 'flex',
          gap: '0.75rem'
        }}>
          <AlertTriangle size={20} style={{ color: '#ffc107', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ color: '#ffc107', display: 'block', marginBottom: '0.25rem' }}>
              Alpha Version Notice
            </strong>
            <p style={{
              fontSize: '0.85rem',
              color: 'rgba(255, 255, 255, 0.8)',
              lineHeight: '1.4',
              margin: 0
            }}>
              This is an early alpha release. Features may change, and there may be bugs. 
              Use at your own risk and do not store critical assets without proper backups.
            </p>
          </div>
        </div>

        {/* Checkboxes */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            marginBottom: '1rem',
            cursor: 'pointer'
          }}>
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => {
                setAgreedToTerms(e.target.checked);
                setShowWarning(false);
              }}
              style={{
                width: '20px',
                height: '20px',
                marginTop: '2px',
                cursor: 'pointer',
                accentColor: '#cfb53b'
              }}
            />
            <div>
              <span style={{ color: '#ffffff', fontSize: '0.95rem' }}>
                I accept the{' '}
                <a 
                  href="https://heir.es/terms" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#cfb53b', textDecoration: 'underline' }}
                >
                  Terms of Service
                </a>
              </span>
              <p style={{
                fontSize: '0.8rem',
                color: 'rgba(255, 255, 255, 0.6)',
                marginTop: '0.25rem',
                margin: 0
              }}>
                Including alpha testing conditions and limitations
              </p>
            </div>
          </label>

          <label style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            cursor: 'pointer'
          }}>
            <input
              type="checkbox"
              checked={agreedToPrivacy}
              onChange={(e) => {
                setAgreedToPrivacy(e.target.checked);
                setShowWarning(false);
              }}
              style={{
                width: '20px',
                height: '20px',
                marginTop: '2px',
                cursor: 'pointer',
                accentColor: '#cfb53b'
              }}
            />
            <div>
              <span style={{ color: '#ffffff', fontSize: '0.95rem' }}>
                I accept the{' '}
                <a 
                  href="https://heir.es/privacy" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#cfb53b', textDecoration: 'underline' }}
                >
                  Privacy Policy
                </a>
              </span>
              <p style={{
                fontSize: '0.8rem',
                color: 'rgba(255, 255, 255, 0.6)',
                marginTop: '0.25rem',
                margin: 0
              }}>
                I understand how my data is collected and used
              </p>
            </div>
          </label>
        </div>

        {/* Warning Message */}
        {showWarning && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1rem',
            display: 'flex',
            gap: '0.75rem'
          }}>
            <AlertTriangle size={20} style={{ color: '#ef4444', flexShrink: 0 }} />
            <div>
              <strong style={{ color: '#ef4444', display: 'block', marginBottom: '0.25rem' }}>
                Access Restricted
              </strong>
              <p style={{
                fontSize: '0.85rem',
                color: 'rgba(255, 255, 255, 0.8)',
                margin: 0
              }}>
                You must accept both the Terms of Service and Privacy Policy to use Heir Alpha. 
                If you decline, you will be locked out until the production launch.
              </p>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center'
        }}>
          <button
            onClick={handleDecline}
            disabled={isSubmitting}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'rgba(255, 255, 255, 0.7)',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: '600',
              transition: 'all 0.2s',
              opacity: isSubmitting ? 0.5 : 1
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.1)';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            }}
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            disabled={isSubmitting || !agreedToTerms || !agreedToPrivacy}
            style={{
              padding: '0.75rem 2rem',
              background: agreedToTerms && agreedToPrivacy 
                ? 'linear-gradient(135deg, #cfb53b, #8b7914)'
                : 'rgba(100, 100, 100, 0.3)',
              color: agreedToTerms && agreedToPrivacy ? '#000' : 'rgba(255, 255, 255, 0.5)',
              border: 'none',
              borderRadius: '10px',
              cursor: agreedToTerms && agreedToPrivacy ? 'pointer' : 'not-allowed',
              fontSize: '0.95rem',
              fontWeight: '600',
              transition: 'all 0.2s',
              opacity: isSubmitting ? 0.5 : 1
            }}
          >
            {isSubmitting ? 'Processing...' : 'Accept & Continue'}
          </button>
        </div>

        {/* Footer */}
        <p style={{
          textAlign: 'center',
          fontSize: '0.75rem',
          color: 'rgba(255, 255, 255, 0.5)',
          marginTop: '1.5rem',
          marginBottom: 0
        }}>
          By continuing, you acknowledge that Heir is in alpha testing phase
        </p>
      </div>
    </div>
  );
}

export default ConsentModal;