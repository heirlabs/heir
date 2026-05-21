#!/usr/bin/env node
/**
 * One-time Ed25519 keypair for Web Bot Auth (http-message-signatures-directory JWKS).
 * Writes private key to secrets/web-bot-auth-private.pem (gitignored) and updates
 * public/.well-known/http-message-signatures-directory (commit this file).
 *
 * Usage: node scripts/generate-web-bot-auth-key.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const secretsDir = path.join(root, 'secrets');
const pemPath = path.join(secretsDir, 'web-bot-auth-private.pem');
const jwksPath = path.join(root, 'public', '.well-known', 'http-message-signatures-directory');

/**
 * RFC 7638 JWK thumbprint (required members, lexicographic order, no padding).
 * @param {{ crv: string; kty: string; x: string }} jwkPub
 */
function jwkThumbprintSha256(jwkPub) {
  const payload = JSON.stringify({
    crv: jwkPub.crv,
    kty: jwkPub.kty,
    x: jwkPub.x,
  });
  return crypto.createHash('sha256').update(payload).digest('base64url');
}

fs.mkdirSync(secretsDir, { recursive: true });
fs.mkdirSync(path.dirname(jwksPath), { recursive: true });

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');

const pkcs8 = privateKey.export({ type: 'pkcs8', format: 'pem' });
fs.writeFileSync(pemPath, pkcs8, { mode: 0o600 });

const jwk = publicKey.export({ format: 'jwk' });
if (jwk.kty !== 'OKP' || jwk.crv !== 'Ed25519' || typeof jwk.x !== 'string') {
  throw new Error('Unexpected JWK shape from Ed25519 public key');
}

const kid = jwkThumbprintSha256({ crv: jwk.crv, kty: jwk.kty, x: jwk.x });

const directory = {
  keys: [
    {
      kty: 'OKP',
      crv: 'Ed25519',
      kid,
      x: jwk.x,
      use: 'sig',
      alg: 'EdDSA',
    },
  ],
};

fs.writeFileSync(jwksPath, `${JSON.stringify(directory, null, 2)}\n`, 'utf8');

// eslint-disable-next-line no-console
console.log(`Wrote private key: ${pemPath}`);
// eslint-disable-next-line no-console
console.log(`Wrote JWKS: ${jwksPath}`);
// eslint-disable-next-line no-console
console.log(`kid (JWK thumbprint): ${kid}`);
// eslint-disable-next-line no-console
console.log('\nNext: commit public/.well-known/http-message-signatures-directory; never commit secrets/.');
// eslint-disable-next-line no-console
console.log('Outbound bot signing (Signature-Agent / Signature-Input) is not wired yet — see public/.well-known/README.md.');
