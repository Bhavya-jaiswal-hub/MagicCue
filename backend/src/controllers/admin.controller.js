import * as adminService from '../services/admin.service.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/v1/admin/metrics
 */
export const getMetrics = asyncHandler(async (_req, res) => {
  const metrics = await adminService.getPlatformMetrics();

  res.status(200).json({
    success: true,
    data: {
      metrics,
    },
  });
});

/**
 * GET /api/v1/admin/users
 */
export const getUsers = asyncHandler(async (req, res) => {
  const { search = '', status = '', page = 1, limit = 20 } = req.query;
  const result = await adminService.listUsers({ search, status, page, limit });

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * PATCH /api/v1/admin/users/:userId/status
 */
export const patchUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status } = req.body;

  const user = await adminService.updateUserStatus({
    targetUserId: userId,
    adminUserId: req.user._id,
    status,
  });

  res.status(200).json({
    success: true,
    data: {
      user,
    },
  });
});

/**
 * GET /api/v1/admin/operations/failed
 */
export const getFailedOperations = asyncHandler(async (req, res) => {
  const { provider = '', page = 1, limit = 20 } = req.query;
  const result = await adminService.listFailedOperations({ provider, page, limit });

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * GET /api/v1/admin/payments
 */
export const getPayments = asyncHandler(async (req, res) => {
  const { status = '', page = 1, limit = 20 } = req.query;
  const result = await adminService.listPayments({ status, page, limit });

  res.status(200).json({
    success: true,
    data: result,
  });
});
