import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Download, Eye, EyeOff, AlertTriangle, CheckCircle, Wallet } from 'lucide-react';
import { generateWallet, downloadWallet, formatAddress } from '../../utils/walletGenerator';

function WalletGeneratorModal({ isOpen, onClose, blockchain, onWalletGenerated }) {
  const [generatedWallet, setGeneratedWallet] = useState(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Reset state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setGeneratedWallet(null);
      setAgreedToTerms(false);
      setShowPrivateKey(false);
      setShowMnemonic(false);
      setCopiedField(null);
    }
  }, [isOpen, blockchain]);

  const handleGenerateWallet = async () => {
    if (!agreedToTerms) {
      alert('Please acknowledge the security warning before generating a wallet.');
      return;
    }

    setIsGenerating(true);
    try {
      const wallet = await generateWallet(blockchain);
      setGeneratedWallet(wallet);
    } catch (error) {
      console.error('Failed to generate wallet:', error);
      alert('Failed to generate wallet. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const handleUseWallet = () => {
    if (generatedWallet) {
      onWalletGenerated(generatedWallet.address);
      onClose();
    }
  };

  const handleDownloadWallet = () => {
    if (generatedWallet) {
      downloadWallet(generatedWallet);
    }
  };

  const getBlockchainName = () => {
    switch (blockchain) {
      case 'evm': return 'EVM';
      case 'solana': return 'Solana';
      case 'ton': return 'TON';
      default: return blockchain;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.8)',
              zIndex: 1000,
              backdropFilter: 'blur(5px)'
            }}
          />
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1001,
              pointerEvents: 'none',
              margin: 0,
              padding: '1rem',
              boxSizing: 'border-box'
            }}
          >
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              style={{
                background: 'linear-gradient(145deg, #1a1a1a, #2d2d2d)',
                borderRadius: '16px',
                padding: '1.5rem',
                maxWidth: '700px',
                width: '95%',
                maxHeight: '90vh',
                overflow: 'auto',
                border: '1px solid rgba(207, 181, 59, 0.3)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
                pointerEvents: 'auto'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                <Wallet size={24} color="#cfb53b" />
                <h2 style={{ margin: 0 }}>Generate {getBlockchainName()} Wallet</h2>
              </div>

              {!generatedWallet ? (
                <>
                  <div style={{
                    background: 'rgba(255, 152, 0, 0.1)',
                    border: '1px solid rgba(255, 152, 0, 0.3)',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1.5rem'
                  }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <AlertTriangle size={20} color="#ff9800" />
                      <strong style={{ color: '#ff9800' }}>Security Warning</strong>
                    </div>
                    <p style={{ margin: '0.5rem 0', fontSize: '0.9rem', lineHeight: 1.5 }}>
                      This will generate a new wallet with a private key.
                      Keep your private key and seed phrase SECURE and NEVER share them with anyone.
                      Anyone with access to these can control your wallet and steal your funds.
                    </p>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span style={{ fontSize: '0.9rem' }}>
                      I understand the security risks and will keep my private key safe
                    </span>
                  </label>

                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button
                      className="btn btn-secondary"
                      onClick={onClose}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={handleGenerateWallet}
                      disabled={!agreedToTerms || isGenerating}
                    >
                      {isGenerating ? 'Generating...' : 'Generate Wallet'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    gap: '0.5rem',
                    alignItems: 'center'
                  }}>
                    <CheckCircle size={20} color="#10b981" />
                    <span style={{ color: '#10b981' }}>Wallet generated successfully!</span>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#999' }}>
                      Wallet Address
                    </label>
                    <div style={{
                      display: 'flex',
                      gap: '0.5rem',
                      background: 'rgba(0, 0, 0, 0.3)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(207, 181, 59, 0.2)'
                    }}>
                      <input
                        type="text"
                        value={generatedWallet.address}
                        readOnly
                        style={{
                          flex: 1,
                          background: 'transparent',
                          border: 'none',
                          color: '#cfb53b',
                          fontSize: '0.9rem',
                          fontFamily: 'monospace'
                        }}
                      />
                      <button
                        onClick={() => handleCopy(generatedWallet.address, 'address')}
                        className="btn btn-icon"
                        title="Copy address"
                      >
                        {copiedField === 'address' ? <CheckCircle size={18} /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.5rem',
                      fontSize: '0.9rem',
                      color: '#999'
                    }}>
                      Private Key
                      <AlertTriangle size={14} color="#ff9800" />
                    </label>
                    <div style={{
                      display: 'flex',
                      gap: '0.5rem',
                      background: 'rgba(0, 0, 0, 0.3)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 152, 0, 0.2)'
                    }}>
                      <input
                        type={showPrivateKey ? 'text' : 'password'}
                        value={generatedWallet.privateKey}
                        readOnly
                        style={{
                          flex: 1,
                          background: 'transparent',
                          border: 'none',
                          color: '#ff9800',
                          fontSize: '0.9rem',
                          fontFamily: 'monospace'
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <button
                          onClick={() => setShowPrivateKey(!showPrivateKey)}
                          className="btn btn-icon"
                          title="Toggle visibility"
                        >
                          {showPrivateKey ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                        <button
                          onClick={() => handleCopy(generatedWallet.privateKey, 'privateKey')}
                          className="btn btn-icon"
                          title="Copy private key"
                        >
                          {copiedField === 'privateKey' ? <CheckCircle size={18} /> : <Copy size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {generatedWallet.mnemonic && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <label style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.5rem',
                        fontSize: '0.9rem',
                        color: '#999'
                      }}>
                        Seed Phrase (Mnemonic)
                        <AlertTriangle size={14} color="#ff9800" />
                      </label>
                      <div style={{
                        background: 'rgba(0, 0, 0, 0.3)',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 152, 0, 0.2)'
                      }}>
                        {showMnemonic ? (
                          <>
                            <div
                              className="mnemonic-grid"
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(4, 1fr)',
                                gap: '0.35rem',
                                marginBottom: '0.75rem'
                              }}
                            >
                              {generatedWallet.mnemonic.split(' ').map((word, index) => (
                                <div
                                  key={index}
                                  style={{
                                    background: 'rgba(0, 0, 0, 0.5)',
                                    padding: '0.4rem 0.25rem',
                                    borderRadius: '4px',
                                    fontSize: '0.7rem',
                                    fontFamily: 'monospace',
                                    color: '#ff9800',
                                    textAlign: 'center'
                                  }}
                                >
                                  <span style={{ color: '#666', display: 'block', fontSize: '0.6rem' }}>{index + 1}</span>
                                  {word}
                                </div>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                              <button
                                onClick={() => setShowMnemonic(false)}
                                className="btn btn-icon"
                                title="Hide seed phrase"
                              >
                                <EyeOff size={18} />
                              </button>
                              <button
                                onClick={() => handleCopy(generatedWallet.mnemonic, 'mnemonic')}
                                className="btn btn-icon"
                                title="Copy seed phrase"
                              >
                                {copiedField === 'mnemonic' ? <CheckCircle size={18} /> : <Copy size={18} />}
                              </button>
                            </div>
                          </>
                        ) : (
                          <button
                            onClick={() => setShowMnemonic(true)}
                            className="btn btn-secondary"
                            style={{ width: '100%' }}
                          >
                            <Eye size={18} /> Show Seed Phrase
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div style={{
                    background: 'rgba(255, 152, 0, 0.05)',
                    border: '1px solid rgba(255, 152, 0, 0.2)',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    fontSize: '0.85rem',
                    lineHeight: 1.5
                  }}>
                    <strong>Important:</strong> Save your private key and seed phrase in a secure location.
                    You will need them to access your wallet. Never share them with anyone!
                  </div>

                  <div className="wallet-modal-buttons" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '1rem', flexDirection: 'row' }}>
                      <button
                        onClick={handleDownloadWallet}
                        className="btn btn-secondary"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, justifyContent: 'center' }}
                      >
                        <Download size={18} /> Download Wallet
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={onClose}
                        style={{ flex: 1, textAlign: 'center' }}
                      >
                        Cancel
                      </button>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={handleUseWallet}
                      style={{ width: '100%', display: 'block' }}
                    >
                      Use This Wallet
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

export default WalletGeneratorModal;