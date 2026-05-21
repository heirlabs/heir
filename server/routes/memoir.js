import express from 'express';
import MyHeirJournal from '../models/MyHeirJournal.js';
import MyHeirQuestionnaire from '../models/MyHeirQuestionnaire.js';
import MyHeirMedia from '../models/MyHeirMedia.js';
import { verifyAuth } from '../middleware/auth.js';
import { MY_HEIR_PROMPTS } from '../data/myHeirPrompts.js';
import { MY_HEIR_QUESTIONNAIRES } from '../data/myHeirQuestionnaires.js';
import { buildMyHeirCharacter } from '../services/characterBuilder.js';
import { ensureMyHeirAgent, sendMyHeirMessage } from '../services/myHeirAgentManager.js';
import { analyzeJournalEntry, summarizeInsights } from '../services/myHeirInsights.js';
import {
  inferPhoto,
  inferVideo,
  transcribeAudio,
} from '../services/mediaInferenceService.js';
import {
  addVoiceSample,
  createVoiceProfile,
  getVoiceStatus,
  synthesizeSpeech,
} from '../services/voiceCloneService.js';
import myHeirCreditService from '../services/myHeirCreditService.js';
import { generateAvatarVideo } from '../services/myHeirAvatarService.js';
import { uploadFileToIPFS, isIPFSConfigured } from '../utils/ipfs.js';
import multer from 'multer';

const router = express.Router();
const PINATA_SERVICE_ERROR_PATTERN = /API_KEY_REVOKED|UNAUTHORIZED|FORBIDDEN|authentication failed|invalid api key|invalid jwt|jwt/i;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB
  },
  fileFilter: (_req, file, cb) => {
    const allowed =
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('audio/') ||
      file.mimetype.startsWith('video/');
    if (allowed) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported media type'));
    }
  },
});

const DEFAULT_USER_UUID = '00000000-0000-0000-0000-000000000000';

const getUserUuid = (user) => {
  if (user?.stableId) {
    return user.stableId;
  }
  return DEFAULT_USER_UUID;
};

const getQuestionnaireTemplate = (category) => MY_HEIR_QUESTIONNAIRES[category] || [];

const computeCompletion = (questions) => {
  if (!questions || questions.length === 0) return 0;
  const answered = questions.filter((q) => q.answer && q.answer.trim()).length;
  return Math.round((answered / questions.length) * 100);
};

const loadUserData = async (userId) => {
  const [journals, questionnaires] = await Promise.all([
    MyHeirJournal.find({ userId }).sort({ date: -1 }).limit(20),
    MyHeirQuestionnaire.find({ userId }),
  ]);
  return { journals, questionnaires };
};

const loadMediaInsights = async (userId) => {
  return MyHeirMedia.find({ userId, isProcessed: true })
    .sort({ createdAt: -1 })
    .limit(50);
};

const updateAgentCharacterInBackground = (user) => {
  setImmediate(async () => {
    try {
      const { journals, questionnaires } = await loadUserData(user._id);
      const mediaInsights = await loadMediaInsights(user._id);
      const character = buildMyHeirCharacter({
        user,
        journals,
        questionnaires,
        mediaInsights,
        voiceProfile: user?.myHeir?.voiceProfile || null,
      });
      await ensureMyHeirAgent({ user, character });
      console.log('[Memoir] Agent character updated successfully');
    } catch (error) {
      console.error('[Memoir] Background agent update failed:', error.message);
    }
  });
};

const getMediaType = (mimeType) => {
  if (mimeType.startsWith('image/')) return 'photo';
  if (mimeType.startsWith('audio/')) return 'voice';
  if (mimeType.startsWith('video/')) return 'video';
  return null;
};

router.use(verifyAuth);

// Get MyHeir setup status (including agent name)
router.get('/setup', async (req, res) => {
  try {
    const user = req.user;
    const agentName = user.myHeir?.agentName || null;
    const setupCompleted = !!agentName;

    res.json({
      success: true,
      agentName,
      setupCompleted,
      setupCompletedAt: user.myHeir?.setupCompletedAt || null,
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to get setup status' });
  }
});

// Set or update the agent name
router.post('/setup', async (req, res) => {
  try {
    const { agentName } = req.body;
    if (!agentName || !agentName.trim()) {
      return res.status(400).json({ error: 'Agent name is required' });
    }

    const trimmedName = agentName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      return res.status(400).json({ error: 'Agent name must be between 2 and 50 characters' });
    }

    const user = req.user;
    const isFirstSetup = !user.myHeir?.agentName;

    user.myHeir = user.myHeir || {};
    user.myHeir.agentName = trimmedName;
    if (isFirstSetup) {
      user.myHeir.setupCompletedAt = new Date();
    }
    await user.save();

    res.json({
      success: true,
      agentName: trimmedName,
      isFirstSetup,
      setupCompletedAt: user.myHeir.setupCompletedAt,
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to save agent name' });
  }
});

router.get('/agent', async (req, res) => {
  try {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }
    
    const customAgentName = user.myHeir?.agentName || null;

    // If no agent name set, prompt setup
    if (!customAgentName) {
      return res.json({
        success: true,
        agentId: null,
        needsSetup: true,
        character: null,
        message: 'Please name your MyHeir companion to get started',
      });
    }

    const { journals, questionnaires } = await loadUserData(user._id);
    const mediaInsights = await loadMediaInsights(user._id);

    const character = buildMyHeirCharacter({
      user,
      journals,
      questionnaires,
      customName: customAgentName,
      estateContext: {
        summary: user?.profile?.jurisdiction ? `Jurisdiction: ${user.profile.jurisdiction}` : '',
      },
      mediaInsights,
      voiceProfile: user?.myHeir?.voiceProfile || null,
    });

    // Check if ElizaOS is configured
    const elizaConfigured = !!(
      process.env.ELIZA_SERVER_URL_MYHEIR || process.env.ELIZA_SERVER_URL
    );

    if (!elizaConfigured) {
      // Return character info without agent (demo mode)
      return res.json({
        success: true,
        agentId: null,
        needsSetup: false,
        character: {
          name: character.name,
          topics: character.topics,
          adjectives: character.adjectives,
        },
        mode: 'demo',
        message: 'ElizaOS not configured - chat is in demo mode',
      });
    }

    const agentId = await ensureMyHeirAgent({ user, character });

    res.json({
      success: true,
      agentId,
      needsSetup: false,
      character: {
        name: character.name,
        topics: character.topics,
        adjectives: character.adjectives,
      },
    });
  } catch (error) {
    console.error('[Memoir] Agent route error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message || 'Failed to load MyHeir agent',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.get('/agent/status', async (req, res) => {
  try {
    const userId = req.user._id;
    const journalCount = await MyHeirJournal.countDocuments({ userId });
    const questionnaires = await MyHeirQuestionnaire.find({ userId });
    const completion = questionnaires.reduce((sum, q) => sum + (q.completionPercent || 0), 0);
    const averageCompletion =
      questionnaires.length > 0 ? Math.round(completion / questionnaires.length) : 0;

    res.json({
      success: true,
      journalCount,
      questionnaireCompletion: averageCompletion,
      completedCategories: questionnaires.filter((q) => q.completionPercent >= 100).length,
      totalCategories: Object.keys(MY_HEIR_QUESTIONNAIRES).length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load status' });
  }
});

router.get('/prompt', async (req, res) => {
  try {
    const prompt =
      MY_HEIR_PROMPTS[Math.floor(Math.random() * MY_HEIR_PROMPTS.length)];
    res.json({ success: true, prompt });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load prompt' });
  }
});

router.post('/journal', async (req, res) => {
  try {
    const { content, mood = 'neutral', promptUsed = '' } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Journal content is required' });
    }

    const analysis = analyzeJournalEntry(content);
    const entry = await MyHeirJournal.create({
      userId: req.user._id,
      content,
      mood,
      promptUsed,
      topics: analysis.topics,
      insights: analysis.insights,
      isProcessed: true,
    });

    // Update agent character in background, don't block response
    updateAgentCharacterInBackground(req.user);

    res.json({ success: true, entry });
  } catch (error) {
    console.error('[Memoir] Journal save error:', error);
    res.status(500).json({ error: error.message || 'Failed to save journal entry' });
  }
});

router.post('/media/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Media file is required' });
    }
    if (!isIPFSConfigured()) {
      console.log('[Memoir] IPFS not configured - Pinata API keys missing');
      return res.status(503).json({ 
        success: false,
        error: 'Media storage service not configured',
        code: 'SERVICE_UNAVAILABLE',
        message: 'Media uploads are currently disabled. The administrator needs to configure Pinata IPFS credentials.',
        details: process.env.NODE_ENV === 'development'
          ? 'Missing PINATA_JWT or the PINATA_API_KEY plus PINATA_SECRET_API_KEY/PINATA_API_SECRET environment variables'
          : undefined
      });
    }

    const mediaType = getMediaType(req.file.mimetype);
    if (!mediaType) {
      return res.status(400).json({ error: 'Unsupported media type' });
    }

    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const durationMinutes = Number(req.body?.durationMinutes) || 1;
    const operation =
      mediaType === 'photo'
        ? 'photo_inference'
        : mediaType === 'voice'
          ? 'audio_transcription'
          : 'video_processing';

    const inferenceCheck = await myHeirCreditService.canPerformOperation(wallet, operation, {
      durationMinutes,
    });
    if (!inferenceCheck.allowed) {
      return res.status(402).json({
        error: 'Insufficient credits for media processing',
        code: 'INSUFFICIENT_CREDITS',
        creditType: inferenceCheck.creditType,
        required: inferenceCheck.requiredCredits,
        balance: inferenceCheck.currentBalance,
      });
    }

    const voiceProfile = req.user?.myHeir?.voiceProfile;
    const needsVoiceSetup = mediaType === 'voice' && !voiceProfile?.voiceId;
    if (mediaType === 'voice') {
      const voiceOperation = needsVoiceSetup ? 'voice_clone_setup' : 'voice_sample_add';
      const voiceCheck = await myHeirCreditService.canPerformOperation(wallet, voiceOperation);
      if (!voiceCheck.allowed) {
        return res.status(402).json({
          error: 'Insufficient credits for voice processing',
          code: 'INSUFFICIENT_CREDITS',
          creditType: voiceCheck.creditType,
          required: voiceCheck.requiredCredits,
          balance: voiceCheck.currentBalance,
        });
      }
    }

    const uploadResult = await uploadFileToIPFS(
      req.file.buffer,
      req.file.originalname,
      { mediaType, userId: req.user._id.toString() }
    );

    const media = await MyHeirMedia.create({
      userId: req.user._id,
      mediaType,
      ipfsHash: uploadResult.ipfsHash,
      ipfsUrl: uploadResult.url,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      isProcessed: false,
    });

    let inference = null;
    let voiceCloning = null;

    if (mediaType === 'photo') {
      inference = await inferPhoto({ filename: req.file.originalname });
    } else if (mediaType === 'voice') {
      inference = await transcribeAudio();
      if (!voiceProfile?.voiceId) {
        const created = await createVoiceProfile({
          userId: req.user._id,
          name: req.user?.myHeir?.agentName || 'MyHeir Voice',
          audioBuffer: req.file.buffer,
          mimeType: req.file.mimetype,
        });
        voiceCloning = {
          sampleId: created.voiceId,
          addedToVoice: true,
          duration: created.totalDuration || 0,
        };
      } else {
        const updated = await addVoiceSample({
          userId: req.user._id,
          audioBuffer: req.file.buffer,
          mimeType: req.file.mimetype,
        });
        voiceCloning = {
          sampleId: updated.voiceId,
          addedToVoice: true,
          duration: updated.totalDuration || 0,
        };
      }
    } else if (mediaType === 'video') {
      inference = await inferVideo({ filename: req.file.originalname });
    }

    media.inference = inference || undefined;
    media.voiceCloning = voiceCloning || undefined;
    media.isProcessed = true;
    await media.save();

    await myHeirCreditService.deductCredits(wallet, operation, {
      durationMinutes,
      resourceId: media._id.toString(),
    });
    if (mediaType === 'voice') {
      const voiceOperation = needsVoiceSetup ? 'voice_clone_setup' : 'voice_sample_add';
      await myHeirCreditService.deductCredits(wallet, voiceOperation, {
        resourceId: media._id.toString(),
      });
    }

    res.json({ success: true, media });
  } catch (error) {
    if (PINATA_SERVICE_ERROR_PATTERN.test(error.message || '')) {
      return res.status(503).json({
        error: 'Media storage service is temporarily unavailable. Please contact support if this persists.',
        code: 'SERVICE_UNAVAILABLE',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }

    res.status(500).json({ error: error.message || 'Failed to upload media' });
  }
});

router.get('/media', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const media = await MyHeirMedia.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ success: true, media });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load media' });
  }
});

router.delete('/media/:id', async (req, res) => {
  try {
    const media = await MyHeirMedia.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!media) {
      return res.status(404).json({ error: 'Media not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to delete media' });
  }
});

router.get('/media/:id/inference', async (req, res) => {
  try {
    const media = await MyHeirMedia.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!media) {
      return res.status(404).json({ error: 'Media not found' });
    }
    res.json({ success: true, inference: media.inference || null });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load inference' });
  }
});

router.get('/voice/status', async (req, res) => {
  try {
    const status = await getVoiceStatus({ userId: req.user._id });
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load voice status' });
  }
});

router.post('/voice/synthesize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }
    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const check = await myHeirCreditService.canPerformOperation(wallet, 'voice_synthesis', {
      charCount: text.length,
    });
    if (!check.allowed) {
      return res.status(402).json({
        error: 'Insufficient credits for voice synthesis',
        code: 'INSUFFICIENT_CREDITS',
        creditType: check.creditType,
        required: check.requiredCredits,
        balance: check.currentBalance,
      });
    }
    const audio = await synthesizeSpeech({ userId: req.user._id, text });
    await myHeirCreditService.deductCredits(wallet, 'voice_synthesis', {
      charCount: text.length,
    });
    res.set({
      'Content-Type': audio.mimeType,
      'Content-Length': audio.buffer.length.toString(),
    });
    res.send(audio.buffer);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to synthesize voice' });
  }
});

router.post('/avatar/generate', async (req, res) => {
  try {
    const { photoUrl, text, style, durationSeconds } = req.body;
    if (!photoUrl) {
      return res.status(400).json({ error: 'Photo URL is required' });
    }
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const duration = Number(durationSeconds) || 10;

    const voiceCheck = await myHeirCreditService.canPerformOperation(wallet, 'voice_synthesis', {
      charCount: text.length,
    });
    if (!voiceCheck.allowed) {
      return res.status(402).json({
        error: 'Insufficient credits for voice synthesis',
        code: 'INSUFFICIENT_CREDITS',
        creditType: voiceCheck.creditType,
        required: voiceCheck.requiredCredits,
        balance: voiceCheck.currentBalance,
      });
    }

    const avatarCheck = await myHeirCreditService.canPerformOperation(wallet, 'avatar_video', {
      durationSeconds: duration,
    });
    if (!avatarCheck.allowed) {
      return res.status(402).json({
        error: 'Insufficient credits for avatar generation',
        code: 'INSUFFICIENT_CREDITS',
        creditType: avatarCheck.creditType,
        required: avatarCheck.requiredCredits,
        balance: avatarCheck.currentBalance,
      });
    }

    const likenessMode = process.env.MYHEIR_AVATAR_LIKENESS_MODE || 'stylized';
    const enforcedStyle = likenessMode === 'stylized' ? 'stylized' : (style || 'stylized');

    const audio = await synthesizeSpeech({ userId: req.user._id, text });
    const video = await generateAvatarVideo({
      photoUrl,
      audioBuffer: audio.buffer,
      audioMimeType: audio.mimeType,
      style: enforcedStyle,
      likenessMode,
      metadata: {
        userId: req.user._id.toString(),
        durationSeconds: duration,
      },
    });

    await myHeirCreditService.deductCredits(wallet, 'voice_synthesis', {
      charCount: text.length,
    });
    await myHeirCreditService.deductCredits(wallet, 'avatar_video', {
      durationSeconds: duration,
    });

    res.json({ success: true, video, style: enforcedStyle, likenessMode });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to generate avatar' });
  }
});

router.get('/journal', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const entries = await MyHeirJournal.find({ userId: req.user._id })
      .sort({ date: -1 })
      .limit(limit);
    res.json({ success: true, entries });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load journals' });
  }
});

router.get('/questionnaire/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const template = getQuestionnaireTemplate(category);
    if (template.length === 0) {
      return res.status(404).json({ error: 'Unknown questionnaire category' });
    }

    let questionnaire = await MyHeirQuestionnaire.findOne({
      userId: req.user._id,
      category,
    });

    if (!questionnaire) {
      questionnaire = await MyHeirQuestionnaire.create({
        userId: req.user._id,
        category,
        questions: template.map((item) => ({
          questionId: item.id,
          question: item.question,
          answer: '',
        })),
        completionPercent: 0,
      });
    }

    res.json({ success: true, questionnaire });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load questionnaire' });
  }
});

router.post('/questionnaire/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { answers = [] } = req.body;
    const template = getQuestionnaireTemplate(category);
    if (template.length === 0) {
      return res.status(404).json({ error: 'Unknown questionnaire category' });
    }

    let questionnaire = await MyHeirQuestionnaire.findOne({
      userId: req.user._id,
      category,
    });

    if (!questionnaire) {
      questionnaire = await MyHeirQuestionnaire.create({
        userId: req.user._id,
        category,
        questions: template.map((item) => ({
          questionId: item.id,
          question: item.question,
          answer: '',
        })),
      });
    }

    const answersById = new Map(
      answers.map((item) => [item.questionId, item.answer])
    );
    questionnaire.questions = questionnaire.questions.map((question) => {
      if (answersById.has(question.questionId)) {
        return {
          ...question,
          answer: answersById.get(question.questionId),
          answeredAt: new Date(),
        };
      }
      return question;
    });
    questionnaire.completionPercent = computeCompletion(questionnaire.questions);
    questionnaire.lastUpdated = new Date();
    await questionnaire.save();

    updateAgentCharacterInBackground(req.user);

    res.json({ success: true, questionnaire });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to save questionnaire' });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Check if ElizaOS is configured
    const elizaConfigured = !!(
      process.env.ELIZA_SERVER_URL_MYHEIR || process.env.ELIZA_SERVER_URL
    );

    if (!elizaConfigured) {
      // Demo mode response
      return res.json({
        success: true,
        response: {
          message: {
            content:
              'I am currently in demo mode. The ElizaOS server is not configured yet. ' +
              'Once configured, I will be able to have deeper conversations with you about your legacy.',
          },
        },
        mode: 'demo',
      });
    }

    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const chatCheck = await myHeirCreditService.canPerformOperation(wallet, 'chat_message');
    if (!chatCheck.allowed) {
      return res.status(402).json({
        error: 'Insufficient credits for chat',
        code: 'INSUFFICIENT_CREDITS',
        creditType: chatCheck.creditType,
        required: chatCheck.requiredCredits,
        balance: chatCheck.currentBalance,
      });
    }

    const { journals, questionnaires } = await loadUserData(req.user._id);
    const mediaInsights = await loadMediaInsights(req.user._id);
    const character = buildMyHeirCharacter({
      user: req.user,
      journals,
      questionnaires,
      mediaInsights,
      voiceProfile: req.user?.myHeir?.voiceProfile || null,
    });
    const agentId = await ensureMyHeirAgent({ user: req.user, character });
    const userId = getUserUuid(req.user);

    const response = await sendMyHeirMessage({
      agentId,
      userId,
      content: message,
      metadata: {
        source: 'myheir',
        userId: req.user._id.toString(),
      },
    });

    await myHeirCreditService.deductCredits(wallet, 'chat_message', {
      resourceId: response?.message?.id || undefined,
    });
    res.json({ success: true, response });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to send message' });
  }
});

router.get('/insights', async (req, res) => {
  try {
    const { journals, questionnaires } = await loadUserData(req.user._id);
    const summary = summarizeInsights(journals, questionnaires);
    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load insights' });
  }
});

router.get('/character', async (req, res) => {
  try {
    const { journals, questionnaires } = await loadUserData(req.user._id);
    const mediaInsights = await loadMediaInsights(req.user._id);
    const character = buildMyHeirCharacter({
      user: req.user,
      journals,
      questionnaires,
      mediaInsights,
      voiceProfile: req.user?.myHeir?.voiceProfile || null,
    });
    res.json({ success: true, character });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load character' });
  }
});

export default router;
