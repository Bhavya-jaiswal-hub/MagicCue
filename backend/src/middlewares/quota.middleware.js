import {
  assertAiCreditAvailable,
  assertStandardOpAvailable,
  assertUploadQuotaAvailable,
} from '../services/quota.service.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Pre-check AI credit availability before invoking ClearBackdrop.
 */
export const requireAiCreditQuota = asyncHandler(async (req, _res, next) => {
  req.usageRecord = await assertAiCreditAvailable(req.user._id);
  next();
});

/**
 * Pre-check standard operation availability before invoking Cloudinary transforms.
 */
export const requireStandardOpQuota = asyncHandler(async (req, _res, next) => {
  req.usageRecord = await assertStandardOpAvailable(req.user._id);
  next();
});

/**
 * Pre-check project count and storage capacity before accepting a file upload.
 */
export const requireUploadQuota = asyncHandler(async (req, _res, next) => {
  const { usage } = await assertUploadQuotaAvailable(req.user._id);
  req.usageRecord = usage;
  next();
});
