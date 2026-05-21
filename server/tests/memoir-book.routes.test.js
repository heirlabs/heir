import { describe, test, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import memoirBookRoutes from '../routes/memoir-book.js';
import MemoirBookOrder from '../models/MemoirBookOrder.js';
import MemoirBookSession from '../models/MemoirBookSession.js';

let mongoServer;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/memoir-book', memoirBookRoutes);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

beforeEach(async () => {
  await MemoirBookOrder.deleteMany({});
  await MemoirBookSession.deleteMany({});
});

describe('memoir-book routes', () => {
  test('GET /order/:orderId finds memoir orders by Stripe session id', async () => {
    const order = await MemoirBookOrder.create({
      sessionId: 'memoir-session-1',
      email: 'reader@example.com',
      stripeSessionId: 'cs_test_123',
      productSnapshot: {
        bookType: 'softcover',
        quantity: 1,
        shippingLevel: 'MAIL',
        softcoverQuantity: 1,
        hardcoverQuantity: 0,
        copies: [{ bookType: 'softcover', personalization: {} }]
      }
    });

    const response = await request(app)
      .get('/api/memoir-book/order/cs_test_123')
      .expect(200);

    expect(response.body.order._id).toBe(order._id.toString());
    expect(response.body.order.stripeSessionId).toBe('cs_test_123');
  });

  test('GET /sessions returns totalSteps for dashboard progress', async () => {
    await MemoirBookSession.create({
      sessionId: 'memoir-session-2',
      email: 'reader@example.com',
      hasPartner: false,
      hasChildren: true,
      hasGrandchildren: false,
      currentStep: 3,
      completedSteps: [1, 2],
      personalInfo: {
        fullName: 'Legacy Writer'
      }
    });

    const response = await request(app)
      .get('/api/memoir-book/sessions')
      .query({ email: 'reader@example.com' })
      .expect(200);

    expect(response.body.sessions).toHaveLength(1);
    expect(response.body.sessions[0].sessionId).toBe('memoir-session-2');
    expect(response.body.sessions[0].totalSteps).toEqual(expect.any(Number));
    expect(response.body.sessions[0].totalSteps).toBeGreaterThan(0);
  });

  test('GET /sessions remains responsive with memoir dashboard-sized data', async () => {
    const sessionDocs = Array.from({ length: 25 }, (_, index) => ({
      sessionId: `memoir-load-${index}`,
      email: 'reader@example.com',
      hasPartner: index % 2 === 0,
      hasChildren: true,
      hasGrandchildren: false,
      currentStep: 5,
      completedSteps: [1, 2, 3, 4],
      personalInfo: {
        fullName: `Legacy Writer ${index}`
      }
    }));
    await MemoirBookSession.insertMany(sessionDocs);

    const start = Date.now();
    const response = await request(app)
      .get('/api/memoir-book/sessions')
      .query({ email: 'reader@example.com', limit: 25 })
      .expect(200);
    const elapsedMs = Date.now() - start;

    expect(response.body.sessions).toHaveLength(25);
    expect(elapsedMs).toBeLessThan(1000);
  });
});
