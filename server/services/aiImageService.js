import axios from 'axios';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('AIImageService');

const VENICE_IMAGE_URL = process.env.VENICE_IMAGE_URL || 'https://api.venice.ai/api/v1/image/generate';
const DEFAULT_MODEL = process.env.VENICE_IMAGE_MODEL || 'flux-dev';
const REQUEST_TIMEOUT_MS = 60000;

/**
 * Generate an image from a text prompt. Returns { buffer, mimeType, prompt, model }.
 * Throws an error with a `code` property when the upstream service rejects the call.
 */
export async function generateImage({ prompt, width = 1024, height = 1280, style }) {
  const trimmed = (prompt || '').trim();
  if (!trimmed) {
    const err = new Error('Image prompt is empty.');
    err.code = 'EMPTY_PROMPT';
    throw err;
  }
  if (trimmed.length > 800) {
    const err = new Error('Prompt is too long. Please keep it under 800 characters.');
    err.code = 'PROMPT_TOO_LONG';
    throw err;
  }
  if (!process.env.VENICE_API_KEY) {
    const err = new Error('AI image generation is not configured on this server.');
    err.code = 'IMAGE_PROVIDER_UNCONFIGURED';
    throw err;
  }

  const safePrompt = `${trimmed}\n\nPainted in a tasteful, family-friendly style suitable for a memoir book cover. Avoid text or logos.`;
  const body = {
    model: DEFAULT_MODEL,
    prompt: safePrompt,
    width,
    height,
    steps: 30,
    return_binary: false,
    style_preset: style || 'cinematic'
  };

  let response;
  try {
    response = await axios.post(VENICE_IMAGE_URL, body, {
      headers: {
        Authorization: `Bearer ${process.env.VENICE_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      timeout: REQUEST_TIMEOUT_MS
    });
  } catch (axiosErr) {
    const status = axiosErr.response?.status;
    const reason = axiosErr.response?.data?.error || axiosErr.response?.data?.message || axiosErr.message;
    logger.error('Venice image generation failed', { status, reason });
    const err = new Error(reason || 'AI image provider returned an error.');
    err.code = status === 401 ? 'IMAGE_PROVIDER_UNAUTHORIZED'
      : status === 429 ? 'IMAGE_PROVIDER_RATE_LIMIT'
      : 'IMAGE_PROVIDER_ERROR';
    err.status = status || 502;
    throw err;
  }

  const images = response.data?.images || response.data?.data || [];
  const first = images[0];
  if (!first) {
    const err = new Error('AI provider returned no image.');
    err.code = 'IMAGE_PROVIDER_EMPTY';
    throw err;
  }

  let base64;
  let mimeType = 'image/png';
  if (typeof first === 'string') {
    base64 = first;
  } else if (typeof first.b64_json === 'string') {
    base64 = first.b64_json;
    mimeType = first.mime_type || mimeType;
  } else if (typeof first.image === 'string') {
    base64 = first.image;
    mimeType = first.mime_type || mimeType;
  } else if (typeof first.url === 'string') {
    const fetched = await axios.get(first.url, { responseType: 'arraybuffer', timeout: REQUEST_TIMEOUT_MS });
    return {
      buffer: Buffer.from(fetched.data),
      mimeType: fetched.headers['content-type'] || 'image/png',
      prompt: safePrompt,
      model: DEFAULT_MODEL
    };
  } else {
    const err = new Error('AI provider returned an unrecognized image payload.');
    err.code = 'IMAGE_PROVIDER_BAD_PAYLOAD';
    throw err;
  }

  const buffer = Buffer.from(base64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
  return {
    buffer,
    mimeType,
    prompt: safePrompt,
    model: DEFAULT_MODEL
  };
}

export function isImageProviderConfigured() {
  return Boolean(process.env.VENICE_API_KEY);
}

export default { generateImage, isImageProviderConfigured };
