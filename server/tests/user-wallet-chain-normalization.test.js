import { describe, it, expect } from '@jest/globals';
import User from '../models/User.js';

describe('User wallet chain normalization', () => {
  it('normalizes legacy wallet.chain casing before enum validation', async () => {
    // `hydrate()` mimics loading from MongoDB, preserving legacy casing
    const user = User.hydrate({
      email: 'case-test@example.com',
      wallets: [
        {
          address: '0x1234567890123456789012345678901234567890',
          chain: 'Base',
          label: 'Main Wallet'
        }
      ]
    });

    // Ensure we're exercising the legacy-cased value that caused production failures
    expect(user.wallets[0].chain).toBe('Base');

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.wallets[0].chain).toBe('base');
  });
});

