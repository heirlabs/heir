import { beforeEach, describe, expect, test, vi } from 'vitest';
import { VaultService } from '../vault';

describe('VaultService auth token fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    VaultService.user = null;
    VaultService.sessionCheckPromise = null;
    VaultService.lastSessionCheck = 0;
    VaultService.tokenRefreshTimer = null;

    globalThis.fetch = vi.fn();
    localStorage.getItem.mockImplementation(() => null);
    localStorage.setItem.mockImplementation(() => {});
    localStorage.removeItem.mockImplementation(() => {});
    sessionStorage.getItem.mockImplementation(() => null);
    sessionStorage.setItem.mockImplementation(() => {});
    sessionStorage.removeItem.mockImplementation(() => {});
  });

  test('checkSession sends the stored bearer token to /api/auth/me', async () => {
    localStorage.getItem.mockImplementation((key) => (
      key === 'heir_access_token' ? 'access-token-123' : null
    ));

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: vi.fn().mockResolvedValue({
        user: { email: 'test@example.com', stableId: 'stable-1', profile: {}, wallets: [] }
      })
    });

    const user = await VaultService.checkSession();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3001/api/auth/me',
      expect.objectContaining({
        credentials: 'include',
        headers: { Authorization: 'Bearer access-token-123' }
      })
    );
    expect(user?.email).toBe('test@example.com');
  });

  test('refreshToken uses cookie-only POST when no refresh token is stored', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: vi.fn().mockResolvedValue({
        accessToken: 'cookie-access-token',
        user: { email: 'cookie@example.com', stableId: 'stable-3', profile: {}, wallets: [] }
      })
    });

    const result = await VaultService.refreshToken();

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [, init] = globalThis.fetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    expect(init.headers).toEqual({});
    expect(init.body).toBeUndefined();
    expect(result?.accessToken).toBe('cookie-access-token');
  });

  test('refreshToken falls back to the stored refresh token body and persists the new access token', async () => {
    sessionStorage.getItem.mockImplementation((key) => (
      key === 'heir_refresh_token' ? 'refresh-token-123' : null
    ));

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: vi.fn().mockResolvedValue({
        accessToken: 'new-access-token',
        user: { email: 'refresh@example.com', stableId: 'stable-2', profile: {}, wallets: [] }
      })
    });

    const result = await VaultService.refreshToken();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3001/api/auth/refresh',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ refreshToken: 'refresh-token-123' })
      })
    );
    expect(localStorage.setItem).toHaveBeenCalledWith('heir_jwt', 'new-access-token');
    expect(localStorage.setItem).toHaveBeenCalledWith('heir_access_token', 'new-access-token');
    expect(result?.accessToken).toBe('new-access-token');
  });
});
