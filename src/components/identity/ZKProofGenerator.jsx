import React, { useState, useCallback } from 'react';
import { Shield, Lock, CheckCircle, Loader, Copy, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { zkIdentityService } from '../../services/identity/zk-identity';

const CLAIM_TYPES = [
  { value: 'age', label: 'Age Verification', description: 'Prove you meet minimum age without revealing your age' },
  { value: 'jurisdiction', label: 'Jurisdiction', description: 'Prove residency in an allowed jurisdiction' },
  { value: 'identity_verification', label: 'Identity Verification', description: 'Prove identity claim without revealing details' },
  { value: 'attribute', label: 'Custom Attribute', description: 'Prove you possess a specific attribute' },
];

const ZKProofGenerator = ({ identity }) => {
  const [selectedClaim, setSelectedClaim] = useState('');
  const [claimParams, setClaimParams] = useState({});
  const [generating, setGenerating] = useState(false);
  const [proof, setProof] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);
  const [showRawProof, setShowRawProof] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = useCallback(async () => {
    if (!selectedClaim) {
      setError('Please select a claim type');
      return;
    }

    setGenerating(true);
    setError(null);
    setProof(null);
    setVerificationResult(null);

    const claim = {
      type: selectedClaim,
      ...claimParams,
    };

    const generated = await zkIdentityService.generateProof(
      { address: identity.address, displayName: identity.displayName },
      claim
    );

    setProof(generated);
    setGenerating(false);
  }, [selectedClaim, claimParams, identity]);

  const handleVerify = useCallback(async () => {
    if (!proof) return;

    setGenerating(true);
    setError(null);

    let result;
    switch (proof.claimType) {
      case 'age':
        result = await zkIdentityService.verifyAge(proof, claimParams.minAge || 18);
        break;
      case 'jurisdiction':
        result = await zkIdentityService.verifyJurisdiction(
          proof,
          (claimParams.jurisdictions || 'US,UK,EU').split(',').map(s => s.trim())
        );
        break;
      case 'attribute':
        result = await zkIdentityService.hasAttribute(proof, claimParams.attribute || 'verified');
        break;
      default:
        result = await zkIdentityService.verifyProof(proof);
    }

    setVerificationResult(result);
    setGenerating(false);
  }, [proof, claimParams]);

  const handleCopyProof = useCallback(async () => {
    if (!proof) return;
    await navigator.clipboard.writeText(JSON.stringify(proof, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [proof]);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ color: '#f3f4f6', fontSize: '1.1rem', margin: '0 0 4px 0' }}>Selective Disclosure Proofs</h3>
        <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: 0 }}>
          Generate zero-knowledge proofs to share verified claims without revealing underlying data.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '0.75rem 1rem', borderRadius: '10px',
          background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
          marginBottom: '1rem', fontSize: '0.85rem', color: '#fca5a5',
        }}>
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Claim type selection */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Claim Type</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          {CLAIM_TYPES.map(claim => (
            <button
              key={claim.value}
              onClick={() => { setSelectedClaim(claim.value); setProof(null); setVerificationResult(null); setError(null); }}
              style={{
                padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', textAlign: 'left',
                border: `1px solid ${selectedClaim === claim.value ? '#6366f1' : 'rgba(107, 114, 128, 0.3)'}`,
                background: selectedClaim === claim.value ? 'rgba(99, 102, 241, 0.1)' : 'rgba(17, 24, 39, 0.4)',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ color: '#f3f4f6', fontSize: '0.85rem', fontWeight: 500 }}>{claim.label}</div>
              <div style={{ color: '#6b7280', fontSize: '0.7rem', marginTop: '2px' }}>{claim.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Claim-specific parameters */}
      {selectedClaim === 'age' && (
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '6px' }}>Minimum Age</label>
          <input
            type="number"
            value={claimParams.minAge || ''}
            onChange={(e) => setClaimParams(prev => ({ ...prev, minAge: parseInt(e.target.value, 10) || 0 }))}
            placeholder="18"
            min="1"
            style={{
              width: '100%', padding: '0.6rem 1rem', borderRadius: '10px',
              border: '1px solid rgba(107, 114, 128, 0.3)', background: 'rgba(17, 24, 39, 0.6)',
              color: '#f3f4f6', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>
      )}

      {selectedClaim === 'jurisdiction' && (
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '6px' }}>Allowed Jurisdictions (comma-separated)</label>
          <input
            type="text"
            value={claimParams.jurisdictions || ''}
            onChange={(e) => setClaimParams(prev => ({ ...prev, jurisdictions: e.target.value }))}
            placeholder="US, UK, EU, CH"
            style={{
              width: '100%', padding: '0.6rem 1rem', borderRadius: '10px',
              border: '1px solid rgba(107, 114, 128, 0.3)', background: 'rgba(17, 24, 39, 0.6)',
              color: '#f3f4f6', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>
      )}

      {selectedClaim === 'attribute' && (
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '6px' }}>Attribute Name</label>
          <input
            type="text"
            value={claimParams.attribute || ''}
            onChange={(e) => setClaimParams(prev => ({ ...prev, attribute: e.target.value }))}
            placeholder="e.g., verified, accredited_investor, executor"
            style={{
              width: '100%', padding: '0.6rem 1rem', borderRadius: '10px',
              border: '1px solid rgba(107, 114, 128, 0.3)', background: 'rgba(17, 24, 39, 0.6)',
              color: '#f3f4f6', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>
      )}

      {/* Generate button */}
      <button
        onClick={handleGenerate}
        disabled={!selectedClaim || generating}
        style={{
          width: '100%', padding: '0.75rem', borderRadius: '10px', border: 'none',
          background: selectedClaim && !generating ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(107, 114, 128, 0.3)',
          color: selectedClaim && !generating ? '#fff' : '#6b7280',
          fontSize: '0.9rem', fontWeight: 600, cursor: selectedClaim && !generating ? 'pointer' : 'not-allowed',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          marginBottom: '1.5rem',
        }}
      >
        {generating ? (
          <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> Generating Proof...</>
        ) : (
          <><Lock size={16} /> Generate ZK Proof</>
        )}
      </button>

      {/* Generated proof display */}
      {proof && (
        <div style={{
          background: 'rgba(99, 102, 241, 0.06)', border: '1px solid rgba(99, 102, 241, 0.15)',
          borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={18} color="#6366f1" />
              <span style={{ color: '#f3f4f6', fontSize: '0.9rem', fontWeight: 600 }}>ZK Proof Generated</span>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                onClick={() => setShowRawProof(prev => !prev)}
                style={{
                  padding: '4px 8px', borderRadius: '6px',
                  border: '1px solid rgba(107, 114, 128, 0.3)', background: 'transparent',
                  color: '#9ca3af', fontSize: '0.7rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '4px',
                }}
              >
                {showRawProof ? <EyeOff size={12} /> : <Eye size={12} />}
                {showRawProof ? 'Hide' : 'Show'} Raw
              </button>
              <button
                onClick={handleCopyProof}
                style={{
                  padding: '4px 8px', borderRadius: '6px',
                  border: '1px solid rgba(107, 114, 128, 0.3)', background: 'transparent',
                  color: copied ? '#10b981' : '#9ca3af', fontSize: '0.7rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '4px',
                }}
              >
                <Copy size={12} /> {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {[
              ['Protocol', proof.protocol],
              ['Claim Type', proof.claimType],
              ['Commitment', `${proof.commitment.slice(0, 20)}...`],
              ['Timestamp', new Date(proof.timestamp).toLocaleString()],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{label}</span>
                <span style={{ color: '#d1d5db', fontSize: '0.8rem', fontFamily: 'monospace' }}>{value}</span>
              </div>
            ))}
          </div>

          {showRawProof && (
            <pre style={{
              marginTop: '1rem', padding: '0.75rem', borderRadius: '8px',
              background: 'rgba(0, 0, 0, 0.3)', overflow: 'auto',
              fontSize: '0.7rem', color: '#9ca3af', maxHeight: '200px',
            }}>
              {JSON.stringify(proof, null, 2)}
            </pre>
          )}

          {/* Verify button */}
          <button
            onClick={handleVerify}
            disabled={generating}
            style={{
              width: '100%', marginTop: '1rem', padding: '0.6rem', borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.1)',
              color: '#6ee7b7', fontSize: '0.85rem', fontWeight: 500,
              cursor: generating ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            }}
          >
            {generating ? (
              <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Verifying...</>
            ) : (
              <><CheckCircle size={14} /> Verify Proof</>
            )}
          </button>
        </div>
      )}

      {/* Verification result */}
      {verificationResult && (
        <div style={{
          background: verificationResult.valid || verificationResult.eligible || verificationResult.hasAttribute
            ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
          border: `1px solid ${verificationResult.valid || verificationResult.eligible || verificationResult.hasAttribute ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
          borderRadius: '12px', padding: '1.25rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem' }}>
            <CheckCircle
              size={20}
              color={verificationResult.valid || verificationResult.eligible || verificationResult.hasAttribute ? '#10b981' : '#ef4444'}
            />
            <span style={{
              color: verificationResult.valid || verificationResult.eligible || verificationResult.hasAttribute ? '#6ee7b7' : '#fca5a5',
              fontSize: '0.95rem', fontWeight: 600,
            }}>
              {verificationResult.valid || verificationResult.eligible || verificationResult.hasAttribute
                ? 'Proof Verified Successfully'
                : 'Verification Failed'}
            </span>
          </div>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            {Object.entries(verificationResult)
              .filter(([key]) => !['valid', 'eligible', 'hasAttribute'].includes(key))
              .map(([key, value]) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280', fontSize: '0.8rem', textTransform: 'capitalize' }}>
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span style={{ color: '#d1d5db', fontSize: '0.8rem' }}>
                    {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ZKProofGenerator;
