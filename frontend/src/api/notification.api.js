import apiClient from './client.js';

/**
 * Fetch user notifications and unreadCount (GET /api/v1/notifications).
 */
export const getNotifications = async ({ page = 1, limit = 20 } = {}) => {
  const response = await apiClient.get('/notifications', {
    params: { page, limit },
  });
  return response.data?.data ?? response.data;
};

/**
 * Mark a single notification as read (PATCH /api/v1/notifications/:id/read).
 */
export const markNotificationRead = async (id) => {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data?.data ?? response.data;
};

/**
 * Mark all user notifications as read (PATCH /api/v1/notifications/read-all).
 */
export const markAllNotificationsRead = async () => {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data?.data ?? response.data;
};
