import React, { useState } from 'react';
import { Bell, AlertTriangle, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react';
import { API } from '../../config';
import VerificationMethodSelector from './VerificationMethodSelector';
import { validatePIN, validateAddress } from '../../utils/formValidation';

function DeadMansSwitch({ formData, updateFormData, nextStep, prevStep }) {
  const [switchType, setSwitchType] = useState(formData.deadMansSwitch?.type || 'timeout');
  const [lockupPeriod, setLockupPeriod] = useState(formData.deadMansSwitch?.lockupPeriod || 31536000);
  const [lockupUnit, setLockupUnit] = useState('seconds');
  const [proofOfLifePin, setProofOfLifePin] = useState(formData.deadMansSwitch?.notifications?.proofOfLifePin || '');
  const [isRegistering, setIsRegistering] = useState(false);
  const [verificationMethods, setVerificationMethods] = useState([]);
  const [useMultiMethod, setUseMultiMethod] = useState(true); // Default to new multi-method system

  const convertToSeconds = (value, unit) => {
    const conversions = {
      seconds: 1,
      minutes: 60,
      hours: 3600,
      days: 86400,
      weeks: 604800,
      months: 2592000, // 30 days
      years: 31536000, // 365 days
    };
    return value * conversions[unit];
  };

  const handleLockupChange = (value, unit) => {
    const seconds = convertToSeconds(parseFloat(value) || 0, unit);
    setLockupPeriod(seconds);
  };

  const formatDuration = (seconds) => {
    if (seconds >= 31536000) return `${seconds / 31536000} year(s)`;
    if (seconds >= 2592000) return `${seconds / 2592000} month(s)`;
    if (seconds >= 604800) return `${seconds / 604800} week(s)`;
    if (seconds >= 86400) return `${seconds / 86400} day(s)`;
    if (seconds >= 3600) return `${seconds / 3600} hour(s)`;
    if (seconds >= 60) return `${seconds / 60} minute(s)`;
    return `${seconds} second(s)`;
  };

  const saveDeadMansSwitch = async () => {
    // Save PIN to UserVerification if using multi-method
    if (useMultiMethod && proofOfLifePin && formData.ownerAddress) {
      setIsRegistering(true);
      try {
        // Validate PIN format before attempting registration
        const pinValidation = validatePIN(proofOfLifePin);
        if (!pinValidation.isValid) {
          throw new Error(pinValidation.error || 'Invalid PIN format');
        }

        // Register PIN with backend verification service
        const registerResponse = await fetch(API.VERIFICATION_ADD_METHOD, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userAddress: formData.ownerAddress,
            methodType: 'pin',
            methodValue: proofOfLifePin, // PIN will be hashed on backend
            isPrimary: verificationMethods.length === 0 // Make primary if first method
          })
        });

        if (!registerResponse.ok) {
          const errorData = await registerResponse.json().catch(() => ({}));
          throw new Error(errorData.message || 'Failed to register PIN with verification service');
        }

        const registerData = await registerResponse.json();
        console.log('[DeadMansSwitch] PIN registered successfully:', registerData);

        // Show success feedback to user
        alert('✓ Proof-of-Life PIN registered successfully. You can use this PIN to prove activity and reset the dead man\'s switch timer.');

      } catch (err) {
        console.error("[DeadMansSwitch] Failed to register PIN:", err);
        alert(`⚠️ Failed to register PIN: ${err.message}\n\nYour PIN is still saved locally, but verification service registration failed. You may need to re-register it later.`);
        // Continue anyway - PIN is still stored in formData for later use
      } finally {
        setIsRegistering(false);
      }
    }

    updateFormData('deadMansSwitch', {
      type: switchType,
      lockupPeriod: lockupPeriod,
      gracePeriod: formData.blockchain === 'solana' ? (formData.deadMansSwitch?.gracePeriod || 2592000) : undefined,
      notifications: {
        proofOfLifePin,
        useMultiMethod,
        methods: verificationMethods
      }
    });
  };

  const handleMethodsUpdated = (methods) => {
    setVerificationMethods(methods);
  };

  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>Dead Man's Switch</h2>
        <p>
          Configure the mechanism that determines when beneficiaries can claim assets.
          This is a critical security feature that prevents premature access.
        </p>
      </div>

      <div className="warning-box" style={{
        background: 'rgba(255, 193, 7, 0.1)',
        border: '1px solid rgba(255, 193, 7, 0.3)',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '2rem'
      }}>
        <strong>⚠️ Important:</strong> The dead man's switch prevents beneficiaries from claiming
        assets until a specified period has passed since your last activity. Make sure to regularly
        update your activity to reset the timer.
      </div>

      <div className="form-group">
        <label>Switch Type</label>
        <select value={switchType} onChange={(e) => setSwitchType(e.target.value)}>
          <option value="timeout">Timeout-Based (Recommended)</option>
          <option value="oracle">Oracle-Based (Requires external confirmation)</option>
        </select>
        <p className="help-text">
          Timeout-based: Claims allowed after a period of inactivity.
          Oracle-based: Requires external confirmation (e.g., lawyer, Chainlink Automation).
        </p>
      </div>

      {switchType === 'timeout' && (
        <>
          <div className="form-group">
            <label>Inactivity Period</label>
            <p className="help-text" style={{ marginBottom: '0.5rem' }}>
              Time period of inactivity before inheritance can be triggered.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <input
                type="number"
                min="1"
                value={lockupPeriod / convertToSeconds(1, lockupUnit)}
                onChange={(e) => handleLockupChange(e.target.value, lockupUnit)}
                style={{ flex: 1 }}
              />
              <select
                value={lockupUnit}
                onChange={(e) => {
                  setLockupUnit(e.target.value);
                  handleLockupChange(lockupPeriod / convertToSeconds(1, lockupUnit), e.target.value);
                }}
                style={{ width: '150px' }}
              >
                <option value="seconds">Seconds</option>
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
            <p className="help-text">
              Duration: <strong>{formatDuration(lockupPeriod)}</strong>
            </p>
          </div>

          {formData.blockchain === 'solana' && (
            <div className="form-group">
              <label>Grace Period</label>
              <p className="help-text" style={{ marginBottom: '0.5rem' }}>
                Additional waiting period after inactivity before claims can be made (24 hours to 90 days).
                Following heirlabs/estate pattern.
              </p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <input
                  type="number"
                  min="1"
                  value={(formData.deadMansSwitch?.gracePeriod || 2592000) / convertToSeconds(1, lockupUnit)}
                  onChange={(e) => {
                    const graceSeconds = convertToSeconds(parseFloat(e.target.value) || 0, lockupUnit);
                    updateFormData('deadMansSwitch', {
                      ...formData.deadMansSwitch,
                      gracePeriod: graceSeconds
                    });
                  }}
                  style={{ flex: 1 }}
                />
                <select
                  value={lockupUnit}
                  onChange={(e) => {
                    setLockupUnit(e.target.value);
                    const currentGrace = formData.deadMansSwitch?.gracePeriod || 2592000;
                    const graceSeconds = convertToSeconds(currentGrace / convertToSeconds(1, lockupUnit), e.target.value);
                    updateFormData('deadMansSwitch', {
                      ...formData.deadMansSwitch,
                      gracePeriod: graceSeconds
                    });
                  }}
                  style={{ width: '150px' }}
                >
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                </select>
              </div>
              <p className="help-text">
                Duration: <strong>{formatDuration(formData.deadMansSwitch?.gracePeriod || 2592000)}</strong>
              </p>
            </div>
          )}

          {/* LIFE-LINE NOTIFICATION SECTION */}
          <div className="form-group" style={{ 
            marginTop: '2rem',
            background: 'rgba(76, 175, 80, 0.05)',
            padding: '1.5rem',
            borderRadius: '8px',
            border: '1px solid rgba(76, 175, 80, 0.2)'
          }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '1.1rem', color: '#4caf50' }}>
              <Bell size={20} /> Life-Line: Proof of Life Verification
            </h3>
            <p style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '1.5rem' }}>
              Prevent false positives by enabling Proof of Life verification. Before assets are released, you will be notified via your chosen methods.
              Reply with your secret PIN to verify you are alive and reset the timer automatically.
            </p>

            {/* Toggle between old and new system */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1.5rem',
              padding: '0.75rem',
              background: 'rgba(207, 181, 59, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(207, 181, 59, 0.3)'
            }}>
              <button
                type="button"
                onClick={() => setUseMultiMethod(!useMultiMethod)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#cfb53b',
                  fontSize: '0.95rem'
                }}
              >
                {useMultiMethod ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
              </button>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, color: '#cfb53b' }}>
                  {useMultiMethod ? 'Multiple Verification Methods (Recommended)' : 'SMS Only (Legacy)'}
                </div>
                <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '0.25rem' }}>
                  {useMultiMethod 
                    ? 'Use email, SMS, authenticator apps, and more for maximum flexibility'
                    : 'Use only SMS for verification (limited availability)'
                  }
                </div>
              </div>
            </div>

            {/* PIN Input (used for both systems) */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                4-Digit PIN (Same as Vault)
              </label>
              <input 
                type="text" 
                placeholder="1234" 
                maxLength="4"
                value={proofOfLifePin}
                onChange={(e) => {
                  const pin = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setProofOfLifePin(pin);
                }}
                onBlur={() => {
                  if (proofOfLifePin && proofOfLifePin.length !== 4) {
                    // Validation will be handled by validatePIN
                  }
                }}
                style={{
                  padding: '0.75rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  width: '150px'
                }}
              />
              <p style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.25rem' }}>
                Use the same PIN as your vault for consistency
              </p>
            </div>

            {/* Multi-Method Verification Selector */}
            {useMultiMethod && formData.ownerAddress && (
              <VerificationMethodSelector
                ownerAddress={formData.ownerAddress}
                pin={proofOfLifePin}
                onMethodsUpdated={handleMethodsUpdated}
              />
            )}

            {/* Legacy SMS-only notice */}
            {!useMultiMethod && (
              <div style={{
                padding: '1rem',
                background: 'rgba(255, 193, 7, 0.1)',
                border: '1px solid rgba(255, 193, 7, 0.3)',
                borderRadius: '8px'
              }}>
                <strong>⚠️ SMS Limitations:</strong>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                  <li>SMS may not be available in all regions</li>
                  <li>Carrier restrictions may prevent delivery</li>
                  <li>Higher costs compared to other methods</li>
                </ul>
                <p style={{ marginTop: '0.5rem' }}>
                  Consider using the multi-method option for better reliability.
                </p>
              </div>
            )}

            {/* Success indicator */}
            {verificationMethods.length > 0 && (
              <div style={{ 
                marginTop: '1rem', 
                fontSize: '0.85rem', 
                color: '#4caf50', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem' 
              }}>
                <ShieldCheck size={16} />
                {verificationMethods.length} verification method{verificationMethods.length > 1 ? 's' : ''} configured
              </div>
            )}
          </div>

          <div className="info-box" style={{
            background: 'rgba(33, 150, 243, 0.1)',
            border: '1px solid rgba(33, 150, 243, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginTop: '1rem'
          }}>
            <strong>How it works:</strong> {formData.blockchain === 'solana' 
              ? 'Following heirlabs/estate pattern: After the inactivity period + grace period elapses without a check-in, beneficiaries can claim their inheritance. Use checkIn() to reset the timer.'
              : 'Beneficiaries can only claim assets after this period has elapsed since your last activity update. You can reset the timer by calling the updateActivity() function, which prevents premature claims.'
            }
          </div>
        </>
      )}

      {switchType === 'oracle' && (
        <div className="form-group">
          <label>Oracle Address</label>
          <input
            type="text"
            placeholder={formData.blockchain === 'evm' ? '0x...' : 'Enter oracle program address'}
            value={formData.deadMansSwitch?.oracleAddress || ''}
            onChange={(e) => {
              const address = e.target.value;
              updateFormData('deadMansSwitch', {
                ...formData.deadMansSwitch,
                oracleAddress: address
              });
            }}
            onBlur={(e) => {
              const address = e.target.value;
              if (address.trim()) {
                const validation = validateAddress(address, formData?.blockchain);
                if (!validation.isValid) {
                  // Could show error here if needed
                  console.warn('Invalid oracle address:', validation.error);
                }
              }
            }}
          />
          <p className="help-text">
            Address of the trusted oracle that will confirm your status. This could be a lawyer's
            wallet or a Chainlink Automation contract.
          </p>
        </div>
      )}

      <div className="button-group">
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>
        <button 
          className="btn btn-primary" 
          onClick={async () => {
            // Validation for multi-method system
            if (useMultiMethod && proofOfLifePin && verificationMethods.length === 0) {
              alert('Please add at least one verification method before continuing.');
              return;
            }
            
            // Create the new deadMansSwitch config
            const newDeadMansSwitch = {
              type: switchType,
              lockupPeriod: lockupPeriod,
              gracePeriod: formData.blockchain === 'solana' ? (formData.deadMansSwitch?.gracePeriod || 2592000) : undefined,
              notifications: { 
                proofOfLifePin,
                useMultiMethod,
                methods: verificationMethods
              }
            };
            
            // Update state and wait for next render cycle before navigating
            updateFormData('deadMansSwitch', newDeadMansSwitch);
            
            // Use setTimeout to ensure state is updated before navigation
            setTimeout(() => {
              nextStep();
            }, 0);
          }}
          disabled={(switchType === 'timeout' && lockupPeriod <= 0) || isRegistering}
        >
          {isRegistering ? 'Saving...' : 'Next Step →'}
        </button>
      </div>
    </div>
  );
}

export default DeadMansSwitch;