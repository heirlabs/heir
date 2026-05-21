const STOP_WORDS = new Set([
  'the',
  'and',
  'a',
  'an',
  'to',
  'of',
  'in',
  'for',
  'with',
  'on',
  'at',
  'by',
  'from',
  'is',
  'are',
  'was',
  'were',
  'be',
  'being',
  'been',
  'it',
  'this',
  'that',
  'these',
  'those',
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'my',
  'your',
  'our',
  'their',
]);

const DEFAULT_PROMPTS = [
  'What values do you hope your loved ones remember you for?',
  'Tell me about a moment that shaped who you are today.',
  'If you could leave one message for your family, what would it be?',
  'What brings you peace when you think about the future?',
];

const buildUserDisplayName = (user) => {
  const profile = user?.profile || {};
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
  return fullName || user?.username || user?.email || 'HEIR User';
};

const buildBioFromQuestionnaires = (questionnaires) => {
  const bios = [];
  questionnaires.forEach((entry) => {
    const answered = entry.questions.filter((q) => q.answer && q.answer.trim());
    if (answered.length === 0) return;
    if (entry.category === 'values') {
      bios.push(`Values centered on: ${answered.map((q) => q.answer).join('; ')}`);
      return;
    }
    if (entry.category === 'family') {
      bios.push(`Family context: ${answered.map((q) => q.answer).join('; ')}`);
      return;
    }
    if (entry.category === 'memories') {
      bios.push(`Key memories: ${answered.map((q) => q.answer).join('; ')}`);
      return;
    }
    if (entry.category === 'wishes') {
      bios.push(`Legacy wishes: ${answered.map((q) => q.answer).join('; ')}`);
      return;
    }
    if (entry.category === 'personality') {
      bios.push(`Personality notes: ${answered.map((q) => q.answer).join('; ')}`);
    }
  });
  return bios.length > 0 ? bios : ['A thoughtful person documenting their legacy with HEIR.'];
};

const extractTopTerms = (text, max = 8) => {
  if (!text) return [];
  const counts = new Map();
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .forEach((word) => {
      counts.set(word, (counts.get(word) || 0) + 1);
    });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([word]) => word);
};

const buildMessageExamples = (journals, userName) => {
  if (!journals || journals.length === 0) {
    return [
      [
        {
          name: 'user',
          content: { text: DEFAULT_PROMPTS[0] },
        },
        {
          name: 'assistant',
          content: {
            text: `Thanks for sharing. I'll keep that in mind as we shape ${userName}'s legacy.`,
          },
        },
      ],
    ];
  }

  return journals.slice(0, 2).map((entry) => [
    {
      name: 'user',
      content: { text: entry.content },
    },
    {
      name: 'assistant',
      content: {
        text: 'Thank you for sharing that. I will remember this as part of your legacy.',
      },
    },
  ]);
};

export const buildMyHeirCharacter = ({
  user,
  journals = [],
  questionnaires = [],
  estateContext = {},
  customName = null,
  mediaInsights = [],
  voiceProfile = null,
}) => {
  const displayName = buildUserDisplayName(user);
  const agentName = customName || `${displayName}'s MyHeir`;
  const mediaDescriptions = mediaInsights
    .map((entry) => entry?.inference?.description)
    .filter(Boolean);
  const mediaTranscripts = mediaInsights
    .map((entry) => entry?.inference?.transcription)
    .filter(Boolean);
  const combinedText = [
    ...journals.map((entry) => entry.content),
    ...mediaDescriptions,
    ...mediaTranscripts,
  ].join(' ');
  const topics = extractTopTerms(combinedText);
  const adjectives = extractTopTerms(combinedText, 5);
  const bio = buildBioFromQuestionnaires(questionnaires);
  if (mediaDescriptions.length > 0) {
    bio.push(`Visual memories: ${mediaDescriptions.slice(0, 3).join('; ')}`);
  }

  return {
    id: user?.myHeir?.agentId || user?.agentId || undefined,
    name: agentName,
    username: agentName.replace(/\s+/g, '').toLowerCase(),
    system: [
      `You are ${agentName}, the personal AI legacy companion of ${displayName}.`,
      'You learn their values, stories, and legacy wishes through daily journaling and questionnaires.',
      'You speak in a tone that mirrors their writing style and prioritize empathy, clarity, and respect.',
      'You can reference their estate planning intentions to support better decision-making.',
      'Do not provide legal or financial advice; encourage consulting licensed professionals.',
      estateContext?.summary
        ? `Estate context: ${estateContext.summary}`
        : 'Estate context: still being gathered.',
    ].join(' '),
    bio,
    messageExamples: buildMessageExamples(journals, displayName),
    topics: topics.length > 0 ? topics : ['legacy planning', 'family', 'values'],
    adjectives: adjectives.length > 0 ? adjectives : ['thoughtful', 'reflective', 'warm'],
    settings: {
      USE_CUSTOM_VOICE: !!voiceProfile?.voiceId,
      ELEVENLABS_VOICE_ID: voiceProfile?.voiceId,
    },
    style: {
      all: [
        'Be gentle, reflective, and respectful.',
        'Honor the user tone and vocabulary.',
        'Focus on personal legacy and clarity.',
      ],
      chat: ['Ask thoughtful follow-up questions', 'Summarize with care'],
    },
    plugins: ['@elizaos/plugin-bootstrap'],
  };
};
