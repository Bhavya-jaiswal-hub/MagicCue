import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getHistory } from '../api/history.api.js';
import { downloadVersionFile } from '../api/image.api.js';
import { Button, EmptyState, Skeleton, ToastContainer } from '../components/common/index.js';
import { AppShell } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';

const OPERATION_LABELS = {
  remove_bg: 'AI Background Removal',
  resize: 'Resize',
  compress: 'Compression',
  filter: 'Studio Filter',
  convert: 'Format Conversion',
};

const formatOperationSummary = (op) => {
  const base = OPERATION_LABELS[op.operationType] || op.operationType;
  const params = op.parameters || {};

  if (op.operationType === 'resize' && params.width && params.height) {
    return `${base} (${params.width} × ${params.height})`;
  }
  if (op.operationType === 'compress' && params.mode) {
    return params.mode === 'custom' && params.quality
      ? `${base} (${params.quality}%)`
      : `${base} (Auto)`;
  }
  if (op.operationType === 'filter' && params.preset && params.preset !== 'none') {
    return `${base} (${params.preset})`;
  }
  if (op.operationType === 'convert' && params.targetFormat) {
    return `${base} (${String(params.targetFormat).toUpperCase()})`;
  }
  return base;
};

const formatHistoryTimestamp = (isoDate) => {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${dateStr} · ${timeStr}`;
};

/**
 * Processing History (/history) matching design/screens/history/code.html.
 */
export default function History() {
  const { user, subscription, usage } = useAuth();

  const [operationFilter, setOperationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [historyState, setHistoryState] = useState({
    loading: true,
    items: [],
    total: 0,
    totalPages: 1,
    error: null,
  });

  const [downloadingId, setDownloadingId] = useState(null);
  const [toasts, setToasts] = useState([]);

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

  const fetchHistory = useCallback(async () => {
    setHistoryState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getHistory({
        operationType: operationFilter,
        status: statusFilter,
        page,
        limit: 20,
      });
      setHistoryState({
        loading: false,
        items: Array.isArray(data?.items) ? data.items : [],
        total: data?.total ?? 0,
        totalPages: data?.totalPages ?? 1,
        error: null,
      });
    } catch (error) {
      setHistoryState((prev) => ({
        ...prev,
        loading: false,
        error,
      }));
    }
  }, [operationFilter, statusFilter, page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const shellUsage = usage
    ? {
        ...usage,
        planName: usage.planName || subscription?.planName || 'Free Plan',
      }
    : null;

  const hasFilters = Boolean(operationFilter) || Boolean(statusFilter);

  const handleClearFilters = () => {
    setOperationFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleDownload = async (item) => {
    if (!item.projectId || !item.resultVersionId) return;
    setDownloadingId(item.id);
    try {
      const ext = (item.resultFormat || 'png').toLowerCase();
      const safeName = (item.projectName || 'magiccue-export')
        .replace(/[^a-zA-Z0-9-_]+/g, '-')
        .toLowerCase();
      await downloadVersionFile(item.projectId, item.resultVersionId, `${safeName}.${ext}`);
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Download failed',
        message: error?.message || 'Unable to download this version.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <AppShell user={user} usage={shellUsage}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Processing History
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Track every AI background removal, resize, compression, and export job.
          </p>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <span className="px-3 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-on-surface tabular-nums">
            {historyState.total} {historyState.total === 1 ? 'job' : 'jobs'}
          </span>
        </div>
      </header>

      {/* Filters Toolbar */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="Filter by operation type"
            value={operationFilter}
            onChange={(e) => {
              setOperationFilter(e.target.value);
              setPage(1);
            }}
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          >
            <option value="">All operations</option>
            <option value="remove_bg">AI Background Removal</option>
            <option value="resize">Resize</option>
            <option value="compress">Compression</option>
            <option value="filter">Studio Filter</option>
            <option value="convert">Format Conversion</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            Clear filters
          </Button>
        )}
      </section>

      {/* Loading State */}
      {historyState.loading && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} variant="rect" className="h-14 w-full" />
          ))}
        </section>
      )}

      {/* Error State */}
      {!historyState.loading && historyState.error && (
        <div
          role="alert"
          className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
        >
          <p className="font-body text-body-md text-light-on-surface-variant">
            {historyState.error?.message || 'Unable to load processing history right now.'}
          </p>
          <Button variant="secondary" size="sm" onClick={fetchHistory}>
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!historyState.loading && !historyState.error && historyState.items.length === 0 && (
        <EmptyState
          icon="history"
          title={hasFilters ? 'No matching operations' : 'No edits applied yet'}
          description={
            hasFilters
              ? 'Try clearing or adjusting your operation/status filters.'
              : 'Upload an image and select a tool in the Editor to start building your history.'
          }
          actionLabel={hasFilters ? 'Clear filters' : 'Go to Dashboard'}
          onAction={hasFilters ? handleClearFilters : undefined}
          actionTo={hasFilters ? undefined : '/dashboard'}
        />
      )}

      {/* History Operations Table */}
      {!historyState.loading && !historyState.error && historyState.items.length > 0 && (
        <>
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface">
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Original → Processed
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Operation
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Date &amp; Time
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {historyState.items.map((item) => {
                    const isFailed = item.status === 'failed';
                    const isActiveProject = item.projectId && item.projectStatus === 'active';
                    const dimensionsText =
                      item.resultWidth && item.resultHeight
                        ? `${item.resultWidth} × ${item.resultHeight} px`
                        : null;

                    return (
                      <tr key={item.id} className="hover:bg-light-surface/60 transition-colors">
                        <td className="py-3.5 px-gutter-md">
                          <div className="flex items-center gap-gutter-sm">
                            <div className="flex items-center gap-1.5 shrink-0">
                              {item.sourceThumbnailUrl ? (
                                <img
                                  src={item.sourceThumbnailUrl}
                                  alt={`${item.projectName} source`}
                                  className="w-11 h-9 rounded-sm object-cover border border-light-outline-variant"
                                />
                              ) : (
                                <div className="w-11 h-9 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center">
                                  <span
                                    className="material-symbols-outlined text-[16px] text-light-outline"
                                    aria-hidden="true"
                                  >
                                    image
                                  </span>
                                </div>
                              )}
                              <span
                                className="material-symbols-outlined text-[16px] text-light-on-surface-variant"
                                aria-hidden="true"
                              >
                                arrow_forward
                              </span>
                              {isFailed ? (
                                <div className="w-11 h-9 rounded-sm bg-light-error-container border border-light-error flex items-center justify-center">
                                  <span
                                    className="material-symbols-outlined text-[16px] text-light-on-error-container"
                                    aria-hidden="true"
                                  >
                                    error
                                  </span>
                                </div>
                              ) : item.resultThumbnailUrl ? (
                                <img
                                  src={item.resultThumbnailUrl}
                                  alt={`${item.projectName} result`}
                                  className="w-11 h-9 rounded-sm object-cover border border-light-outline-variant"
                                />
                              ) : (
                                <div className="w-11 h-9 rounded-sm bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center">
                                  <span
                                    className="material-symbols-outlined text-[16px] text-light-outline"
                                    aria-hidden="true"
                                  >
                                    image
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              {isActiveProject ? (
                                <Link
                                  to={`/editor/${item.projectId}`}
                                  className="font-title text-title-md text-light-on-surface hover:text-light-primary transition-colors block truncate"
                                >
                                  {item.projectName}
                                </Link>
                              ) : (
                                <div className="font-title text-title-md text-light-on-surface truncate">
                                  {item.projectName}
                                </div>
                              )}
                              {isFailed ? (
                                <div className="font-mono text-mono-sm text-light-error tabular-nums">
                                  {item.errorMessage || 'Operation failed'} · 0 credits
                                </div>
                              ) : (
                                <div className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                  {dimensionsText || 'Processed'}
                                  {item.creditsCharged > 0
                                    ? ` · ${item.creditsCharged} AI credit`
                                    : ''}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-gutter-md font-body text-body-md text-light-on-surface">
                          {formatOperationSummary(item)}
                        </td>

                        <td className="py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatHistoryTimestamp(item.createdAt)}
                        </td>

                        <td className="py-3.5 px-gutter-md">
                          {isFailed ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                              <span className="w-2 h-2 rounded-full bg-light-error" />
                              <span>Failed</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md">
                              <span className="w-2 h-2 rounded-full bg-success" />
                              <span>Completed</span>
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-gutter-md text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-gutter-xs">
                            {isActiveProject && (
                              <Link
                                to={`/editor/${item.projectId}`}
                                className="px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors"
                              >
                                {isFailed ? 'Retry' : 'View Result'}
                              </Link>
                            )}
                            {!isFailed && item.resultVersionId && isActiveProject && (
                              <button
                                type="button"
                                onClick={() => handleDownload(item)}
                                disabled={downloadingId === item.id}
                                className="px-3 py-1.5 rounded bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary transition-colors disabled:opacity-50"
                              >
                                {downloadingId === item.id ? 'Downloading...' : 'Download'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {historyState.totalPages > 1 && (
            <nav
              aria-label="History pagination"
              className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant"
            >
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Page {page} of {historyState.totalPages} ({historyState.total} operations)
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
                  disabled={page >= historyState.totalPages}
                  onClick={() => setPage((p) => Math.min(historyState.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </AppShell>
  );
}
