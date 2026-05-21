import React, { useState } from 'react';
import { Bell, AlertTriangle, ShieldCheck, Smartphone, Key } from 'lucide-react';
import { API } from '../../config';

function DeadMansSwitch({ formData, updateFormData, nextStep, prevStep }) {
  const [switchType, setSwitchType] = useState(formData.deadMansSwitch?.type || 'timeout');
  const [lockupPeriod, setLockupPeriod] = useState(formData.deadMansSwitch?.lockupPeriod || 31536000);
  const [lockupUnit, setLockupUnit] = useState('seconds');
  
  // Notification State
  const [verificationMethod, setVerificationMethod] = useState(formData.deadMansSwitch?.verificationMethod || 'sms');
  const [phoneNumber, setPhoneNumber] = useState(formData.deadMansSwitch?.notifications?.phoneNumber || '');
  const [proofOfLifePin, setProofOfLifePin] = useState(formData.deadMansSwitch?.notifications?.proofOfLifePin || '');
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Authenticator State
  const [authenticatorSetupData, setAuthenticatorSetupData] = useState(null);
  const [authenticatorCode, setAuthenticatorCode] = useState('');
  const [isAuthenticatorVerified, setIsAuthenticatorVerified] = useState(false);
  const [authenticatorError, setAuthenticatorError] = useState('');
  const [isSettingUpAuthenticator, setIsSettingUpAuthenticator] = useState(false);
  const [isVerifyingAuthenticator, setIsVerifyingAuthenticator] = useState(false);
  
  // Verification State
  const [verificationCode, setVerificationCode] = useState('');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [codeSent, setCodeSent] = useState(false);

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

  const sendVerificationCode = async () => {
    if (!phoneNumber) {
      setVerificationError('Please enter a phone number');
      return;
    }

    setIsSendingCode(true);
    setVerificationError('');
    
    try {
      const response = await fetch(API.NOTIFICATIONS_SEND_VERIFICATION, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber })
      });

      const data = await response.json();
      
      if (response.ok) {
        setCodeSent(true);
        setVerificationError('');
      } else {
        setVerificationError(data.error || 'Failed to send verification code');
      }
    } catch (err) {
      setVerificationError('Failed to send verification code. Please try again.');
    } finally {
      setIsSendingCode(false);
    }
  };

  const verifyPhoneNumber = async () => {
    if (!verificationCode) {
      setVerificationError('Please enter the verification code');
      return;
    }

    setIsVerifyingCode(true);
    setVerificationError('');
    
    try {
      const response = await fetch(API.NOTIFICATIONS_VERIFY_PHONE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, code: verificationCode })
      });

      const data = await response.json();
      
      if (response.ok) {
        setIsPhoneVerified(true);
        setVerificationError('');
      } else {
        setVerificationError(data.error || 'Invalid verification code');
      }
    } catch (err) {
      setVerificationError('Failed to verify code. Please try again.');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const setupAuthenticator = async () => {
    // Clear any previous errors
    setAuthenticatorError('');
    
    // For testing, we can use a dummy address if wallet not connected
    const ownerAddress = formData.ownerAddress || '0x' + '0'.repeat(40);
    
    setIsSettingUpAuthenticator(true);

    try {
      const response = await fetch(API.AUTHENTICATOR_SETUP, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ownerAddress: ownerAddress,
          appName: 'HEIR.ES Vault'
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setAuthenticatorSetupData(data);
        setAuthenticatorError('');
      } else {
        setAuthenticatorError(data.error || 'Failed to setup authenticator');
      }
    } catch (err) {
      setAuthenticatorError('Failed to setup authenticator. Please try again.');
    } finally {
      setIsSettingUpAuthenticator(false);
    }
  };

  const verifyAuthenticator = async () => {
    if (!authenticatorCode || !authenticatorSetupData) {
      setAuthenticatorError('Please enter the verification code');
      return;
    }

    setIsVerifyingAuthenticator(true);
    setAuthenticatorError('');
    
    try {
      const response = await fetch(API.AUTHENTICATOR_VERIFY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          setupId: authenticatorSetupData.setupId,
          code: authenticatorCode,
          ownerAddress: formData.ownerAddress
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setIsAuthenticatorVerified(true);
        setAuthenticatorError('');
      } else {
        setAuthenticatorError(data.error || 'Invalid verification code');
      }
    } catch (err) {
      setAuthenticatorError('Failed to verify code. Please try again.');
    } finally {
      setIsVerifyingAuthenticator(false);
    }
  };

  const saveDeadMansSwitch = async () => {
    // Register Notifications if provided and verified
    if (verificationMethod === 'sms' && phoneNumber && proofOfLifePin && isPhoneVerified && formData.ownerAddress) {
      setIsRegistering(true);
      try {
        await fetch(API.NOTIFICATIONS_REGISTER, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerAddress: formData.ownerAddress,
            phoneNumber,
            pin: proofOfLifePin,
            verified: isPhoneVerified
          })
        });
      } catch (err) {
        console.error("Failed to register notifications", err);
      } finally {
        setIsRegistering(false);
      }
    }

    updateFormData('deadMansSwitch', {
      type: switchType,
      lockupPeriod: lockupPeriod,
      gracePeriod: formData.blockchain === 'solana' ? (formData.deadMansSwitch?.gracePeriod || 2592000) : undefined,
      verificationMethod,
      notifications: verificationMethod === 'sms' ? { phoneNumber, proofOfLifePin, verified: isPhoneVerified } : undefined,
      authenticator: verificationMethod === 'authenticator' ? { verified: isAuthenticatorVerified } : undefined
    });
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
            <p style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '1rem' }}>
              Prevent false positives by enabling Proof of Life verification. Before assets are released, you will receive a notification.
              Verify with your chosen method to reset the timer automatically.
            </p>
            
            {/* Verification Method Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.95rem', fontWeight: 500 }}>
                Verification Method
              </label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setVerificationMethod('sms');
                    setAuthenticatorSetupData(null);
                    setAuthenticatorCode('');
                    setIsAuthenticatorVerified(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: verificationMethod === 'sms' ? 'rgba(207, 181, 59, 0.2)' : 'var(--color-surface)',
                    border: `2px solid ${verificationMethod === 'sms' ? '#cfb53b' : 'var(--color-border)'}`,
                    borderRadius: '8px',
                    color: verificationMethod === 'sms' ? '#cfb53b' : 'var(--color-text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <Bell size={18} />
                  SMS Verification
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVerificationMethod('authenticator');
                    setPhoneNumber('');
                    setIsPhoneVerified(false);
                    setCodeSent(false);
                    setVerificationCode('');
                  }}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: verificationMethod === 'authenticator' ? 'rgba(207, 181, 59, 0.2)' : 'var(--color-surface)',
                    border: `2px solid ${verificationMethod === 'authenticator' ? '#cfb53b' : 'var(--color-border)'}`,
                    borderRadius: '8px',
                    color: verificationMethod === 'authenticator' ? '#cfb53b' : 'var(--color-text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <Smartphone size={18} />
                  Authenticator App
                </button>
              </div>
            </div>

            {/* SMS Verification Section */}
            {verificationMethod === 'sms' && (
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label>Phone Number</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="tel" 
                    placeholder="+1 555 000 0000" 
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      setIsPhoneVerified(false);
                      setCodeSent(false);
                      setVerificationCode('');
                    }}
                    disabled={isPhoneVerified}
                    style={{ flex: 1 }}
                  />
                  {!isPhoneVerified && (
                    <button
                      type="button"
                      onClick={sendVerificationCode}
                      disabled={isSendingCode || !phoneNumber}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#cfb53b',
                        color: '#000',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        opacity: (isSendingCode || !phoneNumber) ? 0.5 : 1,
                        fontSize: '0.9rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {isSendingCode ? 'Sending...' : codeSent ? 'Resend Code' : 'Send Code'}
                    </button>
                  )}
                  {isPhoneVerified && (
                    <div style={{
                      padding: '0.5rem 1rem',
                      background: 'rgba(76, 175, 80, 0.2)',
                      color: '#4caf50',
                      borderRadius: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <ShieldCheck size={16} />
                      Verified
                    </div>
                  )}
                </div>
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label>4-Digit PIN (Same as Vault)</label>
                <input 
                  type="text" 
                  placeholder="1234" 
                  maxLength="4"
                  value={proofOfLifePin}
                  onChange={(e) => {
                    const pin = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setProofOfLifePin(pin);
                  }}
                />
                <p style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.25rem' }}>
                  Use the same PIN as your vault for consistency
                </p>
              </div>
            </div>
            )}

            {verificationMethod === 'sms' && codeSent && !isPhoneVerified && (
              <div style={{ 
                marginTop: '1rem',
                padding: '1rem',
                background: 'rgba(207, 181, 59, 0.1)',
                borderRadius: '8px',
                border: '1px solid rgba(207, 181, 59, 0.3)'
              }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Enter Verification Code</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Enter 6-digit code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    maxLength="6"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={verifyPhoneNumber}
                    disabled={isVerifyingCode || verificationCode.length !== 6}
                    style={{
                      padding: '0.5rem 1rem',
                      background: '#4caf50',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      opacity: (isVerifyingCode || verificationCode.length !== 6) ? 0.5 : 1
                    }}
                  >
                    {isVerifyingCode ? 'Verifying...' : 'Verify'}
                  </button>
                </div>
              </div>
            )}

            {/* Authenticator App Section */}
            {verificationMethod === 'authenticator' && (
              <div>
                {!authenticatorSetupData && !isAuthenticatorVerified && (
                  <div style={{ textAlign: 'center', padding: '1rem' }}>
                    <p style={{ marginBottom: '1rem', fontSize: '0.9rem', opacity: 0.9 }}>
                      Set up your authenticator app (Google Authenticator, Authy, etc.) to generate one-time codes for proof of life verification.
                    </p>
                    <button
                      type="button"
                      onClick={setupAuthenticator}
                      disabled={isSettingUpAuthenticator}
                      style={{
                        padding: '0.75rem 1.5rem',
                        background: '#cfb53b',
                        color: '#000',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        opacity: isSettingUpAuthenticator ? 0.5 : 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <Key size={18} />
                      {isSettingUpAuthenticator ? 'Setting up...' : 'Setup Authenticator'}
                    </button>
                  </div>
                )}

                {authenticatorSetupData && !isAuthenticatorVerified && (
                  <div style={{ padding: '1rem' }}>
                    <h4 style={{ marginBottom: '1rem', fontSize: '1rem', color: '#cfb53b' }}>
                      Scan QR Code with Authenticator App
                    </h4>
                    
                    <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      <div style={{ flex: '0 0 auto' }}>
                        {authenticatorSetupData.qrCode && (
                          <img 
                            src={authenticatorSetupData.qrCode} 
                            alt="QR Code for Authenticator Setup"
                            style={{ 
                              width: '200px', 
                              height: '200px',
                              background: 'white',
                              padding: '10px',
                              borderRadius: '8px'
                            }}
                          />
                        )}
                      </div>
                      
                      <div style={{ flex: 1, minWidth: '250px' }}>
                        <p style={{ fontSize: '0.85rem', marginBottom: '1rem', opacity: 0.9 }}>
                          1. Open your authenticator app<br/>
                          2. Scan the QR code or enter the key manually<br/>
                          3. Enter the 6-digit code from your app below
                        </p>
                        
                        <div style={{ 
                          padding: '0.75rem',
                          background: 'var(--color-surface)',
                          borderRadius: '4px',
                          marginBottom: '1rem',
                          wordBreak: 'break-all'
                        }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', opacity: 0.7 }}>
                            Manual Entry Key:
                          </label>
                          <code style={{ fontSize: '0.85rem', color: '#cfb53b' }}>
                            {authenticatorSetupData.secret}
                          </code>
                        </div>
                        
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                          Enter Verification Code
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input
                            type="text"
                            placeholder="6-digit code"
                            value={authenticatorCode}
                            onChange={(e) => setAuthenticatorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            maxLength="6"
                            style={{ flex: 1 }}
                          />
                          <button
                            type="button"
                            onClick={verifyAuthenticator}
                            disabled={isVerifyingAuthenticator || authenticatorCode.length !== 6}
                            style={{
                              padding: '0.5rem 1rem',
                              background: '#4caf50',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              opacity: (isVerifyingAuthenticator || authenticatorCode.length !== 6) ? 0.5 : 1
                            }}
                          >
                            {isVerifyingAuthenticator ? 'Verifying...' : 'Verify'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isAuthenticatorVerified && (
                  <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    background: 'rgba(76, 175, 80, 0.2)',
                    borderRadius: '8px',
                    border: '1px solid rgba(76, 175, 80, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <ShieldCheck size={20} color="#4caf50" />
                    <span style={{ color: '#4caf50' }}>
                      Authenticator app successfully configured! You can now use it for proof of life verification.
                    </span>
                  </div>
                )}

                {authenticatorError && (
                  <div style={{
                    marginTop: '0.5rem',
                    padding: '0.5rem',
                    background: 'rgba(255, 68, 68, 0.1)',
                    borderRadius: '4px',
                    border: '1px solid rgba(255, 68, 68, 0.3)',
                    color: '#ff4444',
                    fontSize: '0.9rem'
                  }}>
                    {authenticatorError}
                  </div>
                )}
              </div>
            )}

            {verificationMethod === 'sms' && verificationError && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.5rem',
                background: 'rgba(255, 68, 68, 0.1)',
                borderRadius: '4px',
                border: '1px solid rgba(255, 68, 68, 0.3)',
                color: '#ff4444',
                fontSize: '0.9rem'
              }}>
                {verificationError}
              </div>
            )}
            
            {((verificationMethod === 'sms' && isPhoneVerified && phoneNumber && proofOfLifePin) || 
              (verificationMethod === 'authenticator' && isAuthenticatorVerified)) && (
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#cfb53b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={14} />
                {verificationMethod === 'sms' 
                  ? `Verification Active: If you reply "${proofOfLifePin}" to our alert, the contract timer resets.`
                  : 'Verification Active: Enter your authenticator code when alerted to reset the contract timer.'}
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
              updateFormData('deadMansSwitch', {
                ...formData.deadMansSwitch,
                oracleAddress: e.target.value
              });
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
            // Check verification based on method
            if (verificationMethod === 'sms' && phoneNumber && !isPhoneVerified) {
              setVerificationError('Please verify your phone number before continuing');
              return;
            }
            if (verificationMethod === 'authenticator' && authenticatorSetupData && !isAuthenticatorVerified) {
              setAuthenticatorError('Please verify your authenticator app before continuing');
              return;
            }
            await saveDeadMansSwitch();
            nextStep();
          }}
          disabled={(switchType === 'timeout' && lockupPeriod <= 0) || isRegistering || 
                   (verificationMethod === 'sms' && phoneNumber && !isPhoneVerified) ||
                   (verificationMethod === 'authenticator' && authenticatorSetupData && !isAuthenticatorVerified)}
          title={(verificationMethod === 'sms' && phoneNumber && !isPhoneVerified) ? 'Please verify your phone number first' : 
                 (verificationMethod === 'authenticator' && authenticatorSetupData && !isAuthenticatorVerified) ? 'Please verify your authenticator first' : ''}
        >
          {isRegistering ? 'Registering...' : 'Next Step →'}
        </button>
      </div>
    </div>
  );
}

export default DeadMansSwitch;
