import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Mail, CheckCircle, AlertCircle, Loader, ArrowRight } from 'lucide-react';
import { GovAuthService } from '../services/govAuth';

// Dev mode: bypass auth in development
const DEV_MODE = import.meta.env.DEV && import.meta.env.VITE_GOV_DEV_BYPASS !== 'false';

export default function GovLogin() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenFromUrl = useMemo(() => searchParams.get('token'), [searchParams]);
  const emailFromUrl = useMemo(() => searchParams.get('email'), [searchParams]);

  const [email, setEmail] = useState(emailFromUrl || '');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | verifying | success | error
  const [error, setError] = useState('');
  const [devLink, setDevLink] = useState(null);

  // If already logged in, go straight to the dashboard
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      // Dev mode: auto-redirect to dashboard
      if (DEV_MODE) {
        navigate('/gov/dashboard');
        return;
      }
      if (tokenFromUrl && emailFromUrl) return; // verifying flow handles redirect
      const user = await GovAuthService.checkSession();
      if (!mounted) return;
      if (user) navigate('/gov/dashboard');
    };
    check();
    return () => {
      mounted = false;
    };
  }, [navigate, tokenFromUrl, emailFromUrl]);

  // Handle magic link verification if token/email are present in URL
  useEffect(() => {
    let mounted = true;

    const verify = async () => {
      if (!tokenFromUrl || !emailFromUrl) return;

      setStatus('verifying');
      setError('');
      setDevLink(null);

      try {
        const result = await GovAuthService.verifyLogin(emailFromUrl, tokenFromUrl);
        if (!mounted) return;

        if (result?.success) {
          setStatus('success');
          setTimeout(() => navigate('/gov/dashboard'), 1200);
        } else {
          setStatus('error');
          setError(result?.error || 'Verification failed. Please request a new login link.');
        }
      } catch {
        if (!mounted) return;
        setStatus('error');
        setError('Verification failed. Please request a new login link.');
      }
    };

    verify();
    return () => {
      mounted = false;
    };
  }, [tokenFromUrl, emailFromUrl, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('sending');
    setError('');
    setDevLink(null);

    try {
      const result = await GovAuthService.requestMagicLink(email.trim());
      if (result?.success) {
        setStatus('sent');
        if (result.devLink) setDevLink(result.devLink);
      } else {
        setStatus('error');
        setError(result?.error || 'Failed to send login link.');
      }
    } catch {
      setStatus('error');
      setError('Failed to send login link. Please check your network and try again.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
        color: 'var(--color-text)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border)',
          borderRadius: '20px',
          padding: '40px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.55)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: 'rgba(207, 181, 59, 0.12)',
              border: '1px solid rgba(207, 181, 59, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Shield size={20} color="#cfb53b" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem', letterSpacing: '0.5px' }}>
              Government Regulator Portal
            </h1>
            <p style={{ margin: '6px 0 0', color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
              Secure access via magic link (approved emails only).
            </p>
          </div>
        </div>

        {status === 'verifying' && (
          <div style={styles.statusBox}>
            <Loader size={18} className="spin" />
            <span>Verifying login link...</span>
          </div>
        )}

        {status === 'success' && (
          <div style={{ ...styles.statusBox, borderColor: 'rgba(76, 175, 80, 0.35)' }}>
            <CheckCircle size={18} color="#4caf50" />
            <span>Verified. Redirecting to dashboard...</span>
          </div>
        )}

        {status === 'sent' && (
          <div style={{ ...styles.statusBox, borderColor: 'rgba(207, 181, 59, 0.35)' }}>
            <CheckCircle size={18} color="#cfb53b" />
            <span>Login link sent. Check your email.</span>
          </div>
        )}

        {status === 'error' && error && (
          <div style={{ ...styles.statusBox, borderColor: 'rgba(255, 107, 107, 0.35)' }}>
            <AlertCircle size={18} color="#ff6b6b" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} style={{ marginTop: '18px' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', opacity: 0.85, marginBottom: '8px' }}>
            Approved email address
          </label>
          <div style={{ position: 'relative', marginBottom: '14px' }}>
            <Mail
              size={16}
              color="rgba(255,255,255,0.55)"
              style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@agency.gov"
              autoComplete="email"
              style={{
                width: '100%',
                padding: '14px 14px 14px 42px',
                borderRadius: '14px',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
                outline: 'none',
                fontSize: '1rem',
              }}
              disabled={status === 'sending' || status === 'verifying'}
            />
          </div>

          <button
            type="submit"
            disabled={!email.trim() || status === 'sending' || status === 'verifying'}
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: '14px',
              border: 'none',
              cursor: !email.trim() || status === 'sending' || status === 'verifying' ? 'not-allowed' : 'pointer',
              background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
              color: '#0a0a0a',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              opacity: status === 'sending' ? 0.85 : 1,
            }}
          >
            {status === 'sending' ? (
              <>
                <Loader size={18} className="spin" />
                Sending...
              </>
            ) : (
              <>
                Send Login Link <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {devLink && (
          <div style={{ marginTop: '16px', padding: '12px 14px', borderRadius: '14px', background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <p style={{ margin: 0, opacity: 0.8, fontSize: '0.9rem' }}>Dev link:</p>
            <a href={devLink} style={{ color: '#cfb53b', wordBreak: 'break-all', fontSize: '0.9rem' }}>
              {devLink}
            </a>
          </div>
        )}

        <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ color: 'var(--color-text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>
            ← Back to HEIR
          </Link>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Restricted Access</span>
        </div>

        <style>{`
          .spin { animation: spin 1s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    </div>
  );
}

const styles = {
  statusBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    fontSize: '0.95rem',
    opacity: 0.95,
  },
};


