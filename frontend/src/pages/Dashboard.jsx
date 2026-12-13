import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getRecentProjects } from '../api/projects.api.js';
import {
  Button,
  EmptyState,
  Skeleton,
  ToastContainer,
  UpgradeModal,
} from '../components/common/index.js';
import { ProjectCard, QuickToolsGrid, UploadDropzone } from '../components/dashboard/index.js';
import { AppShell } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';
import useUpload from '../hooks/useUpload.js';
import { TOOL_BY_KEY } from '../utils/tools.js';

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

/**
 * Authenticated User Dashboard (/dashboard) matching design/screens/dashboard/code.html.
 */
export default function Dashboard() {
  const { user, subscription, usage } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef(null);
  const dropzoneRef = useRef(null);
  const [toasts, setToasts] = useState([]);
  const [upgradeModal, setUpgradeModal] = useState({ open: false, message: '' });

  const {
    uploading,
    progress: uploadProgress,
    statusText: uploadStatusText,
    error: uploadError,
    uploadFile,
    cancelUpload,
    resetError: resetUploadError,
  } = useUpload();

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, ...toast }]);
      window.setTimeout(() => dismissToast(id), 5000);
    },
    [dismissToast]
  );

  useEffect(() => {
    if (uploadError) {
      if (uploadError.status === 402 || uploadError.code === 'QUOTA_EXCEEDED') {
        setUpgradeModal({
          open: true,
          message:
            uploadError.message ||
            'You have reached the project or storage limit on your current plan.',
        });
      } else {
        pushToast({
          type: 'error',
          title: uploadError.title || 'Upload failed',
          message: uploadError.message,
        });
      }
    }
  }, [uploadError, pushToast]);

  const rawTool = searchParams.get('tool');
  const selectedToolKey = rawTool && TOOL_BY_KEY[rawTool] ? rawTool : null;

  const [projectsState, setProjectsState] = useState({
    loading: true,
    items: [],
    error: null,
  });

  const loadProjects = useCallback(async () => {
    setProjectsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const items = await getRecentProjects(6);
      setProjectsState({
        loading: false,
        items: Array.isArray(items) ? items.slice(0, 6) : [],
        error: null,
      });
    } catch (err) {
      setProjectsState({
        loading: false,
        items: [],
        error: err,
      });
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const focusDropzone = useCallback(() => {
    dropzoneRef.current?.focus({ preventScroll: true });
    dropzoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  useEffect(() => {
    if (selectedToolKey) {
      focusDropzone();
    }
  }, [selectedToolKey, focusDropzone]);

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Creator';
  const creditsLimit = usage?.aiCreditsLimit ?? 0;
  const creditsUsed = usage?.aiCreditsUsed ?? 0;
  const creditsRemaining = Math.max(0, creditsLimit - creditsUsed);
  const quotaRatio = creditsLimit > 0 ? creditsUsed / creditsLimit : 0;
  const isFreePlan = !subscription?.planCode || subscription.planCode === 'free';
  const showUpgradePrompt = isFreePlan || quotaRatio >= 0.8;

  const shellUsage = usage
    ? {
        ...usage,
        planName: usage.planName || subscription?.planName || 'Free Plan',
      }
    : null;

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleClearTool = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('tool');
    setSearchParams(nextParams, { replace: true });
  };

  const handleUploadFile = async (file) => {
    const result = await uploadFile(file);
    const createdProjectId = result?.project?._id || result?.project?.id;
    if (!createdProjectId) return;

    const toolQuery = selectedToolKey ? `?tool=${encodeURIComponent(selectedToolKey)}` : '';
    navigate(`/editor/${createdProjectId}${toolQuery}`);
  };

  return (
    <AppShell user={user} usage={shellUsage}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      {/* Greeting Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {getTimeGreeting()}, {firstName}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            What would you like to create today?
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-on-surface">
            <span
              className={`w-2 h-2 rounded-full ${
                creditsRemaining === 0 || quotaRatio >= 0.8 ? 'bg-warning' : 'bg-success'
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">{creditsRemaining} AI credits left</span>
          </span>
          <Button variant="primary" icon="add_photo_alternate" onClick={triggerFilePicker}>
            Upload Image
          </Button>
        </div>
      </header>

      {/* Upgrade CTA Banner (FR-3.4) */}
      {showUpgradePrompt && (
        <div className="p-gutter-md rounded-md bg-light-secondary-container/50 border border-electric-violet/25 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-start sm:items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-[22px] text-light-primary shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            >
              workspace_premium
            </span>
            <div>
              <p className="font-label text-label-lg text-light-on-surface">
                {quotaRatio >= 0.8
                  ? 'You are running low on monthly AI credits.'
                  : 'Unlock higher AI credit limits and larger uploads.'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Compare Pro and Business plans in INR (₹) to scale your studio workflow.
              </p>
            </div>
          </div>
          <Link
            to="/pricing"
            className="self-start sm:self-auto shrink-0 inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change font-label text-label-md shadow-sm"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {/* Drag-and-Drop Upload Zone */}
      <UploadDropzone
        fileInputRef={fileInputRef}
        dropzoneRef={dropzoneRef}
        selectedToolKey={selectedToolKey}
        onClearTool={handleClearTool}
        maxUploadSizeBytes={subscription?.quotas?.maxUploadSizeBytes}
        onUploadFile={handleUploadFile}
        uploading={uploading}
        uploadProgress={uploadProgress}
        uploadStatusText={uploadStatusText}
        uploadError={uploadError}
        onCancelUpload={cancelUpload}
        onResetUploadError={resetUploadError}
      />

      {/* Quick Tools */}
      <QuickToolsGrid selectedToolKey={selectedToolKey} onSelectTool={() => focusDropzone()} />

      {/* Recent Projects */}
      <section aria-label="Recent projects">
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface">Recent Projects</h2>
          <Link
            to="/projects"
            className="font-label text-label-md text-light-primary hover:underline"
          >
            View all projects
          </Link>
        </div>

        {projectsState.loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden p-gutter-md flex flex-col gap-gutter-sm"
              >
                <Skeleton variant="rect" className="aspect-[4/3] w-full" />
                <Skeleton variant="text" lines={2} />
              </div>
            ))}
          </div>
        )}

        {!projectsState.loading && projectsState.error && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
          >
            <p className="font-body text-body-md text-light-on-surface-variant">
              Unable to load recent projects right now.
            </p>
            <Button variant="secondary" size="sm" onClick={loadProjects}>
              Retry
            </Button>
          </div>
        )}

        {!projectsState.loading && !projectsState.error && projectsState.items.length === 0 && (
          <EmptyState
            icon="add_photo_alternate"
            title="Upload your first image to create a MagicCue project"
            description="Drop a JPG, PNG, or WEBP above—or choose a Quick Tool to start with background removal, resize, compression, filters, or format conversion."
            actionLabel="Upload Image"
            actionIcon="cloud_upload"
            onAction={triggerFilePicker}
          />
        )}

        {!projectsState.loading && !projectsState.error && projectsState.items.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {projectsState.items.map((project) => (
              <ProjectCard key={project._id || project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <UpgradeModal
        isOpen={upgradeModal.open}
        onClose={() => setUpgradeModal({ open: false, message: '' })}
        theme="light"
        message={upgradeModal.message}
      />
    </AppShell>
  );
}
