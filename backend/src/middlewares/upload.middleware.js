import multer from 'multer';
import Plan from '../models/Plan.js';
import Project from '../models/Project.js';
import Subscription from '../models/Subscription.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ALLOWED_IMAGE_MIME_TYPES } from '../utils/magicBytes.js';

const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB fallback if no plan exists

const formatLimitMb = (bytes) => {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
};

const normalizeDeclaredMime = (mime) => {
  const lower = (mime || '').trim().toLowerCase();
  return lower === 'image/jpg' ? 'image/jpeg' : lower;
};

/**
 * Resolve the user's active plan quotas (falling back to Free plan if needed).
 */
const resolveUserQuotas = async (userId) => {
  const activeSub = await Subscription.findOne({ userId, status: 'active' })
    .populate('planId')
    .lean();

  if (activeSub?.planId?.quotas) {
    return activeSub.planId.quotas;
  }

  const freePlan = await Plan.findOne({ code: 'free', isActive: true }).lean();
  if (freePlan?.quotas) {
    return freePlan.quotas;
  }

  return {
    maxUploadSizeBytes: DEFAULT_MAX_UPLOAD_SIZE_BYTES,
    maxProjects: null,
  };
};

/**
 * Enforce user project quota and parse single multipart `image` upload into memory buffer.
 */
export const uploadImageMiddleware = asyncHandler(async (req, res, next) => {
  const quotas = await resolveUserQuotas(req.user._id);
  const maxUploadSizeBytes =
    Number.isFinite(quotas?.maxUploadSizeBytes) && quotas.maxUploadSizeBytes > 0
      ? quotas.maxUploadSizeBytes
      : DEFAULT_MAX_UPLOAD_SIZE_BYTES;

  if (Number.isFinite(quotas?.maxProjects) && quotas.maxProjects > 0) {
    const activeProjectCount = await Project.countDocuments({
      userId: req.user._id,
      status: 'active',
    });

    if (activeProjectCount >= quotas.maxProjects) {
      throw new AppError(
        `Project limit reached (${quotas.maxProjects} active projects on your current plan). Upgrade or delete an existing project to continue.`,
        402,
        'QUOTA_EXCEEDED'
      );
    }
  }

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxUploadSizeBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const normalized = normalizeDeclaredMime(file.mimetype);
      if (!ALLOWED_IMAGE_MIME_TYPES.has(normalized)) {
        cb(new AppError('Supported formats: JPG, PNG, WebP', 400, 'INVALID_FILE_TYPE'));
        return;
      }
      cb(null, true);
    },
  }).single('image');

  upload(req, res, (err) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof AppError) {
      next(err);
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          new AppError(
            `File exceeds your plan's ${formatLimitMb(maxUploadSizeBytes)} upload limit.`,
            413,
            'FILE_TOO_LARGE'
          )
        );
        return;
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        next(new AppError('Expected a single file in the "image" field.', 400, 'INVALID_UPLOAD'));
        return;
      }
      next(new AppError(err.message, 400, 'UPLOAD_ERROR'));
      return;
    }

    next(err);
  });
});
