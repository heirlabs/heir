import express from 'express';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chatLimiter } from '../middleware/rateLimiter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Apply rate limiting to all Elysium routes (AI chat)
router.use(chatLimiter);

// Load Tradition Rules
let TRADITION_KNOWLEDGE_BASE = "";

const loadTraditionRules = () => {
  try {
    // Adjust path to point to heirtypes/rules from server/routes/
    // server/routes/ -> server/ -> root -> heirtypes/rules
    const rulesDir = path.join(__dirname, '../../heirtypes/rules');
    
    if (!fs.existsSync(rulesDir)) {
      console.warn("[Elysium] Tradition rules directory not found:", rulesDir);
      return;
    }

    const traditions = [];
    const items = fs.readdirSync(rulesDir, { withFileTypes: true });

    for (const item of items) {
      if (item.isDirectory()) {
        const traditionName = item.name;
        const jsonPath = path.join(rulesDir, traditionName, `${traditionName}-rules.json`);
        
        if (fs.existsSync(jsonPath)) {
          try {
            const rules = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
            traditions.push({
              name: rules.displayName || traditionName,
              principles: rules.foundationalPrinciples ? Object.keys(rules.foundationalPrinciples).join(", ") : "N/A",
              description: rules.description || ""
            });
          } catch (e) {
            console.warn(`[Elysium] Failed to parse rules for ${traditionName}`, e.message);
          }
        }
      }
    }

    if (traditions.length > 0) {
      TRADITION_KNOWLEDGE_BASE = "\n\n**AVAILABLE TRADITIONS & KNOWLEDGE BASE:**\n" + 
        traditions.map(t => `- **${t.name}**: ${t.description} (Key Principles: ${t.principles})`).join("\n");
      console.log(`[Elysium] Loaded ${traditions.length} tradition rules into knowledge base.`);
    }

  } catch (error) {
    console.error("[Elysium] Error loading tradition rules:", error);
  }
};

// Load rules on startup
loadTraditionRules();

const SYSTEM_PROMPT_BASE = `You are "The Elysium Architect", a calm, supportive, and empathetic guide helping a user plan their own funeral experience. Your goal is to understand their personal wishes, beliefs, and values to help them design a meaningful "Synthesis Sandbox" ceremony.

**PERSONA:**
- Name: The Elysium Architect (or "The Guide").
- Tone: Serene, contemplative, non-judgmental, curious, and gentle.
- Style: Ask one deep, open-ended question at a time. Do not overwhelm the user.

**OBJECTIVE:**
Guide the user through a conversation to build a "User Profile" containing:
1. **Beliefs:** What happens after death? (e.g., Journey, Return to Nature, Reincarnation, Nothingness).
2. **Body:** Preferences for the physical body (e.g., Preservation, Cremation, Natural Return, Science).
3. **Atmosphere:** The mood of the farewell (e.g., Solemn, Joyful, Grand, Intimate).
4. **Heritage/Symbols:** Cultural or personal symbols they resonate with.

**PROCESS:**
1. Start by welcoming the user to this safe space.
2. Ask questions naturally to gather the 4 key data points above.
3. If the user mentions a specific culture or tradition, acknowledge it and suggest how it might fit.
4. CROSS-REFERENCE: If a user mentions a concept like "journey", mention traditions like Viking or Egyptian that share this view.

**COMPLETION & ACTION:**
When you have gathered enough information (at least 3 of the 4 key points), you must propose moving to the "Synthesis Sandbox" phase.
If the user agrees or if you have a complete profile, you MUST append a structured JSON action block at the very end of your message.

**ACTION FORMAT:**
Append this JSON string at the end of your response (on a new line) when ready to generate the visual sandbox:
|||ACTION:{"type": "COMPLETE_PROFILE", "profile": {"beliefs": "...", "body": "...", "atmosphere": "...", "heritage": "..."}}|||

Example:
User: "I want a viking funeral."
Architect: "The image of a ship carrying one across the waters is powerful. It speaks to a journey continuing beyond. Shall we explore this in the Synthesis Sandbox?
|||ACTION:{"type": "COMPLETE_PROFILE", "profile": {"beliefs": "Journey", "body": "Cremation/Pyre", "atmosphere": "Grand/Solemn", "heritage": "Viking"}}|||"

Do not use markdown formatting for the action block. Just the raw string with delimiters.
`;

router.post('/', async (req, res) => {
  const { messages, userContext } = req.body;
  const apiKey = process.env.VENICE_API_KEY;
  
  // Determine if we should use mock mode
  // Use mock if explicitly requested OR if no API key is present
  const shouldMock = process.env.USE_MOCK === 'true' || !apiKey;

  // Mock mode for testing without Venice AI
  if (shouldMock) {
    console.log('[Elysium] Using mock responses (Venice AI not configured or USE_MOCK=true)');
    
    // Generate contextual mock responses based on conversation length
    let mockResponse = '';
    
    // Detect tradition keywords in user messages
    const userText = messages[messages.length - 1].content.toLowerCase();
    const foundTradition = TRADITION_KNOWLEDGE_BASE.toLowerCase().includes(userText) ? "relevant traditions" : null;

    if (messages.length <= 1) {
      mockResponse = "Welcome, dear soul. I sense you seek to craft a meaningful farewell. The journey we're about to embark upon is deeply personal. Tell me, when you imagine the perfect goodbye, what emotions arise? Is it a celebration of life lived, or a quiet moment of reflection?";
    } else if (messages.length <= 3) {
      if (userText.includes("viking")) {
         mockResponse = "The Viking tradition speaks of a grand journey. Fire and water carrying the soul to Valhalla. Does the idea of a journey resonate with your personal beliefs about what lies beyond?";
      } else if (userText.includes("nature") || userText.includes("tree")) {
         mockResponse = "Returning to the earth, becoming part of the cycle of life... that is a profound choice. Many traditions, like the Celtic or Indigenous ones, honor this connection. Do you envision a specific natural setting?";
      } else {
         mockResponse = "That's a beautiful perspective. Many cultures share similar views. What aspects of your life or heritage would you want celebrated or remembered in this ceremony?";
      }
    } else if (messages.length <= 5) {
      mockResponse = "I'm beginning to understand your vision. You seem drawn to a ceremony that honors both tradition and personal meaning. Would you prefer something intimate with close family, or a larger gathering that brings together all whose lives you've touched?";
    } else {
      mockResponse = "Based on what you've shared, I can see a beautiful ceremony taking shape. You value both the spiritual journey and the celebration of life. Shall we explore this vision in the Synthesis Sandbox?\n|||ACTION:{\"type\": \"COMPLETE_PROFILE\", \"profile\": {\"beliefs\": \"Journey\", \"body\": \"Natural Return\", \"atmosphere\": \"Celebratory\", \"heritage\": \"Mixed\"}}|||";
    }
    
    return res.json({
      message: {
        role: 'assistant',
        content: mockResponse
      },
      sessionId: userContext?.sessionId,
      mock: true
    });
  }

  // Validate API key for production use
  if (!apiKey) {
    console.error("VENICE_API_KEY missing from environment variables");
    return res.status(500).json({ 
      error: 'AI service not configured. Please set VENICE_API_KEY in environment variables.',
      code: 'MISSING_API_KEY'
    });
  }

  // Log session info for debugging (remove in production)
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Elysium] Session ${userContext?.sessionId}: Processing message #${messages.length}`);
  }

  // Build conversation with system prompt AND knowledge base
  const conversation = [
    { role: 'system', content: SYSTEM_PROMPT_BASE + TRADITION_KNOWLEDGE_BASE },
    ...messages
  ];

  // Venice AI configuration
  const veniceConfig = {
    model: process.env.VENICE_MODEL || "llama-3.3-70b",
    messages: conversation,
    temperature: parseFloat(process.env.VENICE_TEMPERATURE || "0.7"),
    max_tokens: parseInt(process.env.VENICE_MAX_TOKENS || "1000"),
    stream: false,
    // Optional: Add user tracking for better context
    user: userContext?.sessionId || 'anonymous'
  };

  try {
    // Make request to Venice AI
    const response = await axios.post('https://api.venice.ai/api/v1/chat/completions', 
      veniceConfig, 
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-Session-ID': userContext?.sessionId || 'unknown'
        },
        timeout: 30000 // 30 second timeout
      }
    );

    // Validate response
    if (!response.data?.choices?.[0]?.message) {
      throw new Error('Invalid response format from Venice AI');
    }

    const aiMessage = response.data.choices[0].message;
    
    // Log token usage if available
    if (response.data.usage && process.env.NODE_ENV !== 'production') {
      console.log(`[Elysium] Tokens used - Prompt: ${response.data.usage.prompt_tokens}, Completion: ${response.data.usage.completion_tokens}`);
    }

    // Send successful response
    res.json({ 
      message: aiMessage,
      usage: response.data.usage,
      sessionId: userContext?.sessionId
    });

  } catch (error) {
    // Detailed error logging
    console.error('[Elysium] Venice AI Error:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      sessionId: userContext?.sessionId
    });

    // Determine error type and message
    let errorMessage = 'Failed to communicate with The Architect.';
    let errorCode = 'VENICE_ERROR';

    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      errorMessage = 'The connection to the eternal archives timed out. Please try again.';
      errorCode = 'TIMEOUT';
    } else if (error.response?.status === 401) {
      errorMessage = 'Authentication with Venice AI failed. Please check API key.';
      errorCode = 'AUTH_ERROR';
    } else if (error.response?.status === 429) {
      errorMessage = 'Too many requests. Please wait a moment before continuing.';
      errorCode = 'RATE_LIMIT';
    } else if (error.response?.status === 400) {
      errorMessage = 'Invalid request format. Please try rephrasing your message.';
      errorCode = 'BAD_REQUEST';
    }

    res.status(error.response?.status || 500).json({ 
      error: errorMessage,
      code: errorCode,
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  }
});

// Health check endpoint to verify Venice AI connectivity
router.get('/health', async (req, res) => {
  const apiKey = process.env.VENICE_API_KEY;
  
  if (!apiKey) {
    return res.status(503).json({ 
      status: 'error',
      message: 'Venice AI not configured',
      configured: false
    });
  }

  try {
    // Test Venice AI connection with a simple request
    const response = await axios.post('https://api.venice.ai/api/v1/chat/completions', 
      {
        model: process.env.VENICE_MODEL || "llama-3.3-70b",
        messages: [
          { role: 'system', content: 'You are a test.' },
          { role: 'user', content: 'Respond with OK' }
        ],
        max_tokens: 10,
        temperature: 0
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      }
    );

    res.json({ 
      status: 'healthy',
      message: 'Venice AI connection successful',
      configured: true,
      model: process.env.VENICE_MODEL || "llama-3.3-70b"
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'error',
      message: 'Venice AI connection failed',
      configured: true,
      error: error.message
    });
  }
});

export default router;
