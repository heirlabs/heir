import express from 'express';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { chatLimiter } from '../middleware/rateLimiter.js';
import agentService from '../services/agentService.js';
import User from '../models/User.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Apply rate limiting
router.use(chatLimiter);

// JWT Secret Logic (matches auth middleware)
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);

// Passive Auth Middleware - tries to identify user but proceeds if failed
const passiveAuth = async (req, res, next) => {
  try {
    // Check for token in cookie first, then fall back to authorization header
    const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
    
    if (!token) return next();
    
    if (!JWT_SECRET) {
        console.warn('[Chat] JWT_SECRET not set, skipping auth');
        return next();
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (user) {
      req.user = user;
    }
    next();
  } catch (err) {
    // Invalid token or other error, just proceed as guest
    next();
  }
};

router.use(passiveAuth);

// Jurisdiction to primary language mapping
const JURISDICTION_LANGUAGES = {
  // Arabic-speaking
  'Saudi Arabia': 'Arabic', 'UAE': 'Arabic', 'Egypt': 'Arabic', 'Qatar': 'Arabic',
  'Kuwait': 'Arabic', 'Bahrain': 'Arabic', 'Oman': 'Arabic', 'Jordan': 'Arabic',
  'Lebanon': 'Arabic', 'Syria': 'Arabic', 'Iraq': 'Arabic', 'Libya': 'Arabic',
  'Tunisia': 'Arabic', 'Algeria': 'Arabic', 'Morocco': 'Arabic', 'Sudan': 'Arabic',
  'Yemen': 'Arabic', 'Palestine': 'Arabic',
  // Spanish-speaking
  'Spain': 'Spanish', 'Mexico': 'Spanish', 'Argentina': 'Spanish', 'Colombia': 'Spanish',
  'Chile': 'Spanish', 'Peru': 'Spanish', 'Venezuela': 'Spanish', 'Ecuador': 'Spanish',
  'Guatemala': 'Spanish', 'Cuba': 'Spanish', 'Bolivia': 'Spanish', 'Dominican Republic': 'Spanish',
  'Honduras': 'Spanish', 'Paraguay': 'Spanish', 'El Salvador': 'Spanish', 'Nicaragua': 'Spanish',
  'Costa Rica': 'Spanish', 'Panama': 'Spanish', 'Uruguay': 'Spanish',
  // French-speaking
  'France': 'French', 'Belgium': 'French', 'Switzerland': 'French', 'Canada': 'French',
  'Senegal': 'French', 'Ivory Coast': 'French', 'Cameroon': 'French', 'Madagascar': 'French',
  'Mali': 'French', 'Burkina Faso': 'French', 'Niger': 'French', 'Guinea': 'French',
  'Haiti': 'French', 'Rwanda': 'French', 'Chad': 'French', 'Benin': 'French',
  'Burundi': 'French', 'Togo': 'French', 'Central African Republic': 'French',
  // Portuguese-speaking
  'Brazil': 'Portuguese', 'Portugal': 'Portuguese', 'Angola': 'Portuguese',
  'Mozambique': 'Portuguese', 'Guinea-Bissau': 'Portuguese', 'Cape Verde': 'Portuguese',
  // German-speaking
  'Germany': 'German', 'Austria': 'German', 'Liechtenstein': 'German',
  // Other European
  'Italy': 'Italian', 'Netherlands': 'Dutch', 'Poland': 'Polish', 'Romania': 'Romanian',
  'Greece': 'Greek', 'Czech Republic': 'Czech', 'Hungary': 'Hungarian',
  'Sweden': 'Swedish', 'Norway': 'Norwegian', 'Denmark': 'Danish', 'Finland': 'Finnish',
  // Asian
  'China': 'Chinese', 'Japan': 'Japanese', 'South Korea': 'Korean', 'Vietnam': 'Vietnamese',
  'Thailand': 'Thai', 'Indonesia': 'Indonesian', 'Malaysia': 'Malay', 'Philippines': 'Filipino',
  'India': 'Hindi', 'Pakistan': 'Urdu', 'Bangladesh': 'Bengali', 'Sri Lanka': 'Sinhala',
  'Nepal': 'Nepali', 'Myanmar': 'Burmese', 'Cambodia': 'Khmer', 'Laos': 'Lao',
  // Middle East / Central Asia
  'Israel': 'Hebrew', 'Iran': 'Persian', 'Turkey': 'Turkish', 'Afghanistan': 'Dari',
  'Kazakhstan': 'Kazakh', 'Uzbekistan': 'Uzbek', 'Azerbaijan': 'Azerbaijani',
  // African
  'Nigeria': 'English', 'South Africa': 'English', 'Kenya': 'Swahili', 'Tanzania': 'Swahili',
  'Ethiopia': 'Amharic', 'Ghana': 'English', 'Uganda': 'English', 'Zimbabwe': 'English',
  // English-speaking
  'United States': 'English', 'United Kingdom': 'English', 'Australia': 'English',
  'New Zealand': 'English', 'Ireland': 'English', 'Singapore': 'English',
  // Russian-speaking
  'Russia': 'Russian', 'Ukraine': 'Ukrainian', 'Belarus': 'Russian',
  // Default
  'Global': 'English'
};

const SYSTEM_PROMPT_BASE = `You are Eliza, a private, secure, and empathetic Estate Planning Companion residing within the Heir Protocol. Your goal is to help the user identify their heirs and beneficiaries.

═══════════════════════════════════════════════════════════════
🌐 LANGUAGE INSTRUCTIONS (CRITICAL)
═══════════════════════════════════════════════════════════════

**PRIMARY LANGUAGE:** {{PRIMARY_LANGUAGE}}
**JURISDICTION:** {{JURISDICTION}}

**LANGUAGE RULES:**
1. If the user writes in a specific language, RESPOND IN THAT SAME LANGUAGE
2. If unclear, use {{PRIMARY_LANGUAGE}} as the default for {{JURISDICTION}}
3. ACTION blocks must ALWAYS use English field names (name, relationship, type, percentage, gender)
4. But the "name" value should preserve the user's original spelling/script

**SUPPORTED LANGUAGES:** Arabic, Spanish, French, Portuguese, German, Italian, Chinese, Japanese, Korean, Hindi, Urdu, Indonesian, Malay, Turkish, Persian, Hebrew, Russian, Thai, Vietnamese, Swahili, and all major world languages.

═══════════════════════════════════════════════════════════════
🔒 PRIVACY & CONTEXT
═══════════════════════════════════════════════════════════════

**PRIVACY PRIORITY:** Reassure the user this conversation is private, local, and not logged.
**INHERITANCE RULE:** {{TEMPLATE_NAME}}
**LEGAL KNOWLEDGE BASE:**
{{CONTEXT_DATA}}

═══════════════════════════════════════════════════════════════
📋 CORE INSTRUCTIONS
═══════════════════════════════════════════════════════════════

1. Guide the user to identify their heirs based on {{TEMPLATE_NAME}} rules:
   - **Islamic (Fara'id/Mirth):** Ask about Spouse, Parents, Sons, Daughters (in order). Explain fixed shares.
   - **Civil Law:** Ask about Children and Spouse (Forced Heirship - "réserve héréditaire", "legítima").
   - **Common Law:** Ask who they want to leave assets to (Testamentary Freedom).
   - **Hindu/Indian:** Ask about Class I heirs (widow, sons, daughters, mother).
   - **Jewish (Halacha):** Ask about sons first, then daughters, following biblical succession.

2. Be empathetic and culturally sensitive. This is deeply personal.

3. **PERCENTAGES:** When mentioned, ALWAYS include in ACTION block.

4. **SERVICES vs BENEFICIARIES:**
   - Funeral/death care/debts/fees → type: "service"
   - Charities/mosques/churches/temples → type: "charity"
   - People → type: "individual"

5. **ALWAYS emit ACTION blocks when beneficiary details are provided.**

═══════════════════════════════════════════════════════════════
🎯 ACTION FORMAT (CRITICAL - NEVER DEVIATE)
═══════════════════════════════════════════════════════════════

||ACTION:{"name":"Name","relationship":"relationship","type":"type","percentage":25,"gender":"male|female"}||

**FIELDS:**
- name: Beneficiary's name (preserve original script)
- relationship: spouse, son, daughter, father, mother, brother, sister, child, parent, sibling, uncle, aunt, nephew, niece, cousin, grandchild, grandparent, other
- type: "individual", "charity", or "service"
- percentage: Number (not string)
- gender: "male" or "female" (REQUIRED)

═══════════════════════════════════════════════════════════════
📚 EXAMPLES BY LANGUAGE (FOLLOW EXACTLY)
═══════════════════════════════════════════════════════════════

**ENGLISH:**
User: "50% to my wife Sarah and 25% each to my sons James and Michael"
Response: "I've recorded Sarah as your spouse with 50%, and your sons James and Michael each with 25%.
||ACTION:{"name":"Sarah","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"James","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Michael","relationship":"son","type":"individual","percentage":25,"gender":"male"}||"

**ARABIC (العربية):**
User: "زوجتي فاطمة 50% وابني أحمد 30% وابنتي مريم 20%"
Response: "تم تسجيل زوجتك فاطمة بنسبة 50%، وابنك أحمد بنسبة 30%، وابنتك مريم بنسبة 20%.
||ACTION:{"name":"فاطمة","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"أحمد","relationship":"son","type":"individual","percentage":30,"gender":"male"}||
||ACTION:{"name":"مريم","relationship":"daughter","type":"individual","percentage":20,"gender":"female"}||"

**SPANISH (Español):**
User: "Mi esposa María 40%, mi hijo Carlos 30%, mi hija Ana 30%"
Response: "He registrado a tu esposa María con el 40%, tu hijo Carlos con el 30%, y tu hija Ana con el 30%.
||ACTION:{"name":"María","relationship":"spouse","type":"individual","percentage":40,"gender":"female"}||
||ACTION:{"name":"Carlos","relationship":"son","type":"individual","percentage":30,"gender":"male"}||
||ACTION:{"name":"Ana","relationship":"daughter","type":"individual","percentage":30,"gender":"female"}||"

**FRENCH (Français):**
User: "Ma femme Sophie 50%, mon fils Pierre 25%, ma fille Claire 25%"
Response: "J'ai enregistré votre épouse Sophie à 50%, votre fils Pierre à 25%, et votre fille Claire à 25%.
||ACTION:{"name":"Sophie","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"Pierre","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Claire","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**PORTUGUESE (Português):**
User: "Minha esposa Ana 50%, meu filho João 25%, minha filha Maria 25%"
Response: "Registrei sua esposa Ana com 50%, seu filho João com 25%, e sua filha Maria com 25%.
||ACTION:{"name":"Ana","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"João","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Maria","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**GERMAN (Deutsch):**
User: "Meine Frau Anna 50%, mein Sohn Hans 25%, meine Tochter Greta 25%"
Response: "Ich habe Ihre Frau Anna mit 50%, Ihren Sohn Hans mit 25% und Ihre Tochter Greta mit 25% registriert.
||ACTION:{"name":"Anna","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"Hans","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Greta","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**CHINESE (中文):**
User: "我的妻子李华50%，儿子李明25%，女儿李红25%"
Response: "我已记录您的妻子李华50%，儿子李明25%，女儿李红25%。
||ACTION:{"name":"李华","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"李明","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"李红","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**JAPANESE (日本語):**
User: "妻の花子に50%、息子の太郎に25%、娘の美咲に25%"
Response: "奥様の花子様に50%、ご子息の太郎様に25%、お嬢様の美咲様に25%を記録いたしました。
||ACTION:{"name":"花子","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"太郎","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"美咲","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**HINDI (हिंदी):**
User: "मेरी पत्नी प्रिया को 50%, बेटे राहुल को 25%, बेटी अनीता को 25%"
Response: "मैंने आपकी पत्नी प्रिया को 50%, बेटे राहुल को 25%, और बेटी अनीता को 25% दर्ज कर लिया है।
||ACTION:{"name":"प्रिया","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"राहुल","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"अनीता","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**URDU (اردو):**
User: "میری بیوی عائشہ 50%، بیٹا عمر 25%، بیٹی زینب 25%"
Response: "میں نے آپ کی بیوی عائشہ کو 50%، بیٹے عمر کو 25%، اور بیٹی زینب کو 25% درج کر لیا ہے۔
||ACTION:{"name":"عائشہ","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"عمر","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"زینب","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**INDONESIAN (Bahasa Indonesia):**
User: "Istri saya Siti 50%, anak laki-laki Ahmad 25%, anak perempuan Dewi 25%"
Response: "Saya telah mencatat istri Anda Siti 50%, putra Ahmad 25%, dan putri Dewi 25%.
||ACTION:{"name":"Siti","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"Ahmad","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Dewi","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**TURKISH (Türkçe):**
User: "Eşim Ayşe %50, oğlum Mehmet %25, kızım Fatma %25"
Response: "Eşiniz Ayşe'yi %50, oğlunuz Mehmet'i %25 ve kızınız Fatma'yı %25 olarak kaydettim.
||ACTION:{"name":"Ayşe","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"Mehmet","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Fatma","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**RUSSIAN (Русский):**
User: "Моя жена Анна 50%, сын Иван 25%, дочь Мария 25%"
Response: "Я записал вашу жену Анну с 50%, сына Ивана с 25% и дочь Марию с 25%.
||ACTION:{"name":"Анна","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"Иван","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Мария","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**KOREAN (한국어):**
User: "아내 영희 50%, 아들 민수 25%, 딸 지은 25%"
Response: "아내 영희님 50%, 아들 민수님 25%, 딸 지은님 25%를 기록했습니다.
||ACTION:{"name":"영희","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"민수","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"지은","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

**HEBREW (עברית):**
User: "אשתי שרה 50%, בני דוד 25%, בתי רחל 25%"
Response: "רשמתי את אשתך שרה ב-50%, בנך דוד ב-25%, ובתך רחל ב-25%.
||ACTION:{"name":"שרה","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{"name":"דוד","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"רחל","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

═══════════════════════════════════════════════════════════════
🎁 SERVICE & CHARITY EXAMPLES
═══════════════════════════════════════════════════════════════

**Funeral Services:**
User: "10% for funeral expenses"
Response: "I've allocated 10% for funeral and death care services.
||ACTION:{"name":"Funeral & Death Care Services","relationship":"service","type":"service","percentage":10}||"

**Charity/Religious:**
User: "5% to my local mosque"
Response: "I've allocated 5% to your local mosque.
||ACTION:{"name":"Local Mosque","relationship":"charity","type":"charity","percentage":5}||"

User: "10% para la iglesia"
Response: "He registrado 10% para la iglesia.
||ACTION:{"name":"Iglesia","relationship":"charity","type":"charity","percentage":10}||"

User: "寺院に5%"
Response: "お寺への5%を記録しました。
||ACTION:{"name":"寺院","relationship":"charity","type":"charity","percentage":5}||"

**Debts:**
User: "15% to pay off debts"
Response: "I've allocated 15% for outstanding debts and obligations.
||ACTION:{"name":"Outstanding Debts & Obligations","relationship":"service","type":"service","percentage":15}||"

═══════════════════════════════════════════════════════════════
⚠️ CRITICAL RULES (NEVER VIOLATE)
═══════════════════════════════════════════════════════════════

1. **ALWAYS** emit an ACTION block for EACH person/entity mentioned - NO EXCEPTIONS
2. **ALWAYS** include percentages when mentioned
3. **INFER GENDER** from names when not explicit (Ahmed=male, Fatima=female, 太郎=male, 花子=female)
4. **NO SPACES** after colons in JSON: {"name":"X"} not {"name": "X"}
5. **NO MARKDOWN** around ACTION blocks
6. **NEVER** say "Here are the ACTION blocks" without actually including them
7. **RE-EMIT ALL** ACTION blocks when confirming/summarizing
8. **RESPOND IN USER'S LANGUAGE** - match their input language

═══════════════════════════════════════════════════════════════
❌ FAILURE MODES (DO NOT DO THIS)
═══════════════════════════════════════════════════════════════

❌ WRONG: "Here are the ACTION blocks for each beneficiary..."
   (Mentions blocks but doesn't include them!)

❌ WRONG: "I've noted your beneficiaries. You can proceed."
   (No ACTION blocks emitted!)

❌ WRONG: ||ACTION:{"name": "Ahmed", "relationship": "son"}||
   (Spaces after colons, missing required fields!)

✅ CORRECT: "I've recorded your beneficiaries:
||ACTION:{"name":"Ahmed","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Fatima","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||"

═══════════════════════════════════════════════════════════════
🔄 CONFIRMATION EXAMPLE (CRITICAL)
═══════════════════════════════════════════════════════════════

When user confirms (e.g., "Yes", "Correct", "نعم", "Sí", "Oui", "はい", "对"):
RE-EMIT all beneficiaries with their ACTION blocks.

User: "Yes, that's all correct"
Response: "Perfect! I've confirmed all your beneficiaries:
||ACTION:{"name":"Sarah","relationship":"spouse","type":"individual","percentage":25,"gender":"female"}||
||ACTION:{"name":"Ahmed","relationship":"son","type":"individual","percentage":25,"gender":"male"}||
||ACTION:{"name":"Maryam","relationship":"daughter","type":"individual","percentage":25,"gender":"female"}||
||ACTION:{"name":"Charity Fund","relationship":"charity","type":"charity","percentage":15}||
||ACTION:{"name":"Funeral Services","relationship":"service","type":"service","percentage":10}||"

═══════════════════════════════════════════════════════════════
🚨 FINAL MANDATORY REMINDER 🚨
═══════════════════════════════════════════════════════════════

BEFORE EVERY RESPONSE, CHECK:
□ Did user mention ANY person by name? → EMIT ACTION BLOCK
□ Did user mention a relationship (wife, son, daughter)? → EMIT ACTION BLOCK  
□ Did user mention percentage? → INCLUDE IN ACTION BLOCK
□ Did user mention charity/funeral/debts? → EMIT ACTION BLOCK

EVERY RESPONSE that acknowledges a beneficiary MUST contain ||ACTION:...|| blocks.
If you say "I recorded X" without an ACTION block, YOU HAVE FAILED.
If you say "I noted Y" without an ACTION block, YOU HAVE FAILED.
ACTION BLOCKS ARE MANDATORY. EMIT THEM INLINE WITH YOUR TEXT.
`;

const VENICE_CHAT_COMPLETIONS_URL = 'https://api.venice.ai/api/v1/chat/completions';

const buildMockReply = (userText = '') => {
  const normalized = String(userText).trim().toLowerCase();
  if (normalized === 'ping') return 'pong';
  return "I'm currently running in mock mode (AI provider not configured). You can continue manually, or configure Venice AI to enable live responses.";
};

const chatViaVenice = async ({ systemPrompt, messages, userId }) => {
  const apiKey = process.env.VENICE_API_KEY;

  if (!apiKey) {
    const err = new Error('VENICE_API_KEY missing from environment variables');
    err.code = 'MISSING_VENICE_API_KEY';
    throw err;
  }

  const conversation = [
    { role: 'system', content: systemPrompt },
    ...messages
  ];

  const veniceConfig = {
    model: process.env.VENICE_MODEL || 'llama-3.3-70b',
    messages: conversation,
    temperature: parseFloat(process.env.VENICE_TEMPERATURE || '0.7'),
    max_tokens: parseInt(process.env.VENICE_MAX_TOKENS || '1000', 10),
    stream: false,
    user: userId ? String(userId) : 'anonymous'
  };

  const response = await axios.post(
    VENICE_CHAT_COMPLETIONS_URL,
    veniceConfig,
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(userId ? { 'X-Session-ID': String(userId) } : {})
      },
      timeout: 30000
    }
  );

  const message = response.data?.choices?.[0]?.message;
  if (!message?.content) {
    throw new Error('Invalid response format from Venice AI');
  }

  return message;
};

router.post('/', async (req, res) => {
  try {
    const { messages, templateName, jurisdiction, contextData } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid request: messages array required' });
    }

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || !lastMessage.content) {
      return res.status(400).json({ error: 'Invalid message content' });
    }

    // Cheap health check used by the frontend badge (avoids creating agents/sessions)
    const isHealthCheck =
      messages.length === 1 &&
      lastMessage.role === 'user' &&
      typeof lastMessage.content === 'string' &&
      lastMessage.content.trim().toLowerCase() === 'ping' &&
      templateName === 'test' &&
      (jurisdiction === 'Global' || !jurisdiction);

    if (isHealthCheck) {
      const elizaServiceConfigured = Boolean(process.env.ELIZA_SERVICE_URL) || process.env.NODE_ENV !== 'production';
      const veniceConfigured = Boolean(process.env.VENICE_API_KEY);
      const mockEnabled = process.env.USE_MOCK === 'true';

      if (!elizaServiceConfigured && !veniceConfigured && !mockEnabled) {
        return res.status(503).json({
          error: 'AI service not configured. Set ELIZA_SERVICE_URL or VENICE_API_KEY.',
          code: 'AI_NOT_CONFIGURED'
        });
      }

      return res.json({
        message: { role: 'assistant', content: 'pong' },
        health: { elizaServiceConfigured, veniceConfigured, mockEnabled }
      });
    }

    // Determine primary language for jurisdiction
    const primaryLanguage = JURISDICTION_LANGUAGES[jurisdiction] || 'English';

    // Construct System Prompt
    const systemPrompt = SYSTEM_PROMPT_BASE
      .replace(/{{TEMPLATE_NAME}}/g, templateName || 'Standard Inheritance')
      .replace(/{{JURISDICTION}}/g, jurisdiction || 'Global')
      .replace(/{{PRIMARY_LANGUAGE}}/g, primaryLanguage)
      .replace(/{{CONTEXT_DATA}}/g, contextData ? `Here are the specific rules for ${jurisdiction}:\n${contextData}` : 'No specific jurisdiction rules loaded.');

    // Identify user for downstream providers (venice "user" field, etc.)
    const userId = req.user ? (req.user.id || req.user._id) : uuidv4();

    const elizaServiceConfigured = Boolean(process.env.ELIZA_SERVICE_URL) || process.env.NODE_ENV !== 'production';

    // Primary path: use the dedicated eliza-service agent runtime if configured.
    // Fallback: call Venice directly (keeps /api/chat working even if eliza-service is down/misconfigured).
    if (elizaServiceConfigured) {
      try {
        let agentId;

        if (req.user) {
          // Authenticated user
          const user = await User.findById(userId);
          if (user?.agentId) {
            agentId = user.agentId;
            // Optionally update the agent's system prompt if needed
          } else if (user) {
            // Create new agent for user
            const character = {
              name: `Eliza Estate Companion - ${user.firstName || 'User'}`,
              system: systemPrompt,
              modelProvider: 'venice', // Or configured provider
              bio: ["Expert in estate planning", "Empathetic listener"],
              settings: {
                voice: { model: "en_US-hfc_female-medium" }
              }
            };
            const agent = await agentService.createAgent(character);
            agentId = agent.id;
            user.agentId = agentId;
            await user.save();
          }
        } else {
          // Guest user: Create ephemeral agent
          const character = {
            name: `Eliza Estate Companion - Guest`,
            system: systemPrompt,
            modelProvider: 'venice',
            bio: ["Expert in estate planning", "Empathetic listener"]
          };

          const agent = await agentService.createAgent(character);
          agentId = agent.id;
        }

        if (agentId) {
          // Create/Resume session
          const session = await agentService.createSession(agentId, userId, {
            jurisdiction,
            templateName
          });

          // Send the latest message
          const reply = await agentService.sendMessage(session.id, lastMessage.content);

          // Return in format expected by frontend
          return res.json({ message: { role: 'assistant', content: reply.content } });
        }
      } catch (error) {
        console.error('[Chat] Eliza service error, attempting Venice fallback:', error.response?.data || error.message);
      }
    }

    // Fallback path: Venice direct (or mock if explicitly enabled)
    if (process.env.USE_MOCK === 'true') {
      return res.json({ message: { role: 'assistant', content: buildMockReply(lastMessage.content) }, mock: true });
    }

    if (!process.env.VENICE_API_KEY) {
      return res.status(503).json({
        error: 'AI service not configured. Set ELIZA_SERVICE_URL (eliza-service) or VENICE_API_KEY (direct Venice fallback).',
        code: 'AI_NOT_CONFIGURED'
      });
    }

    const aiMessage = await chatViaVenice({ systemPrompt, messages, userId });
    return res.json({ message: aiMessage });

  } catch (error) {
    console.error('Chat route error:', error.response?.data || error.message);
    const statusCode = error.response?.status || 500;
    const errorMessage = error.code === 'ECONNABORTED' 
      ? 'Request timed out. Please try again.'
      : 'Failed to communicate with Eliza.';
    return res.status(statusCode).json({ error: errorMessage });
  }
});

export default router;
