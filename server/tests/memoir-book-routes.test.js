import { afterAll, afterEach, beforeAll, describe, expect, test } from '@jest/globals';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import MemoirBookSession from '../models/MemoirBookSession.js';
import memoirBookRoutes from '../routes/memoir-book.js';

const MONGODB_TEST_URI = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test';
const app = express();

app.use('/api/memoir-book', memoirBookRoutes);

describe('Memoir book routes', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(MONGODB_TEST_URI);
    }
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
      await MemoirBookSession.deleteMany({});
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('GET /api/memoir-book/session/:sessionId normalizes legacy IPFS media URLs', async () => {
    await MemoirBookSession.create({
      sessionId: 'memoir-book-test-session',
      personalInfo: {
        fullName: 'Ada Lovelace',
        coverPhotoUrl: 'https://api.heir.es/ipfs/QmLegacyCover',
        coverPhotoIpfsHash: 'QmLegacyCover'
      },
      stories: {
        childhood: {
          primaryText: 'I loved mathematics.',
          photos: [
            {
              url: 'ipfs://QmLegacyStory',
              ipfsHash: 'QmLegacyStory',
              caption: 'Young Ada'
            }
          ]
        }
      }
    });

    const response = await request(app)
      .get('/api/memoir-book/session/memoir-book-test-session')
      .expect(200);

    expect(response.body.session.personalInfo.coverPhotoUrl).toBe(
      'https://gateway.pinata.cloud/ipfs/QmLegacyCover'
    );
    expect(response.body.session.stories.childhood.photos[0].url).toBe(
      'https://gateway.pinata.cloud/ipfs/QmLegacyStory'
    );
  });

  test('POST /api/memoir-book/session/:sessionId/photo returns 503 when IPFS is not configured', async () => {
    const originalPinataJwt = process.env.PINATA_JWT;
    const originalPinataKey = process.env.PINATA_API_KEY;
    const originalPinataSecret = process.env.PINATA_SECRET_API_KEY;
    const originalPinataApiSecret = process.env.PINATA_API_SECRET;

    delete process.env.PINATA_JWT;
    delete process.env.PINATA_API_KEY;
    delete process.env.PINATA_SECRET_API_KEY;
    delete process.env.PINATA_API_SECRET;

    await MemoirBookSession.create({
      sessionId: 'memoir-book-upload-session'
    });

    try {
      const response = await request(app)
        .post('/api/memoir-book/session/memoir-book-upload-session/photo')
        .field('target', 'coverPhoto')
        .attach('photo', Buffer.from('fake image bytes'), {
          filename: 'cover.png',
          contentType: 'image/png'
        })
        .expect(503);

      expect(response.body).toEqual({
        error: 'Photo storage service not configured',
        code: 'SERVICE_UNAVAILABLE',
        message: 'Photo uploads are currently disabled. The administrator needs to configure Pinata IPFS credentials.'
      });
    } finally {
      if (originalPinataJwt) process.env.PINATA_JWT = originalPinataJwt;
      else delete process.env.PINATA_JWT;
      if (originalPinataKey) process.env.PINATA_API_KEY = originalPinataKey;
      else delete process.env.PINATA_API_KEY;
      if (originalPinataSecret) process.env.PINATA_SECRET_API_KEY = originalPinataSecret;
      else delete process.env.PINATA_SECRET_API_KEY;
      if (originalPinataApiSecret) process.env.PINATA_API_SECRET = originalPinataApiSecret;
      else delete process.env.PINATA_API_SECRET;
    }
  });
});
