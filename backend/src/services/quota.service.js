import { Notification, Plan, Project, Subscription, UsageRecord } from '../models/index.js';
import AppError from '../utils/AppError.js';

export const getCurrentPeriodKey = (date = new Date()) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const getCurrentUtcMonthStart = (date = new Date()) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));

/**
 * Resolve the user's active plan (falling back to Free plan).
 */
export const resolveActivePlan = async (userId) => {
  const subscription = await Subscription.findOne({
    userId,
    status: 'active',
  })
    .populate('planId')
    .lean();

  if (subscription?.planId) {
    return subscription.planId;
  }

  return Plan.findOne({ code: 'free', isActive: true }).lean();
};

/**
 * Retrieve or provision the user's UsageRecord for the current UTC month.
 */
export const ensureUsageRecord = async (userId) => {
  const periodKey = getCurrentPeriodKey();
  let usage = await UsageRecord.findOne({ userId, periodKey });
  if (usage) {
    return usage;
  }

  const activePlan = await resolveActivePlan(userId);
  if (!activePlan) {
    throw new AppError(
      'Subscription plan configuration not found',
      500,
      'PLAN_CONFIGURATION_ERROR'
    );
  }

  try {
    usage = await UsageRecord.create({
      userId,
      periodKey,
      aiCreditsUsed: 0,
      aiCreditsLimit: activePlan.quotas.monthlyAiCredits,
      standardOpsUsed: 0,
      standardOpsLimit: activePlan.quotas.monthlyStandardOps,
      storageUsedBytes: 0,
      storageLimitBytes: activePlan.quotas.maxStorageBytes,
    });
  } catch (err) {
    if (err?.code === 11000) {
      usage = await UsageRecord.findOne({ userId, periodKey });
    } else {
      throw err;
    }
  }

  return usage;
};

/**
 * Create a persistent 80% warning or 100% exhausted notification without duplicating in the same month.
 */
const maybeNotifyQuotaThreshold = async (userId, usage, kind) => {
  if (!usage) return;

  const isAi = kind === 'ai';
  const used = isAi ? usage.aiCreditsUsed : usage.standardOpsUsed;
  const limit = isAi ? usage.aiCreditsLimit : usage.standardOpsLimit;

  if (!Number.isFinite(limit) || limit <= 0) return;

  const ratio = used / limit;
  if (ratio < 0.8) return;

  const isExhausted = used >= limit;
  const title = isAi
    ? isExhausted
      ? 'AI Credits Exhausted'
      : '80% AI Credits Used'
    : isExhausted
      ? 'Standard Operations Limit Reached'
      : '80% Standard Operations Used';

  const message = isExhausted
    ? `You have used all ${limit} monthly ${isAi ? 'AI background removal credits' : 'standard operations'}. Upgrade your plan to continue.`
    : `You have used ${used} of ${limit} monthly ${isAi ? 'AI background removal credits' : 'standard operations'} (${Math.round(ratio * 100)}%).`;

  const monthStart = getCurrentUtcMonthStart();
  const alreadySent = await Notification.exists({
    userId,
    title,
    createdAt: { $gte: monthStart },
  });

  if (!alreadySent) {
    await Notification.create({
      userId,
      type: 'warning',
      title,
      message,
      actionUrl: '/pricing',
    });
  }
};

/**
 * Verify the user has at least 1 AI credit remaining before invoking ClearBackdrop.
 */
export const assertAiCreditAvailable = async (userId) => {
  const usage = await ensureUsageRecord(userId);
  if (usage.aiCreditsUsed >= usage.aiCreditsLimit) {
    throw new AppError(
      'Monthly AI background removal credits exhausted. Upgrade your plan to continue.',
      402,
      'QUOTA_EXCEEDED'
    );
  }
  return usage;
};

/**
 * Verify the user has at least 1 standard operation remaining before invoking Cloudinary.
 */
export const assertStandardOpAvailable = async (userId) => {
  const usage = await ensureUsageRecord(userId);
  if (usage.standardOpsUsed >= usage.standardOpsLimit) {
    throw new AppError(
      'Monthly standard image operations limit reached. Upgrade your plan to continue.',
      402,
      'QUOTA_EXCEEDED'
    );
  }
  return usage;
};

/**
 * Verify the user has remaining project count and storage capacity before upload.
 */
export const assertUploadQuotaAvailable = async (userId, incomingBytes = 0) => {
  const [activePlan, usage, activeProjectCount] = await Promise.all([
    resolveActivePlan(userId),
    ensureUsageRecord(userId),
    Project.countDocuments({ userId, status: 'active' }),
  ]);

  const maxProjects = activePlan?.quotas?.maxProjects;
  if (Number.isFinite(maxProjects) && maxProjects > 0 && activeProjectCount >= maxProjects) {
    throw new AppError(
      `Project limit reached (${maxProjects} active projects on your current plan). Upgrade or delete an existing project to continue.`,
      402,
      'QUOTA_EXCEEDED'
    );
  }

  const maxStorageBytes = activePlan?.quotas?.maxStorageBytes ?? usage.storageLimitBytes;
  if (
    Number.isFinite(maxStorageBytes) &&
    maxStorageBytes > 0 &&
    usage.storageUsedBytes + incomingBytes > maxStorageBytes
  ) {
    throw new AppError(
      'Cloud storage quota exceeded on your current plan. Upgrade or delete old projects to continue.',
      402,
      'QUOTA_EXCEEDED'
    );
  }

  return { activePlan, usage };
};

/**
 * Atomically increment AI credits used (called ONLY after operation succeeds).
 */
export const incrementAiCredits = async (userId, periodKey, delta = 1) => {
  const updated = await UsageRecord.findOneAndUpdate(
    {
      userId,
      periodKey,
      $expr: { $lte: [{ $add: ['$aiCreditsUsed', delta] }, '$aiCreditsLimit'] },
    },
    { $inc: { aiCreditsUsed: delta } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError(
      'Monthly AI background removal credits exhausted. Upgrade your plan to continue.',
      402,
      'QUOTA_EXCEEDED'
    );
  }

  await maybeNotifyQuotaThreshold(userId, updated, 'ai');
  return updated;
};

/**
 * Atomically increment standard ops used (called ONLY after operation succeeds).
 */
export const incrementStandardOps = async (userId, periodKey, delta = 1) => {
  const updated = await UsageRecord.findOneAndUpdate(
    {
      userId,
      periodKey,
      $expr: { $lte: [{ $add: ['$standardOpsUsed', delta] }, '$standardOpsLimit'] },
    },
    { $inc: { standardOpsUsed: delta } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError(
      'Monthly standard image operations limit reached. Upgrade your plan to continue.',
      402,
      'QUOTA_EXCEEDED'
    );
  }

  await maybeNotifyQuotaThreshold(userId, updated, 'standard');
  return updated;
};

/**
 * Atomically increment storageUsedBytes after a new file is persisted.
 */
export const incrementStorageUsed = async (userId, bytesDelta) => {
  if (!Number.isFinite(bytesDelta) || bytesDelta <= 0) return null;
  const usage = await ensureUsageRecord(userId);
  return UsageRecord.findOneAndUpdate(
    { userId, periodKey: usage.periodKey },
    { $inc: { storageUsedBytes: bytesDelta } },
    { new: true }
  ).lean();
};
