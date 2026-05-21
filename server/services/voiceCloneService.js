import User from '../models/User.js';

const ELEVENLABS_BASE_URL = 'https://api.elevenlabs.io/v1';

const getApiKey = () => process.env.ELEVENLABS_API_KEY;

const buildHeaders = (extra = {}) => ({
  ...extra,
  'xi-api-key': getApiKey(),
});

const ensureApiKey = () => {
  if (!getApiKey()) {
    throw new Error('ELEVENLABS_API_KEY is not configured');
  }
};

const getUserVoiceProfile = (user) => user?.myHeir?.voiceProfile || null;

const saveUserVoiceProfile = async (userId, profile) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }
  user.myHeir = user.myHeir || {};
  user.myHeir.voiceProfile = {
    ...(user.myHeir.voiceProfile || {}),
    ...profile,
    updatedAt: new Date(),
  };
  await user.save();
  return user.myHeir.voiceProfile;
};

const bufferToBlob = (buffer, mimeType) => new Blob([buffer], { type: mimeType || 'audio/mpeg' });

export const createVoiceProfile = async ({ userId, name, audioBuffer, mimeType }) => {
  ensureApiKey();
  if (!audioBuffer) {
    throw new Error('Audio sample is required to create voice profile');
  }

  const form = new FormData();
  form.append('name', name || 'MyHeir Voice');
  form.append('files', bufferToBlob(audioBuffer, mimeType), 'voice-sample.mp3');

  const response = await fetch(`${ELEVENLABS_BASE_URL}/voices/add`, {
    method: 'POST',
    headers: buildHeaders(),
    body: form,
  });

  let data;
  try {
    data = await response.json();
  } catch (parseError) {
    if (response.ok) {
      throw new Error('Voice profile response was not valid JSON');
    }
    data = {};
  }
  if (!response.ok) {
    throw new Error(data?.detail?.message || data?.error || 'Failed to create voice profile');
  }

  const voiceId = data.voice_id || data.voiceId;
  if (!voiceId) {
    throw new Error('Voice profile response missing voice ID');
  }

  return saveUserVoiceProfile(userId, {
    voiceId,
    voiceName: name || data.name || 'MyHeir Voice',
    samplesCount: data.samples?.length || 1,
    totalDuration: data.samples?.reduce((sum, s) => sum + (s.duration || 0), 0) || 0,
    isReady: false,
  });
};

export const addVoiceSample = async ({ userId, audioBuffer, mimeType }) => {
  ensureApiKey();
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }
  const profile = getUserVoiceProfile(user);
  if (!profile?.voiceId) {
    throw new Error('Voice profile is not initialized');
  }

  const form = new FormData();
  form.append('files', bufferToBlob(audioBuffer, mimeType), 'voice-sample.mp3');

  const response = await fetch(`${ELEVENLABS_BASE_URL}/voices/${profile.voiceId}/add`, {
    method: 'POST',
    headers: buildHeaders(),
    body: form,
  });

  let data;
  try {
    data = await response.json();
  } catch (parseError) {
    if (response.ok) {
      throw new Error('Voice sample response was not valid JSON');
    }
    data = {};
  }
  if (!response.ok) {
    throw new Error(data?.detail?.message || data?.error || 'Failed to add voice sample');
  }

  const samplesCount = data.samples?.length || profile.samplesCount || 0;
  const totalDuration =
    data.samples?.reduce((sum, s) => sum + (s.duration || 0), 0) || profile.totalDuration || 0;

  return saveUserVoiceProfile(userId, {
    samplesCount,
    totalDuration,
    isReady: samplesCount >= 3 || totalDuration >= 60,
  });
};

export const getVoiceStatus = async ({ userId }) => {
  ensureApiKey();
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }
  const profile = getUserVoiceProfile(user);
  if (!profile?.voiceId) {
    return { hasVoice: false };
  }

  const response = await fetch(`${ELEVENLABS_BASE_URL}/voices/${profile.voiceId}`, {
    method: 'GET',
    headers: buildHeaders({ Accept: 'application/json' }),
  });

  let data;
  try {
    data = await response.json();
  } catch (parseError) {
    if (response.ok) {
      throw new Error('Voice status response was not valid JSON');
    }
    data = {};
  }
  if (!response.ok) {
    throw new Error(data?.detail?.message || data?.error || 'Failed to fetch voice status');
  }

  const samplesCount = data.samples?.length || profile.samplesCount || 0;
  const totalDuration =
    data.samples?.reduce((sum, s) => sum + (s.duration || 0), 0) || profile.totalDuration || 0;

  const updated = await saveUserVoiceProfile(userId, {
    samplesCount,
    totalDuration,
    voiceName: data.name || profile.voiceName,
    isReady: samplesCount >= 3 || totalDuration >= 60,
  });

  return {
    hasVoice: true,
    voiceId: updated.voiceId,
    voiceName: updated.voiceName,
    samplesCount: updated.samplesCount || samplesCount,
    totalDuration: updated.totalDuration || totalDuration,
    isReady: updated.isReady,
  };
};

export const synthesizeSpeech = async ({ userId, text }) => {
  ensureApiKey();
  if (!text || !text.trim()) {
    throw new Error('Text is required for speech synthesis');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }
  const profile = getUserVoiceProfile(user);
  if (!profile?.voiceId) {
    throw new Error('Voice profile is not initialized');
  }

  const response = await fetch(
    `${ELEVENLABS_BASE_URL}/text-to-speech/${profile.voiceId}`,
    {
      method: 'POST',
      headers: buildHeaders({
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      }),
      body: JSON.stringify({
        text,
        model_id: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Failed to synthesize speech');
  }

  const arrayBuffer = await response.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType: response.headers.get('content-type') || 'audio/mpeg',
  };
};
