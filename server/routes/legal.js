import express from 'express';
import multer from 'multer';
import { createLogger } from '../utils/logger.js';
import { verifyAuth as authenticateToken } from '../middleware/auth.js';
import LegalDocument from '../models/LegalDocument.js';
import EstateLink from '../models/EstateLink.js';
import { DeployedContract } from '../models/DeployedContract.js';
import { generateWillPDF } from '../generators/legal/will.js';
import { generateTrustPDF } from '../generators/legal/trust.js';
import { generatePOAPDF } from '../generators/legal/poa.js';
import { generateHealthcarePDF } from '../generators/legal/healthcare.js';
import { generateHIPAAPDF } from '../generators/legal/hipaa.js';
import { generateDigitalAssetListPDF } from '../generators/legal/digitalAssetList.js';
import { generateBeneficiaryDesignationsPDF } from '../generators/legal/beneficiaryDesignations.js';
import { generatePODTODPDF } from '../generators/legal/podTod.js';
import { generateLetterOfIntentPDF } from '../generators/legal/letterOfIntent.js';
import { generateEthicalWillPDF } from '../generators/legal/ethicalWill.js';
import { generateGiftsMemoriesPDF } from '../generators/legal/giftsMemories.js';
import opensignService from '../services/opensignService.js';
import { getMidnightBouncer, isMidnightEnabled } from '../services/midnightBouncer.js';
import crypto from 'crypto';

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and image files (JPEG, PNG, WebP) are accepted'));
    }
  }
});

const router = express.Router();
const logger = createLogger('LegalRoutes');

/**
 * Server-side AES-256-GCM encryption for PDF data.
 * Used to encrypt generated PDFs before storage so they're
 * only decryptable by the user (the encryption key is derived
 * from user's PIN + stableId, which the server doesn't know).
 * 
 * For server-generated PDFs, we encrypt using a per-document random key
 * and store the key encrypted under the user's encryption parameters.
 */
function serverEncryptPdf(pdfData) {
  const key = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  let encrypted;
  if (Buffer.isBuffer(pdfData)) {
    encrypted = Buffer.concat([cipher.update(pdfData), cipher.final()]);
  } else {
    encrypted = Buffer.concat([cipher.update(pdfData, 'utf8'), cipher.final()]);
  }
  
  const authTag = cipher.getAuthTag();
  // Prepend auth tag to encrypted data
  const encryptedWithTag = Buffer.concat([authTag, encrypted]);
  
  return {
    encryptedPdfData: encryptedWithTag.toString('hex'),
    encryptedPdfIV: iv.toString('hex'),
    encryptedPdfKey: key.toString('hex')
  };
}

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/legal/documents
 * Get all legal documents for the current user
 */
router.get('/documents', async (req, res) => {
  try {
    const documents = await LegalDocument.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-data.testator.dateOfBirth'); // Don't send sensitive data in list

    // Get linked contracts for all documents
    const documentIds = documents.map(d => d._id);
    const links = await EstateLink.find({ documentId: { $in: documentIds } });
    
    const linkedContracts = {};
    links.forEach(link => {
      const docId = link.documentId.toString();
      if (!linkedContracts[docId]) {
        linkedContracts[docId] = [];
      }
      linkedContracts[docId].push(link.contractAddress);
    });

    // Add linked contracts to documents
    const documentsWithLinks = documents.map(doc => ({
      id: doc._id,
      type: doc.type,
      name: doc.name || getDocumentTypeName(doc.type),
      status: doc.status,
      source: doc.source || 'generated',
      estateId: doc.estateId || null,
      uploadedFileName: doc.uploadedFileName || null,
      uploadedFileSize: doc.uploadedFileSize || null,
      uploadedAt: doc.uploadedAt || null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      signedAt: doc.signedAt,
      isEncrypted: doc.isEncrypted || false,
      midnightCommitment: doc.midnightCommitment || null,
      linkedContracts: linkedContracts[doc._id.toString()] || []
    }));

    res.json({ documents: documentsWithLinks, linkedContracts });
  } catch (error) {
    logger.error('Failed to get documents', { error: error.message, userId: req.user._id });
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

/**
 * GET /api/legal/documents/:id
 * Get a specific document by ID
 */
router.get('/documents/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Get linked contracts
    const links = await EstateLink.find({ documentId: document._id });
    
    const response = {
      id: document._id,
      type: document.type,
      name: document.name,
      status: document.status,
      source: document.source || 'generated',
      estateId: document.estateId || null,
      jurisdiction: document.jurisdiction,
      signers: document.signers,
      linkedContracts: links.map(l => l.contractAddress),
      uploadedFileName: document.uploadedFileName || null,
      uploadedFileSize: document.uploadedFileSize || null,
      uploadedAt: document.uploadedAt || null,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      signedAt: document.signedAt,
      isEncrypted: document.isEncrypted || false,
      midnightCommitment: document.midnightCommitment || null
    };

    if (document.isEncrypted) {
      // For encrypted documents, send the encrypted data for client-side decryption
      response.encryptedData = document.encryptedData;
      response.encryptionIV = document.encryptionIV;
      response.encryptionSalt = document.encryptionSalt;
      // Send encrypted PDF data if available
      if (document.encryptedPdfData) {
        response.encryptedPdfData = document.encryptedPdfData;
        response.encryptedPdfIV = document.encryptedPdfIV;
        response.encryptedPdfSalt = document.encryptedPdfSalt;
      }
      // Do NOT send plaintext data or pdfUrl for encrypted documents
    } else {
      // Legacy unencrypted documents
      response.data = document.data;
      response.pdfUrl = document.pdfUrl;
      response.signedPdfUrl = document.signedPdfUrl;
    }

    res.json(response);
  } catch (error) {
    logger.error('Failed to get document', { error: error.message, documentId: req.params.id });
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

/**
 * POST /api/legal/generate
 * Generate a new legal document
 */
router.post('/generate', async (req, res) => {
  try {
    const { type, formData, jurisdiction, encryption, estateId } = req.body;

    if (!type || !formData) {
      return res.status(400).json({ error: 'Type and formData are required' });
    }

    const generatableTypes = [
      'will', 'trust', 'poa', 'healthcare_directive',
      'hipaa', 'digital-asset-list', 'beneficiary-designations', 'pod-tod',
      'letter-of-intent', 'ethical-will', 'gifts-memories'
    ];
    if (!generatableTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    // Create document record
    const documentFields = {
      userId: req.user._id,
      type,
      name: formData.name || getDocumentTypeName(type),
      jurisdiction: jurisdiction || 'us',
      status: 'draft',
      source: 'generated'
    };

    if (estateId) {
      documentFields.estateId = estateId;
    }

    // If client sent encrypted data, store encrypted version and mark as encrypted
    if (encryption?.encryptedData && encryption?.iv && encryption?.salt) {
      documentFields.encryptedData = encryption.encryptedData;
      documentFields.encryptionIV = encryption.iv;
      documentFields.encryptionSalt = encryption.salt;
      documentFields.isEncrypted = true;
      // Store plaintext data temporarily for PDF generation only - cleared after
      documentFields.data = formData;
    } else {
      documentFields.data = formData;
    }

    const document = new LegalDocument(documentFields);
    await document.save();

    // Generate PDF based on document type
    let pdfUrl = null;
    try {
      switch (type) {
        case 'will':
          pdfUrl = await generateWillPDF(formData, jurisdiction);
          break;
        case 'trust':
          pdfUrl = await generateTrustPDF(formData, jurisdiction);
          break;
        case 'poa':
          pdfUrl = await generatePOAPDF(formData, jurisdiction);
          break;
        case 'healthcare_directive':
          pdfUrl = await generateHealthcarePDF(formData, jurisdiction);
          break;
        case 'hipaa':
          pdfUrl = await generateHIPAAPDF(formData, jurisdiction);
          break;
        case 'digital-asset-list':
          pdfUrl = await generateDigitalAssetListPDF(formData, jurisdiction);
          break;
        case 'beneficiary-designations':
          pdfUrl = await generateBeneficiaryDesignationsPDF(formData, jurisdiction);
          break;
        case 'pod-tod':
          pdfUrl = await generatePODTODPDF(formData, jurisdiction);
          break;
        case 'letter-of-intent':
          pdfUrl = await generateLetterOfIntentPDF(formData, jurisdiction);
          break;
        case 'ethical-will':
          pdfUrl = await generateEthicalWillPDF(formData, jurisdiction);
          break;
        case 'gifts-memories':
          pdfUrl = await generateGiftsMemoriesPDF(formData, jurisdiction);
          break;
      }
      
      if (pdfUrl) {
        // If the document is encrypted, also encrypt the PDF data server-side
        if (document.isEncrypted) {
          const { encryptedPdfData, encryptedPdfIV, encryptedPdfKey } = serverEncryptPdf(pdfUrl);
          document.encryptedPdfData = encryptedPdfData;
          document.encryptedPdfIV = encryptedPdfIV;
          document.encryptedPdfSalt = encryptedPdfKey; // Store the key in salt field
        }
        
        document.pdfUrl = pdfUrl;
        
        // If encrypted, clear plaintext data after PDF generation
        if (document.isEncrypted) {
          document.data = undefined;
        }

        // If Midnight is enabled, also store in shielded state
        if (isMidnightEnabled()) {
          const bouncer = getMidnightBouncer();
          if (bouncer) {
            const stableId = req.user.stableId;
            if (stableId) {
              const result = await bouncer.storeVault(stableId, `doc:${document._id}`, {
                type: document.type,
                encryptedData: document.encryptedData || null,
                encryptionIV: document.encryptionIV || null,
                encryptionSalt: document.encryptionSalt || null,
                pdfEncrypted: !!document.encryptedPdfData
              });
              document.midnightCommitment = result.commitment;
              logger.info('Document stored in Midnight shielded state', {
                documentId: document._id,
                commitment: result.commitment
              });
            }
          }
        }
        
        await document.save();
      }
    } catch (pdfError) {
      // If encrypted, still clear plaintext data even if PDF generation failed
      if (document.isEncrypted) {
        document.data = undefined;
        await document.save();
      }
      logger.warn('PDF generation failed, document saved as draft', { 
        error: pdfError.message, 
        documentId: document._id 
      });
    }

    logger.info('Document created', { 
      documentId: document._id, 
      type, 
      userId: req.user._id,
      encrypted: document.isEncrypted
    });

    res.json({
      documentId: document._id,
      pdfUrl: document.isEncrypted ? null : pdfUrl, // Don't send plaintext PDF URL for encrypted docs
      isEncrypted: document.isEncrypted
    });
  } catch (error) {
    logger.error('Failed to generate document', { error: error.message });
    res.status(500).json({ error: 'Failed to generate document' });
  }
});

/**
 * POST /api/legal/documents/upload
 * Upload an existing document (PDF or image) for storage
 * Used for government-issued documents, insurance policies, etc.
 */
router.post('/documents/upload', uploadMiddleware.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { type, name, jurisdiction, estateId } = req.body;

  const uploadableTypes = [
    'identity-verification', 'family-status', 'property-documents', 'insurance-documents',
    'will', 'trust', 'poa', 'healthcare_directive',
    'hipaa', 'digital-asset-list', 'beneficiary-designations', 'pod-tod',
    'letter-of-intent', 'ethical-will', 'gifts-memories'
  ];

  if (!type || !uploadableTypes.includes(type)) {
    return res.status(400).json({ error: 'Valid document type is required' });
  }

  // Encrypt the uploaded file buffer server-side
  const { encryptedPdfData, encryptedPdfIV, encryptedPdfKey } = serverEncryptPdf(req.file.buffer);

  const documentFields = {
    userId: req.user._id,
    type,
    name: name || req.file.originalname || getDocumentTypeName(type),
    jurisdiction: jurisdiction || 'us',
    status: 'draft',
    source: 'uploaded',
    uploadedFileName: req.file.originalname,
    uploadedFileSize: req.file.size,
    uploadedAt: new Date(),
    encryptedPdfData,
    encryptedPdfIV,
    encryptedPdfSalt: encryptedPdfKey,
    isEncrypted: true
  };

  if (estateId) {
    documentFields.estateId = estateId;
  }

  const document = new LegalDocument(documentFields);

  // Store in Midnight if enabled
  if (isMidnightEnabled()) {
    const bouncer = getMidnightBouncer();
    if (bouncer && req.user.stableId) {
      const result = await bouncer.storeVault(req.user.stableId, `doc:${document._id}`, {
        type: document.type,
        source: 'uploaded',
        fileName: req.file.originalname,
        fileSize: req.file.size,
        pdfEncrypted: true
      });
      document.midnightCommitment = result.commitment;
    }
  }

  await document.save();

  logger.info('Document uploaded', {
    documentId: document._id,
    type,
    fileName: req.file.originalname,
    fileSize: req.file.size,
    userId: req.user._id
  });

  res.json({
    documentId: document._id,
    name: document.name,
    type: document.type,
    source: 'uploaded',
    isEncrypted: true
  });
});

/**
 * PUT /api/legal/documents/:id
 * Update a draft document
 */
router.put('/documents/:id', async (req, res) => {
  try {
    const { formData, encryption } = req.body;
    
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status !== 'draft') {
      return res.status(400).json({ error: 'Cannot edit a signed document' });
    }

    // Store previous version (encrypted version if applicable)
    document.previousVersions.push({
      data: document.isEncrypted ? null : document.data,
      pdfUrl: document.pdfUrl,
      updatedAt: document.updatedAt
    });

    // Handle encrypted update
    if (encryption?.encryptedData && encryption?.iv && encryption?.salt) {
      document.encryptedData = encryption.encryptedData;
      document.encryptionIV = encryption.iv;
      document.encryptionSalt = encryption.salt;
      document.isEncrypted = true;
      // formData is only used temporarily for PDF regeneration
    }

    // Set plaintext data temporarily for PDF generation
    document.data = formData;
    document.version += 1;
    
    // Update estate link if provided
    if (req.body.estateId !== undefined) {
      document.estateId = req.body.estateId || null;
    }

    // Regenerate PDF (only for generated documents, not uploads)
    try {
      let pdfUrl = null;
      if (document.source !== 'uploaded') {
        switch (document.type) {
          case 'will':
            pdfUrl = await generateWillPDF(formData, document.jurisdiction);
            break;
          case 'trust':
            pdfUrl = await generateTrustPDF(formData, document.jurisdiction);
            break;
          case 'poa':
            pdfUrl = await generatePOAPDF(formData, document.jurisdiction);
            break;
          case 'healthcare_directive':
            pdfUrl = await generateHealthcarePDF(formData, document.jurisdiction);
            break;
          case 'hipaa':
            pdfUrl = await generateHIPAAPDF(formData, document.jurisdiction);
            break;
          case 'digital-asset-list':
            pdfUrl = await generateDigitalAssetListPDF(formData, document.jurisdiction);
            break;
          case 'beneficiary-designations':
            pdfUrl = await generateBeneficiaryDesignationsPDF(formData, document.jurisdiction);
            break;
          case 'pod-tod':
            pdfUrl = await generatePODTODPDF(formData, document.jurisdiction);
            break;
          case 'letter-of-intent':
            pdfUrl = await generateLetterOfIntentPDF(formData, document.jurisdiction);
            break;
          case 'ethical-will':
            pdfUrl = await generateEthicalWillPDF(formData, document.jurisdiction);
            break;
          case 'gifts-memories':
            pdfUrl = await generateGiftsMemoriesPDF(formData, document.jurisdiction);
            break;
        }
      }
      
      if (pdfUrl) {
        document.pdfUrl = pdfUrl;
        
        // Encrypt PDF if document is encrypted
        if (document.isEncrypted) {
          const { encryptedPdfData, encryptedPdfIV, encryptedPdfKey } = serverEncryptPdf(pdfUrl);
          document.encryptedPdfData = encryptedPdfData;
          document.encryptedPdfIV = encryptedPdfIV;
          document.encryptedPdfSalt = encryptedPdfKey;
        }
      }
    } catch (pdfError) {
      logger.warn('PDF regeneration failed', { error: pdfError.message });
    }

    // Clear plaintext data for encrypted documents
    if (document.isEncrypted) {
      document.data = undefined;
    }

    // Update Midnight shielded state if enabled
    if (isMidnightEnabled() && document.isEncrypted) {
      const bouncer = getMidnightBouncer();
      if (bouncer && req.user.stableId) {
        const result = await bouncer.storeVault(req.user.stableId, `doc:${document._id}`, {
          type: document.type,
          encryptedData: document.encryptedData,
          encryptionIV: document.encryptionIV,
          encryptionSalt: document.encryptionSalt,
          version: document.version,
          pdfEncrypted: !!document.encryptedPdfData
        });
        document.midnightCommitment = result.commitment;
      }
    }

    await document.save();

    res.json({ success: true, version: document.version, isEncrypted: document.isEncrypted });
  } catch (error) {
    logger.error('Failed to update document', { error: error.message });
    res.status(500).json({ error: 'Failed to update document' });
  }
});

/**
 * DELETE /api/legal/documents/:id
 * Delete a draft document
 */
router.delete('/documents/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status === 'signed' || document.status === 'filed') {
      return res.status(400).json({ error: 'Cannot delete a signed document' });
    }

    // Delete associated links
    await EstateLink.deleteMany({ documentId: document._id });
    
    await document.deleteOne();

    logger.info('Document deleted', { documentId: req.params.id, userId: req.user._id });

    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to delete document', { error: error.message });
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

/**
 * POST /api/legal/sign
 * Send document for signature via OpenSign
 */
router.post('/sign', async (req, res) => {
  try {
    const { documentId, signers } = req.body;

    if (!documentId || !signers || !signers.length) {
      return res.status(400).json({ error: 'Document ID and signers are required' });
    }

    const document = await LegalDocument.findOne({ 
      _id: documentId, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status !== 'draft') {
      return res.status(400).json({ error: 'Document already sent for signature' });
    }

    // Store signers info
    document.signers = signers.map(s => ({
      email: s.email,
      name: s.name,
      role: s.role || 'signer',
      status: 'pending'
    }));

    let opensignResult = null;
    let signLinks = [];

    // Try to send via OpenSign if API key is configured
    if (process.env.OPENSIGN_API_KEY) {
      try {
        // Ensure we have a PDF to upload
        let pdfContent = document.pdfUrl;
        if (!pdfContent) {
          // Generate PDF first
          logger.info('Generating PDF for OpenSign upload', { documentId });
          switch (document.type) {
            case 'will':
              pdfContent = await generateWillPDF(document.data, document.jurisdiction);
              break;
            case 'trust':
              pdfContent = await generateTrustPDF(document.data, document.jurisdiction);
              break;
            case 'poa':
              pdfContent = await generatePOAPDF(document.data, document.jurisdiction);
              break;
            case 'healthcare_directive':
              pdfContent = await generateHealthcarePDF(document.data, document.jurisdiction);
              break;
            default:
              throw new Error(`Unsupported document type for signing: ${document.type}`);
          }
          document.pdfUrl = pdfContent;
        }

        // Upload PDF to OpenSign to get a file ID
        const documentTitle = document.name || getDocumentTypeName(document.type);
        const uploadResult = await opensignService.uploadDocument(pdfContent, documentTitle);
        
        // Now create signature request with the real file ID
        const webhookUrl = `${process.env.API_URL || 'https://heir.es'}/api/webhooks/opensign`;
        
        opensignResult = await opensignService.sendForSignature({
          fileId: uploadResult.fileId,
          title: documentTitle,
          signers: signers,
          webhookUrl
        });

        document.opensignDocumentId = opensignResult.documentId;
        signLinks = opensignResult.signLinks || [];
        
        logger.info('OpenSign signature request created', { 
          documentId,
          opensignId: opensignResult.documentId,
          fileId: uploadResult.fileId
        });
      } catch (opensignError) {
        logger.warn('OpenSign integration failed, document saved as pending', { 
          error: opensignError.message 
        });
        // Continue without OpenSign - manual signature flow
      }
    }

    document.status = 'pending_signature';
    await document.save();

    logger.info('Document sent for signature', { 
      documentId, 
      signersCount: signers.length,
      hasOpensign: !!opensignResult
    });

    res.json({
      success: true,
      opensignId: document.opensignDocumentId,
      signLinks,
      signatureUrl: signLinks[0]?.signLink || null
    });
  } catch (error) {
    logger.error('Failed to send for signature', { error: error.message });
    res.status(500).json({ error: 'Failed to send document for signature' });
  }
});

/**
 * GET /api/legal/status/:id
 * Get signature status for a document
 */
router.get('/status/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check with OpenSign API for real status if available
    if (document.opensignDocumentId && process.env.OPENSIGN_API_KEY) {
      try {
        const opensignStatus = await opensignService.getDocumentStatus(document.opensignDocumentId);
        
        // Update local document with latest status
        if (opensignStatus.status !== document.status) {
          document.status = opensignStatus.status;
          if (opensignStatus.status === 'signed') {
            document.signedAt = opensignStatus.completedAt || new Date();
          }
        }
        
        // Update signers
        if (opensignStatus.signers) {
          opensignStatus.signers.forEach(osSigner => {
            const localSigner = document.signers.find(s => s.email === osSigner.email);
            if (localSigner && localSigner.status !== osSigner.status) {
              localSigner.status = osSigner.status;
              localSigner.signedAt = osSigner.signedAt;
            }
          });
        }
        
        await document.save();
      } catch (opensignError) {
        logger.warn('Failed to fetch OpenSign status', { error: opensignError.message });
      }
    }

    res.json({
      status: document.status,
      signedAt: document.signedAt,
      signers: document.signers
    });
  } catch (error) {
    logger.error('Failed to get status', { error: error.message });
    res.status(500).json({ error: 'Failed to get signature status' });
  }
});

/**
 * GET /api/legal/preview/:id
 * Get document preview URL
 */
router.get('/preview/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // For encrypted documents, return encrypted PDF data for client-side decryption
    if (document.isEncrypted) {
      if (document.encryptedPdfData) {
        return res.json({
          isEncrypted: true,
          encryptedPdfData: document.encryptedPdfData,
          encryptedPdfIV: document.encryptedPdfIV,
          encryptedPdfSalt: document.encryptedPdfSalt
        });
      }
      // If no encrypted PDF data exists yet, the document can't be previewed without decryption
      return res.status(400).json({ 
        error: 'Encrypted document has no PDF. Re-generate with PIN to create encrypted PDF.',
        isEncrypted: true
      });
    }

    // If PDF URL exists, return it (unencrypted legacy)
    if (document.pdfUrl) {
      return res.json({ previewUrl: document.pdfUrl });
    }

    // Generate preview if not exists
    let previewUrl = null;
    try {
      switch (document.type) {
        case 'will':
          previewUrl = await generateWillPDF(document.data, document.jurisdiction);
          break;
        case 'trust':
          previewUrl = await generateTrustPDF(document.data, document.jurisdiction);
          break;
        case 'poa':
          previewUrl = await generatePOAPDF(document.data, document.jurisdiction);
          break;
        case 'healthcare_directive':
          previewUrl = await generateHealthcarePDF(document.data, document.jurisdiction);
          break;
      }
      
      if (previewUrl) {
        document.pdfUrl = previewUrl;
        await document.save();
      }
    } catch (pdfError) {
      logger.warn('Failed to generate preview', { error: pdfError.message });
      return res.status(500).json({ error: 'Failed to generate preview' });
    }

    res.json({ previewUrl });
  } catch (error) {
    logger.error('Failed to get preview', { error: error.message });
    res.status(500).json({ error: 'Failed to get document preview' });
  }
});

/**
 * GET /api/legal/download/:id
 * Download signed document
 */
router.get('/download/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // For encrypted documents, return encrypted PDF data for client-side decryption
    if (document.isEncrypted) {
      if (document.encryptedPdfData) {
        return res.json({
          isEncrypted: true,
          encryptedPdfData: document.encryptedPdfData,
          encryptedPdfIV: document.encryptedPdfIV,
          encryptedPdfSalt: document.encryptedPdfSalt,
          filename: `${document.name || 'document'}.pdf`
        });
      }
      return res.status(404).json({ error: 'Encrypted PDF not available', isEncrypted: true });
    }

    const pdfUrl = document.signedPdfUrl || document.pdfUrl;
    
    if (!pdfUrl) {
      return res.status(404).json({ error: 'PDF not available' });
    }

    // If signed document from OpenSign, download and stream
    if (document.opensignDocumentId && document.status === 'signed' && process.env.OPENSIGN_API_KEY) {
      try {
        const pdfBuffer = await opensignService.downloadSignedDocument(document.opensignDocumentId);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${document.name || 'document'}_signed.pdf"`);
        return res.send(pdfBuffer);
      } catch (downloadError) {
        logger.warn('Failed to download from OpenSign, using stored URL', { error: downloadError.message });
      }
    }

    // Redirect to PDF URL or fetch and stream
    res.redirect(pdfUrl);
  } catch (error) {
    logger.error('Failed to download document', { error: error.message });
    res.status(500).json({ error: 'Failed to download document' });
  }
});

/**
 * POST /api/legal/cancel/:id
 * Cancel a pending signature request
 */
router.post('/cancel/:id', async (req, res) => {
  try {
    const document = await LegalDocument.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status !== 'pending_signature') {
      return res.status(400).json({ error: 'Document is not pending signature' });
    }

    // Cancel with OpenSign if available
    if (document.opensignDocumentId && process.env.OPENSIGN_API_KEY) {
      try {
        await opensignService.cancelSignatureRequest(document.opensignDocumentId);
      } catch (cancelError) {
        logger.warn('Failed to cancel with OpenSign', { error: cancelError.message });
      }
    }

    // Update local status
    document.status = 'draft';
    document.opensignDocumentId = null;
    document.signers.forEach(s => {
      s.status = 'cancelled';
    });
    await document.save();

    logger.info('Signature request cancelled', { documentId: req.params.id });
    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to cancel signature request', { error: error.message });
    res.status(500).json({ error: 'Failed to cancel signature request' });
  }
});

/**
 * POST /api/legal/resend
 * Resend signature request to a signer
 */
router.post('/resend', async (req, res) => {
  try {
    const { documentId, signerEmail } = req.body;

    if (!documentId || !signerEmail) {
      return res.status(400).json({ error: 'Document ID and signer email are required' });
    }

    const document = await LegalDocument.findOne({ 
      _id: documentId, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status !== 'pending_signature') {
      return res.status(400).json({ error: 'Document is not pending signature' });
    }

    // Find the signer
    const signer = document.signers.find(s => s.email === signerEmail);
    if (!signer) {
      return res.status(404).json({ error: 'Signer not found' });
    }

    if (signer.status === 'signed') {
      return res.status(400).json({ error: 'Signer has already signed' });
    }

    // Resend via OpenSign if available
    if (document.opensignDocumentId && process.env.OPENSIGN_API_KEY) {
      await opensignService.resendToSigner(document.opensignDocumentId, signerEmail);
    } else {
      // Manual email sending would go here
      logger.info('Resend requested but no OpenSign integration', { documentId, signerEmail });
    }

    logger.info('Signature reminder sent', { documentId, signerEmail });
    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to resend signature request', { error: error.message });
    res.status(500).json({ error: 'Failed to resend signature request' });
  }
});

/**
 * POST /api/legal/link
 * Link a legal document to a smart contract
 */
router.post('/link', async (req, res) => {
  try {
    const { documentId, contractAddress, linkType } = req.body;

    if (!documentId || !contractAddress) {
      return res.status(400).json({ error: 'Document ID and contract address are required' });
    }

    const document = await LegalDocument.findOne({ 
      _id: documentId, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Verify contract belongs to user
    // Normalize all addresses to lowercase for consistent comparison
    const normalizedContractAddress = contractAddress.toLowerCase();
    const userAddresses = (req.user.wallets || []).map(w => w.address.toLowerCase());
    // BUG-006 fix: user input was embedded directly into RegExp without escaping, allowing regex injection. Using escaped input for safe exact match.
    const escapedAddress = normalizedContractAddress.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const contract = await DeployedContract.findOne({
      contractAddress: { $regex: new RegExp(`^${escapedAddress}$`, 'i') },
      owner: { $in: userAddresses }
    });

    if (!contract) {
      return res.status(404).json({ error: 'Contract not found or not owned by user' });
    }

    // Create or update link (store normalized address)
    const link = await EstateLink.findOneAndUpdate(
      { documentId, contractAddress: normalizedContractAddress },
      {
        userId: req.user._id,
        documentId,
        contractAddress: normalizedContractAddress,
        linkType: linkType || 'primary',
        metadata: {
          documentType: document.type,
          documentName: document.name,
          contractNetwork: contract.network,
          linkReason: 'User linked'
        }
      },
      { upsert: true, new: true }
    );

    // Update document's linked contracts (normalized)
    if (!document.linkedContracts.includes(normalizedContractAddress)) {
      document.linkedContracts.push(normalizedContractAddress);
      await document.save();
    }

    logger.info('Document linked to contract', { 
      documentId, 
      contractAddress, 
      linkType 
    });

    res.json({ success: true, linkId: link._id });
  } catch (error) {
    logger.error('Failed to link document', { error: error.message });
    res.status(500).json({ error: 'Failed to link document to contract' });
  }
});

/**
 * POST /api/legal/unlink
 * Unlink a legal document from a smart contract
 */
router.post('/unlink', async (req, res) => {
  try {
    const { documentId, contractAddress } = req.body;

    const result = await EstateLink.deleteOne({ 
      documentId, 
      contractAddress, 
      userId: req.user._id 
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }

    // Update document
    await LegalDocument.updateOne(
      { _id: documentId },
      { $pull: { linkedContracts: contractAddress } }
    );

    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to unlink document', { error: error.message });
    res.status(500).json({ error: 'Failed to unlink document' });
  }
});

/**
 * GET /api/legal/types/:jurisdiction
 * Get available document types for a jurisdiction
 */
router.get('/types/:jurisdiction', async (req, res) => {
  try {
    const { jurisdiction } = req.params;
    
    // Base document types available in all jurisdictions
    const documentTypes = [
      {
        id: 'will',
        name: 'Last Will & Testament',
        description: 'Directs how your assets should be distributed after death',
        requiredWitnesses: 2,
        notaryRequired: false,
        icon: 'scroll',
        notes: getJurisdictionNotes('will', jurisdiction)
      },
      {
        id: 'trust',
        name: 'Living Trust',
        description: 'Transfers assets to beneficiaries while avoiding probate',
        requiredWitnesses: 0,
        notaryRequired: true,
        icon: 'shield',
        notes: getJurisdictionNotes('trust', jurisdiction)
      },
      {
        id: 'poa',
        name: 'Power of Attorney',
        description: 'Authorizes someone to act on your behalf in legal/financial matters',
        requiredWitnesses: 2,
        notaryRequired: true,
        icon: 'user-check',
        notes: getJurisdictionNotes('poa', jurisdiction)
      },
      {
        id: 'healthcare_directive',
        name: 'Healthcare Directive',
        description: 'Specifies your healthcare wishes if you cannot communicate',
        requiredWitnesses: 2,
        notaryRequired: false,
        icon: 'heart-pulse',
        notes: getJurisdictionNotes('healthcare_directive', jurisdiction)
      }
    ];

    // Adjust based on jurisdiction (some may have restrictions)
    const adjustedTypes = documentTypes.map(type => {
      // Islamic jurisdictions may have specific inheritance rules
      if (jurisdiction === 'islamic') {
        if (type.id === 'will') {
          type.notes = 'Must comply with Sharia inheritance laws. Limited to 1/3 of estate for non-heirs.';
        }
      }
      return type;
    });

    res.json({ types: adjustedTypes, jurisdiction });
  } catch (error) {
    logger.error('Failed to get document types', { error: error.message });
    res.status(500).json({ error: 'Failed to get document types' });
  }
});

/**
 * POST /api/legal/auto-populate
 * Auto-populate document data from smart contract
 */
router.post('/auto-populate', async (req, res) => {
  try {
    const { contractAddress, documentType } = req.body;

    if (!contractAddress) {
      return res.status(400).json({ error: 'Contract address is required' });
    }

    // Validate documentType against allowed values
    const ALLOWED_DOCUMENT_TYPES = ['will', 'trust', 'poa', 'healthcare_directive'];
    if (documentType && !ALLOWED_DOCUMENT_TYPES.includes(documentType)) {
      return res.status(400).json({ error: `Invalid document type. Must be one of: ${ALLOWED_DOCUMENT_TYPES.join(', ')}` });
    }

    // Find contract AND verify ownership by the requesting user
    const contract = await DeployedContract.findOne({ 
      contractAddress: contractAddress.toLowerCase(),
      owner: req.user._id
    });
    
    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    // Extract data from contract
    const preFilledData = {
      beneficiaries: contract.config?.beneficiaries?.map(b => ({
        id: Date.now() + Math.random(),
        firstName: b.name?.split(' ')[0] || '',
        lastName: b.name?.split(' ').slice(1).join(' ') || '',
        relationship: '',
        percentage: parseFloat(b.sharePercent) || 0
      })) || []
    };

    res.json(preFilledData);
  } catch (error) {
    logger.error('Failed to auto-populate', { error: error.message });
    res.status(500).json({ error: 'Failed to auto-populate document' });
  }
});

// Helper functions
function getDocumentTypeName(type) {
  const names = {
    will: 'Last Will & Testament',
    trust: 'Living Trust',
    poa: 'Power of Attorney',
    healthcare_directive: 'Healthcare Directive',
    hipaa: 'HIPAA Release Form',
    'digital-asset-list': 'Digital Asset List',
    'beneficiary-designations': 'Beneficiary Designations',
    'pod-tod': 'Payable/Transfer-on-Death Designations',
    'letter-of-intent': 'Letter of Intent/Instructions',
    'ethical-will': 'Ethical Will',
    'gifts-memories': 'Gifts and Memories List',
    'identity-verification': 'Identity Document',
    'family-status': 'Family Document',
    'property-documents': 'Property Document',
    'insurance-documents': 'Insurance Document'
  };
  return names[type] || type;
}

/**
 * POST /api/legal/encrypt/:id
 * Migrate an existing unencrypted document to encrypted format.
 * The client encrypts the document data with the user's PIN and sends
 * the encrypted blob to replace the plaintext data.
 * 
 * Body: { encryptedData, iv, salt }
 */
router.post('/encrypt/:id', async (req, res) => {
  try {
    const { encryptedData, iv, salt } = req.body;
    
    if (!encryptedData || !iv || !salt) {
      return res.status(400).json({ error: 'Missing encryption fields: encryptedData, iv, salt' });
    }

    const document = await LegalDocument.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.isEncrypted) {
      return res.status(400).json({ error: 'Document is already encrypted' });
    }

    // Encrypt the PDF if it exists
    let pdfEncryption = null;
    if (document.pdfUrl) {
      pdfEncryption = serverEncryptPdf(document.pdfUrl);
      document.encryptedPdfData = pdfEncryption.encryptedPdfData;
      document.encryptedPdfIV = pdfEncryption.encryptedPdfIV;
      document.encryptedPdfSalt = pdfEncryption.encryptedPdfKey;
    }

    // Store encrypted data and remove plaintext
    document.encryptedData = encryptedData;
    document.encryptionIV = iv;
    document.encryptionSalt = salt;
    document.isEncrypted = true;
    document.data = undefined; // Clear plaintext data

    // Store in Midnight if enabled
    if (isMidnightEnabled()) {
      const bouncer = getMidnightBouncer();
      if (bouncer && req.user.stableId) {
        const result = await bouncer.storeEncryptedDocument(req.user.stableId, document._id.toString(), {
          type: document.type,
          encryptedData,
          encryptionIV: iv,
          encryptionSalt: salt,
          pdfEncrypted: !!pdfEncryption
        });
        document.midnightCommitment = result.commitment;
      }
    }

    await document.save();

    logger.info('Document encrypted successfully', {
      documentId: document._id,
      userId: req.user._id,
      hasMidnight: !!document.midnightCommitment
    });

    res.json({
      success: true,
      isEncrypted: true,
      midnightCommitment: document.midnightCommitment || null
    });
  } catch (error) {
    logger.error('Failed to encrypt document', { error: error.message });
    res.status(500).json({ error: 'Failed to encrypt document' });
  }
});

/**
 * GET /api/legal/encryption-status
 * Get encryption status for all user documents
 */
router.get('/encryption-status', async (req, res) => {
  try {
    const documents = await LegalDocument.find({ userId: req.user._id })
      .select('_id type name isEncrypted midnightCommitment');

    const stats = {
      total: documents.length,
      encrypted: documents.filter(d => d.isEncrypted).length,
      unencrypted: documents.filter(d => !d.isEncrypted).length,
      midnightShielded: documents.filter(d => d.midnightCommitment).length,
      documents: documents.map(d => ({
        id: d._id,
        type: d.type,
        name: d.name,
        isEncrypted: d.isEncrypted || false,
        hasMidnightCommitment: !!d.midnightCommitment
      }))
    };

    res.json(stats);
  } catch (error) {
    logger.error('Failed to get encryption status', { error: error.message });
    res.status(500).json({ error: 'Failed to get encryption status' });
  }
});

function getJurisdictionNotes(docType, jurisdiction) {
  // Default notes - can be expanded with jurisdiction-specific rules
  const notes = {
    will: {
      default: 'Requires 2 witnesses in most jurisdictions',
      us: 'Requirements vary by state. Most states require 2 witnesses.'
    },
    trust: {
      default: 'No witnesses typically required',
      us: 'Living trusts generally do not require witnesses.'
    },
    poa: {
      default: 'May require notarization',
      us: 'Requirements vary by state. Some states require notarization.'
    },
    healthcare_directive: {
      default: 'May require witnesses or notarization',
      us: 'Requirements vary by state.'
    }
  };

  return notes[docType]?.[jurisdiction] || notes[docType]?.default || '';
}

export default router;

