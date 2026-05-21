/**
 * Logto Test Page
 * 
 * A dedicated page for testing Logto authentication in production.
 * Access at /logto-test
 * 
 * This page allows:
 * - Viewing Logto configuration status
 * - Testing email verification flow
 * - Testing social sign-in flows
 * - Viewing debug information
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthFeatureFlags } from '../config/authFeatureFlags';
import { LogtoAuthService } from '../services/logtoAuth';
import { VaultService } from '../services/vault';

export default function LogtoTest() {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [user, setUser] = useState(null);
  const [logs, setLogs] = useState([]);

  // Add log entry
  const log = (msg, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, msg, type }]);
    console.log(`[LogtoTest] ${msg}`);
  };

  // Load configuration on mount
  useEffect(() => {
    const cfg = AuthFeatureFlags.getConfig();
    setConfig(cfg);
    log('Configuration loaded');
    
    // Check current auth status
    VaultService.checkSession().then(u => {
      if (u) {
        setUser(u);
        log(`Already authenticated as: ${u.email}`, 'success');
      }
    }).catch(e => {
      log(`Session check failed: ${e.message}`, 'error');
    });
  }, []);

  // Initialize Logto sign-in and send code
  const handleSendCode = async () => {
    if (!email) {
      setMessage('Please enter an email address');
      return;
    }

    setStatus('loading');
    setMessage('');
    
    try {
      log(`Initializing sign-in for: ${email}`);
      
      // Initialize sign-in interaction
      await LogtoAuthService.initSignIn();
      log('Sign-in interaction initialized');
      
      // Send verification code
      await LogtoAuthService.sendVerificationCode(email);
      log('Verification code sent', 'success');
      
      setCodeSent(true);
      setStatus('code_sent');
      setMessage('Verification code sent! Check your email.');
    } catch (error) {
      log(`Error: ${error.message}`, 'error');
      setStatus('error');
      setMessage(error.message || 'Failed to send code');
    }
  };

  // Verify code and complete sign-in
  const handleVerifyCode = async () => {
    if (!code || code.length !== 6) {
      setMessage('Please enter the 6-digit code');
      return;
    }

    setStatus('loading');
    setMessage('');
    
    try {
      log(`Verifying code for: ${email}`);
      
      // This will redirect to callback on success
      await LogtoAuthService.verifyCode(email, code);
      
      log('Code verified, redirecting...', 'success');
      setStatus('success');
      setMessage('Sign-in successful! Redirecting...');
    } catch (error) {
      log(`Verification error: ${error.message}`, 'error');
      setStatus('error');
      setMessage(error.message || 'Invalid code');
    }
  };

  // Social sign-in
  const handleSocialSignIn = async (provider) => {
    setStatus('loading');
    setMessage('');
    
    try {
      log(`Starting ${provider} sign-in`);
      await LogtoAuthService.initSocialSignIn(provider);
      // Will redirect to provider
    } catch (error) {
      log(`Social sign-in error: ${error.message}`, 'error');
      setStatus('error');
      setMessage(error.message || 'Failed to start social sign-in');
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      log('Logging out...');
      AuthFeatureFlags.clearActiveProvider();
      await VaultService.logout();
      setUser(null);
      log('Logged out', 'success');
    } catch (error) {
      log(`Logout error: ${error.message}`, 'error');
    }
  };

  // Force enable Logto for testing (sets beta email)
  const handleForceEnable = () => {
    if (email) {
      localStorage.setItem('heir_email', email.toLowerCase());
      localStorage.setItem('heir_auth_provider', 'logto');
      setConfig(AuthFeatureFlags.getConfig());
      log(`Forced Logto for email: ${email}`, 'success');
    }
  };

  return (
    <div className="min-h-screen p-6" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#cfb53b] mb-2">Logto Test Page</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Test Logto authentication integration</p>
        </div>

        {/* Configuration Status */}
        <div className="rounded-xl p-6 mb-6" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
          <h2 className="text-xl font-semibold mb-4">Configuration Status</h2>
          {config ? (
            <div className="space-y-2 font-mono text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Logto Enabled:</span>
                <span className={config.isLogtoEnabled ? 'text-green-400' : 'text-red-400'}>
                  {config.isLogtoEnabled ? 'YES' : 'NO'}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Logto Configured:</span>
                <span className={config.isLogtoConfigured ? 'text-green-400' : 'text-red-400'}>
                  {config.isLogtoConfigured ? 'YES' : 'NO'}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Auth Provider:</span>
                <span className="text-blue-400">{config.authProvider}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Rollout %:</span>
                <span>{config.rolloutPercentage}%</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Beta Emails:</span>
                <span>{config.betaEmailsCount}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Active Provider:</span>
                <span className="text-[#cfb53b]">{config.activeProvider}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-text-muted)' }}>Endpoint:</span>
                <span className="text-xs">{config.logtoEndpoint}</span>
              </div>
            </div>
          ) : (
            <div style={{ color: 'var(--color-text-subtle)' }}>Loading configuration...</div>
          )}
        </div>

        {/* Current User */}
        {user && (
          <div className="bg-green-900/30 border border-green-500/50 rounded-xl p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-green-400">Authenticated</h2>
            <div className="space-y-2 font-mono text-sm">
              <div>Email: {user.email}</div>
              <div>ID: {user._id}</div>
              <div>Logto ID: {user.logtoId || 'Not linked'}</div>
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        )}

        {/* Email Sign-In Test */}
        {!user && (
          <div className="rounded-xl p-6 mb-6" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
            <h2 className="text-xl font-semibold mb-4">Email Sign-In Test</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-1" style={{ color: 'var(--color-text-muted)' }}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 rounded-lg focus:border-[#cfb53b] focus:outline-none"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                  disabled={codeSent}
                />
              </div>

              {codeSent && (
                <div>
                  <label className="block text-sm mb-1" style={{ color: 'var(--color-text-muted)' }}>Verification Code</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full px-4 py-3 rounded-lg focus:border-[#cfb53b] focus:outline-none text-center text-2xl tracking-widest"
                    style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                    maxLength={6}
                  />
                </div>
              )}

              {message && (
                <div className={`p-3 rounded-lg ${
                  status === 'error' ? 'bg-red-900/30 text-red-400' :
                  status === 'success' ? 'bg-green-900/30 text-green-400' :
                  'bg-blue-900/30 text-blue-400'
                }`}>
                  {message}
                </div>
              )}

              <div className="flex gap-3">
                {!codeSent ? (
                  <>
                    <button
                      onClick={handleSendCode}
                      disabled={status === 'loading' || !config?.isLogtoConfigured}
                      className="flex-1 px-4 py-3 bg-[#cfb53b] text-black font-semibold rounded-lg hover:bg-[#b8a235] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {status === 'loading' ? 'Sending...' : 'Send Verification Code'}
                    </button>
                    <button
                      onClick={handleForceEnable}
                      disabled={!email}
                      className="px-4 py-3 rounded-lg transition-colors text-sm hover:opacity-80"
                      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                      title="Force Logto for this email"
                    >
                      Force Enable
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleVerifyCode}
                      disabled={status === 'loading' || code.length !== 6}
                      className="flex-1 px-4 py-3 bg-[#cfb53b] text-black font-semibold rounded-lg hover:bg-[#b8a235] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {status === 'loading' ? 'Verifying...' : 'Verify Code'}
                    </button>
                    <button
                      onClick={() => { setCodeSent(false); setCode(''); setMessage(''); }}
                      className="px-4 py-3 rounded-lg transition-colors hover:opacity-80"
                      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                    >
                      Reset
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Social Sign-In Test */}
        {!user && config?.isLogtoConfigured && (
          <div className="rounded-xl p-6 mb-6" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
            <h2 className="text-xl font-semibold mb-4">Social Sign-In Test</h2>
            <div className="flex gap-3">
              <button
                onClick={() => handleSocialSignIn('google')}
                className="flex-1 px-4 py-3 bg-white text-black font-medium rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>
              <button
                onClick={() => handleSocialSignIn('apple')}
                className="flex-1 px-4 py-3 bg-black border border-gray-600 text-white font-medium rounded-lg hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                </svg>
                Apple
              </button>
              <button
                onClick={() => handleSocialSignIn('twitter')}
                className="flex-1 px-4 py-3 bg-black border border-gray-600 text-white font-medium rounded-lg hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                X
              </button>
            </div>
          </div>
        )}

        {/* Debug Logs */}
        <div className="rounded-xl p-6" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>
          <h2 className="text-xl font-semibold mb-4">Debug Logs</h2>
          <div className="rounded-lg p-4 h-64 overflow-y-auto font-mono text-xs" style={{ background: 'var(--color-surface)' }}>
            {logs.length === 0 ? (
              <div style={{ color: 'var(--color-text-subtle)' }}>No logs yet...</div>
            ) : (
              logs.map((entry, i) => (
                <div key={i} className={`mb-1 ${
                  entry.type === 'error' ? 'text-red-400' :
                  entry.type === 'success' ? 'text-green-400' :
                  ''
                }`}>
                  <span style={{ color: 'var(--color-text-subtle)' }}>[{entry.timestamp}]</span> {entry.msg}
                </div>
              ))
            )}
          </div>
          <button
            onClick={() => setLogs([])}
            className="mt-3 text-sm"
            style={{ color: 'var(--color-text-subtle)' }}
          >
            Clear logs
          </button>
        </div>

        {/* Back to Home */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/')}
            className="transition-colors"
            style={{ color: 'var(--color-text-muted)' }}
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
