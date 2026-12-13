import { fileTypeFromBuffer } from 'file-type';
import AppError from './AppError.js';

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const normalizeMimeType = (mime) => {
  if (!mime || typeof mime !== 'string') return '';
  const lower = mime.trim().toLowerCase();
  return lower === 'image/jpg' ? 'image/jpeg' : lower;
};

/**
 * Validate actual buffer magic bytes using file-type to reject renamed SVG/HTML/EXE/TXT uploads.
 */
export const validateImageMagicBytes = async (buffer, declaredMimeType = '') => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Uploaded file is empty', 400, 'EMPTY_FILE');
  }

  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime)) {
    throw new AppError('Supported formats: JPG, PNG, WebP', 400, 'INVALID_FILE_TYPE');
  }

  const normalizedDeclared = normalizeMimeType(declaredMimeType);
  if (normalizedDeclared && normalizedDeclared !== detected.mime) {
    throw new AppError('Supported formats: JPG, PNG, WebP', 400, 'INVALID_FILE_TYPE');
  }

  return {
    mimeType: detected.mime,
    ext: detected.ext,
  };
};
