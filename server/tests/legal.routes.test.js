import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// --- Test fixtures ---
const TEST_USER_ID = '507f1f77bcf86cd799439011';
const TEST_DOC_ID = '507f1f77bcf86cd799439022';
const TEST_CONTRACT_ADDRESS = '0xAbC1230000000000000000000000000000000001';

const testUser = {
  _id: TEST_USER_ID,
  email: 'test@heir.es',
  wallets: [{ address: '0xabc1230000000000000000000000000000000099' }]
};

// --- Mock factories ---
const legalDocumentMock = {
  find: jest.fn(),
  findOne: jest.fn(),
  updateOne: jest.fn()
};
// Make the mock callable as a constructor
const LegalDocumentConstructor = jest.fn();

const estateLinkMock = {
  find: jest.fn(),
  findOneAndUpdate: jest.fn(),
  deleteOne: jest.fn(),
  deleteMany: jest.fn()
};

const deployedContractMock = {
  findOne: jest.fn()
};

const opensignServiceMock = {
  uploadDocument: jest.fn(),
  sendForSignature: jest.fn(),
  getDocumentStatus: jest.fn(),
  downloadSignedDocument: jest.fn(),
  cancelSignatureRequest: jest.fn(),
  resendToSigner: jest.fn()
};

const generateWillPDFMock = jest.fn();
const generateTrustPDFMock = jest.fn();
const generatePOAPDFMock = jest.fn();
const generateHealthcarePDFMock = jest.fn();
const generateHIPAAPDFMock = jest.fn();
const generateDigitalAssetListPDFMock = jest.fn();
const generateBeneficiaryDesignationsPDFMock = jest.fn();
const generatePODTODPDFMock = jest.fn();
const generateLetterOfIntentPDFMock = jest.fn();
const generateEthicalWillPDFMock = jest.fn();
const generateGiftsMemoriesPDFMock = jest.fn();

// --- Register mocks before importing routes ---
jest.unstable_mockModule('../middleware/auth.js', () => ({
  verifyAuth: (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader !== 'Bearer test-token') {
      return res.status(401).json({ error: 'No authentication token provided' });
    }
    req.user = { ...testUser };
    next();
  }
}));

jest.unstable_mockModule('../models/LegalDocument.js', () => {
  // Constructor returns a saveable doc instance
  const MockModel = function (data) {
    const instance = { ...data, _id: TEST_DOC_ID, save: jest.fn().mockResolvedValue(true), deleteOne: jest.fn().mockResolvedValue(true), previousVersions: [], version: 1, linkedContracts: [] };
    LegalDocumentConstructor(data);
    return instance;
  };
  Object.assign(MockModel, legalDocumentMock);
  return { default: MockModel };
});

jest.unstable_mockModule('../models/EstateLink.js', () => ({ default: estateLinkMock }));
jest.unstable_mockModule('../models/DeployedContract.js', () => ({ DeployedContract: deployedContractMock }));
jest.unstable_mockModule('../services/opensignService.js', () => ({ default: opensignServiceMock }));

jest.unstable_mockModule('../generators/legal/will.js', () => ({ generateWillPDF: generateWillPDFMock }));
jest.unstable_mockModule('../generators/legal/trust.js', () => ({ generateTrustPDF: generateTrustPDFMock }));
jest.unstable_mockModule('../generators/legal/poa.js', () => ({ generatePOAPDF: generatePOAPDFMock }));
jest.unstable_mockModule('../generators/legal/healthcare.js', () => ({ generateHealthcarePDF: generateHealthcarePDFMock }));
jest.unstable_mockModule('../generators/legal/hipaa.js', () => ({ generateHIPAAPDF: generateHIPAAPDFMock }));
jest.unstable_mockModule('../generators/legal/digitalAssetList.js', () => ({ generateDigitalAssetListPDF: generateDigitalAssetListPDFMock }));
jest.unstable_mockModule('../generators/legal/beneficiaryDesignations.js', () => ({ generateBeneficiaryDesignationsPDF: generateBeneficiaryDesignationsPDFMock }));
jest.unstable_mockModule('../generators/legal/podTod.js', () => ({ generatePODTODPDF: generatePODTODPDFMock }));
jest.unstable_mockModule('../generators/legal/letterOfIntent.js', () => ({ generateLetterOfIntentPDF: generateLetterOfIntentPDFMock }));
jest.unstable_mockModule('../generators/legal/ethicalWill.js', () => ({ generateEthicalWillPDF: generateEthicalWillPDFMock }));
jest.unstable_mockModule('../generators/legal/giftsMemories.js', () => ({ generateGiftsMemoriesPDF: generateGiftsMemoriesPDFMock }));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  })
}));

// ========================
// Test suite
// ========================
describe('Legal Routes', () => {
  let app;

  beforeEach(async () => {
    jest.clearAllMocks();

    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    const module = await import('../routes/legal.js');
    app.use('/api/legal', module.default);
  });

  // Helper: authenticated request
  const auth = (req) => req.set('Authorization', 'Bearer test-token');

  // -------------------------------------------------------
  // GET /api/legal/documents
  // -------------------------------------------------------
  describe('GET /api/legal/documents', () => {
    it('should return 401 without auth', async () => {
      await request(app).get('/api/legal/documents').expect(401);
    });

    it('should return documents for the authenticated user', async () => {
      const mockDocs = [
        { _id: 'doc1', type: 'will', name: 'My Will', status: 'draft', createdAt: new Date(), updatedAt: new Date(), signedAt: null }
      ];
      legalDocumentMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          select: jest.fn().mockResolvedValue(mockDocs)
        })
      });
      estateLinkMock.find.mockResolvedValue([]);

      const res = await auth(request(app).get('/api/legal/documents')).expect(200);

      expect(res.body.documents).toHaveLength(1);
      expect(res.body.documents[0].type).toBe('will');
      expect(legalDocumentMock.find).toHaveBeenCalledWith({ userId: TEST_USER_ID });
    });

    it('should include linked contracts in response', async () => {
      const mockDocs = [
        { _id: 'doc1', type: 'will', name: 'My Will', status: 'draft', createdAt: new Date(), updatedAt: new Date(), signedAt: null }
      ];
      legalDocumentMock.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          select: jest.fn().mockResolvedValue(mockDocs)
        })
      });
      estateLinkMock.find.mockResolvedValue([
        { documentId: { toString: () => 'doc1' }, contractAddress: '0xabc' }
      ]);

      const res = await auth(request(app).get('/api/legal/documents')).expect(200);

      expect(res.body.documents[0].linkedContracts).toContain('0xabc');
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/generate
  // -------------------------------------------------------
  describe('POST /api/legal/generate', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .post('/api/legal/generate')
        .send({ type: 'will', formData: {} })
        .expect(401);
    });

    it('should return 400 when type is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/generate').send({ formData: { name: 'Test' } })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 400 when formData is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/generate').send({ type: 'will' })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 400 for invalid document type', async () => {
      const res = await auth(
        request(app).post('/api/legal/generate').send({ type: 'invalid_type', formData: {} })
      ).expect(400);

      expect(res.body.error).toMatch(/invalid/i);
    });

    it('should generate a will document successfully', async () => {
      generateWillPDFMock.mockResolvedValue('https://cdn.heir.es/will-123.pdf');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'will',
          formData: { name: 'My Last Will', testator: { firstName: 'John' } },
          jurisdiction: 'us'
        })
      ).expect(200);

      expect(res.body.documentId).toBe(TEST_DOC_ID);
      expect(res.body.pdfUrl).toBe('https://cdn.heir.es/will-123.pdf');
      expect(generateWillPDFMock).toHaveBeenCalled();
    });

    it('should generate a trust document successfully', async () => {
      generateTrustPDFMock.mockResolvedValue('https://cdn.heir.es/trust-123.pdf');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'trust',
          formData: { name: 'Family Trust' },
          jurisdiction: 'us'
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('https://cdn.heir.es/trust-123.pdf');
      expect(generateTrustPDFMock).toHaveBeenCalled();
    });

    it('should generate a POA document successfully', async () => {
      generatePOAPDFMock.mockResolvedValue('https://cdn.heir.es/poa-123.pdf');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'poa',
          formData: { name: 'My POA' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('https://cdn.heir.es/poa-123.pdf');
    });

    it('should generate a healthcare directive document successfully', async () => {
      generateHealthcarePDFMock.mockResolvedValue('https://cdn.heir.es/hd-123.pdf');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'healthcare_directive',
          formData: { name: 'Healthcare Directive' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('https://cdn.heir.es/hd-123.pdf');
    });

    it('should generate a HIPAA release document', async () => {
      generateHIPAAPDFMock.mockResolvedValue('data:application/pdf;base64,abc');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'hipaa',
          formData: { name: 'HIPAA Release', patient: { firstName: 'Test' } }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,abc');
      expect(generateHIPAAPDFMock).toHaveBeenCalled();
    });

    it('should generate a digital asset list document', async () => {
      generateDigitalAssetListPDFMock.mockResolvedValue('data:application/pdf;base64,def');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'digital-asset-list',
          formData: { name: 'Digital Assets' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,def');
      expect(generateDigitalAssetListPDFMock).toHaveBeenCalled();
    });

    it('should generate a beneficiary designations document', async () => {
      generateBeneficiaryDesignationsPDFMock.mockResolvedValue('data:application/pdf;base64,ghi');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'beneficiary-designations',
          formData: { name: 'Beneficiaries' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,ghi');
      expect(generateBeneficiaryDesignationsPDFMock).toHaveBeenCalled();
    });

    it('should generate a POD/TOD document', async () => {
      generatePODTODPDFMock.mockResolvedValue('data:application/pdf;base64,jkl');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'pod-tod',
          formData: { name: 'POD/TOD' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,jkl');
      expect(generatePODTODPDFMock).toHaveBeenCalled();
    });

    it('should generate a letter of intent document', async () => {
      generateLetterOfIntentPDFMock.mockResolvedValue('data:application/pdf;base64,mno');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'letter-of-intent',
          formData: { name: 'Letter' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,mno');
      expect(generateLetterOfIntentPDFMock).toHaveBeenCalled();
    });

    it('should generate an ethical will document', async () => {
      generateEthicalWillPDFMock.mockResolvedValue('data:application/pdf;base64,pqr');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'ethical-will',
          formData: { name: 'Ethical Will' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,pqr');
      expect(generateEthicalWillPDFMock).toHaveBeenCalled();
    });

    it('should generate a gifts and memories document', async () => {
      generateGiftsMemoriesPDFMock.mockResolvedValue('data:application/pdf;base64,stu');

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'gifts-memories',
          formData: { name: 'Gifts List' }
        })
      ).expect(200);

      expect(res.body.pdfUrl).toBe('data:application/pdf;base64,stu');
      expect(generateGiftsMemoriesPDFMock).toHaveBeenCalled();
    });

    it('should include estateId when provided', async () => {
      generateHIPAAPDFMock.mockResolvedValue('data:application/pdf;base64,abc');

      await auth(
        request(app).post('/api/legal/generate').send({
          type: 'hipaa',
          formData: { name: 'HIPAA' },
          estateId: '507f1f77bcf86cd799439033'
        })
      ).expect(200);

      // Verify the constructor received estateId
      const constructorCall = LegalDocumentConstructor.mock.calls[LegalDocumentConstructor.mock.calls.length - 1][0];
      expect(constructorCall.estateId).toBe('507f1f77bcf86cd799439033');
    });

    it('should still save document when PDF generation fails', async () => {
      generateWillPDFMock.mockRejectedValue(new Error('PDF engine down'));

      const res = await auth(
        request(app).post('/api/legal/generate').send({
          type: 'will',
          formData: { name: 'Test Will' }
        })
      ).expect(200);

      // Document saved, but no pdfUrl
      expect(res.body.documentId).toBe(TEST_DOC_ID);
      expect(res.body.pdfUrl).toBeNull();
    });
  });

  // -------------------------------------------------------
  // PUT /api/legal/documents/:id
  // -------------------------------------------------------
  describe('PUT /api/legal/documents/:id', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .put(`/api/legal/documents/${TEST_DOC_ID}`)
        .send({ formData: {} })
        .expect(401);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      const res = await auth(
        request(app).put(`/api/legal/documents/${TEST_DOC_ID}`).send({ formData: { name: 'Updated' } })
      ).expect(404);

      expect(res.body.error).toMatch(/not found/i);
    });

    it('should return 400 when editing a signed document', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'signed',
        previousVersions: [],
        save: jest.fn()
      });

      const res = await auth(
        request(app).put(`/api/legal/documents/${TEST_DOC_ID}`).send({ formData: { name: 'Updated' } })
      ).expect(400);

      expect(res.body.error).toMatch(/signed/i);
    });

    it('should update a draft document successfully', async () => {
      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        type: 'will',
        status: 'draft',
        data: { name: 'Old' },
        pdfUrl: 'old-url',
        jurisdiction: 'us',
        version: 1,
        previousVersions: [],
        updatedAt: new Date(),
        save: saveMock
      });
      generateWillPDFMock.mockResolvedValue('https://cdn.heir.es/will-updated.pdf');

      const res = await auth(
        request(app).put(`/api/legal/documents/${TEST_DOC_ID}`).send({ formData: { name: 'Updated Will' } })
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.version).toBe(2);
      expect(saveMock).toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------
  // DELETE /api/legal/documents/:id
  // -------------------------------------------------------
  describe('DELETE /api/legal/documents/:id', () => {
    it('should return 401 without auth', async () => {
      await request(app).delete(`/api/legal/documents/${TEST_DOC_ID}`).expect(401);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      await auth(request(app).delete(`/api/legal/documents/${TEST_DOC_ID}`)).expect(404);
    });

    it('should return 400 when deleting a signed document', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'signed'
      });

      const res = await auth(
        request(app).delete(`/api/legal/documents/${TEST_DOC_ID}`)
      ).expect(400);

      expect(res.body.error).toMatch(/signed/i);
    });

    it('should return 400 when deleting a filed document', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'filed'
      });

      const res = await auth(
        request(app).delete(`/api/legal/documents/${TEST_DOC_ID}`)
      ).expect(400);

      expect(res.body.error).toMatch(/signed/i);
    });

    it('should delete a draft document and its links', async () => {
      const deleteOneMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'draft',
        deleteOne: deleteOneMock
      });
      estateLinkMock.deleteMany.mockResolvedValue({ deletedCount: 1 });

      const res = await auth(
        request(app).delete(`/api/legal/documents/${TEST_DOC_ID}`)
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(estateLinkMock.deleteMany).toHaveBeenCalledWith({ documentId: TEST_DOC_ID });
      expect(deleteOneMock).toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/sign
  // -------------------------------------------------------
  describe('POST /api/legal/sign', () => {
    const signPayload = {
      documentId: TEST_DOC_ID,
      signers: [{ email: 'signer@heir.es', name: 'Jane Doe', role: 'signer' }]
    };

    it('should return 401 without auth', async () => {
      await request(app).post('/api/legal/sign').send(signPayload).expect(401);
    });

    it('should return 400 when documentId is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/sign').send({ signers: [{ email: 'a@b.com', name: 'A' }] })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 400 when signers is empty', async () => {
      const res = await auth(
        request(app).post('/api/legal/sign').send({ documentId: TEST_DOC_ID, signers: [] })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      await auth(
        request(app).post('/api/legal/sign').send(signPayload)
      ).expect(404);
    });

    it('should return 400 if document is not in draft status', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'pending_signature',
        save: jest.fn()
      });

      const res = await auth(
        request(app).post('/api/legal/sign').send(signPayload)
      ).expect(400);

      expect(res.body.error).toMatch(/already sent/i);
    });

    it('should send document for signature successfully (no OpenSign key)', async () => {
      const originalKey = process.env.OPENSIGN_API_KEY;
      delete process.env.OPENSIGN_API_KEY;

      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        type: 'will',
        name: 'My Will',
        status: 'draft',
        pdfUrl: 'https://cdn.heir.es/will.pdf',
        data: {},
        jurisdiction: 'us',
        signers: [],
        save: saveMock
      });

      const res = await auth(
        request(app).post('/api/legal/sign').send(signPayload)
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(saveMock).toHaveBeenCalled();

      // Restore
      if (originalKey) process.env.OPENSIGN_API_KEY = originalKey;
    });
  });

  // -------------------------------------------------------
  // GET /api/legal/status/:id
  // -------------------------------------------------------
  describe('GET /api/legal/status/:id', () => {
    it('should return 401 without auth', async () => {
      await request(app).get(`/api/legal/status/${TEST_DOC_ID}`).expect(401);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      await auth(request(app).get(`/api/legal/status/${TEST_DOC_ID}`)).expect(404);
    });

    it('should return status for a document', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'pending_signature',
        signedAt: null,
        signers: [{ email: 'signer@heir.es', name: 'Jane', status: 'pending' }],
        opensignDocumentId: null,
        save: jest.fn()
      });

      const res = await auth(
        request(app).get(`/api/legal/status/${TEST_DOC_ID}`)
      ).expect(200);

      expect(res.body.status).toBe('pending_signature');
      expect(res.body.signers).toHaveLength(1);
    });

    it('should check OpenSign API when opensignDocumentId is present', async () => {
      const originalKey = process.env.OPENSIGN_API_KEY;
      process.env.OPENSIGN_API_KEY = 'test-key';

      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        status: 'pending_signature',
        signedAt: null,
        signers: [{ email: 'signer@heir.es', name: 'Jane', status: 'pending' }],
        opensignDocumentId: 'os-doc-123',
        save: saveMock
      });

      opensignServiceMock.getDocumentStatus.mockResolvedValue({
        status: 'signed',
        completedAt: new Date(),
        signers: [{ email: 'signer@heir.es', status: 'signed', signedAt: new Date() }]
      });

      const res = await auth(
        request(app).get(`/api/legal/status/${TEST_DOC_ID}`)
      ).expect(200);

      expect(res.body.status).toBe('signed');
      expect(opensignServiceMock.getDocumentStatus).toHaveBeenCalledWith('os-doc-123');

      if (originalKey) process.env.OPENSIGN_API_KEY = originalKey;
      else delete process.env.OPENSIGN_API_KEY;
    });
  });

  // -------------------------------------------------------
  // GET /api/legal/preview/:id
  // -------------------------------------------------------
  describe('GET /api/legal/preview/:id', () => {
    it('should return 401 without auth', async () => {
      await request(app).get(`/api/legal/preview/${TEST_DOC_ID}`).expect(401);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      await auth(request(app).get(`/api/legal/preview/${TEST_DOC_ID}`)).expect(404);
    });

    it('should return existing pdfUrl when available', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        pdfUrl: 'https://cdn.heir.es/existing.pdf',
        save: jest.fn()
      });

      const res = await auth(
        request(app).get(`/api/legal/preview/${TEST_DOC_ID}`)
      ).expect(200);

      expect(res.body.previewUrl).toBe('https://cdn.heir.es/existing.pdf');
    });

    it('should generate preview if no pdfUrl exists', async () => {
      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        type: 'trust',
        pdfUrl: null,
        data: { name: 'Trust' },
        jurisdiction: 'us',
        save: saveMock
      });
      generateTrustPDFMock.mockResolvedValue('https://cdn.heir.es/trust-preview.pdf');

      const res = await auth(
        request(app).get(`/api/legal/preview/${TEST_DOC_ID}`)
      ).expect(200);

      expect(res.body.previewUrl).toBe('https://cdn.heir.es/trust-preview.pdf');
      expect(generateTrustPDFMock).toHaveBeenCalled();
      expect(saveMock).toHaveBeenCalled();
    });

    it('should return 500 if preview generation fails and no pdfUrl', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        type: 'will',
        pdfUrl: null,
        data: {},
        jurisdiction: 'us',
        save: jest.fn()
      });
      generateWillPDFMock.mockRejectedValue(new Error('PDF error'));

      await auth(request(app).get(`/api/legal/preview/${TEST_DOC_ID}`)).expect(500);
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/link
  // -------------------------------------------------------
  describe('POST /api/legal/link', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .post('/api/legal/link')
        .send({ documentId: TEST_DOC_ID, contractAddress: TEST_CONTRACT_ADDRESS })
        .expect(401);
    });

    it('should return 400 when documentId is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/link').send({ contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 400 when contractAddress is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/link').send({ documentId: TEST_DOC_ID })
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 404 if document not found', async () => {
      legalDocumentMock.findOne.mockResolvedValue(null);

      await auth(
        request(app).post('/api/legal/link').send({ documentId: TEST_DOC_ID, contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(404);
    });

    it('should return 404 if contract not found or not owned by user', async () => {
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        userId: TEST_USER_ID,
        linkedContracts: []
      });
      deployedContractMock.findOne.mockResolvedValue(null);

      const res = await auth(
        request(app).post('/api/legal/link').send({ documentId: TEST_DOC_ID, contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(404);

      expect(res.body.error).toMatch(/not found|not owned/i);
    });

    it('should normalize contract address to lowercase', async () => {
      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        userId: TEST_USER_ID,
        linkedContracts: { includes: jest.fn().mockReturnValue(false), push: jest.fn() },
        save: saveMock
      });
      deployedContractMock.findOne.mockResolvedValue({
        contractAddress: TEST_CONTRACT_ADDRESS.toLowerCase(),
        network: 'ethereum'
      });
      estateLinkMock.findOneAndUpdate.mockResolvedValue({ _id: 'link1' });

      const res = await auth(
        request(app).post('/api/legal/link').send({
          documentId: TEST_DOC_ID,
          contractAddress: TEST_CONTRACT_ADDRESS // Mixed case
        })
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.linkId).toBe('link1');

      // Verify the address was normalized in the DeployedContract query
      const callArgs = deployedContractMock.findOne.mock.calls[0][0];
      expect(callArgs.contractAddress.$regex).toBeDefined();
    });

    it('should link document to contract successfully', async () => {
      const pushMock = jest.fn();
      const saveMock = jest.fn().mockResolvedValue(true);
      legalDocumentMock.findOne.mockResolvedValue({
        _id: TEST_DOC_ID,
        type: 'will',
        name: 'My Will',
        userId: TEST_USER_ID,
        linkedContracts: { includes: jest.fn().mockReturnValue(false), push: pushMock },
        save: saveMock
      });
      deployedContractMock.findOne.mockResolvedValue({
        contractAddress: TEST_CONTRACT_ADDRESS.toLowerCase(),
        network: 'ethereum'
      });
      estateLinkMock.findOneAndUpdate.mockResolvedValue({ _id: 'link-new' });

      const res = await auth(
        request(app).post('/api/legal/link').send({
          documentId: TEST_DOC_ID,
          contractAddress: TEST_CONTRACT_ADDRESS,
          linkType: 'supplementary'
        })
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(estateLinkMock.findOneAndUpdate).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith(TEST_CONTRACT_ADDRESS.toLowerCase());
      expect(saveMock).toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/unlink
  // -------------------------------------------------------
  describe('POST /api/legal/unlink', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .post('/api/legal/unlink')
        .send({ documentId: TEST_DOC_ID, contractAddress: TEST_CONTRACT_ADDRESS })
        .expect(401);
    });

    it('should return 404 if link not found', async () => {
      estateLinkMock.deleteOne.mockResolvedValue({ deletedCount: 0 });

      const res = await auth(
        request(app).post('/api/legal/unlink').send({ documentId: TEST_DOC_ID, contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(404);

      expect(res.body.error).toMatch(/not found/i);
    });

    it('should unlink document from contract successfully', async () => {
      estateLinkMock.deleteOne.mockResolvedValue({ deletedCount: 1 });
      legalDocumentMock.updateOne.mockResolvedValue({ modifiedCount: 1 });

      const res = await auth(
        request(app).post('/api/legal/unlink').send({
          documentId: TEST_DOC_ID,
          contractAddress: TEST_CONTRACT_ADDRESS
        })
      ).expect(200);

      expect(res.body.success).toBe(true);
      expect(legalDocumentMock.updateOne).toHaveBeenCalledWith(
        { _id: TEST_DOC_ID },
        { $pull: { linkedContracts: TEST_CONTRACT_ADDRESS } }
      );
    });
  });

  // -------------------------------------------------------
  // GET /api/legal/types/:jurisdiction
  // -------------------------------------------------------
  describe('GET /api/legal/types/:jurisdiction', () => {
    it('should return 401 without auth', async () => {
      await request(app).get('/api/legal/types/us').expect(401);
    });

    it('should return document types for a jurisdiction', async () => {
      const res = await auth(
        request(app).get('/api/legal/types/us')
      ).expect(200);

      expect(res.body.jurisdiction).toBe('us');
      expect(res.body.types).toHaveLength(4);
      const typeIds = res.body.types.map(t => t.id);
      expect(typeIds).toContain('will');
      expect(typeIds).toContain('trust');
      expect(typeIds).toContain('poa');
      expect(typeIds).toContain('healthcare_directive');
    });

    it('should include jurisdiction-specific notes', async () => {
      const res = await auth(
        request(app).get('/api/legal/types/us')
      ).expect(200);

      const willType = res.body.types.find(t => t.id === 'will');
      expect(willType.notes).toContain('state');
    });

    it('should apply Islamic inheritance rules for islamic jurisdiction', async () => {
      const res = await auth(
        request(app).get('/api/legal/types/islamic')
      ).expect(200);

      const willType = res.body.types.find(t => t.id === 'will');
      expect(willType.notes).toMatch(/sharia|1\/3/i);
    });

    it('should return default notes for unknown jurisdiction', async () => {
      const res = await auth(
        request(app).get('/api/legal/types/unknown')
      ).expect(200);

      expect(res.body.jurisdiction).toBe('unknown');
      expect(res.body.types).toHaveLength(4);
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/auto-populate
  // -------------------------------------------------------
  describe('POST /api/legal/auto-populate', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .post('/api/legal/auto-populate')
        .send({ contractAddress: TEST_CONTRACT_ADDRESS })
        .expect(401);
    });

    it('should return 400 when contractAddress is missing', async () => {
      const res = await auth(
        request(app).post('/api/legal/auto-populate').send({})
      ).expect(400);

      expect(res.body.error).toMatch(/required/i);
    });

    it('should return 400 for invalid documentType', async () => {
      const res = await auth(
        request(app).post('/api/legal/auto-populate').send({
          contractAddress: TEST_CONTRACT_ADDRESS,
          documentType: 'bogus'
        })
      ).expect(400);

      expect(res.body.error).toMatch(/invalid document type/i);
    });

    it('should return 404 if contract not found', async () => {
      deployedContractMock.findOne.mockResolvedValue(null);

      await auth(
        request(app).post('/api/legal/auto-populate').send({ contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(404);
    });

    it('should return pre-filled data from contract', async () => {
      deployedContractMock.findOne.mockResolvedValue({
        contractAddress: TEST_CONTRACT_ADDRESS.toLowerCase(),
        config: {
          beneficiaries: [
            { name: 'John Doe', sharePercent: '50' },
            { name: 'Jane Smith', sharePercent: '50' }
          ]
        }
      });

      const res = await auth(
        request(app).post('/api/legal/auto-populate').send({
          contractAddress: TEST_CONTRACT_ADDRESS,
          documentType: 'will'
        })
      ).expect(200);

      expect(res.body.beneficiaries).toHaveLength(2);
      expect(res.body.beneficiaries[0].firstName).toBe('John');
      expect(res.body.beneficiaries[0].lastName).toBe('Doe');
      expect(res.body.beneficiaries[0].percentage).toBe(50);
    });

    it('should verify ownership by matching user id', async () => {
      deployedContractMock.findOne.mockResolvedValue(null);

      await auth(
        request(app).post('/api/legal/auto-populate').send({ contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(404);

      // Verify the query included owner check
      const callArgs = deployedContractMock.findOne.mock.calls[0][0];
      expect(callArgs.owner).toBe(TEST_USER_ID);
      expect(callArgs.contractAddress).toBe(TEST_CONTRACT_ADDRESS.toLowerCase());
    });

    it('should allow auto-populate without documentType', async () => {
      deployedContractMock.findOne.mockResolvedValue({
        contractAddress: TEST_CONTRACT_ADDRESS.toLowerCase(),
        config: { beneficiaries: [] }
      });

      const res = await auth(
        request(app).post('/api/legal/auto-populate').send({ contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(200);

      expect(res.body.beneficiaries).toEqual([]);
    });

    it('should handle contract with no config gracefully', async () => {
      deployedContractMock.findOne.mockResolvedValue({
        contractAddress: TEST_CONTRACT_ADDRESS.toLowerCase(),
        config: null
      });

      const res = await auth(
        request(app).post('/api/legal/auto-populate').send({ contractAddress: TEST_CONTRACT_ADDRESS })
      ).expect(200);

      expect(res.body.beneficiaries).toEqual([]);
    });
  });

  // -------------------------------------------------------
  // POST /api/legal/documents/upload
  // -------------------------------------------------------
  describe('POST /api/legal/documents/upload', () => {
    it('should return 401 without auth', async () => {
      await request(app)
        .post('/api/legal/documents/upload')
        .attach('file', Buffer.from('fake-pdf'), 'test.pdf')
        .expect(401);
    });

    it('should return 400 when no file is uploaded', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .field('type', 'identity-verification')
      ).expect(400);

      expect(res.body.error).toMatch(/no file/i);
    });

    it('should return 400 when type is missing', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('%PDF-fake'), { filename: 'test.pdf', contentType: 'application/pdf' })
      ).expect(400);

      expect(res.body.error).toMatch(/type/i);
    });

    it('should return 400 for invalid document type', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('%PDF-fake'), { filename: 'test.pdf', contentType: 'application/pdf' })
          .field('type', 'totally_invalid')
      ).expect(400);

      expect(res.body.error).toMatch(/type/i);
    });

    it('should upload a PDF file for identity-verification type', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('%PDF-fake-content'), { filename: 'passport.pdf', contentType: 'application/pdf' })
          .field('type', 'identity-verification')
          .field('name', 'My Passport')
      ).expect(200);

      expect(res.body.documentId).toBe(TEST_DOC_ID);
      expect(res.body.source).toBe('uploaded');
      expect(res.body.isEncrypted).toBe(true);

      // Verify the document constructor was called with correct fields
      const lastCall = LegalDocumentConstructor.mock.calls[LegalDocumentConstructor.mock.calls.length - 1][0];
      expect(lastCall.type).toBe('identity-verification');
      expect(lastCall.source).toBe('uploaded');
      expect(lastCall.uploadedFileName).toBe('passport.pdf');
      expect(lastCall.isEncrypted).toBe(true);
    });

    it('should upload an image file for property-documents type', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('fake-jpeg'), { filename: 'deed.jpg', contentType: 'image/jpeg' })
          .field('type', 'property-documents')
      ).expect(200);

      expect(res.body.documentId).toBe(TEST_DOC_ID);
    });

    it('should include estateId when provided', async () => {
      const estateId = '507f1f77bcf86cd799439044';
      await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('%PDF-fake'), { filename: 'test.pdf', contentType: 'application/pdf' })
          .field('type', 'insurance-documents')
          .field('estateId', estateId)
      ).expect(200);

      const lastCall = LegalDocumentConstructor.mock.calls[LegalDocumentConstructor.mock.calls.length - 1][0];
      expect(lastCall.estateId).toBe(estateId);
    });

    it('should also accept generatable types for upload', async () => {
      const res = await auth(
        request(app)
          .post('/api/legal/documents/upload')
          .attach('file', Buffer.from('%PDF-existing-hipaa'), { filename: 'existing-hipaa.pdf', contentType: 'application/pdf' })
          .field('type', 'hipaa')
      ).expect(200);

      expect(res.body.documentId).toBe(TEST_DOC_ID);
    });
  });
});
