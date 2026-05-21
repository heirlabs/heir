import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GovAuthService } from '../../services/govAuth';

// Dev mode: bypass auth in development
const DEV_MODE = import.meta.env.DEV && import.meta.env.VITE_GOV_DEV_BYPASS !== 'false';

export default function GovProtectedRoute({ children }) {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      // Dev mode bypass
      if (DEV_MODE) {
        if (!mounted) return;
        setIsAuthorized(true);
        setChecking(false);
        return;
      }

      try {
        const user = await GovAuthService.checkSession();
        if (!mounted) return;
        if (!user) {
          navigate('/gov');
          return;
        }
        setIsAuthorized(true);
      } catch {
        if (!mounted) return;
        setIsAuthorized(false);
        navigate('/gov');
      } finally {
        if (mounted) setChecking(false);
      }
    };

    check();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  if (checking) {
    return (
      <div
        style={{
          height: '100vh',
          background: 'var(--color-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            width: '50px',
            height: '50px',
            border: '3px solid rgba(207, 181, 59, 0.3)',
            borderTopColor: '#cfb53b',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        ></div>
        <p style={{ color: '#cfb53b', marginTop: '20px', fontSize: '1.1rem' }}>Loading...</p>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (!isAuthorized) return null;
  return children;
}


