import React, { useState, useCallback } from 'react';
import { Shield, Upload, CheckCircle, Loader, ArrowRight, ArrowLeft, AlertTriangle, Award } from 'lucide-react';
import { useAccount } from 'wagmi';
import { soulBoundNFTService } from '../../services/identity/soulbound-nft';
import { identityRegistry } from '../../services/identity/identity-registry';
import { zkIdentityService } from '../../services/identity/zk-identity';

const STEPS = [
  { id: 'request', label: 'Request Credential', icon: Shield },
  { id: 'verify', label: 'Submit Proof', icon: Upload },
  { id: 'mint', label: 'Receive SBT', icon: Award },
];

const CREDENTIAL_OPTIONS = [
  { value: 'beneficiary', label: 'Beneficiary', description: 'Verified beneficiary of an estate' },
  { value: 'trustee', label: 'Trustee', description: 'Authorized trustee for estate management' },
  { value: 'executor', label: 'Executor', description: 'Legal executor of a will or trust' },
];

const VERIFICATION_LEVELS = [
  { value: 'basic', label: 'Basic', description: 'Email and wallet verification' },
  { value: 'enhanced', label: 'Enhanced', description: 'KYC documentation submitted' },
  { value: 'full', label: 'Full', description: 'Notarized identity verification' },
];

const CHAIN_OPTIONS = [
  { chainId: 8453, name: 'Base', recommended: true },
  { chainId: 137, name: 'Polygon' },
  { chainId: 42161, name: 'Arbitrum' },
  { chainId: 1, name: 'Ethereum' },
];

const IdentityVerificationFlow = ({ onComplete, onCancel, preselectedType }) => {
  const { address, isConnected } = useAccount();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    credentialType: preselectedType || '',
    verificationLevel: 'basic',
    chainId: 8453,
    displayName: '',
    proofData: null,
  });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const updateField = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  }, []);

  const handleRequestCredential = useCallback(async () => {
    if (!formData.credentialType) {
      setError('Please select a credential type');
      return;
    }
    if (!formData.displayName.trim()) {
      setError('Please enter a display name');
      return;
    }

    setProcessing(true);
    setError(null);

    const identity = {
      address,
      displayName: formData.displayName,
      credentialType: formData.credentialType,
      verificationLevel: formData.verificationLevel,
    };

    const commitment = await zkIdentityService.createIdentityCommitment(identity);
    updateField('proofData', {
      commitment,
      identity,
    });

    await identityRegistry.registerIdentity(address, {
      displayName: formData.displayName,
      chains: [formData.chainId],
      primaryChain: formData.chainId,
      verificationLevel: formData.verificationLevel,
    });

    setProcessing(false);
    setCurrentStep(1);
  }, [formData, address, updateField]);

  const handleSubmitProof = useCallback(async () => {
    setProcessing(true);
    setError(null);

    const proof = await zkIdentityService.generateProof(
      formData.proofData.identity,
      { type: 'identity_verification', credentialType: formData.credentialType }
    );

    const verification = await zkIdentityService.verifyProof(proof);
    if (!verification.valid) {
      setError('Proof verification failed. Please try again.');
      setProcessing(false);
      return;
    }

    updateField('proofData', {
      ...formData.proofData,
      proof,
      verification,
    });

    setProcessing(false);
    setCurrentStep(2);
  }, [formData, updateField]);

  const handleMintCredential = useCallback(async () => {
    if (!isConnected || !address) {
      setError('Please connect your wallet');
      return;
    }

    setProcessing(true);
    setError(null);

    const mintResult = await soulBoundNFTService.mint(
      address,
      {
        credentialType: formData.credentialType,
        verificationLevel: formData.verificationLevel,
        issuer: address,
        issuedDate: new Date().toISOString(),
      },
      formData.chainId
    );

    setResult(mintResult);
    setProcessing(false);
    onComplete?.(mintResult);
  }, [formData, address, isConnected, onComplete]);

  const canGoNext = () => {
    switch (currentStep) {
      case 0: return formData.credentialType && formData.displayName.trim();
      case 1: return formData.proofData?.commitment;
      case 2: return isConnected;
      default: return false;
    }
  };

  const handleNext = () => {
    switch (currentStep) {
      case 0: handleRequestCredential(); break;
      case 1: handleSubmitProof(); break;
      case 2: handleMintCredential(); break;
    }
  };

  if (result) {
    return (
      <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            background: 'rgba(16, 185, 129, 0.15)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem',
          }}>
            <CheckCircle size={32} color="#10b981" />
          </div>
          <h2 style={{ color: '#f3f4f6', fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            Credential Minted
          </h2>
          <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>
            Your soul-bound credential has been successfully minted.
          </p>
        </div>

        <div style={{
          background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)',
          borderRadius: '12px', padding: '1.25rem',
        }}>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {[
              ['Token ID', `#${result.tokenId}`],
              ['Type', result.credentialType],
              ['Verification', result.verificationLevel],
              ['Chain', CHAIN_OPTIONS.find(c => c.chainId === result.chainId)?.name || 'Unknown'],
              ['TX Hash', result.txHash ? `${result.txHash.slice(0, 10)}...${result.txHash.slice(-8)}` : 'N/A'],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{label}</span>
                <span style={{ color: '#d1d5db', fontSize: '0.85rem', fontFamily: 'monospace' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onCancel}
          style={{
            width: '100%', marginTop: '1.5rem', padding: '0.75rem',
            borderRadius: '10px', border: 'none',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: '#fff', fontSize: '0.9rem', fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      {/* Progress Steps */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
        {STEPS.map((step, i) => {
          const StepIcon = step.icon;
          const isActive = i === currentStep;
          const isComplete = i < currentStep;
          return (
            <React.Fragment key={step.id}>
              {i > 0 && (
                <div style={{
                  width: '40px', height: '2px',
                  background: isComplete ? '#6366f1' : 'rgba(107, 114, 128, 0.3)',
                }} />
              )}
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
              }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%',
                  background: isComplete ? 'rgba(99, 102, 241, 0.2)' : isActive ? 'rgba(99, 102, 241, 0.15)' : 'rgba(107, 114, 128, 0.1)',
                  border: `2px solid ${isComplete ? '#6366f1' : isActive ? '#6366f1' : 'rgba(107, 114, 128, 0.3)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {isComplete ? <CheckCircle size={18} color="#6366f1" /> : <StepIcon size={18} color={isActive ? '#6366f1' : '#6b7280'} />}
                </div>
                <span style={{ fontSize: '0.7rem', color: isActive ? '#d1d5db' : '#6b7280' }}>{step.label}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Error display */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '0.75rem 1rem', borderRadius: '10px',
          background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
          marginBottom: '1.5rem', fontSize: '0.85rem', color: '#fca5a5',
        }}>
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Step 0: Request Credential */}
      {currentStep === 0 && (
        <div>
          <h3 style={{ color: '#f3f4f6', fontSize: '1.25rem', marginBottom: '0.5rem' }}>Request Credential</h3>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Select the type of credential you need and provide your details.
          </p>

          {/* Display Name */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '6px' }}>Display Name</label>
            <input
              type="text"
              value={formData.displayName}
              onChange={(e) => updateField('displayName', e.target.value)}
              placeholder="Your name or organization"
              style={{
                width: '100%', padding: '0.7rem 1rem', borderRadius: '10px',
                border: '1px solid rgba(107, 114, 128, 0.3)', background: 'rgba(17, 24, 39, 0.6)',
                color: '#f3f4f6', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Credential Type */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Credential Type</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {CREDENTIAL_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => updateField('credentialType', opt.value)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.75rem 1rem', borderRadius: '10px', cursor: 'pointer',
                    border: `1px solid ${formData.credentialType === opt.value ? '#6366f1' : 'rgba(107, 114, 128, 0.3)'}`,
                    background: formData.credentialType === opt.value ? 'rgba(99, 102, 241, 0.1)' : 'rgba(17, 24, 39, 0.4)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ color: '#f3f4f6', fontSize: '0.9rem', fontWeight: 500 }}>{opt.label}</div>
                    <div style={{ color: '#6b7280', fontSize: '0.75rem', marginTop: '2px' }}>{opt.description}</div>
                  </div>
                  {formData.credentialType === opt.value && <CheckCircle size={18} color="#6366f1" />}
                </button>
              ))}
            </div>
          </div>

          {/* Chain Selection */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Mint Chain</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {CHAIN_OPTIONS.map(opt => (
                <button
                  key={opt.chainId}
                  onClick={() => updateField('chainId', opt.chainId)}
                  style={{
                    padding: '0.5rem 1rem', borderRadius: '999px', cursor: 'pointer',
                    border: `1px solid ${formData.chainId === opt.chainId ? '#6366f1' : 'rgba(107, 114, 128, 0.3)'}`,
                    background: formData.chainId === opt.chainId ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: formData.chainId === opt.chainId ? '#a5b4fc' : '#9ca3af',
                    fontSize: '0.8rem', fontWeight: 500, transition: 'all 0.15s ease',
                  }}
                >
                  {opt.name} {opt.recommended && '✓'}
                </button>
              ))}
            </div>
          </div>

          {/* Verification Level */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Verification Level</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {VERIFICATION_LEVELS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => updateField('verificationLevel', opt.value)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.6rem 1rem', borderRadius: '10px', cursor: 'pointer',
                    border: `1px solid ${formData.verificationLevel === opt.value ? '#6366f1' : 'rgba(107, 114, 128, 0.3)'}`,
                    background: formData.verificationLevel === opt.value ? 'rgba(99, 102, 241, 0.1)' : 'rgba(17, 24, 39, 0.4)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ color: '#f3f4f6', fontSize: '0.85rem', fontWeight: 500 }}>{opt.label}</div>
                    <div style={{ color: '#6b7280', fontSize: '0.7rem', marginTop: '1px' }}>{opt.description}</div>
                  </div>
                  {formData.verificationLevel === opt.value && <CheckCircle size={16} color="#6366f1" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Submit Proof */}
      {currentStep === 1 && (
        <div>
          <h3 style={{ color: '#f3f4f6', fontSize: '1.25rem', marginBottom: '0.5rem' }}>Submit Proof</h3>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            A zero-knowledge proof will be generated to verify your identity without revealing private information.
          </p>

          {formData.proofData?.commitment && (
            <div style={{
              background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem',
            }}>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Identity Commitment
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#a5b4fc', wordBreak: 'break-all' }}>
                {formData.proofData.commitment.commitment.slice(0, 40)}...
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#6b7280' }}>
                Created: {formData.proofData.commitment.createdAt}
              </div>
            </div>
          )}

          <div style={{
            background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)',
            borderRadius: '12px', padding: '1rem', fontSize: '0.8rem', color: '#fbbf24',
            display: 'flex', alignItems: 'flex-start', gap: '8px',
          }}>
            <Shield size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              Your identity data is never shared. The ZK proof mathematically demonstrates you meet
              the requirements without revealing the underlying information.
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Receive SBT */}
      {currentStep === 2 && (
        <div>
          <h3 style={{ color: '#f3f4f6', fontSize: '1.25rem', marginBottom: '0.5rem' }}>Mint Credential</h3>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Your proof has been verified. Mint your soul-bound credential NFT.
          </p>

          {!isConnected && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem',
              fontSize: '0.85rem', color: '#fca5a5', display: 'flex', alignItems: 'center', gap: '8px',
            }}>
              <AlertTriangle size={16} /> Please connect your wallet to proceed.
            </div>
          )}

          {isConnected && (
            <div style={{
              background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: '12px', padding: '1.25rem',
            }}>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {[
                  ['Wallet', `${address.slice(0, 6)}...${address.slice(-4)}`],
                  ['Credential', formData.credentialType],
                  ['Verification', formData.verificationLevel],
                  ['Chain', CHAIN_OPTIONS.find(c => c.chainId === formData.chainId)?.name],
                  ['Type', 'Soul-Bound (Non-Transferable)'],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{label}</span>
                    <span style={{ color: '#d1d5db', fontSize: '0.85rem', textTransform: 'capitalize' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', gap: '1rem' }}>
        <button
          onClick={() => currentStep === 0 ? onCancel?.() : setCurrentStep(prev => prev - 1)}
          style={{
            padding: '0.7rem 1.25rem', borderRadius: '10px',
            border: '1px solid rgba(107, 114, 128, 0.3)', background: 'transparent',
            color: '#9ca3af', fontSize: '0.85rem', fontWeight: 500,
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
          }}
        >
          <ArrowLeft size={16} /> {currentStep === 0 ? 'Cancel' : 'Back'}
        </button>
        <button
          onClick={handleNext}
          disabled={!canGoNext() || processing}
          style={{
            flex: 1, maxWidth: '200px', padding: '0.7rem 1.25rem', borderRadius: '10px',
            border: 'none',
            background: canGoNext() && !processing ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(107, 114, 128, 0.3)',
            color: canGoNext() && !processing ? '#fff' : '#6b7280',
            fontSize: '0.85rem', fontWeight: 600,
            cursor: canGoNext() && !processing ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
          }}
        >
          {processing ? (
            <>
              <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> Processing...
            </>
          ) : (
            <>
              {currentStep === 2 ? 'Mint SBT' : 'Continue'} <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default IdentityVerificationFlow;
