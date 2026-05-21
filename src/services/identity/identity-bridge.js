/**
 * Cross-Chain Identity Bridge
 *
 * Synchronizes identity data and credentials across multiple blockchains
 * within the HEIR.ES inheritance protocol. Handles identity syncing,
 * cross-chain attestation broadcasting, and multi-chain revocation.
 */

import { createPublicClient, http, keccak256, toHex } from 'viem';
import { mainnet, polygon, base, arbitrum } from 'viem/chains';
import { API } from '../../config';
import { SOULBOUND_CREDENTIAL_ABI } from './soulbound-nft';
import { getAuthHeaders } from '../auth-headers.js';

const CHAIN_CONFIG = {
  1: { chain: mainnet, name: 'Ethereum', explorer: 'https://etherscan.io' },
  137: { chain: polygon, name: 'Polygon', explorer: 'https://polygonscan.com' },
  8453: { chain: base, name: 'Base', explorer: 'https://basescan.org' },
  42161: { chain: arbitrum, name: 'Arbitrum', explorer: 'https://arbiscan.io' },
};

const SYNC_STATUS = {
  pending: 'pending',
  syncing: 'syncing',
  synced: 'synced',
  failed: 'failed',
  stale: 'stale',
};

const MAX_RETRIES = 3;
const RETRY_DELAYS = [2000, 5000, 15000];

function getPublicClient(chainId) {
  const config = CHAIN_CONFIG[chainId];
  if (!config) throw new Error(`Unsupported chain: ${chainId}`);
  return createPublicClient({ chain: config.chain, transport: http() });
}

function buildBridgeMessage(type, payload) {
  const timestamp = Date.now();
  const nonce = crypto.getRandomValues(new Uint8Array(16));
  const nonceHex = Array.from(nonce).map(b => b.toString(16).padStart(2, '0')).join('');

  return {
    version: '1.0',
    type,
    payload,
    timestamp,
    nonce: nonceHex,
    messageHash: keccak256(toHex(JSON.stringify({ type, payload, timestamp, nonce: nonceHex }))),
  };
}

async function executeWithRetry(fn, retries = MAX_RETRIES) {
  let lastError;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS[attempt]));
      }
    }
  }
  throw lastError;
}

export class IdentityBridge {
  constructor() {
    this._syncRegistry = new Map();
  }

  async syncIdentity(identity, targetChain) {
    if (!CHAIN_CONFIG[targetChain]) {
      throw new Error(`Unsupported target chain: ${targetChain}`);
    }

    const syncKey = `${identity.address}:${targetChain}`;
    this._syncRegistry.set(syncKey, {
      status: SYNC_STATUS.syncing,
      startedAt: Date.now(),
      attempts: 0,
    });

    const message = buildBridgeMessage('identity_sync', {
      address: identity.address,
      sourceChain: identity.chainId || 8453,
      targetChain,
      displayName: identity.displayName,
      verificationLevel: identity.verificationLevel,
      credentials: identity.credentials || [],
    });

    const result = await executeWithRetry(async () => {
      const response = await fetch(`${API.URL}/api/identity/bridge/sync`, {
        method: 'POST',
        headers: getAuthHeaders({ includeContentType: true }),
        credentials: 'include',
        body: JSON.stringify({
          type: 'sync',
          message,
          targetChain,
          sourceAddress: identity.address,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Sync failed');
      }

      return response.json();
    });

    this._syncRegistry.set(syncKey, {
      status: SYNC_STATUS.synced,
      completedAt: Date.now(),
      txHash: result.txHash,
      messageHash: message.messageHash,
    });

    return {
      success: true,
      sourceChain: identity.chainId || 8453,
      targetChain,
      messageHash: message.messageHash,
      txHash: result.txHash,
      syncedAt: new Date().toISOString(),
    };
  }

  async verifyIdentity(identity, sourceChain) {
    if (!CHAIN_CONFIG[sourceChain]) {
      throw new Error(`Unsupported source chain: ${sourceChain}`);
    }

    const response = await fetch(`${API.URL}/api/identity/verify`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        address: identity.address,
        sourceChain,
        verificationData: {
          displayName: identity.displayName,
          verificationLevel: identity.verificationLevel,
          credentials: identity.credentials || [],
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Verification failed');
    }

    const result = await response.json();

    // Additionally verify on-chain if credential token IDs are available
    const onChainResults = [];
    if (identity.credentials && identity.credentials.length > 0) {
      const contractAddress = import.meta.env[`VITE_SBT_CONTRACT_${sourceChain}`];
      if (contractAddress) {
        const publicClient = getPublicClient(sourceChain);
        for (const cred of identity.credentials) {
          if (!cred.tokenId) continue;
          const onChainCred = await publicClient.readContract({
            address: contractAddress,
            abi: SOULBOUND_CREDENTIAL_ABI,
            functionName: 'getCredential',
            args: [BigInt(cred.tokenId)],
          });
          onChainResults.push({
            tokenId: cred.tokenId,
            holder: onChainCred.holder,
            isValid: onChainCred.revokedAt === 0n,
            issuer: onChainCred.issuer,
          });
        }
      }
    }

    return {
      verified: result.verified,
      address: identity.address,
      sourceChain,
      sourceName: CHAIN_CONFIG[sourceChain].name,
      onChainCredentials: onChainResults,
      verifiedAt: new Date().toISOString(),
    };
  }

  async attestCrossChain(attestation, chains) {
    const validChains = chains.filter(c => CHAIN_CONFIG[c]);
    if (validChains.length === 0) {
      throw new Error('No valid chains specified');
    }

    const message = buildBridgeMessage('cross_chain_attestation', {
      address: attestation.address,
      attestationType: attestation.type,
      attestationData: attestation.data,
      attester: attestation.attester,
      sourceChain: attestation.sourceChain || 8453,
    });

    const results = await Promise.allSettled(
      validChains.map(chainId =>
        executeWithRetry(async () => {
          const response = await fetch(`${API.URL}/api/identity/bridge/sync`, {
            method: 'POST',
            headers: getAuthHeaders({ includeContentType: true }),
            credentials: 'include',
            body: JSON.stringify({
              type: 'attestation',
              message,
              targetChain: chainId,
              sourceAddress: attestation.address,
              attestation: {
                type: attestation.type,
                data: attestation.data,
                attester: attestation.attester,
              },
            }),
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `Attestation failed on chain ${chainId}`);
          }

          return response.json();
        })
      )
    );

    return {
      messageHash: message.messageHash,
      results: validChains.map((chainId, i) => ({
        chainId,
        chainName: CHAIN_CONFIG[chainId].name,
        success: results[i].status === 'fulfilled',
        txHash: results[i].status === 'fulfilled' ? results[i].value.txHash : null,
        error: results[i].status === 'rejected' ? results[i].reason.message : null,
      })),
      broadcastedAt: new Date().toISOString(),
    };
  }

  async revokeCrossChain(tokenId, chains) {
    const validChains = chains.filter(c => CHAIN_CONFIG[c]);
    if (validChains.length === 0) {
      throw new Error('No valid chains specified');
    }

    const message = buildBridgeMessage('cross_chain_revocation', {
      tokenId: tokenId.toString(),
      chains: validChains,
    });

    const results = await Promise.allSettled(
      validChains.map(chainId =>
        executeWithRetry(async () => {
          const response = await fetch(`${API.URL}/api/identity/bridge/sync`, {
            method: 'POST',
            headers: getAuthHeaders({ includeContentType: true }),
            credentials: 'include',
            body: JSON.stringify({
              type: 'revocation',
              message,
              targetChain: chainId,
              tokenId: tokenId.toString(),
            }),
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `Revocation failed on chain ${chainId}`);
          }

          return response.json();
        })
      )
    );

    return {
      tokenId: tokenId.toString(),
      messageHash: message.messageHash,
      results: validChains.map((chainId, i) => ({
        chainId,
        chainName: CHAIN_CONFIG[chainId].name,
        success: results[i].status === 'fulfilled',
        txHash: results[i].status === 'fulfilled' ? results[i].value.txHash : null,
        error: results[i].status === 'rejected' ? results[i].reason.message : null,
      })),
      revokedAt: new Date().toISOString(),
    };
  }

  async getSyncStatus(identity) {
    const response = await fetch(
      `${API.URL}/api/identity/${identity.address}/sync-status`,
      { headers: getAuthHeaders({ includeContentType: true }), credentials: 'include' }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return {
          address: identity.address,
          chains: {},
          lastChecked: new Date().toISOString(),
        };
      }
      const error = await response.json();
      throw new Error(error.message || 'Failed to get sync status');
    }

    const serverStatus = await response.json();

    // Merge with local sync registry
    const chains = {};
    for (const [chainIdStr, config] of Object.entries(CHAIN_CONFIG)) {
      const chainId = parseInt(chainIdStr, 10);
      const syncKey = `${identity.address}:${chainId}`;
      const localStatus = this._syncRegistry.get(syncKey);
      const serverChainStatus = serverStatus.chains?.[chainId];

      chains[chainId] = {
        chainId,
        chainName: config.name,
        explorer: config.explorer,
        status: serverChainStatus?.status || localStatus?.status || SYNC_STATUS.pending,
        lastSynced: serverChainStatus?.lastSynced || (localStatus?.completedAt ? new Date(localStatus.completedAt).toISOString() : null),
        txHash: serverChainStatus?.txHash || localStatus?.txHash || null,
      };
    }

    return {
      address: identity.address,
      chains,
      linkedIdentities: serverStatus.linkedIdentities || [],
      lastChecked: new Date().toISOString(),
    };
  }

  async resolveCrossChainIdentity(address) {
    const response = await fetch(
      `${API.URL}/api/identity/${address}`,
      { headers: getAuthHeaders({ includeContentType: true }), credentials: 'include' }
    );

    if (!response.ok) {
      if (response.status === 404) return null;
      const error = await response.json();
      throw new Error(error.message || 'Failed to resolve identity');
    }

    const identity = await response.json();

    // Fetch sync status and credentials in parallel
    const [syncStatus, credentialsResponse] = await Promise.all([
      this.getSyncStatus({ address }),
      fetch(`${API.URL}/api/identity/${address}/credentials`, {
        headers: getAuthHeaders({ includeContentType: true }),
        credentials: 'include',
      }),
    ]);

    let credentials = [];
    if (credentialsResponse.ok) {
      credentials = await credentialsResponse.json();
    }

    return {
      ...identity,
      syncStatus: syncStatus.chains,
      linkedIdentities: syncStatus.linkedIdentities,
      credentials,
      resolvedAt: new Date().toISOString(),
    };
  }
}

export const identityBridge = new IdentityBridge();
export { CHAIN_CONFIG, SYNC_STATUS };
export default identityBridge;
