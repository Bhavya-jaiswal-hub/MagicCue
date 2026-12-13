import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getMyUsage, updateMyProfile } from '../api/user.api.js';
import { Button, InputField, ToastContainer } from '../components/common/index.js';
import { AppShell } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';
import { formatBytes } from '../utils/formatters.js';

/**
 * User Profile & Account Settings (/settings) matching design/screens/settings/code.html.
 */
export default function Settings() {
  const { user, subscription, usage: authUsage, refreshSession, logout } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [nameError, setNameError] = useState('');
  const [defaultCanvasBg, setDefaultCanvasBg] = useState(
    user?.preferences?.defaultCanvasBg || 'checker-dark'
  );
  const [defaultExportFormat, setDefaultExportFormat] = useState(
    user?.preferences?.defaultExportFormat || 'png'
  );
  const [autoSaveProjects, setAutoSaveProjects] = useState(
    user?.preferences?.autoSaveProjects ?? true
  );
  const [preserveExif, setPreserveExif] = useState(user?.preferences?.preserveExif ?? false);

  const [liveUsage, setLiveUsage] = useState(authUsage);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    setDisplayName(user?.name || '');
    setDefaultCanvasBg(user?.preferences?.defaultCanvasBg || 'checker-dark');
    setDefaultExportFormat(user?.preferences?.defaultExportFormat || 'png');
    setAutoSaveProjects(user?.preferences?.autoSaveProjects ?? true);
    setPreserveExif(user?.preferences?.preserveExif ?? false);
  }, [user]);

  useEffect(() => {
    let active = true;
    getMyUsage()
      .then((data) => {
        if (active && data?.usage) {
          setLiveUsage(data.usage);
        }
      })
      .catch(() => {
        // Fallback to authUsage already in context
      });
    return () => {
      active = false;
    };
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, ...toast }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const handleSave = async (event) => {
    event?.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      setNameError('Display name must be between 2 and 80 characters.');
      return;
    }

    setSaving(true);
    setNameError('');
    try {
      await updateMyProfile({
        name: trimmed,
        preferences: {
          defaultCanvasBg,
          defaultExportFormat,
          autoSaveProjects,
          preserveExif,
        },
      });
      await refreshSession();
      pushToast({
        type: 'success',
        title: 'Settings saved',
        message: 'Your profile and editor preferences have been updated.',
      });
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Failed to save settings',
        message: error?.message || 'Please check your input and try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const currentUsage = liveUsage || authUsage;
  const shellUsage = currentUsage
    ? {
        ...currentUsage,
        planName: currentUsage.planName || subscription?.planName || 'Free Plan',
      }
    : null;

  const planName = subscription?.planName || 'Free Plan';
  const renewalText = subscription?.currentPeriodEnd
    ? `Renews ${new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`
    : 'Monthly free tier';

  return (
    <AppShell user={user} usage={shellUsage}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="max-w-4xl w-full flex flex-col gap-gutter-lg">
        <header>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Account Settings</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Manage your profile, Google connection, subscription, and editor preferences.
          </p>
        </header>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
          {/* Profile & Google Account */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-md">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || 'User avatar'}
                    className="w-16 h-16 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                ) : (
                  <span className="w-16 h-16 rounded-full bg-light-secondary-container text-light-on-secondary-container font-headline text-headline-md inline-flex items-center justify-center shrink-0">
                    {(user?.name || 'M').charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    {user?.name || 'MagicCue User'}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {user?.email}
                  </p>
                  <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md">
                    <span className="w-2 h-2 rounded-full bg-success" />
                    <span>Connected via Google OAuth</span>
                  </span>
                </div>
              </div>
              <Button
                type="submit"
                variant="primary"
                loading={saving}
                className="self-start sm:self-center"
              >
                Save Changes
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <InputField
                id="displayName"
                label="Display Name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (nameError) setNameError('');
                }}
                maxLength={80}
                error={nameError}
              />
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Google Email</span>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  readOnly
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-md text-light-on-surface-variant cursor-not-allowed"
                />
              </label>
            </div>
          </section>

          {/* Subscription & Usage Statistics */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Subscription &amp; Usage
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {planName} · {renewalText}
                </p>
              </div>
              <Link
                to="/pricing"
                className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors self-start"
              >
                Manage Plan
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="p-gutter-md rounded bg-light-surface border border-light-outline-variant">
                <div className="font-label text-label-md text-light-on-surface-variant">
                  AI Credits Used
                </div>
                <div className="font-headline text-headline-md text-light-on-surface mt-1 tabular-nums">
                  {currentUsage?.aiCreditsUsed ?? 0} / {currentUsage?.aiCreditsLimit ?? 0}
                </div>
              </div>
              <div className="p-gutter-md rounded bg-light-surface border border-light-outline-variant">
                <div className="font-label text-label-md text-light-on-surface-variant">
                  Cloud Storage
                </div>
                <div className="font-headline text-headline-md text-light-on-surface mt-1 tabular-nums">
                  {formatBytes(currentUsage?.storageUsedBytes ?? 0)} /{' '}
                  {formatBytes(currentUsage?.storageLimitBytes ?? 0)}
                </div>
              </div>
              <div className="p-gutter-md rounded bg-light-surface border border-light-outline-variant">
                <div className="font-label text-label-md text-light-on-surface-variant">
                  Standard Ops Used
                </div>
                <div className="font-headline text-headline-md text-light-on-surface mt-1 tabular-nums">
                  {currentUsage?.standardOpsUsed ?? 0} / {currentUsage?.standardOpsLimit ?? 0}
                </div>
              </div>
            </div>
          </section>

          {/* Editor Preferences */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface">Editor Preferences</h2>

            <label className="flex items-center justify-between py-2 border-b border-light-outline-variant cursor-pointer">
              <div>
                <div className="font-label text-label-lg text-light-on-surface">
                  Auto-save projects to cloud
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Automatically sync every edit step to My Projects
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoSaveProjects}
                onChange={(e) => setAutoSaveProjects(e.target.checked)}
                className="rounded border-light-outline-variant text-electric-violet focus:ring-electric-violet"
              />
            </label>

            <label className="flex items-center justify-between py-2 border-b border-light-outline-variant cursor-pointer">
              <div>
                <div className="font-label text-label-lg text-light-on-surface">
                  Preserve EXIF metadata on export
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Keep camera profile and color space tags when converting formats
                </div>
              </div>
              <input
                type="checkbox"
                checked={preserveExif}
                onChange={(e) => setPreserveExif(e.target.checked)}
                className="rounded border-light-outline-variant text-electric-violet focus:ring-electric-violet"
              />
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm py-2 border-b border-light-outline-variant">
              <div>
                <div className="font-label text-label-lg text-light-on-surface">
                  Default canvas background
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Transparency checkerboard style in the studio editor
                </div>
              </div>
              <select
                aria-label="Default canvas background"
                value={defaultCanvasBg}
                onChange={(e) => setDefaultCanvasBg(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
              >
                <option value="checker-dark">Dark Checkerboard</option>
                <option value="checker-light">Light Checkerboard</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-1">
              <div>
                <div className="font-label text-label-lg text-light-on-surface">
                  Default export format
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Used when clicking quick download
                </div>
              </div>
              <select
                aria-label="Default export format"
                value={defaultExportFormat}
                onChange={(e) => setDefaultExportFormat(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
              >
                <option value="png">PNG (Transparent)</option>
                <option value="webp">WEBP (Optimized)</option>
                <option value="jpg">JPG (High Quality)</option>
              </select>
            </div>
          </section>
        </form>

        {/* Logout Section */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface">Sign out of MagicCue</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              End your current session on this browser.
            </p>
          </div>
          <Button
            type="button"
            variant="danger"
            icon="logout"
            loading={signingOut}
            onClick={handleSignOut}
          >
            Logout
          </Button>
        </section>
      </div>
    </AppShell>
  );
}
