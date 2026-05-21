/**
 * AI Agent Keypair SDK
 *
 * Ported from defai-monorepo/apps/frontend/src/utils/aiAgentWallet.ts
 * Handles secure generation, encryption, and recovery of AI agent wallets.
 * Mnemonics are generated client-side and NEVER sent to a server.
 *
 * @module chains/solana/sdks/agentKeypairSDK
 */

import { Keypair, PublicKey } from '@solana/web3.js';
import * as bip39 from 'bip39';
import { derivePath } from 'ed25519-hd-key';
import nacl from 'tweetnacl';

/**
 * Solana BIP44 derivation path
 */
const SOLANA_DERIVATION_PATH = "m/44'/501'/0'/0'";

/**
 * Local storage key for AI agent wallets
 */
const STORAGE_KEY = 'heir_ai_agents';

/**
 * @typedef {Object} AIAgentWallet
 * @property {string} publicKey - AI agent's public key (base58)
 * @property {string} encryptedSeed - Encrypted seed data (base64)
 * @property {string} salt - Encryption salt (base64)
 * @property {string} nonce - Encryption nonce (base64)
 * @property {number} createdAt - Creation timestamp
 * @property {string} [estateId] - Associated estate ID
 * @property {string} [name] - Human-readable name for the agent
 */

/**
 * @typedef {Object} GenerateWalletResult
 * @property {AIAgentWallet} wallet - Wallet metadata object
 * @property {string} mnemonic - 12-word recovery phrase (show ONCE to user)
 * @property {Keypair} keypair - Solana keypair (for immediate use)
 */

/**
 * Derive encryption key from password using PBKDF2
 *
 * @param {string} password - User-provided password
 * @param {Uint8Array} salt - Random salt for key derivation
 * @returns {Promise<Uint8Array>} 256-bit encryption key
 */
async function deriveEncryptionKey(password, salt) {
  const encoder = new TextEncoder();
  const passwordData = encoder.encode(password);

  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordData,
    'PBKDF2',
    false,
    ['deriveBits']
  );

  // Derive 256-bit key using PBKDF2
  const key = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return new Uint8Array(key);
}

/**
 * Encrypt data using NaCl secretbox
 *
 * @param {Uint8Array} data - Data to encrypt
 * @param {Uint8Array} key - Encryption key
 * @returns {{ encrypted: Uint8Array, nonce: Uint8Array }} Encrypted data and nonce
 */
function encrypt(data, key) {
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const encrypted = nacl.secretbox(data, nonce, key);

  return { encrypted, nonce };
}

/**
 * Decrypt data using NaCl secretbox
 *
 * @param {Uint8Array} encrypted - Encrypted data
 * @param {Uint8Array} nonce - Encryption nonce
 * @param {Uint8Array} key - Encryption key
 * @returns {Uint8Array|null} Decrypted data or null if decryption failed
 */
function decrypt(encrypted, nonce, key) {
  return nacl.secretbox.open(encrypted, nonce, key);
}

/**
 * AI Agent Wallet Manager
 * Handles secure generation, storage, and recovery of AI agent wallets
 */
export class AgentKeypairSDK {
  /**
   * Generate a new AI agent wallet with mnemonic
   * The mnemonic is generated client-side and NEVER sent to a server.
   *
   * @param {string} password - User-provided password for encryption
   * @param {Object} [options] - Optional configuration
   * @param {string} [options.estateId] - Associated estate ID
   * @param {string} [options.name] - Human-readable name for the agent
   * @param {number} [options.strength=128] - Mnemonic strength (128 = 12 words, 256 = 24 words)
   * @returns {Promise<GenerateWalletResult>} Generated wallet data
   */
  static async generateWallet(password, options = {}) {
    const { estateId, name, strength = 128 } = options;

    // Generate mnemonic (12 words by default, 24 if strength=256)
    const mnemonic = bip39.generateMnemonic(strength);
    const seed = await bip39.mnemonicToSeed(mnemonic);

    // Derive keypair from seed using Solana derivation path
    const derivedSeed = derivePath(SOLANA_DERIVATION_PATH, seed.toString('hex')).key;
    const keypair = Keypair.fromSeed(derivedSeed);

    // Generate encryption salt
    const salt = nacl.randomBytes(16);

    // Derive encryption key
    const encryptionKey = await deriveEncryptionKey(password, salt);

    // Encrypt the seed (not the mnemonic - for faster recovery)
    const { encrypted, nonce } = encrypt(derivedSeed, encryptionKey);

    // Create wallet object
    const wallet = {
      publicKey: keypair.publicKey.toBase58(),
      encryptedSeed: this._uint8ToBase64(encrypted),
      salt: this._uint8ToBase64(salt),
      nonce: this._uint8ToBase64(nonce),
      createdAt: Date.now(),
      estateId,
      name,
    };

    // Save to storage
    this.saveWallet(wallet);

    return { wallet, mnemonic, keypair };
  }

  /**
   * Recover wallet from mnemonic phrase
   * Use this when user has their recovery phrase but lost the encrypted storage
   *
   * @param {string} mnemonic - 12 or 24 word recovery phrase
   * @param {string} password - New password for re-encryption
   * @param {Object} [options] - Optional configuration
   * @param {string} [options.estateId] - Associated estate ID
   * @param {string} [options.name] - Human-readable name for the agent
   * @returns {Promise<{ wallet: AIAgentWallet, keypair: Keypair }>} Recovered wallet
   */
  static async recoverFromMnemonic(mnemonic, password, options = {}) {
    const { estateId, name } = options;

    // Validate mnemonic
    if (!bip39.validateMnemonic(mnemonic)) {
      throw new Error('Invalid mnemonic phrase');
    }

    const seed = await bip39.mnemonicToSeed(mnemonic);

    // Derive keypair from seed
    const derivedSeed = derivePath(SOLANA_DERIVATION_PATH, seed.toString('hex')).key;
    const keypair = Keypair.fromSeed(derivedSeed);

    // Generate new encryption salt
    const salt = nacl.randomBytes(16);

    // Derive encryption key
    const encryptionKey = await deriveEncryptionKey(password, salt);

    // Encrypt the seed
    const { encrypted, nonce } = encrypt(derivedSeed, encryptionKey);

    // Create wallet object
    const wallet = {
      publicKey: keypair.publicKey.toBase58(),
      encryptedSeed: this._uint8ToBase64(encrypted),
      salt: this._uint8ToBase64(salt),
      nonce: this._uint8ToBase64(nonce),
      createdAt: Date.now(),
      estateId,
      name,
    };

    // Save to storage
    this.saveWallet(wallet);

    return { wallet, keypair };
  }

  /**
   * Recover wallet from encrypted storage using password
   * Use this for normal unlocking when user has encrypted data in storage
   *
   * @param {string} publicKey - AI agent's public key
   * @param {string} password - User's password
   * @returns {Promise<Keypair|null>} Recovered keypair or null if failed
   */
  static async recoverWallet(publicKey, password) {
    const wallet = this.getWallet(publicKey);
    if (!wallet) return null;

    try {
      // Decode from base64
      const encryptedSeed = this._base64ToUint8(wallet.encryptedSeed);
      const salt = this._base64ToUint8(wallet.salt);
      const nonce = this._base64ToUint8(wallet.nonce);

      // Derive encryption key
      const encryptionKey = await deriveEncryptionKey(password, salt);

      // Decrypt seed
      const seed = decrypt(encryptedSeed, nonce, encryptionKey);
      if (!seed) {
        throw new Error('Invalid password or corrupted data');
      }

      // Create keypair
      return Keypair.fromSeed(seed);
    } catch (error) {
      console.error('Failed to recover wallet:', error);
      return null;
    }
  }

  /**
   * Decrypt keypair for transaction signing
   * Alias for recoverWallet for API consistency
   *
   * @param {string} publicKey - AI agent's public key
   * @param {string} password - User's password
   * @returns {Promise<Keypair|null>} Decrypted keypair or null
   */
  static async decryptKeypair(publicKey, password) {
    return this.recoverWallet(publicKey, password);
  }

  /**
   * Change password for an existing wallet
   *
   * @param {string} publicKey - AI agent's public key
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<AIAgentWallet|null>} Updated wallet or null if failed
   */
  static async changePassword(publicKey, currentPassword, newPassword) {
    // First decrypt with current password
    const keypair = await this.recoverWallet(publicKey, currentPassword);
    if (!keypair) return null;

    const wallet = this.getWallet(publicKey);
    if (!wallet) return null;

    // Generate new salt
    const salt = nacl.randomBytes(16);

    // Derive new encryption key
    const encryptionKey = await deriveEncryptionKey(newPassword, salt);

    // Re-encrypt with new password
    const { encrypted, nonce } = encrypt(keypair.secretKey.slice(0, 32), encryptionKey);

    // Update wallet
    const updatedWallet = {
      ...wallet,
      encryptedSeed: this._uint8ToBase64(encrypted),
      salt: this._uint8ToBase64(salt),
      nonce: this._uint8ToBase64(nonce),
    };

    // Save updated wallet
    this.saveWallet(updatedWallet);

    return updatedWallet;
  }

  /**
   * Save wallet to local storage
   *
   * @param {AIAgentWallet} wallet - Wallet to save
   */
  static saveWallet(wallet) {
    const wallets = this.getAllWallets();
    wallets[wallet.publicKey] = wallet;

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wallets));
    }
  }

  /**
   * Get all stored wallets
   *
   * @returns {Object.<string, AIAgentWallet>} Map of public keys to wallets
   */
  static getAllWallets() {
    if (typeof window === 'undefined') return {};

    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  }

  /**
   * Get a specific wallet by public key
   *
   * @param {string} publicKey - AI agent's public key
   * @returns {AIAgentWallet|null} Wallet or null if not found
   */
  static getWallet(publicKey) {
    const wallets = this.getAllWallets();
    return wallets[publicKey] || null;
  }

  /**
   * Get wallets by estate ID
   *
   * @param {string} estateId - Estate ID to filter by
   * @returns {AIAgentWallet[]} Array of wallets for the estate
   */
  static getWalletsByEstate(estateId) {
    const wallets = this.getAllWallets();
    return Object.values(wallets).filter((w) => w.estateId === estateId);
  }

  /**
   * Delete a wallet from storage
   *
   * @param {string} publicKey - AI agent's public key
   */
  static deleteWallet(publicKey) {
    const wallets = this.getAllWallets();
    delete wallets[publicKey];

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wallets));
    }
  }

  /**
   * Export wallet as encrypted JSON
   * Useful for backup to external storage
   *
   * @param {string} publicKey - AI agent's public key
   * @returns {string|null} JSON string or null if not found
   */
  static exportWallet(publicKey) {
    const wallet = this.getWallet(publicKey);
    if (!wallet) return null;

    return JSON.stringify(wallet, null, 2);
  }

  /**
   * Import wallet from encrypted JSON
   *
   * @param {string} encryptedJson - JSON string from exportWallet
   * @returns {AIAgentWallet|null} Imported wallet or null if invalid
   */
  static importWallet(encryptedJson) {
    try {
      const wallet = JSON.parse(encryptedJson);

      // Validate wallet structure
      if (!wallet.publicKey || !wallet.encryptedSeed || !wallet.salt || !wallet.nonce) {
        throw new Error('Invalid wallet format');
      }

      // Validate public key format
      try {
        new PublicKey(wallet.publicKey);
      } catch {
        throw new Error('Invalid public key format');
      }

      // Save to storage
      this.saveWallet(wallet);

      return wallet;
    } catch (error) {
      console.error('Failed to import wallet:', error);
      return null;
    }
  }

  /**
   * Update wallet metadata (name, estateId)
   *
   * @param {string} publicKey - AI agent's public key
   * @param {Object} updates - Fields to update
   * @param {string} [updates.name] - New name
   * @param {string} [updates.estateId] - New estate ID
   * @returns {AIAgentWallet|null} Updated wallet or null if not found
   */
  static updateWallet(publicKey, updates) {
    const wallet = this.getWallet(publicKey);
    if (!wallet) return null;

    const updatedWallet = {
      ...wallet,
      ...updates,
      publicKey: wallet.publicKey, // Ensure publicKey can't be changed
      encryptedSeed: wallet.encryptedSeed, // Ensure encrypted data can't be changed
      salt: wallet.salt,
      nonce: wallet.nonce,
    };

    this.saveWallet(updatedWallet);
    return updatedWallet;
  }

  /**
   * Validate a mnemonic phrase
   *
   * @param {string} mnemonic - Mnemonic phrase to validate
   * @returns {boolean} Whether the mnemonic is valid
   */
  static validateMnemonic(mnemonic) {
    return bip39.validateMnemonic(mnemonic);
  }

  /**
   * Get public key from mnemonic without storing
   * Useful for verification before recovery
   *
   * @param {string} mnemonic - Mnemonic phrase
   * @returns {Promise<string|null>} Public key or null if invalid mnemonic
   */
  static async getPublicKeyFromMnemonic(mnemonic) {
    if (!bip39.validateMnemonic(mnemonic)) {
      return null;
    }

    const seed = await bip39.mnemonicToSeed(mnemonic);
    const derivedSeed = derivePath(SOLANA_DERIVATION_PATH, seed.toString('hex')).key;
    const keypair = Keypair.fromSeed(derivedSeed);

    return keypair.publicKey.toBase58();
  }

  /**
   * Generate random verification word indices
   * Used to verify user has backed up their mnemonic
   *
   * @param {number} wordCount - Total words in mnemonic (12 or 24)
   * @param {number} [verifyCount=3] - Number of words to verify
   * @returns {number[]} Sorted array of indices to verify
   */
  static generateVerificationIndices(wordCount, verifyCount = 3) {
    const indices = [];
    while (indices.length < verifyCount) {
      const idx = Math.floor(Math.random() * wordCount);
      if (!indices.includes(idx)) {
        indices.push(idx);
      }
    }
    return indices.sort((a, b) => a - b);
  }

  /**
   * Verify mnemonic backup by checking specific words
   *
   * @param {string} mnemonic - Full mnemonic phrase
   * @param {number[]} indices - Indices to verify
   * @param {Object.<number, string>} inputs - User's input for each index
   * @returns {boolean} Whether all words match
   */
  static verifyMnemonicBackup(mnemonic, indices, inputs) {
    const words = mnemonic.split(' ');

    return indices.every((idx) => {
      const userInput = inputs[idx]?.toLowerCase().trim();
      const correctWord = words[idx]?.toLowerCase();
      return userInput === correctWord;
    });
  }

  /**
   * Convert Uint8Array to base64 string
   * @private
   */
  static _uint8ToBase64(uint8Array) {
    return Buffer.from(uint8Array).toString('base64');
  }

  /**
   * Convert base64 string to Uint8Array
   * @private
   */
  static _base64ToUint8(base64) {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
}

// Export class as default and named export
export default AgentKeypairSDK;
