import React, { useState } from 'react';
import { CheckCircle, AlertCircle, FileText, Download, ShieldAlert } from 'lucide-react';
import { generateLegalWrapper } from '../../utils/LegalWrapper';

function ReviewAndGenerate({ formData, updateFormData, generateContract, prevStep, isGenerating, onJumpToStep }) {
  const [showSummary, setShowSummary] = useState(true);
  const [acceptedOracleTerms, setAcceptedOracleTerms] = useState(false);
  const [acceptedLegalTerms, setAcceptedLegalTerms] = useState(false);

  // Check if any beneficiary has email but no address
  const hasEmailBeneficiaries = formData.beneficiaries.some(b => b.email && b.email.trim() !== '');

  const validateForm = () => {
    const errors = [];
    if (!formData.blockchain) errors.push('Blockchain not selected');
    if (!formData.ownerAddress) errors.push('Owner address not provided');
    if (formData.beneficiaries.length === 0) errors.push('No beneficiaries added');
    if (!formData.inheritanceTemplate) errors.push('Inheritance template not selected');
    if (!formData.deadMansSwitch) errors.push('Dead man\'s switch not configured');

    if (hasEmailBeneficiaries && !acceptedOracleTerms) {
      errors.push('You must accept the Oracle Terms of Service for email-based inheritance');
    }

    if (!acceptedLegalTerms) {
      errors.push('You must acknowledge the Legal & Tax Disclaimers');
    }

    return errors;
  };

  // Effect to toggle useOracle in formData
  React.useEffect(() => {
    if (hasEmailBeneficiaries) {
      if (acceptedOracleTerms) {
        updateFormData('useOracle', true);
      } else {
        updateFormData('useOracle', false);
      }
    }
  }, [hasEmailBeneficiaries, acceptedOracleTerms]);

  const errors = validateForm();
  const warnings = [];
  if (formData.assets.length === 0) warnings.push('No assets added. You can deposit assets after deployment, but the Legal PDF will not list them.');

  const formatDuration = (seconds) => {
    if (seconds >= 31536000) return `${seconds / 31536000} year(s)`;
    if (seconds >= 2592000) return `${seconds / 2592000} month(s)`;
    if (seconds >= 604800) return `${seconds / 604800} week(s)`;
    if (seconds >= 86400) return `${seconds / 86400} day(s)`;
    return `${seconds} second(s)`;
  };

  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>Review & Generate</h2>
        <p>Review your configuration and prepare your legal bridge.</p>
      </div>

      {warnings.length > 0 && (
        <div className="warning-box" style={{
          background: 'rgba(255, 193, 7, 0.1)',
          border: '1px solid rgba(255, 193, 7, 0.3)',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <ShieldAlert size={20} color="#ffc107" />
            <strong>Notice:</strong>
          </div>
          <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      {errors.length > 0 && (
        <div className="error-box" style={{
          background: 'rgba(255, 68, 68, 0.1)',
          border: '1px solid rgba(255, 68, 68, 0.3)',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <AlertCircle size={20} color="#ff4444" />
            <strong>Please fix the following issues:</strong>
          </div>
          <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
            {errors.map((error, index) => {
              // Map error keywords to step IDs
              // Don't link to other steps for errors that can be fixed on THIS page (checkboxes below)
              let stepId = null;
              const isCurrentPageError = error.includes('Oracle Terms') || error.includes('Legal & Tax');
              
              if (!isCurrentPageError) {
                if (error.includes('Blockchain') || error.includes('Owner address')) stepId = 1;
                else if (error.includes('asset') || error.includes('Asset')) stepId = 2;
                else if (error.includes('Inheritance template')) stepId = 3;
                else if (error.includes('beneficiary') || error.includes('Beneficiary')) stepId = 5;
                else if (error.includes('switch')) stepId = 6;
              }

              return (
                <li key={index} style={{ marginBottom: '0.5rem' }}>
                  {stepId && onJumpToStep ? (
                    <button
                      onClick={() => onJumpToStep(stepId)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ff6b6b',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: 'inherit',
                        textAlign: 'left'
                      }}
                      title="Click to fix"
                    >
                      {error} ↗
                    </button>
                  ) : (
                    <span style={{ color: '#ff6b6b' }}>{error}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {showSummary && (
        <div className="review-summary">
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Configuration Summary</h3>

            <div className="summary-item">
              <strong>Blockchain:</strong>{' '}
              {formData.blockchain === 'evm' ? 'EVM-Compatible' : 
               formData.blockchain === 'solana' ? 'Solana' : 
               formData.blockchain === 'ton' ? 'TON' : formData.blockchain}
              {formData.evmChain && <span> ({formData.evmChain})</span>}
              {formData.tonNetwork && <span> ({formData.tonNetwork})</span>}
            </div>

            <div className="summary-item">
              <strong>Owner Address:</strong>
              <span style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                {formData.ownerAddress.slice(0, 10)}...{formData.ownerAddress.slice(-8)}
              </span>
            </div>

            <div className="summary-item">
              <strong>Ownership Mode:</strong>{' '}
              {formData.ownership?.mode === 'multisig' ? (
                <>
                  <span style={{ color: '#cfb53b' }}>
                    Multisig ({formData.ownership.threshold}-of-{formData.ownership.signers?.length || 0})
                  </span>
                  <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                    {(formData.ownership.signers || []).slice(0, 3).map((signer, idx) => (
                      <li key={idx} style={{ fontFamily: 'monospace' }}>
                        {signer.slice(0, 10)}...{signer.slice(-6)}
                        {signer.toLowerCase() === formData.ownerAddress?.toLowerCase() && (
                          <span style={{ color: '#cfb53b', fontSize: '0.8rem' }}> (primary)</span>
                        )}
                      </li>
                    ))}
                    {(formData.ownership.signers || []).length > 3 && (
                      <li style={{ opacity: 0.7 }}>
                        +{formData.ownership.signers.length - 3} more signer(s)
                      </li>
                    )}
                  </ul>
                </>
              ) : (
                <span>Single Owner</span>
              )}
            </div>

            <div className="summary-item">
              <strong>Assets:</strong> {formData.assets.length} asset(s)
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                {formData.assets.map((asset, idx) => (
                  <li key={idx}>
                    {asset.type === 'native'
                      ? `${asset.amount} ${asset.symbol}`
                      : asset.type === 'token'
                        ? `${asset.amount} Tokens`
                        : `NFT #${asset.tokenId}`
                    }
                  </li>
                ))}
              </ul>
            </div>

            <div className="summary-item">
              <strong>Beneficiaries:</strong> {formData.beneficiaries.length} beneficiary(ies)
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                {formData.beneficiaries.map((ben, idx) => (
                  <li key={idx}>
                    {ben.name} {ben.email && `(${ben.email})`} {ben.percentage && `- ${ben.percentage}%`}
                  </li>
                ))}
              </ul>
            </div>

            <div className="summary-item">
              <strong>Inheritance Template:</strong> {formData.inheritanceTemplate?.type || 'Not selected'}
            </div>

            <div className="summary-item">
              <strong>Dead Man's Switch:</strong> {formData.deadMansSwitch?.type || 'Not configured'}
              {formData.deadMansSwitch?.lockupPeriod && (
                <span> - {formatDuration(formData.deadMansSwitch.lockupPeriod)}</span>
              )}
            </div>


            {/* TAX & LEGAL DISCLAIMER */}
            <div className="summary-item" style={{
              background: 'rgba(255, 87, 34, 0.05)',
              padding: '1rem',
              borderRadius: '8px',
              marginTop: '1rem',
              border: '1px solid rgba(255, 87, 34, 0.2)'
            }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <ShieldAlert size={18} color="#ff5722" />
                Critical Legal & Tax Warning
              </h4>
              <p style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '1rem' }}>
                <strong>1. Tax Liability:</strong> Distributing assets via this contract does NOT exempt beneficiaries from Inheritance Tax (e.g., ITCMD in Brazil, Estate Tax in US/UK). Heirs may be personally liable for taxes on received crypto.
                <br /><br />
                <strong>2. Legal Validity:</strong> This tool generates software code. It is NOT a substitute for a legal Will drafted by a lawyer. In many jurisdictions (e.g., Brazil, France), specific formalities are required for a Will to be valid.
              </p>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="legal-terms"
                  checked={acceptedLegalTerms}
                  onChange={(e) => setAcceptedLegalTerms(e.target.checked)}
                  style={{ marginTop: '0.25rem' }}
                />
                <label htmlFor="legal-terms" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>
                  I acknowledge that I should consult a qualified attorney and tax advisor. I understand this platform provides technical execution tools, not legal advice.
                </label>
              </div>
            </div>

            {hasEmailBeneficiaries && (
              <div className="summary-item" style={{
                background: 'rgba(207, 181, 59, 0.05)',
                padding: '1rem',
                borderRadius: '8px',
                marginTop: '1rem',
                border: '1px solid rgba(207, 181, 59, 0.2)'
              }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <AlertCircle size={16} />
                  Oracle Integration Required
                </h4>
                <p style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '1rem' }}>
                  You have added beneficiaries with email addresses. To enable them to claim via email login,
                  this contract must use the <strong>Heir Oracle</strong>.
                </p>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="oracle-terms"
                    checked={acceptedOracleTerms}
                    onChange={(e) => setAcceptedOracleTerms(e.target.checked)}
                    style={{ marginTop: '0.25rem' }}
                  />
                  <label htmlFor="oracle-terms" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>
                    I understand that email-based claims rely on the Heir Oracle (a centralized service)
                    to verify identity. If the Oracle is offline or compromised, email claims may be affected.
                    Wallet-based claims remain 100% decentralized.
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="button-group">
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>
        <button
          className="btn btn-primary"
          onClick={generateContract}
          disabled={errors.length > 0 || isGenerating}
        >
          {isGenerating ? 'Generating...' : 'Generate Contract'}
        </button>
      </div>
    </div>
  );
}

export default ReviewAndGenerate;
