import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Phone, 
  Shield, 
  MessageCircle, 
  Key,
  Smartphone,
  Plus,
  X,
  Check,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Loader,
  ExternalLink,
  Copy
} from 'lucide-react';
import { API } from '../../config';
import { TELEGRAM_CONFIG } from '../../config/telegram';

const VERIFICATION_METHODS = [
  {
    type: 'email',
    name: 'Email',
    icon: Mail,
    description: 'Receive OTP via email',
    inputPlaceholder: 'your@email.com',
    inputType: 'email',
    color: '#4285f4'
  },
  {
    type: 'sms',
    name: 'SMS',
    icon: Phone,
    description: 'Receive OTP via SMS',
    inputPlaceholder: '+1 555 000 0000',
    inputType: 'tel',
    color: '#34a853'
  },
  {
    type: 'authenticator',
    name: 'Authenticator App',
    icon: Smartphone,
    description: 'Use Google Authenticator or Authy',
    inputPlaceholder: 'Setup with QR code',
    inputType: 'none',
    color: '#fbbc04'
  },
  {
    type: 'whatsapp',
    name: 'WhatsApp',
    icon: MessageCircle,
    description: 'Receive OTP via WhatsApp',
    inputPlaceholder: '+1 555 000 0000',
    inputType: 'tel',
    color: '#25d366',
    disabled: false
  },
  {
    type: 'telegram',
    name: 'Telegram',
    icon: MessageCircle,
    description: 'Receive OTP via Telegram Bot',
    inputPlaceholder: 'Telegram ID or @username',
    inputType: 'text',
    color: '#0088cc',
    disabled: false
  },
  {
    type: 'passkey',
    name: 'Passkey/Biometric',
    icon: Key,
    description: 'Use device biometrics (Coming Soon)',
    inputPlaceholder: 'Device authentication',
    inputType: 'none',
    color: '#ea4335',
    disabled: true
  }
];

function VerificationMethodSelector({ ownerAddress, pin, onMethodsUpdated }) {
  const [methods, setMethods] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isAddingMethod, setIsAddingMethod] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [telegramDeepLink, setTelegramDeepLink] = useState('');
  const [deepLinkCopied, setDeepLinkCopied] = useState(false);

  // Fetch existing methods on mount
  useEffect(() => {
    if (ownerAddress) {
      fetchMethods();
    }
  }, [ownerAddress]);

  const fetchMethods = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API.VERIFICATION_GET_METHODS}/${ownerAddress}`);
      const data = await response.json();
      setMethods(data.methods || []);
      if (onMethodsUpdated) {
        onMethodsUpdated(data.methods || []);
      }
    } catch (err) {
      console.error('Failed to fetch methods:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMethod = async () => {
    if (!selectedMethod) {
      setError('Please select a verification method');
      return;
    }

    // For Telegram, use deep link flow (no identifier needed)
    if (selectedMethod.type === 'telegram') {
      await handleTelegramDeepLink();
      return;
    }

    if (!identifier) {
      setError('Please provide the required information');
      return;
    }

    setIsAddingMethod(true);
    setError('');
    setSuccess('');

    try {
      // Special handling for authenticator
      if (selectedMethod.type === 'authenticator') {
        const response = await fetch(API.VERIFICATION_AUTHENTICATOR_SETUP, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ownerAddress })
        });

        const data = await response.json();
        
        if (response.ok) {
          setQrCode(data.qrCode);
          setTotpSecret(data.secret);
          setSuccess('Scan the QR code with your authenticator app');
        } else {
          setError(data.error || 'Failed to setup authenticator');
        }
      } else {
        // Add the method first
        const addResponse = await fetch(API.VERIFICATION_ADD_METHOD, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerAddress,
            type: selectedMethod.type,
            identifier,
            metadata: { [selectedMethod.type]: identifier }
          })
        });

        const addData = await addResponse.json();
        
        if (!addResponse.ok) {
          setError(addData.error || 'Failed to add method');
          return;
        }

        // Send OTP for verification
        const otpResponse = await fetch(API.VERIFICATION_SEND_OTP, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerAddress,
            type: selectedMethod.type,
            identifier
          })
        });

        const otpData = await otpResponse.json();
        
        if (otpResponse.ok) {
          setSuccess(`Verification code sent to ${identifier}`);
        } else {
          setError(otpData.error || 'Failed to send verification code');
        }
      }
    } catch (err) {
      setError('Failed to add verification method');
    } finally {
      setIsAddingMethod(false);
    }
  };

  const handleTelegramDeepLink = async () => {
    setIsAddingMethod(true);
    setError('');
    setSuccess('');

    try {
      // Generate deep link with wallet address
      const botUsername = TELEGRAM_CONFIG.BOT_USERNAME || 'H3IR_BOT';
      const deepLink = `https://t.me/${botUsername}?start=${ownerAddress}`;
      setTelegramDeepLink(deepLink);

      // Add Telegram method with placeholder identifier (will be updated when user verifies)
      const addResponse = await fetch(API.VERIFICATION_ADD_METHOD, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerAddress,
          type: 'telegram',
          identifier: `pending_${ownerAddress}`, // Placeholder until verified
          metadata: { 
            telegram: 'pending',
            deepLink: deepLink
          }
        })
      });

      const addData = await addResponse.json();
      
      if (!addResponse.ok) {
        setError(addData.error || 'Failed to add Telegram method');
        return;
      }

      setSuccess('Click the button below to open Telegram and verify your account');
    } catch (err) {
      setError('Failed to setup Telegram verification');
    } finally {
      setIsAddingMethod(false);
    }
  };

  const copyDeepLink = () => {
    if (telegramDeepLink) {
      navigator.clipboard.writeText(telegramDeepLink);
      setDeepLinkCopied(true);
      setTimeout(() => setDeepLinkCopied(false), 2000);
    }
  };

  const openTelegram = () => {
    if (telegramDeepLink) {
      window.open(telegramDeepLink, '_blank');
    }
  };

  const handleVerifyMethod = async () => {
    if (!verificationCode) {
      setError('Please enter the verification code');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      const response = await fetch(API.VERIFICATION_VERIFY_METHOD, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerAddress,
          type: selectedMethod.type,
          identifier: selectedMethod.type === 'authenticator' ? `auth_${ownerAddress}` : identifier,
          code: verificationCode
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setSuccess('Method verified successfully!');
        setVerificationCode('');
        setIdentifier('');
        setSelectedMethod(null);
        setQrCode('');
        setTotpSecret('');
        setTelegramDeepLink('');
        setShowAddMethod(false);
        await fetchMethods();
      } else {
        setError(data.error || 'Invalid verification code');
      }
    } catch (err) {
      setError('Failed to verify method');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRemoveMethod = async (method) => {
    if (!confirm(`Remove ${method.type} verification?`)) return;

    try {
      console.log('Removing method:', { ownerAddress, type: method.type, identifier: method.identifier });
      
      const response = await fetch(API.VERIFICATION_REMOVE_METHOD, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerAddress,
          type: method.type,
          identifier: method.identifier
        })
      });

      if (response.ok) {
        await fetchMethods();
        setSuccess('Method removed successfully');
      } else {
        const data = await response.json();
        console.error('Remove method failed:', data);
        setError(data.error || 'Failed to remove method');
      }
    } catch (err) {
      console.error('Error removing method:', err);
      setError('Failed to remove method: ' + err.message);
    }
  };

  const handleSetPrimary = async (method) => {
    try {
      const response = await fetch(API.VERIFICATION_SET_PRIMARY, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerAddress,
          type: method.type,
          identifier: method.identifier
        })
      });

      if (response.ok) {
        await fetchMethods();
        setSuccess(`${method.type} set as primary method`);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to set primary method');
      }
    } catch (err) {
      setError('Failed to set primary method');
    }
  };

  const getMethodIcon = (type) => {
    const method = VERIFICATION_METHODS.find(m => m.type === type);
    return method ? method.icon : Shield;
  };

  const getMethodColor = (type) => {
    const method = VERIFICATION_METHODS.find(m => m.type === type);
    return method ? method.color : '#666';
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
        <Loader className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="verification-methods-container" style={{ padding: '1rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Proof of Life Verification Methods</h3>
        <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
          Add multiple verification methods to ensure you can always reset your timer
        </p>
      </div>

      {/* Existing Methods */}
      {methods.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ marginBottom: '0.75rem', fontSize: '0.95rem', opacity: 0.9 }}>
            Active Methods
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {methods.map((method, index) => {
              const Icon = getMethodIcon(method.type);
              return (
                <div
                  key={`${method.type}-${method.identifier}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.75rem',
                    background: 'var(--color-surface)',
                    borderRadius: '8px',
                    border: method.priority === 1 ? '2px solid #cfb53b' : '1px solid var(--color-border)'
                  }}
                >
                  <Icon size={20} style={{ color: getMethodColor(method.type), marginRight: '0.75rem' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>
                      {method.type.charAt(0).toUpperCase() + method.type.slice(1)}
                      {method.priority === 1 && (
                        <span style={{ 
                          marginLeft: '0.5rem', 
                          fontSize: '0.75rem', 
                          color: '#cfb53b',
                          background: 'rgba(207, 181, 59, 0.2)',
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}>
                          Primary
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                      {method.identifier}
                    </div>
                  </div>
                  {method.verified ? (
                    <Check size={16} style={{ color: '#4caf50', marginRight: '0.5rem' }} />
                  ) : (
                    <AlertTriangle size={16} style={{ color: '#ffc107', marginRight: '0.5rem' }} />
                  )}
                  {method.priority !== 1 && method.verified && (
                    <button
                      onClick={() => handleSetPrimary(method)}
                      style={{
                        padding: '4px 8px',
                        fontSize: '0.8rem',
                        background: 'transparent',
                        border: '1px solid rgba(207, 181, 59, 0.5)',
                        color: '#cfb53b',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        marginRight: '0.5rem'
                      }}
                    >
                      Set Primary
                    </button>
                  )}
                  {methods.length > 1 && (
                    <button
                      onClick={() => handleRemoveMethod(method)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#ff4444',
                        padding: '4px'
                      }}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add New Method */}
      {!showAddMethod ? (
        <button
          onClick={() => setShowAddMethod(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            background: 'rgba(207, 181, 59, 0.1)',
            border: '2px dashed rgba(207, 181, 59, 0.5)',
            borderRadius: '8px',
            cursor: 'pointer',
            width: '100%',
            justifyContent: 'center',
            color: '#cfb53b',
            fontSize: '0.95rem',
            fontWeight: 500
          }}
        >
          <Plus size={20} />
          Add Verification Method
        </button>
      ) : (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          padding: '1rem'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h4 style={{ margin: 0 }}>Add New Method</h4>
            <button
              onClick={() => {
                setShowAddMethod(false);
                    setSelectedMethod(null);
                    setIdentifier('');
                    setVerificationCode('');
                    setError('');
                    setSuccess('');
                    setQrCode('');
                    setTotpSecret('');
                    setTelegramDeepLink('');
                    setDeepLinkCopied(false);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#ff4444',
                padding: '4px'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Method Selection Grid */}
          {!selectedMethod && (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1rem'
            }}>
              {VERIFICATION_METHODS.map(method => {
                const Icon = method.icon;
                return (
                  <button
                    key={method.type}
                    onClick={() => !method.disabled && setSelectedMethod(method)}
                    disabled={method.disabled}
                    style={{
                      padding: '1rem',
                      background: method.disabled ? 'rgba(128, 128, 128, 0.1)' : 'var(--color-surface)',
                      border: `2px solid ${method.disabled ? 'rgba(128, 128, 128, 0.3)' : 'transparent'}`,
                      borderRadius: '8px',
                      cursor: method.disabled ? 'not-allowed' : 'pointer',
                      opacity: method.disabled ? 0.5 : 1,
                      textAlign: 'center',
                      transition: 'all 0.2s',
                      ':hover': !method.disabled && {
                        borderColor: method.color,
                        background: 'var(--color-surface-hover)'
                      }
                    }}
                  >
                    <Icon size={24} style={{ color: method.color, marginBottom: '0.5rem' }} />
                    <div style={{ fontWeight: 500, marginBottom: '0.25rem' }}>
                      {method.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                      {method.description}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Method Setup */}
          {selectedMethod && (
            <div>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.75rem',
                marginBottom: '1rem',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                borderRadius: '8px'
              }}>
                {React.createElement(selectedMethod.icon, { 
                  size: 24, 
                  style: { color: selectedMethod.color } 
                })}
                <div>
                  <div style={{ fontWeight: 500 }}>{selectedMethod.name}</div>
                  <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                    {selectedMethod.description}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedMethod(null);
                    setIdentifier('');
                    setVerificationCode('');
                    setQrCode('');
                    setTotpSecret('');
                  }}
                  style={{
                    marginLeft: 'auto',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    opacity: 0.7
                  }}
                >
                  Change
                </button>
              </div>

              {/* Authenticator QR Code */}
              {selectedMethod.type === 'authenticator' && qrCode && (
                <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                  <img 
                    src={qrCode} 
                    alt="QR Code" 
                    style={{ 
                      maxWidth: '200px', 
                      margin: '0 auto',
                      borderRadius: '8px',
                      background: 'white',
                      padding: '8px'
                    }} 
                  />
                  <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', opacity: 0.8 }}>
                    Scan with Google Authenticator or Authy
                  </p>
                  {totpSecret && (
                    <details style={{ marginTop: '0.5rem' }}>
                      <summary style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
                        Manual entry
                      </summary>
                      <code style={{ 
                        display: 'block',
                        marginTop: '0.5rem',
                        padding: '0.5rem',
                        background: 'rgba(0, 0, 0, 0.3)',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        wordBreak: 'break-all'
                      }}>
                        {totpSecret}
                      </code>
                    </details>
                  )}
                </div>
              )}

              {/* Telegram Deep Link Flow */}
              {selectedMethod.type === 'telegram' && telegramDeepLink && (
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{
                    padding: '1rem',
                    background: 'rgba(0, 136, 204, 0.1)',
                    border: '2px solid rgba(0, 136, 204, 0.3)',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem',
                      marginBottom: '0.75rem'
                    }}>
                      <MessageCircle size={20} style={{ color: '#0088cc' }} />
                      <strong style={{ fontSize: '1rem' }}>Quick Verification via Telegram</strong>
                    </div>
                    <p style={{ fontSize: '0.9rem', marginBottom: '1rem', opacity: 0.9 }}>
                      Click the button below to open Telegram. The bot will automatically send you a verification code.
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={openTelegram}
                        style={{
                          flex: 1,
                          minWidth: '200px',
                          padding: '0.75rem 1.5rem',
                          background: '#0088cc',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 500,
                          fontSize: '1rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <MessageCircle size={18} />
                        Open Telegram Bot
                        <ExternalLink size={16} />
                      </button>
                      <button
                        onClick={copyDeepLink}
                        style={{
                          padding: '0.75rem 1rem',
                          background: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          border: '1px solid var(--color-border)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <Copy size={16} />
                        {deepLinkCopied ? 'Copied!' : 'Copy Link'}
                      </button>
                    </div>
                    <div style={{ 
                      marginTop: '0.75rem', 
                      padding: '0.5rem',
                      background: 'rgba(0, 0, 0, 0.2)',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      wordBreak: 'break-all',
                      opacity: 0.7
                    }}>
                      {telegramDeepLink}
                    </div>
                  </div>
                </div>
              )}

              {/* Input Field (for non-Telegram methods or manual Telegram entry) */}
              {selectedMethod.inputType !== 'none' && !qrCode && !(selectedMethod.type === 'telegram' && telegramDeepLink) && (
                <div style={{ marginBottom: '1rem' }}>
                  {selectedMethod.type === 'telegram' && (
                    <div style={{
                      marginBottom: '0.75rem',
                      padding: '0.75rem',
                      background: 'rgba(0, 136, 204, 0.1)',
                      border: '1px solid rgba(0, 136, 204, 0.3)',
                      borderRadius: '8px',
                      fontSize: '0.85rem'
                    }}>
                      <strong>Alternative: Manual Entry</strong>
                      <p style={{ margin: '0.5rem 0', fontSize: '0.85rem', opacity: 0.8 }}>
                        If you prefer, you can enter your Telegram ID manually. Otherwise, click "Setup Telegram" above for the quickest method.
                      </p>
                    </div>
                  )}
                  <input
                    type={selectedMethod.inputType}
                    placeholder={selectedMethod.inputPlaceholder}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              )}

              {/* Send OTP Button */}
              {!qrCode && selectedMethod.type !== 'authenticator' && !(selectedMethod.type === 'telegram' && telegramDeepLink) && (
                <button
                  onClick={handleAddMethod}
                  disabled={!identifier || isAddingMethod}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: '#cfb53b',
                    color: '#000',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: !identifier || isAddingMethod ? 'not-allowed' : 'pointer',
                    opacity: !identifier || isAddingMethod ? 0.5 : 1,
                    fontWeight: 500
                  }}
                >
                  {isAddingMethod ? 'Sending...' : selectedMethod.type === 'telegram' ? 'Setup Telegram' : 'Send Verification Code'}
                </button>
              )}

              {/* Setup Authenticator Button */}
              {selectedMethod.type === 'authenticator' && !qrCode && (
                <button
                  onClick={handleAddMethod}
                  disabled={isAddingMethod}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: '#cfb53b',
                    color: '#000',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: isAddingMethod ? 'not-allowed' : 'pointer',
                    opacity: isAddingMethod ? 0.5 : 1,
                    fontWeight: 500
                  }}
                >
                  {isAddingMethod ? 'Setting up...' : 'Setup Authenticator'}
                </button>
              )}

              {/* Verification Code Input */}
              {(success || qrCode || telegramDeepLink) && (
                <div style={{ marginTop: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                    {telegramDeepLink ? 'After opening Telegram, enter the verification code you received:' : 'Enter verification code:'}
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      placeholder={selectedMethod.type === 'authenticator' ? '6-digit code' : 'Enter code'}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      maxLength={selectedMethod.type === 'authenticator' ? 6 : undefined}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        fontSize: '1rem'
                      }}
                    />
                    <button
                      onClick={handleVerifyMethod}
                      disabled={!verificationCode || isVerifying}
                      style={{
                        padding: '0.75rem 1.5rem',
                        background: '#4caf50',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: !verificationCode || isVerifying ? 'not-allowed' : 'pointer',
                        opacity: !verificationCode || isVerifying ? 0.5 : 1,
                        fontWeight: 500
                      }}
                    >
                      {isVerifying ? 'Verifying...' : 'Verify'}
                    </button>
                  </div>
                  {telegramDeepLink && (
                    <p style={{ 
                      marginTop: '0.5rem', 
                      fontSize: '0.8rem', 
                      opacity: 0.7,
                      fontStyle: 'italic'
                    }}>
                      💡 Don't have the code yet? Make sure you clicked "Open Telegram Bot" above and started a chat with the bot.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Error/Success Messages */}
      {error && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'rgba(255, 68, 68, 0.1)',
          border: '1px solid rgba(255, 68, 68, 0.3)',
          borderRadius: '8px',
          color: '#ff4444'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'rgba(76, 175, 80, 0.1)',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '8px',
          color: '#4caf50'
        }}>
          {success}
        </div>
      )}
    </div>
  );
}

export default VerificationMethodSelector;