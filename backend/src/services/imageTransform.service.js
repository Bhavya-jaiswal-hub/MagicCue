import { transformAndUploadVersion } from './cloudinary.service.js';

const PRESET_TRANSFORMATIONS = {
  none: [],
  crisp: [{ effect: 'improve' }, { effect: 'sharpen:80' }],
  mono: [{ effect: 'grayscale' }],
  grayscale: [{ effect: 'grayscale' }],
  sepia: [{ effect: 'sepia:80' }],
  vivid: [{ effect: 'vibrance:50' }, { effect: 'saturation:30' }],
  warm: [{ effect: 'sepia:25' }, { effect: 'brightness:5' }],
  cool: [{ effect: 'blue:20' }, { effect: 'contrast:10' }],
  vintage: [{ effect: 'sepia:45' }, { effect: 'contrast:15' }],
  blur: [{ effect: 'blur:300' }],
  sharpen: [{ effect: 'sharpen:120' }],
};

/**
 * Resize an image via Cloudinary and persist the resulting asset in user versions/.
 */
export const applyResizeTransform = async ({
  sourceUrl,
  sourceFormat,
  userId,
  width,
  height,
  maintainAspectRatio,
  fitMode,
}) => {
  let crop = fitMode || 'fit';
  if (!maintainAspectRatio) {
    crop = 'scale';
  } else if (crop === 'scale') {
    crop = 'fit';
  }

  return transformAndUploadVersion({
    sourceUrl,
    userId,
    format: sourceFormat,
    transformation: [{ width, height, crop }],
  });
};

/**
 * Compress an image via Cloudinary quality settings and persist in user versions/.
 */
export const applyCompressTransform = async ({
  sourceUrl,
  sourceFormat,
  userId,
  mode,
  quality,
}) => {
  const qualityValue = mode === 'auto' ? 'auto:good' : quality;

  return transformAndUploadVersion({
    sourceUrl,
    userId,
    format: sourceFormat,
    transformation: [{ quality: qualityValue }],
  });
};

/**
 * Apply preset and/or manual adjustments via Cloudinary and persist in user versions/.
 */
export const applyFilterTransform = async ({
  sourceUrl,
  sourceFormat,
  userId,
  preset = 'none',
  adjustments = {},
}) => {
  const transformation = [...(PRESET_TRANSFORMATIONS[preset] || [])];

  const brightness = adjustments.brightness ?? 100;
  const contrast = adjustments.contrast ?? 100;
  const saturation = adjustments.saturation ?? 100;
  const blur = adjustments.blur ?? 0;

  if (brightness !== 100) {
    transformation.push({ effect: `brightness:${Math.round((brightness - 100) * 0.8)}` });
  }
  if (contrast !== 100) {
    transformation.push({ effect: `contrast:${Math.round((contrast - 100) * 0.8)}` });
  }
  if (saturation !== 100) {
    transformation.push({ effect: `saturation:${Math.round(saturation - 100)}` });
  }
  if (blur > 0) {
    transformation.push({ effect: `blur:${Math.round(blur * 80)}` });
  }

  return transformAndUploadVersion({
    sourceUrl,
    userId,
    format: sourceFormat,
    transformation,
  });
};

/**
 * Convert an image to targetFormat (png, jpg, webp, avif) via Cloudinary and persist.
 */
export const applyConvertTransform = async ({ sourceUrl, userId, targetFormat }) => {
  const transformation = targetFormat === 'jpg' ? [{ quality: 90 }] : [];

  return transformAndUploadVersion({
    sourceUrl,
    userId,
    format: targetFormat,
    transformation,
  });
};
