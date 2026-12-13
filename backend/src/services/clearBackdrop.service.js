import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const REQUEST_TIMEOUT_MS = 30000;
const RETRY_DELAY_MS = 500;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const MIME_BY_FORMAT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

/**
 * Fetch the source image from Cloudinary and forward it to ClearBackdrop API.
 * Verified contract (DEC-01):
 *   POST CLEARBACKDROP_API_URL
 *   Header: X-API-Key: <CLEARBACKDROP_API_KEY>
 *   Body: multipart/form-data with field "image"
 *   Response: raw PNG binary (image/png)
 */
export const removeBackground = async ({ sourceUrl, format = 'png' }) => {
  if (!env.CLEARBACKDROP_API_KEY) {
    throw new AppError(
      'AI background removal service is not configured.',
      502,
      'CLEARBACKDROP_NOT_CONFIGURED'
    );
  }

  if (typeof sourceUrl !== 'string' || !sourceUrl.startsWith('https://res.cloudinary.com/')) {
    throw new AppError('Invalid source image URL', 400, 'INVALID_SOURCE_URL');
  }

  let sourceBuffer;
  try {
    const sourceResponse = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!sourceResponse.ok) {
      throw new Error(`Source image fetch failed with status ${sourceResponse.status}`);
    }
    sourceBuffer = Buffer.from(await sourceResponse.arrayBuffer());
  } catch (err) {
    throw new AppError(
      err?.message || 'Failed to fetch source image for background removal',
      502,
      'SOURCE_FETCH_FAILED'
    );
  }

  const normalizedFormat = (format || 'png').toLowerCase();
  const mimeType = MIME_BY_FORMAT[normalizedFormat] || 'image/png';
  const filename = `source.${normalizedFormat}`;

  const attemptRequest = async () => {
    const formData = new FormData();
    const fileBlob = new Blob([sourceBuffer], { type: mimeType });
    formData.append('image', fileBlob, filename);

    return fetch(env.CLEARBACKDROP_API_URL, {
      method: 'POST',
      headers: {
        'X-API-Key': env.CLEARBACKDROP_API_KEY,
      },
      body: formData,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  };

  let response;
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await attemptRequest();
      if (response.ok) {
        break;
      }

      // Bounded 1x retry only on 5xx server errors
      if (response.status >= 500 && attempt === 0) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      const errorText = await response.text().catch(() => '');
      console.error(
        `[ClearBackdrop Error] status=${response.status} body=${errorText.slice(0, 200)}`
      );

      let userMessage = 'AI service temporarily busy. Your credit was not charged.';
      if (response.status === 401 || response.status === 403) {
        userMessage =
          'AI service authentication failed (invalid ClearBackdrop API key). Your credit was not charged.';
      } else if (response.status === 429) {
        userMessage =
          'AI service rate limit reached. Please wait a moment and retry. Your credit was not charged.';
      }

      throw new AppError(userMessage, 502, 'CLEARBACKDROP_ERROR', {
        upstreamStatus: response.status,
        upstreamMessage: errorText.slice(0, 200),
      });
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      lastError = err;
      if (attempt === 0) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
    }
  }

  if (!response || !response.ok) {
    throw new AppError(
      lastError?.name === 'TimeoutError'
        ? 'AI background removal timed out. Your credit was not charged.'
        : 'AI service temporarily busy. Your credit was not charged.',
      502,
      'CLEARBACKDROP_ERROR'
    );
  }

  const pngBuffer = Buffer.from(await response.arrayBuffer());
  if (pngBuffer.length === 0) {
    throw new AppError(
      'AI service returned an empty image. Your credit was not charged.',
      502,
      'CLEARBACKDROP_EMPTY_RESPONSE'
    );
  }

  return {
    pngBuffer,
    mimeType: 'image/png',
  };
};
