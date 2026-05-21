/**
 * Midnight Compiler Tests
 * 
 * Tests for Midnight Compact compilation and deployment service.
 */

import { jest } from '@jest/globals';

// Mock environment
const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv };
});

afterEach(() => {
  process.env = originalEnv;
});

describe('Midnight Compiler Service', () => {
  
  describe('midnightHealth', () => {
    it('should return not ready when mnemonic is missing', async () => {
      delete process.env.MIDNIGHT_DEPLOYER_MNEMONIC;
      
      const { midnightHealth } = await import('../compilers/midnight.js');
      const health = await midnightHealth();
      
      expect(health.ready).toBe(false);
      expect(health.hasDeployerKey).toBe(false);
    });

    it('should return network URL', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words here for testing';
      
      const { midnightHealth } = await import('../compilers/midnight.js');
      const health = await midnightHealth();
      
      expect(health.network).toBe('https://testnet-02.midnight.network');
    });

    it('should use custom network URL from environment', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words here for testing';
      process.env.MIDNIGHT_NETWORK_URL = 'https://custom.midnight.network';
      
      const { midnightHealth } = await import('../compilers/midnight.js');
      const health = await midnightHealth();
      
      expect(health.network).toBe('https://custom.midnight.network');
    });
  });

  describe('validateCompactSyntax', () => {
    it('should validate valid Compact code', async () => {
      const { validateCompactSyntax } = await import('../compilers/midnight.js');
      
      const validCode = `
        export contract TestContract {
          private data: Map<Bytes<32>, Bytes>;
          public count: Field;
          
          constructor(admin: Address) {
            this.count = 0;
          }
          
          transition addData(key: Bytes<32>, value: Bytes): void {
            this.data.set(key, value);
            this.count += 1;
          }
          
          circuit proveDataExists(key: Bytes<32>): Boolean {
            return this.data.has(key);
          }
        }
      `;
      
      const result = validateCompactSyntax(validCode);
      
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.features.hasPrivateState).toBe(true);
      expect(result.features.hasPublicState).toBe(true);
      expect(result.features.hasCircuits).toBe(true);
      expect(result.features.hasTransitions).toBe(true);
    });

    it('should detect missing contract declaration', async () => {
      const { validateCompactSyntax } = await import('../compilers/midnight.js');
      
      const invalidCode = `
        private data: Map<Bytes<32>, Bytes>;
        
        transition addData(key: Bytes<32>, value: Bytes): void {
          this.data.set(key, value);
        }
      `;
      
      const result = validateCompactSyntax(invalidCode);
      
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing "export contract" declaration');
    });

    it('should warn about missing constructor', async () => {
      const { validateCompactSyntax } = await import('../compilers/midnight.js');
      
      const codeWithoutConstructor = `
        export contract TestContract {
          private data: Map<Bytes<32>, Bytes>;
          
          transition addData(key: Bytes<32>, value: Bytes): void {
            this.data.set(key, value);
          }
        }
      `;
      
      const result = validateCompactSyntax(codeWithoutConstructor);
      
      expect(result.valid).toBe(true);
      expect(result.warnings).toContain('No constructor found - contract may not be deployable');
    });

    it('should detect unbalanced brackets', async () => {
      const { validateCompactSyntax } = await import('../compilers/midnight.js');
      
      const unbalancedCode = `
        export contract TestContract {
          constructor() {
            this.count = 0;
          // Missing closing bracket
        }
      `;
      
      const result = validateCompactSyntax(unbalancedCode);
      
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Unbalanced brackets'))).toBe(true);
    });
  });

  describe('compileCompact', () => {
    it('should return mock result when compiler not available', async () => {
      const { compileCompact } = await import('../compilers/midnight.js');
      
      const code = `
        export contract TestContract {
          constructor() {}
        }
      `;
      
      const result = await compileCompact({
        code,
        network: 'testnet',
        requestId: 'test-123'
      });
      
      expect(result.success).toBe(true);
      expect(result.mock).toBe(true);
      expect(result.sourceHash).toBeDefined();
      expect(result.message).toContain('compiler not available');
    });

    it('should include source hash in result', async () => {
      const { compileCompact } = await import('../compilers/midnight.js');
      
      const code = `export contract Test { constructor() {} }`;
      
      const result = await compileCompact({
        code,
        network: 'testnet',
        requestId: 'test-456'
      });
      
      expect(result.sourceHash).toBeDefined();
      expect(result.sourceHash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('deployCompact', () => {
    it('should throw when mnemonic not configured', async () => {
      delete process.env.MIDNIGHT_DEPLOYER_MNEMONIC;
      
      const { deployCompact } = await import('../compilers/midnight.js');
      
      await expect(deployCompact({
        compiledCode: 'compiled code',
        network: 'testnet'
      })).rejects.toThrow('MIDNIGHT_DEPLOYER_MNEMONIC not configured');
    });

    it('should return mock deployment result', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words for deployment testing';
      
      const { deployCompact } = await import('../compilers/midnight.js');
      
      const result = await deployCompact({
        compiledCode: 'compiled code',
        network: 'testnet',
        constructorArgs: { admin: '0x123' }
      });
      
      expect(result.success).toBe(true);
      expect(result.mock).toBe(true);
      expect(result.contractAddress).toBeDefined();
      expect(result.contractAddress).toMatch(/^0x[a-f0-9]{64}$/);
      expect(result.transactionHash).toBeDefined();
    });

    it('should use correct network URL', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words for deployment testing';
      process.env.MIDNIGHT_NETWORK_URL = 'https://custom-testnet.midnight.network';
      
      const { deployCompact } = await import('../compilers/midnight.js');
      
      const result = await deployCompact({
        compiledCode: 'compiled code',
        network: 'testnet'
      });
      
      expect(result.networkUrl).toBe('https://custom-testnet.midnight.network');
    });
  });

  describe('compileAndDeployMidnight', () => {
    it('should validate code before compilation', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words';
      
      const { compileAndDeployMidnight } = await import('../compilers/midnight.js');
      
      await expect(compileAndDeployMidnight({
        network: 'testnet',
        code: null,
        requestId: 'test-789'
      })).rejects.toThrow('Contract code is required');
    });

    it('should return mock compilation result', async () => {
      process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words';
      
      const { compileAndDeployMidnight } = await import('../compilers/midnight.js');
      
      const code = `
        export contract InheritanceVault {
          private vaults: Map<Bytes<32>, Bytes>;
          
          constructor(bouncer: Address) {
            // Initialize
          }
        }
      `;
      
      const result = await compileAndDeployMidnight({
        network: 'testnet',
        code,
        requestId: 'test-full'
      });
      
      expect(result.success).toBe(true);
      expect(result.phase).toBe('compilation');
      expect(result.requestId).toBe('test-full');
    });
  });
});

describe('Compiler Index Integration', () => {
  it('should include midnight in health check', async () => {
    const { health } = await import('../compilers/index.js');
    
    const result = await health();
    
    expect(result.chains).toHaveProperty('midnight');
    expect(result.tools).toHaveProperty('midnight');
  });

  it('should handle midnight chain in compile function', async () => {
    process.env.MIDNIGHT_DEPLOYER_MNEMONIC = 'test mnemonic words';
    
    const { compile } = await import('../compilers/index.js');
    
    const code = `
      export contract Test {
        constructor() {}
      }
    `;
    
    const result = await compile({
      chain: 'midnight',
      network: 'testnet',
      code,
      requestId: 'integration-test'
    });
    
    expect(result.success).toBe(true);
  });

  it('should export validateCompactSyntax', async () => {
    const { validateCompactSyntax } = await import('../compilers/index.js');
    
    expect(validateCompactSyntax).toBeDefined();
    expect(typeof validateCompactSyntax).toBe('function');
  });
});

