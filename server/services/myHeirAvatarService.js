import fetch from 'node-fetch';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MyHeirAvatar');

const getAvatarServiceUrl = () => {
  const baseUrl = process.env.MYHEIR_AVATAR_SERVICE_URL;
  if (!baseUrl) {
    throw new Error('MYHEIR_AVATAR_SERVICE_URL is not configured');
  }
  return new URL('/render', baseUrl).toString();
};

export const generateAvatarVideo = async ({
  photoUrl,
  audioBuffer,
  audioMimeType,
  style = 'stylized',
  likenessMode = 'stylized',
  metadata = {}
}) => {
  if (!photoUrl) {
    throw new Error('Avatar photo URL is required');
  }
  if (!audioBuffer) {
    throw new Error('Avatar audio buffer is required');
  }

  const payload = {
    photoUrl,
    audioBase64: audioBuffer.toString('base64'),
    audioMimeType,
    style,
    likenessMode,
    metadata
  };

  const endpoint = getAvatarServiceUrl();
  const headers = {
    'Content-Type': 'application/json'
  };
  if (process.env.MYHEIR_AVATAR_SERVICE_TOKEN) {
    headers.Authorization = `Bearer ${process.env.MYHEIR_AVATAR_SERVICE_TOKEN}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    logger.error('Avatar generation failed', { status: response.status, errorText });
    throw new Error('Avatar generation failed');
  }

  const data = await response.json();
  return {
    videoUrl: data.videoUrl,
    ipfsHash: data.ipfsHash,
    durationSeconds: data.durationSeconds,
    provider: data.provider || 'sad-talker'
  };
};
