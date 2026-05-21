import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, RefreshCw } from 'lucide-react';
import { scanSolanaAssets, isValidSolanaAddress } from '../../services/helius';
import { validateAddress, validateAmount, validateTokenId } from '../../utils/formValidation';

// Constants
const WEI_TO_ETH = 1e18;
const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

// EVM RPC endpoints with fallback strategy
const getEvmRpcUrls = (chain) => {
  const endpoints = {
    ethereum: [
      'https://eth.llamarpc.com',
      'https://ethereum.publicnode.com',
      'https://cloudflare-eth.com'
    ],
    polygon: [
      'https://polygon.llamarpc.com',
      'https://polygon-rpc.com',
      'https://rpc-mainnet.matic.network'
    ],
    base: [
      'https://base.llamarpc.com',
      'https://mainnet.base.org',
      'https://base.publicnode.com'
    ],
    arbitrum: [
      'https://arbitrum.llamarpc.com',
      'https://arb1.arbitrum.io/rpc',
      'https://arbitrum-one.publicnode.com'
    ],
    optimism: [
      'https://optimism.llamarpc.com',
      'https://mainnet.optimism.io',
      'https://optimism.publicnode.com'
    ],
    avalanche: [
      'https://avalanche.llamarpc.com',
      'https://api.avax.network/ext/bc/C/rpc',
      'https://avalanche-c-chain.publicnode.com'
    ]
  };
  return endpoints[chain] || endpoints.ethereum;
};

// Fetch EVM balance using JSON-RPC directly with failover
const fetchEvmBalance = async (address, chain = 'ethereum') => {
  if (!EVM_ADDRESS_REGEX.test(address)) {
    throw new Error('Invalid EVM address format');
  }

  const rpcUrls = getEvmRpcUrls(chain);
  if (!rpcUrls || rpcUrls.length === 0) {
    throw new Error(`No RPC URLs configured for chain: ${chain}`);
  }

  const request = {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'eth_getBalance',
    params: [address, 'latest']
  };

  let lastError = null;

  // Try each RPC URL until one succeeds
  for (let i = 0; i < rpcUrls.length; i++) {
    const rpcUrl = rpcUrls[i];
    
    try {
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error.message || 'RPC call failed');
      }

      const balanceWei = BigInt(data.result || '0x0');
      const balanceEth = Number(balanceWei) / WEI_TO_ETH;
      
      // Get native currency symbol
      const nativeSymbols = {
        polygon: 'MATIC',
        avalanche: 'AVAX',
        base: 'ETH',
        arbitrum: 'ETH',
        optimism: 'ETH'
      };
      
      return {
        value: balanceWei,
        formatted: balanceEth.toFixed(6),
        symbol: nativeSymbols[chain] || 'ETH'
      };
    } catch (error) {
      lastError = error;
      console.warn(`EVM RPC endpoint ${rpcUrl} failed (${i + 1}/${rpcUrls.length}):`, error.message);
      
      // Continue to next endpoint if available
      if (i < rpcUrls.length - 1) {
        continue;
      }
    }
  }

  // All endpoints failed
  throw new Error(`All EVM RPC endpoints failed for ${chain}. Last error: ${lastError?.message || 'Unknown error'}`);
};

// Lazy load Solana with dynamic import
let Connection, PublicKey;
let solanaLoadPromise = null;

const loadSolana = async () => {
  if (solanaLoadPromise) return solanaLoadPromise;
  
  solanaLoadPromise = (async () => {
    try {
      const { Connection: SolConnection, PublicKey: SolPublicKey } = await import('@solana/web3.js');
      Connection = SolConnection;
      PublicKey = SolPublicKey;
      return { Connection, PublicKey, loaded: true };
    } catch (err) {
      return { 
        Connection: null, 
        PublicKey: null, 
        loaded: false, 
        error: `Solana web3.js library unavailable: ${err.message}` 
      };
    }
  })();
  
  return solanaLoadPromise;
};

const AssetInput = React.memo(function AssetInput({ formData, updateFormData, nextStep, prevStep }) {
  // Component render tracking removed for production

  const [assetType, setAssetType] = useState('native');
  const [assetAmount, setAssetAmount] = useState('');
  const [contractAddress, setContractAddress] = useState('');
  const [tokenId, setTokenId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Clear errors when asset type changes
  useEffect(() => {
    setFormError(null);
    setFieldErrors({});
  }, [assetType]);

  const scanWallet = async () => {
    const ownerAddress = formData?.ownerAddress;
    
    if (!ownerAddress) {
      setScanError('No wallet address found. Please go back and enter your wallet address.');
      return;
    }
    
    setIsScanning(true);
    setScanError(null);

    try {
      const currentAssets = [...(formData.assets || [])];
      let newAssets = [];

      if (formData.blockchain === 'evm') {
        // Validate address format
        if (!EVM_ADDRESS_REGEX.test(ownerAddress)) {
          setScanError('Invalid EVM address format');
          setIsScanning(false);
          return;
        }
        
        const chain = formData.evmChain || 'ethereum';
        
        try {
          const result = await fetchEvmBalance(ownerAddress, chain);
          
          if (result.value > 0n && !currentAssets.some(a => a.type === 'native')) {
            newAssets.push({
              type: 'native',
              id: Date.now(),
              amount: result.formatted,
              symbol: result.symbol
            });
          }
        } catch (err) {
          console.error('[AssetInput] EVM balance fetch error:', err);
          setScanError('Error scanning EVM wallet: ' + err.message);
        }
        
        // Note: Scanning ERC20/721 requires an indexer API (Covalent/Alchemy/etc)
        // For now, we only scan native ETH.
        
      } else if (formData.blockchain === 'solana') {
        console.log('[AssetInput] Scanning Solana wallet with Helius...');
        
        // Validate Solana address format
        if (!isValidSolanaAddress(ownerAddress)) {
          setScanError('Invalid Solana address format');
          setIsScanning(false);
          return;
        }
        
        // Check if Solana libraries are available
        const solanaResult = await loadSolana();
        if (!solanaResult.loaded) {
          setScanError(`Cannot scan Solana wallet: ${solanaResult.error || 'Solana web3.js library failed to load'}`);
          setIsScanning(false);
          return;
        }
        
        try {
          const results = await scanSolanaAssets(ownerAddress);
          console.log('[AssetInput] Helius scan results:', results);
          
          // Add native SOL if found
          if (results.native && !currentAssets.some(a => a.type === 'native')) {
            newAssets.push({
              type: 'native',
              id: Date.now(),
              amount: results.native.amount,
              symbol: results.native.symbol
            });
            console.log('[AssetInput] Added native SOL:', results.native.amount);
          }
          
          // Add SPL tokens
          results.tokens.forEach((token, index) => {
            if (!currentAssets.some(a => a.contractAddress === token.mint)) {
              newAssets.push({
                type: 'token',
                id: Date.now() + index + 1,
                amount: token.amount,
                contractAddress: token.mint,
                symbol: token.symbol,
                name: token.name,
                decimals: token.decimals
              });
              console.log('[AssetInput] Added SPL token:', token.symbol, token.amount);
            }
          });
          
          // Add NFTs
          results.nfts.forEach((nft, index) => {
            if (!currentAssets.some(a => a.contractAddress === nft.contractAddress && a.tokenId === nft.tokenId)) {
              newAssets.push({
                type: 'nft',
                id: Date.now() + results.tokens.length + index + 1,
                contractAddress: nft.contractAddress,
                tokenId: nft.tokenId,
                name: nft.name,
                image: nft.image
              });
              console.log('[AssetInput] Added NFT:', nft.name);
            }
          });
          
          // Show warnings if there were errors processing some assets
          if (results.errors.length > 0) {
            console.warn('[AssetInput] Some assets could not be processed:', results.errors);
          }
          
        } catch (err) {
          console.error('[AssetInput] Helius scan error:', err);
          setScanError('Error scanning Solana wallet: ' + err.message);
        }
      }

      if (newAssets.length > 0) {
        updateFormData('assets', [...currentAssets, ...newAssets]);
        setScanError(null);
        console.log('[AssetInput] Added', newAssets.length, 'new assets');
      } else {
        setScanError('No new assets found. The wallet may have a zero balance or assets were already added.');
      }

    } catch (error) {
      console.error('[AssetInput] Scan error:', error);
      setScanError('Failed to scan wallet: ' + error.message);
    } finally {
      setIsScanning(false);
    }
  };

  // Get the native currency symbol based on chain
  const getNativeSymbol = () => {
    if (formData?.blockchain === 'solana') return 'SOL';
    const chain = formData?.evmChain || 'ethereum';
    if (chain === 'polygon') return 'MATIC';
    if (chain === 'avalanche') return 'AVAX';
    return 'ETH';
  };

  const addAsset = () => {
    console.log('[AssetInput] addAsset called, type:', assetType);
    const errors = {};
    let hasErrors = false;

    const newAsset = {
      type: assetType,
      id: Date.now(),
    };

    if (assetType === 'native') {
      const amountValidation = validateAmount(assetAmount);
      if (!amountValidation.isValid) {
        errors.amount = amountValidation.error;
        hasErrors = true;
      } else {
        newAsset.amount = assetAmount;
        newAsset.symbol = getNativeSymbol();
      }
    } else if (assetType === 'token') {
      const addressValidation = validateAddress(contractAddress, formData?.blockchain);
      const amountValidation = validateAmount(assetAmount);
      
      if (!addressValidation.isValid) {
        errors.contractAddress = addressValidation.error;
        hasErrors = true;
      }
      if (!amountValidation.isValid) {
        errors.amount = amountValidation.error;
        hasErrors = true;
      }
      
      if (!hasErrors) {
        newAsset.contractAddress = contractAddress;
        newAsset.amount = assetAmount;
      }
    } else if (assetType === 'nft') {
      const addressValidation = validateAddress(contractAddress, formData?.blockchain);
      const tokenIdValidation = validateTokenId(tokenId);
      
      if (!addressValidation.isValid) {
        errors.contractAddress = addressValidation.error;
        hasErrors = true;
      }
      if (!tokenIdValidation.isValid) {
        errors.tokenId = tokenIdValidation.error;
        hasErrors = true;
      }
      
      if (!hasErrors) {
        newAsset.contractAddress = contractAddress;
        newAsset.tokenId = tokenId;
      }
    }

    if (hasErrors) {
      setFieldErrors(errors);
      setFormError(Object.values(errors)[0]);
      return;
    }

    setFormError(null);
    setFieldErrors({});

    const currentAssets = formData?.assets || [];
    updateFormData('assets', [...currentAssets, newAsset]);
    console.log('[AssetInput] Asset added, new count:', currentAssets.length + 1);
    
    // Reset form
    setAssetAmount('');
    setContractAddress('');
    setTokenId('');
  };

  const removeAsset = (id) => {
    console.log('[AssetInput] removeAsset called, id:', id);
    const currentAssets = formData?.assets || [];
    updateFormData('assets', currentAssets.filter(asset => asset.id !== id));
  };

  console.log('[AssetInput] Rendering main UI');

  return (
    <div className="wizard-step">
      <div className="step-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Digital Assets</h2>
            <p>List all digital assets that will be included in the inheritance contract.</p>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={scanWallet} 
            disabled={isScanning}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
          >
            <motion.div
              animate={{ rotate: isScanning ? 360 : 0 }}
              transition={{ repeat: isScanning ? Infinity : 0, duration: 1, ease: "linear" }}
            >
              <RefreshCw size={16} />
            </motion.div>
            {isScanning ? 'Scanning...' : 'Scan Wallet'}
          </button>
        </div>
      </div>

      <div className="form-group">
        <label>Asset Type</label>
        <select value={assetType} onChange={(e) => setAssetType(e.target.value)}>
          <option value="native">Native Currency ({getNativeSymbol()})</option>
          <option value="token">{formData?.blockchain === 'evm' ? 'ERC-20 Token' : 'SPL Token'}</option>
          <option value="nft">{formData?.blockchain === 'evm' ? 'ERC-721 NFT' : 'Solana NFT'}</option>
        </select>
      </div>

      {assetType === 'native' && (
        <div className="form-group">
          <label>Amount</label>
          <input
            type="number"
            step="0.00000001"
            placeholder="0.0"
            value={assetAmount}
            onChange={(e) => {
              setAssetAmount(e.target.value);
              if (fieldErrors.amount) {
                const validation = validateAmount(e.target.value);
                if (validation.isValid) {
                  setFieldErrors(prev => {
                    const next = { ...prev };
                    delete next.amount;
                    return next;
                  });
                }
              }
            }}
            onBlur={() => {
              const validation = validateAmount(assetAmount);
              if (!validation.isValid) {
                setFieldErrors(prev => ({ ...prev, amount: validation.error }));
              }
            }}
            style={{
              borderColor: fieldErrors.amount ? '#dc2626' : undefined
            }}
          />
          {fieldErrors.amount && (
            <p style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              {fieldErrors.amount}
            </p>
          )}
        </div>
      )}

      {assetType === 'token' && (
        <>
          <div className="form-group">
            <label>Token Contract Address</label>
            <input
              type="text"
              placeholder={formData?.blockchain === 'evm' ? '0x...' : 'Enter token mint address'}
              value={contractAddress}
              onChange={(e) => {
                setContractAddress(e.target.value);
                if (fieldErrors.contractAddress) {
                  const validation = validateAddress(e.target.value, formData?.blockchain);
                  if (validation.isValid) {
                    setFieldErrors(prev => {
                      const next = { ...prev };
                      delete next.contractAddress;
                      return next;
                    });
                  }
                }
              }}
              onBlur={() => {
                const validation = validateAddress(contractAddress, formData?.blockchain);
                if (!validation.isValid) {
                  setFieldErrors(prev => ({ ...prev, contractAddress: validation.error }));
                }
              }}
              style={{
                borderColor: fieldErrors.contractAddress ? '#dc2626' : undefined
              }}
            />
            {fieldErrors.contractAddress && (
              <p style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {fieldErrors.contractAddress}
              </p>
            )}
          </div>
          <div className="form-group">
            <label>Amount</label>
            <input
              type="number"
              step="0.00000001"
              placeholder="0.0"
              value={assetAmount}
              onChange={(e) => {
                setAssetAmount(e.target.value);
                if (fieldErrors.amount) {
                  const validation = validateAmount(e.target.value);
                  if (validation.isValid) {
                    setFieldErrors(prev => {
                      const next = { ...prev };
                      delete next.amount;
                      return next;
                    });
                  }
                }
              }}
              onBlur={() => {
                const validation = validateAmount(assetAmount);
                if (!validation.isValid) {
                  setFieldErrors(prev => ({ ...prev, amount: validation.error }));
                }
              }}
              style={{
                borderColor: fieldErrors.amount ? '#dc2626' : undefined
              }}
            />
            {fieldErrors.amount && (
              <p style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {fieldErrors.amount}
              </p>
            )}
          </div>
        </>
      )}

      {assetType === 'nft' && (
        <>
          <div className="form-group">
            <label>NFT Contract Address</label>
            <input
              type="text"
              placeholder={formData?.blockchain === 'evm' ? '0x...' : 'Enter NFT collection address'}
              value={contractAddress}
              onChange={(e) => {
                setContractAddress(e.target.value);
                if (fieldErrors.contractAddress) {
                  const validation = validateAddress(e.target.value, formData?.blockchain);
                  if (validation.isValid) {
                    setFieldErrors(prev => {
                      const next = { ...prev };
                      delete next.contractAddress;
                      return next;
                    });
                  }
                }
              }}
              onBlur={() => {
                const validation = validateAddress(contractAddress, formData?.blockchain);
                if (!validation.isValid) {
                  setFieldErrors(prev => ({ ...prev, contractAddress: validation.error }));
                }
              }}
              style={{
                borderColor: fieldErrors.contractAddress ? '#dc2626' : undefined
              }}
            />
            {fieldErrors.contractAddress && (
              <p style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {fieldErrors.contractAddress}
              </p>
            )}
          </div>
          <div className="form-group">
            <label>Token ID</label>
            <input
              type="text"
              placeholder="Enter token ID"
              value={tokenId}
              onChange={(e) => {
                setTokenId(e.target.value);
                if (fieldErrors.tokenId) {
                  const validation = validateTokenId(e.target.value);
                  if (validation.isValid) {
                    setFieldErrors(prev => {
                      const next = { ...prev };
                      delete next.tokenId;
                      return next;
                    });
                  }
                }
              }}
              onBlur={() => {
                const validation = validateTokenId(tokenId);
                if (!validation.isValid) {
                  setFieldErrors(prev => ({ ...prev, tokenId: validation.error }));
                }
              }}
              style={{
                borderColor: fieldErrors.tokenId ? '#dc2626' : undefined
              }}
            />
            {fieldErrors.tokenId && (
              <p style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {fieldErrors.tokenId}
              </p>
            )}
          </div>
        </>
      )}

      <button className="btn btn-secondary" onClick={addAsset} style={{ marginBottom: '1.5rem' }}>
        <Plus size={16} style={{ marginRight: '0.5rem', display: 'inline' }} />
        Add Asset
      </button>

      {/* Remove Solana warning - now supported via Helius */}

      {/* Error displays */}
      {(scanError || formError) && (
        <div style={{ 
          padding: '1rem', 
          marginBottom: '1rem',
          background: 'rgba(220, 38, 38, 0.1)', 
          borderRadius: '8px',
          border: '1px solid rgba(220, 38, 38, 0.3)',
          color: '#dc2626'
        }}>
          {scanError && <p style={{ margin: 0 }}>⚠️ {scanError}</p>}
          {formError && <p style={{ margin: scanError ? '0.5rem 0 0' : 0 }}>⚠️ {formError}</p>}
        </div>
      )}

      {(formData?.assets?.length || 0) > 0 && (
        <div className="assets-list">
          <h3 style={{ marginBottom: '1rem' }}>Added Assets</h3>
          <AnimatePresence>
            {(formData?.assets || []).map((asset) => (
              <motion.div
                key={asset.id}
                className="card"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="card-header">
                  <div>
                    <div className="card-title">
                      {asset.type === 'native' 
                        ? `${asset.amount} ${asset.symbol}`
                        : asset.type === 'token'
                        ? `${asset.amount} Tokens`
                        : `NFT #${asset.tokenId}`
                      }
                    </div>
                    {asset.contractAddress && (
                      <div style={{ fontSize: '0.85rem', opacity: 0.7, marginTop: '0.25rem' }}>
                        {asset.contractAddress.slice(0, 10)}...{asset.contractAddress.slice(-8)}
                      </div>
                    )}
                  </div>
                  <button className="btn-icon" onClick={() => removeAsset(asset.id)}>
                    <X size={20} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="button-group">
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>
        <button className="btn btn-primary" onClick={nextStep}>
          Next Step →
        </button>
      </div>
    </div>
  );
});

export { fetchEvmBalance, loadSolana };
export default AssetInput;

