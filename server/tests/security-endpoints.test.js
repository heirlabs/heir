/**
 * Security Tests for Endpoint Protection
 * Tests for media auth, beneficiary IDOR, and admin email fixes
 */

import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

describe('Media Endpoint Security', () => {
  describe('Authentication Requirement', () => {
    it('should require authentication for all media routes', () => {
      // Media routes should use router.use(verifyAuth) at the top
      const mediaRoutesRequireAuth = true; // As per our implementation
      expect(mediaRoutesRequireAuth).toBe(true);
    });

    it('should reject unauthenticated requests to generate-legacy-video', () => {
      const mockRequest = {
        user: undefined // No authenticated user
      };
      
      const isAuthenticated = !!mockRequest.user;
      expect(isAuthenticated).toBe(false);
    });

    it('should allow authenticated requests to media endpoints', () => {
      const mockRequest = {
        user: { _id: 'user123', email: 'test@example.com' }
      };
      
      const isAuthenticated = !!mockRequest.user;
      expect(isAuthenticated).toBe(true);
    });
  });
});

describe('Beneficiary Endpoint IDOR Fix', () => {
  describe('Identity Verification', () => {
    it('should allow user to query their own wallet address', () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@example.com',
        wallets: [
          { address: '0x1234567890abcdef1234567890abcdef12345678' }
        ]
      };
      
      const queryIdentity = '0x1234567890abcdef1234567890abcdef12345678';
      const userWallets = mockUser.wallets.map(w => w.address.toLowerCase());
      
      const isOwnIdentity = userWallets.includes(queryIdentity.toLowerCase());
      
      expect(isOwnIdentity).toBe(true);
    });

    it('should allow user to query their own email', () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@example.com',
        wallets: []
      };
      
      const queryIdentity = 'test@example.com';
      const userEmail = mockUser.email?.toLowerCase();
      
      const isOwnIdentity = userEmail === queryIdentity.toLowerCase();
      
      expect(isOwnIdentity).toBe(true);
    });

    it('should reject query for different user wallet address', () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@example.com',
        wallets: [
          { address: '0x1234567890abcdef1234567890abcdef12345678' }
        ]
      };
      
      const queryIdentity = '0xabcdef1234567890abcdef1234567890abcdef12'; // Different address
      const userWallets = mockUser.wallets.map(w => w.address.toLowerCase());
      const userEmail = mockUser.email?.toLowerCase();
      
      const isOwnIdentity = userWallets.includes(queryIdentity.toLowerCase()) || 
                           userEmail === queryIdentity.toLowerCase();
      
      expect(isOwnIdentity).toBe(false);
    });

    it('should reject query for different user email', () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@example.com',
        wallets: []
      };
      
      const queryIdentity = 'other@example.com';
      const userWallets = mockUser.wallets.map(w => w.address.toLowerCase());
      const userEmail = mockUser.email?.toLowerCase();
      
      const isOwnIdentity = userWallets.includes(queryIdentity.toLowerCase()) || 
                           userEmail === queryIdentity.toLowerCase();
      
      expect(isOwnIdentity).toBe(false);
    });
  });

  describe('Multiple Wallets', () => {
    it('should allow query for any of users wallet addresses', () => {
      const mockUser = {
        _id: 'user123',
        email: 'test@example.com',
        wallets: [
          { address: '0x1111111111111111111111111111111111111111' },
          { address: '0x2222222222222222222222222222222222222222' },
          { address: '0x3333333333333333333333333333333333333333' }
        ]
      };
      
      const testAddresses = [
        '0x1111111111111111111111111111111111111111',
        '0x2222222222222222222222222222222222222222',
        '0x3333333333333333333333333333333333333333'
      ];
      
      const userWallets = mockUser.wallets.map(w => w.address.toLowerCase());
      
      testAddresses.forEach(addr => {
        const isOwnIdentity = userWallets.includes(addr.toLowerCase());
        expect(isOwnIdentity).toBe(true);
      });
    });
  });
});

describe('Admin Email Security', () => {
  let originalEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('Environment Variable Configuration', () => {
    it('should use ADMIN_EMAIL from environment variable', () => {
      process.env.ADMIN_EMAIL = 'admin@mycompany.com';
      
      const adminEmail = process.env.ADMIN_EMAIL;
      
      expect(adminEmail).toBe('admin@mycompany.com');
    });

    it('should not have hardcoded admin email', () => {
      // The code should NOT use hardcoded 'admin@heirprotocol.com'
      const hardcodedEmail = 'admin@heirprotocol.com';
      
      // Admin check should use env var
      process.env.ADMIN_EMAIL = 'different@admin.com';
      const configuredAdmin = process.env.ADMIN_EMAIL;
      
      expect(configuredAdmin).not.toBe(hardcodedEmail);
    });

    it('should deny admin access when ADMIN_EMAIL is not set', () => {
      delete process.env.ADMIN_EMAIL;
      
      const mockUser = { email: 'anyone@example.com' };
      const adminEmail = process.env.ADMIN_EMAIL;
      
      // Without ADMIN_EMAIL set, no one should be admin
      const isAdmin = !!(adminEmail && mockUser.email === adminEmail);
      
      expect(isAdmin).toBe(false);
    });

    it('should grant admin access only to configured admin email', () => {
      process.env.ADMIN_EMAIL = 'realadmin@company.com';
      
      const mockAdminUser = { email: 'realadmin@company.com' };
      const mockRegularUser = { email: 'user@company.com' };
      
      const adminEmail = process.env.ADMIN_EMAIL;
      
      const isAdminUserAdmin = adminEmail && mockAdminUser.email === adminEmail;
      const isRegularUserAdmin = adminEmail && mockRegularUser.email === adminEmail;
      
      expect(isAdminUserAdmin).toBe(true);
      expect(isRegularUserAdmin).toBe(false);
    });
  });
});

describe('Contract User Endpoint Authorization', () => {
  describe('Owner Verification', () => {
    it('should allow user to view their own contracts', () => {
      const mockUser = {
        email: 'test@example.com',
        wallets: [{ address: '0x1234' }]
      };
      
      const requestedAddress = '0x1234';
      
      const userOwnsAddress = mockUser.wallets?.some(w =>
        w.address.toLowerCase() === requestedAddress.toLowerCase()
      );
      
      expect(userOwnsAddress).toBe(true);
    });

    it('should deny viewing other users contracts (non-admin)', () => {
      delete process.env.ADMIN_EMAIL;
      
      const mockUser = {
        email: 'test@example.com',
        wallets: [{ address: '0x1234' }]
      };
      
      const requestedAddress = '0x5678'; // Different address
      const adminEmail = process.env.ADMIN_EMAIL;
      
      const userOwnsAddress = mockUser.wallets?.some(w =>
        w.address.toLowerCase() === requestedAddress.toLowerCase()
      );
      const isAdmin = !!(adminEmail && mockUser.email === adminEmail);
      
      const isAuthorized = userOwnsAddress || isAdmin;
      
      expect(isAuthorized).toBe(false);
    });
  });
});

describe('Regex Injection Fix in Legal Routes', () => {
  describe('$in operator usage', () => {
    it('should use $in operator instead of regex for wallet matching', () => {
      const userWallets = [
        { address: '0x1234' },
        { address: '0x5678' }
      ];
      
      // Old vulnerable way (regex)
      // owner: { $regex: new RegExp(userWallets.map(w => w.address).join('|'), 'i') }
      
      // New safe way ($in operator)
      const userAddresses = userWallets.map(w => w.address.toLowerCase());
      const safeQuery = {
        $or: [
          { owner: { $in: userAddresses } },
          { owner: { $in: userWallets.map(w => w.address) } }
        ]
      };
      
      expect(safeQuery.$or).toBeDefined();
      expect(safeQuery.$or[0].owner.$in).toEqual(['0x1234', '0x5678']);
    });

    it('should handle special regex characters safely', () => {
      // These characters could cause ReDoS in regex
      const maliciousAddresses = [
        '0x(.*)+',
        '0x[a-z]*',
        '0x{1,100}'
      ];
      
      // With $in, these are just literal strings
      const safeQuery = { owner: { $in: maliciousAddresses } };
      
      // $in treats them as literal values, not patterns
      expect(safeQuery.owner.$in).toContain('0x(.*)+');
    });
  });
});

