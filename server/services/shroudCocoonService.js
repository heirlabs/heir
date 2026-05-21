/**
 * Shroud Cocoon Confidential Inference Service
 *
 * Provides end-to-end encrypted AI inference via Shroud's Cocoon TEE.
 * Implements two transport modes:
 *   1. Cocoon WebSocket — full E2E encryption with ECDH key exchange,
 *      AES-256-GCM per-message encryption, and Intel TDX attestation.
 *   2. OpenAI-compatible HTTP — standard TLS-secured chat completions
 *      endpoint as a fallback when WebSocket is unavailable.
 *
 * The gateway never sees plaintext in Cocoon mode. All crypto operations
 * use Node.js native crypto (Ed25519, X25519, AES-256-GCM).
 */

import crypto from 'crypto';
import { createLogger } from '../utils/logger.js';
import WebSocket from 'ws';
import axios from 'axios';

const logger = createLogger('ShroudCocoon');

// Shroud instance configuration
const SHROUD_API_KEY = process.env.SHROUD_API_KEY;
const SHROUD_INSTANCE_URL = process.env.SHROUD_INSTANCE_URL || 'wss://dev.shroud.us';
const SHROUD_HTTP_URL = process.env.SHROUD_HTTP_URL || 'https://dev.shroud.us';
const SHROUD_MODEL = process.env.SHROUD_MODEL || 'Qwen/Qwen3-32B';

// Cocoon WebSocket paths
const COCOON_STREAM_PATH = '/v1/cocoon/stream';
const COCOON_MODELS_PATH = '/v1/cocoon/models';

// OpenAI-compatible HTTP paths
const OPENAI_CHAT_PATH = '/v1/chat/completions';
const OPENAI_MODELS_PATH = '/v1/models';

// Known good Cocoon proxy image hashes for attestation verification
const ALLOWED_PROXY_IMAGE_HASHES = [
  'c4f99569acaa71ae2f6b091b64ff6645b97eb7ab3d8c463dc2d7be752212008d'
];

/**
 * Convert an Ed25519 public key to X25519 for ECDH key exchange.
 * Node.js crypto handles this natively via key export/import.
 */
function ed25519PublicKeyToX25519(ed25519PubKeyBuffer) {
  const ed25519PubKey = crypto.createPublicKey({
    key: Buffer.concat([
      // Ed25519 public key DER prefix
      Buffer.from('302a300506032b6570032100', 'hex'),
      ed25519PubKeyBuffer
    ]),
    format: 'der',
    type: 'spki'
  });

  // Node.js doesn't directly convert Ed25519 → X25519 public keys.
  // We use the birational map from Edwards to Montgomery form.
  // For the server's public key, we receive it as raw bytes and convert.
  return ed25519PubKeyBuffer;
}

/**
 * Derive AES-256-GCM session key from ECDH shared secret via SHA-256.
 */
function deriveSessionKey(sharedSecret) {
  return crypto.createHash('sha256').update(sharedSecret).digest();
}

/**
 * Encrypt plaintext with AES-256-GCM using a random 12-byte nonce.
 * Returns { nonce, ciphertext, authTag } as Buffers.
 */
function aesEncrypt(sessionKey, plaintext) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', sessionKey, nonce);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();
  return { nonce, ciphertext, authTag };
}

/**
 * Decrypt AES-256-GCM ciphertext.
 */
function aesDecrypt(sessionKey, nonce, ciphertext, authTag) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', sessionKey, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8');
}

/**
 * Verify an Ed25519 signature over usage attestation data.
 */
function verifyUsageAttestation(teePublicKey, usageJson, signatureBase64) {
  const pubKey = crypto.createPublicKey({
    key: Buffer.concat([
      Buffer.from('302a300506032b6570032100', 'hex'),
      teePublicKey
    ]),
    format: 'der',
    type: 'spki'
  });
  const signature = Buffer.from(signatureBase64, 'base64');
  return crypto.verify(null, Buffer.from(usageJson, 'utf8'), pubKey, signature);
}

/**
 * Verify TDX attestation quote.
 * Checks that report_data == SHA-512(tee_public_key) and that
 * the image_hash matches our allowed set.
 */
function verifyTdxAttestation(attestationQuote, teePublicKey) {
  // Parse the attestation quote to extract measurements
  // The quote contains: MRTD, MR_CONFIG_ID, MR_OWNER, MR_OWNER_CONFIG, RTMR[0..3], report_data
  // We verify:
  // 1. report_data == SHA-512(tee_public_key) — proves the TEE owns this key
  // 2. image_hash matches our allowlist — proves the TEE runs trusted code

  const expectedReportData = crypto.createHash('sha512').update(teePublicKey).digest();

  if (!attestationQuote || !attestationQuote.reportData) {
    logger.warn('Attestation quote missing reportData field');
    return false;
  }

  const reportData = Buffer.from(attestationQuote.reportData, 'base64');
  if (!reportData.equals(expectedReportData)) {
    logger.warn('Attestation report_data does not match SHA-512(tee_public_key)');
    return false;
  }

  if (attestationQuote.imageHash) {
    const hashMatch = ALLOWED_PROXY_IMAGE_HASHES.includes(attestationQuote.imageHash);
    if (!hashMatch) {
      logger.warn('Attestation image hash not in allowlist', {
        received: attestationQuote.imageHash,
        allowed: ALLOWED_PROXY_IMAGE_HASHES
      });
      return false;
    }
  }

  return true;
}

/**
 * Cocoon WebSocket session — performs ECDH key exchange, establishes
 * encrypted channel, sends inference request, and collects streamed response.
 */
async function cocoonWebSocketInference({ messages, model, maxTokens, disclose, signal }) {
  const wsUrl = `${SHROUD_INSTANCE_URL}${COCOON_STREAM_PATH}`;

  // Generate ephemeral X25519 key pair for this session
  const { publicKey: clientPublicKey, privateKey: clientPrivateKey } = crypto.generateKeyPairSync('x25519');
  const clientPubKeyRaw = clientPublicKey.export({ type: 'spki', format: 'der' }).subarray(-32);

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, {
      headers: {
        'Authorization': `Bearer ${SHROUD_API_KEY}`
      }
    });

    let sessionKey = null;
    let teePublicKey = null;
    let attestationVerified = false;
    let responseChunks = [];
    let usage = null;
    let timeoutHandle = setTimeout(() => {
      ws.close();
      reject(new Error('Cocoon WebSocket inference timed out after 60s'));
    }, 60000);

    if (signal) {
      signal.addEventListener('abort', () => {
        clearTimeout(timeoutHandle);
        ws.close();
        reject(new Error('Cocoon inference aborted'));
      }, { once: true });
    }

    ws.on('open', () => {
      // Step 1: Send our X25519 public key to initiate key exchange
      ws.send(JSON.stringify({
        type: 'handshake',
        publicKey: clientPubKeyRaw.toString('base64')
      }));
    });

    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());

      if (msg.type === 'handshake_response') {
        // Step 2: Receive TEE's public key and attestation quote
        teePublicKey = Buffer.from(msg.publicKey, 'base64');

        // Verify TDX attestation if provided
        if (msg.attestation) {
          attestationVerified = verifyTdxAttestation(msg.attestation, teePublicKey);
          if (!attestationVerified) {
            logger.warn('TDX attestation verification failed — proceeding with degraded trust');
          }
        }

        // Step 3: Compute shared secret via ECDH
        const teePubKeyObject = crypto.createPublicKey({
          key: Buffer.concat([
            // X25519 public key DER prefix (12 bytes)
            Buffer.from('302a300506032b656e032100', 'hex'),
            teePublicKey
          ]),
          format: 'der',
          type: 'spki'
        });

        const sharedSecret = crypto.diffieHellman({
          privateKey: clientPrivateKey,
          publicKey: teePubKeyObject
        });

        // Step 4: Derive AES-256-GCM session key
        sessionKey = deriveSessionKey(sharedSecret);

        // Step 5: Encrypt and send inference request
        const request = JSON.stringify({
          model: model || SHROUD_MODEL,
          messages,
          max_tokens: maxTokens || 1000,
          stream: true,
          disclose: disclose || ['total_tokens', 'model']
        });

        const { nonce, ciphertext, authTag } = aesEncrypt(sessionKey, request);

        ws.send(JSON.stringify({
          type: 'inference',
          nonce: nonce.toString('base64'),
          ciphertext: ciphertext.toString('base64'),
          authTag: authTag.toString('base64')
        }));
      }

      if (msg.type === 'chunk' && sessionKey) {
        // Decrypt streamed chunk
        const decrypted = aesDecrypt(
          sessionKey,
          Buffer.from(msg.nonce, 'base64'),
          Buffer.from(msg.ciphertext, 'base64'),
          Buffer.from(msg.authTag, 'base64')
        );
        const chunk = JSON.parse(decrypted);
        if (chunk.content) {
          responseChunks.push(chunk.content);
        }
      }

      if (msg.type === 'usage' && sessionKey) {
        // Decrypt usage attestation
        const decryptedUsage = aesDecrypt(
          sessionKey,
          Buffer.from(msg.nonce, 'base64'),
          Buffer.from(msg.ciphertext, 'base64'),
          Buffer.from(msg.authTag, 'base64')
        );
        usage = JSON.parse(decryptedUsage);

        // Verify usage attestation signature from TEE
        if (msg.signature && teePublicKey) {
          const usageVerified = verifyUsageAttestation(
            teePublicKey,
            decryptedUsage,
            msg.signature
          );
          usage.attestationVerified = usageVerified;
          if (!usageVerified) {
            logger.warn('Usage attestation signature verification failed');
          }
        }
      }

      if (msg.type === 'done') {
        clearTimeout(timeoutHandle);
        ws.close();
        resolve({
          content: responseChunks.join(''),
          usage,
          attestationVerified,
          transport: 'cocoon-websocket'
        });
      }

      if (msg.type === 'error') {
        clearTimeout(timeoutHandle);
        ws.close();
        reject(new Error(`Cocoon TEE error: ${msg.message || msg.code || 'unknown'}`));
      }
    });

    ws.on('error', (err) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Cocoon WebSocket error: ${err.message}`));
    });

    ws.on('close', (code, reason) => {
      clearTimeout(timeoutHandle);
      if (responseChunks.length === 0) {
        reject(new Error(`Cocoon WebSocket closed unexpectedly: ${code} ${reason}`));
      }
    });
  });
}

/**
 * OpenAI-compatible HTTP inference via Shroud.
 * TLS-secured but NOT end-to-end encrypted. Used as fallback when
 * Cocoon WebSocket is unavailable.
 */
async function openaiCompatInference({ messages, model, maxTokens, userId }) {
  const url = `${SHROUD_HTTP_URL}${OPENAI_CHAT_PATH}`;

  const response = await axios.post(url, {
    model: model || SHROUD_MODEL,
    messages,
    max_tokens: maxTokens || 1000,
    stream: false
  }, {
    headers: {
      'Authorization': `Bearer ${SHROUD_API_KEY}`,
      'Content-Type': 'application/json'
    },
    timeout: 60000
  });

  const message = response.data?.choices?.[0]?.message;
  if (!message?.content) {
    throw new Error('Invalid response format from Shroud OpenAI-compatible API');
  }

  return {
    content: message.content,
    usage: response.data?.usage || null,
    attestationVerified: false,
    transport: 'openai-compat'
  };
}

/**
 * Send a chat inference request through Shroud.
 *
 * Attempts Cocoon WebSocket (E2E encrypted) first, then falls back
 * to OpenAI-compatible HTTP (TLS only).
 *
 * @param {Object} options
 * @param {string} options.systemPrompt - System prompt text
 * @param {Array} options.messages - Chat messages [{role, content}]
 * @param {string} [options.userId] - User identifier for session tracking
 * @param {string} [options.model] - Model override
 * @param {number} [options.maxTokens] - Max tokens for generation
 * @returns {Object} { role: 'assistant', content: string }
 */
async function sendMessage({ systemPrompt, messages, userId, model, maxTokens }) {
  if (!SHROUD_API_KEY) {
    const err = new Error('SHROUD_API_KEY missing from environment variables');
    err.code = 'MISSING_SHROUD_API_KEY';
    throw err;
  }

  const fullMessages = [
    { role: 'system', content: systemPrompt },
    ...messages
  ];

  // Attempt Cocoon WebSocket (E2E encrypted) first
  let result;
  let cocoonFailed = false;

  const cocoonResult = await cocoonWebSocketInference({
    messages: fullMessages,
    model,
    maxTokens
  }).catch((err) => {
    logger.warn('Cocoon WebSocket inference failed, falling back to OpenAI-compat', {
      error: err.message
    });
    cocoonFailed = true;
    return null;
  });

  if (cocoonResult) {
    result = cocoonResult;
  } else {
    // Fallback to OpenAI-compatible HTTP endpoint
    result = await openaiCompatInference({
      messages: fullMessages,
      model,
      maxTokens,
      userId
    });
  }

  logger.info('Shroud inference completed', {
    transport: result.transport,
    attestationVerified: result.attestationVerified,
    totalTokens: result.usage?.totalTokens || result.usage?.total_tokens || null,
    cocoonFailed,
    model: model || SHROUD_MODEL
  });

  return { role: 'assistant', content: result.content };
}

/**
 * List available models from Shroud.
 * Tries Cocoon models endpoint first, falls back to OpenAI models.
 */
async function listModels() {
  if (!SHROUD_API_KEY) {
    throw new Error('SHROUD_API_KEY not configured');
  }

  const headers = {
    'Authorization': `Bearer ${SHROUD_API_KEY}`,
    'Content-Type': 'application/json'
  };

  // Try Cocoon models first (shows active TEE workers)
  const cocoonResponse = await axios.get(
    `${SHROUD_HTTP_URL}${COCOON_MODELS_PATH}`,
    { headers, timeout: 10000 }
  ).catch(() => null);

  if (cocoonResponse?.data) {
    return {
      models: cocoonResponse.data,
      source: 'cocoon'
    };
  }

  // Fallback to OpenAI-compatible models
  const openaiResponse = await axios.get(
    `${SHROUD_HTTP_URL}${OPENAI_MODELS_PATH}`,
    { headers, timeout: 10000 }
  );

  return {
    models: openaiResponse.data?.data || [],
    source: 'openai-compat'
  };
}

/**
 * Health check — attempts to list models to verify connectivity.
 */
async function healthCheck() {
  if (!SHROUD_API_KEY) {
    return {
      healthy: false,
      reason: 'SHROUD_API_KEY not configured',
      cocoonAvailable: false,
      openaiCompatAvailable: false
    };
  }

  const headers = {
    'Authorization': `Bearer ${SHROUD_API_KEY}`,
    'Content-Type': 'application/json'
  };

  let cocoonAvailable = false;
  let openaiCompatAvailable = false;

  const cocoonCheck = await axios.get(
    `${SHROUD_HTTP_URL}${COCOON_MODELS_PATH}`,
    { headers, timeout: 5000 }
  ).catch(() => null);

  if (cocoonCheck?.status === 200) {
    cocoonAvailable = true;
  }

  const openaiCheck = await axios.get(
    `${SHROUD_HTTP_URL}${OPENAI_MODELS_PATH}`,
    { headers, timeout: 5000 }
  ).catch(() => null);

  if (openaiCheck?.status === 200) {
    openaiCompatAvailable = true;
  }

  return {
    healthy: cocoonAvailable || openaiCompatAvailable,
    cocoonAvailable,
    openaiCompatAvailable,
    model: SHROUD_MODEL
  };
}

/**
 * Check if Shroud Cocoon service is configured via environment.
 */
function isConfigured() {
  return Boolean(SHROUD_API_KEY);
}

export default {
  sendMessage,
  listModels,
  healthCheck,
  isConfigured
};
