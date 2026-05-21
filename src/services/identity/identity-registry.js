/**
 * Identity Registry
 *
 * Central registry for managing decentralized identities within the HEIR.ES
 * inheritance protocol. Handles identity registration, lookup, cross-chain
 * linking, attestation management, and encrypted identity data storage.
 */

import { API } from '../../config';
import { getAuthHeaders } from '../auth-headers.js';

const SUPPORTED_CHAINS = {
  1: 'Ethereum',
  137: 'Polygon',
  8453: 'Base',
  42161: 'Arbitrum',
  10: 'Optimism',
  56: 'BSC',
};

const IDENTITY_STATUS = {
  active: 'active',
  suspended: 'suspended',
  revoked: 'revoked',
};

async function deriveEncryptionKey(password, salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptData(data, encryptionKey) {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    encryptionKey,
    encoder.encode(JSON.stringify(data))
  );
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...iv)),
  };
}

async function decryptData(encryptedPayload, encryptionKey) {
  const ciphertext = Uint8Array.from(atob(encryptedPayload.ciphertext), c => c.charCodeAt(0));
  const iv = Uint8Array.from(atob(encryptedPayload.iv), c => c.charCodeAt(0));
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    encryptionKey,
    ciphertext
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
}

export class IdentityRegistry {
  constructor() {
    this._cache = new Map();
    this._cacheTTL = 5 * 60 * 1000; // 5 minutes
  }

  _getCached(key) {
    const entry = this._cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > this._cacheTTL) {
      this._cache.delete(key);
      return null;
    }
    return entry.data;
  }

  _setCache(key, data) {
    this._cache.set(key, { data, timestamp: Date.now() });
  }

  async registerIdentity(address, identityData) {
    let encryptedFields = null;
    if (identityData.sensitiveData) {
      const key = await deriveEncryptionKey(address, `heir-identity-${address}`);
      encryptedFields = await encryptData(identityData.sensitiveData, key);
    }

    const response = await fetch(`${API.URL}/api/identity/register`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        address,
        displayName: identityData.displayName,
        chains: identityData.chains || [8453],
        primaryChain: identityData.primaryChain || 8453,
        publicProfile: {
          displayName: identityData.displayName,
          avatar: identityData.avatar || null,
          bio: identityData.bio || null,
          createdAt: new Date().toISOString(),
        },
        encryptedData: encryptedFields,
        verificationLevel: identityData.verificationLevel || 'basic',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to register identity');
    }

    const result = await response.json();
    this._setCache(`identity:${address}`, result);
    return result;
  }

  async lookupIdentity(address) {
    const cached = this._getCached(`identity:${address}`);
    if (cached) return cached;

    const response = await fetch(`${API.URL}/api/identity/${address}`, {
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      const error = await response.json();
      throw new Error(error.message || 'Failed to lookup identity');
    }

    const identity = await response.json();
    this._setCache(`identity:${address}`, identity);
    return identity;
  }

  async updateIdentity(address, updates) {
    let encryptedFields = null;
    if (updates.sensitiveData) {
      const key = await deriveEncryptionKey(address, `heir-identity-${address}`);
      encryptedFields = await encryptData(updates.sensitiveData, key);
    }

    const response = await fetch(`${API.URL}/api/identity/${address}`, {
      method: 'PUT',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        ...updates,
        encryptedData: encryptedFields,
        updatedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update identity');
    }

    const result = await response.json();
    this._cache.delete(`identity:${address}`);
    return result;
  }

  async linkCrossChainIdentity(sourceAddress, targetAddress, targetChain) {
    if (!SUPPORTED_CHAINS[targetChain]) {
      throw new Error(`Unsupported chain: ${targetChain}`);
    }

    const response = await fetch(`${API.URL}/api/identity/bridge/sync`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        type: 'link',
        sourceAddress,
        targetAddress,
        targetChain,
        linkedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to link cross-chain identity');
    }

    this._cache.delete(`identity:${sourceAddress}`);
    this._cache.delete(`linked:${sourceAddress}`);
    return response.json();
  }

  async getLinkedIdentities(address) {
    const cached = this._getCached(`linked:${address}`);
    if (cached) return cached;

    const response = await fetch(`${API.URL}/api/identity/${address}/sync-status`, {
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 404) return [];
      const error = await response.json();
      throw new Error(error.message || 'Failed to get linked identities');
    }

    const result = await response.json();
    const linked = result.linkedIdentities || [];
    this._setCache(`linked:${address}`, linked);
    return linked;
  }

  async revokeIdentity(address) {
    const response = await fetch(`${API.URL}/api/identity/${address}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        revokedAt: new Date().toISOString(),
        reason: 'user_requested',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to revoke identity');
    }

    this._cache.delete(`identity:${address}`);
    this._cache.delete(`linked:${address}`);
    this._cache.delete(`attestations:${address}`);
    return response.json();
  }

  async getAttestations(address) {
    const cached = this._getCached(`attestations:${address}`);
    if (cached) return cached;

    const response = await fetch(`${API.URL}/api/identity/${address}/attestations`, {
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 404) return [];
      const error = await response.json();
      throw new Error(error.message || 'Failed to get attestations');
    }

    const attestations = await response.json();
    this._setCache(`attestations:${address}`, attestations);
    return attestations;
  }

  async addAttestation(address, attestation) {
    const response = await fetch(`${API.URL}/api/identity/attest`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        address,
        attestationType: attestation.type,
        attestationData: attestation.data,
        attester: attestation.attester,
        expiresAt: attestation.expiresAt || null,
        timestamp: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to add attestation');
    }

    this._cache.delete(`attestations:${address}`);
    return response.json();
  }

  async decryptIdentityData(address, encryptedPayload) {
    const key = await deriveEncryptionKey(address, `heir-identity-${address}`);
    return decryptData(encryptedPayload, key);
  }

  clearCache() {
    this._cache.clear();
  }
}

export const identityRegistry = new IdentityRegistry();
export { SUPPORTED_CHAINS, IDENTITY_STATUS, encryptData, decryptData };
export default identityRegistry;
