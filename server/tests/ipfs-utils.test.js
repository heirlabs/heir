import { afterEach, describe, expect, jest, test } from '@jest/globals';
import {
  clearPinataAuthStatusCache,
  formatPinataError,
  getPinataAuthStatus,
  getPinataCredentials,
  getPinataSecretKey,
  isIPFSConfigured
} from '../utils/ipfs.js';

describe('IPFS utility env compatibility', () => {
  const originalApiKey = process.env.PINATA_API_KEY;
  const originalJwt = process.env.PINATA_JWT;
  const originalSecretApiKey = process.env.PINATA_SECRET_API_KEY;
  const originalApiSecret = process.env.PINATA_API_SECRET;

  afterEach(() => {
    clearPinataAuthStatusCache();

    if (originalApiKey === undefined) delete process.env.PINATA_API_KEY;
    else process.env.PINATA_API_KEY = originalApiKey;

    if (originalJwt === undefined) delete process.env.PINATA_JWT;
    else process.env.PINATA_JWT = originalJwt;

    if (originalSecretApiKey === undefined) delete process.env.PINATA_SECRET_API_KEY;
    else process.env.PINATA_SECRET_API_KEY = originalSecretApiKey;

    if (originalApiSecret === undefined) delete process.env.PINATA_API_SECRET;
    else process.env.PINATA_API_SECRET = originalApiSecret;
  });

  test('accepts PINATA_API_SECRET as the Pinata secret alias', () => {
    process.env.PINATA_API_KEY = 'pinata-api-key';
    delete process.env.PINATA_JWT;
    delete process.env.PINATA_SECRET_API_KEY;
    process.env.PINATA_API_SECRET = 'pinata-api-secret';

    expect(getPinataSecretKey()).toBe('pinata-api-secret');
    expect(getPinataCredentials()).toEqual({
      jwt: '',
      apiKey: 'pinata-api-key',
      secretKey: 'pinata-api-secret'
    });
    expect(isIPFSConfigured()).toBe(true);
  });

  test('prefers PINATA_SECRET_API_KEY when both names exist', () => {
    process.env.PINATA_API_KEY = 'pinata-api-key';
    delete process.env.PINATA_JWT;
    process.env.PINATA_SECRET_API_KEY = 'preferred-secret';
    process.env.PINATA_API_SECRET = 'legacy-secret';

    expect(getPinataSecretKey()).toBe('preferred-secret');
  });

  test('treats PINATA_JWT as a valid standalone configuration', () => {
    delete process.env.PINATA_API_KEY;
    delete process.env.PINATA_SECRET_API_KEY;
    delete process.env.PINATA_API_SECRET;
    process.env.PINATA_JWT = 'pinata-jwt-token';

    expect(getPinataCredentials()).toEqual({
      jwt: 'pinata-jwt-token',
      apiKey: '',
      secretKey: ''
    });
    expect(isIPFSConfigured()).toBe(true);
  });

  test('formats structured Pinata errors into actionable text', () => {
    expect(formatPinataError({
      reason: 'API_KEY_REVOKED',
      details: 'This API Key has been revoked'
    })).toBe('API_KEY_REVOKED: This API Key has been revoked');
  });

  test('reports cached Pinata auth status for configured healthy credentials', async () => {
    process.env.PINATA_JWT = 'pinata-jwt-token';

    const tester = jest.fn().mockResolvedValue({ authenticated: true });
    const first = await getPinataAuthStatus({ force: true, tester, timeoutMs: 100 });
    const second = await getPinataAuthStatus({ tester, timeoutMs: 100 });

    expect(first.status).toBe('healthy');
    expect(first.configured).toBe(true);
    expect(second.status).toBe('healthy');
    expect(tester).toHaveBeenCalledTimes(1);
  });

  test('reports unhealthy Pinata auth status when the provider rejects credentials', async () => {
    process.env.PINATA_JWT = 'pinata-jwt-token';

    const status = await getPinataAuthStatus({
      force: true,
      tester: async () => {
        throw { reason: 'API_KEY_REVOKED', details: 'This API Key has been revoked' };
      },
      timeoutMs: 100
    });

    expect(status).toEqual(
      expect.objectContaining({
        configured: true,
        status: 'unhealthy',
        error: 'API_KEY_REVOKED: This API Key has been revoked'
      })
    );
  });
});
