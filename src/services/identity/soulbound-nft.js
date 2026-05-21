/**
 * Soul-Bound NFT Service (ERC-5192)
 *
 * Manages non-transferable credential NFTs for identity verification within
 * the HEIR.ES inheritance protocol. Credentials are minted as locked tokens
 * that cannot be transferred, representing verified roles like beneficiary,
 * trustee, or executor.
 */

import { createPublicClient, createWalletClient, custom, http, toHex } from 'viem';
import { mainnet, polygon, base, arbitrum } from 'viem/chains';
import { API } from '../../config';
import { getAuthHeaders } from '../auth-headers.js';

const CHAIN_MAP = {
  1: mainnet,
  137: polygon,
  8453: base,
  42161: arbitrum,
};

const CREDENTIAL_TYPES = {
  beneficiary: 0,
  trustee: 1,
  executor: 2,
};

const VERIFICATION_LEVELS = {
  basic: 0,
  enhanced: 1,
  full: 2,
};

const SOULBOUND_CREDENTIAL_ABI = [
  {
    name: 'mint',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'credentialType', type: 'uint8' },
      { name: 'verificationLevel', type: 'uint8' },
      { name: 'metadataURI', type: 'string' },
    ],
    outputs: [{ name: 'tokenId', type: 'uint256' }],
  },
  {
    name: 'revoke',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [],
  },
  {
    name: 'attest',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'attestationType', type: 'string' },
      { name: 'attestationData', type: 'bytes' },
    ],
    outputs: [],
  },
  {
    name: 'getCredential',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'holder', type: 'address' },
          { name: 'issuer', type: 'address' },
          { name: 'credentialType', type: 'uint8' },
          { name: 'verificationLevel', type: 'uint8' },
          { name: 'issuedAt', type: 'uint256' },
          { name: 'revokedAt', type: 'uint256' },
          { name: 'metadataURI', type: 'string' },
          { name: 'attestationCount', type: 'uint256' },
        ],
      },
    ],
  },
  {
    name: 'getCredentialsByHolder',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'holder', type: 'address' }],
    outputs: [{ name: '', type: 'uint256[]' }],
  },
  {
    name: 'getAttestation',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'index', type: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'attester', type: 'address' },
          { name: 'attestationType', type: 'string' },
          { name: 'attestationData', type: 'bytes' },
          { name: 'timestamp', type: 'uint256' },
        ],
      },
    ],
  },
  {
    name: 'locked',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'ownerOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
];

const CONTRACT_ADDRESSES = {
  1: import.meta.env.VITE_SBT_CONTRACT_MAINNET || null,
  137: import.meta.env.VITE_SBT_CONTRACT_POLYGON || null,
  8453: import.meta.env.VITE_SBT_CONTRACT_BASE || null,
  42161: import.meta.env.VITE_SBT_CONTRACT_ARBITRUM || null,
};

function getPublicClient(chainId) {
  const chain = CHAIN_MAP[chainId];
  if (!chain) throw new Error(`Unsupported chain: ${chainId}`);
  return createPublicClient({ chain, transport: http() });
}

function getContractAddress(chainId) {
  const address = CONTRACT_ADDRESSES[chainId];
  if (!address) throw new Error(`SBT contract not deployed on chain ${chainId}`);
  return address;
}

function buildMetadataURI(metadata) {
  const payload = {
    name: `HEIR ${metadata.credentialType} Credential`,
    description: `Verified ${metadata.credentialType} credential issued by HEIR.ES`,
    image: `https://heir.es/credentials/${metadata.credentialType}.png`,
    attributes: [
      { trait_type: 'Credential Type', value: metadata.credentialType },
      { trait_type: 'Verification Level', value: metadata.verificationLevel },
      { trait_type: 'Issued Date', value: metadata.issuedDate },
      { trait_type: 'Issuer', value: metadata.issuer },
    ],
    properties: {
      credentialType: metadata.credentialType,
      verificationLevel: metadata.verificationLevel,
      issuedDate: metadata.issuedDate,
      issuer: metadata.issuer,
    },
  };

  if (metadata.encryptedData) {
    payload.properties.encryptedData = metadata.encryptedData;
  }

  return `data:application/json;base64,${btoa(JSON.stringify(payload))}`;
}

export class SoulBoundNFTService {
  constructor() {
    this._walletClient = null;
  }

  _getWalletClient(chainId) {
    if (!window.ethereum) throw new Error('No wallet provider available');
    const chain = CHAIN_MAP[chainId];
    if (!chain) throw new Error(`Unsupported chain: ${chainId}`);
    return createWalletClient({ chain, transport: custom(window.ethereum) });
  }

  async mint(recipientAddress, metadata, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const credentialTypeIndex = CREDENTIAL_TYPES[metadata.credentialType];
    if (credentialTypeIndex === undefined) {
      throw new Error(`Invalid credential type: ${metadata.credentialType}. Must be: beneficiary, trustee, or executor`);
    }

    const verificationLevelIndex = VERIFICATION_LEVELS[metadata.verificationLevel || 'basic'];
    const metadataURI = buildMetadataURI({
      ...metadata,
      issuedDate: metadata.issuedDate || new Date().toISOString(),
    });

    const walletClient = this._getWalletClient(chainId);
    const [account] = await walletClient.getAddresses();

    const hash = await walletClient.writeContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'mint',
      args: [recipientAddress, credentialTypeIndex, verificationLevelIndex, metadataURI],
      account,
    });

    const publicClient = getPublicClient(chainId);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    const mintedTokenId = receipt.logs[0]
      ? BigInt(receipt.logs[0].topics[3] || '0')
      : null;

    const response = await fetch(`${API.URL}/api/identity/mint-credential`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({
        recipientAddress,
        tokenId: mintedTokenId?.toString(),
        chainId,
        credentialType: metadata.credentialType,
        verificationLevel: metadata.verificationLevel || 'basic',
        txHash: hash,
        metadataURI,
      }),
    });

    if (!response.ok) {
      console.error('Failed to record credential on backend, but on-chain mint succeeded');
    }

    return {
      tokenId: mintedTokenId?.toString(),
      txHash: hash,
      chainId,
      recipientAddress,
      credentialType: metadata.credentialType,
      verificationLevel: metadata.verificationLevel || 'basic',
      issuedDate: metadata.issuedDate || new Date().toISOString(),
    };
  }

  async verify(tokenId, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const publicClient = getPublicClient(chainId);

    const credential = await publicClient.readContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'getCredential',
      args: [BigInt(tokenId)],
    });

    const isRevoked = credential.revokedAt > 0n;
    const isLocked = await publicClient.readContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'locked',
      args: [BigInt(tokenId)],
    });

    return {
      valid: !isRevoked && isLocked,
      isRevoked,
      isLocked,
      holder: credential.holder,
      issuer: credential.issuer,
      credentialType: Object.keys(CREDENTIAL_TYPES).find(
        k => CREDENTIAL_TYPES[k] === credential.credentialType
      ),
      verificationLevel: Object.keys(VERIFICATION_LEVELS).find(
        k => VERIFICATION_LEVELS[k] === credential.verificationLevel
      ),
      issuedAt: new Date(Number(credential.issuedAt) * 1000).toISOString(),
      revokedAt: isRevoked ? new Date(Number(credential.revokedAt) * 1000).toISOString() : null,
      attestationCount: Number(credential.attestationCount),
    };
  }

  async revoke(tokenId, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const walletClient = this._getWalletClient(chainId);
    const [account] = await walletClient.getAddresses();

    const hash = await walletClient.writeContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'revoke',
      args: [BigInt(tokenId)],
      account,
    });

    const publicClient = getPublicClient(chainId);
    await publicClient.waitForTransactionReceipt({ hash });

    await fetch(`${API.URL}/api/identity/revoke`, {
      method: 'POST',
      headers: getAuthHeaders({ includeContentType: true }),
      credentials: 'include',
      body: JSON.stringify({ tokenId: tokenId.toString(), chainId, txHash: hash }),
    });

    return { txHash: hash, tokenId: tokenId.toString(), chainId, revokedAt: new Date().toISOString() };
  }

  async attest(tokenId, attestation, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const walletClient = this._getWalletClient(chainId);
    const [account] = await walletClient.getAddresses();

    const attestationBytes = toHex(JSON.stringify(attestation.data));

    const hash = await walletClient.writeContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'attest',
      args: [BigInt(tokenId), attestation.type, attestationBytes],
      account,
    });

    const publicClient = getPublicClient(chainId);
    await publicClient.waitForTransactionReceipt({ hash });

    return {
      txHash: hash,
      tokenId: tokenId.toString(),
      attestationType: attestation.type,
      attester: account,
      timestamp: new Date().toISOString(),
    };
  }

  async getCredential(tokenId, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const publicClient = getPublicClient(chainId);

    const credential = await publicClient.readContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'getCredential',
      args: [BigInt(tokenId)],
    });

    const attestations = [];
    const attestationCount = Number(credential.attestationCount);
    for (let i = 0; i < attestationCount; i++) {
      const att = await publicClient.readContract({
        address: contractAddress,
        abi: SOULBOUND_CREDENTIAL_ABI,
        functionName: 'getAttestation',
        args: [BigInt(tokenId), BigInt(i)],
      });
      attestations.push({
        attester: att.attester,
        attestationType: att.attestationType,
        data: att.attestationData,
        timestamp: new Date(Number(att.timestamp) * 1000).toISOString(),
      });
    }

    return {
      tokenId: tokenId.toString(),
      chainId,
      holder: credential.holder,
      issuer: credential.issuer,
      credentialType: Object.keys(CREDENTIAL_TYPES).find(
        k => CREDENTIAL_TYPES[k] === credential.credentialType
      ),
      verificationLevel: Object.keys(VERIFICATION_LEVELS).find(
        k => VERIFICATION_LEVELS[k] === credential.verificationLevel
      ),
      issuedAt: new Date(Number(credential.issuedAt) * 1000).toISOString(),
      isRevoked: credential.revokedAt > 0n,
      revokedAt: credential.revokedAt > 0n
        ? new Date(Number(credential.revokedAt) * 1000).toISOString()
        : null,
      metadataURI: credential.metadataURI,
      attestations,
    };
  }

  async getCredentialsByAddress(address, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const publicClient = getPublicClient(chainId);

    const tokenIds = await publicClient.readContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'getCredentialsByHolder',
      args: [address],
    });

    const credentials = await Promise.all(
      tokenIds.map(id => this.getCredential(id.toString(), chainId))
    );

    return credentials;
  }

  async isLocked(tokenId, chainId = 8453) {
    const contractAddress = getContractAddress(chainId);
    const publicClient = getPublicClient(chainId);

    const locked = await publicClient.readContract({
      address: contractAddress,
      abi: SOULBOUND_CREDENTIAL_ABI,
      functionName: 'locked',
      args: [BigInt(tokenId)],
    });

    return locked;
  }
}

export const soulBoundNFTService = new SoulBoundNFTService();
export { CREDENTIAL_TYPES, VERIFICATION_LEVELS, SOULBOUND_CREDENTIAL_ABI };
export default soulBoundNFTService;
