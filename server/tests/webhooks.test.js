import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// --- Mock setup (before any dynamic imports) ---

const mockDocumentSave = jest.fn().mockResolvedValue(true);
const legalDocumentMock = {
  findOne: jest.fn()
};

const userMock = {
  findById: jest.fn()
};

const opensignServiceMock = {
  verifyWebhookSignature: jest.fn(),
  downloadSignedDocument: jest.fn()
};

const notificationDispatcherMock = {
  sendCustomEmail: jest.fn().mockResolvedValue({ success: true })
};

const loggerMock = {
  info: jest.fn(),
  warn: jest.fn(),
  warnThrottled: jest.fn(),
  error: jest.fn(),
  debug: jest.fn()
};

const pinataMock = {
  pinFileToIPFS: jest.fn().mockResolvedValue({ IpfsHash: 'QmTestHash123' })
};

jest.unstable_mockModule('../models/LegalDocument.js', () => ({
  default: legalDocumentMock
}));

jest.unstable_mockModule('../models/User.js', () => ({
  default: userMock
}));

jest.unstable_mockModule('../services/opensignService.js', () => ({
  default: opensignServiceMock
}));

jest.unstable_mockModule('../services/notificationDispatcher.js', () => ({
  default: notificationDispatcherMock
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: jest.fn(() => loggerMock)
}));

jest.unstable_mockModule('@pinata/sdk', () => ({
  default: jest.fn(() => pinataMock)
}));

// Mock modules that the webhook router imports but aren't relevant to these tests
jest.unstable_mockModule('../utils/whatsappService.js', () => ({
  default: { verifyWebhookSignature: jest.fn(), handleWebhook: jest.fn() }
}));

jest.unstable_mockModule('../utils/telegramService.js', () => ({
  default: { verifyWebhookSignature: jest.fn(), handleWebhook: jest.fn() }
}));

jest.unstable_mockModule('../services/logtoService.js', () => ({
  default: { handleWebhookEvent: jest.fn() }
}));

jest.unstable_mockModule('../models/Webhook.js', () => ({
  default: { find: jest.fn(), findOne: jest.fn(), countDocuments: jest.fn() }
}));

jest.unstable_mockModule('../middleware/auth.js', () => ({
  verifyAuth: (req, res, next) => next()
}));

jest.unstable_mockModule('../middleware/apiKeyAuth.js', () => ({
  apiKeyAuth: (req, res, next) => next(),
  requireTier: () => (req, res, next) => next()
}));

// --- Helpers ---

/**
 * Send a raw JSON string to the opensign webhook endpoint.
 * The route uses express.raw({ type: 'application/json' }) so we must
 * send raw bytes with Content-Type: application/json.
 * Supertest serialises Buffer via .toJSON(), so we send a plain string
 * instead and let express.raw() convert it to a Buffer internally.
 */
function postWebhook(app, body, { signature } = {}) {
  const req = request(app)
    .post('/api/webhooks/opensign')
    .set('Content-Type', 'application/json');

  if (signature) {
    req.set('x-opensign-signature', signature);
  }

  return req.send(typeof body === 'string' ? body : JSON.stringify(body));
}

// --- Test suite ---

describe('OpenSign Webhook Handlers', () => {
  let app;
  const originalEnv = process.env;

  function createMockDocument(overrides = {}) {
    return {
      _id: 'doc_123',
      title: 'Last Will and Testament',
      status: 'pending_signature',
      opensignDocumentId: 'opensign_abc',
      userId: 'user_456',
      signedPdfUrl: null,
      signedAt: null,
      signers: [],
      save: mockDocumentSave,
      ...overrides
    };
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.OPENSIGN_WEBHOOK_SECRET;
    delete process.env.STORE_SIGNED_DOCS;
    delete process.env.PINATA_API_KEY;
    delete process.env.PINATA_SECRET_API_KEY;

    app = express();
    // Do NOT apply express.json() globally — the webhook routes use
    // express.raw() per-route and need the raw Buffer body.

    const module = await import('../routes/webhooks.js');
    app.use('/api/webhooks', module.default);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // ------------------------------------------------------------------
  // 1. Successfully handles document completion
  // ------------------------------------------------------------------
  describe('document.completed event', () => {
    it('should mark document as signed and call save()', async () => {
      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      const response = await postWebhook(app, payload).expect(200);

      expect(response.body).toEqual({ received: true });

      // Verify document fields were updated
      expect(mockDoc.status).toBe('signed');
      expect(mockDoc.signedAt).toBeInstanceOf(Date);
      expect(mockDoc.signedPdfUrl).toBe('https://opensign.example.com/signed.pdf');
      expect(mockDocumentSave).toHaveBeenCalled();
    });

    it('should also handle document.signed event (alias for completed)', async () => {
      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.signed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(mockDoc.status).toBe('signed');
      expect(mockDocumentSave).toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // 2. Document not found
  // ------------------------------------------------------------------
  describe('document not found', () => {
    it('should log a warning and respond 200 without crashing', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'nonexistent_doc',
        signedDocumentUrl: 'https://example.com/signed.pdf'
      };

      const response = await postWebhook(app, payload).expect(200);

      expect(response.body).toEqual({ received: true });
      expect(mockDocumentSave).not.toHaveBeenCalled();
      expect(loggerMock.warn).toHaveBeenCalledWith(
        'Document not found for completion webhook',
        expect.objectContaining({ documentId: 'nonexistent_doc' })
      );
    });
  });

  // ------------------------------------------------------------------
  // 3. Sends email notification to user after signing
  // ------------------------------------------------------------------
  describe('user notification after signing', () => {
    it('should send email notification when user has email', async () => {
      const mockDoc = createMockDocument({ userId: 'user_456' });
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);

      const mockUser = {
        _id: 'user_456',
        email: 'owner@example.com',
        profile: { firstName: 'Alice' }
      };
      userMock.findById.mockResolvedValue(mockUser);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(userMock.findById).toHaveBeenCalledWith('user_456');
      expect(notificationDispatcherMock.sendCustomEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          toEmail: 'owner@example.com',
          toName: 'Alice',
          subject: 'Document Signed Successfully'
        })
      );
    });

    it('should not send email when user has no email', async () => {
      const mockDoc = createMockDocument({ userId: 'user_456' });
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);

      const mockUser = { _id: 'user_456', email: null, profile: {} };
      userMock.findById.mockResolvedValue(mockUser);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(notificationDispatcherMock.sendCustomEmail).not.toHaveBeenCalled();
    });

    it('should not send email when user is not found', async () => {
      const mockDoc = createMockDocument({ userId: 'user_456' });
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(notificationDispatcherMock.sendCustomEmail).not.toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // 4. Uses document.userId (NOT document.owner) for user lookup
  // ------------------------------------------------------------------
  describe('userId vs owner field', () => {
    it('should use document.userId for user lookup, not document.owner', async () => {
      const mockDoc = createMockDocument({
        userId: 'correct_user_id',
        owner: 'wrong_owner_id'
      });
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);

      const mockUser = {
        _id: 'correct_user_id',
        email: 'correct@example.com',
        profile: { firstName: 'Correct' }
      };
      userMock.findById.mockResolvedValue(mockUser);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      // Must use userId, not owner
      expect(userMock.findById).toHaveBeenCalledWith('correct_user_id');
      expect(userMock.findById).not.toHaveBeenCalledWith('wrong_owner_id');
    });

    it('should skip notification entirely when userId is missing', async () => {
      const mockDoc = createMockDocument({
        userId: null,
        owner: 'some_owner_id'
      });
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      // Should never try to look up a user when userId is missing
      expect(userMock.findById).not.toHaveBeenCalled();
      expect(notificationDispatcherMock.sendCustomEmail).not.toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // 5. IPFS upload when STORE_SIGNED_DOCS is true
  // ------------------------------------------------------------------
  describe('IPFS upload', () => {
    it('should upload signed PDF to IPFS when STORE_SIGNED_DOCS is true', async () => {
      process.env.STORE_SIGNED_DOCS = 'true';
      process.env.PINATA_API_KEY = 'test_pinata_key';
      process.env.PINATA_SECRET_API_KEY = 'test_pinata_secret';

      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const pdfBuffer = Buffer.from('fake-pdf-content');
      opensignServiceMock.downloadSignedDocument.mockResolvedValue(pdfBuffer);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(opensignServiceMock.downloadSignedDocument).toHaveBeenCalledWith('opensign_abc');
      expect(pinataMock.pinFileToIPFS).toHaveBeenCalled();
      expect(mockDoc.signedPdfUrl).toBe('https://gateway.pinata.cloud/ipfs/QmTestHash123');
      expect(mockDocumentSave).toHaveBeenCalled();
    });

    it('should fall back to signedDocumentUrl when IPFS upload fails', async () => {
      process.env.STORE_SIGNED_DOCS = 'true';
      process.env.PINATA_API_KEY = 'test_pinata_key';
      process.env.PINATA_SECRET_API_KEY = 'test_pinata_secret';

      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      opensignServiceMock.downloadSignedDocument.mockRejectedValue(
        new Error('Download failed')
      );

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      // Falls back to original URL
      expect(mockDoc.signedPdfUrl).toBe('https://opensign.example.com/signed.pdf');
      expect(mockDoc.status).toBe('signed');
      expect(mockDocumentSave).toHaveBeenCalled();
      expect(loggerMock.error).toHaveBeenCalledWith(
        'Failed to process IPFS upload',
        expect.objectContaining({ error: 'Download failed' })
      );
    });

    it('should not attempt IPFS upload when STORE_SIGNED_DOCS is not set', async () => {
      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(opensignServiceMock.downloadSignedDocument).not.toHaveBeenCalled();
      expect(pinataMock.pinFileToIPFS).not.toHaveBeenCalled();
      expect(mockDoc.signedPdfUrl).toBe('https://opensign.example.com/signed.pdf');
    });
  });

  // ------------------------------------------------------------------
  // 6. Rejects webhooks with invalid signature in production
  // ------------------------------------------------------------------
  describe('webhook signature verification', () => {
    it('should reject webhook with invalid signature when secret is configured', async () => {
      process.env.OPENSIGN_WEBHOOK_SECRET = 'test_webhook_secret';
      opensignServiceMock.verifyWebhookSignature.mockReturnValue(false);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      const response = await postWebhook(app, payload, { signature: 'bad_signature' })
        .expect(401);

      expect(response.body).toEqual({ error: 'Invalid signature' });
      expect(opensignServiceMock.verifyWebhookSignature).toHaveBeenCalled();
      expect(legalDocumentMock.findOne).not.toHaveBeenCalled();
    });

    it('should accept webhook with valid signature', async () => {
      process.env.OPENSIGN_WEBHOOK_SECRET = 'test_webhook_secret';
      opensignServiceMock.verifyWebhookSignature.mockReturnValue(true);

      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload, { signature: 'valid_signature' }).expect(200);

      expect(opensignServiceMock.verifyWebhookSignature).toHaveBeenCalled();
      expect(mockDoc.status).toBe('signed');
    });
  });

  // ------------------------------------------------------------------
  // 7. Allows webhooks without signature in development
  // ------------------------------------------------------------------
  describe('development mode', () => {
    it('should allow webhooks without signature when secret is not configured', async () => {
      delete process.env.OPENSIGN_WEBHOOK_SECRET;

      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      await postWebhook(app, payload).expect(200);

      expect(opensignServiceMock.verifyWebhookSignature).not.toHaveBeenCalled();
      expect(mockDoc.status).toBe('signed');
    });
  });

  // ------------------------------------------------------------------
  // 8. Handles missing signedDocumentUrl gracefully
  // ------------------------------------------------------------------
  describe('missing signedDocumentUrl', () => {
    it('should still mark document as signed when signedDocumentUrl is absent', async () => {
      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc'
        // signedDocumentUrl intentionally omitted
      };

      await postWebhook(app, payload).expect(200);

      expect(mockDoc.status).toBe('signed');
      expect(mockDoc.signedAt).toBeInstanceOf(Date);
      // signedPdfUrl should remain null since signedDocumentUrl was falsy
      expect(mockDoc.signedPdfUrl).toBeNull();
      expect(mockDocumentSave).toHaveBeenCalled();
    });

    it('should still attempt IPFS upload when signedDocumentUrl is missing and STORE_SIGNED_DOCS is true', async () => {
      process.env.STORE_SIGNED_DOCS = 'true';
      process.env.PINATA_API_KEY = 'test_pinata_key';
      process.env.PINATA_SECRET_API_KEY = 'test_pinata_secret';

      const mockDoc = createMockDocument();
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);
      userMock.findById.mockResolvedValue(null);

      // The handler downloads by documentId, not by URL
      opensignServiceMock.downloadSignedDocument.mockResolvedValue(
        Buffer.from('pdf-content')
      );

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc'
      };

      await postWebhook(app, payload).expect(200);

      // IPFS upload is still attempted since it downloads by documentId
      expect(opensignServiceMock.downloadSignedDocument).toHaveBeenCalledWith('opensign_abc');
      expect(mockDoc.status).toBe('signed');
      expect(mockDocumentSave).toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // Edge cases
  // ------------------------------------------------------------------
  describe('error handling', () => {
    it('should return 500 when JSON parsing fails', async () => {
      const response = await postWebhook(app, 'not valid json').expect(500);

      expect(response.body).toEqual({ error: 'Webhook processing failed' });
    });

    it('should return 200 even when save() fails (error caught internally)', async () => {
      const mockDoc = createMockDocument();
      mockDoc.save = jest.fn().mockRejectedValue(new Error('DB write failed'));
      legalDocumentMock.findOne.mockResolvedValue(mockDoc);

      const payload = {
        event: 'document.completed',
        documentId: 'opensign_abc',
        signedDocumentUrl: 'https://opensign.example.com/signed.pdf'
      };

      // handleDocumentCompleted has its own try-catch so the outer
      // handler still returns 200 { received: true }
      const response = await postWebhook(app, payload).expect(200);

      expect(response.body).toEqual({ received: true });
      expect(loggerMock.error).toHaveBeenCalledWith(
        'Failed to handle document completed event',
        expect.objectContaining({ error: 'DB write failed' })
      );
    });
  });
});
