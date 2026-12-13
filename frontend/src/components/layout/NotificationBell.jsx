import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatRelativeTime } from '../../utils/formatters.js';

/**
 * Notification Bell button with unread badge and dropdown popover (PRD Module 20).
 */
export default function NotificationBell({
  notifications = [],
  unreadCount = 0,
  loading = false,
  error = false,
  onRetry,
  onMarkRead,
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="relative p-2 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          notifications
        </span>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-electric-violet text-light-on-primary-container font-mono text-[10px] leading-4 text-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-md bg-light-surface-container-lowest border border-light-outline-variant shadow-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-gutter-md py-3 border-b border-light-outline-variant">
            <span className="font-headline text-title-md text-light-on-surface">Notifications</span>
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="font-label text-label-md text-light-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-light-outline-variant">
            {loading && notifications.length === 0 ? (
              <div className="p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">
                Loading notifications...
              </div>
            ) : error && notifications.length === 0 ? (
              <div className="p-gutter-md flex items-center justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
                <span>Could not load notifications.</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    aria-label="Retry loading notifications"
                    className="p-1.5 rounded hover:bg-light-surface-container-low text-light-primary inline-flex items-center"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                  </button>
                )}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">
                You&apos;re all caught up! No new notifications.
              </div>
            ) : (
              notifications.map((item) => {
                const itemId = item.id || item._id;
                return (
                  <button
                    key={itemId}
                    type="button"
                    onClick={() => {
                      if (!item.isRead) {
                        onMarkRead?.(itemId);
                      }
                      if (item.actionUrl) {
                        setOpen(false);
                        navigate(item.actionUrl);
                      }
                    }}
                    className={`w-full text-left px-gutter-md py-3 hover:bg-light-surface-container-low transition-colors duration-state-change ${
                      !item.isRead ? 'bg-light-secondary-container/30' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <p className="font-label text-label-md text-light-on-surface">{item.title}</p>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-electric-violet mt-1 shrink-0" />
                      )}
                    </div>
                    {item.message && (
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                        {item.message}
                      </p>
                    )}
                    {item.createdAt && (
                      <p className="font-mono text-[11px] text-light-outline mt-1">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
