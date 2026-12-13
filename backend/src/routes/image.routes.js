import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  compressImage,
  convertImage,
  downloadVersion,
  filterImage,
  removeBackground,
  resizeImage,
} from '../controllers/image.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireAiCreditQuota, requireStandardOpQuota } from '../middlewares/quota.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  compressSchema,
  convertSchema,
  downloadParamsSchema,
  filterSchema,
  imageProjectParamSchema,
  removeBgSchema,
  resizeSchema,
} from '../validators/image.validator.js';

const router = Router();

const imageProcessingLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user?._id || req.ip),
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many image processing requests. Please wait a minute and try again.',
    },
  },
});

router.use(requireAuth);

router.post(
  '/:projectId/remove-background',
  imageProcessingLimiter,
  requireAiCreditQuota,
  validate(imageProjectParamSchema, 'params'),
  validate(removeBgSchema, 'body'),
  removeBackground
);

router.post(
  '/:projectId/resize',
  imageProcessingLimiter,
  requireStandardOpQuota,
  validate(imageProjectParamSchema, 'params'),
  validate(resizeSchema, 'body'),
  resizeImage
);

router.post(
  '/:projectId/compress',
  imageProcessingLimiter,
  requireStandardOpQuota,
  validate(imageProjectParamSchema, 'params'),
  validate(compressSchema, 'body'),
  compressImage
);

router.post(
  '/:projectId/filter',
  imageProcessingLimiter,
  requireStandardOpQuota,
  validate(imageProjectParamSchema, 'params'),
  validate(filterSchema, 'body'),
  filterImage
);

router.post(
  '/:projectId/convert',
  imageProcessingLimiter,
  requireStandardOpQuota,
  validate(imageProjectParamSchema, 'params'),
  validate(convertSchema, 'body'),
  convertImage
);

router.get(
  '/:projectId/versions/:versionId/download',
  validate(downloadParamsSchema, 'params'),
  downloadVersion
);

export default router;
