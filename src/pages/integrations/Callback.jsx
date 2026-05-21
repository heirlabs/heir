import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

/**
 * OAuth Callback Handler
 * Handles the redirect after OAuth authentication
 */
export default function IntegrationCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('processing');

  useEffect(() => {
    const success = searchParams.get('success') === 'true';
    const error = searchParams.get('error');
    const provider = searchParams.get('provider');

    if (success) {
      setStatus('success');
      // Redirect to settings after a brief delay
      setTimeout(() => {
        navigate(`/integrations/settings/${provider || ''}`);
      }, 2000);
    } else if (error) {
      setStatus('error');
    } else {
      setStatus('processing');
    }
  }, [searchParams, navigate]);

  const errorMessage = searchParams.get('error');
  const provider = searchParams.get('provider');

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div className="max-w-md w-full mx-4">
        <div className="rounded-2xl p-8 text-center" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          {status === 'processing' && (
            <>
              <Loader2 className="w-16 h-16 text-[#cfb53b] animate-spin mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Processing...</h2>
              <p style={{ color: 'var(--color-text-muted)' }}>Completing your connection</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Connected!</h2>
              <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
                {provider ? `Your ${provider} integration is now connected.` : 'Your integration is now connected.'}
              </p>
              <p className="text-sm" style={{ color: 'var(--color-text-subtle)' }}>Redirecting to settings...</p>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Connection Failed</h2>
              <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
                {getErrorMessage(errorMessage)}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => navigate('/integrations/marketplace')}
                  className="px-4 py-2 rounded-lg transition-colors"
                  style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}
                >
                  Back to Marketplace
                </button>
                <button
                  onClick={() => navigate(`/integrations/settings/${provider || ''}`)}
                  className="px-4 py-2 bg-[#cfb53b] hover:bg-[#d4be4f] text-black rounded-lg font-medium transition-colors"
                >
                  Try Again
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function getErrorMessage(error) {
  const messages = {
    invalid_state: 'The authentication session expired. Please try again.',
    provider_mismatch: 'There was a mismatch in the authentication flow. Please try again.',
    connection_not_found: 'The connection was not found. Please install the integration first.',
    connector_not_found: 'This integration is not available at the moment.',
    token_exchange_failed: 'Failed to complete the authentication. Please try again.',
    access_denied: 'Access was denied. You may need to grant additional permissions.'
  };

  return messages[error] || 'An error occurred during authentication. Please try again.';
}
