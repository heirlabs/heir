import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppKit, useAppKitAccount, useAppKitNetwork } from '@reown/appkit/react';
import CustomConnectButton from '../CustomConnectButton';
import WalletGeneratorModal from './WalletGeneratorModal';
import { Wallet, Users, Plus, X, User, Shield } from 'lucide-react';

const EVM_CHAINS = [
  { id: 'ethereum', name: 'Ethereum', icon: 'Ξ' },
  { id: 'polygon', name: 'Polygon', icon: '⬟' },
  { id: 'base', name: 'Base', icon: '⬬' },
  { id: 'avalanche', name: 'Avalanche', icon: '▲' },
  { id: 'arbitrum', name: 'Arbitrum', icon: '⟠' },
  { id: 'optimism', name: 'Optimism', icon: '🔴' },
];

const BlockchainSelection = React.memo(function BlockchainSelection({ formData, updateFormData, nextStep }) {
  const { open } = useAppKit();
  const account = useAppKitAccount();
  const network = useAppKitNetwork();
  const [showWalletGenerator, setShowWalletGenerator] = useState(false);
  const [newSignerAddress, setNewSignerAddress] = useState('');
  const [signerError, setSignerError] = useState('');
  
  // Extract values with fallbacks
  const address = account?.address || '';
  const isConnected = account?.isConnected || false;
  const caipNetwork = network?.caipNetwork || null;

  // Initialize ownership from formData or default to single
  const ownership = formData.ownership || { mode: 'single', signers: [], threshold: 1 };

  // Auto-fill wallet address when connected
  useEffect(() => {
    console.log('Wallet state:', { 
      isConnected, 
      address, 
      caipNetwork,
      accountObj: account,
      networkObj: network 
    });
    
    if (isConnected && address) {
      console.log('Setting owner address:', address);
      // Only update if address has changed or is empty
      if (!formData.ownerAddress || formData.ownerAddress !== address) {
        updateFormData('ownerAddress', address);
      }
      
      try {
        if (caipNetwork?.chainNamespace === 'eip155') {
          if (formData.blockchain !== 'evm') {
            updateFormData('blockchain', 'evm');
          }
          // Try to match chain
          // Note: caipNetwork.id might be number or string
          const chainName = caipNetwork.name?.toLowerCase();
          if (chainName) {
            const matchedChain = EVM_CHAINS.find(c => chainName.includes(c.id));
            if (matchedChain && formData.evmChain !== matchedChain.id) {
              updateFormData('evmChain', matchedChain.id);
            }
          }
        } else if (caipNetwork?.chainNamespace === 'solana') {
          if (formData.blockchain !== 'solana') {
            updateFormData('blockchain', 'solana');
          }
        }
      } catch (err) {
        console.error('Error auto-detecting blockchain:', err);
      }
    }
  }, [isConnected, address, caipNetwork, formData.ownerAddress, formData.blockchain, formData.evmChain, updateFormData]);

  // Get current blockchain with default
  const currentBlockchain = formData.blockchain || 'evm';
  
  // Set defaults on mount (only once)
  useEffect(() => {
    // Set default blockchain if not already set
    if (!formData.blockchain) {
      updateFormData('blockchain', 'evm');
    }
    if (!formData.evmChain) {
      updateFormData('evmChain', 'ethereum');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBlockchainSelect = (blockchain) => {
    updateFormData('blockchain', blockchain);
    // Set default EVM chain when selecting EVM
    if (blockchain === 'evm' && !formData.evmChain) {
      updateFormData('evmChain', 'ethereum');
    }
    // Set default TON network when selecting TON
    if (blockchain === 'ton' && !formData.tonNetwork) {
      updateFormData('tonNetwork', 'testnet');
    }
    // If selecting different blockchain, prompt to switch/connect
    if (isConnected) {
        try {
          if (blockchain === 'evm' && caipNetwork?.chainNamespace !== 'eip155') {
               open({ view: 'Networks' });
          } else if (blockchain === 'solana' && caipNetwork?.chainNamespace !== 'solana') {
               open({ view: 'Networks' });
          }
        } catch (err) {
          console.error('Error opening network modal:', err);
        }
        // TON doesn't support WalletConnect yet, so we'll handle it separately
    }
  };

  const handleOwnerAddressChange = (e) => {
    const value = e.target.value;
    console.log('Address input changed:', value);
    updateFormData('ownerAddress', value);
  };

  const handleWalletGenerated = (generatedAddress) => {
    updateFormData('ownerAddress', generatedAddress);
    setShowWalletGenerator(false);
  };

  const isValidAddress = (addr, chain) => {
    if (!addr) return false;
    
    if (chain === 'evm') {
      return /^0x[a-fA-F0-9]{40}$/.test(addr);
    }
    if (chain === 'solana') {
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr);
    }
    if (chain === 'ton') {
      return /^(EQ|UQ)[A-Za-z0-9_-]{46}$/.test(addr);
    }
    
    return false;
  };

  // Ownership mode handlers
  const handleOwnershipModeChange = (mode) => {
    const newOwnership = { 
      ...ownership, 
      mode,
      // When switching to multisig, initialize signers with ownerAddress if available
      signers: mode === 'multisig' && formData.ownerAddress && ownership.signers.length === 0
        ? [formData.ownerAddress]
        : ownership.signers,
      threshold: mode === 'single' ? 1 : ownership.threshold
    };
    updateFormData('ownership', newOwnership);
  };

  const handleAddSigner = () => {
    setSignerError('');
    
    if (!newSignerAddress.trim()) {
      setSignerError('Please enter an address');
      return;
    }
    
    if (!isValidAddress(newSignerAddress.trim(), currentBlockchain)) {
      setSignerError(`Invalid ${currentBlockchain.toUpperCase()} address format`);
      return;
    }
    
    const normalizedAddress = newSignerAddress.trim();
    const currentSigners = ownership.signers || [];
    
    // Check for duplicates (case-insensitive for EVM)
    const isDuplicate = currentSigners.some(s => 
      currentBlockchain === 'evm' 
        ? s.toLowerCase() === normalizedAddress.toLowerCase()
        : s === normalizedAddress
    );
    
    if (isDuplicate) {
      setSignerError('This address is already a signer');
      return;
    }
    
    const newSigners = [...currentSigners, normalizedAddress];
    const newThreshold = Math.min(ownership.threshold, newSigners.length) || 1;
    
    updateFormData('ownership', {
      ...ownership,
      signers: newSigners,
      threshold: newThreshold
    });
    setNewSignerAddress('');
  };

  const handleRemoveSigner = (index) => {
    const newSigners = ownership.signers.filter((_, i) => i !== index);
    const newThreshold = Math.min(ownership.threshold, newSigners.length) || 1;
    
    updateFormData('ownership', {
      ...ownership,
      signers: newSigners,
      threshold: newThreshold
    });
  };

  const handleThresholdChange = (newThreshold) => {
    updateFormData('ownership', {
      ...ownership,
      threshold: Math.max(1, Math.min(newThreshold, ownership.signers.length || 1))
    });
  };

  // Validate multisig configuration
  const isMultisigValid = () => {
    if (ownership.mode !== 'multisig') return true;
    
    const signers = ownership.signers || [];
    if (signers.length === 0) return false;
    if (ownership.threshold < 1 || ownership.threshold > signers.length) return false;
    
    // Check all signers are valid addresses
    return signers.every(s => isValidAddress(s, currentBlockchain));
  };

  // Use currentBlockchain for validation (includes default)
  const canProceed = currentBlockchain && 
                    formData.ownerAddress && 
                    formData.ownerAddress.trim() !== '' &&
                    isValidAddress(formData.ownerAddress, currentBlockchain) &&
                    isMultisigValid();

  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>Select Blockchain</h2>
        <p>Connect your wallet or choose the blockchain network manually.</p>
      </div>

      <div className="form-group" style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <CustomConnectButton label="Connect Wallet" />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowWalletGenerator(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.5rem'
            }}
          >
            <Wallet size={18} />
            Generate New Wallet
          </button>
        </div>
        {!isConnected && <p style={{ marginTop: '0.5rem', opacity: 0.7, fontSize: '0.9rem' }}>Connect an existing wallet or generate a new one</p>}
      </div>

      <div className="form-group">
        <label>Blockchain Type</label>
        <div className="blockchain-options" role="radiogroup" aria-label="Select blockchain type">
          <motion.button
            className={`blockchain-card ${currentBlockchain === 'evm' ? 'selected' : ''}`}
            onClick={() => handleBlockchainSelect('evm')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            role="radio"
            aria-checked={currentBlockchain === 'evm'}
            aria-label="EVM-Compatible blockchains like Ethereum, Polygon, Base"
            tabIndex={0}
          >
            <div className="blockchain-icon">EVM</div>
            <div className="blockchain-name">EVM-Compatible</div>
            <div className="blockchain-desc">Ethereum, Polygon, Base, etc.</div>
          </motion.button>

          <motion.button
            className={`blockchain-card ${currentBlockchain === 'solana' ? 'selected' : ''}`}
            onClick={() => handleBlockchainSelect('solana')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            role="radio"
            aria-checked={currentBlockchain === 'solana'}
            aria-label="Solana blockchain with fast, low-cost transactions"
            tabIndex={0}
          >
            <div className="blockchain-icon">◎</div>
            <div className="blockchain-name">Solana</div>
            <div className="blockchain-desc">Fast, low-cost transactions</div>
          </motion.button>

          <motion.button
            className={`blockchain-card ${currentBlockchain === 'ton' ? 'selected' : ''}`}
            onClick={() => handleBlockchainSelect('ton')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            role="radio"
            aria-checked={currentBlockchain === 'ton'}
            aria-label="TON - The Open Network blockchain"
            tabIndex={0}
          >
            <div className="blockchain-icon">💎</div>
            <div className="blockchain-name">TON</div>
            <div className="blockchain-desc">The Open Network</div>
          </motion.button>
        </div>
      </div>

      {currentBlockchain === 'evm' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="form-group"
        >
          <label>EVM Chain</label>
          <select
            value={formData.evmChain || 'ethereum'}
            onChange={(e) => updateFormData('evmChain', e.target.value)}
          >
            {EVM_CHAINS.map(chain => (
              <option key={chain.id} value={chain.id}>{chain.name}</option>
            ))}
          </select>
        </motion.div>
      )}

      {currentBlockchain === 'ton' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="form-group"
        >
          <label>TON Network</label>
          <select
            value={formData.tonNetwork || 'testnet'}
            onChange={(e) => updateFormData('tonNetwork', e.target.value)}
          >
            <option value="testnet">Testnet (recommended for testing)</option>
            <option value="mainnet">Mainnet (real TON required)</option>
          </select>
          <p className="help-text">
            Start with testnet to test your contract without spending real TON. Switch to mainnet when ready for production.
          </p>
        </motion.div>
      )}

      <div className="form-group">
        <label>Owner Wallet Address</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder={
              currentBlockchain === 'evm' ? '0x...' : 
              currentBlockchain === 'ton' ? 'EQ... (TON address)' :
              'Enter Solana address'
            }
            value={formData.ownerAddress || ''}
            onChange={handleOwnerAddressChange}
            style={{ 
              flex: 1,
              borderColor: formData.ownerAddress && !isValidAddress(formData.ownerAddress, currentBlockchain) ? '#ff4444' : undefined
            }}
          />
          {isConnected && address && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => updateFormData('ownerAddress', address)}
              style={{ whiteSpace: 'nowrap' }}
            >
              Use Connected Wallet
            </button>
          )}
        </div>
        {formData.ownerAddress && !isValidAddress(formData.ownerAddress, currentBlockchain) && (
          <p style={{ color: '#ff4444', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Invalid address format for {currentBlockchain} blockchain
          </p>
        )}
        <p className="help-text">
          {currentBlockchain === 'ton' 
            ? 'Enter your TON wallet address. The contract will be owned by this address.'
            : 'This is your wallet address. The contract will be owned by this address.'
          }
        </p>
      </div>

      {/* Ownership Mode Section */}
      <div className="form-group" style={{ marginTop: '2rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={18} />
          Ownership Mode
        </label>
        <p className="help-text" style={{ marginBottom: '1rem' }}>
          Choose single owner for simplicity, or multisig for shared control requiring multiple approvals.
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <motion.button
            type="button"
            className={`ownership-mode-btn ${ownership.mode === 'single' ? 'selected' : ''}`}
            onClick={() => handleOwnershipModeChange('single')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{
              flex: 1,
              padding: '1rem',
              background: ownership.mode === 'single' 
                ? 'rgba(207, 181, 59, 0.2)' 
                : 'var(--color-surface)',
              border: ownership.mode === 'single' 
                ? '2px solid #cfb53b' 
                : '2px solid var(--color-border)',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <User size={24} color={ownership.mode === 'single' ? '#cfb53b' : '#888'} />
            <span style={{ fontWeight: 500, color: ownership.mode === 'single' ? '#cfb53b' : '#fff' }}>
              Single Owner
            </span>
            <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>
              One wallet controls the contract
            </span>
          </motion.button>

          <motion.button
            type="button"
            className={`ownership-mode-btn ${ownership.mode === 'multisig' ? 'selected' : ''}`}
            onClick={() => handleOwnershipModeChange('multisig')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{
              flex: 1,
              padding: '1rem',
              background: ownership.mode === 'multisig' 
                ? 'rgba(207, 181, 59, 0.2)' 
                : 'var(--color-surface)',
              border: ownership.mode === 'multisig' 
                ? '2px solid #cfb53b' 
                : '2px solid var(--color-border)',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Users size={24} color={ownership.mode === 'multisig' ? '#cfb53b' : '#888'} />
            <span style={{ fontWeight: 500, color: ownership.mode === 'multisig' ? '#cfb53b' : '#fff' }}>
              Multisig (M-of-N)
            </span>
            <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>
              Multiple approvals required
            </span>
          </motion.button>
        </div>

        {/* Multisig Configuration */}
        <AnimatePresence>
          {ownership.mode === 'multisig' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{
                background: 'rgba(207, 181, 59, 0.05)',
                border: '1px solid rgba(207, 181, 59, 0.2)',
                borderRadius: '8px',
                padding: '1.5rem',
                marginTop: '1rem'
              }}
            >
              <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={18} />
                Multisig Signers
              </h4>
              
              {/* Signers List */}
              <div style={{ marginBottom: '1rem' }}>
                {(ownership.signers || []).length === 0 ? (
                  <p style={{ opacity: 0.6, fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>
                    No signers added yet. Add at least one signer below.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {(ownership.signers || []).map((signer, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.75rem',
                          background: 'var(--color-surface)',
                          borderRadius: '6px'
                        }}
                      >
                        <span style={{ 
                          width: '24px', 
                          height: '24px', 
                          borderRadius: '50%', 
                          background: '#cfb53b', 
                          color: '#000',
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>
                          {index + 1}
                        </span>
                        <span style={{ 
                          flex: 1, 
                          fontFamily: 'monospace', 
                          fontSize: '0.85rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {signer.slice(0, 10)}...{signer.slice(-8)}
                        </span>
                        {signer.toLowerCase() === formData.ownerAddress?.toLowerCase() && (
                          <span style={{ 
                            fontSize: '0.7rem', 
                            background: 'rgba(207, 181, 59, 0.3)', 
                            padding: '2px 6px', 
                            borderRadius: '4px',
                            color: '#cfb53b'
                          }}>
                            Primary
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveSigner(index)}
                          style={{
                            background: 'rgba(255, 68, 68, 0.2)',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Remove signer"
                        >
                          <X size={16} color="#ff4444" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Signer Input */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
                  Add Signer Address
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder={
                      currentBlockchain === 'evm' ? '0x...' : 
                      currentBlockchain === 'ton' ? 'EQ...' :
                      'Solana address'
                    }
                    value={newSignerAddress}
                    onChange={(e) => {
                      setNewSignerAddress(e.target.value);
                      setSignerError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSigner()}
                    style={{ 
                      flex: 1,
                      padding: '0.75rem',
                      borderColor: signerError ? '#ff4444' : undefined
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleAddSigner}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.75rem 1rem'
                    }}
                  >
                    <Plus size={18} />
                    Add
                  </button>
                </div>
                {signerError && (
                  <p style={{ color: '#ff4444', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                    {signerError}
                  </p>
                )}
                {formData.ownerAddress && !ownership.signers?.some(s => 
                  currentBlockchain === 'evm' 
                    ? s.toLowerCase() === formData.ownerAddress.toLowerCase()
                    : s === formData.ownerAddress
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewSignerAddress(formData.ownerAddress);
                      handleAddSigner();
                    }}
                    style={{
                      marginTop: '0.5rem',
                      background: 'transparent',
                      border: 'none',
                      color: '#cfb53b',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      textDecoration: 'underline'
                    }}
                  >
                    + Add primary owner as signer
                  </button>
                )}
              </div>

              {/* Threshold Selector */}
              {(ownership.signers || []).length > 0 && (
                <div>
                  <label style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
                    Approval Threshold
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <select
                      value={ownership.threshold || 1}
                      onChange={(e) => handleThresholdChange(parseInt(e.target.value))}
                      style={{ 
                        padding: '0.75rem', 
                        minWidth: '80px',
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                        color: 'var(--color-text)'
                      }}
                    >
                      {Array.from({ length: ownership.signers?.length || 1 }, (_, i) => i + 1).map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <span style={{ opacity: 0.8 }}>
                      of {ownership.signers?.length || 0} signers required to approve actions
                    </span>
                  </div>
                  <p className="help-text" style={{ marginTop: '0.5rem' }}>
                    {ownership.threshold === 1 
                      ? 'Any single signer can approve admin actions.'
                      : ownership.threshold === ownership.signers?.length
                        ? 'All signers must approve admin actions (most secure).'
                        : `${ownership.threshold} out of ${ownership.signers?.length} signers must approve admin actions.`
                    }
                  </p>
                </div>
              )}

              {/* Info Box */}
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem',
                background: 'rgba(33, 150, 243, 0.1)',
                border: '1px solid rgba(33, 150, 243, 0.3)',
                borderRadius: '6px',
                fontSize: '0.85rem'
              }}>
                <strong>ℹ️ Multisig Protection</strong>
                <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>
                  Admin actions (timer reset, beneficiary updates, contract termination) will require {ownership.threshold || 1} approval{(ownership.threshold || 1) > 1 ? 's' : ''}.
                  Beneficiary claims remain permissionless.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="button-group">
        <button 
          className="btn btn-primary" 
          onClick={() => {
            // Ensure blockchain and evmChain are set before proceeding
            if (!formData.blockchain) {
              updateFormData('blockchain', currentBlockchain);
            }
            if (currentBlockchain === 'evm' && !formData.evmChain) {
              updateFormData('evmChain', 'ethereum');
            }
            // Call nextStep without parameters - it will use current state
            nextStep();
          }} 
          disabled={!canProceed}
        >
          Next Step →
        </button>
      </div>

      <WalletGeneratorModal
        isOpen={showWalletGenerator}
        onClose={() => setShowWalletGenerator(false)}
        blockchain={currentBlockchain}
        onWalletGenerated={handleWalletGenerated}
      />
    </div>
  );
});

export default BlockchainSelection;

