import assert from 'assert';

const API_URL = 'https://api.heir.es';
const FRONTEND_URL = 'https://heir.es';
const TEST_EMAIL = 'basic@testlocal.com';

async function runTest() {
  console.log('🧪 Starting Production E2E Test...');

  // 1. Health Check
  console.log('\n1. Checking API Health...');
  try {
    const healthRes = await fetch(`${API_URL}/health`);
    const healthData = await healthRes.json();
    assert.strictEqual(healthRes.status, 200, 'Health check should return 200');
    assert.strictEqual(healthData.status, 'ok', 'Health status should be ok');
    console.log('✅ API Health Check Passed');
  } catch (err) {
    console.error('❌ API Health Check Failed:', err.message);
    process.exit(1);
  }

  // 2. Auth Flow (Test Account)
  console.log('\n2. Testing Authentication Flow...');
  let loginLink;
  try {
    const authRes = await fetch(`${API_URL}/api/auth/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_EMAIL })
    });
    
    const authData = await authRes.json();
    
    if (!authData.success) {
      throw new Error(`Auth request failed: ${JSON.stringify(authData)}`);
    }

    if (!authData.devLink) {
      throw new Error('Test account did not return devLink. Is TEST_ACCOUNTS enabled in prod?');
    }

    loginLink = authData.devLink;
    console.log('✅ Auth Request Passed');
    console.log('🔑 Received Login Link:', loginLink);
    
    // Validate link format
    assert.ok(loginLink.includes('/login/verify'), 'Link should be a verification link');
    assert.ok(loginLink.includes(FRONTEND_URL) || loginLink.includes('localhost'), 'Link should use configured client URL');
    
  } catch (err) {
    console.error('❌ Auth Flow Failed:', err.message);
    process.exit(1);
  }

  // 3. Verify Token (Simulate clicking the link)
  console.log('\n3. Verifying Login Token...');
  try {
    const url = new URL(loginLink);
    const token = url.searchParams.get('token');
    const email = url.searchParams.get('email');

    const verifyRes = await fetch(`${API_URL}/api/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token })
    });

    const verifyData = await verifyRes.json();
    
    if (!verifyData.success) {
      throw new Error(`Token verification failed: ${JSON.stringify(verifyData)}`);
    }

    assert.ok(verifyData.user, 'Should return user data');
    assert.strictEqual(verifyData.user.email, TEST_EMAIL, 'Email should match');
    
    console.log('✅ Token Verification Passed');
    console.log('👤 User Authenticated:', verifyData.user.email);

  } catch (err) {
    console.error('❌ Token Verification Failed:', err.message);
    process.exit(1);
  }

  console.log('\n✨ All Production Tests Passed!');
  console.log(`\n👉 You can now inspect the UI by navigating to: \n${loginLink}`);
}

runTest();

