#!/usr/bin/env node

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
  loadSnapshots, 
  checkEligibility, 
  isValidSolanaAddress, 
  calculatePoints,
  generateSigningMessage,
  validateNonce,
  consumeNonce,
  verifySignature,
  CONFIG,
  IPFS_CONFIG
} from '../server/services/defaiMigrationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DefaiMigrationTests {
  constructor() {
    this.testResults = [];
    this.totalTests = 0;
    this.passedTests = 0;
    this.failedTests = 0;
  }

  async runTest(testName, testFn) {
    this.totalTests++;
    try {
      await testFn();
      this.passedTests++;
      this.testResults.push({ name: testName, status: 'PASS', error: null });
      console.log(`✅ ${testName}`);
    } catch (error) {
      this.failedTests++;
      this.testResults.push({ name: testName, status: 'FAIL', error: error.message });
      console.error(`❌ ${testName}: ${error.message}`);
    }
  }

  async setUp() {
    console.log('🔧 Setting up test environment...\n');
    // Ensure snapshots are loaded
    loadSnapshots();
  }

  // Test 1: Configuration and IPFS Setup
  async testConfiguration() {
    await this.runTest('Config values are correct', () => {
      assert(CONFIG.MAX_WALLETS_PER_USER === 5, 'Max wallets should be 5');
      assert(CONFIG.POINTS_MULTIPLIER === 1, 'Points multiplier should be 1');
      assert(CONFIG.NONCE_EXPIRY_MS === 10 * 60 * 1000, 'Nonce expiry should be 10 minutes');
      assert(CONFIG.MIN_SOLANA_ADDRESS_LENGTH === 32, 'Min address length should be 32');
      assert(CONFIG.MAX_SOLANA_ADDRESS_LENGTH === 44, 'Max address length should be 44');
    });

    await this.runTest('IPFS config is present', () => {
      assert(IPFS_CONFIG.may20SnapshotHash, 'May 20 IPFS hash should exist');
      assert(IPFS_CONFIG.march31SnapshotHash, 'March 31 IPFS hash should exist');
      assert(IPFS_CONFIG.metadataHash, 'Metadata IPFS hash should exist');
      assert(IPFS_CONFIG.gatewayUrl.includes('ipfs'), 'Gateway URL should contain ipfs');
    });
  }

  // Test 2: Solana Address Validation - Happy Path
  async testSolanaAddressValidation() {
    await this.runTest('Valid Solana addresses are accepted', () => {
      const validAddresses = [
        'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz',
        'GypeM9BqKeKGJGTnPxTf1PdVa3UC2LkiYnvvW8CJSNj2',
        '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1'
      ];
      
      for (const addr of validAddresses) {
        assert(isValidSolanaAddress(addr) === true, `${addr} should be valid`);
      }
    });

    // Test 3: Address Validation Edge Cases
    await this.runTest('Invalid Solana addresses are rejected', () => {
      const invalidAddresses = [
        null,
        undefined,
        '',
        'too-short',
        'ThisIsWayTooLongToBeAValidSolanaAddressAndShouldBeRejected123456789',
        '0xEthereumAddressNotSolana123456789',
        'InvalidBase58Characters!@#$%',
        '   ',
        123456,
        {},
        []
      ];
      
      for (const addr of invalidAddresses) {
        assert(isValidSolanaAddress(addr) === false, `${addr} should be invalid`);
      }
    });
  }

  // Test 4: Eligibility Checking - Happy Path  
  async testEligibilityChecking() {
    await this.runTest('Eligible wallets return correct data', () => {
      const result = checkEligibility('DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz');
      
      assert(result.eligible === true, 'Should be eligible');
      assert(result.march31Data !== null, 'Should have March 31 data');
      assert(result.may20Data !== null, 'Should have May 20 data');
      assert(result.potentialPoints > 0, 'Should have points');
      assert(typeof result.march31Data.quantity === 'number', 'March 31 quantity should be number');
      assert(typeof result.may20Data.quantity === 'number', 'May 20 quantity should be number');
    });

    await this.runTest('Ineligible wallets return correct response', () => {
      const result = checkEligibility('NotARealWalletAddress123456789012345678901234567890');
      
      assert(result.eligible === false, 'Should not be eligible');
      assert(result.march31Data === null, 'Should have no March 31 data');
      assert(result.may20Data === null, 'Should have no May 20 data');
      assert(result.potentialPoints === 0, 'Should have zero points');
    });
  }

  // Test 5: Edge Cases and Boundary Conditions
  async testEdgeCases() {
    await this.runTest('Empty/whitespace addresses handled', () => {
      const edgeCaseAddresses = [
        '   DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz   ', // Should trim and work
        '\t\nDeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz\t\n', // Should trim and work
        '   ', // Only whitespace
        '\t\n', // Only tabs/newlines
      ];
      
      // First two should work after trimming
      assert(checkEligibility(edgeCaseAddresses[0]).eligible === true, 'Trimmed address should work');
      assert(checkEligibility(edgeCaseAddresses[1]).eligible === true, 'Trimmed address should work');
      
      // Last two should fail
      assert(checkEligibility(edgeCaseAddresses[2]).eligible === false, 'Whitespace-only should fail');
      assert(checkEligibility(edgeCaseAddresses[3]).eligible === false, 'Tab/newline-only should fail');
    });

    await this.runTest('Case sensitivity is preserved', () => {
      const originalAddress = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
      const lowercaseAddress = originalAddress.toLowerCase();
      const uppercaseAddress = originalAddress.toUpperCase();
      
      const originalResult = checkEligibility(originalAddress);
      const lowercaseResult = checkEligibility(lowercaseAddress);
      const uppercaseResult = checkEligibility(uppercaseAddress);
      
      assert(originalResult.eligible === true, 'Original case should work');
      assert(lowercaseResult.eligible === false, 'Lowercase should fail (case sensitive)');
      assert(uppercaseResult.eligible === false, 'Uppercase should fail (case sensitive)');
    });
  }

  // Test 6: Points Calculation Logic
  async testPointsCalculation() {
    await this.runTest('Points calculation is correct', () => {
      // Test with both datasets
      const march31Data = { quantity: 1000.5 };
      const may20Data = { quantity: 2000.7 };
      const points = calculatePoints(march31Data, may20Data);
      
      assert(points === 3001, 'Should be floor(1000.5 + 2000.7) * 1 = 3001');
      
      // Test with only March 31 data
      const pointsMarch31Only = calculatePoints(march31Data, null);
      assert(pointsMarch31Only === 1000, 'Should be floor(1000.5) = 1000');
      
      // Test with only May 20 data
      const pointsMay20Only = calculatePoints(null, may20Data);
      assert(pointsMay20Only === 2000, 'Should be floor(2000.7) = 2000');
      
      // Test with no data
      const pointsNone = calculatePoints(null, null);
      assert(pointsNone === 0, 'Should be 0 with no data');
    });

    await this.runTest('Points calculation handles edge cases', () => {
      // Test zero quantities
      assert(calculatePoints({ quantity: 0 }, { quantity: 0 }) === 0, 'Zero quantities should give zero points');
      
      // Test very large numbers
      const largeNum = 999999999.99;
      const largePoints = calculatePoints({ quantity: largeNum }, { quantity: largeNum });
      assert(largePoints === Math.floor(largeNum * 2), 'Should handle large numbers correctly');
      
      // Test negative numbers (edge case)
      assert(calculatePoints({ quantity: -100 }, null) === -100, 'Should handle negative numbers');
    });
  }

  // Test 7: Nonce Generation and Validation
  async testNonceSystem() {
    await this.runTest('Nonce generation creates unique values', async () => {
      const userId = 'test-user-123';
      const walletAddress = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
      
      const nonce1 = generateSigningMessage(walletAddress, userId);
      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 1));
      const nonce2 = generateSigningMessage(walletAddress, userId);
      
      assert(nonce1.nonce !== nonce2.nonce, 'Nonces should be unique');
      // Timestamps might be the same if generated too quickly, that's ok
      assert(nonce1.message !== nonce2.message, 'Messages should be different (contain different nonces)');
      
      // Check message format
      assert(nonce1.message.includes(walletAddress), 'Message should contain wallet address');
      assert(nonce1.message.includes(userId), 'Message should contain user ID');
      assert(nonce1.message.includes(nonce1.nonce), 'Message should contain nonce');
      assert(nonce1.message.includes(nonce1.timestamp.toString()), 'Message should contain timestamp');
    });

    await this.runTest('Nonce validation works correctly', () => {
      const userId = 'test-user-456';
      const walletAddress = 'GypeM9BqKeKGJGTnPxTf1PdVa3UC2LkiYnvvW8CJSNj2';
      
      const { message, nonce, timestamp } = generateSigningMessage(walletAddress, userId);
      
      // Valid nonce should pass
      const validResult = validateNonce(userId, walletAddress, message, timestamp);
      assert(validResult.valid === true, 'Valid nonce should pass validation');
      
      // Wrong message should fail
      const wrongMessageResult = validateNonce(userId, walletAddress, 'wrong message', timestamp);
      assert(wrongMessageResult.valid === false, 'Wrong message should fail validation');
      assert(wrongMessageResult.error.includes('tampered'), 'Should indicate tampering');
      
      // Wrong timestamp should fail
      const wrongTimestampResult = validateNonce(userId, walletAddress, message, timestamp + 1000);
      assert(wrongTimestampResult.valid === false, 'Wrong timestamp should fail validation');
      assert(wrongTimestampResult.error.includes('timestamp'), 'Should indicate timestamp issue');
      
      // Wrong user should fail
      const wrongUserResult = validateNonce('wrong-user', walletAddress, message, timestamp);
      assert(wrongUserResult.valid === false, 'Wrong user should fail validation');
      assert(wrongUserResult.error.includes('Invalid or expired'), 'Should indicate invalid nonce');
    });

    await this.runTest('Nonce consumption prevents reuse', () => {
      const userId = 'test-user-789';
      const walletAddress = '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1';
      
      const { message, nonce, timestamp } = generateSigningMessage(walletAddress, userId);
      
      // First validation should work
      const firstResult = validateNonce(userId, walletAddress, message, timestamp);
      assert(firstResult.valid === true, 'First validation should pass');
      
      // Consume the nonce
      consumeNonce(userId, walletAddress);
      
      // Second validation should fail
      const secondResult = validateNonce(userId, walletAddress, message, timestamp);
      assert(secondResult.valid === false, 'Second validation should fail after consumption');
      assert(secondResult.error.includes('Invalid or expired'), 'Should indicate expired nonce');
    });
  }

  // Test 8: Error Handling and Resilience
  async testErrorHandling() {
    await this.runTest('Service handles missing data gracefully', () => {
      // This should not throw, even if data files are missing
      const result = checkEligibility('NonExistentWallet123456789012345678901234');
      assert(result.eligible === false, 'Non-existent wallet should return false');
      assert(result.potentialPoints === 0, 'Should return zero points');
    });

    await this.runTest('Verify signature handles invalid inputs', () => {
      // These should not crash the service
      assert(verifySignature('message', 'invalid-signature', 'invalid-key') === false, 'Invalid signature should return false');
      assert(verifySignature('', '', '') === false, 'Empty inputs should return false');
      assert(verifySignature(null, null, null) === false, 'Null inputs should return false');
    });
  }

  // Test 9: Performance and Load Testing
  async testPerformance() {
    await this.runTest('Eligibility checks are fast', async () => {
      const testWallet = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
      const iterations = 1000;
      
      const start = Date.now();
      for (let i = 0; i < iterations; i++) {
        checkEligibility(testWallet);
      }
      const end = Date.now();
      
      const avgTime = (end - start) / iterations;
      assert(avgTime < 1, `Average time should be < 1ms, got ${avgTime.toFixed(3)}ms`);
    });

    await this.runTest('Concurrent eligibility checks work', async () => {
      const testWallets = [
        'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz',
        'GypeM9BqKeKGJGTnPxTf1PdVa3UC2LkiYnvvW8CJSNj2',
        '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1',
        'NotExistentWallet123456789012345678901234567890'
      ];
      
      const promises = testWallets.map(wallet => 
        Promise.resolve(checkEligibility(wallet))
      );
      
      const results = await Promise.all(promises);
      
      assert(results.length === 4, 'Should get 4 results');
      assert(results[0].eligible === true, 'First wallet should be eligible');
      assert(results[1].eligible === true, 'Second wallet should be eligible');
      assert(results[2].eligible === true, 'Third wallet should be eligible');
      assert(results[3].eligible === false, 'Fourth wallet should not be eligible');
    });
  }

  // Test 10: Integration Tests with Real Data
  async testRealDataIntegration() {
    await this.runTest('Real snapshot data is loaded correctly', () => {
      const march31Path = path.join(__dirname, '../server/data/defai/march31-holders.json');
      const may20Path = path.join(__dirname, '../server/data/defai/may20-holders.json');
      
      assert(fs.existsSync(march31Path), 'March 31 data file should exist');
      assert(fs.existsSync(may20Path), 'May 20 data file should exist');
      
      const march31Data = JSON.parse(fs.readFileSync(march31Path, 'utf-8'));
      const may20Data = JSON.parse(fs.readFileSync(may20Path, 'utf-8'));
      
      assert(Array.isArray(march31Data), 'March 31 data should be array');
      assert(Array.isArray(may20Data), 'May 20 data should be array');
      assert(march31Data.length > 0, 'March 31 data should not be empty');
      assert(may20Data.length > 0, 'May 20 data should not be empty');
    });

    await this.runTest('Known wallets have expected data', () => {
      // Test the specific user from the original issue
      const targetWallet = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
      const result = checkEligibility(targetWallet);
      
      assert(result.eligible === true, 'Target wallet should be eligible');
      assert(result.march31Data.quantity > 0, 'Should have March 31 tokens');
      assert(result.may20Data.quantity > 0, 'Should have May 20 tokens');
      assert(result.potentialPoints > 2000000, 'Should have significant points (> 2M)');
      
      // Verify exact calculation
      const expectedPoints = Math.floor(result.march31Data.quantity + result.may20Data.quantity);
      assert(result.potentialPoints === expectedPoints, 'Points should match manual calculation');
    });
  }

  // Test 11: Data Integrity and Security
  async testDataIntegrity() {
    await this.runTest('Snapshot data has required fields', () => {
      const result = checkEligibility('DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz');
      
      if (result.march31Data) {
        assert(typeof result.march31Data.quantity === 'number', 'March 31 quantity should be number');
        assert(result.march31Data.quantity >= 0, 'March 31 quantity should be non-negative');
        assert(typeof result.march31Data.tokenAccount === 'string', 'Token account should be string');
      }
      
      if (result.may20Data) {
        assert(typeof result.may20Data.quantity === 'number', 'May 20 quantity should be number');
        assert(result.may20Data.quantity >= 0, 'May 20 quantity should be non-negative');
        assert(typeof result.may20Data.tokenAccount === 'string', 'Token account should be string');
      }
    });

    await this.runTest('Data loading handles duplicates correctly', () => {
      const march31Path = path.join(__dirname, '../server/data/defai/march31-holders.json');
      const may20Path = path.join(__dirname, '../server/data/defai/may20-holders.json');
      
      const march31Data = JSON.parse(fs.readFileSync(march31Path, 'utf-8'));
      const may20Data = JSON.parse(fs.readFileSync(may20Path, 'utf-8'));
      
      // Count duplicates (this is expected in raw data)
      const march31Addresses = march31Data.map(h => h.account);
      const march31Unique = new Set(march31Addresses);
      const march31Duplicates = march31Addresses.length - march31Unique.size;
      
      const may20Addresses = may20Data.map(h => h.account);
      const may20Unique = new Set(may20Addresses);
      const may20Duplicates = may20Addresses.length - may20Unique.size;
      
      // Document that duplicates exist (this is actually OK - the service handles it)
      console.log(`      March 31: ${march31Duplicates} duplicates out of ${march31Addresses.length} entries`);
      console.log(`      May 20: ${may20Duplicates} duplicates out of ${may20Addresses.length} entries`);
      
      // The important thing is that the service still works correctly despite duplicates
      // Test a known duplicate address
      const duplicateAddress = 'ABHVsoEg22fo69mxu12VAEseVdpfRR9uW9jyVoZ9v1di';
      const result = checkEligibility(duplicateAddress);
      assert(result.eligible === true, 'Service should handle duplicate addresses correctly');
    });
  }

  async runAllTests() {
    console.log('🧪 Starting DEFAI Migration Service Tests\n');
    
    await this.setUp();
    
    // Run all test suites
    await this.testConfiguration();
    await this.testSolanaAddressValidation();
    await this.testEligibilityChecking();
    await this.testEdgeCases();
    await this.testPointsCalculation();
    await this.testNonceSystem();
    await this.testErrorHandling();
    await this.testPerformance();
    await this.testRealDataIntegration();
    await this.testDataIntegrity();
    
    // Print summary
    console.log('\n📊 Test Summary');
    console.log('================');
    console.log(`Total Tests: ${this.totalTests}`);
    console.log(`Passed: ${this.passedTests}`);
    console.log(`Failed: ${this.failedTests}`);
    console.log(`Success Rate: ${((this.passedTests / this.totalTests) * 100).toFixed(1)}%`);
    
    if (this.failedTests > 0) {
      console.log('\n❌ Failed Tests:');
      this.testResults
        .filter(r => r.status === 'FAIL')
        .forEach(r => console.log(`  • ${r.name}: ${r.error}`));
    } else {
      console.log('\n🎉 All tests passed!');
    }
    
    return this.failedTests === 0;
  }
}

// Run tests if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tests = new DefaiMigrationTests();
  tests.runAllTests().then(success => {
    process.exit(success ? 0 : 1);
  });
}

export default DefaiMigrationTests;