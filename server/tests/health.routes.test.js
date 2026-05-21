import { afterEach, beforeAll, describe, expect, jest, test } from '@jest/globals';
import express from 'express';
import mongoose from 'mongoose';
import os from 'os';
import healthRoutes from '../routes/health.js';
import postgresService from '../services/postgresService.js';
import postgresMirrorService from '../services/postgresMirrorService.js';
import memoirBookService from '../services/memoirBookService.js';
import memoirBookReminderService from '../services/memoirBookReminderService.js';
import luluService from '../services/luluService.js';
import pdfService from '../services/pdfService.js';
import MemoirBookOrder from '../models/MemoirBookOrder.js';
import MemoirBookSession from '../models/MemoirBookSession.js';
import request from 'supertest';

const originalReadyState = mongoose.connection.readyState;
const originalDb = mongoose.connection.db;
const originalMemoryUsage = process.memoryUsage;
const originalReplicating = postgresMirrorService.isReplicating;

function setReadyState(value) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    value
  });
}

describe('health routes', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use('/api', healthRoutes);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    setReadyState(originalReadyState);
    mongoose.connection.db = originalDb;
    process.memoryUsage = originalMemoryUsage;
    postgresMirrorService.isReplicating = originalReplicating;
    delete process.env.MONITORING_SECRET;
  });

  test('reports healthy status when MongoDB is ready and the mirror is replicating', async () => {
    setReadyState(1);
    postgresMirrorService.isReplicating = true;
    jest.spyOn(postgresService, 'getMetrics').mockReturnValue({
      configured: true,
      isConnected: true
    });
    process.memoryUsage = jest.fn(() => ({
      heapUsed: 40 * 1024 * 1024,
      heapTotal: 100 * 1024 * 1024
    }));

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'healthy',
      database: true,
      postgresMirror: {
        configured: true,
        connected: true,
        replicating: true
      },
      heapUsedMB: 40
    });
  });

  test('reports unhealthy status when MongoDB is unavailable', async () => {
    setReadyState(0);
    jest.spyOn(postgresService, 'getMetrics').mockReturnValue({
      configured: true,
      isConnected: false
    });
    process.memoryUsage = jest.fn(() => ({
      heapUsed: 20 * 1024 * 1024,
      heapTotal: 100 * 1024 * 1024
    }));

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      status: 'unhealthy',
      reason: 'database unavailable',
      database: false,
      databaseState: 0,
      postgresMirror: {
        configured: true,
        connected: false
      }
    });
  });

  test('readiness succeeds only when Mongo ping and Postgres health both pass', async () => {
    setReadyState(1);
    mongoose.connection.db = {
      admin: () => ({
        ping: jest.fn().mockResolvedValue({ ok: 1 })
      })
    };
    jest.spyOn(postgresService, 'healthCheck').mockResolvedValue({
      configured: true,
      healthy: true,
      responseTime: 12
    });

    const response = await request(app).get('/api/health/ready');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ready',
      database: true,
      postgresMirror: true,
      postgresMirrorConfigured: true
    });
  });

  test('detailed health enforces monitoring secret and reports service state', async () => {
    process.env.MONITORING_SECRET = 'secret-value';

    const unauthorized = await request(app).get('/api/health/detailed');
    expect(unauthorized.status).toBe(403);
    expect(unauthorized.body).toEqual({ error: 'Unauthorized' });

    setReadyState(1);
    mongoose.connection.db = {
      admin: () => ({
        ping: jest.fn().mockResolvedValue({ ok: 1 })
      })
    };
    jest.spyOn(postgresService, 'healthCheck').mockResolvedValue({
      configured: false,
      healthy: false
    });
    jest.spyOn(os, 'cpus').mockReturnValue([{ model: 'test-cpu' }]);
    jest.spyOn(os, 'loadavg').mockReturnValue([0, 0, 0]);
    jest.spyOn(os, 'totalmem').mockReturnValue(1024 * 1024 * 1024);
    jest.spyOn(os, 'freemem').mockReturnValue(512 * 1024 * 1024);
    jest.spyOn(pdfService, 'getStatus').mockReturnValue({
      configured: true,
      localExecutable: '/usr/bin/google-chrome',
      remoteEndpointConfigured: false,
      browserConnected: false
    });
    jest.spyOn(luluService, 'getStatus').mockReturnValue({
      configured: true,
      baseUrl: 'https://api.lulu.com',
      hasCachedToken: false
    });

    const response = await request(app)
      .get('/api/health/detailed')
      .set('x-monitoring-secret', 'secret-value');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.checks.database.status).toBe('healthy');
    expect(response.body.checks.postgresMirror.status).toBe('not_configured');
    expect(response.body.checks.services).toEqual(expect.objectContaining({
      pinata: expect.any(String),
      twilio: expect.any(String),
      email: expect.any(String),
      memoirFulfillment: expect.any(String),
      memoirPdf: expect.any(String),
      memoirImages: expect.any(String)
    }));
    expect(response.body.checks.services.memoirPdf).toBe('configured');
  });

  test('memoir book health reports worker, queue, and dependency state', async () => {
    jest.spyOn(memoirBookService, 'getWorkerStatus').mockReturnValue({
      running: true,
      inFlight: false,
      intervalMs: 60000
    });
    jest.spyOn(memoirBookReminderService, 'getStatus').mockReturnValue({
      enabled: true,
      running: true,
      cycleInFlight: false,
      intervalMs: 3600000
    });
    jest.spyOn(luluService, 'getStatus').mockReturnValue({
      configured: true,
      baseUrl: 'https://api.lulu.com',
      hasCachedToken: false
    });
    jest.spyOn(pdfService, 'getStatus').mockReturnValue({
      configured: true,
      localExecutable: '/usr/bin/google-chrome',
      remoteEndpointConfigured: false,
      browserConnected: false
    });
    jest.spyOn(MemoirBookOrder, 'countDocuments')
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);
    jest.spyOn(MemoirBookSession, 'countDocuments')
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(2);

    const response = await request(app).get('/api/health/memoir-book');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.checks.worker).toMatchObject({
      status: 'healthy',
      running: true
    });
    expect(response.body.checks.queue).toMatchObject({
      status: 'healthy',
      pendingOrders: 2,
      staleGeneratingOrders: 0,
      awaitingLuluSubmission: 1,
      incompleteDrafts: 4,
      reminderEligibleDrafts: 2
    });
    expect(response.body.checks.fulfillment).toMatchObject({
      status: 'healthy',
      configured: true
    });
    expect(response.body.checks.rendering).toMatchObject({
      status: 'healthy',
      configured: true
    });
  });

  test('memoir book health stays healthy when AI images are not configured', async () => {
    const originalVeniceApiKey = process.env.VENICE_API_KEY;
    delete process.env.VENICE_API_KEY;

    jest.spyOn(memoirBookService, 'getWorkerStatus').mockReturnValue({
      running: true,
      inFlight: false,
      intervalMs: 60000
    });
    jest.spyOn(memoirBookReminderService, 'getStatus').mockReturnValue({
      enabled: false,
      running: false,
      cycleInFlight: false,
      intervalMs: 3600000
    });
    jest.spyOn(luluService, 'getStatus').mockReturnValue({
      configured: true,
      baseUrl: 'https://api.lulu.com',
      hasCachedToken: false
    });
    jest.spyOn(pdfService, 'getStatus').mockReturnValue({
      configured: true,
      localExecutable: '/usr/bin/google-chrome',
      remoteEndpointConfigured: false,
      browserConnected: false
    });
    jest.spyOn(MemoirBookOrder, 'countDocuments')
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);
    jest.spyOn(MemoirBookSession, 'countDocuments')
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);

    const response = await request(app).get('/api/health/memoir-book');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.checks.aiImages).toMatchObject({
      status: 'not_configured',
      configured: false,
      optional: true
    });

    if (originalVeniceApiKey) {
      process.env.VENICE_API_KEY = originalVeniceApiKey;
    }
  });
});
