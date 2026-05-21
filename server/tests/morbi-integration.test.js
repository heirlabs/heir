/**
 * Server-side integration tests for Morbi API endpoints
 * Tests real database operations, credit service, and route logic.
 * Mocks only external fetch to Morbi H200 API.
 */

import { jest, describe, test, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../server.js';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import MorbiWallet from '../models/MorbiWallet.js';
import MorbiMemory from '../models/MorbiMemory.js';
import MorbiTransaction from '../models/MorbiTransaction.js';

const MONGODB_TEST_URI = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test';
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_min_32_chars_123456';

describe('Morbi API Integration Tests', () => {
  let testUser;
  let authHeader;
  let fetchSpy;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(MONGODB_TEST_URI);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    if (mongoose.connection.readyState === 1) {
      await MorbiTransaction.deleteMany({});
      await MorbiMemory.deleteMany({});
      await MorbiWallet.deleteMany({});
      await User.deleteMany({});
    }

    testUser = await User.create({
      email: 'morbi-test@example.com',
      walletAddress: '0x1234567890123456789012345678901234567890',
      profile: { name: 'Morbi Test User' }
    });

    const token = jwt.sign(
      { id: testUser._id, email: testUser.email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    authHeader = `Bearer ${token}`;

    // Mock fetch for Morbi API - only intercepts calls to morbi URLs
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation((url, opts) => {
      const urlStr = typeof url === 'string' ? url : url?.href || '';
      if (urlStr.includes('/v1/chat/completions')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({
            choices: [{ message: { content: 'Test response from Morbi.' } }],
            usage: { total_tokens: 42, prompt_tokens: 10, completion_tokens: 32 }
          })
        });
      }
      if (urlStr.includes('/v1/models')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ data: [{ id: 'default' }] })
        });
      }
      return Promise.reject(new Error(`Unmocked fetch: ${urlStr}`));
    });
  });

  afterEach(() => {
    fetchSpy?.mockRestore();
  });

  describe('GET /api/morbi/wallet', () => {
    test('returns wallet status when authenticated', async () => {
      const res = await request(app)
        .get('/api/morbi/wallet')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        plan: 'free',
        tokensRemaining: 1000,
        limit: 1000,
        throttled: false
      });
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .get('/api/morbi/wallet')
        .expect(401);
    });
  });

  describe('GET /api/morbi/plans', () => {
    test('returns plans without auth', async () => {
      const res = await request(app)
        .get('/api/morbi/plans')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.limits).toBeDefined();
      expect(res.body.data.plans).toHaveLength(3);
    });
  });

  describe('GET /api/morbi/memory', () => {
    test('returns empty messages for default thread', async () => {
      const res = await request(app)
        .get('/api/morbi/memory')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.messages).toEqual([]);
      expect(res.body.data.threadId).toBe('default');
    });

    test('returns empty messages for specific threadId', async () => {
      const res = await request(app)
        .get('/api/morbi/memory?threadId=test-thread-1')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.messages).toEqual([]);
      expect(res.body.data.threadId).toBe('test-thread-1');
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .get('/api/morbi/memory')
        .expect(401);
    });
  });

  describe('GET /api/morbi/threads', () => {
    test('returns empty list when no threads exist', async () => {
      const res = await request(app)
        .get('/api/morbi/threads')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual([]);
    });

    test('returns threads after chat creates them', async () => {
      await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({ messages: [{ role: 'user', content: 'Hello thread' }], threadId: 'default' })
        .expect(200);

      const res = await request(app)
        .get('/api/morbi/threads')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe('default');
      expect(res.body.data[0].messageCount).toBe(2);
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .get('/api/morbi/threads')
        .expect(401);
    });
  });

  describe('POST /api/morbi/threads', () => {
    test('creates a new thread', async () => {
      const res = await request(app)
        .post('/api/morbi/threads')
        .set('Authorization', authHeader)
        .send({ title: 'My test thread' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.title).toBe('My test thread');
      expect(res.body.data.messageCount).toBe(0);
    });

    test('creates thread with empty title', async () => {
      const res = await request(app)
        .post('/api/morbi/threads')
        .set('Authorization', authHeader)
        .send({})
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('');
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .post('/api/morbi/threads')
        .send({})
        .expect(401);
    });
  });

  describe('DELETE /api/morbi/threads/:threadId', () => {
    test('deletes an existing thread', async () => {
      const createRes = await request(app)
        .post('/api/morbi/threads')
        .set('Authorization', authHeader)
        .send({ title: 'To delete' })
        .expect(200);

      const threadId = createRes.body.data.id;

      const res = await request(app)
        .delete(`/api/morbi/threads/${threadId}`)
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);

      const threads = await request(app)
        .get('/api/morbi/threads')
        .set('Authorization', authHeader)
        .expect(200);

      expect(threads.body.data.find(t => t.id === threadId)).toBeUndefined();
    });

    test('returns 404 for non-existent thread', async () => {
      await request(app)
        .delete('/api/morbi/threads/nonexistent-id')
        .set('Authorization', authHeader)
        .expect(404);
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .delete('/api/morbi/threads/some-id')
        .expect(401);
    });
  });

  describe('GET /api/morbi/usage', () => {
    test('returns usage data with summary and empty history', async () => {
      const res = await request(app)
        .get('/api/morbi/usage')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.wallet).toBeDefined();
      expect(res.body.data.wallet.plan).toBe('free');
      expect(res.body.data.summary).toMatchObject({
        totalTokensUsed: 0,
        totalRequests: 0,
        last7dTokens: 0,
        last7dRequests: 0,
      });
      expect(res.body.data.dailyUsage).toEqual([]);
      expect(res.body.data.transactions).toEqual([]);
      expect(res.body.data.pagination).toBeDefined();
    });

    test('returns usage with transactions after chat', async () => {
      // First send a chat message to generate a transaction
      await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({ messages: [{ role: 'user', content: 'Hello' }] })
        .expect(200);

      const res = await request(app)
        .get('/api/morbi/usage')
        .set('Authorization', authHeader)
        .expect(200);

      expect(res.body.data.summary.totalTokensUsed).toBe(42);
      expect(res.body.data.summary.totalRequests).toBe(1);
      expect(res.body.data.transactions.length).toBeGreaterThan(0);
      expect(res.body.data.transactions[0].type).toBe('usage');
      expect(res.body.data.transactions[0].tokens).toBe(42);
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .get('/api/morbi/usage')
        .expect(401);
    });
  });

  describe('POST /api/morbi/chat', () => {
    test('sends message, returns response, deducts tokens, persists memory', async () => {
      const res = await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({
          messages: [{ role: 'user', content: 'Hello' }]
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.content).toBe('Test response from Morbi.');
      expect(res.body.data.threadId).toBe('default');
      expect(res.body.data.usage.total_tokens).toBe(42);
      expect(res.body.data.credits.tokensRemaining).toBe(958); // 1000 - 42
      expect(res.body.data.credits.throttled).toBe(false);

      // Verify memory persisted on default thread
      const memory = await MorbiMemory.findOne({ userId: testUser._id, threadId: 'default' });
      expect(memory).toBeTruthy();
      expect(memory.messages).toHaveLength(2); // user + assistant
      expect(memory.messages[0].content).toBe('Hello');
      expect(memory.messages[1].content).toBe('Test response from Morbi.');
      expect(memory.title).toBe('Hello');

      // Verify tokens deducted
      const wallet = await MorbiWallet.findOne({ userId: testUser._id });
      expect(wallet.tokensUsedToday).toBe(42);
    });

    test('isolates memory between threads', async () => {
      await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({ messages: [{ role: 'user', content: 'Thread A message' }], threadId: 'thread-a' })
        .expect(200);

      await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({ messages: [{ role: 'user', content: 'Thread B message' }], threadId: 'thread-b' })
        .expect(200);

      const memA = await MorbiMemory.findOne({ userId: testUser._id, threadId: 'thread-a' });
      const memB = await MorbiMemory.findOne({ userId: testUser._id, threadId: 'thread-b' });

      expect(memA.messages).toHaveLength(2);
      expect(memA.messages[0].content).toBe('Thread A message');
      expect(memA.title).toBe('Thread A message');

      expect(memB.messages).toHaveLength(2);
      expect(memB.messages[0].content).toBe('Thread B message');
      expect(memB.title).toBe('Thread B message');
    });

    test('validates messages array required', async () => {
      const res = await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({})
        .expect(400);

      expect(res.body.error).toContain('messages');
    });

    test('validates message shape (role and content)', async () => {
      const res = await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({
          messages: [{ role: 'user' }] // missing content
        })
        .expect(400);

      expect(res.body.error).toContain('role and content');
    });

    test('rejects when unauthenticated', async () => {
      await request(app)
        .post('/api/morbi/chat')
        .send({ messages: [{ role: 'user', content: 'Hi' }] })
        .expect(401);
    });

    test('returns 429 when daily limit exceeded', async () => {
      // Exhaust free tier (1000 tokens) by creating wallet with used tokens
      let wallet = await MorbiWallet.findOne({ userId: testUser._id });
      if (!wallet) {
        wallet = await MorbiWallet.create({
          userId: testUser._id,
          plan: 'free',
          tokensUsedToday: 1000,
          lastDayReset: new Date()
        });
      } else {
        wallet.tokensUsedToday = 1000;
        await wallet.save();
      }

      const res = await request(app)
        .post('/api/morbi/chat')
        .set('Authorization', authHeader)
        .send({
          messages: [{ role: 'user', content: 'Should throttle' }]
        })
        .expect(429);

      expect(res.body.throttled).toBe(true);
      expect(res.body.code).toBe('MORBI_THROTTLED');
    });
  });
});
