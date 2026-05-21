import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Download, AlertTriangle, Check, Eye, EyeOff, Copy, X, ShieldCheck } from 'lucide-react';
import { ethers } from 'ethers';
import * as solanaWeb3 from '@solana/web3.js'; // Requires @solana/web3.js
import { saveAs } from 'file-saver';

function WalletGenerator({ blockchain, onWalletGenerated, onClose }) {
  const [generatedWallet, setGeneratedWallet] = useState(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationWords, setVerificationWords] = useState([]);
  const [userInputs, setUserInputs] = useState({});
  const [verificationError, setVerificationError] = useState('');
  const [acknowledgeNoRecovery, setAcknowledgeNoRecovery] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [generationError, setGenerationError] = useState(null);

  const generateWallet = async () => {
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 500)); // UI feel

    try {
      let walletData = null;

      if (blockchain === 'solana') {
        // Generate Solana Wallet
        const keypair = solanaWeb3.Keypair.generate();
        const publicKey = keypair.publicKey.toString();
        const secretKey = `[${keypair.secretKey.toString()}]`; // Array format

        walletData = {
          address: publicKey,
          privateKey: secretKey, // This is the secret key array
          mnemonic: null, // Solana doesn't standardized mnemonic gen easily in browser without bip39 lib, sticking to Keypair for MVP safety
          type: 'Solana'
        };
      } else {
        // Generate EVM Wallet
        const wallet = ethers.Wallet.createRandom();
        walletData = {
          address: wallet.address,
          privateKey: wallet.privateKey,
          mnemonic: wallet.mnemonic.phrase,
          type: 'EVM (Ethereum/Polygon/etc)'
        };
      }

      setGeneratedWallet(walletData);
      setHasDownloaded(false);

      // Prepare verification words for EVM wallets with mnemonics
      if (walletData.mnemonic) {
        const words = walletData.mnemonic.split(' ');
        const positions = [];
        const usedIndices = new Set();

        // Pick 3 random word positions
        const maxIterations = 100; // Safety limit
        let iterations = 0;
        while (positions.length < 3 && iterations < maxIterations) {
          iterations++;
          const index = Math.floor(Math.random() * words.length);
          if (!usedIndices.has(index)) {
            usedIndices.add(index);
            positions.push({
              position: index + 1, // 1-indexed for user display
              word: words[index]
            });
          }
        }

        // Fallback if somehow we can't get 3 unique positions (shouldn't happen with 12+ word mnemonics)
        if (positions.length < 3) {
          for (let i = 0; i < words.length && positions.length < 3; i++) {
            if (!usedIndices.has(i)) {
              positions.push({
                position: i + 1,
                word: words[i]
              });
            }
          }
        }

        // Sort by position for better UX
        positions.sort((a, b) => a.position - b.position);
        setVerificationWords(positions);
      } else if (blockchain === 'solana') {
        // For Solana, we'll verify parts of the address
        const addr = walletData.address;
        setVerificationWords([
          { position: 'First 4 characters', word: addr.substring(0, 4) },
          { position: 'Last 4 characters', word: addr.substring(addr.length - 4) }
        ]);
      }

    } catch (error) {
      console.error("Wallet generation failed", error);
      setGenerationError("Failed to generate wallet. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadKit = () => {
    if (!generatedWallet) return;

    const content = `
HEIR - BENEFICIARY ACCESS KIT
================================================================
IMPORTANT: This file contains the access keys for a new digital wallet.
DO NOT SHARE this file with anyone except the intended beneficiary.
LOST KEYS CANNOT BE RECOVERED.
================================================================

Wallet Type: ${generatedWallet.type}
Address: ${generatedWallet.address}

PRIVATE KEY:
${generatedWallet.privateKey}

${generatedWallet.mnemonic ? `RECOVERY PHRASE (MNEMONIC):
${generatedWallet.mnemonic}
` : ''}

================================================================
Generated on: ${new Date().toLocaleString()}
Platform: Heir Protocol
================================================================
    `;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    saveAs(blob, `HEIR_ACCESS_KIT_${generatedWallet.address.slice(0, 8)}.txt`);
    setHasDownloaded(true);
    setShowVerification(true); // Show verification after download

    // Reset verification state
    setUserInputs({});
    setVerificationError('');
    setAcknowledgeNoRecovery(false);
    setIsVerified(false);
  };

  const handleVerification = () => {
    setVerificationError('');

    // Check all verification words
    let failedIndex = -1;
    let failedExpected = '';
    let failedActual = '';

    for (let i = 0; i < verificationWords.length; i++) {
      const verWord = verificationWords[i];
      const userInput = (userInputs[verWord.position] || '').toLowerCase().trim();
      const correctWord = verWord.word.toLowerCase().trim();

      if (userInput !== correctWord) {
        failedIndex = i;
        failedExpected = correctWord;
        failedActual = userInput;
        break;
      }
    }

    if (failedIndex !== -1) {
      const verWord = verificationWords[failedIndex];
      const label = generatedWallet.mnemonic ? `Word #${verWord.position}` : verWord.position;
      
      console.log(`[WalletGen] Verification failed for ${label}. Expected: '${failedExpected}', Got: '${failedActual}'`);
      setVerificationError(`Incorrect value for ${label}. Please check your saved keys.`);
      return;
    }

    if (!acknowledgeNoRecovery) {
      setVerificationError('Please acknowledge that you understand keys cannot be recovered.');
      return;
    }

    setIsVerified(true);
    setShowVerification(false);
  };

  const handleConfirm = () => {
    if (!hasDownloaded || !isVerified) return;
    onWalletGenerated(generatedWallet.address);
    onClose();
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // Optional: Toast notification
  };

  return ReactDOM.createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="modal-overlay"
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.8)', zIndex: 10000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(5px)'
      }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="modal-content"
        style={{
          background: 'var(--color-bg-secondary)',
          padding: '2rem',
          borderRadius: '16px',
          maxWidth: '500px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
          border: '1px solid var(--color-border)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <Wallet size={20} color="#cfb53b" />
            Generate Beneficiary Wallet
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {!generatedWallet ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <p style={{ marginBottom: '2rem', color: 'var(--color-text-muted)' }}>
              This will generate a brand new {blockchain === 'solana' ? 'Solana' : 'EVM'} wallet locally in your browser.
              Keys are never sent to our servers.
            </p>
            <button
              className="btn btn-primary"
              onClick={generateWallet}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate New Wallet'}
            </button>
          </div>
        ) : showVerification ? (
          // Verification Step
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.5rem',
              color: '#cfb53b'
            }}>
              <ShieldCheck size={20} />
              <h4 style={{ margin: 0 }}>Verify Your Backup</h4>
            </div>

            <p style={{ marginBottom: '1.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              To ensure you've saved your keys correctly, please verify the following {generatedWallet.mnemonic ? 'words from your recovery phrase' : 'characters from your wallet address'}:
            </p>

            {verificationWords.map((verWord) => (
              <div key={verWord.position} style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  {generatedWallet.mnemonic ? `Word #${verWord.position}` : verWord.position}:
                </label>
                <input
                  type="text"
                  placeholder={generatedWallet.mnemonic ? `Enter word #${verWord.position}` : `Enter ${verWord.position.toLowerCase()}`}
                  value={userInputs[verWord.position] || ''}
                  onChange={(e) => {
                    setUserInputs(prev => ({
                      ...prev,
                      [verWord.position]: e.target.value
                    }));
                    setVerificationError(''); // Clear error on input change
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '6px',
                    color: 'var(--color-text)',
                    fontSize: '0.95rem'
                  }}
                />
              </div>
            ))}

            <div style={{
              marginTop: '1.5rem',
              marginBottom: '1rem',
              padding: '1rem',
              background: 'rgba(255, 87, 34, 0.05)',
              border: '1px solid rgba(255, 87, 34, 0.2)',
              borderRadius: '8px'
            }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={acknowledgeNoRecovery}
                  onChange={(e) => {
                    setAcknowledgeNoRecovery(e.target.checked);
                    setVerificationError(''); // Clear error on checkbox change
                  }}
                  style={{
                    marginTop: '2px',
                    cursor: 'pointer',
                    width: '16px',
                    height: '16px'
                  }}
                />
                <span style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
                  <strong>I understand that:</strong> If I lose these keys, neither Heir Protocol nor anyone else can recover them.
                  The keys are generated locally in my browser and are never sent to any server.
                  I am solely responsible for their safekeeping.
                </span>
              </label>
            </div>

            {verificationError && (
              <div style={{
                color: '#ff5722',
                fontSize: '0.85rem',
                marginBottom: '1rem',
                padding: '0.75rem',
                background: 'rgba(255, 87, 34, 0.1)',
                border: '1px solid rgba(255, 87, 34, 0.3)',
                borderRadius: '6px'
              }}>
                {verificationError}
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowVerification(false)}
                style={{ flex: 1 }}
              >
                Back
              </button>
              <button
                className="btn btn-primary"
                onClick={handleVerification}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <ShieldCheck size={18} />
                Verify & Continue
              </button>
            </div>
          </div>
        ) : (
          // Main wallet display
          <div>
            <div className="warning-box" style={{
              background: 'rgba(255, 87, 34, 0.1)',
              border: '1px solid rgba(255, 87, 34, 0.3)',
              color: '#ff5722',
              padding: '1rem',
              borderRadius: '8px',
              fontSize: '0.9rem',
              marginBottom: '1.5rem',
              display: 'flex',
              gap: '0.5rem'
            }}>
              <AlertTriangle size={20} style={{ flexShrink: 0 }} />
              <div>
                <strong>SECURITY WARNING:</strong> You are the temporary custodian of these keys.
                You MUST securely transfer them to the beneficiary. If you lose them, the assets are lost forever.
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>Public Address</label>
              <div style={{
                background: 'var(--color-bg)',
                padding: '0.75rem',
                borderRadius: '6px',
                fontFamily: 'monospace',
                border: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                {generatedWallet.address}
                <button onClick={() => copyToClipboard(generatedWallet.address)} style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                  <Copy size={16} />
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Private Key / Mnemonic</label>
                <button
                  onClick={() => setIsRevealed(!isRevealed)}
                  style={{ background: 'none', border: 'none', color: '#cfb53b', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  {isRevealed ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Reveal</>}
                </button>
              </div>
              <div style={{
                background: 'var(--color-bg)',
                padding: '0.75rem',
                borderRadius: '6px',
                fontFamily: 'monospace',
                border: '1px solid var(--color-border)',
                wordBreak: 'break-all',
                filter: isRevealed ? 'none' : 'blur(5px)',
                transition: 'filter 0.3s',
                cursor: isRevealed ? 'text' : 'pointer'
              }} onClick={() => !isRevealed && setIsRevealed(true)}>
                {generatedWallet.mnemonic || generatedWallet.privateKey}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
              <button
                className={`btn ${hasDownloaded ? 'btn-secondary' : 'btn-primary'}`}
                onClick={downloadKit}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Download size={18} />
                {hasDownloaded ? 'Download Again' : 'Download Access Kit (.txt)'}
              </button>

              {isVerified && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: '#4caf50',
                  fontSize: '0.9rem',
                  justifyContent: 'center'
                }}>
                  <Check size={16} />
                  Backup Verified
                </div>
              )}

              <button
                className="btn btn-primary"
                onClick={handleConfirm}
                disabled={!hasDownloaded || !isVerified}
                style={{ opacity: (hasDownloaded && isVerified) ? 1 : 0.5 }}
              >
                <Check size={18} style={{ marginRight: '0.5rem' }} />
                Use This Address
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body
  );
}

export default WalletGenerator;

