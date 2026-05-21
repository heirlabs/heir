import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, User, ArrowRight, ShieldCheck, Sparkles, Mic, MicOff, AlertCircle, CheckCircle, Wifi, WifiOff, Trash2, X } from 'lucide-react';
import { HeirTypesService } from '../../services/heirTypes';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

// Language codes for Web Speech API based on jurisdiction
const JURISDICTION_SPEECH_LANGS = {
  'Saudi Arabia': 'ar-SA', 'UAE': 'ar-AE', 'Egypt': 'ar-EG', 'Qatar': 'ar-QA',
  'Kuwait': 'ar-KW', 'Bahrain': 'ar-BH', 'Oman': 'ar-OM', 'Jordan': 'ar-JO',
  'Lebanon': 'ar-LB', 'Syria': 'ar-SY', 'Iraq': 'ar-IQ', 'Libya': 'ar-LY',
  'Tunisia': 'ar-TN', 'Algeria': 'ar-DZ', 'Morocco': 'ar-MA', 'Sudan': 'ar-SD',
  'Yemen': 'ar-YE', 'Palestine': 'ar-PS',
  'Spain': 'es-ES', 'Mexico': 'es-MX', 'Argentina': 'es-AR', 'Colombia': 'es-CO',
  'Chile': 'es-CL', 'Peru': 'es-PE', 'Venezuela': 'es-VE',
  'France': 'fr-FR', 'Belgium': 'fr-BE', 'Switzerland': 'fr-CH', 'Canada': 'fr-CA',
  'Brazil': 'pt-BR', 'Portugal': 'pt-PT',
  'Germany': 'de-DE', 'Austria': 'de-AT',
  'Italy': 'it-IT', 'Netherlands': 'nl-NL', 'Poland': 'pl-PL', 'Romania': 'ro-RO',
  'Greece': 'el-GR', 'Czech Republic': 'cs-CZ', 'Hungary': 'hu-HU',
  'Sweden': 'sv-SE', 'Norway': 'nb-NO', 'Denmark': 'da-DK', 'Finland': 'fi-FI',
  'China': 'zh-CN', 'Japan': 'ja-JP', 'South Korea': 'ko-KR', 'Vietnam': 'vi-VN',
  'Thailand': 'th-TH', 'Indonesia': 'id-ID', 'Malaysia': 'ms-MY',
  'India': 'hi-IN', 'Pakistan': 'ur-PK',
  'Israel': 'he-IL', 'Iran': 'fa-IR', 'Turkey': 'tr-TR',
  'Russia': 'ru-RU', 'Ukraine': 'uk-UA',
  'United States': 'en-US', 'United Kingdom': 'en-GB', 'Australia': 'en-AU',
  'Global': 'en-US'
};

// Helper to infer gender from name/relationship
const inferGender = (name, relationship) => {
  const femaleRelationships = ['wife', 'daughter', 'mother', 'sister', 'grandmother', 'aunt', 'niece'];
  const maleRelationships = ['husband', 'son', 'father', 'brother', 'grandfather', 'uncle', 'nephew'];

  if (femaleRelationships.includes(relationship?.toLowerCase())) return 'female';
  if (maleRelationships.includes(relationship?.toLowerCase())) return 'male';

  // Common name patterns (simplified)
  const femaleNames = ['fatima', 'sarah', 'maria', 'anna', 'sofia', 'emma', 'maryam', 'aisha', 'zainab', 'khadija', 'taiba', 'qinza'];
  const maleNames = ['ahmed', 'mohammed', 'john', 'james', 'michael', 'omar', 'ali', 'hassan', 'ibrahim'];

  const lowerName = name?.toLowerCase() || '';
  if (femaleNames.some(n => lowerName.includes(n))) return 'female';
  if (maleNames.some(n => lowerName.includes(n))) return 'male';

  return 'male'; // default
};

function EstateInterview({ formData, updateFormData, nextStep, prevStep }) {
  // Core state
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [contextData, setContextData] = useState(null);
  const messagesEndRef = useRef(null);

  // Error handling state
  const [apiError, setApiError] = useState(null);
  const [isApiHealthy, setIsApiHealthy] = useState(null); // null = checking, true = healthy, false = unhealthy

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef(null);

  const templateName = formData.inheritanceTemplate?.name || 'Standard';
  const templateType = formData.inheritanceTemplate?.type;
  const jurisdiction = formData.jurisdiction || 'Global';
  const messages = formData.chatHistory || [];
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // FIX: Use ref to track latest beneficiaries for async operations (prevents stale state)
  const beneficiaries = formData.beneficiaries || [];
  const beneficiariesRef = useRef(beneficiaries);
  beneficiariesRef.current = beneficiaries;

  // Templates that use automatic share calculation
  const AUTO_SHARE_TEMPLATES = ['islamic-mirth', 'jewish', 'hindu', 'japanese'];
  const usesAutoShares = AUTO_SHARE_TEMPLATES.includes(templateType);

  // Calculate total percentage from beneficiaries (only relevant for non-auto-share templates)
  const totalPercentage = (formData.beneficiaries || []).reduce((sum, b) => sum + (b.percentage || 0), 0);

  // Helper to update messages in parent state
  // FIX: Use ref to get latest messages during async operations
  const setMessages = (newMessagesOrUpdater) => {
    let nextMessages;
    if (typeof newMessagesOrUpdater === 'function') {
      nextMessages = newMessagesOrUpdater(messagesRef.current);
    } else {
      nextMessages = newMessagesOrUpdater;
    }
    updateFormData('chatHistory', nextMessages);
  };

  // Check API health on mount
  useEffect(() => {
    const checkApiHealth = async () => {
      try {
        console.log('[Eliza] Checking API health...');
        const response = await fetch(API.CHAT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: 'ping' }],
            templateName: 'test',
            jurisdiction: 'Global'
          })
        });

        if (response.ok) {
          setIsApiHealthy(true);
          console.log('[Eliza] API health check passed');
        } else {
          setIsApiHealthy(false);
          console.error('[Eliza] API health check failed:', response.status);
        }
      } catch (error) {
        console.error('[Eliza] API health check error:', error);
        setIsApiHealthy(false);
      }
    };

    checkApiHealth();
  }, []);

  // Check Web Speech API support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setVoiceSupported(true);
      console.log('[Eliza] Web Speech API supported');
    } else {
      console.log('[Eliza] Web Speech API not supported');
    }
  }, []);

  // Fetch Context on Mount
  useEffect(() => {
    const fetchContext = async () => {
      if (jurisdiction && jurisdiction !== 'Global') {
        setIsTyping(true);
        const rules = await HeirTypesService.fetchJurisdictionRules(jurisdiction);
        setContextData(rules);
        setIsTyping(false);

        if (messages.length === 0) {
          addBotMessage(`Hello. I am Eliza, your private estate companion. I see you have selected **${templateName}** rules for **${jurisdiction}**.`);
          if (rules) {
            addBotMessage(`I have loaded the specific inheritance laws for ${jurisdiction} from our decentralized knowledge base. How can I help you identify your heirs today?`);
          } else {
            addBotMessage(`How can I help you identify your heirs today?`);
          }
        }
      } else {
        if (messages.length === 0) {
          addBotMessage(`Hello. I am Eliza, your private estate companion. I see you have selected **${templateName}** rules for **${jurisdiction}**. How can I help you identify your heirs today?`);
        }
      }
    };

    fetchContext();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Cleanup voice recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const addBotMessage = (text) => {
    setMessages(prev => [...prev, { type: 'bot', text }]);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, { type: 'user', text }]);
  };

  const syncEstateToMemoir = async () => {
    try {
      const beneficiariesSummary = (beneficiaries || [])
        .map((beneficiary) => {
          const name = beneficiary.name || 'Unknown';
          const relation = beneficiary.relationship || 'relationship';
          const share = beneficiary.percentage ? `${beneficiary.percentage}%` : 'TBD';
          return `${name} (${relation}, ${share})`;
        })
        .join('; ');

      const headers = {
        'Content-Type': 'application/json',
        ...(await CsrfService.getHeaders()),
      };

      await fetch(`${API.URL}/api/memoir/questionnaire/estate`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          answers: [
            {
              questionId: 'estate-1',
              answer: `Template: ${templateName}. Jurisdiction: ${jurisdiction}. Auto shares: ${usesAutoShares ? 'yes' : 'no'}.`,
            },
            {
              questionId: 'estate-2',
              answer: beneficiariesSummary || 'No beneficiaries selected yet.',
            },
            {
              questionId: 'estate-3',
              answer: formData.specialInstructions || 'No additional instructions provided.',
            },
          ],
        }),
      });
    } catch (error) {
      console.warn('[Memoir] Estate sync failed:', error);
    }
  };

  // Voice input functions
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = JURISDICTION_SPEECH_LANGS[jurisdiction] || 'en-US';

    console.log('[Eliza] Starting voice recognition with language:', recognition.lang);

    recognition.onstart = () => {
      setIsListening(true);
      setApiError(null);
      console.log('[Eliza] Voice recognition started');
    };

    recognition.onresult = (event) => {
      let interimText = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript;
        } else {
          interimText += transcript;
        }
      }

      if (finalText) {
        setInputValue(prev => prev + finalText);
        setInterimTranscript('');
      } else {
        setInterimTranscript(interimText);
      }
    };

    recognition.onerror = (event) => {
      console.error('[Eliza] Voice recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setApiError('Microphone access denied. Please enable microphone permissions.');
      } else if (event.error !== 'aborted') {
        setApiError(`Voice recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      console.log('[Eliza] Voice recognition ended');
    };

    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setInterimTranscript('');
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Process a single action and return updated list
  const processAction = (actionData, currentList) => {
    console.log('[Eliza] processAction called with:', actionData);

    if (!actionData.name) {
      console.log('[Eliza] No name in actionData, skipping');
      return currentList;
    }

    const newBeneficiary = {
      id: Date.now() + Math.random(),
      name: actionData.name,
      email: actionData.email || '',
      address: actionData.address || '',
      percentage: actionData.percentage || null,
      relationship: actionData.relationship || 'other',
      gender: actionData.gender || 'male',
      isFirstborn: actionData.isFirstborn || false,
      type: actionData.type || 'individual'
    };

    const existingIndex = currentList.findIndex(b => b.name.toLowerCase() === newBeneficiary.name.toLowerCase());

    if (existingIndex >= 0) {
      const updated = [...currentList];
      updated[existingIndex] = {
        ...updated[existingIndex],
        ...newBeneficiary,
        id: updated[existingIndex].id
      };
      console.log('[Eliza] Updating existing beneficiary:', updated[existingIndex]);
      return updated;
    } else {
      console.log('[Eliza] Adding new beneficiary:', newBeneficiary);
      return [...currentList, newBeneficiary];
    }
  };

  const handleSendMessage = async () => {
    console.log('[Eliza] handleSendMessage called, inputValue:', inputValue);

    // Stop voice if active
    if (isListening) {
      stopListening();
    }

    if (!inputValue.trim()) {
      console.log('[Eliza] Empty input, returning');
      return;
    }

    const text = inputValue;
    setInputValue('');
    setInterimTranscript('');
    setApiError(null);
    addUserMessage(text);
    setIsTyping(true);

    try {
      const apiMessages = messages.concat({ type: 'user', text }).map(m => ({
        role: m.type === 'bot' ? 'assistant' : 'user',
        content: m.text
      }));

      console.log('[Eliza] Sending to API:', API.CHAT);
      console.log('[Eliza] Request body:', { messages: apiMessages, templateName, jurisdiction });

      const response = await fetch(API.CHAT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          templateName,
          jurisdiction,
          contextData
        })
      });

      console.log('[Eliza] Response status:', response.status);

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const data = await response.json();
      console.log('[Eliza] Response data:', data);

      if (data.error) {
        setApiError(data.error);
        addBotMessage("I apologize, but I am having trouble connecting to my secure core. Please try again.");
      } else {
        setIsApiHealthy(true);
        const content = data.message.content;

        console.log('[Eliza] Raw AI response:', content);

        // Helper: Safe JSON Parse that repairs common LLM JSON errors
        const safeJsonParse = (jsonString) => {
          try {
            return JSON.parse(jsonString);
          } catch (e) {
            console.log('[Eliza] Strict JSON parse failed, attempting repair on:', jsonString);
            try {
              // 1. Add quotes to unquoted keys: {name: "val"} -> {"name": "val"}
              let repaired = jsonString.replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":');
              // 2. Replace single quotes with double quotes: {'val'} -> {"val"}
              repaired = repaired.replace(/'/g, '"');
              // 3. Remove trailing commas: {a:1,} -> {a:1}
              repaired = repaired.replace(/,\s*}/g, '}');
              return JSON.parse(repaired);
            } catch (repairError) {
              console.error('[Eliza] JSON repair failed:', repairError);
              return null; // Fatal failure
            }
          }
        };

        // Parse Actions
        let cleanContent = content;
        let actionsProcessed = 0;
        const actions = [];

        // 1. XML Pattern: <action>{json}</action> (Primary)
        const xmlRegex = /<action>\s*([\s\S]*?)\s*<\/action>/gi;
        let match;
        while ((match = xmlRegex.exec(content)) !== null) {
          let jsonContent = match[1].trim();
          // Remove Markdown code blocks if present
          jsonContent = jsonContent.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
          actions.push({ full: match[0], json: jsonContent });
        }

        // 2. Legacy Pattern: ||ACTION:{json}||
        const legacyRegex = /\|\|ACTION:\s*([\s\S]*?)\s*\|\|/g;
        while ((match = legacyRegex.exec(content)) !== null) {
          let jsonContent = match[1].trim();
          jsonContent = jsonContent.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
          actions.push({ full: match[0], json: jsonContent });
        }

        // 3. Fallback: ACTION:{json}||
        if (actions.length === 0) {
          const fallback1 = /ACTION:\s*([\s\S]*?)\s*\|\|/g;
          while ((match = fallback1.exec(content)) !== null) {
            let jsonContent = match[1].trim();
            jsonContent = jsonContent.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
            actions.push({ full: match[0], json: jsonContent });
          }
        }

        // 4. Desperation Fallback: Look for any JSON block with specific keys
        if (actions.length === 0) {
          const fallback2 = /(\{\s*"name"\s*:[\s\S]*?\})/gi;
          while ((match = fallback2.exec(content)) !== null) {
            // Only add if it looks like our action schema
            if (match[1].includes('"relationship"') || match[1].includes('"percentage"')) {
              actions.push({ full: match[0], json: match[1].trim() });
            }
          }
        }

        console.log(`[Eliza] Found ${actions.length} action blocks`);

        // Process each action
        // FIX: Use ref to get latest beneficiaries (prevents stale state in async operations)
        let currentBeneficiaries = [...beneficiariesRef.current];
        
        for (const action of actions) {
          const actionJson = safeJsonParse(action.json);

          if (actionJson) {
            console.log('[Eliza] Processing action:', actionJson);
            currentBeneficiaries = processAction(actionJson, currentBeneficiaries);

            // Remove the action block from the displayed text
            cleanContent = cleanContent.replace(action.full, '');
            actionsProcessed++;
          } else {
            console.error("[Eliza] Failed to parse action block:", action.json);
          }
        }

        // Fallback 3: Natural Language Parsing - extract from conversational responses
        if (actionsProcessed === 0) {
          console.log('[Eliza] No ACTION blocks found, attempting natural language parsing...');
          console.log('[Eliza] Content to parse:', content);

          let nlMatch;

          // NEW Pattern A: "Your [relationship] [Name] will receive [percentage]%" (handles bullet points)
          const patternA = /(?:[-•*]\s*)?(?:your|my)\s+(daughter|son|wife|husband|spouse|mother|father|brother|sister|child)\s+([A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+(?:\s+[A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+)*)\s+(?:will\s+)?(?:receive|get|inherit)s?\s*(\d+(?:\.\d+)?)\s*%/gi;

          while ((nlMatch = patternA.exec(content)) !== null) {
            const extracted = {
              name: nlMatch[2].trim(),
              relationship: nlMatch[1].toLowerCase(),
              percentage: parseFloat(nlMatch[3]),
              type: 'individual',
              gender: inferGender(nlMatch[2], nlMatch[1])
            };
            console.log('[Eliza] Pattern A extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }

          // NEW Pattern B: "[percentage]% will go to charity" or "[percentage]% will be allocated for funeral"
          const patternB = /(?:[-•*]\s*)?(\d+(?:\.\d+)?)\s*%\s+(?:will\s+)?(?:go|be\s+allocated|be\s+given|goes?)\s+(?:to|for)\s+(?:the\s+)?([a-zA-Z\s]+?)(?:\s+expenses?)?(?:\.|$|,)/gi;

          while ((nlMatch = patternB.exec(content)) !== null) {
            const targetStr = nlMatch[2].trim().toLowerCase();
            let name, type, relationship;

            if (targetStr.includes('charit')) {
              name = 'Charity';
              type = 'charity';
              relationship = 'charity';
            } else if (targetStr.includes('funeral') || targetStr.includes('death') || targetStr.includes('burial')) {
              name = 'Funeral & Death Care';
              type = 'service';
              relationship = 'service';
            } else if (targetStr.includes('debt') || targetStr.includes('obligation')) {
              name = 'Debts & Obligations';
              type = 'service';
              relationship = 'service';
            } else {
              name = nlMatch[2].trim();
              type = 'other';
              relationship = 'other';
            }

            const extracted = {
              name,
              relationship,
              percentage: parseFloat(nlMatch[1]),
              type
            };
            console.log('[Eliza] Pattern B extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }

          // Pattern 1: "recorded [Name] as your [relationship] with [percentage]%"
          const nlPattern1 = /(?:recorded|added|registered)\s+([A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+(?:\s+[A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+)*)\s+as\s+(?:your\s+)?(\w+)(?:\s+(?:with|at|for))?\s*(\d+(?:\.\d+)?)\s*%/gi;

          while ((nlMatch = nlPattern1.exec(content)) !== null) {
            const extracted = {
              name: nlMatch[1].trim(),
              relationship: nlMatch[2].toLowerCase(),
              percentage: parseFloat(nlMatch[3]),
              type: 'individual',
              gender: inferGender(nlMatch[1], nlMatch[2])
            };
            console.log('[Eliza] NL Pattern 1 extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }

          // Pattern 2: "your [relationship] [Name] with [percentage]%"
          const nlPattern2 = /your\s+(daughter|son|wife|husband|spouse|mother|father|brother|sister|child)\s+([A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+(?:\s+[A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+)*)\s+(?:with|at|for|gets?|receives?|will\s+(?:get|receive))?\s*(\d+(?:\.\d+)?)\s*%/gi;

          while ((nlMatch = nlPattern2.exec(content)) !== null) {
            const extracted = {
              name: nlMatch[2].trim(),
              relationship: nlMatch[1].toLowerCase(),
              percentage: parseFloat(nlMatch[3]),
              type: 'individual',
              gender: inferGender(nlMatch[2], nlMatch[1])
            };
            console.log('[Eliza] NL Pattern 2 extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }

          // Pattern 3: "[percentage]% to/for [relationship] [Name]" or "[percentage]% for [Name]"
          const nlPattern3 = /(\d+(?:\.\d+)?)\s*%\s+(?:to|for)\s+(?:(?:my|your)\s+)?(daughter|son|wife|husband|spouse|mother|father|brother|sister|charity|funeral|debts?)?\s*([A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+(?:\s+[A-Z][a-zA-Z\u0600-\u06FF\u4e00-\u9fff]+)*)?/gi;

          while ((nlMatch = nlPattern3.exec(content)) !== null) {
            const relationship = nlMatch[2]?.toLowerCase() || 'other';
            const name = nlMatch[3]?.trim() || (relationship === 'charity' ? 'Charity' : relationship === 'funeral' ? 'Funeral Services' : relationship === 'debt' || relationship === 'debts' ? 'Debts & Obligations' : null);

            if (name) {
              const isService = ['funeral', 'debt', 'debts'].includes(relationship);
              const isCharity = relationship === 'charity';
              const extracted = {
                name: name,
                relationship: isService ? 'service' : isCharity ? 'charity' : relationship,
                percentage: parseFloat(nlMatch[1]),
                type: isService ? 'service' : isCharity ? 'charity' : 'individual',
                gender: inferGender(name, relationship)
              };
              console.log('[Eliza] NL Pattern 3 extracted:', extracted);
              currentBeneficiaries = processAction(extracted, currentBeneficiaries);
              actionsProcessed++;
            }
          }

          // Pattern for charity specifically
          const charityPattern = /(?:recorded|added|allocated?|set)\s+(\d+(?:\.\d+)?)\s*%\s+(?:to|for)\s+(?:the\s+)?charit(?:y|ies|able)/gi;
          while ((nlMatch = charityPattern.exec(content)) !== null) {
            const extracted = {
              name: 'Charity',
              relationship: 'charity',
              percentage: parseFloat(nlMatch[1]),
              type: 'charity'
            };
            console.log('[Eliza] Charity pattern extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }

          // Pattern for funeral/services
          const funeralPattern = /(?:recorded|added|allocated?|set)\s+(\d+(?:\.\d+)?)\s*%\s+(?:to|for)\s+(?:the\s+)?(?:funeral|death\s+care|debts?|obligations?)/gi;
          while ((nlMatch = funeralPattern.exec(content)) !== null) {
            const extracted = {
              name: 'Funeral & Services',
              relationship: 'service',
              percentage: parseFloat(nlMatch[1]),
              type: 'service'
            };
            console.log('[Eliza] Service pattern extracted:', extracted);
            currentBeneficiaries = processAction(extracted, currentBeneficiaries);
            actionsProcessed++;
          }
        }

        if (actionsProcessed > 0) {
          console.log(`[Eliza] Successfully processed ${actionsProcessed} beneficiaries`);
          // FIX: Use requestAnimationFrame to ensure state update happens after current render cycle
          // This prevents race conditions and ensures the UI refreshes properly
          requestAnimationFrame(() => {
            updateFormData('beneficiaries', currentBeneficiaries);
            // Update ref immediately so subsequent operations see fresh data
            beneficiariesRef.current = currentBeneficiaries;
          });
        } else {
          console.log('[Eliza] No beneficiaries extracted from response');
        }

        addBotMessage(cleanContent.trim());
      }

    } catch (error) {
      console.error("[Eliza] Chat Error:", error);
      setApiError(`Connection failed: ${error.message}`);
      setIsApiHealthy(false);
      addBotMessage("I seem to be offline. You can proceed manually if you wish, or try again.");
    } finally {
      setIsTyping(false);
    }
  };

  // Deprecated function, but kept for compatibility if referenced elsewhere
  const executeAction = (actionData) => {
    // FIX: Use ref to get latest beneficiaries (prevents stale state)
    const current = beneficiariesRef.current;
    const updated = processAction(actionData, current);
    updateFormData('beneficiaries', updated);
  };

  const removeBeneficiary = (id) => {
    const updated = (formData.beneficiaries || []).filter(b => b.id !== id);
    updateFormData('beneficiaries', updated);
    console.log('[Eliza] Removed beneficiary, remaining:', updated.length);
  };

  const clearAllBeneficiaries = () => {
    updateFormData('beneficiaries', []);
    console.log('[Eliza] Cleared all beneficiaries');
  };

  return (
    <div className="wizard-step" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '600px' }}>
      {/* Header */}
      <div className="step-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <Sparkles size={28} color="var(--color-accent)" />
          <h2 style={{ margin: 0 }}>Eliza, Your Estate Companion</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem',
            color: 'var(--color-status-green)',
            background: 'var(--color-status-green-bg)',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
          }}>
            <ShieldCheck size={14} />
            <span>Private AI Agent • Zero Data Retention</span>
          </div>

          {/* API Health Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.8rem',
            color: isApiHealthy === true ? 'var(--color-status-green)' : isApiHealthy === false ? 'var(--color-status-red)' : 'var(--color-status-orange)',
            background: isApiHealthy === true ? 'var(--color-status-green-bg)' : isApiHealthy === false ? 'var(--color-status-red-bg)' : 'var(--color-status-orange-bg)',
            padding: '0.4rem 0.8rem',
            borderRadius: '20px',
          }}>
            {isApiHealthy === true ? <Wifi size={12} /> : isApiHealthy === false ? <WifiOff size={12} /> : <Wifi size={12} style={{ opacity: 0.5 }} />}
            <span>{isApiHealthy === true ? 'AI Online' : isApiHealthy === false ? 'AI Offline' : 'Checking...'}</span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      <AnimatePresence>
        {apiError && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{
              background: 'var(--color-status-red-bg)',
              border: '1px solid var(--color-status-red-border)',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: 'var(--color-status-red)'
            }}
          >
            <AlertCircle size={18} />
            <span style={{ flex: 1, fontSize: '0.9rem' }}>{apiError}</span>
            <button
              onClick={() => setApiError(null)}
              style={{ background: 'none', border: 'none', color: 'var(--color-status-red)', cursor: 'pointer', padding: '0.25rem' }}
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enhanced Identified Heirs Review Section */}
      <AnimatePresence>
        {formData.beneficiaries && formData.beneficiaries.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{
              marginBottom: '1rem',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.08) 0%, rgba(207, 181, 59, 0.02) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(207, 181, 59, 0.2)',
              padding: '1rem'
            }}
          >
            {/* Header with stats */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle size={16} color="var(--color-accent)" />
                <span style={{ fontSize: '0.9rem', color: 'var(--color-accent)', fontWeight: '600' }}>
                  Review: {formData.beneficiaries.length} Heir{formData.beneficiaries.length !== 1 ? 's' : ''} Identified
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {usesAutoShares ? (
                  <span style={{
                    fontSize: '0.85rem',
                    color: 'var(--color-accent)',
                    fontWeight: '600'
                  }}>
                    Shares: Auto-Calculated ✓
                  </span>
                ) : (
                  <span style={{
                    fontSize: '0.85rem',
                    color: totalPercentage === 100 ? 'var(--color-status-green)' : totalPercentage > 100 ? 'var(--color-status-red)' : 'var(--color-status-orange)',
                    fontWeight: '600'
                  }}>
                    Total: {totalPercentage}%
                    {totalPercentage === 100 && ' ✓'}
                    {totalPercentage > 100 && ' (over 100%)'}
                  </span>
                )}
                <button
                  onClick={clearAllBeneficiaries}
                  style={{
                    background: 'var(--color-status-red-bg)',
                    border: '1px solid var(--color-status-red-border)',
                    borderRadius: '6px',
                    padding: '0.3rem 0.6rem',
                    color: 'var(--color-status-red)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.75rem'
                  }}
                  title="Clear all beneficiaries"
                >
                  <Trash2 size={12} /> Clear
                </button>
              </div>
            </div>

            {/* Beneficiary Cards */}
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              overflowX: 'auto',
              padding: '0.25rem',
              scrollbarWidth: 'thin',
            }}>
              {formData.beneficiaries.map((b, index) => (
                <motion.div
                  key={b.id}
                  initial={{ scale: 0.8, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                  style={{
                    background: 'var(--color-surface-strong)',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: '12px',
                    padding: '0.85rem',
                    minWidth: '160px',
                    maxWidth: '200px',
                    flexShrink: 0,
                    position: 'relative'
                  }}
                >
                  {/* Remove button */}
                  <button
                    onClick={() => removeBeneficiary(b.id)}
                    style={{
                      position: 'absolute',
                      top: '0.4rem',
                      right: '0.4rem',
                      background: 'var(--color-status-red-border)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '20px',
                      height: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--color-status-red)',
                      fontSize: '0.8rem',
                      padding: 0
                    }}
                    title="Remove beneficiary"
                  >
                    ×
                  </button>

                  {/* Type indicator */}
                  {b.type === 'charity' && (
                    <div style={{ position: 'absolute', top: '0.4rem', left: '0.5rem', fontSize: '0.75rem' }}>❤️</div>
                  )}
                  {b.type === 'service' && (
                    <div style={{ position: 'absolute', top: '0.4rem', left: '0.5rem', fontSize: '0.75rem' }}>⚙️</div>
                  )}

                  <div style={{
                    fontWeight: '600',
                    color: 'var(--color-text)',
                    marginBottom: '0.3rem',
                    marginTop: b.type !== 'individual' ? '1rem' : 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    paddingRight: '1.5rem'
                  }}>
                    {b.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem', textTransform: 'capitalize' }}>
                    {b.relationship || b.type}
                    {b.gender && b.type === 'individual' && ` • ${b.gender}`}
                  </div>
                  <div style={{
                    fontSize: '1.1rem',
                    color: 'var(--color-accent)',
                    fontWeight: 'bold',
                  }}>
                    {usesAutoShares ? 'Auto' : (b.percentage ? `${b.percentage}%` : 'TBD')}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Container */}
      <div className="chat-container" style={{
        flex: 1,
        background: 'var(--color-surface)',
        borderRadius: '16px',
        padding: '1.5rem',
        marginBottom: '1rem',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--color-shadow)',
        minHeight: '250px'
      }}>
        {messages.map((msg, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              alignSelf: msg.type === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              display: 'flex',
              gap: '1rem',
              flexDirection: msg.type === 'user' ? 'row-reverse' : 'row'
            }}
          >
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: msg.type === 'bot' ? 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)' : 'var(--color-surface-strong)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              boxShadow: 'var(--color-shadow)'
            }}>
              {msg.type === 'bot' ? <Sparkles size={18} color="#000000" /> : <User size={18} color="var(--color-text)" />}
            </div>
            <div style={{
              background: msg.type === 'user' ? 'var(--color-surface-strong)' : 'var(--color-surface)',
              color: 'var(--color-text)',
              padding: '1rem 1.25rem',
              borderRadius: '16px',
              borderTopLeftRadius: msg.type === 'bot' ? '4px' : '16px',
              borderTopRightRadius: msg.type === 'user' ? '4px' : '16px',
              lineHeight: '1.6',
              fontSize: '0.95rem',
              boxShadow: 'var(--color-shadow)',
              backdropFilter: 'blur(5px)'
            }}>
              {msg.text}
            </div>
          </motion.div>
        ))}

        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}
          >
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: 0.7
            }}>
              <Sparkles size={18} color="#000000" />
            </div>
            <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              Eliza is thinking...
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                ●●●
              </motion.span>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Area with Voice */}
      <div className="chat-input-area" style={{
        display: 'flex',
        gap: '0.75rem',
        padding: '0.75rem',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: `1px solid ${isListening ? 'rgba(207, 181, 59, 0.5)' : 'var(--color-border)'}`,
        transition: 'border-color 0.3s ease'
      }}>
        {/* Voice Button */}
        {voiceSupported && (
          <button
            onClick={toggleVoice}
            disabled={isTyping}
            style={{
              background: isListening ? 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)' : 'var(--color-surface-strong)',
              border: 'none',
              borderRadius: '8px',
              padding: '0.5rem 0.75rem',
              cursor: isTyping ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isListening ? '#000000' : 'var(--color-text)',
              transition: 'all 0.3s ease',
              opacity: isTyping ? 0.5 : 1
            }}
            title={isListening ? 'Stop recording' : 'Start voice input'}
          >
            {isListening ? (
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                <MicOff size={20} />
              </motion.div>
            ) : (
              <Mic size={20} />
            )}
          </button>
        )}

        {/* Text Input */}
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={isListening ? 'Listening... speak now' : 'Tell Eliza about your family...'}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text)',
              fontSize: '1rem',
              padding: '0.5rem',
              outline: 'none'
            }}
            disabled={isTyping}
            autoFocus
          />
          {/* Interim transcript display */}
          {interimTranscript && (
            <div style={{
              position: 'absolute',
              bottom: '100%',
              left: 0,
              right: 0,
              background: 'rgba(207, 181, 59, 0.1)',
              padding: '0.5rem',
              borderRadius: '8px 8px 0 0',
              fontSize: '0.85rem',
              color: 'var(--color-accent)',
              fontStyle: 'italic'
            }}>
              {interimTranscript}...
            </div>
          )}
        </div>

        {/* Send Button */}
        <button
          className="btn btn-primary"
          onClick={handleSendMessage}
          disabled={!inputValue.trim() || isTyping}
          style={{
            borderRadius: '8px',
            padding: '0.5rem 1rem',
            opacity: (!inputValue.trim() || isTyping) ? 0.5 : 1,
            cursor: (!inputValue.trim() || isTyping) ? 'not-allowed' : 'pointer'
          }}
        >
          <Send size={20} />
        </button>
      </div>

      {/* Voice status indicator */}
      {isListening && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            marginTop: '0.5rem',
            color: 'var(--color-accent)',
            fontSize: '0.85rem'
          }}
        >
          <motion.div
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-accent)' }}
          />
          Recording... speak clearly
        </motion.div>
      )}

      {/* BENEFICIARY REVIEW LIST - Below chat input, above buttons */}
      <div style={{
        marginTop: '1.5rem',
        padding: '1rem',
        background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
        border: '2px solid rgba(207, 181, 59, 0.4)',
        borderRadius: '12px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          paddingBottom: '0.75rem',
          borderBottom: '1px solid rgba(207, 181, 59, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Sparkles size={20} color="var(--color-accent)" />
            <span style={{ color: 'var(--color-accent)', fontWeight: 'bold', fontSize: '1.1rem' }}>
              Identified Beneficiaries
            </span>
            <span style={{
              background: 'rgba(207, 181, 59, 0.3)',
              color: 'var(--color-accent)',
              padding: '0.2rem 0.6rem',
              borderRadius: '12px',
              fontSize: '0.85rem',
              fontWeight: 'bold'
            }}>
              {formData.beneficiaries?.length || 0}
            </span>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <span style={{
              fontSize: '1rem',
              fontWeight: 'bold',
              color: totalPercentage === 100 ? 'var(--color-status-green)' : totalPercentage > 100 ? 'var(--color-status-red)' : 'var(--color-status-orange)'
            }}>
              Total: {totalPercentage.toFixed(1)}%
            </span>
            {formData.beneficiaries?.length > 0 && (
              <button
                onClick={() => updateFormData('beneficiaries', [])}
                style={{
                  background: 'var(--color-status-red-border)',
                  border: '1px solid var(--color-status-red-border)',
                  borderRadius: '6px',
                  color: 'var(--color-status-red)',
                  padding: '0.3rem 0.6rem',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
              >
                <Trash2 size={14} /> Clear All
              </button>
            )}
          </div>
        </div>

        {/* Beneficiaries Table/List */}
        {formData.beneficiaries?.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {formData.beneficiaries.map((b, idx) => (
              <motion.div
                key={b.id || idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: idx * 0.05 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  background: 'var(--color-surface)',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                  {/* Icon based on type */}
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: b.type === 'charity' ? 'var(--color-status-green-border)' :
                      b.type === 'service' ? 'var(--color-islamic-purple-bg)' :
                        'rgba(207, 181, 59, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    flexShrink: 0
                  }}>
                    {b.type === 'charity' ? '❤️' : b.type === 'service' ? '⚙️' : '👤'}
                  </div>

                  {/* Name & relationship */}
                  <div style={{ flex: 1 }}>
                    <div style={{ color: 'var(--color-text)', fontWeight: '600', fontSize: '1rem' }}>
                      {b.name}
                    </div>
                    <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem', textTransform: 'capitalize' }}>
                      {b.relationship || b.type || 'Beneficiary'}
                      {b.gender && b.type === 'individual' && ` • ${b.gender}`}
                    </div>
                  </div>
                </div>

                {/* Percentage */}
                <div style={{
                  color: 'var(--color-accent)',
                  fontWeight: 'bold',
                  fontSize: '1.2rem',
                  minWidth: '60px',
                  textAlign: 'right',
                  marginRight: '1rem'
                }}>
                  {usesAutoShares ? 'Auto' : (b.percentage ? `${b.percentage}%` : 'TBD')}
                </div>

                {/* Remove button */}
                <button
                  onClick={() => {
                    const updated = formData.beneficiaries.filter(ben => ben.id !== b.id);
                    updateFormData('beneficiaries', updated);
                  }}
                  style={{
                    background: 'var(--color-status-red-bg)',
                    border: 'none',
                    borderRadius: '4px',
                    color: 'var(--color-status-red)',
                    padding: '0.4rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="Remove beneficiary"
                >
                  <X size={18} />
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '2rem',
            color: 'var(--color-text-subtle)'
          }}>
            <User size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
            <div style={{ fontSize: '0.95rem' }}>No beneficiaries identified yet</div>
            <div style={{ fontSize: '0.85rem', marginTop: '0.3rem', color: 'var(--color-text-subtle)' }}>
            Tell Eliza about your family and heirs above
            </div>
          </div>
        )}

        {/* Progress bar - only for non-auto-share templates */}
        {formData.beneficiaries?.length > 0 && !usesAutoShares && (
          <div style={{ marginTop: '1rem' }}>
            <div style={{
              height: '8px',
              background: 'var(--color-surface-strong)',
              borderRadius: '4px',
              overflow: 'hidden'
            }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(totalPercentage, 100)}%` }}
                style={{
                  height: '100%',
                  background: totalPercentage === 100 ? 'var(--color-status-green)' :
                    totalPercentage > 100 ? 'var(--color-status-red)' :
                      'linear-gradient(90deg, var(--color-accent), var(--color-status-yellow))',
                  borderRadius: '4px'
                }}
              />
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '0.3rem',
              fontSize: '0.75rem',
              color: 'var(--color-text-subtle)'
            }}>
              <span>0%</span>
              <span style={{
                color: totalPercentage === 100 ? 'var(--color-status-green)' : totalPercentage > 100 ? 'var(--color-status-red)' : 'var(--color-status-orange)'
              }}>
                {totalPercentage < 100 && `${(100 - totalPercentage).toFixed(1)}% remaining`}
                {totalPercentage === 100 && '✓ Complete'}
                {totalPercentage > 100 && `${(totalPercentage - 100).toFixed(1)}% over`}
              </span>
              <span>100%</span>
            </div>
          </div>
        )}
        {/* Auto-share indicator */}
        {formData.beneficiaries?.length > 0 && usesAutoShares && (
          <div style={{
            marginTop: '1rem',
            padding: '0.75rem 1rem',
            background: 'rgba(207, 181, 59, 0.1)',
            border: '1px solid rgba(207, 181, 59, 0.3)',
            borderRadius: '8px',
            textAlign: 'center',
            color: 'var(--color-accent)',
            fontSize: '0.9rem'
          }}>
            ✓ Shares will be calculated automatically based on {templateName} rules
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="button-group" style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Show beneficiary count if any exist */}
          {formData.beneficiaries && formData.beneficiaries.length > 0 && (
            <span style={{ color: 'var(--color-accent)', fontSize: '0.9rem' }}>
              {formData.beneficiaries.length} Heirs{usesAutoShares ? ' • Auto-Calc' : ` • ${totalPercentage}%`}
            </span>
          )}

          {/* Show Skip Interview button when interview hasn't really started (<3 messages) */}
          {(!messages || messages.length < 3) && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                const shouldSkip = window.confirm(
                  'Skipping the interview will mean you need to add beneficiaries manually. ' +
                  'The AI interview can help identify heirs and calculate shares automatically.\n\n' +
                  'Are you sure you want to skip?'
                );
                if (shouldSkip) {
                  updateFormData('interviewSkipped', true);
                  nextStep();
                }
              }}
              style={{
                fontSize: '0.85rem',
                padding: '0.5rem 1rem',
                opacity: 0.8
              }}
            >
              Skip Interview →
            </button>
          )}

          <button
            className="btn btn-primary"
            onClick={() => {
              syncEstateToMemoir();
              nextStep();
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {formData.beneficiaries && formData.beneficiaries.length > 0 ? 'Review Heirs & Continue' : 'Add Heirs Manually'} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default EstateInterview;
