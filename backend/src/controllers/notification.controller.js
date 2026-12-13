import { Notification } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/v1/notifications
 * List notifications scoped to req.user._id along with unreadCount.
 */
export const listNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const [total, unreadCount, items] = await Promise.all([
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
    Notification.find({ userId }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    data: {
      items: items.map((item) => ({
        ...item,
        id: item._id.toString(),
      })),
      unreadCount,
      total,
      page,
      limit,
      totalPages,
    },
  });
});

/**
 * PATCH /api/v1/notifications/:id/read
 * Mark a single notification as read (404 if not owned by req.user._id).
 */
export const markNotificationRead = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!notification) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }

  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  res.status(200).json({
    success: true,
    data: {
      notification: {
        ...notification,
        id: notification._id.toString(),
      },
      unreadCount,
    },
  });
});

/**
 * PATCH /api/v1/notifications/read-all
 * Mark all notifications for req.user._id as read.
 */
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });

  res.status(200).json({
    success: true,
    data: {
      unreadCount: 0,
    },
  });
});
