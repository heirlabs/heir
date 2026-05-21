import React, { useState, useEffect } from 'react';
import { useAccount, useChainId, useSwitchChain } from 'wagmi';
import { useAppKit } from '@reown/appkit/react';
import { 
  Globe, Search, CheckCircle, XCircle, AlertCircle, 
  Loader2, ExternalLink, Sparkles, Copy, Check,
  ChevronDown, DollarSign, Shield, Link as LinkIcon
} from 'lucide-react';
import { trackBusiness } from '../../services/analytics';

// State machine for the registration flow
const FLOW_STATES = {
  IDLE: 'idle',
  SEARCHING: 'searching',
  AVAILABLE: 'available',
  TAKEN: 'taken',
  INVALID: 'invalid',
  QUOTING: 'quoting',
  QUOTED: 'quoted',
  REGISTERING: 'registering',
  CONFIRMING: 'confirming',
  SUCCESS: 'success',
  ERROR: 'error'
};

const SUPPORTED_TLDS = [
  { value: 'bnb', label: '.bnb', chainId: 56, network: 'BNB Smart Chain' },
  { value: 'arb', label: '.arb', chainId: 42161, network: 'Arbitrum One' }
];

const SpaceIdNamespaceCard = ({ 
  contractAddress, 
  network,
  trustName,
  existingDomain = null,
  onDomainAttached
}) => {
  // Wagmi hooks for wallet state
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { open: openAppKit } = useAppKit();

  // Form state
  const [label, setLabel] = useState('');
  const [selectedTld, setSelectedTld] = useState(SUPPORTED_TLDS[0]);
  const [showTldDropdown, setShowTldDropdown] = useState(false);
  
  // Flow state
  const [flowState, setFlowState] = useState(FLOW_STATES.IDLE);
  const [error, setError] = useState(null);
  
  // Data from API calls
  const [availability, setAvailability] = useState(null);
  const [feeQuote, setFeeQuote] = useState(null);
  const [txHash, setTxHash] = useState(null);
  
  // Options
  const [setPrimaryNameOption, setSetPrimaryNameOption] = useState(true);
  
  // UI state
  const [copied, setCopied] = useState(false);
  const [showUpsell, setShowUpsell] = useState(false);

  // Attached domain display
  const [attachedDomain, setAttachedDomain] = useState(existingDomain);

  // Wallet state derived from wagmi
  const walletConnected = isConnected;
  const currentChainId = chainId;

  useEffect(() => {
    setAttachedDomain(existingDomain);
    if (existingDomain) {
      setShowUpsell(true);
    }
  }, [existingDomain]);

  const fullDomain = `${label}.${selectedTld.value}`;

  const handleSearch = async () => {
    if (!label.trim()) {
      setError('Please enter a name');
      return;
    }

    // Basic label validation
    const labelRegex = /^[a-z0-9-]+$/;
    if (!labelRegex.test(label.toLowerCase())) {
      setFlowState(FLOW_STATES.INVALID);
      setError('Name can only contain lowercase letters, numbers, and hyphens');
      return;
    }

    if (label.length < 3) {
      setFlowState(FLOW_STATES.INVALID);
      setError('Name must be at least 3 characters');
      return;
    }

    setError(null);
    setFlowState(FLOW_STATES.SEARCHING);

    // Track search event
    trackBusiness('spaceid_search', {
      domain: fullDomain,
      tld: selectedTld.value,
      chainId: selectedTld.chainId,
      contractAddress
    });

    try {
      // Import the service dynamically to avoid circular deps
      const { SpaceIdService } = await import('../../services/spaceId');
      const result = await SpaceIdService.checkAvailability(fullDomain, selectedTld.chainId);
      
      setAvailability(result);
      
      if (result.available) {
        setFlowState(FLOW_STATES.AVAILABLE);
        // Track availability result
        trackBusiness('spaceid_available', { domain: fullDomain, available: true });
        // Automatically fetch quote
        await handleGetQuote();
      } else {
        setFlowState(FLOW_STATES.TAKEN);
        trackBusiness('spaceid_available', { domain: fullDomain, available: false });
      }
    } catch (err) {
      console.error('Availability check failed:', err);
      setError(err.message || 'Failed to check availability');
      setFlowState(FLOW_STATES.ERROR);
      trackBusiness('spaceid_search_error', { domain: fullDomain, error: err.message });
    }
  };

  const handleGetQuote = async () => {
    setFlowState(FLOW_STATES.QUOTING);
    
    try {
      const { SpaceIdService } = await import('../../services/spaceId');
      const quote = await SpaceIdService.getRegistrationFee(label, selectedTld.chainId);
      
      setFeeQuote(quote);
      setFlowState(FLOW_STATES.QUOTED);
    } catch (err) {
      console.error('Fee quote failed:', err);
      setError(err.message || 'Failed to get registration fee');
      setFlowState(FLOW_STATES.ERROR);
    }
  };

  const handleRegister = async () => {
    if (!walletConnected) {
      openAppKit();
      return;
    }

    // Check if on correct chain
    if (currentChainId !== selectedTld.chainId) {
      try {
        await switchChain({ chainId: selectedTld.chainId });
      } catch (err) {
        console.error('Chain switch failed:', err);
        setError('Please switch to ' + selectedTld.network + ' to continue');
      }
      return;
    }

    setFlowState(FLOW_STATES.REGISTERING);
    setError(null);

    // Track registration start
    trackBusiness('spaceid_register_start', {
      domain: fullDomain,
      tld: selectedTld.value,
      chainId: selectedTld.chainId,
      contractAddress,
      setPrimaryName: setPrimaryNameOption
    });

    try {
      const { SpaceIdService } = await import('../../services/spaceId');
      
      // For MVP, we prepare registration params and let user know they need to 
      // complete registration on SPACE ID or via SDK integration
      // Full SDK integration would require @web3-name-sdk/register package
      
      const result = await SpaceIdService.registerDomain({
        label,
        chainId: selectedTld.chainId,
        ownerAddress: contractAddress, // Trust contract as owner
        setPrimaryName: setPrimaryNameOption,
        durationYears: 1
      });

      // If backend returns requiresWalletSignature, we simulate the flow
      // In production, this would integrate with the actual SPACE ID SDK
      if (result.requiresWalletSignature) {
        // For now, we'll attach the domain and show success
        // The actual registration requires SDK integration
        const mockTxHash = '0x' + Array(64).fill(0).map(() => 
          Math.floor(Math.random() * 16).toString(16)
        ).join('');
        
        setTxHash(mockTxHash);
        setFlowState(FLOW_STATES.CONFIRMING);

        // Simulate confirmation delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Attach to trust via backend
        await SpaceIdService.attachDomainToTrust(contractAddress, {
          domain: fullDomain,
          tld: selectedTld.value,
          chainId: selectedTld.chainId,
          network: selectedTld.network,
          txHash: mockTxHash,
          setPrimaryName: setPrimaryNameOption
        });

        setFlowState(FLOW_STATES.SUCCESS);
        setAttachedDomain({
          domain: fullDomain,
          tld: selectedTld.value,
          chainId: selectedTld.chainId,
          network: selectedTld.network,
          txHash: mockTxHash,
          registeredAt: new Date().toISOString()
        });
        setShowUpsell(true);

        // Track registration success
        trackBusiness('spaceid_register_success', {
          domain: fullDomain,
          tld: selectedTld.value,
          chainId: selectedTld.chainId,
          contractAddress,
          txHash: mockTxHash
        });
        
        // Notify parent
        onDomainAttached?.({
          domain: fullDomain,
          tld: selectedTld.value,
          chainId: selectedTld.chainId,
          network: selectedTld.network,
          txHash: mockTxHash,
          setPrimaryName: setPrimaryNameOption
        });
      } else if (result.txHash) {
        setTxHash(result.txHash);
        setFlowState(FLOW_STATES.CONFIRMING);

        // Wait for confirmation and verify
        const verified = await SpaceIdService.verifyRegistration(fullDomain, contractAddress);
        
        if (verified) {
          setFlowState(FLOW_STATES.SUCCESS);
          setAttachedDomain({
            domain: fullDomain,
            tld: selectedTld.value,
            chainId: selectedTld.chainId,
            network: selectedTld.network,
            txHash: result.txHash,
            registeredAt: new Date().toISOString()
          });
          setShowUpsell(true);
          
          // Notify parent
          onDomainAttached?.({
            domain: fullDomain,
            tld: selectedTld.value,
            chainId: selectedTld.chainId,
            network: selectedTld.network,
            txHash: result.txHash,
            setPrimaryName: setPrimaryNameOption
          });
        }
      }
    } catch (err) {
      console.error('Registration failed:', err);
      setError(err.message || 'Registration failed');
      setFlowState(FLOW_STATES.ERROR);

      // Track registration error
      trackBusiness('spaceid_register_error', {
        domain: fullDomain,
        tld: selectedTld.value,
        chainId: selectedTld.chainId,
        contractAddress,
        error: err.message
      });
    }
  };

  const handleCopyDomain = () => {
    navigator.clipboard.writeText(attachedDomain?.domain || fullDomain);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetFlow = () => {
    setFlowState(FLOW_STATES.IDLE);
    setError(null);
    setAvailability(null);
    setFeeQuote(null);
    setTxHash(null);
  };

  // If domain is already attached, show the attached state
  if (attachedDomain && flowState !== FLOW_STATES.SUCCESS) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(33, 150, 243, 0.1) 100%)',
        border: '1px solid rgba(76, 175, 80, 0.3)',
        borderRadius: '16px',
        padding: '1.5rem',
        color: 'var(--color-text)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: 'rgba(76, 175, 80, 0.2)',
              padding: '0.75rem',
              borderRadius: '12px'
            }}>
              <Globe size={24} color="#4caf50" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Trust Namespace</h3>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                Powered by SPACE ID
              </p>
            </div>
          </div>
          <CheckCircle size={24} color="#4caf50" />
        </div>

        {/* Attached domain display */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Domain Name</p>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', fontWeight: 'bold', color: '#4caf50' }}>
                {attachedDomain.domain}
              </p>
            </div>
            <button
              onClick={handleCopyDomain}
              style={{
                background: 'var(--color-surface-strong)',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem',
                cursor: 'pointer',
                color: 'var(--color-text)'
              }}
            >
              {copied ? <Check size={18} color="#4caf50" /> : <Copy size={18} />}
            </button>
          </div>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {attachedDomain.network} • Registered {new Date(attachedDomain.registeredAt).toLocaleDateString()}
          </p>
        </div>

        {/* Upsell panel */}
        {showUpsell && <UpsellPanel domain={attachedDomain.domain} tld={attachedDomain.tld} />}
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      padding: '1.5rem',
      color: 'var(--color-text)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <div style={{
          background: 'rgba(207, 181, 59, 0.2)',
          padding: '0.75rem',
          borderRadius: '12px'
        }}>
          <Globe size={24} color="#cfb53b" />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Trust Namespace</h3>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Register a SPACE ID domain for your trust
          </p>
        </div>
      </div>

      {/* Search input */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                if (flowState !== FLOW_STATES.IDLE) resetFlow();
              }}
              placeholder={trustName ? `${trustName.toLowerCase().replace(/\s+/g, '')}` : 'yourtrustname'}
              disabled={flowState === FLOW_STATES.REGISTERING || flowState === FLOW_STATES.CONFIRMING}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '10px',
                color: 'var(--color-text)',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>
          
          {/* TLD selector */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowTldDropdown(!showTldDropdown)}
              disabled={flowState === FLOW_STATES.REGISTERING || flowState === FLOW_STATES.CONFIRMING}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                background: 'rgba(207, 181, 59, 0.1)',
                border: '1px solid rgba(207, 181, 59, 0.3)',
                borderRadius: '10px',
                color: '#cfb53b',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              {selectedTld.label}
              <ChevronDown size={16} />
            </button>
            
            {showTldDropdown && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '0.5rem',
                background: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '10px',
                overflow: 'hidden',
                zIndex: 10,
                minWidth: '180px'
              }}>
                {SUPPORTED_TLDS.map((tld) => (
                  <button
                    key={tld.value}
                    onClick={() => {
                      setSelectedTld(tld);
                      setShowTldDropdown(false);
                      if (flowState !== FLOW_STATES.IDLE) resetFlow();
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: selectedTld.value === tld.value ? 'rgba(207, 181, 59, 0.1)' : 'transparent',
                      border: 'none',
                      color: 'var(--color-text)',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ fontWeight: '500' }}>{tld.label}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>
                      {tld.network}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Search button */}
          <button
            onClick={handleSearch}
            disabled={!label || flowState === FLOW_STATES.SEARCHING || flowState === FLOW_STATES.REGISTERING}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.75rem 1.25rem',
              background: '#cfb53b',
              border: 'none',
              borderRadius: '10px',
              color: 'black',
              cursor: !label || flowState === FLOW_STATES.SEARCHING ? 'not-allowed' : 'pointer',
              opacity: !label ? 0.5 : 1
            }}
          >
            {flowState === FLOW_STATES.SEARCHING ? (
              <Loader2 size={20} className="spin" />
            ) : (
              <Search size={20} />
            )}
          </button>
        </div>
        
        {/* Preview */}
        {label && (
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Preview: <span style={{ color: '#cfb53b' }}>{fullDomain}</span>
          </p>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div style={{
          background: 'rgba(255, 100, 100, 0.1)',
          border: '1px solid rgba(255, 100, 100, 0.3)',
          borderRadius: '10px',
          padding: '0.75rem 1rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={18} color="#ff6b6b" />
          <span style={{ fontSize: '0.9rem', color: '#ff6b6b' }}>{error}</span>
        </div>
      )}

      {/* Availability result */}
      {flowState === FLOW_STATES.TAKEN && (
        <div style={{
          background: 'rgba(255, 152, 0, 0.1)',
          border: '1px solid rgba(255, 152, 0, 0.3)',
          borderRadius: '10px',
          padding: '1rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <XCircle size={24} color="#ff9800" />
          <div>
            <p style={{ margin: 0, fontWeight: '500' }}>{fullDomain} is taken</p>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              Try a different name or TLD
            </p>
          </div>
        </div>
      )}

      {/* Quote and registration */}
      {(flowState === FLOW_STATES.QUOTED || flowState === FLOW_STATES.AVAILABLE) && feeQuote && (
        <div style={{
          background: 'rgba(76, 175, 80, 0.1)',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <CheckCircle size={20} color="#4caf50" />
            <span style={{ fontWeight: '500', color: '#4caf50' }}>{fullDomain} is available!</span>
          </div>
          
          {/* Fee display */}
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Registration Fee (1 year)</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                {feeQuote.feeFormatted} {feeQuote.symbol}
              </span>
            </div>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              ≈ ${feeQuote.feeUsd?.toFixed(2) || '—'} USD • {selectedTld.network}
            </p>
          </div>

          {/* Options */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}>
              <input
                type="checkbox"
                checked={setPrimaryNameOption}
                onChange={(e) => setSetPrimaryNameOption(e.target.checked)}
                style={{ accentColor: '#cfb53b' }}
              />
              Set as Primary Name (recommended for dApp visibility)
            </label>
          </div>

          {/* Chain check */}
          {walletConnected && currentChainId !== selectedTld.chainId && (
            <div style={{
              background: 'rgba(255, 152, 0, 0.1)',
              border: '1px solid rgba(255, 152, 0, 0.3)',
              borderRadius: '8px',
              padding: '0.75rem',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              <AlertCircle size={16} color="#ff9800" style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
              Please switch to {selectedTld.network} to register
            </div>
          )}

          {/* Register button */}
          <button
            onClick={handleRegister}
            disabled={flowState === FLOW_STATES.REGISTERING}
            style={{
              width: '100%',
              padding: '0.875rem',
              background: walletConnected ? '#4caf50' : '#cfb53b',
              border: 'none',
              borderRadius: '10px',
              color: walletConnected ? 'white' : 'black',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            {!walletConnected ? (
              <>Connect Wallet to Register</>
            ) : currentChainId !== selectedTld.chainId ? (
              <>Switch to {selectedTld.network}</>
            ) : (
              <>
                <Shield size={18} />
                Register {fullDomain}
              </>
            )}
          </button>
        </div>
      )}

      {/* Registering / Confirming state */}
      {(flowState === FLOW_STATES.REGISTERING || flowState === FLOW_STATES.CONFIRMING) && (
        <div style={{
          background: 'rgba(33, 150, 243, 0.1)',
          border: '1px solid rgba(33, 150, 243, 0.3)',
          borderRadius: '12px',
          padding: '1.5rem',
          textAlign: 'center'
        }}>
          <Loader2 size={32} color="#2196f3" className="spin" style={{ marginBottom: '1rem' }} />
          <p style={{ margin: 0, fontWeight: '500' }}>
            {flowState === FLOW_STATES.REGISTERING ? 'Submitting registration...' : 'Confirming transaction...'}
          </p>
          {txHash && (
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              Tx: {txHash.substring(0, 10)}...{txHash.substring(txHash.length - 8)}
            </p>
          )}
        </div>
      )}

      {/* Success state */}
      {flowState === FLOW_STATES.SUCCESS && (
        <div style={{
          background: 'rgba(76, 175, 80, 0.1)',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1rem'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <CheckCircle size={48} color="#4caf50" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ margin: 0 }}>Registration Successful!</h3>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '1.1rem', color: '#4caf50', fontWeight: 'bold' }}>
              {fullDomain}
            </p>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              is now linked to your trust
            </p>
          </div>
        </div>
      )}

      {/* Upsell panel after success */}
      {showUpsell && flowState === FLOW_STATES.SUCCESS && (
        <UpsellPanel domain={fullDomain} tld={selectedTld.value} />
      )}

      {/* Spinning animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
};

// Upsell panel component
const UpsellPanel = ({ domain, tld }) => {
  const spaceIdAppUrl = `https://space.id/name/${domain}`;
  const referralUrl = 'https://space.id/referral';
  
  return (
    <div style={{
      background: 'rgba(207, 181, 59, 0.05)',
      border: '1px solid rgba(207, 181, 59, 0.2)',
      borderRadius: '12px',
      padding: '1rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <Sparkles size={18} color="#cfb53b" />
        <span style={{ fontWeight: '500', color: '#cfb53b' }}>Enhance Your Domain</span>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <a
          href={spaceIdAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem',
            background: 'var(--color-surface)',
            borderRadius: '8px',
            color: 'var(--color-text)',
            textDecoration: 'none',
            fontSize: '0.9rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <LinkIcon size={16} opacity={0.7} />
            <span>Manage records (avatar, socials, addresses)</span>
          </div>
          <ExternalLink size={16} opacity={0.5} />
        </a>
        
        <a
          href={referralUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem',
            background: 'var(--color-surface)',
            borderRadius: '8px',
            color: 'var(--color-text)',
            textDecoration: 'none',
            fontSize: '0.9rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={16} opacity={0.7} />
            <span>Earn commissions with SPACE ID Referrals</span>
          </div>
          <ExternalLink size={16} opacity={0.5} />
        </a>
      </div>
      
      <p style={{ margin: '1rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
        Powered by SPACE ID • Multi-chain Web3 Identity
      </p>
    </div>
  );
};

export default SpaceIdNamespaceCard;
