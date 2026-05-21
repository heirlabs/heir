import { ethers } from 'ethers';
import { Keypair } from '@solana/web3.js';
import * as bip39 from 'bip39';
import { API } from '../config.js';

export const generateWallet = async (blockchain) => {
  switch (blockchain) {
    case 'evm':
      return generateEVMWallet();
    case 'solana':
      return generateSolanaWallet();
    case 'ton':
      return await generateTONWallet();
    default:
      throw new Error(`Unsupported blockchain: ${blockchain}`);
  }
};

const generateEVMWallet = () => {
  try {
    // Generate mnemonic phrase
    const mnemonic = ethers.Wallet.createRandom().mnemonic.phrase;

    // Create wallet from mnemonic
    const wallet = ethers.Wallet.fromPhrase(mnemonic);

    return {
      address: wallet.address,
      privateKey: wallet.privateKey,
      mnemonic: mnemonic,
      publicKey: wallet.publicKey,
      type: 'evm'
    };
  } catch (error) {
    console.error('Error generating EVM wallet:', error);
    throw new Error('Failed to generate EVM wallet');
  }
};

const generateSolanaWallet = () => {
  try {
    // Generate a new keypair
    const keypair = Keypair.generate();

    // Convert to base58 for display
    const privateKeyBytes = keypair.secretKey;
    const privateKeyBase58 = Buffer.from(privateKeyBytes).toString('base64');

    return {
      address: keypair.publicKey.toBase58(),
      privateKey: privateKeyBase58,
      publicKey: keypair.publicKey.toBase58(),
      secretKey: Array.from(keypair.secretKey),
      type: 'solana',
      mnemonic: null // Solana doesn't use mnemonics by default with this method
    };
  } catch (error) {
    console.error('Error generating Solana wallet:', error);
    throw new Error('Failed to generate Solana wallet');
  }
};

const generateTONWallet = async () => {
  try {
    // TON wallet generation requires @ton/crypto which is server-side only
    // Call backend API to generate proper TON wallet
    const response = await fetch(`${API.URL}/api/ton/wallet/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include' // Include cookies for auth
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to generate TON wallet' }));
      throw new Error(errorData.error || errorData.message || 'Failed to generate TON wallet');
    }

    const data = await response.json();
    
    if (!data.success || !data.wallet) {
      throw new Error(data.message || 'Failed to generate TON wallet');
    }

    return {
      address: data.wallet.address,
      mnemonic: data.wallet.mnemonic,
      publicKey: data.wallet.publicKey || null,
      type: 'ton',
      network: data.wallet.network || 'both'
    };
  } catch (error) {
    console.error('Error generating TON wallet:', error);
    throw new Error(`Failed to generate TON wallet: ${error.message}`);
  }
};

export const downloadWallet = (walletData, filename = 'wallet') => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const data = {
    ...walletData,
    generatedAt: new Date().toISOString(),
    warning: 'KEEP THIS FILE SECURE! Anyone with access to the private key can control your wallet.'
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}-${walletData.type}-${timestamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const formatAddress = (address, blockchain) => {
  if (!address) return '';

  if (blockchain === 'evm') {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  } else if (blockchain === 'solana') {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  } else if (blockchain === 'ton') {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  return address;
};