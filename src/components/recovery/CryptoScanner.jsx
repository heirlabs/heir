import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coins, Search, Wallet, AlertTriangle, Check, Loader,
  Copy, ExternalLink, RefreshCw, DollarSign
} from 'lucide-react';
import recoveryService from '../../services/recovery';

const SUPPORTED_CHAINS = [
  { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', color: '#627EEA' },
  { id: 'polygon', name: 'Polygon', symbol: 'MATIC', color: '#8247E5' },
  { id: 'base', name: 'Base', symbol: 'ETH', color: '#0052FF' },
  { id: 'avalanche', name: 'Avalanche', symbol: 'AVAX', color: '#E84142' },
  { id: 'solana', name: 'Solana', symbol: 'SOL', color: '#14F195' },
  { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', color: '#F7931A' }
];

const styles = {
  container: {
    padding: '1.5rem'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginTop: '0.25rem'
  },
  section: {
    marginBottom: '1.5rem'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '500',
    color: 'var(--color-text)',
    marginBottom: '1rem'
  },
  chainGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
    gap: '0.75rem'
  },
  chainCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  chainCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b'
  },
  chainIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.75rem'
  },
  chainName: {
    fontSize: '0.9rem',
    fontWeight: '500',
    color: 'var(--color-text)'
  },
  chainSymbol: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  inputSection: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem'
  },
  inputGroup: {
    marginBottom: '1rem'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: 'var(--color-text-muted)',
    marginBottom: '0.5rem',
    display: 'block'
  },
  textarea: {
    width: '100%',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    fontFamily: 'monospace',
    minHeight: '100px',
    resize: 'vertical',
    outline: 'none'
  },
  hint: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)',
    marginTop: '0.5rem'
  },
  costInfo: {
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  costLabel: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  costValue: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: '#cfb53b'
  },
  scanButton: {
    width: '100%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '1rem',
    color: '#000',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  resultsContainer: {
    marginTop: '2rem'
  },
  resultsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  resultsTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  walletCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginBottom: '1rem'
  },
  walletHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1rem'
  },
  walletAddress: {
    fontFamily: 'monospace',
    fontSize: '0.9rem',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  walletBalance: {
    textAlign: 'right'
  },
  balanceAmount: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#22c55e'
  },
  balanceUsd: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  tokenList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  tokenRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.5rem 0',
    borderBottom: '1px solid var(--color-border)'
  },
  tokenInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  tokenSymbol: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: 'var(--color-text)'
  },
  tokenName: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  tokenAmount: {
    fontSize: '0.9rem',
    color: 'var(--color-text)',
    fontFamily: 'monospace'
  },
  warning: {
    background: 'rgba(245, 158, 11, 0.1)',
    border: '1px solid rgba(245, 158, 11, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  warningText: {
    fontSize: '0.85rem',
    color: '#fcd34d',
    lineHeight: 1.5
  },
  actionButtons: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '1rem'
  },
  actionButton: {
    flex: 1,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginTop: '1rem',
    color: '#ef4444',
    fontSize: '0.9rem'
  }
};

function CryptoScanner({ caseId, caseData, onWalletFound, creditsAvailable = 0 }) {
  const [selectedChains, setSelectedChains] = useState(['ethereum']);
  const [walletAddresses, setWalletAddresses] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const creditCost = selectedChains.length * 2;
  const hasEnoughCredits = creditsAvailable >= creditCost;

  const toggleChain = useCallback((chainId) => {
    setSelectedChains(prev =>
      prev.includes(chainId)
        ? prev.filter(c => c !== chainId)
        : [...prev, chainId]
    );
  }, []);

  const handleScan = async () => {
    if (selectedChains.length === 0) {
      setError('Please select at least one blockchain to scan');
      return;
    }

    if (!hasEnoughCredits) {
      setError(`Insufficient credits. This scan requires ${creditCost} credits.`);
      return;
    }

    setIsScanning(true);
    setError(null);

    try {
      const addresses = walletAddresses
        .split('\n')
        .map(a => a.trim())
        .filter(a => a.length > 0);

      const response = await recoveryService.scanCrypto(caseId, {
        chains: selectedChains,
        walletAddresses: addresses.length > 0 ? addresses : undefined
      });

      setResults(response);
    } catch (err) {
      setError(err.message || 'Crypto scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const copyAddress = (address) => {
    navigator.clipboard.writeText(address);
  };

  const shortenAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Coins size={24} color="#cfb53b" />
        <div>
          <h2 style={styles.title}>Cryptocurrency Scanner</h2>
          <p style={styles.subtitle}>Scan blockchain networks for wallets and token balances</p>
        </div>
      </div>

      {/* Warning */}
      <div style={styles.warning}>
        <AlertTriangle size={20} color="#f59e0b" style={{ flexShrink: 0 }} />
        <div style={styles.warningText}>
          Cryptocurrency recovery requires access to private keys or seed phrases.
          This scanner helps identify wallets associated with the estate.
          Work with a qualified professional to safely recover crypto assets.
        </div>
      </div>

      {/* Chain Selection */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Select Blockchains to Scan</h3>
        <div style={styles.chainGrid}>
          {SUPPORTED_CHAINS.map(chain => (
            <motion.div
              key={chain.id}
              style={{
                ...styles.chainCard,
                ...(selectedChains.includes(chain.id) ? styles.chainCardSelected : {})
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleChain(chain.id)}
            >
              <div style={{ ...styles.chainIcon, background: chain.color, color: 'var(--color-text)' }}>
                {chain.symbol.slice(0, 2)}
              </div>
              <div>
                <div style={styles.chainName}>{chain.name}</div>
                <div style={styles.chainSymbol}>{chain.symbol}</div>
              </div>
              {selectedChains.includes(chain.id) && (
                <Check size={16} color="#cfb53b" style={{ marginLeft: 'auto' }} />
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Address Input */}
      <div style={styles.inputSection}>
        <div style={styles.inputGroup}>
          <label style={styles.label}>Known Wallet Addresses (Optional)</label>
          <textarea
            style={styles.textarea}
            value={walletAddresses}
            onChange={(e) => setWalletAddresses(e.target.value)}
            placeholder="Enter wallet addresses, one per line&#10;0x1234...&#10;0x5678..."
          />
          <p style={styles.hint}>
            If you have any known wallet addresses from documents, emails, or exchange accounts,
            enter them here to include in the scan.
          </p>
        </div>

        {/* Cost Info */}
        <div style={styles.costInfo}>
          <span style={styles.costLabel}>
            Scanning {selectedChains.length} chain{selectedChains.length !== 1 ? 's' : ''}
          </span>
          <span style={styles.costValue}>
            <DollarSign size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />
            {creditCost} credits
          </span>
        </div>

        <motion.button
          style={{
            ...styles.scanButton,
            opacity: hasEnoughCredits && selectedChains.length > 0 ? 1 : 0.5
          }}
          whileHover={hasEnoughCredits ? { scale: 1.02 } : {}}
          whileTap={hasEnoughCredits ? { scale: 0.98 } : {}}
          onClick={handleScan}
          disabled={isScanning || !hasEnoughCredits || selectedChains.length === 0}
        >
          {isScanning ? (
            <>
              <Loader size={20} className="animate-spin" />
              Scanning Blockchains...
            </>
          ) : (
            <>
              <Search size={20} />
              Start Scan
            </>
          )}
        </motion.button>

        {!hasEnoughCredits && selectedChains.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '0.75rem', fontSize: '0.85rem', color: '#f59e0b' }}>
            You have {creditsAvailable} credits. This scan requires {creditCost}.
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div style={styles.error}>
          <AlertTriangle size={20} />
          {error}
        </div>
      )}

      {/* Results */}
      {results && (
        <div style={styles.resultsContainer}>
          <div style={styles.resultsHeader}>
            <h3 style={styles.resultsTitle}>Scan Results</h3>
            <motion.button
              style={{ ...styles.actionButton, flex: 'none', padding: '0.5rem 1rem' }}
              whileHover={{ background: 'var(--color-border)' }}
              onClick={handleScan}
            >
              <RefreshCw size={14} />
              Rescan
            </motion.button>
          </div>

          <AnimatePresence>
            {results.results?.map((result, index) => (
              <motion.div
                key={result._id || index}
                style={styles.walletCard}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div style={styles.walletHeader}>
                  <div>
                    <div style={styles.walletAddress}>
                      <Wallet size={16} color="#cfb53b" />
                      {shortenAddress(result.result?.walletAddress)}
                      <motion.button
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => copyAddress(result.result?.walletAddress)}
                      >
                        <Copy size={14} color="var(--color-text-muted)" />
                      </motion.button>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                      {result.result?.chain || 'Unknown Chain'}
                    </div>
                  </div>
                  <div style={styles.walletBalance}>
                    <div style={styles.balanceAmount}>
                      {result.result?.balance?.toLocaleString() || '0'} {result.result?.tokenSymbol || ''}
                    </div>
                    {result.result?.usdValue && (
                      <div style={styles.balanceUsd}>
                        ~${result.result.usdValue.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {result.result?.tokens && result.result.tokens.length > 0 && (
                  <div style={styles.tokenList}>
                    {result.result.tokens.map((token, i) => (
                      <div key={i} style={styles.tokenRow}>
                        <div style={styles.tokenInfo}>
                          <span style={styles.tokenSymbol}>{token.symbol}</span>
                          <span style={styles.tokenName}>{token.name}</span>
                        </div>
                        <span style={styles.tokenAmount}>
                          {token.balance?.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={styles.actionButtons}>
                  <motion.button
                    style={styles.actionButton}
                    whileHover={{ background: 'var(--color-border)' }}
                    onClick={() => window.open(`https://etherscan.io/address/${result.result?.walletAddress}`, '_blank')}
                  >
                    <ExternalLink size={14} />
                    View on Explorer
                  </motion.button>
                  {onWalletFound && (
                    <motion.button
                      style={{ ...styles.actionButton, borderColor: '#cfb53b', color: '#cfb53b' }}
                      whileHover={{ background: 'rgba(207, 181, 59, 0.1)' }}
                      onClick={() => onWalletFound(result)}
                    >
                      <Check size={14} />
                      Add to Case
                    </motion.button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {(!results.results || results.results.length === 0) && (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
              No cryptocurrency wallets found. Try adding known wallet addresses or scanning additional chains.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CryptoScanner;
