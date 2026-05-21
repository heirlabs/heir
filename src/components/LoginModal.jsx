import React, { useState } from 'react';
import { X, Mail, ArrowRight } from 'lucide-react';
import { VaultService } from '../services/vault';
import { useNavigate } from 'react-router-dom';

export default function LoginModal({ isOpen, onClose }) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [devLink, setDevLink] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const result = await VaultService.requestMagicLink(email);
      if (result.success) {
        setEmailSent(true);
        if (result.devLink) {
          setDevLink(result.devLink);
        }
      } else {
        // Backend returned a non-success response with an error message
        setError(result.error || 'Failed to send login link. Please try again.');
      }
    } catch (err) {
      console.error("Login request failed", err);

      // Map technical errors to user-friendly messages
      let errorMessage = err?.message || 'Failed to send login link.';

      // Provide helpful context for common error scenarios
      if (errorMessage.includes('timed out') || errorMessage.includes('timeout')) {
        errorMessage = 'The request is taking too long. Please check your internet connection and try again.';
      } else if (errorMessage.includes('connect') || errorMessage.includes('network') || errorMessage.includes('Load failed')) {
        errorMessage = 'Unable to connect to our servers. Please check your internet connection.';
      } else if (errorMessage.includes('email') && errorMessage.includes('deliver')) {
        errorMessage = 'Unable to send email to this address. Please verify your email and try again.';
      } else if (errorMessage.includes('Server error') || errorMessage.includes('invalid response')) {
        errorMessage = 'Our servers are temporarily unavailable. Please try again in a few minutes.';
      }

      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--color-shadow-strong)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200
    }} onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <div style={{
        textAlign: 'left',
        padding: '2.5rem',
        background: 'var(--glass-surface-strong)',
        borderRadius: '24px',
        border: '1px solid var(--glass-border)',
        maxWidth: '500px',
        width: '90%',
        boxShadow: 'var(--glass-shadow-lg)',
        position: 'relative',
        backdropFilter: 'blur(var(--glass-blur-strong))'
      }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
          <X size={24} />
        </button>

        {!emailSent ? (
          <>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Get Started</h2>
              <p style={{ opacity: 0.7, lineHeight: '1.6' }}>
                Enter your email to receive a secure magic link. No password required.
              </p>
            </div>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {error && (
                <div style={{
                  padding: '0.75rem 1rem',
                  background: 'var(--color-error-bg)',
                  border: '1px solid var(--color-error)',
                  borderRadius: '8px',
                  color: 'var(--color-error-text)',
                  fontSize: '0.9rem'
                }}>
                  {error}
                </div>
              )}
              <div style={{ position: 'relative' }}>
                <Mail size={20} color="var(--color-text-subtle)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '1rem 1rem 1rem 3rem',
                    borderRadius: '12px',
                    border: '1px solid var(--color-border-strong)',
                    background: 'var(--color-surface)',
                    color: 'var(--color-text)',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '1rem',
                  borderRadius: '12px',
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  background: 'var(--color-accent)',
                  color: '#000000',
                  border: 'none',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem'
                }}
              >
                {isSubmitting ? 'Sending...' : <>Continue <ArrowRight size={20} /></>}
              </button>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)', textAlign: 'center' }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>Are you a beneficiary?</p>
                <button
                  type="button"
                  onClick={() => { onClose(); navigate('/beneficiary/dashboard'); }}
                  style={{ background: 'transparent', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%' }}
                >
                  Access Beneficiary Portal <ArrowRight size={14} />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{
              width: '60px', height: '60px', background: 'var(--color-success-bg)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem auto'
            }}>
              <Mail size={30} color="var(--color-success)" />
            </div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Check your inbox</h3>
            <p style={{ opacity: 0.8, marginBottom: '2rem', lineHeight: '1.6' }}>
              We've sent a magic link to <strong>{email}</strong>.<br />
              Click the link to sign in.
            </p>

            {/* Dev link removed */}

            <button
              onClick={() => { setEmailSent(false); setDevLink(null); setEmail(''); }}
              style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.9rem', marginTop: '1rem' }}
            >
              Use a different email
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

