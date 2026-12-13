import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext.jsx';
import useAuth from '../../hooks/useAuth.js';
import BrandMark from './BrandMark.jsx';
import NotificationBell from './NotificationBell.jsx';

const TOOL_NAV_ITEMS = [
  { label: 'AI Background Remover', icon: 'layers_clear', to: '/dashboard?tool=bg', toolKey: 'bg' },
  { label: 'Resize Image', icon: 'aspect_ratio', to: '/dashboard?tool=resize', toolKey: 'resize' },
  {
    label: 'Compress Image',
    icon: 'compress',
    to: '/dashboard?tool=compress',
    toolKey: 'compress',
  },
  { label: 'Image Filters', icon: 'tune', to: '/dashboard?tool=filters', toolKey: 'filters' },
  {
    label: 'Format Converter',
    icon: 'transform',
    to: '/dashboard?tool=convert',
    toolKey: 'convert',
  },
];

const WORKSPACE_NAV_ITEMS = [
  { label: 'My Projects', icon: 'folder_open', to: '/projects' },
  { label: 'History', icon: 'history', to: '/history' },
  { label: 'Pricing / Upgrade', icon: 'workspace_premium', to: '/pricing' },
  { label: 'Settings', icon: 'settings', to: '/settings' },
];

/**
 * Authenticated user workspace shell matching dashboard/code.html.
 */
export default function AppShell({
  children,
  user = null,
  usage = null,
  notifications: notificationsProp,
  unreadCount: unreadCountProp,
  onMarkRead: onMarkReadProp,
  onMarkAllRead: onMarkAllReadProp,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const notificationCtx = useNotifications();

  const notifications = notificationsProp ?? notificationCtx?.notifications ?? [];
  const unreadCount = unreadCountProp ?? notificationCtx?.unreadCount ?? 0;
  const onMarkRead = onMarkReadProp ?? notificationCtx?.markRead;
  const onMarkAllRead = onMarkAllReadProp ?? notificationCtx?.markAllRead;
  const notificationsLoading = notificationCtx?.loading ?? false;
  const notificationsError = notificationCtx?.error ?? false;
  const onRetryNotifications = notificationCtx?.refreshNotifications;

  const activeTool = new URLSearchParams(location.search).get('tool');

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      setDrawerOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const creditsLimit = usage?.aiCreditsLimit ?? 0;
  const creditsUsed = usage?.aiCreditsUsed ?? 0;
  const creditsRemaining = Math.max(0, creditsLimit - creditsUsed);
  const creditPercent =
    creditsLimit > 0 ? Math.min(100, Math.round((creditsRemaining / creditsLimit) * 100)) : 0;

  const isActiveLink = (path, toolKey) => {
    if (toolKey) {
      return location.pathname === '/dashboard' && activeTool === toolKey;
    }
    if (path === '/dashboard') {
      return location.pathname === '/dashboard' && !activeTool;
    }
    return location.pathname.startsWith(path);
  };

  const renderNavLink = (item) => {
    const active = isActiveLink(item.to, item.toolKey);
    return (
      <Link
        key={item.label}
        to={item.to}
        onClick={() => setDrawerOpen(false)}
        className={`flex items-center gap-gutter-sm px-3 py-2 rounded font-label text-label-lg transition-colors duration-state-change ${
          active
            ? 'bg-light-secondary-container text-light-on-secondary-container'
            : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between px-2 py-1">
          <BrandMark to="/dashboard" />
          <div className="hidden lg:block">
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              loading={notificationsLoading}
              error={notificationsError}
              onRetry={onRetryNotifications}
              onMarkRead={onMarkRead}
              onMarkAllRead={onMarkAllRead}
            />
          </div>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Dashboard navigation">
          {renderNavLink({ label: 'Dashboard', icon: 'dashboard', to: '/dashboard' })}
          {TOOL_NAV_ITEMS.map(renderNavLink)}

          <div className="my-2 border-t border-light-outline-variant" />

          {WORKSPACE_NAV_ITEMS.map(renderNavLink)}

          {user?.role === 'admin' && (
            <>
              <div className="my-2 border-t border-light-outline-variant" />
              {renderNavLink({
                label: 'Admin Console',
                icon: 'admin_panel_settings',
                to: '/admin',
              })}
            </>
          )}
        </nav>
      </div>

      <div className="flex flex-col gap-gutter-md pt-gutter-md">
        <div className="p-3.5 rounded-md bg-light-surface border border-light-outline-variant flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface">
              {usage?.planName || 'Free Plan'}
            </span>
            <span className="font-mono text-mono-sm text-light-primary tabular-nums">
              {creditsRemaining} / {creditsLimit}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary-container rounded-full transition-all duration-state-change"
              style={{ width: `${creditPercent}%` }}
            />
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            AI credits remaining this cycle
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name || 'User avatar'}
              className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
            />
          ) : (
            <span className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md inline-flex items-center justify-center shrink-0">
              {(user?.name || 'M').charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="font-label text-label-md text-light-on-surface truncate">
              {user?.name || 'MagicCue User'}
            </div>
            <div className="font-body text-body-sm text-light-on-surface-variant truncate">
              {user?.email || 'Sign in to sync'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change disabled:opacity-50 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest border-r border-light-outline-variant justify-between p-gutter-md overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md h-14 flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              menu
            </span>
          </button>
          <BrandMark to="/dashboard" compact />
        </div>

        <div className="flex items-center gap-gutter-xs">
          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            loading={notificationsLoading}
            error={notificationsError}
            onRetry={onRetryNotifications}
            onMarkRead={onMarkRead}
            onMarkAllRead={onMarkAllRead}
          />
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name || 'User avatar'}
              className="w-8 h-8 rounded-full object-cover border border-light-outline-variant"
            />
          ) : (
            <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm inline-flex items-center justify-center">
              {(user?.name || 'M').charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-almost-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-light-surface-container-lowest border-r border-light-outline-variant flex flex-col justify-between p-gutter-md overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-gutter-md md:p-gutter-xl max-w-6xl mx-auto w-full flex flex-col gap-gutter-xl">
        {children}
      </main>
    </div>
  );
}
