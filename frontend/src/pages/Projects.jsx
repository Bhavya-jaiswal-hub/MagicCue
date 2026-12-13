import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { downloadVersionFile } from '../api/image.api.js';
import { deleteProject, listProjects, restoreProject, updateProject } from '../api/project.api.js';
import {
  Button,
  EmptyState,
  InputField,
  Modal,
  Skeleton,
  ToastContainer,
} from '../components/common/index.js';
import { AppShell } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';

const OPERATION_LABELS = {
  remove_bg: 'Background Removal',
  resize: 'Resize',
  compress: 'Compression',
  filter: 'Filters',
  convert: 'Format Convert',
};

const formatEditedDate = (isoDate) => {
  if (!isoDate) return 'Recently';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * My Projects Library (/projects) matching design/screens/projects/code.html.
 */
export default function Projects() {
  const { user, subscription, usage } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);

  const [projectsState, setProjectsState] = useState({
    loading: true,
    items: [],
    total: 0,
    totalPages: 1,
    error: null,
  });

  const [toasts, setToasts] = useState([]);
  const [downloadingId, setDownloadingId] = useState(null);

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState('');
  const [renaming, setRenaming] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, ...toast }]);
      if (toast.type !== 'error') {
        window.setTimeout(() => dismissToast(id), 5000);
      }
      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchProjects = useCallback(async () => {
    setProjectsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await listProjects({
        search: debouncedSearch,
        sort: sortOrder,
        operationType: typeFilter,
        page,
        limit: 12,
      });
      setProjectsState({
        loading: false,
        items: Array.isArray(data?.items) ? data.items : [],
        total: data?.total ?? 0,
        totalPages: data?.totalPages ?? 1,
        error: null,
      });
    } catch (error) {
      setProjectsState((prev) => ({
        ...prev,
        loading: false,
        error,
      }));
    }
  }, [debouncedSearch, sortOrder, typeFilter, page]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const shellUsage = usage
    ? {
        ...usage,
        planName: usage.planName || subscription?.planName || 'Free Plan',
      }
    : null;

  const hasActiveFilters = Boolean(debouncedSearch) || typeFilter !== 'all';

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setSortOrder('newest');
    setPage(1);
  };

  const handleDownload = async (project) => {
    const projectId = project.id || project._id;
    if (!projectId || !project.activeVersionId) return;
    setDownloadingId(projectId);
    try {
      const ext = (project.activeFormat || 'png').toLowerCase();
      const safeName = (project.name || 'magiccue-project')
        .replace(/[^a-zA-Z0-9-_]+/g, '-')
        .toLowerCase();
      await downloadVersionFile(projectId, project.activeVersionId, `${safeName}.${ext}`);
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Download failed',
        message: error?.message || 'Unable to download this project right now.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const openRenameModal = (project) => {
    setRenameTarget(project);
    setRenameValue(project.name || '');
    setRenameError('');
  };

  const handleRenameSubmit = async (event) => {
    event.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError('Project name cannot be empty.');
      return;
    }
    if (trimmed.length > 100) {
      setRenameError('Project name must be 100 characters or fewer.');
      return;
    }

    const projectId = renameTarget.id || renameTarget._id;
    setRenaming(true);
    setRenameError('');
    try {
      await updateProject(projectId, { name: trimmed });
      setProjectsState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          (item.id || item._id) === projectId ? { ...item, name: trimmed } : item
        ),
      }));
      setRenameTarget(null);
      pushToast({
        type: 'success',
        title: 'Project renamed',
        message: `Updated project name to "${trimmed}".`,
      });
    } catch (error) {
      setRenameError(error?.message || 'Failed to rename project.');
    } finally {
      setRenaming(false);
    }
  };

  const handleRestoreProject = async (projectId, projectName) => {
    try {
      await restoreProject(projectId);
      pushToast({
        type: 'success',
        title: 'Project restored',
        message: `"${projectName}" is back in My Projects.`,
      });
      fetchProjects();
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Restore failed',
        message: error?.message || 'Unable to restore project.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const projectId = deleteTarget.id || deleteTarget._id;
    const projectName = deleteTarget.name;
    setDeleting(true);
    try {
      await deleteProject(projectId);
      setDeleteTarget(null);
      pushToast({
        type: 'info',
        title: 'Project moved to trash',
        message: `"${projectName}" will be permanently purged after 30 days.`,
        actionLabel: 'Undo',
        onAction: () => handleRestoreProject(projectId, projectName),
      });
      fetchProjects();
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Delete failed',
        message: error?.message || 'Unable to delete project. Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell user={user} usage={shellUsage}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">My Projects</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Manage, reopen, or export your saved image editing projects.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="self-start sm:self-auto inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary font-label text-label-lg transition-colors duration-state-change shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New Project</span>
        </Link>
      </header>

      {/* Search, Filter & Sort Toolbar */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-gutter-md">
        <div className="relative flex-1 max-w-md">
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="projectSearch"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search projects by name..."
            aria-label="Search projects"
            className="w-full rounded border border-light-outline-variant bg-light-surface pl-9 pr-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            id="typeFilter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by editing type"
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          >
            <option value="all">All editing types</option>
            <option value="remove_bg">Background Removal</option>
            <option value="resize">Resize</option>
            <option value="compress">Compression</option>
            <option value="filter">Filters</option>
            <option value="convert">Format Convert</option>
          </select>

          <select
            id="sortOrder"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            aria-label="Sort projects"
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          >
            <option value="newest">Last edited (Newest)</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Project name (A–Z)</option>
          </select>
        </div>
      </section>

      {/* Loading Skeletons */}
      {projectsState.loading && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden p-gutter-md flex flex-col gap-gutter-sm"
            >
              <Skeleton variant="rect" className="aspect-[4/3] w-full" />
              <Skeleton variant="text" lines={2} />
            </div>
          ))}
        </section>
      )}

      {/* Error State */}
      {!projectsState.loading && projectsState.error && (
        <div
          role="alert"
          className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
        >
          <p className="font-body text-body-md text-light-on-surface-variant">
            {projectsState.error?.message || 'Unable to load projects right now.'}
          </p>
          <Button variant="secondary" size="sm" onClick={fetchProjects}>
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!projectsState.loading && !projectsState.error && projectsState.items.length === 0 && (
        <EmptyState
          icon={hasActiveFilters ? 'search_off' : 'photo_library'}
          title={hasActiveFilters ? 'No projects match your search' : 'No projects yet'}
          description={
            hasActiveFilters
              ? 'Try a different keyword or clear your active filters.'
              : 'Upload your first image to remove backgrounds, resize, compress, or apply studio filters.'
          }
          actionLabel={hasActiveFilters ? 'Clear filters' : 'Upload First Image'}
          onAction={hasActiveFilters ? handleClearFilters : undefined}
          actionTo={hasActiveFilters ? undefined : '/dashboard'}
        />
      )}

      {/* Projects Grid */}
      {!projectsState.loading && !projectsState.error && projectsState.items.length > 0 && (
        <>
          <section
            id="projectsGrid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
          >
            {projectsState.items.map((project) => {
              const projectId = project.id || project._id;
              const badgeLabel = project.lastOperationType
                ? OPERATION_LABELS[project.lastOperationType]
                : null;
              const dimensionsLabel =
                project.width && project.height ? `${project.width} × ${project.height} px` : null;

              return (
                <article
                  key={projectId}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm flex flex-col justify-between h-full"
                >
                  <div>
                    <Link
                      to={`/editor/${projectId}`}
                      className="block aspect-[4/3] bg-light-surface-container-low overflow-hidden relative group"
                    >
                      {project.thumbnailUrl ? (
                        <img
                          src={project.thumbnailUrl}
                          alt={project.name}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-state-change"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span
                            className="material-symbols-outlined text-[32px] text-light-outline"
                            aria-hidden="true"
                          >
                            image
                          </span>
                        </div>
                      )}
                      {badgeLabel && (
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-deep-charcoal/85 text-light-on-primary-container font-label text-label-md">
                          {badgeLabel}
                        </span>
                      )}
                    </Link>

                    <div className="p-gutter-md">
                      <div className="flex items-start justify-between gap-gutter-xs">
                        <h2 className="font-title text-title-md text-light-on-surface truncate">
                          {project.name}
                        </h2>
                        <button
                          type="button"
                          onClick={() => openRenameModal(project)}
                          aria-label={`Rename ${project.name}`}
                          title="Rename project"
                          className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change shrink-0"
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            edit
                          </span>
                        </button>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-1 tabular-nums">
                        Edited {formatEditedDate(project.updatedAt)}
                        {dimensionsLabel ? ` · ${dimensionsLabel}` : ''}
                        {project.activeFormat ? ` · ${project.activeFormat.toUpperCase()}` : ''}
                      </p>
                    </div>
                  </div>

                  <footer className="px-gutter-md pb-gutter-md pt-gutter-sm border-t border-light-outline-variant flex items-center gap-gutter-xs">
                    <Link
                      to={`/editor/${projectId}`}
                      className="flex-1 inline-flex items-center justify-center px-3 py-1.5 rounded bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary transition-colors duration-state-change"
                    >
                      Open Project
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDownload(project)}
                      disabled={downloadingId === projectId || !project.activeVersionId}
                      aria-label={`Download ${project.name}`}
                      title="Download latest version"
                      className="w-8 h-8 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low inline-flex items-center justify-center disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {downloadingId === projectId ? 'hourglass_top' : 'download'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Delete ${project.name}`}
                      title="Delete project"
                      className="w-8 h-8 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </footer>
                </article>
              );
            })}
          </section>

          {/* Pagination */}
          {projectsState.totalPages > 1 && (
            <nav
              aria-label="Projects pagination"
              className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Page {page} of {projectsState.totalPages} ({projectsState.total} projects)
              </span>
              <div className="flex items-center gap-gutter-sm">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= projectsState.totalPages}
                  onClick={() => setPage((p) => Math.min(projectsState.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      {/* Rename Modal */}
      <Modal
        isOpen={Boolean(renameTarget)}
        onClose={() => !renaming && setRenameTarget(null)}
        title="Rename Project"
        description="Enter a new name for your project (1–100 characters)."
      >
        <form onSubmit={handleRenameSubmit} className="flex flex-col gap-gutter-md">
          <InputField
            id="renameProjectInput"
            label="Project Name"
            value={renameValue}
            onChange={(e) => {
              setRenameValue(e.target.value);
              if (renameError) setRenameError('');
            }}
            maxLength={100}
            error={renameError}
            autoFocus
          />
          <div className="flex items-center justify-end gap-gutter-sm">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRenameTarget(null)}
              disabled={renaming}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={renaming}>
              Save Name
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Project?"
        description={`"${deleteTarget?.name || 'This project'}" will be hidden immediately and permanently purged from cloud storage after 30 days.`}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button type="button" variant="danger" onClick={handleConfirmDelete} loading={deleting}>
              Delete Project
            </Button>
          </>
        }
      />
    </AppShell>
  );
}
