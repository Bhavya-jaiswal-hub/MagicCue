import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as notificationApi from '../api/notification.api.js';
import useAuth from '../hooks/useAuth.js';

export const NotificationContext = createContext(null);

/**
 * Provides live MongoDB-backed notifications and unread badge state (PRD Module 20).
 */
export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setError(false);
      return;
    }

    setLoading(true);
    setError(false);
    try {
      const data = await notificationApi.getNotifications({ page: 1, limit: 20 });
      setNotifications(Array.isArray(data?.items) ? data.items : []);
      setUnreadCount(typeof data?.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // Fail silently without blocking core app (FR-20.2)
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const markRead = useCallback(
    async (id) => {
      if (!id) return;
      setNotifications((prev) =>
        prev.map((item) =>
          (item.id || item._id) === id && !item.isRead ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        const data = await notificationApi.markNotificationRead(id);
        if (typeof data?.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        refreshNotifications();
      }
    },
    [refreshNotifications]
  );

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationApi.markAllNotificationsRead();
    } catch {
      refreshNotifications();
    }
  }, [refreshNotifications]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refreshNotifications,
      markRead,
      markAllRead,
    }),
    [notifications, unreadCount, loading, error, refreshNotifications, markRead, markAllRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
