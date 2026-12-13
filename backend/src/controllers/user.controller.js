import { User } from '../models/index.js';
import { ensureUsageRecord } from '../services/quota.service.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const sanitizeUser = (user) => ({
  id: user._id.toString(),
  googleId: user.googleId,
  email: user.email,
  name: user.name,
  avatarUrl: user.avatarUrl,
  role: user.role,
  status: user.status,
  preferences: user.preferences,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

/**
 * GET /api/v1/users/me/usage
 * Return the authenticated user's current-period UsageRecord.
 */
export const getMyUsage = asyncHandler(async (req, res) => {
  const usage = await ensureUsageRecord(req.user._id);

  res.status(200).json({
    success: true,
    data: {
      usage,
    },
  });
});

/**
 * PATCH /api/v1/users/me
 * Update display name (2-80 chars) and editor preferences.
 * Strictly ignores email, role, and status to prevent privilege/identity tampering.
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const { name, preferences } = req.body;

  if (name !== undefined) {
    user.name = name;
  }

  if (preferences && typeof preferences === 'object') {
    if (preferences.defaultCanvasBg !== undefined) {
      user.preferences.defaultCanvasBg = preferences.defaultCanvasBg;
    }
    if (preferences.defaultExportFormat !== undefined) {
      user.preferences.defaultExportFormat = preferences.defaultExportFormat;
    }
    if (preferences.autoSaveProjects !== undefined) {
      user.preferences.autoSaveProjects = preferences.autoSaveProjects;
    }
    if (preferences.preserveExif !== undefined) {
      user.preferences.preserveExif = preferences.preserveExif;
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(user),
    },
  });
});
