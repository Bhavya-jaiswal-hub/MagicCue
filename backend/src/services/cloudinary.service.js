import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import AppError from '../utils/AppError.js';

const assertCloudinaryReady = () => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Image storage service is not configured.',
      502,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }
};

/**
 * Stream an original image buffer to the user-scoped Cloudinary originals folder.
 */
export const uploadOriginalImage = ({ buffer, userId }) => {
  assertCloudinaryReady();

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Empty image buffer', 400, 'EMPTY_FILE');
  }

  const folder = `magiccue/users/${userId}/originals`;

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              error?.message || 'Failed to store original image in Cloudinary',
              502,
              'CLOUDINARY_UPLOAD_FAILED'
            )
          );
          return;
        }

        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          format: (result.format || '').toLowerCase(),
          width: result.width,
          height: result.height,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Stream a derived version buffer (e.g., ClearBackdrop transparent PNG) to user-scoped versions/.
 */
export const uploadVersionBuffer = ({ buffer, userId, format = 'png' }) => {
  assertCloudinaryReady();

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Empty image buffer', 400, 'EMPTY_FILE');
  }

  const folder = `magiccue/users/${userId}/versions`;

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        format,
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              error?.message || 'Failed to persist edited version in Cloudinary',
              502,
              'CLOUDINARY_UPLOAD_FAILED'
            )
          );
          return;
        }

        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          format: (result.format || format).toLowerCase(),
          width: result.width,
          height: result.height,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Apply Cloudinary transformations to a source Cloudinary URL and persist as a new version asset.
 */
export const transformAndUploadVersion = async ({
  sourceUrl,
  userId,
  transformation = [],
  format,
}) => {
  assertCloudinaryReady();

  if (typeof sourceUrl !== 'string' || !sourceUrl.startsWith('https://res.cloudinary.com/')) {
    throw new AppError('Invalid source image URL', 400, 'INVALID_SOURCE_URL');
  }

  const folder = `magiccue/users/${userId}/versions`;
  const options = {
    folder,
    resource_type: 'image',
    use_filename: false,
    unique_filename: true,
    overwrite: false,
  };

  if (Array.isArray(transformation) && transformation.length > 0) {
    options.transformation = transformation;
  }

  if (format) {
    options.format = format;
  }

  try {
    const result = await cloudinary.uploader.upload(sourceUrl, options);
    return {
      publicId: result.public_id,
      url: result.secure_url,
      format: (result.format || format || '').toLowerCase(),
      width: result.width,
      height: result.height,
      bytes: result.bytes,
    };
  } catch (error) {
    throw new AppError(
      error?.message || 'Cloudinary transformation failed',
      502,
      'CLOUDINARY_TRANSFORM_FAILED'
    );
  }
};

/**
 * Delete one or more Cloudinary image resources by public_id (used for rollback/cleanup).
 */
export const deleteResources = async (publicIds = []) => {
  const ids = (Array.isArray(publicIds) ? publicIds : [publicIds]).filter(Boolean);
  if (ids.length === 0 || !isCloudinaryConfigured()) {
    return { deleted: {} };
  }

  return cloudinary.api.delete_resources(ids, {
    resource_type: 'image',
    invalidate: true,
  });
};
