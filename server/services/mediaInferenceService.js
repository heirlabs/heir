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
  'my',
  'your',
  'our',
  'their',
]);

const extractTopics = (text, max = 6) => {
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

const buildFilenameDescription = (filename) => {
  if (!filename) {
    return 'Personal memory captured by the user.';
  }
  const cleaned = filename.replace(/[_-]+/g, ' ').replace(/\.[^/.]+$/, '').trim();
  if (!cleaned) {
    return 'Personal memory captured by the user.';
  }
  return `Photo labeled "${cleaned}".`;
};

export const inferPhoto = async ({ filename }) => {
  const description = buildFilenameDescription(filename);
  const topics = extractTopics(description);
  return {
    description,
    objects: [],
    emotions: [],
    topics,
  };
};

export const transcribeAudio = async () => ({
  transcription: '',
  topics: [],
});

export const inferVideo = async ({ filename }) => {
  const description = buildFilenameDescription(filename);
  const topics = extractTopics(description);
  return {
    description,
    topics,
    transcription: '',
  };
};
