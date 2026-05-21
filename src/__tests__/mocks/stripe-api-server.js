/**
 * Mock API server for Stripe payment flow e2e tests
 * Simulates the behavior of actual API endpoints for testing
 */

import express from 'express';
import cors from 'cors';

const app = express();
const port = 3002; // Different port to avoid conflicts

app.use(cors());
app.use(express.json());

// Mock database for sessions and users
const mockSessions = new Map();
const mockUsers = new Map();
const mockRateLimit = new Map();

// Rate limiting helper
function isRateLimited(ip, endpoint) {
  const key = `${ip}:${endpoint}`;
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  const maxRequests = 30;

  if (!mockRateLimit.has(key)) {
    mockRateLimit.set(key, []);
  }

  const requests = mockRateLimit.get(key);
  const validRequests = requests.filter(time => now - time < windowMs);
  
  if (validRequests.length >= maxRequests) {
    return true;
  }

  validRequests.push(now);
  mockRateLimit.set(key, validRequests);
  return false;
}

// Validate Ethereum address
function isValidAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// Validate URL
function isValidUrl(url) {
  try {
    new URL(url);
    return !url.startsWith('javascript:') && !url.includes('<script>');
  } catch {
    return false;
  }
}

// Create payment session
app.post('/api/create-payment-session', (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress;
  
  if (isRateLimited(clientIp, 'create-payment-session')) {
    return res.status(429).json({ 
      error: 'Too many requests',
      'retry-after': '60'
    }).header('retry-after', '60');
  }

  const { amount, currency, userAddress, successUrl, cancelUrl } = req.body;

  // Validation
  if (!amount || !currency || !userAddress || !successUrl || !cancelUrl) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (amount <= 0) {
    return res.status(400).json({ error: 'Invalid negative amount' });
  }

  if (amount < 50) { // Minimum $0.50
    return res.status(400).json({ error: 'Amount below minimum amount threshold' });
  }

  if (!isValidAddress(userAddress)) {
    return res.status(400).json({ error: 'Invalid wallet address format' });
  }

  if (!isValidUrl(successUrl) || !isValidUrl(cancelUrl)) {
    return res.status(400).json({ error: 'Invalid redirect URL format' });
  }

  // Create mock session
  const sessionId = 'cs_test_' + Math.random().toString(36).substring(2);
  mockSessions.set(sessionId, {
    id: sessionId,
    amount,
    currency,
    userAddress,
    status: 'open',
    created: Date.now(),
    successUrl,
    cancelUrl
  });

  res.json({
    sessionId,
    url: `https://checkout.stripe.com/pay/${sessionId}`
  });
});

// Validate payment session
app.post('/api/validate-payment-session', (req, res) => {
  const { sessionId, userAddress } = req.body;

  if (!sessionId || !userAddress) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const session = mockSessions.get(sessionId);
  
  if (!session) {
    return res.status(400).json({ error: 'Session not found', valid: false });
  }

  if (session.userAddress !== userAddress) {
    return res.status(400).json({ error: 'User mismatch', valid: false });
  }

  // Check for expired session (30 minutes)
  if (Date.now() - session.created > 30 * 60 * 1000) {
    return res.status(400).json({ error: 'Session expired or timeout', valid: false });
  }

  // Mock success for specific test sessions
  if (sessionId.includes('success')) {
    session.status = 'complete';
  } else if (sessionId.includes('expired')) {
    return res.status(400).json({ error: 'Session expired or timeout', valid: false });
  }

  res.json({
    valid: session.status === 'complete',
    status: session.status,
    amount: session.amount
  });
});

// Apply credits
app.post('/api/apply-credits', (req, res) => {
  const { sessionId, userAddress, credits } = req.body;

  const session = mockSessions.get(sessionId);
  
  if (!session) {
    return res.status(400).json({ error: 'Session not found' });
  }

  // Check if credits already applied
  if (session.creditsApplied) {
    return res.status(400).json({ error: 'Credits already applied for this session' });
  }

  // Get or create user
  if (!mockUsers.has(userAddress)) {
    mockUsers.set(userAddress, { address: userAddress, credits: 0 });
  }

  const user = mockUsers.get(userAddress);
  user.credits += credits;
  session.creditsApplied = true;

  mockUsers.set(userAddress, user);

  res.json({
    success: true,
    creditsAdded: credits,
    newBalance: user.credits
  });
});

// Remove method (for cleanup)
app.delete('/api/verification/remove-method', (req, res) => {
  res.json({ success: true });
});

// Start server
const server = app.listen(port, () => {
  console.log(`Mock Stripe API server running on port ${port}`);
});

export { app, server };