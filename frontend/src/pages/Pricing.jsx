import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPaymentHistory } from '../api/payment.api.js';
import { getPlans } from '../api/subscription.api.js';
import { Badge, Button, Skeleton, ToastContainer } from '../components/common/index.js';
import { AppShell, PublicLayout } from '../components/layout/index.js';
import { useNotifications } from '../context/NotificationContext.jsx';
import useAuth from '../hooks/useAuth.js';
import useRazorpay from '../hooks/useRazorpay.js';
import { formatBytes, formatInrFromPaise } from '../utils/formatters.js';

const PLAN_DESCRIPTIONS = {
  free: 'Starter access for occasional edits.',
  pro: 'For active creators and design studios.',
  business: 'For teams and high-volume product catalogs.',
};

const getTierKey = (plan) => {
  const code = (plan?.code || '').toLowerCase();
  if (code.startsWith('business')) return 'business';
  if (code.startsWith('pro')) return 'pro';
  return 'free';
};

const PAYMENT_STATUS_BADGE = {
  captured: { variant: 'success', label: 'Captured' },
  pending: { variant: 'warning', label: 'Pending' },
  failed: { variant: 'error', label: 'Failed' },
};

/**
 * Subscription Plans, Razorpay Checkout, Feature Comparison, and Payment History (/pricing).
 */
export default function Pricing() {
  const { user, subscription, usage, isAuthenticated, refreshSession } = useAuth();
  const notificationCtx = useNotifications();
  const navigate = useNavigate();
  const { stage, isBusy, startCheckout } = useRazorpay();

  const [billingCycle, setBillingCycle] = useState('monthly');
  const [plansState, setPlansState] = useState({ loading: true, items: [], error: null });
  const [historyState, setHistoryState] = useState({ loading: false, items: [], error: null });
  const [activeCheckoutPlanId, setActiveCheckoutPlanId] = useState(null);
  const [successBanner, setSuccessBanner] = useState('');
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, ...toast }]);
      window.setTimeout(() => dismissToast(id), 5000);
    },
    [dismissToast]
  );

  const loadPlans = useCallback(async () => {
    setPlansState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const items = await getPlans();
      setPlansState({ loading: false, items: Array.isArray(items) ? items : [], error: null });
    } catch (err) {
      setPlansState({
        loading: false,
        items: [],
        error: err?.message || 'Unable to load subscription plans.',
      });
    }
  }, []);

  const loadPaymentHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    setHistoryState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getPaymentHistory({ page: 1, limit: 10 });
      setHistoryState({
        loading: false,
        items: Array.isArray(data?.items) ? data.items : [],
        error: null,
      });
    } catch (err) {
      setHistoryState({
        loading: false,
        items: [],
        error: err?.message || 'Unable to load payment history.',
      });
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (isAuthenticated) {
      loadPaymentHistory();
    }
  }, [isAuthenticated, loadPaymentHistory]);

  const visiblePlans = useMemo(() => {
    const filtered = plansState.items.filter(
      (plan) => plan.billingCycle === 'free' || plan.billingCycle === billingCycle
    );
    const tierOrder = { free: 0, pro: 1, business: 2 };
    return filtered.sort(
      (a, b) => (tierOrder[getTierKey(a)] ?? 9) - (tierOrder[getTierKey(b)] ?? 9)
    );
  }, [plansState.items, billingCycle]);

  const activePlanCode = subscription?.planCode || 'free';

  const handleUpgrade = async (plan) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (plan.billingCycle === 'free' || plan.code === activePlanCode) {
      return;
    }

    setActiveCheckoutPlanId(plan._id);
    setSuccessBanner('');

    await startCheckout({
      plan,
      user,
      onSuccess: async (_verifiedData, upgradedPlan) => {
        setActiveCheckoutPlanId(null);
        const msg = `Welcome to ${upgradedPlan.name}! Your new credits are active.`;
        setSuccessBanner(msg);
        pushToast({ type: 'success', title: 'Plan Upgraded', message: msg });
        await Promise.all([
          refreshSession(),
          loadPaymentHistory(),
          notificationCtx?.refreshNotifications?.(),
        ]);
      },
      onCancel: (cancelMessage) => {
        setActiveCheckoutPlanId(null);
        pushToast({ type: 'info', title: 'Checkout Cancelled', message: cancelMessage });
      },
      onError: (err) => {
        setActiveCheckoutPlanId(null);
        pushToast({
          type: 'error',
          title: 'Payment Failed',
          message: err?.message || 'Could not complete payment. Please try again.',
        });
      },
    });
  };

  const freePlan = visiblePlans.find((p) => getTierKey(p) === 'free');
  const proPlan = visiblePlans.find((p) => getTierKey(p) === 'pro');
  const businessPlan = visiblePlans.find((p) => getTierKey(p) === 'business');

  const content = (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-gutter-xl">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Plans &amp; Billing
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Manage your MagicCue subscription, usage limits, and processing capacity in INR (₹).
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded bg-light-surface-container-lowest border border-light-outline-variant self-start"
          role="group"
          aria-label="Billing cycle"
        >
          <button
            type="button"
            id="pMonthly"
            onClick={() => setBillingCycle('monthly')}
            className={`px-4 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
              billingCycle === 'monthly'
                ? 'bg-light-primary-container text-light-on-primary-container'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            id="pYearly"
            onClick={() => setBillingCycle('yearly')}
            className={`px-4 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
              billingCycle === 'yearly'
                ? 'bg-light-primary-container text-light-on-primary-container'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Yearly (Save 20%)
          </button>
        </div>
      </header>

      {successBanner && (
        <div
          role="status"
          className="rounded-md bg-success/10 border border-success/30 px-gutter-md py-3 flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-success text-[20px]" aria-hidden="true">
              check_circle
            </span>
            <p className="font-body text-body-md text-light-on-surface">{successBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner('')}
            className="text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm"
          >
            Dismiss
          </button>
        </div>
      )}

      {isBusy && (
        <div
          role="status"
          className="rounded-md bg-light-secondary-container/60 border border-light-outline-variant px-gutter-md py-3 flex items-center gap-gutter-sm"
        >
          <span
            className="material-symbols-outlined text-light-primary text-[20px] animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <span className="font-label text-label-md text-light-on-surface">
            {stage === 'verifying' ? 'Verifying payment...' : 'Initializing secure checkout...'}
          </span>
        </div>
      )}

      {/* Plan Cards */}
      {plansState.loading && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
            >
              <Skeleton variant="text" lines={2} />
              <Skeleton variant="rect" className="h-10 w-28" />
              <Skeleton variant="text" lines={4} />
              <Skeleton variant="rect" className="h-10 w-full mt-auto" />
            </div>
          ))}
        </section>
      )}

      {!plansState.loading && plansState.error && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-light-error">{plansState.error}</p>
          <Button variant="secondary" onClick={loadPlans}>
            Retry
          </Button>
        </div>
      )}

      {!plansState.loading && !plansState.error && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {visiblePlans.map((plan) => {
            const tierKey = getTierKey(plan);
            const isCurrent = isAuthenticated && activePlanCode === plan.code;
            const isFree = plan.billingCycle === 'free';
            const isHighlighted = isCurrent || (!isAuthenticated && tierKey === 'pro');
            const cycleSuffix =
              plan.billingCycle === 'yearly'
                ? '/ year'
                : plan.billingCycle === 'monthly'
                  ? '/ month'
                  : 'forever';
            const isThisPlanBusy = isBusy && activeCheckoutPlanId === plan._id;

            return (
              <article
                key={plan._id || plan.code}
                className={`bg-light-surface-container-lowest rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg h-full ${
                  isHighlighted
                    ? 'border-2 border-electric-violet shadow-md'
                    : 'border border-light-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-title text-title-lg text-light-on-surface">{plan.name}</h2>
                    {isCurrent && (
                      <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                        Current Plan
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {PLAN_DESCRIPTIONS[tierKey] || 'Flexible cloud image editing.'}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-display-md text-light-on-surface tabular-nums">
                      {formatInrFromPaise(plan.priceAmount)}
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {cycleSuffix}
                    </span>
                  </div>
                  <div
                    className={`p-3 rounded border border-light-outline-variant font-mono text-mono-sm tabular-nums ${
                      isHighlighted
                        ? 'bg-light-secondary-container/50 text-light-on-surface'
                        : 'bg-light-surface text-light-on-surface-variant'
                    }`}
                  >
                    {plan.quotas?.monthlyAiCredits ?? 0} AI credits / mo ·{' '}
                    {formatBytes(plan.quotas?.maxStorageBytes)} storage
                  </div>
                  <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                    {(plan.features || []).map((feature) => (
                      <li key={feature} className="flex items-center gap-gutter-xs">
                        <span
                          className="material-symbols-outlined text-[18px] text-light-primary shrink-0"
                          aria-hidden="true"
                        >
                          check
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-lg cursor-default"
                  >
                    Active Plan
                  </button>
                ) : isFree ? (
                  <button
                    type="button"
                    disabled={isAuthenticated}
                    onClick={() => !isAuthenticated && navigate('/login')}
                    className="w-full py-2.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors disabled:opacity-60 disabled:cursor-default"
                  >
                    {isAuthenticated ? 'Free Tier' : 'Get Started Free'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleUpgrade(plan)}
                    className="w-full py-2.5 rounded bg-light-primary-container text-light-on-primary-container font-label text-label-lg hover:bg-light-primary transition-colors shadow-sm disabled:opacity-60"
                  >
                    {isThisPlanBusy
                      ? stage === 'verifying'
                        ? 'Verifying...'
                        : 'Opening Checkout...'
                      : isAuthenticated
                        ? `Upgrade to ${plan.name}`
                        : `Sign in to Upgrade`}
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Feature Comparison Table */}
      {!plansState.loading && visiblePlans.length > 0 && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
          <div className="p-gutter-md border-b border-light-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface">Feature Comparison</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface">
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    Capability
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    {freePlan?.name || 'Free'}
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-primary">
                    {proPlan?.name || 'Pro'}
                  </th>
                  <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                    {businessPlan?.name || 'Business'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                <tr>
                  <td className="py-3 px-gutter-md text-light-on-surface">Monthly AI Credits</td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {freePlan?.quotas?.monthlyAiCredits ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {proPlan?.quotas?.monthlyAiCredits ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {businessPlan?.quotas?.monthlyAiCredits ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-gutter-md text-light-on-surface">
                    Monthly Standard Operations
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {freePlan?.quotas?.monthlyStandardOps ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {proPlan?.quotas?.monthlyStandardOps ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {businessPlan?.quotas?.monthlyStandardOps ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-gutter-md text-light-on-surface">Max Upload File Size</td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {formatBytes(freePlan?.quotas?.maxUploadSizeBytes)}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {formatBytes(proPlan?.quotas?.maxUploadSizeBytes)}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {formatBytes(businessPlan?.quotas?.maxUploadSizeBytes)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-gutter-md text-light-on-surface">Max Active Projects</td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {freePlan?.quotas?.maxProjects ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {proPlan?.quotas?.maxProjects ?? '—'}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {businessPlan?.quotas?.maxProjects ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-gutter-md text-light-on-surface">Cloud Project Storage</td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {formatBytes(freePlan?.quotas?.maxStorageBytes)}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {formatBytes(proPlan?.quotas?.maxStorageBytes)}
                  </td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {formatBytes(businessPlan?.quotas?.maxStorageBytes)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Payment History Table (Authenticated) */}
      {isAuthenticated && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
          <div className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">Payment History</h2>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Razorpay INR Billing
            </span>
          </div>

          {historyState.loading ? (
            <div className="p-gutter-md flex flex-col gap-gutter-sm">
              <Skeleton variant="text" lines={3} />
            </div>
          ) : historyState.items.length === 0 ? (
            <div className="p-gutter-lg text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                No payments yet. You are currently on the {subscription?.planName || 'Free'} plan.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface">
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Date
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Plan
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Amount
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="py-3 px-gutter-md font-label text-label-md text-light-on-surface-variant">
                      Reference
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                  {historyState.items.map((item) => {
                    const badgeCfg = PAYMENT_STATUS_BADGE[item.status] || {
                      variant: 'neutral',
                      label: item.status,
                    };
                    return (
                      <tr key={item._id}>
                        <td className="py-3 px-gutter-md text-light-on-surface-variant">
                          {new Date(item.createdAt).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-gutter-md text-light-on-surface">
                          {item.planId?.name || 'Subscription'}
                        </td>
                        <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums">
                          {formatInrFromPaise(item.amount)}
                        </td>
                        <td className="py-3 px-gutter-md">
                          <Badge variant={badgeCfg.variant}>{badgeCfg.label}</Badge>
                        </td>
                        <td className="py-3 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant">
                          {item.razorpayPaymentId || item.razorpayOrderId}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );

  if (isAuthenticated) {
    const shellUsage = usage
      ? {
          ...usage,
          planName: usage.planName || subscription?.planName || 'Free Plan',
        }
      : null;

    return (
      <AppShell user={user} usage={shellUsage}>
        {content}
      </AppShell>
    );
  }

  return (
    <PublicLayout>
      <div className="py-section px-gutter-md md:px-page-margin">{content}</div>
    </PublicLayout>
  );
}
