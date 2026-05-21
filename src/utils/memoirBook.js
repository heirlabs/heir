// Shared helpers for the Memoir Book client flow.
// Handles IPFS URL normalization, session media canonicalization,
// and building safe server-sync payloads.

const PUBLIC_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';
const IPFS_HASH_REGEX = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z0-9]{50,})$/;

export const SESSION_STORAGE_PREFIX = 'memoir-book-';
export const PRIVACY_ACK_VERSION = '1.0';
export const STATUS_VALUES = ['unstarted', 'in_progress', 'completed', 'skipped', 'blank_print'];

/**
 * Pull an IPFS hash (CIDv0 or CIDv1) out of a URL or raw string.
 */
export function extractIpfsHash(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (IPFS_HASH_REGEX.test(trimmed)) return trimmed;
  const ipfsMatch = trimmed.match(/ipfs\/(?:ipfs\/)?([A-Za-z0-9]+)/);
  if (ipfsMatch && ipfsMatch[1]) return ipfsMatch[1];
  return null;
}

/**
 * Convert a raw IPFS hash or legacy gateway URL into a canonical public gateway URL.
 * Returns the original value unchanged if it's not an IPFS reference.
 */
export function normalizeIpfsAssetUrl(url, ipfsHash) {
  const hash = ipfsHash || extractIpfsHash(url);
  if (hash) return `${PUBLIC_GATEWAY}${hash}`;
  return url || '';
}

function normalizePhoto(photo) {
  if (!photo || typeof photo !== 'object') return photo;
  const normalizedUrl = normalizeIpfsAssetUrl(photo.url, photo.ipfsHash);
  if (normalizedUrl === photo.url) return photo;
  return { ...photo, url: normalizedUrl };
}

/**
 * Walk the entire session shape and rewrite any IPFS URLs to the canonical public gateway.
 */
export function normalizeMemoirBookSessionMedia(session) {
  if (!session || typeof session !== 'object') return session;
  const next = { ...session };

  if (next.personalInfo?.coverPhotoUrl) {
    next.personalInfo = {
      ...next.personalInfo,
      coverPhotoUrl: normalizeIpfsAssetUrl(next.personalInfo.coverPhotoUrl, next.personalInfo.coverPhotoIpfsHash)
    };
  }

  if (next.stories && typeof next.stories === 'object') {
    const nextStories = {};
    for (const [cat, story] of Object.entries(next.stories)) {
      if (!story || typeof story !== 'object') {
        nextStories[cat] = story;
        continue;
      }
      const photos = Array.isArray(story.photos) ? story.photos.map(normalizePhoto) : story.photos;
      nextStories[cat] = photos === story.photos ? story : { ...story, photos };
    }
    next.stories = nextStories;
  }

  if (next.sectionMedia && typeof next.sectionMedia === 'object') {
    const nextMedia = {};
    for (const [key, media] of Object.entries(next.sectionMedia)) {
      if (!media || typeof media !== 'object') {
        nextMedia[key] = media;
        continue;
      }
      const url = normalizeIpfsAssetUrl(media.url, media.ipfsHash);
      nextMedia[key] = url === media.url ? media : { ...media, url };
    }
    next.sectionMedia = nextMedia;
  }

  return next;
}

const SERVER_SYNC_TOP_LEVEL_KEYS = new Set([
  'currentStep', 'completedSteps', 'skippedSteps',
  'hasPartner', 'hasChildren', 'hasGrandchildren',
  'personalInfo', 'stories', 'letters',
  'finalWishesIncluded', 'finalWishes',
  'estateIncluded', 'estate',
  'reflections', 'coverDesign', 'sectionMedia',
  'shippingAddress', 'productOptions',
  'email', 'bookMode', 'privacyAck', 'reminders'
]);

/**
 * Filter session updates to only contain whitelisted keys for server sync.
 */
export function buildMemoirSessionSyncPayload(updates) {
  if (!updates || typeof updates !== 'object') return {};
  const payload = {};
  for (const [key, value] of Object.entries(updates)) {
    if (SERVER_SYNC_TOP_LEVEL_KEYS.has(key) && value !== undefined) {
      payload[key] = value;
    }
  }
  return payload;
}

/**
 * Compute how many active steps the user has progressed through.
 */
export function computeProgressSummary(session, activeSteps) {
  const total = Array.isArray(activeSteps) ? activeSteps.length : 0;
  const completedSet = new Set(session?.completedSteps || []);
  const skippedSet = new Set(session?.skippedSteps || []);
  const completed = total > 0
    ? activeSteps.filter((_, idx) => completedSet.has(idx + 1)).length
    : 0;
  const skipped = total > 0
    ? activeSteps.filter(step => skippedSet.has(step.id)).length
    : 0;
  return { total, completed, skipped, remaining: Math.max(0, total - completed - skipped) };
}

/**
 * Return a normalized per-section state object: { status, skippedReason }
 */
export function getSectionState(session, sectionId, category) {
  if (!session) return { status: 'unstarted', skippedReason: '' };
  const skipped = (session.skippedSteps || []).includes(sectionId);
  if (skipped) return { status: 'skipped', skippedReason: '' };

  if (category && session.stories?.[category]?.sectionState?.status) {
    return session.stories[category].sectionState;
  }
  if (session.stepStates && session.stepStates[sectionId]) {
    return session.stepStates[sectionId];
  }
  return { status: 'unstarted', skippedReason: '' };
}

/**
 * Compute an estimated minutes-to-complete value from the active steps list.
 * Falls back to roughly 3 minutes per step if explicit estimates are missing.
 */
export function estimateRemainingMinutes(session, activeSteps) {
  if (!Array.isArray(activeSteps) || activeSteps.length === 0) return 0;
  const completedSet = new Set(session?.completedSteps || []);
  const skippedSet = new Set(session?.skippedSteps || []);
  let minutes = 0;
  activeSteps.forEach((step, idx) => {
    const oneBased = idx + 1;
    if (completedSet.has(oneBased) || skippedSet.has(step.id)) return;
    minutes += step.estimatedMinutes || estimateMinutesForType(step.type);
  });
  return minutes;
}

function estimateMinutesForType(type) {
  switch (type) {
    case 'welcome':
    case 'interlude':
      return 0;
    case 'info':
    case 'cover':
    case 'cover-media':
    case 'photo':
    case 'timeline':
    case 'branch':
      return 2;
    case 'story':
    case 'letter':
    case 'reflections':
      return 5;
    case 'final-wishes':
    case 'estate':
      return 8;
    default:
      return 3;
  }
}

/**
 * Quick test for whether the user has provided enough acknowledgement to start.
 */
export function isPrivacyAcknowledged(session) {
  if (!session?.privacyAck) return false;
  return Boolean(session.privacyAck.acknowledgedAt) &&
    session.privacyAck.version === PRIVACY_ACK_VERSION;
}
