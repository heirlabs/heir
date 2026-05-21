import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { API } from '../config';
import { ethers } from 'ethers';
import { ShieldCheck, Mail, Wallet, AlertCircle, CheckCircle, ExternalLink } from 'lucide-react';

function Claim() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');
  const contractAddress = searchParams.get('contract');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [claim, setClaim] = useState(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  // Load claim details on mount
  useEffect(() => {
    if (!token) {
      setError('Missing verification token');
      setLoading(false);
      return;
    }

    loadClaimDetails();
  }, [token]);

  const loadClaimDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API.URL}/api/oracle/email/verify-token/${token}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Failed to load claim details');
      }

      setClaim(data.data);

      // If already verified, show success state
      if (data.data.verified) {
        setVerified(true);
        setWalletAddress(data.data.walletAddress);
      }
    } catch (err) {
      console.error('[Claim] Load error:', err);
      setError(err.message || 'Failed to load claim details');
    } finally {
      setLoading(false);
    }
  };

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask or another Web3 wallet to continue');
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);

      if (accounts && accounts.length > 0) {
        setWalletAddress(accounts[0]);
      }
    } catch (err) {
      console.error('[Claim] Wallet connection error:', err);
      alert('Failed to connect wallet: ' + err.message);
    }
  };

  const generateWallet = () => {
    const wallet = ethers.Wallet.createRandom();
    setWalletAddress(wallet.address);

    // Show the private key in a secure way
    const confirmSave = window.confirm(
      `⚠️ CRITICAL: Save your private key securely!\n\n` +
      `Private Key: ${wallet.privateKey}\n\n` +
      `Mnemonic Phrase: ${wallet.mnemonic.phrase}\n\n` +
      `NEVER share these with anyone. Write them down on paper and store safely.\n\n` +
      `Click OK if you have saved this information securely.`
    );

    if (!confirmSave) {
      setWalletAddress('');
      alert('Wallet generation cancelled. You can generate a new wallet anytime.');
    }
  };

  const completeVerification = async () => {
    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      alert('Please enter a valid Ethereum wallet address');
      return;
    }

    try {
      setVerifying(true);
      setError(null);

      const response = await fetch(`${API.URL}/api/oracle/email/complete-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          walletAddress
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Verification failed');
      }

      setVerified(true);
      setClaim(data.data);
      alert('✅ Email verified successfully! You can now claim your inheritance when the conditions are met.');
    } catch (err) {
      console.error('[Claim] Verification error:', err);
      setError(err.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ padding: '3rem', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto' }}></div>
        <p style={{ marginTop: '1rem', color: 'var(--color-text-secondary)' }}>
          Loading claim details...
        </p>
      </div>
    );
  }

  if (error && !claim) {
    return (
      <div className="page-container" style={{ padding: '3rem', maxWidth: '600px', margin: '0 auto' }}>
        <div style={{
          background: 'rgba(244, 67, 54, 0.1)',
          border: '1px solid rgba(244, 67, 54, 0.3)',
          borderRadius: '12px',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <AlertCircle size={48} color="#f44336" style={{ marginBottom: '1rem' }} />
          <h2 style={{ marginBottom: '1rem' }}>Verification Failed</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
            {error}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Return Home
          </button>
        </div>
      </div>
    );
  }

  if (verified) {
    return (
      <div className="page-container" style={{ padding: '3rem', maxWidth: '700px', margin: '0 auto' }}>
        <div style={{
          background: 'rgba(76, 175, 80, 0.1)',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '12px',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <CheckCircle size={64} color="#4caf50" style={{ marginBottom: '1.5rem' }} />
          <h1 style={{ marginBottom: '1rem' }}>Email Verified Successfully!</h1>

          <div style={{
            background: 'var(--color-bg-secondary)',
            borderRadius: '8px',
            padding: '1.5rem',
            marginTop: '2rem',
            textAlign: 'left'
          }}>
            <p style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={20} />
              <strong>Email:</strong> {claim.email}
            </p>
            <p style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Wallet size={20} />
              <strong>Wallet:</strong>
              <span style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                {claim.walletAddress}
              </span>
            </p>
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={20} />
              <strong>Contract:</strong>
              <a
                href={`https://etherscan.io/address/${claim.contractAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontFamily: 'monospace', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                {claim.contractAddress.slice(0, 10)}...{claim.contractAddress.slice(-8)}
                <ExternalLink size={14} />
              </a>
            </p>
          </div>

          <div style={{
            background: 'rgba(33, 150, 243, 0.1)',
            border: '1px solid rgba(33, 150, 243, 0.3)',
            borderRadius: '8px',
            padding: '1.5rem',
            marginTop: '2rem',
            textAlign: 'left'
          }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>What's Next?</h3>
            <ol style={{ paddingLeft: '1.5rem', color: 'var(--color-text-secondary)', lineHeight: '1.8' }}>
              <li>Your email is now linked to the inheritance smart contract</li>
              <li>When the contract conditions are met (e.g., inactivity period expires), you'll be notified</li>
              <li>You can then claim your inheritance using the wallet address above</li>
              <li>Keep this verification email for your records</li>
            </ol>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => navigate('/')}
            style={{ marginTop: '2rem' }}
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  // Unverified state - need to connect/generate wallet
  return (
    <div className="page-container" style={{ padding: '3rem', maxWidth: '700px', margin: '0 auto' }}>
      <div className="card" style={{ padding: '2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <ShieldCheck size={64} color="var(--color-accent)" style={{ marginBottom: '1rem' }} />
          <h1 style={{ marginBottom: '0.5rem' }}>Verify Your Inheritance Claim</h1>
          <p style={{ color: 'var(--color-text-secondary)' }}>
            You've been named as a beneficiary in a digital inheritance contract
          </p>
        </div>

        {claim && (
          <div style={{
            background: 'var(--color-bg-secondary)',
            borderRadius: '8px',
            padding: '1.5rem',
            marginBottom: '2rem'
          }}>
            <p style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={18} />
              <strong>Your Email:</strong> {claim.email}
            </p>
            <p style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} />
              <strong>Contract:</strong>
              <span style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                {claim.contractAddress.slice(0, 10)}...{claim.contractAddress.slice(-8)}
              </span>
            </p>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '1rem' }}>
              Verification expires: {new Date(claim.expiresAt).toLocaleDateString()}
            </p>
          </div>
        )}

        <div style={{
          background: 'rgba(255, 193, 7, 0.1)',
          border: '1px solid rgba(255, 193, 7, 0.3)',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '2rem'
        }}>
          <p style={{ fontSize: '0.95rem', lineHeight: '1.6' }}>
            <strong>⚠️ Required Step:</strong> To complete verification and enable inheritance claims,
            you need to provide a cryptocurrency wallet address. You can either connect an existing wallet
            or generate a new one.
          </p>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            Wallet Address
          </label>
          <input
            type="text"
            placeholder="0x..."
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-secondary)',
              fontFamily: 'monospace',
              fontSize: '0.9rem'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <button
            className="btn btn-secondary"
            onClick={connectWallet}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <Wallet size={18} />
            Connect Wallet
          </button>
          <button
            className="btn btn-secondary"
            onClick={generateWallet}
            style={{ flex: 1 }}
          >
            Generate New Wallet
          </button>
        </div>

        <button
          className="btn btn-primary"
          onClick={completeVerification}
          disabled={!walletAddress || verifying}
          style={{ width: '100%', padding: '0.75rem' }}
        >
          {verifying ? 'Verifying...' : 'Complete Verification'}
        </button>

        {error && (
          <div style={{
            background: 'rgba(244, 67, 54, 0.1)',
            border: '1px solid rgba(244, 67, 54, 0.3)',
            borderRadius: '6px',
            padding: '1rem',
            marginTop: '1rem',
            color: '#f44336'
          }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

export default Claim;
