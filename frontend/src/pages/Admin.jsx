import { useCallback, useEffect, useState } from 'react';
import {
  getAdminFailedOperations,
  getAdminMetrics,
  getAdminPayments,
  getAdminUsers,
  updateAdminUserStatus,
} from '../api/admin.api.js';
import {
  Badge,
  Button,
  EmptyState,
  Modal,
  Skeleton,
  ToastContainer,
} from '../components/common/index.js';
import { AdminLayout } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';
import { formatInrFromPaise, formatRelativeTime } from '../utils/formatters.js';

const TOOL_BAR_COLORS = {
  remove_bg: 'bg-light-primary-container',
  compress: 'bg-soft-purple',
  resize: 'bg-accent-blue',
  filter: 'bg-light-secondary',
  convert: 'bg-electric-violet',
};

const PLAN_BADGE_CLASS = {
  pro: 'bg-light-secondary-container text-light-on-secondary-container',
  business: 'bg-light-surface-container text-light-on-surface',
  free: 'bg-light-surface-container-low text-light-on-surface-variant',
};

const formatDateLabel = (isoDate) => {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatBillingCycle = (cycle) => {
  if (!cycle || cycle === 'free') return '';
  return ` (${cycle.charAt(0).toUpperCase()}${cycle.slice(1)})`;
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.error?.message || error?.message || fallback;

export default function Admin() {
  const { user: currentAdmin } = useAuth();

  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState('');

  const [usersData, setUsersData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [userPage, setUserPage] = useState(1);

  const [failedOpsData, setFailedOpsData] = useState({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [failedOpsLoading, setFailedOpsLoading] = useState(true);
  const [failedOpsError, setFailedOpsError] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [failedOpsPage, setFailedOpsPage] = useState(1);

  const [paymentsData, setPaymentsData] = useState({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [paymentsPage, setPaymentsPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(userSearch.trim());
      setUserPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [userSearch]);

  const loadMetrics = useCallback(async () => {
    setMetricsLoading(true);
    setMetricsError('');
    try {
      const data = await getAdminMetrics();
      setMetrics(data);
    } catch (error) {
      setMetricsError(getErrorMessage(error, 'Failed to load platform metrics.'));
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = await getAdminUsers({
        search: debouncedSearch,
        status: userStatusFilter,
        page: userPage,
        limit: 10,
      });
      setUsersData(data);
    } catch (error) {
      setUsersError(getErrorMessage(error, 'Failed to load users.'));
    } finally {
      setUsersLoading(false);
    }
  }, [debouncedSearch, userStatusFilter, userPage]);

  const loadFailedOps = useCallback(async () => {
    setFailedOpsLoading(true);
    setFailedOpsError('');
    try {
      const data = await getAdminFailedOperations({
        provider: providerFilter,
        page: failedOpsPage,
        limit: 5,
      });
      setFailedOpsData(data);
    } catch (error) {
      setFailedOpsError(getErrorMessage(error, 'Failed to load failed operations.'));
    } finally {
      setFailedOpsLoading(false);
    }
  }, [providerFilter, failedOpsPage]);

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError('');
    try {
      const data = await getAdminPayments({
        status: paymentStatusFilter,
        page: paymentsPage,
        limit: 10,
      });
      setPaymentsData(data);
    } catch (error) {
      setPaymentsError(getErrorMessage(error, 'Failed to load payment records.'));
    } finally {
      setPaymentsLoading(false);
    }
  }, [paymentStatusFilter, paymentsPage]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadFailedOps();
  }, [loadFailedOps]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleConfirmStatusChange = async () => {
    if (!confirmTarget) return;
    const nextStatus = confirmTarget.status === 'active' ? 'suspended' : 'active';
    setUpdatingStatus(true);
    try {
      const updated = await updateAdminUserStatus(confirmTarget.id, nextStatus);
      setUsersData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === confirmTarget.id ? { ...item, status: updated.status } : item
        ),
      }));
      addToast(
        'success',
        nextStatus === 'suspended' ? 'User suspended' : 'User reactivated',
        `${confirmTarget.email} is now ${updated.status}.`
      );
      setConfirmTarget(null);
    } catch (error) {
      addToast('error', 'Status update failed', getErrorMessage(error, 'Could not update user.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleRefreshAll = () => {
    loadMetrics();
    loadUsers();
    loadFailedOps();
    loadPayments();
  };

  const paidBreakdownEntries = Object.entries(metrics?.paidByPlan || {});
  const paidBreakdownText =
    paidBreakdownEntries.length > 0
      ? paidBreakdownEntries
          .map(([code, count]) => `${count.toLocaleString('en-IN')} ${code.toUpperCase()}`)
          .join(' · ')
      : 'No active paid plans yet';

  const hasElevatedErrors = (metrics?.failureRate24h ?? 0) >= 5;

  return (
    <AdminLayout activeSection="#overview">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <header
        id="overview"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md scroll-mt-6"
      >
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Admin Operations</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Platform metrics, ClearBackdrop API health, user accounts, and Razorpay billing.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md">
            <span
              className={`w-2 h-2 rounded-full ${hasElevatedErrors ? 'bg-warning' : 'bg-success'}`}
            />
            <span>{hasElevatedErrors ? 'Elevated API error rate' : 'All systems operational'}</span>
          </div>
          <Button variant="secondary" size="sm" icon="refresh" onClick={handleRefreshAll}>
            Refresh
          </Button>
        </div>
      </header>

      {/* Top KPI Cards */}
      {metricsError ? (
        <div className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md">{metricsError}</span>
          <Button variant="secondary" size="sm" onClick={loadMetrics}>
            Retry
          </Button>
        </div>
      ) : metricsLoading ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} variant="card" />
          ))}
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between text-light-on-surface-variant">
              <span className="font-label text-label-md">Total Registered Users</span>
              <span
                className="material-symbols-outlined text-[20px] text-light-primary"
                aria-hidden="true"
              >
                group
              </span>
            </div>
            <div className="font-display text-display-md text-light-on-surface tabular-nums">
              {(metrics?.totalUsers ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant tabular-nums">
              <span className="w-2 h-2 rounded-full bg-success" />
              Active platform accounts
            </div>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between text-light-on-surface-variant">
              <span className="font-label text-label-md">Total Processed Images</span>
              <span
                className="material-symbols-outlined text-[20px] text-light-primary"
                aria-hidden="true"
              >
                auto_fix_high
              </span>
            </div>
            <div className="font-display text-display-md text-light-on-surface tabular-nums">
              {(metrics?.totalProcessedImages ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant tabular-nums">
              <span className="w-2 h-2 rounded-full bg-success" />
              {metrics?.failedOperations24h ?? 0} failed in last 24h
            </div>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between text-light-on-surface-variant">
              <span className="font-label text-label-md">Active Paid Subscriptions</span>
              <span
                className="material-symbols-outlined text-[20px] text-light-primary"
                aria-hidden="true"
              >
                workspace_premium
              </span>
            </div>
            <div className="font-display text-display-md text-light-on-surface tabular-nums">
              {(metrics?.activePaidSubscriptions ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="font-label text-label-md text-light-on-surface-variant tabular-nums truncate">
              {paidBreakdownText}
            </div>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between text-light-on-surface-variant">
              <span className="font-label text-label-md">Total Revenue (INR)</span>
              <span
                className="material-symbols-outlined text-[20px] text-light-primary"
                aria-hidden="true"
              >
                payments
              </span>
            </div>
            <div className="font-display text-display-md text-light-on-surface tabular-nums">
              {formatInrFromPaise(metrics?.totalRevenuePaise ?? 0)}
            </div>
            <div className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-success" />
              Captured Razorpay payments
            </div>
          </article>
        </section>
      )}

      {/* Processing Analytics & Failed Operations */}
      <section
        id="operations"
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch scroll-mt-6"
      >
        <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Processing Statistics by Tool
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {(metrics?.totalToolOperations ?? 0).toLocaleString('en-IN')} total ops
            </span>
          </div>

          {metricsLoading ? (
            <Skeleton variant="text" lines={5} />
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {(metrics?.processingByTool || []).map((tool) => (
                <div key={tool.operationType} className="flex flex-col gap-1">
                  <div className="flex justify-between font-label text-label-md">
                    <span>{tool.label}</span>
                    <span className="font-mono text-mono-sm tabular-nums">
                      {tool.percentage}% ({tool.count.toLocaleString('en-IN')})
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-state-change ${
                        TOOL_BAR_COLORS[tool.operationType] || 'bg-light-primary-container'
                      }`}
                      style={{ width: `${tool.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface">Failed Operations</h2>
              <div className="flex items-center gap-gutter-sm">
                <select
                  aria-label="Filter failed operations by provider"
                  value={providerFilter}
                  onChange={(e) => {
                    setProviderFilter(e.target.value);
                    setFailedOpsPage(1);
                  }}
                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-md text-light-on-surface focus:border-electric-violet focus:outline-none"
                >
                  <option value="">All providers</option>
                  <option value="clearbackdrop">ClearBackdrop</option>
                  <option value="cloudinary">Cloudinary</option>
                </select>
                <Badge variant="error" mono>
                  {metrics?.failureRate24h ?? 0}% 24h rate
                </Badge>
              </div>
            </div>

            {failedOpsError ? (
              <div className="p-gutter-sm rounded bg-light-error-container text-light-on-error-container text-body-sm flex items-center justify-between">
                <span>{failedOpsError}</span>
                <Button variant="secondary" size="sm" onClick={loadFailedOps}>
                  Retry
                </Button>
              </div>
            ) : failedOpsLoading ? (
              <Skeleton variant="text" lines={4} />
            ) : failedOpsData.items.length === 0 ? (
              <EmptyState
                icon="check_circle"
                title="No failed operations"
                description="No failed operations in the selected timeframe."
                className="py-gutter-lg"
              />
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {failedOpsData.items.map((op) => (
                  <div
                    key={op.id}
                    className="p-3 rounded bg-light-surface border border-light-outline-variant flex items-start justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label text-label-md text-light-on-surface">
                          {op.errorCode}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-light-surface-container text-light-on-surface-variant font-mono text-mono-sm">
                          {op.provider}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate mt-0.5">
                        {op.errorMessage}
                      </p>
                      <div className="font-mono text-mono-sm text-light-outline mt-1 truncate">
                        {op.userEmail || op.userId || 'Unknown user'} · {op.operationType}
                      </div>
                    </div>
                    <span className="font-mono text-mono-sm text-light-error tabular-nums shrink-0">
                      {formatRelativeTime(op.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {failedOpsData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                Page {failedOpsData.page} of {failedOpsData.totalPages}
              </span>
              <div className="flex items-center gap-gutter-xs">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={failedOpsData.page <= 1}
                  onClick={() => setFailedOpsPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={failedOpsData.page >= failedOpsData.totalPages}
                  onClick={() => setFailedOpsPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </article>
      </section>

      {/* User Management Table */}
      <section
        id="users"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm scroll-mt-6"
      >
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Recent Users &amp; Management
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {usersData.total.toLocaleString('en-IN')} matching accounts
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
            <select
              aria-label="Filter users by status"
              value={userStatusFilter}
              onChange={(e) => {
                setUserStatusFilter(e.target.value);
                setUserPage(1);
              }}
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm text-light-on-surface focus:border-electric-violet focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Filter users by name or email..."
              aria-label="Filter users"
              className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm text-light-on-surface focus:border-electric-violet focus-visible:ring-2 focus-visible:ring-electric-violet focus:outline-none"
            />
          </div>
        </div>

        {usersError ? (
          <div className="p-gutter-md text-light-error flex items-center justify-between">
            <span className="font-body text-body-md">{usersError}</span>
            <Button variant="secondary" size="sm" onClick={loadUsers}>
              Retry
            </Button>
          </div>
        ) : usersLoading ? (
          <div className="p-gutter-md">
            <Skeleton variant="text" lines={5} />
          </div>
        ) : usersData.items.length === 0 ? (
          <EmptyState
            icon="group"
            title="No users found"
            description="Try adjusting your search query or status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface">
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    User
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Plan
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Processed
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                {usersData.items.map((u) => {
                  const isSelf = u.id === currentAdmin?.id || u.id === currentAdmin?._id;
                  const isSuspended = u.status === 'suspended';
                  const planClass = PLAN_BADGE_CLASS[u.planCode] || PLAN_BADGE_CLASS.free;

                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-gutter-md">
                        <div className="flex items-center gap-2">
                          <span className="font-title text-title-md text-light-on-surface">
                            {u.name}
                          </span>
                          {u.role === 'admin' && (
                            <Badge variant="primary" mono>
                              ADMIN
                            </Badge>
                          )}
                        </div>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          {u.email}
                        </div>
                      </td>
                      <td className="py-3 px-gutter-md">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${planClass}`}
                        >
                          {u.planName}
                        </span>
                      </td>
                      <td className="py-3 px-gutter-md font-mono text-mono-sm tabular-nums">
                        {(u.processedImagesCount ?? 0).toLocaleString('en-IN')} images
                      </td>
                      <td className="py-3 px-gutter-md">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSuspended ? 'bg-light-error' : 'bg-success'
                            }`}
                          />
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-gutter-md text-right">
                        {isSelf ? (
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            Current Admin
                          </span>
                        ) : (
                          <Button
                            variant={isSuspended ? 'secondary' : 'danger'}
                            size="sm"
                            onClick={() => setConfirmTarget(u)}
                          >
                            {isSuspended ? 'Activate' : 'Suspend'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {usersData.totalPages > 1 && (
          <div className="p-gutter-md border-t border-light-outline-variant flex items-center justify-between">
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              Page {usersData.page} of {usersData.totalPages}
            </span>
            <div className="flex items-center gap-gutter-xs">
              <Button
                variant="secondary"
                size="sm"
                disabled={usersData.page <= 1}
                onClick={() => setUserPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={usersData.page >= usersData.totalPages}
                onClick={() => setUserPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Payment Records Table */}
      <section
        id="payments"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm scroll-mt-6"
      >
        <div className="p-gutter-md border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Recent Payment Records (Razorpay)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {paymentsData.total.toLocaleString('en-IN')} total transactions
            </p>
          </div>
          <select
            aria-label="Filter payments by status"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPaymentsPage(1);
            }}
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm text-light-on-surface focus:border-electric-violet focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="captured">Captured</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {paymentsError ? (
          <div className="p-gutter-md text-light-error flex items-center justify-between">
            <span className="font-body text-body-md">{paymentsError}</span>
            <Button variant="secondary" size="sm" onClick={loadPayments}>
              Retry
            </Button>
          </div>
        ) : paymentsLoading ? (
          <div className="p-gutter-md">
            <Skeleton variant="text" lines={5} />
          </div>
        ) : paymentsData.items.length === 0 ? (
          <EmptyState
            icon="payments"
            title="No payment records"
            description="Razorpay transactions will appear here once created."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface">
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Razorpay ID
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Customer
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Plan
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Amount
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Date
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                {paymentsData.items.map((payment) => {
                  const statusDotClass =
                    payment.status === 'captured'
                      ? 'bg-success'
                      : payment.status === 'failed'
                        ? 'bg-light-error'
                        : 'bg-warning';
                  const statusLabel =
                    payment.status.charAt(0).toUpperCase() + payment.status.slice(1);

                  return (
                    <tr key={payment.id}>
                      <td className="py-3 px-gutter-md">
                        <div className="font-mono text-mono-sm text-light-on-surface">
                          {payment.razorpayPaymentId || payment.razorpayOrderId}
                        </div>
                        {payment.razorpayPaymentId && (
                          <div className="font-mono text-mono-sm text-light-on-surface-variant">
                            {payment.razorpayOrderId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-gutter-md">
                        {payment.customerEmail || payment.customerName}
                      </td>
                      <td className="py-3 px-gutter-md">
                        {payment.planName}
                        {formatBillingCycle(payment.billingCycle)}
                      </td>
                      <td className="py-3 px-gutter-md font-mono text-mono-sm tabular-nums">
                        {formatInrFromPaise(payment.amountPaise)}
                      </td>
                      <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {formatDateLabel(payment.createdAt)}
                      </td>
                      <td className="py-3 px-gutter-md text-right">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface">
                          <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {paymentsData.totalPages > 1 && (
          <div className="p-gutter-md border-t border-light-outline-variant flex items-center justify-between">
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              Page {paymentsData.page} of {paymentsData.totalPages}
            </span>
            <div className="flex items-center gap-gutter-xs">
              <Button
                variant="secondary"
                size="sm"
                disabled={paymentsData.page <= 1}
                onClick={() => setPaymentsPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={paymentsData.page >= paymentsData.totalPages}
                onClick={() => setPaymentsPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Suspend / Activate Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmTarget)}
        onClose={() => !updatingStatus && setConfirmTarget(null)}
        title={
          confirmTarget?.status === 'active' ? 'Suspend User Account' : 'Reactivate User Account'
        }
        description={
          confirmTarget?.status === 'active'
            ? 'Suspended users are immediately blocked from all authenticated API requests.'
            : 'Reactivating restores full workspace and API access for this user.'
        }
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={updatingStatus}
              onClick={() => setConfirmTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant={confirmTarget?.status === 'active' ? 'danger' : 'primary'}
              size="sm"
              loading={updatingStatus}
              onClick={handleConfirmStatusChange}
            >
              {confirmTarget?.status === 'active' ? 'Confirm Suspend' : 'Confirm Activate'}
            </Button>
          </>
        }
      >
        <p className="font-body text-body-md text-light-on-surface">
          Are you sure you want to{' '}
          <strong>{confirmTarget?.status === 'active' ? 'suspend' : 'reactivate'}</strong>{' '}
          <span className="font-mono text-mono-sm">{confirmTarget?.email}</span>?
        </p>
      </Modal>
    </AdminLayout>
  );
}
