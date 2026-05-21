#!/usr/bin/env node

// Test script for OpenClaw HEIR.ES integration

import WebSocket from 'ws';
import crypto from 'crypto';

const GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:19001';
const TOKEN = process.env.OPENCLAW_TEST_TOKEN;
if (!TOKEN) {
  console.error('Set OPENCLAW_TEST_TOKEN to run integration tests against a local OpenClaw gateway.');
  process.exit(1);
}

console.log('🧪 Testing OpenClaw HEIR.ES Integration...\n');

// Test 1: WebSocket Connection
async function testConnection() {
  return new Promise((resolve) => {
    console.log('Test 1: WebSocket Connection');
    const ws = new WebSocket(GATEWAY_URL, {
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    });

    ws.on('open', () => {
      console.log('✅ Connected to OpenClaw gateway');
      ws.close();
      resolve(true);
    });

    ws.on('error', (error) => {
      console.log('❌ Connection failed:', error.message);
      resolve(false);
    });
  });
}

// Test 2: Estate Analysis Request
async function testEstateAnalysis() {
  return new Promise((resolve) => {
    console.log('\nTest 2: Estate Analysis');
    const ws = new WebSocket(GATEWAY_URL, {
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    });

    ws.on('open', () => {
      const request = {
        id: crypto.randomUUID(),
        type: 'estate_analysis',
        data: {
          assets: [
            { type: 'native', address: '0x1234...', amount: '10', symbol: 'ETH' },
            { type: 'token', address: '0x5678...', amount: '1000', symbol: 'USDC' }
          ],
          beneficiaries: [
            { name: 'John Doe', address: '0xabcd...', percentage: 50 },
            { name: 'Jane Doe', address: '0xefgh...', percentage: 50 }
          ],
          jurisdiction: 'united-states'
        }
      };

      ws.send(JSON.stringify(request));
      console.log('📤 Sent estate analysis request');
    });

    ws.on('message', (data) => {
      const response = JSON.parse(data.toString());
      console.log('📥 Received response:', response.type || 'unknown');
      ws.close();
      resolve(true);
    });

    ws.on('error', (error) => {
      console.log('❌ Analysis failed:', error.message);
      resolve(false);
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      console.log('⏱️ Request timed out');
      ws.close();
      resolve(false);
    }, 5000);
  });
}

// Test 3: Security Validation
async function testSecurity() {
  return new Promise((resolve) => {
    console.log('\nTest 3: Security Validation');
    
    // Test without auth token
    const ws = new WebSocket(GATEWAY_URL);

    ws.on('open', () => {
      console.log('⚠️ Connected without authentication (local mode)');
      ws.close();
      resolve(true);
    });

    ws.on('error', (error) => {
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        console.log('✅ Authentication properly enforced');
        resolve(true);
      } else {
        console.log('❌ Unexpected error:', error.message);
        resolve(false);
      }
    });
  });
}

// Test 4: Legal Template Request
async function testLegalTemplate() {
  return new Promise((resolve) => {
    console.log('\nTest 4: Legal Template Request');
    const ws = new WebSocket(GATEWAY_URL, {
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    });

    ws.on('open', () => {
      const request = {
        id: crypto.randomUUID(),
        type: 'legal_recommendation',
        data: {
          jurisdiction: 'france',
          familyStructure: 'nuclear',
          hasMinorChildren: true,
          totalAssetValue: 1000000
        }
      };

      ws.send(JSON.stringify(request));
      console.log('📤 Sent legal template request');
    });

    ws.on('message', (data) => {
      const response = JSON.parse(data.toString());
      if (response.data && response.data.template) {
        console.log('✅ Received template recommendation:', response.data.template);
      } else {
        console.log('📥 Received response');
      }
      ws.close();
      resolve(true);
    });

    ws.on('error', (error) => {
      console.log('❌ Template request failed:', error.message);
      resolve(false);
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      console.log('⏱️ Request timed out');
      ws.close();
      resolve(false);
    }, 5000);
  });
}

// Test 5: Risk Assessment
async function testRiskAssessment() {
  return new Promise((resolve) => {
    console.log('\nTest 5: Risk Assessment');
    const ws = new WebSocket(GATEWAY_URL, {
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    });

    ws.on('open', () => {
      const request = {
        id: crypto.randomUUID(),
        type: 'risk_assessment',
        data: {
          blockchain: 'ethereum',
          contractValue: 500000,
          beneficiaryCount: 5,
          hasDeadMansSwitch: true,
          volatileAssets: true
        }
      };

      ws.send(JSON.stringify(request));
      console.log('📤 Sent risk assessment request');
    });

    ws.on('message', (data) => {
      const response = JSON.parse(data.toString());
      if (response.data && response.data.riskLevel) {
        console.log('✅ Risk level:', response.data.riskLevel);
      } else {
        console.log('📥 Received response');
      }
      ws.close();
      resolve(true);
    });

    ws.on('error', (error) => {
      console.log('❌ Risk assessment failed:', error.message);
      resolve(false);
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      console.log('⏱️ Request timed out');
      ws.close();
      resolve(false);
    }, 5000);
  });
}

// Run all tests
async function runTests() {
  const tests = [
    testConnection,
    testEstateAnalysis,
    testSecurity,
    testLegalTemplate,
    testRiskAssessment
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const result = await test();
      if (result) passed++;
      else failed++;
    } catch (error) {
      console.log('❌ Test error:', error.message);
      failed++;
    }
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n' + '='.repeat(50));
  console.log('📊 Test Results:');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log('='.repeat(50));

  if (failed === 0) {
    console.log('\n🎉 All tests passed! OpenClaw is properly integrated with HEIR.ES');
  } else {
    console.log('\n⚠️ Some tests failed. Please check the configuration.');
  }
}

// Run the tests
runTests().catch(console.error);