#!/usr/bin/env node

import assert from 'assert';
import fetch from 'node-fetch';

/**
 * Integration tests for DEFAI Migration API endpoints
 * Tests the actual HTTP API responses
 */

const API_BASE = 'http://localhost:3001';

class DefaiApiIntegrationTests {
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

  async checkServerRunning() {
    try {
      const response = await fetch(`${API_BASE}/health`);
      return response.status === 200;
    } catch {
      return false;
    }
  }

  async testEligibilityEndpoint() {
    await this.runTest('Eligibility check API returns correct structure', async () => {
      const response = await fetch(`${API_BASE}/api/defai-migration/check/DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz`);
      const data = await response.json();
      
      assert(response.status === 200, 'Should return 200 status');
      assert(data.eligible === true, 'Should be eligible');
      assert(typeof data.potentialPoints === 'number', 'Should have numeric points');
      assert(data.potentialPoints > 0, 'Should have positive points');
      assert(data.march31Data !== null, 'Should have March 31 data');
      assert(data.may20Data !== null, 'Should have May 20 data');
      assert(data.alreadyClaimed === false, 'Should not be already claimed');
      assert(typeof data.message === 'string', 'Should have message');
    });

    await this.runTest('Invalid wallet address returns proper error', async () => {
      const response = await fetch(`${API_BASE}/api/defai-migration/check/invalid-wallet`);
      const data = await response.json();
      
      assert(response.status === 400, 'Should return 400 status for invalid address');
      assert(data.eligible === false, 'Should not be eligible');
      assert(data.error.includes('Invalid'), 'Should contain error message');
    });

    await this.runTest('Non-eligible wallet returns correct response', async () => {
      const response = await fetch(`${API_BASE}/api/defai-migration/check/NotARealWalletAddress123456789012345678901234567890`);
      const data = await response.json();
      
      assert(response.status === 400, 'Should return 400 status for invalid address format');
      assert(data.eligible === false, 'Should not be eligible');
      assert(data.error.includes('Invalid'), 'Should have error message');
    });
  }

  async testLeaderboardEndpoint() {
    await this.runTest('Leaderboard API returns correct structure', async () => {
      const response = await fetch(`${API_BASE}/api/defai-migration/leaderboard`);
      const data = await response.json();
      
      assert(response.status === 200, 'Should return 200 status');
      assert(data.success === true, 'Should have success flag');
      assert(Array.isArray(data.leaderboard), 'Should have leaderboard array');
      // Leaderboard might be empty if no users have linked wallets yet
    });
  }

  async testRateLimiting() {
    await this.runTest('API handles rapid requests without errors', async () => {
      const requests = [];
      for (let i = 0; i < 10; i++) {
        requests.push(fetch(`${API_BASE}/api/defai-migration/check/DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz`));
      }
      
      const responses = await Promise.all(requests);
      
      // All should succeed
      for (const response of responses) {
        assert(response.status === 200, 'All rapid requests should succeed');
      }
    });
  }

  async testErrorHandling() {
    await this.runTest('API handles malformed requests gracefully', async () => {
      // Test various malformed requests
      const tests = [
        { url: `${API_BASE}/api/defai-migration/check/`, expectedStatus: 404 },
        { url: `${API_BASE}/api/defai-migration/check/%20`, expectedStatus: 400 },
        { url: `${API_BASE}/api/defai-migration/nonexistent`, expectedStatus: 404 },
      ];
      
      for (const test of tests) {
        const response = await fetch(test.url);
        assert(response.status === test.expectedStatus, `${test.url} should return ${test.expectedStatus}`);
      }
    });
  }

  async testCorsHeaders() {
    await this.runTest('API includes proper CORS headers', async () => {
      const response = await fetch(`${API_BASE}/api/defai-migration/leaderboard`);
      
      // Should have CORS headers for browser compatibility
      const corsHeaders = [
        'access-control-allow-origin',
        'access-control-allow-methods',
        'access-control-allow-headers'
      ];
      
      // Note: Some headers might be lowercase in response
      const responseHeaders = Object.keys(response.headers.raw()).map(h => h.toLowerCase());
      
      // At least origin should be present for CORS to work
      const hasOriginHeader = responseHeaders.includes('access-control-allow-origin');
      assert(hasOriginHeader, 'Should have CORS origin header');
    });
  }

  async testResponseTimes() {
    await this.runTest('API responses are fast', async () => {
      const start = Date.now();
      const response = await fetch(`${API_BASE}/api/defai-migration/check/DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz`);
      const end = Date.now();
      
      assert(response.status === 200, 'Request should succeed');
      const responseTime = end - start;
      assert(responseTime < 1000, `Response should be under 1s, got ${responseTime}ms`);
    });
  }

  async runAllTests() {
    console.log('🌐 Starting DEFAI Migration API Integration Tests\n');
    
    // Check if server is running
    const serverRunning = await this.checkServerRunning();
    if (!serverRunning) {
      console.error('❌ Server is not running at', API_BASE);
      console.error('Please start the server with: cd server && npm run dev');
      process.exit(1);
    }
    
    console.log('🟢 Server is running, starting tests...\n');
    
    // Run all test suites
    await this.testEligibilityEndpoint();
    await this.testLeaderboardEndpoint();
    await this.testRateLimiting();
    await this.testErrorHandling();
    await this.testCorsHeaders();
    await this.testResponseTimes();
    
    // Print summary
    console.log('\n📊 API Integration Test Summary');
    console.log('===============================');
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
      console.log('\n🎉 All API integration tests passed!');
    }
    
    return this.failedTests === 0;
  }
}

// Run tests if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tests = new DefaiApiIntegrationTests();
  tests.runAllTests().then(success => {
    process.exit(success ? 0 : 1);
  });
}

export default DefaiApiIntegrationTests;